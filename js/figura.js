// Ilustração do veículo (rascunho feito com a skill Anatomy): acende o sistema suspeito.
import { semAcento } from './busca.js';

const REGRAS = [
  ['freios', /freio|abs|pastilh|pinca|disco/],
  ['direcao', /direc|volante|guidao|terminal/],
  ['suspensao', /suspens|amortec|bieleta|bandeja|pivo|coxim|bengala/],
  ['arrefecimento', /arrefec|radiador|ventoinha|eletroventil|termostat|ar-condicionado|ar condicionado|superaquec/],
  ['eletrica', /eletric|bateria|alternador|partida|recarga|alta tensao|carga|airbag|seguranca/],
  ['transmissao', /transmiss|cambio|embreag|homocinet|semieixo|redutor|relacao|corrente/],
  ['rodas', /roda|pneu|rolamento/],
  ['escapamento', /escap|catalis|fumaca/],
  ['alimentacao', /alimenta|combust|tanque|bomba de combust/],
  ['motor', /motor|injec|ignic|vela|bobina|correia|oleo|marcha lenta/],
];

// A moto não tem radiador desenhado: arrefecimento aponta para o motor.
const NA_MOTO = { arrefecimento: 'motor' };

export function sistemaDaFigura(tipo, ...textos) {
  for (const t of textos) {
    const s = semAcento(t || '');
    for (const [id, re] of REGRAS) if (re.test(s)) return tipo === 'moto' ? (NA_MOTO[id] || id) : id;
  }
  return null;
}

const modulos = {};
export async function figuraDo(tipo) {
  const m = await (modulos[tipo] ||= tipo === 'moto' ? import('./figura-moto.js') : import('./figura-carro.js'));
  return { svg: m.FIGURA_MOTO || m.FIGURA_CARRO, nomes: m.NOMES_SISTEMAS };
}
