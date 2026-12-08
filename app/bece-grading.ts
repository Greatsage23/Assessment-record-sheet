export function earlierBeceGrade(score: number, _cohortScores?: number[]) {
  if (!Number.isFinite(score) || score < 0 || score > 100) return null;
  if (score >= 80) return 1;
  if (score >= 70) return 2;
  if (score >= 65) return 3;
  if (score >= 60) return 4;
  if (score >= 55) return 5;
  if (score >= 50) return 6;
  if (score >= 40) return 7;
  if (score >= 35) return 8;
  return 9;
}

export function gradeTone(grade: number | null) {
  if (grade === null) return "ungraded";
  if (grade <= 3) return "excellent";
  if (grade <= 6) return "average";
  return "support";
}
