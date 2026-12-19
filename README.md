# 掃得清 ScanClear Pro by LightSalt v1.1.1
冇廣告版、免費、任何人都可以用。无广告版、免费、任何人都可以用。Ad-free edition, free for everyone to use.
參考 Microsoft Office Lens（已退役）概念、更強嘅本機優先文件掃描＋OCR：五模式、多頁、增強、繁/簡/英 OCR、名片收據抽取、文件庫、可搜尋 PDF 匯出（繁簡英文字層）、AI 可選校對（免費/本地優先）、桌面批量版。
## 點用
- WebApp：開 `index.html`（或部署 GitHub/Cloudflare Pages）。首次 OCR 要網絡下載 Tesseract.js 引擎，之後離線；圖片唔上載。
- 桌面：`python desktop/scanclear.py --gui` / `--batch 資料夾` / `--check`（OCR 需系統 Tesseract）。
- 測試：`node tests/test_core.js && python3 tests/test_desktop.py`
- 流水線：`python3 scripts/automate.py`
文件：docs/產品比較.md、docs/平台建議.md、docs/用戶手冊.md、docs/私隱與授權.md。MIT License。
# 扫得清 ScanClear Pro by LightSalt（简体）
本机优先文件扫描＋OCR：五模式、多页、增强、繁/简/英 OCR、名片收据抽取、文件库、可搜索 PDF 导出（繁简英文字层）、AI 可选校对（免费/本地优先）、桌面批量版。首次 OCR 需网络下载引擎，之后离线；图片不上传。界面繁/简/英即时切换。
# ScanClear Pro by LightSalt (English)
Privacy-first document scanning + OCR inspired by the retired Microsoft Lens: five modes, multi-page, enhancement, Traditional/Simplified Chinese + English on-device OCR, card/receipt extraction, library search, searchable PDF export (zh-Hant/zh-Hans/en text layer), optional AI proofreading (free/local first), desktop batch app. First OCR downloads the engine; then offline. Images never leave your device.
