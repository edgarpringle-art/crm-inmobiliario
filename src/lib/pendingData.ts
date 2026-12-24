import { query } from "@/lib/db";
import { waPhone } from "@/lib/phone";
import type { SessionUser } from "@/lib/auth";

// Missing data of our closed deals (/negocios/pendientes): people without phone or email, and deals
// without client, owner, property or Google Drive link.
// The owner is a Client (Property.ownerId), a name and phone typed on the property, or, in imported
// deals without a property, the client named in the notes ("Vendedor/Arrendador: Name | ...").

export interface ContactDeal { id: string; role: "CLIENTE" | "PROPIETARIO"; type: string; title: string | null; closedAt: string | null }
export interface Contact {
  key: string; // "c:<clientId>", or "p:<propertyId>" for owners that aren't clients
  clientId: string | null;
  propertyIds: string[]; // only for owners that aren't clients
  name: string; phone: string | null; email: string | null; deals: ContactDeal[];
}
export type DealGap = "client" | "owner" | "property" | "drive";
export interface PendingDeal { id: string; propertyId: string | null; label: string; type: string; closedAt: string | null; missing: DealGap[] }
export interface PendingData { contacts: Contact[]; deals: PendingDeal[] }

interface Row {
  id: string; dealType: string; notes: string | null; closedAt: string | null; propertyId: string | null; title: string | null; external: string | null; driveLink: string | null;
  cId: string | null; cFirst: string | null; cLast: string | null; cPhone: string | null; cPhone2: string | null; cEmail: string | null;
  oId: string | null; oFirst: string | null; oLast: string | null; oPhone: string | null; oPhone2: string | null; oEmail: string | null;
  ownerName: string | null; ownerPhone: string | null;
}

/** First usable number; if none is usable, whatever was typed. */
const pickPhone = (...phones: (string | null)[]) => phones.find((p) => waPhone(p)) || phones.find((p) => p?.trim()) || null;
const fullName = (a: string | null, b: string | null) => `${a || ""} ${b || ""}`.trim();

const nameKey = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
const ownerInNotes = (notes: string | null) => nameKey(notes?.match(/Vendedor\/Arrendador:\s*([^|\n]+)/i)?.[1] || "");

interface Person { id: string; firstName: string | null; lastName: string | null; phone: string | null; phone2: string | null; email: string | null; clientType: string }

/** Only people and deals with something missing. Agents only get those of their own deals. */
export async function getPendingData(me: SessionUser): Promise<PendingData> {
  const own = me.role === "agent";
  const rows = await query<Row>(
    `SELECT d.id, d.dealType, d.notes, d.driveLink, p.id AS propertyId, p.title, d.externalPropertyTitle AS external,
            COALESCE(NULLIF(d.closingDate, ''), NULLIF(d.contractStartDate, ''), NULLIF(d.commissionDate, ''), d.createdAt) AS closedAt,
            c.id AS cId, c.firstName AS cFirst, c.lastName AS cLast, c.phone AS cPhone, c.phone2 AS cPhone2, c.email AS cEmail,
            o.id AS oId, o.firstName AS oFirst, o.lastName AS oLast, o.phone AS oPhone, o.phone2 AS oPhone2, o.email AS oEmail,
            p.ownerName, p.ownerPhone
     FROM Deal d
     LEFT JOIN Client c ON d.clientId = c.id
     LEFT JOIN Property p ON d.propertyId = p.id
     LEFT JOIN Client o ON p.ownerId = o.id
     WHERE d.status = 'CERRADO' ${own ? "AND LOWER(d.assignedAgent) = LOWER(?)" : ""}
     ORDER BY closedAt DESC`,
    own ? [me.username] : []
  );

  // Clients by name, to link the owners that are only named in the notes. When several share a name,
  // the one already in a deal wins, then owners, then those with a phone.
  const inDeals = new Set(rows.flatMap((r) => [r.cId, r.oId]));
  const rank = (p: Person) => (inDeals.has(p.id) ? 4 : 0) + (["PROPIETARIO", "VENDEDOR"].includes(p.clientType) ? 2 : 0) + (waPhone(pickPhone(p.phone, p.phone2)) ? 1 : 0);
  const byName = new Map<string, Person>();
  if (rows.some((r) => ownerInNotes(r.notes))) {
    for (const p of await query<Person>("SELECT id, firstName, lastName, phone, phone2, email, clientType FROM Client")) {
      const k = nameKey(fullName(p.firstName, p.lastName));
      const cur = byName.get(k);
      if (!cur || rank(p) > rank(cur)) byName.set(k, p);
    }
  }

  const contacts = new Map<string, Contact>();
  const deals: PendingDeal[] = [];
  const add = (key: string, base: Omit<Contact, "key" | "deals">, deal: ContactDeal) => {
    const c = contacts.get(key) || { key, ...base, deals: [] };
    c.phone = pickPhone(c.phone, base.phone);
    for (const id of base.propertyIds) if (!c.propertyIds.includes(id)) c.propertyIds.push(id);
    c.deals.push(deal);
    contacts.set(key, c);
  };

  const typedOwners = new Map<string, string>(); // same typed name → same contact, even with several properties
  for (const r of rows) {
    const external = r.external?.trim() || null;
    const deal = { id: r.id, type: r.dealType, title: r.title || external, closedAt: r.closedAt };
    const missing: DealGap[] = [];

    if (r.cId) {
      add(`c:${r.cId}`, { clientId: r.cId, propertyIds: [], name: fullName(r.cFirst, r.cLast), phone: pickPhone(r.cPhone, r.cPhone2), email: r.cEmail }, { ...deal, role: "CLIENTE" });
    } else missing.push("client");

    const typed = r.ownerName?.trim();
    const noted = ownerInNotes(r.notes);
    const notedOwner = byName.get(noted);
    if (r.oId) {
      add(`c:${r.oId}`, { clientId: r.oId, propertyIds: [], name: fullName(r.oFirst, r.oLast), phone: pickPhone(r.oPhone, r.oPhone2, r.ownerPhone), email: r.oEmail }, { ...deal, role: "PROPIETARIO" });
    } else if (r.propertyId && (typed || r.ownerPhone?.trim())) {
      const person = typed ? typed.toLowerCase().replace(/\s+/g, " ") : r.propertyId;
      const key = typedOwners.get(person) || `p:${r.propertyId}`;
      typedOwners.set(person, key);
      add(key, { clientId: null, propertyIds: [r.propertyId], name: typed || "", phone: pickPhone(r.ownerPhone), email: null }, { ...deal, role: "PROPIETARIO" });
    } else if (noted && noted === nameKey(fullName(r.cFirst, r.cLast))) {
      // The deal's client is the owner: already added above.
    } else if (notedOwner) {
      add(`c:${notedOwner.id}`, { clientId: notedOwner.id, propertyIds: [], name: fullName(notedOwner.firstName, notedOwner.lastName), phone: pickPhone(notedOwner.phone, notedOwner.phone2), email: notedOwner.email }, { ...deal, role: "PROPIETARIO" });
    } else if (r.propertyId) missing.push("owner"); // without a property, the owner comes with it once it's linked

    if (!r.propertyId && !external) missing.push("property"); // external listing: it belongs to another agent
    if (!r.driveLink?.trim()) missing.push("drive");

    if (missing.length) deals.push({ id: r.id, propertyId: r.propertyId, label: deal.title || fullName(r.cFirst, r.cLast) || "Negocio sin nombre", type: r.dealType, closedAt: r.closedAt, missing });
  }
  return { contacts: [...contacts.values()].filter((c) => !waPhone(c.phone) || !c.email?.trim()), deals };
}
