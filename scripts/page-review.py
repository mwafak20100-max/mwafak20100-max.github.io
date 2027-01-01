#!/usr/bin/env python3
"""AI review gate for the site's pages.

Reads the visible text of one or more HTML pages, asks Workers AI to look for
the problems a visitor would be harmed by, and prints a short report. The
point is to catch a wrong claim or a promise the page does not keep before a
visitor does, not to argue about wording.

Usage, by hand on one page (this is what an agent runs before pushing):

    CF_ACCOUNT_ID=... CF_API_TOKEN=... python3 scripts/page-review.py merge-pdf/index.html

Usage, in the workflow (see .github/workflows/ai-page-review.yml):

    python3 scripts/page-review.py --changed "$BEFORE"      # pages changed in a push
    python3 scripts/page-review.py --all --max-pages 300 --rotate   # weekly slice

Exit code is 1 only when a page has a blocking finding. A page that could not
be reviewed (no credentials, the model is down, the daily quota is spent) is
reported and does not fail the run: a review that did not happen must not look
like a page that passed.
"""

import argparse
import concurrent.futures
import datetime
import json
import os
import re
import sys
import time
import urllib.error
import urllib.request
from html import unescape

API = "https://api.cloudflare.com/client/v4/accounts/{account}/ai/run/{model}"
DEFAULT_MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast"
FALLBACK_MODELS = ["@cf/meta/llama-3.1-8b-instruct"]

# A page shorter than this is a redirect or a verification file, not content.
MIN_TEXT = 200
# What one page's text may cost: the whole visible text if it fits, otherwise
# the first part of it (the top of a page carries the claims that matter).
PAGE_CHARS = 4500
# Text per model call. Small enough that one call answers quickly and cheaply,
# large enough that the prompt is paid once for several pages.
CALL_CHARS = 16000
PAGES_PER_CALL = 4

# The categories that fail the run. Anything else the model says is printed as
# a note and never fails a deploy.
BLOCKING = {
    "unsupported_claim": "a claim the page cannot back up",
    "broken_promise": "a promise the page does not keep",
    "arabic_wrong": "Arabic that reads wrong or mixes register badly",
    "machine_english": "English that reads machine-written",
    "heading": "a broken heading",
    "distrust": "something that would make a visitor distrust the page",
}

# The site must never name a country in public text, so a suggested fix that
# would add one is held back instead of being handed to someone to apply.
COUNTRY_WORDS = [
    "Egypt", "Egyptian", "Saudi", "Emirates", "Emirati", "Qatar", "Kuwait",
    "Bahrain", "Oman", "Jordan", "Lebanon", "Syria", "Iraq", "Turkey",
    "Israel", "Palestine", "Libya", "Sudan", "Tunisia", "Algeria", "Morocco",
    "Yemen", "America", "American", "USA", "Britain", "British", "England",
    "France", "Germany", "Italy", "Spain", "Russia", "China", "Japan", "India",
    "Pakistan", "Nigeria", "Kenya", "Canada", "Australia", "Brazil", "Mexico",
    "مصر", "مصري", "السعودية", "سعودي", "الإمارات", "إماراتي", "قطر", "قطري",
    "الكويت", "كويتي", "البحرين", "عمان", "الأردن", "أردني", "لبنان", "سوريا",
    "العراق", "تركيا", "فلسطين", "ليبيا", "السودان", "تونس", "الجزائر",
    "المغرب", "اليمن", "أمريكا", "بريطانيا", "فرنسا", "ألمانيا", "إيطاليا",
    "إسبانيا", "روسيا", "الصين", "اليابان", "الهند", "باكستان", "نيجيريا",
    "كينيا", "كندا", "أستراليا", "البرازيل", "المكسيك",
]

SYSTEM_PROMPT = """You are the pre-publish reviewer for a free online tools website. You get the
visible text of one or more pages. Report only problems a careful visitor would call wrong.

Before you report anything, ask: if this is false, would a visitor be misled about what the
tool does, about their privacy or safety, or about a number they might repeat to someone?
If not, do not report it.

Categories, and nothing else:

- unsupported_claim: a statement about the world or about how well the product works that the
  page gives nothing to support, and that a visitor could be misled by: how many people use it,
  how accurate or fast it is compared with something else, that it works for every file, phone
  or browser, a privacy or security guarantee, a statistic, a comparison with another product.
- broken_promise: the page promises something the page itself contradicts. For example
  "no upload" while the page sends the file or the text to a server, "no account" while it
  asks for a sign-in, "unlimited" while it states a limit.
- arabic_wrong: Arabic a reader would stumble over: ungrammatical, wrong word order, a word
  used with the wrong meaning, a sentence that is not real Arabic, or one passage in Egyptian
  dialect sitting inside a formal page. Not a terminology choice, not formatting, not the
  difference between two entries on the page.
- machine_english: English that reads machine-written: filler, empty marketing, a sentence
  that says nothing, phrasing a native writer would not use.
- heading: a heading that is missing, empty, out of order, or does not describe the text
  under it.
- distrust: anything that would make a careful visitor distrust the page: fake precision,
  invented statistics, placeholder text left in, contradictory numbers, a promise of a
  result nobody can guarantee.

Never report:
- anything about how a list is written: an author page or a catalogue that repeats the same
  label, category name or layout for every item is not a finding, and a repeated label is not
  a contradiction;
- a title, a tagline or a headline that says the thing is good or useful, with no figure,
  guarantee or comparison in it ("gifts that actually get used", "tools you will love");
- a target or a goal the tool helps the user reach ("compress to under 100 KB", "60-90%
  smaller at quality 80", "as many pages as your phone can hold"): that describes the
  feature, it is not a claim about results;
- a speed word in a heading or a button ("in a second", "instantly", "fast");
- style preferences, tone, length, layout, SEO, ads, or wording you would merely have
  written differently;
- a general statement with no figure, promise or guarantee in it;
- anything you cannot quote word for word from the page.

"quote" must be copied exactly from the page text, at most 12 words, so the reviewer can
find it. A finding whose quote is not on the page is thrown away.
Never suggest adding a country name or a nationality: the site must not name a country.
Answer with JSON only, in this shape and nothing else:
{"pages":[{"id":"<id>","findings":[{"category":"<category>","quote":"<exact words from the page>","fix":"<one short sentence>"}]}]}"""


def strip_html(raw):
    """Visible text of a page, plus its headings and its title."""
    s = raw
    s = re.sub(r"<!--.*?-->", " ", s, flags=re.S)
    for tag in ("script", "style", "noscript", "template", "svg", "iframe"):
        s = re.sub(r"<%s\b.*?</%s>" % (tag, tag), " ", s, flags=re.S | re.I)
    # The site navigation and the breadcrumb strip are on every page and are
    # not what a page claims, so they are dropped before the text is measured.
    s = re.sub(r"<nav\b.*?</nav>", " ", s, flags=re.S | re.I)
    s = re.sub(r"<div class=\"(sitebar|sitenav)\".*?</div>", " ", s, flags=re.S | re.I)
    s = re.sub(r"<p class=\"crumbs\".*?</p>", " ", s, flags=re.S | re.I)

    headings = []
    for m in re.finditer(r"<h([1-6])\b[^>]*>(.*?)</h\1>", s, flags=re.S | re.I):
        text = re.sub(r"<[^>]+>", " ", m.group(2))
        headings.append((int(m.group(1)), " ".join(unescape(text).split())))
    # A heading is counted once even though the bilingual pages carry it twice.
    body = re.sub(r"<[^>]+>", " ", s)
    body = unescape(body)
    body = re.sub(r"[ \t\r\f\v]+", " ", body)
    body = re.sub(r"\n\s*\n+", "\n", body)
    lines = [ln.strip() for ln in body.split("\n")]
    text = "\n".join([ln for ln in lines if ln])
    return text, headings


def heading_filled_by_script(raw, headings, script_ids):
    """True when every empty heading carries an id the page's script writes into."""
    empties = [h for h in headings if not h[1]]
    if not empties:
        return False
    ids = re.findall(r'<h[1-6][^>]*\bid="([\w-]+)"[^>]*>\s*</h[1-6]>', raw)
    return bool(ids) and all(i in script_ids for i in ids)


def page_record(path):
    with open(path, "r", encoding="utf-8", errors="replace") as fh:
        raw = fh.read()
    text, headings = strip_html(raw)
    title = ""
    m = re.search(r"<title[^>]*>(.*?)</title>", raw, flags=re.S | re.I)
    if m:
        title = " ".join(unescape(re.sub(r"<[^>]+>", " ", m.group(1))).split())
    desc = ""
    m = re.search(r'<meta[^>]+name="description"[^>]+content="([^"]*)"', raw, flags=re.I)
    if m:
        desc = " ".join(unescape(m.group(1)).split())

    findings = []

    # Deterministic heading check. The bilingual pages hold one <h1> per
    # language, so a repeated level-1 heading is fine; a page with no level-1
    # heading, an empty heading, or a jump from h2 to h4 is not.
    if headings:
        levels = [h[0] for h in headings]
        if 1 not in levels:
            findings.append({
                "category": "heading",
                "quote": headings[0][1][:80],
                "fix": "The page has no h1; make its first heading a level-1 heading.",
            })
        # A heading the page's own script fills in later (a category title,
        # for example) is empty in the HTML and is not a broken heading.
        script_ids = set(re.findall(r"getElementById\(\s*[\"']([\w-]+)", raw))
        for i, (level, text_h) in enumerate(headings):
            if not text_h and heading_filled_by_script(raw, headings, script_ids):
                findings.append({"category": "heading", "quote": "(empty)",
                                 "fix": "An empty h%d heading is in the page; fill it in or drop it." % level})
            if i and level > headings[i - 1][0] + 1 and level > 2:
                findings.append({
                    "category": "heading",
                    "quote": text_h[:80],
                    "fix": "Heading level jumps from h%d to h%d here; use the next level down." % (
                        headings[i - 1][0], level),
                })

    # A "nothing is uploaded" promise next to a file being posted is the exact
    # mistake this gate exists to catch, so it is checked here as well as by
    # the model, which cannot see the page's JavaScript.
    lowered = text.lower()
    promises_no_upload = any(p in lowered for p in (
        "never uploaded", "nothing is uploaded", "is not uploaded", "no upload",
        "never leaves your device", "never leaves your phone",
    )) or any(p in text for p in ("مفيش رفع", "لا يتم رفع", "مش بيتعمل رفع", "بدون رفع", "مش بيسيب جهازك"))
    posts_a_file = bool(re.search(r"formData\.append\(", raw)) and bool(re.search(r"fetch\(", raw))
    file_upload_evidence = posts_a_file and not re.search(r"formData\.append\([^)]*(blob|text|json)", raw, flags=re.I)
    if promises_no_upload and file_upload_evidence:
        findings.append({
            "category": "broken_promise",
            "quote": "the page says nothing is uploaded",
            "fix": "The page promises nothing is uploaded but its script builds a FormData body and posts it; "
                   "either remove the claim or stop sending the file.",
        })

    return {
        "path": path,
        "title": title,
        "description": desc,
        "text": text,
        "headings": headings,
        "findings": findings,
    }


def local_findings_are_blocking(page):
    return [f for f in page["findings"] if f.get("category") in BLOCKING]


def adds_country(text, page_text):
    for word in COUNTRY_WORDS:
        if re.search(r"(?<![\w\u0600-\u06ff])" + re.escape(word) + r"(?![\w\u0600-\u06ff])", text, re.I):
            if not re.search(r"(?<![\w\u0600-\u06ff])" + re.escape(word) + r"(?![\w\u0600-\u06ff])",
                             page_text, re.I):
                return word
    return ""


def pick_text(result):
    if not result:
        return ""
    if isinstance(result, str):
        return result.strip()
    if isinstance(result.get("response"), str):
        return result["response"].strip()
    inner = result.get("result")
    if isinstance(inner, dict) and isinstance(inner.get("response"), str):
        return inner["response"].strip()
    choices = result.get("choices")
    if isinstance(choices, list) and choices:
        msg = choices[0].get("message") or {}
        if isinstance(msg.get("content"), str):
            return msg["content"].strip()
        if isinstance(choices[0].get("text"), str):
            return choices[0]["text"].strip()
    return ""


def norm(text):
    """Text reduced to comparable words: no punctuation, no Arabic marks, one space."""
    text = text.replace("\u200f", "").replace("\u200e", "").replace("\u0640", "")
    text = re.sub(r"[^\w\u0600-\u06ff]+", " ", text, flags=re.U)
    return " ".join(text.lower().split())


def quote_found(quote, page_text):
    """A finding must point at words that are really on the page. This is what
    keeps the model from inventing a problem the page never had."""
    q = norm(quote)
    if not q:
        return False
    t = norm(page_text)
    if q in t:
        return True
    words = q.split()
    for n in (8, 6, 4):
        if len(words) >= n and " ".join(words[:n]) in t:
            return True
    return False


def parse_json(text):
    """The model answers with JSON; a stray fence or a sentence around it is
    tolerated rather than thrown away."""
    if not text:
        return None
    body = re.sub(r"^\s*```[a-z]*\s*", "", text.strip())
    body = re.sub(r"\s*```\s*$", "", body)
    start = body.find("{")
    end = body.rfind("}")
    if start < 0 or end <= start:
        return None
    try:
        return json.loads(body[start:end + 1])
    except ValueError:
        return None


def call_model(account, token, model, messages, max_tokens, timeout=90):
    url = API.format(account=account, model=model)
    payload = json.dumps({
        "messages": messages,
        "max_tokens": max_tokens,
        "temperature": 0.1,
    }).encode("utf-8")
    req = urllib.request.Request(url, data=payload, method="POST")
    req.add_header("authorization", "Bearer " + token)
    req.add_header("content-type", "application/json")
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    if data.get("success") is False:
        raise RuntimeError(str(data.get("errors"))[:300])
    return pick_text(data.get("result"))


def review_batch(account, token, models, batch):
    """One call for a few pages. Returns ({id: [findings]}, error string, dropped)."""
    texts = dict((p["id"], p["text"]) for p in batch)
    dropped = 0
    parts = []
    for page in batch:
        text = page["text"][:PAGE_CHARS]
        if len(page["text"]) > PAGE_CHARS:
            text += "\n[text cut here; the rest of the page was not sent]"
        parts.append("--- page id=%s path=%s\n%s" % (page["id"], page["path"], text))
    messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": "\n\n".join(parts)},
    ]
    last = ""
    for model in models:
        try:
            answer = call_model(account, token, model, messages, 900)
        except urllib.error.HTTPError as exc:
            last = "HTTP %s from %s" % (exc.code, model)
            if exc.code in (401, 403):
                return {}, "the Workers AI token was refused (" + last + ")", 0
            if exc.code == 429:
                time.sleep(20)
                try:
                    answer = call_model(account, token, model, messages, 900)
                except Exception:
                    return {}, "the model is rate limiting this account (HTTP 429)", 0
                parsed = parse_json(answer)
                if parsed and isinstance(parsed.get("pages"), list):
                    found = {}
                    for row in parsed["pages"]:
                        if not isinstance(row, dict):
                            continue
                        items = []
                        for f in row.get("findings") or []:
                            if not isinstance(f, dict):
                                continue
                            cat = str(f.get("category", "")).strip().lower()
                            fix = " ".join(str(f.get("fix", "")).split())
                            quote = " ".join(str(f.get("quote", "")).split())
                            if not fix or not quote_found(quote, texts.get(str(row.get("id", "")), "")):
                                dropped += 1
                                continue
                            items.append({"category": cat, "quote": quote[:120], "fix": fix[:300]})
                        found[str(row.get("id", ""))] = items
                    return found, "", dropped
                return {}, "the model is rate limiting this account (HTTP 429)", 0
            continue
        except Exception as exc:  # network, timeout, bad JSON
            last = "%s: %s" % (model, str(exc)[:200])
            continue
        parsed = parse_json(answer)
        if not parsed or not isinstance(parsed.get("pages"), list):
            last = "no usable JSON from " + model
            continue
        found = {}
        for row in parsed["pages"]:
            if not isinstance(row, dict):
                continue
            pid = str(row.get("id", ""))
            items = []
            for f in row.get("findings") or []:
                if not isinstance(f, dict):
                    continue
                cat = str(f.get("category", "")).strip().lower()
                fix = " ".join(str(f.get("fix", "")).split())
                quote = " ".join(str(f.get("quote", "")).split())
                if not fix or not quote_found(quote, texts.get(pid, "")):
                    dropped += 1
                    continue
                items.append({"category": cat, "quote": quote[:120], "fix": fix[:300]})
            found[pid] = items
        return found, "", dropped
    return {}, "the model did not answer (" + last + ")", 0


def gather_pages(args):
    paths = []
    if args.changed:
        paths.extend(changed_pages(args.changed))
    for p in args.paths:
        paths.append(p)
    if args.all or not paths:
        paths.extend(all_pages())
    seen = set()
    out = []
    for p in paths:
        p = p.strip().lstrip("./")
        if not p or p in seen:
            continue
        if not p.endswith(".html") or p.startswith("_partials/"):
            continue
        if not os.path.isfile(p):
            continue
        seen.add(p)
        out.append(p)
    out.sort()
    return out


def all_pages():
    out = []
    for root, dirs, files in os.walk("."):
        dirs[:] = [d for d in dirs if d not in (".git", "node_modules", ".github", "_partials")]
        for f in files:
            if f.endswith(".html"):
                out.append(os.path.join(root, f)[2:])
    return out


def changed_pages(base):
    """HTML pages touched by a push, from git. Falls back to the last commit."""
    def run(cmd):
        try:
            return os.popen(cmd).read().split()
        except Exception:
            return []
    if base and not re.match(r"^0+$", base):
        out = run("git diff --name-only --diff-filter=AM %s HEAD -- '*.html'" % base)
        if out:
            return out
    return run("git show --pretty= --name-only HEAD -- '*.html'")


def main():
    ap = argparse.ArgumentParser(description="AI review of the site's pages before publishing.")
    ap.add_argument("paths", nargs="*", help="HTML files to review")
    ap.add_argument("--all", action="store_true", help="review every page (the weekly run)")
    ap.add_argument("--changed", metavar="BASE", help="review the pages changed since BASE (a push)")
    ap.add_argument("--max-pages", type=int, default=0, help="hard cap on pages in this run")
    ap.add_argument("--rotate", action="store_true", help="with --all, take this week's slice of the site")
    ap.add_argument("--part", type=int, default=0, help="with --parts, which slice of the site this run takes (1-based)")
    ap.add_argument("--parts", type=int, default=0, help="split the site into this many runs that together cover it")
    ap.add_argument("--budget-chars", type=int, default=600000, help="hard cap on characters sent to the model")
    ap.add_argument("--summary", metavar="PATH", help="write the markdown report here")
    ap.add_argument("--json-out", metavar="PATH", help="write the findings as JSON here")
    ap.add_argument("--jobs", type=int, default=1, help="model calls to run at once (default 1)")
    ap.add_argument("--strict", action="store_true",
                    help="fail when pages could not be reviewed, for the weekly run")
    ap.add_argument("--dry-run", action="store_true", help="extract and batch, call nothing")
    args = ap.parse_args()

    pages = gather_pages(args)
    records = []
    skipped = []
    for path in pages:
        try:
            rec = page_record(path)
        except OSError as exc:
            skipped.append((path, "could not be read: %s" % exc))
            continue
        if len(rec["text"]) < MIN_TEXT:
            skipped.append((path, "too little text to review"))
            continue
        records.append(rec)

    if args.parts and args.part:
        # Two runs a week, each taking every other page, cover the whole site
        # without either run pushing the free allowance too hard at once.
        records = records[args.part - 1::args.parts]
    if args.rotate and args.max_pages and len(records) > args.max_pages:
        week = datetime.date.today().isocalendar()[1]
        start = (week * args.max_pages) % len(records)
        rotated = records[start:] + records[:start]
        records = rotated[:args.max_pages]
    elif args.max_pages and len(records) > args.max_pages:
        records = records[:args.max_pages]

    for i, rec in enumerate(records):
        rec["id"] = "p%d" % (i + 1)

    # Batches: a few pages per call, never more text than CALL_CHARS.
    batches = []
    batch, chars = [], 0
    for rec in records:
        size = min(len(rec["text"]), PAGE_CHARS)
        if batch and (chars + size > CALL_CHARS or len(batch) >= PAGES_PER_CALL):
            batches.append(batch)
            batch, chars = [], 0
        batch.append(rec)
        chars += size
    if batch:
        batches.append(batch)

    account = os.environ.get("CF_ACCOUNT_ID", "").strip()
    token = os.environ.get("CF_API_TOKEN", "").strip()
    models = [m for m in [os.environ.get("CF_AI_MODEL", "").strip(), DEFAULT_MODEL] if m] + FALLBACK_MODELS

    problems = []
    if args.dry_run:
        problems.append("dry run: no page was sent to the model")
    elif not account or not token:
        problems.append("CF_ACCOUNT_ID or CF_API_TOKEN is not set, so no page was reviewed")

    sent_chars = 0
    unverified = 0

    # The character budget is spent in batch order, so a run that hits the cap
    # stops at a predictable place and the next run picks up from there.
    runnable = []
    for batch in batches:
        size = sum(min(len(r["text"]), PAGE_CHARS) for r in batch)
        if sent_chars + size > args.budget_chars:
            problems.append("stopped at the run's character budget (%d)" % args.budget_chars)
            break
        sent_chars += size
        runnable.append(batch)

    if not args.dry_run and account and token:
        def work(batch):
            found, err, dropped = review_batch(account, token, models, batch)
            if err and len(batch) > 1:
                # one page can upset a whole call; ask again for each page alone
                found, dropped = {}, 0
                for page in batch:
                    one, err2, lost = review_batch(account, token, models, [page])
                    if err2:
                        return batch, {}, err2, 0
                    found.update(one)
                    dropped += lost
                err = ""
            return batch, found, err, dropped

        jobs = max(1, args.jobs)
        if jobs == 1:
            results = [work(b) for b in runnable]
        else:
            with concurrent.futures.ThreadPoolExecutor(max_workers=jobs) as pool:
                results = list(pool.map(work, runnable))
        for batch, found, err, dropped in results:
            unverified += dropped
            if err:
                problems.append(err)
                continue
            for rec in batch:
                rec["findings"].extend(found.get(rec["id"], []))

    withheld = []
    for rec in records:
        kept = []
        for f in rec["findings"]:
            if f.get("category") not in BLOCKING and f.get("category") not in ("note", ""):
                f["category"] = "note"
            word = adds_country(f.get("fix", ""), rec["text"])
            if word:
                withheld.append((rec["path"], f.get("fix", ""), word))
                continue
            kept.append(f)
        rec["findings"] = kept

    failing = [r for r in records if any(f["category"] in BLOCKING for f in r["findings"])]
    noted = [r for r in records if r["findings"] and r not in failing]

    # Report
    out = []
    out.append("## AI page review")
    out.append("")
    reviewed = 0 if args.dry_run else sum(len(b) for b in runnable)
    out.append("%d page(s) sent to the model of %d picked up, %d with something to fix, %d with a note only, %d skipped, %d characters."
               % (reviewed, len(records), len(failing), len(noted), len(skipped), sent_chars))
    if unverified:
        out.append("")
        out.append("%d suggestion(s) were dropped because the words they quoted are not on the page."
                   % unverified)
    if problems:
        out.append("")
        for p in problems:
            out.append("- **Not reviewed:** %s" % p)
    out.append("")
    if failing:
        out.append("### Fix before the next change")
        out.append("")
        for rec in failing:
            out.append("- `%s`" % rec["path"])
            for f in rec["findings"]:
                if f["category"] in BLOCKING:
                    out.append("  - **%s**: %s%s" % (
                        f["category"], f["fix"],
                        (" (\"%s\")" % f["quote"]) if f["quote"] else ""))
        out.append("")
    if noted:
        out.append("### Notes, not blocking")
        out.append("")
        for rec in noted:
            out.append("- `%s`" % rec["path"])
            for f in rec["findings"]:
                out.append("  - %s: %s" % (f["category"], f["fix"]))
        out.append("")
    if skipped:
        out.append("### Skipped")
        out.append("")
        for path, why in skipped:
            out.append("- `%s`: %s" % (path, why))
        out.append("")
    if withheld:
        out.append("### Held back")
        out.append("")
        for path, fix, word in withheld:
            out.append("- `%s`: a suggestion would have added a country name to public text, so it is not shown."
                       % path)
        out.append("")
    report = "\n".join(out)

    print(report)
    summary_path = args.summary or os.environ.get("GITHUB_STEP_SUMMARY", "")
    if summary_path:
        with open(summary_path, "a", encoding="utf-8") as fh:
            fh.write(report + "\n")
    if args.json_out:
        with open(args.json_out, "w", encoding="utf-8") as fh:
            json.dump([{k: v for k, v in r.items() if k != "text"} for r in records], fh,
                      ensure_ascii=False, indent=2)

    for rec in failing:
        fixes = "; ".join(f["fix"] for f in rec["findings"] if f["category"] in BLOCKING)
        print("::error file=%s,line=1::%s" % (rec["path"], fixes.replace("\n", " ")[:900]))
    for p in problems:
        print("::warning::AI page review did not finish: %s" % p.replace("\n", " ")[:900])

    if failing:
        return 1
    if problems and args.strict:
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
