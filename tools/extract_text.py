# -*- coding: utf-8 -*-
# 文本版 PDF 直接抽取文字。用法：python extract_text.py <pdf> <out.txt>
import fitz, sys
PDF, OUT = sys.argv[1], sys.argv[2]
doc = fitz.open(PDF)
with open(OUT, "w", encoding="utf-8") as f:
    for i in range(doc.page_count):
        f.write(f"\n===== PAGE {i} =====\n" + doc[i].get_text())
print(f"DONE -> {OUT}  pages={doc.page_count}")
