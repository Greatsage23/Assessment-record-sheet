import { and, asc, eq } from "drizzle-orm";
import { ensureDatabase, getDb } from "../../../db";
import { continuousAssessments, examAssessments, records, studentRoster, subjectTeachers } from "../../../db/schema";

const HEADTEACHER_PASSWORD = process.env.HEADTEACHER_PASSWORD || "head";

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
    const [assignments, roster, exercises, exams, scorebook] = await Promise.all([
      db.select().from(subjectTeachers).orderBy(asc(subjectTeachers.teacherName), asc(subjectTeachers.className), asc(subjectTeachers.subject)),
      db.select().from(studentRoster),
      db.select().from(continuousAssessments).where(and(eq(continuousAssessments.academicYear, academicYear), eq(continuousAssessments.term, term))),
      db.select().from(examAssessments).where(and(eq(examAssessments.academicYear, academicYear), eq(examAssessments.term, term))),
      db.select().from(records).where(and(eq(records.academicYear, academicYear), eq(records.term, term))),
    ]);

    const rosterByClass = new Map<string, Set<string>>();
    for (const student of roster) {
      if (!rosterByClass.has(student.className)) rosterByClass.set(student.className, new Set());
      rosterByClass.get(student.className)!.add(student.studentCode);
    }

    const exerciseByScope = new Map<string, typeof exercises>();
    for (const item of exercises) {
      const key = `${item.className}|||${item.subject}`;
      if (!exerciseByScope.has(key)) exerciseByScope.set(key, []);
      exerciseByScope.get(key)!.push(item);
    }
    const examByScope = new Map<string, typeof exams>();
    for (const item of exams) {
      const key = `${item.className}|||${item.subject}`;
      if (!examByScope.has(key)) examByScope.set(key, []);
      examByScope.get(key)!.push(item);
    }
    const scorebookByScope = new Map<string, typeof scorebook>();
    for (const item of scorebook) {
      const key = `${item.className}|||${item.subject}`;
      if (!scorebookByScope.has(key)) scorebookByScope.set(key, []);
      scorebookByScope.get(key)!.push(item);
    }

    const progress = assignments.map((assignment) => {
      const key = `${assignment.className}|||${assignment.subject}`;
      const rosterCodes = rosterByClass.get(assignment.className) ?? new Set<string>();
      const exerciseRows = exerciseByScope.get(key) ?? [];
      const examRows = examByScope.get(key) ?? [];
      const scorebookRows = scorebookByScope.get(key) ?? [];
      const exerciseCodes = new Set(exerciseRows.filter((row) => rosterCodes.has(row.studentCode)).map((row) => row.studentCode));
      const examCodes = new Set(examRows.filter((row) => rosterCodes.has(row.studentCode)).map((row) => row.studentCode));
      for (const row of scorebookRows) {
        if (!rosterCodes.has(row.studentCode)) continue;
        if (row.classScore > 0) exerciseCodes.add(row.studentCode);
        if (row.examScore > 0) examCodes.add(row.studentCode);
      }
      const exerciseCompleted = exerciseCodes.size;
      const examCompleted = examCodes.size;
      const expectedEntries = rosterCodes.size * 2;
      const percentage = expectedEntries ? Math.round(((exerciseCompleted + examCompleted) / expectedEntries) * 100) : 0;
      const activity = [...exerciseRows, ...examRows, ...scorebookRows.filter((row) => row.classScore > 0 || row.examScore > 0)].map((row) => row.updatedAt).filter(Boolean).sort().at(-1) ?? null;
      return {
        teacherName: assignment.teacherName,
        className: assignment.className,
        subject: assignment.subject,
        studentCount: rosterCodes.size,
        exerciseCompleted,
        examCompleted,
        percentage,
        lastActivity: activity,
      };
    });

    return Response.json({ academicYear, term, progress });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Unable to load score-entry progress." }, { status: 500 });
  }
}
