// Para gerar de novo: clone github.com/wheresryan22/anatomy em /home/claude/skills-ext/anatomy (ou ajuste os caminhos) e rode: node ferramentas/figura-moto.build.mjs
// Rascunho de figura isométrica (skill Anatomy): moto sobre um elevador de oficina.
// Cada sistema fica num <g data-sistema="..."> para o app acender o sistema suspeito.
import { writeFileSync } from "node:fs";
import * as k from "/home/claude/skills-ext/anatomy/kit/iso-kit.mjs";
import * as G from "/home/claude/skills-ext/anatomy/kit/lathe.mjs";

const W = 640, H = 420;
const WR = 30, WZ = 31, XF = 74, XR = -72;
const LIFT = { x: -125, y: -42, w: 250, d: 84, r: 8 };
const P = k.fitProjection([...k.boxCorners(LIFT, -16, 0), [40, 34, 118], [40, -34, 118], [XF + WR, 0, WZ], [XR - WR, 0, WZ]], W, H, { pad: 18, azimuth: 52 });
const at = (p) => k.iso(p, P);
const S = (paths, style = {}) => k.solidSvg(paths, { tone: "mid", ...style });
const L = (d, style = {}) => k.lineSvg(d, { tone: "lo", ...style });
const D = (pts, style = {}) => k.dotsSvg(pts.map(at), { size: 0.5, ...style });
const AY = [0, 1, 0], AX = [1, 0, 0];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
// cilindro entre dois pontos
const tubo = (a, b, r, style = {}) => { const d = sub(b, a); return S(G.disc(0, G.len3(d), r, G.frameAlong(a, G.unit3(d)), P), style); };
const meio = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];

const itens = [];
const atras = []; // lado de lá da moto, pintado antes de tudo
const add = (sistema, centro, svg) => itens.push({ sistema, centro, svg });

// ---------- elevador ----------
const base = [`<path class="iso-halo" d="${k.haloOf(LIFT, -16, 16, P)}"/>`];
base.push(S(k.slabOf(LIFT, -16, 12, P, 8, 1.2), { tone: "lo" }));
const pista = { x: -118, y: -9, w: 236, d: 18, r: 2 };
base.push(S(k.slabOf(pista, -4, 4, P, 4, 0.6), { tone: "mid" }));
const t = k.topTicks(pista.x + 8, pista.x + pista.w - 8, 8, 5, pista.y + 1, 0, [2, 4], P);
base.push(L(t.minor, { tone: "faint" }), L(t.major, { tone: "lo" }));
base.push(D(k.corners(LIFT, 10).map(([x, y]) => [x, y, -4]), { size: 0.5 }));
// trava de roda dianteira
base.push(S(k.slabOf({ x: XF + 20, y: -12, w: 10, d: 24, r: 2 }, 0, 26, P, 3, 0.5), { tone: "mid" }));

// ---------- rodas e freios ----------
for (const x of [XF, XR]) {
  const F = G.frameAlong([x, 0, WZ], AY);
  add("rodas", [x, 0, WZ], S(G.solidOf([[-6, 22], [-5, 28, 1], [0, WR, 1], [5, 28, 1], [6, 22]], F, P), { tone: "hi" }) +
    S(G.disc(-2, 2, 21, F, P), { tone: "mid" }) + L(G.spokesOf(F, 2, 5, 20, 12, P, { sweep: 0.25 }), { tone: "lo" }) +
    S(G.disc(-6, 6, 4.5, F, P), { tone: "mid" }));
  const Fd = G.frameAlong([x, 8, WZ], AY);
  const rDisco = x === XF ? 15 : 12;
  add("freios", [x + 2, 9, WZ], S(G.ringBand(-0.8, 0.8, 5, rDisco, Fd, P), { tone: "hi" }) +
    S(k.slabOf({ x: x + (x === XF ? -20 : 6), y: 6, w: 9, d: 7, r: 1.5 }, WZ + 2, 12, P, 3, 0.4), { tone: "mid" }));
}

// ---------- quadro (neutro) ----------
const CAB = [44, 0, 96], PIV = [-24, 0, 40];
const quadro = [];
quadro.push(tubo(CAB, [-34, 0, 82], 2.4, { tone: "lo" }));
quadro.push(tubo([44, 0, 90], [8, 0, 36], 2.4, { tone: "lo" }));
quadro.push(tubo([8, 0, 36], PIV, 2.4, { tone: "lo" }));
quadro.push(tubo(PIV, [-34, 0, 82], 2.2, { tone: "lo" }));
add("quadro", [10, 0, 70], quadro.join(""));
// balança traseira
for (const y of [-8, 8]) add("quadro", [(PIV[0] + XR) / 2, y, 36], tubo([PIV[0], y, PIV[2]], [XR, y, WZ], 2.2, { tone: "mid" }));
// banco
add("quadro", [-38, 0, 87], S(k.slabOf({ x: -66, y: -11, w: 58, d: 22, r: 8 }, 82, 7, P, 8, 1), { tone: "mid" }));

// ---------- suspensão: bengalas e amortecedor ----------
const dirGarfo = G.unit3(sub(CAB, [XF, 0, WZ]));
for (const y of [-9, 9]) {
  const base0 = [XF, y, WZ];
  const F = G.frameAlong(base0, dirGarfo);
  add("suspensao", [XF - 8, y, 60], S(G.disc(-2, 30, 3.6, F, P), { tone: "mid" }) + S(G.disc(30, 70, 2.4, F, P), { tone: "hi" }));
}
for (const y of [-11, 11]) {
  const a = [-52, y, 34], b = [-40, y, 80];
  add("suspensao", [meio(a, b)[0], y, 57], tubo(a, b, 2, { tone: "mid" }) + tubo([-49.5, y, 44], [-42.5, y, 70], 4.2, { tone: "hi" }));
}

// ---------- direção ----------
{
  const F = G.frameAlong(CAB, dirGarfo);
  const d = [S(G.disc(-6, 10, 4, F, P), { tone: "mid" })];
  const topo = [40, 0, 110];
  const Fg = G.frameAlong(topo, AY);
  d.push(S(G.disc(-30, 30, 1.5, Fg, P), { tone: "hi" }));
  d.push(S(G.disc(-31, -22, 2.4, Fg, P), { tone: "mid" }), S(G.disc(22, 31, 2.4, Fg, P), { tone: "mid" }));
  add("direcao", [42, 0, 104], d.join(""));
}

// ---------- motor ----------
{
  const bloco = { x: -16, y: -13, w: 40, d: 26, r: 5 };
  const m = [S(k.slabOf(bloco, 32, 22, P, 6, 0.8), { tone: "mid" })];
  m.push(L(k.sideSeam(bloco, 42, P), { tone: "faint" }));
  const cil = { x: 0, y: -10, w: 20, d: 20, r: 3 };
  for (let i = 0; i < 6; i++) m.push(S(k.slabOf(i % 2 ? k.insetPlan(cil, 1.5) : cil, 54 + i * 3, 3, P, 4), { tone: i % 2 ? "lo" : "mid", crease: "none" }));
  m.push(S(k.slabOf(k.insetPlan(cil, 2), 72, 5, P, 4, 0.6), { tone: "hi" }));
  m.push(S(G.disc(0, 4, 9, G.frameAlong([2, 13, 43], AY), P), { tone: "mid" }));
  add("motor", [4, 0, 50], m.join(""));
}

// ---------- alimentação: tanque e carburador/injeção ----------
add("alimentacao", [22, 0, 96], S(k.slabOf({ x: 2, y: -15, w: 42, d: 30, r: 12 }, 88, 16, P, 10, 1.4), { tone: "hi" }) +
  S(k.cylinder(26, 0, 4, 104, 2, P, 20), { tone: "mid" }));
add("alimentacao", [-8, 0, 64], tubo([-4, 0, 64], [-16, 0, 66], 4, { tone: "mid" }) + S(k.slabOf({ x: -28, y: -9, w: 12, d: 18, r: 3 }, 58, 14, P, 4, 0.5), { tone: "mid" }));

// ---------- elétrica: bateria, regulador e farol ----------
add("eletrica", [-34, 0, 66], S(k.slabOf({ x: -42, y: -8, w: 16, d: 16, r: 1.5 }, 58, 14, P, 3, 0.5), { tone: "hi" }) +
  S(k.cylinder(-38, 4, 1.4, 72, 2, P, 12), { tone: "mid" }) + S(k.cylinder(-30, 4, 1.4, 72, 2, P, 12), { tone: "mid" }));
add("eletrica", [56, 0, 98], S(G.solidOf([[0, 4], [3, 8, 1], [9, 8.5, 1], [10, 7]], G.frameAlong([50, 0, 98], AX), P), { tone: "hi" }));

// ---------- transmissão: pinhão, coroa e corrente ----------
{
  const y = 14;
  const Fp = G.frameAlong([10, y, 40], AY), Fc = G.frameAlong([XR, y, WZ], AY);
  const tr = [S(G.disc(-1, 1, 4.5, Fp, P), { tone: "mid" }), S(G.ringBand(-1, 1, 6, 13, Fc, P), { tone: "mid" })];
  const ang = Math.atan2(40 - WZ, 10 - XR);
  for (const s of [1, -1]) {
    const nx = -Math.sin(ang) * s, nz = Math.cos(ang) * s;
    tr.push(L(k.segment([10 + nx * 5, y + 1.2, 40 + nz * 5], [XR + nx * 13.5, y + 1.2, WZ + nz * 13.5], P), { tone: "hi" }));
  }
  add("transmissao", [-30, y, 36], tr.join(""));
}

// ---------- escapamento ----------
{
  const y = -16;
  const pts = [[14, -8, 40], [22, y, 30], [0, y, 24], [-56, y, 38]];
  let e = "";
  for (let i = 0; i < pts.length - 1; i++) e += tubo(pts[i], pts[i + 1], 2.4, { tone: "mid" });
  const Fm = G.frameAlong([-56, y, 38], G.unit3([-1, 0, 0.36]));
  e += S(G.solidOf([[0, 2.4], [5, 8, 1], [58, 8, 1], [62, 5]], Fm, P), { tone: "hi" });
  atras.push(`<g data-sistema="escapamento"><title>Escapamento</title>${e}</g>`);
}

itens.sort((a, b) => k.depthOf(a.centro, P) - k.depthOf(b.centro, P));
const NOMES = { rodas: "Rodas e pneus", freios: "Freios", suspensao: "Suspensão", direcao: "Direção", motor: "Motor",
  eletrica: "Elétrica", transmissao: "Transmissão (relação)", alimentacao: "Alimentação", escapamento: "Escapamento" };
const grupo = (i) => i.sistema === "quadro" ? i.svg : `<g data-sistema="${i.sistema}"><title>${NOMES[i.sistema]}</title>${i.svg}</g>`;
const svg = k.figureSvg({ width: W, height: H, label: "Moto sobre um elevador de oficina, com motor, alimentação, elétrica, transmissão por corrente, direção, suspensão, freios, rodas e escapamento.", body: [base.join(""), ...atras, ...itens.map(grupo)] });
writeFileSync("/home/claude/oficina/js/figura-moto.js",
  `// Gerado por ferramentas/figura-moto.build.mjs com o kit da skill Anatomy (MIT). Não edite à mão.\nexport const NOMES_SISTEMAS = ${JSON.stringify(NOMES)};\nexport const FIGURA_MOTO = ${JSON.stringify(svg)};\n`);
writeFileSync("/home/claude/anatomia/teste-moto.html", k.pageHtml({ title: "moto", theme: "light", body: `<div class="iso-stage">${svg}</div>` }));
console.log("itens", itens.length, "bytes", svg.length);
