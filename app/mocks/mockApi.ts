import type { Gato } from "~/types/gato.type";
import type { Rifa } from "~/types/rifa.type";
import { gatoIdMock, gatosMock, MOCK_TOKEN, transferenciaIdMock, transferenciasMock, MOCK_USER, pedidosMock, pendentesEscolhaMock, reservasMock, rifasMock, utmTagsMock, UTM_EM_USO_MOCK } from "./mockData";
import type { UtmTag } from "~/types/utm.type";
import {
  CAMPOS_EXPORTACAO,
  GCLID_REGEX,
  LIMITE_EXPORTACAO,
  LIMITES_POR_PAGINA,
  MERCADOPAGO_ID_REGEX,
  METODOS,
  METODOS_MANUAIS,
  OBJECT_ID_REGEX,
  ORDENAVEIS,
  SKIP_MAXIMO,
  STATUS_MOVIMENTACAO,
  TIPOS,
  type Movimentacao,
} from "~/types/financeiro.type";

// Modo mock: intercepta o fetch do navegador e responde às rotas do backend com dados
// fictícios em memória. Só é carregado quando VITE_MOCK_API=true (ver app/root.tsx).

const LATENCIA_MS = 400;

type MockRequest = {
  method: string;
  path: string;
  /** Query da URL (ex: filtros de /rifa/pedidos). */
  query: URLSearchParams;
  headers: Headers;
  body: BodyInit | null | undefined;
};

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function autorizado(req: MockRequest): boolean {
  return Boolean(req.headers.get("Authorization")?.startsWith("Bearer "));
}

function lerJson(body: BodyInit | null | undefined): any {
  if (typeof body !== "string") return null;
  try {
    return JSON.parse(body);
  } catch {
    return null;
  }
}

function criarGato(form: FormData, id: string): Gato {
  const texto = (campo: string) => String(form.get(campo) ?? "");
  const booleano = (campo: string) => texto(campo) === "true";
  const imagens = form
    .getAll("imagens")
    .filter((item): item is File => item instanceof File)
    .map((file) => URL.createObjectURL(file));

  return {
    id,
    nome: texto("nome"),
    idade: Number(texto("idade")),
    sexo: texto("sexo") as Gato["sexo"],
    cor: texto("cor") as Gato["cor"],
    castrado: booleano("castrado"),
    vacinado: booleano("vacinado"),
    vermifugado: booleano("vermifugado"),
    fivFelv: texto("fivFelv") as Gato["fivFelv"],
    personalidade: form.getAll("personalidade").map(String) as Gato["personalidade"],
    necessidadesEspeciais: booleano("necessidadesEspeciais"),
    descricaoBio: texto("descricaoBio"),
    status: texto("status") as Gato["status"],
    imagemUrl: imagens,
  };
}

// ---------- financeiro: as mesmas regras do validador do painel-adm-backend ----------

class ErroMock extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

const XLSX_TIPO = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const VALOR_FILTRO = /^\d+(\.\d{1,2})?$/;
const DATA_FILTRO = /^\d{4}-\d{2}-\d{2}$/;
const CODIGO_FILTRO = /^[A-Z0-9_]{2,40}$/;

/** No modo demo dá para testar a visão de voluntário: localStorage["mock:financeiro:admin"] = "false". */
const mockAdmin = () => localStorage.getItem("mock:financeiro:admin") !== "false";

function inicioDoDia(texto: string, campo: string): number {
  if (!DATA_FILTRO.test(texto)) throw new ErroMock(400, `O filtro '${campo}' precisa estar no formato AAAA-MM-DD.`);
  const [a, m, d] = texto.split("-").map(Number);
  const t = Date.UTC(a, m - 1, d, 3);
  if (new Date(t).getUTCDate() !== d) throw new ErroMock(400, `A data em '${campo}' não existe.`);
  return t;
}

function intervalo(q: URLSearchParams, ini: string, fim: string): [number, number] | null {
  const a = q.get(ini);
  const b = q.get(fim);
  if (!a && !b) return null;
  const de = a ? inicioDoDia(a, ini) : -Infinity;
  const ate = b ? inicioDoDia(b, fim) + 24 * 60 * 60_000 : Infinity;
  if (de >= ate) throw new ErroMock(400, `'${fim}' precisa ser igual ou depois de '${ini}'.`);
  if (a && b) {
    // Mesma regra do backend: início + 5 anos de calendário.
    const limite = new Date(de);
    limite.setUTCFullYear(limite.getUTCFullYear() + 5);
    if (inicioDoDia(b, fim) > limite.getTime()) {
      throw new ErroMock(400, "O intervalo de datas pode ter no máximo 5 anos.");
    }
  }
  return [de, ate];
}

function filtrarFinanceiro(lista: Movimentacao[], bruta: URLSearchParams): Movimentacao[] {
  for (const [chave] of bruta) if (bruta.getAll(chave).length > 1) throw new ErroMock(400, `O filtro '${chave}' foi enviado mais de uma vez.`);
  // Como o backend: valores aparados, e vazio conta como ausente.
  const q = new URLSearchParams();
  for (const [chave, v] of bruta) if (v.trim() !== "") q.set(chave, v.trim());
  const um = (chave: string, permitidos: readonly string[]) => {
    const v = q.get(chave);
    if (v !== null && !permitidos.includes(v)) throw new ErroMock(400, `Valor inválido para '${chave}'.`);
    return v;
  };
  const tipo = um("tipo", TIPOS);
  const status = um("status", STATUS_MOVIMENTACAO);
  const metodo = um("metodoPagamento", METODOS);
  const comGclid = um("comGclid", ["true", "false"]);
  const utm = (["utmSource", "utmMedium", "utmCampaign"] as const).map((chave) => {
    const v = q.get(chave)?.trim().toUpperCase();
    if (v !== undefined && !CODIGO_FILTRO.test(v)) throw new ErroMock(400, `Código inválido em '${chave}'.`);
    return [chave, v] as const;
  });
  const gatoId = q.get("gatoId");
  if (gatoId !== null && !OBJECT_ID_REGEX.test(gatoId)) throw new ErroMock(400, "O filtro 'gatoId' não é um id válido.");
  const mp = q.get("mercadoPagoId");
  if (mp !== null && !MERCADOPAGO_ID_REGEX.test(mp)) throw new ErroMock(400, "O filtro 'mercadoPagoId' é inválido.");
  const gclid = q.get("gclid");
  if (gclid !== null && !GCLID_REGEX.test(gclid)) throw new ErroMock(400, "O filtro 'gclid' é inválido.");
  if (gclid !== null && comGclid === "false") {
    throw new ErroMock(400, "Não dá para filtrar por um gclid e por 'sem Google Ads' ao mesmo tempo.");
  }
  const contem = (chave: string, limite: number) => {
    const v = q.get(chave);
    if (v === null) return null;
    if (v.length > limite) throw new ErroMock(400, `O filtro '${chave}' pode ter até ${limite} caracteres.`);
    return v.toLowerCase();
  };
  const nome = contem("nomeDoador", 100);
  const email = contem("emailDoador", 254);
  const descricao = contem("descricao", 100);
  const valor = (chave: string) => {
    const v = q.get(chave);
    if (v === null) return null;
    if (!VALOR_FILTRO.test(v)) throw new ErroMock(400, `O filtro '${chave}' precisa ser um número como 150 ou 150.50.`);
    return Number(v);
  };
  const min = valor("valorMin");
  const max = valor("valorMax");
  if (min !== null && max !== null && min > max) throw new ErroMock(400, "'valorMin' não pode ser maior que 'valorMax'.");
  const confirmacao = intervalo(q, "dataInicio", "dataFim");
  const criacao = intervalo(q, "criadoInicio", "criadoFim");

  return lista.filter((m) => {
    const t = new Date(m.dataConfirmacao).getTime();
    const c = new Date(m.createdAt).getTime();
    return (
      (!tipo || m.tipo === tipo) &&
      (!status || m.status === status) &&
      (!metodo || m.metodoPagamento === metodo) &&
      utm.every(([chave, v]) => v === undefined || m[chave] === v) &&
      (!gatoId || m.gatoId?._id === gatoId) &&
      (!mp || m.mercadoPagoId === mp) &&
      (!gclid || m.gclid === gclid) &&
      (comGclid === null || (comGclid === "true" ? typeof m.gclid === "string" : m.gclid === undefined)) &&
      (!nome || m.nomeDoador.toLowerCase().includes(nome)) &&
      (!email || (m.emailDoador ?? "").toLowerCase().includes(email)) &&
      (!descricao || (m.descricao ?? "").toLowerCase().includes(descricao)) &&
      (min === null || m.valor >= min) &&
      (max === null || m.valor <= max) &&
      (!confirmacao || (t >= confirmacao[0] && t < confirmacao[1])) &&
      (!criacao || (c >= criacao[0] && c < criacao[1]))
    );
  });
}

function ordenarFinanceiro(lista: Movimentacao[], q: URLSearchParams): Movimentacao[] {
  const campo = q.get("ordenarPor") ?? "dataConfirmacao";
  const ordem = q.get("ordem") ?? "desc";
  if (!(ORDENAVEIS as readonly string[]).includes(campo)) throw new ErroMock(400, "Ordenação inválida.");
  if (ordem !== "asc" && ordem !== "desc") throw new ErroMock(400, "A ordem precisa ser 'asc' ou 'desc'.");
  const chave = (m: Movimentacao) => (campo === "valor" ? m.valor : new Date(campo === "createdAt" ? m.createdAt : m.dataConfirmacao).getTime());
  const sinal = ordem === "asc" ? 1 : -1;
  return [...lista].sort((a, b) => (chave(a) - chave(b)) * sinal || a._id.localeCompare(b._id) * sinal);
}

function inteiro(q: URLSearchParams, chave: string, padrao: number): number {
  const v = q.get(chave);
  if (v === null) return padrao;
  if (!/^\d+$/.test(v)) throw new ErroMock(400, `'${chave}' precisa ser um número inteiro.`);
  return Number(v);
}

const centavos = (v: number) => Math.round(v * 100) / 100;

function resumoFinanceiro(lista: Movimentacao[]) {
  const aprovadas = lista.filter((m) => m.status === "APROVADO");
  const entradas = aprovadas.filter((m) => m.tipo === "ENTRADA");
  const soma = (l: Movimentacao[]) => centavos(l.reduce((t, m) => t + m.valor, 0));
  const top = (campo: "utmSource" | "utmCampaign") => {
    const grupos = new Map<string | null, { codigo: string | null; quantidade: number; valor: number }>();
    for (const m of entradas) {
      const codigo = m[campo] ?? null;
      const g = grupos.get(codigo) ?? { codigo, quantidade: 0, valor: 0 };
      g.quantidade++;
      g.valor = centavos(g.valor + m.valor);
      grupos.set(codigo, g);
    }
    return [...grupos.values()].sort((a, b) => b.valor - a.valor).slice(0, 6);
  };
  const grupo = (l: Movimentacao[]) => ({ quantidade: l.length, valor: soma(l) });
  const totalEntradas = soma(entradas);
  const totalSaidas = soma(aprovadas.filter((m) => m.tipo === "SAIDA"));
  return {
    entradas: totalEntradas,
    saidas: totalSaidas,
    saldo: centavos(totalEntradas - totalSaidas),
    quantidade: aprovadas.length,
    ticketMedio: entradas.length ? centavos(totalEntradas / entradas.length) : 0,
    pendentes: grupo(lista.filter((m) => m.status === "PENDENTE")),
    cancelados: grupo(lista.filter((m) => m.status === "CANCELADO")),
    googleAds: grupo(entradas.filter((m) => typeof m.gclid === "string")),
    porOrigem: top("utmSource"),
    porCampanha: top("utmCampaign"),
  };
}

const CAMPOS_EDITAVEIS = ["tipo", "valor", "metodoPagamento", "status", "nomeDoador", "emailDoador", "descricao", "dataConfirmacao", "gatoId"];
const EMAIL_BASICO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Valida e aplica os campos de um lançamento manual (POST) ou de uma edição (PATCH). */
function aplicarCampos(dados: any, base: Partial<Movimentacao>, gatos: Gato[], parcial: boolean): Partial<Movimentacao> {
  const saida: Partial<Movimentacao> = { ...base };
  const tem = (k: string) => k in dados;
  if (!parcial || tem("tipo")) {
    if (!(TIPOS as readonly string[]).includes(dados.tipo)) throw new ErroMock(400, "Escolha o tipo: entrada ou saída.");
    saida.tipo = dados.tipo;
  }
  if (!parcial || tem("metodoPagamento")) {
    if (!(METODOS_MANUAIS as readonly string[]).includes(dados.metodoPagamento)) {
      throw new ErroMock(400, "Método inválido. Mercado Pago só entra pelo pagamento automático.");
    }
    saida.metodoPagamento = dados.metodoPagamento;
  }
  if (!parcial || tem("status")) {
    if (!(STATUS_MOVIMENTACAO as readonly string[]).includes(dados.status)) throw new ErroMock(400, "Status inválido.");
    saida.status = dados.status;
  }
  if (!parcial || tem("valor")) {
    const v = dados.valor;
    if (typeof v !== "number" || !(v > 0) || v > 10_000_000 || Math.round(v * 100) !== v * 100) {
      throw new ErroMock(400, "O valor precisa ser maior que zero, com até 2 casas decimais.");
    }
    saida.valor = v;
  }
  if (!parcial || tem("dataConfirmacao")) {
    const d = String(dados.dataConfirmacao ?? "");
    const iso = DATA_FILTRO.test(d) ? new Date(inicioDoDia(d, "dataConfirmacao") + 12 * 60 * 60_000) : new Date(d);
    if (Number.isNaN(iso.getTime())) throw new ErroMock(400, "Data de confirmação inválida.");
    saida.dataConfirmacao = iso.toISOString();
  }
  if (tem("nomeDoador") || !parcial) {
    const n = String(dados.nomeDoador ?? "").trim() || "Anônimo";
    if (n.length > 120) throw new ErroMock(400, "O nome pode ter até 120 caracteres.");
    saida.nomeDoador = n;
  }
  if (tem("emailDoador")) {
    const e = String(dados.emailDoador ?? "").trim();
    if (e && (e.length > 254 || !EMAIL_BASICO.test(e))) throw new ErroMock(400, "O e-mail não parece válido.");
    saida.emailDoador = e || undefined;
  }
  if (tem("descricao")) {
    const t = String(dados.descricao ?? "").trim();
    if (t.length > 500) throw new ErroMock(400, "A descrição pode ter até 500 caracteres.");
    saida.descricao = t || undefined;
  }
  if (tem("gatoId")) {
    if (dados.gatoId === null || dados.gatoId === "") saida.gatoId = null;
    else {
      const gato = gatos.find((g) => g.id === dados.gatoId);
      if (!gato) throw new ErroMock(400, "Gato não encontrado.");
      saida.gatoId = { _id: gato.id, nome: gato.nome };
    }
  }
  return saida;
}

function rotaFinanceiro(req: MockRequest, estado: { lista: Movimentacao[]; proximo: number; gatos: Gato[] }): Response | null {
  const { method, path } = req;
  if (path !== "/financeiro" && !path.startsWith("/financeiro/")) return null;
  if (!autorizado(req)) return json(401, { message: "Não autorizado" });
  const somenteAdmin = () => {
    if (!mockAdmin()) throw new ErroMock(403, "Apenas administradores podem fazer isso.");
  };

  try {
    if (method === "GET" && path === "/financeiro/permissoes") {
      return json(200, { status: 200, message: "ok", data: { admin: mockAdmin() } });
    }

    if (method === "GET" && path === "/financeiro/resumo") {
      return json(200, { status: 200, message: "ok", data: resumoFinanceiro(filtrarFinanceiro(estado.lista, semPaginacao(req.query))) });
    }

    if (method === "GET" && path === "/financeiro/movimentacoes") {
      const limite = inteiro(req.query, "limite", 25);
      if (!(LIMITES_POR_PAGINA as readonly number[]).includes(limite)) throw new ErroMock(400, "Itens por página: 10, 25, 50 ou 100.");
      const pagina = inteiro(req.query, "pagina", 1);
      if (pagina < 1 || (pagina - 1) * limite > SKIP_MAXIMO) throw new ErroMock(400, "Página fora do intervalo permitido.");
      const filtrada = ordenarFinanceiro(filtrarFinanceiro(estado.lista, semPaginacao(req.query)), req.query);
      const total = filtrada.length;
      return json(200, {
        status: 200,
        message: "ok",
        data: {
          itens: filtrada.slice((pagina - 1) * limite, pagina * limite),
          paginacao: { pagina, limite, total, totalPaginas: Math.ceil(total / limite) },
        },
      });
    }

    if (method === "GET" && path === "/financeiro/exportar.xlsx") {
      somenteAdmin();
      const campos = (req.query.get("campos") ?? "").split(",").filter(Boolean);
      const validos = CAMPOS_EXPORTACAO.map((c) => c.chave as string);
      if (!campos.length || campos.some((c) => !validos.includes(c))) throw new ErroMock(400, "Escolha colunas válidas para exportar.");
      const limite = inteiro(req.query, "limite", 0);
      if (limite < 1 || limite > LIMITE_EXPORTACAO) throw new ErroMock(400, "O limite da exportação vai de 1 a 10.000.");
      const pagina = inteiro(req.query, "pagina", 1);
      if (pagina < 1 || (pagina - 1) * limite > SKIP_MAXIMO) throw new ErroMock(400, "Página fora do intervalo permitido.");
      const linhas = ordenarFinanceiro(filtrarFinanceiro(estado.lista, semPaginacao(req.query)), req.query).slice((pagina - 1) * limite, pagina * limite);
      const texto = `Planilha de demonstração (modo demo): ${linhas.length} linhas, colunas ${campos.join(", ")}.`;
      return new Response(new Blob([texto], { type: XLSX_TIPO }), {
        status: 200,
        headers: { "Content-Type": XLSX_TIPO, "Cache-Control": "no-store" },
      });
    }

    if (method === "POST" && path === "/financeiro/manual") {
      somenteAdmin();
      const dados = lerJson(req.body) ?? {};
      if ("mercadoPagoId" in dados || "gclid" in dados) throw new ErroMock(400, "Lançamentos manuais não aceitam mercadoPagoId nem gclid.");
      const agora = new Date().toISOString();
      const novo = {
        ...aplicarCampos(dados, { gatoId: null }, estado.gatos, false),
        _id: transferenciaIdMock(estado.proximo++),
        createdAt: agora,
        updatedAt: agora,
      } as Movimentacao;
      estado.lista = [novo, ...estado.lista];
      return json(201, { status: 201, message: "Lançamento criado.", data: novo });
    }

    const id = path.match(/^\/financeiro\/([^/]+)$/)?.[1];
    if (id && (method === "PATCH" || method === "DELETE")) {
      somenteAdmin();
      if (!OBJECT_ID_REGEX.test(id)) throw new ErroMock(400, "Id inválido.");
      const atual = estado.lista.find((m) => m._id === id);
      if (!atual) throw new ErroMock(404, "Lançamento não encontrado.");

      if (method === "DELETE") {
        if (atual.mercadoPagoId) {
          throw new ErroMock(409, "Lançamentos do Mercado Pago não podem ser excluídos: o próximo aviso do Mercado Pago recriaria o lançamento.");
        }
        estado.lista = estado.lista.filter((m) => m._id !== id);
        return json(200, { status: 200, message: "Lançamento excluído.", data: { id } });
      }

      const dados = lerJson(req.body) ?? {};
      if (Object.keys(dados).length === 0) throw new ErroMock(400, "Nenhum dado foi fornecido para atualização.");
      if (atual.mercadoPagoId && "descricao" in dados && !String(dados.descricao ?? "").trim()) {
        throw new ErroMock(400, "Lançamentos do Mercado Pago precisam de uma descrição: edite o texto em vez de apagar.");
      }
      const desconhecida = Object.keys(dados).find((k) => !CAMPOS_EDITAVEIS.includes(k));
      if (desconhecida) throw new ErroMock(400, `O campo '${desconhecida}' não pode ser editado.`);
      if (atual.mercadoPagoId && Object.keys(dados).some((k) => k !== "descricao" && k !== "gatoId")) {
        throw new ErroMock(409, "Lançamentos do Mercado Pago só permitem editar descrição e gato.");
      }
      const atualizado = { ...atual, ...aplicarCampos(dados, {}, estado.gatos, true), updatedAt: new Date().toISOString() } as Movimentacao;
      estado.lista = estado.lista.map((m) => (m._id === id ? atualizado : m));
      return json(200, { status: 200, message: "Lançamento atualizado.", data: atualizado });
    }
  } catch (erro) {
    if (erro instanceof ErroMock) return json(erro.status, { message: erro.message });
    throw erro;
  }
  return null;
}

/** Os filtros sem os parâmetros de paginação e ordenação. */
function semPaginacao(q: URLSearchParams) {
  const f = new URLSearchParams(q);
  for (const k of ["pagina", "limite", "ordenarPor", "ordem", "campos"]) f.delete(k);
  return f;
}

export function installMockApi(baseUrl: string) {
  if (typeof window === "undefined" || (window as any).__mockApiInstalled) return;
  (window as any).__mockApiInstalled = true;

  // Banco em memória: reseta ao recarregar a página.
  let gatos: Gato[] = gatosMock();
  let rifas: Rifa[] = rifasMock();
  let pendentesEscolha = pendentesEscolhaMock();
  let reservas = reservasMock();
  const pedidos = pedidosMock();
  let proximoId = gatos.length + 1;
  let utmTags: UtmTag[] = utmTagsMock();
  let proximoUtm = utmTags.length + 1;
  const financeiro = { lista: transferenciasMock(), proximo: 1000, gatos: [] as Gato[] };

  const base = baseUrl.replace(/\/+$/, "");
  const originalFetch = window.fetch.bind(window);

  // Retorna null para rotas que não são do backend; nesse caso a chamada segue para o fetch real.
  function responder(req: MockRequest): Response | null {
    const { method, path } = req;

    financeiro.gatos = gatos;
    const respostaFinanceiro = rotaFinanceiro(req, financeiro);
    if (respostaFinanceiro) return respostaFinanceiro;

    if (method === "POST" && path === "/auth/login") {
      const dados = lerJson(req.body);
      if (!dados?.login || !dados?.password) {
        return json(400, { message: "Informe usuário e senha." });
      }
      return json(200, {
        message: "Login realizado com sucesso (modo demo)",
        user: { token: MOCK_TOKEN, ...MOCK_USER },
      });
    }

    if (method === "GET" && path === "/protected") {
      return autorizado(req) ? json(200, { message: "ok", user: MOCK_USER }) : json(401, { message: "Não autorizado" });
    }

    if (method === "GET" && path === "/gatos") {
      return json(200, { data: gatos });
    }

    if (method === "POST" && path === "/gatos") {
      if (!autorizado(req)) return json(401, { message: "Não autorizado" });
      if (!(req.body instanceof FormData)) return json(400, { message: "Envie os dados como FormData." });
      const gato = criarGato(req.body, gatoIdMock(proximoId++));
      gatos = [gato, ...gatos];
      return json(201, { message: "Gato cadastrado com sucesso", data: gato });
    }

    const gatoMatch = path.match(/^\/gatos\/([^/]+)$/);
    if (method === "DELETE" && gatoMatch) {
      if (!autorizado(req)) return json(401, { message: "Não autorizado" });
      const id = decodeURIComponent(gatoMatch[1]);
      if (!gatos.some((g) => g.id === id)) return json(404, { message: "Gato não encontrado" });
      gatos = gatos.filter((g) => g.id !== id);
      return json(200, { message: "Gato removido com sucesso" });
    }

    if (method === "GET" && path === "/rifa/listar-rifas") {
      if (!autorizado(req)) return json(401, { message: "Não autorizado" });
      return json(200, { data: rifas });
    }

    if (method === "GET" && path === "/rifa/resumo") {
      if (!autorizado(req)) return json(401, { message: "Não autorizado" });
      const reservadas = reservas;
      const compradas = rifas.filter((r) => r.status !== "CANCELADO").length;
      return json(200, {
        data: {
          total: 500,
          compradas,
          pendentesEscolha: pendentesEscolha.length,
          reservadas: reservadas.length,
          disponiveis: 500 - compradas - pendentesEscolha.length - reservadas.length,
          listas: { pendentesEscolha, reservadas },
        },
      });
    }

    const emailMatch = path.match(/^\/rifa\/pagamento\/([^/]+)\/email$/);
    if (method === "PATCH" && emailMatch) {
      if (!autorizado(req)) return json(401, { message: "Não autorizado" });
      const id = decodeURIComponent(emailMatch[1]);
      const email = String(lerJson(req.body)?.email ?? "").trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json(400, { message: "O campo 'E-mail' não parece válido." });
      if (![...pendentesEscolha, ...reservas].some((p) => p.paymentId === id)) {
        return json(404, { message: "Pagamento não encontrado (ou cancelado)." });
      }
      pendentesEscolha = pendentesEscolha.map((p) => (p.paymentId === id ? { ...p, email } : p));
      reservas = reservas.map((p) => (p.paymentId === id ? { ...p, email } : p));
      return json(200, { message: "E-mail atualizado.", data: { paymentId: id, email } });
    }

    if (method === "POST" && path === "/rifa/criar-rifa") {
      if (!autorizado(req)) return json(401, { message: "Não autorizado" });
      const dados = lerJson(req.body);
      const numero = Number(dados?.claimedNumber);
      if (!Number.isInteger(numero) || numero < 1 || numero > 500) {
        return json(400, { message: "Número inválido." });
      }
      if (rifas.some((r) => r.claimedNumber === numero)) {
        return json(409, { message: `O número ${numero} já está reservado.` });
      }
      const rifa: Rifa = {
        claimedNumber: numero,
        name: String(dados?.name ?? ""),
        phone: String(dados?.phone ?? ""),
        email: String(dados?.email ?? ""),
        status: "PENDENTE",
      };
      rifas = [...rifas, rifa].sort((a, b) => a.claimedNumber - b.claimedNumber);
      return json(201, { message: "Número cadastrado com sucesso", data: rifa });
    }

    if (method === "GET" && path === "/rifa/pedidos") {
      if (!autorizado(req)) return json(401, { message: "Não autorizado" });
      const params = req.query;
      const status = params.get("status");
      const busca = (params.get("busca") ?? "").toLowerCase();
      const lista = pedidos.filter((p) =>
        (!status || p.status === status) &&
        (!busca || [p.nome, p.email, p.phone, ...p.numeros.map(String)].some((v) => v?.toLowerCase().includes(busca)))
      );
      return json(200, { data: lista });
    }

    if (method === "GET" && path === "/rifa/alertas") {
      if (!autorizado(req)) return json(401, { message: "Não autorizado" });
      return json(200, { data: pedidos.filter((p) => p.alertas.length || p.status === "PAGO_PARCIAL") });
    }

    if (method === "GET" && path === "/rifa/exportar.csv") {
      if (!autorizado(req)) return json(401, { message: "Não autorizado" });
      const linhas = rifas.map((r) => [String(r.claimedNumber).padStart(3, "0"), r.name, r.email, r.phone].map((c) => `"${c}"`).join(";"));
      return new Response(["Número;Nome;E-mail;WhatsApp", ...linhas].join("\r\n"), { status: 200, headers: { "Content-Type": "text/csv" } });
    }

    const rifaMatch = path.match(/^\/rifa\/excluir-rifa\/(\d+)$/);
    if (method === "DELETE" && rifaMatch) {
      if (!autorizado(req)) return json(401, { message: "Não autorizado" });
      const numero = Number(rifaMatch[1]);
      if (!rifas.some((r) => r.claimedNumber === numero)) return json(404, { message: "Número não encontrado" });
      rifas = rifas.filter((r) => r.claimedNumber !== numero);
      return json(200, { message: "Número excluído com sucesso" });
    }

    // ---------- tags de UTM (mesmas regras do backend) ----------
    if (path === "/utm" || path.startsWith("/utm/")) {
      if (!autorizado(req)) return json(401, { message: "Não autorizado" });
      const id = path.match(/^\/utm\/([^/]+)$/)?.[1];

      if (method === "GET" && !id) {
        const categoria = req.query.get("categoria");
        return json(200, { message: "ok", data: utmTags.filter((t) => !categoria || t.categoria === categoria) });
      }

      if (method === "POST" && !id) {
        const dados = lerJson(req.body) ?? {};
        const codigo = String(dados.codigo ?? "").trim().toUpperCase();
        if (!/^[A-Z0-9_]{2,40}$/.test(codigo)) return json(400, { message: "Código inválido." });
        if (!String(dados.nome ?? "").trim()) return json(400, { message: "O campo 'nome' é obrigatório." });
        if (utmTags.some((t) => t.categoria === dados.categoria && t.codigo === codigo)) {
          return json(409, { message: `Já existe a tag '${codigo}' em ${dados.categoria}.` });
        }
        const nova: UtmTag = {
          id: `utm-${proximoUtm++}`, categoria: dados.categoria, codigo, nome: String(dados.nome).trim(),
          descricao: String(dados.descricao ?? "").trim(), ativo: dados.ativo ?? true, sistema: false,
        };
        utmTags = [...utmTags, nova];
        return json(201, { message: "Tag de UTM criada.", data: nova });
      }

      const tag = utmTags.find((t) => t.id === id);
      if (id && !tag) return json(404, { message: "Tag de UTM não encontrada." });

      if (method === "PATCH" && tag) {
        const dados = lerJson(req.body) ?? {};
        if ("codigo" in dados || "categoria" in dados) return json(400, { message: "O código e a categoria não podem ser alterados." });
        if (tag.sistema && dados.ativo === false) return json(409, { message: `A tag '${tag.codigo}' é usada pelo sistema e não pode ser desativada.` });
        const atualizada = { ...tag, ...dados };
        utmTags = utmTags.map((t) => (t.id === tag.id ? atualizada : t));
        return json(200, { message: "Tag de UTM atualizada.", data: atualizada });
      }

      if (method === "DELETE" && tag) {
        if (tag.sistema) return json(409, { message: `A tag '${tag.codigo}' é usada pelo sistema e não pode ser excluída.` });
        if (UTM_EM_USO_MOCK.has(tag.codigo)) {
          return json(409, { message: `A tag '${tag.codigo}' já foi usada em entradas do financeiro ou compras. Desative-a em vez de excluir, para manter o histórico.` });
        }
        utmTags = utmTags.filter((t) => t.id !== tag.id);
        return json(200, { message: "Tag de UTM excluída.", data: { id: tag.id } });
      }
    }

    return null;
  }

  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = input instanceof Request ? input.url : String(input);
    if (url !== base && !url.startsWith(`${base}/`)) return originalFetch(input, init);

    const path = url.slice(base.length).split(/[?#]/)[0] || "/";
    const req: MockRequest = {
      method: (init?.method ?? (input instanceof Request ? input.method : "GET")).toUpperCase(),
      path,
      query: new URL(url, "http://mock").searchParams,
      headers: new Headers(init?.headers ?? (input instanceof Request ? input.headers : undefined)),
      body: init?.body,
    };

    const resposta = responder(req);
    if (!resposta) return originalFetch(input, init);

    await new Promise((resolve) => setTimeout(resolve, LATENCIA_MS));
    // Respeita o AbortController, como o fetch de verdade (a tela cancela consultas velhas).
    if (init?.signal?.aborted) throw new DOMException("A chamada foi cancelada.", "AbortError");
    return resposta;
  };

  console.info(`[mock-api] Modo demo ativo: chamadas para ${base} estão sendo respondidas com dados fictícios.`);
}
