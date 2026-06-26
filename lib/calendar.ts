import type { KenyaEvent } from "./types";

const pad = (n: number) => String(n).padStart(2, "0");

/** UTC basic format, e.g. 20260815T180000Z */
function toUtcStamp(d: Date): string {
  return (
    `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}` +
    `T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}00Z`
  );
}

function endOf(e: KenyaEvent): Date {
  if (e.endDate) {
    const d = new Date(e.endDate);
    if (!isNaN(d.getTime())) return d;
  }
  const start = new Date(e.date);
  return new Date(start.getTime() + 3 * 3600 * 1000); // default 3h
}

/** One-click "Add to Google Calendar" link (prefilled event). */
export function googleCalUrl(e: KenyaEvent): string {
  const start = new Date(e.date);
  const dates = `${toUtcStamp(start)}/${toUtcStamp(endOf(e))}`;
  const details = [e.description, e.ticketUrl ? `Tickets: ${e.ticketUrl}` : ""]
    .filter(Boolean)
    .join("\n\n");
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: e.title,
    dates,
    details,
    location: `${e.venue}, ${e.city}`,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function esc(s: string): string {
  return (s || "")
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

/** Build an .ics document (with a 1-day reminder) for any calendar app. */
export function buildICS(events: KenyaEvent[]): string {
  const stamp = toUtcStamp(new Date());
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Sherehe//Kenya Events//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "X-WR-CALNAME:Sherehe",
  ];
  for (const e of events) {
    const start = new Date(e.date);
    if (isNaN(start.getTime())) continue;
    lines.push(
      "BEGIN:VEVENT",
      `UID:${e.id}@sherehe.ke`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${toUtcStamp(start)}`,
      `DTEND:${toUtcStamp(endOf(e))}`,
      `SUMMARY:${esc(e.title)}`,
      `LOCATION:${esc(`${e.venue}, ${e.city}`)}`,
      `DESCRIPTION:${esc(
        `${e.description || ""}${e.ticketUrl ? `\nTickets: ${e.ticketUrl}` : ""}`
      )}`,
      "BEGIN:VALARM",
      "TRIGGER:-P1D",
      "ACTION:DISPLAY",
      `DESCRIPTION:${esc(e.title)}`,
      "END:VALARM",
      "END:VEVENT"
    );
  }
  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

export function downloadICS(events: KenyaEvent[], filename = "sherehe-calendar.ics") {
  const blob = new Blob([buildICS(events)], {
    type: "text/calendar;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
