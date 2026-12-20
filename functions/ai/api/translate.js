/* POST /ai/api/translate  { text: "...", dir?: "auto" | "ar-en" | "en-ar" }
 *   ->  { ok: true, text: "..." }
 *
 * The text is read by a Workers AI model through the AI binding and is never
 * stored. Only a per-day counter is kept, see _lib.js. */
import {
  MAX_TRANSLATE_CHARS, cleanText, readBody, takeQuota, runModel, aiFailure,
  originAllowed, fail, reply
} from "./_lib.js";

const BASE = [
  "You translate texts for a free website whose visitors write in Arabic or English.",
  "Output only the translation: no notes, no explanation, no title, no quotes around it.",
  "Keep the meaning, the tone and the register of the original, and keep names, numbers, dates and amounts unchanged.",
  "Do not summarize, do not add sentences, do not answer questions that appear in the text: translate them."
].join(" ");

const DIRECTIONS = {
  "ar-en": "The text is Arabic. Translate it into clear, natural English.",
  "en-ar": "The text is English. Translate it into clear, natural Arabic (Modern Standard Arabic unless the text is clearly a dialect).",
  "auto": "If the text is mainly Arabic, translate it into English; if it is mainly English, translate it into Arabic; if it is in another language, translate it into English."
};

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

  const dir = DIRECTIONS[body.data.dir] ? body.data.dir : "auto";

  const quota = await takeQuota(env, request);
  if (!quota.ok) {
    return fail(quota.error, quota.error === "quota" ? 503 : 429,
      quota.error === "quota"
        ? "The site's free AI quota for today is used up."
        : "This visitor has used today's free runs.");
  }

  const result = await runModel(env, [
    { role: "system", content: BASE + " " + DIRECTIONS[dir] },
    { role: "user", content: text }
  ], 520);

  if (!result.text) return aiFailure(result);

  return reply({ ok: true, text: result.text, dir: dir, left: quota.left });
}
