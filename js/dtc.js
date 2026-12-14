// Dicionário de códigos de falha (DTC) mais comuns, em português.
// Códigos que não estão aqui recebem uma descrição genérica pelo padrão SAE J2012.

export const DTC = {
  P0010: 'Circuito do atuador do comando variável (banco 1)',
  P0011: 'Comando variável adiantado demais (banco 1)',
  P0016: 'Correlação virabrequim x comando de válvulas (banco 1)',
  P0101: 'Sensor de fluxo de ar (MAF) fora da faixa',
  P0102: 'Sensor de fluxo de ar (MAF) com sinal baixo',
  P0105: 'Circuito do sensor de pressão do coletor (MAP)',
  P0106: 'Sensor MAP fora da faixa / desempenho',
  P0110: 'Circuito do sensor de temperatura do ar de admissão',
  P0115: 'Circuito do sensor de temperatura do motor',
  P0117: 'Sensor de temperatura do motor com sinal baixo',
  P0118: 'Sensor de temperatura do motor com sinal alto',
  P0120: 'Circuito do sensor de posição da borboleta (TPS)',
  P0121: 'Sensor de posição da borboleta fora da faixa',
  P0128: 'Motor não atinge a temperatura de trabalho (válvula termostática)',
  P0130: 'Circuito da sonda lambda (banco 1, sensor 1)',
  P0133: 'Sonda lambda lenta (banco 1, sensor 1)',
  P0135: 'Aquecimento da sonda lambda (banco 1, sensor 1)',
  P0141: 'Aquecimento da sonda lambda (banco 1, sensor 2)',
  P0171: 'Mistura pobre (banco 1)',
  P0172: 'Mistura rica (banco 1)',
  P0201: 'Circuito do injetor do cilindro 1',
  P0202: 'Circuito do injetor do cilindro 2',
  P0203: 'Circuito do injetor do cilindro 3',
  P0204: 'Circuito do injetor do cilindro 4',
  P0217: 'Superaquecimento do motor',
  P0230: 'Circuito do relé da bomba de combustível',
  P0300: 'Falha de combustão aleatória / vários cilindros',
  P0301: 'Falha de combustão no cilindro 1',
  P0302: 'Falha de combustão no cilindro 2',
  P0303: 'Falha de combustão no cilindro 3',
  P0304: 'Falha de combustão no cilindro 4',
  P0325: 'Circuito do sensor de detonação',
  P0335: 'Circuito do sensor de rotação (virabrequim)',
  P0340: 'Circuito do sensor de fase (comando de válvulas)',
  P0351: 'Circuito da bobina de ignição A',
  P0352: 'Circuito da bobina de ignição B',
  P0401: 'Fluxo insuficiente da válvula EGR',
  P0420: 'Eficiência do catalisador abaixo do limite (banco 1)',
  P0440: 'Sistema de controle de emissões evaporativas (cânister)',
  P0443: 'Circuito da válvula de purga do cânister',
  P0455: 'Vazamento grande no sistema evaporativo (tampa do tanque?)',
  P0480: 'Circuito do relé do eletroventilador 1',
  P0500: 'Sensor de velocidade do veículo',
  P0505: 'Sistema de controle da marcha lenta',
  P0506: 'Marcha lenta abaixo do esperado',
  P0507: 'Marcha lenta acima do esperado',
  P0562: 'Tensão do sistema baixa (bateria / alternador)',
  P0563: 'Tensão do sistema alta (regulador do alternador)',
  P0600: 'Falha de comunicação serial da central',
  P0601: 'Erro de memória da central (ECU)',
  P0606: 'Falha no processador da central (ECU)',
  P0700: 'Falha no sistema de controle da transmissão (ver módulo do câmbio)',
  P0715: 'Sensor de rotação de entrada do câmbio',
  P0740: 'Embreagem do conversor de torque',
  P2096: 'Correção de mistura pós-catalisador pobre demais',
  P2135: 'Correlação entre os sensores do pedal/borboleta',
  P0A80: 'Substituir conjunto de baterias híbrido/elétrico',
  P0AA6: 'Falha de isolamento no sistema de alta tensão',
  P0A0F: 'Motor não arrancou (híbrido)',
  P0AFA: 'Tensão do conjunto de baterias de alta tensão baixa',
  C0035: 'Sensor de velocidade da roda dianteira esquerda (ABS)',
  C0040: 'Sensor de velocidade da roda dianteira direita (ABS)',
  C0045: 'Sensor de velocidade da roda traseira esquerda (ABS)',
  C0050: 'Sensor de velocidade da roda traseira direita (ABS)',
  B0001: 'Circuito do airbag do motorista',
  U0100: 'Perda de comunicação com a central do motor (ECM/PCM)',
  U0101: 'Perda de comunicação com a central do câmbio (TCM)',
  U0121: 'Perda de comunicação com o módulo do ABS',
};

const SISTEMAS = { P: 'Motor/transmissão', C: 'Chassi (freios, suspensão, direção)', B: 'Carroceria (airbag, conforto)', U: 'Rede de comunicação' };

const SUBSISTEMA_P = {
  '0': 'emissões e ar auxiliar', '1': 'mistura ar/combustível', '2': 'mistura ar/combustível (injetores)',
  '3': 'ignição ou falha de combustão', '4': 'controle de emissões', '5': 'velocidade, marcha lenta ou entradas auxiliares',
  '6': 'central (ECU) e saídas', '7': 'transmissão', '8': 'transmissão', '9': 'transmissão',
  A: 'sistema híbrido / elétrico', B: 'sistema híbrido / elétrico', C: 'sistema híbrido / elétrico',
};

export function normalizarCodigo(c) {
  return String(c || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export function extrairCodigos(texto) {
  const m = String(texto || '').toUpperCase().match(/\b[PCBU][0-9A-F]{4}\b/g);
  return m ? [...new Set(m)] : [];
}

export function descreverDTC(codigo) {
  const c = normalizarCodigo(codigo);
  if (DTC[c]) return DTC[c];
  if (!/^[PCBU][0-9A-F]{4}$/.test(c)) return 'Código inválido';
  const sistema = SISTEMAS[c[0]];
  const fabricante = c[1] === '1' || c[1] === '3' ? 'código do fabricante' : 'código genérico';
  const sub = c[0] === 'P' && SUBSISTEMA_P[c[2]] ? ` — ${SUBSISTEMA_P[c[2]]}` : '';
  return `${sistema}${sub} (${fabricante})`;
}
