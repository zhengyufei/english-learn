# -*- coding: utf-8 -*-
# 读 OCR 文本 -> 分词/去重/大小写整理 -> 多信号过滤 -> data/nce1_words.json
#
# 过滤信号：
#   1) 词典已知（pyspellchecker）
#   2) 出现过"小写形态" —— 内容词会小写出现在句中；人名/缩写几乎总大写，借此剔除
#   3) 长度>=3（剔除海量 2 字母 OCR 碎片），但放行常见 2 字母真词白名单
#   4) 词频 zipf>=2.3 或 在书中小写出现>=2 次（既挡 junk 又救回 bookcase/toothache 这类真生词）
import re, json, os
from collections import Counter
from spellchecker import SpellChecker
from wordfreq import zipf_frequency

HERE = os.path.dirname(__file__)
OCR = os.path.join(HERE, "nce1_ocr.txt")
OUT = os.path.join(HERE, "..", "data", "nce1_words.json")
REPORT = os.path.join(HERE, "tokenize_report.txt")

WHITELIST2 = {"a", "i", "am", "an", "as", "at", "be", "by", "do", "go", "he",
              "if", "in", "is", "it", "me", "my", "no", "of", "on", "or",
              "ox", "so", "to", "up", "us", "we"}

# 始终大写但确属生词的常用专名（星期/月份/语言/国籍）—— 小写入库
RESCUE_CAP = {
    "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday",
    "january", "february", "march", "april", "june", "july", "august",
    "september", "october", "november", "december",
    "english", "french", "german", "chinese", "japanese", "italian", "spanish",
    "swedish", "danish", "russian", "american", "british", "australian",
}

text = open(OCR, encoding="utf-8").read()
text = re.sub(r"=====\s*PAGE\s*\d+\s*=====", " ", text)  # 去掉自加的页标记
tokens = re.findall(r"[A-Za-z]+", text)
total = Counter()   # 全部出现（按小写键）
lower = Counter()   # 仅小写形态出现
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
    if len(w) < 3:
        return False
    if lower[w] < 1:            # 从未小写出现 -> 极可能是人名/缩写
        return False
    z = zipf_frequency(w, "en")
    return z >= 2.3 or lower[w] >= 2

words = sorted(w for w in known if keep(w))
dropped_names = sorted((w for w in known if len(w) >= 3 and lower[w] == 0),
                       key=lambda w: -total[w])

with open(OUT, "w", encoding="utf-8") as f:
    json.dump([{"word": w} for w in words], f, ensure_ascii=False, indent=0)

# 频次排序清单，驱动"高频优先"的拆解补全
RANKED = os.path.join(HERE, "..", "data", "nce1_ranked.json")
with open(RANKED, "w", encoding="utf-8") as f:
    json.dump([{"word": w, "count": total[w]} for w in sorted(words, key=lambda x: -total[x])],
              f, ensure_ascii=False, indent=0)

with open(REPORT, "w", encoding="utf-8") as f:
    f.write(f"raw_tokens={len(tokens)} dict_known={len(known)} KEPT={len(words)}\n\n")
    f.write(f"--- KEPT sample A-* (first 140) ---\n{' '.join(words[:140])}\n\n")
    f.write(f"--- KEPT sample middle ---\n{' '.join(words[len(words)//2:len(words)//2+140])}\n\n")
    f.write(f"--- dropped as NAME/缩写 (never lowercase), by freq (first 80) ---\n")
    f.write(" ".join(f"{w}({total[w]})" for w in dropped_names[:80]) + "\n")

print("KEPT", len(words), "-> see tokenize_report.txt")
