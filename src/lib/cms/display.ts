export function formatCmsDate(value: string | null | undefined): string {
  return value ? value.slice(0, 10) : "未发布";
}

export function getCmsYear(value: string | null | undefined): string {
  return value ? value.slice(0, 4) : "未发布";
}
