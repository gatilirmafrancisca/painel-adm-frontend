import type { PendenteEscolha, Rifa } from "../../types/rifa.type";

/** Fim das vendas: 24/12/2026, às 23h59 (horário de Brasília). */
export const DIA_FIM_VENDAS = "2026-12-24";

type BilhetePago = {
  email: string | null;
  phone: string | null;
  pedidoId: string | null;
  pagoEm: string | null;
};

/** Pagos com número escolhido e pagos que ainda não escolheram. */
export function bilhetesPagos(rifas: Rifa[], pendentes: PendenteEscolha[]): BilhetePago[] {
  return [
    ...rifas
      .filter((r) => r.status !== "CANCELADO" && r.status !== "RESERVADO")
      .map((r) => ({ email: r.email, phone: r.phone, pedidoId: r.pedidoId ?? null, pagoEm: r.dataPagamento ?? null })),
    ...pendentes.map((p) => ({ email: p.email, phone: null, pedidoId: null, pagoEm: p.pagoEm ?? null })),
  ];
}

/**
 * Pessoas diferentes: bilhetes com o mesmo e-mail, telefone ou compra são da
 * mesma pessoa. Sem nenhum contato, cada bilhete conta como uma.
 * Mesma regra de scripts/contarCompradores.ts, no backend da rifa.
 */
export function contarPessoas(bilhetes: BilhetePago[]): number {
  const pai = bilhetes.map((_, i) => i);
  const raiz = (i: number): number => (pai[i] === i ? i : (pai[i] = raiz(pai[i])));
  const dono = new Map<string, number>();

  bilhetes.forEach((b, i) => {
    const email = b.email?.trim().toLowerCase();
    // Sem o 55 do Brasil, para "+55 71 9..." e "71 9..." baterem.
    const fone = b.phone?.replace(/\D/g, "").replace(/^55(?=\d{10,11}$)/, "");
    const chaves = [
      email ? `e:${email}` : null,
      fone && fone.length >= 10 ? `t:${fone}` : null,
      b.pedidoId ? `p:${b.pedidoId}` : null,
    ];
    for (const chave of chaves) {
      if (!chave) continue;
      const outro = dono.get(chave);
      if (outro === undefined) dono.set(chave, i);
      else pai[raiz(i)] = raiz(outro);
    }
  });

  return new Set(bilhetes.map((_, i) => raiz(i))).size;
}

/** Bilhetes pagos até o fim do dia (AAAA-MM-DD) e depois dele, no horário de Brasília. */
export function contarPorData(bilhetes: BilhetePago[], dia: string) {
  const fimDoDia = new Date(`${dia}T00:00:00-03:00`).getTime() + 24 * 60 * 60_000;
  let ate = 0;
  let depois = 0;
  let semData = 0;
  for (const { pagoEm } of bilhetes) {
    const instante = pagoEm ? new Date(pagoEm).getTime() : NaN;
    if (Number.isNaN(instante)) semData++;
    else if (instante < fimDoDia) ate++;
    else depois++;
  }
  return { ate, depois, semData };
}
