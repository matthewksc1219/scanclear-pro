# Changelog
## v1.1.1 (2026-12-19)
- 冇廣告版（Kenny 2026-12-19 22:59 定案）：移除廣告示範位、付費去廣告開關同只用嚟隱藏廣告嘅教會模式開關；唔賣廣告、冇付費牆，任何人都可以用。
## v1.1.0 (2026-12-19)
- 可搜尋 PDF 匯出：OCR 文字以隱形文字層嵌入 PDF（Type0 Identity-H＋ToUnicode CMap），繁體、簡體、英文都可喺閱讀器搜尋／複製；全程本機生成、唔上傳，唔使再靠 TXT 做中文搜尋。未做 OCR 時匯出會提示 PDF 只有圖片。
- 英文名更新為「ScanClear Pro by LightSalt」，全名「掃得清 ScanClear Pro by LightSalt」（中文主名）；倉庫名、URL、識別碼不變。
## v1.0.0 (2026-12-19)
- WebApp/PWA：五模式掃描、多頁、增強、繁簡英本機 OCR（Tesseract.js）、名片/收據抽取、文件庫搜尋、PDF/TXT/MD/PNG/JPG/CSV 匯出、列印、朗讀。
- 一般/進階雙模式、繁簡英三語、不同人士模式、首次引導、範例文件。
- AI Agent 最多5個：免費優先＋本地 Agent＋付費可選，Key 只存裝置、匯出剔除。
- 桌面版 Python GUI/CLI 批量 OCR＋PDF；GitHub Actions 四平台打包（手動/tag，artifact 唔自動公開 Release）。
- 廣告示範位架構（可關閉、敏感模式隱藏、教會永不賣廣告）。
