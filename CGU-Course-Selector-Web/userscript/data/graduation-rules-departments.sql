-- 由 data/build_department_rules.py 產生，請勿手動修改。
-- 來源：https://www.cgu.edu.tw/freshman/Contents?nodeId=19531（115 學年度入學必選修科目表）
-- 需先執行 graduation-rules.sql 建立 schema。

-- 電機工程學系
INSERT OR IGNORE INTO departments(id, name) VALUES ('ee', '電機工程學系');
INSERT OR IGNORE INTO department_aliases(department_id, alias) VALUES ('ee', '電機系');
INSERT OR IGNORE INTO department_aliases(department_id, alias) VALUES ('ee', '電機工程');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-ee-total', 'ee', '112+', '畢業總學分', 'total', 129, 0, 0, 0, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '115 學年度入學必選修科目表；112–114 入學請以當年科目表覆核');
INSERT OR IGNORE INTO rule_replaces(rule_id, replaced_rule_id) VALUES ('dept-ee-total', 'total');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-ee-required', 'ee', '112+', '系定必修', 'credits', 60, 0, 0, 0, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '115 學年度入學必選修科目表；112–114 入學請以當年科目表覆核');
INSERT OR IGNORE INTO rule_categories(rule_id, category) VALUES ('dept-ee-required', '系定必修'), ('dept-ee-required', '系必修'), ('dept-ee-required', '專業必修');
INSERT OR IGNORE INTO rule_courses(rule_id, course_name, mode) VALUES
  ('dept-ee-required', '微積分(1)', 'include_exact'),
  ('dept-ee-required', '微積分(2)', 'include_exact'),
  ('dept-ee-required', '普通物理學(1)', 'include_exact'),
  ('dept-ee-required', '普通物理學(2)', 'include_exact'),
  ('dept-ee-required', '普通物理學實驗(1)', 'include_exact'),
  ('dept-ee-required', '普通物理學實驗(2)', 'include_exact'),
  ('dept-ee-required', '計算機概論', 'include_exact'),
  ('dept-ee-required', '邏輯設計', 'include_exact'),
  ('dept-ee-required', '計算機程式', 'include_exact'),
  ('dept-ee-required', '邏輯設計實驗', 'include_exact'),
  ('dept-ee-required', '電機工程概論', 'include_exact'),
  ('dept-ee-required', '電路學(1)', 'include_exact'),
  ('dept-ee-required', '工程數學(微分方程)', 'include_exact'),
  ('dept-ee-required', '工程數學(線性代數)', 'include_exact'),
  ('dept-ee-required', '電路學(2)', 'include_exact'),
  ('dept-ee-required', '電子學(1)', 'include_exact'),
  ('dept-ee-required', '電子學(2)', 'include_exact'),
  ('dept-ee-required', '訊號與系統', 'include_exact'),
  ('dept-ee-required', '電子學實驗(1)', 'include_exact'),
  ('dept-ee-required', '電子學實驗(2)', 'include_exact'),
  ('dept-ee-required', '電磁學(1)', 'include_exact'),
  ('dept-ee-required', '微處理機及實驗', 'include_exact'),
  ('dept-ee-required', '實務專題(1)', 'include_exact'),
  ('dept-ee-required', '實務專題(2)', 'include_exact'),
  ('dept-ee-required', '電子學(3)', 'include_exact');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-ee-elective', 'ee', '112+', '系選修（至少 38 學分）', 'credits', 38, 0, 0, 1, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '選修 44 學分：系選修至少 38 學分，他系課程至多承認 6 學分；通識 25 學分另計。');
INSERT OR IGNORE INTO rule_categories(rule_id, category) VALUES ('dept-ee-elective', '系定選修'), ('dept-ee-elective', '系選修'), ('dept-ee-elective', '專業選修');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-ee-elective', 'd1', '共同選修', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-ee-elective', 'd1', '英語口說與報告(1)'),
  ('dept-ee-elective', 'd1', '英語口說與報告(2)'),
  ('dept-ee-elective', 'd1', '工程概論'),
  ('dept-ee-elective', 'd1', '機率與統計'),
  ('dept-ee-elective', 'd1', '資料結構'),
  ('dept-ee-elective', 'd1', '硬體描述語言'),
  ('dept-ee-elective', 'd1', '物件導向程式設計'),
  ('dept-ee-elective', 'd1', '印刷電路板佈局'),
  ('dept-ee-elective', 'd1', '向量分析與複變函數'),
  ('dept-ee-elective', 'd1', '計算機組織'),
  ('dept-ee-elective', 'd1', '行動裝置程式設計'),
  ('dept-ee-elective', 'd1', '數值方法'),
  ('dept-ee-elective', 'd1', '離散數學'),
  ('dept-ee-elective', 'd1', '深度學習基礎概論'),
  ('dept-ee-elective', 'd1', '處理器設計與實作'),
  ('dept-ee-elective', 'd1', '物聯網導論'),
  ('dept-ee-elective', 'd1', '電磁學(2)'),
  ('dept-ee-elective', 'd1', '深度學習實作'),
  ('dept-ee-elective', 'd1', '海外研習'),
  ('dept-ee-elective', 'd1', '專題研究(1)'),
  ('dept-ee-elective', 'd1', '專題研究(2)'),
  ('dept-ee-elective', 'd1', '校外實習'),
  ('dept-ee-elective', 'd1', '企業實習');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-ee-elective', 'd2', '智慧通訊與IoT技術學程', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-ee-elective', 'd2', 'APP程式設計'),
  ('dept-ee-elective', 'd2', '智慧感測與識別'),
  ('dept-ee-elective', 'd2', '智慧感測器網路技術'),
  ('dept-ee-elective', 'd2', '新世代資通技術與IoT系統實驗'),
  ('dept-ee-elective', 'd2', '嵌入式系統設計與實作'),
  ('dept-ee-elective', 'd2', '通訊與IoT專題實務'),
  ('dept-ee-elective', 'd2', '資通訊網路基礎技術與應用');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-ee-elective', 'd3', '通訊與網路', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-ee-elective', 'd3', '機率與統計'),
  ('dept-ee-elective', 'd3', '通訊原理'),
  ('dept-ee-elective', 'd3', '計算機網路'),
  ('dept-ee-elective', 'd3', '網路安全概論'),
  ('dept-ee-elective', 'd3', '數位通訊導論'),
  ('dept-ee-elective', 'd3', '通訊實驗'),
  ('dept-ee-elective', 'd3', '數位訊號處理導論'),
  ('dept-ee-elective', 'd3', '智慧物聯感測與實作'),
  ('dept-ee-elective', 'd3', '數位通訊實驗'),
  ('dept-ee-elective', 'd3', '數位訊號處理實驗'),
  ('dept-ee-elective', 'd3', '無線接收機原理與應用'),
  ('dept-ee-elective', 'd3', '通訊系統模擬');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-ee-elective', 'd4', '電力與控制', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-ee-elective', 'd4', '電機機械'),
  ('dept-ee-elective', 'd4', '控制工程'),
  ('dept-ee-elective', 'd4', '電力系統'),
  ('dept-ee-elective', 'd4', '電機機械實驗'),
  ('dept-ee-elective', 'd4', '控制工程實驗'),
  ('dept-ee-elective', 'd4', '電力電子學'),
  ('dept-ee-elective', 'd4', '微處理機應用及實驗'),
  ('dept-ee-elective', 'd4', '智慧物聯感測與實作');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-ee-elective', 'd5', '晶片設計', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-ee-elective', 'd5', '計算機組織'),
  ('dept-ee-elective', 'd5', 'FPGA系統設計實驗'),
  ('dept-ee-elective', 'd5', 'VLSI設計導論'),
  ('dept-ee-elective', 'd5', '數位積體電路設計'),
  ('dept-ee-elective', 'd5', '微處理機應用及實驗'),
  ('dept-ee-elective', 'd5', '類比積體電路設計導論'),
  ('dept-ee-elective', 'd5', 'IC設計實驗'),
  ('dept-ee-elective', 'd5', '智慧物聯感測與實作');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-ee-elective', 'd6', '醫學電子', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-ee-elective', 'd6', '醫學資訊概論'),
  ('dept-ee-elective', 'd6', '醫學電子導論'),
  ('dept-ee-elective', 'd6', '數位訊號處理導論'),
  ('dept-ee-elective', 'd6', '微處理機應用及實驗'),
  ('dept-ee-elective', 'd6', '智慧物聯感測與實作'),
  ('dept-ee-elective', 'd6', '電儀表學及實驗'),
  ('dept-ee-elective', 'd6', '數位訊號處理實驗'),
  ('dept-ee-elective', 'd6', '醫學資訊系統'),
  ('dept-ee-elective', 'd6', '數位訊號處理');

-- 電子工程學系
INSERT OR IGNORE INTO departments(id, name) VALUES ('elec', '電子工程學系');
INSERT OR IGNORE INTO department_aliases(department_id, alias) VALUES ('elec', '電子系');
INSERT OR IGNORE INTO department_aliases(department_id, alias) VALUES ('elec', '電子工程');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-elec-total', 'elec', '112+', '畢業總學分', 'total', 129, 0, 0, 0, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '115 學年度入學必選修科目表；112–114 入學請以當年科目表覆核');
INSERT OR IGNORE INTO rule_replaces(rule_id, replaced_rule_id) VALUES ('dept-elec-total', 'total');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-elec-required', 'elec', '112+', '系定必修', 'credits', 69, 0, 0, 0, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '115 學年度入學必選修科目表；112–114 入學請以當年科目表覆核');
INSERT OR IGNORE INTO rule_categories(rule_id, category) VALUES ('dept-elec-required', '系定必修'), ('dept-elec-required', '系必修'), ('dept-elec-required', '專業必修');
INSERT OR IGNORE INTO rule_courses(rule_id, course_name, mode) VALUES
  ('dept-elec-required', '微積分(1)', 'include_exact'),
  ('dept-elec-required', '微積分(2)', 'include_exact'),
  ('dept-elec-required', '普通物理學(1)', 'include_exact'),
  ('dept-elec-required', '普通物理學(2)', 'include_exact'),
  ('dept-elec-required', '普通物理學實驗(1)', 'include_exact'),
  ('dept-elec-required', '普通物理學實驗(2)', 'include_exact'),
  ('dept-elec-required', '普通化學', 'include_exact'),
  ('dept-elec-required', '普通化學實驗', 'include_exact'),
  ('dept-elec-required', '計算機概論', 'include_exact'),
  ('dept-elec-required', '邏輯設計', 'include_exact'),
  ('dept-elec-required', '電路學(1)', 'include_exact'),
  ('dept-elec-required', '工程數學(線性代數)', 'include_exact'),
  ('dept-elec-required', '程式設計', 'include_exact'),
  ('dept-elec-required', '電路學(2)', 'include_exact'),
  ('dept-elec-required', '電子學(1)', 'include_exact'),
  ('dept-elec-required', '電子學(2)', 'include_exact'),
  ('dept-elec-required', '電子電路實驗(1)', 'include_exact'),
  ('dept-elec-required', '電子電路實驗(2)', 'include_exact'),
  ('dept-elec-required', '工程數學(微分方程)', 'include_exact'),
  ('dept-elec-required', '近代物理', 'include_exact'),
  ('dept-elec-required', '電子工程概論', 'include_exact'),
  ('dept-elec-required', '半導體元件物理導論', 'include_exact'),
  ('dept-elec-required', '電磁學(1)', 'include_exact'),
  ('dept-elec-required', '電磁學(2)', 'include_exact'),
  ('dept-elec-required', '電子學(3)', 'include_exact'),
  ('dept-elec-required', '超大型積體電路設計導論', 'include_exact'),
  ('dept-elec-required', '電子電路實驗(3)', 'include_exact'),
  ('dept-elec-required', '專題研究(1)', 'include_exact'),
  ('dept-elec-required', '專題研究(2)', 'include_exact');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-elec-elective', 'elec', '112+', '系選修（至少 24 學分）；2 個領域各 9 學分', 'domains', 24, 2, 9, 1, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '選修 35 學分：系選修至少 24 學分（四大領域選二，每領域至少 9 學分，含一門選修實驗課），他系至多 11 學分；企業實習至多承認 6 學分。');
INSERT OR IGNORE INTO rule_categories(rule_id, category) VALUES ('dept-elec-elective', '系定選修'), ('dept-elec-elective', '系選修'), ('dept-elec-elective', '專業選修');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-elec-elective', 'd1', '共同選修', 0);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-elec-elective', 'd1', '英文口說與報告(1)'),
  ('dept-elec-elective', 'd1', '英文口說與報告(2)'),
  ('dept-elec-elective', 'd1', '電子學(1)演練(1)'),
  ('dept-elec-elective', 'd1', '海外研習'),
  ('dept-elec-elective', 'd1', '校外實習'),
  ('dept-elec-elective', 'd1', '企業實習(1)'),
  ('dept-elec-elective', 'd1', '企業實習(2)');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-elec-elective', 'd2', '高頻通訊電子領域', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-elec-elective', 'd2', '訊號與系統'),
  ('dept-elec-elective', 'd2', '向量分析與複變函數'),
  ('dept-elec-elective', 'd2', '印刷電路板之系統整合設計暨實作'),
  ('dept-elec-elective', 'd2', '通訊原理'),
  ('dept-elec-elective', 'd2', '數值方法'),
  ('dept-elec-elective', 'd2', '通訊電子學'),
  ('dept-elec-elective', 'd2', '通訊設計實驗'),
  ('dept-elec-elective', 'd2', '數位通訊'),
  ('dept-elec-elective', 'd2', '工程數學(機率與統計)'),
  ('dept-elec-elective', 'd2', '電波工程實驗'),
  ('dept-elec-elective', 'd2', '類比積體電路實作'),
  ('dept-elec-elective', 'd2', '通訊積體電路設計'),
  ('dept-elec-elective', 'd2', '電波工程'),
  ('dept-elec-elective', 'd2', '光纖通訊'),
  ('dept-elec-elective', 'd2', '高頻電路設計');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-elec-elective', 'd3', '人工智慧與晶片系統領域', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-elec-elective', 'd3', '創意生醫感測電子實驗'),
  ('dept-elec-elective', 'd3', 'FPGA實作'),
  ('dept-elec-elective', 'd3', '資料結構'),
  ('dept-elec-elective', 'd3', '數位系統設計'),
  ('dept-elec-elective', 'd3', '數位系統設計實驗'),
  ('dept-elec-elective', 'd3', '計算機組織'),
  ('dept-elec-elective', 'd3', '訊號與系統'),
  ('dept-elec-elective', 'd3', '向量分析與複變函數'),
  ('dept-elec-elective', 'd3', '印刷電路板之系統整合設計暨實作'),
  ('dept-elec-elective', 'd3', '微處理機'),
  ('dept-elec-elective', 'd3', '通訊原理'),
  ('dept-elec-elective', 'd3', '數位訊號處理'),
  ('dept-elec-elective', 'd3', '數值方法'),
  ('dept-elec-elective', 'd3', '積體電路設計實驗'),
  ('dept-elec-elective', 'd3', '微處理機實驗'),
  ('dept-elec-elective', 'd3', '工程數學(機率與統計)'),
  ('dept-elec-elective', 'd3', '電波工程實驗'),
  ('dept-elec-elective', 'd3', '嵌入式系統設計與實作'),
  ('dept-elec-elective', 'd3', '類比積體電路實作'),
  ('dept-elec-elective', 'd3', '類比積體電路'),
  ('dept-elec-elective', 'd3', '通訊積體電路設計'),
  ('dept-elec-elective', 'd3', 'DIP設計概論');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-elec-elective', 'd4', '奈米材料製程領域', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-elec-elective', 'd4', '創意生醫感測電子實驗'),
  ('dept-elec-elective', 'd4', '材料科學導論'),
  ('dept-elec-elective', 'd4', '固態物理導論'),
  ('dept-elec-elective', 'd4', '向量分析與複變函數'),
  ('dept-elec-elective', 'd4', '材料結構與特性'),
  ('dept-elec-elective', 'd4', '光電材料'),
  ('dept-elec-elective', 'd4', '半導體實驗'),
  ('dept-elec-elective', 'd4', '半導體製程'),
  ('dept-elec-elective', 'd4', '工程數學(機率與統計)'),
  ('dept-elec-elective', 'd4', '半導體元件設計'),
  ('dept-elec-elective', 'd4', '電路板基礎工程'),
  ('dept-elec-elective', 'd4', '數值方法'),
  ('dept-elec-elective', 'd4', '量子物理');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-elec-elective', 'd5', '綠能照明領域', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-elec-elective', 'd5', '材料科學導論'),
  ('dept-elec-elective', 'd5', '固態物理導論'),
  ('dept-elec-elective', 'd5', '材料結構與特性'),
  ('dept-elec-elective', 'd5', '光電材料'),
  ('dept-elec-elective', 'd5', '半導體實驗'),
  ('dept-elec-elective', 'd5', '半導體製程'),
  ('dept-elec-elective', 'd5', '工程數學(機率與統計)'),
  ('dept-elec-elective', 'd5', '電路板基礎工程'),
  ('dept-elec-elective', 'd5', '數值方法'),
  ('dept-elec-elective', 'd5', '量子物理'),
  ('dept-elec-elective', 'd5', '光學');

-- 人工智慧學系
INSERT OR IGNORE INTO departments(id, name) VALUES ('ai', '人工智慧學系');
INSERT OR IGNORE INTO department_aliases(department_id, alias) VALUES ('ai', '人工智慧系');
INSERT OR IGNORE INTO department_aliases(department_id, alias) VALUES ('ai', '人工智慧學系');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-ai-total', 'ai', '112+', '畢業總學分', 'total', 128, 0, 0, 0, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '115 學年度入學必選修科目表；112–114 入學請以當年科目表覆核');
INSERT OR IGNORE INTO rule_replaces(rule_id, replaced_rule_id) VALUES ('dept-ai-total', 'total');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-ai-required', 'ai', '112+', '系定必修', 'credits', 61, 0, 0, 0, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '115 學年度入學必選修科目表；112–114 入學請以當年科目表覆核');
INSERT OR IGNORE INTO rule_categories(rule_id, category) VALUES ('dept-ai-required', '系定必修'), ('dept-ai-required', '系必修'), ('dept-ai-required', '專業必修');
INSERT OR IGNORE INTO rule_courses(rule_id, course_name, mode) VALUES
  ('dept-ai-required', '程式設計', 'include_exact'),
  ('dept-ai-required', '智慧計算導論', 'include_exact'),
  ('dept-ai-required', '離散數學', 'include_exact'),
  ('dept-ai-required', 'AI程式語言', 'include_exact'),
  ('dept-ai-required', '微積分', 'include_exact'),
  ('dept-ai-required', '物件導向程式設計', 'include_exact'),
  ('dept-ai-required', '人工智慧應用實務', 'include_exact'),
  ('dept-ai-required', '線性代數', 'include_exact'),
  ('dept-ai-required', '資料結構與演算法', 'include_exact'),
  ('dept-ai-required', '資料探勘', 'include_exact'),
  ('dept-ai-required', '機率與統計', 'include_exact'),
  ('dept-ai-required', '機器學習', 'include_exact'),
  ('dept-ai-required', '演算法設計', 'include_exact'),
  ('dept-ai-required', '專題研究(1)', 'include_exact'),
  ('dept-ai-required', '專題研究(2)', 'include_exact'),
  ('dept-ai-required', '電腦視覺', 'include_exact'),
  ('dept-ai-required', '資料分析', 'include_exact'),
  ('dept-ai-required', '深度學習', 'include_exact'),
  ('dept-ai-required', '人工智慧講座', 'include_exact'),
  ('dept-ai-required', '雲端系統', 'include_exact'),
  ('dept-ai-required', '自然語言處理與應用', 'include_exact'),
  ('dept-ai-required', '資訊安全', 'include_exact'),
  ('dept-ai-required', '專題研究(3)', 'include_exact');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-ai-elective', 'ai', '112+', '系選修（至少 33 學分）', 'credits', 33, 0, 0, 1, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '選修 43 學分：本系選修至少 33 學分，他系至多 10 學分；普通物理學／有機化學／普通生物學三選一；資工系大三以上課程至多認列 12 學分。通識 25 學分（AI程式語言抵免 1 學分後共 24）。');
INSERT OR IGNORE INTO rule_categories(rule_id, category) VALUES ('dept-ai-elective', '系定選修'), ('dept-ai-elective', '系選修'), ('dept-ai-elective', '專業選修');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-ai-elective', 'd1', '系選修', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-ai-elective', 'd1', '普通物理學'),
  ('dept-ai-elective', 'd1', '有機化學'),
  ('dept-ai-elective', 'd1', '普通生物學'),
  ('dept-ai-elective', 'd1', '計算機概論'),
  ('dept-ai-elective', 'd1', '行動應用程式開發'),
  ('dept-ai-elective', 'd1', '大腦與認知科學'),
  ('dept-ai-elective', 'd1', 'Web應用程式開發'),
  ('dept-ai-elective', 'd1', '計算機網路'),
  ('dept-ai-elective', 'd1', '人體疾病概論'),
  ('dept-ai-elective', 'd1', '體學概論'),
  ('dept-ai-elective', 'd1', '平行程式設計'),
  ('dept-ai-elective', 'd1', '作業系統'),
  ('dept-ai-elective', 'd1', '虛擬與擴充實境'),
  ('dept-ai-elective', 'd1', '健康資料管理與分析'),
  ('dept-ai-elective', 'd1', '語音處理'),
  ('dept-ai-elective', 'd1', '實習(1)'),
  ('dept-ai-elective', 'd1', '實習(2)'),
  ('dept-ai-elective', 'd1', '海外研讀'),
  ('dept-ai-elective', 'd1', '深度學習專題'),
  ('dept-ai-elective', 'd1', '資訊檢索與擷取');

-- 資訊工程學系
INSERT OR IGNORE INTO departments(id, name) VALUES ('cs', '資訊工程學系');
INSERT OR IGNORE INTO department_aliases(department_id, alias) VALUES ('cs', '資工系');
INSERT OR IGNORE INTO department_aliases(department_id, alias) VALUES ('cs', '資訊工程');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-cs-total', 'cs', '115+', '畢業總學分', 'total', 128, 0, 0, 0, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '115 學年度入學必選修科目表');
INSERT OR IGNORE INTO rule_replaces(rule_id, replaced_rule_id) VALUES ('dept-cs-total', 'total');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-cs-required', 'cs', '115+', '系定必修', 'credits', 64, 0, 0, 0, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '115 學年度入學必選修科目表');
INSERT OR IGNORE INTO rule_categories(rule_id, category) VALUES ('dept-cs-required', '系定必修'), ('dept-cs-required', '系必修'), ('dept-cs-required', '專業必修');
INSERT OR IGNORE INTO rule_courses(rule_id, course_name, mode) VALUES
  ('dept-cs-required', '微積分(1)', 'include_exact'),
  ('dept-cs-required', '微積分(2)', 'include_exact'),
  ('dept-cs-required', '普通物理學(1)', 'include_exact'),
  ('dept-cs-required', '普通物理學(2)', 'include_exact'),
  ('dept-cs-required', '普通物理學實驗(1)', 'include_exact'),
  ('dept-cs-required', '普通物理學實驗(2)', 'include_exact'),
  ('dept-cs-required', '計算機概論', 'include_exact'),
  ('dept-cs-required', '程式設計', 'include_exact'),
  ('dept-cs-required', '離散數學', 'include_exact'),
  ('dept-cs-required', '數位電路', 'include_exact'),
  ('dept-cs-required', '數位電路實驗', 'include_exact'),
  ('dept-cs-required', '工程數學', 'include_exact'),
  ('dept-cs-required', '資料結構與演算法', 'include_exact'),
  ('dept-cs-required', '計算機組織', 'include_exact'),
  ('dept-cs-required', '線性代數', 'include_exact'),
  ('dept-cs-required', '系統程式', 'include_exact'),
  ('dept-cs-required', '演算法設計', 'include_exact'),
  ('dept-cs-required', '機率與統計', 'include_exact'),
  ('dept-cs-required', '計算機架構', 'include_exact'),
  ('dept-cs-required', '微算機實驗', 'include_exact'),
  ('dept-cs-required', '作業系統', 'include_exact'),
  ('dept-cs-required', '軟體工程', 'include_exact'),
  ('dept-cs-required', '計算機網路', 'include_exact'),
  ('dept-cs-required', '軟硬體專題(1)', 'include_exact'),
  ('dept-cs-required', '軟硬體專題(2)', 'include_exact'),
  ('dept-cs-required', '軟硬體專題(3)', 'include_exact');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-cs-elective', 'cs', '115+', '系選修（至少 30 學分）；2 個領域各 12 學分', 'domains', 30, 2, 12, 1, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '選修 39 學分：系選修至少 30 學分（四大領域至少二領域、每領域至少 12 學分，一課程僅可擇一領域計算）；他系或學院共構課程至多 9 學分；人工智慧學系大三以上課程至多 12 學分認列「人工智慧」領域。');
INSERT OR IGNORE INTO rule_categories(rule_id, category) VALUES ('dept-cs-elective', '系定選修'), ('dept-cs-elective', '系選修'), ('dept-cs-elective', '專業選修');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-cs-elective', 'd1', '共同選修', 0);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-cs-elective', 'd1', '英語口說與報告(1)'),
  ('dept-cs-elective', 'd1', '英語口說與報告(2)'),
  ('dept-cs-elective', 'd1', '海外研習');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-cs-elective', 'd2', '資訊系統設計', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-cs-elective', 'd2', 'Unix程式設計'),
  ('dept-cs-elective', 'd2', '物件導向軟體設計'),
  ('dept-cs-elective', 'd2', '作業系統實務'),
  ('dept-cs-elective', 'd2', '平行程式設計'),
  ('dept-cs-elective', 'd2', '編譯器設計'),
  ('dept-cs-elective', 'd2', '通訊系統'),
  ('dept-cs-elective', 'd2', '校外實習');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-cs-elective', 'd3', '資訊應用技術', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-cs-elective', 'd3', '訊號與系統'),
  ('dept-cs-elective', 'd3', '資料庫系統設計'),
  ('dept-cs-elective', 'd3', '網頁程式設計'),
  ('dept-cs-elective', 'd3', '計算機圖學'),
  ('dept-cs-elective', 'd3', '多媒體資訊概論'),
  ('dept-cs-elective', 'd3', '生物統計'),
  ('dept-cs-elective', 'd3', '人工智慧'),
  ('dept-cs-elective', 'd3', '校外實習');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-cs-elective', 'd4', '計算機網路技術', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-cs-elective', 'd4', '資料庫系統設計'),
  ('dept-cs-elective', 'd4', '網頁程式設計'),
  ('dept-cs-elective', 'd4', '網路應用軟體設計'),
  ('dept-cs-elective', 'd4', 'Unix程式設計'),
  ('dept-cs-elective', 'd4', '通訊系統'),
  ('dept-cs-elective', 'd4', '平行程式設計'),
  ('dept-cs-elective', 'd4', '校外實習');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-cs-elective', 'd5', '人工智慧', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-cs-elective', 'd5', 'AI程式語言'),
  ('dept-cs-elective', 'd5', '大數據應用'),
  ('dept-cs-elective', 'd5', '智慧感測與識別'),
  ('dept-cs-elective', 'd5', '人工智慧應用於工業4.0'),
  ('dept-cs-elective', 'd5', '深度學習'),
  ('dept-cs-elective', 'd5', 'Unix程式設計'),
  ('dept-cs-elective', 'd5', '人工智慧'),
  ('dept-cs-elective', 'd5', '校外實習');

-- 資訊管理學系
INSERT OR IGNORE INTO departments(id, name) VALUES ('im', '資訊管理學系');
INSERT OR IGNORE INTO department_aliases(department_id, alias) VALUES ('im', '資管系');
INSERT OR IGNORE INTO department_aliases(department_id, alias) VALUES ('im', '資訊管理');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-im-total', 'im', '112+', '畢業總學分', 'total', 128, 0, 0, 0, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '115 學年度入學必選修科目表；112–114 入學請以當年科目表覆核');
INSERT OR IGNORE INTO rule_replaces(rule_id, replaced_rule_id) VALUES ('dept-im-total', 'total');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-im-required', 'im', '112+', '系定必修', 'credits', 61, 0, 0, 0, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '管院共構必修 12 學分 + 系訂必修 49 學分。');
INSERT OR IGNORE INTO rule_categories(rule_id, category) VALUES ('dept-im-required', '系定必修'), ('dept-im-required', '系必修'), ('dept-im-required', '專業必修');
INSERT OR IGNORE INTO rule_courses(rule_id, course_name, mode) VALUES
  ('dept-im-required', '人工智慧語言與產業應用', 'include_exact'),
  ('dept-im-required', '統計學(1)', 'include_exact'),
  ('dept-im-required', '會計學(1)', 'include_exact'),
  ('dept-im-required', '經濟學(1)', 'include_exact'),
  ('dept-im-required', '計算機概論', 'include_exact'),
  ('dept-im-required', '程式設計(1)', 'include_exact'),
  ('dept-im-required', '程式設計(2)', 'include_exact'),
  ('dept-im-required', '微積分', 'include_exact'),
  ('dept-im-required', '統計學(2)', 'include_exact'),
  ('dept-im-required', '企業概論', 'include_exact'),
  ('dept-im-required', '商業溝通', 'include_exact'),
  ('dept-im-required', '資料結構', 'include_exact'),
  ('dept-im-required', '電腦網路', 'include_exact'),
  ('dept-im-required', '資料庫管理', 'include_exact'),
  ('dept-im-required', '網頁程式設計(1)', 'include_exact'),
  ('dept-im-required', '系統分析與設計', 'include_exact'),
  ('dept-im-required', '管理資訊系統', 'include_exact'),
  ('dept-im-required', '資訊倫理與法律', 'include_exact'),
  ('dept-im-required', '畢業專題(1)', 'include_exact'),
  ('dept-im-required', '畢業專題(2)', 'include_exact');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-im-elective', 'im', '112+', '系選修（至少 31 學分）', 'credits', 31, 0, 0, 1, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '系選修 43 學分：系選修至少 31 學分（資管所選修課程可列入），他系至多 12 學分。通識 25 學分（人工智慧語言與產業應用抵免 1 學分）。');
INSERT OR IGNORE INTO rule_categories(rule_id, category) VALUES ('dept-im-elective', '系定選修'), ('dept-im-elective', '系選修'), ('dept-im-elective', '專業選修');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-im-elective', 'd1', '管院共構選修', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-im-elective', 'd1', '實用英文(一)：閱讀與寫作'),
  ('dept-im-elective', 'd1', '實用英文(一)：聽與說'),
  ('dept-im-elective', 'd1', '實用英文(二)：閱讀與寫作'),
  ('dept-im-elective', 'd1', '實用英文(二)：聽與說'),
  ('dept-im-elective', 'd1', '綠色經濟學'),
  ('dept-im-elective', 'd1', '平台策略');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-im-elective', 'd2', '產業實務領域', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-im-elective', 'd2', '資訊管理專題實作(1)'),
  ('dept-im-elective', 'd2', '資訊管理專題實作(2)'),
  ('dept-im-elective', 'd2', '校外實習'),
  ('dept-im-elective', 'd2', '企業實習'),
  ('dept-im-elective', 'd2', '台塑企業實習');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-im-elective', 'd3', '企業管理領域', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-im-elective', 'd3', '資訊管理導論'),
  ('dept-im-elective', 'd3', '行銷管理'),
  ('dept-im-elective', 'd3', '生產與作業管理'),
  ('dept-im-elective', 'd3', '人力資源管理'),
  ('dept-im-elective', 'd3', '物流與供應鏈管理'),
  ('dept-im-elective', 'd3', '財務管理'),
  ('dept-im-elective', 'd3', '專案管理'),
  ('dept-im-elective', 'd3', '管理科學'),
  ('dept-im-elective', 'd3', '服務科學與管理'),
  ('dept-im-elective', 'd3', '數位轉型全球觀點'),
  ('dept-im-elective', 'd3', '精實供應鏈管理'),
  ('dept-im-elective', 'd3', '知識管理');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-im-elective', 'd4', '企業資訊應用領域', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-im-elective', 'd4', '網路行銷'),
  ('dept-im-elective', 'd4', '電子商務'),
  ('dept-im-elective', 'd4', '程式交易'),
  ('dept-im-elective', 'd4', '顧客關係管理與商業智慧'),
  ('dept-im-elective', 'd4', '大數據應用與電子商務'),
  ('dept-im-elective', 'd4', '企業資源規劃'),
  ('dept-im-elective', 'd4', '數位行銷');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-im-elective', 'd5', '資訊技術領域', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-im-elective', 'd5', '資訊技術實務'),
  ('dept-im-elective', 'd5', '資訊科技專業詞彙'),
  ('dept-im-elective', 'd5', 'C語言程式設計'),
  ('dept-im-elective', 'd5', '行動裝置應用程式設計'),
  ('dept-im-elective', 'd5', '物聯網概論'),
  ('dept-im-elective', 'd5', '網路系統管理實務'),
  ('dept-im-elective', 'd5', '網頁程式設計(2)'),
  ('dept-im-elective', 'd5', '作業系統'),
  ('dept-im-elective', 'd5', '企業網站開發'),
  ('dept-im-elective', 'd5', '醫療資訊交換實務'),
  ('dept-im-elective', 'd5', '醫療資訊系統分析'),
  ('dept-im-elective', 'd5', '銀行金融資訊系統實務'),
  ('dept-im-elective', 'd5', '銀行金融資訊系統分析');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-im-elective', 'd6', '資通訊安全領域', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-im-elective', 'd6', '資訊安全導論'),
  ('dept-im-elective', 'd6', '資訊系統稽核與管理'),
  ('dept-im-elective', 'd6', '區塊鏈實務與應用'),
  ('dept-im-elective', 'd6', '網路安全'),
  ('dept-im-elective', 'd6', '網路攻防技術與應用'),
  ('dept-im-elective', 'd6', '醫療系統安全'),
  ('dept-im-elective', 'd6', '數位鑑識');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-im-elective', 'd7', '數據創新與智能互動領域', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-im-elective', 'd7', '應用統計學'),
  ('dept-im-elective', 'd7', '資料視覺化'),
  ('dept-im-elective', 'd7', '雲端機器學習'),
  ('dept-im-elective', 'd7', '數據擷取與應用'),
  ('dept-im-elective', 'd7', '智能機器互動設計'),
  ('dept-im-elective', 'd7', '數據程式案例研析'),
  ('dept-im-elective', 'd7', '數據處理基礎'),
  ('dept-im-elective', 'd7', '資訊科技使用者調查法'),
  ('dept-im-elective', 'd7', '大數據分析方法'),
  ('dept-im-elective', 'd7', '資料庫程式規劃'),
  ('dept-im-elective', 'd7', '非關聯式資料庫'),
  ('dept-im-elective', 'd7', '網頁與文字探勘'),
  ('dept-im-elective', 'd7', '人工智慧之提示工程應用與分析'),
  ('dept-im-elective', 'd7', '數據管理工具研析'),
  ('dept-im-elective', 'd7', '數據創新與智能互動專題'),
  ('dept-im-elective', 'd7', '大數據處理與分析技術');

-- 工商管理學系
INSERT OR IGNORE INTO departments(id, name) VALUES ('ibm', '工商管理學系');
INSERT OR IGNORE INTO department_aliases(department_id, alias) VALUES ('ibm', '工管系');
INSERT OR IGNORE INTO department_aliases(department_id, alias) VALUES ('ibm', '工商管理');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-ibm-total', 'ibm', '112+', '畢業總學分', 'total', 128, 0, 0, 0, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '115 學年度入學必選修科目表；112–114 入學請以當年科目表覆核');
INSERT OR IGNORE INTO rule_replaces(rule_id, replaced_rule_id) VALUES ('dept-ibm-total', 'total');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-ibm-required', 'ibm', '112+', '系定必修', 'credits', 45, 0, 0, 0, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '管院共構必修 12 學分 + 系必修 33 學分。');
INSERT OR IGNORE INTO rule_categories(rule_id, category) VALUES ('dept-ibm-required', '系定必修'), ('dept-ibm-required', '系必修'), ('dept-ibm-required', '專業必修');
INSERT OR IGNORE INTO rule_courses(rule_id, course_name, mode) VALUES
  ('dept-ibm-required', '經濟學(1)', 'include_exact'),
  ('dept-ibm-required', '會計學(1)', 'include_exact'),
  ('dept-ibm-required', '人工智慧語言與產業應用', 'include_exact'),
  ('dept-ibm-required', '統計學(1)', 'include_exact'),
  ('dept-ibm-required', '微積分', 'include_exact'),
  ('dept-ibm-required', '管理數學', 'include_exact'),
  ('dept-ibm-required', '經濟學(2)', 'include_exact'),
  ('dept-ibm-required', '會計學(2)', 'include_exact'),
  ('dept-ibm-required', '行銷管理', 'include_exact'),
  ('dept-ibm-required', '財務管理', 'include_exact'),
  ('dept-ibm-required', '管理科學模式', 'include_exact'),
  ('dept-ibm-required', '統計學(2)', 'include_exact'),
  ('dept-ibm-required', '資訊管理', 'include_exact'),
  ('dept-ibm-required', '營運管理', 'include_exact'),
  ('dept-ibm-required', '人力資源管理', 'include_exact');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-ibm-elective', 'ibm', '112+', '系選修（至少 32 學分）', 'credits', 32, 0, 0, 1, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '選修 59 學分：系選修至少 32 學分（限本系大學部開設；平台策略可列入），他系至多 27 學分。通識 25 學分（人工智慧語言與產業應用抵免 1 學分後共 24）。各領域選修達 24 學分可申請修畢證書。');
INSERT OR IGNORE INTO rule_categories(rule_id, category) VALUES ('dept-ibm-elective', '系定選修'), ('dept-ibm-elective', '系選修'), ('dept-ibm-elective', '專業選修');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-ibm-elective', 'd1', '管院共構選修', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-ibm-elective', 'd1', '實用英文(1)：聽與說'),
  ('dept-ibm-elective', 'd1', '實用英文(1)：閱讀與寫作'),
  ('dept-ibm-elective', 'd1', '實用英文(2)：聽與說'),
  ('dept-ibm-elective', 'd1', '實用英文(2)：閱讀與寫作'),
  ('dept-ibm-elective', 'd1', '綠色經濟學'),
  ('dept-ibm-elective', 'd1', '平台策略');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-ibm-elective', 'd2', '數智商務領域', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-ibm-elective', 'd2', '企業概論'),
  ('dept-ibm-elective', 'd2', '數位商業模式概論'),
  ('dept-ibm-elective', 'd2', '資料庫管理'),
  ('dept-ibm-elective', 'd2', '資料視覺化與溝通'),
  ('dept-ibm-elective', 'd2', '組織行為'),
  ('dept-ibm-elective', 'd2', '大數據應用與電子商務'),
  ('dept-ibm-elective', 'd2', '資料庫程式規劃'),
  ('dept-ibm-elective', 'd2', '投資學'),
  ('dept-ibm-elective', 'd2', '管理專題研討'),
  ('dept-ibm-elective', 'd2', '職場倫理與溝通'),
  ('dept-ibm-elective', 'd2', '管理會計'),
  ('dept-ibm-elective', 'd2', '衍生性金融商品'),
  ('dept-ibm-elective', 'd2', '數位行銷分析與優化'),
  ('dept-ibm-elective', 'd2', '人力資源與數據分析'),
  ('dept-ibm-elective', 'd2', '智能決策支援與管理'),
  ('dept-ibm-elective', 'd2', '企業實習'),
  ('dept-ibm-elective', 'd2', '專題研究'),
  ('dept-ibm-elective', 'd2', '商業智慧與顧客關係管理'),
  ('dept-ibm-elective', 'd2', '創新創業實務講座'),
  ('dept-ibm-elective', 'd2', '策略管理');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-ibm-elective', 'd3', '工商創業領域', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-ibm-elective', 'd3', '創意思考'),
  ('dept-ibm-elective', 'd3', '企業概論'),
  ('dept-ibm-elective', 'd3', '數位商業模式概論'),
  ('dept-ibm-elective', 'd3', '全球產業分析'),
  ('dept-ibm-elective', 'd3', '社群網路經營'),
  ('dept-ibm-elective', 'd3', '創業家精神'),
  ('dept-ibm-elective', 'd3', '消費者行為'),
  ('dept-ibm-elective', 'd3', '創新設計思考'),
  ('dept-ibm-elective', 'd3', '大數據應用與電子商務'),
  ('dept-ibm-elective', 'd3', '投資學'),
  ('dept-ibm-elective', 'd3', '民法'),
  ('dept-ibm-elective', 'd3', '商事法'),
  ('dept-ibm-elective', 'd3', '職場倫理與溝通'),
  ('dept-ibm-elective', 'd3', '管理專題研討'),
  ('dept-ibm-elective', 'd3', '管理會計'),
  ('dept-ibm-elective', 'd3', '數位行銷分析與優化'),
  ('dept-ibm-elective', 'd3', '企業實習'),
  ('dept-ibm-elective', 'd3', '創業財務'),
  ('dept-ibm-elective', 'd3', '創新創業實務講座');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-ibm-elective', 'd4', '工業管理領域', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-ibm-elective', 'd4', '企業概論'),
  ('dept-ibm-elective', 'd4', '工程經濟'),
  ('dept-ibm-elective', 'd4', '資料科學'),
  ('dept-ibm-elective', 'd4', '創新設計思考'),
  ('dept-ibm-elective', 'd4', '大數據應用與電子商務'),
  ('dept-ibm-elective', 'd4', '供應鏈管理'),
  ('dept-ibm-elective', 'd4', '決策分析'),
  ('dept-ibm-elective', 'd4', '管理專題研討'),
  ('dept-ibm-elective', 'd4', '職場倫理與溝通'),
  ('dept-ibm-elective', 'd4', '管理會計'),
  ('dept-ibm-elective', 'd4', '作業研究'),
  ('dept-ibm-elective', 'd4', '智慧工廠'),
  ('dept-ibm-elective', 'd4', '服務業管理'),
  ('dept-ibm-elective', 'd4', '企業實習'),
  ('dept-ibm-elective', 'd4', '專題研究'),
  ('dept-ibm-elective', 'd4', '創新創業實務講座');

-- 數位金融科技學系
INSERT OR IGNORE INTO departments(id, name) VALUES ('dft', '數位金融科技學系');
INSERT OR IGNORE INTO department_aliases(department_id, alias) VALUES ('dft', '數金系');
INSERT OR IGNORE INTO department_aliases(department_id, alias) VALUES ('dft', '數位金融科技');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-dft-total', 'dft', '112+', '畢業總學分', 'total', 128, 0, 0, 0, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '115 學年度入學必選修科目表；112–114 入學請以當年科目表覆核');
INSERT OR IGNORE INTO rule_replaces(rule_id, replaced_rule_id) VALUES ('dept-dft-total', 'total');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-dft-required', 'dft', '112+', '系定必修', 'credits', 68, 0, 0, 0, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '系必修 56 學分 + 管院共構必修 12 學分。');
INSERT OR IGNORE INTO rule_categories(rule_id, category) VALUES ('dept-dft-required', '系定必修'), ('dept-dft-required', '系必修'), ('dept-dft-required', '專業必修');
INSERT OR IGNORE INTO rule_courses(rule_id, course_name, mode) VALUES
  ('dept-dft-required', '人工智慧語言與產業應用', 'include_exact'),
  ('dept-dft-required', '會計學(1)', 'include_exact'),
  ('dept-dft-required', '經濟學(1)', 'include_exact'),
  ('dept-dft-required', '統計學(1)', 'include_exact'),
  ('dept-dft-required', '微積分', 'include_exact'),
  ('dept-dft-required', '金融市場與機構', 'include_exact'),
  ('dept-dft-required', '金融科技導論', 'include_exact'),
  ('dept-dft-required', '會計學(2)', 'include_exact'),
  ('dept-dft-required', '經濟學(2)', 'include_exact'),
  ('dept-dft-required', 'Python程式設計', 'include_exact'),
  ('dept-dft-required', '財務數學', 'include_exact'),
  ('dept-dft-required', '資料結構', 'include_exact'),
  ('dept-dft-required', '財務管理', 'include_exact'),
  ('dept-dft-required', '貨幣銀行學', 'include_exact'),
  ('dept-dft-required', '資本市場與投資', 'include_exact'),
  ('dept-dft-required', '統計學(2)', 'include_exact'),
  ('dept-dft-required', '區塊鏈技術基礎與應用', 'include_exact'),
  ('dept-dft-required', '理財機器人', 'include_exact'),
  ('dept-dft-required', '金融數位轉型', 'include_exact'),
  ('dept-dft-required', '數位金融工作坊-套利交易', 'include_exact'),
  ('dept-dft-required', '財務金融深度學習', 'include_exact'),
  ('dept-dft-required', '金融數位行銷', 'include_exact'),
  ('dept-dft-required', '數位金融工作坊-金融創新', 'include_exact'),
  ('dept-dft-required', '金融科技APP(1)：開發', 'include_exact'),
  ('dept-dft-required', '數位金融創新模式', 'include_exact'),
  ('dept-dft-required', '法遵科技與風險管理', 'include_exact'),
  ('dept-dft-required', '金融科技APP(2)：專題', 'include_exact');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-dft-elective', 'dft', '112+', '系選修（至少 20 學分）', 'credits', 20, 0, 0, 1, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '選修 36 學分：系選修至少 20 學分（平台策略可列入），他系至多 16 學分。通識 25 學分（人工智慧語言與產業應用抵免 1 學分後共 24）。');
INSERT OR IGNORE INTO rule_categories(rule_id, category) VALUES ('dept-dft-elective', '系定選修'), ('dept-dft-elective', '系選修'), ('dept-dft-elective', '專業選修');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-dft-elective', 'd1', '管院共構選修', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-dft-elective', 'd1', '實用英文(1)：聽與說'),
  ('dept-dft-elective', 'd1', '實用英文(1)：閱讀與寫作'),
  ('dept-dft-elective', 'd1', '實用英文(2)：聽與說'),
  ('dept-dft-elective', 'd1', '實用英文(2)：閱讀與寫作'),
  ('dept-dft-elective', 'd1', '綠色經濟學'),
  ('dept-dft-elective', 'd1', '平台策略');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-dft-elective', 'd2', '財務金融領域', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-dft-elective', 'd2', '企業概論'),
  ('dept-dft-elective', 'd2', '永續金融導論'),
  ('dept-dft-elective', 'd2', '財務報表分析'),
  ('dept-dft-elective', 'd2', '金融創新實務演講'),
  ('dept-dft-elective', 'd2', '財務理論與評價'),
  ('dept-dft-elective', 'd2', '國際金融與投資');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-dft-elective', 'd3', '財務數量領域', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-dft-elective', 'd3', '數量方法與應用');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-dft-elective', 'd4', '財務工程領域', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-dft-elective', 'd4', '資料庫管理'),
  ('dept-dft-elective', 'd4', '衍生性金融商品'),
  ('dept-dft-elective', 'd4', '財務最佳化與模擬'),
  ('dept-dft-elective', 'd4', '財務計算專題');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-dft-elective', 'd5', '金融科技領域', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-dft-elective', 'd5', '資料科學與AI應用'),
  ('dept-dft-elective', 'd5', '程式設計(1)'),
  ('dept-dft-elective', 'd5', '大數據分析方法'),
  ('dept-dft-elective', 'd5', '網頁程式設計(1)'),
  ('dept-dft-elective', 'd5', '物聯網概論'),
  ('dept-dft-elective', 'd5', '演算法'),
  ('dept-dft-elective', 'd5', '行動裝置應用程式設計'),
  ('dept-dft-elective', 'd5', '金融資料探勘與機器學習'),
  ('dept-dft-elective', 'd5', '程式交易演算'),
  ('dept-dft-elective', 'd5', '資訊安全'),
  ('dept-dft-elective', 'd5', '金融產業實習(1)'),
  ('dept-dft-elective', 'd5', '金融產業實習(2)'),
  ('dept-dft-elective', 'd5', '數位金融專題實作');

-- 醫務管理學系
INSERT OR IGNORE INTO departments(id, name) VALUES ('hcm', '醫務管理學系');
INSERT OR IGNORE INTO department_aliases(department_id, alias) VALUES ('hcm', '醫管系');
INSERT OR IGNORE INTO department_aliases(department_id, alias) VALUES ('hcm', '醫務管理');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-hcm-total', 'hcm', '112+', '畢業總學分', 'total', 128, 0, 0, 0, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '115 學年度入學必選修科目表；112–114 入學請以當年科目表覆核');
INSERT OR IGNORE INTO rule_replaces(rule_id, replaced_rule_id) VALUES ('dept-hcm-total', 'total');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-hcm-required', 'hcm', '112+', '系定必修', 'credits', 67, 0, 0, 0, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '系必修 55 學分 + 管院共構必修 12 學分。');
INSERT OR IGNORE INTO rule_categories(rule_id, category) VALUES ('dept-hcm-required', '系定必修'), ('dept-hcm-required', '系必修'), ('dept-hcm-required', '專業必修');
INSERT OR IGNORE INTO rule_courses(rule_id, course_name, mode) VALUES
  ('dept-hcm-required', '會計學(1)', 'include_exact'),
  ('dept-hcm-required', '統計學(1)', 'include_exact'),
  ('dept-hcm-required', '經濟學(1)', 'include_exact'),
  ('dept-hcm-required', '人工智慧語言與產業應用', 'include_exact'),
  ('dept-hcm-required', '微積分', 'include_exact'),
  ('dept-hcm-required', '公共衛生學', 'include_exact'),
  ('dept-hcm-required', '普通心理學', 'include_exact'),
  ('dept-hcm-required', '會計學(2)', 'include_exact'),
  ('dept-hcm-required', '生物醫學詞彙', 'include_exact'),
  ('dept-hcm-required', '醫務管理概論', 'include_exact'),
  ('dept-hcm-required', '統計學(2)', 'include_exact'),
  ('dept-hcm-required', '健康保險制度', 'include_exact'),
  ('dept-hcm-required', '經濟學(2)', 'include_exact'),
  ('dept-hcm-required', '醫院管理', 'include_exact'),
  ('dept-hcm-required', '流行病學導論', 'include_exact'),
  ('dept-hcm-required', '醫療資訊管理', 'include_exact'),
  ('dept-hcm-required', '研究方法', 'include_exact'),
  ('dept-hcm-required', '健康經濟學導論', 'include_exact'),
  ('dept-hcm-required', '專業倫理', 'include_exact'),
  ('dept-hcm-required', '醫院實務', 'include_exact'),
  ('dept-hcm-required', '專案管理', 'include_exact'),
  ('dept-hcm-required', '醫事法規', 'include_exact'),
  ('dept-hcm-required', '智慧醫療管理決策', 'include_exact'),
  ('dept-hcm-required', '健康產業', 'include_exact');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-hcm-elective', 'hcm', '112+', '系選修（至少 26 學分）', 'credits', 26, 0, 0, 1, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '選修 37 學分：系選修至少 26 學分（含管理四選二至少 6 學分），他系至多 11 學分（通識至多 4 學分）。通識 25 學分（人工智慧語言與產業應用抵免 1 學分後共 24）。');
INSERT OR IGNORE INTO rule_categories(rule_id, category) VALUES ('dept-hcm-elective', '系定選修'), ('dept-hcm-elective', '系選修'), ('dept-hcm-elective', '專業選修');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-hcm-elective', 'd1', '管院共構選修', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-hcm-elective', 'd1', '實用英文(1)：聽與說'),
  ('dept-hcm-elective', 'd1', '實用英文(1)：閱讀與寫作'),
  ('dept-hcm-elective', 'd1', '實用英文(2)：聽與說'),
  ('dept-hcm-elective', 'd1', '實用英文(2)：閱讀與寫作'),
  ('dept-hcm-elective', 'd1', '綠色經濟學'),
  ('dept-hcm-elective', 'd1', '平台策略');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-hcm-elective', 'd2', '管理四選二', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-hcm-elective', 'd2', '財務管理'),
  ('dept-hcm-elective', 'd2', '行銷管理'),
  ('dept-hcm-elective', 'd2', '生產與作業管理'),
  ('dept-hcm-elective', 'd2', '人力資源管理');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-hcm-elective', 'd3', '系選修', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-hcm-elective', 'd3', '管理學'),
  ('dept-hcm-elective', 'd3', '設計導論'),
  ('dept-hcm-elective', 'd3', '溝通技巧與表達'),
  ('dept-hcm-elective', 'd3', '英文口語溝通'),
  ('dept-hcm-elective', 'd3', '精神醫學'),
  ('dept-hcm-elective', 'd3', '生物科技與社會'),
  ('dept-hcm-elective', 'd3', '設計思考概論'),
  ('dept-hcm-elective', 'd3', '慢性醫療照護管理'),
  ('dept-hcm-elective', 'd3', '高齡社會學'),
  ('dept-hcm-elective', 'd3', '醫療健康生態系管理實務'),
  ('dept-hcm-elective', 'd3', '專題研究'),
  ('dept-hcm-elective', 'd3', '健康資料管理導論'),
  ('dept-hcm-elective', 'd3', '問卷設計導論'),
  ('dept-hcm-elective', 'd3', '預防醫學'),
  ('dept-hcm-elective', 'd3', '管理科學'),
  ('dept-hcm-elective', 'd3', '生物科技管理概論'),
  ('dept-hcm-elective', 'd3', '實證預防保健服務管理導論'),
  ('dept-hcm-elective', 'd3', '醫療品質管理'),
  ('dept-hcm-elective', 'd3', '資料科學與SAS語言'),
  ('dept-hcm-elective', 'd3', '醫務管理專題研究'),
  ('dept-hcm-elective', 'd3', '畢業專題研究'),
  ('dept-hcm-elective', 'd3', '癌症登記管理'),
  ('dept-hcm-elective', 'd3', '高齡健康照護與福利政策'),
  ('dept-hcm-elective', 'd3', '衛生法規及倫理'),
  ('dept-hcm-elective', 'd3', '國內實習(1)'),
  ('dept-hcm-elective', 'd3', '國際實習(1)'),
  ('dept-hcm-elective', 'd3', '國內實習(2)'),
  ('dept-hcm-elective', 'd3', '國際實習(2)'),
  ('dept-hcm-elective', 'd3', '畢業專題'),
  ('dept-hcm-elective', 'd3', '校外實習'),
  ('dept-hcm-elective', 'd3', '衛生行政與機構管理'),
  ('dept-hcm-elective', 'd3', '醫療產業分析');

-- 工業設計學系
INSERT OR IGNORE INTO departments(id, name) VALUES ('id', '工業設計學系');
INSERT OR IGNORE INTO department_aliases(department_id, alias) VALUES ('id', '工設系');
INSERT OR IGNORE INTO department_aliases(department_id, alias) VALUES ('id', '工業設計');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-id-total', 'id', '112+', '畢業總學分', 'total', 128, 0, 0, 0, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '115 學年度入學必選修科目表；112–114 入學請以當年科目表覆核');
INSERT OR IGNORE INTO rule_replaces(rule_id, replaced_rule_id) VALUES ('dept-id-total', 'total');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-id-required', 'id', '112+', '系定必修', 'credits', 66, 0, 0, 0, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '專業必修 27 + 主軸必修 36（大三主軸二選一：工業設計(1)/跨領域創新設計、工業設計(2)/醫療設計）+ 管院共構必修 3 學分。');
INSERT OR IGNORE INTO rule_categories(rule_id, category) VALUES ('dept-id-required', '系定必修'), ('dept-id-required', '系必修'), ('dept-id-required', '專業必修');
INSERT OR IGNORE INTO rule_courses(rule_id, course_name, mode) VALUES
  ('dept-id-required', '工廠實習', 'include_exact'),
  ('dept-id-required', '校外實習', 'include_exact'),
  ('dept-id-required', '設計素描', 'include_exact'),
  ('dept-id-required', 'AI輔助工業設計', 'include_exact'),
  ('dept-id-required', '圖學', 'include_exact'),
  ('dept-id-required', '電腦輔助工業設計(CAID)', 'include_exact'),
  ('dept-id-required', '電腦繪圖', 'include_exact'),
  ('dept-id-required', '互動媒體設計基礎', 'include_exact'),
  ('dept-id-required', '設計導論', 'include_exact'),
  ('dept-id-required', '設計思考(跨校)', 'include_exact'),
  ('dept-id-required', '基本設計(1)', 'include_exact'),
  ('dept-id-required', '基本設計(2)', 'include_exact'),
  ('dept-id-required', '基本工業設計(1)', 'include_exact'),
  ('dept-id-required', '基本工業設計(2)', 'include_exact'),
  ('dept-id-required', '工業設計(1)', 'include_exact'),
  ('dept-id-required', '工業設計(2)', 'include_exact'),
  ('dept-id-required', '跨領域創新設計', 'include_exact'),
  ('dept-id-required', '醫療設計', 'include_exact'),
  ('dept-id-required', '專題設計(1)', 'include_exact'),
  ('dept-id-required', '專題設計(2)', 'include_exact'),
  ('dept-id-required', '人工智慧語言與產業應用', 'include_exact');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-id-elective', 'id', '112+', '系選修（至少 18 學分）', 'credits', 18, 0, 0, 1, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '選修 38 學分：系選修至少 18 學分，他系至多 20 學分（通識至多 4 學分）。通識 25 學分（人工智慧語言與產業應用抵免 1 學分後共 24）。');
INSERT OR IGNORE INTO rule_categories(rule_id, category) VALUES ('dept-id-elective', '系定選修'), ('dept-id-elective', '系選修'), ('dept-id-elective', '專業選修');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-id-elective', 'd1', '管院共構選修', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-id-elective', 'd1', '實用英文(1)：聽與說'),
  ('dept-id-elective', 'd1', '實用英文(1)：閱讀與寫作'),
  ('dept-id-elective', 'd1', '實用英文(2)：聽與說'),
  ('dept-id-elective', 'd1', '實用英文(2)：閱讀與寫作'),
  ('dept-id-elective', 'd1', '綠色經濟學'),
  ('dept-id-elective', 'd1', '平台策略');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-id-elective', 'd2', '設計共同選修', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-id-elective', 'd2', '表現技法'),
  ('dept-id-elective', 'd2', '模型製作'),
  ('dept-id-elective', 'd2', '視覺介面設計'),
  ('dept-id-elective', 'd2', '國際設計見習'),
  ('dept-id-elective', 'd2', '海外研習'),
  ('dept-id-elective', 'd2', '使用者經驗'),
  ('dept-id-elective', 'd2', '設計方法'),
  ('dept-id-elective', 'd2', '智能創新設計'),
  ('dept-id-elective', 'd2', '互動媒體設計');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-id-elective', 'd3', '工業設計', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-id-elective', 'd3', '人因工程'),
  ('dept-id-elective', 'd3', '立體造型基礎'),
  ('dept-id-elective', 'd3', '設計心理學'),
  ('dept-id-elective', 'd3', '製造程序');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-id-elective', 'd4', '醫療設計', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-id-elective', 'd4', '醫學設計概論'),
  ('dept-id-elective', 'd4', '創意輔具設計'),
  ('dept-id-elective', 'd4', '福祉設計');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-id-elective', 'd5', '跨領域創新創業', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-id-elective', 'd5', '跨領域創新創業概論'),
  ('dept-id-elective', 'd5', '跨領域創新設計講座'),
  ('dept-id-elective', 'd5', '軟硬體設計'),
  ('dept-id-elective', 'd5', '創客實務'),
  ('dept-id-elective', 'd5', '產品設計分析');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-id-elective', 'd6', '設計管理', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-id-elective', 'd6', '設計管理'),
  ('dept-id-elective', 'd6', '消費者行為與設計'),
  ('dept-id-elective', 'd6', '設計調查');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-id-elective', 'd7', '其他', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-id-elective', 'd7', '攝影學'),
  ('dept-id-elective', 'd7', '數位設計美學思維'),
  ('dept-id-elective', 'd7', '珠寶設計'),
  ('dept-id-elective', 'd7', '商業攝影'),
  ('dept-id-elective', 'd7', '印刷設計實務'),
  ('dept-id-elective', 'd7', '作品集設計'),
  ('dept-id-elective', 'd7', '突破設計泥沼：永續思維與AI創新實踐'),
  ('dept-id-elective', 'd7', '交通工具造型設計'),
  ('dept-id-elective', 'd7', '社會設計'),
  ('dept-id-elective', 'd7', '全方位設計與AI管理');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-id-elective', 'd8', '暑假課程', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-id-elective', 'd8', '數位內容產業概論'),
  ('dept-id-elective', 'd8', '數位內容產業應用'),
  ('dept-id-elective', 'd8', '腳本創作'),
  ('dept-id-elective', 'd8', '插畫'),
  ('dept-id-elective', 'd8', '數位內容產業實務'),
  ('dept-id-elective', 'd8', '3D動畫設計'),
  ('dept-id-elective', 'd8', '3D角色設計');

-- 機械工程學系
INSERT OR IGNORE INTO departments(id, name) VALUES ('me', '機械工程學系');
INSERT OR IGNORE INTO department_aliases(department_id, alias) VALUES ('me', '機械系');
INSERT OR IGNORE INTO department_aliases(department_id, alias) VALUES ('me', '機械工程');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-me-total', 'me', '112+', '畢業總學分', 'total', 128, 0, 0, 0, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '115 學年度入學必選修科目表；112–114 入學請以當年科目表覆核');
INSERT OR IGNORE INTO rule_replaces(rule_id, replaced_rule_id) VALUES ('dept-me-total', 'total');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-me-required', 'me', '112+', '系定必修', 'credits', 67, 0, 0, 0, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '115 學年度入學必選修科目表；112–114 入學請以當年科目表覆核');
INSERT OR IGNORE INTO rule_categories(rule_id, category) VALUES ('dept-me-required', '系定必修'), ('dept-me-required', '系必修'), ('dept-me-required', '專業必修');
INSERT OR IGNORE INTO rule_courses(rule_id, course_name, mode) VALUES
  ('dept-me-required', '微積分(1)', 'include_exact'),
  ('dept-me-required', '微積分(2)', 'include_exact'),
  ('dept-me-required', '普通物理學(1)', 'include_exact'),
  ('dept-me-required', '普通物理學(2)', 'include_exact'),
  ('dept-me-required', '普通物理學實驗(1)', 'include_exact'),
  ('dept-me-required', '普通物理學實驗(2)', 'include_exact'),
  ('dept-me-required', '工場實習', 'include_exact'),
  ('dept-me-required', '程式設計', 'include_exact'),
  ('dept-me-required', '工程圖學', 'include_exact'),
  ('dept-me-required', '圖學習作', 'include_exact'),
  ('dept-me-required', '靜力學', 'include_exact'),
  ('dept-me-required', '工程數學(1)', 'include_exact'),
  ('dept-me-required', '工程數學(2)', 'include_exact'),
  ('dept-me-required', '材料力學', 'include_exact'),
  ('dept-me-required', '機械製造', 'include_exact'),
  ('dept-me-required', '電工學', 'include_exact'),
  ('dept-me-required', '動力學', 'include_exact'),
  ('dept-me-required', '熱力學(1)', 'include_exact'),
  ('dept-me-required', '機動學', 'include_exact'),
  ('dept-me-required', '機械材料(1)', 'include_exact'),
  ('dept-me-required', '機械設計(1)', 'include_exact'),
  ('dept-me-required', '流體力學', 'include_exact'),
  ('dept-me-required', '固力與材料實驗', 'include_exact'),
  ('dept-me-required', '自動控制(1)', 'include_exact'),
  ('dept-me-required', '機電整合實驗', 'include_exact'),
  ('dept-me-required', '熱傳學', 'include_exact'),
  ('dept-me-required', '專題研究(1)', 'include_exact'),
  ('dept-me-required', '熱流與能源實驗', 'include_exact'),
  ('dept-me-required', '專題研究(2)', 'include_exact');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-me-elective', 'me', '112+', '系選修（至少 27 學分）', 'credits', 27, 0, 0, 1, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '選修 36 學分：系選修至少 27 學分（領域專業選修、其他專業選修及本系碩士班課程），他系至多 9 學分（學院共構選修列入他系）。');
INSERT OR IGNORE INTO rule_categories(rule_id, category) VALUES ('dept-me-elective', '系定選修'), ('dept-me-elective', '系選修'), ('dept-me-elective', '專業選修');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-me-elective', 'd1', '機械設計領域', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-me-elective', 'd1', '程式設計實務應用'),
  ('dept-me-elective', 'd1', '電腦機械製圖'),
  ('dept-me-elective', 'd1', '電子學'),
  ('dept-me-elective', 'd1', '電腦輔助工程分析'),
  ('dept-me-elective', 'd1', '自動控制(2)'),
  ('dept-me-elective', 'd1', '機械設計(2)');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-me-elective', 'd2', '精密製造領域', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-me-elective', 'd2', '高分子材料與加工'),
  ('dept-me-elective', 'd2', '銲接學'),
  ('dept-me-elective', 'd2', '校外實習');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-me-elective', 'd3', '熱流領域', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-me-elective', 'd3', '程式設計實務應用'),
  ('dept-me-elective', 'd3', '熱力學(2)'),
  ('dept-me-elective', 'd3', '內燃機'),
  ('dept-me-elective', 'd3', '工程數學(3)'),
  ('dept-me-elective', 'd3', '汽車學');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-me-elective', 'd4', '其他專業選修', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-me-elective', 'd4', '超大型積體電路設計導論'),
  ('dept-me-elective', 'd4', '積體電路設計實驗'),
  ('dept-me-elective', 'd4', '海外研習'),
  ('dept-me-elective', 'd4', '學士專題研究(1)'),
  ('dept-me-elective', 'd4', '學士專題研究(2)'),
  ('dept-me-elective', 'd4', '專題研究(3)'),
  ('dept-me-elective', 'd4', '學士專題研究(3)');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-me-elective', 'd5', '學院共構選修', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-me-elective', 'd5', '英語口說與報告(1)'),
  ('dept-me-elective', 'd5', '英語口說與報告(2)');

-- 化工與材料工程學系
INSERT OR IGNORE INTO departments(id, name) VALUES ('cme', '化工與材料工程學系');
INSERT OR IGNORE INTO department_aliases(department_id, alias) VALUES ('cme', '化材系');
INSERT OR IGNORE INTO department_aliases(department_id, alias) VALUES ('cme', '化工與材料工程');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-cme-total', 'cme', '112+', '畢業總學分', 'total', 128, 0, 0, 0, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '115 學年度入學必選修科目表；112–114 入學請以當年科目表覆核');
INSERT OR IGNORE INTO rule_replaces(rule_id, replaced_rule_id) VALUES ('dept-cme-total', 'total');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-cme-required', 'cme', '112+', '系定必修', 'credits', 82, 0, 0, 0, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '共同必修 69 學分 + 分組必修 13 學分（化學工程組：有機化學(2)、熱力學、程序控制、單元操作與輸送現象(2)、化學工程實驗(2)；材料工程組：電子材料、材料熱力學、結晶學與繞射概論、計算材料科學、材料工程實驗(2)）。');
INSERT OR IGNORE INTO rule_categories(rule_id, category) VALUES ('dept-cme-required', '系定必修'), ('dept-cme-required', '系必修'), ('dept-cme-required', '專業必修');
INSERT OR IGNORE INTO rule_courses(rule_id, course_name, mode) VALUES
  ('dept-cme-required', '微積分(1)', 'include_exact'),
  ('dept-cme-required', '微積分(2)', 'include_exact'),
  ('dept-cme-required', '普通物理學(1)', 'include_exact'),
  ('dept-cme-required', '普通物理學(2)', 'include_exact'),
  ('dept-cme-required', '普通化學(1)', 'include_exact'),
  ('dept-cme-required', '普通化學(2)', 'include_exact'),
  ('dept-cme-required', '普通化學實驗(1)', 'include_exact'),
  ('dept-cme-required', '普通化學實驗(2)', 'include_exact'),
  ('dept-cme-required', '化工與材料工程概論', 'include_exact'),
  ('dept-cme-required', '計算機程式', 'include_exact'),
  ('dept-cme-required', '質能平衡', 'include_exact'),
  ('dept-cme-required', '普通物理學實驗', 'include_exact'),
  ('dept-cme-required', '工程數學(1)', 'include_exact'),
  ('dept-cme-required', '工程數學(2)', 'include_exact'),
  ('dept-cme-required', '物理化學(1)', 'include_exact'),
  ('dept-cme-required', '物理化學(2)', 'include_exact'),
  ('dept-cme-required', '材料工程(1)', 'include_exact'),
  ('dept-cme-required', '材料工程(2)', 'include_exact'),
  ('dept-cme-required', '有機化學(1)', 'include_exact'),
  ('dept-cme-required', '有機化學實驗', 'include_exact'),
  ('dept-cme-required', '單元操作與輸送現象(1)', 'include_exact'),
  ('dept-cme-required', '儀器分析', 'include_exact'),
  ('dept-cme-required', '材料工程實驗(1)', 'include_exact'),
  ('dept-cme-required', '物理化學實驗', 'include_exact'),
  ('dept-cme-required', '反應工程', 'include_exact'),
  ('dept-cme-required', '化學工程實驗(1)', 'include_exact'),
  ('dept-cme-required', '儀器分析實驗', 'include_exact'),
  ('dept-cme-required', '專題研究(1)', 'include_exact'),
  ('dept-cme-required', '程序設計', 'include_exact'),
  ('dept-cme-required', '反應工程實驗', 'include_exact'),
  ('dept-cme-required', '有機化學(2)', 'include_exact'),
  ('dept-cme-required', '熱力學', 'include_exact'),
  ('dept-cme-required', '程序控制', 'include_exact'),
  ('dept-cme-required', '單元操作與輸送現象(2)', 'include_exact'),
  ('dept-cme-required', '化學工程實驗(2)', 'include_exact'),
  ('dept-cme-required', '電子材料', 'include_exact'),
  ('dept-cme-required', '材料熱力學', 'include_exact'),
  ('dept-cme-required', '結晶學與繞射概論', 'include_exact'),
  ('dept-cme-required', '計算材料科學', 'include_exact'),
  ('dept-cme-required', '材料工程實驗(2)', 'include_exact');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-cme-elective', 'cme', '112+', '系選修（至少 18 學分）', 'credits', 18, 0, 0, 1, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '選修 21 學分：系選修至少 18 學分（化工組至少選綠色製程及生化科技 5 門，含單元操作與輸送現象(3)；材料組至少選材料科技 5 門），他系至多 3 學分（學院共構列入他系）。');
INSERT OR IGNORE INTO rule_categories(rule_id, category) VALUES ('dept-cme-elective', '系定選修'), ('dept-cme-elective', '系選修'), ('dept-cme-elective', '專業選修');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-cme-elective', 'd1', '核心選修', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-cme-elective', 'd1', '基礎微積分與應用(1)'),
  ('dept-cme-elective', 'd1', '基礎微積分與應用(2)'),
  ('dept-cme-elective', 'd1', '專題研究(2)'),
  ('dept-cme-elective', 'd1', '專題研究(3)'),
  ('dept-cme-elective', 'd1', '學士論文(1)'),
  ('dept-cme-elective', 'd1', '學士論文(2)'),
  ('dept-cme-elective', 'd1', '海外研習'),
  ('dept-cme-elective', 'd1', '校外實習'),
  ('dept-cme-elective', 'd1', '化工產業實務專題講座');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-cme-elective', 'd2', '學院共構選修', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-cme-elective', 'd2', '英語口說與報告(1)'),
  ('dept-cme-elective', 'd2', '英語口說與報告(2)');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-cme-elective', 'd3', '綠色製程', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-cme-elective', 'd3', '數值方法與分析'),
  ('dept-cme-elective', 'd3', '工程統計'),
  ('dept-cme-elective', 'd3', '環保政策與技術'),
  ('dept-cme-elective', 'd3', '工業安全衛生'),
  ('dept-cme-elective', 'd3', '環境工程(1)'),
  ('dept-cme-elective', 'd3', '環境工程(2)'),
  ('dept-cme-elective', 'd3', '電化學'),
  ('dept-cme-elective', 'd3', '化工應用數學'),
  ('dept-cme-elective', 'd3', '單元操作與輸送現象(3)');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-cme-elective', 'd4', '生化科技', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-cme-elective', 'd4', '生化科技'),
  ('dept-cme-elective', 'd4', '生物化學'),
  ('dept-cme-elective', 'd4', '生物技術特論');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-cme-elective', 'd5', '材料科技', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-cme-elective', 'd5', '奈米材料導論'),
  ('dept-cme-elective', 'd5', '奈米粉體合成與應用'),
  ('dept-cme-elective', 'd5', '電池材料與分析實作'),
  ('dept-cme-elective', 'd5', '高分子化學'),
  ('dept-cme-elective', 'd5', '固態材料學'),
  ('dept-cme-elective', 'd5', '光電材料'),
  ('dept-cme-elective', 'd5', '高分子物理'),
  ('dept-cme-elective', 'd5', '電池組裝與分析實作'),
  ('dept-cme-elective', 'd5', '鋰電池產業實務專題講座');

-- 生物醫學工程學系
INSERT OR IGNORE INTO departments(id, name) VALUES ('bme', '生物醫學工程學系');
INSERT OR IGNORE INTO department_aliases(department_id, alias) VALUES ('bme', '醫工系');
INSERT OR IGNORE INTO department_aliases(department_id, alias) VALUES ('bme', '生物醫學工程');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-bme-total', 'bme', '112+', '畢業總學分', 'total', 128, 0, 0, 0, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '115 學年度入學必選修科目表；112–114 入學請以當年科目表覆核');
INSERT OR IGNORE INTO rule_replaces(rule_id, replaced_rule_id) VALUES ('dept-bme-total', 'total');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-bme-required', 'bme', '112+', '系定必修', 'credits', 61, 0, 0, 0, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '115 學年度入學必選修科目表；112–114 入學請以當年科目表覆核');
INSERT OR IGNORE INTO rule_categories(rule_id, category) VALUES ('dept-bme-required', '系定必修'), ('dept-bme-required', '系必修'), ('dept-bme-required', '專業必修');
INSERT OR IGNORE INTO rule_courses(rule_id, course_name, mode) VALUES
  ('dept-bme-required', '微積分(1)', 'include_exact'),
  ('dept-bme-required', '普通物理學', 'include_exact'),
  ('dept-bme-required', '普通物理學實驗', 'include_exact'),
  ('dept-bme-required', '材料科學導論', 'include_exact'),
  ('dept-bme-required', '計算機概論', 'include_exact'),
  ('dept-bme-required', '醫工概論-創意實作(1)', 'include_exact'),
  ('dept-bme-required', '醫工概論-創意實作(2)', 'include_exact'),
  ('dept-bme-required', '微積分(2)', 'include_exact'),
  ('dept-bme-required', '普通化學', 'include_exact'),
  ('dept-bme-required', '普通化學實驗', 'include_exact'),
  ('dept-bme-required', '普通生物學', 'include_exact'),
  ('dept-bme-required', '普通生物學實驗', 'include_exact'),
  ('dept-bme-required', '電路學(1)', 'include_exact'),
  ('dept-bme-required', '工程數學(微分方程)', 'include_exact'),
  ('dept-bme-required', '工程力學', 'include_exact'),
  ('dept-bme-required', '生物統計學', 'include_exact'),
  ('dept-bme-required', '解剖學', 'include_exact'),
  ('dept-bme-required', '電路學實驗', 'include_exact'),
  ('dept-bme-required', '電子學(1)', 'include_exact'),
  ('dept-bme-required', '工程數學(線性代數)', 'include_exact'),
  ('dept-bme-required', '電子學實驗', 'include_exact'),
  ('dept-bme-required', '生理學', 'include_exact'),
  ('dept-bme-required', '研究方法', 'include_exact'),
  ('dept-bme-required', '專題研究(1)', 'include_exact'),
  ('dept-bme-required', '基礎細胞分子生物學', 'include_exact'),
  ('dept-bme-required', '生理學實驗', 'include_exact'),
  ('dept-bme-required', '專題研究(2)', 'include_exact'),
  ('dept-bme-required', '臨床工程概論', 'include_exact'),
  ('dept-bme-required', '醫材專利與法規', 'include_exact'),
  ('dept-bme-required', '生醫科技創新設計', 'include_exact');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-bme-elective', 'bme', '112+', '系選修（至少 30 學分）；1 個領域各 21 學分', 'domains', 30, 1, 21, 1, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '選修 42 學分：含必選三選一（學士論文／企業實習／海外研習）；系選修至少 30 學分，其中單一核心專業領域至少 21 學分（一課程僅可擇一領域計算）；外系至多 12 學分（學院共構列入外系）。');
INSERT OR IGNORE INTO rule_categories(rule_id, category) VALUES ('dept-bme-elective', '系定選修'), ('dept-bme-elective', '系選修'), ('dept-bme-elective', '專業選修');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-bme-elective', 'd1', '必選（三選一）', 0);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-bme-elective', 'd1', '學士論文'),
  ('dept-bme-elective', 'd1', '企業實習'),
  ('dept-bme-elective', 'd1', '海外研習');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-bme-elective', 'd2', '學院共構選修', 0);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-bme-elective', 'd2', '英語口說與報告(1)'),
  ('dept-bme-elective', 'd2', '英語口說與報告(2)');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-bme-elective', 'd3', '再生創新醫材領域', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-bme-elective', 'd3', '有機化學(1)'),
  ('dept-bme-elective', 'd3', '生物化學'),
  ('dept-bme-elective', 'd3', '生醫材料概論'),
  ('dept-bme-elective', 'd3', '儀器分析'),
  ('dept-bme-elective', 'd3', '有機化學(2)'),
  ('dept-bme-elective', 'd3', '有機化學實驗'),
  ('dept-bme-elective', 'd3', '生物力學導論'),
  ('dept-bme-elective', 'd3', '高分子材料導論'),
  ('dept-bme-elective', 'd3', '材料力學'),
  ('dept-bme-elective', 'd3', '人因工程概論'),
  ('dept-bme-elective', 'd3', '校外實習');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-bme-elective', 'd4', '精準數位診斷領域', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-bme-elective', 'd4', '程式設計與演算法'),
  ('dept-bme-elective', 'd4', '電路學(2)'),
  ('dept-bme-elective', 'd4', '電子學(2)'),
  ('dept-bme-elective', 'd4', '訊號與系統'),
  ('dept-bme-elective', 'd4', '機器學習概論'),
  ('dept-bme-elective', 'd4', '微流體技術'),
  ('dept-bme-elective', 'd4', '校外實習');

-- 醫學系
INSERT OR IGNORE INTO departments(id, name) VALUES ('med', '醫學系');
INSERT OR IGNORE INTO department_aliases(department_id, alias) VALUES ('med', '醫學系');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-med-total', 'med', '112+', '畢業總學分', 'total', 221, 0, 0, 0, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '115 學年度入學必選修科目表；112–114 入學請以當年科目表覆核');
INSERT OR IGNORE INTO rule_replaces(rule_id, replaced_rule_id) VALUES ('dept-med-total', 'total');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-med-required', 'med', '112+', '系定必修', 'credits', 179, 0, 0, 0, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '必修 179 學分（含校內實習 4、校外實習 66 學分；六年級臨床實習另需於清單內選修 16 學分）。');
INSERT OR IGNORE INTO rule_categories(rule_id, category) VALUES ('dept-med-required', '系定必修'), ('dept-med-required', '系必修'), ('dept-med-required', '專業必修');
INSERT OR IGNORE INTO rule_courses(rule_id, course_name, mode) VALUES
  ('dept-med-required', '生物學(1)', 'include_exact'),
  ('dept-med-required', '有機化學', 'include_exact'),
  ('dept-med-required', '有機化學實驗', 'include_exact'),
  ('dept-med-required', '醫用微積分', 'include_exact'),
  ('dept-med-required', '生物學實驗', 'include_exact'),
  ('dept-med-required', '物理化學(含分析)', 'include_exact'),
  ('dept-med-required', '物理化學實驗(含分析)', 'include_exact'),
  ('dept-med-required', '物理學(含實驗)', 'include_exact'),
  ('dept-med-required', '初步見識醫院(一)', 'include_exact'),
  ('dept-med-required', '醫學英文', 'include_exact'),
  ('dept-med-required', '生物化學', 'include_exact'),
  ('dept-med-required', '生物化學實驗', 'include_exact'),
  ('dept-med-required', '問題導向式基礎醫學分組討論', 'include_exact'),
  ('dept-med-required', '醫學研究導論', 'include_exact'),
  ('dept-med-required', '微生物學', 'include_exact'),
  ('dept-med-required', '免疫學', 'include_exact'),
  ('dept-med-required', '微生物免疫學實驗', 'include_exact'),
  ('dept-med-required', '公共衛生學:流行病學', 'include_exact'),
  ('dept-med-required', '生物統計學', 'include_exact'),
  ('dept-med-required', '初步見識醫院(二)', 'include_exact'),
  ('dept-med-required', '大體解剖學', 'include_exact'),
  ('dept-med-required', '大體解剖學實驗', 'include_exact'),
  ('dept-med-required', '胚胎及發育生物學', 'include_exact'),
  ('dept-med-required', '組織學', 'include_exact'),
  ('dept-med-required', '組織學實驗', 'include_exact'),
  ('dept-med-required', '影像解剖學', 'include_exact'),
  ('dept-med-required', '公共衛生學:環境醫學', 'include_exact'),
  ('dept-med-required', '公共衛生學:預防醫學', 'include_exact'),
  ('dept-med-required', '生理學', 'include_exact'),
  ('dept-med-required', '生理學實驗', 'include_exact'),
  ('dept-med-required', '神經生物學', 'include_exact'),
  ('dept-med-required', '醫學遺傳學', 'include_exact'),
  ('dept-med-required', '寄生蟲學', 'include_exact'),
  ('dept-med-required', '寄生蟲學實驗', 'include_exact'),
  ('dept-med-required', '生死學', 'include_exact'),
  ('dept-med-required', '病理學', 'include_exact'),
  ('dept-med-required', '病理學實驗', 'include_exact'),
  ('dept-med-required', '病態生理學', 'include_exact'),
  ('dept-med-required', '社區醫學', 'include_exact'),
  ('dept-med-required', '藥理學', 'include_exact'),
  ('dept-med-required', '藥理學實驗', 'include_exact'),
  ('dept-med-required', '醫療人文與臨床倫理', 'include_exact'),
  ('dept-med-required', '醫療品質', 'include_exact'),
  ('dept-med-required', '醫療法規', 'include_exact'),
  ('dept-med-required', '臨床診斷學', 'include_exact'),
  ('dept-med-required', '臨床診斷學實習', 'include_exact'),
  ('dept-med-required', '臨床技巧與溝通(含實習)', 'include_exact'),
  ('dept-med-required', '實驗診斷學(含見習)', 'include_exact'),
  ('dept-med-required', '臨床醫學緒論', 'include_exact'),
  ('dept-med-required', '心臟血管學', 'include_exact'),
  ('dept-med-required', '呼吸學', 'include_exact'),
  ('dept-med-required', '消化肝膽學', 'include_exact'),
  ('dept-med-required', '風濕免疫及感染學', 'include_exact'),
  ('dept-med-required', '內分泌學', 'include_exact'),
  ('dept-med-required', '醫學研究與論文寫作(1)', 'include_exact'),
  ('dept-med-required', '腎臟及泌尿學', 'include_exact'),
  ('dept-med-required', '血液及腫瘤學', 'include_exact'),
  ('dept-med-required', '神經、精神及麻醉學', 'include_exact'),
  ('dept-med-required', '臨床神經學', 'include_exact'),
  ('dept-med-required', '精神醫學', 'include_exact'),
  ('dept-med-required', '麻醉科學', 'include_exact'),
  ('dept-med-required', '肌肉骨骼及復健學', 'include_exact'),
  ('dept-med-required', '生殖、發育及成長學', 'include_exact'),
  ('dept-med-required', '婦產科學', 'include_exact'),
  ('dept-med-required', '小兒科學', 'include_exact'),
  ('dept-med-required', '感官學', 'include_exact'),
  ('dept-med-required', '眼科學', 'include_exact'),
  ('dept-med-required', '耳鼻喉科學', 'include_exact'),
  ('dept-med-required', '皮膚科學', 'include_exact'),
  ('dept-med-required', '營養學', 'include_exact'),
  ('dept-med-required', '法醫學', 'include_exact'),
  ('dept-med-required', '醫學研究與論文寫作(2)', 'include_exact'),
  ('dept-med-required', '內科實習', 'include_exact'),
  ('dept-med-required', '外科實習', 'include_exact'),
  ('dept-med-required', '婦產科實習', 'include_exact'),
  ('dept-med-required', '小兒科實習', 'include_exact'),
  ('dept-med-required', '神經內科實習', 'include_exact'),
  ('dept-med-required', '家庭醫學科實習', 'include_exact'),
  ('dept-med-required', '皮膚科學實習', 'include_exact'),
  ('dept-med-required', '急診醫學科實習', 'include_exact'),
  ('dept-med-required', '神經科實習', 'include_exact'),
  ('dept-med-required', '精神科實習', 'include_exact'),
  ('dept-med-required', '影像診療科實習', 'include_exact'),
  ('dept-med-required', '臨床技能測驗(OSCE)', 'include_exact'),
  ('dept-med-required', '耳鼻喉科實習', 'include_exact'),
  ('dept-med-required', '眼科實習', 'include_exact'),
  ('dept-med-required', '麻醉科實習', 'include_exact'),
  ('dept-med-required', '解剖病理科實習', 'include_exact'),
  ('dept-med-required', '檢驗醫學科實習', 'include_exact'),
  ('dept-med-required', '皮膚科實習', 'include_exact'),
  ('dept-med-required', '復健科實習', 'include_exact'),
  ('dept-med-required', '核子醫學科實習', 'include_exact'),
  ('dept-med-required', '放射腫瘤科實習', 'include_exact'),
  ('dept-med-required', '校外專題實習(1)', 'include_exact'),
  ('dept-med-required', '校外專題實習(2)', 'include_exact'),
  ('dept-med-required', '老年醫學臨床實習', 'include_exact');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-med-elective', 'med', '112+', '系選修（至少 13 學分）', 'credits', 13, 0, 0, 1, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '選修 17 學分：系選修至少 13 學分（指定醫學人文選修），他系至多 4 學分。醫學人文核心基礎（*）共 9 學分。');
INSERT OR IGNORE INTO rule_categories(rule_id, category) VALUES ('dept-med-elective', '系定選修'), ('dept-med-elective', '系選修'), ('dept-med-elective', '專業選修');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-med-elective', 'd1', '醫學人文核心基礎', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-med-elective', 'd1', '醫學與哲學'),
  ('dept-med-elective', 'd1', '醫學與歷史'),
  ('dept-med-elective', 'd1', '醫療人類學'),
  ('dept-med-elective', 'd1', '志工參與實作'),
  ('dept-med-elective', 'd1', '行為科學');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-med-elective', 'd2', '醫學人文選修(一)', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-med-elective', 'd2', '醫學人文選修課程(一)'),
  ('dept-med-elective', 'd2', '健康社會學導論'),
  ('dept-med-elective', 'd2', '生命倫理學'),
  ('dept-med-elective', 'd2', '公衛歷史調查');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-med-elective', 'd3', '醫學人文選修(二)', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-med-elective', 'd3', '醫學人文選修課程(二)'),
  ('dept-med-elective', 'd3', '性別與醫療'),
  ('dept-med-elective', 'd3', '語言、敘事與療癒'),
  ('dept-med-elective', 'd3', '生命醫療史專題：士人與中國文化'),
  ('dept-med-elective', 'd3', '科技、醫療與社會');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-med-elective', 'd4', '其他選修', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-med-elective', 'd4', '生命科學研究'),
  ('dept-med-elective', 'd4', '生物學(2)'),
  ('dept-med-elective', 'd4', '人際關係理論與應用'),
  ('dept-med-elective', 'd4', '細胞與分子系統生物學'),
  ('dept-med-elective', 'd4', '健康照護服務研究：社會與行為科學研究法'),
  ('dept-med-elective', 'd4', '醫用台語'),
  ('dept-med-elective', 'd4', '安寧照護'),
  ('dept-med-elective', 'd4', '心電圖判讀'),
  ('dept-med-elective', 'd4', '基礎重症醫學'),
  ('dept-med-elective', 'd4', '實證醫學'),
  ('dept-med-elective', 'd4', '醫學真菌學概論'),
  ('dept-med-elective', 'd4', '病歷寫作之原理及應用'),
  ('dept-med-elective', 'd4', '急診醫學'),
  ('dept-med-elective', 'd4', '臨床推理'),
  ('dept-med-elective', 'd4', '重點式照護超音波');

-- 醫學科學學士學位學程
INSERT OR IGNORE INTO departments(id, name) VALUES ('ms', '醫學科學學士學位學程');
INSERT OR IGNORE INTO department_aliases(department_id, alias) VALUES ('ms', '醫學科學');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-ms-total', 'ms', '112+', '畢業總學分', 'total', 128, 0, 0, 0, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '115 學年度入學必選修科目表；112–114 入學請以當年科目表覆核');
INSERT OR IGNORE INTO rule_replaces(rule_id, replaced_rule_id) VALUES ('dept-ms-total', 'total');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-ms-required', 'ms', '112+', '系定必修', 'credits', 84, 0, 0, 0, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '115 學年度入學必選修科目表；112–114 入學請以當年科目表覆核');
INSERT OR IGNORE INTO rule_categories(rule_id, category) VALUES ('dept-ms-required', '系定必修'), ('dept-ms-required', '系必修'), ('dept-ms-required', '專業必修');
INSERT OR IGNORE INTO rule_courses(rule_id, course_name, mode) VALUES
  ('dept-ms-required', '生物學(1)', 'include_exact'),
  ('dept-ms-required', '有機化學', 'include_exact'),
  ('dept-ms-required', '有機化學實驗', 'include_exact'),
  ('dept-ms-required', '醫用微積分', 'include_exact'),
  ('dept-ms-required', '生物學實驗', 'include_exact'),
  ('dept-ms-required', '物理化學(含分析)', 'include_exact'),
  ('dept-ms-required', '物理化學實驗(含分析)', 'include_exact'),
  ('dept-ms-required', '物理學(含實驗)', 'include_exact'),
  ('dept-ms-required', '初步見識醫院(一)', 'include_exact'),
  ('dept-ms-required', '醫學英文', 'include_exact'),
  ('dept-ms-required', '生物化學', 'include_exact'),
  ('dept-ms-required', '生物化學實驗', 'include_exact'),
  ('dept-ms-required', '問題導向式基礎醫學分組討論', 'include_exact'),
  ('dept-ms-required', '醫學研究導論', 'include_exact'),
  ('dept-ms-required', '微生物學', 'include_exact'),
  ('dept-ms-required', '免疫學', 'include_exact'),
  ('dept-ms-required', '微生物免疫學實驗', 'include_exact'),
  ('dept-ms-required', '公共衛生學:流行病學', 'include_exact'),
  ('dept-ms-required', '生物統計學', 'include_exact'),
  ('dept-ms-required', '初步見識醫院(二)', 'include_exact'),
  ('dept-ms-required', '大體解剖學', 'include_exact'),
  ('dept-ms-required', '大體解剖學實驗', 'include_exact'),
  ('dept-ms-required', '胚胎及發育生物學', 'include_exact'),
  ('dept-ms-required', '組織學', 'include_exact'),
  ('dept-ms-required', '組織學實驗', 'include_exact'),
  ('dept-ms-required', '影像解剖學', 'include_exact'),
  ('dept-ms-required', '公共衛生學:環境醫學', 'include_exact'),
  ('dept-ms-required', '公共衛生學:預防醫學', 'include_exact'),
  ('dept-ms-required', '生理學', 'include_exact'),
  ('dept-ms-required', '生理學實驗', 'include_exact'),
  ('dept-ms-required', '神經生物學', 'include_exact'),
  ('dept-ms-required', '醫學遺傳學', 'include_exact'),
  ('dept-ms-required', '寄生蟲學', 'include_exact'),
  ('dept-ms-required', '寄生蟲學實驗', 'include_exact'),
  ('dept-ms-required', '生死學', 'include_exact'),
  ('dept-ms-required', '尖端生物技術實驗-分子細胞學', 'include_exact'),
  ('dept-ms-required', '藥理學', 'include_exact'),
  ('dept-ms-required', '藥理學實驗', 'include_exact'),
  ('dept-ms-required', '病態生理學', 'include_exact'),
  ('dept-ms-required', '醫療人文與臨床倫理', 'include_exact'),
  ('dept-ms-required', '分子醫學', 'include_exact'),
  ('dept-ms-required', '生物免疫學', 'include_exact'),
  ('dept-ms-required', '醫療法規', 'include_exact'),
  ('dept-ms-required', '實證醫學', 'include_exact'),
  ('dept-ms-required', '基因體學', 'include_exact');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-ms-elective', 'ms', '112+', '系選修（至少 13 學分）', 'credits', 13, 0, 0, 1, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '選修 19 學分：系選修至少 13 學分（指定醫學人文選修），他系至多 6 學分。');
INSERT OR IGNORE INTO rule_categories(rule_id, category) VALUES ('dept-ms-elective', '系定選修'), ('dept-ms-elective', '系選修'), ('dept-ms-elective', '專業選修');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-ms-elective', 'd1', '醫學人文核心基礎', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-ms-elective', 'd1', '醫學與哲學'),
  ('dept-ms-elective', 'd1', '醫學與歷史'),
  ('dept-ms-elective', 'd1', '醫療人類學'),
  ('dept-ms-elective', 'd1', '志工參與實作'),
  ('dept-ms-elective', 'd1', '行為科學');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-ms-elective', 'd2', '醫學人文選修(一)', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-ms-elective', 'd2', '醫學人文選修課程(一)'),
  ('dept-ms-elective', 'd2', '健康社會學導論'),
  ('dept-ms-elective', 'd2', '生命倫理學'),
  ('dept-ms-elective', 'd2', '公衛歷史調查');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-ms-elective', 'd3', '醫學人文選修(二)', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-ms-elective', 'd3', '醫學人文選修課程(二)'),
  ('dept-ms-elective', 'd3', '性別與醫療'),
  ('dept-ms-elective', 'd3', '語言、敘事與療癒'),
  ('dept-ms-elective', 'd3', '生命醫療史專題：士人與中國文化'),
  ('dept-ms-elective', 'd3', '科技、醫療與社會');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-ms-elective', 'd4', '其他選修', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-ms-elective', 'd4', '生命科學研究'),
  ('dept-ms-elective', 'd4', '生物學(2)'),
  ('dept-ms-elective', 'd4', '人際關係理論與應用'),
  ('dept-ms-elective', 'd4', '細胞與分子系統生物學'),
  ('dept-ms-elective', 'd4', '健康照護服務研究：社會與行為科學研究法'),
  ('dept-ms-elective', 'd4', '醫用台語'),
  ('dept-ms-elective', 'd4', '安寧照護'),
  ('dept-ms-elective', 'd4', '心電圖判讀'),
  ('dept-ms-elective', 'd4', '基礎重症醫學');

-- 護理學系
INSERT OR IGNORE INTO departments(id, name) VALUES ('nur', '護理學系');
INSERT OR IGNORE INTO department_aliases(department_id, alias) VALUES ('nur', '護理系');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-nur-total', 'nur', '112+', '畢業總學分', 'total', 129, 0, 0, 0, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '115 學年度入學必選修科目表；112–114 入學請以當年科目表覆核');
INSERT OR IGNORE INTO rule_replaces(rule_id, replaced_rule_id) VALUES ('dept-nur-total', 'total');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-nur-required', 'nur', '112+', '系定必修', 'credits', 84, 0, 0, 0, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '必修 84 學分（含校外實習 26 學分）。');
INSERT OR IGNORE INTO rule_categories(rule_id, category) VALUES ('dept-nur-required', '系定必修'), ('dept-nur-required', '系必修'), ('dept-nur-required', '專業必修');
INSERT OR IGNORE INTO rule_courses(rule_id, course_name, mode) VALUES
  ('dept-nur-required', '護理學導論', 'include_exact'),
  ('dept-nur-required', '人類發展學', 'include_exact'),
  ('dept-nur-required', '人類發展學實驗', 'include_exact'),
  ('dept-nur-required', '解剖學', 'include_exact'),
  ('dept-nur-required', '解剖學實驗', 'include_exact'),
  ('dept-nur-required', '生物化學', 'include_exact'),
  ('dept-nur-required', '寄生蟲學', 'include_exact'),
  ('dept-nur-required', '生理學', 'include_exact'),
  ('dept-nur-required', '生理學實驗', 'include_exact'),
  ('dept-nur-required', '微生物及免疫學', 'include_exact'),
  ('dept-nur-required', '微生物及免疫學實驗', 'include_exact'),
  ('dept-nur-required', '基本護理學', 'include_exact'),
  ('dept-nur-required', '基本護理學實驗', 'include_exact'),
  ('dept-nur-required', '基本護理學實習', 'include_exact'),
  ('dept-nur-required', '藥理學', 'include_exact'),
  ('dept-nur-required', '藥理學實驗', 'include_exact'),
  ('dept-nur-required', '病態生理學', 'include_exact'),
  ('dept-nur-required', '身體檢查與評估', 'include_exact'),
  ('dept-nur-required', '身體檢查與評估實驗', 'include_exact'),
  ('dept-nur-required', '成人護理學', 'include_exact'),
  ('dept-nur-required', '成人護理學實習', 'include_exact'),
  ('dept-nur-required', '婦嬰護理學', 'include_exact'),
  ('dept-nur-required', '婦嬰護理學實習', 'include_exact'),
  ('dept-nur-required', '兒科護理學', 'include_exact'),
  ('dept-nur-required', '兒科護理學實習', 'include_exact'),
  ('dept-nur-required', '護理英文', 'include_exact'),
  ('dept-nur-required', '生物統計', 'include_exact'),
  ('dept-nur-required', '社區衛生護理學', 'include_exact'),
  ('dept-nur-required', '社區衛生護理學實習', 'include_exact'),
  ('dept-nur-required', '精神衛生護理學', 'include_exact'),
  ('dept-nur-required', '精神衛生護理學實習', 'include_exact'),
  ('dept-nur-required', '護理研究概論', 'include_exact'),
  ('dept-nur-required', '綜合選習(1)', 'include_exact'),
  ('dept-nur-required', '綜合選習(2)', 'include_exact'),
  ('dept-nur-required', '護理行政概論', 'include_exact');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-nur-elective', 'nur', '112+', '系選修（至少 16 學分）', 'credits', 16, 0, 0, 1, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '選修 20 學分：系選修至少 16 學分，他系至多 4 學分；護理系碩士班部分選修開放三、四年級認列。');
INSERT OR IGNORE INTO rule_categories(rule_id, category) VALUES ('dept-nur-elective', '系定選修'), ('dept-nur-elective', '系選修'), ('dept-nur-elective', '專業選修');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-nur-elective', 'd1', '系選修', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-nur-elective', 'd1', '有機化學'),
  ('dept-nur-elective', 'd1', '中醫護理學'),
  ('dept-nur-elective', 'd1', '普通生物學'),
  ('dept-nur-elective', 'd1', '適應與心理健康'),
  ('dept-nur-elective', 'd1', '教學原理與方法'),
  ('dept-nur-elective', 'd1', '公共衛生概論'),
  ('dept-nur-elective', 'd1', '護理史'),
  ('dept-nur-elective', 'd1', '護理的科學探索'),
  ('dept-nur-elective', 'd1', '身心中軸覺察與正念於護理運用'),
  ('dept-nur-elective', 'd1', '寄生蟲學實驗'),
  ('dept-nur-elective', 'd1', '諮商理論與技術概論'),
  ('dept-nur-elective', 'd1', '老年社會學'),
  ('dept-nur-elective', 'd1', '醫療專業之團隊協作'),
  ('dept-nur-elective', 'd1', '專題研究'),
  ('dept-nur-elective', 'd1', '營養學(含實驗)'),
  ('dept-nur-elective', 'd1', '護理國際交流與臨床見習'),
  ('dept-nur-elective', 'd1', '疾病營養學'),
  ('dept-nur-elective', 'd1', '老人護理'),
  ('dept-nur-elective', 'd1', '國際護理選習'),
  ('dept-nur-elective', 'd1', '生命倫理學概論'),
  ('dept-nur-elective', 'd1', '護理統計實務'),
  ('dept-nur-elective', 'd1', '長期照護'),
  ('dept-nur-elective', 'd1', '護理過程'),
  ('dept-nur-elective', 'd1', '兒童與青少年健康議題'),
  ('dept-nur-elective', 'd1', '實證健康照護概論'),
  ('dept-nur-elective', 'd1', '急重症護理學'),
  ('dept-nur-elective', 'd1', '護理行政概論實習'),
  ('dept-nur-elective', 'd1', '跨文化國際交流');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-nur-elective', 'd2', '碩士班開放選修', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-nur-elective', 'd2', '人工智慧於健康照護的應用'),
  ('dept-nur-elective', 'd2', '人工智慧在健康照護研究的應用'),
  ('dept-nur-elective', 'd2', '安寧照護'),
  ('dept-nur-elective', 'd2', '人類性學'),
  ('dept-nur-elective', 'd2', '進階臨床藥學');

-- 學士後護理學系
INSERT OR IGNORE INTO departments(id, name) VALUES ('pbn', '學士後護理學系');
INSERT OR IGNORE INTO department_aliases(department_id, alias) VALUES ('pbn', '學士後護理');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-pbn-total', 'pbn', '112+', '畢業總學分', 'total', 88, 0, 0, 0, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '115 學年度入學必選修科目表；112–114 入學請以當年科目表覆核');
INSERT OR IGNORE INTO rule_replaces(rule_id, replaced_rule_id) VALUES ('dept-pbn-total', 'total'), ('dept-pbn-total', 'university-core'), ('dept-pbn-total', 'general-english'), ('dept-pbn-total', 'general-multi');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-pbn-required', 'pbn', '112+', '系定必修', 'credits', 83, 0, 0, 0, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '必修 83 學分（含校外實習 26 學分）。');
INSERT OR IGNORE INTO rule_categories(rule_id, category) VALUES ('dept-pbn-required', '系定必修'), ('dept-pbn-required', '系必修'), ('dept-pbn-required', '專業必修');
INSERT OR IGNORE INTO rule_courses(rule_id, course_name, mode) VALUES
  ('dept-pbn-required', '護理學導論', 'include_exact'),
  ('dept-pbn-required', '生物化學', 'include_exact'),
  ('dept-pbn-required', '生理學', 'include_exact'),
  ('dept-pbn-required', '生理學實驗', 'include_exact'),
  ('dept-pbn-required', '人類發展學', 'include_exact'),
  ('dept-pbn-required', '基本護理學', 'include_exact'),
  ('dept-pbn-required', '基本護理學實驗', 'include_exact'),
  ('dept-pbn-required', '基本護理學實習', 'include_exact'),
  ('dept-pbn-required', '藥理學', 'include_exact'),
  ('dept-pbn-required', '藥理學實驗', 'include_exact'),
  ('dept-pbn-required', '解剖學', 'include_exact'),
  ('dept-pbn-required', '解剖學實驗', 'include_exact'),
  ('dept-pbn-required', '微生物及免疫學', 'include_exact'),
  ('dept-pbn-required', '微生物及免疫學實驗', 'include_exact'),
  ('dept-pbn-required', '病態生理學', 'include_exact'),
  ('dept-pbn-required', '成人護理學', 'include_exact'),
  ('dept-pbn-required', '成人護理學實習', 'include_exact'),
  ('dept-pbn-required', '身體檢查與評估', 'include_exact'),
  ('dept-pbn-required', '身體檢查與評估實驗', 'include_exact'),
  ('dept-pbn-required', '寄生蟲學', 'include_exact'),
  ('dept-pbn-required', '婦嬰護理學', 'include_exact'),
  ('dept-pbn-required', '婦嬰護理學實習', 'include_exact'),
  ('dept-pbn-required', '兒科護理學', 'include_exact'),
  ('dept-pbn-required', '兒科護理學實習', 'include_exact'),
  ('dept-pbn-required', '生物統計', 'include_exact'),
  ('dept-pbn-required', '精神衛生護理學', 'include_exact'),
  ('dept-pbn-required', '精神衛生護理學實習', 'include_exact'),
  ('dept-pbn-required', '護理行政概論', 'include_exact'),
  ('dept-pbn-required', '綜合選習(1)', 'include_exact'),
  ('dept-pbn-required', '護理研究概論', 'include_exact'),
  ('dept-pbn-required', '護理專業問題研討', 'include_exact'),
  ('dept-pbn-required', '社區衛生護理學', 'include_exact'),
  ('dept-pbn-required', '社區衛生護理學實習', 'include_exact'),
  ('dept-pbn-required', '綜合選習(2)', 'include_exact');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-pbn-elective', 'pbn', '112+', '系選修（至少 1 學分）', 'credits', 1, 0, 0, 1, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '選修 5 學分：系選修至少 1 學分，他系至多 4 學分。');
INSERT OR IGNORE INTO rule_categories(rule_id, category) VALUES ('dept-pbn-elective', '系定選修'), ('dept-pbn-elective', '系選修'), ('dept-pbn-elective', '專業選修');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-pbn-elective', 'd1', '系選修', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-pbn-elective', 'd1', '教學原理與方法'),
  ('dept-pbn-elective', 'd1', '有機化學'),
  ('dept-pbn-elective', 'd1', '中醫護理學'),
  ('dept-pbn-elective', 'd1', '老年社會學'),
  ('dept-pbn-elective', 'd1', '普通生物學'),
  ('dept-pbn-elective', 'd1', '公共衛生概論'),
  ('dept-pbn-elective', 'd1', '護理史'),
  ('dept-pbn-elective', 'd1', '適應與心理健康'),
  ('dept-pbn-elective', 'd1', '寄生蟲學實驗'),
  ('dept-pbn-elective', 'd1', '老人護理'),
  ('dept-pbn-elective', 'd1', '生命倫理學概論'),
  ('dept-pbn-elective', 'd1', '諮商理論與技術概論'),
  ('dept-pbn-elective', 'd1', '國際護理選習'),
  ('dept-pbn-elective', 'd1', '護理國際交流與臨床見習'),
  ('dept-pbn-elective', 'd1', '醫療專業之團隊協作'),
  ('dept-pbn-elective', 'd1', '長期照護'),
  ('dept-pbn-elective', 'd1', '護理過程'),
  ('dept-pbn-elective', 'd1', '專題研究'),
  ('dept-pbn-elective', 'd1', '營養學(含實驗)'),
  ('dept-pbn-elective', 'd1', '兒童與青少年健康議題'),
  ('dept-pbn-elective', 'd1', '實證健康照護概論'),
  ('dept-pbn-elective', 'd1', '急重症護理學'),
  ('dept-pbn-elective', 'd1', '疾病營養學'),
  ('dept-pbn-elective', 'd1', '跨文化國際交流');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-pbn-elective', 'd2', '碩士班開放選修', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-pbn-elective', 'd2', '人工智慧於健康照護的應用'),
  ('dept-pbn-elective', 'd2', '人工智慧在健康照護研究的應用'),
  ('dept-pbn-elective', 'd2', '安寧照護'),
  ('dept-pbn-elective', 'd2', '人類性學'),
  ('dept-pbn-elective', 'd2', '進階臨床藥學');

-- 醫學生物技術暨檢驗學系
INSERT OR IGNORE INTO departments(id, name) VALUES ('mbls', '醫學生物技術暨檢驗學系');
INSERT OR IGNORE INTO department_aliases(department_id, alias) VALUES ('mbls', '醫技系');
INSERT OR IGNORE INTO department_aliases(department_id, alias) VALUES ('mbls', '醫學生物技術');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-mbls-total', 'mbls', '112+', '畢業總學分', 'total', 130, 0, 0, 0, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '115 學年度入學必選修科目表；112–114 入學請以當年科目表覆核');
INSERT OR IGNORE INTO rule_replaces(rule_id, replaced_rule_id) VALUES ('dept-mbls-total', 'total');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-mbls-required', 'mbls', '112+', '系定必修', 'credits', 93, 0, 0, 0, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '必修 93 學分（含校外實習 21 學分）。畢業前須完成一個系內學程。');
INSERT OR IGNORE INTO rule_categories(rule_id, category) VALUES ('dept-mbls-required', '系定必修'), ('dept-mbls-required', '系必修'), ('dept-mbls-required', '專業必修');
INSERT OR IGNORE INTO rule_courses(rule_id, course_name, mode) VALUES
  ('dept-mbls-required', '醫檢概論', 'include_exact'),
  ('dept-mbls-required', '普通生物學', 'include_exact'),
  ('dept-mbls-required', '普通生物學實驗', 'include_exact'),
  ('dept-mbls-required', '普通化學', 'include_exact'),
  ('dept-mbls-required', '普通化學實驗', 'include_exact'),
  ('dept-mbls-required', '組織學', 'include_exact'),
  ('dept-mbls-required', '組織學實驗', 'include_exact'),
  ('dept-mbls-required', '分析化學', 'include_exact'),
  ('dept-mbls-required', '分析化學實驗', 'include_exact'),
  ('dept-mbls-required', '寄生蟲學(含實驗)', 'include_exact'),
  ('dept-mbls-required', '生物化學', 'include_exact'),
  ('dept-mbls-required', '生物化學實驗', 'include_exact'),
  ('dept-mbls-required', '生理學', 'include_exact'),
  ('dept-mbls-required', '有機化學', 'include_exact'),
  ('dept-mbls-required', '有機化學實驗', 'include_exact'),
  ('dept-mbls-required', '微生物學', 'include_exact'),
  ('dept-mbls-required', '免疫學', 'include_exact'),
  ('dept-mbls-required', '臨床生理學', 'include_exact'),
  ('dept-mbls-required', '微生物及免疫學實驗', 'include_exact'),
  ('dept-mbls-required', '臨床血液學(含實驗)', 'include_exact'),
  ('dept-mbls-required', '病理學', 'include_exact'),
  ('dept-mbls-required', '臨床生化學(含實驗)', 'include_exact'),
  ('dept-mbls-required', '臨床血清及免疫學', 'include_exact'),
  ('dept-mbls-required', '生技學研究實驗(I)', 'include_exact'),
  ('dept-mbls-required', '生技學專題研究', 'include_exact'),
  ('dept-mbls-required', '臨床微生物學(含實驗、實習)', 'include_exact'),
  ('dept-mbls-required', '臨床血清及免疫學實習', 'include_exact'),
  ('dept-mbls-required', '臨床病毒學(含實驗、實習)', 'include_exact'),
  ('dept-mbls-required', '臨床鏡檢學(含實驗實習)', 'include_exact'),
  ('dept-mbls-required', '血庫學及實驗(含實習)', 'include_exact'),
  ('dept-mbls-required', '臨床生化學實習', 'include_exact'),
  ('dept-mbls-required', '臨床血液學實習', 'include_exact'),
  ('dept-mbls-required', '臨床生理學實習', 'include_exact'),
  ('dept-mbls-required', '病理學實習', 'include_exact'),
  ('dept-mbls-required', '醫學分子檢驗學實習', 'include_exact'),
  ('dept-mbls-required', '檢驗品質管制學', 'include_exact'),
  ('dept-mbls-required', '生技學研究實驗(II)', 'include_exact'),
  ('dept-mbls-required', '醫技學士專題研究', 'include_exact'),
  ('dept-mbls-required', '臨床毒物學', 'include_exact'),
  ('dept-mbls-required', '醫學分子檢驗學', 'include_exact'),
  ('dept-mbls-required', '病理切片技術', 'include_exact');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-mbls-elective', 'mbls', '112+', '系選修（至少 8 學分）', 'credits', 8, 0, 0, 1, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '選修 12 學分：系選修至少 8 學分，他系至多 4 學分。');
INSERT OR IGNORE INTO rule_categories(rule_id, category) VALUES ('dept-mbls-elective', '系定選修'), ('dept-mbls-elective', '系選修'), ('dept-mbls-elective', '專業選修');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-mbls-elective', 'd1', '系選修', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-mbls-elective', 'd1', '微積分'),
  ('dept-mbls-elective', 'd1', '普通物理學'),
  ('dept-mbls-elective', 'd1', '醫學名詞詮釋學'),
  ('dept-mbls-elective', 'd1', '生物技術研究導論'),
  ('dept-mbls-elective', 'd1', '普通物理學實驗'),
  ('dept-mbls-elective', 'd1', '基礎生物技術學'),
  ('dept-mbls-elective', 'd1', '醫學倫理學'),
  ('dept-mbls-elective', 'd1', '生物統計學'),
  ('dept-mbls-elective', 'd1', '遺傳學概論'),
  ('dept-mbls-elective', 'd1', '人工智慧之醫技應用'),
  ('dept-mbls-elective', 'd1', '醫療專業之國際協作'),
  ('dept-mbls-elective', 'd1', '探討健康照護的人文議題'),
  ('dept-mbls-elective', 'd1', '細胞生物學'),
  ('dept-mbls-elective', 'd1', '分子生物學'),
  ('dept-mbls-elective', 'd1', '不孕與人工輔助生殖技術'),
  ('dept-mbls-elective', 'd1', '解剖學(含實驗)'),
  ('dept-mbls-elective', 'd1', '生物技術實驗'),
  ('dept-mbls-elective', 'd1', '再生醫學與細胞治療'),
  ('dept-mbls-elective', 'd1', '再生醫學實驗'),
  ('dept-mbls-elective', 'd1', '組織工程與幹細胞生物學'),
  ('dept-mbls-elective', 'd1', '醫檢相關法規及應用'),
  ('dept-mbls-elective', 'd1', '人工輔助生殖技術實作'),
  ('dept-mbls-elective', 'd1', '人工生殖技術臨床見習'),
  ('dept-mbls-elective', 'd1', '精準與人工智慧醫檢學'),
  ('dept-mbls-elective', 'd1', '高通量定序與AI-協作生資分析實驗'),
  ('dept-mbls-elective', 'd1', '實驗室開發檢測:LDTs之學理與應用'),
  ('dept-mbls-elective', 'd1', '生物資訊學'),
  ('dept-mbls-elective', 'd1', '生物科技管理概論'),
  ('dept-mbls-elective', 'd1', '生物資料庫與系統生物學'),
  ('dept-mbls-elective', 'd1', '生技學獨立研究實驗(I)'),
  ('dept-mbls-elective', 'd1', '生技學獨立研究實驗(II)'),
  ('dept-mbls-elective', 'd1', '生技學獨立研究實驗(III)');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-mbls-elective', 'd2', '國際移動', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-mbls-elective', 'd2', '海外學習(A)'),
  ('dept-mbls-elective', 'd2', '海外學習(B)'),
  ('dept-mbls-elective', 'd2', '海外學習(C)'),
  ('dept-mbls-elective', 'd2', '國際移動力增能(A)'),
  ('dept-mbls-elective', 'd2', '國際移動力增能(B)');

-- 物理治療學系
INSERT OR IGNORE INTO departments(id, name) VALUES ('pt', '物理治療學系');
INSERT OR IGNORE INTO department_aliases(department_id, alias) VALUES ('pt', '物治系');
INSERT OR IGNORE INTO department_aliases(department_id, alias) VALUES ('pt', '物理治療');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-pt-total', 'pt', '112+', '畢業總學分', 'total', 140, 0, 0, 0, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '115 學年度入學必選修科目表；112–114 入學請以當年科目表覆核');
INSERT OR IGNORE INTO rule_replaces(rule_id, replaced_rule_id) VALUES ('dept-pt-total', 'total');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-pt-required', 'pt', '112+', '系定必修', 'credits', 99, 0, 0, 0, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '必修 99 學分（含校外實習 24 學分）。');
INSERT OR IGNORE INTO rule_categories(rule_id, category) VALUES ('dept-pt-required', '系定必修'), ('dept-pt-required', '系必修'), ('dept-pt-required', '專業必修');
INSERT OR IGNORE INTO rule_courses(rule_id, course_name, mode) VALUES
  ('dept-pt-required', '普通生物學(1)', 'include_exact'),
  ('dept-pt-required', '普通生物學實驗(1)', 'include_exact'),
  ('dept-pt-required', '普通物理學', 'include_exact'),
  ('dept-pt-required', '物理治療導論', 'include_exact'),
  ('dept-pt-required', '醫學倫理學', 'include_exact'),
  ('dept-pt-required', '微積分', 'include_exact'),
  ('dept-pt-required', '微積分(1)', 'include_exact'),
  ('dept-pt-required', '微積分(2)', 'include_exact'),
  ('dept-pt-required', '研究專題(1)', 'include_exact'),
  ('dept-pt-required', '解剖學', 'include_exact'),
  ('dept-pt-required', '解剖學實驗', 'include_exact'),
  ('dept-pt-required', '物理治療倫理與行政管理學', 'include_exact'),
  ('dept-pt-required', '肌動學', 'include_exact'),
  ('dept-pt-required', '生理學', 'include_exact'),
  ('dept-pt-required', '生理學實驗', 'include_exact'),
  ('dept-pt-required', '研究專題(2)', 'include_exact'),
  ('dept-pt-required', '物理因子治療學及實作(1)', 'include_exact'),
  ('dept-pt-required', '實地解剖學', 'include_exact'),
  ('dept-pt-required', '實地解剖學實驗', 'include_exact'),
  ('dept-pt-required', '運動治療基本技術學及實作', 'include_exact'),
  ('dept-pt-required', '運動生理學', 'include_exact'),
  ('dept-pt-required', '內科學', 'include_exact'),
  ('dept-pt-required', '骨科學', 'include_exact'),
  ('dept-pt-required', '神經科學', 'include_exact'),
  ('dept-pt-required', '復健醫學', 'include_exact'),
  ('dept-pt-required', '輔具學', 'include_exact'),
  ('dept-pt-required', '物理治療操作治療簡介及實作', 'include_exact'),
  ('dept-pt-required', '小兒科學', 'include_exact'),
  ('dept-pt-required', '外科學', 'include_exact'),
  ('dept-pt-required', '物理因子治療學及實作(2)', 'include_exact'),
  ('dept-pt-required', '小兒物理治療學及實作', 'include_exact'),
  ('dept-pt-required', '臨床實習(1)', 'include_exact'),
  ('dept-pt-required', '臨床實習(2)', 'include_exact'),
  ('dept-pt-required', '機能再教育及實作', 'include_exact'),
  ('dept-pt-required', '心肺物理治療學及實作', 'include_exact'),
  ('dept-pt-required', '骨科物理治療學及實作(1)', 'include_exact'),
  ('dept-pt-required', '骨科物理治療學及實作(2)', 'include_exact'),
  ('dept-pt-required', '神經物理治療學及實作(1)', 'include_exact'),
  ('dept-pt-required', '神經物理治療學及實作(2)', 'include_exact'),
  ('dept-pt-required', '臨床實習(3)', 'include_exact'),
  ('dept-pt-required', '臨床實習(4)', 'include_exact'),
  ('dept-pt-required', '臨床實習(5)', 'include_exact'),
  ('dept-pt-required', '物理治療專題討論', 'include_exact');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-pt-elective', 'pt', '112+', '系選修（至少 12 學分）', 'credits', 12, 0, 0, 1, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '選修 16 學分：系選修至少 12 學分，他系至多 4 學分。');
INSERT OR IGNORE INTO rule_categories(rule_id, category) VALUES ('dept-pt-elective', '系定選修'), ('dept-pt-elective', '系選修'), ('dept-pt-elective', '專業選修');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-pt-elective', 'd1', '系選修', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-pt-elective', 'd1', '普通化學'),
  ('dept-pt-elective', 'd1', '普通化學實驗'),
  ('dept-pt-elective', 'd1', '急救概論及運動防護'),
  ('dept-pt-elective', 'd1', '老人生理變化與疾病'),
  ('dept-pt-elective', 'd1', '兒童發展學'),
  ('dept-pt-elective', 'd1', '初階醫用台語'),
  ('dept-pt-elective', 'd1', '進階醫用台語'),
  ('dept-pt-elective', 'd1', '科技輔具簡介與發想'),
  ('dept-pt-elective', 'd1', '表面解剖'),
  ('dept-pt-elective', 'd1', '普通生物學(2)'),
  ('dept-pt-elective', 'd1', '普通生物學實驗(2)'),
  ('dept-pt-elective', 'd1', '普通物理學實驗'),
  ('dept-pt-elective', 'd1', '兒童科技輔具設計入門實作'),
  ('dept-pt-elective', 'd1', '公共衛生學'),
  ('dept-pt-elective', 'd1', '運動貼紮與實驗'),
  ('dept-pt-elective', 'd1', '小兒物理治療評估工具學'),
  ('dept-pt-elective', 'd1', '復健醫學統計應用'),
  ('dept-pt-elective', 'd1', '運動保健學'),
  ('dept-pt-elective', 'd1', '長期照護導論及跨專業合作'),
  ('dept-pt-elective', 'd1', '神經解剖'),
  ('dept-pt-elective', 'd1', '運動傷害防護學與實習'),
  ('dept-pt-elective', 'd1', '替代性療法對老化的預防與保健'),
  ('dept-pt-elective', 'd1', '研究專題(3)'),
  ('dept-pt-elective', 'd1', '生物力學'),
  ('dept-pt-elective', 'd1', '心肺生理學'),
  ('dept-pt-elective', 'd1', '物理治療之臨床專業行為風範'),
  ('dept-pt-elective', 'd1', '運動處方與健康'),
  ('dept-pt-elective', 'd1', '研究專題(4)'),
  ('dept-pt-elective', 'd1', '海外研習'),
  ('dept-pt-elective', 'd1', '健康管理'),
  ('dept-pt-elective', 'd1', '老人與長照物理治療學'),
  ('dept-pt-elective', 'd1', '運動營養'),
  ('dept-pt-elective', 'd1', '研究專題(5)'),
  ('dept-pt-elective', 'd1', '進階小兒物理治療學'),
  ('dept-pt-elective', 'd1', '高等兒童物理治療臨床探究'),
  ('dept-pt-elective', 'd1', '臨床實習(6)'),
  ('dept-pt-elective', 'd1', '高階復健科學臨床實習(2)');

-- 職能治療學系
INSERT OR IGNORE INTO departments(id, name) VALUES ('ot', '職能治療學系');
INSERT OR IGNORE INTO department_aliases(department_id, alias) VALUES ('ot', '職治系');
INSERT OR IGNORE INTO department_aliases(department_id, alias) VALUES ('ot', '職能治療');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-ot-total', 'ot', '112+', '畢業總學分', 'total', 138, 0, 0, 0, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '115 學年度入學必選修科目表；112–114 入學請以當年科目表覆核');
INSERT OR IGNORE INTO rule_replaces(rule_id, replaced_rule_id) VALUES ('dept-ot-total', 'total');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-ot-required', 'ot', '112+', '系定必修', 'credits', 101, 0, 0, 0, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '必修 101 學分（含校外臨床實習 30 學分）。');
INSERT OR IGNORE INTO rule_categories(rule_id, category) VALUES ('dept-ot-required', '系定必修'), ('dept-ot-required', '系必修'), ('dept-ot-required', '專業必修');
INSERT OR IGNORE INTO rule_courses(rule_id, course_name, mode) VALUES
  ('dept-ot-required', '普通生物學', 'include_exact'),
  ('dept-ot-required', '普通生物學實驗', 'include_exact'),
  ('dept-ot-required', '職能治療導論', 'include_exact'),
  ('dept-ot-required', '普通心理學', 'include_exact'),
  ('dept-ot-required', '研究方法導論', 'include_exact'),
  ('dept-ot-required', '遊戲與休閒設計', 'include_exact'),
  ('dept-ot-required', '人類發展學', 'include_exact'),
  ('dept-ot-required', '解剖學', 'include_exact'),
  ('dept-ot-required', '解剖學實驗', 'include_exact'),
  ('dept-ot-required', '職能治療活動學', 'include_exact'),
  ('dept-ot-required', '職能治療活動學實習', 'include_exact'),
  ('dept-ot-required', '生物統計學', 'include_exact'),
  ('dept-ot-required', '生理學', 'include_exact'),
  ('dept-ot-required', '生理學實驗', 'include_exact'),
  ('dept-ot-required', '職能治療心理社會學', 'include_exact'),
  ('dept-ot-required', '團體動力學實習', 'include_exact'),
  ('dept-ot-required', '基礎生物力學', 'include_exact'),
  ('dept-ot-required', '臨床見習(1)', 'include_exact'),
  ('dept-ot-required', '兒童職能治療評估學實習', 'include_exact'),
  ('dept-ot-required', '醫學倫理', 'include_exact'),
  ('dept-ot-required', '肌動學與生物力學', 'include_exact'),
  ('dept-ot-required', '肌動學與生物力學實習', 'include_exact'),
  ('dept-ot-required', '實地解剖學', 'include_exact'),
  ('dept-ot-required', '實地解剖學實驗', 'include_exact'),
  ('dept-ot-required', '精神醫學', 'include_exact'),
  ('dept-ot-required', '職能治療理論與參考架構', 'include_exact'),
  ('dept-ot-required', '復健醫學', 'include_exact'),
  ('dept-ot-required', '內科學', 'include_exact'),
  ('dept-ot-required', '骨科學', 'include_exact'),
  ('dept-ot-required', '神經科學', 'include_exact'),
  ('dept-ot-required', '心肺職能治療', 'include_exact'),
  ('dept-ot-required', '老年醫學', 'include_exact'),
  ('dept-ot-required', '小兒科學', 'include_exact'),
  ('dept-ot-required', '動作控制與神經復健', 'include_exact'),
  ('dept-ot-required', '動作控制與神經復健實習', 'include_exact'),
  ('dept-ot-required', '生理疾病職能治療', 'include_exact'),
  ('dept-ot-required', '生理疾病職能治療實習', 'include_exact'),
  ('dept-ot-required', '兒童疾病職能治療', 'include_exact'),
  ('dept-ot-required', '兒童疾病職能治療實習', 'include_exact'),
  ('dept-ot-required', '感覺統合', 'include_exact'),
  ('dept-ot-required', '兒童心理疾病職能治療', 'include_exact'),
  ('dept-ot-required', '職業復健', 'include_exact'),
  ('dept-ot-required', '就業能力評估學實習', 'include_exact'),
  ('dept-ot-required', '骨科職能治療及副木學', 'include_exact'),
  ('dept-ot-required', '骨科職能治療及副木學實習', 'include_exact'),
  ('dept-ot-required', '日常生活功能訓練', 'include_exact'),
  ('dept-ot-required', '日常生活功能訓練實習', 'include_exact'),
  ('dept-ot-required', '科技輔具學', 'include_exact'),
  ('dept-ot-required', '臨床見習(2)', 'include_exact'),
  ('dept-ot-required', '職能治療管理學', 'include_exact'),
  ('dept-ot-required', '心理疾病職能治療', 'include_exact'),
  ('dept-ot-required', '心理疾病職能治療實習', 'include_exact'),
  ('dept-ot-required', '社區職能治療學', 'include_exact'),
  ('dept-ot-required', '社區職能治療學實習', 'include_exact'),
  ('dept-ot-required', '專題報告(1)', 'include_exact'),
  ('dept-ot-required', '生理職能治療臨床實習(1)', 'include_exact'),
  ('dept-ot-required', '生理職能治療臨床實習(2)', 'include_exact'),
  ('dept-ot-required', '兒童職能治療臨床實習(1)', 'include_exact'),
  ('dept-ot-required', '兒童職能治療臨床實習(2)', 'include_exact'),
  ('dept-ot-required', '心理職能治療臨床實習(1)', 'include_exact'),
  ('dept-ot-required', '心理職能治療臨床實習(2)', 'include_exact'),
  ('dept-ot-required', '職能治療專業綜論', 'include_exact');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-ot-elective', 'ot', '112+', '系選修（至少 7 學分）', 'credits', 7, 0, 0, 1, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '選修 12 學分：系選修至少 7 學分，他系至多 5 學分；部分永續創新學院課程可認列系選修。');
INSERT OR IGNORE INTO rule_categories(rule_id, category) VALUES ('dept-ot-elective', '系定選修'), ('dept-ot-elective', '系選修'), ('dept-ot-elective', '專業選修');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-ot-elective', 'd1', '專業選修', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-ot-elective', 'd1', '普通化學'),
  ('dept-ot-elective', 'd1', '普通化學實驗'),
  ('dept-ot-elective', 'd1', '普通物理學'),
  ('dept-ot-elective', 'd1', '微積分'),
  ('dept-ot-elective', 'd1', '精準健康多元跨領域實務'),
  ('dept-ot-elective', 'd1', '初級運動保健'),
  ('dept-ot-elective', 'd1', '設計思考'),
  ('dept-ot-elective', 'd1', '普通物理學實驗'),
  ('dept-ot-elective', 'd1', '公共衛生學'),
  ('dept-ot-elective', 'd1', '專題研究(1)'),
  ('dept-ot-elective', 'd1', '海外學習與交流'),
  ('dept-ot-elective', 'd1', '專題研究(2)'),
  ('dept-ot-elective', 'd1', '腦與行為'),
  ('dept-ot-elective', 'd1', '專題研究(3)'),
  ('dept-ot-elective', 'd1', '外科學'),
  ('dept-ot-elective', 'd1', '專題研究(4)');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-ot-elective', 'd2', '其他選修', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-ot-elective', 'd2', '職能治療次領域實習');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-ot-elective', 'd3', '永續創新學院認列', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-ot-elective', 'd3', '高齡友善智慧宜居環境設計'),
  ('dept-ot-elective', 'd3', 'AIoT智慧物聯網跨域應用'),
  ('dept-ot-elective', 'd3', '產產學企業見實習輔導'),
  ('dept-ot-elective', 'd3', '產產學企業見實習'),
  ('dept-ot-elective', 'd3', '數位科技創新與跨領域應用'),
  ('dept-ot-elective', 'd3', '大數據應用於提升高齡介入方案的成效');

-- 中醫學系(單主修)
INSERT OR IGNORE INTO departments(id, name) VALUES ('tcm', '中醫學系(單主修)');
INSERT OR IGNORE INTO department_aliases(department_id, alias) VALUES ('tcm', '中醫系單修');
INSERT OR IGNORE INTO department_aliases(department_id, alias) VALUES ('tcm', '中醫系(單修)');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-tcm-total', 'tcm', '112+', '畢業總學分', 'total', 297.5, 0, 0, 0, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '115 學年度入學必選修科目表；112–114 入學請以當年科目表覆核');
INSERT OR IGNORE INTO rule_replaces(rule_id, replaced_rule_id) VALUES ('dept-tcm-total', 'total');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-tcm-required', 'tcm', '112+', '系定必修', 'credits', 266.5, 0, 0, 0, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '必修 266.5 學分（含中醫實習 45、西醫實習 36 學分；六年級臨床實習另需於清單內選修 4 學分）。');
INSERT OR IGNORE INTO rule_categories(rule_id, category) VALUES ('dept-tcm-required', '系定必修'), ('dept-tcm-required', '系必修'), ('dept-tcm-required', '專業必修');
INSERT OR IGNORE INTO rule_courses(rule_id, course_name, mode) VALUES
  ('dept-tcm-required', '生物學(1)', 'include_exact'),
  ('dept-tcm-required', '生物學實驗', 'include_exact'),
  ('dept-tcm-required', '醫用微積分', 'include_exact'),
  ('dept-tcm-required', '有機化學', 'include_exact'),
  ('dept-tcm-required', '有機化學實驗', 'include_exact'),
  ('dept-tcm-required', '中醫基礎理論', 'include_exact'),
  ('dept-tcm-required', '中國醫學史', 'include_exact'),
  ('dept-tcm-required', '物理學(含實驗)', 'include_exact'),
  ('dept-tcm-required', '中醫診斷學', 'include_exact'),
  ('dept-tcm-required', '內經', 'include_exact'),
  ('dept-tcm-required', '物理化學(含分析)', 'include_exact'),
  ('dept-tcm-required', '物理化學實驗(含分析)', 'include_exact'),
  ('dept-tcm-required', '初步見識醫院(一)', 'include_exact'),
  ('dept-tcm-required', '難經', 'include_exact'),
  ('dept-tcm-required', '醫學英文', 'include_exact'),
  ('dept-tcm-required', '生物化學', 'include_exact'),
  ('dept-tcm-required', '生物化學實驗', 'include_exact'),
  ('dept-tcm-required', '問題導向式基礎醫學分組討論', 'include_exact'),
  ('dept-tcm-required', '中醫方藥學(1)', 'include_exact'),
  ('dept-tcm-required', '初步見識醫院(二)', 'include_exact'),
  ('dept-tcm-required', '生物統計學', 'include_exact'),
  ('dept-tcm-required', '微生物學', 'include_exact'),
  ('dept-tcm-required', '免疫學', 'include_exact'),
  ('dept-tcm-required', '微生物學及免疫學實驗', 'include_exact'),
  ('dept-tcm-required', '公共衛生學：流行病學', 'include_exact'),
  ('dept-tcm-required', '中醫方藥學(2)', 'include_exact'),
  ('dept-tcm-required', '中醫藥劑學(含實驗)', 'include_exact'),
  ('dept-tcm-required', '傷寒論', 'include_exact'),
  ('dept-tcm-required', '生死學', 'include_exact'),
  ('dept-tcm-required', '大體解剖學', 'include_exact'),
  ('dept-tcm-required', '大體解剖學實驗', 'include_exact'),
  ('dept-tcm-required', '胚胎及發育生物學', 'include_exact'),
  ('dept-tcm-required', '組織學', 'include_exact'),
  ('dept-tcm-required', '組織學實驗', 'include_exact'),
  ('dept-tcm-required', '影像解剖學', 'include_exact'),
  ('dept-tcm-required', '公共衛生學：環境醫學', 'include_exact'),
  ('dept-tcm-required', '公共衛生學：預防醫學', 'include_exact'),
  ('dept-tcm-required', '神經生物學', 'include_exact'),
  ('dept-tcm-required', '生理學', 'include_exact'),
  ('dept-tcm-required', '生理學實驗', 'include_exact'),
  ('dept-tcm-required', '醫學遺傳學', 'include_exact'),
  ('dept-tcm-required', '寄生蟲學', 'include_exact'),
  ('dept-tcm-required', '寄生蟲學實驗', 'include_exact'),
  ('dept-tcm-required', '經絡腧穴學', 'include_exact'),
  ('dept-tcm-required', '中醫內科學(1)', 'include_exact'),
  ('dept-tcm-required', '中醫病案學', 'include_exact'),
  ('dept-tcm-required', '金匱要略', 'include_exact'),
  ('dept-tcm-required', '中醫眼耳鼻喉科學', 'include_exact'),
  ('dept-tcm-required', '病理學', 'include_exact'),
  ('dept-tcm-required', '病理學實驗', 'include_exact'),
  ('dept-tcm-required', '病態生理學', 'include_exact'),
  ('dept-tcm-required', '藥理學', 'include_exact'),
  ('dept-tcm-required', '藥理學實驗', 'include_exact'),
  ('dept-tcm-required', '中醫內科學(2)', 'include_exact'),
  ('dept-tcm-required', '針灸治療學', 'include_exact'),
  ('dept-tcm-required', '中醫傷科學', 'include_exact'),
  ('dept-tcm-required', '社區醫學', 'include_exact'),
  ('dept-tcm-required', '醫療人文與臨床倫理', 'include_exact'),
  ('dept-tcm-required', '醫療品質', 'include_exact'),
  ('dept-tcm-required', '醫療法規', 'include_exact'),
  ('dept-tcm-required', '中醫臨床技能', 'include_exact'),
  ('dept-tcm-required', '實驗診斷學(含見習)', 'include_exact'),
  ('dept-tcm-required', '臨床診斷學', 'include_exact'),
  ('dept-tcm-required', '臨床診斷學實習', 'include_exact'),
  ('dept-tcm-required', '臨床技巧與溝通(含實習)', 'include_exact'),
  ('dept-tcm-required', '臨床醫學緒論', 'include_exact'),
  ('dept-tcm-required', '心臟血管學', 'include_exact'),
  ('dept-tcm-required', '呼吸學', 'include_exact'),
  ('dept-tcm-required', '消化肝膽學', 'include_exact'),
  ('dept-tcm-required', '風濕免疫及感染學', 'include_exact'),
  ('dept-tcm-required', '內分泌學', 'include_exact'),
  ('dept-tcm-required', '醫學研究與論文寫作(1)', 'include_exact'),
  ('dept-tcm-required', '中醫外科學', 'include_exact'),
  ('dept-tcm-required', '溫病學', 'include_exact'),
  ('dept-tcm-required', '中醫兒科學', 'include_exact'),
  ('dept-tcm-required', '中醫婦科學', 'include_exact'),
  ('dept-tcm-required', '中醫家庭醫學科', 'include_exact'),
  ('dept-tcm-required', '中西醫內科學', 'include_exact'),
  ('dept-tcm-required', '腎臟及泌尿學', 'include_exact'),
  ('dept-tcm-required', '血液及腫瘤學', 'include_exact'),
  ('dept-tcm-required', '神經、精神及麻醉學', 'include_exact'),
  ('dept-tcm-required', '臨床神經學', 'include_exact'),
  ('dept-tcm-required', '精神醫學', 'include_exact'),
  ('dept-tcm-required', '麻醉科學', 'include_exact'),
  ('dept-tcm-required', '肌肉骨骼及復健學', 'include_exact'),
  ('dept-tcm-required', '生殖、發育及成長學', 'include_exact'),
  ('dept-tcm-required', '婦產科學', 'include_exact'),
  ('dept-tcm-required', '小兒科學', 'include_exact'),
  ('dept-tcm-required', '感官學', 'include_exact'),
  ('dept-tcm-required', '眼科學', 'include_exact'),
  ('dept-tcm-required', '耳鼻喉科學', 'include_exact'),
  ('dept-tcm-required', '皮膚科學', 'include_exact'),
  ('dept-tcm-required', '內科學實習', 'include_exact'),
  ('dept-tcm-required', '外科學實習', 'include_exact'),
  ('dept-tcm-required', '婦產科學實習', 'include_exact'),
  ('dept-tcm-required', '小兒科學實習', 'include_exact'),
  ('dept-tcm-required', '家庭醫學科實習', 'include_exact'),
  ('dept-tcm-required', '皮膚科實習', 'include_exact'),
  ('dept-tcm-required', '神經內科實習', 'include_exact'),
  ('dept-tcm-required', '內科實習', 'include_exact'),
  ('dept-tcm-required', '外科實習', 'include_exact'),
  ('dept-tcm-required', '婦產科實習', 'include_exact'),
  ('dept-tcm-required', '小兒科實習', 'include_exact'),
  ('dept-tcm-required', '急診醫學科實習', 'include_exact'),
  ('dept-tcm-required', '神經科實習', 'include_exact'),
  ('dept-tcm-required', '精神科實習', 'include_exact'),
  ('dept-tcm-required', '影像診療科實習', 'include_exact'),
  ('dept-tcm-required', '臨床技能測驗(OSCE)', 'include_exact'),
  ('dept-tcm-required', '眼科實習', 'include_exact'),
  ('dept-tcm-required', '解剖病理科實習', 'include_exact'),
  ('dept-tcm-required', '麻醉科實習', 'include_exact'),
  ('dept-tcm-required', '檢驗醫學科實習', 'include_exact'),
  ('dept-tcm-required', '耳鼻喉科學實習', 'include_exact'),
  ('dept-tcm-required', '校外專題實習(1)', 'include_exact'),
  ('dept-tcm-required', '校外專題實習(2)', 'include_exact'),
  ('dept-tcm-required', '復健科實習', 'include_exact'),
  ('dept-tcm-required', '核子醫學科實習', 'include_exact'),
  ('dept-tcm-required', '放射腫瘤科實習', 'include_exact'),
  ('dept-tcm-required', '老年醫學臨床實習', 'include_exact'),
  ('dept-tcm-required', '中醫內科學實習(1)', 'include_exact'),
  ('dept-tcm-required', '中醫內科學實習(2)', 'include_exact'),
  ('dept-tcm-required', '針灸科學實習', 'include_exact'),
  ('dept-tcm-required', '中醫傷科學實習', 'include_exact'),
  ('dept-tcm-required', '中醫婦科學實習', 'include_exact'),
  ('dept-tcm-required', '中醫兒科學實習', 'include_exact');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-tcm-elective', 'tcm', '112+', '系選修（至少 2 學分）', 'credits', 2, 0, 0, 1, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '選修 6 學分：系選修至少 2 學分，他系至多 4 學分（須於醫學系「醫學人文選修課程(一)(二)」至少修一門 2 學分）。');
INSERT OR IGNORE INTO rule_categories(rule_id, category) VALUES ('dept-tcm-elective', '系定選修'), ('dept-tcm-elective', '系選修'), ('dept-tcm-elective', '專業選修');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-tcm-elective', 'd1', '系選修', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-tcm-elective', 'd1', '中醫藥基礎研究概論與實作'),
  ('dept-tcm-elective', 'd1', '中醫藥研究'),
  ('dept-tcm-elective', 'd1', '中醫診斷實習'),
  ('dept-tcm-elective', 'd1', '針灸治療學實習'),
  ('dept-tcm-elective', 'd1', '中醫英文'),
  ('dept-tcm-elective', 'd1', '行為科學'),
  ('dept-tcm-elective', 'd1', '中醫文化講座'),
  ('dept-tcm-elective', 'd1', '中醫藥膳與美容'),
  ('dept-tcm-elective', 'd1', '中藥絲路'),
  ('dept-tcm-elective', 'd1', '醫用台語'),
  ('dept-tcm-elective', 'd1', '中藥藥理學'),
  ('dept-tcm-elective', 'd1', '心電圖判讀'),
  ('dept-tcm-elective', 'd1', '實證醫學'),
  ('dept-tcm-elective', 'd1', '口腔內科暨診斷學(一)'),
  ('dept-tcm-elective', 'd1', '中醫台語'),
  ('dept-tcm-elective', 'd1', '急診醫學'),
  ('dept-tcm-elective', 'd1', '病歷寫作之原理及應用'),
  ('dept-tcm-elective', 'd1', '臨床推理'),
  ('dept-tcm-elective', 'd1', '口腔內科暨診斷學(二)');

-- 中醫學系(雙主修)
INSERT OR IGNORE INTO departments(id, name) VALUES ('tcm2', '中醫學系(雙主修)');
INSERT OR IGNORE INTO department_aliases(department_id, alias) VALUES ('tcm2', '中醫系雙主修');
INSERT OR IGNORE INTO department_aliases(department_id, alias) VALUES ('tcm2', '中醫系(雙主修)');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-tcm2-total', 'tcm2', '112+', '畢業總學分', 'total', 314, 0, 0, 0, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '115 學年度入學必選修科目表；112–114 入學請以當年科目表覆核');
INSERT OR IGNORE INTO rule_replaces(rule_id, replaced_rule_id) VALUES ('dept-tcm2-total', 'total');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-tcm2-required', 'tcm2', '112+', '系定必修', 'credits', 283, 0, 0, 0, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '必修 283 學分（含中醫實習 45、西醫實習 48 學分；六年級臨床實習另需於清單內選修 16 學分）。');
INSERT OR IGNORE INTO rule_categories(rule_id, category) VALUES ('dept-tcm2-required', '系定必修'), ('dept-tcm2-required', '系必修'), ('dept-tcm2-required', '專業必修');
INSERT OR IGNORE INTO rule_courses(rule_id, course_name, mode) VALUES
  ('dept-tcm2-required', '生物學(1)', 'include_exact'),
  ('dept-tcm2-required', '生物學實驗', 'include_exact'),
  ('dept-tcm2-required', '醫用微積分', 'include_exact'),
  ('dept-tcm2-required', '有機化學', 'include_exact'),
  ('dept-tcm2-required', '有機化學實驗', 'include_exact'),
  ('dept-tcm2-required', '中醫基礎理論', 'include_exact'),
  ('dept-tcm2-required', '中國醫學史', 'include_exact'),
  ('dept-tcm2-required', '物理學(含實驗)', 'include_exact'),
  ('dept-tcm2-required', '中醫診斷學', 'include_exact'),
  ('dept-tcm2-required', '內經', 'include_exact'),
  ('dept-tcm2-required', '物理化學(含分析)', 'include_exact'),
  ('dept-tcm2-required', '物理化學實驗(含分析)', 'include_exact'),
  ('dept-tcm2-required', '初步見識醫院(一)', 'include_exact'),
  ('dept-tcm2-required', '難經', 'include_exact'),
  ('dept-tcm2-required', '醫學英文', 'include_exact'),
  ('dept-tcm2-required', '生物化學', 'include_exact'),
  ('dept-tcm2-required', '生物化學實驗', 'include_exact'),
  ('dept-tcm2-required', '問題導向式基礎醫學分組討論', 'include_exact'),
  ('dept-tcm2-required', '中醫方藥學(1)', 'include_exact'),
  ('dept-tcm2-required', '初步見識醫院(二)', 'include_exact'),
  ('dept-tcm2-required', '生物統計學', 'include_exact'),
  ('dept-tcm2-required', '微生物學', 'include_exact'),
  ('dept-tcm2-required', '免疫學', 'include_exact'),
  ('dept-tcm2-required', '微生物學及免疫學實驗', 'include_exact'),
  ('dept-tcm2-required', '公共衛生學：流行病學', 'include_exact'),
  ('dept-tcm2-required', '中醫方藥學(2)', 'include_exact'),
  ('dept-tcm2-required', '中醫藥劑學(含實驗)', 'include_exact'),
  ('dept-tcm2-required', '傷寒論', 'include_exact'),
  ('dept-tcm2-required', '生死學', 'include_exact'),
  ('dept-tcm2-required', '大體解剖學', 'include_exact'),
  ('dept-tcm2-required', '大體解剖學實驗', 'include_exact'),
  ('dept-tcm2-required', '胚胎及發育生物學', 'include_exact'),
  ('dept-tcm2-required', '組織學', 'include_exact'),
  ('dept-tcm2-required', '組織學實驗', 'include_exact'),
  ('dept-tcm2-required', '影像解剖學', 'include_exact'),
  ('dept-tcm2-required', '公共衛生學：環境醫學', 'include_exact'),
  ('dept-tcm2-required', '公共衛生學：預防醫學', 'include_exact'),
  ('dept-tcm2-required', '神經生物學', 'include_exact'),
  ('dept-tcm2-required', '生理學', 'include_exact'),
  ('dept-tcm2-required', '生理學實驗', 'include_exact'),
  ('dept-tcm2-required', '醫學遺傳學', 'include_exact'),
  ('dept-tcm2-required', '寄生蟲學', 'include_exact'),
  ('dept-tcm2-required', '寄生蟲學實驗', 'include_exact'),
  ('dept-tcm2-required', '經絡腧穴學', 'include_exact'),
  ('dept-tcm2-required', '中醫內科學(1)', 'include_exact'),
  ('dept-tcm2-required', '中醫病案學', 'include_exact'),
  ('dept-tcm2-required', '金匱要略', 'include_exact'),
  ('dept-tcm2-required', '中醫眼耳鼻喉科學', 'include_exact'),
  ('dept-tcm2-required', '病理學', 'include_exact'),
  ('dept-tcm2-required', '病理學實驗', 'include_exact'),
  ('dept-tcm2-required', '病態生理學', 'include_exact'),
  ('dept-tcm2-required', '藥理學', 'include_exact'),
  ('dept-tcm2-required', '藥理學實驗', 'include_exact'),
  ('dept-tcm2-required', '中醫內科學(2)', 'include_exact'),
  ('dept-tcm2-required', '針灸治療學', 'include_exact'),
  ('dept-tcm2-required', '中醫傷科學', 'include_exact'),
  ('dept-tcm2-required', '社區醫學', 'include_exact'),
  ('dept-tcm2-required', '醫療人文與臨床倫理', 'include_exact'),
  ('dept-tcm2-required', '醫療品質', 'include_exact'),
  ('dept-tcm2-required', '醫療法規', 'include_exact'),
  ('dept-tcm2-required', '中醫臨床技能', 'include_exact'),
  ('dept-tcm2-required', '實驗診斷學(含見習)', 'include_exact'),
  ('dept-tcm2-required', '臨床診斷學', 'include_exact'),
  ('dept-tcm2-required', '臨床診斷學實習', 'include_exact'),
  ('dept-tcm2-required', '臨床技巧與溝通(含實習)', 'include_exact'),
  ('dept-tcm2-required', '臨床醫學緒論', 'include_exact'),
  ('dept-tcm2-required', '心臟血管學', 'include_exact'),
  ('dept-tcm2-required', '呼吸學', 'include_exact'),
  ('dept-tcm2-required', '消化肝膽學', 'include_exact'),
  ('dept-tcm2-required', '風濕免疫及感染學', 'include_exact'),
  ('dept-tcm2-required', '內分泌學', 'include_exact'),
  ('dept-tcm2-required', '醫學研究與論文寫作(1)', 'include_exact'),
  ('dept-tcm2-required', '中醫外科學', 'include_exact'),
  ('dept-tcm2-required', '溫病學', 'include_exact'),
  ('dept-tcm2-required', '醫學研究導論', 'include_exact'),
  ('dept-tcm2-required', '營養學', 'include_exact'),
  ('dept-tcm2-required', '法醫學', 'include_exact'),
  ('dept-tcm2-required', '醫學研究與論文寫作(2)', 'include_exact'),
  ('dept-tcm2-required', '中醫兒科學', 'include_exact'),
  ('dept-tcm2-required', '中醫婦科學', 'include_exact'),
  ('dept-tcm2-required', '中醫家庭醫學科', 'include_exact'),
  ('dept-tcm2-required', '中西醫內科學', 'include_exact'),
  ('dept-tcm2-required', '腎臟及泌尿學', 'include_exact'),
  ('dept-tcm2-required', '血液及腫瘤學', 'include_exact'),
  ('dept-tcm2-required', '神經、精神及麻醉學', 'include_exact'),
  ('dept-tcm2-required', '臨床神經學', 'include_exact'),
  ('dept-tcm2-required', '精神醫學', 'include_exact'),
  ('dept-tcm2-required', '麻醉科學', 'include_exact'),
  ('dept-tcm2-required', '肌肉骨骼及復健學', 'include_exact'),
  ('dept-tcm2-required', '生殖、發育及成長學', 'include_exact'),
  ('dept-tcm2-required', '婦產科學', 'include_exact'),
  ('dept-tcm2-required', '小兒科學', 'include_exact'),
  ('dept-tcm2-required', '感官學', 'include_exact'),
  ('dept-tcm2-required', '眼科學', 'include_exact'),
  ('dept-tcm2-required', '耳鼻喉科學', 'include_exact'),
  ('dept-tcm2-required', '皮膚科學', 'include_exact'),
  ('dept-tcm2-required', '內科學實習', 'include_exact'),
  ('dept-tcm2-required', '外科學實習', 'include_exact'),
  ('dept-tcm2-required', '婦產科學實習', 'include_exact'),
  ('dept-tcm2-required', '小兒科學實習', 'include_exact'),
  ('dept-tcm2-required', '家庭醫學科實習', 'include_exact'),
  ('dept-tcm2-required', '皮膚科實習', 'include_exact'),
  ('dept-tcm2-required', '神經內科實習', 'include_exact'),
  ('dept-tcm2-required', '內科實習', 'include_exact'),
  ('dept-tcm2-required', '外科實習', 'include_exact'),
  ('dept-tcm2-required', '婦產科實習', 'include_exact'),
  ('dept-tcm2-required', '小兒科實習', 'include_exact'),
  ('dept-tcm2-required', '急診醫學科實習', 'include_exact'),
  ('dept-tcm2-required', '神經科實習', 'include_exact'),
  ('dept-tcm2-required', '精神科實習', 'include_exact'),
  ('dept-tcm2-required', '影像診療科實習', 'include_exact'),
  ('dept-tcm2-required', '臨床技能測驗(OSCE)', 'include_exact'),
  ('dept-tcm2-required', '眼科實習', 'include_exact'),
  ('dept-tcm2-required', '解剖病理科實習', 'include_exact'),
  ('dept-tcm2-required', '麻醉科實習', 'include_exact'),
  ('dept-tcm2-required', '檢驗醫學科實習', 'include_exact'),
  ('dept-tcm2-required', '耳鼻喉科學實習', 'include_exact'),
  ('dept-tcm2-required', '校外專題實習(1)', 'include_exact'),
  ('dept-tcm2-required', '校外專題實習(2)', 'include_exact'),
  ('dept-tcm2-required', '復健科實習', 'include_exact'),
  ('dept-tcm2-required', '核子醫學科實習', 'include_exact'),
  ('dept-tcm2-required', '放射腫瘤科實習', 'include_exact'),
  ('dept-tcm2-required', '老年醫學臨床實習', 'include_exact'),
  ('dept-tcm2-required', '中醫內科學實習(1)', 'include_exact'),
  ('dept-tcm2-required', '中醫內科學實習(2)', 'include_exact'),
  ('dept-tcm2-required', '針灸科學實習', 'include_exact'),
  ('dept-tcm2-required', '中醫傷科學實習', 'include_exact'),
  ('dept-tcm2-required', '中醫婦科學實習', 'include_exact'),
  ('dept-tcm2-required', '中醫兒科學實習', 'include_exact');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-tcm2-elective', 'tcm2', '112+', '系選修（至少 2 學分）', 'credits', 2, 0, 0, 1, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '選修 6 學分：系選修至少 2 學分，他系至多 4 學分（須於醫學系「醫學人文選修課程(一)(二)」至少修一門 2 學分）。');
INSERT OR IGNORE INTO rule_categories(rule_id, category) VALUES ('dept-tcm2-elective', '系定選修'), ('dept-tcm2-elective', '系選修'), ('dept-tcm2-elective', '專業選修');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-tcm2-elective', 'd1', '系選修', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-tcm2-elective', 'd1', '中醫藥基礎研究概論與實作'),
  ('dept-tcm2-elective', 'd1', '中醫藥研究'),
  ('dept-tcm2-elective', 'd1', '中醫診斷實習'),
  ('dept-tcm2-elective', 'd1', '針灸治療學實習'),
  ('dept-tcm2-elective', 'd1', '行為科學'),
  ('dept-tcm2-elective', 'd1', '中醫文化講座'),
  ('dept-tcm2-elective', 'd1', '中醫藥膳與美容'),
  ('dept-tcm2-elective', 'd1', '中藥絲路'),
  ('dept-tcm2-elective', 'd1', '醫用台語'),
  ('dept-tcm2-elective', 'd1', '中藥藥理學'),
  ('dept-tcm2-elective', 'd1', '心電圖判讀'),
  ('dept-tcm2-elective', 'd1', '實證醫學'),
  ('dept-tcm2-elective', 'd1', '口腔內科暨診斷學(一)'),
  ('dept-tcm2-elective', 'd1', '中醫台語'),
  ('dept-tcm2-elective', 'd1', '急診醫學'),
  ('dept-tcm2-elective', 'd1', '病歷寫作之原理及應用'),
  ('dept-tcm2-elective', 'd1', '臨床推理'),
  ('dept-tcm2-elective', 'd1', '口腔內科暨診斷學(二)');

-- 呼吸治療學系
INSERT OR IGNORE INTO departments(id, name) VALUES ('rt', '呼吸治療學系');
INSERT OR IGNORE INTO department_aliases(department_id, alias) VALUES ('rt', '呼治系');
INSERT OR IGNORE INTO department_aliases(department_id, alias) VALUES ('rt', '呼吸治療');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-rt-total', 'rt', '112+', '畢業總學分', 'total', 130, 0, 0, 0, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '115 學年度入學必選修科目表；112–114 入學請以當年科目表覆核');
INSERT OR IGNORE INTO rule_replaces(rule_id, replaced_rule_id) VALUES ('dept-rt-total', 'total');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-rt-required', 'rt', '112+', '系定必修', 'credits', 88, 0, 0, 0, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '必修 88 學分（含臨床實習 18 學分）。');
INSERT OR IGNORE INTO rule_categories(rule_id, category) VALUES ('dept-rt-required', '系定必修'), ('dept-rt-required', '系必修'), ('dept-rt-required', '專業必修');
INSERT OR IGNORE INTO rule_courses(rule_id, course_name, mode) VALUES
  ('dept-rt-required', '普通生物學(1)', 'include_exact'),
  ('dept-rt-required', '普通生物學實驗(1)', 'include_exact'),
  ('dept-rt-required', '呼吸照護導論', 'include_exact'),
  ('dept-rt-required', '普通生物學(2)', 'include_exact'),
  ('dept-rt-required', '普通生物學實驗(2)', 'include_exact'),
  ('dept-rt-required', '解剖學', 'include_exact'),
  ('dept-rt-required', '解剖學實驗', 'include_exact'),
  ('dept-rt-required', '普通物理學', 'include_exact'),
  ('dept-rt-required', '普通物理學實驗', 'include_exact'),
  ('dept-rt-required', '醫學倫理', 'include_exact'),
  ('dept-rt-required', '基本照護技巧', 'include_exact'),
  ('dept-rt-required', '生理學', 'include_exact'),
  ('dept-rt-required', '生理學實驗', 'include_exact'),
  ('dept-rt-required', '基本呼吸照護及器材學(一)', 'include_exact'),
  ('dept-rt-required', '基本呼吸照護及器材學實驗(一)', 'include_exact'),
  ('dept-rt-required', '微生物免疫學', 'include_exact'),
  ('dept-rt-required', '微生物免疫學實驗', 'include_exact'),
  ('dept-rt-required', '病理生理學', 'include_exact'),
  ('dept-rt-required', '藥理學', 'include_exact'),
  ('dept-rt-required', '身體檢查與評估', 'include_exact'),
  ('dept-rt-required', '基本呼吸照護及器材學(二)', 'include_exact'),
  ('dept-rt-required', '基本呼吸照護及器材學實驗(二)', 'include_exact'),
  ('dept-rt-required', '生物統計', 'include_exact'),
  ('dept-rt-required', '心肺疾病學', 'include_exact'),
  ('dept-rt-required', '呼吸器生理及臨床運用', 'include_exact'),
  ('dept-rt-required', '呼吸器生理及臨床運用實驗', 'include_exact'),
  ('dept-rt-required', '基本呼吸照護實習', 'include_exact'),
  ('dept-rt-required', '肺影像攝影學', 'include_exact'),
  ('dept-rt-required', '研究導論', 'include_exact'),
  ('dept-rt-required', '呼吸照護專題研討(1)', 'include_exact'),
  ('dept-rt-required', '臨床心肺檢驗監測學', 'include_exact'),
  ('dept-rt-required', '臨床心肺檢驗監測學實驗', 'include_exact'),
  ('dept-rt-required', '重症呼吸照護學', 'include_exact'),
  ('dept-rt-required', '重症呼吸照護學實習', 'include_exact'),
  ('dept-rt-required', '呼吸照護藥理學', 'include_exact'),
  ('dept-rt-required', '長期呼吸照護學', 'include_exact'),
  ('dept-rt-required', '長期呼吸照護學實習', 'include_exact'),
  ('dept-rt-required', '呼吸照護專題研討(2)', 'include_exact'),
  ('dept-rt-required', '小兒呼吸照護學', 'include_exact'),
  ('dept-rt-required', '小兒呼吸照護學實習', 'include_exact'),
  ('dept-rt-required', '呼吸照護專題實作(1)', 'include_exact'),
  ('dept-rt-required', '綜合臨床實習', 'include_exact'),
  ('dept-rt-required', '呼吸照護專題實作(2)', 'include_exact');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-rt-elective', 'rt', '112+', '系選修（至少 13 學分）', 'credits', 13, 0, 0, 1, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '選修 17 學分：系選修至少 13 學分，他系至多 4 學分；生物化學至多承認 4 學分。');
INSERT OR IGNORE INTO rule_categories(rule_id, category) VALUES ('dept-rt-elective', '系定選修'), ('dept-rt-elective', '系選修'), ('dept-rt-elective', '專業選修');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-rt-elective', 'd1', '系選修', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-rt-elective', 'd1', '科學、醫療技術與社會'),
  ('dept-rt-elective', 'd1', '普通心理學'),
  ('dept-rt-elective', 'd1', '老人生理變化與疾病'),
  ('dept-rt-elective', 'd1', '生物化學'),
  ('dept-rt-elective', 'd1', '普通化學'),
  ('dept-rt-elective', 'd1', '普通化學實驗'),
  ('dept-rt-elective', 'd1', '微積分'),
  ('dept-rt-elective', 'd1', '初階醫用台語'),
  ('dept-rt-elective', 'd1', '進階醫用台語'),
  ('dept-rt-elective', 'd1', '流行疾病學導論'),
  ('dept-rt-elective', 'd1', '健康保險制度'),
  ('dept-rt-elective', 'd1', '公共衛生學'),
  ('dept-rt-elective', 'd1', '老年社會學'),
  ('dept-rt-elective', 'd1', '藥理學實驗'),
  ('dept-rt-elective', 'd1', '睡眠醫學'),
  ('dept-rt-elective', 'd1', '疾病營養學'),
  ('dept-rt-elective', 'd1', '公共衛生學-預防醫學'),
  ('dept-rt-elective', 'd1', '公共衛生學-環境醫學'),
  ('dept-rt-elective', 'd1', '文獻研讀'),
  ('dept-rt-elective', 'd1', '機械通氣導論'),
  ('dept-rt-elective', 'd1', '胸腔醫學特論'),
  ('dept-rt-elective', 'd1', '高齡健康照護與福利政策'),
  ('dept-rt-elective', 'd1', 'SPSS軟體應用'),
  ('dept-rt-elective', 'd1', '海外實習'),
  ('dept-rt-elective', 'd1', '產業見習');

-- 生物醫學系
INSERT OR IGNORE INTO departments(id, name) VALUES ('bms', '生物醫學系');
INSERT OR IGNORE INTO department_aliases(department_id, alias) VALUES ('bms', '生醫系');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-bms-total', 'bms', '112+', '畢業總學分', 'total', 128, 0, 0, 0, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '115 學年度入學必選修科目表；112–114 入學請以當年科目表覆核');
INSERT OR IGNORE INTO rule_replaces(rule_id, replaced_rule_id) VALUES ('dept-bms-total', 'total');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-bms-required', 'bms', '112+', '系定必修', 'credits', 56, 0, 0, 0, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '115 學年度入學必選修科目表；112–114 入學請以當年科目表覆核');
INSERT OR IGNORE INTO rule_categories(rule_id, category) VALUES ('dept-bms-required', '系定必修'), ('dept-bms-required', '系必修'), ('dept-bms-required', '專業必修');
INSERT OR IGNORE INTO rule_courses(rule_id, course_name, mode) VALUES
  ('dept-bms-required', '普通生物學(1)', 'include_exact'),
  ('dept-bms-required', '普通生物學(2)', 'include_exact'),
  ('dept-bms-required', '普通生物學實驗(1)', 'include_exact'),
  ('dept-bms-required', '普通生物學實驗(2)', 'include_exact'),
  ('dept-bms-required', '普通物理學', 'include_exact'),
  ('dept-bms-required', '普通化學', 'include_exact'),
  ('dept-bms-required', '普通化學實驗', 'include_exact'),
  ('dept-bms-required', '有機化學', 'include_exact'),
  ('dept-bms-required', '有機化學實驗', 'include_exact'),
  ('dept-bms-required', '生物人的程式設計入門', 'include_exact'),
  ('dept-bms-required', '生物數學(1)', 'include_exact'),
  ('dept-bms-required', '生物統計學導論', 'include_exact'),
  ('dept-bms-required', '生物化學', 'include_exact'),
  ('dept-bms-required', '生物化學實驗', 'include_exact'),
  ('dept-bms-required', '分子生物學', 'include_exact'),
  ('dept-bms-required', '分子生物學實驗', 'include_exact'),
  ('dept-bms-required', '細胞生物學', 'include_exact'),
  ('dept-bms-required', '生理學', 'include_exact'),
  ('dept-bms-required', '分析化學', 'include_exact'),
  ('dept-bms-required', '專題討論(1)', 'include_exact'),
  ('dept-bms-required', '專題討論(2)', 'include_exact'),
  ('dept-bms-required', '專題研究(1)', 'include_exact'),
  ('dept-bms-required', '專題研究(2)', 'include_exact'),
  ('dept-bms-required', '遺傳學', 'include_exact'),
  ('dept-bms-required', '生物免疫學', 'include_exact'),
  ('dept-bms-required', '微生物學', 'include_exact'),
  ('dept-bms-required', '體學概論', 'include_exact');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-bms-elective', 'bms', '112+', '系選修（至少 43 學分）', 'credits', 43, 0, 0, 1, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '選修 47 學分：系選修至少 43 學分，他系至多 4 學分；畢業前須完成至少一個系專業學程。');
INSERT OR IGNORE INTO rule_categories(rule_id, category) VALUES ('dept-bms-elective', '系定選修'), ('dept-bms-elective', '系選修'), ('dept-bms-elective', '專業選修');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-bms-elective', 'd1', '臨床試驗專業學程', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-bms-elective', 'd1', '生物統計資料分析與軟體應用'),
  ('dept-bms-elective', 'd1', '人體疾病概論'),
  ('dept-bms-elective', 'd1', '藥理學概論'),
  ('dept-bms-elective', 'd1', '臨床試驗文獻討論(1)'),
  ('dept-bms-elective', 'd1', '臨床試驗藥物動力與藥效學'),
  ('dept-bms-elective', 'd1', '臨床試驗文獻討論(2)'),
  ('dept-bms-elective', 'd1', '臨床試驗數據科學'),
  ('dept-bms-elective', 'd1', '臨床試驗專業英文'),
  ('dept-bms-elective', 'd1', '流行病學理論'),
  ('dept-bms-elective', 'd1', '臨床試驗原理與方法'),
  ('dept-bms-elective', 'd1', '臨床試驗人才培育');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-bms-elective', 'd2', '生技產業專業學程', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-bms-elective', 'd2', '基因工程與原理'),
  ('dept-bms-elective', 'd2', '高等生物化學'),
  ('dept-bms-elective', 'd2', '生物科技管理概論'),
  ('dept-bms-elective', 'd2', '研究實作(1)'),
  ('dept-bms-elective', 'd2', '研究實作(2)'),
  ('dept-bms-elective', 'd2', '生物統計資料分析與軟體應用'),
  ('dept-bms-elective', 'd2', '生命科學技術實習(1)'),
  ('dept-bms-elective', 'd2', '生命科學技術實習(2)'),
  ('dept-bms-elective', 'd2', '生命科學技術實習(3)'),
  ('dept-bms-elective', 'd2', '生技產業導論'),
  ('dept-bms-elective', 'd2', '藥理學概論'),
  ('dept-bms-elective', 'd2', '生物科技產業專業英文'),
  ('dept-bms-elective', 'd2', '生物醫學新創事業策略實務'),
  ('dept-bms-elective', 'd2', '幹細胞學'),
  ('dept-bms-elective', 'd2', '組織工程與再生醫學之應用'),
  ('dept-bms-elective', 'd2', '生技產業專題討論(1)'),
  ('dept-bms-elective', 'd2', '生技產業專題討論(2)'),
  ('dept-bms-elective', 'd2', '高等微生物學'),
  ('dept-bms-elective', 'd2', '企業實習'),
  ('dept-bms-elective', 'd2', '生物光學感測'),
  ('dept-bms-elective', 'd2', '分離科學');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-bms-elective', 'd3', '生醫研究專業學程', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-bms-elective', 'd3', '高等生物化學'),
  ('dept-bms-elective', 'd3', '研究實作(1)'),
  ('dept-bms-elective', 'd3', '研究實作(2)'),
  ('dept-bms-elective', 'd3', '神經科學導論'),
  ('dept-bms-elective', 'd3', '基因工程與原理'),
  ('dept-bms-elective', 'd3', '胚胎學'),
  ('dept-bms-elective', 'd3', '科學寫作'),
  ('dept-bms-elective', 'd3', '心血管生理學'),
  ('dept-bms-elective', 'd3', '細胞與突觸神經生理學'),
  ('dept-bms-elective', 'd3', '英文科學寫作與報告'),
  ('dept-bms-elective', 'd3', '代謝體學'),
  ('dept-bms-elective', 'd3', '蛋白質體學'),
  ('dept-bms-elective', 'd3', '發育生物學概論'),
  ('dept-bms-elective', 'd3', '藥理學概論'),
  ('dept-bms-elective', 'd3', '生物演化'),
  ('dept-bms-elective', 'd3', '分子病毒學概論'),
  ('dept-bms-elective', 'd3', '生命科學研究導論'),
  ('dept-bms-elective', 'd3', '量化大數據分析與繪圖'),
  ('dept-bms-elective', 'd3', '生物資訊學'),
  ('dept-bms-elective', 'd3', '專題討論(3)'),
  ('dept-bms-elective', 'd3', '專題討論(4)'),
  ('dept-bms-elective', 'd3', '學士論文(1)'),
  ('dept-bms-elective', 'd3', '學士論文(2)'),
  ('dept-bms-elective', 'd3', '腫瘤生物學及癌症治療'),
  ('dept-bms-elective', 'd3', '表觀遺傳學'),
  ('dept-bms-elective', 'd3', '高等微生物學'),
  ('dept-bms-elective', 'd3', '細胞分化的生物模式');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-bms-elective', 'd4', '全英生資專業學程', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-bms-elective', 'd4', '生物資料庫概論'),
  ('dept-bms-elective', 'd4', '生物資訊學'),
  ('dept-bms-elective', 'd4', '專題討論(3)-生資組'),
  ('dept-bms-elective', 'd4', '專題討論(4)-生資組'),
  ('dept-bms-elective', 'd4', '學士論文(1)-英文班'),
  ('dept-bms-elective', 'd4', '學士論文(2)-英文班'),
  ('dept-bms-elective', 'd4', '體學特論');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-bms-elective', 'd5', '其他選修', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-bms-elective', 'd5', '生物科普選讀'),
  ('dept-bms-elective', 'd5', '台灣本土生物多樣性'),
  ('dept-bms-elective', 'd5', '生物數學(2)'),
  ('dept-bms-elective', 'd5', '科學的人文社會觀'),
  ('dept-bms-elective', 'd5', '研究導覽(1)'),
  ('dept-bms-elective', 'd5', '研究導覽(2)'),
  ('dept-bms-elective', 'd5', '生醫光電概論'),
  ('dept-bms-elective', 'd5', '醫學科普導論'),
  ('dept-bms-elective', 'd5', '動物行為'),
  ('dept-bms-elective', 'd5', '代謝體學實驗'),
  ('dept-bms-elective', 'd5', '網頁程式設計與應用'),
  ('dept-bms-elective', 'd5', '實驗生物學'),
  ('dept-bms-elective', 'd5', '免疫與疾病'),
  ('dept-bms-elective', 'd5', '生理心理學'),
  ('dept-bms-elective', 'd5', '生醫實驗助教培育實務'),
  ('dept-bms-elective', 'd5', '分子遺傳學和基因組工程'),
  ('dept-bms-elective', 'd5', '生命科學技術實習(4)'),
  ('dept-bms-elective', 'd5', '分子醫學'),
  ('dept-bms-elective', 'd5', '分子細胞生物學特論'),
  ('dept-bms-elective', 'd5', '老化與健康老化'),
  ('dept-bms-elective', 'd5', '生物資料庫與系統生物學');

-- 醫學影像暨放射科學系
INSERT OR IGNORE INTO departments(id, name) VALUES ('mirs', '醫學影像暨放射科學系');
INSERT OR IGNORE INTO department_aliases(department_id, alias) VALUES ('mirs', '醫放系');
INSERT OR IGNORE INTO department_aliases(department_id, alias) VALUES ('mirs', '醫學影像暨放射');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-mirs-total', 'mirs', '112+', '畢業總學分', 'total', 129, 0, 0, 0, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '115 學年度入學必選修科目表；112–114 入學請以當年科目表覆核');
INSERT OR IGNORE INTO rule_replaces(rule_id, replaced_rule_id) VALUES ('dept-mirs-total', 'total');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-mirs-required', 'mirs', '112+', '系定必修', 'credits', 98, 0, 0, 0, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '必修 98 學分（含校外實習 18 學分）。');
INSERT OR IGNORE INTO rule_categories(rule_id, category) VALUES ('dept-mirs-required', '系定必修'), ('dept-mirs-required', '系必修'), ('dept-mirs-required', '專業必修');
INSERT OR IGNORE INTO rule_courses(rule_id, course_name, mode) VALUES
  ('dept-mirs-required', '普通生物學(1)', 'include_exact'),
  ('dept-mirs-required', '普通生物學(2)', 'include_exact'),
  ('dept-mirs-required', '普通化學(1)', 'include_exact'),
  ('dept-mirs-required', '普通化學(2)', 'include_exact'),
  ('dept-mirs-required', '普通物理學(1)', 'include_exact'),
  ('dept-mirs-required', '普通物理學(2)', 'include_exact'),
  ('dept-mirs-required', '微積分(1)', 'include_exact'),
  ('dept-mirs-required', '微積分(2)', 'include_exact'),
  ('dept-mirs-required', '醫學影像暨放射科學概論', 'include_exact'),
  ('dept-mirs-required', '電腦程式設計及實習', 'include_exact'),
  ('dept-mirs-required', '放射物理(1)', 'include_exact'),
  ('dept-mirs-required', '放射物理(2)', 'include_exact'),
  ('dept-mirs-required', '輻射生物', 'include_exact'),
  ('dept-mirs-required', '輻射度量', 'include_exact'),
  ('dept-mirs-required', '應用數學(1)', 'include_exact'),
  ('dept-mirs-required', '研究導覽', 'include_exact'),
  ('dept-mirs-required', '解剖學(含實驗)', 'include_exact'),
  ('dept-mirs-required', '生理學', 'include_exact'),
  ('dept-mirs-required', '輻射安全學', 'include_exact'),
  ('dept-mirs-required', '放射診斷器材學', 'include_exact'),
  ('dept-mirs-required', '校外實習', 'include_exact'),
  ('dept-mirs-required', '放射診斷原理與技術學(1)', 'include_exact'),
  ('dept-mirs-required', '放射診斷原理與技術學(2)', 'include_exact'),
  ('dept-mirs-required', '放射治療原理與技術學(1)', 'include_exact'),
  ('dept-mirs-required', '放射治療原理與技術學(2)', 'include_exact'),
  ('dept-mirs-required', '核子醫學原理與技術學(1)', 'include_exact'),
  ('dept-mirs-required', '核子醫學原理與技術學(2)', 'include_exact'),
  ('dept-mirs-required', '影像解剖學', 'include_exact'),
  ('dept-mirs-required', '超音波學', 'include_exact'),
  ('dept-mirs-required', '核子醫學器材學', 'include_exact'),
  ('dept-mirs-required', '磁振學', 'include_exact'),
  ('dept-mirs-required', '病理學', 'include_exact'),
  ('dept-mirs-required', '醫學倫理', 'include_exact'),
  ('dept-mirs-required', '放射藥物學', 'include_exact'),
  ('dept-mirs-required', '牙科X光診斷技術學實習', 'include_exact'),
  ('dept-mirs-required', '骨質密度測定及紅外線掃瞄實習', 'include_exact'),
  ('dept-mirs-required', '一般及特殊造影技術實習', 'include_exact'),
  ('dept-mirs-required', '核子醫學技術實習', 'include_exact'),
  ('dept-mirs-required', '放射治療技術(器材)實習', 'include_exact'),
  ('dept-mirs-required', '模具製作與模擬攝影技術實習', 'include_exact'),
  ('dept-mirs-required', '醫學物理學實習', 'include_exact'),
  ('dept-mirs-required', '超音波技術實習', 'include_exact'),
  ('dept-mirs-required', '電腦斷層技術實習', 'include_exact'),
  ('dept-mirs-required', '磁振造影技術實習', 'include_exact'),
  ('dept-mirs-required', '血管造影技術實習', 'include_exact'),
  ('dept-mirs-required', '書報討論', 'include_exact');
INSERT OR REPLACE INTO graduation_rules(id, department_id, admission_term_id, label, kind, required_credits, min_domains, min_credits_per_domain, same_department, source_url, source_note) VALUES ('dept-mirs-elective', 'mirs', '112+', '系選修（至少 2 學分）', 'credits', 2, 0, 0, 1, 'https://www.cgu.edu.tw/freshman/Contents?nodeId=19531', '選修 6 學分：系選修至少 2 學分，他系至多 4 學分；細胞生物學、生物化學、分子生物學、藥理學概論亦承認為系選修。');
INSERT OR IGNORE INTO rule_categories(rule_id, category) VALUES ('dept-mirs-elective', '系定選修'), ('dept-mirs-elective', '系選修'), ('dept-mirs-elective', '專業選修');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-mirs-elective', 'd1', '專業選修', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-mirs-elective', 'd1', '醫學名詞詮釋學'),
  ('dept-mirs-elective', 'd1', '生物統計學'),
  ('dept-mirs-elective', 'd1', '公共衛生學'),
  ('dept-mirs-elective', 'd1', '放射化學'),
  ('dept-mirs-elective', 'd1', '有機化學'),
  ('dept-mirs-elective', 'd1', '醫療專業之團隊協作'),
  ('dept-mirs-elective', 'd1', '應用電子學'),
  ('dept-mirs-elective', 'd1', '生醫訊號與系統'),
  ('dept-mirs-elective', 'd1', '應用數學(2)'),
  ('dept-mirs-elective', 'd1', '應用數學(3)'),
  ('dept-mirs-elective', 'd1', '專題研究(1)'),
  ('dept-mirs-elective', 'd1', '專題研究(2)'),
  ('dept-mirs-elective', 'd1', '專題研究(3)'),
  ('dept-mirs-elective', 'd1', '專題研究(4)'),
  ('dept-mirs-elective', 'd1', '電磁學'),
  ('dept-mirs-elective', 'd1', '醫事放射品質保證'),
  ('dept-mirs-elective', 'd1', '輻射劑量學'),
  ('dept-mirs-elective', 'd1', '熱物理學'),
  ('dept-mirs-elective', 'd1', '超音波學實驗'),
  ('dept-mirs-elective', 'd1', '核儀電子學'),
  ('dept-mirs-elective', 'd1', '醫學影像處理'),
  ('dept-mirs-elective', 'd1', '近代物理'),
  ('dept-mirs-elective', 'd1', '海外研習'),
  ('dept-mirs-elective', 'd1', '質子治療'),
  ('dept-mirs-elective', 'd1', '放射技術特論');
INSERT OR IGNORE INTO rule_domains(rule_id, domain_id, label, counted) VALUES ('dept-mirs-elective', 'd2', '外系承認', 1);
INSERT OR IGNORE INTO rule_domain_courses(rule_id, domain_id, course_name) VALUES
  ('dept-mirs-elective', 'd2', '細胞生物學'),
  ('dept-mirs-elective', 'd2', '生物化學'),
  ('dept-mirs-elective', 'd2', '分子生物學'),
  ('dept-mirs-elective', 'd2', '藥理學概論');
