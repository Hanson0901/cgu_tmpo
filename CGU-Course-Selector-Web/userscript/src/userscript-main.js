(function () {
  'use strict';

  var Calculator = (typeof globalThis !== 'undefined' && globalThis.CGUGraduationCalculator) ||
    (typeof CGUGraduationCalculator !== 'undefined' ? CGUGraduationCalculator : null);
  var RulesLoader = (typeof globalThis !== 'undefined' && globalThis.CGURulesLoader) ||
    (typeof CGURulesLoader !== 'undefined' ? CGURulesLoader : null);
  var DEFAULT_RULES = __RULES_JSON__;
  var API = 'https://catalog.cgu.edu.tw/IsService/api/';
  var STORE = 'cgu-course-helper-settings-v1';
  var DEFAULT_RULES_URL = 'https://raw.githubusercontent.com/Hanson0901/cgu_tmpo/hanson/CGU-Course-Selector-Web/userscript/data/graduation-rules.sqlite';
  var STUDENT_STORE = STORE + ':student-id';
  var DAYS = ['一', '二', '三', '四', '五', '六'];
  var PERIODS = Array.from({ length: 14 }, function (_, i) { return i + 1; });
  var DAY_MAP = { '1': '一', '2': '一', '3': '二', '4': '三', '5': '四', '6': '五', '7': '六', '日': '日', '天': '日' };
  var state = {
    open: location.hostname === 'catalog.cgu.edu.tw',
    tab: 'schedule',
    busy: false,
    error: '',
    term: null,
    semesters: [],
    selected: [],
    grades: [],
    times: {},
    rules: DEFAULT_RULES.rules || DEFAULT_RULES,
    ruleSource: '內建 seed',
    department: '',
    admissionTerm: '',
    includePlanned: false,
    includeInProgress: false,
    domainChoices: {},
    honors: false,
    lastLoadedAt: null,
    externalRulesUrl: DEFAULT_RULES_URL,
    rulesLoading: false,
    rulesError: '',
    rulesLoadedAt: null
  };

  function readSettings() {
    var value = null;
    try {
      if (typeof GM_getValue === 'function') {
        var shared = GM_getValue(STORE, null);
        // Tampermonkey exposes synchronous GM_getValue. If a manager returns a
        // promise, use the local fallback for this page and persist the next
        // change through both stores.
        if (shared && typeof shared.then !== 'function') value = shared;
      }
    } catch (_) { /* ignore malformed local settings */ }
    if (!value) {
      try { value = JSON.parse(localStorage.getItem(STORE) || '{}'); } catch (_) { value = {}; }
    }
    value = value || {};
    state.department = value.department || '';
    state.admissionTerm = value.admissionTerm || '';
    state.includePlanned = value.includePlanned === true;
    state.includeInProgress = value.includeInProgress === true;
    state.domainChoices = value.domainChoices || {};
    state.honors = value.honors === true;
    state.externalRulesUrl = Object.prototype.hasOwnProperty.call(value, 'externalRulesUrl')
      ? text(value.externalRulesUrl) : DEFAULT_RULES_URL;
    state.rulesLoadedAt = value.rulesLoadedAt || null;
    if (value.ruleSource) state.ruleSource = value.ruleSource;
    if (value.ruleSource === '使用者匯入' && Array.isArray(value.rules) && value.rules.length) {
      state.rules = value.rules;
    }
  }
  function saveSettings() {
    var value = {
      department: state.department,
      admissionTerm: state.admissionTerm,
      includePlanned: state.includePlanned,
      includeInProgress: state.includeInProgress,
      domainChoices: state.domainChoices,
      honors: state.honors,
      ruleSource: state.ruleSource,
      rules: state.rules,
      externalRulesUrl: state.externalRulesUrl,
      rulesLoadedAt: state.rulesLoadedAt
    };
    localStorage.setItem(STORE, JSON.stringify(value));
    try { if (typeof GM_setValue === 'function') GM_setValue(STORE, value); } catch (_) { /* ignore unavailable GM storage */ }
  }
  function rememberStudentId(value) {
    value = text(value);
    if (!value) return;
    try { localStorage.setItem(STUDENT_STORE, value); } catch (_) { /* ignore unavailable page storage */ }
    try { if (typeof GM_setValue === 'function') GM_setValue(STUDENT_STORE, value); } catch (_) { /* ignore unavailable GM storage */ }
  }
  function studentId() {
    var value = '';
    try {
      value = text(first(
        localStorage.getItem('stid'),
        localStorage.getItem('studentid'),
        localStorage.getItem('studentId'),
        localStorage.getItem('student_id'),
        localStorage.getItem(STUDENT_STORE)
      ));
    } catch (_) { /* use shared storage below */ }
    if (value) { rememberStudentId(value); return value; }
    try {
      if (typeof GM_getValue === 'function') {
        var shared = GM_getValue(STUDENT_STORE, '');
        if (shared && typeof shared.then !== 'function') value = text(shared);
      }
    } catch (_) { /* ignore unavailable GM storage */ }
    return value;
  }
  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function first() {
    for (var i = 0; i < arguments.length; i += 1) {
      if (arguments[i] !== undefined && arguments[i] !== null && arguments[i] !== '') return arguments[i];
    }
    return '';
  }
  function text(value) { return String(value == null ? '' : value).trim(); }
  function number(value) {
    var match = String(value == null ? '' : value).replace(',', '').match(/-?\d+(?:\.\d+)?/);
    return match ? Number(match[0]) : 0;
  }
  function key(value) { return text(value).toLocaleLowerCase().replace(/[\s　\-_－—–:：]/g, ''); }
  function nameKey(value) { return key(value).replace(/[()（）]/g, ''); }
  function asArray(payload) {
    if (Array.isArray(payload)) return payload;
    if (payload && Array.isArray(payload.data)) return payload.data;
    if (payload && Array.isArray(payload.rows)) return payload.rows;
    if (payload && Array.isArray(payload.result)) return payload.result;
    return [];
  }
  function isAuthError(payload) { return payload && (payload.code === 201 || payload.code === '201'); }

  function request(path) {
    var tokens = [localStorage.getItem('tokenSc'), localStorage.getItem('token')].filter(Boolean);
    var candidates = tokens.length ? tokens : [null];
    function send(token) {
      var url = API + path;
      return new Promise(function (resolve, reject) {
        var headers = token ? { token: token, Accept: 'application/json' } : { Accept: 'application/json' };
        if (typeof GM_xmlhttpRequest === 'function') {
          GM_xmlhttpRequest({
            method: 'GET', url: url, headers: headers, responseType: 'json', timeout: 20000,
            onload: function (response) {
              var body = response.response;
              if (!body) { try { body = JSON.parse(response.responseText || ''); } catch (_) {} }
              if (isAuthError(body)) return reject(new Error(body.msg || 'iCGU API 未授權'));
              if (response.status >= 400) return reject(new Error('iCGU API HTTP ' + response.status));
              resolve(body);
            },
            onerror: function () { reject(new Error('iCGU API 網路錯誤')); },
            ontimeout: function () { reject(new Error('iCGU API 逾時')); }
          });
        } else {
          fetch(url, { credentials: 'include', headers: headers }).then(function (response) {
            if (!response.ok) throw new Error('iCGU API HTTP ' + response.status);
            return response.json();
          }).then(function (body) {
            if (isAuthError(body)) throw new Error(body.msg || 'iCGU API 未授權');
            resolve(body);
          }).catch(reject);
        }
      });
    }
    function attempt(index, last) {
      return send(candidates[index]).catch(function (error) {
        if (index + 1 < candidates.length) return attempt(index + 1, error);
        throw last || error;
      });
    }
    return attempt(0, null);
  }

  function normalizeSelected(row) {
    row = row || {};
    var rawStatus = text(first(row.STATUS, row.status, row.狀態, row.STATE));
    var result = text(first(
      row.RESULT, row.RESULTNAME, row.RESULTSTATUS, row.RESULT_STATUS,
      row.DISTRIBUTIONRESULT, row.DISTRIBUTION_RESULT, row.ALLOCATIONRESULT,
      row.ALLOCATION_RESULT, row.SELECTRESULT, row.SELECT_RESULT,
      row.SELECTIONRESULT, row.SELECTION_RESULT, row.預選結果, row.分發結果,
      row.結果
    ));
    var resultKey = key(result), statusKey = key(rawStatus);
    var failureWords = ['停修', '退選', '不及格', '未通過', '未成功', '失敗', '衝堂', '額滿', '人數上限', '未分發', '未選上', '未錄取'];
    var successWords = ['成功', '分發成功', '預選成功', '選課成功', '已分發', '已選上', '錄取', '通過', 'pass', 'passed'];
    function containsAny(value, words) {
      return words.some(function (word) { var candidate = key(word); return value === candidate || value.indexOf(candidate) >= 0; });
    }
    // catalog booking pages expose the allocation outcome in a 「結果」欄位.
    // A successful allocation is already a real selection for planning, so it
    // must be counted as passed even though the course has no final grade yet.
    var selectedStatus = containsAny(resultKey, failureWords) || containsAny(statusKey, failureWords) ? 'failed' :
      (containsAny(resultKey, successWords) || containsAny(statusKey, successWords) ? 'passed' :
        (['進行中', '修課中'].indexOf(statusKey) >= 0 ? 'inProgress' : 'planned'));
    if (selectedStatus === 'planned') {
      var approved = key(first(row.APPROVED, row.PASSED, row.是否通過, row.SELECTED, row.ISSELECTED, row.SUCCESS));
      if (['true', 'yes', 'y', '是', '成功', '通過', '1'].indexOf(approved) >= 0) selectedStatus = 'passed';
    }
    return {
      id: text(first(row.SECTIONID, row.sectionid, row.id, row.開課序號)),
      name: text(first(row.CCOURSENAME, row.ECOURSENAME, row.courseName, row.course_name, row.課程名稱, row.name, row.SUBJECTNAME)),
      credits: number(first(row.CREDITS, row.CREDIT, row.學分, row.學分數, row.EARNEDCREDITS)),
      category: text(first(row.CLASSIFICATIONCATNAME, row.COURSECATNAME, row.COURSECATEGORY, row.CATEGORYNAME, row.CATEGORY, row.課程類別, row.課程分類)),
      domain: text(first(row.FIELDNAME, row.FIELD, row.FIELDNAME_C, row.domain, row.領域)),
      department: text(first(row.DEPARTMENTNAME_C, row.DEPARTMENTNAME, row.DEPTNAME_C, row.DEPTNAME, row.DEPARTMENT, row.DEPT, row.開課單位)),
      time: text(first(row.C_PTIME, row.PTIMELIST, row.ETIMEMASK, row.E_PTIME, row.time, row.上課時間)),
      teacher: text(first(row.NAME, row.ENAME, row.teacher, row.授課教師)),
      term: text(first(row.ACADMICYEAR != null && row.ACADMICTERM != null ? row.ACADMICYEAR + '-' + row.ACADMICTERM : '', row.term, row.學年學期)),
      status: selectedStatus,
      passed: selectedStatus === 'passed',
      inProgress: selectedStatus === 'inProgress',
      planned: selectedStatus === 'planned',
      raw: row
    };
  }
  function gradeStatus(row) {
    var score = text(first(row.SCORE, row.GRADE, row.成績, row.修課成績, row.RESULT, row.RESULTNAME));
    var rawStatus = key(first(row.STATUS, row.status, row.狀態, row.STATE));
    var approved = key(first(row.APPROVED, row.PASSED, row.是否通過));
    if (['停修', '退選', '不及格', '未通過', 'fail', 'failed'].indexOf(rawStatus) >= 0) return 'failed';
    if (['通過', '及格', '合格', 'pass', 'passed', 'completed', '抵免', '免修', '採認', '認列', '認抵', '核准'].indexOf(rawStatus) >= 0) return 'passed';
    if (['y', 'yes', 'true', '1', '是', '通過', '及格'].indexOf(approved) >= 0) return 'passed';
    if (!score || ['i', '修課中', '進行中', '選課'].indexOf(key(score)) >= 0) return 'inProgress';
    if (['p', 'pass', 'passed', 's', '通過', '及格', '合格', '抵免', '免修', '採認', '認列', '認抵', '核准'].indexOf(key(score)) >= 0) return 'passed';
    return number(score) >= 60 ? 'passed' : 'failed';
  }
  function normalizeGrade(row, index) {
    row = row || {};
    var year = text(first(row.ACADMICYEAR, row.YEAR, row.學年)), term = text(first(row.ACADMICTERM, row.TERM, row.學期)), call = text(first(row.CALL_ID, row.callId, row.科目代號, row.COURSECODE));
    return {
      id: text(first(row.SECTIONID, row.sectionid, [year, term, call || first(row.CCOURSENAME, row.ECOURSENAME, row.課程名稱) || index].filter(Boolean).join('-'))),
      name: text(first(row.CCOURSENAME, row.ECOURSENAME, row.courseName, row.course_name, row.課程名稱, row.name, row.SUBJECTNAME)),
      credits: number(first(row.CREDIT, row.CREDITS, row.學分數, row.學分, row.EARNEDCREDITS, row.REALCREDITS)),
      category: text(first(row.CLASSIFICATIONCATNAME, row.COURSECATNAME, row.COURSECATEGORY, row.CATEGORYNAME, row.CATEGORY, row.課程類別, row.課程分類, row.課程性質)),
      domain: text(first(row.FIELDNAME, row.FIELD, row.FIELDNAME_C, row.domain, row.領域)),
      department: text(first(row.DEPARTMENTNAME_C, row.DEPARTMENTNAME, row.DEPTNAME_C, row.DEPTNAME, row.DEPARTMENT, row.DEPT, row.開課單位)),
      grade: text(first(row.SCORE, row.GRADE, row.成績, row.修課成績, row.RESULT, row.RESULTNAME)),
      term: year && term ? year + '-' + term : '',
      status: gradeStatus(row),
      raw: row
    };
  }
  function domCourses() {
    var output = [];
    function indexOfHeader(headers, pattern) {
      return headers.findIndex(function (header) { return pattern.test(header); });
    }
    function tableMap(table) {
      var header = table.querySelector('thead tr') || Array.from(table.querySelectorAll('tr')).find(function (row) {
        return /課程名稱|科目代號|開課序號|學分|上課時間/.test(text(row.textContent));
      });
      if (!header) return null;
      var headers = Array.from(header.querySelectorAll('th,td')).map(function (cell) { return text(cell.textContent); });
      var map = {
        header: header,
        id: indexOfHeader(headers, /開課序號|section/i),
        code: indexOfHeader(headers, /科目代號|課號|course.?code/i),
        name: indexOfHeader(headers, /課程名稱|科目名稱|課名|course.?name|subject/i),
        credits: indexOfHeader(headers, /學分|credit/i),
        category: indexOfHeader(headers, /課程類別|課程分類|性質|類別|classification|category/i),
        domain: indexOfHeader(headers, /領域|field/i),
        time: indexOfHeader(headers, /上課時間|時間|time/i),
         priority: indexOfHeader(headers, /志願序|順位|優先序|priority|rank/i),
         status: indexOfHeader(headers, /狀態|修課狀態|結果|分發|預選結果|status|result/i)
      };
      return map.name >= 0 || map.id >= 0 || map.credits >= 0 ? map : null;
    }
    function cellAt(cells, index) { return index >= 0 && cells[index] ? cells[index] : ''; }
    Array.from(document.querySelectorAll('table')).forEach(function (table) {
      var map = tableMap(table);
      if (!map) return;
      var rows = Array.from(table.querySelectorAll('tbody tr'));
      if (!rows.length) rows = Array.from(table.querySelectorAll('tr')).filter(function (row) { return row !== map.header; });
      rows.forEach(function (row, index) {
        var cellNodes = Array.from(row.querySelectorAll('th,td'));
        var cells = cellNodes.map(function (cell) { return text(cell.textContent); });
        if (cells.length < 2) return;
        var link = row.querySelector('a[href*="sectionid"], a.td-slink, a');
        var linkedName = link ? text(link.textContent) : '';
        var name = cellAt(cells, map.name);
        if (!name || /^(學期|科目|課程名稱|無資料|查看|詳情)$/.test(name)) name = linkedName;
        if (!name || /^(學期|科目|課程名稱|無資料|查看|詳情)$/.test(name)) return;
        var href = link && link.href ? link.href : '';
        var sectionId = '';
        try { sectionId = href ? new URL(href, location.href).searchParams.get('sectionid') || new URL(href, location.href).searchParams.get('SECTIONID') || '' : ''; } catch (_) { /* ignore malformed links */ }
        var id = cellAt(cells, map.id) || sectionId || cellAt(cells, map.code);
        var creditCell = cellAt(cells, map.credits);
         if (!creditCell) {
           var numericCredits = cells.filter(function (cell, cellIndex) {
             return cellIndex !== map.priority && cellIndex !== map.id && /^\d+(?:\.\d+)?$/.test(cell);
           });
           creditCell = numericCredits.length === 1 ? numericCredits[0] : '0';
         }
        output.push(normalizeSelected({
          SECTIONID: id,
          CCOURSENAME: name,
          CREDITS: creditCell,
          CLASSIFICATIONCATNAME: cellAt(cells, map.category),
          FIELDNAME: cellAt(cells, map.domain),
          C_PTIME: cellAt(cells, map.time) || cells.join(' '),
           STATUS: cellAt(cells, map.status),
           RESULT: cellAt(cells, map.status)
        }));
      });
    });
    return output.filter(function (course) { return course.name; });
  }
  function uniqueByName(list) {
    var seen = new Set();
    return list.filter(function (course) {
      var id = course.id || key(course.name);
      if (seen.has(id)) return false;
      seen.add(id); return true;
    });
  }

  function parseDay(value) {
    var s = text(value);
    if (DAY_MAP[s]) return DAY_MAP[s];
    var found = ['一', '二', '三', '四', '五', '六', '日'].find(function (day) { return s.indexOf(day) >= 0; });
    return found || '';
  }
  function slots(value) {
    var output = [];
    function add(day, period) {
      period = Number(period);
      if (day && period >= 1 && period <= 14 && !output.some(function (x) { return x.day === day && x.period === period; })) output.push({ day: day, period: period });
    }
    if (Array.isArray(value)) value.forEach(function (item) { slots(item).forEach(function (slot) { add(slot.day, slot.period); }); });
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      var day = parseDay(first(value.CWEEKDAY, value.WEEKDAY, value.day));
      var begin = number(first(value.BEGINSEC, value.begin, value.start));
      var end = number(first(value.ENDSEC, value.end, value.finish)) || begin;
      if (begin) for (var p = begin; p <= end; p += 1) add(day, p);
      var timeValue = first(value.C_PTIME, value.PTIMELIST, value.ETIMEMASK, value.time);
      if (timeValue) slots(timeValue).forEach(function (slot) { add(slot.day, slot.period); });
      return output;
    }
    var source = text(value);
    var dayPattern = '([一二三四五六日])';
    var periodPattern = new RegExp(dayPattern + '\\s*(\\d{1,2})(?:\\s*[-~至]\\s*(\\d{1,2}))?', 'g');
    var match;
    while ((match = periodPattern.exec(source))) {
      var start = Number(match[2]), finish = Number(match[3] || match[2]);
      for (var period = start; period <= finish; period += 1) add(match[1], period);
    }
    var listPattern = new RegExp(dayPattern + '\\s*(\\d{1,2}(?:\\s*[,、]\\s*\\d{1,2})+)', 'g');
    while ((match = listPattern.exec(source))) {
      match[2].split(/[,、]/).forEach(function (period) { add(match[1], period); });
    }
    var rangePattern = new RegExp(dayPattern + '\\s*(\\d{1,2}:\\d{2})\\s*[-~至]\\s*(\\d{1,2}:\\d{2})', 'g');
    var starts = [490, 550, 610, 670, 790, 850, 910, 970, 1030, 1090, 1150, 1210, 1270, 1330];
    while ((match = rangePattern.exec(source))) {
      var toMin = function (v) { var bits = v.split(':').map(Number); return bits[0] * 60 + bits[1]; };
      var a = toMin(match[2]), b = toMin(match[3]);
      starts.forEach(function (start, index) { if (a < start + 55 && b > start) add(match[1], index + 1); });
    }
    return output;
  }
  function courseSlots(course) {
    var time = state.times[course.id];
    if (time) return slots(time);
    return slots(course.time || (course.raw && (course.raw.C_PTIME || course.raw.PTIMELIST || course.raw.ETIMEMASK)));
  }

  function loadTimes() {
    var missing = state.selected.filter(function (course) { return course.id && !state.times[course.id]; }).slice(0, 30);
    return Promise.all(missing.map(function (course) {
      return request('Course/GetSectionTime?sectionid=' + encodeURIComponent(course.id)).then(function (payload) {
        state.times[course.id] = asArray(payload);
      }).catch(function () { /* C_PTIME fallback remains available */ });
    }));
  }
  function courseRowName(row) {
    return text(first(row && row.CCOURSENAME, row && row.ECOURSENAME, row && row.courseName, row && row.course_name, row && row.課程名稱, row && row.name, row && row.SUBJECTNAME));
  }
  function courseRowTerm(row) {
    var year = text(first(row && row.ACADMICYEAR, row && row.YEAR, row && row.學年));
    var term = text(first(row && row.ACADMICTERM, row && row.TERM, row && row.學期));
    return year && term ? key(year + '-' + term) : '';
  }
  function mergeGradeMetadata(rows, supplements) {
    if (!rows.length || !supplements.length) return rows;
    var byKey = new Map();
    var byName = new Map();
    supplements.forEach(function (extra) {
      var name = nameKey(courseRowName(extra));
      if (!name) return;
      var term = courseRowTerm(extra);
      if (term) byKey.set(term + ':' + name, extra);
      if (!byName.has(name)) byName.set(name, extra);
    });
    return rows.map(function (row) {
      var name = nameKey(courseRowName(row));
      var extra = byKey.get(courseRowTerm(row) + ':' + name) || byName.get(name);
      if (!extra) return row;
      var merged = Object.assign({}, extra, row);
      // Keep supplement values when the grade endpoint returns an empty field.
      [
        'CLASSIFICATIONCATNAME', 'COURSECATNAME', 'COURSECATEGORY', 'CATEGORYNAME',
        'CATEGORY', 'CLASSIFICATION', '課程類別', '課程分類', 'FIELDNAME', 'FIELD',
        'DEPARTMENTNAME_C', 'DEPARTMENTNAME', 'DEPTNAME_C'
      ].forEach(function (field) {
        if (!text(row[field]) && text(extra[field])) merged[field] = extra[field];
      });
      return merged;
    });
  }

  // GetStudentGrade is intentionally a compact transcript endpoint.  Older
  // rows frequently omit CLASSIFICATIONCATNAME, FIELDNAME and the opening
  // department, while the public catalog endpoint has those fields.  Keep a
  // small, term-aware lookup here so that graduation rules use the same
  // classification that students see on catalog.cgu.edu.tw.
  function termIdForRow(row) {
    row = row || {};
    var direct = first(row.TERMID, row.termid, row.TERM_ID, row.SEMESTERID);
    if (direct !== '') return String(direct);
    var year = key(first(row.ACADMICYEAR, row.YEAR, row.學年));
    var term = key(first(row.ACADMICTERM, row.TERM, row.學期));
    if (!year || !term) return '';
    var found = state.semesters.find(function (item) {
      var itemYear = key(first(item.ACADMICYEAR, item.YEAR, item.學年));
      var itemTerm = key(first(item.ACADMICTERM, item.TERM, item.學期));
      return itemYear === year && itemTerm === term;
    });
    return found ? String(first(found.TERMID, found.termid, found.TERM_ID, '')) : '';
  }

  function catalogRows(payload) {
    if (typeof payload === 'string') {
      try { payload = JSON.parse(payload); } catch (_) { return []; }
    }
    var rows = asArray(payload);
    if (rows.length) return rows;
    if (payload && typeof payload === 'object' && (
      payload.CCOURSENAME || payload.ECOURSENAME || payload.CALL_ID ||
      payload.CLASSIFICATIONCATNAME || payload.SECTIONID
    )) return [payload];
    return [];
  }

  function catalogRowForGrade(payload, gradeRow) {
    var rows = catalogRows(payload);
    if (!rows.length) return null;
    var call = key(first(gradeRow.CALL_ID, gradeRow.callId, gradeRow.科目代號, gradeRow.COURSECODE));
    var name = nameKey(courseRowName(gradeRow));
    var exactCall = call ? rows.filter(function (item) {
      return key(first(item.CALL_ID, item.callId, item.科目代號, item.COURSECODE)) === call;
    }) : rows;
    var candidates = exactCall.length ? exactCall : rows;
    var exactName = candidates.find(function (item) { return name && nameKey(courseRowName(item)) === name; });
    return exactName || candidates[0] || null;
  }

  function mergeCatalogMetadata(row, detail) {
    if (!detail) return row;
    var merged = Object.assign({}, detail, row);
    // The catalog is authoritative for classification and opening unit for
    // the matching term/course.  Preserve transcript values only when the
    // catalog response does not contain the field.
    [
      'CLASSIFICATIONCATNAME', 'COURSECATNAME', 'COURSECATEGORY',
      'CATEGORYNAME', 'CATEGORY', 'CLASSIFICATION', '課程類別', '課程分類',
      'FIELDNAME', 'FIELD', 'FIELDNAME_C', 'DEPARTMENTNAME_C',
      'DEPARTMENTNAME', 'DEPTNAME_C', 'DEPTNAME', 'DEPARTMENT', 'DEPT',
      'CALL_ID', 'SECTIONID', 'CREDITS'
    ].forEach(function (field) {
      if (text(detail[field])) merged[field] = detail[field];
      else if (text(row[field])) merged[field] = row[field];
    });
    return merged;
  }

  function catalogPathForGrade(row) {
    var termid = termIdForRow(row);
    var call = first(row && row.CALL_ID, row && row.callId, row && row.科目代號, row && row.COURSECODE);
    if (!termid || !text(call)) return '';
    var params = [
      ['termid', termid], ['departmentid', ''], ['call_id', call],
      ['keyward', ''], ['sectionid', ''], ['teaName', ''], ['cName', ''],
      ['year', ''], ['fieldid', ''], ['week', ''], ['stime', ''],
      ['etime', ''], ['lang', '']
    ];
    return 'Course/GetCourseSections?' + params.map(function (pair) {
      return encodeURIComponent(pair[0]) + '=' + encodeURIComponent(pair[1]);
    }).join('&');
  }

  function enrichGradeRows(rows) {
    rows = Array.isArray(rows) ? rows : [];
    var work = rows.map(function (row, index) {
      return { row: row, index: index, path: catalogPathForGrade(row) };
    }).filter(function (item) { return item.path; });
    if (!work.length) return Promise.resolve(rows);

    // Keep requests in small batches.  A transcript may contain many years
    // of courses and the catalog service throttles large bursts.
    var enriched = rows.slice();
    function batch(start) {
      if (start >= work.length) return Promise.resolve(enriched);
      var chunk = work.slice(start, start + 6);
      return Promise.all(chunk.map(function (item) {
        return request(item.path).then(function (payload) {
          var detail = catalogRowForGrade(payload, item.row);
          if (detail) enriched[item.index] = mergeCatalogMetadata(item.row, detail);
        }).catch(function () {
          // Static exact-course/domain mappings remain available when a
          // historical catalog row cannot be looked up.
        });
      })).then(function () { return batch(start + chunk.length); });
    }
    return batch(0);
  }
  function profileFromPayload(payload) {
    var objects = [];
    function visit(value, depth) {
      if (!value || depth > 5) return;
      if (Array.isArray(value)) return value.forEach(function (item) { visit(item, depth + 1); });
      if (typeof value !== 'object') return;
      objects.push(value);
      Object.keys(value).forEach(function (field) {
        if (field === 'data' || field === 'result' || field === 'rows' || field === 'items') visit(value[field], depth + 1);
      });
    }
    visit(payload, 0);
    var department = '';
    var admissionTerm = '';
    var departmentFields = ['DEPARTMENTNAME_C', 'DEPARTMENTNAME', 'DEPTNAME_C', 'DEPTNAME', 'DEPARTMENT', 'DEPT', '系所', '系所名稱'];
    var admissionFields = ['ADMISSIONTERM', 'ADMISSION_TERM', 'ADMISSIONYEAR', 'ADMISSION_YEAR', 'ENTRANCEYEAR', 'ENTRANCE_YEAR', 'YEAROFENTRY', '入學學年度', '入學年度', '入學學期'];
    objects.some(function (item) {
      if (!department) {
        department = text(first.apply(null, departmentFields.map(function (field) { return item[field]; })));
      }
      if (!admissionTerm) {
        var raw = text(first.apply(null, admissionFields.map(function (field) { return item[field]; })));
        var match = raw.match(/(?:民國|學年度)?\s*(\d{2,4})(?:\s*[-－/]?\s*([123]))?/);
        if (match) admissionTerm = match[1] + (match[2] ? '-' + match[2] : '');
      }
      return Boolean(department && admissionTerm);
    });
    return { department: department, admissionTerm: admissionTerm };
  }
  function inferDepartmentFromRows(rows) {
    var counts = new Map();
    rows.forEach(function (row) {
      var department = text(first(row && row.DEPARTMENTNAME_C, row && row.DEPARTMENTNAME, row && row.DEPTNAME_C, row && row.DEPTNAME, row && row.開課單位));
      if (!department || /通識|體育|英文|共同/.test(department)) return;
      counts.set(department, (counts.get(department) || 0) + 1);
    });
    var best = '';
    counts.forEach(function (count, department) { if (!best || count > counts.get(best)) best = department; });
    return best;
  }
  function applyInferredProfile(payloads, rows) {
    var profile = { department: '', admissionTerm: '' };
    payloads.some(function (payload) {
      var found = profileFromPayload(payload);
      if (!profile.department && found.department) profile.department = found.department;
      if (!profile.admissionTerm && found.admissionTerm) profile.admissionTerm = found.admissionTerm;
      return profile.department && profile.admissionTerm;
    });
    if (!state.department) state.department = profile.department || inferDepartmentFromRows(rows) || '';
    if (!state.admissionTerm) state.admissionTerm = profile.admissionTerm || '';
    if (state.department || state.admissionTerm) saveSettings();
  }
  function load() {
    state.busy = true; state.error = ''; render();
    var stid = studentId();
    if (!stid) {
      state.selected = domCourses(); state.grades = [];
      state.busy = false;
      state.error = state.selected.length ? '' : '首頁沒有課程資料。請先開啟 catalog.cgu.edu.tw/stugrade 或 /stucourse 讀取一次，再回到 iCGU 首頁重新整理。';
      render(); return;
    }
    request('Course/GetSemester').then(function (payload) {
      state.semesters = asArray(payload);
      if (!state.semesters.length) throw new Error('找不到目前學期資料。');
      var savedTerm = localStorage.getItem(STORE + ':term');
      try {
        if (typeof GM_getValue === 'function') {
          var sharedTerm = GM_getValue(STORE + ':term', '');
          if (sharedTerm && typeof sharedTerm.then !== 'function') savedTerm = sharedTerm;
        }
      } catch (_) { /* use local term */ }
      state.term = state.semesters.find(function (item) { return String(item.TERMID) === String(savedTerm); }) || state.semesters[0];
      localStorage.setItem(STORE + ':term', String(state.term.TERMID));
      try { if (typeof GM_setValue === 'function') GM_setValue(STORE + ':term', String(state.term.TERMID)); } catch (_) { /* ignore unavailable GM storage */ }
      return Promise.allSettled([
        request('Course/GetStudentSection?termid=' + encodeURIComponent(state.term.TERMID) + '&studentid=' + encodeURIComponent(stid)),
        request('Course/GetStudentGrade?studentid=' + encodeURIComponent(stid)),
        request('Course/GetStudentTranscript?studentid=' + encodeURIComponent(stid)),
        request('Course/GetStudentUnderStudies?studentid=' + encodeURIComponent(stid))
      ]);
    }).then(function (results) {
      var selectedPayload = results[0] && results[0].status === 'fulfilled' ? results[0].value : [];
      var gradePayload = results[1] && results[1].status === 'fulfilled' ? results[1].value : [];
      var transcriptPayload = results[2] && results[2].status === 'fulfilled' ? results[2].value : [];
      var profilePayload = results[3] && results[3].status === 'fulfilled' ? results[3].value : [];
      var selectedRows = asArray(selectedPayload);
      var gradeRows = asArray(gradePayload);
      var transcriptRows = asArray(transcriptPayload);
      if (stid) rememberStudentId(stid);
      applyInferredProfile([profilePayload, selectedPayload], selectedRows.concat(gradeRows));
      state.selected = asArray(selectedPayload).map(normalizeSelected);
      if (!gradeRows.length && transcriptRows.length) gradeRows = transcriptRows;
      gradeRows = mergeGradeMetadata(gradeRows, transcriptRows);
      if (!state.selected.length) state.selected = domCourses();
      if (!state.selected.length && !state.grades.length) throw new Error('目前頁面沒有可讀取的課程資料。');
      return enrichGradeRows(gradeRows).then(function (enrichedRows) {
        state.grades = enrichedRows.map(normalizeGrade);
        return loadTimes();
      });
    }).catch(function (error) {
      state.error = error.message || '讀取 iCGU 資料失敗';
      if (!state.selected.length) state.selected = domCourses();
    }).finally(function () {
      state.lastLoadedAt = new Date(); state.busy = false; render();
    });
  }

  function currentCalculation() {
    var rules = state.rules.map(function (rule) {
      var copy = Object.assign({}, rule);
      copy.countInProgress = state.includeInProgress;
      copy.countPlanned = state.includePlanned;
      copy.domainChoices = state.domainChoices[rule.id];
      return copy;
    });
    if (!Calculator) return null;
    return Calculator.calculate({
      rules: rules,
      courses: state.grades,
      // A successful allocation is already a confirmed selection and must be
      // counted even when the user does not opt in to speculative planned
      // courses. Other planned/in-progress rows still follow the checkbox.
      selectedCourses: state.selected.filter(function (course) {
        return course.passed || state.includePlanned;
      }),
      department: state.department,
      admissionTerm: state.admissionTerm,
      programs: state.honors ? ['honors'] : []
    });
  }
  function loadExternalRules(auto) {
    var url = text(state.externalRulesUrl);
    if (!url) {
      state.rulesError = '請先輸入外部規則資料 URL。';
      if (!auto) render();
      return Promise.resolve(false);
    }
    if (!RulesLoader || typeof RulesLoader.load !== 'function') {
      state.rulesError = '外部規則載入器尚未載入。請重新安裝建置後的腳本。';
      if (!auto) render();
      return Promise.resolve(false);
    }
    state.rulesLoading = true;
    state.rulesError = '';
    render();
    return RulesLoader.load(url).then(function (payload) {
      var rules = payload && Array.isArray(payload.rules) ? payload.rules : [];
      if (!rules.length) throw new Error('外部資料沒有可用規則');
      state.rules = rules;
      state.ruleSource = '外部資料庫';
      state.rulesLoadedAt = payload.loadedAt || new Date().toISOString();
      saveSettings();
      return true;
    }).catch(function (error) {
      state.rulesError = error && error.message ? error.message : '外部規則載入失敗';
      return false;
    }).finally(function () {
      state.rulesLoading = false;
      render();
    });
  }
  function percent(value) { return Math.round(Math.max(0, Math.min(1, Number(value) || 0)) * 100); }
  function discussionLinks(course) {
    var q = encodeURIComponent(text(course.name) + ' ' + text(course.raw && course.raw.CALL_ID));
    var official = course.id ? 'https://i.cgu.edu.tw/course?sectionid=' + encodeURIComponent(course.id) : 'https://i.cgu.edu.tw/course';
    return '<div class="cgu-links"><a target="_blank" rel="noopener" href="' + official + '">官方課程資訊</a>' +
      '<a target="_blank" rel="noopener" href="https://www.dcard.tw/f/cgu?query=' + q + '">Dcard 長庚版搜尋</a>' +
      '<a target="_blank" rel="noopener" href="https://www.google.com/search?q=site%3Aptt.cc%2Fbbs%2FCGU+' + q + '">PTT CGU 搜尋</a>' +
      '<a target="_blank" rel="noopener" href="https://www.google.com/search?q=' + encodeURIComponent('長庚大學 ' + text(course.name) + ' 評價') + '">網路討論搜尋</a></div>';
  }
  function ensurePanel() {
    var root = document.getElementById('cgu-course-helper');
    if (root) return root;
    var isCatalog = location.hostname === 'catalog.cgu.edu.tw';
    root = document.createElement('aside'); root.id = 'cgu-course-helper'; root.className = isCatalog ? 'cgu-catalog-dock' : ''; root.setAttribute('aria-label', 'CGU 選課助手');
    root.innerHTML = '<button class="cgu-fab" type="button">CGU 助手</button><section class="cgu-box" hidden><header><strong>CGU 選課助手</strong><span class="cgu-header-actions"><button data-action="refresh" type="button" title="重新讀取">↻</button><button data-action="close" type="button" title="關閉">×</button></span></header><nav class="cgu-tabs"><button data-tab="schedule" type="button">課表</button><button data-tab="graduation" type="button">畢業門檻</button><button data-tab="links" type="button">討論連結</button><button data-tab="settings" type="button">設定</button></nav><div class="cgu-body"></div></section>';
    document.body.appendChild(root);
    var style = document.createElement('style');
    style.textContent = ':root{--cgu-dock-width:clamp(380px,42vw,620px)}body.cgu-catalog-split{margin-right:var(--cgu-dock-width)!important}#cgu-course-helper{all:initial;position:fixed;z-index:2147483647;right:18px;bottom:18px;font:14px/1.45 Arial,"Microsoft JhengHei",sans-serif;color:#243447}#cgu-course-helper *{box-sizing:border-box}#cgu-course-helper button{font:inherit}.cgu-fab{border:0;border-radius:999px;background:#e39800;color:#222;padding:10px 16px;box-shadow:0 3px 12px #0004;cursor:pointer}.cgu-box{position:absolute;right:0;bottom:52px;width:min(600px,calc(100vw - 36px));max-height:82vh;overflow:auto;background:#fff;border:1px solid #d1c7ac;border-radius:12px;box-shadow:0 8px 30px #0004}.cgu-box header{display:flex;justify-content:space-between;align-items:center;padding:12px 14px;background:#e39800}.cgu-header-actions button{border:0;background:transparent;font-size:20px;cursor:pointer;margin-left:8px}.cgu-tabs{display:flex;border-bottom:1px solid #ddd}.cgu-tabs button{flex:1;border:0;background:#fff;padding:9px 3px;cursor:pointer;color:#475467}.cgu-tabs button.active{color:#a15c00;border-bottom:2px solid #e39800;font-weight:bold}.cgu-body{padding:12px}.cgu-card{border:1px solid #ddd;border-radius:8px;margin:7px 0;padding:9px}.cgu-muted{color:#667085;font-size:12px}.cgu-warn{color:#a15c00}.cgu-ok{color:#087443}.cgu-grid{display:grid;grid-template-columns:40px repeat(6,minmax(55px,1fr));font-size:11px;min-width:500px}.cgu-grid>div{min-height:34px;padding:3px;border:1px solid #eee;overflow-wrap:anywhere}.cgu-grid .head{background:#f3ead7;font-weight:bold;text-align:center;min-height:24px}.cgu-cell-course{display:block;background:#fff2cc;border-left:3px solid #e39800;border-radius:3px;padding:2px;margin:1px 0}.cgu-cell-conflict{background:#ffd9d9;border-left-color:#d92d20}.cgu-bar{height:8px;background:#eee;border-radius:5px;overflow:hidden;margin-top:5px}.cgu-bar span{display:block;height:100%;background:#e39800}.cgu-links a{display:inline-block;margin:4px 8px 4px 0;color:#175cd3;text-decoration:underline}.cgu-form label{display:block;margin:8px 0}.cgu-form input[type=text],.cgu-form select{width:100%;border:1px solid #cfd4dc;border-radius:5px;padding:6px}.cgu-form button,.cgu-import{border:1px solid #c48400;background:#fff7e6;border-radius:5px;padding:6px 9px;cursor:pointer}.cgu-scroll{overflow-x:auto}.cgu-status{font-size:12px;padding:6px 0}#cgu-course-helper.cgu-catalog-dock{display:block!important;top:0!important;right:0!important;bottom:0!important;left:auto!important;width:var(--cgu-dock-width)!important;height:100vh!important;overflow:visible!important}.cgu-catalog-dock .cgu-fab{display:none}.cgu-catalog-dock .cgu-box{position:absolute;inset:0;width:100%;max-height:none;border-radius:0;box-shadow:-5px 0 22px #0003}.cgu-catalog-dock .cgu-body{height:calc(100vh - 104px);overflow:auto}.cgu-card>summary{cursor:pointer;list-style:none}.cgu-card>summary::-webkit-details-marker{display:none}.cgu-card>summary b::after{content:" ▸";color:#667085}.cgu-card[open]>summary b::after{content:" ▾"}.cgu-list{margin:4px 0 8px;padding-left:18px;font-size:12px}.cgu-list select{font:inherit;max-width:180px}';
    if (isCatalog) document.body.classList.add('cgu-catalog-split');
    document.head.appendChild(style);
    root.querySelector('.cgu-fab').addEventListener('click', function () { state.open = !state.open; root.querySelector('.cgu-box').hidden = !state.open; render(); });
    root.addEventListener('click', function (event) {
      var element = event.target && event.target.closest ? event.target : event.target && event.target.parentElement;
      var target = element && element.closest ? element.closest('[data-tab],[data-action]') : null;
      if (!target) return;
      if (target.dataset.tab) { state.tab = target.dataset.tab; render(); }
      if (target.dataset.action === 'close') { state.open = isCatalog; root.querySelector('.cgu-box').hidden = !state.open; }
      if (target.dataset.action === 'refresh') load();
      if (target.dataset.action === 'load-external-rules') loadExternalRules(false);
      if (target.dataset.action === 'reset-rules') {
        state.rules = DEFAULT_RULES.rules || DEFAULT_RULES;
        state.ruleSource = '內建 seed';
        saveSettings();
        render();
      }
    });
    root.addEventListener('change', function (event) {
      var target = event.target;
      if (target.dataset.setting === 'department') state.department = target.value;
      if (target.dataset.setting === 'admissionTerm') state.admissionTerm = target.value;
      if (target.dataset.setting === 'includePlanned') state.includePlanned = target.checked;
      if (target.dataset.setting === 'includeInProgress') state.includeInProgress = target.checked;
      if (target.dataset.setting === 'honors') state.honors = target.checked;
      if (target.dataset.setting === 'externalRulesUrl') state.externalRulesUrl = target.value;
      if (target.dataset.domainRule) {
        var picks = state.domainChoices[target.dataset.domainRule] = state.domainChoices[target.dataset.domainRule] || {};
        if (target.value) picks[target.dataset.domainCourse] = target.value; else delete picks[target.dataset.domainCourse];
        saveSettings(); render();
        return;
      }
      if (target.dataset.setting === 'term') {
        state.term = state.semesters.find(function (item) { return String(item.TERMID) === String(target.value); }) || state.term;
        if (state.term) localStorage.setItem(STORE + ':term', String(state.term.TERMID));
        load();
        return;
      }
      if (target.dataset.setting) { saveSettings(); render(); }
      if (target.dataset.importRules === 'true' && target.files && target.files[0]) {
        var reader = new FileReader(); reader.onload = function () {
          try {
            var parsed = JSON.parse(reader.result);
            var rules = Array.isArray(parsed) ? parsed : parsed.rules;
            if (!Array.isArray(rules) || !rules.length) throw new Error('找不到 rules 陣列');
            state.rules = rules; state.ruleSource = '使用者匯入'; saveSettings(); render();
          } catch (error) { window.alert('規則 JSON 匯入失敗：' + error.message); }
        }; reader.readAsText(target.files[0], 'utf-8');
      }
    });
    return root;
  }
  function renderSchedule() {
    var html = ['<div class="cgu-status">目前學期：' + esc(state.term && (state.term.LABEL || state.term.label || (state.term.ACADMICYEAR + '-' + state.term.ACADMICTERM))) + '；預選 ' + state.selected.length + ' 門</div><div class="cgu-scroll"><div class="cgu-grid"><div class="head">節</div>'];
    DAYS.forEach(function (day) { html.push('<div class="head">' + day + '</div>'); });
    PERIODS.forEach(function (period) {
      html.push('<div>' + period + '</div>');
      DAYS.forEach(function (day) {
        var courses = state.selected.filter(function (course) { return courseSlots(course).some(function (slot) { return slot.day === day && slot.period === period; }); });
        html.push('<div>' + courses.map(function (course) { return '<span class="cgu-cell-course' + (courses.length > 1 ? ' cgu-cell-conflict' : '') + '" title="' + esc(course.time) + '">' + esc(course.name || '未命名') + '</span>'; }).join('') + '</div>');
      });
    });
    html.push('</div></div><p class="cgu-muted">紅色格表示時段重疊；時間以 iCGU 的節次資料或課程時間欄位解析。</p>');
    return html.join('');
  }
  function renderGraduation() {
    var report = currentCalculation();
    if (!report) return '<p class="cgu-warn">計算模組尚未載入。</p>';
    var total = report.total;
    var html = '<details class="cgu-card" data-id="total"><summary><b>畢業總學分</b><div><strong>' + total.countedCredits + ' / ' + total.requiredCredits + '</strong> 學分；尚缺 ' + total.missingCredits + ' 學分</div><div class="cgu-bar"><span style="width:' + percent(total.requiredCredits ? total.countedCredits / total.requiredCredits : 0) + '%"></span></div></summary>' + courseList('已計入課程', total.validCourses) + '</details>';
    html += '<p class="cgu-muted">系所：' + esc(state.department || '未設定') + '；入學學期：' + esc(state.admissionTerm || '未設定') + '；規則：' + esc(state.ruleSource) + '</p>';
    if (!state.department || !state.admissionTerm) html += '<p class="cgu-warn">請在「設定」選擇系所並填入入學學年度，才能套用對應規則。</p>';
    html += report.requirements.map(function (item) {
      var extra = item.minDomains ? '；達標領域 ' + item.qualifyingDomains.length + '/' + item.minDomains : '';
      return '<details class="cgu-card" data-id="' + esc(item.id) + '"><summary><b>' + esc(item.label) + '</b><div class="' + (item.complete ? 'cgu-ok' : 'cgu-warn') + '">' + item.countedCredits + ' / ' + item.requiredCredits + ' 學分' + (item.complete ? '（已達標）' : '（尚缺 ' + item.missingCredits + '）') + extra + '</div><div class="cgu-bar"><span style="width:' + percent(item.progress) + '%"></span></div></summary>' + requirementDetail(item) + '</details>';
    }).join('');
    html += '<p class="cgu-muted">本地程式依規則資料計算；正式畢業資格仍以系辦/教務處審核為準。</p>';
    return html;
  }
  var STATUS_LABEL = { passed: '已通過', inProgress: '修課中', planned: '預選', failed: '未通過' };
  function courseList(title, courses) {
    if (!courses || !courses.length) return '<p class="cgu-muted">' + esc(title) + '：尚無</p>';
    return '<p class="cgu-muted">' + esc(title) + '（' + courses.length + ' 門）</p><ul class="cgu-list">' + courses.map(function (c) {
      return '<li>' + esc(c.name) + ' · ' + esc(c.credits) + ' 學分 · ' + esc(STATUS_LABEL[c.status] || c.status) + '</li>';
    }).join('') + '</ul>';
  }
  // 跨多領域的課可手動指定領域；「自動」由計算器挑出達標領域最多的分配。
  function domainAssignmentList(item) {
    if (!item.assignments.length) return '<p class="cgu-muted">已計入課程：尚無</p>';
    var picks = state.domainChoices[item.id] || {};
    return '<p class="cgu-muted">已計入課程與所屬領域（' + item.assignments.length + ' 門）</p><ul class="cgu-list">' + item.assignments.map(function (a) {
      var c = a.course, courseKey = nameKey(c.name), domain;
      if (a.candidates.length > 1) {
        domain = '<select data-domain-rule="' + esc(item.id) + '" data-domain-course="' + esc(courseKey) + '"><option value="">自動（' + esc(a.domain) + '）</option>' +
          a.candidates.map(function (d) { return '<option value="' + esc(d) + '"' + (picks[courseKey] === d ? ' selected' : '') + '>' + esc(d) + '</option>'; }).join('') + '</select>';
      } else domain = esc(a.domain);
      return '<li>' + esc(c.name) + ' · ' + esc(c.credits) + ' 學分 · ' + esc(STATUS_LABEL[c.status] || c.status) + ' · ' + domain + '</li>';
    }).join('') + '</ul>';
  }
  // 展開門檻卡片：只列出已修過、修課中（或預選）且計入這一項的課程。
  function requirementDetail(item) {
    var rule = item.rule || {};
    var html = rule.domainCourses ? domainAssignmentList(item) : courseList('已計入課程', item.courses);
    if (rule.notes) html += '<p class="cgu-muted">' + esc(rule.notes) + '</p>';
    return html;
  }
  function renderLinks() {
    var courses = state.selected.length ? state.selected : state.grades;
    if (!courses.length) return '<p class="cgu-muted">尚未讀到課程資料。</p>';
    return '<p class="cgu-muted">連結會以課名、科目代號建立搜尋字串，不會把登入 token 傳給外部網站。</p>' + courses.map(function (course) {
      return '<div class="cgu-card"><b>' + esc(course.name) + '</b><div class="cgu-muted">' + esc(course.id || '') + ' · ' + esc(course.credits) + ' 學分</div>' + discussionLinks(course) + '</div>';
    }).join('');
  }
  function departmentOptions() {
    var names = (DEFAULT_RULES.departments || []).map(function (d) { return d.name; });
    state.rules.forEach(function (rule) {
      (rule.departments || []).forEach(function (name) {
        if (name && name !== '*' && names.indexOf(name) < 0) names.push(name);
      });
    });
    // 自動偵測或舊設定的名稱不在清單中時仍保留，避免切換分頁就被清掉。
    if (state.department && names.indexOf(state.department) < 0) names.unshift(state.department);
    return '<option value="">請選擇系所</option>' + names.map(function (name) {
      return '<option value="' + esc(name) + '"' + (name === state.department ? ' selected' : '') + '>' + esc(name) + '</option>';
    }).join('');
  }
  function renderSettings() {
    var termOptions = state.semesters.map(function (item) { var value = String(item.TERMID); var label = first(item.LABEL, item.label, item.ACADMICYEAR && item.ACADMICYEAR + '-' + item.ACADMICTERM, value); return '<option value="' + esc(value) + '" ' + (state.term && String(state.term.TERMID) === value ? 'selected' : '') + '>' + esc(label) + '</option>'; }).join('');
    var externalStatus = state.rulesLoading ? '正在載入…' : (state.rulesError ? state.rulesError : (state.rulesLoadedAt ? '最近載入：' + state.rulesLoadedAt : '尚未載入'));
    return '<form class="cgu-form" onsubmit="return false"><label>讀取學期<select data-setting="term">' + termOptions + '</select></label><label>系所（可輸入公告上的完整名稱）<input data-setting="department" type="text" value="' + esc(state.department) + '" placeholder="例如：資訊工程學系"></label><label>入學學年度/學期<input data-setting="admissionTerm" type="text" value="' + esc(state.admissionTerm) + '" placeholder="例如：112 或 112-1"></label><label><input data-setting="includePlanned" type="checkbox" ' + (state.includePlanned ? 'checked' : '') + '> 把預選課程納入預估</label><label><input data-setting="includeInProgress" type="checkbox" ' + (state.includeInProgress ? 'checked' : '') + '> 把修課中課程納入預估</label><label><input data-setting="honors" type="checkbox" ' + (state.honors ? 'checked' : '') + '> 修讀榮譽學程（目前僅 112 學年度入學規則；學分另計，不併入畢業總學分）</label><label>外部規則資料 URL（JSON、.sql 或 SQLite .db）<input data-setting="externalRulesUrl" type="text" value="' + esc(state.externalRulesUrl) + '" placeholder="https://raw.githubusercontent.com/Hanson0901/cgu_tmpo/hanson/CGU-Course-Selector-Web/userscript/data/graduation-rules.sqlite"></label><button data-action="load-external-rules" type="button" ' + (state.rulesLoading ? 'disabled' : '') + '>載入外部規則</button><label>匯入規則 JSON（格式：{ "rules": [...] }）<input class="cgu-import" data-import-rules="true" type="file" accept="application/json,.json"></label></form><p class="cgu-muted">目前來源：' + esc(state.ruleSource) + '。' + esc(externalStatus) + '</p><p class="cgu-muted">SQLite schema／seed：userscript/data/graduation-rules.sql；外部資料失敗時會保留目前規則。</p><button class="cgu-form" data-action="reset-rules" type="button">恢復內建 seed</button>';
  }
  function render() {
    var root = ensurePanel(), box = root.querySelector('.cgu-box'), body = root.querySelector('.cgu-body');
    box.hidden = !state.open;
    root.querySelectorAll('[data-tab]').forEach(function (button) { button.classList.toggle('active', button.dataset.tab === state.tab); });
    if (!state.open) return;
    if (state.busy) { body.innerHTML = '<p>正在讀取 iCGU 課表與成績…</p>'; return; }
    if (state.error && !state.selected.length && !state.grades.length) body.innerHTML = '<p class="cgu-warn">' + esc(state.error) + '</p><button data-action="refresh" type="button">重新讀取</button>';
    else if (state.tab === 'graduation') {
      var open = Array.from(body.querySelectorAll('details[open][data-id]')).map(function (d) { return d.dataset.id; });
      body.innerHTML = renderGraduation();
      open.forEach(function (id) { var d = body.querySelector('details[data-id="' + CSS.escape(id) + '"]'); if (d) d.open = true; });
    }
    else if (state.tab === 'links') body.innerHTML = renderLinks();
    else if (state.tab === 'settings') body.innerHTML = renderSettings();
    else body.innerHTML = renderSchedule();
  }
  ensurePanel(); readSettings(); render();
  if (state.externalRulesUrl) loadExternalRules(true);
  load();
  var lastUrl = location.href, timer = null;
  function routeChanged() {
    if (location.href === lastUrl) return;
    lastUrl = location.href;
    clearTimeout(timer); timer = setTimeout(load, 500);
  }
  ['pushState', 'replaceState'].forEach(function (method) {
    var original = history[method];
    history[method] = function () { var result = original.apply(this, arguments); routeChanged(); return result; };
  });
  window.addEventListener('popstate', routeChanged);
  new MutationObserver(function () { if (state.open && !state.busy) { clearTimeout(timer); timer = setTimeout(function () { if (!state.selected.length) { state.selected = domCourses(); render(); } }, 800); } }).observe(document.body, { childList: true, subtree: true });
})();
