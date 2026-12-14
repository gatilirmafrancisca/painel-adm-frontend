import {
  CHAVES_FILTRO,
  CODIGO_UTM_FILTRO_REGEX,
  DATA_REGEX,
  GCLID_REGEX,
  LIMITE_PADRAO,
  LIMITES_POR_PAGINA,
  MERCADOPAGO_ID_REGEX,
  OBJECT_ID_REGEX,
  ORDENAVEIS,
  PERIODOS,
  SKIP_MAXIMO,
  VALOR_REGEX,
  type CampoOrdenacao,
  type ChaveFiltro,
  type Movimentacao,
  type Ordem,
  type Periodo,
} from "~/types/financeiro.type";

export const FUSO = "America/Sao_Paulo";

const formatoBrl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const formatoData = new Intl.DateTimeFormat("pt-BR", { timeZone: FUSO, day: "2-digit", month: "2-digit", year: "numeric" });
const formatoDataHora = new Intl.DateTimeFormat("pt-BR", {
  timeZone: FUSO,
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});
const formatoIsoBrasilia = new Intl.DateTimeFormat("en-CA", { timeZone: FUSO, year: "numeric", month: "2-digit", day: "2-digit" });
const formatoNumero = new Intl.NumberFormat("pt-BR");

export const brl = (valor: number) => formatoBrl.format(valor);
export const numero = (valor: number) => formatoNumero.format(valor);

/** Sinal de menos tipográfico (U+2212), para o valor não depender só da cor. */
export const MENOS = "\u2212";

/** C\u00f3digo de UTM leg\u00edvel na tela: LANDING_PAGE vira "Landing page". O c\u00f3digo cru fica no detalhe. */
export function rotuloCodigo(codigo: string): string {
  const texto = codigo.toLowerCase().replace(/_/g, " ").trim();
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

export function valorComSinal(m: Pick<Movimentacao, "tipo" | "valor">) {
  return `${m.tipo === "SAIDA" ? MENOS : "+"}\u00A0${brl(m.valor)}`;
}

export function saldoComSinal(valor: number) {
  if (valor === 0) return brl(0);
  return `${valor < 0 ? MENOS : "+"}\u00A0${brl(Math.abs(valor))}`;
}

const dataValida = (iso: string) => !Number.isNaN(new Date(iso).getTime());
export const dataCurta = (iso: string) => (dataValida(iso) ? formatoData.format(new Date(iso)) : "");
export const dataHora = (iso: string) => (dataValida(iso) ? formatoDataHora.format(new Date(iso)) : "");
/** "AAAA-MM-DD" do instante no fuso de Brasília. */
export const isoBrasilia = (data: Date) => formatoIsoBrasilia.format(data);
export const hojeBrasilia = () => isoBrasilia(new Date());

// ---------- período ----------

const doisDigitos = (n: number) => String(n).padStart(2, "0");
const ultimoDia = (ano: number, mes: number) => new Date(Date.UTC(ano, mes, 0)).getUTCDate();

/** Datas (inclusivas, no fuso de Brasília) de cada período pronto. `tudo` e `personalizado` devolvem null. */
export function intervaloDoPeriodo(periodo: Periodo, hoje = hojeBrasilia()): { dataInicio: string; dataFim: string } | null {
  const [ano, mes] = hoje.split("-").map(Number);
  switch (periodo) {
    case "mes-atual":
      return { dataInicio: `${ano}-${doisDigitos(mes)}-01`, dataFim: `${ano}-${doisDigitos(mes)}-${ultimoDia(ano, mes)}` };
    case "mes-anterior": {
      const a = mes === 1 ? ano - 1 : ano;
      const m = mes === 1 ? 12 : mes - 1;
      return { dataInicio: `${a}-${doisDigitos(m)}-01`, dataFim: `${a}-${doisDigitos(m)}-${ultimoDia(a, m)}` };
    }
    case "30d": {
      const [a, m, d] = hoje.split("-").map(Number);
      const inicio = new Date(Date.UTC(a, m - 1, d - 29));
      return { dataInicio: inicio.toISOString().slice(0, 10), dataFim: hoje };
    }
    case "ano":
      return { dataInicio: `${ano}-01-01`, dataFim: `${ano}-12-31` };
    default:
      return null;
  }
}

export function lerPeriodo(params: URLSearchParams): Periodo {
  const bruto = params.get("periodo");
  if (bruto && (PERIODOS as readonly string[]).includes(bruto)) return bruto as Periodo;
  return params.get("dataInicio") || params.get("dataFim") ? "personalizado" : "mes-atual";
}

// ---------- validação dos filtros (mesmas regras do backend) ----------

function dataDoCalendario(texto: string) {
  if (!DATA_REGEX.test(texto)) return null;
  const [a, m, d] = texto.split("-").map(Number);
  const data = new Date(Date.UTC(a, m - 1, d));
  return data.getUTCFullYear() === a && data.getUTCMonth() === m - 1 && data.getUTCDate() === d ? data : null;
}

/** Aceita "1234,56", "1.234,56" e "1234.56"; devolve "1234.56" ou null. */
export function normalizarValor(texto: string): string | null {
  let t = texto.trim().replace(/^R\$\s*/i, "");
  if (!t) return null;
  if (t.includes(",")) t = t.replace(/\./g, "").replace(",", ".");
  return VALOR_REGEX.test(t) ? t : null;
}

export const normalizarCodigoUtm = (texto: string) => texto.trim().toUpperCase();

type Validador = (valor: string) => { valor: string } | { erro: string };

const contem = (limite: number): Validador => (v) => {
  const t = v.trim();
  return t.length > limite ? { erro: `Use até ${limite} caracteres.` } : { valor: t };
};
const codigoUtm: Validador = (v) => {
  const t = normalizarCodigoUtm(v);
  return CODIGO_UTM_FILTRO_REGEX.test(t) ? { valor: t } : { erro: "Use de 2 a 40 letras sem acento, números ou _." };
};
const enumerado = (lista: readonly string[]): Validador => (v) => (lista.includes(v) ? { valor: v } : { erro: "Opção inválida." });
const data: Validador = (v) => (dataDoCalendario(v) ? { valor: v } : { erro: "Data inválida." });
const valor: Validador = (v) => {
  const n = normalizarValor(v);
  return n ? { valor: n } : { erro: "Escreva o valor como 150 ou 150,50." };
};

const VALIDADORES: Record<ChaveFiltro, Validador> = {
  tipo: enumerado(["ENTRADA", "SAIDA"]),
  status: enumerado(["PENDENTE", "APROVADO", "CANCELADO"]),
  metodoPagamento: enumerado(["PIX", "DINHEIRO", "TRANSFERENCIA_BANCARIA", "MERCADO_PAGO"]),
  utmSource: codigoUtm,
  utmMedium: codigoUtm,
  utmCampaign: codigoUtm,
  gatoId: (v) => (OBJECT_ID_REGEX.test(v) ? { valor: v } : { erro: "Gato inválido." }),
  nomeDoador: contem(100),
  emailDoador: contem(254),
  descricao: contem(100),
  mercadoPagoId: (v) => {
    const t = v.trim();
    return MERCADOPAGO_ID_REGEX.test(t) ? { valor: t } : { erro: "O ID tem até 64 letras, números, _ ou -." };
  },
  gclid: (v) => {
    const t = v.trim();
    return GCLID_REGEX.test(t) ? { valor: t } : { erro: "O gclid tem de 10 a 500 letras, números, _ ou -." };
  },
  comGclid: enumerado(["true", "false"]),
  valorMin: valor,
  valorMax: valor,
  dataInicio: data,
  dataFim: data,
  criadoInicio: data,
  criadoFim: data,
};

export interface FiltrosValidados {
  /** Só os filtros válidos, prontos para a query (inclui o intervalo do período). */
  consulta: URLSearchParams;
  /** Mensagem por campo da URL que não passou na validação (não é enviado). */
  erros: Partial<Record<ChaveFiltro, string>>;
  periodo: Periodo;
  /** Quantos filtros (fora o período) estão valendo. */
  ativos: number;
}

export function validarFiltros(params: URLSearchParams, hoje = hojeBrasilia()): FiltrosValidados {
  const consulta = new URLSearchParams();
  const erros: FiltrosValidados["erros"] = {};
  const periodo = lerPeriodo(params);
  let ativos = 0;

  for (const chave of CHAVES_FILTRO) {
    if (chave === "dataInicio" || chave === "dataFim") continue;
    const bruto = params.get(chave);
    if (bruto === null || bruto.trim() === "") continue;
    const r = VALIDADORES[chave](bruto);
    if ("erro" in r) erros[chave] = r.erro;
    else {
      consulta.set(chave, r.valor);
      ativos++;
    }
  }

  const intervalo =
    periodo === "personalizado"
      ? { dataInicio: params.get("dataInicio") ?? "", dataFim: params.get("dataFim") ?? "" }
      : intervaloDoPeriodo(periodo, hoje);
  if (intervalo) {
    for (const chave of ["dataInicio", "dataFim"] as const) {
      const bruto = intervalo[chave];
      if (!bruto) continue;
      const r = VALIDADORES[chave](bruto);
      if ("erro" in r) erros[chave] = r.erro;
      else consulta.set(chave, r.valor);
    }
  }

  checarIntervalo(consulta, erros, "dataInicio", "dataFim");
  checarIntervalo(consulta, erros, "criadoInicio", "criadoFim");

  // gclid exato + "não veio do Google Ads" é contraditório (o backend dá 400):
  // vale o filtro mais específico.
  if (consulta.has("gclid") && consulta.get("comGclid") === "false") {
    erros.comGclid = "Não dá para combinar um gclid com 'Não veio do Google Ads'.";
    consulta.delete("comGclid");
    ativos--;
  }

  const min = consulta.get("valorMin");
  const max = consulta.get("valorMax");
  if (min && max && Number(min) > Number(max)) {
    erros.valorMax = "O valor máximo precisa ser maior que o mínimo.";
    consulta.delete("valorMax");
  }

  return { consulta, erros, periodo, ativos };
}

function checarIntervalo(
  consulta: URLSearchParams,
  erros: FiltrosValidados["erros"],
  inicio: "dataInicio" | "criadoInicio",
  fim: "dataFim" | "criadoFim",
) {
  const a = consulta.get(inicio);
  const b = consulta.get(fim);
  if (!a || !b) return;
  const da = dataDoCalendario(a)!;
  const db = dataDoCalendario(b)!;
  // Mesma regra do backend: anos de calendário (setUTCFullYear), não dias fixos.
  const limite = new Date(da);
  limite.setUTCFullYear(limite.getUTCFullYear() + 5);
  if (db < da) {
    erros[fim] = "A data final vem antes da inicial.";
    consulta.delete(fim);
  } else if (db > limite) {
    erros[fim] = "O intervalo pode ter no máximo 5 anos.";
    consulta.delete(fim);
  }
}

// ---------- paginação e ordenação ----------

export interface EstadoLista {
  pagina: number;
  limite: number;
  ordenarPor: CampoOrdenacao;
  ordem: Ordem;
}

export const ORDENACAO_PADRAO: Pick<EstadoLista, "ordenarPor" | "ordem"> = { ordenarPor: "dataConfirmacao", ordem: "desc" };

export const paginaMaxima = (limite: number) => Math.floor(SKIP_MAXIMO / limite) + 1;

export function lerEstadoLista(params: URLSearchParams): EstadoLista {
  const limiteBruto = Number(params.get("limite"));
  const limite = (LIMITES_POR_PAGINA as readonly number[]).includes(limiteBruto) ? limiteBruto : LIMITE_PADRAO;
  const paginaBruta = Number(params.get("pagina"));
  const pagina = Number.isInteger(paginaBruta) && paginaBruta >= 1 ? Math.min(paginaBruta, paginaMaxima(limite)) : 1;
  const ordenarBruto = params.get("ordenarPor");
  const ordenarPor = (ORDENAVEIS as readonly string[]).includes(ordenarBruto ?? "")
    ? (ordenarBruto as CampoOrdenacao)
    : ORDENACAO_PADRAO.ordenarPor;
  const ordem: Ordem = params.get("ordem") === "asc" ? "asc" : params.get("ordem") === "desc" ? "desc" : ORDENACAO_PADRAO.ordem;
  return { pagina, limite, ordenarPor, ordem };
}

/** Filtros + ordenação + paginação, como o GET /financeiro/movimentacoes espera. */
export function consultaDaLista(filtros: URLSearchParams, estado: EstadoLista) {
  const q = new URLSearchParams(filtros);
  q.set("pagina", String(estado.pagina));
  q.set("limite", String(estado.limite));
  q.set("ordenarPor", estado.ordenarPor);
  q.set("ordem", estado.ordem);
  return q;
}

/** Nome de quem doou, ou "Anônimo" quando o campo veio vazio. */
export const nomeOuAnonimo = (nome?: string) => (nome && nome.trim() ? nome : "Anônimo");
