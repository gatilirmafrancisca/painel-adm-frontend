import { useMemo, useState, type ReactNode } from "react";
import type { PendenteEscolha, Rifa } from "../../types/rifa.type";
import { DIA_FIM_VENDAS, bilhetesPagos, contarPessoas, contarPorData } from "./compradores.utils";

interface CompradoresRifaProps {
  rifas: Rifa[];
  pendentes: PendenteEscolha[];
}

function Cartao({ rotulo, valor, descricao }: { rotulo: ReactNode; valor: number | string; descricao: string }) {
  return (
    <div className="flex flex-col rounded-lg border border-[#e3e3dd] bg-white p-3">
      <span className="flex min-h-8 flex-wrap items-center gap-1.5 text-xs font-semibold text-[#5a5a54]">{rotulo}</span>
      <span className="mt-1 text-2xl font-bold text-[#1e1b1c]">{valor}</span>
      <span className="mt-0.5 text-xs text-[#9a9a92]">{descricao}</span>
    </div>
  );
}

/** Quantas pessoas compraram e quantos bilhetes foram pagos até (ou depois de) uma data. */
export function CompradoresRifa({ rifas, pendentes }: CompradoresRifaProps) {
  const [dia, setDia] = useState("2026-10-22");
  const bilhetes = useMemo(() => bilhetesPagos(rifas, pendentes), [rifas, pendentes]);
  const pessoas = useMemo(() => contarPessoas(bilhetes), [bilhetes]);
  const { depois, semData } = contarPorData(bilhetes, DIA_FIM_VENDAS);

  return (
    <section className="mb-6 rounded-xl border border-gray-100 bg-white p-5 shadow-sm" aria-label="Compradores da rifa">
      <h2 className="mb-3 text-base font-bold text-[#1e1b1c]">Compradores</h2>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Cartao rotulo="Pessoas que compraram" valor={pessoas} descricao="Quem comprou mais de um bilhete conta uma vez" />
        <Cartao
          rotulo={
            <label className="flex flex-wrap items-center gap-1.5">
              Bilhetes pagos até
              <input
                type="date"
                value={dia}
                onChange={(e) => setDia(e.target.value)}
                className="rounded-md border border-gray-200 px-2 py-1 text-xs text-gray-700 outline-none focus:border-[#368c5e] focus:ring-1 focus:ring-[#368c5e]"
              />
            </label>
          }
          valor={dia ? contarPorData(bilhetes, dia).ate : "—"}
          descricao="Inclui o dia escolhido inteiro"
        />
        <Cartao rotulo="Bilhetes pagos depois de 24/12, 23h59" valor={depois} descricao="Fora do prazo de vendas" />
      </div>
      {semData > 0 && (
        <p className="mt-3 text-xs text-[#a4520b]">
          Há bilhetes sem data de pagamento registrada (antigos ou cadastrados à mão). Eles não entram nas contagens por data.
        </p>
      )}
    </section>
  );
}
