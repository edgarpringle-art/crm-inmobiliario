import { NextRequest, NextResponse } from "next/server";
import { query, queryOne, update } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { getPendingData } from "@/lib/pendingData";
import { waPhone } from "@/lib/phone";
import { syncBusquedaFromClient } from "@/lib/syncBusqueda";

// Missing data of closed deals (/negocios/pendientes).

export async function GET() {
  try {
    const me = await getCurrentUser();
    if (!me) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    return NextResponse.json(await getPendingData(me));
  } catch (error) {
    console.error("Error fetching pending data:", error);
    return NextResponse.json({ error: "Error al obtener la lista" }, { status: 500 });
  }
}

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

// { key, phone } or { key, email } completes a person. { dealId, driveLink } completes a deal.
// Returns the updated list.
export async function PATCH(request: NextRequest) {
  try {
    const me = await getCurrentUser();
    if (!me) return bad("No autorizado", 401);
    const body = await request.json();
    const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");
    const phone = text(body.phone), email = text(body.email), driveLink = text(body.driveLink);
    const pending = await getPendingData(me);

    if (body.dealId) {
      if (!/^https:\/\/(drive|docs)\.google\.com\//i.test(driveLink)) return bad("Pega un link de Google Drive");
      if (!pending.deals.some((d) => d.id === body.dealId)) return bad("Negocio no encontrado", 404);
      await update("Deal", body.dealId, { driveLink });
      return NextResponse.json(await getPendingData(me));
    }

    const contact = pending.contacts.find((c) => c.key === body.key);
    if (!contact) return bad("Persona no encontrada", 404);
    if (phone ? !waPhone(phone) : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return bad(phone ? "Teléfono no válido" : "Correo no válido");

    if (contact.clientId) {
      await update("Client", contact.clientId, phone ? { phone } : { email });
      const client = await queryOne("SELECT * FROM Client WHERE id = ?", [contact.clientId]);
      if (client) await syncBusquedaFromClient(client as unknown as Parameters<typeof syncBusquedaFromClient>[0]);
    } else {
      if (!phone) return bad("Vincula primero al propietario con un cliente");
      // Direct SQL so the property's updatedAt (used by the sitemap) doesn't change.
      await query(`UPDATE Property SET ownerPhone = ? WHERE id IN (${contact.propertyIds.map(() => "?").join(", ")})`, [phone, ...contact.propertyIds]);
    }
    return NextResponse.json(await getPendingData(me));
  } catch (error) {
    console.error("Error updating pending data:", error);
    return bad("No se pudo guardar", 500);
  }
}
