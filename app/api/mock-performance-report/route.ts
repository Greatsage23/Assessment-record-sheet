import { and, asc, eq, like } from "drizzle-orm";
import { ensureDatabase, getDb } from "../../../db";
import { mockAssessments, studentRoster } from "../../../db/schema";
import { provisionalStanineGrade } from "../../bece-grading";

const HEADTEACHER_PASSWORD = process.env.HEADTEACHER_PASSWORD || "head";

type MockResult = { average: number; subjectsRecorded: number; grade: number | null } | null;

export async function GET(request: Request) {
  try {
    if (request.headers.get("x-headteacher-password") !== HEADTEACHER_PASSWORD) return Response.json({ error: "Incorrect headteacher password." }, { status: 401 });
    const url = new URL(request.url);
    const academicYear = url.searchParams.get("academicYear")?.trim();
    const term = url.searchParams.get("term")?.trim();
    if (!academicYear || !term) return Response.json({ error: "Academic year and term are required." }, { status: 400 });

    await ensureDatabase();
    const db = await getDb();
    const [roster, saved] = await Promise.all([
      db.select().from(studentRoster).where(like(studentRoster.className, "Basic 9 %")).orderBy(asc(studentRoster.className), asc(studentRoster.name)),
      db.select().from(mockAssessments).where(and(like(mockAssessments.className, "Basic 9 %"), eq(mockAssessments.academicYear, academicYear), eq(mockAssessments.term, term))),
    ]);

    const byStudent = new Map<string, { studentCode: string; name: string; className: string; mocks: number[][] }>();
    for (const student of roster) byStudent.set(`${student.className}|||${student.studentCode}`, { studentCode: student.studentCode, name: student.name, className: student.className, mocks: [[], [], [], []] });
    for (const record of saved) {
      const student = byStudent.get(`${record.className}|||${record.studentCode}`);
      if (!student) continue;
      try {
        const scores = JSON.parse(record.scores);
        const savedFlags = JSON.parse(record.completedMocks);
        if (Array.isArray(scores) && scores.length === 4) scores.forEach((score, index) => { const value = Number(score); const completed = Array.isArray(savedFlags) && savedFlags.length === 4 ? savedFlags[index] === true || value > 0 : value > 0; if (completed && Number.isFinite(value) && value >= 0 && value <= 100) student.mocks[index].push(value); });
      } catch { /* ignore malformed historical rows */ }
    }

    const rawStudents = [...byStudent.values()].map((student) => ({
      studentCode: student.studentCode,
      name: student.name,
      className: student.className,
      mocks: student.mocks.map((scores) => scores.length ? { average: Math.round((scores.reduce((sum, score) => sum + score, 0) / scores.length) * 10) / 10, subjectsRecorded: scores.length, grade: null } : null) as MockResult[],
    }));
    const cohorts = [0, 1, 2, 3].map((index) => rawStudents.map((student) => student.mocks[index]?.average).filter((score): score is number => typeof score === "number"));
    const students = rawStudents.map((student) => {
      const mocks = student.mocks.map((result, index) => result ? { ...result, grade: provisionalStanineGrade(result.average, cohorts[index]) } : null);
      const completed = mocks.filter((result): result is NonNullable<MockResult> => Boolean(result));
      const overallAverage = completed.length ? Math.round((completed.reduce((sum, result) => sum + result.average, 0) / completed.length) * 10) / 10 : null;
      return { studentCode: student.studentCode, name: student.name, className: student.className, mocks, overallAverage };
    });
    return Response.json({ academicYear, term, students });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Unable to load mock performance." }, { status: 500 });
  }
}
