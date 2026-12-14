import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import { Download, Plus } from "lucide-react";
import type { Route } from "./+types/financeiro";
import { ConfirmarExclusao } from "~/components/financeiro/ConfirmarExclusao";
import { FiltrosFinanceiro, type AlterarFiltros } from "~/components/financeiro/FiltrosFinanceiro";
import { FormLancamento } from "~/components/financeiro/FormLancamento";
import { ModalExportacao } from "~/components/financeiro/ModalExportacao";
import { Paginacao } from "~/components/financeiro/Paginacao";
import { ResumoFinanceiro, type EstadoRegiao } from "~/components/financeiro/ResumoFinanceiro";
import { TabelaFinanceiro } from "~/components/financeiro/TabelaFinanceiro";
import { botaoPrimario, botaoSecundario, campoCompacto, painel } from "~/components/financeiro/estilos";
import { consultaDaLista, lerEstadoLista, numero, ORDENACAO_PADRAO, validarFiltros } from "~/components/financeiro/financeiro.utils";
import { successNotification } from "~/components/ToasterComponents/ToasterNotifications";
import { buscarPermissoes, buscarResumo, foiCancelada, listarGatosParaSelecao, listarMovimentacoes } from "~/services/financeiro.api";
import { listarUtmTags } from "~/services/utm.api";
import { LIMITE_PADRAO, type CampoOrdenacao, type GatoResumido, type ListaMovimentacoes, type Movimentacao, type Ordem, type ResumoFinanceiro as Resumo } from "~/types/financeiro.type";
import type { UtmTag } from "~/types/utm.type";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Financeiro | Painel Administrador GIF" },
    { name: "description", content: "Entradas e saídas do gatil, com filtros, resumo e exportação." },
  ];
}

type Regiao<T> = { estado: EstadoRegiao; dados: T | null; erro: string | null; atualizando: boolean };
const regiaoInicial = <T,>(): Regiao<T> => ({ estado: "carregando", dados: null, erro: null, atualizando: false });

const mensagemDe = (e: unknown, padrao: string) => (e instanceof Error && e.message ? e.message : padrao);

/** Carrega uma região de dados sempre que a chave muda; cancela a chamada anterior. */
function useRegiao<T>(chave: string, carregar: (signal: AbortSignal) => Promise<T>, padraoErro: string) {
  const [regiao, setRegiao] = useState<Regiao<T>>(regiaoInicial);
  const [tentativa, setTentativa] = useState(0);
  const carregarRef = useRef(carregar);
  carregarRef.current = carregar;

  useEffect(() => {
    const controle = new AbortController();
    setRegiao((r) => ({ ...r, estado: r.dados ? r.estado : "carregando", atualizando: Boolean(r.dados) }));
    carregarRef
      .current(controle.signal)
      .then((dados) => setRegiao({ estado: "pronto", dados, erro: null, atualizando: false }))
      .catch((e) => {
        if (foiCancelada(e) || controle.signal.aborted) return;
        setRegiao((r) => ({ ...r, estado: "erro", erro: mensagemDe(e, padraoErro), atualizando: false }));
      });
    return () => controle.abort();
  }, [chave, tentativa, padraoErro]);

  const recarregar = useCallback(() => setTentativa((n) => n + 1), []);
  return [regiao, recarregar] as const;
}

const ORDENACOES: { valor: string; rotulo: string }[] = [
  { valor: "dataConfirmacao:desc", rotulo: "Mais recentes primeiro" },
  { valor: "dataConfirmacao:asc", rotulo: "Mais antigos primeiro" },
  { valor: "valor:desc", rotulo: "Maior valor primeiro" },
  { valor: "valor:asc", rotulo: "Menor valor primeiro" },
  { valor: "createdAt:desc", rotulo: "Criados por último" },
  { valor: "createdAt:asc", rotulo: "Criados primeiro" },
];

export default function Financeiro() {
  const [searchParams, setSearchParams] = useSearchParams();
  const setParamsRef = useRef(setSearchParams);
  setParamsRef.current = setSearchParams;
  const idOrdenar = useId();

  const filtros = useMemo(() => validarFiltros(searchParams), [searchParams]);
  const lista = useMemo(() => lerEstadoLista(searchParams), [searchParams]);
  const chaveResumo = filtros.consulta.toString();
  const chaveLista = consultaDaLista(filtros.consulta, lista).toString();

  const [resumo, recarregarResumo] = useRegiao<Resumo>(
    chaveResumo,
    (signal) => buscarResumo(new URLSearchParams(chaveResumo), signal),
    "Tente de novo em instantes.",
  );
  const [movimentacoes, recarregarLista] = useRegiao<ListaMovimentacoes>(
    chaveLista,
    (signal) => listarMovimentacoes(new URLSearchParams(chaveLista), signal),
    "Tente de novo em instantes.",
  );

  const [admin, setAdmin] = useState(false);
  const [gatos, setGatos] = useState<GatoResumido[]>([]);
  const [gatosErro, setGatosErro] = useState(false);
  const [utmTags, setUtmTags] = useState<UtmTag[]>([]);
  const [exportando, setExportando] = useState(false);
  const [edicao, setEdicao] = useState<{ lancamento: Movimentacao | null } | null>(null);
  const [paraExcluir, setParaExcluir] = useState<Movimentacao | null>(null);

  // Uma vez ao abrir: papel do usuário, gatos para o seletor e códigos de UTM para sugestão.
  useEffect(() => {
    const controle = new AbortController();
    buscarPermissoes(controle.signal)
      .then((p) => setAdmin(Boolean(p?.admin)))
      .catch(() => setAdmin(false));
    listarGatosParaSelecao(controle.signal)
      .then(setGatos)
      .catch((e) => {
        if (!foiCancelada(e)) setGatosErro(true);
      });
    listarUtmTags()
      .then((tags) => {
        if (!controle.signal.aborted) setUtmTags(tags);
      })
      .catch(() => {
        // só sugestão: sem a lista, os campos de origem aceitam o código digitado
      });
    return () => controle.abort();
  }, []);

  /** Escreve na URL. Mudar filtro ou limite volta para a página 1; digitação não cria histórico. */
  const alterar: AlterarFiltros = useCallback((patch, opcoes) => {
    setParamsRef.current(
      () => {
        const proximo = new URLSearchParams(window.location.search);
        for (const [chave, valor] of Object.entries(patch)) {
          if (valor === null || valor === "") proximo.delete(chave);
          else proximo.set(chave, valor);
        }
        if (!("pagina" in patch)) proximo.delete("pagina");
        return proximo;
      },
      { replace: Boolean(opcoes?.texto), preventScrollReset: true },
    );
  }, []);

  const limparFiltros = useCallback(() => {
    const manter = ["periodo", "dataInicio", "dataFim", "limite", "ordenarPor", "ordem"];
    const atual = new URLSearchParams(window.location.search);
    const patch: Record<string, null> = {};
    for (const chave of atual.keys()) if (!manter.includes(chave)) patch[chave] = null;
    alterar(patch);
  }, [alterar]);

  const ordenarPor = (campo: CampoOrdenacao) => {
    const ordem: Ordem = lista.ordenarPor === campo ? (lista.ordem === "desc" ? "asc" : "desc") : "desc";
    alterar(semPadrao(campo, ordem));
  };

  const acaoVazio =
    filtros.ativos > 0
      ? { rotulo: "Limpar filtros", executar: limparFiltros }
      : filtros.periodo !== "tudo"
        ? { rotulo: "Ver todo o período", executar: () => alterar({ periodo: "tudo", dataInicio: null, dataFim: null }) }
        : null;

  const dadosLista = movimentacoes.dados;
  const paginacao = dadosLista?.paginacao;

  // Página que ficou vazia (ex.: excluiu o último item da última página): volta para a última com dados.
  useEffect(() => {
    if (paginacao && dadosLista && dadosLista.itens.length === 0 && paginacao.total > 0 && lista.pagina > 1) {
      alterar({ pagina: String(Math.max(1, paginacao.totalPaginas)) }, { texto: true });
    }
  }, [paginacao, dadosLista, lista.pagina, alterar]);

  const recarregarTudo = () => {
    recarregarResumo();
    recarregarLista();
  };

  const total = paginacao?.total ?? 0;

  return (
    <div className="relative mx-auto flex max-w-7xl scheme-light flex-col gap-5 p-4 md:p-8">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold text-tinta">Financeiro</h1>
          <p className="mt-0.5 text-sm text-tinta-2">Entradas e saídas do gatil, das doações do Mercado Pago aos lançamentos feitos à mão.</p>
        </div>
        {admin && (
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setExportando(true)} className={botaoSecundario}>
              <Download className="size-4" aria-hidden />
              Exportar planilha
            </button>
            <button type="button" onClick={() => setEdicao({ lancamento: null })} className={botaoPrimario}>
              <Plus className="size-4" aria-hidden />
              Novo lançamento
            </button>
          </div>
        )}
      </header>

      <ResumoFinanceiro
        estado={resumo.estado}
        resumo={resumo.dados}
        erro={resumo.erro}
        atualizando={resumo.atualizando}
        onTentarDeNovo={recarregarResumo}
        acaoVazio={acaoVazio}
        onFiltrar={(chave, codigo) => alterar({ [chave]: codigo })}
      />

      <FiltrosFinanceiro
        params={searchParams}
        periodo={filtros.periodo}
        erros={filtros.erros}
        ativos={filtros.ativos}
        utmTags={utmTags}
        gatos={gatos}
        onAlterar={alterar}
        onLimpar={limparFiltros}
      />

      <section aria-label="Lançamentos" className={painel}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-linha px-4 py-3">
          <p className="text-sm text-tinta-2" aria-live="polite">
            {movimentacoes.estado === "carregando" && !dadosLista
              ? "Carregando lançamentos…"
              : paginacao
                ? `${numero(total)} ${total === 1 ? "lançamento" : "lançamentos"}`
                : ""}
          </p>
          <div className="flex items-center gap-2">
            <label htmlFor={idOrdenar} className="text-sm text-tinta-2">
              Ordenar
            </label>
            <select
              id={idOrdenar}
              value={`${lista.ordenarPor}:${lista.ordem}`}
              onChange={(e) => {
                const [campo, ordem] = e.target.value.split(":") as [CampoOrdenacao, Ordem];
                alterar(semPadrao(campo, ordem));
              }}
              className={campoCompacto}
            >
              {ORDENACOES.map((o) => (
                <option key={o.valor} value={o.valor}>
                  {o.rotulo}
                </option>
              ))}
            </select>
          </div>
        </div>

        <TabelaFinanceiro
          estado={movimentacoes.estado}
          itens={dadosLista?.itens ?? null}
          erro={movimentacoes.erro}
          atualizando={movimentacoes.atualizando}
          admin={admin}
          ordenarPor={lista.ordenarPor}
          ordem={lista.ordem}
          onOrdenar={ordenarPor}
          onTentarDeNovo={recarregarLista}
          acaoVazio={acaoVazio}
          onEditar={(m) => setEdicao({ lancamento: m })}
          onExcluir={setParaExcluir}
        />

        {paginacao && paginacao.total > 0 && (
          <Paginacao
            paginacao={{ ...paginacao, pagina: lista.pagina, limite: lista.limite }}
            onPagina={(p) => alterar({ pagina: p > 1 ? String(p) : null })}
            onLimite={(l) => alterar({ limite: l === LIMITE_PADRAO ? null : String(l) })}
          />
        )}
      </section>

      {admin && (
        <>
          <ModalExportacao aberto={exportando} onFechar={() => setExportando(false)} filtros={filtros.consulta} lista={lista} total={total} />
          <FormLancamento
            edicao={edicao}
            gatos={gatos}
            gatosErro={gatosErro}
            onFechar={() => setEdicao(null)}
            onSalvo={(_, novo) => {
              setEdicao(null);
              // Um lançamento novo pode cair fora do período ou dos filtros: o aviso diz que deu certo.
              if (novo) successNotification("Lançamento salvo.");
              recarregarTudo();
            }}
          />
          <ConfirmarExclusao
            lancamento={paraExcluir}
            onFechar={() => setParaExcluir(null)}
            onExcluido={() => {
              setParaExcluir(null);
              recarregarTudo();
            }}
          />
        </>
      )}
    </div>
  );
}

/** Ordenação na URL, sem gravar o padrão. */
function semPadrao(campo: CampoOrdenacao, ordem: Ordem): Record<string, string | null> {
  const padrao = campo === ORDENACAO_PADRAO.ordenarPor && ordem === ORDENACAO_PADRAO.ordem;
  return { ordenarPor: padrao ? null : campo, ordem: padrao ? null : ordem };
}
