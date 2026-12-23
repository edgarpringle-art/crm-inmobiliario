"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { HiPhone } from "react-icons/hi";
import { waPhone } from "@/lib/phone";
import type { Contact } from "@/lib/closingContacts";

/** Dashboard notice: clients and owners of closed deals and no usable phone number. */
export default function MissingPhones() {
  const [missing, setMissing] = useState<Contact[]>([]);
  useEffect(() => {
    fetch("/api/resenas")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { contacts: Contact[] } | null) => setMissing((d?.contacts || []).filter((c) => !waPhone(c.phone))))
      .catch(() => {});
  }, []);
  if (!missing.length) return null;

  const names = missing.slice(0, 3).map((c) => c.name || "Propietario sin nombre").join(", ");
  const more = missing.length - 3;
  return (
    <Link href="/negocios/resenas?ver=sin-telefono"
      className="flex items-center gap-4 bg-amber-50 border border-amber-200 rounded-2xl p-4 mb-6 hover:bg-amber-100 transition-colors">
      <HiPhone className="w-6 h-6 text-amber-600 flex-shrink-0" />
      <span className="flex-1 min-w-0 text-sm text-amber-900">
        <b>{missing.length} {missing.length === 1 ? "persona" : "personas"} de negocios cerrados sin teléfono válido</b>
        <span className="block text-amber-800 mt-0.5">{names}{more > 0 ? ` y ${more} más` : ""}</span>
      </span>
      <span className="text-sm font-semibold text-amber-900 flex-shrink-0">Agregar →</span>
    </Link>
  );
}
