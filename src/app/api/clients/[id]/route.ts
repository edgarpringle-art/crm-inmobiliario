import { NextRequest, NextResponse } from "next/server";
import { query, queryOne, update, remove, ensureColumn } from "@/lib/db";
import { syncBusquedaFromClient } from "@/lib/syncBusqueda";
import { ensurePublicSearchColumns } from "@/lib/publicSearches";

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    await ensurePublicSearchColumns();
    const client = await queryOne("SELECT * FROM Client WHERE id = ?", [id]);
    if (!client) return NextResponse.json({ error: "Cliente no encontrado" }, { status: 404 });

    const ownedProperties = await query("SELECT * FROM Property WHERE ownerId = ?", [id]);
    const deals = await query(`
      SELECT d.*, p.id as propertyId2, p.title as propertyTitle
      FROM Deal d LEFT JOIN Property p ON d.propertyId = p.id
      WHERE d.clientId = ?
    `, [id]);

    const dealsFormatted = deals.map((d: Record<string, unknown>) => ({
      ...d,
      property: d.propertyId ? { id: d.propertyId, title: d.propertyTitle } : null,
    }));

    return NextResponse.json({ ...client, ownedProperties, deals: dealsFormatted });
  } catch (error) {
    console.error("Error fetching client:", error);
    return NextResponse.json({ error: "Error al obtener el cliente" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const existing = await queryOne("SELECT id FROM Client WHERE id = ?", [id]);
    if (!existing) return NextResponse.json({ error: "Cliente no encontrado" }, { status: 404 });

    const body = await request.json();
    await ensureColumn("Client", "birthDate");
    await ensurePublicSearchColumns(); // publicSearch / publicSearchAt (web "Buscamos" page)
    await update("Client", id, body);
    const client = await queryOne<Record<string, unknown>>("SELECT * FROM Client WHERE id = ?", [id]);

    // Mirror search criteria into Busqueda table (used by property and MLS suggestions)
    if (client) {
      await syncBusquedaFromClient(client as unknown as Parameters<typeof syncBusquedaFromClient>[0]);
    }

    return NextResponse.json(client);
  } catch (error) {
    console.error("Error updating client:", error);
    const msg = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: "Error al actualizar el cliente", details: msg }, { status: 500 });
  }
}

export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const existing = await queryOne("SELECT id FROM Client WHERE id = ?", [id]);
    if (!existing) return NextResponse.json({ error: "Cliente no encontrado" }, { status: 404 });

    // Deactivate the mirrored Busqueda so this client stops showing up as interested in properties.
    try {
      await query("UPDATE Busqueda SET status = 'INACTIVO' WHERE clientId = ?", [id]);
    } catch { /* table/column may be missing in some environments — ignore */ }

    await remove("Client", id);
    return NextResponse.json({ message: "Cliente eliminado exitosamente" });
  } catch (error) {
    console.error("Error deleting client:", error);
    return NextResponse.json({ error: "Error al eliminar el cliente" }, { status: 500 });
  }
}
