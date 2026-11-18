// ==UserScript==
// @name         CGU iCGU Course Helper
// @namespace    https://github.com/Wei-ChengTW/CGU-Course-Selector-Web
// @version      0.2.2
// @description  Add schedule preview, graduation progress and course discussion links to iCGU
// @match        https://i.cgu.edu.tw/*
// @match        https://catalog.cgu.edu.tw/*
// @connect      catalog.cgu.edu.tw
// @grant        GM_xmlhttpRequest
// @grant        GM_getValue
// @grant        GM_setValue
// @run-at       document-idle
// @noframes
// ==/UserScript==
/*
 * CGU graduation calculator (browser only, no framework/dependencies).
 *
 * The userscript feeds this module the courses visible on i.cgu.edu.tw and a
 * rule set from data/graduation-rules.json.  Rules are deliberately data
 * driven: adding a department or a cohort does not require changing code.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.CGUGraduationCalculator = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var PASS_MARKS = new Set(["P", "PASS", "PASSED", "S", "通過", "及格", "合格", "抵免", "免修", "採認", "認列", "認抵", "核准"]);
  var FAIL_MARKS = new Set(["F", "FAIL", "不及格", "未通過", "停修"]);
  var IN_PROGRESS_MARKS = new Set(["", "I", "修課中", "進行中", "選課"]);

  function number(value, fallback) {
    if (typeof value === "number" && isFinite(value)) return value;
    var match = String(value == null ? "" : value).replace(",", "").match(/-?\d+(?:\.\d+)?/);
    return match ? Number(match[0]) : (fallback === undefined ? 0 : fallback);
  }

  function text(value) { return String(value == null ? "" : value).trim(); }
  function key(value) {
    return text(value).toLocaleLowerCase().replace(/[\s　\-_－—–:：]/g, "");
  }
  function nameKey(value) { return key(value).replace(/[()（）]/g, ""); }
  function firstValue() {
    for (var i = 0; i < arguments.length; i += 1) {
      if (arguments[i] !== undefined && arguments[i] !== null && arguments[i] !== "") return arguments[i];
    }
    return "";
  }

  function courseStatus(course) {
    if (course.passed === true || ["true", "1", "yes", "y", "是", "通過", "及格"].indexOf(key(firstValue(course.是否通過, course.APPROVED))) >= 0) return "passed";
    if (course.failed === true || ["false", "0", "no", "n", "否", "不及格", "未通過"].indexOf(key(firstValue(course.是否通過, course.APPROVED))) >= 0) {
      // A CSV row marked false with no grade is normally an in-progress
      // course; an explicit failing grade remains failed below.
      if (course.grade != null || course.score != null || course.成績 != null || course.修課成績 != null || course.SCORE != null) {
        var explicit = key(firstValue(course.grade, course.score, course.成績, course.修課成績, course.SCORE));
        if (FAIL_MARKS.has(explicit) || (explicit && isFinite(number(explicit, NaN)) && number(explicit, NaN) < 60)) return "failed";
      }
    }
    if (course.status) {
      var status = key(course.status);
      if (["passed", "pass", "completed", "通過", "及格"].indexOf(status) >= 0) return "passed";
      if (["planned", "selected", "預選", "已選", "選課"].indexOf(status) >= 0) return "planned";
      if (["inprogress", "current", "修課中", "進行中"].indexOf(status) >= 0) return "inProgress";
      if (["failed", "fail", "不及格"].indexOf(status) >= 0) return "failed";
    }
    var mark = key(firstValue(course.grade, course.score, course.成績, course.修課成績, course.SCORE));
    if (PASS_MARKS.has(mark)) return "passed";
    if (FAIL_MARKS.has(mark)) return "failed";
    if (IN_PROGRESS_MARKS.has(mark)) return course.planned ? "planned" : "inProgress";
    var score = number(firstValue(course.grade, course.score, course.成績, course.修課成績, course.SCORE), NaN);
    if (isFinite(score)) return score >= 60 ? "passed" : "failed";
    return course.planned ? "planned" : "inProgress";
  }

  function normalizeCourse(raw, index) {
    raw = raw || {};
    var name = text(firstValue(
      raw.name, raw.courseName, raw.course_name, raw.title, raw.subjectName,
      raw.課程名稱, raw.CCOURSENAME, raw.ECOURSENAME, raw.COURSENAME,
      raw.COURSE_NAME, raw.SUBJECTNAME
    ));
    var id = text(firstValue(
      raw.id, raw.courseId, raw.course_id, raw.code, raw.課號, raw.科目代號,
      raw.開課序號, raw.SECTIONID, raw.sectionid, raw.CALL_ID, raw.call_id,
      name + "#" + index
    ));
    var status = courseStatus(raw);
    return {
      id: id || name + "#" + index,
      name: name,
      credits: Math.max(0, number(firstValue(
        raw.credits, raw.credit, raw.CREDITS, raw.CREDIT, raw.學分, raw.學分數,
        raw.EARNEDCREDITS, raw.EARN_CREDIT, raw.REALCREDITS
      ), 0)),
      category: text(firstValue(
        raw.category, raw.type, raw.課程類別, raw.課程分類, raw.課程性質,
        raw.CLASSIFICATIONCATNAME, raw.COURSECATNAME, raw.COURSECATEGORY,
        raw.CATEGORYNAME, raw.CATEGORY, raw.CLASSIFICATION, raw.CLASSNAME,
        raw.COURSETYPE, raw.COURSE_TYPE, raw.SUBJECTTYPE
      )),
      domain: text(firstValue(
        raw.domain, raw.area, raw.領域, raw.FIELDNAME, raw.FIELD,
        raw.FIELDNAME_C, raw.FIELD_NAME, raw.FIELDNAMEC
      )),
      department: text(firstValue(
        raw.department, raw.departmentName, raw.department_name, raw.開課單位,
        raw.DEPARTMENTNAME_C, raw.DEPARTMENTNAME, raw.DEPTNAME_C, raw.DEPTNAME,
        raw.DEPARTMENT, raw.DEPT
      )),
      term: text(firstValue(
        raw.term, raw.semester, raw.學年學期, raw.TERM,
        raw.ACADMICYEAR != null && raw.ACADMICTERM != null ? raw.ACADMICYEAR + "-" + raw.ACADMICTERM : ""
      )),
      status: status,
      passed: status === "passed",
      inProgress: status === "inProgress",
      planned: status === "planned",
      raw: raw
    };
  }

  function normalizeYear(value) {
    var m = text(value).match(/(?:民國|學年度)?\s*(\d{2,4})/);
    if (!m) return null;
    var y = Number(m[1]);
    return y >= 1000 ? y - 1911 : y;
  }

  function matchAdmission(rule, admissionTerm) {
    if (!rule || !rule.admission) return true;
    var admission = rule.admission;
    var term = text(admissionTerm);
    if (admission.terms && admission.terms.length && admission.terms.indexOf(term) < 0) {
      // A list containing semester-specific values must match exactly.  Only
      // year-only lists (e.g. ["112", "113"]) may fall back to the year.
      var year = normalizeYear(term);
      var yearOnly = admission.terms.every(function (x) { return !/[-－\/ ]\s*\d\s*$/.test(text(x)); });
      if (!yearOnly || !year || !admission.terms.some(function (x) { return normalizeYear(x) === year; })) return false;
    }
    var year = normalizeYear(term);
    if (year == null) return true;
    if (admission.minYear != null && year < Number(admission.minYear)) return false;
    if (admission.maxYear != null && year > Number(admission.maxYear)) return false;
    return true;
  }

  function matchDepartment(rule, department) {
    if (!rule || !rule.departments || !rule.departments.length) return true;
    var candidate = key(department);
    return rule.departments.some(function (name) {
      var pattern = key(name);
      if (pattern === "*" || pattern === "all" || pattern === "全部") return true;
      if (!candidate) return false;
      return candidate === pattern || candidate.indexOf(pattern) >= 0 || pattern.indexOf(candidate) >= 0;
    });
  }

  function categoryMatches(course, rule) {
    var categories = rule.categories || (rule.category ? [rule.category] : []);
    if (!categories.length) return true;
    var category = key(course.category);
    // Empty category values are common in GetStudentGrade rows. They are
    // handled in eligible() only when the course name is explicitly mapped
    // to a domain for this rule; an empty value must not act as a wildcard.
    if (!category) return false;
    return categories.some(function (x) {
      var wanted = key(x);
      return category === wanted || category.indexOf(wanted) >= 0 || wanted.indexOf(category) >= 0;
    });
  }

  function nameMatches(name, values) {
    if (!values || !values.length) return false;
    var candidate = nameKey(name);
    return values.some(function (value) {
      var wanted = nameKey(value);
      // A catalog name may add a section marker or delivery suffix, so a
      // mapped name may be a prefix of the catalog name.  The reverse match
      // would incorrectly classify short names such as「現代詩」as the core
      // course「現代詩與當代文化」.
      return candidate === wanted || candidate.indexOf(wanted) >= 0;
    });
  }

  function exactNameMatches(name, values) {
    if (!values || !values.length) return false;
    var candidate = nameKey(name);
    return values.some(function (value) { return candidate === nameKey(value); });
  }

  function normalizeDomainName(value) {
    return key(value).replace(/[（(][^）)]*[）)]/g, "");
  }

  function departmentExcluded(rule, department) {
    var exclusions = rule.excludeDepartments || rule.excludedDepartments || [];
    if (!Array.isArray(exclusions) || !exclusions.length) return false;
    var candidate = key(department);
    if (!candidate) return false;
    return exclusions.some(function (name) {
      var pattern = key(name);
      return pattern === "*" || candidate === pattern || candidate.indexOf(pattern) >= 0 || pattern.indexOf(candidate) >= 0;
    });
  }

  function departmentKey(value) {
    return key(value)
      .replace(/資訊工程學系|資訊工程系|資訊工程/g, "資工")
      .replace(/學系/g, "系");
  }

  function courseDepartmentMatches(course, department) {
    if (!course || !course.department || !department) return true;
    var candidate = departmentKey(course.department);
    var wanted = departmentKey(department);
    return candidate === wanted || candidate.indexOf(wanted) >= 0 || wanted.indexOf(candidate) >= 0;
  }

  function domainFor(course, rule) {
    var map = rule.domainCourses || {};
    var direct = Object.keys(map).find(function (domain) {
      return normalizeDomainName(course.domain) && normalizeDomainName(course.domain) === normalizeDomainName(domain);
    });
    var found = Object.keys(map).find(function (domain) { return nameMatches(course.name, map[domain]); });
    // FIELDNAME is also used as a broad catalog filter (for example 通識 or
    // 校定選修), so an arbitrary non-empty value is not necessarily a
    // graduation domain. Prefer the explicit rule map whenever possible.
    if (direct) return direct;
    if (found) return found;
    return "未分類";
  }

  function hasMappedDomain(course, rule) {
    var map = rule && rule.domainCourses;
    if (!map || !course || !course.name) return false;
    return domainFor(course, rule) !== "未分類";
  }

  function eligible(course, rule, department) {
    if (!course.name || course.status === "failed") return false;
    var explicitlyIncluded = (rule.includeCourseNamesExact && exactNameMatches(course.name, rule.includeCourseNamesExact)) ||
      (rule.includeCourseNames && nameMatches(course.name, rule.includeCourseNames));
    if (rule.sameDepartment && !courseDepartmentMatches(course, department)) return false;
    // Historical grade rows have no CLASSIFICATIONCATNAME. A mapped course
    // can still be classified safely; an unmapped row must not match an
    // empty category and inflate the requirement.
    if (!categoryMatches(course, rule) && !hasMappedDomain(course, rule) && !explicitlyIncluded) return false;
    // Some course names are explicitly reserved for another requirement
    // (for example the 12-credit general-education core).  These exclusions
    // apply for every department and take precedence over broad categories.
    if (rule.excludeCourseNamesAlways && exactNameMatches(course.name, rule.excludeCourseNamesAlways)) return false;
    var restrictedDepartment = departmentExcluded(rule, department);
    if (rule.excludeCourseNames && (!rule.excludeDepartments || restrictedDepartment) && nameMatches(course.name, rule.excludeCourseNames)) return false;
    if (rule.includeCourseNamesExact && !exactNameMatches(course.name, rule.includeCourseNamesExact)) return false;
    if (rule.includeCourseNames && !nameMatches(course.name, rule.includeCourseNames)) return false;
    return true;
  }

  function uniqueCourses(courses, rule, department) {
    var grouped = new Map();
    var priority = { passed: 4, inProgress: 3, planned: 2, failed: 1 };
    courses.forEach(function (course) {
      if (!eligible(course, rule, department)) return;
      // Retakes must count once. Prefer a passed attempt, then in-progress,
      // then a planned attempt; this also prevents a selected duplicate from
      // inflating the total when the historical row is already passed.
      var id = rule.dedupeBy === "id" ? (course.id || course.name) : key(course.name);
      var current = grouped.get(id);
      if (!current || priority[course.status] > priority[current.status] ||
          (priority[course.status] === priority[current.status] && course.credits > current.credits)) {
        grouped.set(id, course);
      }
    });
    return Array.from(grouped.values());
  }

  function summarizeRule(rule, courses, department) {
    var ruleType = rule.type || rule.kind || "credits";
    var list = uniqueCourses(courses, rule, department);
    var passed = list.filter(function (c) { return c.passed; });
    var inProgress = list.filter(function (c) { return c.inProgress; });
    var planned = list.filter(function (c) { return c.planned; });
    var passedCredits = passed.reduce(function (sum, c) { return sum + c.credits; }, 0);
    var inProgressCredits = inProgress.reduce(function (sum, c) { return sum + c.credits; }, 0);
    var plannedCredits = planned.reduce(function (sum, c) { return sum + c.credits; }, 0);
    var domains = {};
    list.forEach(function (c) {
      var domain = domainFor(c, rule);
      if (!domains[domain]) domains[domain] = { passed: 0, inProgress: 0, planned: 0, courses: [] };
      domains[domain][c.status] += c.credits;
      domains[domain].courses.push(c);
    });
    var required = number(firstValue(rule.requiredCredits, rule.required_credits, rule.required, rule.credits), 0);
    var minDomainCredits = number(firstValue(rule.perDomainCredits, rule.minCreditsPerDomain, rule.min_credits_per_domain), 0);
    var countInProgress = rule.countInProgress === true || rule.count_in_progress === 1 || rule.count_in_progress === true;
    var countPlanned = rule.countPlanned === true || rule.count_planned === 1 || rule.count_planned === true;
    var qualifyingDomains = Object.keys(domains).filter(function (domain) {
      var item = domains[domain];
      var domainCredits = item.passed + (countInProgress ? item.inProgress : 0) + (countPlanned ? item.planned : 0);
      // A zero threshold means "has at least one counted course", rather than
      // every domain appearing in the catalog.
      if (domain === "未分類") return false;
      return minDomainCredits > 0 ? domainCredits >= minDomainCredits : domainCredits > 0;
    });
    var counted = passedCredits;
    if (countInProgress) counted += inProgressCredits;
    if (countPlanned) counted += plannedCredits;
    var missingCredits = Math.max(0, required - counted);
    var minDomains = number(firstValue(rule.minDomains, rule.min_domains), 0);
    var missingDomains = Math.max(0, minDomains - qualifyingDomains.length);
    var complete = ruleType === "domains"
      ? missingCredits <= 0 && missingDomains <= 0
      : ruleType === "courses"
        ? (rule.includeCourseNames || []).every(function (name) { return passed.some(function (c) { return nameMatches(c.name, [name]); }); })
        : missingCredits <= 0;
    var progressBase = required > 0 ? counted / required : 1;
    if (ruleType === "domains" && minDomains) {
      progressBase = Math.min(progressBase, qualifyingDomains.length / minDomains);
    }
    return {
      id: rule.id,
      label: rule.label || rule.name || rule.id,
      type: ruleType,
      requiredCredits: required,
      passedCredits: passedCredits,
      inProgressCredits: inProgressCredits,
      plannedCredits: plannedCredits,
      countedCredits: counted,
      missingCredits: missingCredits,
      minDomains: minDomains,
      qualifyingDomains: qualifyingDomains,
      missingDomains: missingDomains,
      countInProgress: countInProgress,
      countPlanned: countPlanned,
      domains: domains,
      courses: list,
      complete: complete,
      status: complete ? "completed" : (counted > 0 || inProgressCredits > 0 || plannedCredits > 0 ? "inProgress" : "missing"),
      progress: Math.max(0, Math.min(1, progressBase))
    };
  }

  function isTotalRule(rule, result) {
    return (result && (result.type === "total" || result.id === "total")) ||
      (rule && ((rule.type || rule.kind) === "total" || rule.id === "total"));
  }

  function countedForResult(course, result) {
    if (!course || course.status === "failed") return false;
    if (course.passed) return true;
    if (course.inProgress && result && result.countInProgress) return true;
    if (course.planned && result && result.countPlanned) return true;
    return false;
  }

  function courseIdentity(course) {
    // Course names are the stable identifier in GetStudentGrade.  Prefer an
    // explicit course code when available, but keep retakes under one name so
    // a failed old attempt cannot add credits beside the passed attempt.
    return nameKey(course && course.name) || key(course && course.id);
  }

  function chooseValidCourse(current, candidate) {
    if (!current) return candidate;
    var priority = { passed: 4, inProgress: 3, planned: 2, failed: 1 };
    var currentPriority = priority[current.status] || 0;
    var candidatePriority = priority[candidate.status] || 0;
    if (candidatePriority > currentPriority) return candidate;
    if (candidatePriority === currentPriority && candidate.credits > current.credits) return candidate;
    return current;
  }

  function selectRules(rules, department, admissionTerm) {
    var list = Array.isArray(rules) ? rules : (rules && Array.isArray(rules.rules) ? rules.rules : []);
    return list.filter(function (rule) {
      return matchDepartment(rule, department) && matchAdmission(rule, admissionTerm);
    });
  }

  function calculate(input) {
    input = input || {};
    var courses = (input.courses || []).concat(input.selectedCourses || []).map(normalizeCourse);
    var rules = selectRules(input.rules || [], input.department, input.admissionTerm);
    var results = rules.map(function (rule) { return summarizeRule(rule, courses, input.department); });
    var total = results.find(function (r) { return r.type === "total" || r.id === "total"; });
    // The total must be the union of courses accepted by at least one selected
    // graduation rule. Summing requirement cards would double-count a course
    // that belongs to more than one category, while summing every passed row
    // would include failed/retaken or otherwise unclassified credits.
    var valid = new Map();
    results.filter(function (result) { return !isTotalRule(null, result); }).forEach(function (result) {
      result.courses.forEach(function (course) {
        if (!countedForResult(course, result)) return;
        var identity = courseIdentity(course);
        if (identity) valid.set(identity, chooseValidCourse(valid.get(identity), course));
      });
    });
    var validCourses = Array.from(valid.values());
    // Before the student selects a department/admission rule, keep the total
    // useful as a provisional transcript total. Once rules are configured,
    // only the valid-course union above is used.
    if (!text(input.department) || !text(input.admissionTerm)) {
      validCourses = courses.filter(function (course) { return course.passed; });
    }
    var countedCredits = validCourses.reduce(function (s, c) { return s + c.credits; }, 0);
    if (total && total.requiredCredits > 0) countedCredits = Math.min(countedCredits, total.requiredCredits);
    var requiredCredits = total ? total.requiredCredits : 0;
    var missingCredits = total ? Math.max(0, requiredCredits - countedCredits) : 0;
    return {
      department: text(input.department),
      admissionTerm: text(input.admissionTerm),
      generatedAt: new Date().toISOString(),
      courses: courses,
      requirements: results,
      total: {
        countedCredits: countedCredits,
        requiredCredits: requiredCredits,
        missingCredits: missingCredits,
        validCourses: validCourses
      },
      complete: results.every(function (r) { return r.complete; }),
      warnings: results.filter(function (r) { return r.status === "missing"; }).map(function (r) { return r.label; })
    };
  }

  return {
    normalizeCourse: normalizeCourse,
    selectRules: selectRules,
    calculate: calculate,
    summarizeRule: summarizeRule,
    matchAdmission: matchAdmission,
    matchDepartment: matchDepartment
  };
});

(function () {
  'use strict';

  var Calculator = (typeof globalThis !== 'undefined' && globalThis.CGUGraduationCalculator) ||
    (typeof CGUGraduationCalculator !== 'undefined' ? CGUGraduationCalculator : null);
  var DEFAULT_RULES = {
  "schemaVersion": 1,
  "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531",
  "updatedAt": "2026-11-18",
  "notes": "這份 seed 提供 112 學年度（含）後的通用長庚規則與資工系常見領域範例；各系所正式門檻請以系辦公告的選修表覆核後，在同一格式新增 rule。",
  "rules": [
    {
      "id": "total",
      "label": "畢業總學分",
      "type": "total",
      "requiredCredits": 128,
      "departments": [
        "*"
      ],
      "admission": {
        "minYear": 112
      }
    },
    {
      "id": "university-core",
      "label": "校定必修與通識核心",
      "type": "credits",
      "categories": [
        "校定必修",
        "通識核心課程",
        "核心課程"
      ],
      "requiredCredits": 12,
      "departments": [
        "*"
      ],
      "admission": {
        "minYear": 112
      },
      "domainCourses": {
        "藝術與人文思維": [
          "文學中的現代軌跡",
          "傳記文學選讀及寫作",
          "現代詩與當代文化",
          "寓言-經典與多元思維",
          "寓言－經典與多元思維",
          "臺灣詩．鄉土情",
          "哲學與文化",
          "音樂的語言",
          "歌劇與歌劇院",
          "倫理與美學：電影與戲劇中的莎士比亞",
          "西洋文學概論：古代作品選讀",
          "西洋文學概論: 古代作品選讀",
          "歐美戲劇",
          "北美小說、技藝與性別角色"
        ],
        "公民與社會探究": [
          "政治學與現代公民",
          "法學緒論",
          "現代公民的社會學想像",
          "經濟學與現代社會",
          "近代東亞的歷史變遷與發展",
          "社會心理學",
          "科技法律",
          "自由主義",
          "全球與兩岸政治經濟",
          "管理與現代社會",
          "腦與認知"
        ]
      }
    },
    {
      "id": "general-english",
      "label": "通識英文領域",
      "type": "credits",
      "categories": [
        "通識英文",
        "英文領域",
        "校定必修"
      ],
      "requiredCredits": 6,
      "departments": [
        "*"
      ],
      "admission": {
        "minYear": 112
      },
      "includeCourseNamesExact": [
        "基礎英文(A)",
        "基礎英文（A）",
        "基礎英文(B)",
        "基礎英文（B）",
        "英文閱讀與寫作",
        "英語閱讀與寫作",
        "英文口說與報告(1)",
        "英文口說與報告（1）",
        "英文口說與報告(2)",
        "英文口說與報告（2）",
        "英語口說與報告(1)",
        "英語口說與報告（1）",
        "英語口說與報告(2)",
        "英語口說與報告（2）"
      ],
      "notes": "依資工系 113 入學適用必選修科目表，通識英文與核心、多元合計 29 學分。"
    },
    {
      "id": "department-required",
      "label": "系定必修",
      "type": "credits",
      "categories": [
        "系定必修",
        "系必修"
      ],
      "requiredCredits": 63,
      "departments": [
        "資訊工程學系",
        "資工系",
        "資訊工程"
      ],
      "admission": {
        "minYear": 112
      },
      "sameDepartment": true,
      "includeCourseNamesExact": [
        "微積分(1)",
        "微積分（1）",
        "微積分(2)",
        "微積分（2）",
        "計算機概論(1)",
        "計算機概論（1）",
        "計算機概論(2)",
        "計算機概論（2）",
        "普通物理學(1)",
        "普通物理學（1）",
        "普通物理學(2)",
        "普通物理學（2）",
        "普通物理學實驗(1)",
        "普通物理學實驗（1）",
        "普通物理學實驗(2)",
        "普通物理學實驗（2）",
        "離散數學",
        "數位電路",
        "數位電路實驗",
        "工程數學",
        "資料結構與演算法(1)",
        "資料結構與演算法（1）",
        "資料結構與演算法(2)",
        "資料結構與演算法（2）",
        "線性代數",
        "系統程式",
        "機率與統計",
        "計算機架構",
        "計算機組織",
        "微算機實驗",
        "作業系統",
        "軟體工程",
        "計算機網路",
        "軟硬體專題(1)",
        "軟硬體專題（1）",
        "軟硬體專題(2)",
        "軟硬體專題（2）",
        "軟硬體專題(3)",
        "軟硬體專題（3）",
        "英語口說與報告(1)",
        "英語口說與報告（1）",
        "英語口說與報告(2)",
        "英語口說與報告（2）",
        "英文口說與報告(1)",
        "英文口說與報告（1）",
        "英文口說與報告(2)",
        "英文口說與報告（2）"
      ],
      "notes": "歷年成績 API 常不回傳課程類別；此清單依資工系 113 入學適用必選修科目表補足系定必修辨識。"
    },
    {
      "id": "department-elective",
      "label": "系定選修（至少兩個領域各 12 學分）",
      "type": "domains",
      "categories": [
        "系定選修",
        "系選修"
      ],
      "requiredCredits": 30,
      "minDomains": 2,
      "minCreditsPerDomain": 12,
      "departments": [
        "資訊工程學系",
        "資工系",
        "資訊工程"
      ],
      "admission": {
        "minYear": 112
      },
      "sameDepartment": true,
      "domainCourses": {
        "資訊系統設計": [
          "Unix程式設計",
          "物件導向軟體設計",
          "作業系統實務",
          "平行程式設計",
          "編譯器設計",
          "資料庫設計",
          "嵌入式軟體設計",
          "通訊系統",
          "雲端系統"
        ],
        "資訊應用技術": [
          "訊號與系統",
          "資料庫系統設計",
          "網頁程式設計",
          "計算機圖學",
          "人工智慧",
          "機器學習",
          "深度學習與Python實作",
          "醫學影像處理",
          "生醫資訊概論",
          "多媒體資訊概論"
        ],
        "計算機網路技術": [
          "資料庫系統設計",
          "網頁程式設計",
          "網路應用軟體設計",
          "Unix程式設計",
          "通訊系統",
          "高等計算機網路",
          "物聯網",
          "網路安全與管理",
          "雲端系統"
        ],
        "人工智慧": [
          "智慧感測與識別",
          "大數據應用",
          "深度學習概論",
          "人工智慧專題",
          "自然語言技術與實作",
          "Unix程式設計"
        ]
      }
    },
    {
      "id": "department-other-elective",
      "label": "系定選修外系／學院共構課程",
      "type": "credits",
      "categories": [
        "他系選修",
        "院共構課程",
        "學院共構課程"
      ],
      "requiredCredits": 6,
      "departments": [
        "資訊工程學系",
        "資工系",
        "資訊工程"
      ],
      "admission": {
        "minYear": 112
      },
      "includeCourseNamesExact": [
    "電子工程概論",
    "行動應用程式開發",
    "Web應用程式開發"
      ],
      "notes": "資工系選修 36 學分中，至少 6 學分可由他系或學院共構課程認列。"
    },
    {
      "id": "general-multi",
      "label": "通識多元選修（至少三個領域）",
      "type": "domains",
      "categories": [
        "通識多元選修"
      ],
      "requiredCredits": 11,
      "minDomains": 3,
      "minCreditsPerDomain": 0,
      "departments": [
        "*"
      ],
      "admission": {
        "minYear": 112
      },
      "domainCourses": {
        "人文藝術": [
          "現代詩",
          "詩詞選讀",
          "中文寫作",
          "古典短篇小說選讀",
          "張愛玲小說選讀",
          "文學與人生",
          "紅樓夢之詩詞品賞",
          "臺灣詩．鄉土情",
          "臺灣古典文學選讀",
          "史學名著選讀",
          "自然生態文學",
          "音樂與文化",
          "電影與音樂",
          "室內樂作品欣賞與實習",
          "殿堂之外：現代音樂與流行樂文化",
          "交響樂的世界",
          "弦樂欣賞",
          "音樂與情緒",
          "基礎素描",
          "中國繪畫入門",
          "電影與醫學的對話",
          "道家思想導論與導讀",
          "聖經與科學",
          "英美小說選讀",
          "商務英語溝通",
          "新聞英語",
          "國際時事閱讀與會話",
          "英文簡報技巧",
          "旅遊英文",
          "學術英文寫作",
          "職場英語檢定",
          "環境與生態",
          "雅思閱讀與寫作",
          "美國大眾文化與世界",
          "社會秩序與犯罪",
          "地域與文化",
          "思考與爭辯的藝術",
          "托福英文",
          "現代詩與當代文化",
          "寓言-經典與多元思維",
          "日文（1）",
          "日文（2）",
          "日文（3）",
          "德文（1）",
          "德文（2）",
          "德文（3）",
          "初階法文",
          "進階法文",
          "餐桌上的世界史"
        ],
        "社會科學": [
          "中國近、現代史",
          "歷史與人物",
          "醫療人權與案例討論",
          "1960年代專題",
          "經典閱讀:<羅爾斯正義論>",
          "醫療與社會",
          "多元文化、媒體與社會",
          "賽局理論",
          "危機調適理論與實務",
          "科技倫理",
          "醫學、疾病與現代東亞社會",
          "傳染病史概論",
          "影像中的社會與文化",
          "管理經濟學",
          "財務管理與分析",
          "個人理財與投資",
          "法律與生活",
          "網路社會學",
          "兩性關係",
          "親職教育",
          "自我探索",
          "人際溝通",
          "特殊教育導論",
          "生涯發展與規劃",
          "認識銀髮族",
          "瘟癘瘴蠱",
          "生命的科學",
          "生物科技產業之認識與分析",
          "全球化思維的領導與決策",
          "媒體素養",
          "企業組織與工作倫理",
          "智慧財產權",
          "團體動力在人際互動的應用",
          "溝通技巧與領導統御",
          "情境模擬的創新法則",
          "法學緒論",
          "自由主義",
          "全球與兩岸政治經濟",
          "1960 年代專題"
        ],
        "自然科學": [
          "營養與保健",
          "生命科學導論",
          "針灸學概論",
          "草藥的認識與應用",
          "中藥的養生保健與美容",
          "中醫概論",
          "人類性學概論",
          "生物技術概論",
          "自然科技與永續發展應用",
          "生物技術及生物資訊之發展現況",
          "趣味數學與量子計算",
          "大數據之旅-挑戰Kaggle",
          "網頁設計美學",
          "部落格數位生活",
          "程式寫作邏輯導論",
          "資料處理與應用",
          "借力使力人工智慧",
          "舉一反三人工智慧",
          "新興能源技術概論",
          "能源需求與供給的全球衝擊",
          "生命科學與工程",
          "生醫材料概論"
        ],
        "運算思維": [
          "人工智慧概論",
          "程式語言及其醫學應用",
          "健康應用之程式語言",
          "R程式語言入門",
          "R 程式語言入門",
          "Python程式語言",
          "Python 程式語言",
          "Python入門與實作",
          "Python 入門與實作",
          "Python程式入門",
          "Python 程式入門"
        ],
        "跨域學習與實踐": [
          "從急救案例到人生省思",
          "量子諧振設計",
          "創新設計思考",
          "創業知能",
          "能源與文明永續",
          "環境變遷與永續發展策略",
          "環境教育與永續發展",
          "創新、創意、創業開發課程",
          "正念減壓與情緒管理",
          "西洋文學與醫學-經典選讀",
          "服務學習與營隊活動導論(一) USR 與SDGs",
          "服務學習與營隊活動導論(二)活動規劃",
          "服務學習與營隊活動導論（一）USR 與 SDGs",
          "服務學習與營隊活動導論（二）活動規劃",
          "大學與社區連結",
          "身心障礙者的社區共融與永續",
          "身心障礙者的社區共融與永續之場域實作",
          "龜山區稻米產業多元化-清酒釀造",
          "臺灣戰後經濟發展與台塑企業的成長",
          "田野調查：跨領域應用與實作",
          "團體領導實作課程(1)",
          "團體領導實作課程(2)",
          "利他行為與生死迷思（1）：基礎知識",
          "利他行為與生死迷思（2）：場域實作",
          "長庚大學周遭的自然生態與生態調查方法",
          "長庚大學周遭人文景觀踏查與林地生態調查",
          "服務學習與營隊活動導論（三）企劃撰寫與文宣",
          "服務學習與營隊活動導論（四）法律與團隊經營",
          "服務學習與營隊活動導論（五）口語表達與溝通技巧",
          "服務學習與營隊活動導論（六）影像紀錄",
          "服務學習與營隊活動導論（七）簡報實戰技巧",
          "環境、社會、治理－台塑企業的實踐",
          "環境、社會、治理-台塑企業的實踐",
          "龜山區稻米產業多元化-清酒釀造(場域)",
          "龜山區稻米產業多元化（場域）",
          "食安永續桃竹苗無抗生素雞場之共創實踐",
          "無抗生素雞場之場域實作"
        ]
      },
      "excludeDepartments": [
        "資訊工程學系",
        "資工系",
        "資訊工程",
        "資訊管理學系",
        "資管系",
        "資訊管理",
        "工商管理學系",
        "工商管理",
        "工業工程與管理學系",
        "工業工程",
        "智慧運算"
      ],
      "excludeCourseNames": [
        "R程式語言入門",
        "R 程式語言入門",
        "Python程式語言",
        "Python 程式語言",
        "Python入門與實作",
        "Python 入門與實作",
        "Python程式入門",
        "Python 程式入門",
        "大數據之旅-挑戰Kaggle",
        "網頁設計美學",
        "部落格數位生活",
        "程式寫作邏輯導論",
        "資料處理與應用"
      ],
      "excludeCourseNamesAlways": [
        "文學中的現代軌跡",
        "傳記文學選讀及寫作",
        "現代詩與當代文化",
        "寓言-經典與多元思維",
        "寓言－經典與多元思維",
        "臺灣詩．鄉土情",
        "哲學與文化",
        "音樂的語言",
        "歌劇與歌劇院",
        "倫理與美學：電影與戲劇中的莎士比亞",
        "西洋文學概論：古代作品選讀",
        "西洋文學概論: 古代作品選讀",
        "歐美戲劇",
        "北美小說、技藝與性別角色",
        "政治學與現代公民",
        "法學緒論",
        "現代公民的社會學想像",
        "經濟學與現代社會",
        "近代東亞的歷史變遷與發展",
        "社會心理學",
        "科技法律",
        "自由主義",
        "全球與兩岸政治經濟",
        "管理與現代社會",
        "腦與認知"
      ]
    }
  ]
}
;
  var API = 'https://catalog.cgu.edu.tw/IsService/api/';
  var STORE = 'cgu-course-helper-settings-v1';
  var STUDENT_STORE = STORE + ':student-id';
  var DAYS = ['一', '二', '三', '四', '五', '六'];
  var PERIODS = Array.from({ length: 14 }, function (_, i) { return i + 1; });
  var DAY_MAP = { '1': '一', '2': '一', '3': '二', '4': '三', '5': '四', '6': '五', '7': '六', '日': '日', '天': '日' };
  var state = {
    open: false,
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
    lastLoadedAt: null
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
      ruleSource: state.ruleSource,
      rules: state.rules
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
    var selectedStatus = ['停修', '退選', '不及格', '未通過'].indexOf(key(rawStatus)) >= 0 ? 'failed' :
      (['進行中', '修課中'].indexOf(key(rawStatus)) >= 0 ? 'inProgress' : 'planned');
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
        status: indexOfHeader(headers, /狀態|修課狀態|status/i)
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
        if (!creditCell) creditCell = cells.find(function (cell) { return /^\d+(?:\.\d+)?$/.test(cell); }) || '0';
        output.push(normalizeSelected({
          SECTIONID: id,
          CCOURSENAME: name,
          CREDITS: creditCell,
          CLASSIFICATIONCATNAME: cellAt(cells, map.category),
          FIELDNAME: cellAt(cells, map.domain),
          C_PTIME: cellAt(cells, map.time) || cells.join(' '),
          STATUS: cellAt(cells, map.status)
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
      return copy;
    });
    if (!Calculator) return null;
    return Calculator.calculate({
      rules: rules,
      courses: state.grades,
      selectedCourses: state.includePlanned ? state.selected : [],
      department: state.department,
      admissionTerm: state.admissionTerm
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
    root = document.createElement('aside'); root.id = 'cgu-course-helper'; root.setAttribute('aria-label', 'CGU 選課助手');
    root.innerHTML = '<button class="cgu-fab" type="button">CGU 助手</button><section class="cgu-box" hidden><header><strong>CGU 選課助手</strong><span class="cgu-header-actions"><button data-action="refresh" type="button" title="重新讀取">↻</button><button data-action="close" type="button" title="關閉">×</button></span></header><nav class="cgu-tabs"><button data-tab="schedule" type="button">課表</button><button data-tab="graduation" type="button">畢業門檻</button><button data-tab="links" type="button">討論連結</button><button data-tab="settings" type="button">設定</button></nav><div class="cgu-body"></div></section>';
    document.body.appendChild(root);
    var style = document.createElement('style');
    style.textContent = '#cgu-course-helper{all:initial;position:fixed;z-index:2147483647;right:18px;bottom:18px;font:14px/1.45 Arial,"Microsoft JhengHei",sans-serif;color:#243447}#cgu-course-helper *{box-sizing:border-box}#cgu-course-helper button{font:inherit}.cgu-fab{border:0;border-radius:999px;background:#e39800;color:#222;padding:10px 16px;box-shadow:0 3px 12px #0004;cursor:pointer}.cgu-box{position:absolute;right:0;bottom:52px;width:min(600px,calc(100vw - 36px));max-height:82vh;overflow:auto;background:#fff;border:1px solid #d1c7ac;border-radius:12px;box-shadow:0 8px 30px #0004}.cgu-box header{display:flex;justify-content:space-between;align-items:center;padding:12px 14px;background:#e39800}.cgu-header-actions button{border:0;background:transparent;font-size:20px;cursor:pointer;margin-left:8px}.cgu-tabs{display:flex;border-bottom:1px solid #ddd}.cgu-tabs button{flex:1;border:0;background:#fff;padding:9px 3px;cursor:pointer;color:#475467}.cgu-tabs button.active{color:#a15c00;border-bottom:2px solid #e39800;font-weight:bold}.cgu-body{padding:12px}.cgu-card{border:1px solid #ddd;border-radius:8px;margin:7px 0;padding:9px}.cgu-muted{color:#667085;font-size:12px}.cgu-warn{color:#a15c00}.cgu-ok{color:#087443}.cgu-grid{display:grid;grid-template-columns:40px repeat(6,minmax(55px,1fr));font-size:11px;min-width:500px}.cgu-grid>div{min-height:34px;padding:3px;border:1px solid #eee;overflow-wrap:anywhere}.cgu-grid .head{background:#f3ead7;font-weight:bold;text-align:center;min-height:24px}.cgu-cell-course{display:block;background:#fff2cc;border-left:3px solid #e39800;border-radius:3px;padding:2px;margin:1px 0}.cgu-cell-conflict{background:#ffd9d9;border-left-color:#d92d20}.cgu-bar{height:8px;background:#eee;border-radius:5px;overflow:hidden;margin-top:5px}.cgu-bar span{display:block;height:100%;background:#e39800}.cgu-links a{display:inline-block;margin:4px 8px 4px 0;color:#175cd3;text-decoration:underline}.cgu-form label{display:block;margin:8px 0}.cgu-form input[type=text],.cgu-form select{width:100%;border:1px solid #cfd4dc;border-radius:5px;padding:6px}.cgu-form button,.cgu-import{border:1px solid #c48400;background:#fff7e6;border-radius:5px;padding:6px 9px;cursor:pointer}.cgu-scroll{overflow-x:auto}.cgu-status{font-size:12px;padding:6px 0}';
    document.head.appendChild(style);
    root.querySelector('.cgu-fab').addEventListener('click', function () { state.open = !state.open; root.querySelector('.cgu-box').hidden = !state.open; render(); });
    root.addEventListener('click', function (event) {
      var element = event.target && event.target.closest ? event.target : event.target && event.target.parentElement;
      var target = element && element.closest ? element.closest('[data-tab],[data-action]') : null;
      if (!target) return;
      if (target.dataset.tab) { state.tab = target.dataset.tab; render(); }
      if (target.dataset.action === 'close') { state.open = false; root.querySelector('.cgu-box').hidden = true; }
      if (target.dataset.action === 'refresh') load();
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
    var html = '<div class="cgu-card"><b>畢業總學分</b><div><strong>' + total.countedCredits + ' / ' + total.requiredCredits + '</strong> 學分；尚缺 ' + total.missingCredits + ' 學分</div><div class="cgu-bar"><span style="width:' + percent(total.requiredCredits ? total.countedCredits / total.requiredCredits : 0) + '%"></span></div></div>';
    html += '<p class="cgu-muted">系所：' + esc(state.department || '未設定') + '；入學學期：' + esc(state.admissionTerm || '未設定') + '；規則：' + esc(state.ruleSource) + '</p>';
    if (!state.department || !state.admissionTerm) html += '<p class="cgu-warn">請在「設定」填入系所與入學學年度，才能套用對應規則。</p>';
    html += report.requirements.map(function (item) {
      var extra = item.minDomains ? '；達標領域 ' + item.qualifyingDomains.length + '/' + item.minDomains : '';
      return '<div class="cgu-card"><b>' + esc(item.label) + '</b><div class="' + (item.complete ? 'cgu-ok' : 'cgu-warn') + '">' + item.countedCredits + ' / ' + item.requiredCredits + ' 學分' + (item.complete ? '（已達標）' : '（尚缺 ' + item.missingCredits + '）') + extra + '</div><div class="cgu-bar"><span style="width:' + percent(item.progress) + '%"></span></div></div>';
    }).join('');
    html += '<p class="cgu-muted">本地程式依規則資料計算；正式畢業資格仍以系辦/教務處審核為準。</p>';
    return html;
  }
  function renderLinks() {
    var courses = state.selected.length ? state.selected : state.grades;
    if (!courses.length) return '<p class="cgu-muted">尚未讀到課程資料。</p>';
    return '<p class="cgu-muted">連結會以課名、科目代號建立搜尋字串，不會把登入 token 傳給外部網站。</p>' + courses.map(function (course) {
      return '<div class="cgu-card"><b>' + esc(course.name) + '</b><div class="cgu-muted">' + esc(course.id || '') + ' · ' + esc(course.credits) + ' 學分</div>' + discussionLinks(course) + '</div>';
    }).join('');
  }
  function renderSettings() {
    var termOptions = state.semesters.map(function (item) { var value = String(item.TERMID); var label = first(item.LABEL, item.label, item.ACADMICYEAR && item.ACADMICYEAR + '-' + item.ACADMICTERM, value); return '<option value="' + esc(value) + '" ' + (state.term && String(state.term.TERMID) === value ? 'selected' : '') + '>' + esc(label) + '</option>'; }).join('');
    return '<form class="cgu-form" onsubmit="return false"><label>讀取學期<select data-setting="term">' + termOptions + '</select></label><label>系所（可輸入公告上的完整名稱）<input data-setting="department" type="text" value="' + esc(state.department) + '" placeholder="例如：資訊工程學系"></label><label>入學學年度/學期<input data-setting="admissionTerm" type="text" value="' + esc(state.admissionTerm) + '" placeholder="例如：112 或 112-1"></label><label><input data-setting="includePlanned" type="checkbox" ' + (state.includePlanned ? 'checked' : '') + '> 把預選課程納入預估</label><label><input data-setting="includeInProgress" type="checkbox" ' + (state.includeInProgress ? 'checked' : '') + '> 把修課中課程納入預估</label><label>匯入規則 JSON（格式：{ "rules": [...] }）<input class="cgu-import" data-import-rules="true" type="file" accept="application/json,.json"></label></form><p class="cgu-muted">來源：' + esc(state.ruleSource) + '。完整 SQL schema 位於 userscript/data/graduation-rules.sql，可用 sql.js/SQLite 產生同格式 JSON。</p><button class="cgu-form" data-action="reset-rules" type="button">恢復內建 seed</button>';
  }
  function render() {
    var root = ensurePanel(), box = root.querySelector('.cgu-box'), body = root.querySelector('.cgu-body');
    box.hidden = !state.open;
    root.querySelectorAll('[data-tab]').forEach(function (button) { button.classList.toggle('active', button.dataset.tab === state.tab); });
    if (!state.open) return;
    if (state.busy) { body.innerHTML = '<p>正在讀取 iCGU 課表與成績…</p>'; return; }
    if (state.error && !state.selected.length && !state.grades.length) body.innerHTML = '<p class="cgu-warn">' + esc(state.error) + '</p><button data-action="refresh" type="button">重新讀取</button>';
    else if (state.tab === 'graduation') body.innerHTML = renderGraduation();
    else if (state.tab === 'links') body.innerHTML = renderLinks();
    else if (state.tab === 'settings') body.innerHTML = renderSettings();
    else body.innerHTML = renderSchedule();
  }
  ensurePanel(); readSettings(); render();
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

