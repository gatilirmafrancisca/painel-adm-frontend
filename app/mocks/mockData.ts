import type { UtmTag } from "~/types/utm.type";
import type { Gato } from "~/types/gato.type";
import type { Pedido, PendenteEscolha, Reserva, Rifa } from "~/types/rifa.type";
import type { MetodoPagamento, Movimentacao, StatusMovimentacao } from "~/types/financeiro.type";

// Dados fictícios usados apenas quando VITE_MOCK_API=true (ver app/mocks/mockApi.ts).

export const MOCK_TOKEN = "mock-token";

export const MOCK_USER = {
  name: "Usuária Demo",
  email: "demo@gatil.org",
};

// Gera uma ilustração simples de gato em SVG (data URI), para funcionar sem internet.
function imagemGato(fundo: string, pelo: string, detalhe = pelo): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">
<rect width="400" height="300" fill="${fundo}"/>
<polygon points="130,110 150,40 190,95" fill="${pelo}"/>
<polygon points="270,110 250,40 210,95" fill="${pelo}"/>
<ellipse cx="200" cy="150" rx="90" ry="75" fill="${pelo}"/>
<ellipse cx="200" cy="175" rx="40" ry="28" fill="${detalhe}"/>
<circle cx="165" cy="140" r="12" fill="#1e1b1c"/>
<circle cx="235" cy="140" r="12" fill="#1e1b1c"/>
<circle cx="169" cy="136" r="4" fill="#fff"/>
<circle cx="239" cy="136" r="4" fill="#fff"/>
<polygon points="192,165 208,165 200,175" fill="#e8838f"/>
<ellipse cx="200" cy="290" rx="120" ry="60" fill="${pelo}"/>
</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/** Id no formato de ObjectId (24 hex), como o backend real: o filtro e o lançamento por gato validam esse formato. */
export const gatoIdMock = (n: number) => `6650a0f0c0ffee${n.toString(16).padStart(10, "0")}`;

// Funções (e não constantes) para que nada disso seja montado nem entre no bundle quando o mock está desligado.
export const gatosMock = (): Gato[] => [
  {
    id: gatoIdMock(1),
    nome: "Mingau",
    idade: 24,
    sexo: "Macho",
    cor: "Branco Sólido",
    castrado: true,
    vacinado: true,
    vermifugado: true,
    fivFelv: "Negativo",
    personalidade: ["Afetuoso", "Gato de Colo", "Calmo"],
    necessidadesEspeciais: false,
    descricaoBio:
      "Mingau foi resgatado de um estacionamento e hoje é o rei do sofá. Adora colo, ronrona alto e se dá bem com outros gatos.",
    status: "Disponível",
    imagemUrl: [
      imagemGato("#d9f0e3", "#ffffff", "#f1f1f1"),
      imagemGato("#ffe8cf", "#ffffff", "#f1f1f1"),
      imagemGato("#e3e7ff", "#ffffff", "#f1f1f1"),
    ],
  },
  {
    id: gatoIdMock(2),
    nome: "Pantera",
    idade: 36,
    sexo: "Fêmea",
    cor: "Preto Sólido",
    castrado: true,
    vacinado: true,
    vermifugado: true,
    fivFelv: "Negativo",
    personalidade: ["Independente", "Silencioso", "Explorador"],
    necessidadesEspeciais: false,
    descricaoBio: "Elegante e observadora. Precisa de um tempinho para confiar, mas depois não larga mais.",
    status: "Reservado",
    imagemUrl: [imagemGato("#ffe8cf", "#2b2b2b", "#3d3d3d")],
  },
  {
    id: gatoIdMock(3),
    nome: "Laranjinha",
    idade: 6,
    sexo: "Macho",
    cor: "Laranja",
    castrado: false,
    vacinado: true,
    vermifugado: true,
    fivFelv: "Negativo",
    personalidade: ["Brincalhão", "Ativo", "Destemido", "Vocal"],
    necessidadesEspeciais: false,
    descricaoBio: "Filhote cheio de energia. Corre atrás de qualquer coisa que se mexa.",
    status: "Disponível",
    imagemUrl: [imagemGato("#e3f2fd", "#ff9d3b", "#ffc285"), imagemGato("#fff4d6", "#ff9d3b", "#ffc285")],
  },
  {
    id: gatoIdMock(4),
    nome: "Frida",
    idade: 48,
    sexo: "Fêmea",
    cor: "Tricolor",
    castrado: true,
    vacinado: true,
    vermifugado: false,
    fivFelv: "FIV+",
    personalidade: ["Gato Único", "Afetuoso"],
    necessidadesEspeciais: true,
    descricaoBio:
      "Frida é FIV+ e precisa ser a única gata da casa. Faz acompanhamento veterinário a cada 6 meses e é extremamente carinhosa com humanos.\n\nIdeal para um lar tranquilo, sem outros animais.",
    status: "Em Tratamento",
    imagemUrl: [imagemGato("#f3e5f5", "#c97b3c", "#f5f5f5")],
  },
  {
    id: gatoIdMock(5),
    nome: "Tigrão",
    idade: 60,
    sexo: "Macho",
    cor: "Tigrado",
    castrado: true,
    vacinado: true,
    vermifugado: true,
    fivFelv: "Negativo",
    personalidade: ["Sociável", "Amigo de Cães", "Paciente com Crianças"],
    necessidadesEspeciais: false,
    descricaoBio: "Convive bem com cachorros e crianças. Um gato de família.",
    status: "Adotado",
    imagemUrl: [imagemGato("#d9f0e3", "#8d6e4f", "#b39575")],
  },
  {
    id: gatoIdMock(6),
    nome: "Nuvem",
    idade: 18,
    sexo: "Fêmea",
    cor: "Cinza Sólido",
    castrado: true,
    vacinado: false,
    vermifugado: true,
    fivFelv: "Negativo",
    personalidade: ["Tímido", "Calmo"],
    necessidadesEspeciais: false,
    descricaoBio: "Tímida no começo, mas adora um cantinho perto da janela.",
    status: "Disponível",
    imagemUrl: [imagemGato("#fff4d6", "#9e9e9e", "#bdbdbd")],
  },
  {
    id: gatoIdMock(7),
    nome: "Sushi",
    idade: 30,
    sexo: "Macho",
    cor: "Sialata",
    castrado: true,
    vacinado: true,
    vermifugado: true,
    fivFelv: "FeLV+",
    personalidade: ["Vocal", "Afetuoso", "Gato de Colo"],
    necessidadesEspeciais: true,
    descricaoBio: "Conversa o dia todo. É FeLV+ e precisa de cuidados especiais com a imunidade.",
    status: "Em Tratamento",
    imagemUrl: [imagemGato("#e3e7ff", "#efe3cf", "#5d4037")],
  },
  {
    id: gatoIdMock(8),
    nome: "Paçoca",
    idade: 10,
    sexo: "Fêmea",
    cor: "Escaminha",
    castrado: false,
    vacinado: true,
    vermifugado: true,
    fivFelv: "Negativo",
    personalidade: ["Brincalhão", "Amigo de Gatos"],
    necessidadesEspeciais: false,
    descricaoBio: "Ama brincar com os irmãos de gatil.",
    status: "Disponível",
    imagemUrl: [imagemGato("#d9f0e3", "#5d4037", "#c97b3c")],
  },
  {
    id: gatoIdMock(9),
    nome: "Bigode",
    idade: 72,
    sexo: "Macho",
    cor: "Frajola",
    castrado: true,
    vacinado: true,
    vermifugado: true,
    fivFelv: "FIV+ FeLV+",
    personalidade: ["Calmo", "Silencioso", "Gato Único"],
    necessidadesEspeciais: true,
    descricaoBio: "Senhorzinho tranquilo que procura um lar para aproveitar a melhor idade.",
    status: "Disponível",
    imagemUrl: [imagemGato("#ffe8cf", "#2b2b2b", "#ffffff")],
  },
  {
    id: gatoIdMock(10),
    nome: "Canela",
    idade: 14,
    sexo: "Fêmea",
    cor: "Branco com Laranja",
    castrado: true,
    vacinado: true,
    vermifugado: true,
    fivFelv: "Negativo",
    personalidade: ["Sociável", "Explorador"],
    necessidadesEspeciais: false,
    descricaoBio: "Curiosa, investiga cada caixa nova que aparece.",
    status: "Reservado",
    imagemUrl: [imagemGato("#e3f2fd", "#ffffff", "#ff9d3b")],
  },
  {
    id: gatoIdMock(11),
    nome: "Pipoca",
    idade: 4,
    sexo: "Macho",
    cor: "Branco com Tigrado",
    castrado: false,
    vacinado: false,
    vermifugado: true,
    fivFelv: "Negativo",
    personalidade: ["Brincalhão", "Ativo"],
    necessidadesEspeciais: false,
    descricaoBio: "Filhote resgatado com a ninhada. Ainda aguardando as vacinas.",
    status: "Em Tratamento",
    imagemUrl: [imagemGato("#f3e5f5", "#ffffff", "#8d6e4f")],
  },
  {
    id: gatoIdMock(12),
    nome: "Amora",
    idade: 42,
    sexo: "Fêmea",
    cor: "Preto Sólido",
    castrado: true,
    vacinado: true,
    vermifugado: true,
    fivFelv: "Negativo",
    personalidade: ["Gato de Colo", "Paciente com Crianças", "Amigo de Cães", "Afetuoso"],
    necessidadesEspeciais: false,
    descricaoBio: "Adotada em 2025, vive com uma família de quatro pessoas e um labrador.",
    status: "Adotado",
    imagemUrl: [imagemGato("#fff4d6", "#2b2b2b", "#3d3d3d")],
  },
];

const NOMES = [
  "Ana Souza", "Bruno Lima", "Carla Mendes", "Diego Santos", "Eduarda Rocha",
  "Felipe Araújo", "Gabriela Costa", "Henrique Alves", "Isabela Martins", "João Pereira",
  "Karina Ribeiro", "Lucas Oliveira", "Mariana Freitas", "Nicolas Barbosa", "Olívia Cardoso",
];

const NUMEROS_OCUPADOS = [
  1, 7, 13, 21, 33, 42, 50, 55, 68, 77, 88, 99, 100, 111, 123, 150, 171, 189, 200, 222,
  234, 250, 256, 271, 300, 314, 333, 350, 365, 377, 400, 404, 420, 444, 450, 471, 488, 499, 500,
];

const STATUS: Rifa["status"][] = ["APROVADO", "APROVADO", "PENDENTE", "APROVADO", "CANCELADO"];

export const rifasMock = (): Rifa[] => NUMEROS_OCUPADOS.map((claimedNumber, i) => {
  const name = NOMES[i % NOMES.length];
  const usuario = name.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(" ", ".");
  return {
    claimedNumber,
    name,
    phone: `(71) 9 ${String(8000 + i * 37).slice(0, 4)}-${String(1000 + i * 113).slice(-4)}`,
    // Alguns sem e-mail, como acontece no cadastro manual (campo opcional).
    email: i % 4 === 3 ? "" : `${usuario}@exemplo.com`,
    status: STATUS[i % STATUS.length],
    // Cadastros manuais e antigos não têm data; alguns pagaram depois do prazo.
    dataPagamento: i % 6 === 5 ? null : i % 11 === 10 ? "2026-12-26T13:00:00.000Z" : `2026-${i % 2 ? "09" : "11"}-15T15:00:00.000Z`,
  };
});

const diasAtras = (dias: number) => new Date(Date.now() - dias * 24 * 60 * 60_000).toISOString();
const minutosAtras = (min: number) => new Date(Date.now() - min * 60_000).toISOString();

// Pagaram e ainda não escolheram o número (prazo de 20 dias até o sorteio).
const linkMock = (id: string) => `https://rifa.exemplo.org/rifa/pagamento-aprovado?payment_id=${id}`;

// Alguns sem e-mail (o Mercado Pago nem sempre devolve): o painel mostra o
// nome de quem pagou e permite informar o e-mail.
export const pendentesEscolhaMock = (): PendenteEscolha[] => [
  { paymentId: "151245367001", email: "paula.nunes@exemplo.com", nomePagador: null, bancoPagador: "NU PAGAMENTOS S.A.", metodoPagamento: "pix", linkEscolha: linkMock("151245367001"), pagoEm: diasAtras(18), diasRestantes: 2 },
  { paymentId: "151245367002", email: null, nomePagador: null, bancoPagador: "BANCO BRADESCO S.A.", metodoPagamento: "pix", linkEscolha: linkMock("151245367002"), pagoEm: diasAtras(9), diasRestantes: 11 },
  { paymentId: "151245367003", email: null, nomePagador: "SOFIA LOPES", bancoPagador: null, metodoPagamento: "cartao", linkEscolha: linkMock("151245367003"), pagoEm: diasAtras(1), diasRestantes: 19 },
];

// Pix gerado e ainda não pago.
export const reservasMock = (): Reserva[] => [
  { paymentId: "151245367010", email: "tiago.moura@exemplo.com", nomePagador: null, bancoPagador: null, metodoPagamento: "pix", linkEscolha: linkMock("151245367010"), criadoEm: minutosAtras(6) },
  { paymentId: "151245367011", email: null, nomePagador: "VERA CAMPOS", bancoPagador: null, metodoPagamento: "cartao", linkEscolha: linkMock("151245367011"), criadoEm: minutosAtras(60 * 26) },
];

// Compras da Ação de Natal (números escolhidos antes de pagar).
const emMinutos = (m: number) => new Date(Date.now() + m * 60_000).toISOString();
export const pedidosMock = (): Pedido[] => [
  { pedidoId: "6f1c2a90-1111-4aaa-8bbb-000000000001", status: "PAGO", numeros: [12, 77, 140], numerosConfirmados: [12, 77, 140], numerosAEscolher: 0, valor: 300, metodo: "pix", mpPaymentId: "151245368001", nome: "Marina Alves", email: "marina.alves@exemplo.com", phone: "71988887777", criadoEm: minutosAtras(60 * 5), expiraEm: minutosAtras(60 * 4), pagoEm: minutosAtras(60 * 5 - 3), alertas: [], pagamentosExtras: [], utmSource: "INSTAGRAM" },
  { pedidoId: "6f1c2a90-1111-4aaa-8bbb-000000000002", status: "PAGO_PARCIAL", numeros: [230, 231], numerosConfirmados: [230], numerosAEscolher: 1, valor: 200, metodo: "cartao", mpPaymentId: "151245368002", nome: "Rafael Costa", email: "rafael.costa@exemplo.com", phone: "71977776666", criadoEm: minutosAtras(60 * 30), expiraEm: minutosAtras(60 * 29), pagoEm: minutosAtras(60 * 28), alertas: ["PAGO_APOS_EXPIRAR"], pagamentosExtras: [], utmSource: null },
  { pedidoId: "6f1c2a90-1111-4aaa-8bbb-000000000003", status: "PAGO", numeros: [5], numerosConfirmados: [5], numerosAEscolher: 0, valor: 100, metodo: "pix", mpPaymentId: "151245368003", nome: "Júlia Prado", email: "julia.prado@exemplo.com", phone: "71966665555", criadoEm: minutosAtras(60 * 50), expiraEm: minutosAtras(60 * 49), pagoEm: minutosAtras(60 * 50 - 2), alertas: ["PAGAMENTO_DUPLICADO"], pagamentosExtras: [{ mpPaymentId: "151245368099", valor: 100, em: minutosAtras(60 * 49) }], utmSource: "INSTAGRAM" },
  { pedidoId: "6f1c2a90-1111-4aaa-8bbb-000000000004", status: "AGUARDANDO_PAGAMENTO", numeros: [301, 302], numerosConfirmados: [], numerosAEscolher: 0, valor: 200, metodo: "pix", mpPaymentId: "151245368004", nome: "Caio Lima", email: "caio.lima@exemplo.com", phone: "71955554444", criadoEm: minutosAtras(4), expiraEm: emMinutos(28), pagoEm: null, alertas: [], pagamentosExtras: [], utmSource: null },
  { pedidoId: "6f1c2a90-1111-4aaa-8bbb-000000000005", status: "EXPIRADO", numeros: [88], numerosConfirmados: [], numerosAEscolher: 0, valor: 100, metodo: null, mpPaymentId: null, nome: null, email: null, phone: null, criadoEm: minutosAtras(60 * 3), expiraEm: minutosAtras(60 * 3 - 15), pagoEm: null, alertas: [], pagamentosExtras: [], utmSource: null },
];


// Tags de UTM (no backend real, coleção utmtags no banco da rifa).
export const utmTagsMock = (): UtmTag[] => [
  { id: "utm-1", categoria: "SOURCE", codigo: "LANDING_PAGE", nome: "Landing page", descricao: "Acesso direto pelo site do gatil.", ativo: true, sistema: false },
  { id: "utm-2", categoria: "SOURCE", codigo: "INSTAGRAM", nome: "Instagram", descricao: "Links da bio, stories e posts do Instagram.", ativo: true, sistema: false },
  { id: "utm-3", categoria: "SOURCE", codigo: "FACEBOOK", nome: "Facebook", descricao: "Posts e anúncios no Facebook.", ativo: true, sistema: false },
  { id: "utm-4", categoria: "SOURCE", codigo: "FEIRA_ADOCAO", nome: "Feira de adoção", descricao: "QR codes e materiais das feiras de adoção.", ativo: true, sistema: false },
  { id: "utm-5", categoria: "MEDIUM", codigo: "ORGANICO", nome: "Orgânico", descricao: "Divulgação sem custo (posts, bio, compartilhamentos).", ativo: true, sistema: false },
  { id: "utm-6", categoria: "MEDIUM", codigo: "PAGO", nome: "Pago", descricao: "Anúncios e impulsionamentos pagos.", ativo: true, sistema: false },
  { id: "utm-7", categoria: "CAMPAIGN", codigo: "CAMPANHA_ESPECIFICA", nome: "Campanha específica", descricao: "Campanhas pontuais de arrecadação.", ativo: true, sistema: false },
  { id: "utm-9", categoria: "SOURCE", codigo: "GOOGLE", nome: "Google Ads", descricao: "Anúncios pagos no Google (modelo de acompanhamento).", ativo: true, sistema: false },
  { id: "utm-8", categoria: "CAMPAIGN", codigo: "RIFA_SOLIDARIA", nome: "Rifa solidária", descricao: "Pagamentos da rifa. Separa a rifa das doações no financeiro.", ativo: true, sistema: true },
];

/** No modo demo, estas tags contam como "já usadas" (exclusão dá 409, como no backend). */
export const UTM_EM_USO_MOCK = new Set(["INSTAGRAM", "ORGANICO", "LANDING_PAGE"]);

// ---------- financeiro (no backend real, coleção transferencias do banco principal) ----------

/** Gerador pseudoaleatório com semente: os mesmos dados a cada recarga, sem depender de Math.random. */
function sorteador(semente: number) {
  let a = semente >>> 0;
  const proximo = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const de = <T,>(lista: readonly T[]): T => lista[Math.floor(proximo() * lista.length)];
  return { proximo, de };
}

const ALFABETO_GCLID = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-";
const DIA_MS = 24 * 60 * 60_000;

/** Id no formato de ObjectId (24 hex). */
export const transferenciaIdMock = (n: number) => `6751b0000000${n.toString(16).padStart(12, "0")}`;

/**
 * Cerca de 180 lançamentos fictícios espalhados pelos últimos 15 meses. Valores redondos e nomes de exemplo,
 * para ninguém confundir com números reais do gatil. Alguns vêm do "Google Ads" com um gclid de teste.
 */
export const transferenciasMock = (): Movimentacao[] => {
  const r = sorteador(2026);
  const gatos = gatosMock().map((g) => ({ _id: g.id, nome: g.nome }));
  const agora = Date.now();
  const lista: Movimentacao[] = [];

  for (let i = 1; i <= 180; i++) {
    const saida = r.proximo() < 0.2;
    const sorteioStatus = r.proximo();
    const status: StatusMovimentacao = sorteioStatus < 0.85 ? "APROVADO" : sorteioStatus < 0.95 ? "PENDENTE" : "CANCELADO";
    const confirmado = new Date(agora - Math.floor(r.proximo() * 450) * DIA_MS - Math.floor(r.proximo() * 600) * 60_000);
    const criado = new Date(confirmado.getTime() + Math.floor(r.proximo() * 90) * 60_000);
    const base = {
      _id: transferenciaIdMock(i),
      status,
      dataConfirmacao: confirmado.toISOString(),
      createdAt: criado.toISOString(),
      updatedAt: criado.toISOString(),
      gatoId: r.proximo() < 0.12 ? r.de(gatos) : null,
    };

    if (saida) {
      const metodo: MetodoPagamento = r.de(["PIX", "TRANSFERENCIA_BANCARIA", "DINHEIRO"] as const);
      lista.push({
        ...base,
        tipo: "SAIDA",
        valor: r.de([80, 120, 180, 250, 400, 650]),
        metodoPagamento: metodo,
        nomeDoador: r.de(["Clínica Veterinária Exemplo", "Pet Shop Exemplo", "Distribuidora de Ração Exemplo"]),
        descricao: r.de(["Ração (exemplo)", "Areia sanitária", "Consulta veterinária", "Vacinas", "Castração", "Medicamentos"]),
      });
      continue;
    }

    const doMercadoPago = r.proximo() < 0.7;
    const anonimo = r.proximo() < 0.15;
    const nome = anonimo ? "Anônimo" : r.de(NOMES);
    const usuario = nome.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(" ", ".");
    const origem = doMercadoPago ? r.de(["INSTAGRAM", "INSTAGRAM", "FACEBOOK", "LANDING_PAGE", "GOOGLE", "GOOGLE", null] as const) : null;
    const google = origem === "GOOGLE";
    const gclid = google && r.proximo() < 0.85
      ? `TESTE-gclid-${Array.from({ length: 28 }, () => r.de(ALFABETO_GCLID.split(""))).join("")}`
      : undefined;

    lista.push({
      ...base,
      tipo: "ENTRADA",
      valor: r.de([20, 25, 30, 50, 50, 75, 100, 100, 150, 200, 300, 500]),
      metodoPagamento: doMercadoPago ? "MERCADO_PAGO" : r.de(["PIX", "DINHEIRO", "TRANSFERENCIA_BANCARIA"] as const),
      nomeDoador: nome,
      ...(doMercadoPago ? { mercadoPagoId: String(150_000_000_000 + i * 7919) } : {}),
      ...(!anonimo && doMercadoPago && r.proximo() < 0.7 ? { emailDoador: `${usuario}@exemplo.com` } : {}),
      ...(doMercadoPago ? {} : { descricao: r.de(["Doação na feira de adoção", "Bazar do gatil (exemplo)", "Doação em espécie"]) }),
      ...(origem ? { utmSource: origem } : {}),
      ...(google ? { utmMedium: "PAGO" } : origem ? { utmMedium: "ORGANICO" } : {}),
      ...(origem && r.proximo() < 0.4 ? { utmCampaign: "CAMPANHA_ESPECIFICA" } : {}),
      ...(gclid ? { gclid } : {}),
    });
  }
  return lista;
};
