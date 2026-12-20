/* POST /ai/api/summarize  { text: "..." }  ->  { ok: true, text: "..." }
 *
 * The text is read by a Workers AI model through the AI binding and is never
 * stored. Only a per-day counter is kept, see _lib.js. */
import {
  MAX_SUMMARY_CHARS, cleanText, readBody, takeQuota, runModel, aiFailure,
  originAllowed, fail, reply
} from "./_lib.js";

const SYSTEM = [
  "You summarize a text for a free website whose visitors write in Arabic or English.",
  "Answer in the SAME language as the text: Arabic text gets an Arabic summary, English text gets an English one.",
  "Write plain text only: no title, no markdown, no bullet characters, no line like \"Here is a summary\".",
  "Give 3 to 6 short lines, or one paragraph of at most 90 words.",
  "Keep every name, number, date and amount exactly as it appears in the text.",
  "Use only what the text says. Never add facts, opinions or advice that are not in it.",
  "If the text is already short, tighten it instead of inventing anything."
].join(" ");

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
  if (raw.length > MAX_SUMMARY_CHARS) return fail("too_long", 400, "The text is longer than the limit.");

  const text = cleanText(raw, MAX_SUMMARY_CHARS);
  if (!text) return fail("empty", 400, "No usable text was sent.");

  const quota = await takeQuota(env, request);
  if (!quota.ok) {
    return fail(quota.error, quota.error === "quota" ? 503 : 429,
      quota.error === "quota"
        ? "The site's free AI quota for today is used up."
        : "This visitor has used today's free runs.");
  }

  const result = await runModel(env, [
    { role: "system", content: SYSTEM },
    { role: "user", content: text }
  ], 300);

  if (!result.text) return aiFailure(result);

  return reply({ ok: true, text: result.text, left: quota.left });
}
