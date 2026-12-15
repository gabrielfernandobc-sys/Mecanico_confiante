/* Comunicação com adaptadores ELM327 (Bluetooth BLE pelo Web Bluetooth, USB/serial pelo Web Serial) e decodificação OBD-II. */
(function (raiz) {
  // ---------- decodificação (funções puras) ----------
  const LETRAS = ['P', 'C', 'B', 'U'];
  function dtc(h4) {
    const n = parseInt(h4, 16); if (!n) return null;
    return LETRAS[n >> 14] + ((n >> 12) & 3) + ((n >> 8) & 15).toString(16).toUpperCase() + (n & 255).toString(16).toUpperCase().padStart(2, '0');
  }
  const limpa = r => String(r).toUpperCase().replace(/SEARCHING\.\.\.|BUS INIT:?\s*(OK|\.\.\.)?|>|\r/g, '\n').split('\n').map(l => l.trim().replace(/\s+/g, '')).filter(Boolean);
  // modo: '43' (armazenados), '47' (pendentes), '4A' (permanentes)
  function lerDTCs(resp, can, modo = '43') {
    const linhas = limpa(resp).filter(l => !/^(NODATA|OK|STOPPED|\?|ERROR|UNABLETOCONNECT|CANERROR)/.test(l) && /^[0-9A-F:]+$/.test(l));
    const out = new Set();
    if (can) {
      // quadros: linha única "43 NN cc cc ..." ou multi-quadro "00A" / "0:43 NN ..." / "1:..."
      const blocos = []; let atual = '';
      linhas.forEach(l => {
        if (/^[0-9A-F]{3}$/.test(l)) { if (atual) blocos.push(atual); atual = ''; return; }
        const m = /^([0-9A-F]):(.*)$/.exec(l);
        if (m) { if (m[1] === '0' && atual) { blocos.push(atual); atual = ''; } atual += m[2]; } else { if (atual) blocos.push(atual); blocos.push(l); atual = ''; }
      });
      if (atual) blocos.push(atual);
      blocos.forEach(b => {
        const i = b.indexOf(modo); if (i < 0) return;
        const n = parseInt(b.substr(i + 2, 2), 16) || 0; const d = b.substr(i + 4, n * 4);
        for (let k = 0; k + 4 <= d.length; k += 4) { const c = dtc(d.substr(k, 4)); if (c) out.add(c); }
      });
    } else {
      linhas.forEach(l => { const i = l.indexOf(modo); if (i < 0) return; const d = l.substr(i + 2, 12); for (let k = 0; k + 4 <= d.length; k += 4) { const c = dtc(d.substr(k, 4)); if (c) out.add(c); } });
    }
    return [...out];
  }
  function bytesPID(resp, pid) {
    const h = limpa(resp).map(l => l.replace(/^[0-9A-F]:/, '')).join('');
    const i = h.indexOf('41' + pid.toUpperCase()); if (i < 0) return null;
    const d = h.substr(i + 4).match(/../g) || []; return d.map(x => parseInt(x, 16));
  }
  const PIDS = {
    '0C': { n: 'Rotação', u: 'rpm', f: b => Math.round((b[0] * 256 + b[1]) / 4) },
    '05': { n: 'Temperatura do motor', u: '°C', f: b => b[0] - 40 },
    '0D': { n: 'Velocidade', u: 'km/h', f: b => b[0] },
    '04': { n: 'Carga do motor', u: '%', f: b => Math.round(b[0] * 100 / 255) },
    '11': { n: 'Borboleta', u: '%', f: b => Math.round(b[0] * 100 / 255) },
    '0F': { n: 'Temperatura do ar', u: '°C', f: b => b[0] - 40 },
    '06': { n: 'Ajuste curto de combustível', u: '%', f: b => Math.round((b[0] - 128) * 100 / 128) },
    '07': { n: 'Ajuste longo de combustível', u: '%', f: b => Math.round((b[0] - 128) * 100 / 128) }
  };
  function status01(resp) { const b = bytesPID(resp, '01'); return b ? { mil: !!(b[0] & 128), qtd: b[0] & 127 } : null; }
  const ehCAN = dp => /^A?[6-9A-C]$/i.test(String(dp).trim());

  // ---------- transportes ----------
  const UUIDS = [
    { s: 0xfff0, rx: 0xfff1, tx: 0xfff2 },
    { s: 0xffe0, rx: 0xffe1, tx: 0xffe1 },
    { s: 0x18f0, rx: 0x2af0, tx: 0x2af1 },
    { s: 'e7810a71-73ae-499d-8c15-faa9aef0c3f2', rx: 'bef8d6c9-9c21-4c9e-b632-bd58c1009f9f', tx: 'bef8d6c9-9c21-4c9e-b632-bd58c1009f9f' }
  ];
  function fila() {
    let buf = '', espera = null;
    return {
      chega(txt) { buf += txt; if (espera && buf.includes('>')) { const r = buf.slice(0, buf.indexOf('>')); buf = buf.slice(buf.indexOf('>') + 1); const e = espera; espera = null; e(r); } },
      aguarda(ms) { return new Promise((ok, falha) => { if (buf.includes('>')) { const r = buf.slice(0, buf.indexOf('>')); buf = buf.slice(buf.indexOf('>') + 1); return ok(r); } const t = setTimeout(() => { espera = null; falha(new Error('Sem resposta do adaptador')); }, ms); espera = r => { clearTimeout(t); ok(r); }; }); },
      zera() { buf = ''; }
    };
  }
  async function viaBLE() {
    const dev = await navigator.bluetooth.requestDevice({ acceptAllDevices: true, optionalServices: UUIDS.map(u => u.s) });
    const gatt = await dev.gatt.connect(); let svc, rx, tx;
    for (const u of UUIDS) {
      try { svc = await gatt.getPrimaryService(u.s); rx = await svc.getCharacteristic(u.rx); tx = await svc.getCharacteristic(u.tx); break; } catch (e) { svc = null; }
    }
    if (!svc) { gatt.disconnect(); throw new Error('Este adaptador não expõe um serviço OBD conhecido por Bluetooth BLE. Se for Bluetooth clássico, use a porta serial no computador.'); }
    const q = fila(); const dec = new TextDecoder(), enc = new TextEncoder();
    await rx.startNotifications(); rx.addEventListener('characteristicvaluechanged', e => q.chega(dec.decode(e.target.value)));
    return {
      nome: dev.name || 'Adaptador BLE',
      async enviar(c, ms = 4000) { q.zera(); const d = enc.encode(c + '\r'); for (let i = 0; i < d.length; i += 20) { const p = d.slice(i, i + 20); if (tx.properties.writeWithoutResponse) await tx.writeValueWithoutResponse(p); else await tx.writeValue(p); } return q.aguarda(ms); },
      fechar() { try { gatt.disconnect(); } catch (e) {} }
    };
  }
  async function viaSerial() {
    const porta = await navigator.serial.requestPort();
    await porta.open({ baudRate: 38400 });
    const q = fila(); const dec = new TextDecoder(), enc = new TextEncoder(); let ativo = true;
    const leitor = porta.readable.getReader();
    (async () => { try { while (ativo) { const { value, done } = await leitor.read(); if (done) break; q.chega(dec.decode(value)); } } catch (e) {} })();
    const escritor = porta.writable.getWriter();
    return {
      nome: 'Porta serial',
      async enviar(c, ms = 4000) { q.zera(); await escritor.write(enc.encode(c + '\r')); return q.aguarda(ms); },
      async fechar() { ativo = false; try { await leitor.cancel(); leitor.releaseLock(); escritor.releaseLock(); await porta.close(); } catch (e) {} }
    };
  }
  function viaDemo() {
    let codigos = ['P0301', 'P0171'], t = 0;
    const enc = c => { const n = (LETRAS.indexOf(c[0]) << 14) | (+c[1] << 12) | (parseInt(c[2], 16) << 8) | parseInt(c.slice(3), 16); return n.toString(16).toUpperCase().padStart(4, '0'); };
    const r = c => {
      t++;
      if (/^AT/.test(c)) return c === 'ATDPN' ? 'A6' : c === 'ATRV' ? (12.4 + Math.random() * 1.9).toFixed(1) + 'V' : c === 'ATZ' ? 'ELM327 v1.5' : 'OK';
      if (c === '0100') return '4100BE3EA813';
      if (c === '0101') return '4101' + (codigos.length ? (128 + codigos.length).toString(16).toUpperCase() : '00') + '076500';
      if (c === '03') return '43' + codigos.length.toString(16).padStart(2, '0').toUpperCase() + codigos.map(enc).join('');
      if (c === '07') return '4701' + enc('P0420');
      if (c === '04') { codigos = []; return '44'; }
      const v = { '010C': () => '410C' + Math.round((820 + Math.sin(t / 3) * 60) * 4).toString(16).toUpperCase().padStart(4, '0'), '0105': () => '4105' + (40 + 89).toString(16).toUpperCase(), '010D': () => '410D00', '0104': () => '41043A', '0111': () => '411124', '010F': () => '410F42', '0106': () => '41068C', '0107': () => '41079A' }[c];
      return v ? v() : 'NO DATA';
    };
    return { nome: 'Modo demonstração', async enviar(c) { await new Promise(x => setTimeout(x, 60)); return r(c); }, fechar() {} };
  }

  // ---------- sessão ----------
  let link = null, can = true, log = [];
  async function cmd(c, ms) { const r = await link.enviar(c, ms); log.push('> ' + c, (r || '').trim()); if (log.length > 200) log = log.slice(-200); return r; }
  async function conectar(tipo) {
    if (link) await desconectar();
    link = tipo === 'ble' ? await viaBLE() : tipo === 'serial' ? await viaSerial() : viaDemo();
    log = [];
    await cmd('ATZ', 6000).catch(() => {});
    for (const c of ['ATE0', 'ATL0', 'ATS0', 'ATH0', 'ATSP0']) await cmd(c);
    const r = await cmd('0100', 12000);
    if (!String(r).toUpperCase().replace(/\s/g, '').includes('4100')) throw new Error('O adaptador respondeu, mas o carro não. Ligue a ignição (ou o motor) e tente de novo.');
    can = ehCAN(await cmd('ATDPN'));
    return link.nome;
  }
  async function desconectar() { if (link) await link.fechar(); link = null; }
  return Object.assign(raiz, {
    OBD: {
      suportaBLE: () => !!(navigator.bluetooth), suportaSerial: () => !!(navigator.serial),
      conectar, desconectar, conectado: () => !!link, log: () => log.join('\n'),
      async codigos() { const st = status01(await cmd('0101')); const a = lerDTCs(await cmd('03', 8000), can, '43'); const p = lerDTCs(await cmd('07', 8000), can, '47'); return { mil: st ? st.mil : null, qtd: st ? st.qtd : null, armazenados: a, pendentes: p }; },
      async apagar() { const r = await cmd('04', 8000); return /44/.test(r.replace(/\s/g, '')); },
      async tensao() { const r = await cmd('ATRV'); const m = /([\d.]+)\s*V/i.exec(r); return m ? +m[1] : null; },
      async pid(p) { const b = bytesPID(await cmd('01' + p), p); return b && b.length ? PIDS[p].f(b) : null; },
      PIDS
    },
    OBDParse: { dtc, lerDTCs, bytesPID, status01, ehCAN }
  });
})(typeof window !== 'undefined' ? window : globalThis);
