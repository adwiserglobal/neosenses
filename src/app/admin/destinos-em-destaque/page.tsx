import type { Metadata } from "next";
import { exigirPapel } from "@/lib/actions/auth";
import { lerConfiguracoesPublicas } from "@/lib/dal/content";
import { DESTAQUES_HOME_PADRAO, normalizarDestaquesHome } from "@/lib/home-destaques";
import { DestinosEmDestaqueManager } from "@/components/admin/DestinosEmDestaqueManager";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Destinos em destaque | NeoSenses", robots: { index: false, follow: false } };

export default async function DestinosEmDestaquePage() {
  await exigirPapel(["admin", "editor"]);
  const configuracoes = await lerConfiguracoesPublicas();
  const faixas = normalizarDestaquesHome(configuracoes.home_featured_destinations ?? DESTAQUES_HOME_PADRAO);
  return <DestinosEmDestaqueManager initialFaixas={faixas} />;
}
