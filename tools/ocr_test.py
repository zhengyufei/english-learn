# -*- coding: utf-8 -*-
import fitz, subprocess, tempfile, os, time, sys

PDF = r"F:\code\New_Concept_English\新概念课文1-4PDF\新概念1.pdf"
TESS = os.path.expanduser(r"~\scoop\shims\tesseract.exe")

def ocr_page(page, dpi=300):
    pix = page.get_pixmap(dpi=dpi)
    with tempfile.TemporaryDirectory() as td:
        png = os.path.join(td, "p.png")
        pix.save(png)
        out = os.path.join(td, "o")
        subprocess.run([TESS, png, out, "-l", "eng", "--psm", "6"],
                       check=True, capture_output=True)
        with open(out + ".txt", encoding="utf-8") as f:
            return f.read()

doc = fitz.open(PDF)
for i in [20, 30, 60]:
    t0 = time.time()
    txt = ocr_page(doc[i])
    dt = time.time() - t0
    print(f"===== page {i}  ({dt:.1f}s, {len(txt)} chars) =====")
    sys.stdout.buffer.write(txt[:600].encode("utf-8", "replace"))
    print("\n")
