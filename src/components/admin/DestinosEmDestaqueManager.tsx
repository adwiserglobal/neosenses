"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Check, ImagePlus, Save } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { EditorImagemUpload } from "@/components/admin/EditorImagemUpload";
import { salvarDestaquesHome, prepararUploadDestaqueHome, publicarImagemDestaqueHome } from "@/lib/actions/home-destaques";
import type { FaixaDestaqueHome } from "@/lib/home-destaques";

const NOMES: Record<FaixaDestaqueHome["id"], string> = {
  maria: "Maria Madalena",
  egito: "Egito",
  tailandia: "Tailândia",
};

export function DestinosEmDestaqueManager({ initialFaixas }: { initialFaixas: FaixaDestaqueHome[] }) {
  const router = useRouter();
  const [faixas, setFaixas] = useState(initialFaixas);
  const [salvando, setSalvando] = useState(false);
  const [imagemAtiva, setImagemAtiva] = useState<string | null>(null);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");

  function atualizar(id: string, campo: "titulo" | "texto" | "destino", valor: string) {
    setFaixas((atuais) => atuais.map((faixa) => faixa.id === id ? { ...faixa, [campo]: valor } : faixa));
  }

  async function processarImagem(id: string, arquivo: File) {
    setImagemAtiva(id);
    setErro("");
    setSucesso("");
    try {
      const preparo = await prepararUploadDestaqueHome(id, arquivo.name, arquivo.type, arquivo.size);
      if (!preparo.success || !preparo.bucket || !preparo.path || !preparo.token || !preparo.url) {
        throw new Error(preparo.error || "Não foi possível preparar a imagem.");
      }
      const supabase = createClient();
      const upload = await supabase.storage.from(preparo.bucket).uploadToSignedUrl(preparo.path, preparo.token, arquivo, {
        contentType: arquivo.type,
        cacheControl: "31536000",
      });
      if (upload.error) throw new Error("Não foi possível enviar a imagem.");
      const publicado = await publicarImagemDestaqueHome(id, preparo.url);
      if (!publicado.success) throw new Error(publicado.error || "Não foi possível publicar a imagem.");
      setFaixas((atuais) => atuais.map((faixa) => faixa.id === id ? { ...faixa, imagem: preparo.url! } : faixa));
      setSucesso("Imagem atualizada. Clique em Salvar alterações para publicar o conjunto.");
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Falha ao enviar a imagem.");
    } finally {
      setImagemAtiva(null);
    }
  }

  async function salvar() {
    setSalvando(true);
    setErro("");
    setSucesso("");
    try {
      const resultado = await salvarDestaquesHome(faixas);
      if (!resultado.success) throw new Error(resultado.error || "Não foi possível salvar.");
      setSucesso("Os três blocos foram atualizados na página inicial.");
      router.refresh();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível salvar os destaques.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div className="space-y-6">
      <header className="rounded-2xl border border-[#e6d8c5] bg-[#fffaf2] p-5 sm:p-7">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#a17a39]">Conteúdo da página inicial</p>
        <h1 className="mt-2 font-heading text-3xl text-[#42164a] sm:text-4xl">Destinos em destaque</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-[#76685b]">
          Edite os três blocos exibidos na home. Você pode trocar títulos, textos, imagens e o endereço aberto ao clicar em cada faixa.
        </p>
      </header>

      {erro && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{erro}</div>}
      {sucesso && <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"><Check className="h-4 w-4" />{sucesso}</div>}

      <div className="space-y-5">
        {faixas.map((faixa) => (
          <section key={faixa.id} className="overflow-hidden rounded-2xl border border-[#e4d7c5] bg-[#fffaf3] shadow-sm">
            <div className="flex items-center justify-between border-b border-[#eadfce] px-5 py-4">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#a17a39]">Bloco da home</p>
                <h2 className="mt-1 font-heading text-xl text-[#4b174e]">{NOMES[faixa.id]}</h2>
              </div>
              <span className="rounded-full bg-[#efe4cf] px-3 py-1 text-xs font-semibold text-[#806020]">Ativo</span>
            </div>
            <div className="grid gap-5 p-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
              <div className="space-y-3">
                <div className="relative aspect-[16/9] overflow-hidden rounded-xl bg-[#e9dfd0]">
                  <Image src={faixa.imagem} alt={faixa.titulo} fill unoptimized sizes="(min-width: 1024px) 45vw, 100vw" className="object-cover" />
                </div>
                <EditorImagemUpload aspectRatio={16 / 9} disabled={imagemAtiva !== null} onProcessed={(arquivo) => processarImagem(faixa.id, arquivo)} triggerClassName="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#d9c9b2] bg-white px-4 py-3 text-sm font-semibold text-[#594536] transition hover:border-[#ad8744] disabled:opacity-50">
                  <ImagePlus className="h-4 w-4" /> {imagemAtiva === faixa.id ? "Enviando imagem..." : "Trocar imagem"}
                </EditorImagemUpload>
                <p className="text-xs text-[#8a7968]">O editor permite ajustar corte, brilho, contraste, saturação e filtros.</p>
              </div>
              <div className="space-y-4">
                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold text-[#68574a]">Título</span>
                  <input value={faixa.titulo} onChange={(e) => atualizar(faixa.id, "titulo", e.target.value)} maxLength={120} className="w-full rounded-xl border border-[#e1d5c5] bg-white px-4 py-3 text-sm text-[#493947] outline-none focus:border-[#a77a31]" />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold text-[#68574a]">Texto de apresentação</span>
                  <textarea value={faixa.texto} onChange={(e) => atualizar(faixa.id, "texto", e.target.value)} rows={6} maxLength={1800} className="w-full resize-y rounded-xl border border-[#e1d5c5] bg-white px-4 py-3 text-sm leading-6 text-[#493947] outline-none focus:border-[#a77a31]" />
                  <span className="mt-1 block text-right text-[11px] text-[#9a8978]">{faixa.texto.length}/1800</span>
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold text-[#68574a]">Página aberta ao clicar em “Conheça”</span>
                  <input type="url" value={faixa.destino} onChange={(e) => atualizar(faixa.id, "destino", e.target.value)} maxLength={2048} placeholder="https://www.neosenses.com.br/experiencias/nome" className="w-full rounded-xl border border-[#e1d5c5] bg-white px-4 py-3 text-sm text-[#493947] outline-none focus:border-[#a77a31]" />
                  <span className="mt-1 block text-[11px] leading-5 text-[#9a8978]">Aceita link completo (https://...) de qualquer site, inclusive uma página específica de experiência, ou endereço interno começando com /.</span>
                </label>
              </div>
            </div>
          </section>
        ))}
      </div>

      <div className="sticky bottom-4 z-20 flex justify-end">
        <button type="button" onClick={salvar} disabled={salvando || imagemAtiva !== null} className="inline-flex items-center gap-2 rounded-xl bg-[#4d145b] px-6 py-3.5 text-sm font-semibold text-white shadow-lg transition hover:bg-[#641770] disabled:cursor-wait disabled:opacity-60">
          <Save className="h-4 w-4" /> {salvando ? "Salvando..." : "Salvar alterações"}
        </button>
      </div>
    </div>
  );
}
