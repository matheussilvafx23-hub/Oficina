// Ilustração do veículo (rascunho feito com a skill Anatomy): acende o sistema suspeito.
import { semAcento } from './busca.js';

const REGRAS = [
  ['freios', /freio|abs|pastilh|pinca|disco/],
  ['suspensao', /suspens|amortec|bieleta|bandeja|pivo|coxim/],
  ['direcao', /direc|volante|terminal/],
  ['arrefecimento', /arrefec|radiador|ventoinha|eletroventil|termostat|ar-condicionado|ar condicionado|superaquec/],
  ['eletrica', /eletric|bateria|alternador|partida|recarga|alta tensao|carga|airbag|seguranca/],
  ['transmissao', /transmiss|cambio|embreag|homocinet|semieixo|redutor/],
  ['rodas', /roda|pneu|rolamento/],
  ['escapamento', /escap|catalis|fumaca/],
  ['alimentacao', /alimenta|combust|tanque|bomba de combust/],
  ['motor', /motor|injec|ignic|vela|bobina|correia|oleo|marcha lenta/],
];

export function sistemaDaFigura(...textos) {
  for (const t of textos) {
    const s = semAcento(t || '');
    for (const [id, re] of REGRAS) if (re.test(s)) return id;
  }
  return null;
}

let modulo = null;
export async function figuraCarro() {
  modulo ||= import('./figura-carro.js');
  return modulo;
}
