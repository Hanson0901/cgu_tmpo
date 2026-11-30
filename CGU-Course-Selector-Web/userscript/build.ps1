$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$calculator = Get-Content -Raw -Encoding utf8 (Join-Path $root 'src\graduation-calculator.js')
$rulesLoader = Get-Content -Raw -Encoding utf8 (Join-Path $root 'src\rules-loader.js')
$main = Get-Content -Raw -Encoding utf8 (Join-Path $root 'src\userscript-main.js')
$rules = Get-Content -Raw -Encoding utf8 (Join-Path $root 'data\graduation-rules.json')
$main = $main.Replace('__RULES_JSON__', $rules)
$metadata = @'
// ==UserScript==
// @name         CGU iCGU Course Helper
// @namespace    https://github.com/Wei-ChengTW/CGU-Course-Selector-Web
// @version      0.4.2
// @description  Add schedule preview, graduation progress, external SQLite rules and course discussion links to iCGU/catalog
// @match        https://i.cgu.edu.tw/*
// @match        https://catalog.cgu.edu.tw/*
// @require      https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.3/sql-wasm.js
// @grant        GM_xmlhttpRequest
// @grant        GM_getValue
// @grant        GM_setValue
// @connect      *
// @run-at       document-idle
// @noframes
// ==/UserScript==

'@
Set-Content -LiteralPath (Join-Path $root 'cgu-course-helper.user.js') -Value ($metadata + $calculator + "`n" + $rulesLoader + "`n" + $main) -Encoding utf8
Write-Output ('Built ' + (Join-Path $root 'cgu-course-helper.user.js'))
