import { NextRequest, NextResponse } from "next/server";
import { query, remove, update } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { ensureVisitaTable } from "@/lib/visitas";
import { crmOrigin } from "@/lib/calendarInvite";
import { syncInvites } from "@/lib/taskInvites";

type Row = Record<string, unknown>;
const getVisit = async (id: string) => (await query<Row>("SELECT * FROM Visita WHERE id = ?", [id]))[0] || null;

const FIELDS = ["clientId", "propertyId", "propertyLabel", "address", "date", "time", "agent", "status", "notes", "feedback", "reminderSentAt"];

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const me = await getCurrentUser();
  if (!me) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  await ensureVisitaTable();
  const { id } = await params;
  const b = await request.json().catch(() => ({}));
  const data = Object.fromEntries(Object.entries(b).filter(([k]) => FIELDS.includes(k)));
  if (!Object.keys(data).length) return NextResponse.json({ error: "Sin cambios" }, { status: 400 });
  const before = await getVisit(id);
  await update("Visita", id, data);
  const invited = await syncInvites("visita", before, await getVisit(id), me.username, crmOrigin(request.url));
  return NextResponse.json({ ok: true, invited });
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const me = await getCurrentUser();
  if (!me) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  await ensureVisitaTable();
  const { id } = await params;
  const before = await getVisit(id);
  await remove("Visita", id);
  await syncInvites("visita", before, null, me.username, crmOrigin(request.url));
  return NextResponse.json({ ok: true });
}
