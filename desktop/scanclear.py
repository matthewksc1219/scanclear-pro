#!/usr/bin/env python3
"""掃得清 ScanClear Pro by LightSalt desktop: batch OCR (system Tesseract if present) + image-to-PDF/TXT.
Honest degradation: if tesseract is missing, OCR commands explain how to install it
instead of fabricating text. MIT."""
import argparse, json, os, re, shutil, subprocess, sys
VERSION = "1.1.0"
LANGS = {"tra": "chi_tra+eng", "sim": "chi_sim+eng", "eng": "eng"}

def extract_business_card(text):
    lines = [l.strip() for l in text.splitlines() if l.strip()]
    email = (re.search(r"[\w.+-]+@[\w-]+\.[\w.]+", text) or [None])[0] if re.search(r"[\w.+-]+@[\w-]+\.[\w.]+", text) else None
    m = re.search(r"(?:\+?852[\s-]?)?[2-9]\d{3}[\s-]?\d{4}", text)
    company = next((l for l in lines if re.search(r"有限公司|Limited|Ltd|Company|公司|集團|Group", l, re.I)), None)
    name = next((l for l in lines if l != company and "@" not in l and not re.search(r"\d{4}", l) and 2 <= len(l) <= 30), None)
    return {"name": name, "phone": m.group(0).strip() if m else None, "email": email, "company": company, "need_check": True}

def extract_receipt(text):
    m = re.search(r"(?:總額|合計|總計|Total|Amount Due|應付)[^\d$HK]*((?:HK\$|\$)?\s*[\d,]+\.\d{2})", text, re.I) or re.search(r"(?:HK\$|\$)\s*([\d,]+\.\d{2})", text)
    d = re.search(r"(\d{4}[-/]\d{1,2}[-/]\d{1,2}|\d{1,2}[-/]\d{1,2}[-/]\d{4})", text)
    lines = [l.strip() for l in text.splitlines() if l.strip()]
    return {"merchant": lines[0] if lines else None, "total": m.group(1).replace(" ", "") if m else None,
            "date": d.group(1) if d else None, "need_check": True}

def ocr_image(path, lang="tra"):
    exe = shutil.which("tesseract")
    if not exe:
        raise RuntimeError("找不到 Tesseract OCR 引擎。請安裝：Windows 用 UB-Mannheim tesseract 安裝包（勾選繁體中文）；"
                           "macOS: brew install tesseract tesseract-lang；Linux: sudo apt install tesseract-ocr tesseract-ocr-chi-tra。"
                           "未安裝前唔會假裝辨識。 / Tesseract not found; install it first. No fake OCR.")
    out = subprocess.run([exe, path, "stdout", "-l", LANGS.get(lang, lang)], capture_output=True, text=True)
    if out.returncode != 0:
        raise RuntimeError("Tesseract 失敗：" + out.stderr.strip()[:300])
    return out.stdout

def images_to_pdf(paths, out_path, texts=None):
    """Embed JPEGs (convert others via Pillow if available) into a simple PDF."""
    pages = []
    for i, p in enumerate(paths):
        data = open(p, "rb").read()
        if data[:2] != b"\xff\xd8":
            try:
                from PIL import Image
                import io
                im = Image.open(p).convert("RGB"); buf = io.BytesIO(); im.save(buf, "JPEG", quality=90)
                data = buf.getvalue(); w, h = im.size
            except Exception as e:
                raise RuntimeError(f"{p} 不是 JPEG 且 Pillow 不可用：{e}")
        else:
            try:
                from PIL import Image; w, h = Image.open(p).size
            except Exception:
                w, h = 1240, 1754
        pages.append((data, w, h, (texts[i] if texts else "")))
    objs, offsets, buf = [], {}, bytearray(b"%PDF-1.4\n")
    page_ids = [4 + i * 3 for i in range(len(pages))]
    objs.append((1, b"<< /Type /Catalog /Pages 2 0 R >>"))
    objs.append((2, ("<< /Type /Pages /Kids [" + " ".join(f"{i} 0 R" for i in page_ids) + f"] /Count {len(pages)} >>").encode()))
    objs.append((3, b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"))
    for i, (jpeg, w, h, text) in enumerate(pages):
        pid, cid, iid = 4 + i * 3, 5 + i * 3, 6 + i * 3
        W, H = 595, round(595 * h / max(1, w))
        objs.append((pid, f"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 {W} {H}] /Resources << /XObject << /Im{i} {iid} 0 R >> /Font << /F1 3 0 R >> >> /Contents {cid} 0 R >>".encode()))
        latin = re.sub(r"[^\x20-\x7E\n]", " ", text or "").replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")
        content = f"q {W} 0 0 {H} 0 0 cm /Im{i} Do Q\nBT /F1 8 Tf 3 Tr 20 {H-20} Td 10 TL " + " ".join(f"({l}) Tj T*" for l in latin.split("\n")[:40]) + " ET"
        objs.append((cid, ("STREAM", content.encode(), None)))
        objs.append((iid, ("STREAM", jpeg, f"<< /Type /XObject /Subtype /Image /Width {w} /Height {h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length {len(jpeg)} >>".encode())))
    for oid, body in sorted(objs):
        offsets[oid] = len(buf)
        if isinstance(body, tuple):
            _, stream, dic = body
            buf += f"{oid} 0 obj\n".encode() + (dic or f"<< /Length {len(stream)} >>".encode()) + b"\nstream\n" + stream + b"\nendstream\nendobj\n"
        else:
            buf += f"{oid} 0 obj\n".encode() + body + b"\nendobj\n"
    xref = len(buf); max_id = max(o for o, _ in objs)
    buf += f"xref\n0 {max_id+1}\n0000000000 65535 f \n".encode()
    for i in range(1, max_id + 1):
        buf += f"{offsets.get(i,0):010d} 00000 n \n".encode()
    buf += f"trailer\n<< /Size {max_id+1} /Root 1 0 R >>\nstartxref\n{xref}\n%%EOF".encode()
    open(out_path, "wb").write(buf)
    return out_path

def batch(folder, out_dir, lang="tra", mode="doc"):
    os.makedirs(out_dir, exist_ok=True)
    exts = (".jpg", ".jpeg", ".png", ".webp", ".bmp", ".tif", ".tiff")
    files = sorted(f for f in os.listdir(folder) if f.lower().endswith(exts))
    results = []
    for f in files:
        p = os.path.join(folder, f)
        try:
            text = ocr_image(p, lang)
        except RuntimeError as e:
            results.append({"file": f, "ok": False, "error": str(e)}); continue
        open(os.path.join(out_dir, os.path.splitext(f)[0] + ".txt"), "w", encoding="utf-8").write(text)
        extra = extract_receipt(text) if mode == "receipt" else extract_business_card(text) if mode == "card" else {}
        results.append({"file": f, "ok": True, "chars": len(text), **extra})
    if files:
        try: images_to_pdf([os.path.join(folder, f) for f in files], os.path.join(out_dir, "combined.pdf"))
        except Exception as e: results.append({"file": "combined.pdf", "ok": False, "error": str(e)})
    json.dump(results, open(os.path.join(out_dir, "report.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    return results

def gui():
    import tkinter as tk
    from tkinter import filedialog, messagebox
    root = tk.Tk(); root.title("掃得清 ScanClear Pro by LightSalt"); root.geometry("720x520")
    tk.Label(root, text="掃得清 ScanClear Pro by LightSalt", font=("", 22, "bold")).pack(pady=16)
    tk.Label(root, text="一般模式：揀資料夾 → 一鍵批量 OCR＋PDF\n進階：用指令版 --help 睇全部選項", font=("", 14)).pack(pady=8)
    status = tk.Label(root, text="", wraplength=640); status.pack(pady=10)
    def run():
        folder = filedialog.askdirectory()
        if not folder: return
        out = os.path.join(folder, "scanclear-out")
        res = batch(folder, out)
        ok = sum(1 for r in res if r.get("ok"))
        status.config(text=f"完成：{ok}/{len(res)} 成功，輸出喺 {out}（report.json 有詳情）")
    tk.Button(root, text="揀資料夾開始批量掃描", font=("", 18), command=run, height=2).pack(pady=16)
    tk.Label(root, text="OCR 用系統 Tesseract；未安裝會如實提示，唔假裝辨識。", fg="#555").pack()
    root.mainloop()

def main(argv=None):
    for _s in (sys.stdout, sys.stderr):
        try: _s.reconfigure(encoding="utf-8", errors="replace")
        except Exception: pass
    ap = argparse.ArgumentParser(description="掃得清 ScanClear Pro by LightSalt desktop")
    ap.add_argument("--version", action="store_true"); ap.add_argument("--gui", action="store_true")
    ap.add_argument("--ocr", metavar="IMAGE"); ap.add_argument("--lang", default="tra", choices=list(LANGS))
    ap.add_argument("--batch", metavar="FOLDER"); ap.add_argument("--out", default="scanclear-out")
    ap.add_argument("--mode", default="doc", choices=["doc", "card", "receipt", "whiteboard", "photo"])
    ap.add_argument("--pdf", nargs="+", metavar="IMAGE"); ap.add_argument("--pdf-out", default="combined.pdf")
    ap.add_argument("--check", action="store_true", help="check tesseract availability")
    a = ap.parse_args(argv)
    if a.version: print("掃得清 ScanClear Pro by LightSalt", VERSION); return 0
    if a.check:
        exe = shutil.which("tesseract"); print("tesseract:", exe or "NOT FOUND（OCR 需先安裝，見說明）"); return 0 if exe else 2
    if a.gui: gui(); return 0
    if a.ocr:
        try: print(ocr_image(a.ocr, a.lang))
        except RuntimeError as e: print(e, file=sys.stderr); return 2
        return 0
    if a.batch:
        res = batch(a.batch, a.out, a.lang, a.mode); print(json.dumps(res, ensure_ascii=False, indent=2)); return 0
    if a.pdf:
        print(images_to_pdf(a.pdf, a.pdf_out)); return 0
    ap.print_help(); return 0

if __name__ == "__main__":
    raise SystemExit(main())
