"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import toast from "react-hot-toast";
import PageHeader from "@/components/PageHeader";
import { BROKER, GOOGLE_PROFILE } from "@/components/portal/brand";
import { DEAL_TYPES, formatDate, getLabel } from "@/lib/constants";
import { waPhone } from "@/lib/phone";
import type { Contact, IncompleteDeal } from "@/lib/closingContacts";
import { HiCheckCircle } from "react-icons/hi";

type Row = Contact;

// No reward is offered here on purpose: Google removes reviews given in exchange for benefits.
// No emojis: WhatsApp on the computer shows them as "�" when they arrive through a wa.me link.
type Lang = "es" | "en";
const LANGS: { value: Lang; label: string }[] = [{ value: "es", label: "Español" }, { value: "en", label: "Inglés" }];
// Profile link, not the direct "write a review" one: that one redirects to a sign-in, so WhatsApp shows no preview image.
const DEFAULT_MESSAGES: Record<Lang, string> = {
  es: `¡Hola {nombre}! Te saluda Edgar Pringle.

Si te está llegando este mensaje es porque este año cerramos juntos algún negocio inmobiliario. ¡Gracias por confiar en mí!

En el 2027 venimos con novedades: ya estaremos formalizados como *PANAMAINMO REAL ESTATE AND LEGAL*.

Y quiero pedirte un favor que toma 2 minutos: *déjame tu feedback en Google*. Toca el enlace, entra a la pestaña de *Reseñas* (u *Opiniones*), elige las estrellas y cuéntame cómo fue tu experiencia. Me ayuda muchísimo a que más personas nos conozcan:
${GOOGLE_PROFILE}

También puedes seguirnos en Instagram para ver propiedades y novedades:
${BROKER.instagramUrl}

¡Un abrazo y felices fiestas para ti y los tuyos!`,
  en: `Hi {nombre}! This is Edgar Pringle, from PanamaInmo.

If you're receiving this message, it's because we closed a real estate deal together this year. Thank you for trusting me!

We have exciting news for 2027: we'll be officially established as *PANAMAINMO REAL ESTATE AND LEGAL*.

I'd also like to ask you a favor that takes 2 minutes: *please leave me your feedback on Google*. Tap the link, go to the *Reviews* tab, choose your stars and tell me how your experience was. It really helps more people find us:
${GOOGLE_PROFILE}

You can also follow us on Instagram for properties and news:
${BROKER.instagramUrl}

Warm wishes and happy holidays to you and your loved ones!`,
};

/** English for US and Canada numbers (+1, except Dominican Republic and Puerto Rico); Spanish for the rest. */
const guessLang = (phone: string | null): Lang => (/^1(?!809|829|849|787|939)\d{10}$/.test(waPhone(phone) || "") ? "en" : "es");

const YEAR = String(new Date().getFullYear());

/** First name for the greeting; empty for companies ("Inversiones X, S.A."). */
function greetingName(name: string): string {
  return /\b(s\.?\s?a\.?|inc|corp|llc|ltd|s\.?\s?r\.?\s?l|fundaci[oó]n|inversiones|grupo|inmobiliaria|realty|properties)(?=[\s.,]|$)/i.test(name) ? "" : name.split(/\s+/)[0];
}

type View = "year" | "all" | "nophone";
const VIEWS: { value: View; label: string }[] = [
  { value: "year", label: YEAR }, { value: "all", label: "Todos" }, { value: "nophone", label: "Sin teléfono" },
];

export default function ResenasPage() {
  return <Suspense><Resenas /></Suspense>;
}

function Resenas() {
  const [data, setData] = useState<{ contacts: Row[]; incomplete: IncompleteDeal[] } | null>(null);
  const [failed, setFailed] = useState(false);
  const [messages, setMessages] = useState(DEFAULT_MESSAGES);
  const [editing, setEditing] = useState<Lang>("es");
  const [langs, setLangs] = useState<Record<string, Lang>>({}); // chosen by hand, by contact key
  const params = useSearchParams();
  const [view, setView] = useState<View>(params.get("ver") === "sin-telefono" ? "nophone" : "year");
  const [phones, setPhones] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/resenas")
      .then((r) => { if (!r.ok) throw new Error(); return r.json(); })
      .then(setData)
      .catch(() => setFailed(true));
  }, []);

  async function patch(key: string, body: { asked: boolean } | { phone: string }): Promise<boolean> {
    const res = await fetch("/api/resenas", {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ key, ...body }),
    }).catch(() => null);
    if (!res?.ok) { toast.error("No se pudo guardar"); return false; }
    const change: Partial<Row> = await res.json();
    setData((d) => d && { ...d, contacts: d.contacts.map((c) => (c.key === key ? { ...c, ...change } : c)) });
    return true;
  }

  const langOf = (r: Row) => langs[r.key] || guessLang(r.phone);

  function send(r: Row) {
    const message = messages[langOf(r)];
    const name = greetingName(r.name);
    const text = name ? message.replaceAll("{nombre}", name) : message.replaceAll(" {nombre}", "").replaceAll("{nombre}", "");
    window.open(`https://wa.me/${waPhone(r.phone)}?text=${encodeURIComponent(text)}`, "_blank", "noopener");
    patch(r.key, { asked: true });
  }

  async function savePhone(r: Row) {
    const phone = (phones[r.key] || "").trim();
    if (!waPhone(phone)) return toast.error("Escribe 8 dígitos, o el número completo con código de país");
    setSaving(r.key);
    const ok = await patch(r.key, { phone });
    setSaving(null);
    if (!ok) return;
    window.dispatchEvent(new Event("crm-pulse")); // refresh the sidebar counter
    toast.success("Teléfono guardado");
  }

  const inRange = (date: string | null) => view !== "year" || !!date?.startsWith(YEAR);
  const rows = (data?.contacts || []).filter((c) => c.deals.some((d) => inRange(d.closedAt)) && (view !== "nophone" || !waPhone(c.phone)));
  const asked = rows.filter((r) => r.askedAt).length;
  const noPhone = rows.filter((r) => !waPhone(r.phone)).length;
  const incomplete = (data?.incomplete || []).filter((d) => inRange(d.closedAt));

  return (
    <div>
      <PageHeader title="Pedir reseñas" subtitle="Clientes y propietarios de negocios cerrados, para pedirles su opinión en Google" />

      <div className="bg-white rounded-2xl border border-gray-100 p-5 mb-6">
        <div className="flex items-center justify-between gap-3">
          <label htmlFor="mensaje" className="font-semibold text-gray-900">Mensaje</label>
          <div className="inline-flex border border-gray-200 rounded-lg p-0.5 text-sm">
            {LANGS.map((l) => (
              <button key={l.value} onClick={() => setEditing(l.value)} aria-pressed={editing === l.value}
                className={`px-3 py-1.5 rounded-md ${editing === l.value ? "bg-blue-600 text-white" : "text-gray-600"}`}>{l.label}</button>
            ))}
          </div>
        </div>
        <p className="text-sm text-gray-500 mt-0.5 mb-3">
          <b>{"{nombre}"}</b> se cambia por el nombre de cada persona. Los números de Estados Unidos y Canadá salen en inglés; puedes cambiar el idioma junto a cada botón. Los cambios que hagas aquí valen hasta que salgas de la página.
        </p>
        <textarea id="mensaje" lang={editing} value={messages[editing]} onChange={(e) => setMessages((m) => ({ ...m, [editing]: e.target.value }))} rows={9}
          className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm text-gray-900 focus:ring-2 focus:ring-blue-500" />
      </div>

      {failed ? <p className="text-sm text-red-600">No se pudo cargar la lista. Recarga la página.</p>
        : !data ? <p className="text-sm text-gray-500">Cargando…</p> : (
        <>
          <div className="inline-flex mb-3 bg-white border border-gray-200 rounded-lg p-0.5 text-sm">
            {VIEWS.map((v) => (
              <button key={v.value} onClick={() => setView(v.value)}
                className={`px-3 py-1.5 rounded-md ${view === v.value ? "bg-blue-600 text-white" : "text-gray-600"}`}>{v.label}</button>
            ))}
          </div>
          <p className="text-sm text-gray-600 mb-3">
            {rows.length} persona{rows.length !== 1 ? "s" : ""} · {asked} con WhatsApp abierto · {noPhone} sin teléfono válido
          </p>
          <ul className="bg-white rounded-2xl border border-gray-100 divide-y divide-gray-100">
            {rows.length === 0 && <li className="p-10 text-center text-gray-500">{view === "nophone" ? "Todas las personas con negocios cerrados tienen teléfono." : "No hay negocios cerrados en este período."}</li>}
            {rows.map((r) => (
              <li key={r.key} className="p-4 sm:p-5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <Link href={r.clientId ? `/clientes/${r.clientId}` : `/propiedades/${r.propertyIds[0]}`} className="font-semibold text-gray-900 hover:text-blue-700">{r.name || "Propietario sin nombre"}</Link>
                  {r.deals.filter((d) => inRange(d.closedAt)).map((d, i) => (
                    <p key={i} className="text-sm text-gray-600">
                      <b className="font-medium text-gray-800">{d.role === "PROPIETARIO" ? "Propietario" : "Cliente"}</b> · {getLabel(DEAL_TYPES, d.type)}{d.title ? ` · ${d.title}` : ""} · {formatDate(d.closedAt)}
                    </p>
                  ))}
                  {r.askedAt && (
                    <p className="text-xs text-emerald-700 mt-1 flex items-center gap-1">
                      <HiCheckCircle className="w-4 h-4" /> WhatsApp abierto el {formatDate(r.askedAt)}
                      <button onClick={() => patch(r.key, { asked: false })} className="ml-1 text-gray-500 underline hover:text-gray-800">No lo envié</button>
                    </p>
                  )}
                </div>
                {waPhone(r.phone) ? (
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <select value={langOf(r)} onChange={(e) => setLangs((l) => ({ ...l, [r.key]: e.target.value as Lang }))}
                      aria-label={`Idioma del mensaje para ${r.name}`} className="px-2 py-2 border border-gray-200 rounded-lg text-sm text-gray-700 bg-white">
                      {LANGS.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
                    </select>
                    <button onClick={() => send(r)}
                      className={`text-sm font-medium px-4 py-2 rounded-lg ${r.askedAt ? "border border-gray-200 text-gray-600 hover:bg-gray-50" : "bg-emerald-600 hover:bg-emerald-700 text-white"}`}>
                      {r.askedAt ? "Abrir otra vez" : "Abrir WhatsApp"}
                    </button>
                  </div>
                ) : (
                  <form onSubmit={(e) => { e.preventDefault(); savePhone(r); }} className="flex gap-2">
                    <input type="tel" value={phones[r.key] ?? r.phone ?? ""} onChange={(e) => setPhones((p) => ({ ...p, [r.key]: e.target.value }))}
                      placeholder="Teléfono" aria-label={`Teléfono de ${r.name}`}
                      className="w-40 px-3 py-2 border border-gray-200 rounded-lg text-sm text-gray-900" />
                    <button disabled={saving === r.key} className="text-sm font-medium px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50">Guardar</button>
                  </form>
                )}
              </li>
            ))}
          </ul>
          {incomplete.length > 0 && (
            <details className="mt-6 bg-white rounded-2xl border border-gray-100 p-5">
              <summary className="cursor-pointer font-semibold text-gray-900">
                {incomplete.length} negocio{incomplete.length !== 1 ? "s" : ""} con datos por completar
              </summary>
              <p className="text-sm text-gray-500 mt-1">Les falta el cliente o el propietario, por eso esa persona no sale en la lista.</p>
              <ul className="mt-3 divide-y divide-gray-100">
                {incomplete.map((d) => (
                  <li key={d.id} className="py-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm">
                    <span className="text-gray-900">{d.label} <span className="text-gray-500">· {formatDate(d.closedAt)}</span></span>
                    <span className="flex gap-4">
                      {d.missing.includes("client") && <Link href={`/negocios/${d.id}/editar`} className="text-blue-600 hover:text-blue-800">Agregar cliente</Link>}
                      {d.missing.includes("owner") && (d.propertyId
                        ? <Link href={`/propiedades/${d.propertyId}/editar`} className="text-blue-600 hover:text-blue-800">Agregar propietario</Link>
                        : <Link href={`/negocios/${d.id}/editar`} className="text-blue-600 hover:text-blue-800">Elegir propiedad</Link>)}
                    </span>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </>
      )}
    </div>
  );
}
