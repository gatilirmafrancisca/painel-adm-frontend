import type { ReactNode } from "react";
import type { GrupoOrigem, ResumoFinanceiro as Resumo } from "~/types/financeiro.type";
import { brl, MENOS, numero, rotuloCodigo, saldoComSinal } from "./financeiro.utils";
import { botaoSecundario, botaoTexto, esqueleto, painel } from "./estilos";

export type EstadoRegiao = "carregando" | "erro" | "pronto";

interface ResumoFinanceiroProps {
  estado: EstadoRegiao;
  resumo: Resumo | null;
  erro: string | null;
  /** Há dados antigos na tela enquanto a nova consulta roda. */
  atualizando: boolean;
  onTentarDeNovo: () => void;
  /** Ação do estado vazio: limpar filtros ou abrir o período inteiro. */
  acaoVazio: { rotulo: string; executar: () => void } | null;
  onFiltrar: (chave: "utmSource" | "utmCampaign", codigo: string) => void;
}

const plural = (n: number, um: string, varios: string) => `${numero(n)} ${n === 1 ? um : varios}`;

/** Um painel só: os números do período separados por linhas finas, e as origens que mais trouxeram entradas. */
export function ResumoFinanceiro({ estado, resumo, erro, atualizando, onTentarDeNovo, acaoVazio, onFiltrar }: ResumoFinanceiroProps) {
  if (estado === "carregando" && !resumo) {
    return (
      <section aria-label="Resumo do período" aria-busy="true" className={painel}>
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-t-xl bg-linha-suave lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="bg-superficie p-3 sm:p-4">
              <div className={`${esqueleto} rounded h-4 w-20`} />
              <div className={`${esqueleto} rounded mt-3 h-7 w-28`} />
              <div className={`${esqueleto} rounded mt-2 h-3 w-24`} />
            </div>
          ))}
        </div>
        <div className="grid gap-6 border-t border-linha p-4 md:grid-cols-2">
          {[0, 1].map((i) => (
            <div key={i} className="space-y-3">
              <div className={`${esqueleto} rounded h-4 w-36`} />
              <div className={`${esqueleto} rounded h-3 w-full`} />
              <div className={`${esqueleto} rounded h-3 w-4/5`} />
              <div className={`${esqueleto} rounded h-3 w-3/5`} />
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (estado === "erro" && !resumo) {
    return (
      <section aria-label="Resumo do período" className={`${painel} px-4 py-8`}>
        <p role="alert" className="font-medium text-tinta">
          Não foi possível calcular o resumo.
        </p>
        <p className="mt-1 max-w-prose text-sm text-tinta-2">{erro}</p>
        <button type="button" onClick={onTentarDeNovo} className={`${botaoSecundario} mt-4`}>
          Tentar de novo
        </button>
      </section>
    );
  }

  if (!resumo) return null;

  const vazio = resumo.quantidade === 0 && resumo.pendentes.quantidade === 0 && resumo.cancelados.quantidade === 0;
  if (vazio) {
    return (
      <section aria-label="Resumo do período" className={`${painel} flex flex-wrap items-center justify-between gap-3 p-5`}>
        <div>
          <p className="font-medium text-tinta">Nada para somar neste período.</p>
          <p className="mt-0.5 text-sm text-tinta-2">Os totais aparecem assim que houver lançamentos dentro dos filtros.</p>
        </div>
        {acaoVazio && (
          <button type="button" onClick={acaoVazio.executar} className={botaoSecundario}>
            {acaoVazio.rotulo}
          </button>
        )}
      </section>
    );
  }

  return (
    <section
      aria-label="Resumo do período"
      aria-busy={atualizando}
      className={`${painel} transition-opacity duration-(--dur-short) ease-out ${atualizando ? "opacity-60" : ""}`}
    >
      {estado === "erro" && (
        <p role="alert" className="flex flex-wrap items-center gap-x-3 border-b border-linha px-4 py-2 text-sm text-tinta">
          Os números abaixo podem estar desatualizados. {erro}
          <button type="button" onClick={onTentarDeNovo} className={botaoTexto}>
            Tentar de novo
          </button>
        </p>
      )}
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-t-xl bg-linha-suave lg:grid-cols-3">
        <Numero rotulo="Entradas" valor={`+\u00A0${brl(resumo.entradas)}`} cor="text-entrada" nota="aprovadas" />
        <Numero rotulo="Saídas" valor={`${MENOS}\u00A0${brl(resumo.saidas)}`} cor="text-saida" nota="aprovadas" />
        <Numero
          rotulo="Saldo"
          valor={saldoComSinal(resumo.saldo)}
          nota={plural(resumo.quantidade, "lançamento aprovado", "lançamentos aprovados")}
        />
        <Numero
          rotulo="Pendentes"
          valor={brl(resumo.pendentes.valor)}
          nota={plural(resumo.pendentes.quantidade, "lançamento aguardando", "lançamentos aguardando")}
        />
        <Numero rotulo="Ticket médio" valor={brl(resumo.ticketMedio)} nota="por entrada aprovada" />
        <Numero
          rotulo="Entradas via Google Ads"
          valor={brl(resumo.googleAds.valor)}
          nota={plural(resumo.googleAds.quantidade, "entrada com gclid", "entradas com gclid")}
        />
      </dl>

      {/* No celular as origens e campanhas ficam recolhidas, para o livro-caixa chegar logo. */}
      <details className="group border-t border-linha md:hidden">
        <summary className="flex min-h-11 cursor-pointer items-center justify-between px-4 text-sm font-medium text-tinta">
          Entradas por origem e campanha
          <span className="text-xs text-tinta-3 group-open:hidden">Mostrar</span>
          <span className="hidden text-xs text-tinta-3 group-open:inline">Esconder</span>
        </summary>
        <Rankings resumo={resumo} onFiltrar={onFiltrar} />
      </details>
      <div className="hidden border-t border-linha md:block">
        <Rankings resumo={resumo} onFiltrar={onFiltrar} />
      </div>

      <p className="border-t border-linha px-4 py-3 text-xs text-tinta-3">
        Totais de lançamentos aprovados, com os filtros aplicados.{" "}
        {resumo.cancelados.quantidade > 0
          ? `${plural(resumo.cancelados.quantidade, "cancelado ficou", "cancelados ficaram")} de fora (${brl(resumo.cancelados.valor)}).`
          : "Nenhum cancelado no período."}
      </p>
    </section>
  );
}

function Rankings({ resumo, onFiltrar }: { resumo: Resumo; onFiltrar: ResumoFinanceiroProps["onFiltrar"] }) {
  return (
    <div className="grid md:grid-cols-2">
      <Ranking titulo="Entradas por origem" grupos={resumo.porOrigem} semCodigo="Sem origem" chave="utmSource" onFiltrar={onFiltrar} />
      <Ranking
        titulo="Entradas por campanha"
        grupos={resumo.porCampanha}
        semCodigo="Sem campanha"
        chave="utmCampaign"
        onFiltrar={onFiltrar}
        className="border-t border-linha md:border-l md:border-t-0"
      />
    </div>
  );
}

function Numero({ rotulo, valor, nota, cor = "text-tinta" }: { rotulo: string; valor: string; nota: ReactNode; cor?: string }) {
  return (
    <div className="min-w-0 bg-superficie p-3 sm:p-4">
      <dt className="truncate text-sm text-tinta-2">{rotulo}</dt>
      <dd className={`mt-1 whitespace-nowrap text-lg font-semibold tabular-nums sm:text-xl xl:text-2xl ${cor}`}>{valor}</dd>
      <dd className="mt-0.5 text-xs text-tinta-3">{nota}</dd>
    </div>
  );
}

function Ranking({
  titulo,
  grupos,
  semCodigo,
  chave,
  onFiltrar,
  className = "",
}: {
  titulo: string;
  grupos: GrupoOrigem[];
  semCodigo: string;
  chave: "utmSource" | "utmCampaign";
  onFiltrar: ResumoFinanceiroProps["onFiltrar"];
  className?: string;
}) {
  const maior = Math.max(...grupos.map((g) => g.valor), 0);
  return (
    <div className={`min-w-0 p-4 ${className}`}>
      <h3 className="text-sm font-medium text-tinta">{titulo}</h3>
      {grupos.length === 0 ? (
        <p className="mt-2 text-sm text-tinta-3">Nenhuma entrada aprovada no período.</p>
      ) : (
        <ol className="mt-2 space-y-2">
          {grupos.map((g) => (
            <li key={g.codigo ?? "sem-codigo"} className="min-w-0">
              <div className="flex items-baseline justify-between gap-3 text-sm">
                {g.codigo ? (
                  <button
                    type="button"
                    onClick={() => onFiltrar(chave, g.codigo!)}
                    title={`Filtrar por ${g.codigo}`}
                    aria-label={`Filtrar por ${rotuloCodigo(g.codigo)} (${g.codigo})`}
                    className="min-w-0 truncate rounded text-left font-medium text-tinta underline-offset-4 hover:text-marca-forte hover:underline active:translate-y-px"
                  >
                    {rotuloCodigo(g.codigo)}
                  </button>
                ) : (
                  <span className="text-tinta-2">{semCodigo}</span>
                )}
                <span className="shrink-0 tabular-nums text-tinta">
                  {brl(g.valor)} <span className="text-xs text-tinta-3">({numero(g.quantidade)})</span>
                </span>
              </div>
              <div className="mt-1 h-1 overflow-hidden rounded-full bg-linha-suave" aria-hidden="true">
                <div className="h-full rounded-full bg-marca" style={{ width: `${maior ? Math.max(2, (g.valor / maior) * 100) : 0}%` }} />
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
