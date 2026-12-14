import { diagnosticar } from './diagnostico.js';
import { BASE, SINTOMAS_RAPIDOS } from './base-conhecimento.js';
import { descreverDTC } from './dtc.js';
import * as memoria from './memoria.js';
import { ELM327, SimuladorELM327, suporte } from './obd.js';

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
  const textoOriginal = botao.textContent;
  botao.addEventListener('click', () => {
    if (!armado) {
      armado = true;
      botao.classList.add('confirmar');
      botao.textContent = 'Toque de novo para confirmar';
      t = setTimeout(() => { armado = false; botao.classList.remove('confirmar'); botao.textContent = textoOriginal; }, 3000);
      return;
    }
    clearTimeout(t);
    armado = false;
    botao.classList.remove('confirmar');
    botao.textContent = textoOriginal;
    acao();
  });
}

// ---------------- abas ----------------
function abrirAba(nome) {
  $$('.aba').forEach(b => b.classList.toggle('ativa', b.dataset.aba === nome));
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
form.addEventListener('change', e => { if (['tipo', 'propulsao'].includes(e.target.name)) renderChips(); });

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

form.addEventListener('submit', e => {
  e.preventDefault();
  const veiculo = lerVeiculo();
  const sintomas = form.elements.sintomas.value.trim();
  const codigos = form.elements.codigos.value.trim().toUpperCase();
  if (!sintomas && !codigos) { aviso('Descreva o sintoma ou informe um código de falha.'); return; }

  const res = diagnosticar({ veiculo, sintomas, codigos });
  atendimentoAtual = res.causas.length ? memoria.salvarAtendimento({ veiculo, sintomas, codigos, causas: res.causas }) : null;
  mostrarResultado(res, atendimentoAtual);
  $('#resultado').scrollIntoView({ behavior: 'smooth', block: 'start' });
});

// ---------------- resultado ----------------
const TEXTO_URGENCIA = {
  alta: ['alta', 'Urgência alta: não liberar o veículo para rodar antes de verificar'],
  media: ['media', 'Urgência média: resolver logo'],
  baixa: ['baixa', 'Urgência baixa'],
};
const TEXTO_CONFIANCA = { boa: 'Correspondência boa', razoavel: 'Correspondência razoável', baixa: 'Correspondência fraca: detalhe mais o sintoma' };

function mostrarResultado(res, atendimento) {
  const el = $('#resultado');
  if (!res.causas.length) {
    el.innerHTML = `<div class="cartao resumo"><h2>Nada encontrado na base</h2>
      <p>Tente descrever com mais detalhes: <strong>quando</strong> acontece (frio, quente, em curva, ao frear),
      <strong>que tipo</strong> de barulho ou luz aparece, e há quanto tempo começou. Se resolverem esse caso,
      cadastrem na aba <strong>Base</strong> para o app aprender.</p></div>`;
    return;
  }
  const [classeUrg, textoUrg] = TEXTO_URGENCIA[res.urgencia] || TEXTO_URGENCIA.baixa;
  const confirmada = atendimento?.causaConfirmada;

  let html = `<div class="cartao resumo">
    <h2>Quadro provável</h2>
    <p>${res.quadros.map(esc).join(' · ')}</p>
    <div class="etiquetas">
      <span class="etiqueta ${classeUrg}">${esc(textoUrg)}</span>
      <span class="etiqueta">${esc(TEXTO_CONFIANCA[res.confianca] || '')}</span>
    </div>
    ${res.codigos.length ? `<h4 style="margin:12px 0 4px;font-size:.78rem;color:var(--suave);text-transform:uppercase">Códigos informados</h4>
      <ul class="lista-codigos">${res.codigos.map(c => `<li><strong>${esc(c.codigo)}</strong>${esc(c.descricao)}</li>`).join('')}</ul>` : ''}
  </div>`;

  if (res.avisoAltaTensao) {
    html += `<div class="cartao alerta"><p>⚡ <strong>Veículo elétrico/híbrido:</strong> cabos laranja e componentes de alta tensão só
      podem ser manuseados por profissional treinado (NR-10), com EPI e o sistema desenergizado.</p></div>`;
  }

  html += res.causas.map((c, i) => `
    <article class="cartao causa">
      <span class="pos">${i + 1}</span>
      <h3>${esc(c.nome)}${c.confirmacoes ? `<span class="selo">✔ confirmada ${c.confirmacoes}× na oficina</span>` : ''}</h3>
      <div class="barra" title="${c.percentual}%"><span style="width:${c.percentual}%"></span></div>
      <p>${esc(c.explicacao)}</p>
      ${c.testes?.length ? `<h4>Como confirmar</h4><ul>${c.testes.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
      ${c.pecas?.length ? `<h4>Peças / serviço</h4><ul>${c.pecas.map(p => `<li>${esc(p)}</li>`).join('')}</ul>` : ''}
      <p class="meta">Probabilidade relativa: <strong>${c.percentual}%</strong> · Tempo médio: ${esc(c.tempo || '—')} · ${esc(c.sistema || '')}</p>
      ${atendimento ? (confirmada
        ? (confirmada === c.nome ? '<p class="confirmada">✔ Causa confirmada neste atendimento</p>' : '')
        : `<button class="btn-mini btn-confirmar" data-causa="${esc(c.nome)}">✔ Foi essa a causa</button>`) : ''}
    </article>`).join('');

  if (atendimento && !confirmada) {
    html += `<div class="cartao">
      <h2>Foi outra causa?</h2>
      <p class="ajuda">Registre o que realmente era. O app aprende e usa isso nos próximos atendimentos parecidos.</p>
      <div class="outra-causa"><input id="inp-outra-causa" placeholder="Ex.: chicote do sensor de rotação rompido">
        <button class="btn" id="btn-outra-causa">Salvar</button></div>
    </div>`;
  } else if (confirmada && !res.causas.some(c => c.nome === confirmada)) {
    html += `<div class="cartao memoria"><p class="confirmada">✔ Causa confirmada: ${esc(confirmada)}</p></div>`;
  }

  if (res.casosParecidos.length) {
    html += `<div class="cartao memoria"><h2>Casos parecidos já resolvidos aqui</h2><ul>
      ${res.casosParecidos.map(c => `<li><strong>${esc([c.veiculo?.marca, c.veiculo?.modelo, c.veiculo?.ano].filter(Boolean).join(' ') || 'Veículo')}</strong>
        (${esc(new Date(c.data).toLocaleDateString('pt-BR'))}): ${esc(c.causaConfirmada)}</li>`).join('')}
    </ul></div>`;
  }

  html += '<p class="fonte">Diagnóstico gerado offline pela base de conhecimento e pela memória da oficina. Sempre confirme com os testes antes de trocar peças.</p>';
  el.innerHTML = html;
}

$('#resultado').addEventListener('click', e => {
  if (!atendimentoAtual) return;
  const btn = e.target.closest('.btn-confirmar');
  if (btn) {
    memoria.confirmarCausa(atendimentoAtual.id, btn.dataset.causa);
    atendimentoAtual = memoria.obterAtendimento(atendimentoAtual.id);
    aviso('Causa confirmada. O app vai usar isso nos próximos diagnósticos.');
    reabrir(atendimentoAtual);
    return;
  }
  if (e.target.id === 'btn-outra-causa') {
    const valor = $('#inp-outra-causa').value.trim();
    if (!valor) { aviso('Escreva qual foi a causa.'); return; }
    memoria.confirmarCausa(atendimentoAtual.id, valor);
    atendimentoAtual = memoria.obterAtendimento(atendimentoAtual.id);
    aviso('Causa registrada na memória da oficina.');
    reabrir(atendimentoAtual);
  }
});

// Reabre um atendimento salvo (histórico)
function reabrir(item) {
  atendimentoAtual = item;
  const v = item.veiculo || {};
  form.elements.tipo.value = v.tipo || 'carro';
  form.elements.propulsao.value = v.propulsao || 'flex';
  for (const k of ['marca', 'modelo', 'ano', 'km', 'placa']) form.elements[k].value = v[k] || '';
  form.elements.sintomas.value = item.sintomas || '';
  form.elements.codigos.value = item.codigos || '';
  renderChips();
  const res = diagnosticar({ veiculo: v, sintomas: item.sintomas, codigos: item.codigos });
  mostrarResultado(res, item);
}

// ---------------- histórico ----------------
function renderHistorico() {
  const termo = $('#busca-placa').value.trim().toLowerCase();
  const lista = memoria.listarHistorico().filter(i => !termo ||
    [i.veiculo?.placa, i.veiculo?.marca, i.veiculo?.modelo, i.sintomas, i.causaConfirmada].join(' ').toLowerCase().includes(termo));
  $('#lista-historico').innerHTML = lista.length ? lista.slice(0, 200).map(i => `
    <li data-id="${esc(i.id)}">
      <span class="data">${esc(new Date(i.data).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }))}</span>
      ${i.veiculo?.placa ? `<span class="placa">${esc(i.veiculo.placa)}</span> ` : ''}
      <strong>${esc([i.veiculo?.tipo === 'moto' ? '🏍️' : '🚗', i.veiculo?.marca, i.veiculo?.modelo, i.veiculo?.ano].filter(Boolean).join(' '))}</strong>
      <p>${esc(i.sintomas || i.codigos)}</p>
      <p>${i.causaConfirmada ? `<span class="confirmada">✔ ${esc(i.causaConfirmada)}</span>` : `Mais provável: ${esc(i.causas?.[0] || '—')}`}</p>
    </li>`).join('') : '<p class="ajuda">Nenhum atendimento ainda.</p>';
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
      <strong>${x.veiculos.includes('moto') ? '🏍️' : '🚗'} ${esc(x.titulo)}</strong>
      <p>Causa: ${esc(x.causas[0]?.nome)}</p>
      <button class="btn-mini" data-remover="${esc(x.id)}">Remover</button>
    </li>`).join('') : '<p class="ajuda">Nenhum caso cadastrado ainda.</p>';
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
  const id = e.target.dataset?.remover;
  if (!id) return;
  memoria.removerBaseExtra(id);
  renderBase();
});

$('#btn-exportar').addEventListener('click', () => {
  const dados = JSON.stringify(memoria.exportarTudo(), null, 2);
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
    const r = memoria.importarTudo(JSON.parse(await arq.text()));
    aviso(`Backup importado: ${r.atendimentos} atendimentos e ${r.conhecimentos} casos cadastrados.`);
    renderBase();
  } catch (err) {
    aviso(err.message || 'Não consegui ler este arquivo.');
  }
  e.target.value = '';
});

doisToques($('#btn-apagar-tudo'), () => {
  memoria.apagarTudo();
  atendimentoAtual = null;
  $('#resultado').innerHTML = '';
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
renderChips();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
