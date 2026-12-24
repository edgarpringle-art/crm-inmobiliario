// DRAFTS — legal/tax copy waiting for approval by PanamaInmo's attorney.
// They are shown only outside production (see guideText() in guides.ts). To publish an approved draft,
// move its text into GUIDES in guides.ts and delete it here.
// Everything here restates what the published guides already say; open questions are marked TODO.
import type { GuideText } from "./guides";
import type { Lang } from "./i18n";

export const GUIDE_DRAFTS: Record<string, Record<Lang, GuideText>> = {
  "impuestos-al-vender-una-propiedad": {
    es: {
      title: "Impuestos al vender una propiedad en Panamá",
      seoTitle: "Impuestos al vender una propiedad en Panamá ({year}): 2% y 3%",
      seoDesc: "Al vender pagas 2% de impuesto de transferencia y un adelanto de 3% sobre la ganancia de capital (10%). Cómo se calculan, quién paga y un ejemplo con cifras.",
      summary: "En resumen: al vender se paga un 2% de impuesto de transferencia y un 3% como adelanto del impuesto sobre la ganancia de capital. Ambos se calculan sobre el mayor entre el precio de venta y el valor catastral.",
      sections: [
        { h: "Qué se paga al vender", table: {
          head: ["Impuesto", "Tasa", "Se calcula sobre"],
          rows: [
            ["Transferencia de bienes inmuebles", "2%", "El mayor entre el precio de venta y el valor catastral"],
            ["Adelanto de ganancia de capital", "3%", "El mayor entre el precio de venta y el valor catastral"],
            ["Ganancia de capital", "10%", "La ganancia real: precio de venta menos costo de compra y mejoras documentadas"],
          ],
        } },
        { h: "Impuesto de transferencia (2%)", p: [
          "Se paga el 2% sobre el mayor entre el precio de venta y el valor catastral actualizado de la propiedad. Normalmente lo asume el vendedor y debe estar pagado antes de inscribir la escritura.",
        ] },
        { h: "Ganancia de capital", p: [
          "La ganancia (precio de venta menos el costo de adquisición y mejoras documentadas) paga un 10% de impuesto sobre la renta.",
          "Al vender, se adelanta un 3% sobre el mayor entre el precio de venta y el valor catastral. Ese 3% puede tomarse como pago definitivo; si es mayor que el 10% de la ganancia real, el vendedor puede gestionar la diferencia ante la DGI.",
        ] },
        { h: "Ejemplo de cálculo", p: [
          "Una casa se vende en $200,000. Su valor catastral es $150,000. El dueño la compró por $140,000 y tiene comprobantes de $20,000 en mejoras. Como el precio de venta es mayor que el valor catastral, los impuestos se calculan sobre $200,000.",
        ], table: {
          head: ["Concepto", "Cálculo", "Monto"],
          rows: [
            ["Impuesto de transferencia", "2% de $200,000", "$4,000"],
            ["Adelanto de ganancia de capital", "3% de $200,000", "$6,000"],
            ["Total que se paga al vender", "$4,000 + $6,000", "$10,000"],
            ["Ganancia real", "$200,000 − $140,000 − $20,000", "$40,000"],
            ["10% de la ganancia real", "10% de $40,000", "$4,000"],
            ["Diferencia que puede gestionar ante la DGI", "$6,000 − $4,000", "$2,000"],
          ],
        } },
        { h: "Impuesto de inmueble", p: [
          "Mientras eres dueño pagas el impuesto de inmueble anual. La vivienda principal registrada como tal tiene una exención sobre los primeros tramos de valor y tasas progresivas por encima; las demás propiedades pagan tasas progresivas según su valor catastral.",
          "Para vender necesitas el paz y salvo de este impuesto.",
        ] },
        { h: "Antes de poner en venta", list: [
          "Reúne la escritura de compra y los comprobantes de mejoras: reducen la ganancia gravable.",
          "Solicita el certificado del Registro Público para detectar gravámenes a tiempo.",
          "Si hay hipoteca, pide al banco la carta de saldo para cancelarla al cierre.",
        ] },
      ],
      faq: [
        { q: "¿Qué impuestos se pagan al vender una casa?", a: "El impuesto de transferencia (2%) y un adelanto del 3% por la ganancia de capital. Además, debes estar al día con el impuesto de inmueble, porque necesitas el paz y salvo para vender." },
        { q: "¿Cuánto se paga de impuesto por vender un terreno?", a: "El 2% de transferencia más el 3% de adelanto, sobre el mayor entre el precio de venta y el valor catastral. Por ejemplo, un terreno que se vende en $60,000 con un valor catastral menor paga $1,200 más $1,800: $3,000 en total. [TODO abogada: confirmar que no hay un trato distinto para terrenos.]" },
        { q: "¿Se puede vender una propiedad por debajo del valor catastral?", a: "Los impuestos se calculan sobre el mayor de los dos valores, así que vender por debajo del valor catastral no los reduce: se pagan sobre el valor catastral. [TODO abogada: confirmar si hay restricciones para vender por debajo de ese valor.]" },
      ],
    },
    en: {
      title: "Taxes when selling property in Panama",
      seoTitle: "Taxes When Selling Property in Panama ({year}): 2% + 3%",
      seoDesc: "Sellers pay a 2% transfer tax and a 3% advance on the 10% capital gains tax. How each is calculated, who pays it and a worked example with figures.",
      summary: "In short: sellers pay a 2% transfer tax and a 3% advance on the capital gains tax. Both are calculated on the higher of the sale price and the cadastral value.",
      sections: [
        { h: "What you pay when you sell", table: {
          head: ["Tax", "Rate", "Calculated on"],
          rows: [
            ["Real estate transfer tax", "2%", "The higher of the sale price and the cadastral value"],
            ["Capital gains advance", "3%", "The higher of the sale price and the cadastral value"],
            ["Capital gains", "10%", "The actual gain: sale price minus purchase cost and documented improvements"],
          ],
        } },
        { h: "Transfer tax (2%)", p: [
          "2% is paid on the higher of the sale price and the property's updated cadastral value. The seller usually pays it, and it must be paid before the deed is registered.",
        ] },
        { h: "Capital gains", p: [
          "The gain (sale price minus purchase cost and documented improvements) pays 10% income tax.",
          "At the sale, 3% of the higher of the sale price and the cadastral value is paid in advance. That 3% can be taken as the final payment; if it exceeds 10% of the actual gain, the seller can claim the difference with the tax authority (DGI).",
        ] },
        { h: "Worked example", p: [
          "A house sells for $200,000. Its cadastral value is $150,000. The owner bought it for $140,000 and has receipts for $20,000 in improvements. Since the sale price is higher than the cadastral value, the taxes are calculated on $200,000.",
        ], table: {
          head: ["Item", "Calculation", "Amount"],
          rows: [
            ["Transfer tax", "2% of $200,000", "$4,000"],
            ["Capital gains advance", "3% of $200,000", "$6,000"],
            ["Total paid at the sale", "$4,000 + $6,000", "$10,000"],
            ["Actual gain", "$200,000 − $140,000 − $20,000", "$40,000"],
            ["10% of the actual gain", "10% of $40,000", "$4,000"],
            ["Difference the seller can claim with the DGI", "$6,000 − $4,000", "$2,000"],
          ],
        } },
        { h: "Annual property tax", p: [
          "While you own it you pay annual property tax. A registered primary residence is exempt on the first value bracket and pays progressive rates above it; other properties pay progressive rates on their cadastral value.",
          "You need a property-tax clearance letter to sell.",
        ] },
        { h: "Before listing", list: [
          "Gather your purchase deed and receipts for improvements: they reduce the taxable gain.",
          "Request the Public Registry certificate to spot liens early.",
          "If there is a mortgage, ask the bank for the payoff letter to release it at closing.",
        ] },
      ],
      faq: [
        { q: "What taxes do you pay when selling a house?", a: "The transfer tax (2%) and a 3% advance on capital gains. You must also be up to date with the annual property tax, because you need the clearance letter to sell." },
        { q: "How much tax do you pay when selling land?", a: "The 2% transfer tax plus the 3% advance, on the higher of the sale price and the cadastral value. For example, land sold for $60,000 with a lower cadastral value pays $1,200 plus $1,800: $3,000 in total. [TODO attorney: confirm land is not treated differently.]" },
        { q: "Can you sell a property below its cadastral value?", a: "Taxes are calculated on the higher of the two values, so selling below the cadastral value does not reduce them: they are paid on the cadastral value. [TODO attorney: confirm whether there are restrictions on selling below that value.]" },
      ],
    },
  },
  "titulo-de-propiedad-vs-derechos-posesorios": {
    es: {
      title: "Derechos posesorios en Panamá: qué son y diferencias con el título",
      seoTitle: "Derechos posesorios en Panamá: qué son y diferencias con el título",
      seoDesc: "Qué es un derecho posesorio sobre un terreno, en qué se diferencia del título inscrito, por qué el banco no lo financia, cómo titular ante ANATI y qué revisar antes de pagar.",
      summary: "Un derecho posesorio sobre un terreno es la posesión de una tierra que no tiene título inscrito: quien la ocupa puede usarla y solicitar su titulación, pero no es el dueño registrado.",
      sections: [
        { h: "Qué son los derechos posesorios de un terreno", p: [
          "Es la posesión de un terreno sin título inscrito: quien lo ocupa tiene derecho a usarlo y a solicitar su titulación, pero no es dueño registrado. Es común en zonas rurales y costeras.",
          "Los bancos normalmente no financian estas propiedades y la compra depende de documentos privados, por lo que el riesgo de conflictos con vecinos o terceros es mayor.",
        ] },
        { h: "Qué es el título de propiedad", p: [
          "Es la propiedad plena, inscrita en el Registro Público con un número de finca. Se puede vender, hipotecar y heredar con total seguridad jurídica, y los bancos la aceptan como garantía.",
        ] },
        { h: "Diferencias entre título y derecho posesorio", table: {
          head: ["", "Título de propiedad", "Derecho posesorio"],
          rows: [
            ["Inscripción", "Registro Público, con número de finca", "Sin título inscrito"],
            ["Quién es el dueño", "El titular registrado", "El ocupante no es dueño registrado"],
            ["Financiamiento", "Los bancos lo aceptan como garantía", "Los bancos normalmente no lo financian"],
            ["Documentos de compra", "Escritura pública inscrita", "Documentos privados"],
            ["Riesgo de conflictos", "Menor", "Mayor, con vecinos o terceros"],
          ],
        } },
        { h: "¿Se puede titular?", p: [
          "En muchos casos sí, mediante un trámite ante la Autoridad Nacional de Administración de Tierras (ANATI) con planos, inspección y publicaciones. Puede tomar meses y no todas las tierras son titulables (por ejemplo, playas, manglares y otras áreas de dominio público).",
        ] },
        { h: "Antes de comprar un terreno", list: [
          "Pide el número de finca y verifica el certificado en el Registro Público.",
          "Si son derechos posesorios, revisa la cadena de documentos, el plano y la situación ante ANATI.",
          "Confirma accesos, servidumbres y que el terreno no esté en zona de dominio público o protegida.",
        ] },
      ],
    },
    en: {
      title: "Possessory rights in Panama: what they are and how they differ from title",
      seoTitle: "Possessory Rights in Panama: What They Are vs. Titled Property",
      seoDesc: "What possessory rights over land are in Panama, how they differ from registered title, why banks will not finance them, how to title with ANATI and what to check first.",
      summary: "A possessory right over land is the possession of land that has no registered title: the occupant may use it and apply for title, but is not the registered owner.",
      sections: [
        { h: "What possessory rights over land are", p: [
          "Possession of land without a registered title: the occupant may use it and apply for title, but is not the registered owner. It is common in rural and coastal areas.",
          "Banks usually don't finance these properties and the purchase relies on private documents, so the risk of disputes with neighbors or third parties is higher.",
        ] },
        { h: "What titled property is", p: [
          "Full ownership registered at the Public Registry under a property number (finca). It can be sold, mortgaged and inherited with full legal certainty, and banks accept it as collateral.",
        ] },
        { h: "Title vs. possessory rights", table: {
          head: ["", "Titled property", "Possessory rights"],
          rows: [
            ["Registration", "Public Registry, with a finca number", "No registered title"],
            ["Who the owner is", "The registered owner", "The occupant is not the registered owner"],
            ["Financing", "Banks accept it as collateral", "Banks usually don't finance it"],
            ["Purchase documents", "Registered public deed", "Private documents"],
            ["Risk of disputes", "Lower", "Higher, with neighbors or third parties"],
          ],
        } },
        { h: "Can it be titled?", p: [
          "Often yes, through a process with the National Land Administration Authority (ANATI) involving surveys, inspection and public notices. It can take months, and not all land can be titled (for example beaches, mangroves and other public-domain areas).",
        ] },
        { h: "Before buying land", list: [
          "Ask for the finca number and check the certificate at the Public Registry.",
          "With possessory rights, review the chain of documents, the survey and the status with ANATI.",
          "Confirm access, easements and that the land is not in a public-domain or protected area.",
        ] },
      ],
    },
  },
};
