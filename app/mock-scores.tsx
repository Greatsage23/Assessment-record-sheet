"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

type Row = { studentCode: string; name: string; scores: number[] };

function average(scores: number[]) {
  return Math.round((scores.reduce((sum, score) => sum + score, 0) / 4) * 10) / 10;
}

export default function MockScores({ academicYear, term, className, subject, accessPassword }: { academicYear: string; term: string; className: string; subject: string; accessPassword?: string }) {
  const [rows, setRows] = useState<Row[]>([]);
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

  function update(studentCode: string, mockIndex: number, value: string) {
    const score = Math.min(100, Math.max(0, Number(value) || 0));
    setRows((current) => current.map((row) => row.studentCode === studentCode ? { ...row, scores: row.scores.map((item, index) => index === mockIndex ? score : item) } : row));
  }

  async function save() {
    setLoading(true); setMessage("");
    try {
      const response = await fetch("/api/mock-scores", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ className, subject, term, academicYear, subjectPassword: accessPassword, rows: rows.map(({ studentCode, scores }) => ({ studentCode, scores })) }) });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error || "Unable to save mock scores.");
      setMessage("All four Basic 9 mock scores have been saved successfully.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Unable to save mock scores."); }
    finally { setLoading(false); }
  }

  const classAverages = useMemo(() => [0, 1, 2, 3].map((index) => rows.length ? Math.round(rows.reduce((sum, row) => sum + row.scores[index], 0) / rows.length) : 0), [rows]);
  const overallAverage = rows.length ? Math.round(rows.reduce((sum, row) => sum + average(row.scores), 0) / rows.length) : 0;

  return <section className="exercise-workspace mock-workspace">
    <div className="exercise-hero mock-hero"><div><p>Basic 9 mock examinations</p><h2>Four-Mock Score Record</h2><span>Enter each learner&apos;s Mock 1, Mock 2, Mock 3 and Mock 4 score out of 100. The average updates automatically.</span></div><div className="period-chip"><b>{academicYear}</b><span>{term}</span></div></div>
    <div className="mock-summary"><article><strong>{rows.length}</strong><span>Basic 9 students</span></article>{classAverages.map((score, index) => <article key={index}><strong>{score}%</strong><span>Mock {index + 1} average</span></article>)}<article><strong>{overallAverage}%</strong><span>Overall average</span></article></div>
    {message && <div className="review-message">{message}</div>}
    <section className="panel mock-score-sheet"><div className="panel-head"><div><h2>{subject} · {className}</h2><p>Every mock is marked over 100. Tap a field to enter or replace a score.</p></div><div className="exercise-actions"><button className="secondary" onClick={() => void load()} disabled={loading}>Refresh</button><button className="primary" onClick={() => void save()} disabled={loading || !rows.length}>{loading ? "Saving…" : "Save four mock scores"}</button></div></div><div className="mock-table-wrap"><table><thead><tr><th>Index</th><th>Student</th><th>Mock 1<br/><small>/100</small></th><th>Mock 2<br/><small>/100</small></th><th>Mock 3<br/><small>/100</small></th><th>Mock 4<br/><small>/100</small></th><th>Average</th><th>Status</th></tr></thead><tbody>{loading && !rows.length ? <tr><td colSpan={8} className="empty">Loading Basic 9 students…</td></tr> : !rows.length ? <tr><td colSpan={8} className="empty">No students are available in this Basic 9 class.</td></tr> : rows.map((row) => { const learnerAverage = average(row.scores); return <tr key={row.studentCode}><td>{row.studentCode}</td><td><strong>{row.name}</strong></td>{row.scores.map((score, index) => <td key={index}><input type="number" inputMode="decimal" min="0" max="100" step="0.5" value={score} onFocus={(event) => event.currentTarget.select()} onChange={(event) => update(row.studentCode, index, event.target.value)} aria-label={`${row.name} Mock ${index + 1} score out of 100`}/></td>)}<td><b>{learnerAverage}%</b></td><td><span className={learnerAverage >= 50 ? "status passed" : "status support"}><i/>{learnerAverage >= 50 ? "Passed" : "Below 50%"}</span></td></tr>; })}</tbody></table></div><div className="mock-mobile-list">{rows.map((row, studentIndex) => { const learnerAverage = average(row.scores); return <article key={row.studentCode}><header><span>{studentIndex + 1}</span><div><strong>{row.name}</strong><small>Index: {row.studentCode}</small></div><b>{learnerAverage}%</b></header><div className="mock-mobile-inputs">{row.scores.map((score, index) => <label key={index}>Mock {index + 1}<small>/100</small><input type="number" inputMode="decimal" min="0" max="100" step="0.5" value={score} onFocus={(event) => event.currentTarget.select()} onChange={(event) => update(row.studentCode, index, event.target.value)}/></label>)}</div></article>; })}</div></section>
  </section>;
}
