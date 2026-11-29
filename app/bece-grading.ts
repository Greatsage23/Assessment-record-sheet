export function provisionalStanineGrade(score: number, cohortScores: number[]) {
  const valid = cohortScores.filter((value) => Number.isFinite(value));
  if (!valid.length) return null;
  const proportionAbove = valid.filter((value) => value > score).length / valid.length;
  if (proportionAbove < 0.04) return 1;
  if (proportionAbove < 0.11) return 2;
  if (proportionAbove < 0.23) return 3;
  if (proportionAbove < 0.40) return 4;
  if (proportionAbove < 0.60) return 5;
  if (proportionAbove < 0.77) return 6;
  if (proportionAbove < 0.89) return 7;
  if (proportionAbove < 0.96) return 8;
  return 9;
}

export function gradeTone(grade: number | null) {
  if (grade === null) return "ungraded";
  if (grade <= 3) return "excellent";
  if (grade <= 6) return "average";
  return "support";
}
