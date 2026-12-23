export const buildSelectableYears = (
  discoveredYears: Iterable<number>,
  pastYearsCount = 5
): number[] => {
  const currentYear = new Date().getUTCFullYear();
  const yearSet = new Set<number>([currentYear, currentYear + 1]);

  for (let i = 1; i <= pastYearsCount; i += 1) {
    yearSet.add(currentYear - i);
  }

  for (const year of discoveredYears) {
    if (Number.isFinite(year) && year >= 2000 && year <= 2100) {
      yearSet.add(year);
    }
  }

  return Array.from(yearSet).sort((a, b) => b - a);
};
