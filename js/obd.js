// Leitura OBD-II com adaptador ELM327, direto do navegador (Chrome/Edge).
//  - USB (notebook): Web Serial API
//  - Bluetooth BLE / Bluetooth 4.0 (celular Android e notebook): Web Bluetooth API
// Adaptadores "Bluetooth clássico" (os mais baratos, com senha 1234) não funcionam
// em navegador no Android. Use um modelo BLE ou USB.
// Também há um simulador para apresentar e testar sem carro.

// Serviços BLE usados pelos adaptadores ELM327 mais comuns
const SERVICOS_BLE = [
  0xfff0, 0xffe0, 0x18f0,
  'e7810a71-73ae-499d-8c15-faa9aef0c3f2',
];

export const suporte = {
  serial: typeof navigator !== 'undefined' && 'serial' in navigator,
  bluetooth: typeof navigator !== 'undefined' && 'bluetooth' in navigator,
};

class TransporteSerial {
  async abrir() {
    this.porta = await navigator.serial.requestPort();
    await this.porta.open({ baudRate: 38400 });
    this.escritor = this.porta.writable.getWriter();
    this.leitor = this.porta.readable.getReader();
    const dec = new TextDecoder();
    (async () => {
      try {
        while (true) {
          const { value, done } = await this.leitor.read();
          if (done) break;
          this.aoReceber?.(dec.decode(value));
        }
      } catch { /* porta fechada */ }
    })();
    return 'USB';
  }
  async escrever(txt) { await this.escritor.write(new TextEncoder().encode(txt)); }
  async fechar() {
    try { await this.leitor?.cancel(); this.leitor?.releaseLock(); } catch {}
    try { this.escritor?.releaseLock(); } catch {}
    try { await this.porta?.close(); } catch {}
  }
}

class TransporteBLE {
  async abrir() {
    this.dispositivo = await navigator.bluetooth.requestDevice({
      acceptAllDevices: true,
      optionalServices: SERVICOS_BLE,
    });
    const gatt = await this.dispositivo.gatt.connect();
    let escrita = null, notifica = null;
    for (const s of await gatt.getPrimaryServices()) {
      for (const ch of await s.getCharacteristics()) {
        if (!escrita && (ch.properties.write || ch.properties.writeWithoutResponse)) escrita = ch;
        if (!notifica && (ch.properties.notify || ch.properties.indicate)) notifica = ch;
      }
      if (escrita && notifica) break;
    }
    if (!escrita || !notifica) throw new Error('Este adaptador Bluetooth não é compatível (precisa ser ELM327 BLE).');
    this.escrita = escrita;
    const dec = new TextDecoder();
    notifica.addEventListener('characteristicvaluechanged', ev => this.aoReceber?.(dec.decode(ev.target.value)));
    await notifica.startNotifications();
    return this.dispositivo.name || 'Bluetooth';
  }
  async escrever(txt) {
    const dados = new TextEncoder().encode(txt);
    for (let i = 0; i < dados.length; i += 20) {
      const parte = dados.slice(i, i + 20);
      if (this.escrita.properties.writeWithoutResponse) await this.escrita.writeValueWithoutResponse(parte);
      else await this.escrita.writeValue(parte);
    }
  }
  async fechar() { try { this.dispositivo?.gatt?.disconnect(); } catch {} }
}

export class ELM327 {
  constructor(transporte) {
    this.t = transporte;
    this.buffer = '';
    this.fila = Promise.resolve();
    this.t.aoReceber = txt => { this.buffer += txt; this._verificar?.(); };
  }

  static async conectar(meio) {
    const t = meio === 'bluetooth' ? new TransporteBLE() : new TransporteSerial();
    const nome = await t.abrir();
    const elm = new ELM327(t);
    elm.nome = nome;
    await elm.comando('ATZ', 4000).catch(() => {});
    for (const c of ['ATE0', 'ATL0', 'ATS0', 'ATH0', 'ATSP0']) await elm.comando(c);
    // A primeira consulta faz o ELM descobrir o protocolo do veículo
    await elm.comando('0100', 10000).catch(() => {});
    return elm;
  }

  comando(cmd, tempo = 5000) {
    const executar = () => new Promise((resolve, reject) => {
      this.buffer = '';
      const timer = setTimeout(() => { this._verificar = null; reject(new Error('Sem resposta do adaptador')); }, tempo);
      this._verificar = () => {
        if (!this.buffer.includes('>')) return;
        clearTimeout(timer);
        this._verificar = null;
        const resposta = this.buffer.replace('>', '').replace(/SEARCHING\.\.\./g, '').trim();
        resolve(resposta);
      };
      this.t.escrever(cmd + '\r').catch(reject);
    });
    const p = this.fila.then(executar, executar);
    this.fila = p.catch(() => {});
    return p;
  }

  async lerCodigos() {
    const r = await this.comando('03', 8000);
    return decodificarDTCs(r, '43');
  }

  async apagarCodigos() {
    const r = await this.comando('04', 8000);
    return /44|OK/i.test(r);
  }

  async lerPID(pid) {
    const r = await this.comando('01' + pid);
    const hex = r.replace(/\s/g, '').toUpperCase();
    const i = hex.indexOf('41' + pid);
    if (i < 0) return null;
    const bytes = (hex.slice(i + 4).match(/../g) || []).map(h => parseInt(h, 16));
    return bytes;
  }

  async dadosAoVivo() {
    const d = {};
    const rpm = await this.lerPID('0C').catch(() => null);
    if (rpm && rpm.length >= 2) d.rpm = Math.round((rpm[0] * 256 + rpm[1]) / 4);
    const temp = await this.lerPID('05').catch(() => null);
    if (temp) d.temp = temp[0] - 40;
    const vel = await this.lerPID('0D').catch(() => null);
    if (vel) d.vel = vel[0];
    const volt = await this.comando('ATRV').catch(() => '');
    const v = parseFloat(String(volt).replace(',', '.'));
    if (!isNaN(v)) d.volt = v;
    return d;
  }

  async desconectar() { await this.t.fechar(); }
}

// Decodifica a resposta do modo 03 (vários formatos: CAN e protocolos antigos)
export function decodificarDTCs(resposta, prefixo = '43') {
  const linhas = String(resposta).toUpperCase().split(/[\r\n]+/)
    .map(l => l.replace(/\s/g, '').replace(/^\d:/, ''))
    .filter(l => l && !/^[0-9A-F]{3}$/.test(l) && !/NODATA|ERROR|UNABLE|\?/.test(l));
  const codigos = [];
  let dados = '';
  for (const l of linhas) {
    if (l.startsWith(prefixo)) {
      let resto = l.slice(2);
      if (resto.length % 4 === 2) resto = resto.slice(2); // CAN: primeiro byte é a quantidade
      dados += resto;
    } else if (dados) {
      dados += l; // continuação de resposta em várias linhas
    }
  }
  for (const par of dados.match(/.{4}/g) || []) {
    if (par === '0000') continue;
    const n = parseInt(par, 16);
    const letra = 'PCBU'[n >> 14];
    const codigo = letra + ((n >> 12) & 3) + par.slice(1);
    if (!codigos.includes(codigo)) codigos.push(codigo);
  }
  return codigos;
}

// Simulador: responde como um carro com falha no cilindro 1 e mistura pobre.
export class SimuladorELM327 {
  constructor() { this.nome = 'Simulador'; this.codigos = ['P0301', 'P0171']; this.t0 = Date.now(); }
  static async conectar() { await new Promise(r => setTimeout(r, 600)); return new SimuladorELM327(); }
  async lerCodigos() { await new Promise(r => setTimeout(r, 500)); return [...this.codigos]; }
  async apagarCodigos() { this.codigos = []; return true; }
  async dadosAoVivo() {
    const s = (Date.now() - this.t0) / 1000;
    return {
      rpm: Math.round(820 + Math.sin(s * 1.7) * 60 + Math.random() * 40),
      temp: Math.min(92, Math.round(70 + s / 3)),
      vel: 0,
      volt: Math.round((14.1 + Math.random() * 0.2) * 10) / 10,
    };
  }
  async desconectar() {}
}
