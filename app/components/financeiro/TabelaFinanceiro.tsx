import { Fragment, useState } from "react";
import { ArrowDown, ArrowDownLeft, ArrowUp, ArrowUpRight, ChevronDown, ChevronsUpDown, Copy, Pencil, Trash2 } from "lucide-react";
import { ROTULO_METODO, ROTULO_STATUS, ROTULO_TIPO, type CampoOrdenacao, type Movimentacao, type Ordem, type StatusMovimentacao } from "~/types/financeiro.type";
import { botaoMini, botaoSecundario, botaoSecundarioPerigo, botaoTexto, esqueleto } from "./estilos";
import { dataCurta, dataHora, nomeOuAnonimo, rotuloCodigo, valorComSinal } from "./financeiro.utils";
import type { EstadoRegiao } from "./ResumoFinanceiro";

interface TabelaFinanceiroProps {
  estado: EstadoRegiao;
  itens: Movimentacao[] | null;
  erro: string | null;
  atualizando: boolean;
  admin: boolean;
  ordenarPor: CampoOrdenacao;
  ordem: Ordem;
  onOrdenar: (campo: CampoOrdenacao) => void;
  onTentarDeNovo: () => void;
  acaoVazio: { rotulo: string; executar: () => void } | null;
  onEditar: (m: Movimentacao) => void;
  onExcluir: (m: Movimentacao) => void;
}

const COR_STATUS: Record<StatusMovimentacao, string> = {
  APROVADO: "bg-sucesso-suave text-marca-forte",
  PENDENTE: "bg-atencao-suave text-atencao",
  CANCELADO: "bg-linha-suave text-tinta-2",
};

const celula = "px-3 py-3 align-top max-[60rem]:p-0";
const COLUNAS = 8;

/** O livro-caixa: uma linha por lançamento, valor com sinal, detalhe que abre na própria linha. */
export function TabelaFinanceiro(props: TabelaFinanceiroProps) {
  const { estado, itens, erro, atualizando, admin, ordenarPor, ordem, onOrdenar, onTentarDeNovo, acaoVazio, onEditar, onExcluir } = props;
  const [abertos, setAbertos] = useState<Set<string>>(() => new Set());

  const alternar = (id: string) =>
    setAbertos((atual) => {
      const proximo = new Set(atual);
      if (proximo.has(id)) proximo.delete(id);
      else proximo.add(id);
      return proximo;
    });

  if (estado === "carregando" && !itens) {
    return (
      <div aria-busy="true" aria-label="Carregando lançamentos" className="divide-y divide-linha-suave">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="flex items-center gap-4 px-4 py-4">
            <div className={`${esqueleto} rounded h-4 w-20`} />
            <div className={`${esqueleto} rounded h-4 w-16 max-[60rem]:hidden`} />
            <div className={`${esqueleto} rounded h-4 flex-1`} />
            <div className={`${esqueleto} rounded h-4 w-24 max-[60rem]:hidden`} />
            <div className={`${esqueleto} h-5 w-20 rounded-full`} />
            <div className={`${esqueleto} rounded h-4 w-24`} />
          </div>
        ))}
      </div>
    );
  }

  if (estado === "erro" && !itens) {
    return (
      <div className="px-4 py-8">
        <p role="alert" className="font-medium text-tinta">
          Não foi possível carregar os lançamentos.
        </p>
        <p className="mt-1 max-w-prose text-sm text-tinta-2">{erro}</p>
        <button type="button" onClick={onTentarDeNovo} className={`${botaoSecundario} mt-4`}>
          Tentar de novo
        </button>
      </div>
    );
  }

  if (!itens) return null;

  if (itens.length === 0) {
    return (
      <div className="px-4 py-8">
        <p className="font-medium text-tinta">Nenhum lançamento encontrado.</p>
        <p className="mt-1 max-w-prose text-sm text-tinta-2">
          Doações do Mercado Pago entram aqui sozinhas quando o pagamento é aprovado. Entradas em dinheiro e despesas entram por um lançamento manual.
        </p>
        {acaoVazio && (
          <button type="button" onClick={acaoVazio.executar} className={`${botaoSecundario} mt-4`}>
            {acaoVazio.rotulo}
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="min-[60rem]:overflow-x-auto">
      {estado === "erro" && (
        <p role="alert" className="flex flex-wrap items-center gap-x-3 border-b border-linha px-4 py-2 text-sm text-tinta">
          A lista abaixo pode estar desatualizada. {erro}
          <button type="button" onClick={onTentarDeNovo} className={botaoTexto}>
            Tentar de novo
          </button>
        </p>
      )}
      <table className="w-full border-collapse text-left text-sm max-[60rem]:block">
        <caption className="sr-only">Lançamentos do financeiro. Abra uma linha para ver e-mail, gclid, ID do Mercado Pago e gato.</caption>
        <thead className="border-b border-linha text-tinta-2 max-[60rem]:sr-only">
          <tr>
            <CabecalhoOrdenavel campo="dataConfirmacao" rotuloTexto="Data" ordenarPor={ordenarPor} ordem={ordem} onOrdenar={onOrdenar} />
            <th scope="col" className="px-3 py-2 text-xs font-medium">Tipo</th>
            <th scope="col" className="px-3 py-2 text-xs font-medium">Descrição ou nome</th>
            <th scope="col" className="px-3 py-2 text-xs font-medium">Origem e campanha</th>
            <th scope="col" className="px-3 py-2 text-xs font-medium">Método</th>
            <th scope="col" className="px-3 py-2 text-xs font-medium">Status</th>
            <CabecalhoOrdenavel campo="valor" rotuloTexto="Valor" ordenarPor={ordenarPor} ordem={ordem} onOrdenar={onOrdenar} alinhar="direita" />
            <th scope="col" className="px-3 py-2">
              <span className="sr-only">Detalhes</span>
            </th>
          </tr>
        </thead>
        <tbody
          aria-busy={atualizando}
          className={`transition-opacity duration-(--dur-short) ease-out max-[60rem]:block ${atualizando ? "opacity-60" : ""}`}
        >
          {itens.map((m) => {
            const aberto = abertos.has(m._id);
            const idDetalhe = `detalhe-${m._id}`;
            const saida = m.tipo === "SAIDA";
            const cancelado = m.status === "CANCELADO";
            return (
              <Fragment key={m._id}>
                <tr
                  className={`border-b border-linha-suave max-[60rem]:flex max-[60rem]:flex-wrap max-[60rem]:items-baseline max-[60rem]:gap-x-3 max-[60rem]:gap-y-1.5 max-[60rem]:px-4 max-[60rem]:py-3 ${
                    aberto ? "border-b-0 bg-papel" : ""
                  }`}
                >
                  <td className={`${celula} whitespace-nowrap tabular-nums text-tinta-2 max-[60rem]:order-3`}>
                    {dataCurta(m.dataConfirmacao)}
                  </td>
                  <td className={`${celula} whitespace-nowrap max-[60rem]:order-4`}>
                    <span className={`inline-flex items-center gap-1.5 ${saida ? "text-saida" : "text-entrada"}`}>
                      {saida ? <ArrowUpRight className="size-4 shrink-0" aria-hidden /> : <ArrowDownLeft className="size-4 shrink-0" aria-hidden />}
                      {ROTULO_TIPO[m.tipo]}
                    </span>
                  </td>
                  <td className={`${celula} min-w-0 max-[60rem]:order-1 max-[60rem]:basis-[calc(100%-10rem)] max-[60rem]:grow`}>
                    <span className="block max-w-[22rem] truncate font-medium text-tinta">{nomeOuAnonimo(m.nomeDoador)}</span>
                    {m.descricao && <span className="block max-w-[22rem] truncate text-xs text-tinta-2">{m.descricao}</span>}
                  </td>
                  <td className={`${celula} max-[60rem]:order-7 max-[60rem]:basis-full max-[60rem]:text-xs`}>
                    <Origem m={m} />
                  </td>
                  <td className={`${celula} whitespace-nowrap text-tinta-2 max-[60rem]:order-5`}>{ROTULO_METODO[m.metodoPagamento]}</td>
                  {/* No celular o status mora embaixo do valor (abaixo), sempre no mesmo lugar. */}
                  <td className={`${celula} max-[60rem]:hidden`}>
                    <SeloStatus status={m.status} />
                  </td>
                  <td
                    className={`${celula} whitespace-nowrap text-right font-semibold tabular-nums max-[60rem]:order-2 max-[60rem]:ml-auto max-[60rem]:flex max-[60rem]:flex-col max-[60rem]:items-end max-[60rem]:gap-1`}
                  >
                    <span className={cancelado ? "text-tinta-3 line-through" : saida ? "text-saida" : "text-entrada"}>
                      {valorComSinal(m)}
                      {cancelado && <span className="sr-only"> (cancelado, fora dos totais)</span>}
                    </span>
                    <span className="min-[60rem]:hidden">
                      <SeloStatus status={m.status} />
                    </span>
                  </td>
                  <td className="w-12 px-3 py-1.5 text-right align-top max-[60rem]:order-8 max-[60rem]:basis-full max-[60rem]:p-0 max-[60rem]:text-left">
                    <button
                      type="button"
                      aria-expanded={aberto}
                      aria-controls={idDetalhe}
                      aria-label={`${aberto ? "Fechar" : "Ver"} detalhes de ${nomeOuAnonimo(m.nomeDoador)}, ${valorComSinal(m)}`}
                      onClick={() => alternar(m._id)}
                      className="inline-flex size-10 items-center justify-center rounded-lg text-tinta-2 transition-colors duration-(--dur-micro) ease-out hover:bg-linha-suave hover:text-tinta active:translate-y-px max-[60rem]:-ml-2 max-[60rem]:h-9 max-[60rem]:w-auto max-[60rem]:gap-1 max-[60rem]:px-2 max-[60rem]:text-xs"
                    >
                      <ChevronDown className={`size-4 transition-transform duration-(--dur-short) ease-out ${aberto ? "rotate-180" : ""}`} aria-hidden />
                      <span className="min-[60rem]:hidden">{aberto ? "Fechar detalhes" : "Detalhes"}</span>
                    </button>
                  </td>
                </tr>
                {aberto && (
                  <tr id={idDetalhe} className="border-b border-linha-suave bg-papel max-[60rem]:block">
                    <td colSpan={COLUNAS} className="px-3 pb-4 pt-1 max-[60rem]:block max-[60rem]:px-4">
                      <Detalhe m={m} admin={admin} onEditar={onEditar} onExcluir={onExcluir} />
                    </td>
                  </tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function CabecalhoOrdenavel({
  campo,
  rotuloTexto,
  ordenarPor,
  ordem,
  onOrdenar,
  alinhar = "esquerda",
}: {
  campo: CampoOrdenacao;
  rotuloTexto: string;
  ordenarPor: CampoOrdenacao;
  ordem: Ordem;
  onOrdenar: (campo: CampoOrdenacao) => void;
  alinhar?: "esquerda" | "direita";
}) {
  const ativo = ordenarPor === campo;
  const Icone = !ativo ? ChevronsUpDown : ordem === "asc" ? ArrowUp : ArrowDown;
  return (
    <th scope="col" aria-sort={ativo ? (ordem === "asc" ? "ascending" : "descending") : "none"} className={`px-1 py-1 ${alinhar === "direita" ? "text-right" : ""}`}>
      <button
        type="button"
        onClick={() => onOrdenar(campo)}
        className={`inline-flex min-h-9 items-center gap-1 whitespace-nowrap rounded-md px-2 text-xs font-medium transition-colors duration-(--dur-micro) ease-out hover:bg-linha-suave hover:text-tinta active:translate-y-px ${
          ativo ? "text-tinta" : "text-tinta-2"
        }`}
      >
        {rotuloTexto}
        <Icone className="size-3.5" aria-hidden />
      </button>
    </th>
  );
}

function SeloStatus({ status }: { status: StatusMovimentacao }) {
  return <span className={`inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${COR_STATUS[status]}`}>{ROTULO_STATUS[status]}</span>;
}

function Origem({ m }: { m: Movimentacao }) {
  if (!m.utmSource && !m.utmCampaign && !m.gclid) return <span className="text-tinta-3">Sem origem</span>;
  return (
    <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
      {(m.utmSource || m.utmCampaign) && (
        <span className="min-w-0">
          {m.utmSource && <span className="block truncate text-tinta" title={m.utmSource}>{rotuloCodigo(m.utmSource)}</span>}
          {m.utmCampaign && <span className="block truncate text-xs text-tinta-2" title={m.utmCampaign}>{rotuloCodigo(m.utmCampaign)}</span>}
        </span>
      )}
      {m.gclid && <span className="inline-block whitespace-nowrap rounded-full bg-info-suave px-2 py-0.5 text-xs font-medium text-info">Google Ads</span>}
    </span>
  );
}

function Detalhe({ m, admin, onEditar, onExcluir }: { m: Movimentacao; admin: boolean; onEditar: (m: Movimentacao) => void; onExcluir: (m: Movimentacao) => void }) {
  const doMercadoPago = Boolean(m.mercadoPagoId);
  const nada = <span className="text-tinta-3">Não informado</span>;
  return (
    <div className="space-y-4">
      <dl className="grid grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-2 min-[60rem]:grid-cols-4">
        <Item rotuloTexto="E-mail">{m.emailDoador ? <span className="break-all">{m.emailDoador}</span> : nada}</Item>
        <Item rotuloTexto="Gato">{m.gatoId?.nome ?? nada}</Item>
        <Item rotuloTexto="Origem (utm_source)">{m.utmSource ? <span className="break-all tabular-nums">{m.utmSource}</span> : nada}</Item>
        <Item rotuloTexto="Meio (utm_medium)">{m.utmMedium ? <span className="break-all tabular-nums">{m.utmMedium}</span> : nada}</Item>
        <Item rotuloTexto="Campanha (utm_campaign)">{m.utmCampaign ? <span className="break-all tabular-nums">{m.utmCampaign}</span> : nada}</Item>
        <Item rotuloTexto="ID no Mercado Pago">{m.mercadoPagoId ? <Copiavel valor={m.mercadoPagoId} rotuloTexto="ID do Mercado Pago" /> : nada}</Item>
        <Item rotuloTexto="gclid do Google Ads" className="sm:col-span-2">
          {m.gclid ? <Copiavel valor={m.gclid} rotuloTexto="gclid" /> : nada}
        </Item>
        <Item rotuloTexto="Criado em">
          <span className="tabular-nums">{dataHora(m.createdAt)}</span>
        </Item>
        <Item rotuloTexto="Confirmado em">
          <span className="tabular-nums">{dataHora(m.dataConfirmacao)}</span>
        </Item>
        {m.descricao && (
          <Item rotuloTexto="Descrição" className="sm:col-span-2 min-[60rem]:col-span-4">
            <span className="whitespace-pre-line break-words">{m.descricao}</span>
          </Item>
        )}
      </dl>

      {admin && (
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => onEditar(m)} className={botaoSecundario}>
            <Pencil className="size-4" aria-hidden />
            Editar
          </button>
          {doMercadoPago ? (
            <p className="text-xs text-tinta-3">Veio do Mercado Pago: dá para editar descrição e gato, mas não excluir.</p>
          ) : (
            <button type="button" onClick={() => onExcluir(m)} className={botaoSecundarioPerigo}>
              <Trash2 className="size-4" aria-hidden />
              Excluir
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function Item({ rotuloTexto, className = "", children }: { rotuloTexto: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={`min-w-0 ${className}`}>
      <dt className="text-xs text-tinta-2">{rotuloTexto}</dt>
      <dd className="mt-0.5 text-tinta">{children}</dd>
    </div>
  );
}

/** Valor longo (gclid, ID) com botão de copiar: o rótulo do botão vira "Copiado", sem toast. */
function Copiavel({ valor, rotuloTexto }: { valor: string; rotuloTexto: string }) {
  const [copiado, setCopiado] = useState<"sim" | "erro" | null>(null);
  async function copiar() {
    try {
      await navigator.clipboard.writeText(valor);
      setCopiado("sim");
    } catch {
      setCopiado("erro");
    }
    window.setTimeout(() => setCopiado(null), 2500);
  }
  return (
    <span className="flex min-w-0 flex-wrap items-center gap-x-2">
      <code className="min-w-0 break-all text-xs text-tinta">{valor}</code>
      <button type="button" onClick={copiar} aria-label={`Copiar ${rotuloTexto}`} className={botaoMini}>
        <Copy className="size-3.5" aria-hidden />
        <span aria-live="polite">{copiado === "sim" ? "Copiado" : copiado === "erro" ? "Selecione e copie" : "Copiar"}</span>
      </button>
    </span>
  );
}
