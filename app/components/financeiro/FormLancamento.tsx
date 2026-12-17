import { useId, useState } from "react";
import { useForm } from "react-hook-form";
import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import {
  METODOS_MANUAIS,
  ROTULO_METODO,
  ROTULO_STATUS,
  STATUS_MOVIMENTACAO,
  type EdicaoLancamento,
  type GatoResumido,
  type MetodoManual,
  type MetodoPagamento,
  type Movimentacao,
  type NovoLancamento,
  type StatusMovimentacao,
  type TipoMovimentacao,
} from "~/types/financeiro.type";
import { atualizarLancamento, criarLancamento } from "~/services/financeiro.api";
import { Dialogo } from "./Dialogo";
import { ajuda, ajudaErro, botaoPrimario, botaoSecundario, campo, campoArea, rodapeDialogo, rotulo } from "./estilos";
import { hojeBrasilia, isoBrasilia, normalizarValor } from "./financeiro.utils";

const VALOR_MAXIMO = 10_000_000;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface FormLancamentoProps {
  /** null = fechado; { lancamento: null } = novo; { lancamento } = editar. */
  edicao: { lancamento: Movimentacao | null } | null;
  gatos: GatoResumido[];
  gatosErro: boolean;
  onFechar: () => void;
  onSalvo: (salvo: Movimentacao, novo: boolean) => void;
}

interface Valores {
  tipo: TipoMovimentacao;
  valor: string;
  dataConfirmacao: string;
  status: StatusMovimentacao;
  metodoPagamento: MetodoPagamento;
  nomeDoador: string;
  emailDoador: string;
  descricao: string;
  gatoId: string;
}

function valoresIniciais(m: Movimentacao | null): Valores {
  if (!m) {
    return {
      tipo: "ENTRADA",
      valor: "",
      dataConfirmacao: hojeBrasilia(),
      status: "APROVADO",
      metodoPagamento: "PIX",
      nomeDoador: "",
      emailDoador: "",
      descricao: "",
      gatoId: "",
    };
  }
  return {
    tipo: m.tipo,
    valor: m.valor.toFixed(2).replace(".", ","),
    dataConfirmacao: isoBrasilia(new Date(m.dataConfirmacao)),
    status: m.status,
    metodoPagamento: m.metodoPagamento,
    nomeDoador: m.nomeDoador === "Anônimo" ? "" : m.nomeDoador ?? "",
    emailDoador: m.emailDoador ?? "",
    descricao: m.descricao ?? "",
    gatoId: m.gatoId?._id ?? "",
  };
}

export function FormLancamento({ edicao, gatos, gatosErro, onFechar, onSalvo }: FormLancamentoProps) {
  const [salvando, setSalvando] = useState(false);
  const lancamento = edicao?.lancamento ?? null;
  const doMercadoPago = Boolean(lancamento?.mercadoPagoId);
  return (
    <Dialogo
      aberto={Boolean(edicao)}
      onFechar={onFechar}
      travado={salvando}
      titulo={lancamento ? "Editar lançamento" : "Novo lançamento"}
      descricao={
        doMercadoPago
          ? "Este lançamento veio do Mercado Pago. Só descrição e gato podem mudar: o resto é atualizado pelo próprio pagamento."
          : lancamento
            ? undefined
            : "Para entradas em dinheiro, transferências e despesas. Doações do Mercado Pago entram sozinhas."
      }
    >
      {edicao && <Formulario lancamento={lancamento} gatos={gatos} gatosErro={gatosErro} onFechar={onFechar} onSalvo={onSalvo} onSalvando={setSalvando} />}
    </Dialogo>
  );
}

function Formulario({
  lancamento,
  gatos,
  gatosErro,
  onFechar,
  onSalvo,
  onSalvando,
}: {
  lancamento: Movimentacao | null;
  gatos: GatoResumido[];
  gatosErro: boolean;
  onFechar: () => void;
  onSalvo: FormLancamentoProps["onSalvo"];
  onSalvando: (v: boolean) => void;
}) {
  const iniciais = valoresIniciais(lancamento);
  const doMercadoPago = Boolean(lancamento?.mercadoPagoId);
  const travado = doMercadoPago;
  const [erroServidor, setErroServidor] = useState<string | null>(null);
  const id = useId();
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<Valores>({ defaultValues: iniciais, mode: "onTouched" });

  const tipo = watch("tipo");
  const descricao = watch("descricao");

  async function enviar(v: Valores) {
    setErroServidor(null);
    onSalvando(true);
    try {
      if (!lancamento) {
        const corpo: NovoLancamento = {
          tipo: v.tipo,
          metodoPagamento: v.metodoPagamento as MetodoManual,
          status: v.status,
          valor: Number(normalizarValor(v.valor)),
          dataConfirmacao: v.dataConfirmacao,
          ...(v.nomeDoador.trim() ? { nomeDoador: v.nomeDoador.trim() } : {}),
          ...(v.emailDoador.trim() ? { emailDoador: v.emailDoador.trim() } : {}),
          ...(v.descricao.trim() ? { descricao: v.descricao.trim() } : {}),
          ...(v.gatoId ? { gatoId: v.gatoId } : {}),
        };
        onSalvo(await criarLancamento(corpo), true);
        return;
      }

      const mudancas: EdicaoLancamento = {};
      if ((v.descricao ?? "").trim() !== (lancamento.descricao ?? "")) mudancas.descricao = (v.descricao ?? "").trim();
      if ((v.gatoId ?? "") !== (lancamento.gatoId?._id ?? "")) mudancas.gatoId = v.gatoId || null;
      if (!doMercadoPago) {
        if (v.tipo !== lancamento.tipo) mudancas.tipo = v.tipo;
        const valor = Number(normalizarValor(v.valor));
        if (valor !== lancamento.valor) mudancas.valor = valor;
        if (v.status !== lancamento.status) mudancas.status = v.status;
        if (v.metodoPagamento !== lancamento.metodoPagamento) mudancas.metodoPagamento = v.metodoPagamento as MetodoManual;
        if (v.dataConfirmacao !== iniciais.dataConfirmacao) mudancas.dataConfirmacao = v.dataConfirmacao;
        if (v.nomeDoador.trim() !== iniciais.nomeDoador) mudancas.nomeDoador = v.nomeDoador.trim() || "Anônimo";
        if (v.emailDoador.trim() !== (lancamento.emailDoador ?? "")) mudancas.emailDoador = v.emailDoador.trim();
      }
      if (Object.keys(mudancas).length === 0) {
        onFechar();
        return;
      }
      onSalvo(await atualizarLancamento(lancamento._id, mudancas), false);
    } catch (e) {
      setErroServidor(e instanceof Error ? e.message : "Não foi possível salvar o lançamento.");
    } finally {
      onSalvando(false);
    }
  }

  const ajudaDe = (nome: keyof Valores, texto = "") => {
    const erro = errors[nome]?.message;
    return (
      <p id={`${id}-${nome}-ajuda`} className={erro ? ajudaErro : ajuda}>
        {erro ?? texto}
      </p>
    );
  };
  const aria = (nome: keyof Valores) => ({
    id: `${id}-${nome}`,
    "aria-invalid": errors[nome] ? true : undefined,
    "aria-describedby": `${id}-${nome}-ajuda`,
  });

  return (
    <form onSubmit={handleSubmit(enviar)} noValidate className="space-y-1">
      <fieldset disabled={travado} className="mb-3">
        <legend className={rotulo}>Tipo</legend>
        <div className="grid grid-cols-2 gap-2">
          {(["ENTRADA", "SAIDA"] as const).map((t) => (
            <label key={t} className="relative">
              <input type="radio" value={t} {...register("tipo")} className="peer absolute size-px opacity-0" />
              <span
                className={`flex min-h-10 pointer-coarse:min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg border px-3 text-sm transition-colors duration-(--dur-micro) ease-out peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-foco peer-disabled:cursor-not-allowed peer-disabled:opacity-55 ${
                  tipo === t
                    ? t === "ENTRADA"
                      ? "border-entrada bg-sucesso-suave font-medium text-entrada"
                      : "border-saida bg-erro-suave font-medium text-saida"
                    : "border-linha bg-superficie text-tinta-2 hover:border-campo"
                }`}
              >
                {t === "ENTRADA" ? <ArrowDownLeft className="size-4" aria-hidden /> : <ArrowUpRight className="size-4" aria-hidden />}
                {t === "ENTRADA" ? "Entrada" : "Saída"}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid grid-cols-1 gap-x-3 sm:grid-cols-2">
        <div>
          <label htmlFor={`${id}-valor`} className={rotulo}>
            Valor (R$)
          </label>
          <input
            type="text"
            inputMode="decimal"
            autoComplete="off"
            disabled={travado}
            {...aria("valor")}
            {...register("valor", {
              required: travado ? false : "Informe o valor.",
              validate: (texto) => {
                if (travado) return true;
                const n = normalizarValor(texto ?? "");
                if (!n) return "Escreva o valor como 150 ou 150,50.";
                if (Number(n) <= 0) return "O valor precisa ser maior que zero.";
                if (Number(n) > VALOR_MAXIMO) return "O valor máximo é R$ 10.000.000,00.";
                return true;
              },
            })}
            className={`${campo} tabular-nums`}
          />
          {ajudaDe("valor")}
        </div>
        <div>
          <label htmlFor={`${id}-dataConfirmacao`} className={rotulo}>
            Data
          </label>
          <input
            type="date"
            disabled={travado}
            {...aria("dataConfirmacao")}
            {...register("dataConfirmacao", { required: travado ? false : "Informe a data." })}
            className={`${campo} tabular-nums`}
          />
          {ajudaDe("dataConfirmacao")}
        </div>
        <div>
          <label htmlFor={`${id}-status`} className={rotulo}>
            Status
          </label>
          <select disabled={travado} {...aria("status")} {...register("status")} className={campo}>
            {STATUS_MOVIMENTACAO.map((s) => (
              <option key={s} value={s}>
                {ROTULO_STATUS[s]}
              </option>
            ))}
          </select>
          {ajudaDe("status")}
        </div>
        <div>
          <label htmlFor={`${id}-metodoPagamento`} className={rotulo}>
            Método
          </label>
          <select disabled={travado} {...aria("metodoPagamento")} {...register("metodoPagamento")} className={campo}>
            {doMercadoPago && <option value="MERCADO_PAGO">{ROTULO_METODO.MERCADO_PAGO}</option>}
            {METODOS_MANUAIS.map((m) => (
              <option key={m} value={m}>
                {ROTULO_METODO[m]}
              </option>
            ))}
          </select>
          {ajudaDe("metodoPagamento")}
        </div>
        <div className="sm:col-span-2">
          <label htmlFor={`${id}-nomeDoador`} className={rotulo}>
            Nome ou favorecido
          </label>
          <input
            type="text"
            autoComplete="off"
            maxLength={120}
            disabled={travado}
            {...aria("nomeDoador")}
            {...register("nomeDoador", { maxLength: { value: 120, message: "Use até 120 caracteres." } })}
            className={campo}
          />
          {ajudaDe("nomeDoador", tipo === "SAIDA" ? "Quem recebeu o pagamento. Em branco fica como Anônimo." : "Em branco fica como Anônimo.")}
        </div>
        <div className="sm:col-span-2">
          <label htmlFor={`${id}-emailDoador`} className={rotulo}>
            E-mail (opcional)
          </label>
          <input
            type="email"
            inputMode="email"
            autoComplete="off"
            maxLength={254}
            disabled={travado}
            {...aria("emailDoador")}
            {...register("emailDoador", {
              validate: (t) => travado || !(t ?? "").trim() || EMAIL_REGEX.test(t.trim()) || "Esse e-mail parece incompleto. Escreva como nome@exemplo.com.",
            })}
            className={campo}
          />
          {ajudaDe("emailDoador")}
        </div>
        <div className="sm:col-span-2">
          <label htmlFor={`${id}-gatoId`} className={rotulo}>
            Gato (opcional)
          </label>
          <select {...aria("gatoId")} {...register("gatoId")} className={campo}>
            <option value="">Nenhum gato</option>
            {lancamento?.gatoId && !gatos.some((g) => g._id === lancamento.gatoId!._id) && (
              <option value={lancamento.gatoId._id}>{lancamento.gatoId.nome}</option>
            )}
            {gatos.map((g) => (
              <option key={g._id} value={g._id}>
                {g.nome}
              </option>
            ))}
          </select>
          {ajudaDe("gatoId", gatosErro ? "Não foi possível carregar a lista de gatos agora." : "Para despesas e doações ligadas a um gato específico.")}
        </div>
        <div className="sm:col-span-2">
          <label htmlFor={`${id}-descricao`} className={rotulo}>
            {doMercadoPago ? "Descrição" : "Descrição (opcional)"}
          </label>
          <textarea
            rows={3}
            maxLength={500}
            {...aria("descricao")}
            {...register("descricao", {
              maxLength: { value: 500, message: "Use até 500 caracteres." },
              // Apagar não duraria: o próximo aviso do Mercado Pago gravaria a descrição dele de novo.
              validate: (t) => !doMercadoPago || Boolean((t ?? "").trim()) || "Lançamentos do Mercado Pago precisam de uma descrição. Edite o texto em vez de apagar.",
            })}
            className={campoArea}
          />
          {ajudaDe("descricao", `${(descricao ?? "").length} de 500 caracteres`)}
        </div>
      </div>

      {erroServidor && (
        <p role="alert" className="rounded-lg bg-erro-suave px-3 py-2 text-sm text-erro">
          {erroServidor}
        </p>
      )}

      <div className={rodapeDialogo}>
        <button type="button" onClick={onFechar} disabled={isSubmitting} className={botaoSecundario}>
          Cancelar
        </button>
        <button type="submit" disabled={isSubmitting} aria-busy={isSubmitting} className={botaoPrimario}>
          {isSubmitting ? "Salvando…" : lancamento ? "Salvar alterações" : "Salvar lançamento"}
        </button>
      </div>
    </form>
  );
}
