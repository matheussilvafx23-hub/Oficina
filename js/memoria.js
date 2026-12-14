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

export function salvarAtendimento({ veiculo, sintomas, codigos, causas, achados = [], nFotos = 0 }) {
  const lista = listarHistorico();
  const item = {
    id: novoId(),
    data: new Date().toISOString(),
    veiculo, sintomas, codigos, achados, nFotos,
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
  removerFotos(id);
  return gravar(CHAVES.historico, listarHistorico().filter(i => i.id !== id));
}

// ---------- fotos (IndexedDB: aguenta imagens melhor que o localStorage) ----------
let conexaoDB = null;
function abrirDB() {
  if (conexaoDB) return conexaoDB;
  conexaoDB = new Promise((resolve, reject) => {
    const req = indexedDB.open('oficina', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('fotos');
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => { conexaoDB = null; reject(req.error); };
  });
  return conexaoDB;
}

async function operacao(modo, fn) {
  const db = await abrirDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('fotos', modo);
    const req = fn(tx.objectStore('fotos'));
    tx.oncomplete = () => resolve(req?.result);
    tx.onerror = () => reject(tx.error);
  });
}

export const salvarFotos = (id, blobs) => operacao('readwrite', st => st.put(blobs, id));
export const lerFotos = async id => (await operacao('readonly', st => st.get(id))) || [];
export const removerFotos = id => operacao('readwrite', st => st.delete(id)).catch(() => {});

async function todasFotos() {
  const db = await abrirDB();
  return new Promise((resolve, reject) => {
    const saida = {};
    const tx = db.transaction('fotos', 'readonly');
    tx.objectStore('fotos').openCursor().onsuccess = ev => {
      const cur = ev.target.result;
      if (!cur) return;
      saida[cur.key] = cur.value;
      cur.continue();
    };
    tx.oncomplete = () => resolve(saida);
    tx.onerror = () => reject(tx.error);
  });
}

const blobParaDataURL = blob => new Promise((resolve, reject) => {
  const r = new FileReader();
  r.onload = () => resolve(r.result);
  r.onerror = () => reject(r.error);
  r.readAsDataURL(blob);
});
const dataURLParaBlob = url => fetch(url).then(r => r.blob());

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
export async function exportarTudo({ comFotos = true } = {}) {
  const dados = {
    app: 'Oficina', versao: 2, exportadoEm: new Date().toISOString(),
    historico: listarHistorico(),
    baseExtra: listarBaseExtra(),
    fotos: {},
  };
  if (comFotos) {
    const fotos = await todasFotos().catch(() => ({}));
    for (const [id, blobs] of Object.entries(fotos)) {
      dados.fotos[id] = await Promise.all(blobs.map(blobParaDataURL));
    }
  }
  return dados;
}

// Junta o backup com o que já existe, sem duplicar (pelo id).
export async function importarTudo(dados) {
  if (!dados || dados.app !== 'Oficina') throw new Error('Arquivo não é um backup do Oficina.');
  const juntar = (atual, novo) => {
    const ids = new Set(atual.map(i => i.id));
    return [...atual, ...(novo || []).filter(i => i && i.id && !ids.has(i.id))];
  };
  const hist = juntar(listarHistorico(), dados.historico).sort((a, b) => (b.data || '').localeCompare(a.data || ''));
  const extra = juntar(listarBaseExtra(), dados.baseExtra);
  gravar(CHAVES.historico, hist);
  gravar(CHAVES.baseExtra, extra);
  let nFotos = 0;
  for (const [id, urls] of Object.entries(dados.fotos || {})) {
    if ((await lerFotos(id)).length) continue;
    await salvarFotos(id, await Promise.all(urls.map(dataURLParaBlob)));
    nFotos += urls.length;
  }
  return { atendimentos: hist.length, conhecimentos: extra.length, fotos: nFotos };
}

export async function apagarTudo() {
  localStorage.removeItem(CHAVES.historico);
  localStorage.removeItem(CHAVES.baseExtra);
  await operacao('readwrite', st => st.clear()).catch(() => {});
}
