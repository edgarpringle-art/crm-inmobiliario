"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { HiClipboardList } from "react-icons/hi";
import { waPhone } from "@/lib/phone";
import type { PendingData as Data } from "@/lib/pendingData";

/** Dashboard notice: data still missing in closed deals. */
export default function PendingData() {
  const [data, setData] = useState<Data | null>(null);
  useEffect(() => {
    fetch("/api/pendientes").then((r) => (r.ok ? r.json() : null)).then(setData).catch(() => {});
  }, []);
  if (!data || !(data.contacts.length + data.deals.length)) return null;

  const deals = (gap: Data["deals"][number]["missing"][number]) => data.deals.filter((d) => d.missing.includes(gap)).length;
  const counts: [number, string][] = [
    [data.contacts.filter((c) => !c.email?.trim()).length, "sin correo"],
    [data.contacts.filter((c) => !waPhone(c.phone)).length, "sin teléfono"],
    [deals("property"), "sin propiedad"],
    [deals("drive"), "sin Google Drive"],
    [deals("client"), "sin cliente"],
    [deals("owner"), "sin propietario"],
  ];
  return (
    <Link href="/negocios/pendientes"
      className="flex items-center gap-4 bg-amber-50 border border-amber-200 rounded-2xl p-4 mb-6 hover:bg-amber-100 transition-colors">
      <HiClipboardList className="w-6 h-6 text-amber-600 flex-shrink-0" />
      <span className="flex-1 min-w-0 text-sm text-amber-900">
        <b>Datos por completar en negocios cerrados</b>
        <span className="block text-amber-800 mt-0.5">{counts.filter(([n]) => n).map(([n, label]) => `${n} ${label}`).join(" · ")}</span>
      </span>
      <span className="text-sm font-semibold text-amber-900 flex-shrink-0">Completar →</span>
    </Link>
  );
}
