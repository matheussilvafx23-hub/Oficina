import { diagnosticar } from './diagnostico.js';
import { BASE, SINTOMAS_RAPIDOS } from './base-conhecimento.js';
import { descreverDTC } from './dtc.js';
import * as memoria from './memoria.js';
import { ELM327, SimuladorELM327, suporte } from './obd.js';
import { GRUPOS, achadosPara, achadoPorId } from './achados-visuais.js';
import { icone, aplicarIcones } from './icones.js';
import { sistemaDaFigura, figuraCarro } from './figura.js';

const $ = (sel, raiz = document) => raiz.querySelector(sel);
const $$ = (sel, raiz = document) => [...raiz.querySelectorAll(sel)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

// ---------------- avisos ----------------
let timerAviso;
function aviso(msg) {
  const el = $('#aviso');
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(timerAviso);
  timerAviso = setTimeout(() => { el.hidden = true; }, 3200);
}

// Botão que pede um segundo toque para confirmar ações perigosas
function doisToques(botao, acao) {
  let armado = false, t;
  const textoOriginal = botao.innerHTML;
  botao.addEventListener('click', () => {
    if (!armado) {
      armado = true;
      botao.classList.add('confirmar');
      botao.textContent = 'Toque de novo para confirmar';
      t = setTimeout(() => { armado = false; botao.classList.remove('confirmar'); botao.innerHTML = textoOriginal; }, 3000);
      return;
    }
    clearTimeout(t);
    armado = false;
    botao.classList.remove('confirmar');
    botao.innerHTML = textoOriginal;
    acao();
  });
}

// ---------------- abas ----------------
function abrirAba(nome) {
  $$('.aba').forEach(b => b.dataset.aba === nome ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  $$('.painel').forEach(p => p.classList.toggle('ativo', p.id === 'aba-' + nome));
  if (nome === 'historico') renderHistorico();
  if (nome === 'base') renderBase();
  window.scrollTo({ top: 0 });
}
$$('.aba').forEach(b => b.addEventListener('click', () => abrirAba(b.dataset.aba)));

// ---------------- formulário de diagnóstico ----------------
const form = $('#form-diagnostico');

function lerVeiculo() {
  const f = new FormData(form);
  return {
    tipo: f.get('tipo'),
    propulsao: f.get('propulsao'),
    marca: (f.get('marca') || '').trim(),
    modelo: (f.get('modelo') || '').trim(),
    ano: (f.get('ano') || '').trim(),
    km: (f.get('km') || '').trim(),
    placa: (f.get('placa') || '').trim().toUpperCase(),
  };
}

function renderChips() {
  const { tipo, propulsao } = lerVeiculo();
  const lista = propulsao === 'eletrico' ? SINTOMAS_RAPIDOS.eletrico : SINTOMAS_RAPIDOS[tipo];
  $('#chips-sintomas').innerHTML = lista.map(s => `<button type="button" class="chip">${esc(s)}</button>`).join('');
}
$('#chips-sintomas').addEventListener('click', e => {
  const chip = e.target.closest('.chip');
  if (!chip) return;
  const ta = form.elements.sintomas;
  ta.value = ta.value.trim() ? `${ta.value.trim()}, ${chip.textContent.toLowerCase()}` : chip.textContent;
  ta.focus();
});
form.addEventListener('change', e => { if (['tipo', 'propulsao'].includes(e.target.name)) { renderChips(); renderAchados(); } });

// ---------------- fotos ----------------
let fotosPendentes = []; // [{ blob, url }]

// Reduz a foto (máx. 1280 px, JPEG) para não lotar o aparelho
async function comprimir(arquivo) {
  try {
    const img = await createImageBitmap(arquivo);
    const escala = Math.min(1, 1280 / Math.max(img.width, img.height));
    const cv = document.createElement('canvas');
    cv.width = Math.round(img.width * escala);
    cv.height = Math.round(img.height * escala);
    cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
    img.close?.();
    return await new Promise(r => cv.toBlob(r, 'image/jpeg', 0.78)) || arquivo;
  } catch { return arquivo; }
}

async function adicionarArquivos(lista) {
  const arquivos = [...lista].filter(f => f.type.startsWith('image/'));
  if (fotosPendentes.length + arquivos.length > 8) aviso('Máximo de 8 fotos por atendimento.');
  for (const f of arquivos.slice(0, 8 - fotosPendentes.length)) {
    const blob = await comprimir(f);
    fotosPendentes.push({ blob, url: URL.createObjectURL(blob) });
  }
  renderFotos();
  if (arquivos.length && !achadosSel.size) aviso('Foto adicionada. Agora marque o que aparece nela.');
}

function renderFotos() {
  $('#fotos-previa').innerHTML = fotosPendentes.map((f, i) => `
    <div class="foto"><img src="${f.url}" alt="Foto ${i + 1} do atendimento" data-ampliar="${f.url}">
      <button type="button" data-remover-foto="${i}" aria-label="Remover foto">${icone('x')}</button></div>`).join('');
}

function limparFotos() {
  fotosPendentes.forEach(f => URL.revokeObjectURL(f.url));
  fotosPendentes = [];
  renderFotos();
}

for (const id of ['#inp-camera', '#inp-galeria']) {
  $(id).addEventListener('change', async e => { await adicionarArquivos(e.target.files); e.target.value = ''; });
}
$('#fotos-previa').addEventListener('click', e => {
  const i = e.target.dataset.removerFoto;
  if (i === undefined) return;
  URL.revokeObjectURL(fotosPendentes[i].url);
  fotosPendentes.splice(Number(i), 1);
  renderFotos();
});

// Ampliar foto
document.addEventListener('click', e => {
  const url = e.target.dataset?.ampliar;
  if (!url) return;
  $('#visor img').src = url;
  $('#visor').hidden = false;
});
$('#visor').addEventListener('click', () => { $('#visor').hidden = true; });

// ---------------- o que aparece na foto ----------------
const achadosSel = new Set();
let grupoAberto = null;

function renderAchados() {
  const { tipo, propulsao } = lerVeiculo();
  const disponiveis = achadosPara(tipo, propulsao);
  for (const id of [...achadosSel]) if (!disponiveis.some(a => a.id === id)) achadosSel.delete(id);
  const grupos = GRUPOS.filter(g => disponiveis.some(a => a.grupo === g.id));
  if (grupoAberto && !grupos.some(g => g.id === grupoAberto)) grupoAberto = null;
  $('#grupos-achados').innerHTML = grupos.map(g =>
    `<button type="button" class="chip${g.id === grupoAberto ? ' grupo-ativo' : ''}" data-grupo="${g.id}" aria-expanded="${g.id === grupoAberto}">${icone(g.icone)} ${esc(g.rotulo)}</button>`).join('');
  $('#opcoes-achados').innerHTML = grupoAberto ? disponiveis.filter(a => a.grupo === grupoAberto).map(a =>
    `<button type="button" class="chip${achadosSel.has(a.id) ? ' marcado' : ''}" data-achado="${a.id}" aria-pressed="${achadosSel.has(a.id)}">${achadosSel.has(a.id) ? icone('check') : ''}${esc(a.rotulo)}</button>`).join('') : '';
  $('#achados-marcados').innerHTML = [...achadosSel].map(id => {
    const a = achadoPorId(id);
    const g = GRUPOS.find(x => x.id === a.grupo);
    return `<button type="button" class="chip marcado" data-achado="${a.id}" title="Toque para desmarcar" aria-label="Desmarcar ${esc(a.rotulo)}">${icone(g.icone)} ${esc(a.rotulo)} ${icone('x')}</button>`;
  }).join('');
}

form.addEventListener('click', e => {
  const g = e.target.closest('[data-grupo]');
  if (g) { grupoAberto = grupoAberto === g.dataset.grupo ? null : g.dataset.grupo; renderAchados(); return; }
  const a = e.target.closest('[data-achado]');
  if (a) {
    const id = a.dataset.achado;
    achadosSel.has(id) ? achadosSel.delete(id) : achadosSel.add(id);
    renderAchados();
  }
});

// Voz (Chrome no Android e no notebook)
const Reconhecimento = window.SpeechRecognition || window.webkitSpeechRecognition;
const btnVoz = $('#btn-voz');
if (!Reconhecimento) {
  btnVoz.hidden = true;
} else {
  let rec = null;
  btnVoz.addEventListener('click', () => {
    if (rec) { rec.stop(); return; }
    rec = new Reconhecimento();
    rec.lang = 'pt-BR';
    rec.interimResults = false;
    const ta = form.elements.sintomas;
    rec.onresult = ev => {
      const texto = [...ev.results].map(r => r[0].transcript).join(' ');
      ta.value = ta.value.trim() ? `${ta.value.trim()} ${texto}` : texto;
    };
    rec.onerror = ev => aviso(ev.error === 'not-allowed' ? 'Permita o microfone para falar o sintoma.' : 'Não consegui ouvir. Tente de novo.');
    rec.onend = () => { rec = null; btnVoz.classList.remove('gravando'); };
    btnVoz.classList.add('gravando');
    rec.start();
  });
}

let atendimentoAtual = null;

form.addEventListener('submit', async e => {
  e.preventDefault();
  const veiculo = lerVeiculo();
  const sintomas = form.elements.sintomas.value.trim();
  const codigos = form.elements.codigos.value.trim().toUpperCase();
  const achados = [...achadosSel];
  if (!sintomas && !codigos && !achados.length) { aviso('Descreva o sintoma, informe um código ou marque o que aparece na foto.'); return; }

  const res = diagnosticar({ veiculo, sintomas, codigos, achados });
  atendimentoAtual = null;
  if (res.causas.length) {
    atendimentoAtual = memoria.salvarAtendimento({ veiculo, sintomas, codigos, achados, causas: res.causas, nFotos: fotosPendentes.length });
    if (fotosPendentes.length) {
      try { await memoria.salvarFotos(atendimentoAtual.id, fotosPendentes.map(f => f.blob)); }
      catch { aviso('Não consegui salvar as fotos neste aparelho (armazenamento cheio?).'); }
    }
  }
  mostrarResultado(res, atendimentoAtual, fotosPendentes.map(f => f.url));
  $('#resultado').scrollIntoView({ behavior: 'smooth', block: 'start' });
});

function novoAtendimento() {
  form.reset();
  achadosSel.clear();
  grupoAberto = null;
  limparFotos();
  atendimentoAtual = null;
  $('#resultado').innerHTML = '';
  renderChips();
  renderAchados();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ---------------- resultado ----------------
const TEXTO_URGENCIA = {
  alta: ['alta', 'Urgência alta: não liberar o veículo para rodar antes de verificar'],
  media: ['media', 'Urgência média: resolver logo'],
  baixa: ['baixa', 'Urgência baixa'],
};
const TEXTO_CONFIANCA = { boa: 'Correspondência boa', razoavel: 'Correspondência razoável', baixa: 'Correspondência fraca: detalhe mais o sintoma' };

function mostrarResultado(res, atendimento, fotos = []) {
  const el = $('#resultado');
  if (!res.causas.length) {
    el.innerHTML = `<div class="cartao vazio">${icone('search')}
      <h2 class="secao-titulo" style="margin-top:8px">Nada encontrado na base</h2>
      <p class="ajuda">Descreva com mais detalhes: <strong>quando</strong> acontece (frio, quente, em curva, ao frear),
      <strong>que tipo</strong> de barulho ou luz aparece e há quanto tempo começou. Resolveu o caso? Cadastre na aba
      <strong>Base</strong> para o app aprender.</p></div>`;
    return;
  }
  const [classeUrg, textoUrg] = TEXTO_URGENCIA[res.urgencia] || TEXTO_URGENCIA.baixa;
  const iconeUrg = { alta: 'triangle-alert', media: 'wrench', baixa: 'check' }[classeUrg];
  const confirmada = atendimento?.causaConfirmada;

  let html = `<div class="cartao resumo">
    <p class="meta" style="margin:0">Quadro provável</p>
    <h2>${res.quadros.map(esc).join(' · ')}</h2>
    <div class="faixa ${classeUrg}">${icone(iconeUrg)}<span>${esc(textoUrg)}</span></div>
    <div class="etiquetas"><span class="etiqueta">${esc(TEXTO_CONFIANCA[res.confianca] || '')}</span>
      ${res.achados.map(a => `<span class="etiqueta">${icone('camera')} ${esc(a)}</span>`).join('')}</div>
    ${fotos.length ? `<div class="fotos">${fotos.map((u, i) =>
      `<div class="foto"><img src="${u}" alt="Foto ${i + 1} do atendimento" data-ampliar="${u}"></div>`).join('')}</div>` : ''}
    ${res.codigos.length ? `<ul class="lista-codigos">${res.codigos.map(c => `<li><strong>${esc(c.codigo)}</strong>${esc(c.descricao)}</li>`).join('')}</ul>` : ''}
  </div>`;

  const sistema = res.tipo === 'carro' ? sistemaDaFigura(res.causas[0]?.sistema, res.causas[0]?.nome, res.quadros[0]) : null;
  if (sistema) {
    html += `<figure class="cartao veiculo" id="figura-veiculo" data-ativo="${sistema}">
      <figcaption class="veiculo-topo"><span class="meta" style="margin:0">Onde olhar primeiro</span>
        <strong id="figura-rotulo"></strong></figcaption>
      <div class="veiculo-palco iso" data-theme="light"></div>
      <p class="ajuda" style="margin-bottom:0">Toque numa parte para ver o nome do sistema.</p>
    </figure>`;
  }

  if (res.avisoAltaTensao) {
    html += `<div class="cartao alerta"><p>${icone('zap')}<span><strong>Elétrico/híbrido:</strong> cabos laranja e componentes de alta tensão só
      podem ser manuseados por profissional treinado (NR-10), com EPI e o sistema desenergizado.</span></p></div>`;
  }

  html += `<h2 class="secao-titulo">Causas prováveis</h2>`;
  html += res.causas.map((c, i) => `
    <article class="cartao causa${i === 0 ? ' principal' : ''}">
      <span class="pos" aria-hidden="true">${i + 1}</span>
      <h3>${esc(c.nome)}</h3>
      ${c.visual || c.confirmacoes ? `<div class="selos">
        ${c.visual ? `<span class="selo visual">${icone('camera')} Visto na foto</span>` : ''}
        ${c.confirmacoes ? `<span class="selo confirmado">${icone('check')} Confirmada ${c.confirmacoes}× na oficina</span>` : ''}</div>` : ''}
      <div class="prob"><div class="barra" role="img" aria-label="Probabilidade relativa ${c.percentual}%"><span style="width:${c.percentual}%"></span></div><strong>${c.percentual}%</strong></div>
      <p>${esc(c.explicacao)}</p>
      ${c.testes?.length ? `<h4>Como confirmar</h4><ul>${c.testes.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
      ${c.pecas?.length ? `<h4>Peças e serviço</h4><ul>${c.pecas.map(p => `<li>${esc(p)}</li>`).join('')}</ul>` : ''}
      <p class="meta">Tempo médio: <strong>${esc(c.tempo || '—')}</strong> · ${esc(c.sistema || '')}</p>
      ${atendimento ? (confirmada
        ? (confirmada === c.nome ? `<p class="confirmada">${icone('check')} Causa confirmada neste atendimento</p>` : '')
        : `<button class="btn-mini btn-confirmar" data-causa="${esc(c.nome)}">${icone('check')} Foi essa a causa</button>`) : ''}
    </article>`).join('');

  if (atendimento && !confirmada) {
    html += `<div class="cartao">
      <h3 class="titulo-cartao">Foi outra causa?</h3>
      <p class="ajuda">Registre o que realmente era. O app aprende e usa isso nos próximos atendimentos parecidos.</p>
      <div class="outra-causa"><input id="inp-outra-causa" aria-label="Causa real" placeholder="Ex.: chicote do sensor de rotação rompido">
        <button class="btn" id="btn-outra-causa">Salvar</button></div>
    </div>`;
  } else if (confirmada && !res.causas.some(c => c.nome === confirmada)) {
    html += `<div class="cartao memoria"><p class="confirmada" style="margin:0">${icone('check')} Causa confirmada: ${esc(confirmada)}</p></div>`;
  }

  if (res.casosParecidos.length) {
    html += `<div class="cartao memoria"><h3 class="titulo-cartao">Casos parecidos já resolvidos aqui</h3><ul>
      ${res.casosParecidos.map(c => `<li><strong>${esc([c.veiculo?.marca, c.veiculo?.modelo, c.veiculo?.ano].filter(Boolean).join(' ') || 'Veículo')}</strong>
        (${esc(new Date(c.data).toLocaleDateString('pt-BR'))}): ${esc(c.causaConfirmada)}</li>`).join('')}
    </ul></div>`;
  }

  html += `<button type="button" class="btn secundario btn-novo" id="btn-novo">${icone('plus')} Novo atendimento</button>`;
  html += '<p class="fonte">Diagnóstico gerado offline pela base de conhecimento e pela memória da oficina. Confirme com os testes antes de trocar peças.</p>';
  el.innerHTML = html;
  if (sistema) montarFigura(sistema);
}

async function montarFigura(sistema) {
  const fig = $('#figura-veiculo');
  if (!fig) return;
  try {
    const { FIGURA_CARRO, NOMES_SISTEMAS } = await figuraCarro();
    if (!fig.isConnected) return;
    const palco = fig.querySelector('.veiculo-palco');
    palco.innerHTML = FIGURA_CARRO;
    const rotulo = $('#figura-rotulo');
    const marcar = id => {
      palco.querySelectorAll('[data-sistema]').forEach(g => g.classList.toggle('aceso', g.dataset.sistema === id));
      rotulo.textContent = NOMES_SISTEMAS[id] || '';
    };
    marcar(sistema);
    palco.addEventListener('click', e => {
      const g = e.target.closest('[data-sistema]');
      marcar(g ? g.dataset.sistema : sistema);
    });
  } catch { fig.remove(); }
}

$('#resultado').addEventListener('click', e => {
  if (e.target.closest('#btn-novo')) { novoAtendimento(); return; }
  if (!atendimentoAtual) return;
  const btn = e.target.closest('.btn-confirmar');
  if (btn) {
    memoria.confirmarCausa(atendimentoAtual.id, btn.dataset.causa);
    atendimentoAtual = memoria.obterAtendimento(atendimentoAtual.id);
    aviso('Causa confirmada. O app vai usar isso nos próximos diagnósticos.');
    reabrir(atendimentoAtual);
    return;
  }
  if (e.target.closest('#btn-outra-causa')) {
    const valor = $('#inp-outra-causa').value.trim();
    if (!valor) { aviso('Escreva qual foi a causa.'); return; }
    memoria.confirmarCausa(atendimentoAtual.id, valor);
    atendimentoAtual = memoria.obterAtendimento(atendimentoAtual.id);
    aviso('Causa registrada na memória da oficina.');
    reabrir(atendimentoAtual);
  }
});

// Reabre um atendimento salvo (histórico)
async function reabrir(item) {
  atendimentoAtual = item;
  achadosSel.clear();
  (item.achados || []).forEach(id => achadosSel.add(id));
  limparFotos();
  if (item.nFotos) {
    const blobs = await memoria.lerFotos(item.id).catch(() => []);
    fotosPendentes = blobs.map(blob => ({ blob, url: URL.createObjectURL(blob) }));
    renderFotos();
  }
  const v = item.veiculo || {};
  form.elements.tipo.value = v.tipo || 'carro';
  form.elements.propulsao.value = v.propulsao || 'flex';
  for (const k of ['marca', 'modelo', 'ano', 'km', 'placa']) form.elements[k].value = v[k] || '';
  form.elements.sintomas.value = item.sintomas || '';
  form.elements.codigos.value = item.codigos || '';
  renderChips();
  renderAchados();
  const res = diagnosticar({ veiculo: v, sintomas: item.sintomas, codigos: item.codigos, achados: item.achados || [] });
  mostrarResultado(res, item, fotosPendentes.map(f => f.url));
}

// ---------------- histórico ----------------
function renderHistorico() {
  const termo = $('#busca-placa').value.trim().toLowerCase();
  const lista = memoria.listarHistorico().filter(i => !termo ||
    [i.veiculo?.placa, i.veiculo?.marca, i.veiculo?.modelo, i.sintomas, i.causaConfirmada].join(' ').toLowerCase().includes(termo));
  $('#lista-historico').innerHTML = lista.length ? lista.slice(0, 200).map(i => `
    <li data-id="${esc(i.id)}">
      <div class="linha1">${icone(i.veiculo?.tipo === 'moto' ? 'motorbike' : 'car')}
        ${i.veiculo?.placa ? `<span class="placa">${esc(i.veiculo.placa)}</span>` : ''}
        <strong>${esc([i.veiculo?.marca, i.veiculo?.modelo, i.veiculo?.ano].filter(Boolean).join(' ') || (i.veiculo?.tipo === 'moto' ? 'Moto' : 'Carro'))}</strong>
        <span class="data">${esc(new Date(i.data).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }))}</span></div>
      <p>${esc(i.sintomas || i.codigos || (i.achados || []).map(id => achadoPorId(id)?.rotulo).filter(Boolean).join(', '))}${i.nFotos ? ` · ${icone('camera')} ${i.nFotos}` : ''}</p>
      <p>${i.causaConfirmada ? `<span class="confirmada" style="margin:0">${icone('check')} ${esc(i.causaConfirmada)}</span>` : `Mais provável: ${esc(i.causas?.[0] || '—')}`}</p>
    </li>`).join('') : `<div class="vazio">${icone('clipboard-list')}<p class="ajuda">${termo ? 'Nada encontrado para essa busca.' : 'Nenhum atendimento ainda. Os diagnósticos feitos aparecem aqui.'}</p></div>`;
}
$('#busca-placa').addEventListener('input', renderHistorico);
$('#lista-historico').addEventListener('click', e => {
  const li = e.target.closest('li[data-id]');
  if (!li) return;
  const item = memoria.obterAtendimento(li.dataset.id);
  if (!item) return;
  abrirAba('diagnostico');
  reabrir(item);
});

// ---------------- base / memória ----------------
function renderBase() {
  const hist = memoria.listarHistorico();
  const extra = memoria.listarBaseExtra();
  $('#n-quadros').textContent = BASE.length + extra.length;
  $('#n-atendimentos').textContent = hist.length;
  $('#n-confirmados').textContent = hist.filter(i => i.causaConfirmada).length;
  $('#lista-extra').innerHTML = extra.length ? extra.map(x => `
    <li data-id="${esc(x.id)}">
      <div class="linha1">${icone(x.veiculos.includes('moto') ? 'motorbike' : 'car')}<strong>${esc(x.titulo)}</strong></div>
      <p>Causa: ${esc(x.causas[0]?.nome)}</p>
      <button class="btn-mini" data-remover="${esc(x.id)}" style="margin-top:8px">${icone('trash-2')} Remover</button>
    </li>`).join('') : '<p class="ajuda">Nenhum caso cadastrado ainda. Use o formulário acima para ensinar o primeiro.</p>';
}

$('#form-conhecimento').addEventListener('submit', e => {
  e.preventDefault();
  const f = new FormData(e.target);
  memoria.adicionarBaseExtra({
    titulo: f.get('titulo').trim(),
    veiculos: [f.get('tipo')],
    prop: f.get('prop'),
    palavras: `${f.get('titulo')} ${f.get('palavras') || ''}`.trim(),
    causa: f.get('causa').trim(),
    explicacao: (f.get('explicacao') || '').trim(),
  });
  e.target.reset();
  aviso('Caso salvo na base da oficina.');
  renderBase();
});

$('#lista-extra').addEventListener('click', e => {
  const id = e.target.closest('[data-remover]')?.dataset.remover;
  if (!id) return;
  memoria.removerBaseExtra(id);
  renderBase();
});

$('#btn-exportar').addEventListener('click', async () => {
  const dados = JSON.stringify(await memoria.exportarTudo());
  const url = URL.createObjectURL(new Blob([dados], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `oficina-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

$('#inp-importar').addEventListener('change', async e => {
  const arq = e.target.files[0];
  if (!arq) return;
  try {
    const r = await memoria.importarTudo(JSON.parse(await arq.text()));
    aviso(`Backup importado: ${r.atendimentos} atendimentos, ${r.conhecimentos} casos cadastrados e ${r.fotos} fotos.`);
    renderBase();
  } catch (err) {
    aviso(err.message || 'Não consegui ler este arquivo.');
  }
  e.target.value = '';
});

doisToques($('#btn-apagar-tudo'), async () => {
  await memoria.apagarTudo();
  novoAtendimento();
  aviso('Todos os dados deste aparelho foram apagados.');
  renderBase();
});

// ---------------- OBD-II ----------------
let obd = null;
let codigosLidos = [];
let loopVivo = null;

function statusOBD(texto, classe = '') {
  const el = $('#obd-status');
  el.textContent = texto;
  el.className = 'obd-status ' + classe;
}

async function conectarOBD(meio) {
  if (meio === 'usb' && !suporte.serial) { aviso('USB não suportado aqui. Use Chrome ou Edge no notebook.'); return; }
  if (meio === 'bluetooth' && !suporte.bluetooth) { aviso('Bluetooth não suportado aqui. Use Chrome no Android ou no notebook.'); return; }
  await desconectarOBD();
  statusOBD('Conectando…');
  try {
    obd = meio === 'simulador' ? await SimuladorELM327.conectar()
      : await ELM327.conectar(meio === 'usb' ? 'serial' : 'bluetooth');
    statusOBD(`Conectado: ${obd.nome}`, 'ok');
    $('#obd-painel').hidden = false;
  } catch (err) {
    obd = null;
    statusOBD(err.name === 'NotFoundError' ? 'Nenhum adaptador escolhido' : `Falha: ${err.message}`, 'erro');
  }
}

async function desconectarOBD() {
  pararVivo();
  if (obd) { try { await obd.desconectar(); } catch {} }
  obd = null;
}

$('#btn-obd-usb').addEventListener('click', () => conectarOBD('usb'));
$('#btn-obd-ble').addEventListener('click', () => conectarOBD('bluetooth'));
$('#btn-obd-simular').addEventListener('click', () => conectarOBD('simulador'));

$('#btn-obd-ler').addEventListener('click', async () => {
  if (!obd) return;
  const btn = $('#btn-obd-ler');
  btn.disabled = true;
  try {
    codigosLidos = await obd.lerCodigos();
    $('#obd-codigos').innerHTML = codigosLidos.length
      ? codigosLidos.map(c => `<li><strong>${esc(c)}</strong>${esc(descreverDTC(c))}</li>`).join('')
      : '<li>Nenhum código de falha registrado.</li>';
    $('#btn-obd-usar').hidden = !codigosLidos.length;
  } catch (err) {
    aviso(`Não consegui ler: ${err.message}`);
  }
  btn.disabled = false;
});

doisToques($('#btn-obd-apagar'), async () => {
  if (!obd) return;
  try {
    await obd.apagarCodigos();
    codigosLidos = [];
    $('#obd-codigos').innerHTML = '<li>Códigos apagados.</li>';
    $('#btn-obd-usar').hidden = true;
    aviso('Códigos apagados. Rode com o veículo e leia de novo para ver se voltam.');
  } catch (err) { aviso(`Não consegui apagar: ${err.message}`); }
});

$('#btn-obd-usar').addEventListener('click', () => {
  const campo = form.elements.codigos;
  const atuais = campo.value.toUpperCase().split(/[\s,;]+/).filter(Boolean);
  campo.value = [...new Set([...atuais, ...codigosLidos])].join(', ');
  abrirAba('diagnostico');
  aviso('Códigos adicionados. Descreva o sintoma e toque em Diagnosticar.');
});

function pararVivo() {
  clearTimeout(loopVivo);
  loopVivo = null;
  $('#btn-obd-vivo').textContent = 'Iniciar leitura ao vivo';
}

$('#btn-obd-vivo').addEventListener('click', () => {
  if (loopVivo) { pararVivo(); return; }
  if (!obd) return;
  $('#btn-obd-vivo').textContent = 'Parar leitura ao vivo';
  const passo = async () => {
    if (!obd) return pararVivo();
    try {
      const d = await obd.dadosAoVivo();
      $('#m-rpm').textContent = d.rpm ?? '—';
      $('#m-temp').textContent = d.temp ?? '—';
      $('#m-vel').textContent = d.vel ?? '—';
      $('#m-volt').textContent = d.volt != null ? d.volt.toFixed(1) : '—';
    } catch { /* ignora uma leitura perdida */ }
    if (loopVivo) loopVivo = setTimeout(passo, 1000);
  };
  loopVivo = setTimeout(passo, 0);
});

// ---------------- início ----------------
aplicarIcones();
renderChips();
renderAchados();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
