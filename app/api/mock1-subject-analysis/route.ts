import { and, asc, eq, like } from "drizzle-orm";
import { ensureDatabase, getDb } from "../../../db";
import { mockAssessments, studentRoster } from "../../../db/schema";
import { provisionalStanineGrade } from "../../bece-grading";

const HEADTEACHER_PASSWORD = process.env.HEADTEACHER_PASSWORD || "head";
const SUBJECTS = ["English Language", "Mathematics", "Science", "Social Studies", "Computing", "Religious and Moral Education", "Creative Arts and Design", "Career Technology", "Ghanaian Language", "French"];

function average(values: number[]) {
  return values.length ? Math.round((values.reduce((sum, value) => sum + value, 0) / values.length) * 10) / 10 : null;
}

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
      db.select().from(studentRoster).where(like(studentRoster.className, "Basic 9 %")).orderBy(asc(studentRoster.name)),
      db.select().from(mockAssessments).where(and(like(mockAssessments.className, "Basic 9 %"), eq(mockAssessments.academicYear, academicYear), eq(mockAssessments.term, term))),
    ]);
    const students = new Map(roster.map((student) => [`${student.className}|||${student.studentCode}`, student]));

    const analysis = SUBJECTS.map((subject) => {
      const results: Array<{ studentCode: string; name: string; className: string; score: number }> = [];
      for (const record of saved.filter((item) => item.subject === subject)) {
        const student = students.get(`${record.className}|||${record.studentCode}`);
        if (!student) continue;
        try {
          const scores = JSON.parse(record.scores);
          const completed = JSON.parse(record.completedMocks);
          const score = Number(scores?.[0]);
          const entered = Array.isArray(completed) && completed.length === 4 ? completed[0] === true || score > 0 : score > 0;
          if (entered && Number.isFinite(score) && score >= 0 && score <= 100) results.push({ studentCode: student.studentCode, name: student.name, className: student.className, score });
        } catch { /* ignore malformed historical rows */ }
      }
      results.sort((first, second) => second.score - first.score || first.name.localeCompare(second.name));
      const scores = results.map((result) => result.score);
      const graded = results.map((result) => ({ ...result, grade: provisionalStanineGrade(result.score, scores) }));
      const subjectAverage = average(scores);
      const individualStudents = graded.map((result, index) => {
        const differenceFromAverage = subjectAverage === null ? 0 : Math.round((result.score - subjectAverage) * 10) / 10;
        const standing = result.grade !== null && result.grade <= 3 ? "Excellent" : result.grade !== null && result.grade <= 6 ? "Satisfactory" : "Needs support";
        return {
          ...result,
          position: results.findIndex((student) => student.score === result.score) + 1 || index + 1,
          differenceFromAverage,
          standing,
        };
      });
      const redScores = results.filter((result) => result.className.endsWith("Red")).map((result) => result.score);
      const blueScores = results.filter((result) => result.className.endsWith("Blue")).map((result) => result.score);
      const gradeDistribution = Array.from({ length: 9 }, (_, index) => graded.filter((result) => result.grade === index + 1).length);
      return {
        subject,
        expected: roster.length,
        entered: results.length,
        completionPercentage: roster.length ? Math.round((results.length / roster.length) * 100) : 0,
        average: subjectAverage,
        highest: scores.length ? Math.max(...scores) : null,
        lowest: scores.length ? Math.min(...scores) : null,
        redAverage: average(redScores),
        blueAverage: average(blueScores),
        bestStudent: graded[0] ?? null,
        gradeDistribution,
        students: individualStudents,
      };
    });
    return Response.json({
      academicYear,
      term,
      studentCount: roster.length,
      roster: roster.map((student) => ({ studentCode: student.studentCode, name: student.name, className: student.className })),
      analysis,
    });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Unable to analyse Mock 1 by subject." }, { status: 500 });
  }
}
