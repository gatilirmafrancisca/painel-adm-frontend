import { useEffect, useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

interface DialogoProps {
  aberto: boolean;
  onFechar: () => void;
  titulo: string;
  descricao?: ReactNode;
  /** "alertdialog" para confirmações destrutivas. */
  papel?: "dialog" | "alertdialog";
  /** Largura máxima em rem. */
  largura?: 28 | 36 | 44;
  /** Enquanto true, Esc e o clique fora não fecham (ex.: requisição em andamento). */
  travado?: boolean;
  children: ReactNode;
}

const LARGURA = { 28: "max-w-[28rem]", 36: "max-w-[36rem]", 44: "max-w-[44rem]" } as const;

/**
 * Diálogo nativo aberto com showModal(): o resto da página fica inerte, Tab circula dentro dele,
 * Esc e o clique no fundo fecham e o foco volta para quem abriu. O primeiro foco vai para o conteúdo, não para o X.
 */
export function Dialogo({ aberto, onFechar, titulo, descricao, papel = "dialog", largura = 36, travado = false, children }: DialogoProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const quemAbriu = useRef<HTMLElement | null>(null);
  const idTitulo = useId();
  const idDescricao = useId();

  useEffect(() => {
    const dialogo = ref.current;
    if (!dialogo) return;
    if (aberto && !dialogo.open) {
      quemAbriu.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      dialogo.showModal();
      // Primeiro foco: o campo marcado com data-autofocus (ex.: Cancelar no alertdialog), senão o primeiro do conteúdo.
      const alvo =
        dialogo.querySelector<HTMLElement>("[data-autofocus]") ??
        dialogo.querySelector<HTMLElement>("[data-conteudo] :is(input, select, textarea, button):not([disabled])");
      alvo?.focus();
    } else if (!aberto && dialogo.open) {
      dialogo.close();
    }
  }, [aberto]);

  useEffect(() => {
    const dialogo = ref.current;
    return () => {
      if (dialogo?.open) dialogo.close();
    };
  }, []);

  const devolverFoco = () => {
    const alvo = quemAbriu.current;
    quemAbriu.current = null;
    if (alvo && alvo.isConnected) alvo.focus({ preventScroll: true });
  };

  return (
    <dialog
      ref={ref}
      role={papel === "alertdialog" ? "alertdialog" : undefined}
      aria-modal="true"
      aria-labelledby={idTitulo}
      aria-describedby={descricao ? idDescricao : undefined}
      onCancel={(e) => {
        e.preventDefault();
        if (!travado) onFechar();
      }}
      onClose={() => {
        devolverFoco();
        if (aberto) onFechar();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && !travado) onFechar();
      }}
      className={`fixed inset-0 m-auto h-fit max-h-[min(90dvh,52rem)] w-[calc(100%-2rem)] ${LARGURA[largura]} overflow-y-auto overscroll-contain rounded-xl border border-linha bg-superficie p-0 text-tinta`}
    >
      {aberto && (
        <div className="p-5 sm:p-6">
          <div className="mb-4 flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h2 id={idTitulo} className="text-lg font-semibold text-tinta">
                {titulo}
              </h2>
              {descricao && (
                <p id={idDescricao} className="mt-1 text-sm text-tinta-2">
                  {descricao}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={onFechar}
              disabled={travado}
              aria-label="Fechar"
              className="relative -mr-2 -mt-1 inline-flex size-10 shrink-0 items-center justify-center rounded-lg text-tinta-2 transition-colors duration-(--dur-micro) ease-out hover:bg-papel hover:text-tinta active:translate-y-px disabled:cursor-not-allowed disabled:opacity-55"
            >
              <X className="size-5" aria-hidden />
            </button>
          </div>
          <div data-conteudo>{children}</div>
        </div>
      )}
    </dialog>
  );
}
