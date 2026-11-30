"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import SchemeOfWork from "./scheme-of-work";
import QuestionBank from "./question-bank";
import LessonNotes from "./lesson-notes";
import HeadteacherDashboard from "./headteacher-dashboard";
import TeacherPortal from "./teacher-portal";
import SchoolWebsite from "./school-website";
import { DEFAULT_SCHOOL_TEACHERS } from "./school-teachers";
import "./resources.css";

type Student = {
  id: number;
  studentCode: string;
  name: string;
  className: string;
  subject: string;
  term: string;
  classScore: number;
  examScore: number;
  updatedAt?: string;
};
type RosterStudent = { id: number; studentCode: string; name: string; className: string };
type ScoreProgress = { teacherName: string; className: string; subject: string; studentCount: number; exerciseCompleted: number; examCompleted: number; percentage: number; lastActivity: string | null };
type PerformanceStudent = { studentCode: string; name: string; className: string; subjectsRecorded: number; average: number; status: "Passed" | "Failed" };
type LevelPerformanceReport = { level: string; enrolled: number; assessed: number; unassessed: number; passed: number; failed: number; passPercentage: number; failPercentage: number; bestStudent: PerformanceStudent | null; students: PerformanceStudent[] };
type MockResult = { average: number; subjectsRecorded: number; grade: number | null } | null;
type MockPerformanceStudent = { studentCode: string; name: string; className: string; mocks: MockResult[]; overallAverage: number | null };
type MockSubjectStudent = { position: number; studentCode: string; name: string; className: string; score: number; grade: number | null; differenceFromAverage: number; standing: "Excellent" | "Satisfactory" | "Needs support" };
type MockSubjectAnalysis = { subject: string; expected: number; entered: number; completionPercentage: number; average: number | null; highest: number | null; lowest: number | null; redAverage: number | null; blueAverage: number | null; bestStudent: { studentCode: string; name: string; className: string; score: number; grade: number | null } | null; gradeDistribution: number[]; students: MockSubjectStudent[] };
type MockSubjectRosterStudent = { studentCode: string; name: string; className: string };

type View = "website" | "dashboard" | "scorebook" | "administrator" | "teacher" | "headteacher" | "resources" | "schemes" | "lessonNotes" | "questions" | "mockQuestions" | "reports" | "overall" | "settings";
type AdminSection = "students" | "teachers" | "passwords" | "schemes";
type ReportDetails = {
  academicYear: string;
  gender: string;
  address: string;
  contact: string;
  daysOpened: number;
  daysPresent: number;
  behaviour: string;
  punctuality: string;
  attitude: string;
  participation: string;
  teacherComment: string;
  headteacherComment: string;
  classTeacherName: string;
  headteacherName: string;
};

const SCHOOL_NAME = "1st November 1954 J.H.S.";
const JHS_SUBJECTS = [
  "English Language",
  "Mathematics",
  "Science",
  "Social Studies",
  "Computing",
  "Religious and Moral Education",
  "Creative Arts and Design",
  "Career Technology",
  "Ghanaian Language",
  "French",
] as const;
const SCHOOL_CLASSES = ["Basic 7 Red", "Basic 7 Blue", "Basic 8 Red", "Basic 8 Blue", "Basic 9 Red", "Basic 9 Blue"] as const;
const GRADE_LEVELS = ["Basic 7", "Basic 8", "Basic 9"] as const;
const ACADEMIC_YEARS = Array.from({ length: 10 }, (_, index) => `${2026 + index}/${2027 + index}`);

const navItems: { id: View; label: string; icon: string }[] = [
  { id: "website", label: "School Website", icon: "globe" },
  { id: "dashboard", label: "Dashboard", icon: "grid" },
  { id: "scorebook", label: "Scorebook", icon: "book" },
  { id: "administrator", label: "Administrator", icon: "settings" },
  { id: "teacher", label: "Teacher", icon: "users" },
  { id: "headteacher", label: "Headteacher", icon: "headteacher" },
  { id: "resources", label: "Resources", icon: "folder" },
  { id: "reports", label: "Reports", icon: "chart" },
  { id: "overall", label: "Overall Performance", icon: "chart" },
  { id: "settings", label: "Settings", icon: "settings" },
];

function Icon({ name, size = 22 }: { name: string; size?: number }) {
  const paths: Record<string, React.ReactNode> = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>,
    book: <><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></>,
    folder: <><path d="M3 5h6l2 2h10v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M3 9h18"/></>,
    file: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h6"/></>,
    users: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></>,
    headteacher: <><circle cx="12" cy="7" r="4"/><path d="M5 21v-2a7 7 0 0 1 14 0v2M9 14l3 3 3-3"/></>,
    chart: <><path d="M3 3v18h18"/><path d="M7 16v-5M12 16V7M17 16V4"/></>,
    settings: <><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06-2.83 2.83-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21h-4v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06-2.83-2.83.06-.06A1.65 1.65 0 0 0 4.6 15a1.65 1.65 0 0 0-1.51-1H3v-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06L7.04 4.3l.06.06A1.65 1.65 0 0 0 8.92 4a1.65 1.65 0 0 0 1-1.51V2h4v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06 2.83 2.83-.06.06A1.65 1.65 0 0 0 19.4 9c.12.6.65 1.03 1.26 1.03H21v4h-.34c-.61 0-1.14.43-1.26 1z"/></>,
    search: <><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></>,
    plus: <><path d="M12 5v14M5 12h14"/></>,
    download: <><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5M12 15V3"/></>,
    close: <><path d="M18 6 6 18M6 6l12 12"/></>,
    trash: <><path d="M3 6h18M8 6V4h8v2M19 6l-1 15H6L5 6M10 11v6M14 11v6"/></>,
    edit: <><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4z"/></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0"/></>,
    trophy: <><path d="M8 21h8M12 17v4M7 4h10v4a5 5 0 0 1-10 0z"/><path d="M7 6H4v2a4 4 0 0 0 4 4M17 6h3v2a4 4 0 0 1-4 4"/></>,
    alert: <><path d="M10.3 2.9 1.8 17a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 2.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/></>,
    question: <><path d="M9.1 9a3 3 0 1 1 5.2 2c-1.2 1.2-2.3 1.7-2.3 3"/><path d="M12 18h.01"/><circle cx="12" cy="12" r="9"/></>,
    globe: <><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"/></>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

function PerformanceTrend({ values }: { values: Array<{ term: string; average: number | null }> }) {
  const recorded = values.filter((item): item is { term: string; average: number } => item.average !== null);
  const points = recorded.map((item) => {
    const sourceIndex = values.findIndex((entry) => entry.term === item.term);
    return { ...item, x: 48 + sourceIndex * (452 / Math.max(values.length - 1, 1)), y: 190 - item.average * 1.45 };
  });
  const path = points.map((point, index) => `${index ? "L" : "M"}${point.x},${point.y}`).join(" ");
  return <div className="performance-chart" aria-label="Class average by term">
    <svg viewBox="0 0 540 230" role="img">
      {[0, 25, 50, 75, 100].map((value) => <g key={value}><line x1="48" x2="500" y1={190 - value * 1.45} y2={190 - value * 1.45}/><text x="8" y={195 - value * 1.45}>{value}%</text></g>)}
      {path && <><path className="trend-fill" d={`${path} L${points.at(-1)?.x},190 L${points[0]?.x},190 Z`}/><path className="trend-line" d={path}/>{points.map((point) => <g key={point.term}><circle cx={point.x} cy={point.y} r="5"/><text className="point-value" x={point.x} y={point.y - 12}>{point.average}%</text></g>)}</>}
    </svg>
    <div className="chart-labels">{values.map((item) => <span key={item.term}>{item.term}<small>{item.average === null ? "No data" : `${item.average}%`}</small></span>)}</div>
    {!recorded.length && <div className="chart-empty">Record scores to display the performance trend.</div>}
  </div>;
}

function ScoreDistribution({ students, onViewScorebook }: { students: Student[]; onViewScorebook: () => void }) {
  const ranges = [
    { label: "80% and above", count: students.filter((student) => student.classScore + student.examScore >= 80).length, color: "#087443" },
    { label: "60%–79%", count: students.filter((student) => { const score = student.classScore + student.examScore; return score >= 60 && score < 80; }).length, color: "#42a56f" },
    { label: "40%–59%", count: students.filter((student) => { const score = student.classScore + student.examScore; return score >= 40 && score < 60; }).length, color: "#e6b325" },
    { label: "20%–39%", count: students.filter((student) => { const score = student.classScore + student.examScore; return score >= 20 && score < 40; }).length, color: "#ed8c3c" },
    { label: "Below 20%", count: students.filter((student) => student.classScore + student.examScore < 20).length, color: "#ef4444" },
  ];
  let cursor = 0;
  const gradient = students.length ? ranges.map((range) => { const start = cursor; cursor += (range.count / students.length) * 100; return `${range.color} ${start}% ${cursor}%`; }).join(",") : "#e9efec 0 100%";
  return <><div className="distribution-visual"><div className="donut" style={{ background: `conic-gradient(${gradient})` }}><span><strong>{students.length}</strong>Students</span></div></div><div className="range-list">{ranges.map((range) => <div key={range.label}><i style={{ background: range.color }}/><span>{range.label}</span><b>{range.count}</b><small>{students.length ? Math.round(range.count / students.length * 100) : 0}%</small></div>)}</div><div className="distribution-foot"><span>Data based on {students.length} recorded score{students.length === 1 ? "" : "s"}</span><button onClick={onViewScorebook}>View full scorebook →</button></div></>;
}

function gradeFor(total: number) {
  if (total >= 80) return "A";
  if (total >= 70) return "B";
  if (total >= 60) return "C";
  if (total >= 50) return "D";
  return "F";
}

function initials(name: string) {
  return name.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase();
}

function nextRosterIndex(roster: RosterStudent[]) {
  const highest = roster.reduce((maximum, student) => {
    const number = Number.parseInt(student.studentCode, 10);
    return Number.isFinite(number) ? Math.max(maximum, number) : maximum;
  }, 0);
  return String(highest + 1).padStart(3, "0");
}

export default function Home() {
  const [students, setStudents] = useState<Student[]>([]);
  const [view, setView] = useState<View>("website");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [termAverages, setTermAverages] = useState<Array<{ term: string; average: number | null }>>([]);
  const [modal, setModal] = useState<"subjectLogin" | "scores" | "report" | null>(null);
  const [filter, setFilter] = useState({ className: "Basic 8 Red", subject: "Mathematics", term: "Term 1" });
  const [academicYear, setAcademicYear] = useState("2026/2027");
  const [overallGrade, setOverallGrade] = useState("Basic 8");
  const [overallRecords, setOverallRecords] = useState<Student[]>([]);
  const [overallLoading, setOverallLoading] = useState(false);
  const [adminPassword, setAdminPassword] = useState("");
  const [adminUnlocked, setAdminUnlocked] = useState(false);
  const [adminLoginPending, setAdminLoginPending] = useState(false);
  const [adminSection, setAdminSection] = useState<AdminSection>("passwords");
  const [headManagementSection, setHeadManagementSection] = useState<"students" | "teachers" | "notes" | "progress" | "performance" | "mockReport" | "mockSubjectAnalysis">("students");
  const [headteacherPassword, setHeadteacherPassword] = useState("");
  const [scoreProgress, setScoreProgress] = useState<ScoreProgress[]>([]);
  const [scoreProgressLoading, setScoreProgressLoading] = useState(false);
  const [performanceReport, setPerformanceReport] = useState<LevelPerformanceReport[]>([]);
  const [performanceReportLoading, setPerformanceReportLoading] = useState(false);
  const [mockPerformance, setMockPerformance] = useState<MockPerformanceStudent[]>([]);
  const [mockPerformanceLoading, setMockPerformanceLoading] = useState(false);
  const [mockSubjectAnalysis, setMockSubjectAnalysis] = useState<MockSubjectAnalysis[]>([]);
  const [mockSubjectRoster, setMockSubjectRoster] = useState<MockSubjectRosterStudent[]>([]);
  const [mockSubjectAnalysisLoading, setMockSubjectAnalysisLoading] = useState(false);
  const [expandedMockSubject, setExpandedMockSubject] = useState<string | null>(null);
  const [subjectPassword, setSubjectPassword] = useState("");
  const [passwordForm, setPasswordForm] = useState({ className: "Basic 8 Red", subject: "Mathematics", password: "" });
  const [configuredPasswords, setConfiguredPasswords] = useState<{ className: string; subject: string; updatedAt: string }[]>([]);
  const [authenticationOn, setAuthenticationOn] = useState(false);
  const [authenticationStatusKnown, setAuthenticationStatusKnown] = useState(false);
  const [scoreEntryPending, setScoreEntryPending] = useState(false);
  const [teacherForm, setTeacherForm] = useState({ className: "Basic 8 Red", subject: "Mathematics", teacherName: "" });
  const [schoolTeachers, setSchoolTeachers] = useState<string[]>([...DEFAULT_SCHOOL_TEACHERS]);
  const [newTeacherName, setNewTeacherName] = useState("");
  const [teacherAssignments, setTeacherAssignments] = useState<{ className: string; subject: string; teacherName: string; updatedAt: string }[]>([]);
  const [selectedTeacher, setSelectedTeacher] = useState("");
  const [roster, setRoster] = useState<RosterStudent[]>([]);
  const [rosterForm, setRosterForm] = useState({ name: "" });
  const [rosterLoading, setRosterLoading] = useState(false);
  const [reportRecords, setReportRecords] = useState<Student[]>([]);
  const [reportStudentCode, setReportStudentCode] = useState("");
  const [reportDetails, setReportDetails] = useState<ReportDetails>({
    academicYear: "2026/2027",
    gender: "",
    address: "Box 184 E/R Tamale",
    contact: "0244138609",
    daysOpened: 60,
    daysPresent: 0,
    behaviour: "Very Good",
    punctuality: "Very Good",
    attitude: "Very Good",
    participation: "Very Good",
    teacherComment: "",
    headteacherComment: "",
    classTeacherName: "",
    headteacherName: "",
  });

  const loadAcademicPeriod = useCallback(async () => {
    try {
      const response = await fetch("/api/academic-period");
      const data = await response.json() as { academicYear?: string; term?: string };
      if (!response.ok) return;
      setAcademicYear(data.academicYear ?? "2026/2027");
      setFilter((current) => ({ ...current, term: data.term ?? "Term 1" }));
    } catch { /* retain the default period while offline */ }
  }, []);

  useEffect(() => { void loadAcademicPeriod(); }, [loadAcademicPeriod]);
  useEffect(() => { setReportDetails((current) => ({ ...current, academicYear })); }, [academicYear]);

  async function saveAcademicPeriod(password: string) {
    const response = await fetch("/api/academic-period", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password, academicYear, term: filter.term }) });
    const data = await response.json() as { error?: string };
    if (!response.ok) return setMessage(data.error ?? "The academic period could not be updated.");
    setMessage(`${academicYear} · ${filter.term} is now the active academic period.`);
    void loadStudents();
  }

  const loadStudents = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ ...filter, academicYear });
      const response = await fetch(`/api/records?${params}`);
      if (!response.ok) throw new Error("Could not load records");
      const data = await response.json() as { students: Student[] };
      setStudents(data.students);
    } catch {
      setMessage("Records could not be loaded. Please refresh and try again.");
    } finally {
      setLoading(false);
    }
  }, [filter, academicYear]);

  useEffect(() => {
    const timer = window.setTimeout(() => { void loadStudents(); }, 0);
    return () => window.clearTimeout(timer);
  }, [loadStudents]);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all(["Term 1", "Term 2", "Term 3"].map(async (term) => {
      const params = new URLSearchParams({ className: filter.className, subject: filter.subject, term, academicYear });
      const response = await fetch(`/api/records?${params}`, { signal: controller.signal });
      if (!response.ok) return { term, average: null };
      const data = await response.json() as { students: Student[] };
      const average = data.students.length ? Math.round(data.students.reduce((sum, student) => sum + student.classScore + student.examScore, 0) / data.students.length) : null;
      return { term, average };
    })).then(setTermAverages).catch(() => undefined);
    return () => controller.abort();
  }, [filter.className, filter.subject, academicYear]);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ className: filter.className, subject: filter.subject });
    fetch(`/api/teachers?${params}`, { signal: controller.signal })
      .then((response) => response.ok ? response.json() : { teacherName: "" })
      .then((data: { teacherName?: string }) => setSelectedTeacher(data.teacherName ?? ""))
      .catch(() => undefined);
    return () => controller.abort();
  }, [filter.className, filter.subject]);

  const visible = useMemo(() => students.filter((s) =>
    `${s.name} ${s.studentCode}`.toLowerCase().includes(search.toLowerCase())
  ), [students, search]);
  const average = students.length ? Math.round(students.reduce((sum, s) => sum + s.classScore + s.examScore, 0) / students.length) : 0;
  const passed = students.filter((s) => s.classScore + s.examScore >= 50).length;
  const passRate = students.length ? Math.round((passed / students.length) * 100) : 0;
  const highest = students.length ? Math.max(...students.map((s) => s.classScore + s.examScore)) : 0;
  const hasPerformance = students.some((student) => student.classScore + student.examScore > 0);
  const gradeDistribution = useMemo(() => ["A", "B", "C", "D", "F"].map((grade) => ({ grade, count: students.filter((student) => gradeFor(student.classScore + student.examScore) === grade).length })), [students]);
  const topStudents = useMemo(() => [...students].filter((student) => student.classScore + student.examScore > 0).sort((a, b) => (b.classScore + b.examScore) - (a.classScore + a.examScore)).slice(0, 5), [students]);
  const supportStudents = useMemo(() => students.filter((student) => student.classScore + student.examScore > 0 && student.classScore + student.examScore < 50).sort((a, b) => (a.classScore + a.examScore) - (b.classScore + b.examScore)).slice(0, 5), [students]);
  const scoreProgressAverage = scoreProgress.length ? Math.round(scoreProgress.reduce((sum, item) => sum + item.percentage, 0) / scoreProgress.length) : 0;
  const scoreProgressTeachers = new Set(scoreProgress.map((item) => item.teacherName)).size;
  const completedScoreAssignments = scoreProgress.filter((item) => item.percentage === 100).length;
  const mockStudentSubjectPerformance = useMemo(() => mockSubjectRoster.map((student) => {
    const subjects = mockSubjectAnalysis.map((subject) => ({
      subject: subject.subject,
      result: subject.students.find((result) => result.studentCode === student.studentCode && result.className === student.className) ?? null,
    }));
    const entered = subjects.flatMap((subject) => subject.result ? [subject.result.score] : []);
    return {
      ...student,
      subjects,
      subjectsCompleted: entered.length,
      average: entered.length ? Math.round((entered.reduce((sum, score) => sum + score, 0) / entered.length) * 10) / 10 : null,
    };
  }).sort((first, second) => (second.average ?? -1) - (first.average ?? -1) || first.name.localeCompare(second.name)), [mockSubjectAnalysis, mockSubjectRoster]);
  const overallStudents = useMemo(() => {
    const learners = new Map<string, { studentCode: string; name: string; className: string; subjectScores: Record<string, number> }>();
    for (const record of overallRecords) {
      const key = `${record.className}::${record.studentCode}`;
      if (!learners.has(key)) learners.set(key, { studentCode: record.studentCode, name: record.name, className: record.className, subjectScores: {} });
      learners.get(key)!.subjectScores[record.subject] = record.classScore + record.examScore;
    }
    return [...learners.values()].map((learner) => {
      const scores = JHS_SUBJECTS.map((subject) => learner.subjectScores[subject] ?? 0);
      return {
        ...learner,
        total: scores.reduce((sum, score) => sum + score, 0),
        average: scores.reduce((sum, score) => sum + score, 0) / JHS_SUBJECTS.length,
      };
    }).sort((a, b) => b.average - a.average);
  }, [overallRecords]);
  const subjectPerformance = useMemo(() => JHS_SUBJECTS.map((subject) => {
    const results = overallRecords.filter((record) => record.subject === subject);
    const totals = results.map((record) => record.classScore + record.examScore);
    return {
      subject,
      learners: results.length,
      average: totals.length ? Math.round(totals.reduce((sum, score) => sum + score, 0) / totals.length) : 0,
      highest: totals.length ? Math.max(...totals) : 0,
      passRate: totals.length ? Math.round((totals.filter((score) => score >= 50).length / totals.length) * 100) : 0,
    };
  }), [overallRecords]);

  async function updateScores(student: Student, classScore: number, examScore: number) {
    const response = await fetch("/api/records", {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...student, academicYear, classScore, examScore, subjectPassword }),
    });
    if (!response.ok) {
      setMessage("Score not saved. The subject password may have changed.");
      return;
    }
    setStudents((current) => current.map((s) => s.id === student.id ? { ...s, classScore, examScore } : s));
  }

  const loadRoster = useCallback(async () => {
    if (!adminUnlocked && view !== "headteacher") return;
    setRosterLoading(true);
    try {
      const params = new URLSearchParams({ className: filter.className });
      const response = await fetch(`/api/roster?${params}`);
      const data = await response.json() as { roster: RosterStudent[] };
      setRoster(data.roster ?? []);
    } finally {
      setRosterLoading(false);
    }
  }, [adminUnlocked, filter.className, view]);

  useEffect(() => {
    const timer = window.setTimeout(() => { void loadRoster(); }, 0);
    return () => window.clearTimeout(timer);
  }, [loadRoster]);

  async function unlockAdministrator(event: FormEvent) {
    event.preventDefault();
    if (adminLoginPending) return;
    setAdminLoginPending(true);
    setMessage("");
    try {
      const response = await fetch("/api/access", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "admin-login", adminPassword }),
      });
      const data = await response.json() as { error?: string };
      if (!response.ok) {
        setMessage(data.error ?? "Administrator login failed.");
        return;
      }
      setAdminUnlocked(true);
      setMessage("Administrator access granted.");
      void Promise.allSettled([
        loadConfiguredPasswords(adminPassword),
        loadTeacherAssignments(adminPassword),
      ]);
    } catch {
      setMessage("Administrator login could not reach the server. Please try again.");
    } finally {
      setAdminLoginPending(false);
    }
  }

  async function loadTeacherAssignments(password = adminPassword) {
    const response = await fetch("/api/teachers", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "list", adminPassword: password }),
    });
    if (!response.ok) return;
    const data = await response.json() as { assignments: { className: string; subject: string; teacherName: string; updatedAt: string }[] };
    setTeacherAssignments(data.assignments ?? []);
  }

  const loadScoreProgress = useCallback(async (password = headteacherPassword) => {
    if (!password) return;
    setScoreProgressLoading(true);
    try {
      const params = new URLSearchParams({ academicYear, term: filter.term });
      const response = await fetch(`/api/score-progress?${params}`, { headers: { "x-headteacher-password": password } });
      const data = await response.json() as { progress?: ScoreProgress[]; error?: string };
      if (!response.ok) throw new Error(data.error || "Score-entry progress could not be loaded.");
      setScoreProgress(data.progress ?? []);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Score-entry progress could not be loaded.");
    } finally {
      setScoreProgressLoading(false);
    }
  }, [academicYear, filter.term, headteacherPassword]);

  const loadPerformanceReport = useCallback(async (password = headteacherPassword) => {
    if (!password) return;
    setPerformanceReportLoading(true);
    try {
      const params = new URLSearchParams({ academicYear, term: filter.term });
      const response = await fetch(`/api/student-performance-report?${params}`, { headers: { "x-headteacher-password": password } });
      const data = await response.json() as { levels?: LevelPerformanceReport[]; error?: string };
      if (!response.ok) throw new Error(data.error || "The student performance report could not be loaded.");
      setPerformanceReport(data.levels ?? []);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "The student performance report could not be loaded.");
    } finally {
      setPerformanceReportLoading(false);
    }
  }, [academicYear, filter.term, headteacherPassword]);

  const loadMockPerformance = useCallback(async (password = headteacherPassword) => {
    if (!password) return;
    setMockPerformanceLoading(true);
    try {
      const params = new URLSearchParams({ academicYear, term: filter.term });
      const response = await fetch(`/api/mock-performance-report?${params}`, { headers: { "x-headteacher-password": password } });
      const data = await response.json() as { students?: MockPerformanceStudent[]; error?: string };
      if (!response.ok) throw new Error(data.error || "The mock performance report could not be loaded.");
      setMockPerformance(data.students ?? []);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "The mock performance report could not be loaded.");
    } finally {
      setMockPerformanceLoading(false);
    }
  }, [academicYear, filter.term, headteacherPassword]);

  const loadMockSubjectAnalysis = useCallback(async (password = headteacherPassword) => {
    if (!password) return;
    setMockSubjectAnalysisLoading(true);
    try {
      const params = new URLSearchParams({ academicYear, term: filter.term });
      const response = await fetch(`/api/mock1-subject-analysis?${params}`, { headers: { "x-headteacher-password": password } });
      const data = await response.json() as { analysis?: MockSubjectAnalysis[]; roster?: MockSubjectRosterStudent[]; error?: string };
      if (!response.ok) throw new Error(data.error || "The Mock 1 subject analysis could not be loaded.");
      setMockSubjectAnalysis(data.analysis ?? []);
      setMockSubjectRoster(data.roster ?? []);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "The Mock 1 subject analysis could not be loaded.");
    } finally {
      setMockSubjectAnalysisLoading(false);
    }
  }, [academicYear, filter.term, headteacherPassword]);

  async function loadSchoolTeachers(password = headteacherPassword) {
    const response = await fetch("/api/teachers", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "directory", adminPassword: password }),
    });
    const data = await response.json() as { teachers?: string[]; error?: string };
    if (!response.ok) return setMessage(data.error ?? "The teacher list could not be loaded.");
    setSchoolTeachers(data.teachers ?? []);
  }

  useEffect(() => {
    if (view === "headteacher" && headteacherPassword) void Promise.allSettled([
      loadTeacherAssignments(headteacherPassword),
      loadSchoolTeachers(headteacherPassword),
    ]);
  }, [view, headteacherPassword]);

  useEffect(() => {
    if (view === "headteacher" && headManagementSection === "progress" && headteacherPassword) void loadScoreProgress(headteacherPassword);
  }, [view, headManagementSection, headteacherPassword, academicYear, filter.term, loadScoreProgress]);

  useEffect(() => {
    if (view === "headteacher" && headManagementSection === "performance" && headteacherPassword) void loadPerformanceReport(headteacherPassword);
  }, [view, headManagementSection, headteacherPassword, academicYear, filter.term, loadPerformanceReport]);

  useEffect(() => {
    if (view === "headteacher" && headManagementSection === "mockReport" && headteacherPassword) void loadMockPerformance(headteacherPassword);
  }, [view, headManagementSection, headteacherPassword, academicYear, filter.term, loadMockPerformance]);

  useEffect(() => {
    if (view === "headteacher" && headManagementSection === "mockSubjectAnalysis" && headteacherPassword) void loadMockSubjectAnalysis(headteacherPassword);
  }, [view, headManagementSection, headteacherPassword, academicYear, filter.term, loadMockSubjectAnalysis]);

  async function addSchoolTeacher(event: FormEvent) {
    event.preventDefault();
    const teacherName = newTeacherName.trim();
    if (!teacherName) return;
    const response = await fetch("/api/teachers", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "add-teacher", adminPassword: headteacherPassword, teacherName }),
    });
    const data = await response.json() as { teachers?: string[]; error?: string };
    if (!response.ok) return setMessage(data.error ?? "The teacher could not be added.");
    setSchoolTeachers(data.teachers ?? []);
    setNewTeacherName("");
    setMessage(`${teacherName.toUpperCase()} added to the teacher list.`);
  }

  async function removeSchoolTeacher(teacherName: string) {
    if (!window.confirm(`Remove ${teacherName} from the teacher dropdown? Existing subject assignments will be kept.`)) return;
    const response = await fetch("/api/teachers", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "remove-teacher", adminPassword: headteacherPassword, teacherName }),
    });
    const data = await response.json() as { teachers?: string[]; error?: string };
    if (!response.ok) return setMessage(data.error ?? "The teacher could not be removed.");
    setSchoolTeachers(data.teachers ?? []);
    if (teacherForm.teacherName === teacherName) setTeacherForm({ ...teacherForm, teacherName: "" });
    setMessage(`${teacherName} removed from the teacher dropdown.`);
  }

  async function saveSubjectTeacher(event: FormEvent) {
    event.preventDefault();
    const response = await fetch("/api/teachers", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "set", adminPassword: view === "headteacher" ? headteacherPassword : adminPassword, ...teacherForm }),
    });
    const data = await response.json() as { error?: string };
    if (!response.ok) return setMessage(data.error ?? "The subject teacher could not be saved.");
    setMessage(`${teacherForm.teacherName} assigned to ${teacherForm.subject} · ${teacherForm.className}.`);
    if (teacherForm.className === filter.className && teacherForm.subject === filter.subject) setSelectedTeacher(teacherForm.teacherName.trim());
    setTeacherForm({ ...teacherForm, teacherName: "" });
    await loadTeacherAssignments(view === "headteacher" ? headteacherPassword : adminPassword);
  }

  async function loadConfiguredPasswords(password = adminPassword) {
    const response = await fetch("/api/access", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "list", adminPassword: password }),
    });
    const data = await response.json() as { error?: string; configured?: { className: string; subject: string; updatedAt: string }[]; authenticationOn?: boolean };
    if (!response.ok) {
      setMessage(data.error ?? "Authentication settings could not be loaded.");
      return;
    }
    setConfiguredPasswords(data.configured ?? []);
    setAuthenticationOn(Boolean(data.authenticationOn));
    setAuthenticationStatusKnown(true);
  }

  async function toggleAuthentication() {
    const response = await fetch("/api/access", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "toggle-authentication", adminPassword }),
    });
    const data = await response.json() as { error?: string; authenticationOn?: boolean };
    if (!response.ok) return setMessage(data.error ?? "Authentication mode could not be changed.");
    setAuthenticationOn(Boolean(data.authenticationOn));
    setAuthenticationStatusKnown(true);
    setMessage(data.authenticationOn ? "Authentication is ON. Teachers must enter the assigned subject password." : "Authentication is OFF. Teachers can enter scores without a password.");
  }

  async function saveSubjectPassword(event: FormEvent) {
    event.preventDefault();
    const response = await fetch("/api/access", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "set", adminPassword,
        className: passwordForm.className, subject: passwordForm.subject, subjectPassword: passwordForm.password,
      }),
    });
    const data = await response.json() as { error?: string };
    if (!response.ok) return setMessage(data.error ?? "Password could not be assigned.");
    setPasswordForm({ ...passwordForm, password: "" });
    setMessage(`Password assigned to ${passwordForm.subject} · ${passwordForm.className}.`);
    await loadConfiguredPasswords();
  }

  async function unlockSubject(event: FormEvent) {
    event.preventDefault();
    const response = await fetch("/api/access", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "subject-login", className: filter.className, subject: filter.subject, subjectPassword }),
    });
    const data = await response.json() as { error?: string };
    if (!response.ok) return setMessage(data.error ?? "Access denied.");
    setModal("scores");
    setMessage(`${filter.subject} score entry unlocked for ${filter.className}.`);
  }

  async function openScoreEntry() {
    if (scoreEntryPending) return;
    if (authenticationStatusKnown && !authenticationOn) {
      setSubjectPassword("");
      setModal("scores");
      return;
    }

    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 10000);
    setScoreEntryPending(true);
    setMessage("Checking score-entry access…");
    try {
      const response = await fetch("/api/access", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "subject-login", className: filter.className, subject: filter.subject, subjectPassword: "" }),
        signal: controller.signal,
      });
      const data = await response.json() as { error?: string; passwordRequired?: boolean };
      setSubjectPassword("");
      if (response.ok && !data.passwordRequired) {
        setAuthenticationOn(false);
        setAuthenticationStatusKnown(true);
        setMessage("");
        setModal("scores");
        return;
      }
      if (data.passwordRequired) {
        setAuthenticationOn(true);
        setAuthenticationStatusKnown(true);
        setMessage("");
        setModal("subjectLogin");
        return;
      }
      setMessage(data.error ?? "Score entry could not be opened.");
    } catch (error) {
      setMessage(error instanceof DOMException && error.name === "AbortError"
        ? "Score entry took too long to respond. Please try again."
        : "Score entry could not reach the server. Please try again.");
    } finally {
      window.clearTimeout(timeout);
      setScoreEntryPending(false);
    }
  }

  async function addRosterStudents(studentsToAdd: { name: string }[]) {
    const response = await fetch("/api/roster", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: view === "headteacher" ? headteacherPassword : adminPassword, students: studentsToAdd.map((student) => ({ ...student, className: filter.className })) }),
    });
    const data = await response.json() as { error?: string; added?: number };
    if (!response.ok) {
      setMessage(data.error ?? "Students could not be added.");
      return;
    }
    setRosterForm({ name: "" });
    setMessage(`${data.added ?? 0} student${data.added === 1 ? "" : "s"} added. Blank records for every subject and term, including report cards, are ready.`);
    await Promise.all([loadRoster(), loadStudents()]);
  }

  async function addRosterStudent(event: FormEvent) {
    event.preventDefault();
    await addRosterStudents([rosterForm]);
  }

  async function uploadRoster(file: File) {
    const XLSX = await import("xlsx");
    const workbook = XLSX.read(await file.arrayBuffer(), { type: "array" });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json<(string | number)[]>(sheet, { header: 1, defval: "" });
    const parsed = rows.map((row) => ({
      name: String(row[0] ?? "").trim(),
    })).filter((student, index) => student.name && !(index === 0 && /student|name/i.test(student.name)));
    if (!parsed.length) {
      setMessage("The Excel sheet should contain student names in column A.");
      return;
    }
    await addRosterStudents(parsed);
  }

  async function removeRosterStudent(student: RosterStudent) {
    if (!confirm(`Remove ${student.name} from the student list, all subjects, and report cards?`)) return;
    const response = await fetch("/api/roster", {
      method: "DELETE", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: view === "headteacher" ? headteacherPassword : adminPassword, id: student.id }),
    });
    setMessage(response.ok ? `${student.name} was removed from every subject.` : "The student could not be removed.");
    if (response.ok) await Promise.all([loadRoster(), loadStudents()]);
  }

  function exportCsv() {
    const header = ["School", "Class", "Term", "Subject", "Student ID", "Student", "Class Score (30)", "Exam Score (70)", "Total (100)", "Grade", "Status"];
    const rows = students.map((s) => [SCHOOL_NAME, filter.className, filter.term, filter.subject, s.studentCode, s.name, s.classScore, s.examScore, s.classScore + s.examScore, gradeFor(s.classScore + s.examScore), s.classScore + s.examScore >= 50 ? "Passed" : "Needs support"]);
    const csv = [header, ...rows].map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(",")).join("\n");
    downloadCsv(csv, `${filter.className}-${filter.subject}-${filter.term}-score-sheet.csv`);
  }

  function downloadCsv(csv: string, filename: string) {
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename.replaceAll(" ", "-");
    link.click();
    URL.revokeObjectURL(url);
  }

  async function loadOverallPerformance(gradeLevel = overallGrade) {
    setOverallLoading(true);
    setOverallGrade(gradeLevel);
    setView("overall");
    try {
      const params = new URLSearchParams({ gradeLevel, term: filter.term, academicYear, allSubjects: "true" });
      const response = await fetch(`/api/records?${params}`);
      if (!response.ok) throw new Error("Could not load combined performance");
      const data = await response.json() as { students: Student[] };
      setOverallRecords(data.students);
    } catch {
      setMessage("Combined performance could not be loaded. Please try again.");
    } finally {
      setOverallLoading(false);
    }
  }

  function exportOverallCsv() {
    const header = ["Position", "Student", "Student ID", "Class", ...JHS_SUBJECTS, "Total Marks", "Average", "Overall Grade"];
    const rows = overallStudents.map((learner, index) => [index + 1, learner.name, learner.studentCode, learner.className, ...JHS_SUBJECTS.map((subject) => learner.subjectScores[subject] ?? 0), learner.total, learner.average.toFixed(1), gradeFor(learner.average)]);
    const csv = [header, ...rows].map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(",")).join("\n");
    downloadCsv(csv, `${overallGrade}-${filter.term}-combined-performance.csv`);
  }

  async function exportReportCards() {
    try {
      const params = new URLSearchParams({ className: filter.className, term: filter.term, academicYear, allSubjects: "true" });
      const response = await fetch(`/api/records?${params}`);
      if (!response.ok) throw new Error("Could not prepare report cards");
      const data = await response.json() as { students: Student[] };
      const learners = new Map<string, { studentCode: string; name: string; results: Map<string, Student> }>();
      for (const record of data.students) {
        const key = record.studentCode;
        if (!learners.has(key)) learners.set(key, { studentCode: record.studentCode, name: record.name, results: new Map() });
        learners.get(key)!.results.set(record.subject, record);
      }
      const subjectColumns = JHS_SUBJECTS.flatMap((subject) => [`${subject} Total`, `${subject} Grade`]);
      const header = ["School", "Class", "Term", "Student ID", "Student", ...subjectColumns, "Subjects Recorded", "Overall Average", "Overall Grade", "Promotion Status"];
      const rows = [...learners.values()].sort((a, b) => a.name.localeCompare(b.name)).map((learner) => {
        const totals: number[] = [];
        const resultCells = JHS_SUBJECTS.flatMap((subject) => {
          const result = learner.results.get(subject);
          if (!result) return ["", ""];
          const total = result.classScore + result.examScore;
          totals.push(total);
          return [total, gradeFor(total)];
        });
        const overallAverage = totals.length ? Math.round(totals.reduce((sum, total) => sum + total, 0) / totals.length) : 0;
        return [SCHOOL_NAME, filter.className, filter.term, learner.studentCode, learner.name, ...resultCells, totals.length, overallAverage, gradeFor(overallAverage), overallAverage >= 50 ? "Promoted" : "Needs support"];
      });
      const csv = [header, ...rows].map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(",")).join("\n");
      downloadCsv(csv, `${SCHOOL_NAME}-${filter.className}-${filter.term}-report-cards.csv`);
      setMessage(`${rows.length} report card${rows.length === 1 ? "" : "s"} exported.`);
    } catch {
      setMessage("Report cards could not be exported. Please try again.");
    }
  }

  async function openReportCard() {
    try {
      const params = new URLSearchParams({ className: filter.className, term: filter.term, academicYear, allSubjects: "true" });
      const response = await fetch(`/api/records?${params}`);
      if (!response.ok) throw new Error("Could not prepare report card");
      const data = await response.json() as { students: Student[] };
      const codes = [...new Set(data.students.map((record) => record.studentCode))];
      if (!codes.length) {
        setMessage("Add student scores before generating a report card.");
        return;
      }
      setReportRecords(data.students);
      setReportStudentCode(codes[0]);
      setModal("report");
    } catch {
      setMessage("The report card could not be prepared. Please try again.");
    }
  }

  if (view === "website") return <SchoolWebsite onOpenPortal={(portal) => setView(portal)} />;

  const pageTitle = ({ website: "School Website", dashboard: "Assessment Overview", scorebook: "Assessment Record", administrator: "Administrator", teacher: "Teacher Dashboard", headteacher: "Headteacher Dashboard", resources: "Teaching Resources", schemes: "Scheme of Work", lessonNotes: "Lesson Notes", questions: "Questions", mockQuestions: "BECE Mock Questions", reports: "Performance Report", overall: "Combined Grade Performance", settings: "Assessment Settings" } as Record<View, string>)[view];

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand"><img className="sidebar-logo" src="/school-logo.png" alt="1st November 1954 J.H.S. logo"/><span><strong>1954 J.H.S.</strong><small>Assessment system</small></span></div>
        <nav aria-label="Main navigation">
          {navItems.map((item) => (
            <button key={item.id} className={view === item.id ? "nav-item active" : "nav-item"} onClick={() => item.id === "overall" ? void loadOverallPerformance() : setView(item.id)}>
              <Icon name={item.icon}/><span>{item.label}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-foot"><span className="help-dot">?</span><span>Help & support</span></div>
      </aside>

      <section className="workspace">
        <header className="topbar">
          <div className="topbar-identity"><img src="/school-logo.png" alt=""/><div><p className="school-dashboard-name">{SCHOOL_NAME}</p><span>Assessment Record Management System</span></div></div>
          <div className="top-actions">
            <label className="searchbox"><Icon name="search" size={19}/><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search students..." aria-label="Search students"/></label>
            <div className="menu-anchor"><button className="icon-btn notification-button" aria-label="Notifications" aria-expanded={notificationOpen} onClick={() => { setNotificationOpen(!notificationOpen); setProfileOpen(false); }}><Icon name="bell"/><i/></button>{notificationOpen && <div className="header-menu notification-menu"><strong>Notifications</strong><p>You have no new notifications.</p></div>}</div>
            <div className="menu-anchor"><button className="profile profile-button" aria-expanded={profileOpen} onClick={() => { setProfileOpen(!profileOpen); setNotificationOpen(false); }}><span className="avatar teacher">IA</span><span><strong>Teacher</strong><small>Assessment manager</small></span><span className="profile-chevron">⌄</span></button>{profileOpen && <div className="header-menu profile-menu"><strong>Teacher account</strong><button onClick={() => setView("settings")}>Assessment settings</button><button onClick={() => setProfileOpen(false)}>Close menu</button></div>}</div>
          </div>
        </header>

        <div className="page-intro"><p className="eyebrow">Academic workspace</p><h1>{pageTitle}</h1>{view === "dashboard" && <p>Manage student records, scores and academic performance.</p>}</div>

        {view !== "dashboard" && view !== "teacher" && view !== "headteacher" && view !== "resources" && view !== "schemes" && view !== "lessonNotes" && view !== "questions" && view !== "mockQuestions" && <div className="filter-panel"><div className="filter-panel-heading"><span>Current assessment</span><small>Choose the class and subject. The term is controlled by school management.</small></div><div className="filters">
          <label><span>Class</span><select value={filter.className} onChange={(e) => setFilter({ ...filter, className: e.target.value })}>{SCHOOL_CLASSES.map((className) => <option key={className}>{className}</option>)}</select></label>
          <label><span>Subject</span><select value={filter.subject} onChange={(e) => setFilter({ ...filter, subject: e.target.value })}>{JHS_SUBJECTS.map((subject) => <option key={subject}>{subject}</option>)}</select></label>
          <label><span>Academic period</span><input value={`${academicYear} · ${filter.term}`} readOnly aria-label="Active academic year and term"/></label>
          {view === "overall" ? <button className="primary" onClick={() => void loadOverallPerformance()}><Icon name="chart" size={19}/>Refresh combined results</button> : view === "administrator" ? <span className="admin-filter-badge">🔒 Administrator controls</span> : <button className="primary" onClick={() => void openScoreEntry()} disabled={scoreEntryPending}><Icon name="edit" size={19}/>{scoreEntryPending ? "Checking access…" : "Enter scores"}</button>}
        </div></div>}
        {view !== "dashboard" && view !== "teacher" && view !== "headteacher" && view !== "resources" && view !== "schemes" && view !== "lessonNotes" && view !== "questions" && view !== "mockQuestions" && <div className="selected-teacher"><span>Subject teacher</span><strong>{selectedTeacher || "Not assigned"}</strong><small>{filter.subject} · {filter.className}</small></div>}

        {message && <div className="toast" role="status">{message}<button onClick={() => setMessage("")} aria-label="Dismiss"><Icon name="close" size={16}/></button></div>}

        {view === "dashboard" && <section className="home-command-hero"><div className="home-command-copy"><p>Welcome to your academic workspace</p><h2>School Management Overview</h2><span>Monitor current performance, open teaching resources and move quickly between the school&apos;s assessment tools.</span><div><button className="primary" onClick={() => setView("scorebook")}><Icon name="book" size={18}/>Open Scorebook</button><button className="home-hero-secondary" onClick={() => setView("reports")}><Icon name="chart" size={18}/>View Reports</button></div></div><div className="home-crest"><img src="/school-logo.png" alt="1st November 1954 J.H.S. crest"/><span>1ST NOVEMBER 1954 J.H.S.</span><small>Lord, increase me in knowledge</small></div></section>}

        {view === "dashboard" && <section className="level-overview" aria-label="JHS level overview">{GRADE_LEVELS.map((level) => <button key={level} onClick={() => { setFilter({ ...filter, className: `${level} Red` }); setView("scorebook"); }}><span><Icon name="users" size={22}/></span><div><strong>{level}</strong><small>Red and Blue streams · 10 subjects</small></div><em>Open level →</em></button>)}</section>}


        {(view === "scorebook" || view === "dashboard") && <>
          <section className="metrics">
            <article><span className="metric-icon navy"><Icon name="users" size={25}/></span><div><small>Students</small><strong>{students.length}</strong><span>Official class roster</span><em>Current selection</em></div></article>
            <article><span className="metric-icon green"><Icon name="chart" size={25}/></span><div><small>Class average</small><strong>{average}%</strong><span>Based on recorded scores</span><em>Live assessment data</em></div></article>
            <article><span className="metric-icon gold"><Icon name="trophy" size={25}/></span><div><small>Pass rate</small><strong>{passRate}%</strong><span>{passed} of {students.length} students</span><em>Pass mark: 50%</em></div></article>
            <article><span className="metric-icon teal"><Icon name="trophy" size={25}/></span><div><small>Highest score</small><strong>{hasPerformance ? `${highest}%` : "—"}</strong><span>Current selection</span><em>{hasPerformance ? "Recorded performance" : "No scores yet"}</em></div></article>
          </section>
          {view === "dashboard" && <section className="home-quick-access" aria-label="Quick access"><button onClick={() => setView("resources")}><span className="green"><Icon name="folder" size={22}/></span><div><strong>Teaching Resources</strong><small>Schemes, lesson notes and questions</small></div><b>→</b></button><button onClick={() => setView("scorebook")}><span className="navy"><Icon name="book" size={22}/></span><div><strong>Assessment Scorebook</strong><small>View learners and recorded scores</small></div><b>→</b></button><button onClick={() => void loadOverallPerformance()}><span className="gold"><Icon name="chart" size={22}/></span><div><strong>Overall Performance</strong><small>Compare Red and Blue streams</small></div><b>→</b></button></section>}
          {view === "dashboard" && <div className="dashboard-role-actions"><button onClick={() => setView("teacher")}><span><Icon name="users" size={23}/></span><div><strong>Teacher</strong><small>Prepare, edit and submit lesson notes.</small></div></button><button onClick={() => setView("headteacher")}><span><Icon name="headteacher" size={23}/></span><div><strong>Headteacher</strong><small>Vet and approve submitted lesson notes.</small></div></button></div>}
          {view === "scorebook" && <ScoreTable students={visible} loading={loading} onManageStudents={() => { setView("headteacher"); setHeadManagementSection("students"); }} />}
          {view === "dashboard" && <section className="academic-analytics" aria-label="Academic performance analytics">
            <article className="analytics-card performance-trend-card"><div className="analytics-head"><div><span className="analytics-icon"><Icon name="chart" size={20}/></span><div><h2>Academic Performance Trend</h2><p>Class average by term</p></div></div><div className="analytics-controls"><select aria-label="Chart type" defaultValue="Line chart"><option>Line chart</option></select><button aria-label="More chart options">•••</button></div></div><PerformanceTrend values={termAverages}/></article>
            <article className="analytics-card score-distribution-card"><div className="analytics-head"><div><span className="analytics-icon gold"><Icon name="chart" size={20}/></span><div><h2>Score Distribution</h2><p>Current assessment overview</p></div></div><div className="analytics-controls"><select aria-label="Score range" defaultValue="All ranges"><option>All ranges</option></select><button aria-label="More distribution options">•••</button></div></div><ScoreDistribution students={students} onViewScorebook={() => setView("scorebook")}/></article>
          </section>}
          {view === "dashboard" && hasPerformance && <section className="dashboard-insights" aria-label="Assessment insights">
            <article className="insight-card"><div className="insight-head"><div><span>Current selection</span><h2>Top-performing students</h2></div><Icon name="trophy" size={21}/></div><div className="student-insight-list">{topStudents.map((student, index) => <div key={student.id}><span className="rank">{index + 1}</span><p><strong>{student.name}</strong><small>{student.studentCode}</small></p><b>{student.classScore + student.examScore}%</b></div>)}</div></article>
            {supportStudents.length > 0 && <article className="insight-card support-card"><div className="insight-head"><div><span>Academic support</span><h2>Students requiring support</h2></div><Icon name="alert" size={21}/></div><div className="student-insight-list">{supportStudents.map((student) => <div key={student.id}><span className="support-dot"/><p><strong>{student.name}</strong><small>{student.studentCode}</small></p><b>{student.classScore + student.examScore}%</b></div>)}</div></article>}
          </section>}
        </>}

        {view === "resources" && <section className="resource-hub" aria-label="Teaching resources">
          <div className="resource-hero"><span className="resource-hero-icon"><Icon name="folder" size={30}/></span><div><p className="eyebrow">Teacher library</p><h2>Plan and prepare your lessons</h2><span>Choose a resource area to access approved teaching materials.</span></div></div>
          <div className="resource-grid">
            <button onClick={() => setView("schemes")}><span className="resource-card-icon green"><Icon name="book" size={27}/></span><span><strong>Scheme of Work</strong><small>Browse first-term schemes and download approved curriculum documents.</small><em>Open Scheme of Work →</em></span></button>
            <button onClick={() => setView("lessonNotes")}><span className="resource-card-icon navy"><Icon name="file" size={27}/></span><span><strong>Lesson Notes</strong><small>Access lesson-note resources organised for classroom teaching.</small><em>Open Lesson Notes →</em></span></button>
            <button onClick={() => setView("questions")}><span className="resource-card-icon gold"><Icon name="question" size={27}/></span><span><strong>Questions</strong><small>Build examination questions by subject, class and selected curriculum topics.</small><em>Open Question Bank →</em></span></button>
            <button onClick={() => setView("mockQuestions")}><span className="resource-card-icon mock"><Icon name="trophy" size={27}/></span><span><strong>Mock Questions</strong><small>Generate standard BECE-style mock papers for every configured subject.</small><em>Generate Mock Questions →</em></span></button>
          </div>
        </section>}
        {view === "schemes" && <><button className="resource-back" onClick={() => setView("resources")}>← Back to Resources</button><SchemeOfWork /></>}
        {view === "lessonNotes" && <><button className="resource-back" onClick={() => setView("resources")}>← Back to Resources</button><LessonNotes /></>}
        {view === "questions" && <><button className="resource-back" onClick={() => setView("resources")}>← Back to Resources</button><QuestionBank /></>}
        {view === "mockQuestions" && <><button className="resource-back" onClick={() => setView("resources")}>← Back to Resources</button><QuestionBank mockMode /></>}
        {view === "teacher" && <TeacherPortal academicYear={academicYear} term={filter.term} onOpenLessonNotes={() => setView("lessonNotes")} onMigrated={(className, subject) => setFilter((current) => ({ ...current, className, subject }))}/>}
        {view === "headteacher" && <HeadteacherDashboard activeSection={headManagementSection} onAuthenticated={setHeadteacherPassword}><section className="headteacher-management"><div className="headteacher-management-head"><div><h2>School Management</h2><p>Manage students, teacher assignments, score-entry progress, performance and submitted lesson notes.</p></div><label>Class<select value={filter.className} onChange={(event) => setFilter({ ...filter, className: event.target.value })}>{SCHOOL_CLASSES.map((className) => <option key={className}>{className}</option>)}</select></label></div><section className="panel academic-period-manager"><div><p className="eyebrow">Active academic period</p><h3>Select the academic year and term</h3><span>This selection applies to teachers, scores, reports and exercises.</span></div><label>Academic year<select value={academicYear} onChange={(event) => setAcademicYear(event.target.value)}>{ACADEMIC_YEARS.map((year) => <option key={year}>{year}</option>)}</select></label><label>Term<select value={filter.term} onChange={(event) => setFilter({ ...filter, term: event.target.value })}><option>Term 1</option><option>Term 2</option><option>Term 3</option></select></label><button className="primary" onClick={() => void saveAcademicPeriod(headteacherPassword)}>Apply period</button></section><div className="admin-section-tabs headteacher-section-tabs"><button className={headManagementSection === "students" ? "active" : ""} onClick={() => setHeadManagementSection("students")}><Icon name="users" size={19}/>Student List</button><button className={headManagementSection === "teachers" ? "active" : ""} onClick={() => setHeadManagementSection("teachers")}><Icon name="users" size={19}/>Subject Teachers</button><button className={headManagementSection === "progress" ? "active" : ""} onClick={() => setHeadManagementSection("progress")}><Icon name="chart" size={19}/>Score Entry Progress</button><button className={headManagementSection === "performance" ? "active" : ""} onClick={() => setHeadManagementSection("performance")}><Icon name="trophy" size={19}/>Student Performance</button><button className={headManagementSection === "mockReport" ? "active" : ""} onClick={() => setHeadManagementSection("mockReport")}><Icon name="book" size={19}/>Mock Performance</button><button className={headManagementSection === "mockSubjectAnalysis" ? "active" : ""} onClick={() => setHeadManagementSection("mockSubjectAnalysis")}><Icon name="chart" size={19}/>Mock 1 Subject Analysis</button><button className={headManagementSection === "notes" ? "active" : ""} onClick={() => setHeadManagementSection("notes")}><Icon name="file" size={19}/>Approve Lesson Notes</button></div>
          {headManagementSection === "students" && <><section className="panel roster-tools"><div className="panel-head"><div><h2>Add or upload students</h2><p>{filter.className} · The official roster shared by every subject teacher</p></div></div><div className="roster-actions"><form onSubmit={addRosterStudent}><label>Student name<input required value={rosterForm.name} onChange={(event) => setRosterForm({ name: event.target.value })} placeholder="Full name"/></label><label>Index number<input value="Generated automatically" readOnly aria-label="Index number generated automatically"/></label><button className="primary" type="submit"><Icon name="plus" size={18}/>Add to all subjects</button></form><div className="upload-box"><Icon name="download" size={28}/><strong>Upload student list</strong><span>Excel/CSV: Student names in column A. Index numbers are generated automatically.</span><label className="secondary">Choose Excel file<input type="file" accept=".xlsx,.xls,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv" onChange={(event) => { const file = event.target.files?.[0]; if (file) void uploadRoster(file); }}/></label></div></div></section><section className="panel attendance-panel"><div className="panel-head"><div><h2>Official student list</h2><p>{filter.className} · Index numbers are assigned automatically in ascending order.</p></div></div><div className="table-scroll"><table><thead><tr><th>Index number</th><th>Student</th><th>Class</th><th>Action</th></tr></thead><tbody>{rosterLoading ? <tr><td colSpan={4} className="empty">Loading the official student list…</td></tr> : roster.length === 0 ? <tr><td colSpan={4} className="empty">No students have been added to {filter.className} yet.</td></tr> : roster.map((student, index) => <tr key={student.id}><td><strong>{student.studentCode}</strong></td><td><span className={`avatar small tone-${index % 5}`}>{initials(student.name)}</span><span><strong>{student.name}</strong></span></td><td>{student.className}</td><td><button className="danger-icon" onClick={() => void removeRosterStudent(student)} aria-label={`Remove ${student.name}`}><Icon name="trash" size={17}/></button></td></tr>)}</tbody></table></div><div className="attendance-save"><span>{roster.length} student{roster.length === 1 ? "" : "s"} in the official list</span><strong>Next index: {nextRosterIndex(roster)}</strong></div></section></>}
          {headManagementSection === "teachers" && <section className="teacher-admin-grid"><section className="panel teacher-assignment"><div className="panel-head"><div><h2>Assign subject teacher</h2><p>Select a class, subject and teacher from the official staff list.</p></div></div><form onSubmit={saveSubjectTeacher}><label>Class<select value={teacherForm.className} onChange={(event) => setTeacherForm({ ...teacherForm, className: event.target.value })}>{SCHOOL_CLASSES.map((className) => <option key={className}>{className}</option>)}</select></label><label>Subject<select value={teacherForm.subject} onChange={(event) => setTeacherForm({ ...teacherForm, subject: event.target.value })}>{JHS_SUBJECTS.map((subject) => <option key={subject}>{subject}</option>)}</select></label><label>Teacher name<select required value={teacherForm.teacherName} onChange={(event) => setTeacherForm({ ...teacherForm, teacherName: event.target.value })}><option value="">Select teacher</option>{schoolTeachers.map((teacher) => <option key={teacher} value={teacher}>{teacher}</option>)}</select></label><button className="primary" type="submit">Save teacher assignment</button></form></section><section className="panel teacher-directory"><div className="panel-head"><div><h2>Subject teacher directory</h2><p>{teacherAssignments.length} class–subject assignment{teacherAssignments.length === 1 ? "" : "s"} saved</p></div></div><div>{teacherAssignments.length === 0 ? <p className="empty-passwords">No subject teachers have been assigned yet.</p> : teacherAssignments.map((item) => <article key={`${item.className}-${item.subject}`}><span className="avatar small">{initials(item.teacherName)}</span><div><strong>{item.teacherName}</strong><small>{item.subject} · {item.className}</small></div></article>)}</div></section><section className="panel staff-directory-manager"><div className="panel-head"><div><h2>Manage teacher dropdown</h2><p>Add or remove teachers available for subject assignment.</p></div></div><form onSubmit={addSchoolTeacher}><label>Teacher&apos;s full name<input required value={newTeacherName} onChange={(event) => setNewTeacherName(event.target.value)} placeholder="Enter teacher's full name"/></label><button className="primary" type="submit"><Icon name="plus" size={18}/>Add teacher</button></form><div className="staff-directory-list">{schoolTeachers.length === 0 ? <p className="empty-passwords">No teachers are currently available.</p> : schoolTeachers.map((teacher) => <article key={teacher}><span className="avatar small">{initials(teacher)}</span><strong>{teacher}</strong><button type="button" className="danger-icon" onClick={() => void removeSchoolTeacher(teacher)} aria-label={`Remove ${teacher}`}><Icon name="trash" size={17}/></button></article>)}</div></section></section>}
          {headManagementSection === "progress" && <section className="score-progress-dashboard"><div className="score-progress-header"><div><p className="eyebrow">Academic monitoring</p><h2>Teacher Score Entry Progress</h2><span>{academicYear} · {filter.term} · Exercise and examination entries for every assigned class.</span></div><button className="secondary" onClick={() => void loadScoreProgress()} disabled={scoreProgressLoading}><Icon name="chart" size={18}/>{scoreProgressLoading ? "Refreshing…" : "Refresh progress"}</button></div><div className="score-progress-summary"><article><strong>{scoreProgressTeachers}</strong><span>Teachers monitored</span></article><article><strong>{scoreProgress.length}</strong><span>Class–subject assignments</span></article><article><strong>{scoreProgressAverage}%</strong><span>Overall completion</span></article><article><strong>{completedScoreAssignments}</strong><span>Fully completed</span></article></div><div className="table-scroll score-progress-table"><table><thead><tr><th>Teacher</th><th>Class</th><th>Subject</th><th>Students</th><th>Exercise</th><th>Exam</th><th>Completion</th><th>Last activity</th></tr></thead><tbody>{scoreProgressLoading ? <tr><td colSpan={8} className="empty">Calculating score-entry progress…</td></tr> : scoreProgress.length === 0 ? <tr><td colSpan={8} className="empty">No subject-teacher assignments are available for monitoring.</td></tr> : scoreProgress.map((item) => <tr key={`${item.teacherName}-${item.className}-${item.subject}`}><td><span className="teacher-progress-name"><span className="avatar small">{initials(item.teacherName)}</span><strong>{item.teacherName}</strong></span></td><td>{item.className}</td><td>{item.subject}</td><td>{item.studentCount}</td><td><b>{item.exerciseCompleted}/{item.studentCount}</b></td><td><b>{item.examCompleted}/{item.studentCount}</b></td><td><div className="completion-cell"><span><i style={{ width: `${item.percentage}%` }}/></span><strong>{item.percentage}%</strong><small className={item.percentage === 100 ? "complete" : item.percentage > 0 ? "in-progress" : "not-started"}>{item.percentage === 100 ? "Complete" : item.percentage > 0 ? "In progress" : "Not started"}</small></div></td><td>{item.lastActivity ? new Date(item.lastActivity).toLocaleDateString() : "—"}</td></tr>)}</tbody></table></div><p className="score-progress-note">Completion is based on saved Exercise and Examination entries for students currently in each class roster.</p></section>}
          {headManagementSection === "performance" && <section className="student-performance-report"><div className="score-progress-header"><div><p className="eyebrow">Academic outcomes</p><h2>Student Performance Report</h2><span>{academicYear} · {filter.term} · Basic 7, Basic 8 and Basic 9.</span></div><button className="secondary" onClick={() => void loadPerformanceReport()} disabled={performanceReportLoading}><Icon name="chart" size={18}/>{performanceReportLoading ? "Refreshing…" : "Refresh report"}</button></div>{performanceReportLoading ? <div className="review-empty">Analysing student performance…</div> : performanceReport.length === 0 ? <div className="review-empty">No performance records are available for this academic period.</div> : <div className="level-performance-list">{performanceReport.map((level) => <article className="level-performance-card" key={level.level}><header><div><span>{level.level}</span><h3>{level.bestStudent ? `${level.bestStudent.name} is the overall best student` : "No assessed student yet"}</h3><p>{level.bestStudent ? `${level.bestStudent.className} · ${level.bestStudent.average}% average across ${level.bestStudent.subjectsRecorded} recorded subject${level.bestStudent.subjectsRecorded === 1 ? "" : "s"}` : "Scores will appear after teachers record assessment results."}</p></div><span className="best-student-badge"><Icon name="trophy" size={25}/><small>Overall best</small><strong>{level.bestStudent ? `${level.bestStudent.average}%` : "—"}</strong></span></header><div className="level-stat-grid"><div><strong>{level.enrolled}</strong><span>Enrolled</span></div><div><strong>{level.assessed}</strong><span>Assessed</span></div><div className="pass-stat"><strong>{level.passPercentage}%</strong><span>Passed · {level.passed}</span></div><div className="fail-stat"><strong>{level.failPercentage}%</strong><span>Failed · {level.failed}</span></div><div><strong>{level.unassessed}</strong><span>Awaiting scores</span></div></div><div className="pass-fail-bar" aria-label={`${level.level} pass ${level.passPercentage} percent, fail ${level.failPercentage} percent`}><i style={{ width: `${level.passPercentage}%` }}/><b style={{ width: `${level.failPercentage}%` }}/></div><div className="table-scroll level-performance-table"><table><thead><tr><th>Position</th><th>Student</th><th>Class</th><th>Subjects recorded</th><th>Average</th><th>Result</th></tr></thead><tbody>{level.students.length === 0 ? <tr><td colSpan={6} className="empty">No assessed students in {level.level}.</td></tr> : level.students.map((student, index) => <tr key={`${student.className}-${student.studentCode}`}><td><span className={`position-badge position-${index + 1}`}>{index + 1}</span></td><td><strong>{student.name}</strong><small>{student.studentCode}</small></td><td>{student.className}</td><td>{student.subjectsRecorded}</td><td><b>{student.average}%</b></td><td><span className={student.status === "Passed" ? "status passed" : "status support"}><i/>{student.status}</span></td></tr>)}</tbody></table></div></article>)}</div>}<p className="score-progress-note">Pass and fail percentages use assessed students only. A learner is marked as passed when the average of recorded subjects is at least 50%.</p></section>}
          {headManagementSection === "mockReport" && <section className="student-performance-report mock-performance-report"><div className="score-progress-header"><div><p className="eyebrow">Basic 9 supervision</p><h2>Overall Mock Performance</h2><span>{academicYear} · {filter.term} · Overall subject average and provisional grade in each mock.</span></div><button className="secondary" onClick={() => void loadMockPerformance()} disabled={mockPerformanceLoading}><Icon name="chart" size={18}/>{mockPerformanceLoading ? "Refreshing…" : "Refresh mock report"}</button></div><div className="table-scroll mock-report-table"><table><thead><tr><th>Student</th><th>Class</th>{[1,2,3,4].map((mock) => <th key={mock}>Mock {mock}<small>Average · Grade</small></th>)}<th>Overall average</th></tr></thead><tbody>{mockPerformanceLoading ? <tr><td colSpan={7} className="empty">Combining Basic 9 mock results…</td></tr> : mockPerformance.length === 0 ? <tr><td colSpan={7} className="empty">No Basic 9 students are available.</td></tr> : mockPerformance.map((student) => <tr key={`${student.className}-${student.studentCode}`}><td><strong>{student.name}</strong><small>{student.studentCode}</small></td><td>{student.className}</td>{student.mocks.map((result, index) => <td key={index}>{result ? <span className="mock-report-result"><b>{result.average}%</b><em>Grade {result.grade ?? "—"}</em><small>{result.subjectsRecorded} subject{result.subjectsRecorded === 1 ? "" : "s"}</small></span> : <span className="mock-report-empty">Not entered</span>}</td>)}<td><strong>{student.overallAverage === null ? "—" : `${student.overallAverage}%`}</strong></td></tr>)}</tbody></table></div><p className="score-progress-note">Grades are provisional stanine grades calculated from the assessed Basic 9 cohort for each mock. WAEC determines official grade boundaries after each examination.</p></section>}
          {headManagementSection === "mockSubjectAnalysis" && <section className="student-performance-report mock-subject-analysis"><div className="score-progress-header"><div><p className="eyebrow">Mock 1 diagnostic report</p><h2>Performance Analysis by Subject</h2><span>{academicYear} · {filter.term} · Basic 9 Red and Blue combined.</span></div><button className="secondary" onClick={() => void loadMockSubjectAnalysis()} disabled={mockSubjectAnalysisLoading}><Icon name="chart" size={18}/>{mockSubjectAnalysisLoading ? "Refreshing…" : "Refresh analysis"}</button></div>{mockSubjectAnalysisLoading ? <div className="review-empty">Analysing Mock 1 subject results…</div> : <div className="mock-subject-grid">{mockSubjectAnalysis.map((item) => { const expanded = expandedMockSubject === item.subject; return <article key={item.subject} className={`mock-subject-card${expanded ? " expanded" : ""}`}><header><div><span>Mock 1 subject</span><h3>{item.subject}</h3><p>{item.entered}/{item.expected} results entered · {item.completionPercentage}% complete</p></div><strong>{item.average === null ? "—" : `${item.average}%`}<small>Subject average</small></strong></header><div className="mock-subject-metrics"><span><small>Highest</small><b>{item.highest === null ? "—" : `${item.highest}%`}</b></span><span><small>Lowest</small><b>{item.lowest === null ? "—" : `${item.lowest}%`}</b></span><span><small>Red average</small><b>{item.redAverage === null ? "—" : `${item.redAverage}%`}</b></span><span><small>Blue average</small><b>{item.blueAverage === null ? "—" : `${item.blueAverage}%`}</b></span></div><div className="subject-completion-track"><i style={{ width: `${item.completionPercentage}%` }}/></div><div className="mock-subject-best"><Icon name="trophy" size={21}/><div><small>Best-performing student</small><strong>{item.bestStudent?.name ?? "No result entered"}</strong><span>{item.bestStudent ? `${item.bestStudent.className} · ${item.bestStudent.score}% · Grade ${item.bestStudent.grade}` : "Awaiting Mock 1 scores"}</span></div></div><div className="mock-grade-distribution"><span>Provisional grade distribution</span><div>{item.gradeDistribution.map((count, index) => { const maximum = Math.max(...item.gradeDistribution, 1); return <span key={index}><i style={{ height: `${Math.max((count / maximum) * 54, count ? 5 : 0)}px` }}/><b>{count}</b><small>G{index + 1}</small></span>; })}</div></div><button type="button" className="mock-individual-toggle" onClick={() => setExpandedMockSubject(expanded ? null : item.subject)}>{expanded ? "Hide individual student analysis" : `View individual student analysis (${item.students.length})`}</button>{expanded && <div className="mock-individual-panel"><table className="mock-individual-table"><thead><tr><th>Position</th><th>Student</th><th>Class</th><th>Score</th><th>Grade</th><th>Vs subject average</th><th>Performance</th></tr></thead><tbody>{item.students.length === 0 ? <tr><td colSpan={7} className="empty">No Mock 1 result has been entered for {item.subject}.</td></tr> : item.students.map((student) => <tr key={`${student.className}-${student.studentCode}`}><td><span className="mock-rank">{student.position}</span></td><td><strong>{student.name}</strong><small>{student.studentCode}</small></td><td>{student.className}</td><td><b>{student.score}%</b></td><td><span className="mock-grade-badge">Grade {student.grade ?? "—"}</span></td><td><span className={`mock-average-difference ${student.differenceFromAverage > 0 ? "above" : student.differenceFromAverage < 0 ? "below" : "at"}`}>{student.differenceFromAverage > 0 ? "+" : ""}{student.differenceFromAverage}%</span></td><td><span className={`mock-standing ${student.standing.toLowerCase().replace(" ", "-")}`}>{student.standing}</span></td></tr>)}</tbody></table></div>}</article>; })}</div>}<p className="score-progress-note">Grades are provisional stanine grades for each subject cohort. The individual analysis compares each learner with the selected subject average; official WAEC boundaries are determined after the examination.</p></section>}
        </section></HeadteacherDashboard>}
        {view === "headteacher" && headteacherPassword && headManagementSection === "mockSubjectAnalysis" && !mockSubjectAnalysisLoading && <section className="mock-student-matrix-wrap"><div className="mock-matrix-caption"><h3>Individual Student Performance Across All Subjects</h3><p>Scroll across to compare every learner&apos;s Mock 1 score and provisional grade in each subject.</p></div><table className="mock-student-matrix"><thead><tr><th>Student</th>{mockSubjectAnalysis.map((subject) => <th key={subject.subject}>{subject.subject}</th>)}<th>Completed</th><th>Average</th></tr></thead><tbody>{mockStudentSubjectPerformance.length === 0 ? <tr><td colSpan={mockSubjectAnalysis.length + 3} className="empty">No Basic 9 students are available for analysis.</td></tr> : mockStudentSubjectPerformance.map((student) => <tr key={`${student.className}-${student.studentCode}`}><td><span className="mock-student-identity"><strong>{student.name}</strong><small>{student.studentCode} · {student.className}</small></span></td>{student.subjects.map(({ subject, result }) => <td key={subject}>{result ? <span className="mock-subject-result"><b>{result.score}%</b><small>Grade {result.grade ?? "—"}</small></span> : <span className="mock-subject-missing">Not entered</span>}</td>)}<td><b>{student.subjectsCompleted}/{mockSubjectAnalysis.length}</b></td><td><strong className="mock-student-average">{student.average === null ? "—" : `${student.average}%`}</strong></td></tr>)}</tbody></table></section>}

        {view === "administrator" && !adminUnlocked && <section className="admin-lock panel">
          <span className="admin-lock-icon">🔐</span><p className="eyebrow">Restricted area</p><h2>Administrator access required</h2>
          <p>Log in to manage subject-teacher passwords and Scheme of Work documents.</p>
          <form onSubmit={unlockAdministrator}><label>Password<input type="password" value={adminPassword} onChange={(event) => setAdminPassword(event.target.value)} placeholder="Enter administrator password" autoFocus disabled={adminLoginPending} /></label><button className="primary" type="submit" disabled={adminLoginPending}>{adminLoginPending ? "Signing in…" : "Login as Administrator"}</button></form>
        </section>}

        {view === "administrator" && adminUnlocked && <section className="attendance-layout">
          <div className="attendance-banner"><div><p>Administrator only</p><h2>System Administration</h2><span>Manage teacher access passwords and Scheme of Work documents.</span></div><button className="secondary" onClick={() => { setAdminUnlocked(false); setAdminPassword(""); setAdminSection("passwords"); }}>Logout administrator</button></div>
          <section className="panel academic-period-manager"><div><p className="eyebrow">Active academic period</p><h3>Select the academic year and term</h3><span>This selection applies to teachers, scores, reports and exercises.</span></div><label>Academic year<select value={academicYear} onChange={(event) => setAcademicYear(event.target.value)}>{ACADEMIC_YEARS.map((year) => <option key={year}>{year}</option>)}</select></label><label>Term<select value={filter.term} onChange={(event) => setFilter({ ...filter, term: event.target.value })}><option>Term 1</option><option>Term 2</option><option>Term 3</option></select></label><button className="primary" onClick={() => void saveAcademicPeriod(adminPassword)}>Apply period</button></section>
          <div className="admin-section-tabs"><button className={adminSection === "passwords" ? "active" : ""} onClick={() => setAdminSection("passwords")}>🔑 Password</button><button className={adminSection === "schemes" ? "active" : ""} onClick={() => setAdminSection("schemes")}><Icon name="book" size={19}/>Scheme of Work</button></div>
          {adminSection === "students" && <>
          <section className="panel roster-tools">
            <div className="panel-head"><div><h2>Add or upload students</h2><p>{filter.className} · The official roster shared by every subject teacher</p></div></div>
            <div className="roster-actions">
              <form onSubmit={addRosterStudent}><label>Student name<input required value={rosterForm.name} onChange={(event) => setRosterForm({ name: event.target.value })} placeholder="Full name"/></label><label>Index number<input value="Generated automatically" readOnly aria-label="Index number generated automatically"/></label><button className="primary" type="submit"><Icon name="plus" size={18}/>Add to all subjects</button></form>
              <div className="upload-box"><Icon name="download" size={28}/><strong>Upload student list</strong><span>Excel/CSV: Student names in column A. Index numbers are generated automatically.</span><label className="secondary">Choose Excel file<input type="file" accept=".xlsx,.xls,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv" onChange={(event) => { const file = event.target.files?.[0]; if (file) void uploadRoster(file); }}/></label></div>
            </div>
          </section>
          <section className="panel attendance-panel">
            <div className="panel-head"><div><h2>Official student list</h2><p>{filter.className} · Index numbers are assigned automatically in ascending order.</p></div></div>
            <div className="table-scroll"><table><thead><tr><th>Index number</th><th>Student</th><th>Class</th><th>Action</th></tr></thead><tbody>{rosterLoading ? <tr><td colSpan={4} className="empty">Loading the official student list…</td></tr> : roster.length === 0 ? <tr><td colSpan={4} className="empty">No students have been added to {filter.className} yet.</td></tr> : roster.map((student, index) => <tr key={student.id}><td><strong>{student.studentCode}</strong></td><td><span className={`avatar small tone-${index % 5}`}>{initials(student.name)}</span><span><strong>{student.name}</strong></span></td><td>{student.className}</td><td><button className="danger-icon" onClick={() => void removeRosterStudent(student)} aria-label={`Remove ${student.name}`}><Icon name="trash" size={17}/></button></td></tr>)}</tbody></table></div>
            <div className="attendance-save"><span>{roster.length} student{roster.length === 1 ? "" : "s"} in the official list</span><strong>Next index: {nextRosterIndex(roster)}</strong></div>
          </section>
          </>}
          {adminSection === "teachers" && <section className="teacher-admin-grid">
            <section className="panel teacher-assignment">
              <div className="panel-head"><div><h2>Assign subject teacher</h2><p>Select a class and subject, then enter the responsible teacher&apos;s name.</p></div></div>
              <form onSubmit={saveSubjectTeacher}>
                <label>Class<select value={teacherForm.className} onChange={(event) => setTeacherForm({ ...teacherForm, className: event.target.value })}>{SCHOOL_CLASSES.map((className) => <option key={className}>{className}</option>)}</select></label>
                <label>Subject<select value={teacherForm.subject} onChange={(event) => setTeacherForm({ ...teacherForm, subject: event.target.value })}>{JHS_SUBJECTS.map((subject) => <option key={subject}>{subject}</option>)}</select></label>
                <label>Teacher name<input required value={teacherForm.teacherName} onChange={(event) => setTeacherForm({ ...teacherForm, teacherName: event.target.value })} placeholder="Enter the teacher's full name"/></label>
                <button className="primary" type="submit">Save teacher assignment</button>
              </form>
            </section>
            <section className="panel teacher-directory">
              <div className="panel-head"><div><h2>Subject teacher directory</h2><p>{teacherAssignments.length} class–subject assignment{teacherAssignments.length === 1 ? "" : "s"} saved</p></div></div>
              <div>{teacherAssignments.length === 0 ? <p className="empty-passwords">No subject teachers have been assigned yet.</p> : teacherAssignments.map((item) => <article key={`${item.className}-${item.subject}`}><span className="avatar small">{initials(item.teacherName)}</span><div><strong>{item.teacherName}</strong><small>{item.subject} · {item.className}</small></div></article>)}</div>
            </section>
          </section>}
          {adminSection === "passwords" && <section className="password-admin-grid">
            <section className="panel password-assignment">
              <div className="panel-head"><div><h2>Assign subject password</h2><p>Create a separate score-entry password for each class and subject.</p></div></div>
              <div className="authentication-toggle">
                <div><span className={authenticationOn ? "auth-indicator on" : "auth-indicator off"}>{authenticationOn ? "ON" : "OFF"}</span><strong>Password authentication</strong><small>{authenticationOn ? "Teachers must enter the assigned subject password." : "Teachers can enter scores without a password."}</small></div>
                <button type="button" role="switch" aria-checked={authenticationOn} className={authenticationOn ? "toggle-switch on" : "toggle-switch"} onClick={() => void toggleAuthentication()}><i/></button>
              </div>
              <form onSubmit={saveSubjectPassword}>
                <label>Class<select value={passwordForm.className} onChange={(event) => setPasswordForm({ ...passwordForm, className: event.target.value })}>{SCHOOL_CLASSES.map((className) => <option key={className}>{className}</option>)}</select></label>
                <label>Subject<select value={passwordForm.subject} onChange={(event) => setPasswordForm({ ...passwordForm, subject: event.target.value })}>{JHS_SUBJECTS.map((subject) => <option key={subject}>{subject}</option>)}</select></label>
                <label>Teacher password<input type="password" required minLength={4} value={passwordForm.password} onChange={(event) => setPasswordForm({ ...passwordForm, password: event.target.value })} placeholder="Enter a password for this teacher"/></label>
                <button className="primary" type="submit">Save subject password</button>
              </form>
              <p className="security-note">Passwords are stored securely. Assign different passwords where possible and share each one only with the responsible subject teacher.</p>
            </section>
            <section className="panel configured-passwords">
              <div className="panel-head"><div><h2>Configured access</h2><p>{configuredPasswords.length} class–subject password{configuredPasswords.length === 1 ? "" : "s"} assigned</p></div></div>
              <div>{configuredPasswords.length === 0 ? <p className="empty-passwords">No subject passwords have been assigned yet.</p> : configuredPasswords.map((item) => <article key={`${item.className}-${item.subject}`}><span>✓</span><div><strong>{item.subject}</strong><small>{item.className}</small></div><em>Protected</em></article>)}</div>
            </section>
          </section>}
          {adminSection === "schemes" && <SchemeOfWork administrator adminPassword={adminPassword} />}
        </section>}

        {view === "reports" && <section className="report-layout">
          <article className="report-hero"><p>Class performance</p><strong>{average}%</strong><span>Overall mean score</span><div className="progress"><i style={{ width: `${average}%` }}/></div></article>
          <article className="panel report-card"><div className="panel-head"><div><h2>Performance summary</h2><p>{SCHOOL_NAME} · {filter.subject} · {filter.className}</p></div><div className="export-actions"><button className="secondary" onClick={exportCsv}><Icon name="download" size={18}/>Score sheet CSV</button><button className="secondary" onClick={() => void exportReportCards()}><Icon name="download" size={18}/>Report cards CSV</button><button className="primary compact" onClick={() => void openReportCard()}><Icon name="book" size={18}/>Printable report card</button><button className="primary compact" onClick={() => void loadOverallPerformance(filter.className.slice(0, 7))}><Icon name="chart" size={18}/>View combined Red + Blue</button></div></div>
            <div className="report-stats"><div><span>Highest score</span><strong>{highest}%</strong></div><div><span>Students passed</span><strong>{passed}</strong></div><div><span>Needs support</span><strong>{students.length - passed}</strong></div><div><span>Total learners</span><strong>{students.length}</strong></div></div>
            <h3>Grade distribution</h3>
            <div className="grade-bars">{["A","B","C","D","F"].map((grade) => { const count = students.filter((s) => gradeFor(s.classScore + s.examScore) === grade).length; return <div key={grade}><b>{grade}</b><span><i style={{ width: `${students.length ? (count / students.length) * 100 : 0}%` }}/></span><em>{count}</em></div> })}</div>
          </article>
        </section>}

        {view === "overall" && <section className="overall-layout">
          <div className="overall-banner">
            <div><p>Red + Blue streams combined</p><h2>{overallGrade} Overall Performance</h2><span>{filter.term} · Rankings use each learner&apos;s average across all recorded subjects.</span></div>
            <div className="grade-switcher">{GRADE_LEVELS.map((grade) => <button key={grade} className={overallGrade === grade ? "active" : ""} onClick={() => void loadOverallPerformance(grade)}>{grade}</button>)}</div>
          </div>
          <section className="metrics overall-metrics">
            <article><span className="metric-icon cyan"><Icon name="users" size={29}/></span><div><strong>{overallStudents.length}</strong><span>Combined learners</span></div></article>
            <article><span className="metric-icon green"><Icon name="chart" size={29}/></span><div><strong>{overallStudents.length ? Math.round(overallStudents.reduce((sum, learner) => sum + learner.average, 0) / overallStudents.length) : 0}%</strong><span>Overall average</span></div></article>
            <article><span className="metric-icon emerald">✓</span><div><strong>{overallStudents.length ? Math.round((overallStudents.filter((learner) => learner.average >= 50).length / overallStudents.length) * 100) : 0}%</strong><span>Combined pass rate</span></div></article>
          </section>
          <section className="panel overall-panel">
            <div className="panel-head"><div><h2>Overall student performance</h2><p>{overallGrade} Red and Blue ranked together across all JHS subjects</p></div><button className="secondary" onClick={exportOverallCsv} disabled={!overallStudents.length}><Icon name="download" size={18}/>Export combined CSV</button></div>
            <div className="table-scroll student-performance-scroll"><table className="student-performance-matrix"><thead><tr><th>Position</th><th>Student</th><th>Class</th>{JHS_SUBJECTS.map((subject) => <th key={subject}>{subject}</th>)}<th>Total</th><th>Average</th><th>Grade</th></tr></thead><tbody>{overallLoading ? <tr><td colSpan={16} className="empty">Combining performance records…</td></tr> : overallStudents.length === 0 ? <tr><td colSpan={16} className="empty">No students have recorded scores for {overallGrade} Red or Blue in {filter.term}.</td></tr> : overallStudents.map((learner, index) => <tr key={`${learner.className}-${learner.studentCode}`}><td><span className={`position-badge position-${index + 1}`}>{index + 1}</span></td><td><strong>{learner.name}</strong><small>{learner.studentCode}</small></td><td><span className={learner.className.endsWith("Red") ? "stream red" : "stream blue"}>{learner.className}</span></td>{JHS_SUBJECTS.map((subject) => { const score = learner.subjectScores[subject] ?? 0; return <td key={subject}><span className={score >= 50 ? "subject-score pass" : "subject-score low"}>{score}</span></td> })}<td><b>{learner.total} / 1000</b></td><td><b>{learner.average.toFixed(1)}%</b></td><td><span className={`grade grade-${gradeFor(learner.average).toLowerCase()}`}>{gradeFor(learner.average)}</span></td></tr>)}</tbody></table></div>
          </section>
          <section className="panel overall-panel">
            <div className="panel-head"><div><h2>Overall subject performance</h2><p>All JHS subjects across both {overallGrade} classrooms</p></div></div>
            <div className="table-scroll"><table><thead><tr><th>Subject</th><th>Learners</th><th>Average</th><th>Highest</th><th>Pass rate</th></tr></thead><tbody>{subjectPerformance.map((subject) => <tr key={subject.subject}><td><strong>{subject.subject}</strong></td><td>{subject.learners || "—"}</td><td><b>{subject.learners ? `${subject.average}%` : "—"}</b></td><td>{subject.learners ? `${subject.highest}%` : "—"}</td><td><div className="subject-rate"><span><i style={{ width: `${subject.passRate}%` }}/></span><b>{subject.learners ? `${subject.passRate}%` : "—"}</b></div></td></tr>)}</tbody></table></div>
          </section>
        </section>}

        {view === "settings" && <section className="panel settings-panel"><div className="panel-head"><div><h2>Assessment structure</h2><p>Current scoring and grading rules.</p></div></div><div className="setting-row"><div><strong>Class assessment</strong><span>Exercises, projects and class tests</span></div><b>30 marks</b></div><div className="setting-row"><div><strong>End-of-term examination</strong><span>Final examination score</span></div><b>70 marks</b></div><div className="setting-row"><div><strong>Pass mark</strong><span>Scores below this mark need support</span></div><b>50%</b></div><div className="grade-key"><span>A · 80–100</span><span>B · 70–79</span><span>C · 60–69</span><span>D · 50–59</span><span>F · Below 50</span></div></section>}
        <footer className="app-footer"><span>© {new Date().getFullYear()} 1ST NOVEMBER 1954 J.H.S. All rights reserved.</span><span>Assessment Record Management System</span></footer>
      </section>

      {modal === "subjectLogin" && <div className="modal-backdrop"><div className="modal subject-login-modal" role="dialog" aria-modal="true" aria-labelledby="subject-login-title"><div className="modal-head"><div><p className="eyebrow">Teacher verification</p><h2 id="subject-login-title">Unlock score entry</h2></div><button onClick={() => setModal(null)} aria-label="Close"><Icon name="close"/></button></div><div className="subject-access-target"><span>🔒</span><div><strong>{filter.subject}</strong><small>{filter.className} · {filter.term}</small></div></div><p className="modal-note">Enter the password assigned by the administrator for this exact class and subject.</p><form onSubmit={unlockSubject}><label>Subject password<input type="password" required value={subjectPassword} onChange={(event) => setSubjectPassword(event.target.value)} placeholder="Enter assigned password" autoFocus /></label><div className="modal-actions"><button type="button" className="secondary" onClick={() => setModal(null)}>Cancel</button><button className="primary" type="submit">Unlock score entry</button></div></form></div></div>}

      {modal === "scores" && <div className="modal-backdrop"><div className="modal wide" role="dialog" aria-modal="true" aria-labelledby="scores-title"><div className="modal-head"><div><p className="eyebrow">{filter.className} · {filter.subject}</p><h2 id="scores-title">Enter scores</h2></div><button onClick={() => setModal(null)} aria-label="Close"><Icon name="close"/></button></div><p className="modal-note">Scores save automatically when you leave a field.</p><div className="score-entry-list">{students.map((s) => <div key={s.id}><span className="avatar small">{initials(s.name)}</span><label><strong>{s.name}</strong><small>{s.studentCode}</small></label><input aria-label={`${s.name} class score`} type="number" min="0" max="30" defaultValue={s.classScore} onBlur={(e) => void updateScores(s, Number(e.target.value), s.examScore)}/><span>/30</span><input aria-label={`${s.name} exam score`} type="number" min="0" max="70" defaultValue={s.examScore} onBlur={(e) => void updateScores(s, s.classScore, Number(e.target.value))}/><span>/70</span></div>)}</div><div className="modal-actions"><button className="secondary" onClick={() => { setModal(null); void loadStudents(); }}>Done</button></div></div></div>}

      {modal === "report" && <ReportCard records={reportRecords} studentCode={reportStudentCode} onStudentChange={setReportStudentCode} filter={filter} details={reportDetails} onDetailsChange={setReportDetails} onClose={() => setModal(null)} />}
    </main>
  );
}

function ReportCard({ records, studentCode, onStudentChange, filter, details, onDetailsChange, onClose }: {
  records: Student[];
  studentCode: string;
  onStudentChange: (code: string) => void;
  filter: { className: string; subject: string; term: string };
  details: ReportDetails;
  onDetailsChange: (details: ReportDetails) => void;
  onClose: () => void;
}) {
  const learners = [...new Map(records.map((record) => [record.studentCode, record])).values()].sort((a, b) => a.name.localeCompare(b.name));
  const learner = learners.find((item) => item.studentCode === studentCode) ?? learners[0];
  const learnerRecords = JHS_SUBJECTS.map((subject) => records.find((record) => record.studentCode === learner?.studentCode && record.subject === subject)).filter(Boolean) as Student[];
  const totalMarks = learnerRecords.reduce((sum, record) => sum + record.classScore + record.examScore, 0);
  const averageScore = learnerRecords.length ? Math.round(totalMarks / learnerRecords.length) : 0;
  const learnerAverages = learners.map((item) => {
    const itemRecords = records.filter((record) => record.studentCode === item.studentCode && JHS_SUBJECTS.includes(record.subject as typeof JHS_SUBJECTS[number]));
    return { code: item.studentCode, average: itemRecords.length ? itemRecords.reduce((sum, record) => sum + record.classScore + record.examScore, 0) / itemRecords.length : 0 };
  }).sort((a, b) => b.average - a.average);
  const classPosition = learnerAverages.findIndex((item) => item.code === learner?.studentCode) + 1;
  const daysAbsent = Math.max(0, details.daysOpened - details.daysPresent);
  const generatedDate = new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "long", year: "numeric" }).format(new Date());

  function update<K extends keyof ReportDetails>(key: K, value: ReportDetails[K]) {
    onDetailsChange({ ...details, [key]: value });
  }

  function positionFor(record: Student) {
    const ranked = records.filter((item) => item.subject === record.subject).sort((a, b) => (b.classScore + b.examScore) - (a.classScore + a.examScore));
    return ranked.findIndex((item) => item.studentCode === record.studentCode) + 1;
  }

  function remarkFor(total: number) {
    if (total >= 80) return "Excellent";
    if (total >= 70) return "Very good";
    if (total >= 60) return "Good";
    if (total >= 50) return "Satisfactory";
    return "Needs improvement";
  }

  const ratingOptions = ["Excellent", "Very Good", "Good", "Needs Improvement"];

  return <div className="report-modal-backdrop">
    <div className="report-toolbar no-print">
      <label>Select student<select value={learner?.studentCode ?? ""} onChange={(event) => onStudentChange(event.target.value)}>{learners.map((item) => <option key={item.studentCode} value={item.studentCode}>{item.name} · {item.studentCode}</option>)}</select></label>
      <button className="secondary" onClick={onClose}><Icon name="close" size={17}/>Close</button>
      <button className="primary" onClick={() => window.print()}><Icon name="download" size={17}/>Print / Save PDF</button>
    </div>
    <article className="student-report-card" aria-label="Student report card">
      <header className="report-card-header">
        <img className="report-card-logo" src="/ghana-coat-of-arms.png" alt="Ghana coat of arms" />
        <div className="report-school-identity">
          <h2>{SCHOOL_NAME}</h2>
          <div className="school-contact"><input aria-label="School address" value={details.address} onChange={(event) => update("address", event.target.value)} /></div>
          <div className="school-contact"><span>Tel:</span><input aria-label="School contact details" value={details.contact} onChange={(event) => update("contact", event.target.value)} /></div>
          <p>LORD INCREASE ME IN KNOWLEDGE.</p>
        </div>
        <img className="report-card-logo school-report-logo" src="/school-logo.png" alt="1st November 1954 JHS school crest" />
      </header>
      <div className="ghana-header-stripe" aria-hidden="true" />

      <div className="report-heading-row">
        <h3 className="report-title">Student Report Card</h3>
        <div className="report-period"><label>Academic year<input value={details.academicYear} onChange={(event) => update("academicYear", event.target.value)} /></label><label>Term<strong>{filter.term}</strong></label></div>
      </div>

      <h4 className="floating-section-title student-title">Student Information</h4>
      <section className="report-info-grid">
        <label><span>Student name</span><strong>{learner?.name ?? "—"}</strong></label>
        <label><span>Student ID / Index no.</span><strong>{learner?.studentCode ?? "—"}</strong></label>
        <label><span>Gender</span><select value={details.gender} onChange={(event) => update("gender", event.target.value)}><option value="">—</option><option>Male</option><option>Female</option></select></label>
        <label><span>Class / Grade / Programme</span><strong>{filter.className} · JHS</strong></label>
      </section>

      <section className="report-section academic-section">
        <h4>Academic Performance</h4>
        <table className="report-performance-table"><thead><tr><th>Subject</th><th>Class Score<br/>(30%)</th><th>Exam Score<br/>(70%)</th><th>Total<br/>(100%)</th><th>Grade</th><th>Position</th><th>Teacher&apos;s Remarks</th></tr></thead>
          <tbody>{JHS_SUBJECTS.map((subject) => {
            const record = records.find((item) => item.studentCode === learner?.studentCode && item.subject === subject);
            const total = record ? record.classScore + record.examScore : null;
            const grade = total === null ? null : gradeFor(total);
            return <tr key={subject}><td>{subject}</td><td>{record?.classScore ?? "—"}</td><td>{record?.examScore ?? "—"}</td><td>{total ?? "—"}</td><td>{grade ? <span className={`report-grade report-grade-${grade.toLowerCase()}`}>{grade}</span> : "—"}</td><td>{record ? positionFor(record) : "—"}</td><td>{total === null ? "Not recorded" : remarkFor(total)}</td></tr>;
          })}</tbody>
        </table>
      </section>

      <div className="report-dashboard">
        <section className="report-section report-summary"><h4>Performance Summary</h4><div><label>Total marks obtained<strong>{totalMarks} / {learnerRecords.length * 100}</strong></label><label className="summary-highlight">Average score<strong>{averageScore}%</strong></label><label>Overall grade<strong className={`summary-grade report-grade-${gradeFor(averageScore).toLowerCase()}`}>{gradeFor(averageScore)}</strong></label><label>Class position<strong>{classPosition || "—"} of {learners.length}</strong></label><label>Total students<strong>{learners.length}</strong></label></div></section>
        <section className="report-section attendance-section"><h4>Attendance Record</h4><table className="compact-report-table"><tbody><tr><td>Days school opened</td><td><input type="number" min="0" value={details.daysOpened} onChange={(event) => update("daysOpened", Number(event.target.value))}/></td></tr><tr><td>Days present</td><td><input type="number" min="0" max={details.daysOpened} value={details.daysPresent} onChange={(event) => update("daysPresent", Number(event.target.value))}/></td></tr><tr><td>Days absent</td><td><strong>{daysAbsent}</strong></td></tr></tbody></table></section>
        <section className="report-section conduct-section"><h4>Conduct &amp; Skills Assessment</h4><div className="conduct-grid">{([
          ["Behaviour", "behaviour"], ["Punctuality", "punctuality"], ["Attitude to learning", "attitude"], ["Class participation", "participation"],
        ] as [string, keyof ReportDetails][]).map(([label, key]) => <label key={key}><span>{label}</span><select value={String(details[key])} onChange={(event) => update(key, event.target.value as never)}>{ratingOptions.map((option) => <option key={option}>{option}</option>)}</select></label>)}</div></section>
      </div>

      <div className="report-lower">
        <section className="report-section grading-section"><h4>Grading Scale</h4><table className="compact-report-table"><tbody><tr><td><b>A</b></td><td>80–100</td><td>Excellent</td></tr><tr><td><b>B</b></td><td>70–79</td><td>Very Good</td></tr><tr><td><b>C</b></td><td>60–69</td><td>Good</td></tr><tr><td><b>D</b></td><td>50–59</td><td>Satisfactory</td></tr><tr><td><b>F</b></td><td>0–49</td><td>Needs Improvement</td></tr></tbody></table></section>
        <section className="report-section comments-section"><h4>Comments &amp; Remarks</h4><div><label>Class teacher&apos;s comment<textarea value={details.teacherComment} onChange={(event) => update("teacherComment", event.target.value)} placeholder="Enter the class teacher's comment"/><span className="print-comment">{details.teacherComment || "—"}</span></label><label>Headteacher&apos;s comment<textarea value={details.headteacherComment} onChange={(event) => update("headteacherComment", event.target.value)} placeholder="Enter the headteacher's comment"/><span className="print-comment">{details.headteacherComment || "—"}</span></label></div></section>
      </div>

      <section className="signature-grid" aria-label="Report approval signatures"><div><label>Class teacher&apos;s name<input value={details.classTeacherName} onChange={(event) => update("classTeacherName", event.target.value)} placeholder="Name" /></label><span>Class teacher&apos;s signature</span><span>Date</span></div><div><label>Headteacher&apos;s name<input value={details.headteacherName} onChange={(event) => update("headteacherName", event.target.value)} placeholder="Name" /></label><span>Headteacher&apos;s signature</span><span>Official stamp</span><span>Date</span></div></section>
      <footer className="report-card-footer"><span>Lord Increase Me in Knowledge</span><span>Generated {generatedDate}</span><span>Page 1</span></footer>
    </article>
  </div>;
}

function ScoreTable({ students, loading, onManageStudents }: { students: Student[]; loading: boolean; onManageStudents: () => void }) {
  return <section className="score-panel"><div className="panel-head"><div><span className="panel-kicker">Assessment records</span><h2>Student scores</h2><p>Official roster managed through Student List</p></div><span className="record-count">{students.length} records</span></div><div className="table-scroll"><table><thead><tr><th>Student</th><th>Class Score <small>(30)</small></th><th>Exam Score <small>(70)</small></th><th>Total <small>(100)</small></th><th>Grade</th><th>Status</th></tr></thead><tbody>{loading ? <tr><td colSpan={6} className="empty"><span className="loading-state"><i/>Retrieving student records…</span></td></tr> : students.length === 0 ? <tr><td colSpan={6} className="empty"><div className="score-empty-state"><span><Icon name="users" size={30}/></span><strong>No students found</strong><p>No students are in the official roster for this class yet.</p><button className="secondary compact" onClick={onManageStudents}>Open Student List</button></div></td></tr> : students.map((s, index) => { const total = s.classScore + s.examScore; return <tr key={s.id}><td><span className={`avatar small tone-${index % 5}`}>{initials(s.name)}</span><span><strong>{s.name}</strong><small>{s.studentCode}</small></span></td><td>{s.classScore}</td><td>{s.examScore}</td><td><b>{total}%</b></td><td><span className={`grade grade-${gradeFor(total).toLowerCase()}`}>{gradeFor(total)}</span></td><td><span className={total >= 50 ? "status passed" : "status support"}><i/>{total >= 50 ? "Passed" : "Needs support"}</span></td></tr> })}</tbody></table></div></section>;
}
