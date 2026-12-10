"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Check, ImagePlus, Save, Search, Link2, X, BookOpen } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { EditorImagemUpload } from "@/components/admin/EditorImagemUpload";
import { salvarDestaquesHome, prepararUploadDestaqueHome, publicarImagemDestaqueHome } from "@/lib/actions/home-destaques";
import type { FaixaDestaqueHome } from "@/lib/home-destaques";

type ExperienciaOpcao = { id: string; titulo: string; slug: string; destino: string };
const NOMES: Record<FaixaDestaqueHome["id"], string> = { maria: "Maria Madalena", egito: "Egito", tailandia: "Tailândia" };

export function DestinosEmDestaqueManager({ initialFaixas, experiencias }: { initialFaixas: FaixaDestaqueHome[]; experiencias: ExperienciaOpcao[] }) {
  const router = useRouter();
  const [faixas, setFaixas] = useState(initialFaixas);
  const [salvando, setSalvando] = useState(false);
  const [imagemAtiva, setImagemAtiva] = useState<string | null>(null);
  const [modalAtivo, setModalAtivo] = useState<string | null>(null);
  const [busca, setBusca] = useState("");
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");

  function atualizar(id: string, campo: keyof FaixaDestaqueHome, valor: string) {
    setFaixas((atuais) => atuais.map((faixa) => faixa.id === id ? { ...faixa, [campo]: valor } : faixa));
  }

  function escolherExperiencia(faixaId: string, experiencia: ExperienciaOpcao) {
    setFaixas((atuais) => atuais.map((faixa) => faixa.id === faixaId ? {
      ...faixa, tipoDestino: "experiencia", experienciaId: experiencia.id, destino: experiencia.destino,
    } : faixa));
    setModalAtivo(null);
    setBusca("");
  }

  async function processarImagem(id: string, arquivo: File) {
    setImagemAtiva(id); setErro(""); setSucesso("");
    try {
      const preparo = await prepararUploadDestaqueHome(id, arquivo.name, arquivo.type, arquivo.size);
      if (!preparo.success || !preparo.bucket || !preparo.path || !preparo.token || !preparo.url) throw new Error(preparo.error || "Não foi possível preparar a imagem.");
      const supabase = createClient();
      const upload = await supabase.storage.from(preparo.bucket).uploadToSignedUrl(preparo.path, preparo.token, arquivo, { contentType: arquivo.type, cacheControl: "31536000" });
      if (upload.error) throw new Error("Não foi possível enviar a imagem.");
      const publicado = await publicarImagemDestaqueHome(id, preparo.url);
      if (!publicado.success) throw new Error(publicado.error || "Não foi possível publicar a imagem.");
      setFaixas((atuais) => atuais.map((faixa) => faixa.id === id ? { ...faixa, imagem: preparo.url! } : faixa));
      setSucesso("Imagem atualizada. Clique em Salvar alterações para publicar o conjunto.");
    } catch (e) { setErro(e instanceof Error ? e.message : "Falha ao enviar a imagem."); }
    finally { setImagemAtiva(null); }
  }

  async function salvar() {
    setSalvando(true); setErro(""); setSucesso("");
    try {
      const resultado = await salvarDestaquesHome(faixas);
      if (!resultado.success) throw new Error(resultado.error || "Não foi possível salvar.");
      setSucesso("Os três blocos foram atualizados na página inicial."); router.refresh();
    } catch (e) { setErro(e instanceof Error ? e.message : "Não foi possível salvar os destaques."); }
    finally { setSalvando(false); }
  }

  const experienciasFiltradas = useMemo(() => {
    const termo = busca.trim().toLocaleLowerCase("pt-BR");
    return experiencias.filter((e) => !termo || e.titulo.toLocaleLowerCase("pt-BR").includes(termo) || e.slug.toLocaleLowerCase("pt-BR").includes(termo));
  }, [experiencias, busca]);

  return (
    <div className="space-y-6">
      <header className="rounded-2xl border border-[#e6d8c5] bg-[#fffaf2] p-5 sm:p-7">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#a17a39]">Conteúdo da página inicial</p>
        <h1 className="mt-2 font-heading text-3xl text-[#42164a] sm:text-4xl">Destinos em destaque</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-[#76685b]">Edite títulos, textos, imagens e escolha para onde cada bloco deve levar.</p>
      </header>
      {erro && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{erro}</div>}
      {sucesso && <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"><Check className="h-4 w-4" />{sucesso}</div>}

      <div className="space-y-5">
        {faixas.map((faixa) => (
          <section key={faixa.id} className="overflow-hidden rounded-2xl border border-[#e4d7c5] bg-[#fffaf3] shadow-sm">
            <div className="border-b border-[#eadfce] px-5 py-4">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#a17a39]">Bloco da home</p>
              <h2 className="mt-1 font-heading text-xl text-[#4b174e]">{NOMES[faixa.id]}</h2>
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

                <div className="space-y-3 rounded-xl border border-[#e5d9c8] bg-white p-4">
                  <span className="block text-xs font-semibold text-[#68574a]">Destino do botão “Conheça”</span>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <button type="button" onClick={() => setModalAtivo(faixa.id)} className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-3 text-sm font-semibold ${faixa.tipoDestino === "experiencia" ? "border-[#8d6a35] bg-[#f8f0e2] text-[#60451f]" : "border-[#e5d9c8] text-[#6f6255]"}`}>
                      <BookOpen className="h-4 w-4" /> Vincular experiência
                    </button>
                    <button type="button" onClick={() => atualizar(faixa.id, "tipoDestino", "link")} className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-3 text-sm font-semibold ${faixa.tipoDestino !== "experiencia" ? "border-[#8d6a35] bg-[#f8f0e2] text-[#60451f]" : "border-[#e5d9c8] text-[#6f6255]"}`}>
                      <Link2 className="h-4 w-4" /> Colar um link
                    </button>
                  </div>
                  {faixa.tipoDestino === "experiencia" ? (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#f8f5ef] p-3">
                      <div className="min-w-0"><p className="text-[11px] text-[#8b7b68]">Experiência selecionada</p><p className="truncate text-sm font-semibold text-[#4b174e]">{experiencias.find((e) => e.id === faixa.experienciaId)?.titulo || "Nenhuma experiência selecionada"}</p></div>
                      <button type="button" onClick={() => setModalAtivo(faixa.id)} className="text-sm font-semibold text-[#8b682d] underline">Escolher outra</button>
                    </div>
                  ) : (
                    <label className="block">
                      <span className="mb-1.5 block text-xs text-[#776858]">Cole o link completo ou caminho interno</span>
                      <input type="text" value={faixa.destino} onChange={(e) => atualizar(faixa.id, "destino", e.target.value)} maxLength={2048} placeholder="https://... ou /destinos/egito" className="w-full rounded-lg border border-[#e1d5c5] px-3 py-2.5 text-sm text-[#493947] outline-none focus:border-[#a77a31]" />
                    </label>
                  )}
                </div>
              </div>
            </div>
            {modalAtivo === faixa.id && (
              <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/55 p-4" role="dialog" aria-modal="true" aria-labelledby={`titulo-modal-${faixa.id}`}>
                <div className="flex max-h-[85vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl bg-[#fffaf3] shadow-2xl">
                  <div className="flex items-center justify-between border-b border-[#eadfce] px-5 py-4">
                    <div><p className="text-[10px] font-semibold uppercase tracking-widest text-[#a17a39]">Vincular conteúdo</p><h3 id={`titulo-modal-${faixa.id}`} className="mt-1 font-heading text-xl text-[#4b174e]">Escolher experiência</h3></div>
                    <button type="button" onClick={() => { setModalAtivo(null); setBusca(""); }} aria-label="Fechar" className="rounded-full p-2 text-[#75675b] hover:bg-[#efe6d9]"><X className="h-5 w-5" /></button>
                  </div>
                  <div className="border-b border-[#eadfce] p-4">
                    <div className="flex items-center gap-2 rounded-xl border border-[#e1d5c5] bg-white px-3"><Search className="h-4 w-4 text-[#9b8b78]" /><input autoFocus value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar experiência por nome..." className="w-full bg-transparent py-3 text-sm text-[#493947] outline-none" /></div>
                  </div>
                  <div className="min-h-0 flex-1 overflow-y-auto p-3">
                    {experienciasFiltradas.length ? experienciasFiltradas.map((experiencia) => (
                      <button key={experiencia.id} type="button" onClick={() => escolherExperiencia(faixa.id, experiencia)} className={`mb-1 flex w-full items-center justify-between rounded-xl px-4 py-3 text-left hover:bg-[#f0e7da] ${faixa.experienciaId === experiencia.id ? "bg-[#f0e7da]" : ""}`}>
                        <span className="min-w-0"><span className="block truncate text-sm font-semibold text-[#4b174e]">{experiencia.titulo}</span><span className="block truncate text-xs text-[#8c7c69]">{experiencia.destino}</span></span>
                        {faixa.experienciaId === experiencia.id && <Check className="ml-3 h-4 w-4 shrink-0 text-[#8b682d]" />}
                      </button>
                    )) : <p className="px-4 py-8 text-center text-sm text-[#8c7c69]">Nenhuma experiência encontrada.</p>}
                  </div>
                  <div className="border-t border-[#eadfce] p-4 text-right"><button type="button" onClick={() => { setModalAtivo(null); setBusca(""); }} className="rounded-lg border border-[#dfd1bd] px-4 py-2 text-sm font-semibold text-[#68574a]">Cancelar</button></div>
                </div>
              </div>
            )}
          </section>
        ))}
      </div>
      <div className="sticky bottom-4 z-20 flex justify-end">
        <button type="button" onClick={salvar} disabled={salvando || imagemAtiva !== null} className="inline-flex items-center gap-2 rounded-xl bg-[#4d145b] px-6 py-3.5 text-sm font-semibold text-white shadow-lg transition hover:bg-[#641770] disabled:cursor-wait disabled:opacity-60"><Save className="h-4 w-4" />{salvando ? "Salvando..." : "Salvar alterações"}</button>
      </div>
    </div>
  );
}
