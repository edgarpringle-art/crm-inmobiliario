"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import PageHeader from "@/components/PageHeader";
import { DEAL_TYPES, formatDate, getLabel } from "@/lib/constants";
import { waPhone } from "@/lib/phone";
import type { PendingData } from "@/lib/pendingData";

type Filter = "all" | "email" | "phone" | "property" | "drive" | "people";
const linkClass = "text-sm font-medium text-blue-600 hover:text-blue-800";

/** One missing field, saved on its own. */
function QuickField({ label, type, placeholder, initial = "", onSave }: {
  label: string; type: "tel" | "email" | "url"; placeholder: string; initial?: string; onSave: (value: string) => Promise<void>;
}) {
  const [value, setValue] = useState(initial);
  const [saving, setSaving] = useState(false);
  return (
    <form className="flex gap-2 w-full sm:w-auto" onSubmit={async (e) => {
      e.preventDefault();
      if (!value.trim()) return;
      setSaving(true);
      await onSave(value.trim());
      setSaving(false);
    }}>
      <input type={type} value={value} onChange={(e) => setValue(e.target.value)} placeholder={placeholder} aria-label={label}
        className="flex-1 sm:w-60 min-w-0 px-3 py-2 border border-gray-200 rounded-lg text-sm text-gray-900" />
      <button disabled={saving} className="text-sm font-medium px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50">Guardar</button>
    </form>
  );
}

export default function PendientesPage() {
  const [data, setData] = useState<PendingData | null>(null);
  const [failed, setFailed] = useState(false);
  const [filter, setFilter] = useState<Filter>("all");

  useEffect(() => {
    fetch("/api/pendientes")
      .then((r) => { if (!r.ok) throw new Error(); return r.json(); })
      .then(setData)
      .catch(() => setFailed(true));
  }, []);

  async function save(body: { key: string; phone?: string; email?: string } | { dealId: string; driveLink: string }) {
    const res = await fetch("/api/pendientes", {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    }).catch(() => null);
    const json = await res?.json().catch(() => null);
    if (!res?.ok || !json) { toast.error(json?.error || "No se pudo guardar"); return; }
    setData(json);
    window.dispatchEvent(new Event("crm-pulse")); // refresh the sidebar counter
    toast.success("Guardado");
  }

  const contacts = data?.contacts || [];
  const deals = data?.deals || [];
  const noEmail = contacts.filter((c) => !c.email?.trim());
  const noPhone = contacts.filter((c) => !waPhone(c.phone));
  const noProperty = deals.filter((d) => d.missing.includes("property"));
  const noDrive = deals.filter((d) => d.missing.includes("drive"));
  const noPeople = deals.filter((d) => d.missing.includes("client") || d.missing.includes("owner"));

  const filters: { value: Filter; label: string; n: number }[] = [
    { value: "all", label: "Todo", n: contacts.length + deals.length },
    { value: "email", label: "Sin correo", n: noEmail.length },
    { value: "phone", label: "Sin teléfono", n: noPhone.length },
    { value: "property", label: "Sin propiedad", n: noProperty.length },
    { value: "drive", label: "Sin Google Drive", n: noDrive.length },
    { value: "people", label: "Sin cliente o propietario", n: noPeople.length },
  ];
  const shownContacts = filter === "all" ? contacts : filter === "email" ? noEmail : filter === "phone" ? noPhone : [];
  const shownDeals = filter === "all" ? deals : filter === "property" ? noProperty : filter === "drive" ? noDrive : filter === "people" ? noPeople : [];

  return (
    <div>
      <PageHeader title="Datos por completar" subtitle="Lo que falta en tus negocios cerrados. Cada uno sale de la lista al completarse." />

      {failed ? <p className="text-sm text-red-600">No se pudo cargar la lista. Recarga la página.</p>
        : !data ? <p className="text-sm text-gray-500">Cargando…</p> : (
        <>
          <div className="flex flex-wrap gap-2 mb-6 text-sm">
            {filters.map((f) => (
              <button key={f.value} onClick={() => setFilter(f.value)} aria-pressed={filter === f.value}
                className={`px-3 py-1.5 rounded-lg border ${filter === f.value ? "bg-blue-600 border-blue-600 text-white" : "bg-white border-gray-200 text-gray-600"}`}>{f.label} · {f.n}</button>
            ))}
          </div>

          {!shownContacts.length && !shownDeals.length && (
            <p className="bg-white rounded-2xl border border-gray-100 p-10 text-center text-gray-500">Todo completo.</p>
          )}

          {shownContacts.length > 0 && (
            <section className="mb-8">
              <h2 className="text-lg font-bold text-gray-900 mb-3">Clientes y propietarios</h2>
              <ul className="bg-white rounded-2xl border border-gray-100 divide-y divide-gray-100">
                {shownContacts.map((c) => (
                  <li key={c.key} className="p-4 sm:p-5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <Link href={c.clientId ? `/clientes/${c.clientId}` : `/propiedades/${c.propertyIds[0]}`} className="font-semibold text-gray-900 hover:text-blue-700">{c.name || "Propietario sin nombre"}</Link>
                      {c.deals.map((d, i) => (
                        <p key={i} className="text-sm text-gray-600">
                          <b className="font-medium text-gray-800">{d.role === "PROPIETARIO" ? "Propietario" : "Cliente"}</b> · {getLabel(DEAL_TYPES, d.type)}{d.title ? ` · ${d.title}` : ""} · {formatDate(d.closedAt)}
                        </p>
                      ))}
                    </div>
                    <div className="flex flex-col items-stretch sm:items-end gap-2 w-full sm:w-auto flex-shrink-0">
                      {!waPhone(c.phone) && (
                        <QuickField key="phone" type="tel" label={`Teléfono de ${c.name}`} placeholder="Teléfono" initial={c.phone || ""} onSave={(phone) => save({ key: c.key, phone })} />
                      )}
                      {!c.email?.trim() && (c.clientId
                        ? <QuickField key="email" type="email" label={`Correo de ${c.name}`} placeholder="Correo" onSave={(email) => save({ key: c.key, email })} />
                        : <Link href={`/propiedades/${c.propertyIds[0]}/editar`} className={linkClass}>Sin correo: vincular con un cliente</Link>)}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {shownDeals.length > 0 && (
            <section>
              <h2 className="text-lg font-bold text-gray-900 mb-3">Negocios</h2>
              <ul className="bg-white rounded-2xl border border-gray-100 divide-y divide-gray-100">
                {shownDeals.map((d) => (
                  <li key={d.id} className="p-4 sm:p-5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <Link href={`/negocios/${d.id}`} className="font-semibold text-gray-900 hover:text-blue-700">{d.label}</Link>
                      <p className="text-sm text-gray-600">{getLabel(DEAL_TYPES, d.type)} · {formatDate(d.closedAt)}</p>
                    </div>
                    <div className="flex flex-col items-stretch sm:items-end gap-2 w-full sm:w-auto flex-shrink-0">
                      <div className="flex flex-wrap gap-x-4 gap-y-1">
                        {d.missing.includes("client") && <Link href={`/negocios/${d.id}/editar`} className={linkClass}>Agregar cliente</Link>}
                        {d.missing.includes("property") && <Link href={`/negocios/${d.id}/editar`} className={linkClass}>Asociar propiedad</Link>}
                        {d.missing.includes("owner") && <Link href={`/propiedades/${d.propertyId}/editar`} className={linkClass}>Agregar propietario</Link>}
                      </div>
                      {d.missing.includes("drive") && (
                        <QuickField type="url" label={`Link de Google Drive de ${d.label}`} placeholder="Link de Google Drive" onSave={(driveLink) => save({ dealId: d.id, driveLink })} />
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}
