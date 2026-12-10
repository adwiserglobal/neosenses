import type { Metadata } from "next";
import { exigirPapel } from "@/lib/actions/auth";
import { lerConfiguracoesPublicas } from "@/lib/dal/content";
import { DESTAQUES_HOME_PADRAO, normalizarDestaquesHome } from "@/lib/home-destaques";
import { listarExperiencias } from "@/lib/dal/experiences";
import { t } from "@/lib/utils";
import type { I18nField } from "@/types/models";
import { DestinosEmDestaqueManager } from "@/components/admin/DestinosEmDestaqueManager";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Destinos em destaque | NeoSenses", robots: { index: false, follow: false } };

export default async function DestinosEmDestaquePage() {
  await exigirPapel(["admin", "editor"]);
  const [configuracoes, listaExperiencias] = await Promise.all([
    lerConfiguracoesPublicas(),
    listarExperiencias({ publico: "todos", limite: 100 }),
  ]);
  const faixas = normalizarDestaquesHome(configuracoes.home_featured_destinations ?? DESTAQUES_HOME_PADRAO);
  const experiencias = listaExperiencias.itens.map((experiencia) => ({
    id: experiencia.id,
    titulo: t(experiencia.title as I18nField, "pt"),
    slug: t(experiencia.slug as I18nField, "pt"),
    destino: `/experiencias/${t(experiencia.slug as I18nField, "pt")}`,
  })).filter((experiencia) => experiencia.titulo && experiencia.slug);
  return <DestinosEmDestaqueManager initialFaixas={faixas} experiencias={experiencias} />;
}
