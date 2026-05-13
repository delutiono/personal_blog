type EntryWithDate = { id: string; data: { date: string; tags?: string[] } };

export function sortGalleriesByDate<T extends EntryWithDate>(entries: T[]): T[] {
  return [...entries].sort((a, b) => b.data.date.localeCompare(a.data.date));
}

export function getGalleryYear(entry: { data: { date: string } }): string {
  return entry.data.date.slice(0, 4);
}

export function uniqueTags(entries: Array<{ data: { tags?: string[] } }>): string[] {
  return Array.from(new Set(entries.flatMap((entry) => entry.data.tags ?? []))).sort((a, b) =>
    a.localeCompare(b)
  );
}

