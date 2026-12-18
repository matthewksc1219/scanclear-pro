# 用戶手冊（繁體）
1. 一般模式：影相/上載/範例 → 揀模式（文件/白板/名片/收據/相片）→ 增強 → OCR → 核對文字 → 儲存/匯出 PDF/TXT。
2. 進階模式：對比/光暗/銳化/裁切、自動找邊（簡化版，要核對）、AI 校對摘要翻譯、CSV、5個 Agent Key。
3. OCR 首次要網絡下載引擎（10–20MB），之後離線；圖片唔上載。信心低要核對，唔好當法律文件唯一依據。
4. AI：免費優先（Groq/OpenRouter :free/Cohere/Cloudflare），本地最私隱（Ollama/LM Studio/Jan/GPT4All/llama.cpp/LocalAI）；本地視覺模型係校對助手，唔係專用 OCR。送雲端前睇警告，敏感文件唔好送。
5. 桌面版：`python desktop/scanclear.py --gui` 或 `--batch 資料夾 --out 輸出 --lang tra --mode receipt`；OCR 要系統 Tesseract，未裝會提示安裝方法。
6. 無障礙：字體三檔、高對比、減少動畫、專注模式、廣東話朗讀（zh-HK，視裝置語音）、鍵盤焦點、aria 標籤。
