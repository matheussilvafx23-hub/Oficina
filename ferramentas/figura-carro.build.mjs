// Para gerar de novo: clone github.com/wheresryan22/anatomy em /home/claude/skills-ext/anatomy (ou ajuste os caminhos) e rode: node ferramentas/figura-carro.build.mjs
// Rascunho de figura isométrica (skill Anatomy): chassi de carro em corte sobre um elevador de oficina.
// Cada sistema fica num <g data-sistema="..."> para o app acender o sistema suspeito.
import { writeFileSync } from "node:fs";
import * as k from "/home/claude/skills-ext/anatomy/kit/iso-kit.mjs";
import * as G from "/home/claude/skills-ext/anatomy/kit/lathe.mjs";

const W = 640, H = 400;
const WR = 31, WW = 20, TRACK = 74, AX_F = 132, AX_R = -128, WZ = 31;
const LIFT = { x: -205, y: -100, w: 410, d: 200, r: 10 };

const P = k.fitProjection(
  [...k.boxCorners(LIFT, -14, 0), [190, 0, 120], [-190, 0, 100], [0, 110, 70], [0, -110, 70]],
  W, H, { pad: 18, azimuth: 38 });
const at = (p) => k.iso(p, P);
const S = (paths, style = {}) => k.solidSvg(paths, { tone: "mid", ...style });
const L = (d, style = {}) => k.lineSvg(d, { tone: "lo", ...style });
const D = (pts, style = {}) => k.dotsSvg(pts.map(at), { size: 0.5, ...style });
const AY = [0, 1, 0], AX = [1, 0, 0];
// mola vertical: metade de trás e metade da frente, para envolver o amortecedor
function molaVertical(cx, cy, r, z0, z1, voltas) {
  const n = Math.round(voltas * 20), tras = [], frente = [];
  let run = [], perto = null;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * voltas * Math.PI * 2;
    const pt = [cx + r * Math.cos(a), cy + r * Math.sin(a), z0 + (z1 - z0) * (i / n)];
    const ve = k.depthOf([Math.cos(a), Math.sin(a), 0], P) > 0;
    const f = k.iso(pt, P);
    if (perto === null) perto = ve;
    if (ve !== perto) { run.push(f); (perto ? frente : tras).push(k.pathOf(run)); run = [f]; perto = ve; continue; }
    run.push(f);
  }
  if (run.length > 1) (perto ? frente : tras).push(k.pathOf(run));
  return { tras: tras.join(""), frente: frente.join("") };
}

const itens = []; // { sistema, centro, svg }
const baixo = []; // peças sob o assoalho, pintadas antes de tudo
const add = (sistema, centro, svg) => itens.push({ sistema, centro, svg });

// ---------- elevador e chassi (neutros) ----------
const base = [];
base.push(`<path class="iso-halo" d="${k.haloOf(LIFT, -14, 14, P)}"/>`);
base.push(S(k.slabOf(LIFT, -14, 10, P, 8, 1.2), { tone: "lo" }));
base.push(L(k.planOutline(k.insetPlan(LIFT, 6), -4, P), { tone: "faint" }));
for (const y of [-78, 62]) {
  const pista = { x: -195, y, w: 390, d: 16, r: 2 };
  base.push(S(k.slabOf(pista, -4, 4, P, 4, 0.6), { tone: "mid" }));
  const t = k.topTicks(pista.x + 10, pista.x + pista.w - 10, 10, 5, y + 1, 0, [2, 4], P);
  base.push(L(t.minor, { tone: "faint" }), L(t.major, { tone: "lo" }));
}
base.push(D(k.corners(LIFT, 12).map(([x, y]) => [x, y, -4]), { size: 0.5 }));
const chassi = [];
for (const y of [-46, 38]) chassi.push(S(k.slabOf({ x: -190, y, w: 380, d: 8, r: 1.5 }, 16, 8, P, 3, 0.5), { tone: "mid" }));
for (const x of [-160, -40, 60, 165]) chassi.push(S(k.slabOf({ x, y: -46, w: 8, d: 92, r: 1.5 }, 16, 6, P, 3, 0.4), { tone: "lo" }));

// ---------- rodas, pneus e freios ----------
for (const x of [AX_F, AX_R]) for (const lado of [-1, 1]) {
  const yc = lado * TRACK;
  const F = G.frameAlong([x, yc, WZ], AY);
  const s0 = lado > 0 ? -WW / 2 : WW / 2, s1 = -s0;
  const roda = [];
  roda.push(S(G.solidOf([[s0, 21], [s0 * 0.9, 29, 1], [0, WR, 1], [s1 * 0.9, 29, 1], [s1, 21]], F, P), { tone: "hi" }));
  roda.push(S(G.disc(s1 * 0.95, s1, 18, F, P), { tone: "mid" }));
  roda.push(L(G.spokesOf(F, s1, 6, 16, 5, P), { tone: "lo" }));
  roda.push(S(G.disc(s1, s1 + lado * -1.5 * -1, 5, F, P), { tone: "mid" }));
  add("rodas", [x, yc, WZ], roda.join(""));
  // disco de freio e pinça do lado de dentro
  const Fi = G.frameAlong([x, yc - lado * (WW / 2 + 3), WZ], AY);
  add("freios", [x, yc - lado * 14, WZ], S(G.disc(-1.2, 1.2, 15, Fi, P), { tone: "hi" }) +
    S(k.slabOf({ x: x + 8, y: yc - lado * 16 - 3, w: 9, d: 6, r: 1.5 }, WZ + 4, 12, P, 3, 0.4), { tone: "mid" }));
}

// ---------- suspensão (torres dianteiras e amortecedores traseiros) ----------
for (const [x, top] of [[AX_F - 4, 86], [AX_R + 4, 70]]) for (const lado of [-1, 1]) {
  const y = lado * (TRACK - 26);
  const s = [];
  const mola = molaVertical(x, y, 7, WZ + 18, top - 18, 6);
  s.push(L(mola.tras, { tone: "lo" }));
  s.push(S(k.cylinder(x, y, 3.4, WZ + 6, top - WZ - 22, P, 18), { tone: "mid" }));
  s.push(L(mola.frente, { tone: "hi" }));
  s.push(S(k.cylinder(x, y, 5, top - 16, 12, P, 20), { tone: "mid" }));
  s.push(S(k.cylinder(x, y, 9, top - 4, 3, P, 28), { tone: "lo" }));
  add("suspensao", [x, y, (WZ + top) / 2], s.join(""));
  add("suspensao", [x, y + lado * 8, WZ - 6], S(k.slabOf({ x: x - 14, y: Math.min(y, y + lado * 22) , w: 28, d: 22, r: 3 }, WZ - 9, 4, P, 4, 0.4), { tone: "lo" }));
}

// ---------- direção ----------
{
  const F = G.frameAlong([AX_F - 18, 0, WZ + 2], AY);
  const d = [S(G.disc(-34, 34, 3.6, F, P), { tone: "mid" }), S(G.disc(-12, 12, 6, F, P), { tone: "mid" })];
  for (const lado of [-1, 1]) {
    const Ft = G.frameAlong([AX_F - 18, lado * 34, WZ + 2], AY);
    d.push(S(G.disc(0, lado * 24, 1.6, Ft, P), { tone: "hi" }));
  }
  add("direcao", [AX_F - 18, 0, WZ + 2], d.join(""));
}

// ---------- motor ----------
{
  const bloco = { x: 70, y: -32, w: 62, d: 56, r: 4 };
  const m = [];
  m.push(S(k.slabOf(bloco, 30, 34, P, 5, 0.8), { tone: "mid" }));
  m.push(L(k.sideSeam(bloco, 46, P), { tone: "faint" }));
  const cab = k.insetPlan(bloco, 3);
  m.push(S(k.slabOf(cab, 64, 12, P, 5, 0.8), { tone: "mid" }));
  const tampa = { x: 78, y: -22, w: 46, d: 36, r: 8 };
  m.push(S(k.slabOf(tampa, 76, 8, P, 8, 1), { tone: "hi" }));
  for (let i = 0; i < 4; i++) {
    const cx = 85 + i * 11;
    m.push(S(k.cylinder(cx, -4, 2.8, 84, 3, P, 16), { tone: "mid" }));
  }
  m.push(D([[80, -20, 84], [122, -20, 84], [80, 12, 84], [122, 12, 84]], { size: 0.45 }));
  const Fa = G.frameAlong([92, 24, 46], AY);
  m.push(S(G.disc(0, 10, 6, Fa, P), { tone: "mid" })); // polia
  add("motor", [101, -4, 55], m.join(""));
  // coletor de admissão
  add("motor", [101, -38, 70], S(k.slabOf({ x: 80, y: -44, w: 42, d: 10, r: 3 }, 62, 14, P, 4, 0.6), { tone: "mid" }));
}

// ---------- arrefecimento (radiador e ventoinha) ----------
{
  const r = [];
  r.push(S(k.slabOf({ x: 168, y: -52, w: 7, d: 104, r: 1.5 }, 26, 52, P, 3, 0.5), { tone: "mid" }));
  const F = G.frameAlong([162, 0, 52], AX);
  r.push(S(G.ringBand(-3, 3, 14, 17, F, P), { tone: "mid" }));
  r.push(L(G.spokesOf(F, 3, 3, 14, 5, P, { sweep: 0.5 }), { tone: "hi" }));
  for (let z = 30; z <= 74; z += 4) r.push(L(k.segment([175, -50, z], [175, 50, z], P), { tone: "faint" }));
  add("arrefecimento", [171, 0, 52], r.join(""));
  // reservatório
  add("arrefecimento", [150, -40, 62], S(k.cylinder(150, -40, 7, 54, 16, P, 24), { tone: "hi" }));
}

// ---------- elétrica (bateria, alternador, chicote) ----------
{
  const bat = { x: 128, y: 40, w: 28, d: 20, r: 2 };
  const e = [S(k.slabOf(bat, 44, 22, P, 3, 0.6), { tone: "hi" })];
  e.push(S(k.cylinder(134, 46, 2.2, 66, 3, P, 14), { tone: "mid" }), S(k.cylinder(150, 46, 2.2, 66, 3, P, 14), { tone: "mid" }));
  e.push(L(k.planOutline(k.insetPlan(bat, 3), 66, P), { tone: "faint" }));
  add("eletrica", [142, 50, 55], e.join(""));
  add("eletrica", [70, 30, 50], S(G.disc(0, 12, 7, G.frameAlong([66, 30, 50], AX), P), { tone: "hi" }));
}

// ---------- transmissão (câmbio e semieixos) ----------
{
  const t = [S(k.slabOf({ x: 74, y: 28, w: 40, d: 26, r: 6 }, 26, 30, P, 6, 0.6), { tone: "mid" })];
  t.push(L(k.sideSeam({ x: 74, y: 28, w: 40, d: 26, r: 6 }, 40, P), { tone: "faint" }));
  add("transmissao", [94, 41, 41], t.join(""));
  for (const lado of [-1, 1]) {
    const F = G.frameAlong([AX_F - 2, lado * 22, WZ], AY);
    add("transmissao", [AX_F, lado * 44, WZ], S(G.disc(0, lado * 40, 2.6, F, P), { tone: "hi" }) +
      S(G.disc(lado * 36, lado * 44, 5, F, P), { tone: "mid" }));
  }
}

// ---------- alimentação (tanque e linha) ----------
{
  const tq = { x: -112, y: -48, w: 64, d: 96, r: 10 };
  add("alimentacao", [-80, 0, 34], S(k.slabOf(tq, 24, 20, P, 8, 1), { tone: "mid" }) +
    S(k.cylinder(-60, 32, 5, 44, 3, P, 20), { tone: "hi" }));
  const F = G.frameAlong([-48, 30, 22], AX);
  baixo.push({ sistema: "alimentacao", svg: S(G.disc(0, 118, 1.2, F, P), { tone: "lo" }) });
}

// ---------- escapamento ----------
{
  const F = G.frameAlong([70, 60, 18], AX);
  add("escapamento", [-60, 60, 18],  S(G.disc(-258, 0, 2.6, F, P), { tone: "mid" }) +
    S(G.solidOf([[-58, 2.6], [-52, 7, 1], [-34, 7, 1], [-28, 2.6]], F, P), { tone: "hi" }) +
    S(G.solidOf([[-252, 2.6], [-246, 11, 1], [-212, 11, 1], [-206, 2.6]], F, P), { tone: "hi" }));
}

// ---------- monta em ordem de profundidade ----------
itens.sort((a, b) => k.depthOf(a.centro, P) - k.depthOf(b.centro, P));
const NOMES = { rodas: "Rodas e pneus", freios: "Freios", suspensao: "Suspensão", direcao: "Direção", motor: "Motor e injeção",
  arrefecimento: "Arrefecimento", eletrica: "Elétrica", transmissao: "Transmissão", alimentacao: "Alimentação", escapamento: "Escapamento" };
const grupo = (i) => `<g data-sistema="${i.sistema}"><title>${NOMES[i.sistema]}</title>${i.svg}</g>`;
const corpo = [base.join(""), ...baixo.map(grupo), chassi.join(""), ...itens.map((i) => `<g data-sistema="${i.sistema}"><title>${NOMES[i.sistema]}</title>${i.svg}</g>`)];
const svg = k.figureSvg({ width: W, height: H, label: "Chassi de carro em corte sobre um elevador de oficina, com motor, arrefecimento, elétrica, transmissão, direção, suspensão, freios, rodas, alimentação e escapamento.", body: corpo });

writeFileSync("/home/claude/oficina/js/figura-carro.js",
  `// Gerado por anatomia/carro.mjs com o kit da skill Anatomy (MIT). Não edite à mão.\nexport const NOMES_SISTEMAS = ${JSON.stringify(NOMES)};\nexport const FIGURA_CARRO = ${JSON.stringify(svg)};\n`);
writeFileSync("/home/claude/anatomia/teste.html", k.pageHtml({ title: "carro", theme: "light", body: k.plateHtml({ fig: "Fig 1", title: "Chassi em corte", hint: "", body: `<div class="iso-stage">${svg}</div>` }) }));
console.log("itens", itens.length, "bytes", svg.length);
