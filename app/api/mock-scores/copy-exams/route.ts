import { and, eq, like } from "drizzle-orm";
import { ensureDatabase, getDb } from "../../../../db";
import { examAssessments, mockAssessments } from "../../../../db/schema";

const HEADTEACHER_PASSWORD = process.env.HEADTEACHER_PASSWORD || "head";

function fourScores(value: string | undefined) {
  try {
    const parsed = JSON.parse(value ?? "");
    if (Array.isArray(parsed) && parsed.length === 4) return parsed.map((score) => Math.min(100, Math.max(0, Number(score) || 0)));
  } catch { /* use defaults */ }
  return [0, 0, 0, 0];
}

function fourFlags(value: string | undefined) {
  try {
    const parsed = JSON.parse(value ?? "");
    if (Array.isArray(parsed) && parsed.length === 4) return parsed.map(Boolean);
  } catch { /* use defaults */ }
  return [false, false, false, false];
}

export async function POST(request: Request) {
  try {
    if (request.headers.get("x-headteacher-password") !== HEADTEACHER_PASSWORD) return Response.json({ error: "Incorrect headteacher password." }, { status: 401 });
    await ensureDatabase();
    const db = await getDb();
    const examinations = await db.select().from(examAssessments).where(like(examAssessments.className, "Basic 9 %"));
    let copied = 0;
    let preserved = 0;
    let skippedEmpty = 0;
    for (const exam of examinations) {
      const [existing] = await db.select().from(mockAssessments).where(and(
        eq(mockAssessments.studentCode, exam.studentCode),
        eq(mockAssessments.className, exam.className),
        eq(mockAssessments.subject, exam.subject),
        eq(mockAssessments.term, exam.term),
        eq(mockAssessments.academicYear, exam.academicYear),
      )).limit(1);
      const scores = fourScores(existing?.scores);
      const completedMocks = fourFlags(existing?.completedMocks);
      if (existing && scores[0] > 0) {
        preserved += 1;
        continue;
      }
      if (exam.rawScore <= 0) {
        skippedEmpty += 1;
        continue;
      }
      scores[0] = exam.rawScore;
      completedMocks[0] = true;
      await db.insert(mockAssessments).values({
        studentCode: exam.studentCode,
        className: exam.className,
        subject: exam.subject,
        term: exam.term,
        academicYear: exam.academicYear,
        scores: JSON.stringify(scores),
        completedMocks: JSON.stringify(completedMocks),
        updatedAt: new Date().toISOString(),
      }).onConflictDoUpdate({
        target: [mockAssessments.studentCode, mockAssessments.className, mockAssessments.subject, mockAssessments.term, mockAssessments.academicYear],
        set: { scores: JSON.stringify(scores), completedMocks: JSON.stringify(completedMocks), updatedAt: new Date().toISOString() },
      });
      copied += 1;
    }
    return Response.json({ ok: true, copied, preserved, skippedEmpty, message: `${copied} Basic 9 examination score${copied === 1 ? "" : "s"} copied to empty or zero Mock 1 entries. ${preserved} existing non-zero Mock 1 result${preserved === 1 ? " was" : "s were"} preserved. ${skippedEmpty} examination row${skippedEmpty === 1 ? " has" : "s have"} no score yet.` });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Unable to copy Basic 9 examination scores." }, { status: 500 });
  }
}
