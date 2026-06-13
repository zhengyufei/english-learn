# -*- coding: utf-8 -*-
# 通用分词/过滤：读 OCR/文本 -> 分词/去重/大小写整理 -> 多信号过滤 -> 输出词表 JSON
# 用法：python filter_words.py <in.txt> <out_words.json> [report.txt]
# 过滤同 NCE1：词典已知 + 出现过小写形态 + 长度>=3(+常用2字母白名单) + 词频/书频
import re, json, os, sys
from collections import Counter
from spellchecker import SpellChecker
from wordfreq import zipf_frequency

IN = sys.argv[1]
OUT = sys.argv[2]
REPORT = sys.argv[3] if len(sys.argv) > 3 else os.path.splitext(OUT)[0] + "_report.txt"

WHITELIST2 = {"a", "i", "am", "an", "as", "at", "be", "by", "do", "go", "he",
              "if", "in", "is", "it", "me", "my", "no", "of", "on", "or",
              "ox", "so", "to", "up", "us", "we"}
RESCUE_CAP = {
    "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday",
    "january", "february", "march", "april", "june", "july", "august",
    "september", "october", "november", "december",
    "english", "french", "german", "chinese", "japanese", "italian", "spanish",
    "swedish", "danish", "russian", "american", "british", "australian",
}

text = open(IN, encoding="utf-8").read()
text = re.sub(r"=====\s*PAGE\s*\d+\s*=====", " ", text)
tokens = re.findall(r"[A-Za-z]+", text)
total, lower = Counter(), Counter()
for t in tokens:
    total[t.lower()] += 1
    if t.islower():
        lower[t.lower()] += 1

spell = SpellChecker()
cands = {w for w in total if len(w) >= 2 or w in WHITELIST2}
known = spell.known(cands)

def keep(w):
    if w in WHITELIST2:
        return total[w] >= 2
    if w in RESCUE_CAP:
        return total[w] >= 1
    if len(w) < 3 or lower[w] < 1:
        return False
    return zipf_frequency(w, "en") >= 2.3 or lower[w] >= 2

words = sorted(w for w in known if keep(w))
with open(OUT, "w", encoding="utf-8") as f:
    json.dump([{"word": w} for w in words], f, ensure_ascii=False, indent=0)
with open(REPORT, "w", encoding="utf-8") as f:
    f.write(f"in={IN}\nraw_tokens={len(tokens)} dict_known={len(known)} KEPT={len(words)}\n\n")
    f.write("KEPT sample (first 120):\n" + " ".join(words[:120]) + "\n")
print(f"{IN}: KEPT {len(words)} -> {OUT}")
