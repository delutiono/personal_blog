export function sortByDateDesc<T extends { data: { date: string } }>(entries: T[]): T[] {
  return [...entries].sort((a, b) => b.data.date.localeCompare(a.data.date));
}

export function groupByYear<T extends { data: { date: string } }>(entries: T[]): Map<string, T[]> {
  const grouped = new Map<string, T[]>();
  for (const entry of entries) {
    const year = entry.data.date.slice(0, 4);
    grouped.set(year, [...(grouped.get(year) ?? []), entry]);
  }
  return grouped;
}

