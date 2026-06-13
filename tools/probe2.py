# -*- coding: utf-8 -*-
import fitz, os
for name in ["新概念3.pdf", "新概念4.pdf"]:
    p = os.path.join(r"F:\code\New_Concept_English\新概念课文1-4PDF", name)
    if not os.path.exists(p):
        print(name, "NOT FOUND"); continue
    doc = fitz.open(p)
    txt0 = len(doc[0].get_text().strip())
    txt_mid = len(doc[doc.page_count // 2].get_text().strip())
    print(f"{name}: pages={doc.page_count} size={os.path.getsize(p)//1024}KB "
          f"text(p0)={txt0} text(mid)={txt_mid} img(p0)={len(doc[0].get_images())}")
