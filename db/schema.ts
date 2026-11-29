import { integer, pgTable, serial, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";

const timestamps = () => ({
  createdAt: timestamp("created_at", { withTimezone: true, mode: "string" }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true, mode: "string" }).notNull().defaultNow(),
});

export const records = pgTable("assessment_records", {
  id: serial("id").primaryKey(),
  studentCode: text("student_code").notNull(),
  name: text("name").notNull(),
  className: text("class_name").notNull(),
  subject: text("subject").notNull(),
  term: text("term").notNull(),
  academicYear: text("academic_year").notNull().default("2026/2027"),
  classScore: integer("class_score").notNull().default(0),
  examScore: integer("exam_score").notNull().default(0),
  ...timestamps(),
}, (table) => [
  uniqueIndex("record_student_assessment_idx").on(table.studentCode, table.className, table.subject, table.term, table.academicYear),
]);

export const continuousAssessments = pgTable("continuous_assessments", {
  id: serial("id").primaryKey(),
  studentCode: text("student_code").notNull(),
  className: text("class_name").notNull(),
  subject: text("subject").notNull(),
  term: text("term").notNull(),
  academicYear: text("academic_year").notNull(),
  scores: text("scores").notNull().default("[]"),
  ...timestamps(),
}, (table) => [
  uniqueIndex("continuous_assessment_scope_idx").on(table.studentCode, table.className, table.subject, table.term, table.academicYear),
]);

export const examAssessments = pgTable("exam_assessments", {
  id: serial("id").primaryKey(),
  studentCode: text("student_code").notNull(),
  className: text("class_name").notNull(),
  subject: text("subject").notNull(),
  term: text("term").notNull(),
  academicYear: text("academic_year").notNull(),
  rawScore: integer("raw_score").notNull().default(0),
  ...timestamps(),
}, (table) => [
  uniqueIndex("exam_assessment_scope_idx").on(table.studentCode, table.className, table.subject, table.term, table.academicYear),
]);

export const mockAssessments = pgTable("mock_assessments", {
  id: serial("id").primaryKey(),
  studentCode: text("student_code").notNull(),
  className: text("class_name").notNull(),
  subject: text("subject").notNull(),
  term: text("term").notNull(),
  academicYear: text("academic_year").notNull(),
  scores: text("scores").notNull().default("[0,0,0,0]"),
  completedMocks: text("completed_mocks").notNull().default("[false,false,false,false]"),
  ...timestamps(),
}, (table) => [
  uniqueIndex("mock_assessment_scope_idx").on(table.studentCode, table.className, table.subject, table.term, table.academicYear),
]);

export const appMeta = pgTable("app_meta", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});

export const studentRoster = pgTable("student_roster", {
  id: serial("id").primaryKey(),
  studentCode: text("student_code").notNull(),
  name: text("name").notNull(),
  className: text("class_name").notNull(),
  ...timestamps(),
}, (table) => [
  uniqueIndex("roster_student_class_idx").on(table.studentCode, table.className),
]);

export const attendance = pgTable("student_attendance", {
  id: serial("id").primaryKey(),
  studentCode: text("student_code").notNull(),
  className: text("class_name").notNull(),
  attendanceDate: text("attendance_date").notNull(),
  status: text("status").notNull().default("Present"),
  updatedAt: timestamp("updated_at", { withTimezone: true, mode: "string" }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("attendance_student_date_idx").on(table.studentCode, table.className, table.attendanceDate),
]);

export const subjectPasswords = pgTable("subject_passwords", {
  id: serial("id").primaryKey(),
  className: text("class_name").notNull(),
  subject: text("subject").notNull(),
  passwordHash: text("password_hash").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true, mode: "string" }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("subject_password_class_idx").on(table.className, table.subject),
]);

export const subjectTeachers = pgTable("subject_teachers", {
  id: serial("id").primaryKey(),
  className: text("class_name").notNull(),
  subject: text("subject").notNull(),
  teacherName: text("teacher_name").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true, mode: "string" }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("subject_teacher_class_idx").on(table.className, table.subject),
]);

export const questionBank = pgTable("question_bank", {
  id: serial("id").primaryKey(),
  className: text("class_name").notNull(),
  subject: text("subject").notNull(),
  term: text("term").notNull(),
  topic: text("topic").notNull(),
  questionType: text("question_type").notNull(),
  difficulty: text("difficulty").notNull(),
  questionText: text("question_text").notNull(),
  options: text("options").notNull().default("[]"),
  answer: text("answer").notNull(),
  marks: integer("marks").notNull().default(1),
  createdBy: text("created_by").notNull().default("Subject teacher"),
  ...timestamps(),
});

export const lessonNoteSubmissions = pgTable("lesson_note_submissions", {
  id: serial("id").primaryKey(),
  teacherName: text("teacher_name").notNull(),
  subject: text("subject").notNull(),
  className: text("class_name").notNull(),
  week: text("week").notNull(),
  strand: text("strand").notNull().default(""),
  subStrand: text("sub_strand").notNull().default(""),
  noteData: text("note_data").notNull(),
  status: text("status").notNull().default("Pending"),
  headteacherComment: text("headteacher_comment").notNull().default(""),
  reviewedAt: timestamp("reviewed_at", { withTimezone: true, mode: "string" }),
  ...timestamps(),
});
