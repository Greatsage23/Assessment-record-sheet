import { and, asc, eq, like } from "drizzle-orm";
import { ensureDatabase, getDb } from "../../../db";
import { records, studentRoster } from "../../../db/schema";

const HEADTEACHER_PASSWORD = process.env.HEADTEACHER_PASSWORD || "head";
const LEVELS = ["Basic 7", "Basic 8", "Basic 9"] as const;

export async function GET(request: Request) {
  try {
    if (request.headers.get("x-headteacher-password") !== HEADTEACHER_PASSWORD) {
      return Response.json({ error: "Incorrect headteacher password." }, { status: 401 });
    }

    const url = new URL(request.url);
    const academicYear = url.searchParams.get("academicYear")?.trim();
    const term = url.searchParams.get("term")?.trim();
    if (!academicYear || !term) return Response.json({ error: "Academic year and term are required." }, { status: 400 });

    await ensureDatabase();
    const db = await getDb();
    const levels = await Promise.all(LEVELS.map(async (level) => {
      const [roster, levelRecords] = await Promise.all([
        db.select().from(studentRoster).where(like(studentRoster.className, `${level} %`)).orderBy(asc(studentRoster.name)),
        db.select().from(records).where(and(like(records.className, `${level} %`), eq(records.academicYear, academicYear), eq(records.term, term))),
      ]);

      const scoresByStudent = new Map<string, { studentCode: string; name: string; className: string; scores: number[] }>();
      for (const student of roster) {
        scoresByStudent.set(`${student.className}|||${student.studentCode}`, { studentCode: student.studentCode, name: student.name, className: student.className, scores: [] });
      }
      for (const record of levelRecords) {
        const key = `${record.className}|||${record.studentCode}`;
        const student = scoresByStudent.get(key);
        const total = record.classScore + record.examScore;
        if (student && total > 0) student.scores.push(total);
      }

      const students = [...scoresByStudent.values()].filter((student) => student.scores.length > 0).map((student) => {
        const total = student.scores.reduce((sum, score) => sum + score, 0);
        const average = Math.round((total / student.scores.length) * 10) / 10;
        return { studentCode: student.studentCode, name: student.name, className: student.className, subjectsRecorded: student.scores.length, average, status: average >= 50 ? "Passed" : "Failed" };
      }).sort((first, second) => second.average - first.average || first.name.localeCompare(second.name));

      const passed = students.filter((student) => student.status === "Passed").length;
      const failed = students.length - passed;
      return {
        level,
        enrolled: roster.length,
        assessed: students.length,
        unassessed: Math.max(roster.length - students.length, 0),
        passed,
        failed,
        passPercentage: students.length ? Math.round((passed / students.length) * 100) : 0,
        failPercentage: students.length ? Math.round((failed / students.length) * 100) : 0,
        bestStudent: students[0] ?? null,
        students,
      };
    }));

    return Response.json({ academicYear, term, levels });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Unable to prepare the student performance report." }, { status: 500 });
  }
}
