import { and, asc, eq } from "drizzle-orm";
import { ensureDatabase, getDb } from "../../../db";
import { appMeta, mockAssessments, studentRoster, subjectPasswords } from "../../../db/schema";

type MockRow = { studentCode: string; scores: number[] };

async function hashPassword(password: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(password));
  return Array.from(new Uint8Array(digest)).map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function authorised(db: Awaited<ReturnType<typeof getDb>>, className: string, subject: string, password?: string) {
  const [setting] = await db.select().from(appMeta).where(eq(appMeta.key, "subject_authentication")).limit(1);
  if (setting?.value !== "on") return true;
  const [access] = await db.select().from(subjectPasswords).where(and(eq(subjectPasswords.className, className), eq(subjectPasswords.subject, subject))).limit(1);
  return access ? Boolean(password && access.passwordHash === await hashPassword(password)) : password === "0000";
}

function cleanScores(value: unknown) {
  if (!Array.isArray(value) || value.length !== 4) return null;
  const scores = value.map(Number);
  return scores.every((score) => Number.isFinite(score) && score >= 0 && score <= 100) ? scores : null;
}

function cleanCompleted(value: unknown, scores: number[]) {
  if (Array.isArray(value) && value.length === 4 && value.every((item) => typeof item === "boolean")) {
    const flags = value as boolean[];
    return flags.some(Boolean) ? flags : scores.map((score) => score > 0);
  }
  return scores.map((score) => score > 0);
}

function validScope(className?: string, subject?: string, term?: string, academicYear?: string) {
  return Boolean(className?.startsWith("Basic 9 ") && subject?.trim() && term?.trim() && academicYear?.trim());
}

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const className = url.searchParams.get("className")?.trim();
    const subject = url.searchParams.get("subject")?.trim();
    const term = url.searchParams.get("term")?.trim();
    const academicYear = url.searchParams.get("academicYear")?.trim();
    if (!validScope(className, subject, term, academicYear)) return Response.json({ error: "Mock scores are available only for a valid Basic 9 assignment." }, { status: 400 });
    await ensureDatabase();
    const db = await getDb();
    const [roster, saved] = await Promise.all([
      db.select().from(studentRoster).where(eq(studentRoster.className, className!)).orderBy(asc(studentRoster.name)),
      db.select().from(mockAssessments).where(and(eq(mockAssessments.className, className!), eq(mockAssessments.subject, subject!), eq(mockAssessments.term, term!), eq(mockAssessments.academicYear, academicYear!))),
    ]);
    const byStudent = new Map(saved.map((row) => [row.studentCode, row]));
    return Response.json({ students: roster.map((student) => {
      const record = byStudent.get(student.studentCode);
      let scores = [0, 0, 0, 0];
      let completedMocks = [false, false, false, false];
      try { if (record) { scores = cleanScores(JSON.parse(record.scores)) ?? scores; completedMocks = cleanCompleted(JSON.parse(record.completedMocks), scores); } } catch { /* keep blank scores */ }
      return { studentCode: student.studentCode, name: student.name, scores, completedMocks };
    }) });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Unable to load mock scores." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const payload = await request.json() as { className?: string; subject?: string; term?: string; academicYear?: string; subjectPassword?: string; selectedMock?: number; rows?: MockRow[] };
    const className = payload.className?.trim();
    const subject = payload.subject?.trim();
    const term = payload.term?.trim();
    const academicYear = payload.academicYear?.trim();
    if (!validScope(className, subject, term, academicYear) || !payload.rows?.length || !Number.isInteger(payload.selectedMock) || payload.selectedMock! < 0 || payload.selectedMock! > 3) return Response.json({ error: "Complete the Basic 9 mock assessment details." }, { status: 400 });
    await ensureDatabase();
    const db = await getDb();
    if (!await authorised(db, className!, subject!, payload.subjectPassword)) return Response.json({ error: "Enter the correct subject password before saving mock scores." }, { status: 401 });
    const roster = await db.select().from(studentRoster).where(eq(studentRoster.className, className!));
    const studentCodes = new Set(roster.map((student) => student.studentCode));
    const existingRows = await db.select().from(mockAssessments).where(and(eq(mockAssessments.className, className!), eq(mockAssessments.subject, subject!), eq(mockAssessments.term, term!), eq(mockAssessments.academicYear, academicYear!)));
    const existingByStudent = new Map(existingRows.map((row) => [row.studentCode, row]));
    for (const row of payload.rows) {
      const scores = cleanScores(row.scores);
      if (!scores || !studentCodes.has(row.studentCode)) continue;
      const existing = existingByStudent.get(row.studentCode);
      let completedMocks = [false, false, false, false];
      try { if (existing) completedMocks = cleanCompleted(JSON.parse(existing.completedMocks), cleanScores(JSON.parse(existing.scores)) ?? scores); } catch { /* use blank completion flags */ }
      completedMocks[payload.selectedMock!] = true;
      await db.insert(mockAssessments).values({ studentCode: row.studentCode, className: className!, subject: subject!, term: term!, academicYear: academicYear!, scores: JSON.stringify(scores), completedMocks: JSON.stringify(completedMocks), updatedAt: new Date().toISOString() }).onConflictDoUpdate({
        target: [mockAssessments.studentCode, mockAssessments.className, mockAssessments.subject, mockAssessments.term, mockAssessments.academicYear],
        set: { scores: JSON.stringify(scores), completedMocks: JSON.stringify(completedMocks), updatedAt: new Date().toISOString() },
      });
    }
    return Response.json({ ok: true });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Unable to save mock scores." }, { status: 500 });
  }
}
