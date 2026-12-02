/** 本地时区的 YYYY-MM-DD，避免 toISOString 在东八区凌晨回退一天。 */
export function todayISODate(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
