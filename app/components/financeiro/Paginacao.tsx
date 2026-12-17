import { useId } from "react";
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react";
import { LIMITES_POR_PAGINA, type Paginacao as DadosPaginacao } from "~/types/financeiro.type";
import { campoCompacto } from "./estilos";
import { numero, paginaMaxima } from "./financeiro.utils";

interface PaginacaoProps {
  paginacao: DadosPaginacao;
  onPagina: (pagina: number) => void;
  onLimite: (limite: number) => void;
}

const botaoPagina =
  "inline-flex size-10 pointer-coarse:size-11 items-center justify-center rounded-lg border border-linha bg-superficie text-tinta " +
  "transition-[background-color,border-color,transform] duration-(--dur-micro) ease-out hover:border-campo hover:bg-papel active:translate-y-px " +
  "disabled:cursor-not-allowed disabled:opacity-55 disabled:active:translate-y-0";

export function Paginacao({ paginacao, onPagina, onLimite }: PaginacaoProps) {
  const idLimite = useId();
  const { pagina, limite, total, totalPaginas } = paginacao;
  // O backend não pula mais que 50.000 linhas: além disso, só refinando os filtros.
  const ultima = Math.max(1, Math.min(totalPaginas, paginaMaxima(limite)));
  const cortada = totalPaginas > ultima;
  const de = total === 0 ? 0 : (pagina - 1) * limite + 1;
  const ate = Math.min(pagina * limite, total);

  return (
    <nav aria-label="Paginação dos lançamentos" className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-linha px-4 py-3">
      <div className="flex items-center gap-2">
        <label htmlFor={idLimite} className="whitespace-nowrap text-sm text-tinta-2">
          Itens por página
        </label>
        <select id={idLimite} value={limite} onChange={(e) => onLimite(Number(e.target.value))} className={campoCompacto}>
          {LIMITES_POR_PAGINA.map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </div>

      <p className="text-sm tabular-nums text-tinta-2" aria-live="polite">
        {total === 0 ? "Nenhum lançamento" : `${numero(de)} a ${numero(ate)} de ${numero(total)}`}
      </p>

      <div className="flex items-center gap-1.5">
        <button type="button" className={botaoPagina} onClick={() => onPagina(1)} disabled={pagina <= 1} aria-label="Primeira página">
          <ChevronsLeft className="size-4" aria-hidden />
        </button>
        <button type="button" className={botaoPagina} onClick={() => onPagina(pagina - 1)} disabled={pagina <= 1} aria-label="Página anterior">
          <ChevronLeft className="size-4" aria-hidden />
        </button>
        <span className="whitespace-nowrap px-2 text-sm tabular-nums text-tinta">
          Página {numero(pagina)} de {numero(ultima)}
        </span>
        <button type="button" className={botaoPagina} onClick={() => onPagina(pagina + 1)} disabled={pagina >= ultima} aria-label="Próxima página">
          <ChevronRight className="size-4" aria-hidden />
        </button>
        <button type="button" className={botaoPagina} onClick={() => onPagina(ultima)} disabled={pagina >= ultima} aria-label="Última página">
          <ChevronsRight className="size-4" aria-hidden />
        </button>
      </div>

      {cortada && (
        <p className="basis-full text-xs text-tinta-3">
          A navegação vai até a página {numero(ultima)}. Para ver lançamentos mais antigos, refine os filtros ou mude a ordem.
        </p>
      )}
    </nav>
  );
}
