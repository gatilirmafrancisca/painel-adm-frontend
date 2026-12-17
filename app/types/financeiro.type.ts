// Tipos e regras da tela Financeiro. As regras espelham o validador do painel-adm-backend
// (utils/financeiroFiltros.ts): o que não passa aqui daria 400 lá.

export const TIPOS = ["ENTRADA", "SAIDA"] as const;
export type TipoMovimentacao = (typeof TIPOS)[number];

export const STATUS_MOVIMENTACAO = ["APROVADO", "PENDENTE", "CANCELADO"] as const;
export type StatusMovimentacao = (typeof STATUS_MOVIMENTACAO)[number];

export const METODOS = ["PIX", "DINHEIRO", "TRANSFERENCIA_BANCARIA", "MERCADO_PAGO"] as const;
export type MetodoPagamento = (typeof METODOS)[number];

/** MERCADO_PAGO só entra pelo sync do backend de pagamentos. */
export const METODOS_MANUAIS = ["PIX", "DINHEIRO", "TRANSFERENCIA_BANCARIA"] as const;
export type MetodoManual = (typeof METODOS_MANUAIS)[number];

export const ROTULO_TIPO: Record<TipoMovimentacao, string> = { ENTRADA: "Entrada", SAIDA: "Saída" };
export const ROTULO_STATUS: Record<StatusMovimentacao, string> = {
  APROVADO: "Aprovado",
  PENDENTE: "Pendente",
  CANCELADO: "Cancelado",
};
export const ROTULO_METODO: Record<MetodoPagamento, string> = {
  PIX: "Pix",
  DINHEIRO: "Dinheiro",
  TRANSFERENCIA_BANCARIA: "Transferência",
  MERCADO_PAGO: "Mercado Pago",
};

export interface GatoResumido {
  _id: string;
  nome: string;
}

export interface Movimentacao {
  _id: string;
  valor: number;
  tipo: TipoMovimentacao;
  metodoPagamento: MetodoPagamento;
  status: StatusMovimentacao;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  gclid?: string;
  gatoId: GatoResumido | null;
  nomeDoador: string;
  emailDoador?: string;
  descricao?: string;
  mercadoPagoId?: string;
  dataConfirmacao: string;
  createdAt: string;
  updatedAt: string;
}

export interface Paginacao {
  pagina: number;
  limite: number;
  total: number;
  totalPaginas: number;
}

export interface ListaMovimentacoes {
  itens: Movimentacao[];
  paginacao: Paginacao;
}

export interface TotalAgrupado {
  quantidade: number;
  valor: number;
}

export interface GrupoOrigem extends TotalAgrupado {
  codigo: string | null;
}

export interface ResumoFinanceiro {
  entradas: number;
  saidas: number;
  saldo: number;
  quantidade: number;
  ticketMedio: number;
  pendentes: TotalAgrupado;
  cancelados: TotalAgrupado;
  googleAds: TotalAgrupado;
  porOrigem: GrupoOrigem[];
  porCampanha: GrupoOrigem[];
}

export interface PermissoesFinanceiro {
  admin: boolean;
}

/** Corpo do POST /financeiro/manual. */
export interface NovoLancamento {
  tipo: TipoMovimentacao;
  metodoPagamento: MetodoManual;
  status: StatusMovimentacao;
  valor: number;
  dataConfirmacao: string;
  nomeDoador?: string;
  emailDoador?: string;
  descricao?: string;
  gatoId?: string;
}

/** Corpo do PATCH /financeiro/:id (só as chaves que mudaram). */
export type EdicaoLancamento = Partial<Omit<NovoLancamento, "gatoId" | "metodoPagamento">> & {
  metodoPagamento?: MetodoManual;
  gatoId?: string | null;
};

// ---------- filtros, paginação e ordenação ----------

export const LIMITES_POR_PAGINA = [10, 25, 50, 100] as const;
export const LIMITE_PADRAO = 25;
export const LIMITE_EXPORTACAO = 10_000;
/** O backend recusa (pagina - 1) * limite acima disso. */
export const SKIP_MAXIMO = 50_000;

export const ORDENAVEIS = ["dataConfirmacao", "valor", "createdAt"] as const;
export type CampoOrdenacao = (typeof ORDENAVEIS)[number];
export type Ordem = "asc" | "desc";

export const PERIODOS = ["mes-atual", "mes-anterior", "30d", "ano", "tudo", "personalizado"] as const;
export type Periodo = (typeof PERIODOS)[number];
export const ROTULO_PERIODO: Record<Periodo, string> = {
  "mes-atual": "Este mês",
  "mes-anterior": "Mês passado",
  "30d": "Últimos 30 dias",
  ano: "Este ano",
  tudo: "Tudo",
  personalizado: "Personalizado",
};

/** Chaves de filtro aceitas pelo backend (mesmas em movimentacoes, resumo e exportar.xlsx). */
export const CHAVES_FILTRO = [
  "tipo",
  "status",
  "metodoPagamento",
  "utmSource",
  "utmMedium",
  "utmCampaign",
  "gatoId",
  "nomeDoador",
  "emailDoador",
  "descricao",
  "mercadoPagoId",
  "gclid",
  "comGclid",
  "valorMin",
  "valorMax",
  "dataInicio",
  "dataFim",
  "criadoInicio",
  "criadoFim",
] as const;
export type ChaveFiltro = (typeof CHAVES_FILTRO)[number];

/** Mesmo formato em todos os repositórios. */
export const GCLID_REGEX = /^[A-Za-z0-9_-]{10,500}$/;
export const MERCADOPAGO_ID_REGEX = /^[A-Za-z0-9_-]{1,64}$/;
export const CODIGO_UTM_FILTRO_REGEX = /^[A-Z0-9_]{2,40}$/;
export const VALOR_REGEX = /^\d+(\.\d{1,2})?$/;
export const DATA_REGEX = /^\d{4}-\d{2}-\d{2}$/;
export const OBJECT_ID_REGEX = /^[a-f\d]{24}$/i;

// ---------- exportação ----------

export const CAMPOS_EXPORTACAO = [
  { chave: "dataConfirmacao", rotulo: "Data" },
  { chave: "tipo", rotulo: "Tipo" },
  { chave: "valor", rotulo: "Valor" },
  { chave: "status", rotulo: "Status" },
  { chave: "metodoPagamento", rotulo: "Método" },
  { chave: "nomeDoador", rotulo: "Nome ou favorecido" },
  { chave: "emailDoador", rotulo: "E-mail" },
  { chave: "descricao", rotulo: "Descrição" },
  { chave: "utmSource", rotulo: "Origem (utm_source)" },
  { chave: "utmMedium", rotulo: "Meio (utm_medium)" },
  { chave: "utmCampaign", rotulo: "Campanha (utm_campaign)" },
  { chave: "gclid", rotulo: "gclid do Google Ads" },
  { chave: "gato", rotulo: "Gato" },
  { chave: "mercadoPagoId", rotulo: "ID no Mercado Pago" },
  { chave: "createdAt", rotulo: "Criado em" },
] as const;
export type CampoExportacao = (typeof CAMPOS_EXPORTACAO)[number]["chave"];
