import { site } from "../data/site";
import { withBase } from "./urls";

export function normalizePath(path: string): string {
  return path.replaceAll("\\", "/").replace(/^\/+/, "");
}

export function getProcessedUrl(path: string): string {
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  return withBase(path);
}

export function getDownloadUrl(originalPath: string): string {
  if (originalPath.startsWith("http://") || originalPath.startsWith("https://")) return originalPath;
  const normalized = normalizePath(originalPath);
  const publicPath = normalized.startsWith("public/")
    ? normalized.replace(/^public/, "")
    : `/${normalized}`;
  return site.mediaBaseUrl ? `${site.mediaBaseUrl}${publicPath}` : withBase(publicPath);
}

export function isOriginalPath(path: string): boolean {
  return normalizePath(path).startsWith("media/originals/");
}
