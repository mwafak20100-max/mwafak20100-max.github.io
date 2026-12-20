/* POST /ai/api/translate  { text: "...", dir?: "auto" | "ar-en" | "en-ar" }
 *   ->  { ok: true, text: "..." }
 *
 * The text is read by a Workers AI model through the AI binding and is never
 * stored. Only a per-day counter is kept, see _lib.js.
 *
 * The instruction goes in the user turn, right above the text, because the
 * small models otherwise answer with the original text instead of a
 * translation. The direction is decided here, not by the model. */
import {
  MAX_TRANSLATE_CHARS, cleanText, readBody, takeQuota, runModel, aiFailure,
  originAllowed, fail, reply
} from "./_lib.js";

/* Translation runs on the bigger OpenAI open-weights model: the small llama
   mixed foreign words into Arabic. The llama model stays as a last resort. */
const TRANSLATE_MODELS = [
  "@cf/openai/gpt-oss-20b",
  "@cf/meta/llama-3.1-8b-instruct"
];

const SYSTEM = [
  "You are a translator.",
  "You translate the text the user sends into the language they ask for.",
  "Never repeat the original text. Output the translation only: no notes, no title, no quotes around it.",
  "Keep names, numbers, dates and amounts unchanged, and keep the tone of the original."
].join(" ");

/* Arabic letters share of the non-space characters. Above a third, the text
   is Arabic for our purposes; below, it is treated as English. */
function looksArabic(text) {
  const letters = text.replace(/\s+/g, "");
  if (!letters) return false;
  const arabic = (text.match(/[\u0600-\u06FF]/g) || []).length;
  return arabic / letters.length > 0.34;
}

function targetFor(dir, text) {
  if (dir === "ar-en") return "English";
  if (dir === "en-ar") return "Arabic";
  return looksArabic(text) ? "English" : "Arabic";
}

export async function onRequestPost(context) {
  const { request, env } = context;
  if (!originAllowed(request)) return fail("origin", 403, "This endpoint is for the site itself.");

  const body = await readBody(request);
  if (body.error) {
    return fail(body.error, body.error === "too_long" ? 413 : 400,
      body.error === "too_long" ? "The request is too large." : "Send JSON with a text field.");
  }

  const raw = typeof body.data.text === "string" ? body.data.text.trim() : "";
  if (!raw) return fail("empty", 400, "No text was sent.");
  if (raw.length > MAX_TRANSLATE_CHARS) return fail("too_long", 400, "The text is longer than the limit.");

  const text = cleanText(raw, MAX_TRANSLATE_CHARS);
  if (!text) return fail("empty", 400, "No usable text was sent.");

  const dir = ["ar-en", "en-ar"].indexOf(body.data.dir) >= 0 ? body.data.dir : "auto";
  const target = targetFor(dir, text);

  const quota = await takeQuota(env, request, "translate");
  if (!quota.ok) {
    return fail(quota.error, quota.error === "quota" ? 503 : 429,
      quota.error === "quota"
        ? "The site's free AI quota for today is used up."
        : "This visitor has used today's free runs.");
  }

  const result = await runModel(env, [
    { role: "system", content: SYSTEM },
    { role: "user", content: "Translate the text between the lines into " + target + ".\n\n---\n" + text + "\n---" }
  ], 520, TRANSLATE_MODELS);

  if (!result.text) return aiFailure(result);

  /* A model that hands the original back is not a translation: say so rather
     than showing the visitor their own text. */
  const same = result.text.replace(/\s+/g, " ").trim() === text.replace(/\s+/g, " ").trim();
  if (same) return fail("ai", 502, "The model returned the original text.");

  return reply({ ok: true, text: result.text, dir: dir, target: target, left: quota.left });
}
