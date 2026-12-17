// Receitas de classe da tela Financeiro. Só tokens de app.css (@theme), nunca cor literal.
// Controles de 40px (44px em tela de toque), anel de foco instantâneo, três sinais no estado desabilitado.

const baseBotao =
  "inline-flex min-h-10 pointer-coarse:min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-4 text-sm font-medium " +
  "transition-[background-color,border-color,color,transform] duration-(--dur-short) ease-out active:translate-y-px " +
  "disabled:cursor-not-allowed disabled:opacity-55 disabled:active:translate-y-0 aria-busy:cursor-progress";

/** A única ação preenchida da página (e de cada diálogo). */
export const botaoPrimario = `${baseBotao} bg-marca text-superficie hover:bg-marca-forte`;

/** Ação secundária: contorno, nunca mais alta que a primária. */
export const botaoSecundario = `${baseBotao} border border-linha bg-superficie text-tinta hover:border-campo hover:bg-papel`;

/** Excluir fora do alertdialog: contorno, texto na cor de erro. */
export const botaoSecundarioPerigo = `${baseBotao} border border-linha bg-superficie text-erro hover:border-erro hover:bg-erro-suave`;

/** Ação discreta, em linha com o texto (Limpar filtros, Copiar). */
export const botaoTexto =
  "inline-flex min-h-10 pointer-coarse:min-h-11 items-center gap-1.5 whitespace-nowrap rounded-md px-2 text-sm font-medium text-marca-forte " +
  "underline-offset-4 transition-colors duration-(--dur-micro) ease-out hover:underline active:translate-y-px " +
  "disabled:cursor-not-allowed disabled:opacity-55 disabled:no-underline";

/** Copiar um valor dentro do detalhe da linha. */
export const botaoMini =
  "inline-flex min-h-8 items-center gap-1 whitespace-nowrap rounded-md px-1.5 text-xs font-medium text-marca-forte underline-offset-4 " +
  "transition-colors duration-(--dur-micro) ease-out hover:underline active:translate-y-px";

/** Confirmar exclusão: só dentro do alertdialog, onde excluir é a única ação. */
export const botaoPerigo = `${baseBotao} bg-erro text-superficie hover:bg-saida`;

/** Campo de texto, select e data: borda de largura fixa, anel por dentro. */
const baseCampo =
  "min-h-10 pointer-coarse:min-h-11 min-w-0 rounded-lg border border-campo bg-superficie px-3 text-sm text-tinta " +
  "transition-[background-color,border-color] duration-(--dur-micro) ease-out hover:bg-papel focus-visible:-outline-offset-2 " +
  "aria-invalid:border-erro disabled:cursor-not-allowed disabled:opacity-55 placeholder:text-tinta-3";

export const campo = `${baseCampo} w-full`;
/** Textarea: mesma borda e anel, altura própria. */
export const campoArea =
  "min-h-24 w-full min-w-0 resize-y rounded-lg border border-campo bg-superficie px-3 py-2 text-sm text-tinta " +
  "transition-[background-color,border-color] duration-(--dur-micro) ease-out hover:bg-papel focus-visible:-outline-offset-2 " +
  "aria-invalid:border-erro disabled:cursor-not-allowed disabled:opacity-55";
/** Select curto ao lado de um rótulo (Itens por página, Ordenar). */
export const campoCompacto = `${baseCampo} w-auto`;

export const rotulo = "mb-1 block text-sm font-medium text-tinta-2";
// A ajuda sempre ocupa uma linha e deixa o mesmo respiro embaixo, com texto ou sem:
// o próximo rótulo nunca encosta nela.
export const ajuda = "mt-1 mb-2 min-h-[1lh] text-xs text-tinta-3";
export const ajudaErro = "mt-1 mb-2 min-h-[1lh] text-xs text-erro";

/** Rodapé de diálogo: fica preso embaixo enquanto o conteúdo rola, a ação principal nunca some. */
export const rodapeDialogo =
  "sticky bottom-0 -mx-5 -mb-5 mt-4 flex flex-wrap justify-end gap-2 border-t border-linha bg-superficie px-5 py-4 sm:-mx-6 sm:-mb-6 sm:px-6";

/** Painel de uma região da tela: uma camada só, sem card dentro de card. */
export const painel = "rounded-xl border border-linha bg-superficie";

/** Bloco de carregamento: pulsa só como indicador, e para com movimento reduzido. */
export const esqueleto = "animate-pulse bg-linha-suave motion-reduce:animate-none";
