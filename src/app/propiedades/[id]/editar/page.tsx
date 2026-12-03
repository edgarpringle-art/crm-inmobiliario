"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import PageHeader from "@/components/PageHeader";
import FormField from "@/components/FormField";
import SearchableSelect from "@/components/SearchableSelect";
import { PROPERTY_TYPES, OPERATION_TYPES, PROPERTY_STATUSES, CURRENCIES } from "@/lib/constants";
import { getProvinces, getDistricts, getSectors } from "@/lib/locations";
import { HiPlus, HiTrash } from "react-icons/hi";
import PhotoUploader from "@/components/PhotoUploader";
import FileUploadButton from "@/components/FileUploadButton";
import SectorInput, { CorregimientoInput } from "@/components/SectorInput";
import { parseFeatures } from "@/lib/publicProperty";
import UnitModelsEditor from "@/components/UnitModelsEditor";
import { parseUnitModels, serializeUnitModels, rangeFromModels, type UnitModel } from "@/lib/unitModels";

interface PortalLink { name: string; url: string; }
const PORTAL_NAMES = ["Encuentra24", "Corotos", "SuperCasas", "Lamudi", "Inmobiliaria.com.do", "Otro"];

const inputClass = "w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500";
const checkboxClass = "w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500";

interface PersonOption { id: string; firstName: string; lastName: string }

const amenities = [
  { field: "hasPool", label: "Piscina" }, { field: "hasGym", label: "Gimnasio" },
  { field: "hasElevator", label: "Ascensor" }, { field: "hasSecurity", label: "Seguridad" },
  { field: "hasGenerator", label: "Planta Eléctrica" }, { field: "hasFurniture", label: "Amueblado" },
  { field: "hasAppliances", label: "Línea Blanca" },
  { field: "hasAC", label: "Aires" }, { field: "hasBalcony", label: "Balcón" },
  { field: "hasGarden", label: "Jardín" },
];

// Districts of a province; if the saved province isn't in the list (old spelling), offer all districts.
function districtsFor(province: string): string[] {
  const d = getDistricts(province);
  return d.length ? d : getDistricts();
}

// Keeps a saved value selectable even when it isn't in the predefined list.
function withSaved(options: string[], saved: string): string[] {
  return saved && !options.includes(saved) ? [saved, ...options] : options;
}

export default function EditarPropiedadPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = React.use(params);
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [clients, setClients] = useState<PersonOption[]>([]);
  const [provinces, setProvinces] = useState<string[]>([]);
  const [districts, setDistricts] = useState<string[]>([]);
  const [sectors, setSectors] = useState<string[]>([]);
  const [photos, setPhotos] = useState<string[]>([]);
  const [featuresText, setFeaturesText] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [brochureUrl, setBrochureUrl] = useState("");
  const [noMortgage, setNoMortgage] = useState(false);
  const [portalLinks, setPortalLinks] = useState<PortalLink[]>([]);
  const [newPortal, setNewPortal] = useState({ name: "Encuentra24", url: "" });
  const [form, setForm] = useState({
    title: "", propertyType: "APARTAMENTO", operationType: "VENTA", status: "DISPONIBLE",
    address: "", sector: "", corregimiento: "", city: "", state: "", country: "Panamá", referencePoint: "",
    salePrice: "", rentPrice: "", currency: "USD", maintenanceFee: "",
    area: "", landArea: "", bedrooms: "", bathrooms: "", parkingSpots: "", floors: "", yearBuilt: "",
    hasPool: false, hasGym: false, hasElevator: false, hasSecurity: false, hasGenerator: false,
    hasFurniture: false, hasAppliances: false, hasAC: false, hasBalcony: false, hasGarden: false,
    ownerId: "", ownerName: "", ownerPhone: "",
    driveLink: "", description: "", notes: "",
    isNewProject: false, developerName: "", deliveryDate: "", salePriceMax: "", areaMax: "",
  });
  const [models, setModels] = useState<UnitModel[]>([]);

  useEffect(() => {
    Promise.all([
      fetch(`/api/properties/${id}`).then((r) => r.json()),
      fetch("/api/clients").then((r) => r.json()),
    ]).then(([data, clientsData]) => {
      setClients(Array.isArray(clientsData) ? clientsData : []);
      setForm({
        title: data.title || "", propertyType: data.propertyType, operationType: data.operationType, status: data.status,
        address: data.address || "", sector: data.sector || "", corregimiento: data.corregimiento || "", city: data.city || "",
        state: data.state || "", country: data.country || "Panamá", referencePoint: data.referencePoint || "",
        salePrice: data.salePrice?.toString() || "", rentPrice: data.rentPrice?.toString() || "",
        currency: data.currency || "USD", maintenanceFee: data.maintenanceFee?.toString() || "",
        area: data.area?.toString() || "", landArea: data.landArea?.toString() || "",
        bedrooms: data.bedrooms?.toString() || "", bathrooms: data.bathrooms?.toString() || "",
        parkingSpots: data.parkingSpots?.toString() || "", floors: data.floors?.toString() || "",
        yearBuilt: data.yearBuilt?.toString() || "",
        hasPool: !!data.hasPool, hasGym: !!data.hasGym, hasElevator: !!data.hasElevator,
        hasSecurity: !!data.hasSecurity, hasGenerator: !!data.hasGenerator, hasFurniture: !!data.hasFurniture,
        hasAppliances: !!data.hasAppliances,
        hasAC: !!data.hasAC, hasBalcony: !!data.hasBalcony, hasGarden: !!data.hasGarden,
        ownerId: data.ownerId || "", ownerName: data.ownerName || "", ownerPhone: data.ownerPhone || "",
        driveLink: data.driveLink || "", description: data.description || "", notes: data.notes || "",
        isNewProject: !!data.isNewProject, developerName: data.developerName || "", deliveryDate: data.deliveryDate || "",
        salePriceMax: data.salePriceMax?.toString() || "", areaMax: data.areaMax?.toString() || "",
      });
      setModels(parseUnitModels(data.unitModels));
      if (data.portalLinks) { try { setPortalLinks(JSON.parse(data.portalLinks)); } catch { /* ignore */ } }
      if (data.photos) { try { setPhotos(JSON.parse(data.photos)); } catch { /* ignore */ } }
      if (data.features) { try { setFeaturesText((JSON.parse(data.features) as string[]).join(String.fromCharCode(10))); } catch { /* ignore */ } }
      setVideoUrl(data.videoUrl || "");
      setBrochureUrl(data.brochureUrl || "");
      setNoMortgage(!!data.noMortgage);
      setProvinces(getProvinces());
      // Fill the cascades for the saved location (they used to load only after changing the province).
      if (data.state) setDistricts(districtsFor(data.state));
      if (data.city) setSectors(getSectors(data.city));
      setLoading(false);
    });
  }, [id]);

  function update(field: string, value: string | boolean) {
    setForm((prev) => ({ ...prev, [field]: value }));

    if (field === "state" && typeof value === "string") {
      setDistricts(districtsFor(value));
      setSectors([]);
      setForm((prev) => ({ ...prev, city: "", corregimiento: "", sector: "" }));
    }
    if (field === "city" && typeof value === "string") {
      setSectors(getSectors(value));
      setForm((prev) => ({ ...prev, sector: "", corregimiento: "" }));
    }
  }

  // Project ranges: manual "desde/hasta" win; empty ones are filled from the models.
  function projectRange() {
    if (!form.isNewProject) return { salePriceMax: null, areaMax: null, unitModels: null };
    const toNum = (v: string) => { const n = parseFloat(v); return Number.isFinite(n) ? n : null; };
    const r = rangeFromModels(models);
    const beds = models.map((m) => parseInt(m.bedrooms)).filter((n) => Number.isFinite(n));
    return {
      salePrice: toNum(form.salePrice) ?? r.priceMin,
      salePriceMax: toNum(form.salePriceMax) ?? r.priceMax,
      area: toNum(form.area) ?? r.areaMin,
      areaMax: toNum(form.areaMax) ?? r.areaMax,
      bedrooms: toNum(form.bedrooms) ?? (beds.length ? Math.min(...beds) : null),
      unitModels: serializeUnitModels(models),
    };
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const body = {
        ...form,
        salePrice: form.salePrice ? parseFloat(form.salePrice) : null,
        rentPrice: form.rentPrice ? parseFloat(form.rentPrice) : null,
        maintenanceFee: form.maintenanceFee ? parseFloat(form.maintenanceFee) : null,
        area: form.area ? parseFloat(form.area) : null,
        landArea: form.landArea ? parseFloat(form.landArea) : null,
        bedrooms: form.bedrooms ? parseInt(form.bedrooms) : null,
        bathrooms: form.bathrooms ? parseInt(form.bathrooms) : null,
        parkingSpots: form.parkingSpots ? parseInt(form.parkingSpots) : null,
        floors: form.floors ? parseInt(form.floors) : null,
        yearBuilt: form.yearBuilt ? parseInt(form.yearBuilt) : null,
        ownerId: form.ownerId || null, ownerName: form.ownerName || null, ownerPhone: form.ownerPhone || null,
        address: form.address || null, sector: form.sector || null, corregimiento: form.corregimiento || null, city: form.city || null,
        state: form.state || null, referencePoint: form.referencePoint || null,
        driveLink: form.driveLink || null, description: form.description || null, notes: form.notes || null,
        portalLinks: portalLinks.length > 0 ? JSON.stringify(portalLinks) : null,
        photos: photos.length > 0 ? JSON.stringify(photos) : null,
        features: parseFeatures(featuresText),
        videoUrl: videoUrl.trim() || null,
        brochureUrl: brochureUrl.trim() || null,
        noMortgage: noMortgage ? 1 : 0,
        isNewProject: form.isNewProject ? 1 : 0,
        developerName: form.developerName.trim() || null,
        deliveryDate: form.deliveryDate.trim() || null,
        ...projectRange(),
      };
      const res = await fetch(`/api/properties/${id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (!res.ok) throw new Error("Error");
      toast.success("Propiedad actualizada");
      router.push(`/propiedades/${id}`);
    } catch { toast.error("Error al actualizar"); }
    finally { setSaving(false); }
  }

  if (loading) return <div className="flex justify-center py-12"><div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-200 border-t-blue-600" /></div>;

  return (
    <div>
      <PageHeader title="Editar Propiedad" />
      <form onSubmit={handleSubmit} className="space-y-6 max-w-4xl">
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Información Básica</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField label="Título" required><input className={inputClass} value={form.title} onChange={(e) => update("title", e.target.value)} /></FormField>
            <FormField label="Tipo" required><select className={inputClass} value={form.propertyType} onChange={(e) => update("propertyType", e.target.value)}>{PROPERTY_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}</select></FormField>
            <FormField label="Operación" required><select className={inputClass} value={form.operationType} onChange={(e) => update("operationType", e.target.value)}>{OPERATION_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}</select></FormField>
            <FormField label="Estado"><select className={inputClass} value={form.status} onChange={(e) => update("status", e.target.value)}>{PROPERTY_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</select></FormField>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6">
          <label className="flex items-center gap-2 cursor-pointer mb-1">
            <input type="checkbox" className={checkboxClass} checked={form.isNewProject} onChange={(e) => update("isNewProject", e.target.checked)} />
            <span className="text-base font-semibold text-gray-900">Proyecto nuevo de promotora</span>
          </label>
          <p className="text-xs text-gray-500 mb-4">Aparece mezclado con las demás propiedades y también en la categoría &quot;Proyectos Nuevos&quot;.</p>
          {form.isNewProject && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField label="Promotora / Desarrollador"><input className={inputClass} value={form.developerName} onChange={(e) => update("developerName", e.target.value)} placeholder="Ej: Grupo Los Pueblos" /></FormField>
              <FormField label="Entrega (texto libre)"><input className={inputClass} value={form.deliveryDate} onChange={(e) => update("deliveryDate", e.target.value)} placeholder="Ej: 2027, Entrega inmediata, Fase 2" /></FormField>
              <FormField label="Precio desde"><input type="number" className={inputClass} value={form.salePrice} onChange={(e) => update("salePrice", e.target.value)} placeholder="Ej: 294500" /></FormField>
              <FormField label="Precio hasta"><input type="number" className={inputClass} value={form.salePriceMax} onChange={(e) => update("salePriceMax", e.target.value)} placeholder="Ej: 1043250" /></FormField>
              <FormField label="m² desde"><input type="number" step="any" className={inputClass} value={form.area} onChange={(e) => update("area", e.target.value)} placeholder="Ej: 62" /></FormField>
              <FormField label="m² hasta"><input type="number" step="any" className={inputClass} value={form.areaMax} onChange={(e) => update("areaMax", e.target.value)} placeholder="Ej: 206" /></FormField>
              <div className="md:col-span-2 pt-2 border-t border-gray-100">
                <UnitModelsEditor models={models} onChange={setModels} />
              </div>
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Ubicación</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField label="Dirección"><input className={inputClass} value={form.address} onChange={(e) => update("address", e.target.value)} /></FormField>
            <FormField label="Provincia">
              <select className={inputClass} value={form.state} onChange={(e) => update("state", e.target.value)}>
                <option value="">Seleccionar...</option>
                {withSaved(provinces, form.state).map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </FormField>
            <FormField label="Distrito">
              <select className={inputClass} value={form.city} onChange={(e) => update("city", e.target.value)} disabled={!form.state}>
                <option value="">Seleccionar...</option>
                {withSaved(districts, form.city).map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </FormField>
            <FormField label="Corregimiento">
              <CorregimientoInput className={inputClass} value={form.corregimiento} onChange={(v) => update("corregimiento", v)}
                district={form.city} province={form.state} />
            </FormField>
            <FormField label="Barrio / Urbanización">
              <SectorInput className={inputClass} value={form.sector} onChange={(v) => update("sector", v)}
                district={form.city} province={form.state} corregimiento={form.corregimiento} baseSectors={sectors} />
            </FormField>
            <FormField label="País"><input className={inputClass} value={form.country} onChange={(e) => update("country", e.target.value)} disabled /></FormField>
            <FormField label="Referencia"><input className={inputClass} value={form.referencePoint} onChange={(e) => update("referencePoint", e.target.value)} /></FormField>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Precios</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {!form.isNewProject && <FormField label="Precio Venta"><input type="number" className={inputClass} value={form.salePrice} onChange={(e) => update("salePrice", e.target.value)} /></FormField>}
            <FormField label="Precio Alquiler"><input type="number" className={inputClass} value={form.rentPrice} onChange={(e) => update("rentPrice", e.target.value)} /></FormField>
            <FormField label="Moneda"><select className={inputClass} value={form.currency} onChange={(e) => update("currency", e.target.value)}>{CURRENCIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}</select></FormField>
            <FormField label="Mantenimiento"><input type="number" className={inputClass} value={form.maintenanceFee} onChange={(e) => update("maintenanceFee", e.target.value)} /></FormField>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Características</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {!form.isNewProject && <FormField label="Área (m²)"><input type="number" className={inputClass} value={form.area} onChange={(e) => update("area", e.target.value)} /></FormField>}
            <FormField label="Terreno (m²)"><input type="number" className={inputClass} value={form.landArea} onChange={(e) => update("landArea", e.target.value)} /></FormField>
            <FormField label="Habitaciones"><input type="number" className={inputClass} value={form.bedrooms} onChange={(e) => update("bedrooms", e.target.value)} /></FormField>
            <FormField label="Baños"><input type="number" className={inputClass} value={form.bathrooms} onChange={(e) => update("bathrooms", e.target.value)} /></FormField>
            <FormField label="Parqueos"><input type="number" className={inputClass} value={form.parkingSpots} onChange={(e) => update("parkingSpots", e.target.value)} /></FormField>
            <FormField label="Niveles"><input type="number" className={inputClass} value={form.floors} onChange={(e) => update("floors", e.target.value)} /></FormField>
            <FormField label="Año"><input type="number" className={inputClass} value={form.yearBuilt} onChange={(e) => update("yearBuilt", e.target.value)} /></FormField>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Amenidades</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {amenities.map((a) => (
              <label key={a.field} className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" className={checkboxClass} checked={form[a.field as keyof typeof form] as boolean} onChange={(e) => update(a.field, e.target.checked)} />
                <span className="text-sm text-gray-700">{a.label}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Propietario</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField label="Propietario (Cliente)">
              <SearchableSelect
                className={inputClass}
                value={form.ownerId}
                onChange={(v) => update("ownerId", v)}
                placeholder="Sin vincular"
                options={clients.map((c) => ({ value: c.id, label: `${c.firstName} ${c.lastName}`.trim() }))}
              />
            </FormField>
            <div />
            <FormField label="Nombre Propietario"><input className={inputClass} value={form.ownerName} onChange={(e) => update("ownerName", e.target.value)} /></FormField>
            <FormField label="Teléfono Propietario"><input className={inputClass} value={form.ownerPhone} onChange={(e) => update("ownerPhone", e.target.value)} /></FormField>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Portales Inmobiliarios</h2>
          {portalLinks.length > 0 && (
            <div className="space-y-2 mb-4">
              {portalLinks.map((p, i) => (
                <div key={i} className="flex items-center gap-2 p-2 bg-indigo-50 rounded-lg border border-indigo-100">
                  <span className="text-sm font-medium text-indigo-700 w-32 flex-shrink-0">{p.name}</span>
                  <span className="text-xs text-gray-500 flex-1 truncate">{p.url}</span>
                  <button type="button" onClick={() => setPortalLinks((prev) => prev.filter((_, j) => j !== i))} className="text-red-400 hover:text-red-600"><HiTrash className="w-4 h-4" /></button>
                </div>
              ))}
            </div>
          )}
          <div className="flex gap-2">
            <select className={`${inputClass} w-40 flex-shrink-0`} value={newPortal.name} onChange={(e) => setNewPortal((p) => ({ ...p, name: e.target.value }))}>
              {PORTAL_NAMES.map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
            <input className={inputClass} placeholder="URL del listing" value={newPortal.url} onChange={(e) => setNewPortal((p) => ({ ...p, url: e.target.value }))} />
            <button type="button" onClick={() => { if (newPortal.url) { setPortalLinks((prev) => [...prev, { ...newPortal }]); setNewPortal((p) => ({ ...p, url: "" })); } }} className="bg-indigo-600 text-white px-3 py-2 rounded-lg hover:bg-indigo-700 flex-shrink-0"><HiPlus className="w-5 h-5" /></button>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Fotos</h2>
          <PhotoUploader photos={photos} onChange={setPhotos} maxPhotos={30} />
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Documentación</h2>
          <div className="grid grid-cols-1 gap-4">
            <FormField label="Link Google Drive"><input className={inputClass} value={form.driveLink} onChange={(e) => update("driveLink", e.target.value)} /></FormField>
            <FormField label="Descripción"><textarea className={inputClass} rows={3} value={form.description} onChange={(e) => update("description", e.target.value)} /></FormField>
            <FormField label="Características adicionales (una por línea — se muestran en la web)"><textarea className={inputClass} rows={4} value={featuresText} onChange={(e) => setFeaturesText(e.target.value)} placeholder="Ej: Cuarto de servicio, Vista al mar, Acepta mascotas" /></FormField>
            <FormField label="Video (YouTube)"><input className={inputClass} value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} placeholder="https://youtube.com/watch?v=..." /></FormField>
            <FormField label="Catálogo PDF descargable (se muestra en la web)">
              <div className="flex flex-col sm:flex-row gap-2 sm:items-start">
                <input className={inputClass} value={brochureUrl} onChange={(e) => setBrochureUrl(e.target.value)} placeholder="Sube el PDF o pega un link https://..." />
                <FileUploadButton onUploaded={(url) => { setBrochureUrl(url); toast.success("PDF subido — recuerda guardar"); }} />
              </div>
              {brochureUrl && <a href={brochureUrl} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block text-xs text-blue-600 hover:underline">Ver catálogo actual</a>}
            </FormField>
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input type="checkbox" className={checkboxClass} checked={noMortgage} onChange={(e) => setNoMortgage(e.target.checked)} />
              No aplica para hipoteca (ocultar calculadora en la web)
            </label>
            <FormField label="Notas adicionales (se muestran en la web)"><textarea className={inputClass} rows={2} value={form.notes} onChange={(e) => update("notes", e.target.value)} placeholder="Ej: Remodelado, vista al mar, acepta mascotas." /></FormField>
          </div>
        </div>

        <div className="flex gap-3">
          <button type="submit" disabled={saving} className="bg-blue-600 text-white hover:bg-blue-700 px-6 py-2 rounded-lg font-medium transition-colors disabled:opacity-50">{saving ? "Guardando..." : "Actualizar Propiedad"}</button>
          <button type="button" onClick={() => router.push(`/propiedades/${id}`)} className="bg-gray-100 text-gray-700 hover:bg-gray-200 px-6 py-2 rounded-lg font-medium transition-colors">Cancelar</button>
        </div>
      </form>
    </div>
  );
}
