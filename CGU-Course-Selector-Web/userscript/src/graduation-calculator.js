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
