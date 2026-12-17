import { useId, useMemo, useState } from "react";
import { Link } from "react-router";
import { Copy, Info } from "lucide-react";
import { INFO_CATEGORIA, UTM_CATEGORIAS, type UtmCategoria, type UtmTag } from "~/types/utm.type";
import { errorNotification, successNotification } from "../ToasterComponents/ToasterNotifications";

const SITE_URL = import.meta.env.VITE_SITE_URL ?? "";

interface ExplicacaoUtmProps {
  tags: UtmTag[];
}

/** O que é cada parâmetro, as regras das tags e um gerador de link com as tags ativas. */
export function ExplicacaoUtm({ tags }: ExplicacaoUtmProps) {
  const [destino, setDestino] = useState(SITE_URL ? `${SITE_URL.replace(/\/+$/, "")}/doar` : "");
  const [escolha, setEscolha] = useState<Record<UtmCategoria, string>>({ SOURCE: "", MEDIUM: "", CAMPAIGN: "" });

  const ativasPor = (categoria: UtmCategoria) => tags.filter((t) => t.categoria === categoria && t.ativo);

  const link = useMemo(() => {
    const base = destino.trim();
    if (!base) return "";
    const params = UTM_CATEGORIAS.filter((c) => escolha[c])
      .map((c) => `${INFO_CATEGORIA[c].parametro}=${encodeURIComponent(escolha[c])}`)
      .join("&");
    if (!params) return base;
    return `${base}${base.includes("?") ? "&" : "?"}${params}`;
  }, [destino, escolha]);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(link);
      successNotification("Link copiado.");
    } catch {
      errorNotification("Não foi possível copiar. Selecione o link e copie manualmente.");
    }
  }

  return (
    <section className="mb-6 rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
      <div className="mb-4 flex items-start gap-3">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-marca" aria-hidden />
        <div>
          <h2 className="text-lg font-bold text-marca-forte">Como funcionam as UTMs</h2>
          <p className="mt-1 text-sm text-gray-600">
            UTMs são etiquetas no final do link que dizem de onde veio cada doação ou compra da rifa. Elas aparecem no
            financeiro e permitem saber quais divulgações trazem resultado. As tags cadastradas aqui valem na hora para o
            site, para o backend de pagamentos e para os filtros do financeiro, sem precisar de deploy.
          </p>
        </div>
      </div>

      <div className="mb-5 grid gap-3 md:grid-cols-3">
        {UTM_CATEGORIAS.map((c) => (
          <div key={c} className="rounded-lg border border-gray-100 bg-papel p-4">
            <p className="font-semibold text-tinta">{INFO_CATEGORIA[c].titulo}</p>
            <p className="text-xs text-gray-500">
              parâmetro <code className="rounded bg-white px-1">{INFO_CATEGORIA[c].parametro}</code>
            </p>
            <p className="mt-2 text-sm text-gray-700">{INFO_CATEGORIA[c].pergunta}</p>
            <p className="mt-1 text-xs text-gray-500">Ex.: {INFO_CATEGORIA[c].exemplo}</p>
          </div>
        ))}
      </div>

      <ul className="mb-6 list-disc space-y-1 pl-5 text-sm text-gray-700">
        <li>O código usa só letras maiúsculas sem acento, números e “_” (ex.: <code>NATAL_2026</code>). No link, maiúsculas e minúsculas são aceitas.</li>
        <li>Depois de criado, o código não muda: ele fica gravado no histórico do financeiro. Nome e descrição podem ser editados à vontade.</li>
        <li>Tag que já foi usada não pode ser excluída. Desative-a: o site para de aceitá-la, mas o histórico e os filtros continuam funcionando.</li>
        <li>Valores que não estão cadastrados (ou estão inativos) são ignorados pelo site. O pagamento acontece normalmente, só sem a origem.</li>
        <li>Tags marcadas como <strong>sistema</strong> (ex.: RIFA_SOLIDARIA) são usadas para separar a rifa das doações e não podem ser desativadas nem excluídas.</li>
      </ul>

      <div className="rounded-lg border border-dashed border-marca/40 p-4">
        <p className="mb-3 font-semibold text-marca-forte">Gerador de link</p>
        <div className="grid gap-3 md:grid-cols-4">
          <label className="text-sm text-gray-700 md:col-span-4">
            Página de destino
            <input
              type="url"
              value={destino}
              onChange={(e) => setDestino(e.target.value)}
              placeholder="https://site-do-gatil.org/doar"
              className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-marca focus:ring-1 focus:ring-marca"
            />
          </label>
          {UTM_CATEGORIAS.map((c) => (
            <label key={c} className="text-sm text-gray-700">
              {INFO_CATEGORIA[c].titulo}
              <select
                value={escolha[c]}
                onChange={(e) => setEscolha((atual) => ({ ...atual, [c]: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-marca"
              >
                <option value="">Nenhuma</option>
                {ativasPor(c).map((t) => (
                  <option key={t.id} value={t.codigo}>
                    {t.nome} ({t.codigo})
                  </option>
                ))}
              </select>
            </label>
          ))}
          <div className="flex items-end">
            <button
              type="button"
              onClick={copiar}
              disabled={!link}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-marca px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-marca-forte disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Copy className="h-4 w-4" aria-hidden /> Copiar link
            </button>
          </div>
        </div>
        {link && (
          <p className="mt-3 break-all rounded bg-papel px-3 py-2 font-mono text-xs text-gray-700" data-testid="link-utm">
            {link}
          </p>
        )}
      </div>

      <GoogleAds tags={tags} />
    </section>
  );
}

/** Padrão sugerido para o Google Ads, usado só se a tag existir e estiver ativa. */
const PADRAO_GOOGLE: Record<UtmCategoria, string> = { SOURCE: "GOOGLE", MEDIUM: "PAGO", CAMPAIGN: "" };

/**
 * Modelo de acompanhamento do Google Ads montado só com códigos ativos. O {lpurl} é trocado pelo
 * Google pelo endereço final do anúncio; o site aceita os códigos em minúsculas e os converte.
 */
function GoogleAds({ tags }: { tags: UtmTag[] }) {
  const id = useId();
  const [escolha, setEscolha] = useState<Partial<Record<UtmCategoria, string>>>({});
  const [copiado, setCopiado] = useState<"sim" | "erro" | null>(null);

  const ativasPor = (categoria: UtmCategoria) => tags.filter((t) => t.categoria === categoria && t.ativo);
  const valor = (c: UtmCategoria) => {
    if (escolha[c] !== undefined) return escolha[c]!;
    return ativasPor(c).some((t) => t.codigo === PADRAO_GOOGLE[c]) ? PADRAO_GOOGLE[c] : "";
  };

  const parametros = UTM_CATEGORIAS.filter((c) => valor(c))
    .map((c) => `${INFO_CATEGORIA[c].parametro}=${encodeURIComponent(valor(c).toLowerCase())}`)
    .join("&");
  const modelo = `{lpurl}${parametros ? `?${parametros}` : ""}`;
  const semGoogle = !ativasPor("SOURCE").some((t) => t.codigo === "GOOGLE");

  async function copiar() {
    try {
      await navigator.clipboard.writeText(modelo);
      setCopiado("sim");
    } catch {
      setCopiado("erro");
    }
    window.setTimeout(() => setCopiado(null), 2500);
  }

  return (
    <div className="mt-6 border-t border-linha pt-5">
      <h3 className="font-semibold text-marca-forte">Google Ads</h3>
      <p className="mt-1 max-w-prose text-sm text-tinta-2">
        No Google Ads, cole este modelo em Opções de URL da campanha, no campo Modelo de acompanhamento. O Google troca{" "}
        <code className="text-tinta">{"{lpurl}"}</code> pelo endereço do anúncio.
      </p>

      <div className="mt-4 grid gap-3 md:grid-cols-3">
        {UTM_CATEGORIAS.map((c) => (
          <div key={c} className="min-w-0">
            <label htmlFor={`${id}-${c}`} className="mb-1 block text-sm font-medium text-tinta-2">
              {INFO_CATEGORIA[c].titulo}
            </label>
            <select
              id={`${id}-${c}`}
              value={valor(c)}
              onChange={(e) => setEscolha((atual) => ({ ...atual, [c]: e.target.value }))}
              className="min-h-10 w-full rounded-lg border border-campo bg-superficie px-3 text-sm text-tinta transition-colors duration-(--dur-micro) ease-out hover:bg-papel focus-visible:-outline-offset-2"
            >
              <option value="">Nenhuma</option>
              {ativasPor(c).map((t) => (
                <option key={t.id} value={t.codigo}>
                  {t.nome} ({t.codigo})
                </option>
              ))}
            </select>
          </div>
        ))}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
        <code className="min-w-0 flex-1 break-all rounded-lg bg-papel px-3 py-2 text-xs text-tinta" data-testid="modelo-google-ads">
          {modelo}
        </code>
        <button
          type="button"
          onClick={copiar}
          className="inline-flex min-h-10 items-center gap-2 whitespace-nowrap rounded-lg border border-linha bg-superficie px-4 text-sm font-medium text-tinta transition-[background-color,border-color,transform] duration-(--dur-short) ease-out hover:border-campo hover:bg-papel active:translate-y-px"
        >
          <Copy className="size-4" aria-hidden />
          <span aria-live="polite">{copiado === "sim" ? "Copiado" : copiado === "erro" ? "Selecione e copie" : "Copiar modelo"}</span>
        </button>
      </div>

      <ul className="mt-4 max-w-prose list-disc space-y-1 pl-5 text-sm text-tinta-2">
        <li>
          Deixe a marcação automática ligada: ela acrescenta o <code className="text-tinta">gclid</code> ao link, e o site guarda esse código
          com a doação quando a pessoa aceita os cookies de marketing.
        </li>
        <li>Só códigos cadastrados e ativos aqui são guardados. Um código desconhecido chega ao financeiro sem origem.</li>
        {semGoogle && <li>A origem GOOGLE ainda não está cadastrada e ativa. Crie na aba Source antes de publicar o anúncio.</li>}
      </ul>

      <Link
        to="/financeiro?comGclid=true&periodo=tudo"
        className="mt-3 inline-flex min-h-10 items-center rounded-md text-sm font-medium text-marca-forte underline underline-offset-4 transition-colors duration-(--dur-micro) ease-out hover:text-tinta active:translate-y-px"
      >
        Ver no financeiro as doações que vieram do Google Ads
      </Link>
    </div>
  );
}
