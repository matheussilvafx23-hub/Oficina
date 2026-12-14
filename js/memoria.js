// Tudo o que a oficina gera fica salvo neste aparelho (localStorage do navegador):
// histórico de atendimentos, causas confirmadas (memória de casos) e conhecimento extra.

const CHAVES = {
  historico: 'oficina.historico.v1',
  baseExtra: 'oficina.base-extra.v1',
};

function ler(chave, padrao) {
  try {
    const v = localStorage.getItem(chave);
    return v ? JSON.parse(v) : padrao;
  } catch { return padrao; }
}

function gravar(chave, valor) {
  try {
    localStorage.setItem(chave, JSON.stringify(valor));
    return true;
  } catch { return false; }
}

const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

// ---------- histórico de atendimentos ----------
export function listarHistorico() {
  return ler(CHAVES.historico, []);
}

export function salvarAtendimento({ veiculo, sintomas, codigos, causas }) {
  const lista = listarHistorico();
  const item = {
    id: novoId(),
    data: new Date().toISOString(),
    veiculo, sintomas, codigos,
    causas: causas.slice(0, 5).map(c => c.nome),
    causaConfirmada: null,
  };
  lista.unshift(item);
  gravar(CHAVES.historico, lista.slice(0, 2000));
  return item;
}

export function obterAtendimento(id) {
  return listarHistorico().find(i => i.id === id) || null;
}

export function confirmarCausa(id, nomeCausa, observacao = '') {
  const lista = listarHistorico();
  const item = lista.find(i => i.id === id);
  if (!item) return false;
  item.causaConfirmada = nomeCausa;
  item.observacao = observacao;
  item.confirmadoEm = new Date().toISOString();
  return gravar(CHAVES.historico, lista);
}

export function removerAtendimento(id) {
  return gravar(CHAVES.historico, listarHistorico().filter(i => i.id !== id));
}

// Casos já resolvidos: a "memória" da oficina usada nos próximos diagnósticos.
export function casosResolvidos() {
  return listarHistorico().filter(i => i.causaConfirmada);
}

// ---------- conhecimento cadastrado pela oficina ----------
export function listarBaseExtra() {
  return ler(CHAVES.baseExtra, []);
}

export function adicionarBaseExtra({ titulo, veiculos, prop, palavras, causa, explicacao, testes, pecas, tempo }) {
  const lista = listarBaseExtra();
  const item = {
    id: 'extra-' + novoId(),
    titulo, veiculos, prop, urgencia: 'media', sistema: 'Cadastrado pela oficina',
    palavras: palavras || titulo,
    causas: [{ nome: causa, peso: 0.8, explicacao: explicacao || 'Conhecimento cadastrado pela oficina.', testes: testes || [], pecas: pecas || [], tempo: tempo || '—' }],
    extra: true,
  };
  lista.unshift(item);
  gravar(CHAVES.baseExtra, lista);
  return item;
}

export function removerBaseExtra(id) {
  return gravar(CHAVES.baseExtra, listarBaseExtra().filter(i => i.id !== id));
}

// ---------- backup ----------
export function exportarTudo() {
  return {
    app: 'Oficina', versao: 1, exportadoEm: new Date().toISOString(),
    historico: listarHistorico(),
    baseExtra: listarBaseExtra(),
  };
}

// Junta o backup com o que já existe, sem duplicar (pelo id).
export function importarTudo(dados) {
  if (!dados || dados.app !== 'Oficina') throw new Error('Arquivo não é um backup do Oficina.');
  const juntar = (atual, novo) => {
    const ids = new Set(atual.map(i => i.id));
    return [...atual, ...(novo || []).filter(i => i && i.id && !ids.has(i.id))];
  };
  const hist = juntar(listarHistorico(), dados.historico).sort((a, b) => (b.data || '').localeCompare(a.data || ''));
  const extra = juntar(listarBaseExtra(), dados.baseExtra);
  gravar(CHAVES.historico, hist);
  gravar(CHAVES.baseExtra, extra);
  return { atendimentos: hist.length, conhecimentos: extra.length };
}

export function apagarTudo() {
  localStorage.removeItem(CHAVES.historico);
  localStorage.removeItem(CHAVES.baseExtra);
}
