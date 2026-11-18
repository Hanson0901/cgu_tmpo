# CGU iCGU 選課油猴腳本

開發踩坑與從零開發提示詞請見 [`docs/development-pitfalls-and-bootstrap-prompt.md`](./docs/development-pitfalls-and-bootstrap-prompt.md)。

## 安裝

在 Tampermonkey 或 Violentmonkey 中開啟並安裝 [`cgu-course-helper.user.js`](./cgu-course-helper.user.js)。腳本匹配 `https://i.cgu.edu.tw/*` 與 `https://catalog.cgu.edu.tw/*`；登入 iCGU 後重新整理入口、`/course`、`/stucourse` 或 `/stugrade` 即會顯示右下角「CGU 助手」。它只讀取課程、課表與成績 API，不會替使用者送出加選或退選。

首頁與 catalog 是不同網域。第一次在新瀏覽器使用時，請先開啟 `catalog.cgu.edu.tw/stugrade` 或 `/stucourse` 讀取一次，腳本會保存學生識別供 iCGU 首頁使用；之後回首頁重新整理即可顯示畢業資料。

入口是已把計算器與 seed 規則打包好的單檔。若修改 `src/` 或 `data/`，在 `CGU-Course-Selector-Web` 目錄重新建置：

```powershell
powershell -ExecutionPolicy Bypass -File .\userscript\build.ps1
```

腳本需要 `catalog.cgu.edu.tw` 的跨網域讀取權限；油猴管理器若顯示 `@connect` 授權提示，請允許該網域。若未登入或 API token 失效，面板會顯示錯誤並提供重新讀取按鈕。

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

目前 seed 是 112 學年度（含）後的通用規則與資訊工程學系範例，並非所有系所的官方完整門檻。請依[教務處各系選修表](https://www.cgu.edu.tw/freshman/Contents?nodeId=19531)覆核後匯入或更新 JSON/SQL；介面會顯示目前使用的是內建 seed 或使用者匯入資料。
