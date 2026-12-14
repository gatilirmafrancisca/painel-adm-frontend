import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { ChevronDown, SlidersHorizontal } from "lucide-react";
import {
  METODOS,
  PERIODOS,
  ROTULO_METODO,
  ROTULO_PERIODO,
  ROTULO_STATUS,
  ROTULO_TIPO,
  STATUS_MOVIMENTACAO,
  TIPOS,
  type ChaveFiltro,
  type GatoResumido,
  type Periodo,
} from "~/types/financeiro.type";
import type { UtmTag } from "~/types/utm.type";
import { ajuda, ajudaErro, botaoSecundario, botaoTexto, campo, painel, rotulo } from "./estilos";
import { dataCurta, intervaloDoPeriodo } from "./financeiro.utils";

/** Escrita de filtros na URL. `texto: true` = veio de digitação (replace, sem histórico). */
export type AlterarFiltros = (patch: Record<string, string | null>, opcoes?: { texto?: boolean }) => void;

interface FiltrosFinanceiroProps {
  params: URLSearchParams;
  periodo: Periodo;
  erros: Partial<Record<ChaveFiltro, string>>;
  ativos: number;
  utmTags: UtmTag[];
  gatos: GatoResumido[];
  onAlterar: AlterarFiltros;
  onLimpar: () => void;
}

const ATRASO_MS = 350;
const AVANCADOS: ChaveFiltro[] = ["emailDoador", "descricao", "utmMedium", "gatoId", "valorMin", "valorMax", "criadoInicio", "criadoFim", "gclid", "mercadoPagoId"];

export function FiltrosFinanceiro({ params, periodo, erros, ativos, utmTags, gatos, onAlterar, onLimpar }: FiltrosFinanceiroProps) {
  const [abertoNoCelular, setAbertoNoCelular] = useState(false);
  const temAvancado = AVANCADOS.some((c) => params.get(c));
  const [maisFiltros, setMaisFiltros] = useState(temAvancado);
  const idPainel = useId();
  const idMais = useId();

  useEffect(() => {
    if (temAvancado) setMaisFiltros(true);
  }, [temAvancado]);

  const intervalo = intervaloDoPeriodo(periodo);
  const valor = (chave: string) => params.get(chave) ?? "";
  const selecionar = (chave: ChaveFiltro) => (e: React.ChangeEvent<HTMLSelectElement>) => onAlterar({ [chave]: e.target.value || null });

  const codigos = (categoria: UtmTag["categoria"]) => utmTags.filter((t) => t.categoria === categoria);

  return (
    <section aria-label="Filtros" className={`${painel} p-4`}>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <fieldset className="min-w-0">
          <legend className={rotulo}>Período</legend>
          <div className="flex flex-wrap gap-1.5">
            {PERIODOS.map((p) => (
              <label key={p} className="relative">
                <input
                  type="radio"
                  name="periodo"
                  value={p}
                  checked={periodo === p}
                  onChange={() => {
                    if (p === "personalizado") {
                      const atual = intervaloDoPeriodo(periodo);
                      onAlterar({ periodo: p, dataInicio: atual?.dataInicio ?? null, dataFim: atual?.dataFim ?? null });
                    } else {
                      onAlterar({ periodo: p === "mes-atual" ? null : p, dataInicio: null, dataFim: null });
                    }
                  }}
                  className="peer absolute size-px opacity-0"
                />
                <span className="inline-flex min-h-9 pointer-coarse:min-h-11 cursor-pointer items-center whitespace-nowrap rounded-lg border border-linha bg-superficie px-3 text-sm text-tinta-2 transition-colors duration-(--dur-micro) ease-out hover:border-campo hover:text-tinta peer-checked:border-marca peer-checked:bg-marca-suave peer-checked:font-medium peer-checked:text-marca-forte peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-foco peer-active:translate-y-px">
                  {ROTULO_PERIODO[p]}
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        {periodo === "personalizado" ? (
          <div className="grid grid-cols-2 gap-3 sm:w-80">
            <CampoData rotuloTexto="De" chave="dataInicio" valor={valor("dataInicio")} erro={erros.dataInicio} onAlterar={onAlterar} />
            <CampoData rotuloTexto="Até" chave="dataFim" valor={valor("dataFim")} erro={erros.dataFim} onAlterar={onAlterar} />
          </div>
        ) : (
          <p className="pb-2 text-sm tabular-nums text-tinta-2">
            {intervalo ? `${dataCurta(`${intervalo.dataInicio}T15:00:00Z`)} a ${dataCurta(`${intervalo.dataFim}T15:00:00Z`)}` : "Desde o primeiro lançamento"}
          </p>
        )}
      </div>

      <div className="mt-3 flex items-center justify-between gap-3 min-[60rem]:hidden">
        <button
          type="button"
          aria-expanded={abertoNoCelular}
          aria-controls={idPainel}
          onClick={() => setAbertoNoCelular((v) => !v)}
          className={botaoSecundario}
        >
          <SlidersHorizontal className="size-4" aria-hidden />
          {ativos > 0 ? `Filtros (${ativos})` : "Filtros"}
        </button>
        {ativos > 0 && (
          <button type="button" onClick={onLimpar} className={botaoTexto}>
            Limpar filtros
          </button>
        )}
      </div>

      <div id={idPainel} className={`${abertoNoCelular ? "block" : "hidden"} min-[60rem]:block`}>
        <div className="mt-4 grid grid-cols-1 gap-x-3 gap-y-1 sm:grid-cols-2 min-[60rem]:grid-cols-4 xl:grid-cols-7">
          <CampoTexto
            rotuloTexto="Nome"
            chave="nomeDoador"
            valorUrl={valor("nomeDoador")}
            erro={erros.nomeDoador}
            onAlterar={onAlterar}
            maxLength={100}
            autoComplete="off"
            className="xl:col-span-2"
          />
          <Selecao rotuloTexto="Tipo" valor={valor("tipo")} onChange={selecionar("tipo")} erro={erros.tipo}>
            <option value="">Todos</option>
            {TIPOS.map((t) => (
              <option key={t} value={t}>
                {ROTULO_TIPO[t]}
              </option>
            ))}
          </Selecao>
          <Selecao rotuloTexto="Status" valor={valor("status")} onChange={selecionar("status")} erro={erros.status}>
            <option value="">Todos</option>
            {STATUS_MOVIMENTACAO.map((s) => (
              <option key={s} value={s}>
                {ROTULO_STATUS[s]}
              </option>
            ))}
          </Selecao>
          <Selecao rotuloTexto="Método" valor={valor("metodoPagamento")} onChange={selecionar("metodoPagamento")} erro={erros.metodoPagamento}>
            <option value="">Todos</option>
            {METODOS.map((m) => (
              <option key={m} value={m}>
                {ROTULO_METODO[m]}
              </option>
            ))}
          </Selecao>
          <CampoTexto
            rotuloTexto="Origem"
            chave="utmSource"
            valorUrl={valor("utmSource")}
            erro={erros.utmSource}
            onAlterar={onAlterar}
            maiusculas
            sugestoes={codigos("SOURCE")}
            maxLength={40}
          />
          <CampoTexto
            rotuloTexto="Campanha"
            chave="utmCampaign"
            valorUrl={valor("utmCampaign")}
            erro={erros.utmCampaign}
            onAlterar={onAlterar}
            maiusculas
            sugestoes={codigos("CAMPAIGN")}
            maxLength={40}
          />
          <Selecao rotuloTexto="Veio do Google Ads" valor={valor("comGclid")} onChange={selecionar("comGclid")} erro={erros.comGclid}>
            <option value="">Tanto faz</option>
            <option value="true">Sim, com gclid</option>
            <option value="false">Não</option>
          </Selecao>
        </div>

        <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            aria-expanded={maisFiltros}
            aria-controls={idMais}
            onClick={() => setMaisFiltros((v) => !v)}
            className={botaoTexto}
          >
            <ChevronDown
              className={`size-4 transition-transform duration-(--dur-short) ease-out ${maisFiltros ? "rotate-180" : ""}`}
              aria-hidden
            />
            {maisFiltros ? "Menos filtros" : "Mais filtros"}
          </button>
          {ativos > 0 && (
            <button type="button" onClick={onLimpar} className={`${botaoTexto} max-[60rem]:hidden`}>
              Limpar filtros ({ativos})
            </button>
          )}
        </div>

        <div id={idMais} hidden={!maisFiltros} className="mt-2 grid grid-cols-1 gap-x-3 gap-y-1 border-t border-linha-suave pt-3 sm:grid-cols-2 min-[60rem]:grid-cols-4">
          <CampoTexto
            rotuloTexto="E-mail"
            chave="emailDoador"
            valorUrl={valor("emailDoador")}
            erro={erros.emailDoador}
            onAlterar={onAlterar}
            maxLength={254}
            inputMode="email"
            autoComplete="off"
          />
          <CampoTexto rotuloTexto="Descrição" chave="descricao" valorUrl={valor("descricao")} erro={erros.descricao} onAlterar={onAlterar} maxLength={100} autoComplete="off" />
          <CampoTexto
            rotuloTexto="Meio"
            chave="utmMedium"
            valorUrl={valor("utmMedium")}
            erro={erros.utmMedium}
            onAlterar={onAlterar}
            maiusculas
            sugestoes={codigos("MEDIUM")}
            maxLength={40}
          />
          <Selecao rotuloTexto="Gato" valor={valor("gatoId")} onChange={selecionar("gatoId")} erro={erros.gatoId}>
            <option value="">Todos</option>
            {valor("gatoId") && !gatos.some((g) => g._id === valor("gatoId")) && <option value={valor("gatoId")}>Gato selecionado</option>}
            {gatos.map((g) => (
              <option key={g._id} value={g._id}>
                {g.nome}
              </option>
            ))}
          </Selecao>
          <CampoTexto rotuloTexto="Valor mínimo (R$)" chave="valorMin" valorUrl={valor("valorMin")} erro={erros.valorMin} onAlterar={onAlterar} inputMode="decimal" autoComplete="off" />
          <CampoTexto rotuloTexto="Valor máximo (R$)" chave="valorMax" valorUrl={valor("valorMax")} erro={erros.valorMax} onAlterar={onAlterar} inputMode="decimal" autoComplete="off" />
          <CampoData rotuloTexto="Criado a partir de" chave="criadoInicio" valor={valor("criadoInicio")} erro={erros.criadoInicio} onAlterar={onAlterar} />
          <CampoData rotuloTexto="Criado até" chave="criadoFim" valor={valor("criadoFim")} erro={erros.criadoFim} onAlterar={onAlterar} />
          <CampoTexto
            rotuloTexto="gclid exato"
            chave="gclid"
            valorUrl={valor("gclid")}
            erro={erros.gclid}
            onAlterar={onAlterar}
            maxLength={500}
            autoComplete="off"
            spellCheck={false}
            className="min-[60rem]:col-span-2"
          />
          <CampoTexto
            rotuloTexto="ID no Mercado Pago"
            chave="mercadoPagoId"
            valorUrl={valor("mercadoPagoId")}
            erro={erros.mercadoPagoId}
            onAlterar={onAlterar}
            maxLength={64}
            autoComplete="off"
            spellCheck={false}
            className="min-[60rem]:col-span-2"
          />
        </div>
      </div>
    </section>
  );
}

function Campo({ rotuloTexto, id, erro, className = "", children }: { rotuloTexto: string; id: string; erro?: string; className?: string; children: ReactNode }) {
  return (
    <div className={`min-w-0 ${className}`}>
      <label htmlFor={id} className={rotulo}>
        {rotuloTexto}
      </label>
      {children}
      <p id={`${id}-ajuda`} className={erro ? ajudaErro : ajuda} aria-live="polite">
        {erro ?? ""}
      </p>
    </div>
  );
}

function Selecao({
  rotuloTexto,
  valor,
  onChange,
  erro,
  children,
}: {
  rotuloTexto: string;
  valor: string;
  onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  erro?: string;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <Campo rotuloTexto={rotuloTexto} id={id} erro={erro}>
      <select id={id} value={valor} onChange={onChange} aria-invalid={erro ? true : undefined} aria-describedby={`${id}-ajuda`} className={campo}>
        {children}
      </select>
    </Campo>
  );
}

function CampoData({ rotuloTexto, chave, valor, erro, onAlterar }: { rotuloTexto: string; chave: ChaveFiltro; valor: string; erro?: string; onAlterar: AlterarFiltros }) {
  const id = useId();
  return (
    <Campo rotuloTexto={rotuloTexto} id={id} erro={erro}>
      <input
        id={id}
        type="date"
        value={valor}
        onChange={(e) => onAlterar({ [chave]: e.target.value || null }, { texto: true })}
        aria-invalid={erro ? true : undefined}
        aria-describedby={`${id}-ajuda`}
        className={`${campo} tabular-nums`}
      />
    </Campo>
  );
}

/**
 * Campo de texto que escreve na URL 350 ms depois da última tecla. Se a URL mudar por fora
 * (Limpar filtros, voltar no navegador), o campo acompanha.
 */
function CampoTexto({
  rotuloTexto,
  chave,
  valorUrl,
  erro,
  onAlterar,
  maiusculas = false,
  sugestoes,
  className,
  ...resto
}: {
  rotuloTexto: string;
  chave: ChaveFiltro;
  valorUrl: string;
  erro?: string;
  onAlterar: AlterarFiltros;
  maiusculas?: boolean;
  sugestoes?: UtmTag[];
  className?: string;
} & Pick<React.InputHTMLAttributes<HTMLInputElement>, "maxLength" | "inputMode" | "autoComplete" | "spellCheck">) {
  const id = useId();
  const [texto, setTexto] = useState(valorUrl);
  const gravado = useRef(valorUrl);

  useEffect(() => {
    if (valorUrl !== gravado.current) {
      gravado.current = valorUrl;
      setTexto(valorUrl);
    }
  }, [valorUrl]);

  useEffect(() => {
    if (texto === gravado.current) return;
    const t = window.setTimeout(() => {
      gravado.current = texto;
      onAlterar({ [chave]: texto.trim() ? texto : null }, { texto: true });
    }, ATRASO_MS);
    return () => window.clearTimeout(t);
  }, [texto, chave, onAlterar]);

  return (
    <Campo rotuloTexto={rotuloTexto} id={id} erro={erro} className={className}>
      <input
        id={id}
        type="text"
        name={chave}
        value={texto}
        onChange={(e) => setTexto(maiusculas ? e.target.value.toUpperCase() : e.target.value)}
        list={sugestoes?.length ? `${id}-lista` : undefined}
        aria-invalid={erro ? true : undefined}
        aria-describedby={`${id}-ajuda`}
        className={campo}
        {...resto}
      />
      {sugestoes && sugestoes.length > 0 && (
        <datalist id={`${id}-lista`}>
          {sugestoes.map((t) => (
            <option key={t.id} value={t.codigo}>
              {t.ativo ? t.nome : `${t.nome} (inativa)`}
            </option>
          ))}
        </datalist>
      )}
    </Campo>
  );
}
