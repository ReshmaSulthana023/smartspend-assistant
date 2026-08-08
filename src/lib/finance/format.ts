/** Indian-format currency helpers used across the app. */
export function formatINR(value: number, opts: { compact?: boolean } = {}) {
  const rounded = Math.round(value);
  if (opts.compact && Math.abs(rounded) >= 1000) {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      notation: "compact",
      maximumFractionDigits: 1,
    }).format(rounded);
  }
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(rounded);
}

export function percent(value: number, total: number) {
  if (total <= 0) return 0;
  return Math.min(999, Math.round((value / total) * 100));
}

export function formatDate(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}
