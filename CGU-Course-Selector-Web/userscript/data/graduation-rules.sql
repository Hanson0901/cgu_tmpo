-- SQLite schema for the userscript's local rule database.
-- The browser may use this schema through sql.js/wa-sqlite, or import the
-- accompanying JSON directly when a SQLite engine is unavailable.
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS departments (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  college TEXT
);

CREATE TABLE IF NOT EXISTS admission_terms (
  id TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  start_year INTEGER,
  end_year INTEGER
);

CREATE TABLE IF NOT EXISTS graduation_rules (
  id TEXT PRIMARY KEY,
  department_id TEXT NOT NULL DEFAULT '*',
  admission_term_id TEXT NOT NULL DEFAULT '*',
  label TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'credits' CHECK(kind IN ('total','credits','domains','courses')),
  required_credits REAL NOT NULL DEFAULT 0,
  min_domains INTEGER NOT NULL DEFAULT 0,
  min_credits_per_domain REAL NOT NULL DEFAULT 0,
  same_department INTEGER NOT NULL DEFAULT 0,
  count_in_progress INTEGER NOT NULL DEFAULT 0,
  count_planned INTEGER NOT NULL DEFAULT 0,
  program TEXT, -- 非空值（例如 'honors'）的規則只在使用者勾選該學程時套用
  dedupe_by TEXT, -- 例如 'id'：同名但不同開課序號的課程可分開計算
  source_url TEXT,
  source_note TEXT,
  FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE CASCADE,
  FOREIGN KEY (admission_term_id) REFERENCES admission_terms(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS rule_categories (
  rule_id TEXT NOT NULL,
  category TEXT NOT NULL,
  PRIMARY KEY (rule_id, category),
  FOREIGN KEY (rule_id) REFERENCES graduation_rules(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS rule_excluded_departments (
  rule_id TEXT NOT NULL,
  department TEXT NOT NULL,
  PRIMARY KEY (rule_id, department),
  FOREIGN KEY (rule_id) REFERENCES graduation_rules(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS rule_domains (
  rule_id TEXT NOT NULL,
  domain_id TEXT NOT NULL,
  label TEXT NOT NULL,
  counted INTEGER NOT NULL DEFAULT 1, -- 0 = 學分計入但不算「達標領域」
  PRIMARY KEY (rule_id, domain_id),
  FOREIGN KEY (rule_id) REFERENCES graduation_rules(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS rule_domain_courses (
  rule_id TEXT NOT NULL,
  domain_id TEXT NOT NULL,
  course_name TEXT NOT NULL,
  PRIMARY KEY (rule_id, domain_id, course_name),
  FOREIGN KEY (rule_id, domain_id) REFERENCES rule_domains(rule_id, domain_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS rule_courses (
  rule_id TEXT NOT NULL,
  course_name TEXT NOT NULL,
  mode TEXT NOT NULL DEFAULT 'include' CHECK(mode IN ('include','include_exact','exclude','exclude_always')),
  PRIMARY KEY (rule_id, course_name, mode),
  FOREIGN KEY (rule_id) REFERENCES graduation_rules(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS department_aliases (
  department_id TEXT NOT NULL,
  alias TEXT NOT NULL,
  PRIMARY KEY (department_id, alias),
  FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE CASCADE
);

-- 系所規則套用時，移除被取代的通用規則（例如各系自訂畢業總學分）。
CREATE TABLE IF NOT EXISTS rule_replaces (
  rule_id TEXT NOT NULL,
  replaced_rule_id TEXT NOT NULL,
  PRIMARY KEY (rule_id, replaced_rule_id),
  FOREIGN KEY (rule_id) REFERENCES graduation_rules(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_graduation_rules_lookup
  ON graduation_rules(department_id, admission_term_id);
CREATE INDEX IF NOT EXISTS idx_rule_domain_courses_name
  ON rule_domain_courses(course_name);

-- Seed values mirror userscript/data/graduation-rules.json.  各系 115 學年規則見
-- graduation-rules-departments.sql（由 build_department_rules.py 產生）。
INSERT OR IGNORE INTO departments(id, name, college) VALUES
  ('*', '全部系所', NULL),
  ('cs', '資訊工程學系', '智慧運算學院');

INSERT OR IGNORE INTO admission_terms(id, label, start_year, end_year) VALUES
  ('*', '全部入學學期', NULL, NULL),
  ('112+', '112 學年度（含）後', 112, NULL),
  ('112-114', '112–114 學年度', 112, 114),
  ('115+', '115 學年度（含）後', 115, NULL);

INSERT OR IGNORE INTO graduation_rules
  (id, department_id, admission_term_id, label, kind, required_credits, same_department, source_url, source_note)
VALUES
  ('total', '*', '112+', '畢業總學分', 'total', 128, 0,
   'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '通用 seed，請依系所公告覆核'),
  ('university-core', '*', '112+', '校定必修與通識核心', 'credits', 12, 0,
   'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '通用 seed，請依系所公告覆核'),
  ('general-english', '*', '112+', '通識英文領域', 'credits', 6, 0,
   'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '資工系 113 入學適用通識英文領域'),
  ('department-required', 'cs', '112+', '系定必修', 'credits', 63, 1,
   'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '資工系範例'),
  ('department-elective', 'cs', '112+', '系定選修（至少兩個領域各 12 學分）', 'domains', 30, 1,
   'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '資工系範例'),
  ('department-other-elective', 'cs', '112+', '系定選修外系／學院共構課程', 'credits', 6, 0,
   'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '資工系選修外系或學院共構課程'),
  ('general-multi', '*', '112+', '通識多元選修（至少三個領域）', 'domains', 11, 0,
   'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '通用 seed，請依系所公告覆核');

UPDATE graduation_rules SET min_domains = 2, min_credits_per_domain = 12 WHERE id = 'department-elective';
UPDATE graduation_rules SET min_domains = 3 WHERE id = 'general-multi';
-- 資工系 115 學年起改用 graduation-rules-departments.sql 的 dept-cs-* 規則。
UPDATE graduation_rules SET admission_term_id = '112-114'
  WHERE id IN ('department-required', 'department-elective', 'department-other-elective');

INSERT OR IGNORE INTO rule_categories(rule_id, category) VALUES
  ('university-core', '校定必修'), ('university-core', '通識核心課程'), ('university-core', '核心課程'),
  ('general-english', '通識英文'), ('general-english', '英文領域'), ('general-english', '校定必修'),
  ('department-required', '系定必修'), ('department-required', '系必修'),
  ('department-elective', '系定選修'), ('department-elective', '系選修'),
  ('department-other-elective', '他系選修'), ('department-other-elective', '院共構課程'), ('department-other-elective', '學院共構課程'),
  ('general-multi', '校定選修'), ('general-multi', '通識多元選修');

INSERT OR IGNORE INTO rule_excluded_departments(rule_id, department) VALUES
  ('general-multi', '資訊工程學系'), ('general-multi', '資工系'), ('general-multi', '資訊工程'),
  ('general-multi', '資訊管理學系'), ('general-multi', '資管系'), ('general-multi', '資訊管理'),
  ('general-multi', '工商管理學系'), ('general-multi', '工商管理'),
  ('general-multi', '工業工程與管理學系'), ('general-multi', '工業工程'), ('general-multi', '智慧運算');

INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label) VALUES
  ('department-elective', 'system-design', '資訊系統設計'),
  ('department-elective', 'application', '資訊應用技術'),
  ('department-elective', 'network', '計算機網路技術'),
  ('department-elective', 'ai', '人工智慧'),
  ('general-multi', 'humanities', '人文藝術'),
  ('general-multi', 'social', '社會科學'),
  ('general-multi', 'natural', '自然科學'),
  ('general-multi', 'computing', '運算思維'),
  ('general-multi', 'cross-disciplinary', '跨域學習與實踐');

INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('department-elective', 'system-design', 'Unix程式設計'),
  ('department-elective', 'system-design', '物件導向軟體設計'),
  ('department-elective', 'system-design', '作業系統實務'),
  ('department-elective', 'system-design', '平行程式設計'),
  ('department-elective', 'system-design', '編譯器設計'),
  ('department-elective', 'system-design', '資料庫設計'),
  ('department-elective', 'system-design', '嵌入式軟體設計'),
  ('department-elective', 'system-design', '通訊系統'),
  ('department-elective', 'system-design', '雲端系統'),
  ('department-elective', 'application', '訊號與系統'),
  ('department-elective', 'application', '資料庫系統設計'),
  ('department-elective', 'application', '網頁程式設計'),
  ('department-elective', 'application', '計算機圖學'),
  ('department-elective', 'application', '人工智慧'),
  ('department-elective', 'application', '機器學習'),
  ('department-elective', 'application', '深度學習與Python實作'),
  ('department-elective', 'application', '醫學影像處理'),
  ('department-elective', 'application', '生醫資訊概論'),
  ('department-elective', 'network', '資料庫系統設計'),
  ('department-elective', 'network', '網頁程式設計'),
  ('department-elective', 'network', '網路應用軟體設計'),
  ('department-elective', 'network', 'Unix程式設計'),
  ('department-elective', 'network', '通訊系統'),
  ('department-elective', 'network', '高等計算機網路'),
  ('department-elective', 'network', '物聯網'),
  ('department-elective', 'network', '網路安全與管理'),
  ('department-elective', 'network', '雲端系統'),
  ('department-elective', 'ai', '智慧感測與識別'),
  ('department-elective', 'ai', '大數據應用'),
  ('department-elective', 'ai', '深度學習概論'),
  ('department-elective', 'ai', '人工智慧專題'),
  ('department-elective', 'ai', '自然語言技術與實作'),
  ('department-elective', 'ai', 'Unix程式設計'),
  ('general-multi', 'humanities', '現代詩'),
  ('general-multi', 'humanities', '詩詞選讀'),
  ('general-multi', 'humanities', '中文寫作'),
  ('general-multi', 'humanities', '古典短篇小說選讀'),
  ('general-multi', 'humanities', '張愛玲小說選讀'),
  ('general-multi', 'humanities', '文學與人生'),
  ('general-multi', 'humanities', '紅樓夢之詩詞品賞'),
  ('general-multi', 'humanities', '臺灣詩．鄉土情'),
  ('general-multi', 'humanities', '臺灣古典文學選讀'),
  ('general-multi', 'humanities', '史學名著選讀'),
  ('general-multi', 'humanities', '自然生態文學'),
  ('general-multi', 'humanities', '音樂與文化'),
  ('general-multi', 'humanities', '電影與音樂'),
  ('general-multi', 'humanities', '室內樂作品欣賞與實習'),
  ('general-multi', 'humanities', '殿堂之外：現代音樂與流行樂文化'),
  ('general-multi', 'humanities', '交響樂的世界'),
  ('general-multi', 'humanities', '弦樂欣賞'),
  ('general-multi', 'humanities', '音樂與情緒'),
  ('general-multi', 'humanities', '基礎素描'),
  ('general-multi', 'humanities', '中國繪畫入門'),
  ('general-multi', 'humanities', '電影與醫學的對話'),
  ('general-multi', 'humanities', '道家思想導論與導讀'),
  ('general-multi', 'humanities', '聖經與科學'),
  ('general-multi', 'humanities', '英美小說選讀'),
  ('general-multi', 'humanities', '商務英語溝通'),
  ('general-multi', 'humanities', '新聞英語'),
  ('general-multi', 'humanities', '國際時事閱讀與會話'),
  ('general-multi', 'humanities', '英文簡報技巧'),
  ('general-multi', 'humanities', '旅遊英文'),
  ('general-multi', 'humanities', '學術英文寫作'),
  ('general-multi', 'humanities', '職場英語檢定'),
  ('general-multi', 'humanities', '環境與生態'),
  ('general-multi', 'humanities', '雅思閱讀與寫作'),
  ('general-multi', 'humanities', '美國大眾文化與世界'),
  ('general-multi', 'humanities', '社會秩序與犯罪'),
  ('general-multi', 'humanities', '地域與文化'),
  ('general-multi', 'humanities', '思考與爭辯的藝術'),
  ('general-multi', 'humanities', '托福英文'),
  ('general-multi', 'humanities', '現代詩與當代文化'),
  ('general-multi', 'humanities', '寓言-經典與多元思維'),
  ('general-multi', 'humanities', '日文（1）'),
  ('general-multi', 'humanities', '日文（2）'),
  ('general-multi', 'humanities', '日文（3）'),
  ('general-multi', 'humanities', '德文（1）'),
  ('general-multi', 'humanities', '德文（2）'),
  ('general-multi', 'humanities', '德文（3）'),
  ('general-multi', 'humanities', '初階法文'),
  ('general-multi', 'humanities', '進階法文'),
  ('general-multi', 'social', '中國近、現代史'),
  ('general-multi', 'social', '歷史與人物'),
  ('general-multi', 'social', '醫療人權與案例討論'),
  ('general-multi', 'social', '1960年代專題'),
  ('general-multi', 'social', '經典閱讀:<羅爾斯正義論>'),
  ('general-multi', 'social', '醫療與社會'),
  ('general-multi', 'social', '多元文化、媒體與社會'),
  ('general-multi', 'social', '賽局理論'),
  ('general-multi', 'social', '危機調適理論與實務'),
  ('general-multi', 'social', '科技倫理'),
  ('general-multi', 'social', '醫學、疾病與現代東亞社會'),
  ('general-multi', 'social', '傳染病史概論'),
  ('general-multi', 'social', '影像中的社會與文化'),
  ('general-multi', 'social', '管理經濟學'),
  ('general-multi', 'social', '財務管理與分析'),
  ('general-multi', 'social', '個人理財與投資'),
  ('general-multi', 'social', '法律與生活'),
  ('general-multi', 'social', '網路社會學'),
  ('general-multi', 'social', '兩性關係'),
  ('general-multi', 'social', '親職教育'),
  ('general-multi', 'social', '自我探索'),
  ('general-multi', 'social', '人際溝通'),
  ('general-multi', 'social', '特殊教育導論'),
  ('general-multi', 'social', '生涯發展與規劃'),
  ('general-multi', 'social', '認識銀髮族'),
  ('general-multi', 'social', '瘟癘瘴蠱'),
  ('general-multi', 'social', '生命的科學'),
  ('general-multi', 'social', '生物科技產業之認識與分析'),
  ('general-multi', 'social', '全球化思維的領導與決策'),
  ('general-multi', 'social', '媒體素養'),
  ('general-multi', 'social', '企業組織與工作倫理'),
  ('general-multi', 'social', '智慧財產權'),
  ('general-multi', 'social', '團體動力在人際互動的應用'),
  ('general-multi', 'social', '溝通技巧與領導統御'),
  ('general-multi', 'social', '情境模擬的創新法則'),
  ('general-multi', 'social', '法學緒論'),
  ('general-multi', 'social', '自由主義'),
  ('general-multi', 'social', '全球與兩岸政治經濟'),
  ('general-multi', 'natural', '營養與保健'),
  ('general-multi', 'natural', '生命科學導論'),
  ('general-multi', 'natural', '針灸學概論'),
  ('general-multi', 'natural', '草藥的認識與應用'),
  ('general-multi', 'natural', '中藥的養生保健與美容'),
  ('general-multi', 'natural', '中醫概論'),
  ('general-multi', 'natural', '人類性學概論'),
  ('general-multi', 'natural', '生物技術概論'),
  ('general-multi', 'natural', '自然科技與永續發展應用'),
  ('general-multi', 'natural', '生物技術及生物資訊之發展現況'),
  ('general-multi', 'natural', '趣味數學與量子計算'),
  ('general-multi', 'natural', '大數據之旅-挑戰Kaggle'),
  ('general-multi', 'natural', '網頁設計美學'),
  ('general-multi', 'natural', '部落格數位生活'),
  ('general-multi', 'natural', '程式寫作邏輯導論'),
  ('general-multi', 'natural', '資料處理與應用'),
  ('general-multi', 'natural', '借力使力人工智慧'),
  ('general-multi', 'natural', '舉一反三人工智慧'),
  ('general-multi', 'natural', '新興能源技術概論'),
  ('general-multi', 'natural', '能源需求與供給的全球衝擊'),
  ('general-multi', 'natural', '生命科學與工程'),
  ('general-multi', 'natural', '生醫材料概論'),
  ('general-multi', 'computing', '人工智慧概論'),
  ('general-multi', 'computing', '程式語言及其醫學應用'),
  ('general-multi', 'computing', '健康應用之程式語言'),
  ('general-multi', 'computing', 'R程式語言入門'),
  ('general-multi', 'computing', 'R 程式語言入門'),
  ('general-multi', 'computing', 'Python程式語言'),
  ('general-multi', 'computing', 'Python 程式語言'),
  ('general-multi', 'computing', 'Python入門與實作'),
  ('general-multi', 'computing', 'Python 入門與實作'),
  ('general-multi', 'computing', 'Python程式入門'),
  ('general-multi', 'computing', 'Python 程式入門'),
  ('general-multi', 'cross-disciplinary', '從急救案例到人生省思'),
  ('general-multi', 'cross-disciplinary', '量子諧振設計'),
  ('general-multi', 'cross-disciplinary', '創新設計思考'),
  ('general-multi', 'cross-disciplinary', '創業知能'),
  ('general-multi', 'cross-disciplinary', '能源與文明永續'),
  ('general-multi', 'cross-disciplinary', '環境變遷與永續發展策略'),
  ('general-multi', 'cross-disciplinary', '環境教育與永續發展'),
  ('general-multi', 'cross-disciplinary', '創新、創意、創業開發課程'),
  ('general-multi', 'cross-disciplinary', '正念減壓與情緒管理'),
  ('general-multi', 'cross-disciplinary', '西洋文學與醫學-經典選讀'),
  ('general-multi', 'cross-disciplinary', '服務學習與營隊活動導論(一) USR 與SDGs'),
  ('general-multi', 'cross-disciplinary', '服務學習與營隊活動導論(二)活動規劃'),
  ('general-multi', 'cross-disciplinary', '服務學習與營隊活動導論（一）USR 與 SDGs'),
  ('general-multi', 'cross-disciplinary', '服務學習與營隊活動導論（二）活動規劃'),
  ('general-multi', 'cross-disciplinary', '大學與社區連結'),
  ('general-multi', 'cross-disciplinary', '身心障礙者的社區共融與永續'),
  ('general-multi', 'cross-disciplinary', '身心障礙者的社區共融與永續之場域實作'),
  ('general-multi', 'cross-disciplinary', '龜山區稻米產業多元化-清酒釀造'),
  ('general-multi', 'cross-disciplinary', '臺灣戰後經濟發展與台塑企業的成長'),
  ('general-multi', 'cross-disciplinary', '田野調查：跨領域應用與實作'),
  ('general-multi', 'cross-disciplinary', '團體領導實作課程(1)'),
  ('general-multi', 'cross-disciplinary', '團體領導實作課程(2)'),
  ('general-multi', 'cross-disciplinary', '利他行為與生死迷思（1）：基礎知識'),
  ('general-multi', 'cross-disciplinary', '利他行為與生死迷思（2）：場域實作'),
  ('general-multi', 'cross-disciplinary', '長庚大學周遭的自然生態與生態調查方法'),
  ('general-multi', 'cross-disciplinary', '長庚大學周遭人文景觀踏查與林地生態調查');
INSERT OR IGNORE INTO rule_courses(rule_id, course_name, mode) VALUES
  ('general-multi', 'R程式語言入門', 'exclude'),
  ('general-multi', 'R 程式語言入門', 'exclude'),
  ('general-multi', 'Python程式語言', 'exclude'),
  ('general-multi', 'Python 程式語言', 'exclude'),
  ('general-multi', 'Python入門與實作', 'exclude'),
  ('general-multi', 'Python 入門與實作', 'exclude'),
  ('general-multi', 'Python程式入門', 'exclude'),
  ('general-multi', 'Python 程式入門', 'exclude'),
  ('general-multi', '大數據之旅-挑戰Kaggle', 'exclude'),
  ('general-multi', '網頁設計美學', 'exclude'),
  ('general-multi', '部落格數位生活', 'exclude'),
  ('general-multi', '程式寫作邏輯導論', 'exclude'),
  ('general-multi', '資料處理與應用', 'exclude');

-- The grade-history endpoint often omits CLASSIFICATIONCATNAME. These exact
-- names come from the 113-entry Information Engineering required-course table
-- and let the calculator recognize系定必修 without treating similarly named
-- electives as required courses.
INSERT OR IGNORE INTO rule_courses(rule_id, course_name, mode) VALUES
  ('department-required', '微積分(1)', 'include_exact'),
  ('department-required', '微積分（1）', 'include_exact'),
  ('department-required', '微積分(2)', 'include_exact'),
  ('department-required', '微積分（2）', 'include_exact'),
  ('department-required', '計算機概論(1)', 'include_exact'),
  ('department-required', '計算機概論（1）', 'include_exact'),
  ('department-required', '計算機概論(2)', 'include_exact'),
  ('department-required', '計算機概論（2）', 'include_exact'),
  ('department-required', '普通物理學(1)', 'include_exact'),
  ('department-required', '普通物理學（1）', 'include_exact'),
  ('department-required', '普通物理學(2)', 'include_exact'),
  ('department-required', '普通物理學（2）', 'include_exact'),
  ('department-required', '普通物理學實驗(1)', 'include_exact'),
  ('department-required', '普通物理學實驗（1）', 'include_exact'),
  ('department-required', '普通物理學實驗(2)', 'include_exact'),
  ('department-required', '普通物理學實驗（2）', 'include_exact'),
  ('department-required', '離散數學', 'include_exact'),
  ('department-required', '數位電路', 'include_exact'),
  ('department-required', '數位電路實驗', 'include_exact'),
  ('department-required', '工程數學', 'include_exact'),
  ('department-required', '資料結構與演算法(1)', 'include_exact'),
  ('department-required', '資料結構與演算法（1）', 'include_exact'),
  ('department-required', '資料結構與演算法(2)', 'include_exact'),
  ('department-required', '資料結構與演算法（2）', 'include_exact'),
  ('department-required', '線性代數', 'include_exact'),
  ('department-required', '系統程式', 'include_exact'),
  ('department-required', '機率與統計', 'include_exact'),
  ('department-required', '計算機架構', 'include_exact'),
  ('department-required', '計算機組織', 'include_exact'),
  ('department-required', '微算機實驗', 'include_exact'),
  ('department-required', '作業系統', 'include_exact'),
  ('department-required', '軟體工程', 'include_exact'),
  ('department-required', '計算機網路', 'include_exact'),
  ('department-required', '軟硬體專題(1)', 'include_exact'),
  ('department-required', '軟硬體專題（1）', 'include_exact'),
  ('department-required', '軟硬體專題(2)', 'include_exact'),
  ('department-required', '軟硬體專題（2）', 'include_exact'),
  ('department-required', '軟硬體專題(3)', 'include_exact'),
  ('department-required', '軟硬體專題（3）', 'include_exact'),
  ('department-required', '英語口說與報告(1)', 'include_exact'),
  ('department-required', '英語口說與報告（1）', 'include_exact'),
  ('department-required', '英語口說與報告(2)', 'include_exact'),
  ('department-required', '英語口說與報告（2）', 'include_exact'),
  ('department-required', '英文口說與報告(1)', 'include_exact'),
  ('department-required', '英文口說與報告（1）', 'include_exact'),
  ('department-required', '英文口說與報告(2)', 'include_exact'),
  ('department-required', '英文口說與報告（2）', 'include_exact');

INSERT OR IGNORE INTO rule_courses(rule_id, course_name, mode) VALUES
  ('general-english', '基礎英文(A)', 'include_exact'),
  ('general-english', '基礎英文（A）', 'include_exact'),
  ('general-english', '基礎英文(B)', 'include_exact'),
  ('general-english', '基礎英文（B）', 'include_exact'),
  ('general-english', '英文閱讀與寫作', 'include_exact'),
  ('general-english', '英語閱讀與寫作', 'include_exact'),
  ('general-english', '英文口說與報告(1)', 'include_exact'),
  ('general-english', '英文口說與報告（1）', 'include_exact'),
  ('general-english', '英文口說與報告(2)', 'include_exact'),
  ('general-english', '英文口說與報告（2）', 'include_exact'),
  ('general-english', '英語口說與報告(1)', 'include_exact'),
  ('general-english', '英語口說與報告（1）', 'include_exact'),
  ('general-english', '英語口說與報告(2)', 'include_exact'),
  ('general-english', '英語口說與報告（2）', 'include_exact'),
  ('department-other-elective', '電子工程概論', 'include_exact'),
  ('department-other-elective', '行動應用程式開發', 'include_exact'),
  ('department-other-elective', 'Web應用程式開發', 'include_exact');

-- Synchronize all JSON domain mappings and always-excluded core courses.
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label) VALUES ('university-core', 'core-humanities', '藝術與人文思維');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('university-core', 'core-humanities', '文學中的現代軌跡');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('university-core', 'core-humanities', '傳記文學選讀及寫作');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('university-core', 'core-humanities', '現代詩與當代文化');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('university-core', 'core-humanities', '寓言-經典與多元思維');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('university-core', 'core-humanities', '寓言－經典與多元思維');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('university-core', 'core-humanities', '臺灣詩．鄉土情');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('university-core', 'core-humanities', '哲學與文化');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('university-core', 'core-humanities', '音樂的語言');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('university-core', 'core-humanities', '歌劇與歌劇院');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('university-core', 'core-humanities', '倫理與美學：電影與戲劇中的莎士比亞');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('university-core', 'core-humanities', '西洋文學概論：古代作品選讀');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('university-core', 'core-humanities', '西洋文學概論: 古代作品選讀');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('university-core', 'core-humanities', '歐美戲劇');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('university-core', 'core-humanities', '北美小說、技藝與性別角色');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label) VALUES ('university-core', 'core-social', '公民與社會探究');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('university-core', 'core-social', '政治學與現代公民');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('university-core', 'core-social', '法學緒論');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('university-core', 'core-social', '現代公民的社會學想像');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('university-core', 'core-social', '經濟學與現代社會');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('university-core', 'core-social', '近代東亞的歷史變遷與發展');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('university-core', 'core-social', '社會心理學');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('university-core', 'core-social', '科技法律');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('university-core', 'core-social', '自由主義');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('university-core', 'core-social', '全球與兩岸政治經濟');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('university-core', 'core-social', '管理與現代社會');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('university-core', 'core-social', '腦與認知');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label) VALUES ('department-elective', 'system-design', '資訊系統設計');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('department-elective', 'system-design', 'Unix程式設計');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('department-elective', 'application', '多媒體資訊概論');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'humanities', '餐桌上的世界史');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('department-elective', 'system-design', '物件導向軟體設計');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('department-elective', 'system-design', '作業系統實務');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('department-elective', 'system-design', '平行程式設計');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('department-elective', 'system-design', '編譯器設計');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('department-elective', 'system-design', '資料庫設計');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('department-elective', 'system-design', '嵌入式軟體設計');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('department-elective', 'system-design', '通訊系統');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('department-elective', 'system-design', '雲端系統');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label) VALUES ('department-elective', 'application', '資訊應用技術');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('department-elective', 'application', '訊號與系統');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('department-elective', 'application', '資料庫系統設計');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('department-elective', 'application', '網頁程式設計');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('department-elective', 'application', '計算機圖學');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('department-elective', 'application', '人工智慧');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('department-elective', 'application', '機器學習');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('department-elective', 'application', '深度學習與Python實作');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('department-elective', 'application', '醫學影像處理');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('department-elective', 'application', '生醫資訊概論');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label) VALUES ('department-elective', 'network', '計算機網路技術');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('department-elective', 'network', '資料庫系統設計');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('department-elective', 'network', '網頁程式設計');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('department-elective', 'network', '網路應用軟體設計');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('department-elective', 'network', 'Unix程式設計');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('department-elective', 'network', '通訊系統');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('department-elective', 'network', '高等計算機網路');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('department-elective', 'network', '物聯網');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('department-elective', 'network', '網路安全與管理');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('department-elective', 'network', '雲端系統');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label) VALUES ('department-elective', 'ai', '人工智慧');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('department-elective', 'ai', '智慧感測與識別');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('department-elective', 'ai', '大數據應用');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('department-elective', 'ai', '深度學習概論');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('department-elective', 'ai', '人工智慧專題');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('department-elective', 'ai', '自然語言技術與實作');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('department-elective', 'ai', 'Unix程式設計');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label) VALUES ('general-multi', 'humanities', '人文藝術');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'humanities', '現代詩');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'humanities', '詩詞選讀');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'humanities', '中文寫作');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'humanities', '古典短篇小說選讀');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'humanities', '張愛玲小說選讀');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'humanities', '文學與人生');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'humanities', '紅樓夢之詩詞品賞');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'humanities', '臺灣詩．鄉土情');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'humanities', '臺灣古典文學選讀');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'humanities', '史學名著選讀');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'humanities', '自然生態文學');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'humanities', '音樂與文化');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'humanities', '電影與音樂');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'humanities', '室內樂作品欣賞與實習');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'humanities', '殿堂之外：現代音樂與流行樂文化');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'humanities', '交響樂的世界');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'humanities', '弦樂欣賞');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'humanities', '音樂與情緒');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'humanities', '基礎素描');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'humanities', '中國繪畫入門');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'humanities', '電影與醫學的對話');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'humanities', '道家思想導論與導讀');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'humanities', '聖經與科學');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'humanities', '英美小說選讀');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'humanities', '商務英語溝通');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'humanities', '新聞英語');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'humanities', '國際時事閱讀與會話');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'humanities', '英文簡報技巧');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'humanities', '旅遊英文');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'humanities', '學術英文寫作');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'humanities', '職場英語檢定');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'humanities', '環境與生態');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'humanities', '雅思閱讀與寫作');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'humanities', '美國大眾文化與世界');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'humanities', '社會秩序與犯罪');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'humanities', '地域與文化');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'humanities', '思考與爭辯的藝術');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'humanities', '托福英文');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'humanities', '現代詩與當代文化');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'humanities', '寓言-經典與多元思維');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'humanities', '日文（1）');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'humanities', '日文（2）');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'humanities', '日文（3）');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'humanities', '德文（1）');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'humanities', '德文（2）');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'humanities', '德文（3）');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'humanities', '初階法文');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'humanities', '進階法文');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label) VALUES ('general-multi', 'social', '社會科學');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'social', '中國近、現代史');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'social', '歷史與人物');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'social', '醫療人權與案例討論');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'social', '1960年代專題');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'social', '經典閱讀:<羅爾斯正義論>');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'social', '醫療與社會');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'social', '多元文化、媒體與社會');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'social', '賽局理論');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'social', '危機調適理論與實務');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'social', '科技倫理');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'social', '醫學、疾病與現代東亞社會');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'social', '傳染病史概論');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'social', '影像中的社會與文化');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'social', '管理經濟學');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'social', '財務管理與分析');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'social', '個人理財與投資');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'social', '法律與生活');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'social', '網路社會學');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'social', '兩性關係');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'social', '親職教育');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'social', '自我探索');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'social', '人際溝通');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'social', '特殊教育導論');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'social', '生涯發展與規劃');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'social', '認識銀髮族');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'social', '瘟癘瘴蠱');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'social', '生命的科學');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'social', '生物科技產業之認識與分析');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'social', '全球化思維的領導與決策');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'social', '媒體素養');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'social', '企業組織與工作倫理');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'social', '智慧財產權');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'social', '團體動力在人際互動的應用');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'social', '溝通技巧與領導統御');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'social', '情境模擬的創新法則');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'social', '法學緒論');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'social', '自由主義');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'social', '全球與兩岸政治經濟');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label) VALUES ('general-multi', 'natural', '自然科學');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'natural', '營養與保健');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'natural', '生命科學導論');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'natural', '針灸學概論');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'natural', '草藥的認識與應用');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'natural', '中藥的養生保健與美容');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'natural', '中醫概論');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'natural', '人類性學概論');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'natural', '生物技術概論');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'natural', '自然科技與永續發展應用');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'natural', '生物技術及生物資訊之發展現況');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'natural', '趣味數學與量子計算');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'natural', '大數據之旅-挑戰Kaggle');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'natural', '網頁設計美學');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'natural', '部落格數位生活');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'natural', '程式寫作邏輯導論');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'natural', '資料處理與應用');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'natural', '借力使力人工智慧');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'natural', '舉一反三人工智慧');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'natural', '新興能源技術概論');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'natural', '能源需求與供給的全球衝擊');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'natural', '生命科學與工程');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'natural', '生醫材料概論');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label) VALUES ('general-multi', 'computing', '運算思維');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'computing', '人工智慧概論');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'computing', '程式語言及其醫學應用');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'computing', '健康應用之程式語言');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'computing', 'R程式語言入門');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'computing', 'R 程式語言入門');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'computing', 'Python程式語言');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'computing', 'Python 程式語言');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'computing', 'Python入門與實作');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'computing', 'Python 入門與實作');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'computing', 'Python程式入門');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'computing', 'Python 程式入門');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label) VALUES ('general-multi', 'cross-disciplinary', '跨域學習與實踐');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'cross-disciplinary', '從急救案例到人生省思');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'cross-disciplinary', '量子諧振設計');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'cross-disciplinary', '創新設計思考');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'cross-disciplinary', '創業知能');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'cross-disciplinary', '能源與文明永續');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'cross-disciplinary', '環境變遷與永續發展策略');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'cross-disciplinary', '環境教育與永續發展');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'cross-disciplinary', '創新、創意、創業開發課程');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'cross-disciplinary', '正念減壓與情緒管理');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'cross-disciplinary', '西洋文學與醫學-經典選讀');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'cross-disciplinary', '服務學習與營隊活動導論(一) USR 與SDGs');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'cross-disciplinary', '服務學習與營隊活動導論(二)活動規劃');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'cross-disciplinary', '服務學習與營隊活動導論（一）USR 與 SDGs');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'cross-disciplinary', '服務學習與營隊活動導論（二）活動規劃');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'cross-disciplinary', '大學與社區連結');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'cross-disciplinary', '身心障礙者的社區共融與永續');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'cross-disciplinary', '身心障礙者的社區共融與永續之場域實作');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'cross-disciplinary', '龜山區稻米產業多元化-清酒釀造');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'cross-disciplinary', '臺灣戰後經濟發展與台塑企業的成長');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'cross-disciplinary', '田野調查：跨領域應用與實作');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'cross-disciplinary', '團體領導實作課程(1)');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'cross-disciplinary', '團體領導實作課程(2)');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'cross-disciplinary', '利他行為與生死迷思（1）：基礎知識');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'cross-disciplinary', '利他行為與生死迷思（2）：場域實作');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'cross-disciplinary', '長庚大學周遭的自然生態與生態調查方法');
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES ('general-multi', 'cross-disciplinary', '長庚大學周遭人文景觀踏查與林地生態調查');
INSERT OR IGNORE INTO rule_courses(rule_id, course_name, mode) VALUES ('general-multi', '文學中的現代軌跡', 'exclude_always');
INSERT OR IGNORE INTO rule_courses(rule_id, course_name, mode) VALUES ('general-multi', '傳記文學選讀及寫作', 'exclude_always');
INSERT OR IGNORE INTO rule_courses(rule_id, course_name, mode) VALUES ('general-multi', '現代詩與當代文化', 'exclude_always');
INSERT OR IGNORE INTO rule_courses(rule_id, course_name, mode) VALUES ('general-multi', '寓言-經典與多元思維', 'exclude_always');
INSERT OR IGNORE INTO rule_courses(rule_id, course_name, mode) VALUES ('general-multi', '寓言－經典與多元思維', 'exclude_always');
INSERT OR IGNORE INTO rule_courses(rule_id, course_name, mode) VALUES ('general-multi', '臺灣詩．鄉土情', 'exclude_always');
INSERT OR IGNORE INTO rule_courses(rule_id, course_name, mode) VALUES ('general-multi', '哲學與文化', 'exclude_always');
INSERT OR IGNORE INTO rule_courses(rule_id, course_name, mode) VALUES ('general-multi', '音樂的語言', 'exclude_always');
INSERT OR IGNORE INTO rule_courses(rule_id, course_name, mode) VALUES ('general-multi', '歌劇與歌劇院', 'exclude_always');
INSERT OR IGNORE INTO rule_courses(rule_id, course_name, mode) VALUES ('general-multi', '倫理與美學：電影與戲劇中的莎士比亞', 'exclude_always');
INSERT OR IGNORE INTO rule_courses(rule_id, course_name, mode) VALUES ('general-multi', '西洋文學概論：古代作品選讀', 'exclude_always');
INSERT OR IGNORE INTO rule_courses(rule_id, course_name, mode) VALUES ('general-multi', '西洋文學概論: 古代作品選讀', 'exclude_always');
INSERT OR IGNORE INTO rule_courses(rule_id, course_name, mode) VALUES ('general-multi', '歐美戲劇', 'exclude_always');
INSERT OR IGNORE INTO rule_courses(rule_id, course_name, mode) VALUES ('general-multi', '北美小說、技藝與性別角色', 'exclude_always');
INSERT OR IGNORE INTO rule_courses(rule_id, course_name, mode) VALUES ('general-multi', '政治學與現代公民', 'exclude_always');
INSERT OR IGNORE INTO rule_courses(rule_id, course_name, mode) VALUES ('general-multi', '法學緒論', 'exclude_always');
INSERT OR IGNORE INTO rule_courses(rule_id, course_name, mode) VALUES ('general-multi', '現代公民的社會學想像', 'exclude_always');
INSERT OR IGNORE INTO rule_courses(rule_id, course_name, mode) VALUES ('general-multi', '經濟學與現代社會', 'exclude_always');
INSERT OR IGNORE INTO rule_courses(rule_id, course_name, mode) VALUES ('general-multi', '近代東亞的歷史變遷與發展', 'exclude_always');
INSERT OR IGNORE INTO rule_courses(rule_id, course_name, mode) VALUES ('general-multi', '社會心理學', 'exclude_always');
INSERT OR IGNORE INTO rule_courses(rule_id, course_name, mode) VALUES ('general-multi', '科技法律', 'exclude_always');
INSERT OR IGNORE INTO rule_courses(rule_id, course_name, mode) VALUES ('general-multi', '自由主義', 'exclude_always');
INSERT OR IGNORE INTO rule_courses(rule_id, course_name, mode) VALUES ('general-multi', '全球與兩岸政治經濟', 'exclude_always');
INSERT OR IGNORE INTO rule_courses(rule_id, course_name, mode) VALUES ('general-multi', '管理與現代社會', 'exclude_always');
INSERT OR IGNORE INTO rule_courses(rule_id, course_name, mode) VALUES ('general-multi', '腦與認知', 'exclude_always');

-- Additional official multi-elective titles from the complete course table.
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('general-multi', 'social', '1960 年代專題'),
  ('general-multi', 'cross-disciplinary', '服務學習與營隊活動導論（三）企劃撰寫與文宣'),
  ('general-multi', 'cross-disciplinary', '服務學習與營隊活動導論（四）法律與團隊經營'),
  ('general-multi', 'cross-disciplinary', '服務學習與營隊活動導論（五）口語表達與溝通技巧'),
  ('general-multi', 'cross-disciplinary', '服務學習與營隊活動導論（六）影像紀錄'),
  ('general-multi', 'cross-disciplinary', '服務學習與營隊活動導論（七）簡報實戰技巧'),
  ('general-multi', 'cross-disciplinary', '環境、社會、治理－台塑企業的實踐'),
  ('general-multi', 'cross-disciplinary', '環境、社會、治理-台塑企業的實踐'),
  ('general-multi', 'cross-disciplinary', '龜山區稻米產業多元化-清酒釀造(場域)'),
  ('general-multi', 'cross-disciplinary', '龜山區稻米產業多元化（場域）'),
  ('general-multi', 'cross-disciplinary', '食安永續桃竹苗無抗生素雞場之共創實踐'),
  ('general-multi', 'cross-disciplinary', '無抗生素雞場之場域實作');

-- 榮譽學程（勾選「修讀榮譽學程」才套用；學分另計，不併入畢業總學分）。
-- 來源：data/rules/榮譽學程學生手冊_112入學適用.pdf（112 學年度入學適用）。
INSERT OR IGNORE INTO admission_terms(id, label, start_year, end_year) VALUES ('112', '112 學年度', 112, 112);
INSERT OR IGNORE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, program, source_url, source_note) VALUES ('honors-critical', '*', '112', '榮譽學程｜批判性思考：品德與幸福（必修 3 學分）', 'credits', 3, 'honors', 'data/rules/榮譽學程學生手冊_112入學適用.pdf', '全校共構必修，一上或一下；可抵修通識核心任一領域 3 學分。');
INSERT OR IGNORE INTO rule_courses(rule_id, course_name, mode) VALUES ('honors-critical', '批判性思考', 'include'), ('honors-critical', '品德與幸福', 'include');
INSERT OR IGNORE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, program, source_url, source_note) VALUES ('honors-forum', '*', '112', '榮譽學程｜青年領袖論壇（必修 2 學分）', 'credits', 2, 'honors', 'data/rules/榮譽學程學生手冊_112入學適用.pdf', '全校共構必修，二上；可抵修通識多元選修任一領域 2 學分。');
INSERT OR IGNORE INTO rule_courses(rule_id, course_name, mode) VALUES ('honors-forum', '青年領袖論壇', 'include');
INSERT OR IGNORE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, program, dedupe_by, source_url, source_note) VALUES ('honors-english', '*', '112', '榮譽學程｜英文專修學習（必修 6 學分）', 'credits', 6, 'honors', 'id', 'data/rules/榮譽學程學生手冊_112入學適用.pdf', '全校共構必修，一～三年級共 6 學期、每學期 1 學分；可抵修通識英文領域 6 學分。');
INSERT OR IGNORE INTO rule_courses(rule_id, course_name, mode) VALUES ('honors-english', '英文專修學習', 'include');
INSERT OR IGNORE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, program, source_url, source_note) VALUES ('honors-advanced', '*', '112', '榮譽學程｜三院進階專業課程（必選修 3 學分）', 'credits', 3, 'honors', 'data/rules/榮譽學程學生手冊_112入學適用.pdf', '可跨院修讀，採計為各系選修之自由學分。「校外實習」「海外研習」指工學院帶站課程，其他系同名課程也會被算入，請自行確認。');
INSERT OR IGNORE INTO rule_courses(rule_id, course_name, mode) VALUES ('honors-advanced', '跨文化、健康、與醫療', 'include_exact'), ('honors-advanced', '國際醫療專業人才培育', 'include_exact'), ('honors-advanced', '大腦與認知科學', 'include_exact'), ('honors-advanced', '人工智慧', 'include_exact'), ('honors-advanced', '校外實習', 'include_exact'), ('honors-advanced', '海外研習', 'include_exact'), ('honors-advanced', '智慧感測實務應用', 'include_exact'), ('honors-advanced', '物聯網產業創新應用個案', 'include_exact'), ('honors-advanced', '國際管理人才培育', 'include_exact'), ('honors-advanced', '人工智慧講座', 'include_exact'), ('honors-advanced', '國際教育及生活體驗', 'include_exact'), ('honors-advanced', '國際智慧專業人才培育', 'include_exact');
