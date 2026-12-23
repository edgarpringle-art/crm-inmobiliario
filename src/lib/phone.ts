/** Number for wa.me: 8 digits = Panama mobile without prefix. Null when it can't be a full number. */
export function waPhone(p: string | null | undefined): string | null {
  const d = (p || "").replace(/\D/g, "").replace(/^00/, "");
  if (d.length === 8) return `507${d}`;
  return d.length >= 10 && d.length <= 15 ? d : null;
}
