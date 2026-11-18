# cgu_tmpo

長庚大學（CGU）校務相關工具的工作區快照。

## 內容

| 路徑 | 說明 |
| --- | --- |
| `CGU-Course-Selector-Web/` | 選課輔助 Web 應用（FastAPI + Jinja2 + Playwright），含 `data/rules` 規則資料與 `userscript/` 瀏覽器腳本 |
| `Graduation-Credit-Calculator/` | 畢業學分檢查工具（Playwright 抓 MOOCS 修課清單、PDF 轉 Markdown、LLM 依規則分析缺補學分） |
| `i_*.js`、`i_*.html`、`freshman_19531.html` | 自 CGU 入口網站（SSO / 選課系統）擷取的資產，供分析與除錯參考 |

## 備註

- 兩個子專案原本各自是獨立的 git clone，此 repo 只收錄工作檔案（快照），不含它們各自的 commit 歷史。
- 設定檔一律用 `.env`（已忽略），請參考各子專案的 `.env.example`。
- 根目錄 `i_authConfig.js` 內含公開的 MSAL client ID，非機密。
