# -*- coding: utf-8 -*-
# 对整本 PDF 逐页 OCR，输出纯文本到 tools/nce1_ocr.txt
import fitz, subprocess, tempfile, os, sys, time

PDF = r"F:\code\New_Concept_English\新概念课文1-4PDF\新概念1.pdf"
TESS = os.path.expanduser(r"~\scoop\shims\tesseract.exe")
OUT = os.path.join(os.path.dirname(__file__), "nce1_ocr.txt")

def ocr_page(page, dpi=300):
    pix = page.get_pixmap(dpi=dpi)
    with tempfile.TemporaryDirectory() as td:
        png = os.path.join(td, "p.png")
        pix.save(png)
        out = os.path.join(td, "o")
        subprocess.run([TESS, png, out, "-l", "eng", "--psm", "3"],
                       check=True, capture_output=True)
        with open(out + ".txt", encoding="utf-8") as f:
            return f.read()

doc = fitz.open(PDF)
n = doc.page_count
t0 = time.time()
with open(OUT, "w", encoding="utf-8") as fout:
    for i in range(n):
        try:
            txt = ocr_page(doc[i])
        except Exception as e:
            txt = ""
            print(f"page {i} ERROR {e}", flush=True)
        fout.write(f"\n===== PAGE {i} =====\n")
        fout.write(txt)
        if (i + 1) % 10 == 0 or i == n - 1:
            print(f"  {i+1}/{n} pages  ({time.time()-t0:.0f}s)", flush=True)
print(f"DONE -> {OUT}  total {time.time()-t0:.0f}s", flush=True)
