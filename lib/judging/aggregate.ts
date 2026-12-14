// numberOfJudges = how many judges the competition expects. If some judges haven't
// scored an image (or skipped it), 'sum' is scaled up to the full panel so entries
// stay comparable. Average / drop-high-low are already independent of panel size.
export function aggregateScores(scores: number[], method: string, numberOfJudges = 1): number {
  const sum = scores.reduce((a, b) => a + b, 0)
  if (method === 'sum') {
    return numberOfJudges > scores.length ? (sum / scores.length) * numberOfJudges : sum
  }
  if (method === 'drop_extremes' && scores.length >= 3) {
    const sorted = [...scores].sort((a, b) => a - b)
    const trimmed = sorted.slice(1, -1)
    return trimmed.reduce((a, b) => a + b, 0) / trimmed.length
  }
  return sum / scores.length
}
