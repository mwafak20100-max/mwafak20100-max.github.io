# AdSense setup steps (repo-side, ready to install)

The site is prepared for AdSense. Three things are needed from the AdSense
account itself, because they contain the publisher ID, and the publisher ID
only exists after mwafak creates the account.

1. **ads.txt** - open `ads.txt` at the repo root and replace the commented
   example line with the real one:
   `google.com, pub-<your publisher id>, DIRECT, f08c47fec0942fa0`
   AdSense shows exactly this line under Sites -> ads.txt.

2. **Site verification** - AdSense verifies ownership either by the ads.txt
   line above or by a script in the home page head. The snippet belongs in
   `index.html` (and `en/index.html`) just before `</head>`:
   `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-<id>" crossorigin="anonymous"></script>`
   Do not paste a placeholder: a wrong ID does nothing.

3. **Consent (EEA/UK/CH)** - Google requires a certified consent management
   platform before serving personalised ads to European visitors. AdSense's
   own "Privacy & messaging" panel provides one free; turn it on before the
   first European visit.

## Placement rules this site already follows

- One ad box per page, never two.
- The box sits after the first block of real content, never above it.
- Tool pages that promise "the file never leaves your device" load nothing
  from another domain. If AdSense is added there, that promise changes.
- Download pages (`/s/...`) are `noindex` and carry no AdSense: a page with
  no content is not an AdSense page.

## Before submitting

- Decide about the third-party networks (Adsterra, HilltopAds). Their
  creatives are not filtered by Google's policies, and adult or gambling
  creatives on the same page as AdSense are a policy risk.
- The books library is public domain, recorded row by row in
  `books/licenses.csv`; the only work flagged as not public domain was
  removed.
