// Diagnóstico offline: combina a base de conhecimento, os códigos de falha e
// a memória de casos já resolvidos na oficina para ranquear as causas prováveis.

import { BASE } from './base-conhecimento.js';
import { IndiceBM25, semAcento } from './busca.js';
import { descreverDTC, extrairCodigos } from './dtc.js';
import { casosResolvidos, listarBaseExtra } from './memoria.js';
import { achadoPorId } from './achados-visuais.js';

const ORDEM_URGENCIA = { baixa: 0, media: 1, alta: 2 };

function propCompativel(entrada, propulsao) {
  const p = entrada.prop || 'todos';
  if (p === 'todos') return true;
  if (propulsao === 'hibrido') return true;
  if (p === 'eletrico') return propulsao === 'eletrico';
  return propulsao !== 'eletrico'; // combustao
}

function dtcCasa(entrada, codigos) {
  if (!entrada.dtc || !codigos.length) return [];
  return codigos.filter(cod => entrada.dtc.some(pref => cod.startsWith(pref)));
}

const chaveCausa = nome => semAcento(nome).replace(/[^a-z0-9]+/g, ' ').trim();

export function diagnosticar({ veiculo, sintomas, codigos: codigosTexto, achados: idsAchados = [] }) {
  const tipo = veiculo.tipo || 'carro';
  const propulsao = veiculo.propulsao || 'flex';
  const codigos = extrairCodigos(codigosTexto);
  const codigosDescritos = codigos.map(c => ({ codigo: c, descricao: descreverDTC(c) }));
  const visuais = idsAchados.map(achadoPorId).filter(Boolean);

  // 1) Entradas que valem para este veículo
  const entradas = [...listarBaseExtra(), ...BASE]
    .filter(e => e.veiculos.includes(tipo) && propCompativel(e, propulsao));
  const porId = new Map(entradas.map(e => [e.id, e]));

  // 2) Busca por sintomas (o texto dos códigos também entra na busca)
  const consulta = [sintomas, ...codigosDescritos.map(c => c.descricao), ...visuais.map(a => a.busca || '')].join(' ');
  const indice = new IndiceBM25(entradas.map(e => ({
    id: e.id,
    texto: `${e.titulo} ${e.titulo} ${e.palavras} ${e.sistema}`,
  })));
  const achados = new Map();
  for (const r of indice.buscar(consulta, 12)) achados.set(r.id, { score: r.score, cobertura: r.cobertura, dtc: [] });

  // 3) Códigos de falha reforçam as entradas ligadas a eles
  const maxBusca = Math.max(1, ...[...achados.values()].map(a => a.score));
  for (const e of entradas) {
    const casados = dtcCasa(e, codigos);
    if (!casados.length) continue;
    const a = achados.get(e.id) || { score: 0, cobertura: 0, dtc: [] };
    a.score += maxBusca * 0.8 * casados.length;
    a.dtc = casados;
    achados.set(e.id, a);
  }

  const ranking = [...achados.entries()]
    .map(([id, a]) => ({ entrada: porId.get(id), ...a }))
    .sort((x, y) => y.score - x.score);
  const topo = ranking[0]?.score || 0;
  const relevantes = ranking.filter(r => r.score >= topo * 0.4).slice(0, 3);

  // 4) Junta as causas das entradas relevantes
  const causas = new Map();
  relevantes.forEach((r, i) => {
    const rel = r.score / topo;
    for (const c of r.entrada.causas) {
      const k = chaveCausa(c.nome);
      const atual = causas.get(k);
      const pontos = rel * c.peso * (i === 0 ? 1 : 0.85);
      if (atual) atual.pontos += pontos * 0.5;
      else causas.set(k, { ...c, pontos, quadro: r.entrada.titulo, sistema: r.entrada.sistema, confirmacoes: 0 });
    }
  });

  // 4b) Achados visuais (foto / inspeção) reforçam ou trazem causas
  const baseVisual = Math.max(0.5, ...[...causas.values()].map(c => c.pontos));
  for (const a of visuais) {
    for (const c of a.causas || []) {
      const k = chaveCausa(c.nome);
      const atual = causas.get(k);
      if (atual) { atual.pontos += baseVisual * 1.0 * c.peso; atual.visual = a.rotulo; }
      else causas.set(k, { ...c, pontos: baseVisual * 1.3 * c.peso, quadro: 'Achado visual', sistema: 'Inspeção / foto', confirmacoes: 0, visual: a.rotulo });
    }
  }

  // 5) Memória da oficina: casos parecidos já resolvidos
  const casos = casosResolvidos().filter(c => (c.veiculo?.tipo || 'carro') === tipo);
  let casosParecidos = [];
  if (casos.length) {
    const idxCasos = new IndiceBM25(casos.map(c => ({
      id: c.id,
      texto: `${c.sintomas} ${c.sintomas} ${c.veiculo?.marca || ''} ${c.veiculo?.modelo || ''} ${(c.codigos || '')}`,
    })));
    const marca = semAcento(veiculo.marca || ''), modelo = semAcento(veiculo.modelo || '');
    const achadosCasos = idxCasos.buscar(consulta, 8);
    const topoCasos = achadosCasos[0]?.score || 0;
    casosParecidos = achadosCasos
      .filter(r => r.score >= topoCasos * 0.5 && r.cobertura >= 0.3)
      .map(r => {
        const caso = casos.find(c => c.id === r.id);
        let peso = r.cobertura;
        if (modelo && semAcento(caso.veiculo?.modelo || '') === modelo) peso += 0.5;
        else if (marca && semAcento(caso.veiculo?.marca || '') === marca) peso += 0.2;
        return { caso, peso };
      })
      .slice(0, 5);

    const base = Math.max(0.5, ...[...causas.values()].map(c => c.pontos));
    for (const { caso, peso } of casosParecidos) {
      const k = chaveCausa(caso.causaConfirmada);
      const atual = causas.get(k);
      if (atual) {
        atual.pontos += base * 0.6 * peso;
        atual.confirmacoes += 1;
      } else {
        causas.set(k, {
          nome: caso.causaConfirmada, pontos: base * (0.5 + 0.6 * peso), confirmacoes: 1,
          explicacao: 'Causa confirmada pela oficina em atendimento parecido.' + (caso.observacao ? ` Obs.: ${caso.observacao}` : ''),
          testes: [], pecas: [], tempo: '—', quadro: 'Memória da oficina', sistema: 'Casos resolvidos',
        });
      }
    }
  }

  // 6) Ordena e converte em percentual
  const lista = [...causas.values()].sort((a, b) => b.pontos - a.pontos).slice(0, 6);
  const soma = lista.reduce((s, c) => s + c.pontos, 0) || 1;
  lista.forEach(c => { c.percentual = Math.max(1, Math.round(c.pontos / soma * 100)); });

  // Urgência do quadro principal (e de outros quase tão prováveis quanto ele)
  const urgencias = [...relevantes.filter(r => r.score >= topo * 0.8).map(r => r.entrada.urgencia),
    ...visuais.map(a => a.urgencia).filter(Boolean)];
  const urgencia = urgencias.reduce((u, x) => ORDEM_URGENCIA[x] > ORDEM_URGENCIA[u] ? x : u, 'baixa');

  const coberturaTopo = relevantes[0]?.cobertura || 0;
  const confianca = !lista.length ? 'nenhuma'
    : (relevantes[0]?.dtc.length || visuais.some(a => a.causas) || coberturaTopo >= 0.5) ? 'boa'
      : coberturaTopo >= 0.25 ? 'razoavel' : 'baixa';

  return {
    tipo,
    causas: lista,
    quadros: relevantes.filter(r => r.score >= topo * 0.6).map(r => r.entrada.titulo),
    urgencia: lista.length ? urgencia : null,
    confianca,
    codigos: codigosDescritos,
    achados: visuais.map(a => a.rotulo),
    casosParecidos: casosParecidos.map(c => c.caso),
    avisoAltaTensao: propulsao === 'eletrico' || propulsao === 'hibrido',
  };
}
