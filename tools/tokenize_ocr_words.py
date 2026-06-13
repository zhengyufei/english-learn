# -*- coding: utf-8 -*-
import argparse
import json
import os
import re
from collections import Counter

from spellchecker import SpellChecker
from wordfreq import zipf_frequency


WHITELIST2 = {
    "a", "i", "am", "an", "as", "at", "be", "by", "do", "go", "he",
    "if", "in", "is", "it", "me", "my", "no", "of", "on", "or",
    "ox", "so", "to", "up", "us", "we",
}

RESCUE_CAP = {
    "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday",
    "january", "february", "march", "april", "june", "july", "august",
    "september", "october", "november", "december",
    "english", "french", "german", "chinese", "japanese", "italian", "spanish",
    "swedish", "danish", "russian", "american", "british", "australian",
}


def keep_word(word, total, lower):
    if word in WHITELIST2:
        return total[word] >= 2
    if word in RESCUE_CAP:
        return total[word] >= 1
    if len(word) < 3:
        return False
    if lower[word] < 1:
        return False
    z = zipf_frequency(word, "en")
    return z >= 2.3 or lower[word] >= 2


def main():
    parser = argparse.ArgumentParser(description="Tokenize OCR text into importable word JSON.")
    parser.add_argument("input", help="OCR text path")
    parser.add_argument("output", help="output JSON path")
    parser.add_argument("--ranked", help="ranked JSON path")
    parser.add_argument("--report", help="report path")
    parser.add_argument("--rejected", help="rejected words path")
    args = parser.parse_args()

    text = open(args.input, encoding="utf-8").read()
    text = re.sub(r"=====\s*PAGE\s*\d+\s*=====", " ", text)
    tokens = re.findall(r"[A-Za-z]+", text)

    total = Counter()
    lower = Counter()
    for token in tokens:
        word = token.lower()
        total[word] += 1
        if token.islower():
            lower[word] += 1

    spell = SpellChecker()
    candidates = {w for w in total if len(w) >= 2 or w in WHITELIST2}
    known = spell.known(candidates)
    words = sorted(w for w in known if keep_word(w, total, lower))
    dropped_names = sorted(
        (w for w in known if len(w) >= 3 and lower[w] == 0),
        key=lambda w: -total[w],
    )

    os.makedirs(os.path.dirname(os.path.abspath(args.output)), exist_ok=True)
    with open(args.output, "w", encoding="utf-8") as f:
        json.dump([{"word": w} for w in words], f, ensure_ascii=False, indent=0)

    if args.ranked:
        os.makedirs(os.path.dirname(os.path.abspath(args.ranked)), exist_ok=True)
        ranked = [{"word": w, "count": total[w]} for w in sorted(words, key=lambda x: -total[x])]
        with open(args.ranked, "w", encoding="utf-8") as f:
            json.dump(ranked, f, ensure_ascii=False, indent=0)

    if args.report:
        os.makedirs(os.path.dirname(os.path.abspath(args.report)), exist_ok=True)
        with open(args.report, "w", encoding="utf-8") as f:
            f.write(f"raw_tokens={len(tokens)} dict_known={len(known)} KEPT={len(words)}\n\n")
            f.write(f"--- KEPT sample A-* (first 140) ---\n{' '.join(words[:140])}\n\n")
            mid = len(words) // 2
            f.write(f"--- KEPT sample middle ---\n{' '.join(words[mid:mid + 140])}\n\n")
            f.write("--- dropped as NAME/缩写 (never lowercase), by freq (first 120) ---\n")
            f.write(" ".join(f"{w}({total[w]})" for w in dropped_names[:120]) + "\n")

    if args.rejected:
        os.makedirs(os.path.dirname(os.path.abspath(args.rejected)), exist_ok=True)
        with open(args.rejected, "w", encoding="utf-8") as f:
            for word in dropped_names:
                f.write(f"{word}\t{total[word]}\n")

    print(f"KEPT {len(words)} -> {args.output}")


if __name__ == "__main__":
    main()
