import { NextRequest, NextResponse } from "next/server";
import { query, update, remove } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { crmOrigin } from "@/lib/calendarInvite";
import { syncInvites } from "@/lib/taskInvites";

type Row = Record<string, unknown>;

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await request.json();
    const before = (await query<Row>("SELECT * FROM Task WHERE id = ?", [id]))[0] || null;
    await update("Task", id, body);
    const rows = await query<Row>("SELECT * FROM Task WHERE id = ?", [id]);
    const me = await getCurrentUser();
    const invited = await syncInvites("task", before, rows[0], me?.username, crmOrigin(request.url));
    return NextResponse.json({ ...rows[0], invited });
  } catch (error) {
    console.error("Error updating task:", error);
    return NextResponse.json({ error: "Error al actualizar la tarea" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const before = (await query<Row>("SELECT * FROM Task WHERE id = ?", [id]))[0] || null;
    await remove("Task", id);
    const me = await getCurrentUser();
    await syncInvites("task", before, null, me?.username, crmOrigin(request.url));
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting task:", error);
    return NextResponse.json({ error: "Error al eliminar la tarea" }, { status: 500 });
  }
}
