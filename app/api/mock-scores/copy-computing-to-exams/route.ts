import { and, eq, like } from "drizzle-orm";
import { ensureDatabase, getDb } from "../../../../db";
import { examAssessments, mockAssessments } from "../../../../db/schema";

const HEADTEACHER_PASSWORD = process.env.HEADTEACHER_PASSWORD || "head";

function mockOneScore(value: string) {
  try {
    const parsed = JSON.parse(value);
    const score = Array.isArray(parsed) ? Number(parsed[0]) : 0;
    return Number.isFinite(score) ? Math.min(100, Math.max(0, score)) : 0;
  } catch {
    return 0;
  }
}

export async function POST(request: Request) {
  try {
    if (request.headers.get("x-headteacher-password") !== HEADTEACHER_PASSWORD) return Response.json({ error: "Incorrect headteacher password." }, { status: 401 });
    const body = await request.json() as { academicYear?: string; term?: string };
    const academicYear = body.academicYear?.trim();
    const term = body.term?.trim();
    if (!academicYear || !term) return Response.json({ error: "Academic year and term are required." }, { status: 400 });

    await ensureDatabase();
    const db = await getDb();
    const mockRows = await db.select().from(mockAssessments).where(and(
      like(mockAssessments.className, "Basic 9 %"),
      eq(mockAssessments.subject, "Computing"),
      eq(mockAssessments.academicYear, academicYear),
      eq(mockAssessments.term, term),
    ));

    let copied = 0;
    let preserved = 0;
    let skippedEmptyMock = 0;
    for (const mock of mockRows) {
      const mockScore = mockOneScore(mock.scores);
      if (mockScore <= 0) {
        skippedEmptyMock += 1;
        continue;
      }
      const [existingExam] = await db.select().from(examAssessments).where(and(
        eq(examAssessments.studentCode, mock.studentCode),
        eq(examAssessments.className, mock.className),
        eq(examAssessments.subject, "Computing"),
        eq(examAssessments.term, term),
        eq(examAssessments.academicYear, academicYear),
      )).limit(1);
      if (existingExam && existingExam.rawScore > 0) {
        preserved += 1;
        continue;
      }
      const updatedAt = new Date().toISOString();
      await db.insert(examAssessments).values({
        studentCode: mock.studentCode,
        className: mock.className,
        subject: "Computing",
        term,
        academicYear,
        rawScore: mockScore,
        updatedAt,
      }).onConflictDoUpdate({
        target: [examAssessments.studentCode, examAssessments.className, examAssessments.subject, examAssessments.term, examAssessments.academicYear],
        set: { rawScore: mockScore, updatedAt },
      });
      copied += 1;
    }

    return Response.json({
      ok: true,
      copied,
      preserved,
      skippedEmptyMock,
      message: `${copied} Mock 1 Computing score${copied === 1 ? " was" : "s were"} copied to empty examination entries. ${preserved} existing non-zero examination score${preserved === 1 ? " was" : "s were"} preserved.`,
    });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Unable to copy Mock 1 Computing scores to the examination." }, { status: 500 });
  }
}
