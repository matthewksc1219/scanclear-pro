import os, sys, tempfile
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "desktop"))
import scanclear as s
n=f=0
def ok(c,m):
    global n,f; n+=1
    if not c: f+=1; print("FAIL",m)
card=s.extract_business_card("陳大文\nABC 有限公司\n9123 4567\nhello@example.com")
ok(card["email"]=="hello@example.com","card email"); ok("9123" in card["phone"],"card phone")
rec=s.extract_receipt("茶餐廳\n2026-12-19\n總額 HK$128.00")
ok("128.00" in rec["total"],"receipt total"); ok(rec["date"]=="2026-12-19","receipt date")
ok(s.extract_receipt("無")["total"] is None,"no fake total")
ok(s.VERSION=="1.0.0","version")
try:
    s.ocr_image("/nonexistent.png")
    ok(False,"ocr should fail honestly without tesseract/file")
except RuntimeError as e:
    ok(len(str(e))>10,"ocr honest failure")
# PDF from generated JPEG
from PIL import Image
with tempfile.TemporaryDirectory() as d:
    p=os.path.join(d,"a.jpg"); Image.new("RGB",(200,280),"white").save(p,"JPEG")
    out=os.path.join(d,"o.pdf"); s.images_to_pdf([p],out,texts=["Hello"])
    data=open(out,"rb").read(); ok(data.startswith(b"%PDF-1.4"),"pdf header"); ok(b"Hello" in data,"pdf text")
    res=s.batch(d, os.path.join(d,"out"))
    ok(isinstance(res,list),"batch returns list")
print(f"Python tests: {n-f}/{n} passed"); sys.exit(1 if f else 0)
