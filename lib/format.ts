export function formatPrice(
  from?: number,
  to?: number,
  currency = "KES"
): string {
  if (from === undefined && to === undefined) return "Price TBA";
  if (from === 0 && (to === undefined || to === 0)) return "Free entry";
  const fmt = (n: number) =>
    `${currency} ${n.toLocaleString("en-KE", { maximumFractionDigits: 0 })}`;
  if (from !== undefined && to !== undefined && to > from) {
    return `${fmt(from)} – ${fmt(to)}`;
  }
  return `From ${fmt(from ?? to ?? 0)}`;
}

export function formatDate(iso: string): { day: string; month: string; full: string; time: string } {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return { day: "--", month: "", full: "Date TBA", time: "" };
  const day = d.toLocaleDateString("en-KE", { day: "2-digit" });
  const month = d.toLocaleDateString("en-KE", { month: "short" }).toUpperCase();
  const full = d.toLocaleDateString("en-KE", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const time = d.toLocaleTimeString("en-KE", { hour: "2-digit", minute: "2-digit" });
  return { day, month, full, time };
}

export function relativeFromNow(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso).getTime();
  if (isNaN(d)) return "";
  const diff = d - Date.now();
  const days = Math.round(diff / 86400000);
  if (days < 0) return "past";
  if (days === 0) return "today";
  if (days === 1) return "tomorrow";
  if (days < 7) return `in ${days} days`;
  if (days < 30) return `in ${Math.round(days / 7)} weeks`;
  return `in ${Math.round(days / 30)} months`;
}
