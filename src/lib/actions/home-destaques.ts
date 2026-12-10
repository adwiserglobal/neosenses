"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/server";
import { exigirPapel } from "@/lib/actions/auth";
import { destinoDestaqueValido, normalizarDestaquesHome, type FaixaDestaqueHome } from "@/lib/home-destaques";

const BUCKET = "experience-images";
const CHAVES = new Set(["maria", "egito", "tailandia"]);

export async function salvarDestaquesHome(faixas: FaixaDestaqueHome[]) {
  await exigirPapel(["admin", "editor"]);
  if (!Array.isArray(faixas) || faixas.length !== 3 || faixas.some((f) => !CHAVES.has(f.id))) {
    return { success: false, error: "Os três destaques precisam estar presentes." };
  }
  const limpas = normalizarDestaquesHome(faixas);
  if (limpas.some((f) => !f.titulo.trim() || !f.texto.trim())) {
    return { success: false, error: "Preencha o título e o texto dos três destaques." };
  }
  if (faixas.some((f) => !destinoDestaqueValido(f.destino))) {
    return { success: false, error: "Informe um endereço interno válido ou uma URL completa começando com http:// ou https://." };
  }
  const admin = createAdminClient();
  const { error } = await admin.from("settings").upsert({
    key: "home_featured_destinations",
    value: limpas as never,
    description: "Conteúdo editável dos três destinos em destaque na página inicial.",
    is_public: true,
  }, { onConflict: "key" });
  if (error) {
    console.error("[admin] salvar destinos em destaque:", error.message);
    return { success: false, error: "Não foi possível salvar os destaques." };
  }
  revalidatePath("/", "page");
  revalidatePath("/admin/destinos-em-destaque");
  return { success: true };
}

export async function prepararUploadDestaqueHome(id: string, nome: string, tipo: string, tamanho: number) {
  await exigirPapel(["admin", "editor"]);
  if (!CHAVES.has(id) || !["image/jpeg", "image/png", "image/webp", "image/avif"].includes(tipo) || !Number.isFinite(tamanho) || tamanho <= 0 || tamanho > 8 * 1024 * 1024) {
    return { success: false, error: "Imagem inválida. Use JPG, PNG, WebP ou AVIF de até 8 MB." };
  }
  const ext = tipo === "image/jpeg" ? "jpg" : tipo.split("/")[1];
  const path = `site/home-featured/${id}/${crypto.randomUUID()}.${ext}`;
  const admin = createAdminClient();
  const { data, error } = await admin.storage.from(BUCKET).createSignedUploadUrl(path);
  if (error || !data) {
    console.error("[admin] assinar upload de destaque:", error?.message);
    return { success: false, error: "Não foi possível preparar o envio da imagem." };
  }
  const { data: publicUrl } = admin.storage.from(BUCKET).getPublicUrl(path);
  return { success: true, bucket: BUCKET, path, token: data.token, url: publicUrl.publicUrl };
}

export async function publicarImagemDestaqueHome(id: string, url: string) {
  await exigirPapel(["admin", "editor"]);
  if (!CHAVES.has(id)) return { success: false, error: "Destaque inválido." };
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
  const prefixo = base ? `${base}/storage/v1/object/public/${BUCKET}/site/home-featured/${id}/` : "";
  if (!prefixo || !url.startsWith(prefixo) || url.length > 2048) return { success: false, error: "Imagem fora do armazenamento autorizado." };
  return { success: true };
}
