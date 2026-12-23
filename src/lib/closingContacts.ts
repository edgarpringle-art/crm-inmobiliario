import { query, ensureColumn } from "@/lib/db";
import { waPhone } from "@/lib/phone";
import type { SessionUser } from "@/lib/auth";

// People of our closed deals: the deal's client and the owner of its property. Used to ask for
// Google reviews (/negocios/resenas) and to warn about missing phone numbers.
// The owner is a Client (Property.ownerId) or just a name and phone typed on the property.

export interface ContactDeal { id: string; role: "CLIENTE" | "PROPIETARIO"; type: string; title: string | null; closedAt: string | null }
export interface Contact {
  key: string; // "c:<clientId>", or "p:<propertyId>" for owners that aren't clients
  clientId: string | null;
  propertyIds: string[]; // only for owners that aren't clients
  name: string; phone: string | null; askedAt: string | null; deals: ContactDeal[];
}
/** Closed deal where the client or the owner is missing, so nobody can be contacted. */
export interface IncompleteDeal { id: string; propertyId: string | null; label: string; closedAt: string | null; missing: ("client" | "owner")[] }

interface Row {
  id: string; dealType: string; closedAt: string | null; propertyId: string | null; title: string | null; external: string | null;
  cId: string | null; cFirst: string | null; cLast: string | null; cPhone: string | null; cPhone2: string | null; cAsked: string | null;
  oId: string | null; oFirst: string | null; oLast: string | null; oPhone: string | null; oPhone2: string | null; oAsked: string | null;
  ownerName: string | null; ownerPhone: string | null; pAsked: string | null;
}

/** First usable number; if none is usable, whatever was typed. */
const pickPhone = (...phones: (string | null)[]) => phones.find((p) => waPhone(p)) || phones.find((p) => p?.trim()) || null;
const fullName = (a: string | null, b: string | null) => `${a || ""} ${b || ""}`.trim();

/** Agents only get the people of their own deals. */
export async function getClosingContacts(me: SessionUser): Promise<{ contacts: Contact[]; incomplete: IncompleteDeal[] }> {
  await Promise.all([ensureColumn("Client", "reviewAskedAt"), ensureColumn("Property", "ownerReviewAskedAt")]);
  const own = me.role === "agent";
  const rows = await query<Row>(
    `SELECT d.id, d.dealType, p.id AS propertyId, p.title, d.externalPropertyTitle AS external,
            COALESCE(NULLIF(d.closingDate, ''), NULLIF(d.contractStartDate, ''), NULLIF(d.commissionDate, ''), d.createdAt) AS closedAt,
            c.id AS cId, c.firstName AS cFirst, c.lastName AS cLast, c.phone AS cPhone, c.phone2 AS cPhone2, c.reviewAskedAt AS cAsked,
            o.id AS oId, o.firstName AS oFirst, o.lastName AS oLast, o.phone AS oPhone, o.phone2 AS oPhone2, o.reviewAskedAt AS oAsked,
            p.ownerName, p.ownerPhone, p.ownerReviewAskedAt AS pAsked
     FROM Deal d
     LEFT JOIN Client c ON d.clientId = c.id
     LEFT JOIN Property p ON d.propertyId = p.id
     LEFT JOIN Client o ON p.ownerId = o.id
     WHERE d.status = 'CERRADO' ${own ? "AND LOWER(d.assignedAgent) = LOWER(?)" : ""}
     ORDER BY closedAt DESC`,
    own ? [me.username] : []
  );

  const contacts = new Map<string, Contact>();
  const incomplete: IncompleteDeal[] = [];
  const add = (key: string, base: Omit<Contact, "key" | "deals">, deal: ContactDeal) => {
    const c = contacts.get(key) || { key, ...base, deals: [] };
    c.phone = pickPhone(c.phone, base.phone);
    c.askedAt = c.askedAt || base.askedAt;
    for (const id of base.propertyIds) if (!c.propertyIds.includes(id)) c.propertyIds.push(id);
    c.deals.push(deal);
    contacts.set(key, c);
  };

  const typedOwners = new Map<string, string>(); // same typed name → same contact, even with several properties
  for (const r of rows) {
    const deal = { id: r.id, type: r.dealType, title: r.title || r.external, closedAt: r.closedAt };
    const missing: IncompleteDeal["missing"] = [];

    if (r.cId) {
      add(`c:${r.cId}`, { clientId: r.cId, propertyIds: [], name: fullName(r.cFirst, r.cLast), phone: pickPhone(r.cPhone, r.cPhone2), askedAt: r.cAsked }, { ...deal, role: "CLIENTE" });
    } else missing.push("client");

    const typed = r.ownerName?.trim();
    if (r.oId) {
      add(`c:${r.oId}`, { clientId: r.oId, propertyIds: [], name: fullName(r.oFirst, r.oLast), phone: pickPhone(r.oPhone, r.oPhone2, r.ownerPhone), askedAt: r.oAsked }, { ...deal, role: "PROPIETARIO" });
    } else if (r.propertyId && (typed || r.ownerPhone?.trim())) {
      const person = typed ? typed.toLowerCase().replace(/\s+/g, " ") : r.propertyId;
      const key = typedOwners.get(person) || `p:${r.propertyId}`;
      typedOwners.set(person, key);
      add(key, { clientId: null, propertyIds: [r.propertyId], name: typed || "", phone: pickPhone(r.ownerPhone), askedAt: r.pAsked }, { ...deal, role: "PROPIETARIO" });
    } else if (r.propertyId || !r.external) missing.push("owner"); // external listing: the owner belongs to the other agent

    if (missing.length) incomplete.push({ id: r.id, propertyId: r.propertyId, label: deal.title || fullName(r.cFirst, r.cLast) || "Negocio sin nombre", closedAt: r.closedAt, missing });
  }
  return { contacts: [...contacts.values()], incomplete };
}
