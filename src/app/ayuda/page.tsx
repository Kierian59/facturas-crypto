import type { Metadata } from "next";
import Link from "next/link";
import { PageTitle } from "@/components/ui";
import { AEAT_LINKS } from "@/lib/aeat";

export const metadata: Metadata = {
  title: "Ayuda · Declarar tus criptos a Hacienda · SINFISCA",
  description:
    "Guía paso a paso para autónomos cobrados en crypto: facturas en EUR, modelos 303 y 130, Renta, modelo 721 y documentos a conservar.",
};

const LINKS = {
  ...AEAT_LINKS,
  sede: "https://sede.agenciatributaria.gob.es/",
  renta: "https://sede.agenciatributaria.gob.es/Sede/Renta.html",
  rentaManual:
    "https://sede.agenciatributaria.gob.es/Sede/ayuda/manuales-videos-folletos/manuales-practicos/irpf-2025/c11-ganancias-perdidas-patrimoniales/monedas-virtuales.html",
  rentaWebCrypto:
    "https://sede.agenciatributaria.gob.es/Sede/Ayuda/25Presentacion/100/7_6_6_2/ganancias_perdidas_monedas_virtuales.html",
  modelo721: "https://sede.agenciatributaria.gob.es/Sede/procedimientos/GI55.shtml",
  modelo721Faq:
    "https://sede.agenciatributaria.gob.es/Sede/todas-gestiones/impuestos-tasas/declaraciones-informativas/modelo-721-decla-sobre-monedas-extranjero/preguntas-frecuentes-sobre-modelo-721.html",
  modelo721Plazo:
    "https://sede.agenciatributaria.gob.es/Sede/todas-gestiones/impuestos-tasas/declaraciones-informativas/modelo-721-decla-sobre-monedas-extranjero/plazos-presentacion.html",
  modelo721Ayuda:
    "https://sede.agenciatributaria.gob.es/Sede/ayuda/consultas-informaticas/declaraciones-informativas-ayuda-tecnica/modelos-349-720/modelo-721.html",
  modelo303Proc: "https://sede.agenciatributaria.gob.es/Sede/procedimientos/G414.shtml",
  modelos172173: "https://www.boe.es/buscar/doc.php?id=BOE-A-2023-17430",
} as const;

const TOC = [
  { id: "video", label: "Vídeo y enlaces oficiales" },
  { id: "facturar", label: "1. Facturar y cobrar en crypto" },
  { id: "trimestral", label: "2. Cada trimestre: 303 y 130" },
  { id: "declarar", label: "Cómo declarar tus facturas (paso a paso)" },
  { id: "renta", label: "3. Cada año: la Renta (modelo 100)" },
  { id: "modelo721", label: "4. Modelo 721: crypto en el extranjero" },
  { id: "exchanges", label: "5. Lo que informan los exchanges" },
  { id: "checklist", label: "6. Documentos para tu fiscalista" },
  { id: "faq", label: "7. Preguntas frecuentes" },
];

function Ext({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="text-terracotta underline underline-offset-2 hover:text-terracotta-deep">
      {children}
    </a>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="mt-6 paper-card rounded-2xl p-5 scroll-mt-20 md:p-6">
      <h2 className="font-display text-xl md:text-2xl leading-tight">{title}</h2>
      <div className="mt-3 space-y-3 text-sm leading-relaxed text-ink-soft">{children}</div>
    </section>
  );
}

function Steps({ items }: { items: React.ReactNode[] }) {
  return (
    <ol className="space-y-2.5">
      {items.map((it, i) => (
        <li key={i} className="flex gap-3">
          <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-olive-mist text-xs font-medium text-olive">
            {i + 1}
          </span>
          <span>{it}</span>
        </li>
      ))}
    </ol>
  );
}

function Source({ children }: { children: React.ReactNode }) {
  return <p className="text-xs text-muted">Fuente: {children}</p>;
}

export default function AyudaPage() {
  return (
    <div>
      <PageTitle kicker="Ayuda" title="Guía: declarar tus criptos a Hacienda" />

      <Link
        href="/asistente"
        className="mb-4 flex flex-col gap-3 rounded-2xl border border-olive/30 bg-olive px-5 py-4 text-[#f6f3ec] transition hover:bg-olive/90 sm:flex-row sm:items-center sm:justify-between"
      >
        <span>
          <span className="block font-display text-lg">¿Qué modelos tengo que presentar?</span>
          <span className="mt-1 block text-sm opacity-90">
            Quiz de 7 preguntas + asistente IA: modelos trimestrales y anuales, plazos, casillas y tus cifras de la app.
          </span>
        </span>
        <span className="inline-flex shrink-0 items-center justify-center rounded-xl bg-[#f6f3ec] px-4 py-2 text-sm font-medium text-olive">
          Abrir el asistente fiscal →
        </span>
      </Link>

      <div className="rounded-2xl border border-[#D8E0DC] bg-[#E9F9DC] px-4 py-3 text-sm leading-relaxed text-ink-soft">
        <strong className="text-ink">Aviso:</strong> esta guía es información general, no es asesoramiento fiscal.
        Cada caso es distinto: revisa tu situación con tu fiscalista antes de presentar cualquier declaración.
        Información revisada en diciembre de 2026 con las páginas oficiales de la AEAT y el BOE.
      </div>

      <nav aria-label="Contenido de la guía" className="mt-5 paper-card rounded-2xl p-4">
        <p className="text-[11px] uppercase tracking-[0.18em] text-terracotta">Contenido</p>
        <ul className="mt-2 grid gap-1.5 text-sm sm:grid-cols-2">
          {TOC.map((t) => (
            <li key={t.id}>
              <a href={`#${t.id}`} className="text-ink-soft hover:text-terracotta">
                {t.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <Section id="video" title="Vídeo tutorial y enlaces oficiales">
        <div className="grid gap-4 md:grid-cols-[1.4fr_1fr]">
          <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-dashed border-line bg-paper-2/60">
            <div className="absolute inset-0 grid place-items-center p-4 text-center">
              <div>
                <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-olive text-[#f6f3ec]" aria-hidden>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M8 5.5v13l11-6.5z" />
                  </svg>
                </span>
                <p className="mt-3 font-display text-lg text-ink">Vídeo tutorial: próximamente</p>
                <p className="mt-1 text-xs text-muted">
                  Mientras tanto, sigue la guía paso a paso de esta página.
                </p>
              </div>
            </div>
          </div>
          <ul className="space-y-2 text-sm">
            <li><Ext href={LINKS.rentaManual}>AEAT · Manual de Renta: monedas virtuales</Ext></li>
            <li><Ext href={LINKS.rentaWebCrypto}>AEAT · Renta WEB: ganancias por transmisión o permuta de monedas virtuales</Ext></li>
            <li><Ext href={LINKS.renta}>AEAT · Campaña de Renta (Renta WEB)</Ext></li>
            <li><Ext href={LINKS.modelo721}>AEAT · Modelo 721</Ext></li>
            <li><Ext href={LINKS.modelo721Ayuda}>AEAT · Ayuda para presentar el modelo 721</Ext></li>
            <li><Ext href={LINKS.modelo721Faq}>AEAT · Preguntas frecuentes del modelo 721</Ext></li>
            <li><Ext href={LINKS.modelo303Proc}>AEAT · Modelo 303</Ext></li>
            <li><Ext href={LINKS.modelo130}>AEAT · Modelo 130</Ext></li>
            <li><Ext href={LINKS.calendario}>AEAT · Calendario del contribuyente 2026</Ext></li>
            <li><Ext href={LINKS.sede}>Sede electrónica de la AEAT</Ext></li>
          </ul>
        </div>
      </Section>

      <Section id="facturar" title="1. Facturar y cobrar en crypto">
        <Steps
          items={[
            <>
              <strong>Factura en euros.</strong> Aunque te paguen en USDC u otra crypto, el importe de la factura va en
              euros. La crypto es solo la forma de pago.
            </>,
            <>
              <strong>Anota el valor en euros en el momento del cobro.</strong> Ese valor en euros es tu ingreso de la
              actividad, y también será el valor de adquisición de esa crypto si la guardas.
            </>,
            <>
              <strong>Guarda la prueba del pago.</strong> TX hash, wallets, cantidad exacta recibida, fecha y hora,
              captura de la transacción y la fuente del cambio USDC/EUR. En esta app puedes guardarlo en cada factura,
              en la pestaña <em>«Justificante de pago crypto»</em> (no sale en el PDF).
            </>,
            <>
              <strong>Servicios a empresas fuera de la UE:</strong> la operación no está sujeta a IVA en España
              (art. 69.Uno.1º de la Ley del IVA).
            </>,
          ]}
        />
        <p>
          <Link href="/facturas" className="text-terracotta underline underline-offset-2 hover:text-terracotta-deep">
            Ir a mis facturas →
          </Link>
        </p>
      </Section>

      <Section id="trimestral" title="2. Cada trimestre: modelos 303 y 130">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[28rem] text-left text-sm">
            <thead className="text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="py-1.5 pr-3 font-medium">Trimestre</th>
                <th className="py-1.5 font-medium">Plazo de presentación</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              <tr><td className="py-1.5 pr-3">1T (enero – marzo)</td><td className="py-1.5">1 – 20 de abril</td></tr>
              <tr><td className="py-1.5 pr-3">2T (abril – junio)</td><td className="py-1.5">1 – 20 de julio</td></tr>
              <tr><td className="py-1.5 pr-3">3T (julio – septiembre)</td><td className="py-1.5">1 – 20 de octubre</td></tr>
              <tr><td className="py-1.5 pr-3">4T (octubre – diciembre)</td><td className="py-1.5">1 – 30 de enero</td></tr>
            </tbody>
          </table>
        </div>
        <p className="text-xs text-muted">
          Si domicilias el pago del 303, el plazo para presentarlo termina antes: el 15 de abril, julio y octubre, y el
          25 de enero.
        </p>
        <h3 className="pt-1 font-medium text-ink">Modelo 303 (IVA)</h3>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            Tus servicios a empresas fuera de la UE no llevan IVA español (no sujetos, art. 69.Uno.1º), pero se declaran
            en el 303.
          </li>
          <li>
            Si pagas servicios a proveedores extranjeros (por ejemplo, herramientas o publicidad online), suele aplicarse
            la <strong>inversión del sujeto pasivo</strong>: declaras tú el IVA y, si el gasto es de tu actividad,
            normalmente lo deduces en la misma declaración. Con proveedores de la UE suele hacer falta también el modelo 349.
          </li>
        </ul>
        <h3 className="pt-1 font-medium text-ink">Modelo 130 (pago fraccionado del IRPF)</h3>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            Es un adelanto de tu IRPF: en general, el <strong>20 % del beneficio acumulado</strong> desde el 1 de enero
            hasta el final del trimestre (ingresos menos gastos deducibles), menos lo ya pagado en trimestres anteriores
            y las retenciones.
          </li>
          <li>Los cobros en crypto cuentan por su valor en euros en el momento del cobro.</li>
        </ul>
        <p>
          El Panel de la app te da una estimación orientativa de los dos modelos.{" "}
          <Link href="/panel" className="text-terracotta underline underline-offset-2 hover:text-terracotta-deep">
            Ver el Panel →
          </Link>
        </p>
        <Source>
          <Ext href={LINKS.modelo303Proc}>AEAT, modelo 303</Ext> · <Ext href={LINKS.modelo130}>AEAT, modelo 130</Ext>
        </Source>
      </Section>

      <Section id="declarar" title="Cómo declarar tus facturas: guía paso a paso">
        <p>
          Esta sección explica, paso a paso, cómo pasar <strong>tus facturas emitidas</strong> y <strong>tus gastos</strong> a
          las declaraciones trimestrales (modelo 303 y modelo 130) y qué enviar a tu fiscalista. Los números de casilla
          son los habituales según las instrucciones del modelo 303; confírmalos siempre con tu fiscalista, porque pueden
          cambiar o depender de tu caso.
        </p>

        <h3 className="pt-1 font-display text-lg text-ink">Paso 1 · Prepara los datos del trimestre en la app</h3>
        <Steps
          items={[
            <>
              En el <Link href="/panel" className="text-terracotta underline underline-offset-2">Panel</Link>, mira{" "}
              <strong>«Declarado por cobro»</strong>: lo que cuenta son las facturas <strong>cobradas</strong>, por su fecha de
              cobro y su equivalente en euros (no la fecha de emisión).
            </>,
            <>
              En <Link href="/gastos" className="text-terracotta underline underline-offset-2">Gastos</Link>, elige el año y el
              trimestre y revisa que cada gasto tenga su factura completa, su base, su IVA y su % de afectación.
            </>,
            <>
              En el Panel, la <strong>«Estimación modelo 303 / 130»</strong> te da los importes orientativos del trimestre
              que vas a declarar.
            </>,
          ]}
        />

        <h3 className="pt-2 font-display text-lg text-ink">Paso 2 · Modelo 303 (IVA)</h3>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[32rem] text-left text-sm">
            <thead className="text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="py-1.5 pr-3 font-medium">Operación</th>
                <th className="py-1.5 font-medium">Dónde va en el 303 (habitual)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line align-top">
              <tr>
                <td className="py-2 pr-3">
                  <strong>Facturas a empresas fuera de la UE</strong> (EE. UU., Reino Unido, Dubái…), sin IVA: operación no
                  sujeta por reglas de localización (art. 69.Uno.1º LIVA).
                </td>
                <td className="py-2">
                  Casilla <strong>120</strong> «Operaciones no sujetas por reglas de localización (excepto las incluidas en la
                  casilla 123)». Es informativa: no suma IVA a pagar.
                </td>
              </tr>
              <tr>
                <td className="py-2 pr-3">
                  <strong>Facturas a empresas de otro país de la UE</strong> (B2B), sin IVA: inversión del sujeto pasivo en
                  destino.
                </td>
                <td className="py-2">
                  Casilla <strong>59</strong> «Entregas intracomunitarias de bienes y servicios». Normalmente también en el
                  modelo 349, y necesitas estar inscrito en el ROI (NIF-IVA).
                </td>
              </tr>
              <tr>
                <td className="py-2 pr-3">
                  <strong>Facturas con IVA español</strong> (por ejemplo, a clientes en España con 21 %).
                </td>
                <td className="py-2">
                  IVA devengado: base y cuota en las casillas del tipo correspondiente (<strong>07 a 09</strong> para el 21 %).
                </td>
              </tr>
              <tr>
                <td className="py-2 pr-3">
                  <strong>Gastos con proveedores españoles</strong> con IVA en la factura.
                </td>
                <td className="py-2">
                  IVA soportado deducible: casillas <strong>28 y 29</strong> (operaciones interiores corrientes).
                </td>
              </tr>
              <tr>
                <td className="py-2 pr-3">
                  <strong>Gastos a proveedores de otro país de la UE</strong> sin IVA (inversión del sujeto pasivo).
                </td>
                <td className="py-2">
                  Devengado en las casillas <strong>10 y 11</strong> (adquisiciones intracomunitarias de bienes y servicios) y
                  deducible en las casillas <strong>36 y 37</strong>. Suele requerir el modelo 349.
                </td>
              </tr>
              <tr>
                <td className="py-2 pr-3">
                  <strong>Gastos a proveedores de fuera de la UE</strong> sin IVA (inversión del sujeto pasivo).
                </td>
                <td className="py-2">
                  Devengado en las casillas <strong>12 y 13</strong> («Otros supuestos de inversión del sujeto pasivo») y
                  deducible en las casillas <strong>28 y 29</strong>.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            <strong>Resultado:</strong> IVA devengado menos IVA soportado deducible. Si sale negativo, normalmente se compensa
            en trimestres siguientes o se pide la devolución en el 4.º trimestre.
          </li>
          <li>
            Aunque tus ventas no lleven IVA, puedes deducir el IVA soportado de gastos de tu actividad: por eso el 303
            puede salirte a devolver.
          </li>
          <li>
            La app marca el origen del proveedor en cada gasto (España, UE o fuera de la UE) y calcula el IVA
            autoliquidado de los gastos con inversión del sujeto pasivo.
          </li>
        </ul>

        <h3 className="pt-2 font-display text-lg text-ink">Paso 3 · Modelo 130 (pago fraccionado del IRPF)</h3>
        <Steps
          items={[
            <>
              <strong>Casilla 01 · Ingresos:</strong> suma de lo cobrado por tu actividad desde el <strong>1 de enero</strong>{" "}
              hasta el final del trimestre, en euros (la crypto por su valor en euros el día del cobro).
            </>,
            <>
              <strong>Casilla 02 · Gastos deducibles:</strong> tus gastos deducibles acumulados desde el 1 de enero
              (base × % de afectación).
            </>,
            <>
              <strong>Casilla 03 · Rendimiento neto:</strong> casilla 01 menos casilla 02.
            </>,
            <>
              <strong>Casilla 04 · 20 %:</strong> el 20 % del rendimiento neto (si es positivo).
            </>,
            <>
              <strong>Después:</strong> se restan los pagos fraccionados de trimestres anteriores del mismo año (casilla 05) y
              las retenciones soportadas (casilla 06). El resultado del trimestre va en la casilla 07.
            </>,
          ]}
        />
        <p className="text-xs text-muted">
          La estimación del Panel usa este mismo cálculo acumulado. No incluye la deducción por rendimientos ni el 5 % de
          gastos de difícil justificación.
        </p>

        <h3 className="pt-2 font-display text-lg text-ink">Paso 4 · Envía el pack trimestral a tu fiscalista</h3>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            <strong>PDF de las facturas cobradas</strong> del trimestre: en{" "}
            <Link href="/facturas" className="text-terracotta underline underline-offset-2">Facturas</Link>, filtra
            «Cobradas» y pulsa <strong>«Descargar PDF»</strong> en cada una.
          </li>
          <li>
            <strong>CSV de gastos</strong> del trimestre: en{" "}
            <Link href="/gastos" className="text-terracotta underline underline-offset-2">Gastos</Link>, elige el trimestre y
            pulsa <strong>«Exportar CSV (gestor)»</strong> (archivo <code>gastos-AAAA-Tn.csv</code>).
          </li>
          <li>
            <strong>Justificantes de pago crypto</strong> de esas facturas (TX hash, wallets, cotización), si los guardaste.
          </li>
          <li>
            <strong>Una vez al año, para la Renta:</strong> el CSV de trading y airdrops desde{" "}
            <Link href="/cripto" className="text-terracotta underline underline-offset-2">Cripto</Link> («Exportar CSV»,
            archivo <code>cripto-renta-AAAA.csv</code>).
          </li>
          <li>Una copia de seguridad JSON desde Ajustes, por si acaso.</li>
        </ul>
        <Source>
          <Ext href={LINKS.modelo303Proc}>AEAT, modelo 303</Ext> · <Ext href={LINKS.modelo130}>AEAT, modelo 130</Ext>
        </Source>
      </Section>

      <Section id="renta" title="3. Cada año: la Renta (modelo 100)">
        <p>
          La campaña de la Renta es en primavera. La del ejercicio 2025 fue del 8 de abril al 30 de junio de 2026; la
          AEAT publica cada año las fechas exactas.
        </p>
        <Steps
          items={[
            <>
              <strong>Ingresos de tu actividad.</strong> Todo lo que has cobrado por tu trabajo, incluida la crypto,
              valorada en euros en el momento del cobro. Va en tus rendimientos de actividades económicas.
            </>,
            <>
              <strong>Venta o cambio posterior de la crypto.</strong> Si después vendes esa crypto por euros, o la
              cambias por otra crypto distinta (una permuta), la diferencia entre lo que vale al venderla o cambiarla y
              lo que valía al cobrarla es una <strong>ganancia o pérdida patrimonial</strong>. Tributa en la base del
              ahorro.
            </>,
            <>
              <strong>Método FIFO.</strong> Si vendes solo una parte, se considera que vendes primero las unidades que
              adquiriste antes.
            </>,
            <>
              <strong>Dónde va en Renta WEB.</strong> En el apartado{" "}
              <em>«Ganancias y pérdidas patrimoniales derivadas de la transmisión o permuta de monedas virtuales»</em>.
              Indicas el nombre de la moneda y qué recibiste a cambio, operación por operación.
            </>,
          ]}
        />
        <Source>
          <Ext href={LINKS.rentaManual}>AEAT, manual de Renta: monedas virtuales</Ext> ·{" "}
          <Ext href={LINKS.rentaWebCrypto}>AEAT, ayuda de Renta WEB</Ext>
        </Source>
      </Section>

      <Section id="modelo721" title="4. Modelo 721: crypto en el extranjero">
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            Es una declaración <strong>informativa</strong>: no se paga nada con ella, solo se informa.
          </li>
          <li>
            Se presenta si a <strong>31 de diciembre</strong> tienes más de <strong>50.000 €</strong> en crypto
            custodiada en el extranjero (por ejemplo, en un exchange extranjero), sumando todas las monedas.
          </li>
          <li>
            Plazo: <strong>del 1 de enero al 31 de marzo</strong> del año siguiente. Para el ejercicio 2026, del 1 de
            enero al 31 de marzo de 2027.
          </li>
          <li>
            Después de la primera vez, solo hay que volver a presentarlo si el saldo sube más de 20.000 € respecto a la
            última declaración, o si dejas de tener esa crypto antes del 31 de diciembre.
          </li>
          <li>
            La crypto en un monedero propio, cuyas claves controlas tú, no se cuenta en el 721 según la Dirección
            General de Tributos (consultas V2290-23 y V0941-24). Confírmalo con tu fiscalista.
          </li>
        </ul>
        <Source>
          <Ext href={LINKS.modelo721}>AEAT, modelo 721</Ext> · <Ext href={LINKS.modelo721Plazo}>plazos</Ext> ·{" "}
          <Ext href={LINKS.modelo721Faq}>preguntas frecuentes</Ext>
        </Source>
      </Section>

      <Section id="exchanges" title="5. Lo que informan los exchanges">
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            Los exchanges y custodios establecidos en España informan cada año a Hacienda de los <strong>saldos</strong>{" "}
            (modelo 172) y de las <strong>operaciones</strong> (modelo 173) de sus clientes, en enero del año siguiente.
          </li>
          <li>
            La directiva europea <strong>DAC8</strong> amplía este intercambio de información entre países de la UE con
            los datos desde 2026. A diciembre de 2026, España aún no ha terminado de incorporarla a su ley, así que para
            los proveedores españoles siguen vigentes los modelos 172 y 173.
          </li>
          <li>
            <strong>Lo que declares debe coincidir</strong> con lo que informan los exchanges: ingresos, ventas, cambios
            y saldos.
          </li>
        </ul>
        <Source>
          <Ext href={LINKS.modelos172173}>BOE, Orden HFP/887/2023 (modelos 172 y 173)</Ext>
        </Source>
      </Section>

      <Section id="checklist" title="6. Documentos para guardar y dar a tu fiscalista">
        <ul className="space-y-1.5">
          {[
            "Todas tus facturas emitidas (PDF) y las facturas rectificativas si las hay.",
            "Por cada cobro en crypto: TX hash, wallet emisora y destinataria, cantidad exacta recibida, fecha y hora (pestaña «Justificante de pago crypto»).",
            "La fuente del cambio crypto/EUR usada el día de cada cobro (captura o enlace).",
            "Exportaciones (CSV) de tus exchanges y el historial de tus wallets.",
            "Registro de ventas o cambios de crypto: fecha, cantidad, valor en euros y comisiones.",
            "Saldos a 31 de diciembre en cada exchange o wallet, y dónde están custodiados.",
            "Facturas de tus gastos deducibles (puedes guardarlas en la página Gastos).",
            "Justificantes de los modelos 303 y 130 presentados durante el año.",
            "Justificante del modelo 721 si te corresponde.",
          ].map((t) => (
            <li key={t} className="flex gap-2.5">
              <span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded border border-olive/50 text-[10px] text-olive" aria-hidden>
                ✓
              </span>
              <span>{t}</span>
            </li>
          ))}
        </ul>
        <p className="text-xs text-muted">
          Como orientación, conviene conservar la documentación al menos 4 años (plazo habitual de prescripción).
          Confirma el plazo de tu caso con tu fiscalista.
        </p>
        <p className="flex flex-wrap gap-4">
          <Link href="/facturas" className="text-terracotta underline underline-offset-2 hover:text-terracotta-deep">Mis facturas →</Link>
          <Link href="/gastos" className="text-terracotta underline underline-offset-2 hover:text-terracotta-deep">Mis gastos →</Link>
        </p>
      </Section>

      <Section id="faq" title="7. Preguntas frecuentes">
        <div className="space-y-2">
          {[
            {
              q: "¿Cambiar USDC por otra stablecoin (por ejemplo USDT) cuenta?",
              a: "Sí. Cambiar una crypto por otra distinta es una permuta y puede generar una ganancia o pérdida patrimonial, aunque la diferencia sea pequeña. Anota cada cambio con su fecha y su valor en euros.",
            },
            {
              q: "¿Y si cambio USDC por euros?",
              a: "También es una transmisión: la diferencia entre los euros recibidos y el valor en euros que tenía el USDC cuando lo cobraste es ganancia o pérdida patrimonial.",
            },
            {
              q: "¿Qué pasa con las comisiones?",
              a: "Las comisiones ligadas directamente a la compra o a la venta, y pagadas por ti, se tienen en cuenta en el valor de adquisición o de transmisión. Guarda el justificante de cada comisión.",
            },
            {
              q: "Guardo mi crypto en mi propia wallet (autocustodia). ¿Cambia algo?",
              a: "Tus obligaciones de declarar ingresos, ventas y cambios son las mismas. Para el modelo 721, la Dirección General de Tributos considera que la crypto cuyas claves controlas tú no se cuenta, porque no la custodia un tercero. Guarda igualmente el historial de la wallet.",
            },
            {
              q: "¿Tengo que convertir la crypto a euros nada más cobrarla?",
              a: "No. El ingreso se valora en euros en el momento del cobro, la conviertas o no. Si la guardas, lo que pase después con su valor se tendrá en cuenta cuando la vendas o la cambies.",
            },
          ].map((f) => (
            <details key={f.q} className="rounded-xl border border-line bg-paper-2/40 px-4 py-3">
              <summary className="cursor-pointer font-medium text-ink">{f.q}</summary>
              <p className="mt-2">{f.a}</p>
            </details>
          ))}
        </div>
      </Section>

      <p className="mt-6 text-xs leading-relaxed text-muted">
        Información general, no es asesoramiento fiscal. Las normas y los plazos pueden cambiar: comprueba siempre en la{" "}
        <Ext href={LINKS.sede}>sede de la AEAT</Ext> y con tu fiscalista.
      </p>
    </div>
  );
}
