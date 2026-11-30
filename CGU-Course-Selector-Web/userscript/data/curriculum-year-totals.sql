CREATE TABLE IF NOT EXISTS curriculum_year_totals (
  academic_year TEXT NOT NULL, department_id TEXT NOT NULL, category TEXT NOT NULL,
  credits REAL NOT NULL, course_count INTEGER NOT NULL, calculation_status TEXT NOT NULL,
  PRIMARY KEY (academic_year, department_id, category)
);

INSERT OR REPLACE INTO curriculum_year_totals (academic_year, department_id, category, credits, course_count, calculation_status) VALUES ('111', '*', '通識多元選修', '403.5', '135', 'calculated');
INSERT OR REPLACE INTO curriculum_year_totals (academic_year, department_id, category, credits, course_count, calculation_status) VALUES ('111', '*', '通識核心課程', '84.0', '27', 'calculated');
INSERT OR REPLACE INTO curriculum_year_totals (academic_year, department_id, category, credits, course_count, calculation_status) VALUES ('112', '*', '通識多元選修', '452.0', '158', 'calculated');
INSERT OR REPLACE INTO curriculum_year_totals (academic_year, department_id, category, credits, course_count, calculation_status) VALUES ('112', '*', '通識核心課程', '75.0', '24', 'calculated');
INSERT OR REPLACE INTO curriculum_year_totals (academic_year, department_id, category, credits, course_count, calculation_status) VALUES ('113', '*', '通識多元選修', '476.79999999999995', '172', 'calculated');
INSERT OR REPLACE INTO curriculum_year_totals (academic_year, department_id, category, credits, course_count, calculation_status) VALUES ('113', '*', '通識核心課程', '87.0', '28', 'calculated');
INSERT OR REPLACE INTO curriculum_year_totals (academic_year, department_id, category, credits, course_count, calculation_status) VALUES ('114', '*', '通識多元選修', '431.79999999999995', '157', 'calculated');
INSERT OR REPLACE INTO curriculum_year_totals (academic_year, department_id, category, credits, course_count, calculation_status) VALUES ('114', '*', '通識核心課程', '69.0', '23', 'calculated');
INSERT OR REPLACE INTO curriculum_year_totals (academic_year, department_id, category, credits, course_count, calculation_status) VALUES ('115', '*', '通識多元選修', '393.79999999999995', '145', 'calculated');
INSERT OR REPLACE INTO curriculum_year_totals (academic_year, department_id, category, credits, course_count, calculation_status) VALUES ('115', '*', '通識核心課程', '63.0', '21', 'calculated');
