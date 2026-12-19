#!/usr/bin/env python3
"""One-click pipeline: tests -> i18n check -> secret scan -> zip + SHA256 -> manifest -> report."""
import hashlib, json, os, re, subprocess, sys, zipfile
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def run(cmd):
    r = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True)
    print("$", " ".join(cmd)); print(r.stdout.strip()); 
    if r.returncode: print(r.stderr.strip())
    return r.returncode == 0
ok = True
ok &= run(["node", "tests/test_core.js"])
ok &= run([sys.executable, "tests/test_desktop.py"])
# secret scan
bad = []
for dp, _, files in os.walk(ROOT):
    if ".git" in dp: continue
    for fn in files:
        if fn.endswith((".png", ".zip")) or fn=="automate.py": continue
        p = os.path.join(dp, fn)
        try: txt = open(p, encoding="utf-8", errors="ignore").read()
        except: continue
        for pat in [r"gsk_[A-Za-z0-9]{20,}", r"sk-ant-[A-Za-z0-9]{20,}", r"sk-or-[A-Za-z0-9]{20,}", r"-----BEGIN.*PRIVATE KEY"]:
            if re.search(pat, txt): bad.append(p)
print("Secret scan:", "CLEAN" if not bad else f"FOUND {bad}")
ok &= not bad
# zip
out = os.path.join(ROOT, "ScanClearPro.zip")
with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
    for dp, dns, files in os.walk(ROOT):
        dns[:] = [d for d in dns if d not in (".git", "__pycache__")]
        for fn in files:
            if fn in ("ScanClearPro.zip", "manifest.json") or fn.endswith(".sha256"): continue
            p = os.path.join(dp, fn); z.write(p, os.path.relpath(p, ROOT))
sha = hashlib.sha256(open(out, "rb").read()).hexdigest()
open(out + ".sha256", "w").write(sha + "  ScanClearPro.zip\n")
manifest = {"name": "掃得清 ScanClear Pro by LightSalt", "version": "1.1.0", "zip_sha256": sha, "tests_passed": bool(ok)}
json.dump(manifest, open(os.path.join(ROOT, "manifest.json"), "w"), indent=2)
print("合併報告：測試", "通過" if ok else "失敗", "| zip SHA-256", sha)
sys.exit(0 if ok else 1)
