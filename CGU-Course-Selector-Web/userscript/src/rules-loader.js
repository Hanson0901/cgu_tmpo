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
