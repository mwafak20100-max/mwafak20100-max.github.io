#!/usr/bin/env python3
"""Write the Arabic word list used to repair broken lam-alef ligatures.

Only words that contain an alef next to a lam can be produced by a ligature that
a PDF stored alef-first, so only those are kept: the page uses the list to tell
"لا" (a word) from "ال" (the article) without shipping a full dictionary.
"""
import re
import sys

AMBIGUOUS = re.compile(r'[\u0627\u0623\u0625\u0622]\u0644')
ARABIC_ONLY = re.compile(r'^[\u0621-\u064A\u0671-\u06D3]+$')

HEADER = """/* Arabic words that contain an alef next to a lam: the only words a broken
   lam-alef ligature can produce. Used to tell "لا" from "ال" in PDFs whose text
   layer stores the ligature alef-first. Generated from FrequencyWords ar_50k. */
"""


def main(source, target):
    words = []
    seen = set()
    with open(source, encoding='utf-8') as handle:
        for line in handle:
            parts = line.split()
            if not parts:
                continue
            word = parts[0]
            if word in seen or not ARABIC_ONLY.match(word) or not AMBIGUOUS.search(word):
                continue
            seen.add(word)
            words.append(word)
    body = HEADER + 'window.PDF2WORD_AR_WORDS = "' + ' '.join(words) + '";\n'
    with open(target, 'w', encoding='utf-8') as handle:
        handle.write(body)
    print('arabic words', len(words), 'bytes', len(body.encode()))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
