# -*- coding: utf-8 -*-
import argparse
import os
import subprocess
import sys
import tempfile
import time

import fitz


def default_tesseract():
    scoop = os.path.expanduser(r"~\scoop\shims\tesseract.exe")
    return scoop if os.path.exists(scoop) else "tesseract"


def ocr_page(page, tesseract, lang, dpi, psm):
    pix = page.get_pixmap(dpi=dpi)
    with tempfile.TemporaryDirectory() as td:
        png = os.path.join(td, "page.png")
        out = os.path.join(td, "ocr")
        pix.save(png)
        subprocess.run(
            [tesseract, png, out, "-l", lang, "--psm", str(psm)],
            check=True,
            capture_output=True,
        )
        with open(out + ".txt", encoding="utf-8") as f:
            return f.read()


def main():
    parser = argparse.ArgumentParser(description="OCR a scanned PDF to UTF-8 text.")
    parser.add_argument("pdf", help="PDF path")
    parser.add_argument("out", help="output text path")
    parser.add_argument("--dpi", type=int, default=260)
    parser.add_argument("--psm", type=int, default=6)
    parser.add_argument("--lang", default="eng")
    parser.add_argument("--tesseract", default=default_tesseract())
    args = parser.parse_args()

    doc = fitz.open(args.pdf)
    os.makedirs(os.path.dirname(os.path.abspath(args.out)), exist_ok=True)

    start = time.time()
    with open(args.out, "w", encoding="utf-8") as fout:
        for i, page in enumerate(doc):
            try:
                text = ocr_page(page, args.tesseract, args.lang, args.dpi, args.psm)
            except Exception as e:
                text = ""
                print(f"page {i} ERROR {e}", flush=True)
            fout.write(f"\n===== PAGE {i} =====\n")
            fout.write(text)
            if (i + 1) % 10 == 0 or i == doc.page_count - 1:
                elapsed = time.time() - start
                print(f"{i + 1}/{doc.page_count} pages ({elapsed:.0f}s)", flush=True)

    print(f"DONE -> {args.out} total {time.time() - start:.0f}s", flush=True)


if __name__ == "__main__":
    try:
        main()
    except BrokenPipeError:
        sys.exit(1)
