"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { gradeTone, earlierBeceGrade } from "./bece-grading";

type Row = { studentCode: string; name: string; scores: number[]; completedMocks: boolean[] };

export default function MockScores({ academicYear, term, className, subject, accessPassword }: { academicYear: string; term: string; className: string; subject: string; accessPassword?: string }) {
  const [rows, setRows] = useState<Row[]>([]);
  const [selectedMock, setSelectedMock] = useState(0);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setMessage("");
    try {
      const query = new URLSearchParams({ className, subject, term, academicYear });
      const response = await fetch(`/api/mock-scores?${query}`);
      const data = await response.json() as { students?: Row[]; error?: string };
      if (!response.ok) throw new Error(data.error || "Unable to load mock scores.");
      setRows(data.students ?? []);
    } catch (error) { setMessage(error instanceof Error ? error.message : "Unable to load mock scores."); }
    finally { setLoading(false); }
  }, [academicYear, className, subject, term]);

  useEffect(() => { void load(); }, [load]);

  function update(studentCode: string, value: string) {
    const score = Math.min(100, Math.max(0, Number(value) || 0));
    setRows((current) => current.map((row) => row.studentCode === studentCode ? { ...row, scores: row.scores.map((item, index) => index === selectedMock ? score : item) } : row));
  }

  async function save() {
    setLoading(true); setMessage("");
    try {
      const response = await fetch("/api/mock-scores", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ className, subject, term, academicYear, subjectPassword: accessPassword, selectedMock, rows: rows.map(({ studentCode, scores }) => ({ studentCode, scores })) }) });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error || "Unable to save mock scores.");
      setRows((current) => current.map((row) => ({ ...row, completedMocks: row.completedMocks.map((saved, index) => index === selectedMock ? true : saved) })));
      setMessage(`Mock ${selectedMock + 1} scores saved successfully.`);
    } catch (error) { setMessage(error instanceof Error ? error.message : "Unable to save mock scores."); }
    finally { setLoading(false); }
  }

  const cohortScores = useMemo(() => rows.filter((row) => row.completedMocks[selectedMock] || row.scores[selectedMock] > 0).map((row) => row.scores[selectedMock]), [rows, selectedMock]);
  const classAverage = cohortScores.length ? Math.round(cohortScores.reduce((sum, score) => sum + score, 0) / cohortScores.length) : 0;
  const highest = cohortScores.length ? Math.max(...cohortScores) : 0;

  return <section className="exercise-workspace mock-workspace">
    <div className="exercise-hero mock-hero"><div><p>Basic 9 mock examinations</p><h2>Mock Examination Score Record</h2><span>Select one mock examination, enter each learner&apos;s score out of 100 and save before moving to another mock.</span></div><div className="period-chip"><b>{academicYear}</b><span>{term}</span></div></div>
    <section className="panel mock-selector"><label>Select mock examination<select value={selectedMock} onChange={(event) => { setSelectedMock(Number(event.target.value)); setMessage(""); }}><option value={0}>Mock 1</option><option value={1}>Mock 2</option><option value={2}>Mock 3</option><option value={3}>Mock 4</option></select></label><div><span>Current entry</span><strong>Mock {selectedMock + 1}</strong><small>{subject} · {className}</small></div></section>
    <div className="mock-summary compact"><article><strong>{rows.length}</strong><span>Basic 9 students</span></article><article><strong>{cohortScores.length ? `${classAverage}%` : "—"}</strong><span>Mock {selectedMock + 1} average</span></article><article><strong>{cohortScores.length ? `${highest}%` : "—"}</strong><span>Highest score</span></article></div>
    {message && <div className="review-message">{message}</div>}
    <section className="panel mock-score-sheet"><div className="panel-head"><div><h2>{subject} · {className} · Mock {selectedMock + 1}</h2><p>Grades use the earlier fixed BECE scale: 80–100 is Grade 1, 70–79 Grade 2, 65–69 Grade 3, 60–64 Grade 4, 55–59 Grade 5, 50–54 Grade 6, 40–49 Grade 7, 35–39 Grade 8 and below 35 Grade 9.</p></div><div className="exercise-actions"><button className="secondary" onClick={() => void load()} disabled={loading}>Refresh</button><button className="primary" onClick={() => void save()} disabled={loading || !rows.length}>{loading ? "Saving…" : `Save Mock ${selectedMock + 1}`}</button></div></div><div className="mock-table-wrap"><table><thead><tr><th>Index</th><th>Student</th><th>Mock {selectedMock + 1}<br/><small>/100</small></th><th>BECE grade</th><th>Standing</th></tr></thead><tbody>{loading && !rows.length ? <tr><td colSpan={5} className="empty">Loading Basic 9 students…</td></tr> : !rows.length ? <tr><td colSpan={5} className="empty">No students are available in this Basic 9 class.</td></tr> : rows.map((row) => { const score = row.scores[selectedMock]; const entered = row.completedMocks[selectedMock] || score > 0; const grade = entered ? earlierBeceGrade(score, cohortScores) : null; return <tr key={row.studentCode}><td>{row.studentCode}</td><td><strong>{row.name}</strong></td><td><input type="number" inputMode="decimal" min="0" max="100" step="0.5" value={score} onFocus={(event) => event.currentTarget.select()} onChange={(event) => update(row.studentCode, event.target.value)} aria-label={`${row.name} Mock ${selectedMock + 1} score out of 100`}/></td><td><span className={`mock-grade ${gradeTone(grade)}`}>{entered ? `Grade ${grade}` : "Not entered"}</span></td><td>{entered ? score >= classAverage ? "At/above class average" : "Below class average" : "Awaiting score"}</td></tr>; })}</tbody></table></div><div className="mock-mobile-list">{rows.map((row, studentIndex) => { const score = row.scores[selectedMock]; const entered = row.completedMocks[selectedMock] || score > 0; const grade = entered ? earlierBeceGrade(score, cohortScores) : null; return <article key={row.studentCode}><header><span>{studentIndex + 1}</span><div><strong>{row.name}</strong><small>Index: {row.studentCode}</small></div><b>{entered ? `Grade ${grade}` : "Not entered"}</b></header><div className="mock-single-mobile"><label>Mock {selectedMock + 1} score<small>/100</small><input type="number" inputMode="decimal" min="0" max="100" step="0.5" value={score} onFocus={(event) => event.currentTarget.select()} onChange={(event) => update(row.studentCode, event.target.value)}/></label><span className={`mock-grade ${gradeTone(grade)}`}>{entered ? `Provisional grade ${grade}` : "Awaiting score"}</span></div></article>; })}</div></section>
  </section>;
}
