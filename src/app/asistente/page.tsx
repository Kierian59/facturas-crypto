import type { Metadata } from "next";
import { Asistente } from "@/components/Asistente";

export const metadata: Metadata = {
  title: "Asistente fiscal · Quiz de modelos · Facturas Crypto",
  description: "Quiz de 7 preguntas para saber qué modelos de Hacienda debe presentar un autónomo, con plazos, casillas, cifras de la app y asistente IA.",
};

export default function AsistentePage() {
  return <Asistente />;
}
