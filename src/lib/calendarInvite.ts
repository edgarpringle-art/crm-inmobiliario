import nodemailer from "nodemailer";
import { query } from "@/lib/db";

// Calendar invitations (.ics by email) for tasks/visits assigned to other agents.
// Sent from Gmail with an app password: env GMAIL_USER + GMAIL_APP_PASSWORD.
// If those env vars are missing, nothing is sent (silently skipped).

export interface InviteEvent {
  uid: string;              // stable per task/visit so updates replace the same event
  title: string;
  description?: string | null;
  location?: string | null;
  date: string;             // YYYY-MM-DD (Panamá)
  time?: string | null;     // HH:MM (Panamá) — empty = all-day
  link: string;             // URL to the item in the CRM
}

const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
const utc = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

// RFC 5545: lines over 75 octets are folded with CRLF + space.
function fold(line: string): string {
  const out: string[] = [];
  let cur = "";
  for (const ch of line) {
    if (Buffer.byteLength(cur + ch) > 73) { out.push(cur); cur = " " + ch; } else cur += ch;
  }
  out.push(cur);
  return out.join("\r\n");
}

export function buildIcs(ev: InviteEvent, method: "REQUEST" | "CANCEL", organizer: string, attendees: string[]): string {
  let when: string[];
  if (ev.time) {
    const start = new Date(`${ev.date}T${ev.time}:00-05:00`);
    const end = new Date(start.getTime() + 60 * 60 * 1000);
    when = [`DTSTART:${utc(start)}`, `DTEND:${utc(end)}`];
  } else {
    const [y, m, d] = ev.date.split("-").map(Number);
    const next = new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10).replace(/-/g, "");
    when = [`DTSTART;VALUE=DATE:${ev.date.replace(/-/g, "")}`, `DTEND;VALUE=DATE:${next}`];
  }
  const desc = [ev.description || "", `Ver en el CRM: ${ev.link}`].filter(Boolean).join("\n\n");
  const lines = [
    "BEGIN:VCALENDAR",
    "PRODID:-//PanamaInmo//CRM//ES",
    "VERSION:2.0",
    "CALSCALE:GREGORIAN",
    `METHOD:${method}`,
    "BEGIN:VEVENT",
    `UID:${ev.uid}`,
    // Must increase on every update so calendars replace the previous version.
    `SEQUENCE:${Math.floor(Date.now() / 1000) - 1_760_000_000}`,
    `DTSTAMP:${utc(new Date())}`,
    ...when,
    `SUMMARY:${esc(ev.title)}`,
    `DESCRIPTION:${esc(desc)}`,
    ev.location ? `LOCATION:${esc(ev.location)}` : "",
    `URL:${ev.link}`,
    `ORGANIZER;CN=PanamaInmo CRM:mailto:${organizer}`,
    ...attendees.map((a) => `ATTENDEE;ROLE=REQ-PARTICIPANT;PARTSTAT=NEEDS-ACTION;RSVP=TRUE:mailto:${a}`),
    `STATUS:${method === "CANCEL" ? "CANCELLED" : "CONFIRMED"}`,
    ...(method === "REQUEST" && ev.time
      ? ["BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:Recordatorio", "TRIGGER:-PT30M", "END:VALARM"] : []),
    "END:VEVENT",
    "END:VCALENDAR",
  ].filter(Boolean);
  return lines.map(fold).join("\r\n") + "\r\n";
}

/** Emails of the given agent codes, excluding the agent who made the change. */
export async function agentEmails(codes: (string | null | undefined)[], exclude?: string): Promise<string[]> {
  const wanted = codes.filter(Boolean).map((c) => String(c).trim().toLowerCase())
    .filter((c) => c && c !== (exclude || "").toLowerCase());
  if (!wanted.length) return [];
  const rows = await query<{ email: string | null }>(
    `SELECT email FROM Agent WHERE lower(code) IN (${wanted.map(() => "?").join(",")}) AND active = 1`,
    wanted
  ).catch(() => []);
  return [...new Set(rows.map((r) => (r.email || "").trim().toLowerCase()).filter((e) => e.includes("@")))];
}

/** Sends (or cancels) the invitation. Returns how many people it was sent to; never throws. */
export async function sendCalendarInvite(
  ev: InviteEvent, to: string[], method: "REQUEST" | "CANCEL" = "REQUEST", intro?: string
): Promise<number> {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;
  if (!user || !pass || !to.length || !ev.date) return 0;
  try {
    const transport = nodemailer.createTransport({ service: "gmail", auth: { user, pass: pass.replace(/\s/g, "") } });
    const ics = buildIcs(ev, method, user, to);
    const cancel = method === "CANCEL";
    const fecha = ev.date.split("-").reverse().join("/") + (ev.time ? ` ${ev.time}` : "");
    const text = [
      intro || (cancel ? "Se canceló este evento en el CRM:" : "Tienes un evento asignado en el CRM:"),
      "",
      ev.title,
      `Fecha: ${fecha}`,
      ev.location ? `Lugar: ${ev.location}` : "",
      ev.description || "",
      "",
      `Ver en el CRM: ${ev.link}`,
    ].filter((l, i, a) => l !== "" || a[i - 1] !== "").join("\n");
    await transport.sendMail({
      from: { name: "PanamaInmo CRM", address: user },
      to,
      subject: `${cancel ? "Cancelado: " : ""}${ev.title} — ${fecha}`,
      text,
      icalEvent: { method: method.toLowerCase(), filename: "invitacion.ics", content: ics },
    });
    return to.length;
  } catch (e) {
    console.error("calendar invite failed:", e);
    return 0;
  }
}

/** Absolute base URL of the CRM for links in emails. */
export function crmOrigin(requestUrl: string): string {
  return (process.env.CRM_URL || new URL(requestUrl).origin).replace(/\/$/, "");
}
