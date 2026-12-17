import { Link } from "react-router";
import { Lock, Pencil, Power, Trash2 } from "lucide-react";
import type { UtmCategoria, UtmTag } from "~/types/utm.type";

/** Parâmetro de filtro do financeiro para cada categoria de tag. */
const FILTRO_FINANCEIRO: Record<UtmCategoria, "utmSource" | "utmMedium" | "utmCampaign"> = {
  SOURCE: "utmSource",
  MEDIUM: "utmMedium",
  CAMPAIGN: "utmCampaign",
};

const linkFinanceiro = (tag: UtmTag) =>
  `/financeiro?${new URLSearchParams({ [FILTRO_FINANCEIRO[tag.categoria]]: tag.codigo, periodo: "tudo" })}`;

interface TabelaUtmProps {
  tags: UtmTag[];
  isLoading: boolean;
  onEditar: (tag: UtmTag) => void;
  onAlternarAtivo: (tag: UtmTag) => void;
  onExcluir: (tag: UtmTag) => void;
}

const botao = "rounded-lg p-2 text-gray-500 transition-colors hover:bg-gray-100 hover:text-marca-forte disabled:cursor-not-allowed disabled:opacity-30";

export function TabelaUtm({ tags, isLoading, onEditar, onAlternarAtivo, onExcluir }: TabelaUtmProps) {
  if (isLoading) {
    return <p className="p-6 text-sm text-gray-500">Carregando tags…</p>;
  }
  if (tags.length === 0) {
    return <p className="p-6 text-sm text-gray-500">Nenhuma tag nesta categoria ainda.</p>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[760px] text-left text-sm">
        <thead className="border-b border-gray-100 bg-papel text-xs font-medium text-gray-500">
          <tr>
            <th className="px-4 py-3">Código</th>
            <th className="px-4 py-3">Nome</th>
            <th className="px-4 py-3">Descrição</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-4 py-3 text-right">Ações</th>
          </tr>
        </thead>
        <tbody>
          {tags.map((tag) => (
            <tr key={tag.id} className="border-b border-gray-50 last:border-0">
              <td className="px-4 py-3 font-semibold text-tinta">
                <span className="inline-flex items-center gap-2">
                  <code className="font-mono">{tag.codigo}</code>
                  {tag.sistema && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700" title="Usada pela lógica do sistema">
                      <Lock className="h-3 w-3" aria-hidden /> sistema
                    </span>
                  )}
                </span>
              </td>
              <td className="px-4 py-3 text-gray-700">{tag.nome}</td>
              <td className="max-w-xs px-4 py-3 text-gray-500">{tag.descricao || <span className="text-tinta-3">Sem descrição</span>}</td>
              <td className="px-4 py-3">
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                    tag.ativo ? "bg-green-50 text-marca-forte" : "bg-gray-100 text-gray-500"
                  }`}
                >
                  {tag.ativo ? "Ativa" : "Inativa"}
                </span>
              </td>
              <td className="px-4 py-3">
                <div className="flex items-center justify-end gap-1">
                  <Link
                    to={linkFinanceiro(tag)}
                    aria-label={`Ver no financeiro as entradas com ${tag.codigo}`}
                    className="mr-2 inline-flex min-h-10 items-center whitespace-nowrap rounded-md px-2 text-sm font-medium text-marca-forte underline-offset-4 transition-colors duration-(--dur-micro) ease-out hover:underline active:translate-y-px"
                  >
                    Ver no financeiro
                  </Link>
                  <button type="button" className={botao} onClick={() => onEditar(tag)} aria-label={`Editar ${tag.codigo}`} title="Editar">
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    className={botao}
                    onClick={() => onAlternarAtivo(tag)}
                    disabled={tag.sistema}
                    aria-label={`${tag.ativo ? "Desativar" : "Ativar"} ${tag.codigo}`}
                    title={tag.sistema ? "Tag de sistema" : tag.ativo ? "Desativar" : "Ativar"}
                  >
                    <Power className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    className={`${botao} hover:text-red-600`}
                    onClick={() => onExcluir(tag)}
                    disabled={tag.sistema}
                    aria-label={`Excluir ${tag.codigo}`}
                    title={tag.sistema ? "Tag de sistema" : "Excluir"}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
