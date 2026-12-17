import { useEffect, useId, useState } from "react";
import { Download } from "lucide-react";
import { CAMPOS_EXPORTACAO, LIMITE_EXPORTACAO, type CampoExportacao } from "~/types/financeiro.type";
import { baixarPlanilhaFinanceiro, foiCancelada } from "~/services/financeiro.api";
import { Dialogo } from "./Dialogo";
import { ajuda, ajudaErro, botaoPrimario, botaoSecundario, botaoTexto, campo, rodapeDialogo } from "./estilos";
import { numero, paginaMaxima, type EstadoLista } from "./financeiro.utils";

const CHAVE_CAMPOS = "financeiro:exportacao:campos";
const PADRAO: CampoExportacao[] = ["dataConfirmacao", "tipo", "valor", "status", "metodoPagamento", "nomeDoador", "descricao", "utmSource", "utmCampaign"];
const TODOS = CAMPOS_EXPORTACAO.map((c) => c.chave) as CampoExportacao[];

type Quantidade = "pagina" | "todos" | "primeiros";

interface ModalExportacaoProps {
  aberto: boolean;
  onFechar: () => void;
  /** Filtros válidos da tela (os mesmos da tabela). */
  filtros: URLSearchParams;
  lista: EstadoLista;
  /** Total de lançamentos dentro dos filtros. */
  total: number;
}

function lerCamposSalvos(): CampoExportacao[] | null {
  try {
    const bruto = JSON.parse(localStorage.getItem(CHAVE_CAMPOS) ?? "null");
    if (!Array.isArray(bruto)) return null;
    const validos = TODOS.filter((c) => bruto.includes(c));
    return validos.length ? validos : null;
  } catch {
    return null;
  }
}

export function ModalExportacao({ aberto, onFechar, filtros, lista, total }: ModalExportacaoProps) {
  const [campos, setCampos] = useState<CampoExportacao[]>(PADRAO);
  const [quantidade, setQuantidade] = useState<Quantidade>("todos");
  const [primeiros, setPrimeiros] = useState("100");
  const [baixando, setBaixando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const idPrimeiros = useId();
  const idResumo = useId();

  // localStorage só no navegador, depois de montar (a rota também renderiza no servidor).
  useEffect(() => {
    if (!aberto) return;
    const salvos = lerCamposSalvos();
    if (salvos) setCampos(salvos);
    setErro(null);
  }, [aberto]);

  const alterarCampos = (novos: CampoExportacao[]) => {
    setCampos(novos);
    try {
      localStorage.setItem(CHAVE_CAMPOS, JSON.stringify(novos));
    } catch {
      // armazenamento cheio ou bloqueado: a escolha só não fica lembrada
    }
  };

  const nPrimeiros = Number(primeiros);
  const primeirosValido = Number.isInteger(nPrimeiros) && nPrimeiros >= 1 && nPrimeiros <= LIMITE_EXPORTACAO;
  const naPagina = Math.max(0, Math.min(lista.limite, total - (lista.pagina - 1) * lista.limite));
  const linhas =
    quantidade === "pagina" ? naPagina : quantidade === "todos" ? Math.min(total, LIMITE_EXPORTACAO) : primeirosValido ? Math.min(nPrimeiros, total) : 0;

  const podeBaixar = !baixando && campos.length > 0 && linhas > 0 && (quantidade !== "primeiros" || primeirosValido);

  const resumo =
    campos.length === 0
      ? "Escolha ao menos uma coluna."
      : linhas === 0
        ? "Não há lançamentos para exportar com estes filtros."
        : `${numero(linhas)} ${linhas === 1 ? "lançamento" : "lançamentos"} em ${campos.length} ${campos.length === 1 ? "coluna" : "colunas"}, com os filtros e a ordem da tabela.`;

  async function baixar() {
    if (!podeBaixar) return;
    const query = new URLSearchParams(filtros);
    query.set("ordenarPor", lista.ordenarPor);
    query.set("ordem", lista.ordem);
    query.set("campos", campos.join(","));
    if (quantidade === "pagina") {
      query.set("limite", String(lista.limite));
      query.set("pagina", String(Math.min(lista.pagina, paginaMaxima(lista.limite))));
    } else {
      query.set("limite", String(quantidade === "todos" ? LIMITE_EXPORTACAO : nPrimeiros));
      query.set("pagina", "1");
    }
    setBaixando(true);
    setErro(null);
    try {
      await baixarPlanilhaFinanceiro(query);
      onFechar();
    } catch (e) {
      if (!foiCancelada(e)) setErro(e instanceof Error ? e.message : "Não foi possível gerar a planilha.");
    } finally {
      setBaixando(false);
    }
  }

  return (
    <Dialogo
      aberto={aberto}
      onFechar={onFechar}
      titulo="Exportar planilha"
      descricao="Gera um arquivo .xlsx com os lançamentos dos filtros atuais."
      largura={44}
      travado={baixando}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void baixar();
        }}
        aria-describedby={idResumo}
        className="space-y-5"
      >
        <fieldset>
          <legend className="sr-only">Colunas da planilha</legend>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-medium text-tinta" aria-hidden="true">
              Colunas
            </p>
            <div className="flex gap-1">
              <button type="button" onClick={() => alterarCampos(TODOS)} className={botaoTexto} disabled={campos.length === TODOS.length}>
                Marcar todas
              </button>
              <button type="button" onClick={() => alterarCampos([])} className={botaoTexto} disabled={campos.length === 0}>
                Nenhuma
              </button>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2 md:grid-cols-3">
            {CAMPOS_EXPORTACAO.map(({ chave, rotulo }) => (
              <label key={chave} className="flex min-h-10 pointer-coarse:min-h-11 cursor-pointer items-center gap-2.5 text-sm text-tinta">
                <input
                  type="checkbox"
                  checked={campos.includes(chave)}
                  onChange={(e) => alterarCampos(e.target.checked ? TODOS.filter((c) => c === chave || campos.includes(c)) : campos.filter((c) => c !== chave))}
                  className="size-4 shrink-0 accent-marca"
                />
                {rotulo}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="border-t border-linha pt-4">
          <legend className="sr-only">Quantidade</legend>
          <p className="mb-2 text-sm font-medium text-tinta" aria-hidden="true">
            Quantidade
          </p>
          <div className="space-y-1">
            <Opcao valor="pagina" atual={quantidade} onEscolher={setQuantidade}>
              Só a página atual ({numero(naPagina)} {naPagina === 1 ? "linha" : "linhas"})
            </Opcao>
            <Opcao valor="todos" atual={quantidade} onEscolher={setQuantidade}>
              Todos os filtrados ({numero(Math.min(total, LIMITE_EXPORTACAO))}
              {total > LIMITE_EXPORTACAO ? ` de ${numero(total)}, o máximo por arquivo` : ""})
            </Opcao>
            <div className="flex flex-wrap items-center gap-x-3">
              <Opcao valor="primeiros" atual={quantidade} onEscolher={setQuantidade}>
                Os primeiros
              </Opcao>
              <div className="w-32">
                <label htmlFor={idPrimeiros} className="sr-only">
                  Quantos lançamentos exportar
                </label>
                <input
                  id={idPrimeiros}
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={LIMITE_EXPORTACAO}
                  step={1}
                  value={primeiros}
                  onFocus={() => setQuantidade("primeiros")}
                  onChange={(e) => {
                    setPrimeiros(e.target.value);
                    setQuantidade("primeiros");
                  }}
                  aria-invalid={quantidade === "primeiros" && !primeirosValido ? true : undefined}
                  aria-describedby={`${idPrimeiros}-ajuda`}
                  className={`${campo} tabular-nums`}
                />
              </div>
            </div>
            <p
              id={`${idPrimeiros}-ajuda`}
              className={quantidade === "primeiros" && !primeirosValido ? ajudaErro : ajuda}
            >
              {quantidade === "primeiros" && !primeirosValido ? `Escolha um número de 1 a ${numero(LIMITE_EXPORTACAO)}.` : ""}
            </p>
          </div>
        </fieldset>

        <p id={idResumo} className="border-t border-linha pt-4 text-sm text-tinta-2" aria-live="polite">
          {resumo}
        </p>

        {erro && (
          <p role="alert" className="rounded-lg bg-erro-suave px-3 py-2 text-sm text-erro">
            {erro}
          </p>
        )}

        <div className={rodapeDialogo}>
          <button type="button" onClick={onFechar} disabled={baixando} className={botaoSecundario}>
            Cancelar
          </button>
          <button type="submit" disabled={!podeBaixar} aria-busy={baixando} className={botaoPrimario}>
            <Download className="size-4" aria-hidden />
            {baixando ? "Gerando planilha…" : "Baixar planilha"}
          </button>
        </div>
      </form>
    </Dialogo>
  );
}

function Opcao({ valor, atual, onEscolher, children }: { valor: Quantidade; atual: Quantidade; onEscolher: (q: Quantidade) => void; children: React.ReactNode }) {
  return (
    <label className="flex min-h-10 pointer-coarse:min-h-11 cursor-pointer items-center gap-2.5 text-sm text-tinta">
      <input type="radio" name="quantidade" value={valor} checked={atual === valor} onChange={() => onEscolher(valor)} className="size-4 shrink-0 accent-marca" />
      <span className="tabular-nums">{children}</span>
    </label>
  );
}
