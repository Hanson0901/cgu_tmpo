# CGU 選課油猴腳本：踩坑整理與從零開發提示詞

這份文件整理 CGU iCGU 選課助手開發時遇到的問題，以及一段可以貼到另一個 AI 對話中、從零開始開發的提示詞。

## 目前的資料流

```text
i.cgu.edu.tw / catalog.cgu.edu.tw
        │
        ├─ GetStudentGrade          歷年成績（常缺課程分類）
        ├─ GetStudentSection        目前選課
        ├─ GetSemester              學期與 TERMID 對照
        ├─ GetStudentUnderStudies   系所與入學資料
        └─ GetCourseSections        官方課程分類、開課系所、學分
                    │
                    ▼
         normalize + 課程 API 補資料
                    │
                    ▼
         graduation-calculator
                    │
                    ▼
         油猴面板：課表、畢業門檻、討論連結
```

目前建置出的 `.user.js` 是單檔，已把計算器與 `graduation-rules.json` 內嵌進去。`graduation-rules.sql` 是規則的 SQLite schema/seed，方便維護與日後擴充，安裝腳本時不會直接讀取 SQL。

## 踩過的坑

### 1. SSO callback URL 不能當成固定登入網址

登入回呼網址中的 `code`、`state`、`session_state` 是一次性或短期資料。把它當成一般網址重開，容易得到 `HTTP 400 Bad Request - Invalid URL`。使用者提供的 URL 若出現 `code=` 但缺少正常的 `?` 查詢分隔符，或把 `&` 變成文字形式的 `\\&`，也不能直接修補後當作穩定入口。

測試時應開啟 `https://i.cgu.edu.tw/`，由使用者完成登入，再進入成績或選課頁。不要把帳號、密碼、token 或 callback URL 寫入程式、提示詞或回覆。

### 2. `i.cgu.edu.tw` 與 `catalog.cgu.edu.tw` 不是同一個頁面模型

入口網站是 SPA，課程與成績頁在 `catalog.cgu.edu.tw`。兩邊的 DOM 結構、路由和資料欄位不同，不能只依賴一個網站的 CSS selector 或表格欄位順序。

userscript 應同時匹配：

```text
https://i.cgu.edu.tw/*
https://catalog.cgu.edu.tw/*
```

課程表的 DOM 解析應以表頭文字辨識欄位，並對缺少表頭、空資料表、不同欄位順序提供 fallback。iCGU 的 SPA 路由切換也可能不會重新載入頁面，因此需要監聽 `history.pushState`、`popstate` 或 `MutationObserver`，避免助手面板只在第一次載入時出現。

### 3. 成績 API 常常沒有分類欄位

`GetStudentGrade` 的歷年成績列通常有學年、學期、科目代號、課名、成績和實得學分，但可能沒有：

```text
CLASSIFICATIONCATNAME
DEPARTMENTNAME_C
FIELDNAME
```

如果直接把空分類當成萬用條件，會把很多課誤算進系定必修或通識多元選修。正確做法是：

1. 從成績列取得 `ACADMICYEAR`、`ACADMICTERM` 和 `CALL_ID`。
2. 用 `GetSemester` 將學年學期轉成正確的 `TERMID`。
3. 呼叫同學期的 `GetCourseSections?termid=<TERMID>&call_id=<CALL_ID>`。
4. 合併官方回傳的 `CLASSIFICATIONCATNAME`、`DEPARTMENTNAME_C`、`FIELDNAME`、`COURSECATNAME`。
5. 找不到官方資料時，才使用規則中的精確課名 fallback。

`SECTIONID` 是某一個開課班別的識別；歷年成績補分類時優先使用 `CALL_ID` 加學期，不能只用目前學期的 `SECTIONID`。

### 4. HTTP 200 不代表 API 成功

iCGU API 可能在未授權時回 HTTP 200，但內容是：

```json
{"code": 201, "msg": "token不能為空"}
```

程式必須同時檢查 HTTP status 和 JSON 的 `code`。不同頁面可能把 token 放在 `localStorage.token` 或 `localStorage.tokenSc`，目前腳本會依序嘗試兩者，並以 `token` request header 呼叫課程 API。

油猴腳本需要：

```text
@grant  GM_xmlhttpRequest
@connect catalog.cgu.edu.tw
```

否則跨網域讀取課程 API 可能被瀏覽器封鎖。

### 5. 課程分類不能只看 `CLASSIFICATIONCATNAME`

官方 API 中可能出現這種情況：

| 課程 | 官方分類 | 開課系所 | 畢業計算方向 |
|---|---|---|---|
| 電子工程概論 | 系定必修 | 電子系 | 資工系的外系／學院共構課程 |
| 行動應用程式開發 | 系定選修 | 人工智慧學系 | 資工系的外系／學院共構課程 |
| 多媒體資訊概論 | 系定選修 | 資工系 | 資工系系定選修 |

因此系定必修、系定選修規則需要 `sameDepartment: true`，並比較課程開課系所與學生系所。外系課程可以另放入 `department-other-elective` 的精確課名清單。

系所名稱比較需要正規化，例如：

```text
資訊工程學系、資訊工程系、資工系、資訊工程
```

不能只比較完全相同的原始字串。

### 6. 課名匹配不能全部使用前綴匹配

官方課名可能有全形／半形括號、班別或課名後綴。可以對一般領域清單使用經過正規化的前綴匹配，但核心必修課和排除清單應使用精確匹配，避免短課名誤吃到另一門長課名。

至少要處理：

```text
() 與 （）
空白與全形空白
連字號與長破折號
課名後的班別或備註
```

### 7. 通識多元選修的 `FIELDNAME` 不是永遠可靠

`FIELDNAME` 可能是空值，也可能是目錄用途的欄位，不一定就是畢業規則中的五個多元領域。應優先使用官方分類，再用經過系所公告覆核的課名對照表判斷領域。

通識核心課程也可能與多元選修清單有相似課名，必須明確排除核心課程，避免同一門課同時被算作核心與多元。系所開設的程式課也不能因為名字含有 Python、人工智慧或資料處理就直接算入通識多元選修，應依開課系所與官方分類排除。

### 8. 畢業總學分不能直接把所有課程相加

正確的總學分應是「有效課程的去重聯集」：

1. 先計算每個非 total 畢業規則接受哪些課程。
2. 只保留已通過課程，以及使用者明確選擇納入的修課中／預選課程。
3. 對重修課以課名或穩定課程識別去重，優先保留通過，再保留修課中、預選、被當。
4. 排除不及格、停修、退選和沒有有效學分的列。
5. 將聯集的學分加總，最後以畢業總學分門檻封頂。

不能把各個門檻卡片的學分相加，因為同一門英文或核心課可能同時符合多個規則。也不能把成績頁所有數字直接相加，因為其中包含不及格、重修、零學分和無法歸類的課程。

### 9. 系定必修規則不能只靠分類，必須有官方課表 fallback

歷年資料缺分類時，資工系 113 入學適用課表中的精確課名可以補足辨識，例如微積分、計算機概論、普通物理、資料結構、作業系統等。但這些清單必須附來源，並依系所和入學學年度分開保存，不能把資工系清單套用到所有系所。

目前 seed 是 112 學年度（含）後的通用規則與資工系範例，不能視為所有系所的完整官方規則。正式使用前要依教務處公告逐系覆核。

### 10. SQL 與油猴安裝檔的責任不同

目前 `build.ps1` 會把 `graduation-rules.json` 直接嵌入 `.user.js`。因此其他電腦安裝腳本時不需要另外安裝 SQLite 或複製 SQL。

```text
graduation-rules.sql  → 維護、查詢、日後轉換用
graduation-rules.json → 建置輸入
cgu-course-helper.user.js → 使用者實際安裝的單檔
```

若使用者曾在設定頁匯入舊 JSON，更新腳本後舊規則可能仍保存在該瀏覽器的 localStorage／GM storage，需提供「恢復內建 seed」按鈕。若要讓腳本在瀏覽器直接執行 SQL，才需要額外打包 sql.js 或 wa-sqlite；目前版本沒有這項 runtime 依賴。

### 11. 其他電腦不能使用本機檔案路徑

`C:\Users\...\cgu-course-helper.user.js` 只存在目前電腦。要讓其他電腦安裝，必須將檔案複製過去，或把腳本放在 GitHub raw URL、版本發布頁或其他可信的檔案來源。每台電腦仍要各自安裝油猴管理器、登入 iCGU 和設定系所。

### 12. 腳本只能提供讀取與預覽

助手應只讀取課程、課表、成績和官方課程 API，不能攔截或觸發：

```text
Course/AddCourse
Course/DelCourse
```

討論連結只應傳送課名和課號等公開課程資訊，不可把登入 token、成績 API 完整回應或個人資料附加到外部搜尋網址。

### 13. 首頁和 catalog 的 localStorage 不共用

`https://i.cgu.edu.tw/` 和 `https://catalog.cgu.edu.tw/` 是不同 origin。登入後 catalog 頁面的 `localStorage.stid` 不會自動出現在 iCGU 首頁，因此首頁第一次載入時可能只有助手按鈕，沒有畢業資料。

解法是先在 catalog 的成績或選課頁讀取一次，並以 Tampermonkey 的 `GM_setValue` 保存非敏感的學生識別，再由首頁用 `GM_getValue` 讀取。不要為了跨頁而把登入 token 寫進一般設定；若沒有共享學生識別，首頁應顯示清楚的操作提示，而不是顯示空白。

## 從零開發時的驗收條件

- 只有一個 userscript，不建立額外網站。
- 同時支援 iCGU 入口、課程查詢、選課結果和成績頁。
- 可顯示目前課表預覽、畢業門檻卡片和課程討論連結。
- 歷年課程會依同學期官方 API 補齊分類與開課系所。
- 系定必修／選修會檢查學生系所與課程開課系所。
- 畢業總學分使用有效課程聯集、重修去重和門檻封頂。
- 規則資料可由 JSON 內嵌，並提供 SQL schema/seed 作為可維護來源。
- 未登入、API 未授權、API 逾時和資料為空時，面板顯示可理解的錯誤。
- 不會送出加選、退選或其他課務異動請求。
- 至少驗證空分類、外系課程、重修、不及格、零學分、核心與多元重疊等案例。

## 可直接貼上的初始提示詞

```text
你要從零開發一個長庚大學 CGU 選課油猴腳本，目標是在既有的
https://i.cgu.edu.tw/ 與 https://catalog.cgu.edu.tw/ 頁面上加入功能，不建立額外網站。

請使用繁體中文回報進度，先檢查工作目錄與既有檔案，再開始實作。不要只提出計畫；要完成可安裝、可檢查的 userscript。

功能需求：
1. 在原有網站加入目前選課課表預覽、課程討論連結、畢業門檻與有效學分統計。
2. 支援 i.cgu.edu.tw 入口，以及 catalog.cgu.edu.tw 的課程、選課結果、成績頁。
3. 注意兩個網域的 localStorage 不共用：第一次在新瀏覽器使用時，先從 catalog 頁保存非敏感的學生識別到 userscript 共用儲存，讓 iCGU 首頁能讀取資料；沒有識別時顯示明確提示。
4. 不送出加選、退選或任何課務異動，只讀取登入後 API 和頁面資料。
5. 計算規則依系所與入學學年度／學期選擇。規則需可擴充，至少支援 total、credits、domains、courses、精確課名、排除課名、領域課名和 sameDepartment。
6. 畢業總學分只能計算有效課程的去重聯集：排除不及格、停修、退選和零學分；重修優先保留通過課程；不得把各門檻卡片直接相加；最後以總門檻封頂。
7. 歷年成績 API 常缺 CLASSIFICATIONCATNAME、DEPARTMENTNAME_C、FIELDNAME。請用 GetSemester 對照 TERMID，再以同學期的 GetCourseSections?termid=<TERMID>&call_id=<CALL_ID> 補齊官方分類、開課系所、課名與學分。請限制並行數量，API 查不到時才使用附來源的精確課名 fallback。
8. 系定必修／選修必須同時檢查課程分類和開課系所。即使官方分類是「系定必修」，若開課系所是電子系，也不能算成資工系的系定必修。外系課程可放入外系／學院共構規則。
9. 通識多元選修不可把空 FIELDNAME 當成萬用領域；請使用官方分類與覆核後的課名對照表，並排除通識核心、學生本系課程和明確不屬於多元選修的程式課。
10. 處理全形／半形括號、空白、破折號、課名後綴。一般清單可使用正規化前綴匹配，核心必修和排除清單要使用精確匹配，避免短課名誤匹配長課名。
11. API 要檢查 HTTP status 以及 JSON code。code=201 是未授權，即使 HTTP 200 也不能當成功。相容 localStorage.token 和 localStorage.tokenSc，使用 GM_xmlhttpRequest、@connect catalog.cgu.edu.tw，不能把 token 寫入設定或外部網址。

資料與建置：
- 建立 userscript/src/graduation-calculator.js。
- 建立 userscript/src/userscript-main.js。
- 建立 userscript/data/graduation-rules.json，作為建置時內嵌的 seed。
- 建立 userscript/data/graduation-rules.sql，提供 SQLite schema/seed，方便日後維護；目前 runtime 不必直接載入 SQL。
- 建立 userscript/build.ps1，輸出單檔 userscript/cgu-course-helper.user.js，將計算器與 JSON 規則嵌入。
- 加入 GM_xmlhttpRequest、GM_getValue、GM_setValue 和 catalog.cgu.edu.tw 的 @connect metadata。
- 設定頁可填系所、入學學年度／學期、是否納入預選與修課中課程，也可匯入同格式 JSON，並提供恢復內建 seed。
- 每台電腦的登入狀態與設定分開保存；不要假設 SQL、資料庫或本機檔案會自動存在。

資料來源：
- 官方課程 API base： https://catalog.cgu.edu.tw/IsService/api/
- 學期： Course/GetSemester
- 目前選課： Course/GetStudentSection
- 歷年成績： Course/GetStudentGrade
- 修業資料： Course/GetStudentUnderStudies
- 官方課程分類： Course/GetCourseSections
- 系所與入學規則來源： https://www.cgu.edu.tw/freshman/Contents?nodeId=19531

安全與測試限制：
- 不要要求或回傳帳號、密碼、token、SSO callback code。
- 不要把登入 callback URL 當成測試 URL；測試從 i.cgu.edu.tw 開始，由使用者完成登入。
- 不要呼叫 AddCourse 或 DelCourse。
- 測試計算器至少覆蓋：空分類、外系課程、重修、不及格、零學分、同一課程符合多個規則、核心與多元重疊、通識多元至少三個領域。
- 用實際官方 API 欄位做 normalize，並讓 catalog 與 iCGU 不同 DOM 都能工作。
- 完成後提供安裝步驟、建置步驟、已知限制，以及可直接安裝的 .user.js 路徑。
```

## 目前版本的實際限制

現有 seed 主要涵蓋 112 學年度（含）後的通用規則與資訊工程學系範例。其他系所、其他入學年度和個別的抵免／採認規則仍需依官方公告補齊。面板結果只能作為選課輔助，正式畢業資格仍以系辦和教務處審核為準。
