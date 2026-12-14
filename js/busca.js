// Motor de busca local (estilo RAG, sem IA): normaliza o texto em português,
// agrupa sinônimos e ranqueia documentos com BM25. Roda 100% no navegador.

const STOPWORDS = new Set((
  'a o e de da do das dos em no na nos nas um uma uns umas para pra pro por com sem que se ' +
  'ao aos as os ou mas mais muito muita pouco quando qual quais esta esse essa este isso ' +
  'ele ela eles elas meu minha seu sua tem ter tá ta foi era ja já so só tambem também ' +
  'depois antes sempre vez vezes ainda bem fica ficou estar está esta estava cliente disse ' +
  'diz falou relatou relata acho parece carro moto veiculo veículo'
).split(/\s+/).map(semAcento));

// Expressões que viram um único termo antes de separar as palavras.
const EXPRESSOES = [
  [/\bnao (pega|liga|da partida|funciona|arranca|parte)\b/g, ' naopega '],
  [/\bsem (forca|potencia)\b|\bnao (desenvolve|sobe|acelera)\b|\bperdeu (forca|potencia)\b/g, ' semforca '],
  [/\bar[ -]?condicionado\b/g, ' arcondicionado '],
  [/\bnao gela\b|\bgela pouco\b|\bnao esfria\b/g, ' naogela '],
  [/\bluz (da|de) injecao\b|\bluz do motor\b|\bluz da injecao\b|\bcheck engine\b/g, ' luzinjecao '],
  [/\bnao carrega\b|\bnao esta carregando\b|\bparou de carregar\b/g, ' naocarrega '],
  [/\bmotor de arranque\b|\bmotor de partida\b/g, ' arranque '],
  [/\bfumaca (branca|azulada|azul|preta)\b/g, (_, cor) => ` f${cor === 'azulada' ? 'azul' : cor} `],
  [/\bpedal (baixo|mole|esponjoso|afundando)\b/g, ' pedalmole '],
  [/\bready\b|\bpronto para rodar\b/g, ' ready '],
  [/\balta tensao\b/g, ' altatensao '],
];

const GRUPOS_SINONIMOS = [
  ['freio', 'frear', 'freada', 'frenagem', 'freando', 'freiando', 'freia', 'freios'],
  ['barulho', 'ruido', 'zoada', 'barulhento', 'barulhao'],
  ['chiado', 'chiando', 'chia', 'chiar', 'guincho', 'cantando', 'apito', 'apitando', 'rangido', 'rangendo'],
  ['estalo', 'estalando', 'estala', 'toc', 'tec', 'batida', 'batendo', 'bate', 'pancada'],
  ['esquentando', 'superaquecendo', 'superaquecimento', 'ferveu', 'fervendo', 'aquecendo', 'esquenta', 'esquentou'],
  ['falhando', 'falha', 'falhas', 'engasgando', 'engasga', 'ratiando', 'pipocando', 'morrendo', 'apagando'],
  ['trepidando', 'trepida', 'trepidacao', 'vibrando', 'vibracao', 'tremendo', 'treme', 'tremor', 'tremedeira'],
  ['vazando', 'vazamento', 'pingando', 'escorrendo', 'vaza', 'goteira'],
  ['descarrega', 'descarregando', 'descarregou', 'arria', 'arriando', 'arriou', 'arreia', 'descarregada'],
  ['acesa', 'acendeu', 'acende', 'acesso', 'piscando'],
  ['puxa', 'puxando', 'puxou', 'desalinhado', 'desalinhada'],
  ['moto', 'motocicleta', 'scooter', 'mobilete'],
  ['bateria', 'baterias'],
  ['volante', 'direcao', 'guidao', 'guidon'],
  ['marcha', 'marchas', 'cambio', 'engatar', 'engata'],
  ['gastando', 'consumo', 'bebendo', 'gasta'],
  ['corrente', 'relacao', 'coroa', 'pinhao'],
  ['eletrico', 'eletrica', 'eletricos', 'hibrido', 'hibrida'],
];

export function semAcento(s) {
  return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

function radical(p) {
  if (p.length > 4 && p.endsWith('s')) p = p.slice(0, -1);
  for (const suf of ['mente', 'ando', 'endo', 'indo', 'acao', 'icao', 'ado', 'ido', 'ada', 'ida']) {
    if (p.length - suf.length >= 4 && p.endsWith(suf)) { p = p.slice(0, -suf.length); break; }
  }
  return p.length > 6 ? p.slice(0, 6) : p;
}

const MAPA_SINONIMOS = new Map();
for (const grupo of GRUPOS_SINONIMOS) {
  const canonico = radical(grupo[0]);
  for (const palavra of grupo) MAPA_SINONIMOS.set(radical(palavra), canonico);
}

export function tokenizar(texto) {
  let t = ' ' + semAcento(texto).replace(/[^a-z0-9]+/g, ' ') + ' ';
  for (const [re, sub] of EXPRESSOES) t = t.replace(re, sub);
  const tokens = [];
  for (const palavra of t.split(/\s+/)) {
    if (palavra.length < 2 || STOPWORDS.has(palavra)) continue;
    const r = radical(palavra);
    tokens.push(MAPA_SINONIMOS.get(r) || r);
  }
  return tokens;
}

export class IndiceBM25 {
  constructor(docs, { k1 = 1.2, b = 0.75 } = {}) {
    this.k1 = k1; this.b = b;
    this.docs = docs.map(d => {
      const tokens = tokenizar(d.texto);
      const tf = new Map();
      for (const tk of tokens) tf.set(tk, (tf.get(tk) || 0) + 1);
      return { id: d.id, tf, tamanho: tokens.length || 1 };
    });
    this.N = this.docs.length;
    this.media = this.docs.reduce((s, d) => s + d.tamanho, 0) / (this.N || 1);
    this.df = new Map();
    for (const d of this.docs) for (const tk of d.tf.keys()) this.df.set(tk, (this.df.get(tk) || 0) + 1);
  }

  idf(tk) {
    const n = this.df.get(tk) || 0;
    return Math.log(1 + (this.N - n + 0.5) / (n + 0.5));
  }

  buscar(texto, limite = 10) {
    const termos = [...new Set(tokenizar(texto))];
    if (!termos.length || !this.N) return [];
    const resultados = [];
    for (const d of this.docs) {
      let score = 0;
      const casados = [];
      for (const tk of termos) {
        const f = d.tf.get(tk);
        if (!f) continue;
        const norm = f * (this.k1 + 1) / (f + this.k1 * (1 - this.b + this.b * d.tamanho / this.media));
        score += this.idf(tk) * norm;
        casados.push(tk);
      }
      if (score > 0) resultados.push({ id: d.id, score, cobertura: casados.length / termos.length });
    }
    return resultados.sort((a, b) => b.score - a.score).slice(0, limite);
  }
}
