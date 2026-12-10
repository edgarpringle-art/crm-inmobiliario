import { query } from "@/lib/db";
import { agentEmails, sendCalendarInvite, type InviteEvent } from "@/lib/calendarInvite";

// Calendar invitations for Task and Visita rows: sent to the assigned agents
// (except whoever made the change), updated when date/time/assignment change,
// cancelled when the item is deleted or unassigned.

type Row = Record<string, unknown>;
const s = (v: unknown) => (v == null ? "" : String(v));
const codes = (v: unknown) => s(v).split(",").map((c) => c.trim().toLowerCase()).filter(Boolean);

async function clientName(clientId: unknown): Promise<string> {
  if (!clientId) return "";
  const r = await query<{ firstName: string; lastName: string | null; phone: string | null }>(
    "SELECT firstName, lastName, phone FROM Client WHERE id = ?", [clientId]
  ).catch(() => []);
  return r[0] ? `${r[0].firstName} ${r[0].lastName || ""}`.trim() + (r[0].phone ? ` (${r[0].phone})` : "") : "";
}

const PRIORITY: Record<string, string> = { ALTA: "Alta", MEDIA: "Media", BAJA: "Baja" };

async function taskEvent(t: Row, origin: string): Promise<InviteEvent> {
  const cli = await clientName(t.clientId);
  return {
    uid: `task-${t.id}@panamainmo.com`,
    title: `Tarea: ${s(t.title)}`,
    description: [s(t.description), cli && `Cliente: ${cli}`, t.priority && `Prioridad: ${PRIORITY[s(t.priority)] || s(t.priority)}`]
      .filter(Boolean).join("\n"),
    date: s(t.dueDate),
    time: s(t.dueTime) || null,
    link: `${origin}/tareas?id=${t.id}`,
  };
}

async function visitEvent(v: Row, origin: string): Promise<InviteEvent> {
  const cli = await clientName(v.clientId);
  return {
    uid: `visita-${v.id}@panamainmo.com`,
    title: `Visita: ${s(v.propertyLabel) || "propiedad"}${cli ? ` con ${cli.replace(/ \(.*\)$/, "")}` : ""}`,
    description: [cli && `Cliente: ${cli}`, s(v.notes)].filter(Boolean).join("\n"),
    location: s(v.address) || s(v.propertyLabel) || null,
    date: s(v.date),
    time: s(v.time) || null,
    link: `${origin}/visitas?id=${v.id}`,
  };
}

/**
 * Sends the right invitations after a create/update/delete.
 * before = row before the change (null on create), after = row after (null on delete).
 * Returns how many agents received an invitation (not cancellations).
 */
export async function syncInvites(
  kind: "task" | "visita", before: Row | null, after: Row | null, me: string | undefined, origin: string
): Promise<number> {
  try {
    const isTask = kind === "task";
    const agentsOf = (r: Row | null) => (r ? codes(isTask ? r.assignedAgent : r.agent) : []);
    const dateOf = (r: Row | null) => (r ? s(isTask ? r.dueDate : r.date) : "");
    // Completing a task / marking a visit as done leaves the calendar alone.
    const done = (r: Row | null) => !!r && (isTask ? !!Number(r.completed) : s(r.status) === "REALIZADA");
    if (done(after) || (done(before) && !after)) return 0;
    const active = (r: Row | null) =>
      !!r && !!dateOf(r) && !done(r) && (isTask || s(r.status) !== "CANCELADA");
    const build = (r: Row) => (isTask ? taskEvent(r, origin) : visitEvent(r, origin));
    const fields = isTask
      ? ["title", "description", "dueDate", "dueTime", "clientId"]
      : ["propertyLabel", "address", "date", "time", "clientId", "notes"];

    const prev = active(before) ? agentsOf(before) : [];
    const next = active(after) ? agentsOf(after) : [];
    const changed = !before || fields.some((f) => s(before[f]) !== s(after?.[f]));

    // Cancel for agents who no longer have it (unassigned, deleted, completed/cancelled, no date).
    const removed = prev.filter((c) => !next.includes(c));
    if (removed.length && before) {
      await sendCalendarInvite(await build(before), await agentEmails(removed, me), "CANCEL");
    }

    // New invitation (or update) for current agents.
    const targets = changed ? next : next.filter((c) => !prev.includes(c));
    if (!targets.length || !after) return 0;
    const intro = before && prev.length && changed ? "Se actualizó este evento en el CRM:" : undefined;
    return await sendCalendarInvite(await build(after), await agentEmails(targets, me), "REQUEST", intro);
  } catch (e) {
    console.error("syncInvites failed:", e);
    return 0;
  }
}
