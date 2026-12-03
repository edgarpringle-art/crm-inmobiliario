"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import PageHeader from "@/components/PageHeader";
import StatusBadge from "@/components/StatusBadge";
import ConfirmDialog from "@/components/ConfirmDialog";
import PhotoUploader from "@/components/PhotoUploader";
import { BirthdayEmailButtons } from "@/components/BirthdayReminders";
import { daysUntilBirthday, formatBirthday } from "@/lib/birthday";
import {
  CLIENT_TYPES, CLIENT_SOURCES, CLIENT_STATUSES, PROPERTY_TYPES, SEARCH_TYPES, CURRENCIES,
  getLabel, getStatusColor, formatCurrency, formatDate,
} from "@/lib/constants";
import { HiPlus, HiTrash, HiPencil, HiClipboardCopy, HiExternalLink } from "react-icons/hi";

interface Propuesta {
  id: string; title: string; description: string | null; zona: string | null;
  price: number | null; currency: string | null; link: string | null;
  mapsLink: string | null;
  photos: string | null; status: string; respondedAt: string | null;
}

const PROP_STATUS: Record<string, { label: string; color: string }> = {
  PENDIENTE:  { label: "Pendiente", color: "bg-amber-100 text-amber-700" },
  INTERESADO: { label: "✅ Le interesa", color: "bg-emerald-100 text-emerald-700" },
  DESCARTADO: { label: "Descartada", color: "bg-gray-100 text-gray-500" },
};

interface MlsMatch {
  id: string; mlsId: string; title: string; propertyType: string; operationType: string;
  salePrice: number | null; rentPrice: number | null; currency: string;
  area: number | null; landArea: number | null; bedrooms: number | null; bathrooms: number | null;
  sector: string | null; city: string | null; photo: string | null; score: number; reasons: string[];
  listingAgent?: string | null; listingAgentPhone?: string | null; listingOffice?: string | null;
}

const SITE = "https://panamainmo.com";

function mlsPriceText(m: MlsMatch) {
  return [m.salePrice != null ? formatCurrency(m.salePrice, m.currency) : null, m.rentPrice != null ? `${formatCurrency(m.rentPrice, m.currency)}/mes` : null]
    .filter(Boolean).join(" · ");
}

function mlsSpecs(m: MlsMatch) {
  return [m.bedrooms != null && `${m.bedrooms} rec`, m.bathrooms != null && `${m.bathrooms} baños`, (m.area ?? m.landArea) != null && `${m.area ?? m.landArea} m²`]
    .filter(Boolean).join(" · ");
}

const emptyPropForm = { title: "", zona: "", price: "", currency: "USD", description: "", link: "", mapsLink: "", photos: [] as string[] };

interface Activity {
  id: string; type: string; description: string; clientId: string | null;
  dealId: string | null; createdAt: string; agent: string | null;
}

const ACTIVITY_TYPES = [
  { value: "LLAMADA", label: "📞 Llamada", color: "bg-blue-100 text-blue-700" },
  { value: "VISITA", label: "🏠 Visita", color: "bg-green-100 text-green-700" },
  { value: "EMAIL", label: "📧 Email", color: "bg-purple-100 text-purple-700" },
  { value: "WHATSAPP", label: "💬 WhatsApp", color: "bg-emerald-100 text-emerald-700" },
  { value: "REUNION", label: "👥 Reunión", color: "bg-orange-100 text-orange-700" },
  { value: "NOTA", label: "📝 Nota", color: "bg-gray-100 text-gray-700" },
];

interface ClientDetail {
  id: string;
  firstName: string; lastName: string; email: string | null; phone: string | null;
  phone2: string | null; birthDate?: string | null; cedula: string | null; clientType: string; source: string | null;
  status: string; searchType: string | null; searchZone: string | null;
  searchPropertyType: string | null; budgetMin: number | null; budgetMax: number | null;
  bedrooms: number | null; bathrooms: number | null; searchNotes: string | null;
  address: string | null; city: string | null; notes: string | null; driveLink: string | null;
  createdAt: string; updatedAt: string; createdBy: string | null;
  lastActivityBy: string | null; lastActivityAt: string | null;
  publicSearch: number | null; publicSearchAt: string | null;
  ownedProperties: Array<{ id: string; title: string; propertyType: string; operationType: string; status: string; salePrice: number | null; rentPrice: number | null; currency: string }>;
  deals: Array<{ id: string; dealType: string; status: string; agreedPrice: number | null; currency: string; property: { id: string; title: string } | null }>;
}

export default function ClienteDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = React.use(params);
  const router = useRouter();
  const [client, setClient] = useState<ClientDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [showDelete, setShowDelete] = useState(false);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [newActivity, setNewActivity] = useState({ type: "LLAMADA", description: "" });
  const [savingActivity, setSavingActivity] = useState(false);
  const [propuestas, setPropuestas] = useState<Propuesta[]>([]);
  const [showPropForm, setShowPropForm] = useState(false);
  const [savingProp, setSavingProp] = useState(false);
  const [propForm, setPropForm] = useState(emptyPropForm);
  const [editingPropId, setEditingPropId] = useState<string | null>(null);
  const [mls, setMls] = useState<{ criteria: boolean; total: number; items: MlsMatch[] } | null>(null);
  const [addingMls, setAddingMls] = useState("");
  const [loadingAgent, setLoadingAgent] = useState("");
  const [savingPublic, setSavingPublic] = useState(false);

  useEffect(() => {
    Promise.all([
      fetch(`/api/clients/${id}`).then((r) => r.json()),
      fetch(`/api/activities?clientId=${id}`).then((r) => r.json()).catch(() => []),
      fetch(`/api/propuestas?clientId=${id}`).then((r) => r.json()).catch(() => []),
    ]).then(([c, a, p]) => {
      fetch(`/api/mls/match?clientId=${id}`).then((r) => r.json()).then((d) => setMls(d && Array.isArray(d.items) ? d : null)).catch(() => setMls(null));
      setClient(c);
      setActivities(Array.isArray(a) ? a : []);
      setPropuestas(Array.isArray(p) ? p : []);
    }).finally(() => setLoading(false));
  }, [id]);

  // Publish / hide the search on panamainmo.com/buscamos (criteria only, client stays anonymous).
  async function togglePublicSearch() {
    if (!client) return;
    const on = !client.publicSearch;
    setSavingPublic(true);
    try {
      const res = await fetch(`/api/clients/${id}`, {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ publicSearch: on ? 1 : 0, ...(on ? { publicSearchAt: new Date().toISOString() } : {}) }),
      });
      if (!res.ok) { toast.error("No se pudo actualizar"); return; }
      const c = await res.json();
      setClient((prev) => prev && { ...prev, publicSearch: c.publicSearch, publicSearchAt: c.publicSearchAt });
      toast.success(on ? "Búsqueda publicada en la web" : "Búsqueda retirada de la web");
    } finally { setSavingPublic(false); }
  }

  function closePropForm() {
    setShowPropForm(false);
    setEditingPropId(null);
    setPropForm(emptyPropForm);
  }

  function editPropuesta(p: Propuesta) {
    let photos: string[] = [];
    try { photos = p.photos ? JSON.parse(p.photos) : []; } catch { /* ignore */ }
    setPropForm({
      title: p.title || "", zona: p.zona || "", price: p.price != null ? String(p.price) : "",
      currency: p.currency || "USD", description: p.description || "", link: p.link || "", mapsLink: p.mapsLink || "", photos,
    });
    setEditingPropId(p.id);
    setShowPropForm(true);
  }

  async function addPropuesta() {
    if (!propForm.title.trim()) { toast.error("Ponle un título a la opción"); return; }
    setSavingProp(true);
    try {
      if (editingPropId) {
        const res = await fetch(`/api/propuestas/${editingPropId}`, {
          method: "PUT", headers: { "Content-Type": "application/json" },
          body: JSON.stringify(propForm),
        });
        if (res.ok) {
          const p = await res.json();
          setPropuestas((prev) => prev.map((x) => (x.id === editingPropId ? p : x)));
          closePropForm();
          toast.success("Opción actualizada");
        } else { toast.error("Error al guardar"); }
      } else {
        const res = await fetch("/api/propuestas", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...propForm, clientId: id }),
        });
        if (res.ok) {
          const p = await res.json();
          setPropuestas((prev) => [p, ...prev]);
          closePropForm();
          toast.success("Opción agregada");
        } else { toast.error("Error al guardar"); }
      }
    } finally { setSavingProp(false); }
  }

  async function deletePropuesta(pid: string) {
    if (!confirm("¿Eliminar esta opción?")) return;
    const res = await fetch(`/api/propuestas/${pid}`, { method: "DELETE" });
    if (res.ok) setPropuestas((prev) => prev.filter((p) => p.id !== pid));
  }

  // Listing agent of an MLS match (internal): read from the MLS on demand when not saved yet.
  async function loadListingAgent(m: MlsMatch) {
    setLoadingAgent(m.id);
    try {
      const res = await fetch(`/api/mls/${m.id}/agent`);
      const d = await res.json().catch(() => ({}));
      if (!res.ok) { toast.error(d.error || "No se pudo consultar el MLS"); return; }
      if (!d.listingAgentPhone && !d.listingAgent) toast("El MLS no muestra datos del corredor");
      setMls((prev) => prev && { ...prev, items: prev.items.map((x) => (x.id === m.id ? { ...x, ...d } : x)) });
    } finally { setLoadingAgent(""); }
  }

  async function addMlsToOptions(m: MlsMatch) {
    setAddingMls(m.id);
    try {
      const res = await fetch("/api/propuestas", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientId: id, title: m.title, zona: [m.sector, m.city].filter(Boolean).join(", "),
          price: m.salePrice ?? m.rentPrice, currency: m.currency,
          description: [mlsSpecs(m), `MLS #${m.mlsId}`].filter(Boolean).join(" · "),
          link: `${SITE}/p/${m.id}`, photos: m.photo ? [m.photo] : [],
        }),
      });
      if (res.ok) { const p = await res.json(); setPropuestas((prev) => [p, ...prev]); toast.success("Agregada a las opciones del cliente"); }
      else toast.error("Error al agregar");
    } finally { setAddingMls(""); }
  }

  function mlsWhatsapp(m: MlsMatch): string {
    const text = `Hola ${client?.firstName || ""}, encontré esta propiedad que puede interesarte:\n\n🏢 ${m.title}\n📍 ${[m.sector, m.city].filter(Boolean).join(", ")}\n💰 ${mlsPriceText(m)}${mlsSpecs(m) ? `\n✔️ ${mlsSpecs(m)}` : ""}\n\nFotos y detalles: ${SITE}/p/${m.id}`;
    const phone = client?.phone?.replace(/\D/g, "");
    return phone ? `https://wa.me/${phone}?text=${encodeURIComponent(text)}` : `https://wa.me/?text=${encodeURIComponent(text)}`;
  }

  function shareLink(): string {
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    return `${origin}/ver/${id}`;
  }

  async function copyShareLink() {
    try {
      await navigator.clipboard.writeText(shareLink());
      toast.success("Link copiado");
    } catch { toast.error("No se pudo copiar"); }
  }

  async function addActivity() {
    if (!newActivity.description.trim()) return;
    setSavingActivity(true);
    try {
      const res = await fetch("/api/activities", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...newActivity, clientId: id }),
      });
      if (res.ok) {
        const a = await res.json();
        setActivities((prev) => [a, ...prev]);
        setNewActivity((p) => ({ ...p, description: "" }));
      }
    } finally { setSavingActivity(false); }
  }

  async function deleteActivity(actId: string) {
    const res = await fetch(`/api/activities?id=${actId}`, { method: "DELETE" });
    if (res.ok) setActivities((prev) => prev.filter((a) => a.id !== actId));
  }

  async function handleDelete() {
    const res = await fetch(`/api/clients/${id}`, { method: "DELETE" });
    if (res.ok) {
      toast.success("Cliente eliminado");
      router.push("/clientes");
    } else {
      toast.error("Error al eliminar");
    }
  }

  if (loading) return <div className="flex justify-center py-12"><div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-200 border-t-blue-600" /></div>;
  if (!client) return <div className="text-center py-12 text-red-600">Cliente no encontrado</div>;

  const info = [
    { label: "Email", value: client.email },
    { label: "Teléfono", value: client.phone },
    { label: "Teléfono 2", value: client.phone2 },
    { label: "Cumpleaños", value: formatBirthday(client.birthDate) },
    { label: "Cédula", value: client.cedula },
    { label: "Dirección", value: client.address },
    { label: "Ciudad", value: client.city },
    { label: "Registrado", value: formatDate(client.createdAt) },
    { label: "Creado por", value: client.createdBy },
  ];

  const searchInfo = [
    { label: "Tipo de Búsqueda", value: client.searchType ? getLabel(SEARCH_TYPES, client.searchType) : null },
    { label: "Zona", value: client.searchZone },
    { label: "Tipo de Propiedad", value: client.searchPropertyType ? getLabel(PROPERTY_TYPES, client.searchPropertyType) : null },
    { label: "Presupuesto", value: client.budgetMin || client.budgetMax ? `${formatCurrency(client.budgetMin)} - ${formatCurrency(client.budgetMax)}` : null },
    { label: "Habitaciones", value: client.bedrooms?.toString() },
    { label: "Baños", value: client.bathrooms?.toString() },
  ];

  return (
    <div>
      <PageHeader title={`${client.firstName} ${client.lastName}`}>
        <div className="flex gap-2 flex-wrap">
          {client.phone && (
            <a
              href={`https://wa.me/${client.phone.replace(/\D/g, "")}`}
              target="_blank" rel="noopener noreferrer"
              className="bg-[#25D366] text-white hover:bg-[#1ebe57] px-4 py-2 rounded-lg font-medium transition-colors flex items-center gap-2"
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
              WhatsApp
            </a>
          )}
          {client.driveLink && (
            <a href={client.driveLink} target="_blank" rel="noopener noreferrer" className="bg-green-600 text-white hover:bg-green-700 px-4 py-2 rounded-lg font-medium transition-colors">
              Google Drive
            </a>
          )}
          <Link href={`/clientes/${id}/editar`} className="bg-blue-600 text-white hover:bg-blue-700 px-4 py-2 rounded-lg font-medium transition-colors">
            Editar
          </Link>
          <button onClick={() => setShowDelete(true)} className="bg-red-600 text-white hover:bg-red-700 px-4 py-2 rounded-lg font-medium transition-colors">
            Eliminar
          </button>
        </div>
      </PageHeader>

      <div className="space-y-6 max-w-4xl">
        {client.birthDate && daysUntilBirthday(client.birthDate) === 0 && (
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 bg-pink-50 border border-pink-200 rounded-xl p-4">
            <p className="flex-1 text-sm font-medium text-pink-700">🎂 ¡Hoy es el cumpleaños de {client.firstName}! Envíale el correo de felicitación.</p>
            <BirthdayEmailButtons firstName={client.firstName} email={client.email} />
          </div>
        )}
        {/* Info básica */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <div className="flex items-center gap-3 mb-4">
            <StatusBadge label={getLabel(CLIENT_TYPES, client.clientType)} colorClass="bg-blue-100 text-blue-800" />
            <StatusBadge label={getLabel(CLIENT_STATUSES, client.status)} colorClass={getStatusColor(CLIENT_STATUSES, client.status)} />
            {client.source && <StatusBadge label={getLabel(CLIENT_SOURCES, client.source)} colorClass="bg-gray-100 text-gray-800" />}
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {info.map((item) => item.value && (
              <div key={item.label}>
                <p className="text-xs text-gray-500 uppercase tracking-wide">{item.label}</p>
                <p className="text-sm font-medium text-gray-900 mt-1">{item.value}</p>
              </div>
            ))}
          </div>
          {client.notes && (
            <div className="mt-4 pt-4 border-t border-gray-100">
              <p className="text-xs text-gray-500 uppercase tracking-wide">Notas</p>
              <p className="text-sm text-gray-700 mt-1 whitespace-pre-wrap">{client.notes}</p>
            </div>
          )}
        </div>

        {/* Búsqueda */}
        {searchInfo.some((i) => i.value) && (
          <div className="bg-white rounded-xl shadow-sm p-6">
            <div className="flex items-start justify-between gap-3 mb-4 flex-wrap">
              <h2 className="text-lg font-semibold text-gray-900">Búsqueda</h2>
              {client.searchType && (
                <div className="flex items-center gap-3">
                  {client.publicSearch ? (
                    <a href={`${SITE}/buscamos`} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-600 hover:underline inline-flex items-center gap-1">
                      Ver en la web <HiExternalLink className="w-3.5 h-3.5" />
                    </a>
                  ) : null}
                  <button onClick={togglePublicSearch} disabled={savingPublic} role="switch" aria-checked={!!client.publicSearch}
                    title="Muestra el tipo, zona y presupuesto (sin datos del cliente) para que otros corredores te ofrezcan propiedades"
                    className="flex items-center gap-2 text-sm text-gray-700 disabled:opacity-60 cursor-pointer">
                    <span className={`relative w-9 h-5 rounded-full transition-colors ${client.publicSearch ? "bg-emerald-500" : "bg-gray-300"}`}>
                      <span className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${client.publicSearch ? "translate-x-4" : ""}`} />
                    </span>
                    Publicar en la web
                  </button>
                </div>
              )}
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {searchInfo.map((item) => item.value && (
                <div key={item.label}>
                  <p className="text-xs text-gray-500 uppercase tracking-wide">{item.label}</p>
                  <p className="text-sm font-medium text-gray-900 mt-1">{item.value}</p>
                </div>
              ))}
            </div>
            {client.searchNotes && (
              <div className="mt-4 pt-4 border-t border-gray-100">
                <p className="text-xs text-gray-500 uppercase tracking-wide">Notas de Búsqueda</p>
                <p className="text-sm text-gray-700 mt-1 whitespace-pre-wrap">{client.searchNotes}</p>
              </div>
            )}
          </div>
        )}

        {/* Propiedades del MLS ACOBIR que coinciden con la búsqueda */}
        {mls && (
          <div className="bg-white rounded-xl shadow-sm p-6">
            <div className="flex items-start justify-between gap-3 mb-4 flex-wrap">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">Propiedades del MLS que coinciden</h2>
                <p className="text-xs text-gray-400 mt-0.5">
                  {!mls.criteria ? "Completa la búsqueda del cliente (tipo, zona, presupuesto) para ver coincidencias."
                    : mls.total === 0 ? "Ninguna propiedad publicada del MLS coincide con esta búsqueda."
                    : `${mls.total} coincidencia${mls.total !== 1 ? "s" : ""} en tu inventario MLS${mls.total > mls.items.length ? ` · mostrando las ${mls.items.length} mejores` : ""}`}
                </p>
              </div>
              <Link href="/inventario-mls" className="text-xs text-blue-600 hover:underline">Inventario MLS →</Link>
            </div>
            {mls.items.length > 0 && (
              <div className="space-y-2 max-h-[560px] overflow-auto pr-1">
                {mls.items.map((m) => {
                  const added = propuestas.some((p) => p.link === `${SITE}/p/${m.id}`);
                  return (
                    <div key={m.id} className="flex items-center gap-3 p-2.5 rounded-xl border border-gray-100 hover:bg-gray-50 transition-colors">
                      {m.photo ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={m.photo} alt="" loading="lazy" className="w-16 h-16 rounded-lg object-cover flex-shrink-0" />
                      ) : <div className="w-16 h-16 rounded-lg bg-gray-100 flex-shrink-0" />}
                      <div className="flex-1 min-w-0">
                        <a href={`/p/${m.id}`} target="_blank" rel="noopener noreferrer" className="font-medium text-gray-900 text-sm truncate block hover:text-blue-600">{m.title}</a>
                        <p className="text-xs text-gray-500 truncate">{[[m.sector, m.city].filter(Boolean).join(", "), mlsPriceText(m), mlsSpecs(m)].filter(Boolean).join(" · ")}</p>
                        <div className="flex flex-wrap gap-1 mt-1">
                          <span className="text-[10px] bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded">MLS #{m.mlsId}</span>
                          {m.reasons.map((r) => <span key={r} className="text-[10px] bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded">✓ {r}</span>)}
                        </div>
                        {/* Listing agent (internal only) */}
                        <div className="mt-1 text-xs text-gray-600 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          {m.listingAgentPhone || m.listingAgent ? (
                            <>
                              <span className="text-gray-400">Corredor:</span>
                              <span className="font-medium text-gray-800">{[m.listingAgent, m.listingOffice].filter((x, i, arr) => x && arr.indexOf(x) === i).join(" · ")}</span>
                              {m.listingAgentPhone && (
                                <>
                                  <a href={`tel:+${m.listingAgentPhone.replace(/\D/g, "")}`} className="text-blue-600 hover:underline">{m.listingAgentPhone}</a>
                                  <a href={`https://wa.me/${m.listingAgentPhone.replace(/\D/g, "")}?text=${encodeURIComponent(`Hola ${m.listingAgent?.split(" ")[0] || ""}, soy de PanamaInmo. Tengo un cliente interesado en su propiedad MLS #${m.mlsId} (${m.title}). ¿Sigue disponible?`)}`}
                                    target="_blank" rel="noopener noreferrer" className="text-emerald-700 hover:underline">WhatsApp al corredor</a>
                                </>
                              )}
                            </>
                          ) : (
                            <button onClick={() => loadListingAgent(m)} disabled={loadingAgent === m.id}
                              className="text-blue-600 hover:underline disabled:opacity-50 cursor-pointer">
                              {loadingAgent === m.id ? "Consultando MLS…" : "Ver teléfono del corredor"}
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-col sm:flex-row gap-1.5 flex-shrink-0">
                        <a href={mlsWhatsapp(m)} target="_blank" rel="noopener noreferrer"
                          className="text-center bg-[#25D366] hover:bg-[#1ebe57] text-white px-3 py-1.5 rounded-lg text-xs font-medium">WhatsApp</a>
                        <button onClick={() => addMlsToOptions(m)} disabled={added || addingMls === m.id}
                          className="border border-gray-200 hover:bg-gray-100 disabled:opacity-50 text-gray-700 px-3 py-1.5 rounded-lg text-xs font-medium">
                          {added ? "En opciones" : addingMls === m.id ? "..." : "+ Opciones"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Opciones enviadas al cliente */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <div className="flex items-start justify-between gap-3 mb-4 flex-wrap">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Opciones para el cliente</h2>
              <p className="text-xs text-gray-400 mt-0.5">Súbele propiedades con foto y descripción. El cliente marca cuáles quiere ver desde su link.</p>
            </div>
            <button
              onClick={() => { if (showPropForm) closePropForm(); else setShowPropForm(true); }}
              className="flex items-center gap-2 bg-blue-600 text-white hover:bg-blue-700 px-4 py-2 rounded-xl text-sm font-medium transition-colors"
            >
              <HiPlus className="w-4 h-4" /> {showPropForm ? "Cerrar" : "Agregar opción"}
            </button>
          </div>

          {/* Share link */}
          <div className="flex flex-wrap items-center gap-2 mb-4 p-3 bg-gray-50 rounded-xl border border-gray-100">
            <span className="text-xs text-gray-500 flex-1 min-w-0 truncate font-mono">{shareLink()}</span>
            <button onClick={copyShareLink} className="flex items-center gap-1.5 bg-white border border-gray-200 hover:bg-gray-100 text-gray-700 px-3 py-1.5 rounded-lg text-xs font-medium">
              <HiClipboardCopy className="w-4 h-4" /> Copiar
            </button>
            {client.phone && (
              <a
                href={`https://wa.me/${client.phone.replace(/\D/g, "")}?text=${encodeURIComponent(`Hola ${client.firstName}, te comparto algunas opciones que encontré para ti. Marca las que te interesen y coordino la visita:\n${shareLink()}`)}`}
                target="_blank" rel="noopener noreferrer"
                className="flex items-center gap-1.5 bg-[#25D366] text-white hover:bg-[#1ebe57] px-3 py-1.5 rounded-lg text-xs font-medium"
              >
                <HiExternalLink className="w-4 h-4" /> Enviar por WhatsApp
              </a>
            )}
          </div>

          {/* Add form */}
          {showPropForm && (
            <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 mb-5 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-gray-500 mb-1 block">Título *</label>
                  <input className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl" value={propForm.title} onChange={(e) => setPropForm((p) => ({ ...p, title: e.target.value }))} placeholder="Ej: Apartamento en Costa del Este, 2 rec" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-500 mb-1 block">Zona</label>
                  <input className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl" value={propForm.zona} onChange={(e) => setPropForm((p) => ({ ...p, zona: e.target.value }))} placeholder="Costa del Este" />
                </div>
                <div className="flex gap-2">
                  <div className="flex-1">
                    <label className="text-xs font-semibold text-gray-500 mb-1 block">Precio</label>
                    <input type="number" step="0.01" className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl" value={propForm.price} onChange={(e) => setPropForm((p) => ({ ...p, price: e.target.value }))} placeholder="0.00" />
                  </div>
                  <div className="w-24">
                    <label className="text-xs font-semibold text-gray-500 mb-1 block">Moneda</label>
                    <select className="w-full px-2 py-2 text-sm border border-gray-200 rounded-xl bg-white" value={propForm.currency} onChange={(e) => setPropForm((p) => ({ ...p, currency: e.target.value }))}>
                      {CURRENCIES.map((c) => <option key={c.value} value={c.value}>{c.value}</option>)}
                    </select>
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-gray-500 mb-1 block">Descripción</label>
                  <textarea rows={2} className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl" value={propForm.description} onChange={(e) => setPropForm((p) => ({ ...p, description: e.target.value }))} placeholder="Detalles: m², amenidades, etc." />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-gray-500 mb-1 block">Link (opcional)</label>
                  <input className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl" value={propForm.link} onChange={(e) => setPropForm((p) => ({ ...p, link: e.target.value }))} placeholder="https://..." />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-gray-500 mb-1 block">📍 Ubicación / Recorrido virtual (Google Maps)</label>
                  <input className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl" value={propForm.mapsLink} onChange={(e) => setPropForm((p) => ({ ...p, mapsLink: e.target.value }))} placeholder="https://maps.google.com/..." />
                  <p className="text-[11px] text-gray-400 mt-1">Pega el link de Google Maps. El cliente verá un botón para abrir la ubicación y hacer el recorrido virtual (Street View).</p>
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-gray-500 mb-1 block">Fotos</label>
                  <PhotoUploader photos={propForm.photos} onChange={(photos) => setPropForm((p) => ({ ...p, photos }))} maxPhotos={15} />
                </div>
              </div>
              <button onClick={addPropuesta} disabled={savingProp} className="bg-blue-600 text-white hover:bg-blue-700 px-5 py-2 rounded-xl text-sm font-medium disabled:opacity-50">
                {savingProp ? "Guardando..." : editingPropId ? "Actualizar opción" : "Guardar opción"}
              </button>
            </div>
          )}

          {/* List */}
          {propuestas.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-4">Aún no has agregado opciones.</p>
          ) : (
            <div className="space-y-2">
              {propuestas.map((p) => {
                const st = PROP_STATUS[p.status] || PROP_STATUS.PENDIENTE;
                let firstPhoto: string | undefined;
                try { firstPhoto = p.photos ? JSON.parse(p.photos)[0] : undefined; } catch { /* ignore */ }
                return (
                  <div key={p.id} className="flex items-center gap-3 p-2.5 rounded-xl border border-gray-100 hover:bg-gray-50 transition-colors">
                    {firstPhoto ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={firstPhoto} alt="" className="w-14 h-14 rounded-lg object-cover flex-shrink-0" />
                    ) : (
                      <div className="w-14 h-14 rounded-lg bg-gray-100 flex-shrink-0" />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-900 text-sm truncate">{p.title}</p>
                      <p className="text-xs text-gray-400 truncate">
                        {[p.zona, p.price != null ? formatCurrency(p.price, p.currency || "USD") : null].filter(Boolean).join(" · ")}
                      </p>
                    </div>
                    <span className={`text-[11px] font-semibold px-2 py-1 rounded-lg flex-shrink-0 ${st.color}`}>{st.label}</span>
                    <button onClick={() => editPropuesta(p)} className="text-gray-300 hover:text-blue-600 transition-colors flex-shrink-0">
                      <HiPencil className="w-4 h-4" />
                    </button>
                    <button onClick={() => deletePropuesta(p.id)} className="text-gray-300 hover:text-red-500 transition-colors flex-shrink-0">
                      <HiTrash className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Propiedades del cliente */}
        {client.ownedProperties.length > 0 && (
          <div className="bg-white rounded-xl shadow-sm p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Propiedades ({client.ownedProperties.length})</h2>
            <div className="space-y-2">
              {client.ownedProperties.map((prop) => (
                <Link key={prop.id} href={`/propiedades/${prop.id}`} className="flex items-center justify-between p-3 rounded-lg border border-gray-100 hover:bg-gray-50 transition-colors">
                  <div>
                    <p className="font-medium text-gray-900">{prop.title}</p>
                    <p className="text-sm text-gray-500">{getLabel(PROPERTY_TYPES, prop.propertyType)} · {prop.operationType}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium">{formatCurrency(prop.salePrice || prop.rentPrice, prop.currency)}</p>
                    <StatusBadge label={prop.status} colorClass="bg-gray-100 text-gray-600" />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Negocios */}
        {client.deals.length > 0 && (
          <div className="bg-white rounded-xl shadow-sm p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Negocios ({client.deals.length})</h2>
            <div className="space-y-2">
              {client.deals.map((deal) => (
                <Link key={deal.id} href={`/negocios/${deal.id}`} className="flex items-center justify-between p-3 rounded-lg border border-gray-100 hover:bg-gray-50 transition-colors">
                  <div>
                    <p className="font-medium text-gray-900">{deal.property?.title || "Sin propiedad"}</p>
                    <p className="text-sm text-gray-500">{deal.dealType}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium">{formatCurrency(deal.agreedPrice, deal.currency)}</p>
                    <StatusBadge label={deal.status} colorClass={getStatusColor([{ value: deal.status, color: deal.status === "CERRADO" ? "bg-green-100 text-green-800" : "bg-yellow-100 text-yellow-800" }], deal.status)} />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
        {/* Activity Timeline */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Historial de Actividad</h2>
          {/* Add activity */}
          <div className="flex gap-2 mb-5">
            <select
              className="px-3 py-2 text-sm border border-gray-200 rounded-xl bg-white"
              value={newActivity.type}
              onChange={(e) => setNewActivity((p) => ({ ...p, type: e.target.value }))}
            >
              {ACTIVITY_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
            <input
              className="flex-1 px-3 py-2 text-sm border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500"
              placeholder="Descripción de la actividad..."
              value={newActivity.description}
              onChange={(e) => setNewActivity((p) => ({ ...p, description: e.target.value }))}
              onKeyDown={(e) => e.key === "Enter" && addActivity()}
            />
            <button onClick={addActivity} disabled={savingActivity} className="bg-blue-600 text-white px-4 py-2 rounded-xl hover:bg-blue-700 disabled:opacity-50">
              <HiPlus className="w-5 h-5" />
            </button>
          </div>
          {/* Timeline */}
          {activities.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-4">Sin actividad registrada</p>
          ) : (
            <div className="space-y-3">
              {activities.map((act) => {
                const typeInfo = ACTIVITY_TYPES.find((t) => t.value === act.type);
                return (
                  <div key={act.id} className="flex items-start gap-3 group">
                    <span className={`text-xs font-semibold px-2 py-1 rounded-lg flex-shrink-0 ${typeInfo?.color || "bg-gray-100 text-gray-600"}`}>
                      {typeInfo?.label || act.type}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-gray-800">{act.description}</p>
                      <p className="text-[11px] text-gray-400 mt-0.5">
                        {formatDate(act.createdAt)}
                        {act.agent && <span> · por {act.agent}</span>}
                      </p>
                    </div>
                    <button onClick={() => deleteActivity(act.id)} className="opacity-0 group-hover:opacity-100 text-gray-300 hover:text-red-500 transition-all flex-shrink-0">
                      <HiTrash className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        isOpen={showDelete}
        onClose={() => setShowDelete(false)}
        onConfirm={handleDelete}
        title="Eliminar Cliente"
        message={`¿Estás seguro de que deseas eliminar a ${client.firstName} ${client.lastName}? Esta acción no se puede deshacer.`}
      />
    </div>
  );
}
