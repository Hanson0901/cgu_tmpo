# CGU iCGU 選課油猴腳本

開發踩坑與從零開發提示詞請見 [`docs/development-pitfalls-and-bootstrap-prompt.md`](./docs/development-pitfalls-and-bootstrap-prompt.md)。

## 安裝

在 Tampermonkey 或 Violentmonkey 中開啟並安裝 [`cgu-course-helper.user.js`](./cgu-course-helper.user.js)。腳本匹配 `https://i.cgu.edu.tw/*` 與 `https://catalog.cgu.edu.tw/*`；登入 iCGU 後重新整理入口、`/course`、`/stucourse` 或 `/stugrade` 即會顯示右下角「CGU 助手」。它只讀取課程、課表與成績 API，不會替使用者送出加選或退選。

首頁與 catalog 是不同網域。第一次在新瀏覽器使用時，請先開啟 `catalog.cgu.edu.tw/stugrade` 或 `/stucourse` 讀取一次，腳本會保存學生識別供 iCGU 首頁使用；之後回首頁重新整理即可顯示畢業資料。

入口是已把計算器、seed 規則與外部 SQLite 載入器打包好的單檔。若修改 `src/` 或 `data/`，在 `CGU-Course-Selector-Web` 目錄重新建置：

```powershell
powershell -ExecutionPolicy Bypass -File .\userscript\build.ps1
```

腳本需要 `catalog.cgu.edu.tw` 的跨網域讀取權限；油猴管理器若顯示 `@connect` 授權提示，請允許該網域。若未登入或 API token 失效，面板會顯示錯誤並提供重新讀取按鈕。

在「設定」填入外部規則資料 URL 後按「載入外部規則」，腳本會用 sql.js 讀取 JSON、SQL dump 或 SQLite 檔案。此專案的可直接使用網址為：

```text
https://raw.githubusercontent.com/Hanson0901/cgu_tmpo/hanson/CGU-Course-Selector-Web/userscript/data/graduation-rules.sqlite
```

URL 會保存於 Tampermonkey 的 userscript 儲存區；載入失敗時仍保留內建 seed。`data/graduation-rules.sqlite` 已合併通用規則、24 個系所規則、各學年度課程資料與通識課程表。課程列的 `parser_status` 只有 `parsed`、`reviewed`、`downloaded` 會參與計算，`needs_review` 只供資料稽核。

catalog 的預選結果若顯示「成功／分發成功／已選上」，會先視為已通過納入畢業門檻；其他「預選」或「修課中」課程仍依設定頁的納入選項處理。榮譽學程的英文專修學習依不同開課序號去重，六次可正確累計 6 學分。

成績 API 的歷史課程通常沒有課程類別欄位，因此規則會用官方通識課程表的課名對照核心課程與五個多元領域；未分類課程不會被算成多元領域。更新腳本後若曾匯入舊規則，請在「設定」按「恢復內建 seed」再重新整理。

`src/graduation-calculator.js` 是不依賴框架的瀏覽器模組，建置時會內嵌到油猴入口。設定頁可填系所與入學學期，也可匯入同格式的規則 JSON；匯入內容只保存在瀏覽器的 userscript 專用 localStorage。

```js
const report = CGUGraduationCalculator.calculate({
  department: '資訊工程學系',
  admissionTerm: '114-1',
  courses: rows,
  rules: ruleData.rules
});
```

課程可使用原始 i.cgu API 欄位（`CCOURSENAME`、`SECTIONID`、`CREDIT`、`CLASSIFICATIONCATNAME`、`SCORE`、`ACADMICYEAR`、`ACADMICTERM`、`APPROVED`），也可使用中文或英文的標準欄位。結果包含總學分、每個門檻的已修/進行中/預選學分、缺口、領域數與明細課程。

`data/graduation-rules.json` 是可直接嵌入腳本的 seed；`data/graduation-rules.sql` 是同一份資料的 SQLite schema/seed，方便日後以 sql.js 或 wa-sqlite 在瀏覽器中查詢。正式上線前應依教務處公告更新各系所與入學學期規則，並保留 `source` 與 `source_note` 供追溯。

```powershell
node src/graduation-calculator.test.js
```

內建 24 個學系／學位學程的畢業門檻（總學分、系定必修、系選修與領域），由[教務處 115 學年度入學必選修科目表](https://www.cgu.edu.tw/freshman/Contents?nodeId=19531)人工轉錄。設定頁的系所為下拉選單；畢業門檻每張卡片可點開查看已計入課程與該項認列的課名清單。

各系資料集中在 `data/build_department_rules.py`，修改後執行下列指令會重新產生 `data/graduation-rules-departments.sql` 並同步 `graduation-rules.json` 的 `dept-*` 規則，再重新建置腳本：

```bash
python3 userscript/data/build_department_rules.py
```

SQLite 載入順序：先 `graduation-rules.sql`（schema 與校定規則），再 `graduation-rules-departments.sql`。各系規則以 115 學年科目表作為 112 學年起的預設（資工系 112–114 仍用原本規則）；舊入學年度請以當年科目表覆核。

更新 SQLite 時使用 Python conda 環境 `py3_10` 執行：

```powershell
conda run -n py3_10 python userscript/data/build_external_database.py
powershell -ExecutionPolicy Bypass -File .\userscript\build.ps1
```

在 `catalog.cgu.edu.tw`，助手會固定在右側，原課程頁保留在左側；在 `i.cgu.edu.tw` 則使用浮動面板。
