import { NextRequest, NextResponse } from "next/server";
import { query, queryOne, update } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { getClosingContacts } from "@/lib/closingContacts";
import { waPhone } from "@/lib/phone";
import { syncBusquedaFromClient } from "@/lib/syncBusqueda";

// Clients and owners of closed deals, to ask them for a Google review (/negocios/resenas).

export async function GET() {
  try {
    const me = await getCurrentUser();
    if (!me) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    return NextResponse.json(await getClosingContacts(me));
  } catch (error) {
    console.error("Error fetching review requests:", error);
    return NextResponse.json({ error: "Error al obtener la lista" }, { status: 500 });
  }
}

// { key, asked: boolean } marks/unmarks the request. { key, phone } saves the person's number.
export async function PATCH(request: NextRequest) {
  try {
    const me = await getCurrentUser();
    if (!me) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    const { key, asked, phone } = await request.json();
    if (!key || (typeof asked !== "boolean" && !(typeof phone === "string" && waPhone(phone)))) {
      return NextResponse.json({ error: "Datos incompletos" }, { status: 400 });
    }
    const contact = (await getClosingContacts(me)).contacts.find((c) => c.key === key);
    if (!contact) return NextResponse.json({ error: "Persona no encontrada" }, { status: 404 });

    // Properties are updated with direct SQL so their updatedAt (used by the sitemap) doesn't change.
    const marks = contact.propertyIds.map(() => "?").join(", ");
    if (typeof asked === "boolean") {
      const askedAt = asked ? new Date().toISOString() : null;
      if (contact.clientId) await query("UPDATE Client SET reviewAskedAt = ? WHERE id = ?", [askedAt, contact.clientId]);
      else await query(`UPDATE Property SET ownerReviewAskedAt = ? WHERE id IN (${marks})`, [askedAt, ...contact.propertyIds]);
      return NextResponse.json({ askedAt });
    }
    if (contact.clientId) {
      await update("Client", contact.clientId, { phone: phone.trim() });
      const client = await queryOne("SELECT * FROM Client WHERE id = ?", [contact.clientId]);
      if (client) await syncBusquedaFromClient(client as unknown as Parameters<typeof syncBusquedaFromClient>[0]);
    } else {
      await query(`UPDATE Property SET ownerPhone = ? WHERE id IN (${marks})`, [phone.trim(), ...contact.propertyIds]);
    }
    return NextResponse.json({ phone: phone.trim() });
  } catch (error) {
    console.error("Error updating review request:", error);
    return NextResponse.json({ error: "No se pudo actualizar" }, { status: 500 });
  }
}
