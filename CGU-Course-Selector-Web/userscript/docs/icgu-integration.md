# iCGU userscript 整合備忘

## 站內路由與資料來源

`i.cgu.edu.tw` 是 React SPA；同一份 userscript 應使用 `@match https://i.cgu.edu.tw/*`，並監聽 `history.pushState`、`popstate` 與 `MutationObserver`，因為切換 `/course`、`/stucourse`、`/stugrade` 時不會完整重新載入頁面。

正式環境在 `/conf/config.pro.json` 宣告：

```json
{
  "apiUrl": "https://i.cgu.edu.tw/api/v1/",
  "apiUrl_IS": "https://catalog.cgu.edu.tw/IsService/api/"
}
```

因此腳本可優先以同源 `fetch('/conf/config.pro.json')` 取得 `apiUrl_IS`，失敗時再使用上述固定值。課程 API 會回傳陣列，單筆課程常見欄位如下：

- `SECTIONID`, `CALL_ID`, `CCOURSENAME`, `ECOURSENAME`
- `CREDITS`, `C_PTIME`, `PTIMELIST`, `CLASSIFICATIONCATNAME`
- `ACADMICYEAR`, `ACADMICTERM`, `TERMID`, `DEPARTMENTID`, `DEPARTMENTNAME_C`
- `NAME`, `CURRENRL`, `MAXENRL`, `FIELDNAME`

### 可重用的 API

| 用途 | API |
| --- | --- |
| 學期清單 | `Course/GetSemester` |
| 開課單位 | `Course/GetDepartment` |
| 課程查詢 | `Course/GetCourseSections?termid=<termid>&departmentid=...` |
| 單課程詳情 | `Course/GetCourseSections?sectionid=<sectionid>` |
| 課程時間/教室 | `Course/GetSectionTime?sectionid=<sectionid>` |
| 課程週次/教學進度 | `Course/GetSectionSchedules?sectionid=<sectionid>` |
| 先修課程 | `Course/GetPreCourse?call_id=<call_id>` |
| 本學期已選課程 | `Course/GetStudentSection?termid=<termid>&studentid=<stid>` |
| 課程紀錄 | `Course/GetStudentCourseLog?termid=<termid>&studentid=<stid>` |
| 課程行事曆 | `Course/GetStudentCourseCalendar?termid=<termid>&studentid=<stid>` |
| 歷年成績 | `Course/GetStudentGrade?studentid=<stid>` |
| 修業中/學籍摘要 | `Course/GetStudentUnderStudies?studentid=<stid>` |
| 歷年成績單 | `Course/GetStudentTranscript?studentid=<stid>` |

需要登入的 API 會在沒有 token 時回覆 HTTP 200、JSON `{"code":201,"msg":"token不能為空"}`，所以呼叫端必須同時檢查 HTTP 與 `payload.code`，不能只用 `response.ok` 判斷成功。

## Token 相容性

bundle 在不同頁面情境使用不同儲存鍵：

- 一般登入：`localStorage.token`，axios 會設定 `Authorization: <token>` 於登入瞬間，但後續一般頁面又設定 `token: <token>`。
- SSO/課程頁：`localStorage.tokenSc`，課程頁 mount 時設定 `token: <tokenSc>`。
- 學號：`localStorage.stid`；使用者識別也可見 `userId`、`LoginId`。

userscript 依序嘗試 `token`、`tokenSc`，並把值放在 `token` request header；若回覆 `code:201`，再以另一個 token 重試。不要把 token 寫入 userscript 設定或跨站儲存。

```js
async function api(path) {
  const base = 'https://catalog.cgu.edu.tw/IsService/api/';
  const candidates = [localStorage.getItem('token'), localStorage.getItem('tokenSc')]
    .filter(Boolean);
  let last;
  for (const token of candidates) {
    const response = await fetch(base + path, {headers: {token}});
    const payload = await response.json();
    if (payload && payload.code === 201) { last = payload; continue; }
    return payload;
  }
  throw new Error(last?.msg || 'iCGU API 未授權');
}
```

## DOM 與相容性

React 重新 render 後，DOM 節點與 class 名稱可能改變；不要依賴 bundle 內部 class。可用資料欄位或可見文字辨識功能：

- 課程列：`table tbody tr`，欄位順序通常為開課序號、科目代號、開課單位、年級、課名、學分、時間。
- 課名連結目前常為 `a.td-slink`，但腳本應以 `href` 中的 `sectionid` 或欄位文字作 fallback。
- 右側/浮動工具列應使用唯一前綴 id，例如 `#cgu-course-helper`，重複初始化時先移除或復用舊節點。
- 時間優先使用 API `PTIMELIST`；fallback 解析 `C_PTIME` / `E_PTIME` 的「一 18:10-20:00」或「Tue 10:10-12:00」。`GetSectionTime` 的 `BEGINSEC`/`ENDSEC` 是最可靠節次資料。
- 不要攔截或觸發 `Course/AddCourse`、`Course/DelCourse`；預覽只能讀取資料。

## 規則與討論連結

畢業規則來源頁是 `https://www.cgu.edu.tw/freshman/Contents?nodeId=19531`。頁面會動態列出系所 PDF；腳本應在使用者選擇系所/入學學年度後，解析頁面上的 `a[href*="ServerFile"]`，保存 `source_url` 與更新日期，讓 SQL/JSON 規則可替換而不必改程式。規則未載入時，介面應顯示「尚未設定系所規則」，不要套用 128 學分等預設值。

討論按鈕可用 `CALL_ID`、`SECTIONID` 與課名建立 Google/校內搜尋連結；如使用外部搜尋，需使用 `encodeURIComponent`，並在新分頁開啟，不要向外站傳送 token。
