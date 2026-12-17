import type {
  EdicaoLancamento,
  GatoResumido,
  ListaMovimentacoes,
  Movimentacao,
  NovoLancamento,
  PermissoesFinanceiro,
  ResumoFinanceiro,
} from "~/types/financeiro.type";
import { hojeBrasilia } from "~/components/financeiro/financeiro.utils";

const BASEURL =
  import.meta.env.VITE_BASE_URL ??
  (typeof window !== "undefined" ? window.location.origin : "http://localhost");

/** Erro com a mensagem que o backend devolveu (400 de filtro, 409 de lançamento do Mercado Pago, 429...). */
export class FinanceiroApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
    this.name = "FinanceiroApiError";
  }
}

/** true quando a chamada foi cancelada de propósito (troca de filtro, tela fechada). */
export const foiCancelada = (erro: unknown) => erro instanceof DOMException && erro.name === "AbortError";

const MENSAGEM_PADRAO: Record<number, string> = {
  401: "Sua sessão expirou. Entre de novo para continuar.",
  403: "Apenas administradores podem fazer isso.",
  404: "Lançamento não encontrado. Ele pode ter sido excluído.",
  413: "A requisição ficou grande demais.",
  429: "Muitas exportações em pouco tempo. Espere alguns minutos e tente de novo.",
};

function cabecalhos(extra?: HeadersInit, comCorpo = false): HeadersInit {
  const token = localStorage.getItem("token");
  return {
    ...(comCorpo ? { "Content-Type": "application/json" } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...extra,
  };
}

async function requisitar(caminho: string, init: RequestInit = {}): Promise<Response> {
  try {
    return await fetch(`${BASEURL}${caminho}`, {
      ...init,
      headers: cabecalhos(init.headers, init.body !== undefined),
    });
  } catch (erro) {
    if (foiCancelada(erro)) throw erro;
    throw new FinanceiroApiError("Sem conexão com o servidor. Confira a internet e tente de novo.", 0);
  }
}

async function erroDaResposta(response: Response): Promise<FinanceiroApiError> {
  const payload = await response.json().catch(() => null);
  const mensagem = typeof payload?.message === "string" && payload.message ? payload.message : undefined;
  return new FinanceiroApiError(
    mensagem ?? MENSAGEM_PADRAO[response.status] ?? "Não foi possível concluir a operação.",
    response.status,
  );
}

/** Igual ao `chamar` de utm.api.ts, mas devolve o `data` inteiro do envelope (incluindo `paginacao`). */
async function chamar<T>(caminho: string, init: RequestInit = {}): Promise<T> {
  const response = await requisitar(caminho, init);
  if (!response.ok) throw await erroDaResposta(response);
  const payload = await response.json().catch(() => null);
  return payload?.data as T;
}

const comQuery = (caminho: string, query?: URLSearchParams) => {
  const texto = query?.toString();
  return texto ? `${caminho}?${texto}` : caminho;
};

export const listarMovimentacoes = (query: URLSearchParams, signal?: AbortSignal) =>
  chamar<ListaMovimentacoes>(comQuery("/financeiro/movimentacoes", query), { signal });

export const buscarResumo = (query: URLSearchParams, signal?: AbortSignal) =>
  chamar<ResumoFinanceiro>(comQuery("/financeiro/resumo", query), { signal });

export const buscarPermissoes = (signal?: AbortSignal) =>
  chamar<PermissoesFinanceiro>("/financeiro/permissoes", { signal });

export const criarLancamento = (dados: NovoLancamento) =>
  chamar<Movimentacao>("/financeiro/manual", { method: "POST", body: JSON.stringify(dados) });

export const atualizarLancamento = (id: string, dados: EdicaoLancamento) =>
  chamar<Movimentacao>(`/financeiro/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify(dados) });

export const excluirLancamento = (id: string) =>
  chamar<unknown>(`/financeiro/${encodeURIComponent(id)}`, { method: "DELETE" });

/** Lista para o seletor de gato (GET /gatos é público; 404 quer dizer lista vazia). */
export async function listarGatosParaSelecao(signal?: AbortSignal): Promise<GatoResumido[]> {
  const response = await requisitar("/gatos", { signal });
  if (response.status === 404) return [];
  if (!response.ok) throw await erroDaResposta(response);
  const payload = await response.json().catch(() => null);
  const lista: unknown[] = Array.isArray(payload?.data) ? payload.data : [];
  return lista
    .map((g: any) => ({ _id: String(g?._id ?? g?.id ?? ""), nome: String(g?.nome ?? "") }))
    .filter((g) => g._id && g.nome)
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
}

/**
 * Baixa o .xlsx com os filtros, a ordenação e os campos escolhidos. A rota exige o token,
 * então não dá para ser um link simples (mesmo padrão de `baixarPlanilha` da rifa).
 * O nome do arquivo é dado aqui, no cliente, para não depender de CORS no Content-Disposition.
 */
export async function baixarPlanilhaFinanceiro(query: URLSearchParams, signal?: AbortSignal): Promise<void> {
  const response = await requisitar(comQuery("/financeiro/exportar.xlsx", query), { signal });
  if (!response.ok) throw await erroDaResposta(response);
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `financeiro-${hojeBrasilia()}.xlsx`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}
