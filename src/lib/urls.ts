export function withBase(path: string, base = import.meta.env.BASE_URL): string {
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  const normalizedPath = path.replaceAll("\\", "/").replace(/^\/+/, "");
  const normalizedBase = base === "/" ? "" : base.replace(/\/+$/, "");
  return `${normalizedBase}/${normalizedPath}`;
}
