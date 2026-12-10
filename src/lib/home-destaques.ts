export type FaixaDestaqueHome = {
  id: "maria" | "egito" | "tailandia";
  titulo: string;
  texto: string;
  imagem: string;
  destino: string;
  tipoDestino?: "experiencia" | "link";
  experienciaId?: string;
};

export const DESTAQUES_HOME_PADRAO: FaixaDestaqueHome[] = [
  {
    id: "maria",
    titulo: "Caminho de Maria Madalena",
    texto: "Embarque em uma jornada transcendental pelas trilhas sagradas do Caminho de Maria Madalena, onde cada passo é uma dança entre o divino e o terreno. Descubra os segredos ancestrais que sussurram nas brisas das paisagens místicas. Neste roteiro de transformação espiritual, o Caminho de Maria Madalena torna-se a entrada para uma imersão interior profunda. Desperte seu espírito, abrace a jornada, e permita que os sentimentos despertos guiem seu caminho para a autodescoberta.",
    imagem: "/images/tematicos/maria-madalena-rosas-faixa.webp",
    destino: "/experiencias/caminho-de-maria-madalena",
  },
  {
    id: "tailandia",
    titulo: "Jornada Espiritual Tailândia",
    texto: "Viajar para a Tailândia significa vivenciar os sentimentos de felicidade e tranquilidade em seus estados mais puros. A Terra dos Sorrisos, como o país é conhecido, é guiada de acordo com o lema budista: sanuk sabai e saduak (seja feliz, fique tranquilo e contente-se com aquilo que a vida te oferece).",
    imagem: "/images/tematicos/tailandia-buda-faixa.webp",
    destino: "/experiencias/tailandia-iluminada",
  },
  {
    id: "egito",
    titulo: "Jornada Egito Espiritual",
    texto: "Um passeio para acessar os seis sentidos. Assim é o pacote que nós desenhamos especialmente para aqueles que, além de realizar o sonho de conhecer o Egito, querem desfrutar das sensações que a energia egípcia emana de sua espiritualidade latente e misteriosa.",
    imagem: "/images/tematicos/egito-piramides-cairo.jpg",
    destino: "/destinos/egito",
  },
];

export function destinoDestaqueValido(valor: unknown): valor is string {
  if (typeof valor !== "string" || !valor.trim() || valor.length > 2048) return false;
  const destino = valor.trim();
  if (destino.startsWith("/") && !destino.startsWith("//")) return true;
  try {
    const url = new URL(destino);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

export function normalizarDestaquesHome(valor: unknown): FaixaDestaqueHome[] {
  if (!Array.isArray(valor)) return DESTAQUES_HOME_PADRAO;
  return DESTAQUES_HOME_PADRAO.map((padrao) => {
    const salvo = valor.find((item) => item && typeof item === "object" && (item as { id?: unknown }).id === padrao.id) as Partial<FaixaDestaqueHome> | undefined;
    if (!salvo) return padrao;
    return {
      id: padrao.id,
      titulo: typeof salvo.titulo === "string" ? salvo.titulo.slice(0, 120) : padrao.titulo,
      texto: typeof salvo.texto === "string" ? salvo.texto.slice(0, 1800) : padrao.texto,
      imagem: typeof salvo.imagem === "string" && salvo.imagem ? salvo.imagem : padrao.imagem,
      destino: destinoDestaqueValido(salvo.destino) ? salvo.destino.trim() : padrao.destino,
      tipoDestino: salvo.tipoDestino === "experiencia" ? "experiencia" : "link",
      experienciaId: typeof salvo.experienciaId === "string" ? salvo.experienciaId : undefined,
    };
  });
}
