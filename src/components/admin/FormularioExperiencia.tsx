"use client";

/**
 * Formulário de experiência.
 *
 * Edita o português. Inglês e espanhol são preservados no salvamento — o
 * formulário nunca sobrescreve idioma que não mostra.
 */

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ImageIcon, UploadCloud } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { prepararUploadImagemExperiencia, salvarExperiencia } from "@/lib/actions/admin";
import { EditorImagemUpload } from "@/components/admin/EditorImagemUpload";
import { escopoDaExperiencia } from "@/lib/escopo-experiencia";
import { t } from "@/lib/utils";
import type { Category, DestinationWithCountry, ExperienceWithRelations, I18nField } from "@/types/models";

interface Props {
  experiencia?: ExperienceWithRelations | null;
  categorias: Category[];
  destinos: DestinationWithCountry[];
  destinoInicialId?: string;
}

/** Mesmos valores do array `intentions`, usados pelo Journey Builder. */
const INTENCOES = [
  { valor: "meditacao", rotulo: "Meditação" },
  { valor: "natureza", rotulo: "Natureza" },
  { valor: "cultura_local", rotulo: "Cultura local" },
  { valor: "autoconhecimento", rotulo: "Autoconhecimento" },
  { valor: "descanso", rotulo: "Descanso" },
  { valor: "aventura", rotulo: "Aventura" },
  { valor: "yoga", rotulo: "Yoga" },
  { valor: "cerimonias", rotulo: "Cerimônias" },
  { valor: "historia", rotulo: "História" },
];

const CATEGORIAS_VISIVEIS = new Set([
  "viagens e peregrinacoes",
  "retiros e imersoes",
  "workshops e aulas",
]);

function normalizarNomeCategoria(valor: string): string {
  return valor
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/&/g, " e ")
    .replace(/[^a-z0-9]+/gi, " ")
    .trim()
    .toLocaleLowerCase("pt-BR");
}

function categoriasPermitidas(categorias: Category[]): Category[] {
  return categorias.filter((categoria) => {
    const nome = normalizarNomeCategoria(t(categoria.name as I18nField, "pt"));
    return CATEGORIAS_VISIVEIS.has(nome);
  });
}

const DIFICULDADES = [
  { valor: "beginner", rotulo: "Leve" },
  { valor: "intermediate", rotulo: "Moderada" },
  { valor: "advanced", rotulo: "Exigente" },
  { valor: "all_levels", rotulo: "Todos os níveis" },
];

/**
 * Público e layout — os dois campos que mudam a página inteira.
 *
 * Sem eles no painel, os quatro layouts só existiriam por script: toda
 * experiência criada aqui nasceria clássica e para viajante, sem jeito de
 * mudar. As descrições dizem QUANDO usar cada um, porque o nome sozinho
 * não conta (a diferença entre "roteiro" e "clássico" é quanta coisa o
 * conteúdo tem, não o gosto de quem cadastra).
 */
const PUBLICOS = [
  {
    valor: "viajante",
    rotulo: "Viajante — vende vaga",
    ajuda: "Tem data, vaga e botão de reserva. Aparece no catálogo /experiencias.",
  },
  {
    valor: "facilitador",
    rotulo: "Facilitadora — leva o próprio grupo",
    ajuda:
      "Sem data e sem vaga: o caminho é a conversa com a consultora. Aparece em /para-facilitadores e FICA FORA do catálogo.",
  },
];

const LAYOUTS = [
  {
    valor: "classico",
    rotulo: "Clássico",
    ajuda: "Coluna de conteúdo com as datas e a reserva ao lado. Serve à jornada curta.",
    publico: "viajante",
  },
  {
    valor: "roteiro",
    rotulo: "Roteiro dia a dia",
    ajuda:
      "O dia a dia vira o eixo da página. Só faz sentido com o roteiro cadastrado — sem nenhum dia, a página cai para o Clássico sozinha.",
    publico: "viajante",
  },
  {
    valor: "territorio",
    rotulo: "Território (completo)",
    ajuda:
      "Territórios, vivências e o bloco de parceria. É o layout dos modelos de Peru, Marrocos e Amazônia.",
    publico: "facilitador",
  },
  {
    valor: "convite",
    rotulo: "Convite (enxuto)",
    ajuda:
      "Imagem grande, texto curto e uma conversa. Para quando o conteúdo ainda é pouco — o completo com pouca coisa parece site em construção.",
    publico: "facilitador",
  },
];

export function FormularioExperiencia({ experiencia, categorias, destinos, destinoInicialId }: Props) {
  const router = useRouter();
  const [pendente, iniciar] = useTransition();
  const [erro, setErro] = useState<string | null>(null);
  const [campoComErro, setCampoComErro] = useState<string | null>(null);
  const [salvo, setSalvo] = useState(false);
  const [previewCapa, setPreviewCapa] = useState<string>(experiencia?.hero_image ?? "");
  const [nomeArquivoCapa, setNomeArquivoCapa] = useState<string>("");
  const [arquivoCapaEditada, setArquivoCapaEditada] = useState<File | null>(null);
  const previewBlobRef = useRef<string | null>(null);

  useEffect(() => () => {
    if (previewBlobRef.current) URL.revokeObjectURL(previewBlobRef.current);
  }, []);

  const atual = {
    titulo: t(experiencia?.title as I18nField, "pt"),
    slug: t(experiencia?.slug as I18nField, "pt"),
    resumo: t(experiencia?.short_description as I18nField, "pt"),
    descricao: t(experiencia?.description as I18nField, "pt"),
    paraQuem: t(experiencia?.who_is_this_for as I18nField, "pt"),
    chapeu: t(experiencia?.hero_kicker as I18nField, "pt"),
    subtitulo: t(experiencia?.subtitle as I18nField, "pt"),
    periodo: t(experiencia?.period_label as I18nField, "pt"),
    porQueCriamos: t(experiencia?.why_created as I18nField, "pt"),
    propostaDeValor: t(experiencia?.value_proposition as I18nField, "pt"),
    apenasRelaxe: t(experiencia?.relax_text as I18nField, "pt"),
    fechamentoTitulo: t(experiencia?.closing_title as I18nField, "pt"),
    fechamentoTexto: t(experiencia?.closing_text as I18nField, "pt"),
  };

  // O layout escolhido acompanha o público: marcar "facilitadora" e deixar
  // o layout em "clássico" produz uma página com barra de reserva vazia
  // para quem não vai reservar nada.
  const [publico, setPublico] = useState<string>(experiencia?.audience ?? "viajante");
  const [layout, setLayout] = useState<string>(experiencia?.template ?? "classico");
  const metadataAtual = (experiencia?.metadata && typeof experiencia.metadata === "object"
    ? experiencia.metadata
    : {}) as Record<string, unknown>;
  const [escopoRoteiro, setEscopoRoteiro] = useState<"nacional" | "internacional" | "">(
    metadataAtual.route_scope === "nacional" || metadataAtual.route_scope === "internacional"
      ? metadataAtual.route_scope
      : experiencia
        ? (() => {
            const inferido = escopoDaExperiencia(experiencia);
            return inferido === "outros" ? "" : inferido;
          })()
        : ""
  );

  function trocarPublico(novo: string) {
    setPublico(novo);
    const combina = LAYOUTS.find((l) => l.valor === layout)?.publico === novo;
    if (!combina) setLayout(novo === "facilitador" ? "territorio" : "classico");
  }

  const intencoesAtuais = new Set(experiencia?.intentions ?? []);

  function escolherCapa(arquivo: File) {
    if (previewBlobRef.current) URL.revokeObjectURL(previewBlobRef.current);
    const preview = URL.createObjectURL(arquivo);
    previewBlobRef.current = preview;
    setArquivoCapaEditada(arquivo);
    setNomeArquivoCapa(arquivo.name);
    setPreviewCapa(preview);
  }

  function enviar(dados: FormData) {
    setErro(null);
    setCampoComErro(null);
    setSalvo(false);

    iniciar(async () => {
      try {
        const arquivo = arquivoCapaEditada;
        let urlDaCapa = String(dados.get("hero_image_existing") ?? "");

        if (arquivo instanceof File && arquivo.size > 0) {
          const preparo = await prepararUploadImagemExperiencia(arquivo.name, arquivo.type, arquivo.size);

          if (!preparo.success || !preparo.bucket || !preparo.path || !preparo.token || !preparo.url) {
            setErro(preparo.error ?? "Não foi possível enviar a imagem de capa.");
            setCampoComErro("hero_image_file");
            window.scrollTo({ top: 0, behavior: "smooth" });
            return;
          }

          const supabase = createClient();
          const upload = await supabase.storage
            .from(preparo.bucket)
            .uploadToSignedUrl(preparo.path, preparo.token, arquivo, {
              contentType: arquivo.type,
              cacheControl: "31536000",
            });

          if (upload.error) {
            console.error("[admin] upload da capa:", upload.error.message);
            setErro("Não foi possível enviar a imagem de capa. Tente novamente.");
            setCampoComErro("hero_image_file");
            window.scrollTo({ top: 0, behavior: "smooth" });
            return;
          }

          urlDaCapa = preparo.url;
          if (previewBlobRef.current) URL.revokeObjectURL(previewBlobRef.current);
          previewBlobRef.current = null;
          setPreviewCapa(preparo.url);
          setArquivoCapaEditada(null);
        }

        // Monta um FormData limpo. Assim o File nunca é serializado junto com
        // os campos e a URL pública que acabou de ser criada é enviada de forma
        // explícita para a ação de salvamento.
        const dadosParaSalvar = new FormData();
        for (const [chave, valor] of dados.entries()) {
          if (chave === "hero_image_file" || chave === "hero_image_existing") continue;
          if (typeof valor === "string") dadosParaSalvar.append(chave, valor);
        }
        dadosParaSalvar.set("hero_image", urlDaCapa);

        const resultado = await salvarExperiencia(dadosParaSalvar);

        if (!resultado.success) {
          setErro(resultado.error ?? "Não foi possível salvar.");
          setCampoComErro(resultado.campo ?? null);
          window.scrollTo({ top: 0, behavior: "smooth" });
          return;
        }

        setSalvo(true);

        if (!experiencia && resultado.id) {
          router.push(`/admin/experiencias/${resultado.id}`);
          return;
        }

        // A edição concluiu no banco: volta ao catálogo e exibe confirmação
        // persistente na próxima página, em vez de apenas atualizar o formulário.
        router.replace("/admin/experiencias?salvo=1");
      } catch (err) {
        console.error("[admin] falha inesperada ao salvar experiência:", err);
        setErro("Não foi possível concluir o salvamento. Verifique sua conexão e tente novamente.");
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    });
  }

  const classe = (campo: string) =>
    `w-full rounded-lg border bg-surface px-3.5 py-2.5 text-sm transition-colors focus:outline-none focus:ring-2 ${
      campoComErro === campo
        ? "border-red-400 focus:ring-red-500/20"
        : "border-border focus:border-secondary-500 focus:ring-secondary-500/20"
    }`;

  return (
    <form action={enviar} className="space-y-8">
      {experiencia && <input type="hidden" name="id" value={experiencia.id} />}

      {erro && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {erro}
        </div>
      )}
      {salvo && !erro && (
        <div role="status" className="rounded-lg border border-success/30 bg-success/5 px-4 py-3 text-sm text-success">
          Salvo.
        </div>
      )}

      <fieldset className="space-y-4 rounded-xl border border-border bg-surface p-6">
        <legend className="px-2 font-heading text-lg text-primary-700">Identificação</legend>

        <div>
          <label htmlFor="title_pt" className="mb-1.5 block text-sm font-medium text-primary-700">
            Título *
          </label>
          <input
            id="title_pt"
            name="title_pt"
            defaultValue={atual.titulo}
            required
            maxLength={160}
            className={classe("title_pt")}
          />
        </div>

        <div>
          <label htmlFor="slug_pt" className="mb-1.5 block text-sm font-medium text-primary-700">
            Endereço da página
          </label>
          <div className="flex items-center gap-2">
            <span className="shrink-0 text-sm text-text-muted">/experiencias/</span>
            <input
              id="slug_pt"
              name="slug_pt"
              defaultValue={atual.slug}
              maxLength={90}
              placeholder="gerado a partir do título"
              className={classe("slug_pt")}
            />
          </div>
          {experiencia && (
            <p className="mt-1 text-xs text-amber-700">
              Mudar o endereço quebra links já compartilhados desta página.
            </p>
          )}
        </div>

        <div>
          <label htmlFor="short_description_pt" className="mb-1.5 block text-sm font-medium text-primary-700">
            Resumo
          </label>
          <textarea
            id="short_description_pt"
            name="short_description_pt"
            defaultValue={atual.resumo}
            rows={3}
            maxLength={500}
            className={`resize-none ${classe("short_description_pt")}`}
          />
          <p className="mt-1 text-xs text-text-muted">
            Aparece no card, na busca e é o que o Concierge usa ao recomendar. Obrigatório para publicar.
          </p>
        </div>

        <div>
          <label htmlFor="description_pt" className="mb-1.5 block text-sm font-medium text-primary-700">
            Descrição completa
          </label>
          <textarea
            id="description_pt"
            name="description_pt"
            defaultValue={atual.descricao}
            rows={10}
            maxLength={8000}
            className={`resize-y ${classe("description_pt")}`}
          />
        </div>

        <div>
          <label htmlFor="who_is_this_for_pt" className="mb-1.5 block text-sm font-medium text-primary-700">
            Para quem é esta jornada
          </label>
          <textarea
            id="who_is_this_for_pt"
            name="who_is_this_for_pt"
            defaultValue={atual.paraQuem}
            rows={4}
            maxLength={2000}
            placeholder="Para quem busca… E não é para quem espera…"
            className={`resize-y ${classe("who_is_this_for_pt")}`}
          />
          <p className="mt-1 text-xs text-text-muted">
            Dizer para quem <strong>não</strong> é evita frustração e ajuda quem está decidindo.
            Aparece em destaque na página.
          </p>
        </div>

        {/* ── O esqueleto de 8 seções ─────────────────────────────────── */}
        <fieldset className="rounded-xl border border-border bg-warm-gray/25 p-5">
          <legend className="px-2 text-sm font-semibold text-primary-700">
            As seções da página, na ordem do padrão
          </legend>
          <p className="mb-5 text-xs text-text-muted">
            Toda página de roteiro segue a mesma ordem: título, introdução, por que criamos,
            o que é, por que participar, a jornada dia a dia, apenas relaxe e quem conduz.
            Seção sem texto não é desenhada — nada aqui é obrigatório para salvar, mas o que
            ficar vazio some da página.
          </p>

          <div className="mb-5 rounded-xl border border-secondary-200 bg-white/80 p-4">
            <label htmlFor="route_scope" className="mb-1.5 block text-sm font-semibold text-primary-700">
              Abrangência do roteiro
            </label>
            <select
              id="route_scope"
              name="route_scope"
              value={escopoRoteiro}
              onChange={(e) => setEscopoRoteiro(e.target.value as "nacional" | "internacional" | "")}
              className={classe("route_scope")}
            >
              <option value="">Selecione a abrangência</option>
              <option value="nacional">Nacional · dentro do Brasil</option>
              <option value="internacional">Internacional · fora do Brasil</option>
            </select>
            <p className="mt-1 text-xs text-text-muted">
              Essa classificação organiza o catálogo interno e identifica o roteiro no site.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="subtitle_pt" className="mb-1.5 block text-sm font-medium text-primary-700">
                Subtítulo <span className="font-normal text-text-muted">(seção 1)</span>
              </label>
              <input
                id="subtitle_pt"
                name="subtitle_pt"
                defaultValue={atual.subtitulo}
                maxLength={200}
                placeholder="As Três Faces do Divino"
                className={classe("subtitle_pt")}
              />
            </div>

            <div>
              <label
                htmlFor="period_label_pt"
                className="mb-1.5 block text-sm font-medium text-primary-700"
              >
                Período <span className="font-normal text-text-muted">(seção 1)</span>
              </label>
              <input
                id="period_label_pt"
                name="period_label_pt"
                defaultValue={atual.periodo}
                maxLength={120}
                placeholder="De 12/05 a 19/05"
                className={classe("period_label_pt")}
              />
              <p className="mt-1 text-xs text-text-muted">
                Texto livre para o topo. As saídas com vaga continuam vindo da aba de datas.
              </p>
            </div>
          </div>

          <div className="mt-5">
            <label htmlFor="why_created_pt" className="mb-1.5 block text-sm font-medium text-primary-700">
              Por que criamos esta jornada <span className="font-normal text-text-muted">(seção 3)</span>
            </label>
            <textarea
              id="why_created_pt"
              name="why_created_pt"
              defaultValue={atual.porQueCriamos}
              rows={4}
              maxLength={4000}
              placeholder="O propósito e a intenção de colocar esta experiência no mundo."
              className={`resize-y ${classe("why_created_pt")}`}
            />
          </div>

          <div className="mt-5">
            <label
              htmlFor="value_proposition_pt"
              className="mb-1.5 block text-sm font-medium text-primary-700"
            >
              Por que participar <span className="font-normal text-text-muted">(seção 5)</span>
            </label>
            <textarea
              id="value_proposition_pt"
              name="value_proposition_pt"
              defaultValue={atual.propostaDeValor}
              rows={3}
              maxLength={2000}
              placeholder="O texto de abertura. Os itens em lista ficam nos destaques."
              className={`resize-y ${classe("value_proposition_pt")}`}
            />
          </div>

          <div className="mt-5">
            <label htmlFor="relax_text_pt" className="mb-1.5 block text-sm font-medium text-primary-700">
              Apenas relaxe <span className="font-normal text-text-muted">(seção 7)</span>
            </label>
            <textarea
              id="relax_text_pt"
              name="relax_text_pt"
              defaultValue={atual.apenasRelaxe}
              rows={4}
              maxLength={4000}
              placeholder="Preciso ter experiência? E se eu for sozinha? Como funciona a logística?"
              className={`resize-y ${classe("relax_text_pt")}`}
            />
            <p className="mt-1 text-xs text-text-muted">
              Quebra de objeção. As perguntas uma a uma ficam nas perguntas frequentes.
            </p>
          </div>
        </fieldset>

        {/* ── Público e layout ────────────────────────────────────────── */}
        <fieldset className="rounded-xl border border-secondary-200 bg-secondary-50/40 p-5">
          <legend className="px-2 text-sm font-semibold text-primary-700">
            Para quem é a página, e como ela se organiza
          </legend>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="audience" className="mb-1.5 block text-sm font-medium text-primary-700">
                Público
              </label>
              <select
                id="audience"
                name="audience"
                value={publico}
                onChange={(e) => trocarPublico(e.target.value)}
                className={classe("audience")}
              >
                {PUBLICOS.map((p) => (
                  <option key={p.valor} value={p.valor}>
                    {p.rotulo}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-xs text-text-muted">
                {PUBLICOS.find((p) => p.valor === publico)?.ajuda}
              </p>
            </div>

            <div>
              <label htmlFor="template" className="mb-1.5 block text-sm font-medium text-primary-700">
                Layout da página
              </label>
              <select
                id="template"
                name="template"
                value={layout}
                onChange={(e) => setLayout(e.target.value)}
                className={classe("template")}
              >
                {LAYOUTS.filter((l) => l.publico === publico).map((l) => (
                  <option key={l.valor} value={l.valor}>
                    {l.rotulo}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-xs text-text-muted">
                {LAYOUTS.find((l) => l.valor === layout)?.ajuda}
              </p>
            </div>
          </div>

          <div className="mt-5">
            <label htmlFor="hero_kicker_pt" className="mb-1.5 block text-sm font-medium text-primary-700">
              Chapéu do topo
            </label>
            <input
              id="hero_kicker_pt"
              name="hero_kicker_pt"
              defaultValue={atual.chapeu}
              maxLength={120}
              placeholder="Parceria para terapeutas e facilitadoras · Peru"
              className={classe("hero_kicker_pt")}
            />
            <p className="mt-1 text-xs text-text-muted">
              A linha curta em caixa alta acima do título. Vazio, o layout usa a categoria (viajante)
              ou o destino (facilitadora).
            </p>
          </div>

          <div className="mt-5 grid gap-5">
            <div>
              <label
                htmlFor="closing_title_pt"
                className="mb-1.5 block text-sm font-medium text-primary-700"
              >
                Título do convite final
              </label>
              <input
                id="closing_title_pt"
                name="closing_title_pt"
                defaultValue={atual.fechamentoTitulo}
                maxLength={200}
                placeholder="Sinta o chamado do Peru Sagrado"
                className={classe("closing_title_pt")}
              />
              <p className="mt-1 text-xs text-text-muted">
                Vazio, o bloco de fechamento não é desenhado. É de propósito: um convite genérico no
                fim de uma página específica soa como rodapé de modelo.
              </p>
            </div>

            <div>
              <label
                htmlFor="closing_text_pt"
                className="mb-1.5 block text-sm font-medium text-primary-700"
              >
                Texto do convite final
              </label>
              <textarea
                id="closing_text_pt"
                name="closing_text_pt"
                defaultValue={atual.fechamentoTexto}
                rows={3}
                maxLength={2000}
                className={`resize-y ${classe("closing_text_pt")}`}
              />
            </div>
          </div>
        </fieldset>

        <div>
          <span className="mb-2 block text-sm font-medium text-primary-700">Imagem de capa</span>
          <input
            type="hidden"
            name="hero_image_existing"
            value={experiencia?.hero_image ?? ""}
          />

          <EditorImagemUpload
            aspectRatio={16 / 7}
            onProcessed={escolherCapa}
            disabled={pendente}
            triggerClassName="block w-full border-0 bg-transparent p-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary-500 focus-visible:ring-offset-2 rounded-2xl"
          >
            <div className={`group relative block overflow-hidden rounded-2xl border border-dashed transition ${
              campoComErro === "hero_image_file"
                ? "border-red-400 bg-red-50/40"
                : "border-[#d8c7aa] bg-[#fbf6ec] hover:border-secondary-400"
            }`}>
              {previewCapa ? (
                <div className="relative aspect-[16/7] overflow-hidden bg-warm-gray">
                  <img
                    src={previewCapa}
                    alt="Prévia da capa da experiência"
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.01]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
                  <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between gap-3">
                    <span className="rounded-full bg-black/45 px-3 py-1.5 text-xs font-medium text-white backdrop-blur">
                      {nomeArquivoCapa || "Capa atual"}
                    </span>
                    <span className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-primary-700 shadow">
                      Trocar ou editar imagem
                    </span>
                  </div>
                </div>
              ) : (
                <div className="flex min-h-44 flex-col items-center justify-center px-6 py-8 text-center">
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-secondary-100 text-secondary-700">
                    <ImageIcon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="mt-4 text-sm font-semibold text-primary-700">
                    Escolha a foto de capa
                  </span>
                  <span className="mt-1 text-xs leading-relaxed text-text-muted">
                    JPG, PNG, WebP ou AVIF · até 25 MB
                  </span>
                </div>
              )}
            </div>
          </EditorImagemUpload>
          <p className="mt-2 flex items-center gap-2 text-xs text-text-muted">
            <UploadCloud className="h-3.5 w-3.5" aria-hidden="true" />
            O arquivo é enviado direto para o armazenamento da NeoSenses ao salvar.
          </p>
        </div>
      </fieldset>

      <fieldset className="space-y-4 rounded-xl border border-border bg-surface p-6">
        <legend className="px-2 font-heading text-lg text-primary-700">Classificação</legend>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="category_id" className="mb-1.5 block text-sm font-medium text-primary-700">
              Categoria
            </label>
            <select
              id="category_id"
              name="category_id"
              defaultValue={experiencia?.category_id ?? ""}
              className={classe("category_id")}
            >
              <option value="">—</option>
              {categoriasPermitidas(categorias).map((c) => (
                <option key={c.id} value={c.id}>
                  {t(c.name as I18nField, "pt")}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="destination_id" className="mb-1.5 block text-sm font-medium text-primary-700">
              Destino <span className="font-normal text-text-muted">(opcional)</span>
            </label>

            {destinos.length > 0 ? (
              <>
                <select
                  id="destination_id"
                  name="destination_id"
                  defaultValue={experiencia?.destination_id ?? destinoInicialId ?? ""}
                  className={classe("destination_id")}
                >
                  <option value="">Selecione um destino</option>
                  {destinos.map((d) => (
                    <option key={d.id} value={d.id}>
                      {t(d.name as I18nField, "pt")}
                      {d.country ? ` · ${t(d.country.name as I18nField, "pt")}` : ""}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-xs text-text-muted">
                  Vincular um destino permite usar clima, altitude e filtros do catálogo.
                </p>
              </>
            ) : (
              <>
                <input type="hidden" name="destination_id" value={experiencia?.destination_id ?? ""} />
                <div className="rounded-xl border border-[#e4d4b6] bg-[#fff8e8] px-4 py-3 text-sm text-[#765616]">
                  Nenhum destino está cadastrado ainda. Isso não impede a publicação desta experiência.
                </div>
              </>
            )}
          </div>
        </div>

        <div>
          <span className="mb-2 block text-sm font-medium text-primary-700">Indicada para</span>
          <div className="flex flex-wrap gap-2">
            {INTENCOES.map((i) => (
              <label
                key={i.valor}
                className="flex cursor-pointer items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm transition hover:border-secondary-300 has-[:checked]:border-secondary-500 has-[:checked]:bg-secondary-50"
              >
                <input
                  type="checkbox"
                  name="intentions"
                  value={i.valor}
                  defaultChecked={intencoesAtuais.has(i.valor)}
                  className="accent-secondary-500"
                />
                {i.rotulo}
              </label>
            ))}
          </div>
          <p className="mt-2 text-xs text-text-muted">
            É o que o montador de roteiro usa para casar a experiência com o que a pessoa procura.
          </p>
        </div>
      </fieldset>

      <fieldset className="space-y-4 rounded-xl border border-border bg-surface p-6">
        <legend className="px-2 font-heading text-lg text-primary-700">Formato e valores</legend>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="duration_days" className="mb-1.5 block text-sm font-medium text-primary-700">
              Duração (dias)
            </label>
            <input
              id="duration_days"
              name="duration_days"
              type="number"
              min={1}
              max={365}
              defaultValue={experiencia?.duration_days ?? ""}
              className={classe("duration_days")}
            />
          </div>
          <div>
            <label htmlFor="group_size_min" className="mb-1.5 block text-sm font-medium text-primary-700">
              Grupo mínimo
            </label>
            <input
              id="group_size_min"
              name="group_size_min"
              type="number"
              min={1}
              defaultValue={experiencia?.group_size_min ?? ""}
              className={classe("group_size_min")}
            />
          </div>
          <div>
            <label htmlFor="group_size_max" className="mb-1.5 block text-sm font-medium text-primary-700">
              Grupo máximo
            </label>
            <input
              id="group_size_max"
              name="group_size_max"
              type="number"
              min={1}
              defaultValue={experiencia?.group_size_max ?? ""}
              className={classe("group_size_max")}
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="price_from" className="mb-1.5 block text-sm font-medium text-primary-700">
              A partir de (R$)
            </label>
            <input
              id="price_from"
              name="price_from"
              type="number"
              min={0}
              step="0.01"
              defaultValue={experiencia?.price_from ?? ""}
              className={classe("price_from")}
            />
          </div>
          <div>
            <label htmlFor="difficulty" className="mb-1.5 block text-sm font-medium text-primary-700">
              Esforço físico
            </label>
            <select
              id="difficulty"
              name="difficulty"
              defaultValue={experiencia?.difficulty ?? "all_levels"}
              className={classe("difficulty")}
            >
              {DIFICULDADES.map((d) => (
                <option key={d.valor} value={d.valor}>
                  {d.rotulo}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="sort_order" className="mb-1.5 block text-sm font-medium text-primary-700">
              Ordem na listagem
            </label>
            <input
              id="sort_order"
              name="sort_order"
              type="number"
              defaultValue={experiencia?.sort_order ?? 0}
              className={classe("sort_order")}
            />
          </div>
        </div>
      </fieldset>

      <fieldset className="space-y-4 rounded-xl border border-border bg-surface p-6">
        <legend className="px-2 font-heading text-lg text-primary-700">Publicação</legend>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="status" className="mb-1.5 block text-sm font-medium text-primary-700">
              Situação
            </label>
            <select
              id="status"
              name="status"
              defaultValue={experiencia?.status ?? "published"}
              className={classe("status")}
            >
              <option value="draft">Rascunho — não aparece no site</option>
              <option value="published">No ar — visível para todos</option>
              <option value="sold_out">Esgotada</option>
              <option value="archived">Arquivada</option>
            </select>
          </div>

          <label className="flex items-center gap-3 self-end pb-2.5">
            <input
              type="checkbox"
              name="is_featured"
              defaultChecked={experiencia?.is_featured ?? false}
              className="h-4 w-4 accent-secondary-500"
            />
            <span className="text-sm text-primary-700">Destacar na home</span>
          </label>
        </div>
      </fieldset>

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={pendente}
          className="rounded-lg bg-primary-700 px-8 py-3 text-sm font-semibold text-white transition hover:bg-primary-800 disabled:opacity-60"
        >
          {pendente ? "Salvando…" : experiencia ? "Salvar alterações" : "Criar experiência"}
        </button>
        <button
          type="button"
          onClick={() => router.push("/admin/experiencias")}
          className="text-sm text-text-muted underline underline-offset-4 hover:text-primary-700"
        >
          Voltar à lista
        </button>
      </div>
    </form>
  );
}
