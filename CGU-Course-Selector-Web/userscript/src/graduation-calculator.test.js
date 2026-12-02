const assert = require('assert');
const calculator = require('./graduation-calculator.js');
const rules = require('../data/graduation-rules.json').rules;
const ids = (department, term) => calculator.selectRules({ rules }, department, term).map((rule) => rule.id);
assert.strictEqual(ids('資訊工程學系', '112-1').length, 7);
// 115 入學資工系改用 dept-cs-*，並以系總學分取代通用 total。
assert.deepStrictEqual(ids('資訊工程學系', '115').filter((id) => id.startsWith('dept-') || id === 'total' || id.startsWith('department-')),
  ['dept-cs-total', 'dept-cs-required', 'dept-cs-elective']);
// 「醫學系」不可因子字串套到「生物醫學系」。
assert.ok(ids('生物醫學系', '115').every((id) => !id.startsWith('dept-med-')));
// 學士後護理不修通識，通識規則被取代。
assert.deepStrictEqual(ids('學士後護理學系', '115'), ['dept-pbn-total', 'dept-pbn-required', 'dept-pbn-elective']);
const elecReport = calculator.calculate({
  department: '電子工程學系', admissionTerm: '115', rules,
  courses: [
    { name: '英文口說與報告(1)', credits: 9, category: '系選修', grade: 90 },
    { name: '光學', credits: 9, category: '系選修', grade: 90 }
  ]
});
assert.deepStrictEqual(elecReport.requirements.find((item) => item.id === 'dept-elec-elective').qualifyingDomains, ['綠能照明領域']);
assert.strictEqual(elecReport.total.requiredCredits, 129);

// 資工系：Unix程式設計 同屬三領域，平行程式設計 同屬兩領域。自動分配要讓兩個領域各達 12 學分。
const csCourses = [
  { name: 'Unix程式設計', credits: 3, grade: 90 },
  { name: '平行程式設計', credits: 3, grade: 90 },
  { name: '編譯器設計', credits: 3, grade: 90 },
  { name: '作業系統實務', credits: 3, grade: 90 },
  { name: '物件導向軟體設計', credits: 3, grade: 90 },
  { name: '網頁程式設計', credits: 3, grade: 90 },
  { name: '網路應用軟體設計', credits: 3, grade: 90 },
  { name: '資料庫系統設計', credits: 3, grade: 90 }
];
const csElective = (choices) => calculator.calculate({
  department: '資訊工程學系', admissionTerm: '115', courses: csCourses,
  rules: rules.map((rule) => rule.id === 'dept-cs-elective' ? Object.assign({}, rule, { domainChoices: choices }) : rule)
}).requirements.find((item) => item.id === 'dept-cs-elective');
assert.deepStrictEqual(csElective().qualifyingDomains.sort(), ['計算機網路技術', '資訊系統設計'].sort());
assert.strictEqual(csElective().assignments.find((a) => a.course.name === 'Unix程式設計').candidates.length, 3);
// 使用者把 Unix 指定到人工智慧後，網路領域只剩 9 學分。
const pinned = csElective({ unix程式設計: '人工智慧' });
assert.strictEqual(pinned.assignments.find((a) => a.course.name === 'Unix程式設計').domain, '人工智慧');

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
assert.strictEqual(calculator.normalizeCourse({ 課程名稱: '預選成功', 學分數: '2', 結果: '成功' }).status, 'passed');
assert.strictEqual(calculator.normalizeCourse({ 課程名稱: '預選失敗', 學分數: '2', 分發結果: '衝堂' }).status, 'failed');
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

// 榮譽學程（112 入學）：未勾選不套用；同名的英文專修學習依開課序號分開計算；不併入畢業總學分。
assert.ok(ids('資訊工程學系', '112').every((id) => !id.startsWith('honors-')));
const honorsReport = (term) => calculator.calculate({
  department: '資訊工程學系', admissionTerm: term, rules, programs: ['honors'],
  courses: [
    { id: 'c1', name: '批判性思考：品德與幸福', credits: 3, grade: 90 },
    { id: 'e1', name: '英文專修學習', credits: 1, grade: 90 },
    { id: 'e2', name: '英文專修學習', credits: 1, grade: 90 },
    { id: 'a1', name: '大腦與認知科學', credits: 3, grade: 90 }
  ]
});
const honors = honorsReport('112');
const card = (id) => honors.requirements.find((item) => item.id === id);
assert.strictEqual(card('honors-critical').complete, true);
assert.strictEqual(card('honors-advanced').complete, true);
assert.strictEqual(card('honors-english').passedCredits, 2);
assert.strictEqual(card('honors-english').complete, false);
assert.ok(honors.total.validCourses.every((c) => c.name !== '英文專修學習'));
assert.ok(honorsReport('113').requirements.every((item) => !item.id.startsWith('honors-')));
console.log('honors tests passed');
