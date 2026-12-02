// ==UserScript==
// @name         CGU iCGU Course Helper
// @namespace    https://github.com/Wei-ChengTW/CGU-Course-Selector-Web
// @version      0.4.3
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
    var allocation = key(firstValue(
      course.result, course.RESULT, course.RESULTNAME, course.RESULTSTATUS,
      course.DISTRIBUTIONRESULT, course.DISTRIBUTION_RESULT,
      course.ALLOCATIONRESULT, course.ALLOCATION_RESULT,
      course.SELECTRESULT, course.SELECT_RESULT, course.SELECTIONRESULT,
      course.SELECTION_RESULT, course.預選結果, course.分發結果, course.結果
    ));
    if (["成功", "分發成功", "預選成功", "選課成功", "已分發", "已選上", "錄取", "pass", "passed"].some(function (value) {
      value = key(value); return allocation === value || allocation.indexOf(value) >= 0;
    })) return "passed";
    if (["停修", "退選", "不及格", "未通過", "未成功", "失敗", "衝堂", "額滿", "人數上限", "未分發", "未選上", "未錄取"].some(function (value) {
      value = key(value); return allocation === value || allocation.indexOf(value) >= 0;
    })) return "failed";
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

  function matchDepartment(rule, department, exactOnly) {
    if (!rule || !rule.departments || !rule.departments.length) return true;
    var candidate = key(department);
    return rule.departments.some(function (name) {
      var pattern = key(name);
      if (pattern === "*" || pattern === "all" || pattern === "全部") return true;
      if (!candidate) return false;
      // 「醫學系」是「生物醫學系」的子字串；名稱完全相符時不再做模糊比對。
      if (exactOnly) return candidate === pattern;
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

  // A course may be listed under several domains; return every candidate.
  function domainsFor(course, rule) {
    var map = rule.domainCourses || {};
    var direct = Object.keys(map).find(function (domain) {
      return normalizeDomainName(course.domain) && normalizeDomainName(course.domain) === normalizeDomainName(domain);
    });
    var found = Object.keys(map).filter(function (domain) { return nameMatches(course.name, map[domain]); });
    // FIELDNAME is also used as a broad catalog filter (for example 通識 or
    // 校定選修), so an arbitrary non-empty value is not necessarily a
    // graduation domain. Prefer the explicit rule map whenever possible.
    if (direct) return [direct];
    return found.length ? found : ["未分類"];
  }

  function domainFor(course, rule) { return domainsFor(course, rule)[0]; }

  function domainCounts(rule, domain) {
    return domain !== "未分類" && (!rule.countedDomains || rule.countedDomains.indexOf(domain) >= 0);
  }

  // 一門課只能擇一領域計算：在所有分配組合中挑「達標領域數最多」者，同分時
  // 挑各領域朝門檻累積最多學分者。rule.domainChoices（課名 key → 領域）是
  // 使用者手動指定，優先於自動分配。
  function assignDomains(list, rule, isCounted, threshold) {
    var choices = rule.domainChoices || {};
    var options = list.map(function (course) {
      var candidates = domainsFor(course, rule);
      var pinned = choices[nameKey(course.name)];
      var usable = candidates.indexOf(pinned) >= 0 ? [pinned] : (isCounted(course) ? candidates : candidates.slice(0, 1));
      return { course: course, candidates: candidates, options: usable };
    });
    function score(pick) {
      var credits = {};
      options.forEach(function (o, i) {
        if (isCounted(o.course)) credits[pick[i]] = (credits[pick[i]] || 0) + o.course.credits;
      });
      var qualifying = 0, progress = 0;
      Object.keys(credits).forEach(function (domain) {
        if (!domainCounts(rule, domain)) return;
        if (threshold > 0 ? credits[domain] >= threshold : credits[domain] > 0) qualifying += 1;
        progress += threshold > 0 ? Math.min(credits[domain], threshold) : credits[domain];
      });
      return qualifying * 1e6 + progress;
    }
    var pick = options.map(function (o) { return o.options[0]; });
    var flexible = options.map(function (o, i) { return i; }).filter(function (i) { return options[i].options.length > 1; });
    var combos = flexible.reduce(function (n, i) { return n * options[i].options.length; }, 1);
    if (combos <= 20000) {
      var best = pick.slice(), bestScore = score(best);
      (function walk(k) {
        if (k === flexible.length) {
          var current = score(pick);
          if (current > bestScore) { bestScore = current; best = pick.slice(); }
          return;
        }
        options[flexible[k]].options.forEach(function (domain) { pick[flexible[k]] = domain; walk(k + 1); });
      })(0);
      pick = best;
    } else {
      // ponytail: 組合過多時（約 8 門以上跨多領域課）改逐門貪婪挑最佳領域，可能非全域最佳；需要時改 DP/剪枝搜尋。
      flexible.forEach(function (i) {
        var bestDomain = pick[i], bestScore = -1;
        options[i].options.forEach(function (domain) {
          pick[i] = domain;
          var current = score(pick);
          if (current > bestScore) { bestScore = current; bestDomain = domain; }
        });
        pick[i] = bestDomain;
      });
    }
    return options.map(function (o, i) { return { course: o.course, domain: pick[i], candidates: o.candidates }; });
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
    var required = number(firstValue(rule.requiredCredits, rule.required_credits, rule.required, rule.credits), 0);
    var minDomainCredits = number(firstValue(rule.perDomainCredits, rule.minCreditsPerDomain, rule.min_credits_per_domain), 0);
    var countInProgress = rule.countInProgress === true || rule.count_in_progress === 1 || rule.count_in_progress === true;
    var countPlanned = rule.countPlanned === true || rule.count_planned === 1 || rule.count_planned === true;
    var isCounted = function (c) { return c.passed || (c.inProgress && countInProgress) || (c.planned && countPlanned); };
    var assignments = assignDomains(list, rule, isCounted, minDomainCredits);
    var domains = {};
    assignments.forEach(function (a) {
      if (!domains[a.domain]) domains[a.domain] = { passed: 0, inProgress: 0, planned: 0, courses: [] };
      domains[a.domain][a.course.status] += a.course.credits;
      domains[a.domain].courses.push(a.course);
    });
    var qualifyingDomains = Object.keys(domains).filter(function (domain) {
      var item = domains[domain];
      var domainCredits = item.passed + (countInProgress ? item.inProgress : 0) + (countPlanned ? item.planned : 0);
      // A zero threshold means "has at least one counted course", rather than
      // every domain appearing in the catalog.
      if (!domainCounts(rule, domain)) return false;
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
      rule: rule,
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
      assignments: assignments,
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

  function selectRules(rules, department, admissionTerm, programs) {
    var list = Array.isArray(rules) ? rules : (rules && Array.isArray(rules.rules) ? rules.rules : []);
    var candidate = key(department);
    var exactOnly = Boolean(candidate) && list.some(function (rule) {
      return (rule.departments || []).some(function (name) { return key(name) === candidate; });
    });
    var selected = list.filter(function (rule) {
      // 學程規則（例如榮譽學程）只在學生選擇修讀該學程時套用。
      if (rule.program && (programs || []).indexOf(rule.program) < 0) return false;
      return matchDepartment(rule, department, exactOnly) && matchAdmission(rule, admissionTerm);
    });
    // 系所規則可取代通用規則（例如各系畢業總學分不同）。
    var replaced = new Set();
    selected.forEach(function (rule) { (rule.replaces || []).forEach(function (id) { replaced.add(id); }); });
    return selected.filter(function (rule) { return !replaced.has(rule.id); });
  }

  function calculate(input) {
    input = input || {};
    var courses = (input.courses || []).concat(input.selectedCourses || []).map(normalizeCourse);
    var rules = selectRules(input.rules || [], input.department, input.admissionTerm, input.programs);
    var results = rules.map(function (rule) { return summarizeRule(rule, courses, input.department); });
    var total = results.find(function (r) { return r.type === "total" || r.id === "total"; });
    // The total must be the union of courses accepted by at least one selected
    // graduation rule. Summing requirement cards would double-count a course
    // that belongs to more than one category, while summing every passed row
    // would include failed/retaken or otherwise unclassified credits.
    var valid = new Map();
    // 學程學分另計，不併入畢業總學分。
    results.filter(function (result) { return !isTotalRule(null, result) && !result.rule.program; }).forEach(function (result) {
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

/*
 * External graduation-rule loader.
 *
 * The loader deliberately returns the same { rules: [...] } shape as the
 * embedded seed.  A public endpoint may serve JSON, a SQLite database, or a
 * SQL dump.  SQL/SQLite support is optional at runtime: the userscript keeps
 * its embedded seed when sql.js is unavailable or the remote document fails.
 */
(function (root) {
  'use strict';

  var SQL_JS_WASM = 'https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.3/sql-wasm.wasm';

  function text(value) { return String(value == null ? '' : value).trim(); }
  function first() {
    for (var i = 0; i < arguments.length; i += 1) {
      if (arguments[i] !== undefined && arguments[i] !== null && arguments[i] !== '') return arguments[i];
    }
    return '';
  }
  function asNumber(value, fallback) {
    if (typeof value === 'number' && isFinite(value)) return value;
    var match = text(value).match(/-?\d+(?:\.\d+)?/);
    return match ? Number(match[0]) : (fallback === undefined ? 0 : fallback);
  }
  function asBool(value) {
    return value === true || value === 1 || value === '1' || /^(true|yes|y)$/i.test(text(value));
  }
  function decode(buffer) {
    if (typeof TextDecoder !== 'undefined') return new TextDecoder('utf-8').decode(new Uint8Array(buffer));
    var bytes = new Uint8Array(buffer), output = '';
    for (var i = 0; i < bytes.length; i += 1) output += String.fromCharCode(bytes[i]);
    try { return decodeURIComponent(escape(output)); } catch (_) { return output; }
  }
  function isArrayBuffer(value) {
    return value && (value instanceof ArrayBuffer || Object.prototype.toString.call(value) === '[object ArrayBuffer]');
  }
  function normalisePayload(value) {
    if (value && value.rules && Array.isArray(value.rules)) return value;
    if (Array.isArray(value)) return { rules: value };
    if (value && value.data && Array.isArray(value.data.rules)) return value.data;
    throw new Error('外部資料沒有可用的 rules 陣列');
  }

  function sqlRows(db, sql) {
    try {
      var result = db.exec(sql);
      if (!result || !result.length) return [];
      var table = result[0];
      return table.values.map(function (values) {
        var row = {};
        table.columns.forEach(function (column, index) { row[column] = values[index]; });
        return row;
      });
    } catch (_) {
      return [];
    }
  }

  function usableCurriculumRow(item) {
    var status = text(first(item && item.parser_status, 'parsed')).toLowerCase();
    return ['parsed', 'reviewed', 'downloaded'].indexOf(status) >= 0;
  }

  function curriculumKey(value) {
    return text(value).toLocaleLowerCase().replace(/[\s　\-_－—–:：]/g, '');
  }

  function curriculumCategoryMatches(rule, category) {
    var wanted = curriculumKey(category);
    if (!wanted || !rule || !rule.categories || !rule.categories.length) return false;
    return rule.categories.some(function (value) {
      var candidate = curriculumKey(value);
      return candidate === wanted || candidate.indexOf(wanted) >= 0 || wanted.indexOf(candidate) >= 0;
    });
  }

  function curriculumDomainKey(rule, domain) {
    var wanted = curriculumKey(domain);
    if (!wanted || !rule || !rule.domainCourses) return '';
    var keys = Object.keys(rule.domainCourses);
    var direct = keys.find(function (value) {
      var candidate = curriculumKey(value);
      return candidate === wanted || candidate.indexOf(wanted) >= 0 || wanted.indexOf(candidate) >= 0;
    });
    if (direct) return direct;
    // The official general-education PDFs use longer labels than the seed.
    // Match their stable subject words to the seed's shorter domain labels.
    var aliases = [
      { tokens: ['藝術', '人文'], labels: ['人文藝術'] },
      { tokens: ['公民', '社會'], labels: ['社會科學'] },
      { tokens: ['自然'], labels: ['自然科學'] },
      { tokens: ['運算'], labels: ['運算思維'] },
      { tokens: ['跨域', '實踐'], labels: ['跨域學習與實踐'] }
    ];
    var alias = aliases.find(function (item) {
      return item.tokens.some(function (token) { return wanted.indexOf(curriculumKey(token)) >= 0; });
    });
    if (!alias) return '';
    return keys.find(function (value) {
      return alias.labels.some(function (label) {
        var candidate = curriculumKey(value), wantedLabel = curriculumKey(label);
        return candidate === wantedLabel || candidate.indexOf(wantedLabel) >= 0 || wantedLabel.indexOf(candidate) >= 0;
      });
    }) || '';
  }

  function appendUnique(list, value) {
    value = text(value);
    if (value && list.indexOf(value) < 0) list.push(value);
  }

  function rulesFromDatabase(db) {
    var curriculumRuleRows = sqlRows(db, 'SELECT * FROM curriculum_requirements');
    var ruleRows = sqlRows(db, 'SELECT * FROM graduation_rules');
    // Keep the reviewed seed (total/core/general rules) and append
    // year-specific curriculum rows.  A curriculum import is provisional and
    // must not hide the hand-reviewed rules merely because its table exists.
    if (curriculumRuleRows.length) ruleRows = ruleRows.concat(curriculumRuleRows);
    var departments = sqlRows(db, 'SELECT * FROM departments');
    var terms = sqlRows(db, 'SELECT * FROM admission_terms');
    var categories = sqlRows(db, 'SELECT * FROM rule_categories');
    var excludedDepartments = sqlRows(db, 'SELECT * FROM rule_excluded_departments');
    var domains = sqlRows(db, 'SELECT * FROM rule_domains');
    var domainCourses = sqlRows(db, 'SELECT * FROM rule_domain_courses');
    var courses = sqlRows(db, 'SELECT * FROM rule_courses');
    var aliases = sqlRows(db, 'SELECT * FROM department_aliases');
    var replacements = sqlRows(db, 'SELECT * FROM rule_replaces');
    var curriculumCourses = sqlRows(db, 'SELECT * FROM curriculum_courses');
    if (!ruleRows.length && curriculumCourses.length) {
      // A course-only import is still useful before the reviewer has written
      // curriculum_requirements.  Build provisional credit rules by year,
      // department and category.  Rows marked needs_review are excluded here;
      // they remain available in curriculum_courses for audit/review and must
      // not inflate a student's effective credits.
      var groups = {};
      curriculumCourses.forEach(function (item) {
        var parserStatus = text(first(item.parser_status, 'parsed')).toLowerCase();
        if (['parsed', 'reviewed', 'downloaded'].indexOf(parserStatus) < 0) return;
        var year = text(item.academic_year) || 'unknown';
        var department = text(item.department_id) || '*';
        var category = text(item.category) || text(item.requirement_type) || '未分類';
        var groupKey = [year, department, category].join('|');
        var group = groups[groupKey] || (groups[groupKey] = {
          year: year, department: department, category: category,
          names: {}, credits: 0
        });
        var name = text(item.course_name);
        var credit = asNumber(item.credits, 0);
        if (name && (group.names[name] == null || credit > group.names[name])) {
          if (group.names[name] != null) group.credits -= group.names[name];
          group.names[name] = credit;
          group.credits += credit;
        }
      });
      ruleRows = Object.keys(groups).map(function (groupKey) {
        var group = groups[groupKey];
        return {
          id: 'curriculum-' + group.year + '-' + Object.keys(groups).indexOf(groupKey),
          academic_year: group.year,
          department_id: group.department,
          label: group.year + ' ' + group.department + ' ' + group.category,
          kind: 'credits',
          required_credits: group.credits,
          same_department: group.department !== '*',
          _curriculum_names: Object.keys(group.names)
        };
      });
    }
    if (!ruleRows.length) throw new Error('資料庫找不到 graduation_rules 或 curriculum_courses');
    var departmentById = {};
    var termById = {};
    var aliasesByDepartment = {};
    departments.forEach(function (row) { departmentById[text(row.id)] = text(first(row.name, row.label)); });
    terms.forEach(function (row) { termById[text(row.id)] = row; });
    aliases.forEach(function (row) {
      var departmentId = text(first(row.department_id, row.departmentId));
      var alias = text(first(row.alias, row.name));
      if (departmentId && alias) (aliasesByDepartment[departmentId] || (aliasesByDepartment[departmentId] = [])).push(alias);
    });
    var output = ruleRows.map(function (row) {
      var ruleId = text(row.id);
      var rule = {
        id: ruleId,
        label: text(first(row.label, row.name, ruleId)),
        type: text(first(row.kind, row.type, 'credits')),
        requiredCredits: asNumber(first(row.required_credits, row.requiredCredits), 0),
        minDomains: asNumber(first(row.min_domains, row.minDomains), 0),
        minCreditsPerDomain: asNumber(first(row.min_credits_per_domain, row.minCreditsPerDomain), 0),
        sameDepartment: asBool(first(row.same_department, row.sameDepartment)),
        countInProgress: asBool(first(row.count_in_progress, row.countInProgress)),
        countPlanned: asBool(first(row.count_planned, row.countPlanned)),
        dedupeBy: text(first(row.dedupe_by, row.dedupeBy)),
        departments: [],
        categories: [],
        domainCourses: {}
      };
      var departmentId = text(first(row.department_id, row.departmentId, '*'));
      if (!departmentId || departmentId === '*' || departmentId.toLowerCase() === 'all') {
        rule.departments = ['*'];
      } else {
        rule.departments = [departmentById[departmentId] || departmentId].concat(aliasesByDepartment[departmentId] || []);
      }
      var program = text(first(row.program, row.program_id, row.programId));
      if (program) rule.program = program;
      if (Array.isArray(row._curriculum_names) && row._curriculum_names.length) {
        rule.includeCourseNamesExact = row._curriculum_names.slice();
      }
      var termId = text(first(row.admission_term_id, row.admissionTermId, '*'));
      var term = termById[termId];
      if (termId && termId !== '*' && term) {
        var minYear = asNumber(first(term.start_year, term.startYear), null);
        var maxYear = asNumber(first(term.end_year, term.endYear), null);
        var admission = {};
        if (minYear != null && minYear > 0) admission.minYear = minYear;
        if (maxYear != null && maxYear > 0) admission.maxYear = maxYear;
        if (term.label && !Object.keys(admission).length) admission.terms = [text(term.label)];
        if (Object.keys(admission).length) rule.admission = admission;
      }
      if (!rule.admission && row.academic_year != null && text(row.academic_year)) {
        rule.admission = { terms: [text(row.academic_year)] };
      }
      categories.filter(function (item) { return text(item.rule_id) === ruleId; }).forEach(function (item) {
        var category = text(item.category);
        if (category) rule.categories.push(category);
      });
      excludedDepartments.filter(function (item) { return text(item.rule_id) === ruleId; }).forEach(function (item) {
        var department = text(item.department);
        if (department) (rule.excludeDepartments || (rule.excludeDepartments = [])).push(department);
      });
      var ruleDomainRows = domains.filter(function (item) { return text(item.rule_id) === ruleId; });
      ruleDomainRows.forEach(function (item) {
        var domainId = text(item.domain_id);
        var domain = text(first(item.label, domainId));
        var names = domainCourses.filter(function (course) {
          return text(course.rule_id) === ruleId && text(course.domain_id) === domainId;
        }).map(function (course) { return text(course.course_name); }).filter(Boolean);
        rule.domainCourses[domain] = names;
      });
      if (ruleDomainRows.some(function (item) { return !asBool(first(item.counted, 1)); })) {
        rule.countedDomains = ruleDomainRows.filter(function (item) { return asBool(first(item.counted, 1)); }).map(function (item) {
          return text(first(item.label, item.domain_id));
        }).filter(Boolean);
      }
      var replaced = replacements.filter(function (item) { return text(item.rule_id) === ruleId; }).map(function (item) {
        return text(first(item.replaced_rule_id, item.replacedRuleId));
      }).filter(Boolean);
      if (replaced.length) rule.replaces = replaced;
      // A reviewed curriculum table may store categories and domains directly
      // on course rows instead of duplicating the normalised rule_* tables.
      var curriculumForRule = curriculumCourses.filter(function (item) {
        return text(item.rule_id) === ruleId && usableCurriculumRow(item);
      });
      if (!Object.keys(rule.domainCourses).length) {
        curriculumForRule.forEach(function (item) {
          var domain = text(item.domain);
          var name = text(item.course_name);
          if (domain && name) (rule.domainCourses[domain] || (rule.domainCourses[domain] = [])).push(name);
        });
      }
      if (!rule.categories.length) {
        curriculumForRule.forEach(function (item) {
          var category = text(item.category);
          if (category && rule.categories.indexOf(category) < 0) rule.categories.push(category);
        });
      }
      if (!rule.requiredCredits && curriculumForRule.length) {
        var byName = {};
        curriculumForRule.forEach(function (item) {
          var name = text(item.course_name);
          if (name && byName[name] == null) byName[name] = asNumber(item.credits, 0);
        });
        rule.requiredCredits = Object.keys(byName).reduce(function (sum, name) { return sum + byName[name]; }, 0);
      }
      courses.filter(function (item) { return text(item.rule_id) === ruleId; }).forEach(function (item) {
        var name = text(item.course_name), mode = text(first(item.mode, 'include'));
        if (!name) return;
        var field = mode === 'include_exact' ? 'includeCourseNamesExact' :
          mode === 'exclude_always' ? 'excludeCourseNamesAlways' :
          mode === 'exclude' ? 'excludeCourseNames' : 'includeCourseNames';
        (rule[field] || (rule[field] = [])).push(name);
      });
      if (!rule.includeCourseNamesExact && !rule.includeCourseNames && curriculumForRule.length) {
        rule.includeCourseNamesExact = curriculumForRule.map(function (item) { return text(item.course_name); }).filter(Boolean);
      }
      if (row.source_url || row.source_note) rule.notes = text(first(row.source_note, row.source_url));
      return rule;
    });
    // Parsed curriculum rows are the authoritative course-name/domain index
    // for external databases.  Seed rules still provide the reviewed credit
    // thresholds; these rows fill in names that historical grade APIs omit
    // from their classification fields.  Department rows without a mapped
    // department are deliberately skipped for same-department rules.
    var usableCurriculum = curriculumCourses.filter(usableCurriculumRow).filter(function (item) {
      return text(item.course_name);
    });
    if (usableCurriculum.length) {
      output.forEach(function (rule) {
        usableCurriculum.forEach(function (item) {
          if (!curriculumCategoryMatches(rule, item.category)) return;
          if (rule.sameDepartment && !text(item.department_id)) return;
          var name = text(item.course_name);
          appendUnique(rule.includeCourseNamesExact || (rule.includeCourseNamesExact = []), name);
          var domainKey = curriculumDomainKey(rule, item.domain);
          if (domainKey) {
            var domainList = rule.domainCourses[domainKey] || (rule.domainCourses[domainKey] = []);
            appendUnique(domainList, name);
          }
        });
      });
    }
    return { rules: output, source: 'external-sqlite' };
  }

  function getSqlJs() {
    var init = root.initSqlJs || (typeof initSqlJs === 'function' ? initSqlJs : null);
    if (typeof init === 'function') {
      return init({ locateFile: function () { return SQL_JS_WASM; } });
    }
    return Promise.reject(new Error('未載入 sql.js；請確認腳本的 @require 可以連線到 CDN'));
  }

  function parseDocument(buffer, contentType, sourceUrl) {
    var bytes = new Uint8Array(buffer);
    var isSqlite = bytes.length >= 15 && decode(bytes.slice(0, 15).buffer).indexOf('SQLite format 3') === 0;
    var lowerType = text(contentType).toLowerCase();
    var lowerUrl = text(sourceUrl).toLowerCase().split('?')[0];
    var looksJson = /json/.test(lowerType) || /\.json$/.test(lowerUrl);
    var looksSql = /sql/.test(lowerType) || /\.sql$/.test(lowerUrl);
    if (!isSqlite && (looksJson || (!looksSql && /^[\s\[{]/.test(decode(buffer))))) {
      try { return Promise.resolve(normalisePayload(JSON.parse(decode(buffer)))); } catch (_) { /* try SQL below */ }
    }
    if (!isSqlite && looksSql) {
      return getSqlJs().then(function (SQL) {
        var db = new SQL.Database();
        db.exec(decode(buffer));
        return rulesFromDatabase(db);
      });
    }
    return getSqlJs().then(function (SQL) {
      var db = new SQL.Database(isSqlite ? bytes : undefined);
      if (!isSqlite) db.exec(decode(buffer));
      return rulesFromDatabase(db);
    });
  }

  function request(url) {
    return new Promise(function (resolve, reject) {
      var gmRequest = root.GM_xmlhttpRequest || (typeof GM_xmlhttpRequest === 'function' ? GM_xmlhttpRequest : null);
      if (typeof gmRequest === 'function') {
        gmRequest({
          method: 'GET', url: url, responseType: 'arraybuffer', timeout: 30000,
          headers: { Accept: 'application/json, application/sqlite, text/plain, */*' },
          onload: function (response) {
            if (response.status < 200 || response.status >= 300) return reject(new Error('外部規則 HTTP ' + response.status));
            var buffer = response.response;
            if (!isArrayBuffer(buffer)) buffer = new TextEncoder().encode(response.responseText || '').buffer;
            resolve({ buffer: buffer, contentType: response.responseHeaders || '' });
          },
          onerror: function () { reject(new Error('外部規則網路錯誤')); },
          ontimeout: function () { reject(new Error('外部規則下載逾時')); }
        });
        return;
      }
      fetch(url, { credentials: 'omit' }).then(function (response) {
        if (!response.ok) throw new Error('外部規則 HTTP ' + response.status);
        return response.arrayBuffer().then(function (buffer) {
          return { buffer: buffer, contentType: response.headers.get('content-type') || '' };
        });
      }).then(resolve).catch(reject);
    });
  }

  root.CGURulesLoader = {
    load: function (url) {
      url = text(url);
      if (!/^https?:\/\//i.test(url)) return Promise.reject(new Error('外部規則 URL 必須是 http(s)'));
      return request(url).then(function (document) {
        return parseDocument(document.buffer, document.contentType, url).then(function (payload) {
          var result = normalisePayload(payload);
          result.url = url;
          result.loadedAt = new Date().toISOString();
          return result;
        });
      });
    },
    fromDatabase: rulesFromDatabase
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);

(function () {
  'use strict';

  var Calculator = (typeof globalThis !== 'undefined' && globalThis.CGUGraduationCalculator) ||
    (typeof CGUGraduationCalculator !== 'undefined' ? CGUGraduationCalculator : null);
  var RulesLoader = (typeof globalThis !== 'undefined' && globalThis.CGURulesLoader) ||
    (typeof CGURulesLoader !== 'undefined' ? CGURulesLoader : null);
  var DEFAULT_RULES = {
  "schemaVersion": 1,
  "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531",
  "updatedAt": "2026-11-18",
  "notes": "通用校定規則適用 112 學年度（含）後；各系 dept-* 規則由 data/build_department_rules.py 依 115 學年度入學必選修科目表產生。正式畢業資格以系辦/教務處審核為準。",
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
        "minYear": 112,
        "maxYear": 114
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
        "minYear": 112,
        "maxYear": 114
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
        "minYear": 112,
        "maxYear": 114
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
    },
    {
      "id": "honors-critical",
      "label": "榮譽學程｜批判性思考：品德與幸福（必修 3 學分）",
      "type": "credits",
      "requiredCredits": 3,
      "includeCourseNames": [
        "批判性思考",
        "品德與幸福"
      ],
      "notes": "全校共構必修，一上或一下；可抵修通識核心任一領域 3 學分。",
      "program": "honors",
      "departments": [
        "*"
      ],
      "admission": {
        "minYear": 112,
        "maxYear": 112
      },
      "source": "data/rules/榮譽學程學生手冊_112入學適用.pdf"
    },
    {
      "id": "honors-forum",
      "label": "榮譽學程｜青年領袖論壇（必修 2 學分）",
      "type": "credits",
      "requiredCredits": 2,
      "includeCourseNames": [
        "青年領袖論壇"
      ],
      "notes": "全校共構必修，二上；可抵修通識多元選修任一領域 2 學分。",
      "program": "honors",
      "departments": [
        "*"
      ],
      "admission": {
        "minYear": 112,
        "maxYear": 112
      },
      "source": "data/rules/榮譽學程學生手冊_112入學適用.pdf"
    },
    {
      "id": "honors-english",
      "label": "榮譽學程｜英文專修學習（必修 6 學分）",
      "type": "credits",
      "requiredCredits": 6,
      "dedupeBy": "id",
      "includeCourseNames": [
        "英文專修學習"
      ],
      "notes": "全校共構必修，一～三年級共 6 學期、每學期 1 學分；可抵修通識英文領域 6 學分。",
      "program": "honors",
      "departments": [
        "*"
      ],
      "admission": {
        "minYear": 112,
        "maxYear": 112
      },
      "source": "data/rules/榮譽學程學生手冊_112入學適用.pdf"
    },
    {
      "id": "honors-advanced",
      "label": "榮譽學程｜三院進階專業課程（必選修 3 學分）",
      "type": "credits",
      "requiredCredits": 3,
      "includeCourseNamesExact": [
        "跨文化、健康、與醫療",
        "國際醫療專業人才培育",
        "大腦與認知科學",
        "人工智慧",
        "校外實習",
        "海外研習",
        "智慧感測實務應用",
        "物聯網產業創新應用個案",
        "國際管理人才培育",
        "人工智慧講座",
        "國際教育及生活體驗",
        "國際智慧專業人才培育"
      ],
      "notes": "可跨院修讀，採計為各系選修之自由學分。「校外實習」「海外研習」指工學院帶站課程，其他系同名課程也會被算入，請自行確認。",
      "program": "honors",
      "departments": [
        "*"
      ],
      "admission": {
        "minYear": 112,
        "maxYear": 112
      },
      "source": "data/rules/榮譽學程學生手冊_112入學適用.pdf"
    },
    {
      "id": "dept-ee-total",
      "label": "畢業總學分",
      "type": "total",
      "requiredCredits": 129,
      "replaces": [
        "total"
      ],
      "notes": "115 學年度入學必選修科目表；112–114 入學請以當年科目表覆核",
      "departments": [
        "電機工程學系",
        "電機系",
        "電機工程"
      ],
      "admission": {
        "minYear": 112
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531"
    },
    {
      "id": "dept-ee-required",
      "label": "系定必修",
      "type": "credits",
      "requiredCredits": 60,
      "categories": [
        "系定必修",
        "系必修",
        "專業必修"
      ],
      "includeCourseNamesExact": [
        "微積分(1)",
        "微積分(2)",
        "普通物理學(1)",
        "普通物理學(2)",
        "普通物理學實驗(1)",
        "普通物理學實驗(2)",
        "計算機概論",
        "邏輯設計",
        "計算機程式",
        "邏輯設計實驗",
        "電機工程概論",
        "電路學(1)",
        "工程數學(微分方程)",
        "工程數學(線性代數)",
        "電路學(2)",
        "電子學(1)",
        "電子學(2)",
        "訊號與系統",
        "電子學實驗(1)",
        "電子學實驗(2)",
        "電磁學(1)",
        "微處理機及實驗",
        "實務專題(1)",
        "實務專題(2)",
        "電子學(3)"
      ],
      "notes": "115 學年度入學必選修科目表；112–114 入學請以當年科目表覆核",
      "departments": [
        "電機工程學系",
        "電機系",
        "電機工程"
      ],
      "admission": {
        "minYear": 112
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531"
    },
    {
      "id": "dept-ee-elective",
      "label": "系選修（至少 38 學分）",
      "type": "credits",
      "requiredCredits": 38,
      "categories": [
        "系定選修",
        "系選修",
        "專業選修"
      ],
      "sameDepartment": true,
      "domainCourses": {
        "共同選修": [
          "英語口說與報告(1)",
          "英語口說與報告(2)",
          "工程概論",
          "機率與統計",
          "資料結構",
          "硬體描述語言",
          "物件導向程式設計",
          "印刷電路板佈局",
          "向量分析與複變函數",
          "計算機組織",
          "行動裝置程式設計",
          "數值方法",
          "離散數學",
          "深度學習基礎概論",
          "處理器設計與實作",
          "物聯網導論",
          "電磁學(2)",
          "深度學習實作",
          "海外研習",
          "專題研究(1)",
          "專題研究(2)",
          "校外實習",
          "企業實習"
        ],
        "智慧通訊與IoT技術學程": [
          "APP程式設計",
          "智慧感測與識別",
          "智慧感測器網路技術",
          "新世代資通技術與IoT系統實驗",
          "嵌入式系統設計與實作",
          "通訊與IoT專題實務",
          "資通訊網路基礎技術與應用"
        ],
        "通訊與網路": [
          "機率與統計",
          "通訊原理",
          "計算機網路",
          "網路安全概論",
          "數位通訊導論",
          "通訊實驗",
          "數位訊號處理導論",
          "智慧物聯感測與實作",
          "數位通訊實驗",
          "數位訊號處理實驗",
          "無線接收機原理與應用",
          "通訊系統模擬"
        ],
        "電力與控制": [
          "電機機械",
          "控制工程",
          "電力系統",
          "電機機械實驗",
          "控制工程實驗",
          "電力電子學",
          "微處理機應用及實驗",
          "智慧物聯感測與實作"
        ],
        "晶片設計": [
          "計算機組織",
          "FPGA系統設計實驗",
          "VLSI設計導論",
          "數位積體電路設計",
          "微處理機應用及實驗",
          "類比積體電路設計導論",
          "IC設計實驗",
          "智慧物聯感測與實作"
        ],
        "醫學電子": [
          "醫學資訊概論",
          "醫學電子導論",
          "數位訊號處理導論",
          "微處理機應用及實驗",
          "智慧物聯感測與實作",
          "電儀表學及實驗",
          "數位訊號處理實驗",
          "醫學資訊系統",
          "數位訊號處理"
        ]
      },
      "notes": "選修 44 學分：系選修至少 38 學分，他系課程至多承認 6 學分；通識 25 學分另計。",
      "departments": [
        "電機工程學系",
        "電機系",
        "電機工程"
      ],
      "admission": {
        "minYear": 112
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531"
    },
    {
      "id": "dept-elec-total",
      "label": "畢業總學分",
      "type": "total",
      "requiredCredits": 129,
      "replaces": [
        "total"
      ],
      "notes": "115 學年度入學必選修科目表；112–114 入學請以當年科目表覆核",
      "departments": [
        "電子工程學系",
        "電子系",
        "電子工程"
      ],
      "admission": {
        "minYear": 112
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531"
    },
    {
      "id": "dept-elec-required",
      "label": "系定必修",
      "type": "credits",
      "requiredCredits": 69,
      "categories": [
        "系定必修",
        "系必修",
        "專業必修"
      ],
      "includeCourseNamesExact": [
        "微積分(1)",
        "微積分(2)",
        "普通物理學(1)",
        "普通物理學(2)",
        "普通物理學實驗(1)",
        "普通物理學實驗(2)",
        "普通化學",
        "普通化學實驗",
        "計算機概論",
        "邏輯設計",
        "電路學(1)",
        "工程數學(線性代數)",
        "程式設計",
        "電路學(2)",
        "電子學(1)",
        "電子學(2)",
        "電子電路實驗(1)",
        "電子電路實驗(2)",
        "工程數學(微分方程)",
        "近代物理",
        "電子工程概論",
        "半導體元件物理導論",
        "電磁學(1)",
        "電磁學(2)",
        "電子學(3)",
        "超大型積體電路設計導論",
        "電子電路實驗(3)",
        "專題研究(1)",
        "專題研究(2)"
      ],
      "notes": "115 學年度入學必選修科目表；112–114 入學請以當年科目表覆核",
      "departments": [
        "電子工程學系",
        "電子系",
        "電子工程"
      ],
      "admission": {
        "minYear": 112
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531"
    },
    {
      "id": "dept-elec-elective",
      "label": "系選修（至少 24 學分）；2 個領域各 9 學分",
      "type": "domains",
      "requiredCredits": 24,
      "categories": [
        "系定選修",
        "系選修",
        "專業選修"
      ],
      "sameDepartment": true,
      "domainCourses": {
        "共同選修": [
          "英文口說與報告(1)",
          "英文口說與報告(2)",
          "電子學(1)演練(1)",
          "海外研習",
          "校外實習",
          "企業實習(1)",
          "企業實習(2)"
        ],
        "高頻通訊電子領域": [
          "訊號與系統",
          "向量分析與複變函數",
          "印刷電路板之系統整合設計暨實作",
          "通訊原理",
          "數值方法",
          "通訊電子學",
          "通訊設計實驗",
          "數位通訊",
          "工程數學(機率與統計)",
          "電波工程實驗",
          "類比積體電路實作",
          "通訊積體電路設計",
          "電波工程",
          "光纖通訊",
          "高頻電路設計"
        ],
        "人工智慧與晶片系統領域": [
          "創意生醫感測電子實驗",
          "FPGA實作",
          "資料結構",
          "數位系統設計",
          "數位系統設計實驗",
          "計算機組織",
          "訊號與系統",
          "向量分析與複變函數",
          "印刷電路板之系統整合設計暨實作",
          "微處理機",
          "通訊原理",
          "數位訊號處理",
          "數值方法",
          "積體電路設計實驗",
          "微處理機實驗",
          "工程數學(機率與統計)",
          "電波工程實驗",
          "嵌入式系統設計與實作",
          "類比積體電路實作",
          "類比積體電路",
          "通訊積體電路設計",
          "DIP設計概論"
        ],
        "奈米材料製程領域": [
          "創意生醫感測電子實驗",
          "材料科學導論",
          "固態物理導論",
          "向量分析與複變函數",
          "材料結構與特性",
          "光電材料",
          "半導體實驗",
          "半導體製程",
          "工程數學(機率與統計)",
          "半導體元件設計",
          "電路板基礎工程",
          "數值方法",
          "量子物理"
        ],
        "綠能照明領域": [
          "材料科學導論",
          "固態物理導論",
          "材料結構與特性",
          "光電材料",
          "半導體實驗",
          "半導體製程",
          "工程數學(機率與統計)",
          "電路板基礎工程",
          "數值方法",
          "量子物理",
          "光學"
        ]
      },
      "notes": "選修 35 學分：系選修至少 24 學分（四大領域選二，每領域至少 9 學分，含一門選修實驗課），他系至多 11 學分；企業實習至多承認 6 學分。",
      "departments": [
        "電子工程學系",
        "電子系",
        "電子工程"
      ],
      "admission": {
        "minYear": 112
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531",
      "minDomains": 2,
      "minCreditsPerDomain": 9,
      "countedDomains": [
        "高頻通訊電子領域",
        "人工智慧與晶片系統領域",
        "奈米材料製程領域",
        "綠能照明領域"
      ]
    },
    {
      "id": "dept-ai-total",
      "label": "畢業總學分",
      "type": "total",
      "requiredCredits": 128,
      "replaces": [
        "total"
      ],
      "notes": "115 學年度入學必選修科目表；112–114 入學請以當年科目表覆核",
      "departments": [
        "人工智慧學系",
        "人工智慧系",
        "人工智慧學系"
      ],
      "admission": {
        "minYear": 112
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531"
    },
    {
      "id": "dept-ai-required",
      "label": "系定必修",
      "type": "credits",
      "requiredCredits": 61,
      "categories": [
        "系定必修",
        "系必修",
        "專業必修"
      ],
      "includeCourseNamesExact": [
        "程式設計",
        "智慧計算導論",
        "離散數學",
        "AI程式語言",
        "微積分",
        "物件導向程式設計",
        "人工智慧應用實務",
        "線性代數",
        "資料結構與演算法",
        "資料探勘",
        "機率與統計",
        "機器學習",
        "演算法設計",
        "專題研究(1)",
        "專題研究(2)",
        "電腦視覺",
        "資料分析",
        "深度學習",
        "人工智慧講座",
        "雲端系統",
        "自然語言處理與應用",
        "資訊安全",
        "專題研究(3)"
      ],
      "notes": "115 學年度入學必選修科目表；112–114 入學請以當年科目表覆核",
      "departments": [
        "人工智慧學系",
        "人工智慧系",
        "人工智慧學系"
      ],
      "admission": {
        "minYear": 112
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531"
    },
    {
      "id": "dept-ai-elective",
      "label": "系選修（至少 33 學分）",
      "type": "credits",
      "requiredCredits": 33,
      "categories": [
        "系定選修",
        "系選修",
        "專業選修"
      ],
      "sameDepartment": true,
      "domainCourses": {
        "系選修": [
          "普通物理學",
          "有機化學",
          "普通生物學",
          "計算機概論",
          "行動應用程式開發",
          "大腦與認知科學",
          "Web應用程式開發",
          "計算機網路",
          "人體疾病概論",
          "體學概論",
          "平行程式設計",
          "作業系統",
          "虛擬與擴充實境",
          "健康資料管理與分析",
          "語音處理",
          "實習(1)",
          "實習(2)",
          "海外研讀",
          "深度學習專題",
          "資訊檢索與擷取"
        ]
      },
      "notes": "選修 43 學分：本系選修至少 33 學分，他系至多 10 學分；普通物理學／有機化學／普通生物學三選一；資工系大三以上課程至多認列 12 學分。通識 25 學分（AI程式語言抵免 1 學分後共 24）。",
      "departments": [
        "人工智慧學系",
        "人工智慧系",
        "人工智慧學系"
      ],
      "admission": {
        "minYear": 112
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531"
    },
    {
      "id": "dept-cs-total",
      "label": "畢業總學分",
      "type": "total",
      "requiredCredits": 128,
      "replaces": [
        "total"
      ],
      "notes": "115 學年度入學必選修科目表",
      "departments": [
        "資訊工程學系",
        "資工系",
        "資訊工程"
      ],
      "admission": {
        "minYear": 115
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531"
    },
    {
      "id": "dept-cs-required",
      "label": "系定必修",
      "type": "credits",
      "requiredCredits": 64,
      "categories": [
        "系定必修",
        "系必修",
        "專業必修"
      ],
      "includeCourseNamesExact": [
        "微積分(1)",
        "微積分(2)",
        "普通物理學(1)",
        "普通物理學(2)",
        "普通物理學實驗(1)",
        "普通物理學實驗(2)",
        "計算機概論",
        "程式設計",
        "離散數學",
        "數位電路",
        "數位電路實驗",
        "工程數學",
        "資料結構與演算法",
        "計算機組織",
        "線性代數",
        "系統程式",
        "演算法設計",
        "機率與統計",
        "計算機架構",
        "微算機實驗",
        "作業系統",
        "軟體工程",
        "計算機網路",
        "軟硬體專題(1)",
        "軟硬體專題(2)",
        "軟硬體專題(3)"
      ],
      "notes": "115 學年度入學必選修科目表",
      "departments": [
        "資訊工程學系",
        "資工系",
        "資訊工程"
      ],
      "admission": {
        "minYear": 115
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531"
    },
    {
      "id": "dept-cs-elective",
      "label": "系選修（至少 30 學分）；2 個領域各 12 學分",
      "type": "domains",
      "requiredCredits": 30,
      "categories": [
        "系定選修",
        "系選修",
        "專業選修"
      ],
      "sameDepartment": true,
      "domainCourses": {
        "共同選修": [
          "英語口說與報告(1)",
          "英語口說與報告(2)",
          "海外研習"
        ],
        "資訊系統設計": [
          "Unix程式設計",
          "物件導向軟體設計",
          "作業系統實務",
          "平行程式設計",
          "編譯器設計",
          "通訊系統",
          "校外實習"
        ],
        "資訊應用技術": [
          "訊號與系統",
          "資料庫系統設計",
          "網頁程式設計",
          "計算機圖學",
          "多媒體資訊概論",
          "生物統計",
          "人工智慧",
          "校外實習"
        ],
        "計算機網路技術": [
          "資料庫系統設計",
          "網頁程式設計",
          "網路應用軟體設計",
          "Unix程式設計",
          "通訊系統",
          "平行程式設計",
          "校外實習"
        ],
        "人工智慧": [
          "AI程式語言",
          "大數據應用",
          "智慧感測與識別",
          "人工智慧應用於工業4.0",
          "深度學習",
          "Unix程式設計",
          "人工智慧",
          "校外實習"
        ]
      },
      "notes": "選修 39 學分：系選修至少 30 學分（四大領域至少二領域、每領域至少 12 學分，一課程僅可擇一領域計算）；他系或學院共構課程至多 9 學分；人工智慧學系大三以上課程至多 12 學分認列「人工智慧」領域。",
      "departments": [
        "資訊工程學系",
        "資工系",
        "資訊工程"
      ],
      "admission": {
        "minYear": 115
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531",
      "minDomains": 2,
      "minCreditsPerDomain": 12,
      "countedDomains": [
        "資訊系統設計",
        "資訊應用技術",
        "計算機網路技術",
        "人工智慧"
      ]
    },
    {
      "id": "dept-im-total",
      "label": "畢業總學分",
      "type": "total",
      "requiredCredits": 128,
      "replaces": [
        "total"
      ],
      "notes": "115 學年度入學必選修科目表；112–114 入學請以當年科目表覆核",
      "departments": [
        "資訊管理學系",
        "資管系",
        "資訊管理"
      ],
      "admission": {
        "minYear": 112
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531"
    },
    {
      "id": "dept-im-required",
      "label": "系定必修",
      "type": "credits",
      "requiredCredits": 61,
      "categories": [
        "系定必修",
        "系必修",
        "專業必修"
      ],
      "includeCourseNamesExact": [
        "人工智慧語言與產業應用",
        "統計學(1)",
        "會計學(1)",
        "經濟學(1)",
        "計算機概論",
        "程式設計(1)",
        "程式設計(2)",
        "微積分",
        "統計學(2)",
        "企業概論",
        "商業溝通",
        "資料結構",
        "電腦網路",
        "資料庫管理",
        "網頁程式設計(1)",
        "系統分析與設計",
        "管理資訊系統",
        "資訊倫理與法律",
        "畢業專題(1)",
        "畢業專題(2)"
      ],
      "notes": "管院共構必修 12 學分 + 系訂必修 49 學分。",
      "departments": [
        "資訊管理學系",
        "資管系",
        "資訊管理"
      ],
      "admission": {
        "minYear": 112
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531"
    },
    {
      "id": "dept-im-elective",
      "label": "系選修（至少 31 學分）",
      "type": "credits",
      "requiredCredits": 31,
      "categories": [
        "系定選修",
        "系選修",
        "專業選修"
      ],
      "sameDepartment": true,
      "domainCourses": {
        "管院共構選修": [
          "實用英文(一)：閱讀與寫作",
          "實用英文(一)：聽與說",
          "實用英文(二)：閱讀與寫作",
          "實用英文(二)：聽與說",
          "綠色經濟學",
          "平台策略"
        ],
        "產業實務領域": [
          "資訊管理專題實作(1)",
          "資訊管理專題實作(2)",
          "校外實習",
          "企業實習",
          "台塑企業實習"
        ],
        "企業管理領域": [
          "資訊管理導論",
          "行銷管理",
          "生產與作業管理",
          "人力資源管理",
          "物流與供應鏈管理",
          "財務管理",
          "專案管理",
          "管理科學",
          "服務科學與管理",
          "數位轉型全球觀點",
          "精實供應鏈管理",
          "知識管理"
        ],
        "企業資訊應用領域": [
          "網路行銷",
          "電子商務",
          "程式交易",
          "顧客關係管理與商業智慧",
          "大數據應用與電子商務",
          "企業資源規劃",
          "數位行銷"
        ],
        "資訊技術領域": [
          "資訊技術實務",
          "資訊科技專業詞彙",
          "C語言程式設計",
          "行動裝置應用程式設計",
          "物聯網概論",
          "網路系統管理實務",
          "網頁程式設計(2)",
          "作業系統",
          "企業網站開發",
          "醫療資訊交換實務",
          "醫療資訊系統分析",
          "銀行金融資訊系統實務",
          "銀行金融資訊系統分析"
        ],
        "資通訊安全領域": [
          "資訊安全導論",
          "資訊系統稽核與管理",
          "區塊鏈實務與應用",
          "網路安全",
          "網路攻防技術與應用",
          "醫療系統安全",
          "數位鑑識"
        ],
        "數據創新與智能互動領域": [
          "應用統計學",
          "資料視覺化",
          "雲端機器學習",
          "數據擷取與應用",
          "智能機器互動設計",
          "數據程式案例研析",
          "數據處理基礎",
          "資訊科技使用者調查法",
          "大數據分析方法",
          "資料庫程式規劃",
          "非關聯式資料庫",
          "網頁與文字探勘",
          "人工智慧之提示工程應用與分析",
          "數據管理工具研析",
          "數據創新與智能互動專題",
          "大數據處理與分析技術"
        ]
      },
      "notes": "系選修 43 學分：系選修至少 31 學分（資管所選修課程可列入），他系至多 12 學分。通識 25 學分（人工智慧語言與產業應用抵免 1 學分）。",
      "departments": [
        "資訊管理學系",
        "資管系",
        "資訊管理"
      ],
      "admission": {
        "minYear": 112
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531"
    },
    {
      "id": "dept-ibm-total",
      "label": "畢業總學分",
      "type": "total",
      "requiredCredits": 128,
      "replaces": [
        "total"
      ],
      "notes": "115 學年度入學必選修科目表；112–114 入學請以當年科目表覆核",
      "departments": [
        "工商管理學系",
        "工管系",
        "工商管理"
      ],
      "admission": {
        "minYear": 112
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531"
    },
    {
      "id": "dept-ibm-required",
      "label": "系定必修",
      "type": "credits",
      "requiredCredits": 45,
      "categories": [
        "系定必修",
        "系必修",
        "專業必修"
      ],
      "includeCourseNamesExact": [
        "經濟學(1)",
        "會計學(1)",
        "人工智慧語言與產業應用",
        "統計學(1)",
        "微積分",
        "管理數學",
        "經濟學(2)",
        "會計學(2)",
        "行銷管理",
        "財務管理",
        "管理科學模式",
        "統計學(2)",
        "資訊管理",
        "營運管理",
        "人力資源管理"
      ],
      "notes": "管院共構必修 12 學分 + 系必修 33 學分。",
      "departments": [
        "工商管理學系",
        "工管系",
        "工商管理"
      ],
      "admission": {
        "minYear": 112
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531"
    },
    {
      "id": "dept-ibm-elective",
      "label": "系選修（至少 32 學分）",
      "type": "credits",
      "requiredCredits": 32,
      "categories": [
        "系定選修",
        "系選修",
        "專業選修"
      ],
      "sameDepartment": true,
      "domainCourses": {
        "管院共構選修": [
          "實用英文(1)：聽與說",
          "實用英文(1)：閱讀與寫作",
          "實用英文(2)：聽與說",
          "實用英文(2)：閱讀與寫作",
          "綠色經濟學",
          "平台策略"
        ],
        "數智商務領域": [
          "企業概論",
          "數位商業模式概論",
          "資料庫管理",
          "資料視覺化與溝通",
          "組織行為",
          "大數據應用與電子商務",
          "資料庫程式規劃",
          "投資學",
          "管理專題研討",
          "職場倫理與溝通",
          "管理會計",
          "衍生性金融商品",
          "數位行銷分析與優化",
          "人力資源與數據分析",
          "智能決策支援與管理",
          "企業實習",
          "專題研究",
          "商業智慧與顧客關係管理",
          "創新創業實務講座",
          "策略管理"
        ],
        "工商創業領域": [
          "創意思考",
          "企業概論",
          "數位商業模式概論",
          "全球產業分析",
          "社群網路經營",
          "創業家精神",
          "消費者行為",
          "創新設計思考",
          "大數據應用與電子商務",
          "投資學",
          "民法",
          "商事法",
          "職場倫理與溝通",
          "管理專題研討",
          "管理會計",
          "數位行銷分析與優化",
          "企業實習",
          "創業財務",
          "創新創業實務講座"
        ],
        "工業管理領域": [
          "企業概論",
          "工程經濟",
          "資料科學",
          "創新設計思考",
          "大數據應用與電子商務",
          "供應鏈管理",
          "決策分析",
          "管理專題研討",
          "職場倫理與溝通",
          "管理會計",
          "作業研究",
          "智慧工廠",
          "服務業管理",
          "企業實習",
          "專題研究",
          "創新創業實務講座"
        ]
      },
      "notes": "選修 59 學分：系選修至少 32 學分（限本系大學部開設；平台策略可列入），他系至多 27 學分。通識 25 學分（人工智慧語言與產業應用抵免 1 學分後共 24）。各領域選修達 24 學分可申請修畢證書。",
      "departments": [
        "工商管理學系",
        "工管系",
        "工商管理"
      ],
      "admission": {
        "minYear": 112
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531"
    },
    {
      "id": "dept-dft-total",
      "label": "畢業總學分",
      "type": "total",
      "requiredCredits": 128,
      "replaces": [
        "total"
      ],
      "notes": "115 學年度入學必選修科目表；112–114 入學請以當年科目表覆核",
      "departments": [
        "數位金融科技學系",
        "數金系",
        "數位金融科技"
      ],
      "admission": {
        "minYear": 112
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531"
    },
    {
      "id": "dept-dft-required",
      "label": "系定必修",
      "type": "credits",
      "requiredCredits": 68,
      "categories": [
        "系定必修",
        "系必修",
        "專業必修"
      ],
      "includeCourseNamesExact": [
        "人工智慧語言與產業應用",
        "會計學(1)",
        "經濟學(1)",
        "統計學(1)",
        "微積分",
        "金融市場與機構",
        "金融科技導論",
        "會計學(2)",
        "經濟學(2)",
        "Python程式設計",
        "財務數學",
        "資料結構",
        "財務管理",
        "貨幣銀行學",
        "資本市場與投資",
        "統計學(2)",
        "區塊鏈技術基礎與應用",
        "理財機器人",
        "金融數位轉型",
        "數位金融工作坊-套利交易",
        "財務金融深度學習",
        "金融數位行銷",
        "數位金融工作坊-金融創新",
        "金融科技APP(1)：開發",
        "數位金融創新模式",
        "法遵科技與風險管理",
        "金融科技APP(2)：專題"
      ],
      "notes": "系必修 56 學分 + 管院共構必修 12 學分。",
      "departments": [
        "數位金融科技學系",
        "數金系",
        "數位金融科技"
      ],
      "admission": {
        "minYear": 112
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531"
    },
    {
      "id": "dept-dft-elective",
      "label": "系選修（至少 20 學分）",
      "type": "credits",
      "requiredCredits": 20,
      "categories": [
        "系定選修",
        "系選修",
        "專業選修"
      ],
      "sameDepartment": true,
      "domainCourses": {
        "管院共構選修": [
          "實用英文(1)：聽與說",
          "實用英文(1)：閱讀與寫作",
          "實用英文(2)：聽與說",
          "實用英文(2)：閱讀與寫作",
          "綠色經濟學",
          "平台策略"
        ],
        "財務金融領域": [
          "企業概論",
          "永續金融導論",
          "財務報表分析",
          "金融創新實務演講",
          "財務理論與評價",
          "國際金融與投資"
        ],
        "財務數量領域": [
          "數量方法與應用"
        ],
        "財務工程領域": [
          "資料庫管理",
          "衍生性金融商品",
          "財務最佳化與模擬",
          "財務計算專題"
        ],
        "金融科技領域": [
          "資料科學與AI應用",
          "程式設計(1)",
          "大數據分析方法",
          "網頁程式設計(1)",
          "物聯網概論",
          "演算法",
          "行動裝置應用程式設計",
          "金融資料探勘與機器學習",
          "程式交易演算",
          "資訊安全",
          "金融產業實習(1)",
          "金融產業實習(2)",
          "數位金融專題實作"
        ]
      },
      "notes": "選修 36 學分：系選修至少 20 學分（平台策略可列入），他系至多 16 學分。通識 25 學分（人工智慧語言與產業應用抵免 1 學分後共 24）。",
      "departments": [
        "數位金融科技學系",
        "數金系",
        "數位金融科技"
      ],
      "admission": {
        "minYear": 112
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531"
    },
    {
      "id": "dept-hcm-total",
      "label": "畢業總學分",
      "type": "total",
      "requiredCredits": 128,
      "replaces": [
        "total"
      ],
      "notes": "115 學年度入學必選修科目表；112–114 入學請以當年科目表覆核",
      "departments": [
        "醫務管理學系",
        "醫管系",
        "醫務管理"
      ],
      "admission": {
        "minYear": 112
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531"
    },
    {
      "id": "dept-hcm-required",
      "label": "系定必修",
      "type": "credits",
      "requiredCredits": 67,
      "categories": [
        "系定必修",
        "系必修",
        "專業必修"
      ],
      "includeCourseNamesExact": [
        "會計學(1)",
        "統計學(1)",
        "經濟學(1)",
        "人工智慧語言與產業應用",
        "微積分",
        "公共衛生學",
        "普通心理學",
        "會計學(2)",
        "生物醫學詞彙",
        "醫務管理概論",
        "統計學(2)",
        "健康保險制度",
        "經濟學(2)",
        "醫院管理",
        "流行病學導論",
        "醫療資訊管理",
        "研究方法",
        "健康經濟學導論",
        "專業倫理",
        "醫院實務",
        "專案管理",
        "醫事法規",
        "智慧醫療管理決策",
        "健康產業"
      ],
      "notes": "系必修 55 學分 + 管院共構必修 12 學分。",
      "departments": [
        "醫務管理學系",
        "醫管系",
        "醫務管理"
      ],
      "admission": {
        "minYear": 112
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531"
    },
    {
      "id": "dept-hcm-elective",
      "label": "系選修（至少 26 學分）",
      "type": "credits",
      "requiredCredits": 26,
      "categories": [
        "系定選修",
        "系選修",
        "專業選修"
      ],
      "sameDepartment": true,
      "domainCourses": {
        "管院共構選修": [
          "實用英文(1)：聽與說",
          "實用英文(1)：閱讀與寫作",
          "實用英文(2)：聽與說",
          "實用英文(2)：閱讀與寫作",
          "綠色經濟學",
          "平台策略"
        ],
        "管理四選二": [
          "財務管理",
          "行銷管理",
          "生產與作業管理",
          "人力資源管理"
        ],
        "系選修": [
          "管理學",
          "設計導論",
          "溝通技巧與表達",
          "英文口語溝通",
          "精神醫學",
          "生物科技與社會",
          "設計思考概論",
          "慢性醫療照護管理",
          "高齡社會學",
          "醫療健康生態系管理實務",
          "專題研究",
          "健康資料管理導論",
          "問卷設計導論",
          "預防醫學",
          "管理科學",
          "生物科技管理概論",
          "實證預防保健服務管理導論",
          "醫療品質管理",
          "資料科學與SAS語言",
          "醫務管理專題研究",
          "畢業專題研究",
          "癌症登記管理",
          "高齡健康照護與福利政策",
          "衛生法規及倫理",
          "國內實習(1)",
          "國際實習(1)",
          "國內實習(2)",
          "國際實習(2)",
          "畢業專題",
          "校外實習",
          "衛生行政與機構管理",
          "醫療產業分析"
        ]
      },
      "notes": "選修 37 學分：系選修至少 26 學分（含管理四選二至少 6 學分），他系至多 11 學分（通識至多 4 學分）。通識 25 學分（人工智慧語言與產業應用抵免 1 學分後共 24）。",
      "departments": [
        "醫務管理學系",
        "醫管系",
        "醫務管理"
      ],
      "admission": {
        "minYear": 112
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531"
    },
    {
      "id": "dept-id-total",
      "label": "畢業總學分",
      "type": "total",
      "requiredCredits": 128,
      "replaces": [
        "total"
      ],
      "notes": "115 學年度入學必選修科目表；112–114 入學請以當年科目表覆核",
      "departments": [
        "工業設計學系",
        "工設系",
        "工業設計"
      ],
      "admission": {
        "minYear": 112
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531"
    },
    {
      "id": "dept-id-required",
      "label": "系定必修",
      "type": "credits",
      "requiredCredits": 66,
      "categories": [
        "系定必修",
        "系必修",
        "專業必修"
      ],
      "includeCourseNamesExact": [
        "工廠實習",
        "校外實習",
        "設計素描",
        "AI輔助工業設計",
        "圖學",
        "電腦輔助工業設計(CAID)",
        "電腦繪圖",
        "互動媒體設計基礎",
        "設計導論",
        "設計思考(跨校)",
        "基本設計(1)",
        "基本設計(2)",
        "基本工業設計(1)",
        "基本工業設計(2)",
        "工業設計(1)",
        "工業設計(2)",
        "跨領域創新設計",
        "醫療設計",
        "專題設計(1)",
        "專題設計(2)",
        "人工智慧語言與產業應用"
      ],
      "notes": "專業必修 27 + 主軸必修 36（大三主軸二選一：工業設計(1)/跨領域創新設計、工業設計(2)/醫療設計）+ 管院共構必修 3 學分。",
      "departments": [
        "工業設計學系",
        "工設系",
        "工業設計"
      ],
      "admission": {
        "minYear": 112
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531"
    },
    {
      "id": "dept-id-elective",
      "label": "系選修（至少 18 學分）",
      "type": "credits",
      "requiredCredits": 18,
      "categories": [
        "系定選修",
        "系選修",
        "專業選修"
      ],
      "sameDepartment": true,
      "domainCourses": {
        "管院共構選修": [
          "實用英文(1)：聽與說",
          "實用英文(1)：閱讀與寫作",
          "實用英文(2)：聽與說",
          "實用英文(2)：閱讀與寫作",
          "綠色經濟學",
          "平台策略"
        ],
        "設計共同選修": [
          "表現技法",
          "模型製作",
          "視覺介面設計",
          "國際設計見習",
          "海外研習",
          "使用者經驗",
          "設計方法",
          "智能創新設計",
          "互動媒體設計"
        ],
        "工業設計": [
          "人因工程",
          "立體造型基礎",
          "設計心理學",
          "製造程序"
        ],
        "醫療設計": [
          "醫學設計概論",
          "創意輔具設計",
          "福祉設計"
        ],
        "跨領域創新創業": [
          "跨領域創新創業概論",
          "跨領域創新設計講座",
          "軟硬體設計",
          "創客實務",
          "產品設計分析"
        ],
        "設計管理": [
          "設計管理",
          "消費者行為與設計",
          "設計調查"
        ],
        "其他": [
          "攝影學",
          "數位設計美學思維",
          "珠寶設計",
          "商業攝影",
          "印刷設計實務",
          "作品集設計",
          "突破設計泥沼：永續思維與AI創新實踐",
          "交通工具造型設計",
          "社會設計",
          "全方位設計與AI管理"
        ],
        "暑假課程": [
          "數位內容產業概論",
          "數位內容產業應用",
          "腳本創作",
          "插畫",
          "數位內容產業實務",
          "3D動畫設計",
          "3D角色設計"
        ]
      },
      "notes": "選修 38 學分：系選修至少 18 學分，他系至多 20 學分（通識至多 4 學分）。通識 25 學分（人工智慧語言與產業應用抵免 1 學分後共 24）。",
      "departments": [
        "工業設計學系",
        "工設系",
        "工業設計"
      ],
      "admission": {
        "minYear": 112
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531"
    },
    {
      "id": "dept-me-total",
      "label": "畢業總學分",
      "type": "total",
      "requiredCredits": 128,
      "replaces": [
        "total"
      ],
      "notes": "115 學年度入學必選修科目表；112–114 入學請以當年科目表覆核",
      "departments": [
        "機械工程學系",
        "機械系",
        "機械工程"
      ],
      "admission": {
        "minYear": 112
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531"
    },
    {
      "id": "dept-me-required",
      "label": "系定必修",
      "type": "credits",
      "requiredCredits": 67,
      "categories": [
        "系定必修",
        "系必修",
        "專業必修"
      ],
      "includeCourseNamesExact": [
        "微積分(1)",
        "微積分(2)",
        "普通物理學(1)",
        "普通物理學(2)",
        "普通物理學實驗(1)",
        "普通物理學實驗(2)",
        "工場實習",
        "程式設計",
        "工程圖學",
        "圖學習作",
        "靜力學",
        "工程數學(1)",
        "工程數學(2)",
        "材料力學",
        "機械製造",
        "電工學",
        "動力學",
        "熱力學(1)",
        "機動學",
        "機械材料(1)",
        "機械設計(1)",
        "流體力學",
        "固力與材料實驗",
        "自動控制(1)",
        "機電整合實驗",
        "熱傳學",
        "專題研究(1)",
        "熱流與能源實驗",
        "專題研究(2)"
      ],
      "notes": "115 學年度入學必選修科目表；112–114 入學請以當年科目表覆核",
      "departments": [
        "機械工程學系",
        "機械系",
        "機械工程"
      ],
      "admission": {
        "minYear": 112
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531"
    },
    {
      "id": "dept-me-elective",
      "label": "系選修（至少 27 學分）",
      "type": "credits",
      "requiredCredits": 27,
      "categories": [
        "系定選修",
        "系選修",
        "專業選修"
      ],
      "sameDepartment": true,
      "domainCourses": {
        "機械設計領域": [
          "程式設計實務應用",
          "電腦機械製圖",
          "電子學",
          "電腦輔助工程分析",
          "自動控制(2)",
          "機械設計(2)"
        ],
        "精密製造領域": [
          "高分子材料與加工",
          "銲接學",
          "校外實習"
        ],
        "熱流領域": [
          "程式設計實務應用",
          "熱力學(2)",
          "內燃機",
          "工程數學(3)",
          "汽車學"
        ],
        "其他專業選修": [
          "超大型積體電路設計導論",
          "積體電路設計實驗",
          "海外研習",
          "學士專題研究(1)",
          "學士專題研究(2)",
          "專題研究(3)",
          "學士專題研究(3)"
        ],
        "學院共構選修": [
          "英語口說與報告(1)",
          "英語口說與報告(2)"
        ]
      },
      "notes": "選修 36 學分：系選修至少 27 學分（領域專業選修、其他專業選修及本系碩士班課程），他系至多 9 學分（學院共構選修列入他系）。",
      "departments": [
        "機械工程學系",
        "機械系",
        "機械工程"
      ],
      "admission": {
        "minYear": 112
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531"
    },
    {
      "id": "dept-cme-total",
      "label": "畢業總學分",
      "type": "total",
      "requiredCredits": 128,
      "replaces": [
        "total"
      ],
      "notes": "115 學年度入學必選修科目表；112–114 入學請以當年科目表覆核",
      "departments": [
        "化工與材料工程學系",
        "化材系",
        "化工與材料工程"
      ],
      "admission": {
        "minYear": 112
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531"
    },
    {
      "id": "dept-cme-required",
      "label": "系定必修",
      "type": "credits",
      "requiredCredits": 82,
      "categories": [
        "系定必修",
        "系必修",
        "專業必修"
      ],
      "includeCourseNamesExact": [
        "微積分(1)",
        "微積分(2)",
        "普通物理學(1)",
        "普通物理學(2)",
        "普通化學(1)",
        "普通化學(2)",
        "普通化學實驗(1)",
        "普通化學實驗(2)",
        "化工與材料工程概論",
        "計算機程式",
        "質能平衡",
        "普通物理學實驗",
        "工程數學(1)",
        "工程數學(2)",
        "物理化學(1)",
        "物理化學(2)",
        "材料工程(1)",
        "材料工程(2)",
        "有機化學(1)",
        "有機化學實驗",
        "單元操作與輸送現象(1)",
        "儀器分析",
        "材料工程實驗(1)",
        "物理化學實驗",
        "反應工程",
        "化學工程實驗(1)",
        "儀器分析實驗",
        "專題研究(1)",
        "程序設計",
        "反應工程實驗",
        "有機化學(2)",
        "熱力學",
        "程序控制",
        "單元操作與輸送現象(2)",
        "化學工程實驗(2)",
        "電子材料",
        "材料熱力學",
        "結晶學與繞射概論",
        "計算材料科學",
        "材料工程實驗(2)"
      ],
      "notes": "共同必修 69 學分 + 分組必修 13 學分（化學工程組：有機化學(2)、熱力學、程序控制、單元操作與輸送現象(2)、化學工程實驗(2)；材料工程組：電子材料、材料熱力學、結晶學與繞射概論、計算材料科學、材料工程實驗(2)）。",
      "departments": [
        "化工與材料工程學系",
        "化材系",
        "化工與材料工程"
      ],
      "admission": {
        "minYear": 112
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531"
    },
    {
      "id": "dept-cme-elective",
      "label": "系選修（至少 18 學分）",
      "type": "credits",
      "requiredCredits": 18,
      "categories": [
        "系定選修",
        "系選修",
        "專業選修"
      ],
      "sameDepartment": true,
      "domainCourses": {
        "核心選修": [
          "基礎微積分與應用(1)",
          "基礎微積分與應用(2)",
          "專題研究(2)",
          "專題研究(3)",
          "學士論文(1)",
          "學士論文(2)",
          "海外研習",
          "校外實習",
          "化工產業實務專題講座"
        ],
        "學院共構選修": [
          "英語口說與報告(1)",
          "英語口說與報告(2)"
        ],
        "綠色製程": [
          "數值方法與分析",
          "工程統計",
          "環保政策與技術",
          "工業安全衛生",
          "環境工程(1)",
          "環境工程(2)",
          "電化學",
          "化工應用數學",
          "單元操作與輸送現象(3)"
        ],
        "生化科技": [
          "生化科技",
          "生物化學",
          "生物技術特論"
        ],
        "材料科技": [
          "奈米材料導論",
          "奈米粉體合成與應用",
          "電池材料與分析實作",
          "高分子化學",
          "固態材料學",
          "光電材料",
          "高分子物理",
          "電池組裝與分析實作",
          "鋰電池產業實務專題講座"
        ]
      },
      "notes": "選修 21 學分：系選修至少 18 學分（化工組至少選綠色製程及生化科技 5 門，含單元操作與輸送現象(3)；材料組至少選材料科技 5 門），他系至多 3 學分（學院共構列入他系）。",
      "departments": [
        "化工與材料工程學系",
        "化材系",
        "化工與材料工程"
      ],
      "admission": {
        "minYear": 112
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531"
    },
    {
      "id": "dept-bme-total",
      "label": "畢業總學分",
      "type": "total",
      "requiredCredits": 128,
      "replaces": [
        "total"
      ],
      "notes": "115 學年度入學必選修科目表；112–114 入學請以當年科目表覆核",
      "departments": [
        "生物醫學工程學系",
        "醫工系",
        "生物醫學工程"
      ],
      "admission": {
        "minYear": 112
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531"
    },
    {
      "id": "dept-bme-required",
      "label": "系定必修",
      "type": "credits",
      "requiredCredits": 61,
      "categories": [
        "系定必修",
        "系必修",
        "專業必修"
      ],
      "includeCourseNamesExact": [
        "微積分(1)",
        "普通物理學",
        "普通物理學實驗",
        "材料科學導論",
        "計算機概論",
        "醫工概論-創意實作(1)",
        "醫工概論-創意實作(2)",
        "微積分(2)",
        "普通化學",
        "普通化學實驗",
        "普通生物學",
        "普通生物學實驗",
        "電路學(1)",
        "工程數學(微分方程)",
        "工程力學",
        "生物統計學",
        "解剖學",
        "電路學實驗",
        "電子學(1)",
        "工程數學(線性代數)",
        "電子學實驗",
        "生理學",
        "研究方法",
        "專題研究(1)",
        "基礎細胞分子生物學",
        "生理學實驗",
        "專題研究(2)",
        "臨床工程概論",
        "醫材專利與法規",
        "生醫科技創新設計"
      ],
      "notes": "115 學年度入學必選修科目表；112–114 入學請以當年科目表覆核",
      "departments": [
        "生物醫學工程學系",
        "醫工系",
        "生物醫學工程"
      ],
      "admission": {
        "minYear": 112
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531"
    },
    {
      "id": "dept-bme-elective",
      "label": "系選修（至少 30 學分）；1 個領域各 21 學分",
      "type": "domains",
      "requiredCredits": 30,
      "categories": [
        "系定選修",
        "系選修",
        "專業選修"
      ],
      "sameDepartment": true,
      "domainCourses": {
        "必選（三選一）": [
          "學士論文",
          "企業實習",
          "海外研習"
        ],
        "學院共構選修": [
          "英語口說與報告(1)",
          "英語口說與報告(2)"
        ],
        "再生創新醫材領域": [
          "有機化學(1)",
          "生物化學",
          "生醫材料概論",
          "儀器分析",
          "有機化學(2)",
          "有機化學實驗",
          "生物力學導論",
          "高分子材料導論",
          "材料力學",
          "人因工程概論",
          "校外實習"
        ],
        "精準數位診斷領域": [
          "程式設計與演算法",
          "電路學(2)",
          "電子學(2)",
          "訊號與系統",
          "機器學習概論",
          "微流體技術",
          "校外實習"
        ]
      },
      "notes": "選修 42 學分：含必選三選一（學士論文／企業實習／海外研習）；系選修至少 30 學分，其中單一核心專業領域至少 21 學分（一課程僅可擇一領域計算）；外系至多 12 學分（學院共構列入外系）。",
      "departments": [
        "生物醫學工程學系",
        "醫工系",
        "生物醫學工程"
      ],
      "admission": {
        "minYear": 112
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531",
      "minDomains": 1,
      "minCreditsPerDomain": 21,
      "countedDomains": [
        "再生創新醫材領域",
        "精準數位診斷領域"
      ]
    },
    {
      "id": "dept-med-total",
      "label": "畢業總學分",
      "type": "total",
      "requiredCredits": 221,
      "replaces": [
        "total"
      ],
      "notes": "115 學年度入學必選修科目表；112–114 入學請以當年科目表覆核",
      "departments": [
        "醫學系",
        "醫學系"
      ],
      "admission": {
        "minYear": 112
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531"
    },
    {
      "id": "dept-med-required",
      "label": "系定必修",
      "type": "credits",
      "requiredCredits": 179,
      "categories": [
        "系定必修",
        "系必修",
        "專業必修"
      ],
      "includeCourseNamesExact": [
        "生物學(1)",
        "有機化學",
        "有機化學實驗",
        "醫用微積分",
        "生物學實驗",
        "物理化學(含分析)",
        "物理化學實驗(含分析)",
        "物理學(含實驗)",
        "初步見識醫院(一)",
        "醫學英文",
        "生物化學",
        "生物化學實驗",
        "問題導向式基礎醫學分組討論",
        "醫學研究導論",
        "微生物學",
        "免疫學",
        "微生物免疫學實驗",
        "公共衛生學:流行病學",
        "生物統計學",
        "初步見識醫院(二)",
        "大體解剖學",
        "大體解剖學實驗",
        "胚胎及發育生物學",
        "組織學",
        "組織學實驗",
        "影像解剖學",
        "公共衛生學:環境醫學",
        "公共衛生學:預防醫學",
        "生理學",
        "生理學實驗",
        "神經生物學",
        "醫學遺傳學",
        "寄生蟲學",
        "寄生蟲學實驗",
        "生死學",
        "病理學",
        "病理學實驗",
        "病態生理學",
        "社區醫學",
        "藥理學",
        "藥理學實驗",
        "醫療人文與臨床倫理",
        "醫療品質",
        "醫療法規",
        "臨床診斷學",
        "臨床診斷學實習",
        "臨床技巧與溝通(含實習)",
        "實驗診斷學(含見習)",
        "臨床醫學緒論",
        "心臟血管學",
        "呼吸學",
        "消化肝膽學",
        "風濕免疫及感染學",
        "內分泌學",
        "醫學研究與論文寫作(1)",
        "腎臟及泌尿學",
        "血液及腫瘤學",
        "神經、精神及麻醉學",
        "臨床神經學",
        "精神醫學",
        "麻醉科學",
        "肌肉骨骼及復健學",
        "生殖、發育及成長學",
        "婦產科學",
        "小兒科學",
        "感官學",
        "眼科學",
        "耳鼻喉科學",
        "皮膚科學",
        "營養學",
        "法醫學",
        "醫學研究與論文寫作(2)",
        "內科實習",
        "外科實習",
        "婦產科實習",
        "小兒科實習",
        "神經內科實習",
        "家庭醫學科實習",
        "皮膚科學實習",
        "急診醫學科實習",
        "神經科實習",
        "精神科實習",
        "影像診療科實習",
        "臨床技能測驗(OSCE)",
        "耳鼻喉科實習",
        "眼科實習",
        "麻醉科實習",
        "解剖病理科實習",
        "檢驗醫學科實習",
        "皮膚科實習",
        "復健科實習",
        "核子醫學科實習",
        "放射腫瘤科實習",
        "校外專題實習(1)",
        "校外專題實習(2)",
        "老年醫學臨床實習"
      ],
      "notes": "必修 179 學分（含校內實習 4、校外實習 66 學分；六年級臨床實習另需於清單內選修 16 學分）。",
      "departments": [
        "醫學系",
        "醫學系"
      ],
      "admission": {
        "minYear": 112
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531"
    },
    {
      "id": "dept-med-elective",
      "label": "系選修（至少 13 學分）",
      "type": "credits",
      "requiredCredits": 13,
      "categories": [
        "系定選修",
        "系選修",
        "專業選修"
      ],
      "sameDepartment": true,
      "domainCourses": {
        "醫學人文核心基礎": [
          "醫學與哲學",
          "醫學與歷史",
          "醫療人類學",
          "志工參與實作",
          "行為科學"
        ],
        "醫學人文選修(一)": [
          "醫學人文選修課程(一)",
          "健康社會學導論",
          "生命倫理學",
          "公衛歷史調查"
        ],
        "醫學人文選修(二)": [
          "醫學人文選修課程(二)",
          "性別與醫療",
          "語言、敘事與療癒",
          "生命醫療史專題：士人與中國文化",
          "科技、醫療與社會"
        ],
        "其他選修": [
          "生命科學研究",
          "生物學(2)",
          "人際關係理論與應用",
          "細胞與分子系統生物學",
          "健康照護服務研究：社會與行為科學研究法",
          "醫用台語",
          "安寧照護",
          "心電圖判讀",
          "基礎重症醫學",
          "實證醫學",
          "醫學真菌學概論",
          "病歷寫作之原理及應用",
          "急診醫學",
          "臨床推理",
          "重點式照護超音波"
        ]
      },
      "notes": "選修 17 學分：系選修至少 13 學分（指定醫學人文選修），他系至多 4 學分。醫學人文核心基礎（*）共 9 學分。",
      "departments": [
        "醫學系",
        "醫學系"
      ],
      "admission": {
        "minYear": 112
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531"
    },
    {
      "id": "dept-ms-total",
      "label": "畢業總學分",
      "type": "total",
      "requiredCredits": 128,
      "replaces": [
        "total"
      ],
      "notes": "115 學年度入學必選修科目表；112–114 入學請以當年科目表覆核",
      "departments": [
        "醫學科學學士學位學程",
        "醫學科學"
      ],
      "admission": {
        "minYear": 112
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531"
    },
    {
      "id": "dept-ms-required",
      "label": "系定必修",
      "type": "credits",
      "requiredCredits": 84,
      "categories": [
        "系定必修",
        "系必修",
        "專業必修"
      ],
      "includeCourseNamesExact": [
        "生物學(1)",
        "有機化學",
        "有機化學實驗",
        "醫用微積分",
        "生物學實驗",
        "物理化學(含分析)",
        "物理化學實驗(含分析)",
        "物理學(含實驗)",
        "初步見識醫院(一)",
        "醫學英文",
        "生物化學",
        "生物化學實驗",
        "問題導向式基礎醫學分組討論",
        "醫學研究導論",
        "微生物學",
        "免疫學",
        "微生物免疫學實驗",
        "公共衛生學:流行病學",
        "生物統計學",
        "初步見識醫院(二)",
        "大體解剖學",
        "大體解剖學實驗",
        "胚胎及發育生物學",
        "組織學",
        "組織學實驗",
        "影像解剖學",
        "公共衛生學:環境醫學",
        "公共衛生學:預防醫學",
        "生理學",
        "生理學實驗",
        "神經生物學",
        "醫學遺傳學",
        "寄生蟲學",
        "寄生蟲學實驗",
        "生死學",
        "尖端生物技術實驗-分子細胞學",
        "藥理學",
        "藥理學實驗",
        "病態生理學",
        "醫療人文與臨床倫理",
        "分子醫學",
        "生物免疫學",
        "醫療法規",
        "實證醫學",
        "基因體學"
      ],
      "notes": "115 學年度入學必選修科目表；112–114 入學請以當年科目表覆核",
      "departments": [
        "醫學科學學士學位學程",
        "醫學科學"
      ],
      "admission": {
        "minYear": 112
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531"
    },
    {
      "id": "dept-ms-elective",
      "label": "系選修（至少 13 學分）",
      "type": "credits",
      "requiredCredits": 13,
      "categories": [
        "系定選修",
        "系選修",
        "專業選修"
      ],
      "sameDepartment": true,
      "domainCourses": {
        "醫學人文核心基礎": [
          "醫學與哲學",
          "醫學與歷史",
          "醫療人類學",
          "志工參與實作",
          "行為科學"
        ],
        "醫學人文選修(一)": [
          "醫學人文選修課程(一)",
          "健康社會學導論",
          "生命倫理學",
          "公衛歷史調查"
        ],
        "醫學人文選修(二)": [
          "醫學人文選修課程(二)",
          "性別與醫療",
          "語言、敘事與療癒",
          "生命醫療史專題：士人與中國文化",
          "科技、醫療與社會"
        ],
        "其他選修": [
          "生命科學研究",
          "生物學(2)",
          "人際關係理論與應用",
          "細胞與分子系統生物學",
          "健康照護服務研究：社會與行為科學研究法",
          "醫用台語",
          "安寧照護",
          "心電圖判讀",
          "基礎重症醫學"
        ]
      },
      "notes": "選修 19 學分：系選修至少 13 學分（指定醫學人文選修），他系至多 6 學分。",
      "departments": [
        "醫學科學學士學位學程",
        "醫學科學"
      ],
      "admission": {
        "minYear": 112
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531"
    },
    {
      "id": "dept-nur-total",
      "label": "畢業總學分",
      "type": "total",
      "requiredCredits": 129,
      "replaces": [
        "total"
      ],
      "notes": "115 學年度入學必選修科目表；112–114 入學請以當年科目表覆核",
      "departments": [
        "護理學系",
        "護理系"
      ],
      "admission": {
        "minYear": 112
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531"
    },
    {
      "id": "dept-nur-required",
      "label": "系定必修",
      "type": "credits",
      "requiredCredits": 84,
      "categories": [
        "系定必修",
        "系必修",
        "專業必修"
      ],
      "includeCourseNamesExact": [
        "護理學導論",
        "人類發展學",
        "人類發展學實驗",
        "解剖學",
        "解剖學實驗",
        "生物化學",
        "寄生蟲學",
        "生理學",
        "生理學實驗",
        "微生物及免疫學",
        "微生物及免疫學實驗",
        "基本護理學",
        "基本護理學實驗",
        "基本護理學實習",
        "藥理學",
        "藥理學實驗",
        "病態生理學",
        "身體檢查與評估",
        "身體檢查與評估實驗",
        "成人護理學",
        "成人護理學實習",
        "婦嬰護理學",
        "婦嬰護理學實習",
        "兒科護理學",
        "兒科護理學實習",
        "護理英文",
        "生物統計",
        "社區衛生護理學",
        "社區衛生護理學實習",
        "精神衛生護理學",
        "精神衛生護理學實習",
        "護理研究概論",
        "綜合選習(1)",
        "綜合選習(2)",
        "護理行政概論"
      ],
      "notes": "必修 84 學分（含校外實習 26 學分）。",
      "departments": [
        "護理學系",
        "護理系"
      ],
      "admission": {
        "minYear": 112
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531"
    },
    {
      "id": "dept-nur-elective",
      "label": "系選修（至少 16 學分）",
      "type": "credits",
      "requiredCredits": 16,
      "categories": [
        "系定選修",
        "系選修",
        "專業選修"
      ],
      "sameDepartment": true,
      "domainCourses": {
        "系選修": [
          "有機化學",
          "中醫護理學",
          "普通生物學",
          "適應與心理健康",
          "教學原理與方法",
          "公共衛生概論",
          "護理史",
          "護理的科學探索",
          "身心中軸覺察與正念於護理運用",
          "寄生蟲學實驗",
          "諮商理論與技術概論",
          "老年社會學",
          "醫療專業之團隊協作",
          "專題研究",
          "營養學(含實驗)",
          "護理國際交流與臨床見習",
          "疾病營養學",
          "老人護理",
          "國際護理選習",
          "生命倫理學概論",
          "護理統計實務",
          "長期照護",
          "護理過程",
          "兒童與青少年健康議題",
          "實證健康照護概論",
          "急重症護理學",
          "護理行政概論實習",
          "跨文化國際交流"
        ],
        "碩士班開放選修": [
          "人工智慧於健康照護的應用",
          "人工智慧在健康照護研究的應用",
          "安寧照護",
          "人類性學",
          "進階臨床藥學"
        ]
      },
      "notes": "選修 20 學分：系選修至少 16 學分，他系至多 4 學分；護理系碩士班部分選修開放三、四年級認列。",
      "departments": [
        "護理學系",
        "護理系"
      ],
      "admission": {
        "minYear": 112
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531"
    },
    {
      "id": "dept-pbn-total",
      "label": "畢業總學分",
      "type": "total",
      "requiredCredits": 88,
      "replaces": [
        "total",
        "university-core",
        "general-english",
        "general-multi"
      ],
      "notes": "115 學年度入學必選修科目表；112–114 入學請以當年科目表覆核",
      "departments": [
        "學士後護理學系",
        "學士後護理"
      ],
      "admission": {
        "minYear": 112
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531"
    },
    {
      "id": "dept-pbn-required",
      "label": "系定必修",
      "type": "credits",
      "requiredCredits": 83,
      "categories": [
        "系定必修",
        "系必修",
        "專業必修"
      ],
      "includeCourseNamesExact": [
        "護理學導論",
        "生物化學",
        "生理學",
        "生理學實驗",
        "人類發展學",
        "基本護理學",
        "基本護理學實驗",
        "基本護理學實習",
        "藥理學",
        "藥理學實驗",
        "解剖學",
        "解剖學實驗",
        "微生物及免疫學",
        "微生物及免疫學實驗",
        "病態生理學",
        "成人護理學",
        "成人護理學實習",
        "身體檢查與評估",
        "身體檢查與評估實驗",
        "寄生蟲學",
        "婦嬰護理學",
        "婦嬰護理學實習",
        "兒科護理學",
        "兒科護理學實習",
        "生物統計",
        "精神衛生護理學",
        "精神衛生護理學實習",
        "護理行政概論",
        "綜合選習(1)",
        "護理研究概論",
        "護理專業問題研討",
        "社區衛生護理學",
        "社區衛生護理學實習",
        "綜合選習(2)"
      ],
      "notes": "必修 83 學分（含校外實習 26 學分）。",
      "departments": [
        "學士後護理學系",
        "學士後護理"
      ],
      "admission": {
        "minYear": 112
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531"
    },
    {
      "id": "dept-pbn-elective",
      "label": "系選修（至少 1 學分）",
      "type": "credits",
      "requiredCredits": 1,
      "categories": [
        "系定選修",
        "系選修",
        "專業選修"
      ],
      "sameDepartment": true,
      "domainCourses": {
        "系選修": [
          "教學原理與方法",
          "有機化學",
          "中醫護理學",
          "老年社會學",
          "普通生物學",
          "公共衛生概論",
          "護理史",
          "適應與心理健康",
          "寄生蟲學實驗",
          "老人護理",
          "生命倫理學概論",
          "諮商理論與技術概論",
          "國際護理選習",
          "護理國際交流與臨床見習",
          "醫療專業之團隊協作",
          "長期照護",
          "護理過程",
          "專題研究",
          "營養學(含實驗)",
          "兒童與青少年健康議題",
          "實證健康照護概論",
          "急重症護理學",
          "疾病營養學",
          "跨文化國際交流"
        ],
        "碩士班開放選修": [
          "人工智慧於健康照護的應用",
          "人工智慧在健康照護研究的應用",
          "安寧照護",
          "人類性學",
          "進階臨床藥學"
        ]
      },
      "notes": "選修 5 學分：系選修至少 1 學分，他系至多 4 學分。",
      "departments": [
        "學士後護理學系",
        "學士後護理"
      ],
      "admission": {
        "minYear": 112
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531"
    },
    {
      "id": "dept-mbls-total",
      "label": "畢業總學分",
      "type": "total",
      "requiredCredits": 130,
      "replaces": [
        "total"
      ],
      "notes": "115 學年度入學必選修科目表；112–114 入學請以當年科目表覆核",
      "departments": [
        "醫學生物技術暨檢驗學系",
        "醫技系",
        "醫學生物技術"
      ],
      "admission": {
        "minYear": 112
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531"
    },
    {
      "id": "dept-mbls-required",
      "label": "系定必修",
      "type": "credits",
      "requiredCredits": 93,
      "categories": [
        "系定必修",
        "系必修",
        "專業必修"
      ],
      "includeCourseNamesExact": [
        "醫檢概論",
        "普通生物學",
        "普通生物學實驗",
        "普通化學",
        "普通化學實驗",
        "組織學",
        "組織學實驗",
        "分析化學",
        "分析化學實驗",
        "寄生蟲學(含實驗)",
        "生物化學",
        "生物化學實驗",
        "生理學",
        "有機化學",
        "有機化學實驗",
        "微生物學",
        "免疫學",
        "臨床生理學",
        "微生物及免疫學實驗",
        "臨床血液學(含實驗)",
        "病理學",
        "臨床生化學(含實驗)",
        "臨床血清及免疫學",
        "生技學研究實驗(I)",
        "生技學專題研究",
        "臨床微生物學(含實驗、實習)",
        "臨床血清及免疫學實習",
        "臨床病毒學(含實驗、實習)",
        "臨床鏡檢學(含實驗實習)",
        "血庫學及實驗(含實習)",
        "臨床生化學實習",
        "臨床血液學實習",
        "臨床生理學實習",
        "病理學實習",
        "醫學分子檢驗學實習",
        "檢驗品質管制學",
        "生技學研究實驗(II)",
        "醫技學士專題研究",
        "臨床毒物學",
        "醫學分子檢驗學",
        "病理切片技術"
      ],
      "notes": "必修 93 學分（含校外實習 21 學分）。畢業前須完成一個系內學程。",
      "departments": [
        "醫學生物技術暨檢驗學系",
        "醫技系",
        "醫學生物技術"
      ],
      "admission": {
        "minYear": 112
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531"
    },
    {
      "id": "dept-mbls-elective",
      "label": "系選修（至少 8 學分）",
      "type": "credits",
      "requiredCredits": 8,
      "categories": [
        "系定選修",
        "系選修",
        "專業選修"
      ],
      "sameDepartment": true,
      "domainCourses": {
        "系選修": [
          "微積分",
          "普通物理學",
          "醫學名詞詮釋學",
          "生物技術研究導論",
          "普通物理學實驗",
          "基礎生物技術學",
          "醫學倫理學",
          "生物統計學",
          "遺傳學概論",
          "人工智慧之醫技應用",
          "醫療專業之國際協作",
          "探討健康照護的人文議題",
          "細胞生物學",
          "分子生物學",
          "不孕與人工輔助生殖技術",
          "解剖學(含實驗)",
          "生物技術實驗",
          "再生醫學與細胞治療",
          "再生醫學實驗",
          "組織工程與幹細胞生物學",
          "醫檢相關法規及應用",
          "人工輔助生殖技術實作",
          "人工生殖技術臨床見習",
          "精準與人工智慧醫檢學",
          "高通量定序與AI-協作生資分析實驗",
          "實驗室開發檢測:LDTs之學理與應用",
          "生物資訊學",
          "生物科技管理概論",
          "生物資料庫與系統生物學",
          "生技學獨立研究實驗(I)",
          "生技學獨立研究實驗(II)",
          "生技學獨立研究實驗(III)"
        ],
        "國際移動": [
          "海外學習(A)",
          "海外學習(B)",
          "海外學習(C)",
          "國際移動力增能(A)",
          "國際移動力增能(B)"
        ]
      },
      "notes": "選修 12 學分：系選修至少 8 學分，他系至多 4 學分。",
      "departments": [
        "醫學生物技術暨檢驗學系",
        "醫技系",
        "醫學生物技術"
      ],
      "admission": {
        "minYear": 112
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531"
    },
    {
      "id": "dept-pt-total",
      "label": "畢業總學分",
      "type": "total",
      "requiredCredits": 140,
      "replaces": [
        "total"
      ],
      "notes": "115 學年度入學必選修科目表；112–114 入學請以當年科目表覆核",
      "departments": [
        "物理治療學系",
        "物治系",
        "物理治療"
      ],
      "admission": {
        "minYear": 112
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531"
    },
    {
      "id": "dept-pt-required",
      "label": "系定必修",
      "type": "credits",
      "requiredCredits": 99,
      "categories": [
        "系定必修",
        "系必修",
        "專業必修"
      ],
      "includeCourseNamesExact": [
        "普通生物學(1)",
        "普通生物學實驗(1)",
        "普通物理學",
        "物理治療導論",
        "醫學倫理學",
        "微積分",
        "微積分(1)",
        "微積分(2)",
        "研究專題(1)",
        "解剖學",
        "解剖學實驗",
        "物理治療倫理與行政管理學",
        "肌動學",
        "生理學",
        "生理學實驗",
        "研究專題(2)",
        "物理因子治療學及實作(1)",
        "實地解剖學",
        "實地解剖學實驗",
        "運動治療基本技術學及實作",
        "運動生理學",
        "內科學",
        "骨科學",
        "神經科學",
        "復健醫學",
        "輔具學",
        "物理治療操作治療簡介及實作",
        "小兒科學",
        "外科學",
        "物理因子治療學及實作(2)",
        "小兒物理治療學及實作",
        "臨床實習(1)",
        "臨床實習(2)",
        "機能再教育及實作",
        "心肺物理治療學及實作",
        "骨科物理治療學及實作(1)",
        "骨科物理治療學及實作(2)",
        "神經物理治療學及實作(1)",
        "神經物理治療學及實作(2)",
        "臨床實習(3)",
        "臨床實習(4)",
        "臨床實習(5)",
        "物理治療專題討論"
      ],
      "notes": "必修 99 學分（含校外實習 24 學分）。",
      "departments": [
        "物理治療學系",
        "物治系",
        "物理治療"
      ],
      "admission": {
        "minYear": 112
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531"
    },
    {
      "id": "dept-pt-elective",
      "label": "系選修（至少 12 學分）",
      "type": "credits",
      "requiredCredits": 12,
      "categories": [
        "系定選修",
        "系選修",
        "專業選修"
      ],
      "sameDepartment": true,
      "domainCourses": {
        "系選修": [
          "普通化學",
          "普通化學實驗",
          "急救概論及運動防護",
          "老人生理變化與疾病",
          "兒童發展學",
          "初階醫用台語",
          "進階醫用台語",
          "科技輔具簡介與發想",
          "表面解剖",
          "普通生物學(2)",
          "普通生物學實驗(2)",
          "普通物理學實驗",
          "兒童科技輔具設計入門實作",
          "公共衛生學",
          "運動貼紮與實驗",
          "小兒物理治療評估工具學",
          "復健醫學統計應用",
          "運動保健學",
          "長期照護導論及跨專業合作",
          "神經解剖",
          "運動傷害防護學與實習",
          "替代性療法對老化的預防與保健",
          "研究專題(3)",
          "生物力學",
          "心肺生理學",
          "物理治療之臨床專業行為風範",
          "運動處方與健康",
          "研究專題(4)",
          "海外研習",
          "健康管理",
          "老人與長照物理治療學",
          "運動營養",
          "研究專題(5)",
          "進階小兒物理治療學",
          "高等兒童物理治療臨床探究",
          "臨床實習(6)",
          "高階復健科學臨床實習(2)"
        ]
      },
      "notes": "選修 16 學分：系選修至少 12 學分，他系至多 4 學分。",
      "departments": [
        "物理治療學系",
        "物治系",
        "物理治療"
      ],
      "admission": {
        "minYear": 112
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531"
    },
    {
      "id": "dept-ot-total",
      "label": "畢業總學分",
      "type": "total",
      "requiredCredits": 138,
      "replaces": [
        "total"
      ],
      "notes": "115 學年度入學必選修科目表；112–114 入學請以當年科目表覆核",
      "departments": [
        "職能治療學系",
        "職治系",
        "職能治療"
      ],
      "admission": {
        "minYear": 112
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531"
    },
    {
      "id": "dept-ot-required",
      "label": "系定必修",
      "type": "credits",
      "requiredCredits": 101,
      "categories": [
        "系定必修",
        "系必修",
        "專業必修"
      ],
      "includeCourseNamesExact": [
        "普通生物學",
        "普通生物學實驗",
        "職能治療導論",
        "普通心理學",
        "研究方法導論",
        "遊戲與休閒設計",
        "人類發展學",
        "解剖學",
        "解剖學實驗",
        "職能治療活動學",
        "職能治療活動學實習",
        "生物統計學",
        "生理學",
        "生理學實驗",
        "職能治療心理社會學",
        "團體動力學實習",
        "基礎生物力學",
        "臨床見習(1)",
        "兒童職能治療評估學實習",
        "醫學倫理",
        "肌動學與生物力學",
        "肌動學與生物力學實習",
        "實地解剖學",
        "實地解剖學實驗",
        "精神醫學",
        "職能治療理論與參考架構",
        "復健醫學",
        "內科學",
        "骨科學",
        "神經科學",
        "心肺職能治療",
        "老年醫學",
        "小兒科學",
        "動作控制與神經復健",
        "動作控制與神經復健實習",
        "生理疾病職能治療",
        "生理疾病職能治療實習",
        "兒童疾病職能治療",
        "兒童疾病職能治療實習",
        "感覺統合",
        "兒童心理疾病職能治療",
        "職業復健",
        "就業能力評估學實習",
        "骨科職能治療及副木學",
        "骨科職能治療及副木學實習",
        "日常生活功能訓練",
        "日常生活功能訓練實習",
        "科技輔具學",
        "臨床見習(2)",
        "職能治療管理學",
        "心理疾病職能治療",
        "心理疾病職能治療實習",
        "社區職能治療學",
        "社區職能治療學實習",
        "專題報告(1)",
        "生理職能治療臨床實習(1)",
        "生理職能治療臨床實習(2)",
        "兒童職能治療臨床實習(1)",
        "兒童職能治療臨床實習(2)",
        "心理職能治療臨床實習(1)",
        "心理職能治療臨床實習(2)",
        "職能治療專業綜論"
      ],
      "notes": "必修 101 學分（含校外臨床實習 30 學分）。",
      "departments": [
        "職能治療學系",
        "職治系",
        "職能治療"
      ],
      "admission": {
        "minYear": 112
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531"
    },
    {
      "id": "dept-ot-elective",
      "label": "系選修（至少 7 學分）",
      "type": "credits",
      "requiredCredits": 7,
      "categories": [
        "系定選修",
        "系選修",
        "專業選修"
      ],
      "sameDepartment": true,
      "domainCourses": {
        "專業選修": [
          "普通化學",
          "普通化學實驗",
          "普通物理學",
          "微積分",
          "精準健康多元跨領域實務",
          "初級運動保健",
          "設計思考",
          "普通物理學實驗",
          "公共衛生學",
          "專題研究(1)",
          "海外學習與交流",
          "專題研究(2)",
          "腦與行為",
          "專題研究(3)",
          "外科學",
          "專題研究(4)"
        ],
        "其他選修": [
          "職能治療次領域實習"
        ],
        "永續創新學院認列": [
          "高齡友善智慧宜居環境設計",
          "AIoT智慧物聯網跨域應用",
          "產產學企業見實習輔導",
          "產產學企業見實習",
          "數位科技創新與跨領域應用",
          "大數據應用於提升高齡介入方案的成效"
        ]
      },
      "notes": "選修 12 學分：系選修至少 7 學分，他系至多 5 學分；部分永續創新學院課程可認列系選修。",
      "departments": [
        "職能治療學系",
        "職治系",
        "職能治療"
      ],
      "admission": {
        "minYear": 112
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531"
    },
    {
      "id": "dept-tcm-total",
      "label": "畢業總學分",
      "type": "total",
      "requiredCredits": 297.5,
      "replaces": [
        "total"
      ],
      "notes": "115 學年度入學必選修科目表；112–114 入學請以當年科目表覆核",
      "departments": [
        "中醫學系(單主修)",
        "中醫系單修",
        "中醫系(單修)"
      ],
      "admission": {
        "minYear": 112
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531"
    },
    {
      "id": "dept-tcm-required",
      "label": "系定必修",
      "type": "credits",
      "requiredCredits": 266.5,
      "categories": [
        "系定必修",
        "系必修",
        "專業必修"
      ],
      "includeCourseNamesExact": [
        "生物學(1)",
        "生物學實驗",
        "醫用微積分",
        "有機化學",
        "有機化學實驗",
        "中醫基礎理論",
        "中國醫學史",
        "物理學(含實驗)",
        "中醫診斷學",
        "內經",
        "物理化學(含分析)",
        "物理化學實驗(含分析)",
        "初步見識醫院(一)",
        "難經",
        "醫學英文",
        "生物化學",
        "生物化學實驗",
        "問題導向式基礎醫學分組討論",
        "中醫方藥學(1)",
        "初步見識醫院(二)",
        "生物統計學",
        "微生物學",
        "免疫學",
        "微生物學及免疫學實驗",
        "公共衛生學：流行病學",
        "中醫方藥學(2)",
        "中醫藥劑學(含實驗)",
        "傷寒論",
        "生死學",
        "大體解剖學",
        "大體解剖學實驗",
        "胚胎及發育生物學",
        "組織學",
        "組織學實驗",
        "影像解剖學",
        "公共衛生學：環境醫學",
        "公共衛生學：預防醫學",
        "神經生物學",
        "生理學",
        "生理學實驗",
        "醫學遺傳學",
        "寄生蟲學",
        "寄生蟲學實驗",
        "經絡腧穴學",
        "中醫內科學(1)",
        "中醫病案學",
        "金匱要略",
        "中醫眼耳鼻喉科學",
        "病理學",
        "病理學實驗",
        "病態生理學",
        "藥理學",
        "藥理學實驗",
        "中醫內科學(2)",
        "針灸治療學",
        "中醫傷科學",
        "社區醫學",
        "醫療人文與臨床倫理",
        "醫療品質",
        "醫療法規",
        "中醫臨床技能",
        "實驗診斷學(含見習)",
        "臨床診斷學",
        "臨床診斷學實習",
        "臨床技巧與溝通(含實習)",
        "臨床醫學緒論",
        "心臟血管學",
        "呼吸學",
        "消化肝膽學",
        "風濕免疫及感染學",
        "內分泌學",
        "醫學研究與論文寫作(1)",
        "中醫外科學",
        "溫病學",
        "中醫兒科學",
        "中醫婦科學",
        "中醫家庭醫學科",
        "中西醫內科學",
        "腎臟及泌尿學",
        "血液及腫瘤學",
        "神經、精神及麻醉學",
        "臨床神經學",
        "精神醫學",
        "麻醉科學",
        "肌肉骨骼及復健學",
        "生殖、發育及成長學",
        "婦產科學",
        "小兒科學",
        "感官學",
        "眼科學",
        "耳鼻喉科學",
        "皮膚科學",
        "內科學實習",
        "外科學實習",
        "婦產科學實習",
        "小兒科學實習",
        "家庭醫學科實習",
        "皮膚科實習",
        "神經內科實習",
        "內科實習",
        "外科實習",
        "婦產科實習",
        "小兒科實習",
        "急診醫學科實習",
        "神經科實習",
        "精神科實習",
        "影像診療科實習",
        "臨床技能測驗(OSCE)",
        "眼科實習",
        "解剖病理科實習",
        "麻醉科實習",
        "檢驗醫學科實習",
        "耳鼻喉科學實習",
        "校外專題實習(1)",
        "校外專題實習(2)",
        "復健科實習",
        "核子醫學科實習",
        "放射腫瘤科實習",
        "老年醫學臨床實習",
        "中醫內科學實習(1)",
        "中醫內科學實習(2)",
        "針灸科學實習",
        "中醫傷科學實習",
        "中醫婦科學實習",
        "中醫兒科學實習"
      ],
      "notes": "必修 266.5 學分（含中醫實習 45、西醫實習 36 學分；六年級臨床實習另需於清單內選修 4 學分）。",
      "departments": [
        "中醫學系(單主修)",
        "中醫系單修",
        "中醫系(單修)"
      ],
      "admission": {
        "minYear": 112
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531"
    },
    {
      "id": "dept-tcm-elective",
      "label": "系選修（至少 2 學分）",
      "type": "credits",
      "requiredCredits": 2,
      "categories": [
        "系定選修",
        "系選修",
        "專業選修"
      ],
      "sameDepartment": true,
      "domainCourses": {
        "系選修": [
          "中醫藥基礎研究概論與實作",
          "中醫藥研究",
          "中醫診斷實習",
          "針灸治療學實習",
          "中醫英文",
          "行為科學",
          "中醫文化講座",
          "中醫藥膳與美容",
          "中藥絲路",
          "醫用台語",
          "中藥藥理學",
          "心電圖判讀",
          "實證醫學",
          "口腔內科暨診斷學(一)",
          "中醫台語",
          "急診醫學",
          "病歷寫作之原理及應用",
          "臨床推理",
          "口腔內科暨診斷學(二)"
        ]
      },
      "notes": "選修 6 學分：系選修至少 2 學分，他系至多 4 學分（須於醫學系「醫學人文選修課程(一)(二)」至少修一門 2 學分）。",
      "departments": [
        "中醫學系(單主修)",
        "中醫系單修",
        "中醫系(單修)"
      ],
      "admission": {
        "minYear": 112
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531"
    },
    {
      "id": "dept-tcm2-total",
      "label": "畢業總學分",
      "type": "total",
      "requiredCredits": 314,
      "replaces": [
        "total"
      ],
      "notes": "115 學年度入學必選修科目表；112–114 入學請以當年科目表覆核",
      "departments": [
        "中醫學系(雙主修)",
        "中醫系雙主修",
        "中醫系(雙主修)"
      ],
      "admission": {
        "minYear": 112
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531"
    },
    {
      "id": "dept-tcm2-required",
      "label": "系定必修",
      "type": "credits",
      "requiredCredits": 283,
      "categories": [
        "系定必修",
        "系必修",
        "專業必修"
      ],
      "includeCourseNamesExact": [
        "生物學(1)",
        "生物學實驗",
        "醫用微積分",
        "有機化學",
        "有機化學實驗",
        "中醫基礎理論",
        "中國醫學史",
        "物理學(含實驗)",
        "中醫診斷學",
        "內經",
        "物理化學(含分析)",
        "物理化學實驗(含分析)",
        "初步見識醫院(一)",
        "難經",
        "醫學英文",
        "生物化學",
        "生物化學實驗",
        "問題導向式基礎醫學分組討論",
        "中醫方藥學(1)",
        "初步見識醫院(二)",
        "生物統計學",
        "微生物學",
        "免疫學",
        "微生物學及免疫學實驗",
        "公共衛生學：流行病學",
        "中醫方藥學(2)",
        "中醫藥劑學(含實驗)",
        "傷寒論",
        "生死學",
        "大體解剖學",
        "大體解剖學實驗",
        "胚胎及發育生物學",
        "組織學",
        "組織學實驗",
        "影像解剖學",
        "公共衛生學：環境醫學",
        "公共衛生學：預防醫學",
        "神經生物學",
        "生理學",
        "生理學實驗",
        "醫學遺傳學",
        "寄生蟲學",
        "寄生蟲學實驗",
        "經絡腧穴學",
        "中醫內科學(1)",
        "中醫病案學",
        "金匱要略",
        "中醫眼耳鼻喉科學",
        "病理學",
        "病理學實驗",
        "病態生理學",
        "藥理學",
        "藥理學實驗",
        "中醫內科學(2)",
        "針灸治療學",
        "中醫傷科學",
        "社區醫學",
        "醫療人文與臨床倫理",
        "醫療品質",
        "醫療法規",
        "中醫臨床技能",
        "實驗診斷學(含見習)",
        "臨床診斷學",
        "臨床診斷學實習",
        "臨床技巧與溝通(含實習)",
        "臨床醫學緒論",
        "心臟血管學",
        "呼吸學",
        "消化肝膽學",
        "風濕免疫及感染學",
        "內分泌學",
        "醫學研究與論文寫作(1)",
        "中醫外科學",
        "溫病學",
        "醫學研究導論",
        "營養學",
        "法醫學",
        "醫學研究與論文寫作(2)",
        "中醫兒科學",
        "中醫婦科學",
        "中醫家庭醫學科",
        "中西醫內科學",
        "腎臟及泌尿學",
        "血液及腫瘤學",
        "神經、精神及麻醉學",
        "臨床神經學",
        "精神醫學",
        "麻醉科學",
        "肌肉骨骼及復健學",
        "生殖、發育及成長學",
        "婦產科學",
        "小兒科學",
        "感官學",
        "眼科學",
        "耳鼻喉科學",
        "皮膚科學",
        "內科學實習",
        "外科學實習",
        "婦產科學實習",
        "小兒科學實習",
        "家庭醫學科實習",
        "皮膚科實習",
        "神經內科實習",
        "內科實習",
        "外科實習",
        "婦產科實習",
        "小兒科實習",
        "急診醫學科實習",
        "神經科實習",
        "精神科實習",
        "影像診療科實習",
        "臨床技能測驗(OSCE)",
        "眼科實習",
        "解剖病理科實習",
        "麻醉科實習",
        "檢驗醫學科實習",
        "耳鼻喉科學實習",
        "校外專題實習(1)",
        "校外專題實習(2)",
        "復健科實習",
        "核子醫學科實習",
        "放射腫瘤科實習",
        "老年醫學臨床實習",
        "中醫內科學實習(1)",
        "中醫內科學實習(2)",
        "針灸科學實習",
        "中醫傷科學實習",
        "中醫婦科學實習",
        "中醫兒科學實習"
      ],
      "notes": "必修 283 學分（含中醫實習 45、西醫實習 48 學分；六年級臨床實習另需於清單內選修 16 學分）。",
      "departments": [
        "中醫學系(雙主修)",
        "中醫系雙主修",
        "中醫系(雙主修)"
      ],
      "admission": {
        "minYear": 112
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531"
    },
    {
      "id": "dept-tcm2-elective",
      "label": "系選修（至少 2 學分）",
      "type": "credits",
      "requiredCredits": 2,
      "categories": [
        "系定選修",
        "系選修",
        "專業選修"
      ],
      "sameDepartment": true,
      "domainCourses": {
        "系選修": [
          "中醫藥基礎研究概論與實作",
          "中醫藥研究",
          "中醫診斷實習",
          "針灸治療學實習",
          "行為科學",
          "中醫文化講座",
          "中醫藥膳與美容",
          "中藥絲路",
          "醫用台語",
          "中藥藥理學",
          "心電圖判讀",
          "實證醫學",
          "口腔內科暨診斷學(一)",
          "中醫台語",
          "急診醫學",
          "病歷寫作之原理及應用",
          "臨床推理",
          "口腔內科暨診斷學(二)"
        ]
      },
      "notes": "選修 6 學分：系選修至少 2 學分，他系至多 4 學分（須於醫學系「醫學人文選修課程(一)(二)」至少修一門 2 學分）。",
      "departments": [
        "中醫學系(雙主修)",
        "中醫系雙主修",
        "中醫系(雙主修)"
      ],
      "admission": {
        "minYear": 112
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531"
    },
    {
      "id": "dept-rt-total",
      "label": "畢業總學分",
      "type": "total",
      "requiredCredits": 130,
      "replaces": [
        "total"
      ],
      "notes": "115 學年度入學必選修科目表；112–114 入學請以當年科目表覆核",
      "departments": [
        "呼吸治療學系",
        "呼治系",
        "呼吸治療"
      ],
      "admission": {
        "minYear": 112
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531"
    },
    {
      "id": "dept-rt-required",
      "label": "系定必修",
      "type": "credits",
      "requiredCredits": 88,
      "categories": [
        "系定必修",
        "系必修",
        "專業必修"
      ],
      "includeCourseNamesExact": [
        "普通生物學(1)",
        "普通生物學實驗(1)",
        "呼吸照護導論",
        "普通生物學(2)",
        "普通生物學實驗(2)",
        "解剖學",
        "解剖學實驗",
        "普通物理學",
        "普通物理學實驗",
        "醫學倫理",
        "基本照護技巧",
        "生理學",
        "生理學實驗",
        "基本呼吸照護及器材學(一)",
        "基本呼吸照護及器材學實驗(一)",
        "微生物免疫學",
        "微生物免疫學實驗",
        "病理生理學",
        "藥理學",
        "身體檢查與評估",
        "基本呼吸照護及器材學(二)",
        "基本呼吸照護及器材學實驗(二)",
        "生物統計",
        "心肺疾病學",
        "呼吸器生理及臨床運用",
        "呼吸器生理及臨床運用實驗",
        "基本呼吸照護實習",
        "肺影像攝影學",
        "研究導論",
        "呼吸照護專題研討(1)",
        "臨床心肺檢驗監測學",
        "臨床心肺檢驗監測學實驗",
        "重症呼吸照護學",
        "重症呼吸照護學實習",
        "呼吸照護藥理學",
        "長期呼吸照護學",
        "長期呼吸照護學實習",
        "呼吸照護專題研討(2)",
        "小兒呼吸照護學",
        "小兒呼吸照護學實習",
        "呼吸照護專題實作(1)",
        "綜合臨床實習",
        "呼吸照護專題實作(2)"
      ],
      "notes": "必修 88 學分（含臨床實習 18 學分）。",
      "departments": [
        "呼吸治療學系",
        "呼治系",
        "呼吸治療"
      ],
      "admission": {
        "minYear": 112
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531"
    },
    {
      "id": "dept-rt-elective",
      "label": "系選修（至少 13 學分）",
      "type": "credits",
      "requiredCredits": 13,
      "categories": [
        "系定選修",
        "系選修",
        "專業選修"
      ],
      "sameDepartment": true,
      "domainCourses": {
        "系選修": [
          "科學、醫療技術與社會",
          "普通心理學",
          "老人生理變化與疾病",
          "生物化學",
          "普通化學",
          "普通化學實驗",
          "微積分",
          "初階醫用台語",
          "進階醫用台語",
          "流行疾病學導論",
          "健康保險制度",
          "公共衛生學",
          "老年社會學",
          "藥理學實驗",
          "睡眠醫學",
          "疾病營養學",
          "公共衛生學-預防醫學",
          "公共衛生學-環境醫學",
          "文獻研讀",
          "機械通氣導論",
          "胸腔醫學特論",
          "高齡健康照護與福利政策",
          "SPSS軟體應用",
          "海外實習",
          "產業見習"
        ]
      },
      "notes": "選修 17 學分：系選修至少 13 學分，他系至多 4 學分；生物化學至多承認 4 學分。",
      "departments": [
        "呼吸治療學系",
        "呼治系",
        "呼吸治療"
      ],
      "admission": {
        "minYear": 112
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531"
    },
    {
      "id": "dept-bms-total",
      "label": "畢業總學分",
      "type": "total",
      "requiredCredits": 128,
      "replaces": [
        "total"
      ],
      "notes": "115 學年度入學必選修科目表；112–114 入學請以當年科目表覆核",
      "departments": [
        "生物醫學系",
        "生醫系"
      ],
      "admission": {
        "minYear": 112
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531"
    },
    {
      "id": "dept-bms-required",
      "label": "系定必修",
      "type": "credits",
      "requiredCredits": 56,
      "categories": [
        "系定必修",
        "系必修",
        "專業必修"
      ],
      "includeCourseNamesExact": [
        "普通生物學(1)",
        "普通生物學(2)",
        "普通生物學實驗(1)",
        "普通生物學實驗(2)",
        "普通物理學",
        "普通化學",
        "普通化學實驗",
        "有機化學",
        "有機化學實驗",
        "生物人的程式設計入門",
        "生物數學(1)",
        "生物統計學導論",
        "生物化學",
        "生物化學實驗",
        "分子生物學",
        "分子生物學實驗",
        "細胞生物學",
        "生理學",
        "分析化學",
        "專題討論(1)",
        "專題討論(2)",
        "專題研究(1)",
        "專題研究(2)",
        "遺傳學",
        "生物免疫學",
        "微生物學",
        "體學概論"
      ],
      "notes": "115 學年度入學必選修科目表；112–114 入學請以當年科目表覆核",
      "departments": [
        "生物醫學系",
        "生醫系"
      ],
      "admission": {
        "minYear": 112
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531"
    },
    {
      "id": "dept-bms-elective",
      "label": "系選修（至少 43 學分）",
      "type": "credits",
      "requiredCredits": 43,
      "categories": [
        "系定選修",
        "系選修",
        "專業選修"
      ],
      "sameDepartment": true,
      "domainCourses": {
        "臨床試驗專業學程": [
          "生物統計資料分析與軟體應用",
          "人體疾病概論",
          "藥理學概論",
          "臨床試驗文獻討論(1)",
          "臨床試驗藥物動力與藥效學",
          "臨床試驗文獻討論(2)",
          "臨床試驗數據科學",
          "臨床試驗專業英文",
          "流行病學理論",
          "臨床試驗原理與方法",
          "臨床試驗人才培育"
        ],
        "生技產業專業學程": [
          "基因工程與原理",
          "高等生物化學",
          "生物科技管理概論",
          "研究實作(1)",
          "研究實作(2)",
          "生物統計資料分析與軟體應用",
          "生命科學技術實習(1)",
          "生命科學技術實習(2)",
          "生命科學技術實習(3)",
          "生技產業導論",
          "藥理學概論",
          "生物科技產業專業英文",
          "生物醫學新創事業策略實務",
          "幹細胞學",
          "組織工程與再生醫學之應用",
          "生技產業專題討論(1)",
          "生技產業專題討論(2)",
          "高等微生物學",
          "企業實習",
          "生物光學感測",
          "分離科學"
        ],
        "生醫研究專業學程": [
          "高等生物化學",
          "研究實作(1)",
          "研究實作(2)",
          "神經科學導論",
          "基因工程與原理",
          "胚胎學",
          "科學寫作",
          "心血管生理學",
          "細胞與突觸神經生理學",
          "英文科學寫作與報告",
          "代謝體學",
          "蛋白質體學",
          "發育生物學概論",
          "藥理學概論",
          "生物演化",
          "分子病毒學概論",
          "生命科學研究導論",
          "量化大數據分析與繪圖",
          "生物資訊學",
          "專題討論(3)",
          "專題討論(4)",
          "學士論文(1)",
          "學士論文(2)",
          "腫瘤生物學及癌症治療",
          "表觀遺傳學",
          "高等微生物學",
          "細胞分化的生物模式"
        ],
        "全英生資專業學程": [
          "生物資料庫概論",
          "生物資訊學",
          "專題討論(3)-生資組",
          "專題討論(4)-生資組",
          "學士論文(1)-英文班",
          "學士論文(2)-英文班",
          "體學特論"
        ],
        "其他選修": [
          "生物科普選讀",
          "台灣本土生物多樣性",
          "生物數學(2)",
          "科學的人文社會觀",
          "研究導覽(1)",
          "研究導覽(2)",
          "生醫光電概論",
          "醫學科普導論",
          "動物行為",
          "代謝體學實驗",
          "網頁程式設計與應用",
          "實驗生物學",
          "免疫與疾病",
          "生理心理學",
          "生醫實驗助教培育實務",
          "分子遺傳學和基因組工程",
          "生命科學技術實習(4)",
          "分子醫學",
          "分子細胞生物學特論",
          "老化與健康老化",
          "生物資料庫與系統生物學"
        ]
      },
      "notes": "選修 47 學分：系選修至少 43 學分，他系至多 4 學分；畢業前須完成至少一個系專業學程。",
      "departments": [
        "生物醫學系",
        "生醫系"
      ],
      "admission": {
        "minYear": 112
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531"
    },
    {
      "id": "dept-mirs-total",
      "label": "畢業總學分",
      "type": "total",
      "requiredCredits": 129,
      "replaces": [
        "total"
      ],
      "notes": "115 學年度入學必選修科目表；112–114 入學請以當年科目表覆核",
      "departments": [
        "醫學影像暨放射科學系",
        "醫放系",
        "醫學影像暨放射"
      ],
      "admission": {
        "minYear": 112
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531"
    },
    {
      "id": "dept-mirs-required",
      "label": "系定必修",
      "type": "credits",
      "requiredCredits": 98,
      "categories": [
        "系定必修",
        "系必修",
        "專業必修"
      ],
      "includeCourseNamesExact": [
        "普通生物學(1)",
        "普通生物學(2)",
        "普通化學(1)",
        "普通化學(2)",
        "普通物理學(1)",
        "普通物理學(2)",
        "微積分(1)",
        "微積分(2)",
        "醫學影像暨放射科學概論",
        "電腦程式設計及實習",
        "放射物理(1)",
        "放射物理(2)",
        "輻射生物",
        "輻射度量",
        "應用數學(1)",
        "研究導覽",
        "解剖學(含實驗)",
        "生理學",
        "輻射安全學",
        "放射診斷器材學",
        "校外實習",
        "放射診斷原理與技術學(1)",
        "放射診斷原理與技術學(2)",
        "放射治療原理與技術學(1)",
        "放射治療原理與技術學(2)",
        "核子醫學原理與技術學(1)",
        "核子醫學原理與技術學(2)",
        "影像解剖學",
        "超音波學",
        "核子醫學器材學",
        "磁振學",
        "病理學",
        "醫學倫理",
        "放射藥物學",
        "牙科X光診斷技術學實習",
        "骨質密度測定及紅外線掃瞄實習",
        "一般及特殊造影技術實習",
        "核子醫學技術實習",
        "放射治療技術(器材)實習",
        "模具製作與模擬攝影技術實習",
        "醫學物理學實習",
        "超音波技術實習",
        "電腦斷層技術實習",
        "磁振造影技術實習",
        "血管造影技術實習",
        "書報討論"
      ],
      "notes": "必修 98 學分（含校外實習 18 學分）。",
      "departments": [
        "醫學影像暨放射科學系",
        "醫放系",
        "醫學影像暨放射"
      ],
      "admission": {
        "minYear": 112
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531"
    },
    {
      "id": "dept-mirs-elective",
      "label": "系選修（至少 2 學分）",
      "type": "credits",
      "requiredCredits": 2,
      "categories": [
        "系定選修",
        "系選修",
        "專業選修"
      ],
      "sameDepartment": true,
      "domainCourses": {
        "專業選修": [
          "醫學名詞詮釋學",
          "生物統計學",
          "公共衛生學",
          "放射化學",
          "有機化學",
          "醫療專業之團隊協作",
          "應用電子學",
          "生醫訊號與系統",
          "應用數學(2)",
          "應用數學(3)",
          "專題研究(1)",
          "專題研究(2)",
          "專題研究(3)",
          "專題研究(4)",
          "電磁學",
          "醫事放射品質保證",
          "輻射劑量學",
          "熱物理學",
          "超音波學實驗",
          "核儀電子學",
          "醫學影像處理",
          "近代物理",
          "海外研習",
          "質子治療",
          "放射技術特論"
        ],
        "外系承認": [
          "細胞生物學",
          "生物化學",
          "分子生物學",
          "藥理學概論"
        ]
      },
      "notes": "選修 6 學分：系選修至少 2 學分，他系至多 4 學分；細胞生物學、生物化學、分子生物學、藥理學概論亦承認為系選修。",
      "departments": [
        "醫學影像暨放射科學系",
        "醫放系",
        "醫學影像暨放射"
      ],
      "admission": {
        "minYear": 112
      },
      "source": "https://www.cgu.edu.tw/freshman/Contents?nodeId=19531"
    }
  ],
  "departments": [
    {
      "id": "ee",
      "name": "電機工程學系",
      "aliases": [
        "電機系",
        "電機工程"
      ]
    },
    {
      "id": "elec",
      "name": "電子工程學系",
      "aliases": [
        "電子系",
        "電子工程"
      ]
    },
    {
      "id": "ai",
      "name": "人工智慧學系",
      "aliases": [
        "人工智慧系",
        "人工智慧學系"
      ]
    },
    {
      "id": "cs",
      "name": "資訊工程學系",
      "aliases": [
        "資工系",
        "資訊工程"
      ]
    },
    {
      "id": "im",
      "name": "資訊管理學系",
      "aliases": [
        "資管系",
        "資訊管理"
      ]
    },
    {
      "id": "ibm",
      "name": "工商管理學系",
      "aliases": [
        "工管系",
        "工商管理"
      ]
    },
    {
      "id": "dft",
      "name": "數位金融科技學系",
      "aliases": [
        "數金系",
        "數位金融科技"
      ]
    },
    {
      "id": "hcm",
      "name": "醫務管理學系",
      "aliases": [
        "醫管系",
        "醫務管理"
      ]
    },
    {
      "id": "id",
      "name": "工業設計學系",
      "aliases": [
        "工設系",
        "工業設計"
      ]
    },
    {
      "id": "me",
      "name": "機械工程學系",
      "aliases": [
        "機械系",
        "機械工程"
      ]
    },
    {
      "id": "cme",
      "name": "化工與材料工程學系",
      "aliases": [
        "化材系",
        "化工與材料工程"
      ]
    },
    {
      "id": "bme",
      "name": "生物醫學工程學系",
      "aliases": [
        "醫工系",
        "生物醫學工程"
      ]
    },
    {
      "id": "med",
      "name": "醫學系",
      "aliases": [
        "醫學系"
      ]
    },
    {
      "id": "ms",
      "name": "醫學科學學士學位學程",
      "aliases": [
        "醫學科學"
      ]
    },
    {
      "id": "nur",
      "name": "護理學系",
      "aliases": [
        "護理系"
      ]
    },
    {
      "id": "pbn",
      "name": "學士後護理學系",
      "aliases": [
        "學士後護理"
      ]
    },
    {
      "id": "mbls",
      "name": "醫學生物技術暨檢驗學系",
      "aliases": [
        "醫技系",
        "醫學生物技術"
      ]
    },
    {
      "id": "pt",
      "name": "物理治療學系",
      "aliases": [
        "物治系",
        "物理治療"
      ]
    },
    {
      "id": "ot",
      "name": "職能治療學系",
      "aliases": [
        "職治系",
        "職能治療"
      ]
    },
    {
      "id": "tcm",
      "name": "中醫學系(單主修)",
      "aliases": [
        "中醫系單修",
        "中醫系(單修)"
      ]
    },
    {
      "id": "tcm2",
      "name": "中醫學系(雙主修)",
      "aliases": [
        "中醫系雙主修",
        "中醫系(雙主修)"
      ]
    },
    {
      "id": "rt",
      "name": "呼吸治療學系",
      "aliases": [
        "呼治系",
        "呼吸治療"
      ]
    },
    {
      "id": "bms",
      "name": "生物醫學系",
      "aliases": [
        "生醫系"
      ]
    },
    {
      "id": "mirs",
      "name": "醫學影像暨放射科學系",
      "aliases": [
        "醫放系",
        "醫學影像暨放射"
      ]
    }
  ]
}
;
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

