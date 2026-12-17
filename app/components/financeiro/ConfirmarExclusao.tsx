import { useEffect, useState } from "react";
import type { Movimentacao } from "~/types/financeiro.type";
import { excluirLancamento } from "~/services/financeiro.api";
import { Dialogo } from "./Dialogo";
import { botaoPerigo, botaoSecundario } from "./estilos";
import { dataCurta, nomeOuAnonimo, valorComSinal } from "./financeiro.utils";

interface ConfirmarExclusaoProps {
  lancamento: Movimentacao | null;
  onFechar: () => void;
  onExcluido: (id: string) => void;
}

/** Excluir não tem volta: pede confirmação num alertdialog, com o foco começando em Cancelar. */
export function ConfirmarExclusao({ lancamento, onFechar, onExcluido }: ConfirmarExclusaoProps) {
  const [excluindo, setExcluindo] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    setErro(null);
  }, [lancamento]);

  async function confirmar() {
    if (!lancamento) return;
    setExcluindo(true);
    setErro(null);
    try {
      await excluirLancamento(lancamento._id);
      onExcluido(lancamento._id);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível excluir o lançamento.");
    } finally {
      setExcluindo(false);
    }
  }

  return (
    <Dialogo
      aberto={Boolean(lancamento)}
      onFechar={onFechar}
      papel="alertdialog"
      largura={28}
      travado={excluindo}
      titulo="Excluir este lançamento?"
      descricao="Ele sai da lista e dos totais. Esta ação não pode ser desfeita."
    >
      {lancamento && (
        <>
          <dl className="mb-5 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 rounded-lg bg-papel px-3 py-2.5 text-sm">
            <dt className="text-tinta-2">Data</dt>
            <dd className="tabular-nums text-tinta">{dataCurta(lancamento.dataConfirmacao)}</dd>
            <dt className="text-tinta-2">Nome</dt>
            <dd className="truncate text-tinta">{nomeOuAnonimo(lancamento.nomeDoador)}</dd>
            <dt className="text-tinta-2">Valor</dt>
            <dd className="font-semibold tabular-nums text-tinta">{valorComSinal(lancamento)}</dd>
          </dl>
          {erro && (
            <p role="alert" className="mb-4 rounded-lg bg-erro-suave px-3 py-2 text-sm text-erro">
              {erro}
            </p>
          )}
          <div className="flex flex-wrap justify-end gap-2">
            <button type="button" data-autofocus onClick={onFechar} disabled={excluindo} className={botaoSecundario}>
              Cancelar
            </button>
            <button type="button" onClick={confirmar} disabled={excluindo} aria-busy={excluindo} className={botaoPerigo}>
              {excluindo ? "Excluindo…" : "Excluir lançamento"}
            </button>
          </div>
        </>
      )}
    </Dialogo>
  );
}
