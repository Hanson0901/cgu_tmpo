const assert = require('assert');
const calculator = require('./graduation-calculator.js');
const rules = require('../data/graduation-rules.json').rules;
assert.strictEqual(calculator.selectRules({ rules }, '資訊工程學系', '112-1').length, rules.length);

const report = calculator.calculate({
  department: '資訊工程學系',
  admissionTerm: '112-1',
  rules,
  courses: [
    { id: 'os', name: '作業系統實務', credits: 3, category: '系定選修', grade: 80 },
    { id: 'db', name: '資料庫系統設計', credits: 3, category: '系定選修', grade: 80 },
    { id: 'poem', name: '現代詩', credits: 2, category: '校定選修', grade: '通過' },
    { id: 'ai', name: '人工智慧概論', credits: 2, category: '校定選修', grade: '進行中' }
  ]
});

assert.strictEqual(report.total.countedCredits, 8);
assert.strictEqual(report.total.missingCredits, 120);
assert.deepStrictEqual(
  report.requirements.find((item) => item.id === 'department-elective').qualifyingDomains,
  []
);
const multi = report.requirements.find((item) => item.id === 'general-multi');
assert.strictEqual(multi.passedCredits, 2);
assert.strictEqual(multi.inProgressCredits, 2);
assert.deepStrictEqual(multi.qualifyingDomains, ['人文藝術']);
assert.strictEqual(multi.status, 'inProgress');
const excludedForEngineering = calculator.calculate({
  department: '資訊工程學系',
  admissionTerm: '112-1',
  rules,
  courses: [{ name: 'Python程式語言', credits: 2, category: '校定選修', grade: 80 }]
}).requirements.find((item) => item.id === 'general-multi');
assert.strictEqual(excludedForEngineering.countedCredits, 0);
const allowedForMedicine = calculator.calculate({
  department: '醫學系',
  admissionTerm: '112-1',
  rules,
  courses: [{ name: 'Python程式語言', credits: 2, category: '校定選修', grade: 80 }]
}).requirements.find((item) => item.id === 'general-multi');
assert.strictEqual(allowedForMedicine.countedCredits, 2);
assert.deepStrictEqual(allowedForMedicine.qualifyingDomains, ['運算思維']);
// Grade-history rows may omit CLASSIFICATIONCATNAME. Explicitly mapped
// general-education courses remain countable, while unrelated blank-category
// rows must not leak into the multi-elective requirement.
const blankCategory = calculator.calculate({
  rules,
  department: '醫學系',
  admissionTerm: '112-1',
  courses: [
    { name: '中文寫作', credits: 2, grade: 80 },
    { name: '非通識課程', credits: 9, grade: 80 }
  ]
});
const blankMulti = blankCategory.requirements.find((item) => item.id === 'general-multi');
assert.strictEqual(blankMulti.passedCredits, 2);
assert.deepStrictEqual(blankMulti.qualifyingDomains, ['人文藝術']);
const blankCore = blankCategory.requirements.find((item) => item.id === 'university-core');
assert.strictEqual(blankCore.passedCredits, 0);
// A core course belongs to the 12-credit core requirement and must not also
// be counted as a multi-elective course merely because its name shares a
// prefix with a multi-elective name.
const coreAndMulti = calculator.calculate({
  rules,
  department: '醫學系',
  admissionTerm: '112-1',
  courses: [
    { name: '文學中的現代軌跡', credits: 3, grade: 80 },
    { name: '現代詩', credits: 2, category: '校定選修', grade: 80 }
  ]
});
assert.strictEqual(coreAndMulti.requirements.find((item) => item.id === 'university-core').passedCredits, 3);
assert.strictEqual(coreAndMulti.requirements.find((item) => item.id === 'general-multi').passedCredits, 2);
const newlyListedMulti = calculator.calculate({
  rules,
  department: '醫學系',
  admissionTerm: '112-1',
  courses: [
    { name: '服務學習與營隊活動導論(七)-簡報實戰技巧', credits: 1, grade: 80 },
    { name: '環境、社會、治理－台塑企業的實踐', credits: 1, grade: 80 }
  ]
}).requirements.find((item) => item.id === 'general-multi');
assert.strictEqual(newlyListedMulti.passedCredits, 2);
assert.deepStrictEqual(newlyListedMulti.qualifyingDomains, ['跨域學習與實踐']);
assert.strictEqual(calculator.normalizeCourse({ name: '抵免通識', credits: 2, grade: '抵免' }).status, 'passed');
const unknownDomain = calculator.calculate({
  rules,
  department: '醫學系',
  admissionTerm: '112-1',
  courses: [{ name: '校定選修未分類課', credits: 2, category: '校定選修', domain: '不存在的領域', grade: 80 }]
}).requirements.find((item) => item.id === 'general-multi');
assert.deepStrictEqual(unknownDomain.qualifyingDomains, []);
assert.strictEqual(calculator.normalizeCourse({ name: '尚未評分', credits: '3學分' }).status, 'inProgress');
assert.strictEqual(calculator.normalizeCourse({ 課程名稱: 'CSV 通過', 學分數: '2', 是否通過: 'True' }).status, 'passed');
assert.strictEqual(calculator.normalizeCourse({ 課程名稱: 'CSV 不及格', 學分數: '2', 是否通過: 'False', 成績: 0 }).status, 'failed');
const apiCourse = calculator.normalizeCourse({ CCOURSENAME: 'API 課程', SECTIONID: 'S1', CREDIT: '3', CLASSIFICATIONCATNAME: '系定必修', SCORE: '85', ACADMICYEAR: '114', ACADMICTERM: '1' });
assert.deepStrictEqual({ name: apiCourse.name, id: apiCourse.id, credits: apiCourse.credits, category: apiCourse.category, term: apiCourse.term, status: apiCourse.status }, { name: 'API 課程', id: 'S1', credits: 3, category: '系定必修', term: '114-1', status: 'passed' });
const retake = calculator.calculate({
  rules: [{ id: 'retake', label: 'retake', type: 'credits', requiredCredits: 3 }],
  courses: [
    { id: 'old', name: '資料結構', credits: 3, category: '系定必修', grade: 'F' },
    { id: 'new', name: '資料結構', credits: 3, category: '系定必修', grade: 75 }
  ]
});
assert.strictEqual(retake.requirements[0].passedCredits, 3);
const snake = calculator.calculate({ rules: [{ id: 'snake', kind: 'credits', required_credits: 2, category: '系定必修' }], courses: [{ name: 'snake', category: '系定必修', credits: 2, grade: 80 }] });
assert.strictEqual(snake.requirements[0].complete, true);
assert.strictEqual(
  calculator.matchAdmission({ admission: { terms: ['112-1'] } }, '112-2'),
  false
);
const official = calculator.normalizeCourse({
  SECTIONID: 'A1001', CCOURSENAME: '官方課程', CREDITS: 3,
  CLASSIFICATIONCATNAME: '系定選修', ACADMICYEAR: 114, ACADMICTERM: '2', SCORE: 85
});
assert.deepStrictEqual(
  { id: official.id, name: official.name, credits: official.credits, category: official.category, term: official.term, status: official.status },
  { id: 'A1001', name: '官方課程', credits: 3, category: '系定選修', term: '114-2', status: 'passed' }
);
const requiredWithoutCategory = calculator.calculate({
  department: '資訊工程學系',
  admissionTerm: '112-1',
  rules,
  courses: [
    { name: '計算機概論(1)', credits: 3, grade: 80 },
    { name: '離散數學', credits: 3, grade: 80 },
    { name: '作業系統實務', credits: 3, grade: 80 }
  ]
});
assert.strictEqual(requiredWithoutCategory.requirements.find((item) => item.id === 'department-required').passedCredits, 6);
assert.strictEqual(requiredWithoutCategory.total.countedCredits, 9);
const validUnion = calculator.calculate({
  department: '醫學系',
  admissionTerm: '112-1',
  rules: [
    { id: 'total', type: 'total', requiredCredits: 5, departments: ['*'] },
    { id: 'a', type: 'credits', requiredCredits: 3, categories: ['系定必修'], departments: ['*'] },
    { id: 'b', type: 'credits', requiredCredits: 3, categories: ['系定必修'], departments: ['*'] }
  ],
  courses: [{ name: '同一門課', credits: 3, category: '系定必修', grade: 80 }]
});
assert.strictEqual(validUnion.total.countedCredits, 3);
const unknownConfigured = calculator.calculate({
  department: '醫學系',
  admissionTerm: '112-1',
  rules,
  courses: [{ name: '無法對應的課程', credits: 9, grade: 80 }]
});
assert.strictEqual(unknownConfigured.total.countedCredits, 0);

// Catalog classification alone is not enough for program requirements:
// these courses are classified as department courses by the catalog, but are
// opened by another department and belong in the outside-department bucket.
const crossDepartment = calculator.calculate({
  department: '資訊工程學系',
  admissionTerm: '112-1',
  rules,
  courses: [
    { name: '電子工程概論', credits: 1, category: '系定必修', department: '電子系', grade: 80 },
    { name: '行動應用程式開發', credits: 3, category: '系定選修', department: '人工智慧學系', grade: 80 },
    { name: '多媒體資訊概論', credits: 3, category: '系定選修', department: '資工系', grade: 80 }
  ]
});
assert.strictEqual(crossDepartment.requirements.find((item) => item.id === 'department-required').passedCredits, 0);
assert.strictEqual(crossDepartment.requirements.find((item) => item.id === 'department-elective').passedCredits, 3);
assert.strictEqual(crossDepartment.requirements.find((item) => item.id === 'department-other-elective').passedCredits, 4);
console.log('graduation calculator tests passed');
