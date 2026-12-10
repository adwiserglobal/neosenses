/**
 * Home.
 *
 * Server Component: precisa ler o catálogo para mostrar as jornadas em
 * destaque. As partes animadas ficam em components/home/Hero, que roda no
 * navegador.
 */

import Link from "next/link";
import Image from "next/image";
import { listarDestaques } from "@/lib/dal/experiences";
import { lerImagensDoSite, lerConfiguracoesPublicas } from "@/lib/dal/content";
import { listarDepoimentos } from "@/lib/dal/content";
import { Hero, Pilares, OQueNosMove } from "@/components/home/Hero";
import { DepoimentosHome } from "@/components/home/DepoimentosHome";
import { ConviteAoFacilitador } from "@/components/templates/funil";
import { JornadasCarousel } from "@/components/home/JornadasCarousel";
import { TematicosHome } from "@/components/home/TematicosHome";
import { linkWhatsApp, t } from "@/lib/utils";
import type { I18nField } from "@/types/models";
import { normalizarDestaquesHome } from "@/lib/home-destaques";

// A home declara o próprio canonical. Estava no layout raiz, de onde toda
// rota que não redefinisse o herdava, e quatro páginas acabaram anunciando
// ser cópia da home, inclusive /contato, a única com endereço e telefone.
export const metadata = {
  alternates: { canonical: "/" },
};

// Os destinos em destaque são editáveis pelo painel e precisam refletir alterações imediatamente.
export const revalidate = 0;

export default async function HomePage() {
  const [destaques, depoimentos, imagens, configuracoes] = await Promise.all([
    listarDestaques(18),
    listarDepoimentos(6),
    lerImagensDoSite(),
    lerConfiguracoesPublicas(),
  ]);
  const jornadasB2C = destaques.filter((experiencia) => {
    const titulo = t(experiencia.title as I18nField, "pt").toLowerCase();
    const slug = t(experiencia.slug as I18nField, "pt").toLowerCase();
    return !slug.includes("marrocos-com-neosenses") &&
      !(titulo.includes("marrocos") && /terapeutas|facilitadoras|facilitadores/.test(titulo));
  });

  return (
    <>
      <Hero imagens={imagens} />
      <Pilares imagens={imagens} />
      <TematicosHome faixas={normalizarDestaquesHome(configuracoes.home_featured_destinations)} />
      <OQueNosMove imagens={imagens} />

      {/* Jornadas em destaque, some quando não há nada publicado, em vez de
          mostrar uma grade vazia. */}
      {jornadasB2C.length > 0 && (
        <section className="relative isolate overflow-hidden bg-[linear-gradient(180deg,#f0e5d3_0%,#f0e5d3_5%,#311b22_18%,#311b22_73%,#422152_100%)] pb-20 pt-24 md:pb-24 md:pt-28">
          {/* Deserto do Marrocos com véu escuro e máscara em degradê: as bordas
              dissolvem no fundo areia das seções vizinhas, sem corte seco. */}
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10"
            style={{
              maskImage:
                "linear-gradient(to bottom, transparent 0%, #000 12%, #000 82%, transparent 100%)",
              WebkitMaskImage:
                "linear-gradient(to bottom, transparent 0%, #000 14%, #000 86%, transparent 100%)",
            }}
          >
            <Image
              src={imagens["home.jornadas.background"] || "/images/home/jornadas-deserto.jpg"}
              alt=""
              fill
              sizes="100vw"
              quality={85}
              className="object-cover object-center"
            />
            <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(26,10,20,0.22)_0%,rgba(26,10,20,0.44)_28%,rgba(26,10,20,0.30)_68%,rgba(66,33,82,0.42)_100%)]" />
          </div>
          <div className="container-wide">
            <div className="mb-8 text-center">
              <p className="mx-auto mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-primary-700">
                Nossas Jornadas
              </p>
              <h2 className="mx-auto max-w-2xl font-heading text-4xl text-warm-white [text-shadow:0_2px_18px_rgba(20,8,24,0.55)] md:text-5xl">
                Conheça nossas jornadas
              </h2>
            </div>

            <JornadasCarousel experiencias={jornadasB2C} />

            <div className="mt-8 text-center">
              <Link
                href="/experiencias"
                className="inline-flex items-center justify-center rounded-lg border border-border bg-surface px-8 py-4 text-sm font-semibold text-primary-700 transition-all hover:border-secondary-500 hover:text-secondary-500"
              >
                Ver todas as experiências
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* Passo 2.4 do documento: a chamada B2B na home.
          Fica depois das jornadas e antes dos depoimentos, quem conduz
          grupo precisa ver o catálogo primeiro para entender o que a
          NeoSenses opera, e só então o convite faz sentido. */}
      <ConviteAoFacilitador claro />

      {/* Só aparece com depoimentos realmente publicados, sempre imediatamente
          antes do convite final. Rascunhos e arquivados nunca entram aqui. */}
      <DepoimentosHome depoimentos={depoimentos} />

      <section className="relative isolate overflow-hidden py-16 md:py-20">
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-20 bg-cover bg-center"
          style={{
            backgroundImage: `url("${imagens["home.cta.background"] || "/images/hero/amazonia-por-do-sol.jpg"}")`,
          }}
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(47,12,55,0.9)_0%,rgba(83,8,88,0.78)_48%,rgba(45,8,54,0.88)_100%)]"
        />

        <div className="container-wide text-center">
          <h2 className="mx-auto mb-5 max-w-2xl font-heading text-4xl text-warm-white md:text-5xl">
            Pronto para um Novo Sentir?
          </h2>
          <p className="mx-auto mb-8 max-w-xl text-base leading-relaxed text-warm-white/85 md:text-lg">
            Converse com nossos especialistas e descubra a experiência ideal para sua jornada.
          </p>
          <a
            href={linkWhatsApp("Olá! Vim pelo site e quero conhecer as jornadas da NeoSenses.")}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-3 rounded-lg bg-[var(--color-whatsapp)] px-8 py-4 text-sm font-semibold text-[#0b2e18] shadow-lg transition-all duration-200 hover:scale-[1.02] hover:shadow-xl active:scale-[0.98]"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
            </svg>
            Fale no WhatsApp
          </a>
        </div>
      </section>
    </>
  );
}
