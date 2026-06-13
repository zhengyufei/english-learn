# -*- coding: utf-8 -*-
import fitz, sys
doc = fitz.open(r"F:\code\New_Concept_English\新概念课文1-4PDF\新概念1.pdf")
print("pages:", doc.page_count)
total = 0
for i in range(min(6, doc.page_count)):
    t = doc[i].get_text()
    total += len(t.strip())
    print(f"--- page {i} chars={len(t.strip())} images={len(doc[i].get_images())} ---")
    sys.stdout.write(t.strip()[:300] + "\n")
print("first6_text_chars:", total)
