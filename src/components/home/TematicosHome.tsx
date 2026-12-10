import Image from "next/image";
import { ArrowRight } from "lucide-react";

const ESTILO: Record<string, { fundo: string; gradiente: string; cta: string; lado?: string }> = {
  maria: { fundo: "bg-[#260408]", gradiente: "bg-gradient-to-r from-[#140204]/90 via-[#26050a]/60 to-transparent", cta: "text-[#f2f794]" },
  tailandia: { fundo: "bg-[#825020]", gradiente: "bg-gradient-to-r from-[#432408]/75 via-[#6e4017]/45 to-transparent", cta: "text-[#f2f794]", lado: "esquerda" },
  egito: { fundo: "bg-[#825020]", gradiente: "bg-gradient-to-r from-[#3c220b]/92 via-[#855019]/68 to-transparent", cta: "text-[#f2f794]", lado: "esquerda" },
};

import type { FaixaDestaqueHome } from "@/lib/home-destaques";

export function TematicosHome({ faixas }: { faixas: FaixaDestaqueHome[] }) {
  return (
    <section aria-label="Jornadas temáticas" className="bg-[#f2e8d7] py-8 md:py-12">
      <div className="mx-auto w-[min(96%,1640px)]">
        <div className="overflow-hidden rounded-[18px] shadow-[0_15px_55px_rgba(48,27,18,0.12)]">
          {faixas.map((faixa) => {
            const estilo = ESTILO[faixa.id] ?? ESTILO.maria;
            const href = faixa.destino;
            return (
              <a
                key={faixa.id}
                href={href}
                className={`group relative isolate flex min-h-[400px] overflow-hidden ${estilo.fundo} md:min-h-[400px]`}
              >
                <Image
                  src={faixa.imagem}
                  alt=""
                  fill
                  sizes="(min-width: 1640px) 1640px, 96vw"
                  className="object-cover transition-transform duration-700 group-hover:scale-[1.035]"
                />
                <div aria-hidden="true" className={`absolute inset-0 ${estilo.gradiente}`} />
                <div className="relative z-10 flex w-full items-center px-6 py-12 sm:px-9 md:px-14 lg:px-[7%] md:justify-start">
                  <div className="max-w-[650px] text-left">
                    <h2 className="font-heading text-[clamp(2.5rem,4.1vw,4.1rem)] leading-[1.04] text-white">{faixa.titulo}</h2>
                    <p className="mt-5 text-base leading-[1.7] text-white/95 md:text-lg">{faixa.texto}</p>
                    <span className={`mt-7 inline-flex items-center gap-2 font-heading text-[clamp(1.6rem,2.5vw,2.4rem)] leading-none transition-transform duration-300 group-hover:translate-x-2 ${estilo.cta}`}>
                      <ArrowRight className="h-[0.85em] w-[0.85em]" strokeWidth={2.8} aria-hidden="true" />
                      Conheça
                    </span>
                  </div>
                </div>
              </a>
            );
          })}from "next/image";
import { ArrowRight } from "lucide-react";

const ESTILO: Record<string, { fundo: string; gradiente: string; cta: string; lado?: string }> = {
  maria: { fundo: "bg-[#260408]", gradiente: "bg-gradient-to-r from-[#140204]/90 via-[#26050a]/60 to-transparent", cta: "text-[#f2f794]" },
  tailandia: { fundo: "bg-[#825020]", gradiente: "bg-gradient-to-r from-[#432408]/75 via-[#6e4017]/45 to-transparent", cta: "text-[#f2f794]", lado: "esquerda" },
  egito: { fundo: "bg-[#825020]", gradiente: "bg-gradient-to-r from-[#3c220b]/92 via-[#855019]/68 to-transparent", cta: "text-[#f2f794]", lado: "esquerda" },
};

import type { FaixaDestaqueHome } from "@/lib/home-destaques";

export function TematicosHome({ faixas }: { faixas: FaixaDestaqueHome[] }) {
  return (
    <section aria-label="Jornadas temáticas" className="bg-[#f2e8d7] py-8 md:py-12">
      <div className="mx-auto w-[min(96%,1640px)]">
        <div className="overflow-hidden rounded-[18px] shadow-[0_15px_55px_rgba(48,27,18,0.12)]">
          {faixas.map((faixa) => {
            const estilo = ESTILO[faixa.id] ?? ESTILO.maria;
            return (
            {/^https?:\/\//i.test(faixa.destino) ? (
              <a
                key={faixa.id}
                href={faixa.destino}
                target="_blank"
                rel="noopener noreferrer"
                className={`group relative isolate flex min-h-[400px] overflow-hidden ${estilo.fundo} md:min-h-[400px]`}
              >
              <Image
                src={faixa.imagem}
                alt=""
                fill
                sizes="(min-width: 1640px) 1640px, 96vw"
                className="object-cover transition-transform duration-700 group-hover:scale-[1.035]"
              />
              <div aria-hidden="true" className={`absolute inset-0 ${estilo.gradiente}`} />
              <div
                className={`relative z-10 flex w-full items-center px-6 py-12 sm:px-9 md:px-14 lg:px-[7%] md:justify-start`}
              >
                <div className="max-w-[650px] text-left">
                  <h2 className="font-heading text-[clamp(2.5rem,4.1vw,4.1rem)] leading-[1.04] text-white">
                    {faixa.titulo}
                  </h2>
                  <p className="mt-5 text-base leading-[1.7] text-white/95 md:text-lg">
                    {faixa.texto}
                  </p>
                  <span className={`mt-7 inline-flex items-center gap-2 font-heading text-[clamp(1.6rem,2.5vw,2.4rem)] leading-none transition-transform duration-300 group-hover:translate-x-2 ${estilo.cta}`}>
                    <ArrowRight className="h-[0.85em] w-[0.85em]" strokeWidth={2.8} aria-hidden="true" />
                    Conheça
                  </span>
                </div>
              </div>
              </a>
            ) : (
              <Link
                key={faixa.id}
                href={faixa.destino}
                className={`group relative isolate flex min-h-[400px] overflow-hidden ${estilo.fundo} md:min-h-[400px]`}
              >
              <Image
                src={faixa.imagem}
                alt=""
                fill
                sizes="(min-width: 1640px) 1640px, 96vw"
                className="object-cover transition-transform duration-700 group-hover:scale-[1.035]"
              />
              <div aria-hidden="true" className={`absolute inset-0 ${estilo.gradiente}`} />
              <div
                className={`relative z-10 flex w-full items-center px-6 py-12 sm:px-9 md:px-14 lg:px-[7%] md:justify-start`}
              >
                <div className="max-w-[650px] text-left">
                  <h2 className="font-heading text-[clamp(2.5rem,4.1vw,4.1rem)] leading-[1.04] text-white">
                    {faixa.titulo}
                  </h2>
                  <p className="mt-5 text-base leading-[1.7] text-white/95 md:text-lg">
                    {faixa.texto}
                  </p>
                  <span className={`mt-7 inline-flex items-center gap-2 font-heading text-[clamp(1.6rem,2.5vw,2.4rem)] leading-none transition-transform duration-300 group-hover:translate-x-2 ${estilo.cta}`}>
                    <ArrowRight className="h-[0.85em] w-[0.85em]" strokeWidth={2.8} aria-hidden="true" />
                    Conheça
                  </span>
                </div>
              </div>
              </Link>
            )}
          );})}
        </div>
      </div>
    </section>
  );
}
