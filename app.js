{
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const app = $('#app');
let B, C;
const sel = {};          // condições marcadas por sintoma
let filtroSis = '';

// ---------- progresso (só neste navegador) ----------
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('mec:' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('mec:' + k, JSON.stringify(v)); } catch {} }
};
const hoje = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
function marcarDia() {
  const r = store.get('dias', { ultimo: '', seq: 0 });
  const h = hoje();
  if (r.ultimo === h) return r;
  const ontem = new Date(); ontem.setDate(ontem.getDate() - 1);
  const o = ontem.getFullYear() + '-' + String(ontem.getMonth() + 1).padStart(2, '0') + '-' + String(ontem.getDate()).padStart(2, '0');
  const n = { ultimo: h, seq: r.ultimo === o ? r.seq + 1 : 1 };
  store.set('dias', n); return n;
}
const vistos = () => store.get('mods', []);
function marcarModulo(id) { const v = vistos(); if (!v.includes(id)) { v.push(id); store.set('mods', v); } }

// ---------- painel de instrumentos ----------
const LUZES = [
  ['injecao', 'luz-injecao', 'Luz da injeção', '#f2a516'],
  ['oleo', 'luz-oleo', 'Luz de óleo', '#e8382f'],
  ['bateria', 'bateria-carga', 'Luz da bateria', '#e8382f'],
  ['temperatura', 'superaquecimento', 'Temperatura do motor', '#e8382f'],
  ['freio', 'freio-pedal', 'Luz do freio', '#e8382f'],
  ['abs', 'luz-abs', 'Luz do ABS', '#f2a516'],
  ['airbag', 'luz-airbag', 'Luz do airbag', '#e8382f'],
  ['direcao', 'direcao-pesada', 'Luz da direção', '#f2a516']
];
const ICON = {
  injecao: c => `<path d="M-16 -6h6v-4h10v4h6l4 -4h4v18h-4l-4 -4v6h-22z" fill="none" stroke="${c}" stroke-width="3" stroke-linejoin="round"/><path d="M-20 -2v8" stroke="${c}" stroke-width="3"/>`,
  oleo: c => `<path d="M-18 4h22l12 -10l2 3l-10 11h-26z" fill="${c}"/><path d="M-10 -2v-6h6v6" fill="none" stroke="${c}" stroke-width="3"/><path d="M15 4q2 4 0 6q-2 -2 0 -6" fill="${c}"/>`,
  bateria: c => `<rect x="-17" y="-8" width="34" height="20" rx="2" fill="none" stroke="${c}" stroke-width="3"/><path d="M-12 -12h6M6 -12h6M-12 2h6M-9 -1v6M6 2h6" stroke="${c}" stroke-width="3"/>`,
  temperatura: c => `<path d="M0 -15v18" stroke="${c}" stroke-width="4" stroke-linecap="round"/><circle cy="6" r="5" fill="${c}"/><path d="M0 -10h6M0 -4h6" stroke="${c}" stroke-width="2.5"/><path d="M-18 14q4.5 -4 9 0t9 0t9 0t9 0" fill="none" stroke="${c}" stroke-width="2.5"/>`,
  freio: c => `<circle r="11" fill="none" stroke="${c}" stroke-width="3"/><path d="M-16 -9a18 18 0 0 0 0 18M16 -9a18 18 0 0 1 0 18" fill="none" stroke="${c}" stroke-width="3"/><path d="M0 -6v6" stroke="${c}" stroke-width="3.5"/><circle cy="5" r="2" fill="${c}"/>`,
  abs: c => `<circle r="11" fill="none" stroke="${c}" stroke-width="2.5"/><path d="M-16 -9a18 18 0 0 0 0 18M16 -9a18 18 0 0 1 0 18" fill="none" stroke="${c}" stroke-width="2.5"/><text y="4" text-anchor="middle" font-size="10" font-weight="800" fill="${c}" font-family="Barlow Condensed,sans-serif">ABS</text>`,
  airbag: c => `<circle cx="-6" cy="-11" r="4" fill="${c}"/><path d="M-9 -5l-3 12h10l4 8" fill="none" stroke="${c}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="9" cy="-2" r="8" fill="${c}"/>`,
  direcao: c => `<circle r="12" fill="none" stroke="${c}" stroke-width="3"/><circle r="3" fill="${c}"/><path d="M-12 0h9M3 0h9M0 3v9" stroke="${c}" stroke-width="3"/><text x="17" y="-6" font-size="13" font-weight="800" fill="${c}" font-family="Barlow Condensed,sans-serif">!</text>`
};
function gauge(cx, label, max, val, step) {
  const r = 92; let s = '';
  for (let i = 0; i <= max; i += step) {
    const a = (-225 + 270 * i / max) * Math.PI / 180;
    const x1 = cx + Math.cos(a) * r, y1 = 120 + Math.sin(a) * r, x2 = cx + Math.cos(a) * (r - 12), y2 = 120 + Math.sin(a) * (r - 12);
    const tx = cx + Math.cos(a) * (r - 28), ty = 120 + Math.sin(a) * (r - 28) + 5;
    s += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#d9dde2" stroke-width="3"/><text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" text-anchor="middle" font-size="14" fill="#c8ccd2" font-family="Barlow Condensed,sans-serif">${i}</text>`;
  }
  const an = (-225 + 270 * val / max) * Math.PI / 180;
  return `<circle cx="${cx}" cy="120" r="104" fill="url(#vid)" stroke="#3a4048" stroke-width="4"/>${s}
  <line x1="${cx}" y1="120" x2="${(cx + Math.cos(an) * 78).toFixed(1)}" y2="${(120 + Math.sin(an) * 78).toFixed(1)}" stroke="#e8382f" stroke-width="4" stroke-linecap="round"/>
  <circle cx="${cx}" cy="120" r="9" fill="#3a4048"/><text x="${cx}" y="178" text-anchor="middle" font-size="14" fill="#9aa1aa" font-family="Barlow,sans-serif">${label}</text>`;
}
function painel() {
  const luzes = LUZES.map(([k, id, nome, cor], i) => `<g class="luz" role="link" tabindex="0" data-href="#s-${id}" aria-label="${esc(nome)}" transform="translate(${50 + i * 71},262)">
    <rect x="-30" y="-24" width="60" height="48" rx="8" fill="#14171b"/><g class="ic${k === 'injecao' ? ' pisca' : ''}">${ICON[k](cor)}</g></g>`).join('');
  return `<figure class="painel" style="margin:0"><svg viewBox="0 0 600 300" role="img" aria-label="Painel de instrumentos com luzes de advertência clicáveis">
  <defs><radialGradient id="vid" cx=".5" cy=".35" r=".7"><stop offset="0" stop-color="#2c3139"/><stop offset="1" stop-color="#16191d"/></radialGradient>
  <linearGradient id="moldura" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a3f47"/><stop offset="1" stop-color="#202328"/></linearGradient></defs>
  <rect x="4" y="4" width="592" height="292" rx="40" fill="url(#moldura)"/>
  <rect x="14" y="14" width="572" height="272" rx="32" fill="#101215"/>
  ${gauge(150, 'rpm x1000', 8, 2.5, 1)}${gauge(450, 'km/h', 220, 80, 20)}
  <text x="300" y="112" text-anchor="middle" font-size="30" font-weight="800" fill="#f2a516" font-family="Barlow Condensed,sans-serif">P0300</text>
  <text x="300" y="134" text-anchor="middle" font-size="13" fill="#9aa1aa" font-family="Barlow,sans-serif">código lido</text>
  ${luzes}</svg><figcaption>Toque numa luz do painel para ver causas e testes.</figcaption></figure>`;
}

// ---------- utilidades de dados ----------
const sint = id => B.sintomas.find(s => s.id === id);
const pct = (s, conds) => {
  const sc = s.c.map(c => c.p + 25 * c.q.filter(q => conds.includes(q)).length);
  const tot = sc.reduce((a, b) => a + b, 0) || 1;
  return s.c.map((c, i) => ({ ...c, sc: Math.round(100 * sc[i] / tot), hit: c.q.filter(q => conds.includes(q)).length })).sort((a, b) => b.sc - a.sc);
};
const obdPorId = id => B.obd.filter(o => o[4] === id);
const procsDe = sis => C.procedimentos.filter(p => p.sis === sis);
const modDe = sis => C.modulos.find(m => m.sis === sis);

// ---------- telas ----------
function telaInicio() {
  const d = marcarDia(); const v = vistos().length;
  const secoes = [
    ['#modelos', 'Problemas por modelo', 'Pesquise o carro e veja os pontos de atenção mais relatados da frota brasileira.'],
    ['#carro3d', 'Carro 3D', 'Toque numa peça e veja onde fica, como funciona e o que acontece quando falha.'],
    ['#eletrica', 'Diagramas elétricos', 'Partida, bomba, ventoinha e carga animados: meça com o multímetro virtual e ache defeitos.'],
    ['#garagem', 'Minha garagem', 'Cadastre veículos e acompanhe revisões por km e por tempo.'],
    ['#ordens', 'Ordens de serviço', 'Orçamentos e ordens de serviço com peças, mão de obra, PDF e envio por WhatsApp.'],
    ['#diagnostico', 'Diagnóstico por sintoma', 'Barulho, luz no painel ou comportamento: causas mecânicas e elétricas ordenadas, com testes.'],
    ['#obd', 'Códigos OBD-II', 'Digite o código e veja o que significa, causas e testes. Decodifica qualquer código pelo padrão.'],
    ['#procedimentos', 'Desmontar e montar', 'Passo a passo de serviços comuns, ferramentas e cuidados.'],
    ['#manuais', 'Manuais do fabricante', 'Onde obter manuais do proprietário e informação técnica oficial.'],
    ['#glossario', 'Glossário', 'Termos e siglas da oficina, com busca.'],
    ['#duvidas', 'Tira-dúvidas', 'Pergunte com suas palavras e receba respostas curtas com link.']
  ];
  return `<section class="band hero"><div>
    <h1>Diagnóstico e aprendizado para a oficina</h1>
    <p>Do sintoma ao teste certo: causas prováveis ordenadas para a frota brasileira, códigos OBD-II, procedimentos de desmontagem e montagem e módulos para estudar cada sistema.</p>
    <form class="busca" id="fbusca"><input type="search" id="qhome" placeholder="Ex.: luz do óleo acende na lenta, P0171, estalo em curva" aria-label="O que o carro tem?"><button class="btn">Buscar</button></form>
    <div class="acoes"><a class="btn sec" href="#diagnostico">Ver todos os sintomas</a><a class="btn sec" href="#modulos">Estudar por sistema</a></div>
    <div class="stats"><div><b>${v}/${C.modulos.length}</b><span>módulos explorados</span></div><div><b>${d.seq}</b><span>${d.seq === 1 ? 'dia seguido' : 'dias seguidos'} de estudo</span></div><div><b>${B.sintomas.length}</b><span>sintomas</span></div><div><b>${B.obd.length}</b><span>códigos comentados</span></div></div>
  </div>${painel()}</section>
  ${alertaGaragem()}<section class="band"><div class="in">${cartaoInstalar()}<h2>Por onde começar</h2><div class="grade">${secoes.map((s, i) => `<a class="card" style="--i:${i}" href="${s[0]}"><h3>${s[1]}</h3><p>${s[2]}</p></a>`).join('')}</div></div></section>
  <section class="band sec-cinza"><div class="in"><h2>Módulos por sistema</h2><div class="grade">${cardsModulos()}</div></div></section>`;
}
function alertaGaragem() {
  const g = garagem(); if (!g.length) return '';
  const l = g.map(v => ({ v, r: resumo(v) })).filter(x => x.r.venc || x.r.prox);
  if (!l.length) return `<section class="band alerta ok"><div class="in"><b>Garagem em dia.</b> Nenhuma revisão vencida ou perto de vencer. <a href="#garagem">Ver veículos</a></div></section>`;
  return `<section class="band alerta"><div class="in"><b>Revisões pedindo atenção:</b> ${l.map(x => `<a href="#g-${x.v.id}">${esc(x.v.apelido || x.v.modelo)}</a> (${[x.r.venc ? x.r.venc + ' vencido' + (x.r.venc > 1 ? 's' : '') : '', x.r.prox ? x.r.prox + ' próximo' + (x.r.prox > 1 ? 's' : '') : ''].filter(Boolean).join(', ')})`).join(' · ')}</div></section>`;
}
function cardsModulos() {
  const v = vistos();
  return C.modulos.map((m, i) => `<a class="card" style="--i:${i}" href="#m-${m.id}"><span class="tag${v.includes(m.id) ? ' ok' : ''}">${v.includes(m.id) ? 'Explorado' : 'Disponível'}</span><h3>${esc(m.t)}</h3><p>${esc(m.d)}</p></a>`).join('');
}
function telaDiagnostico() {
  const lista = B.sintomas.filter(s => !filtroSis || s.sis === filtroSis);
  return `<section class="band"><div class="in"><h1>Diagnóstico por sintoma</h1>
  <p>Escolha o que o carro apresenta. Em cada sintoma, marque quando acontece para reordenar as causas.</p>
  <div class="busca"><input type="search" id="qdiag" placeholder="Filtrar: barulho, luz, partida, vibração…" aria-label="Filtrar sintomas"></div>
  <div class="chips" id="chsis"><button class="chip" data-sis="" aria-pressed="${!filtroSis}">Todos</button>${B.sistemas.map(s => `<button class="chip" data-sis="${esc(s)}" aria-pressed="${filtroSis === s}">${esc(s)}</button>`).join('')}</div>
  <div class="grade" id="lsint">${cardsSint(lista)}</div></div></section>`;
}
const cardsSint = l => l.length ? l.map((s, i) => `<a class="card" style="--i:${i}" href="#s-${s.id}" data-k="${esc(norm(s.t + ' ' + s.k + ' ' + s.sis + ' ' + s.tipo))}"><span class="tag">${esc(s.sis)} · ${esc(s.tipo)}</span><h3>${esc(s.t)}</h3><p>${s.c.length} causas prováveis</p></a>`).join('') : '<p class="vazio">Nenhum sintoma neste filtro.</p>';

function telaSintoma(id) {
  const s = sint(id); if (!s) return telaDiagnostico();
  const conds = sel[id] || [];
  const usadas = [...new Set(s.c.flatMap(c => c.q))];
  const r = pct(s, conds);
  const m = modDe(s.sis); const pr = procsDe(s.sis); const cods = obdPorId(id);
  return `<section class="band"><div class="in">
  <p class="migalha"><a href="#diagnostico">Diagnóstico</a> › ${esc(s.sis)}</p>
  <h1>${esc(s.t)}</h1>
  ${s.s ? `<div class="aviso"><b>Segurança:</b> ${esc(s.s)}</div>` : ''}
  <div class="duas"><div>
    <h3>Quando acontece?</h3>
    <div class="chips" id="chcond">${usadas.map(q => `<button class="chip" data-q="${q}" aria-pressed="${conds.includes(q)}">${esc(B.condicoes[q] || q)}</button>`).join('')}</div>
    <h2>Causas prováveis</h2>
    <p class="peca">Ordem baseada em frequência na oficina e nas condições marcadas. Toque numa causa para ver os testes.</p>
    ${r.map((c, i) => `<details class="causa"${i === 0 ? ' open' : ''}><summary><span class="nome">${esc(c.n)}</span><span class="pct">${c.sc}%</span><span class="barra"><i style="width:${c.sc}%"></i></span></summary>
      <ol>${c.t.map(t => `<li>${esc(t)}</li>`).join('')}</ol><p class="peca">Peças e sistema: ${esc(c.pc)}${c.hit ? ' · combina com ' + c.hit + ' condição(ões) marcada(s)' : ''}</p></details>`).join('')}
    <button class="btn sec copiar" id="copiar">Copiar roteiro de testes</button> <span id="copok" class="peca" role="status"></span>
  </div><aside>
    ${D.componentes.some(c => c.s.includes(id)) ? `<div class="ver3d"><h3>Ver no carro 3D</h3><div class="chips">${D.componentes.filter(c => c.s.includes(id)).map(c => `<a class="chip" href="#c-${c.id}">${esc(c.n)}</a>`).join('')}</div></div>` : ''}
    ${CIRC_SINT[id] ? `<div class="ver3d"><h3>Circuito elétrico</h3><p><a class="seta" href="#e-${CIRC_SINT[id]}">Ver o diagrama animado: ${esc(Eletrica.C[CIRC_SINT[id]].n)}</a></p></div>` : ''}
    <div class="aprenda"><h3>Entenda</h3><p>${esc(s.a)}</p>${m ? `<p><a href="#m-${m.id}">Estudar o módulo ${esc(m.t)}</a></p>` : ''}</div>
    ${cods.length ? `<h3 style="margin-top:20px">Códigos relacionados</h3><p>${cods.map(o => `<a href="#obd-${o[0]}">${o[0]}</a>`).join(' · ')}</p>` : ''}
    ${pr.length ? `<h3 style="margin-top:20px">Procedimentos do sistema</h3><ul>${pr.map(p => `<li><a href="#p-${p.id}">${esc(p.t)}</a></li>`).join('')}</ul>` : ''}
  </aside></div></div></section>`;
}

// ---------- OBD-II ----------
const LETRA = { P: 'Motor e transmissão', C: 'Chassi (freios, suspensão, direção)', B: 'Carroceria (airbag, conforto)', U: 'Rede de comunicação entre módulos' };
const SUB_P = { '0': 'Combustível, ar ou emissões auxiliares', '1': 'Medição de ar e combustível', '2': 'Circuito dos injetores', '3': 'Ignição e falhas de combustão', '4': 'Controle auxiliar de emissões', '5': 'Velocidade, marcha lenta e entradas auxiliares', '6': 'Computador e saídas', '7': 'Transmissão', '8': 'Transmissão', '9': 'Transmissão', 'A': 'Propulsão híbrida', 'B': 'Propulsão híbrida', 'C': 'Propulsão híbrida' };
function decodifica(c) {
  const m = /^([PCBU])([0-3])([0-9A-F])([0-9A-F]{2})$/.exec(c); if (!m) return null;
  const tipo = m[2] === '0' || m[2] === '2' ? 'Genérico (padrão SAE, igual em todas as marcas)' : (m[2] === '1' ? 'Específico do fabricante' : (m[1] === 'P' && m[2] === '3' ? 'Fabricante ou reservado' : 'Específico do fabricante'));
  const sub = m[1] === 'P' ? (SUB_P[m[3]] || 'Subsistema') : 'Consulte a tabela do fabricante';
  let extra = '';
  if (m[1] === 'P' && m[2] === '0' && m[3] === '3' && /^0[1-9]$|^1[0-2]$/.test(m[4])) extra = `Falha de combustão no cilindro ${parseInt(m[4], 10)}.`;
  if (m[1] === 'P' && m[2] === '0' && m[3] === '2' && /^0[1-9]$|^1[0-2]$/.test(m[4])) extra = `Circuito do bico injetor do cilindro ${parseInt(m[4], 10)}.`;
  return { l: m[1], d: m[2], s: m[3], f: m[4], letra: LETRA[m[1]], tipo, sub, extra };
}
function achaCodigo(c) {
  let o = B.obd.find(x => x[0] === c);
  if (!o && /^P030[1-9]$|^P031[0-2]$/.test(c)) { const b = B.obd.find(x => x[0] === 'P0301'); o = [c, `Falha de combustão no cilindro ${parseInt(c.slice(3), 10)}`, b[2].replace('1', c.slice(4)), b[3], b[4]]; }
  if (!o && /^P020[2-9]$|^P021[0-2]$/.test(c)) { const b = B.obd.find(x => x[0] === 'P0201'); o = [c, `Circuito do bico injetor do cilindro ${parseInt(c.slice(3), 10)}`, b[2], b[3], b[4]]; }
  return o;
}
// ---------- scanner ELM327 ----------
const scan = { nome: '', res: null, vivo: false, vals: {}, msg: '', ocupado: false };
const VIVO = ['0C', '05', '0D', '04', '06', '07'];
function linhaCodigo(c, tipo) { const o = achaCodigo(c); return `<a class="cod-lido" href="#obd-${c}"><b>${c}</b><span>${esc(o ? o[1] : 'Ver significado')}</span><em>${tipo}</em></a>`; }
function painelScanner() {
  const s = scan;
  if (!s.nome) {
    const ble = window.OBD && OBD.suportaBLE(), ser = window.OBD && OBD.suportaSerial();
    return `<div class="scan-topo"><div><h2>Ler direto do carro</h2><p>Conecte um adaptador OBD-II ELM327 na tomada de diagnóstico (geralmente embaixo do volante), ligue a ignição e escolha a conexão.</p></div>
    <div class="acoes">${ble ? '<button class="btn" data-obd="ble">Conectar por Bluetooth</button>' : ''}${ser ? '<button class="btn sec" data-obd="serial">Conectar por cabo ou porta serial</button>' : ''}<button class="btn sec" data-obd="demo">Modo demonstração</button></div></div>
    ${!ble && !ser ? '<p class="peca">Este navegador não permite conectar adaptadores. Use o Chrome ou o Edge no Android ou no computador. No iPhone, a web não tem acesso ao Bluetooth.</p>' : ''}
    <details class="ajuda"><summary>Qual adaptador funciona?</summary><p>Por Bluetooth funcionam os adaptadores ELM327 <b>BLE</b> (Bluetooth Low Energy, também vendidos como “4.0” ou compatíveis com iPhone). Os modelos Bluetooth clássicos e os de cabo USB funcionam no computador pela opção de porta serial; no Windows, pareie o adaptador primeiro para ele virar uma porta COM. Adaptadores Wi-Fi não funcionam no navegador.</p></details>
    ${s.msg ? `<p class="erro" role="alert">${esc(s.msg)}</p>` : ''}`;
  }
  const r = s.res;
  return `<div class="scan-topo"><div><span class="selo ok">Conectado</span> <b>${esc(s.nome)}</b>${s.tensao ? ` · bateria ${String(s.tensao).replace('.', ',')} V` : ''}</div>
  <div class="acoes"><button class="btn" id="obd-ler"${s.ocupado ? ' disabled' : ''}>Ler códigos</button><button class="btn sec" id="obd-vivo" aria-pressed="${s.vivo}">${s.vivo ? 'Parar dados ao vivo' : 'Dados ao vivo'}</button><button class="btn sec perigo" id="obd-apagar"${s.ocupado ? ' disabled' : ''}>Apagar códigos</button><button class="btn sec" id="obd-sair">Desconectar</button></div></div>
  ${s.msg ? `<p class="${s.erro ? 'erro' : 'peca'}" role="status">${esc(s.msg)}</p>` : ''}
  ${r ? `<div class="lidos"><p><b>${r.mil ? 'Luz da injeção acesa' : 'Luz da injeção apagada'}</b>${r.qtd != null ? ` · ${r.qtd} código(s) informados pela ECU` : ''}</p>
    ${r.armazenados.length || r.pendentes.length ? r.armazenados.map(c => linhaCodigo(c, 'armazenado')).join('') + r.pendentes.map(c => linhaCodigo(c, 'pendente')).join('') : '<p class="peca">Nenhum código de falha armazenado ou pendente.</p>'}</div>` : ''}
  ${s.vivo ? `<div class="vivo">${VIVO.map(p => `<div><span>${OBD.PIDS[p].n}</span><b id="pid-${p}">${s.vals[p] ?? '—'}</b><small>${OBD.PIDS[p].u}</small></div>`).join('')}<div><span>Bateria</span><b id="pid-v">${s.vals.v ?? '—'}</b><small>V</small></div></div>` : ''}
  <details class="ajuda"><summary>Registro da comunicação</summary><pre id="obd-log">${esc(OBD.log())}</pre></details>`;
}
const redesenhaScan = () => { const el = $('#scan'); if (el) el.innerHTML = painelScanner(); };
async function acaoScan(fn, msg) {
  scan.ocupado = true; scan.msg = msg; scan.erro = false; redesenhaScan();
  try { await fn(); } catch (e) { scan.msg = e.message || String(e); scan.erro = true; }
  scan.ocupado = false; redesenhaScan();
}
async function laçoVivo() {
  while (scan.vivo && OBD.conectado() && $('#scan')) {
    for (const p of VIVO) { if (!scan.vivo) return; try { const v = await OBD.pid(p); scan.vals[p] = v == null ? '—' : v.toLocaleString('pt-BR'); } catch (e) { scan.vals[p] = '—'; } const el = $('#pid-' + p); if (el) el.textContent = scan.vals[p]; }
    try { const v = await OBD.tensao(); scan.vals.v = v == null ? '—' : v.toLocaleString('pt-BR'); const el = $('#pid-v'); if (el) el.textContent = scan.vals.v; } catch (e) {}
    await new Promise(r => setTimeout(r, 400));
  }
  scan.vivo = false;
}

function telaOBD(cod) {
  cod = (cod || '').toUpperCase();
  let res = '';
  if (cod) {
    const d = decodifica(cod); const o = achaCodigo(cod);
    if (!d) res = `<p class="aviso">“${esc(cod)}” não parece um código OBD-II. O formato é uma letra (P, C, B ou U) seguida de quatro caracteres, por exemplo P0301.</p>`;
    else {
      res = `<div class="cod">${esc(cod)}</div>
      <div class="decod"><div><b>${d.l}</b><span>${esc(d.letra)}</span></div><div><b>${d.d}</b><span>${esc(d.tipo)}</span></div><div><b>${d.s}</b><span>${esc(d.sub)}</span></div><div><b>${d.f}</b><span>Falha específica</span></div></div>`;
      if (o) res += `<h2>${esc(o[1])}</h2><div class="duas"><div><h3>Causas comuns</h3><p>${esc(o[2])}.</p><h3>Testes</h3><p>${esc(o[3])}.</p></div><aside>${o[4] ? `<div class="aprenda"><h3>Diagnóstico completo</h3><p>Este código costuma aparecer com o sintoma abaixo.</p><p><a href="#s-${o[4]}">${esc(sint(o[4]).t)}</a></p></div>` : ''}</aside></div>`;
      else res += `<p>${d.extra ? esc(d.extra) + ' ' : ''}Este código ainda não está comentado aqui. ${d.d === '1' ? 'Por ser específico do fabricante, consulte a informação técnica da marca.' : 'Use a decodificação acima para saber o sistema e confira a descrição no scanner ou na informação técnica.'}</p>`;
    }
  }
  return `<section class="band faixa"><div class="in"><div id="scan">${painelScanner()}</div></div></section><section class="band"><div class="in"><h1>Códigos OBD-II</h1>
  <form class="busca" id="fobd"><input type="text" id="qobd" value="${esc(cod)}" placeholder="Ex.: P0300" aria-label="Código de falha" autocapitalize="characters" maxlength="5"><button class="btn">Consultar</button></form>
  ${res || '<p>Digite o código lido no scanner. Qualquer código é decodificado pelo padrão; os mais comuns têm causas e testes.</p>'}
  <h2 style="margin-top:28px">Códigos comentados</h2><div class="chips">${B.obd.map(o => `<a class="chip" style="text-decoration:none;display:inline-flex;align-items:center" href="#obd-${o[0]}" title="${esc(o[1])}">${o[0]}</a>`).join('')}</div>
  <p class="peca">Antes de apagar um código, anote os dados congelados (freeze frame): eles mostram rotação, temperatura e carga no momento da falha.</p></div></section>`;
}

// ---------- módulos ----------
function telaModulos() { return `<section class="band"><div class="in"><h1>Módulos por sistema</h1><p>Teoria curta, sintomas ligados, procedimentos e perguntas para fixar.</p><div class="grade">${cardsModulos()}</div></div></section>`; }
function telaModulo(id) {
  const m = C.modulos.find(x => x.id === id); if (!m) return telaModulos();
  marcarModulo(id);
  const ss = B.sintomas.filter(s => s.sis === m.sis); const pr = procsDe(m.sis);
  return `<section class="band"><div class="in"><p class="migalha"><a href="#modulos">Módulos</a></p><h1>${esc(m.t)}</h1>
  <div class="duas"><div>${m.txt.map(t => `<p>${esc(t)}</p>`).join('')}
    <h2 style="margin-top:24px">Teste o que sabe</h2>${m.quiz.map((q, i) => `<div class="quiz" data-certa="${q[2]}"><h3>${i + 1}. ${esc(q[0])}</h3>${q[1].map((o, j) => `<button data-j="${j}">${esc(o)}</button>`).join('')}<p class="peca" role="status"></p></div>`).join('')}
  </div><aside>
    ${ss.length ? `<h3>Sintomas deste sistema</h3><ul>${ss.map(s => `<li><a href="#s-${s.id}">${esc(s.t)}</a></li>`).join('')}</ul>` : ''}
    ${pr.length ? `<h3>Desmontar e montar</h3><ul>${pr.map(p => `<li><a href="#p-${p.id}">${esc(p.t)}</a></li>`).join('')}</ul>` : ''}
  </aside></div></div></section>`;
}

// ---------- procedimentos ----------
function telaProcs() {
  return `<section class="band"><div class="in"><h1>Desmontar e montar</h1>
  <p>Roteiros gerais de serviços comuns. Torques, capacidades e sequências variam por modelo: confirme sempre no manual do fabricante.</p>
  <div class="grade">${C.procedimentos.map(p => `<a class="card" href="#p-${p.id}"><span class="tag">${esc(p.sis)} · ${esc(p.nivel)} · ${esc(p.tempo)}</span><h3>${esc(p.t)}</h3><p>${p.desm.length + p.mont.length} passos</p></a>`).join('')}</div></div></section>`;
}
function telaProc(id) {
  const p = C.procedimentos.find(x => x.id === id); if (!p) return telaProcs();
  return `<section class="band"><div class="in"><p class="migalha"><a href="#procedimentos">Desmontar e montar</a> › ${esc(p.sis)}</p><h1>${esc(p.t)}</h1>
  <p class="peca">Nível ${esc(p.nivel)} · tempo médio ${esc(p.tempo)}</p>
  ${p.cuid.map(c => `<div class="aviso">${esc(c)}</div>`).join('')}
  <div class="duas"><div><h2>Desmontagem</h2><ol class="passos">${p.desm.map(t => `<li>${esc(t)}</li>`).join('')}</ol>
  <h2>Montagem</h2><ol class="passos">${p.mont.map(t => `<li>${esc(t)}</li>`).join('')}</ol></div>
  <aside><div class="aprenda"><h3>Ferramentas e materiais</h3><ul>${p.ferr.map(f => `<li>${esc(f)}</li>`).join('')}</ul><p>Valores de torque e especificações: <a href="#manuais">fontes oficiais de manuais</a>.</p></div></aside></div></div></section>`;
}

// ---------- manuais e glossário ----------
function telaManuais() {
  const M = C.manuais;
  return `<section class="band"><div class="in"><h1>Manuais do fabricante</h1><p>${esc(M.intro)}</p>
  <div class="grade" style="margin-top:18px">${M.grupos.map(g => `<div class="card"><h3>${esc(g.t)}</h3><p>${esc(g.d)}</p>${g.itens.length ? `<ul>${g.itens.map(i => `<li>${i[1] ? `<a href="${esc(i[1])}" target="_blank" rel="noopener">${esc(i[0])}</a>` : esc(i[0])}</li>`).join('')}</ul>` : ''}</div>`).join('')}</div>
  <p class="peca" style="margin-top:18px">Dica: anote o código do motor e o ano-modelo do documento do carro antes de buscar o manual; peças e torques mudam entre versões do mesmo modelo.</p></div></section>`;
}
function telaGlossario() {
  return `<section class="band"><div class="in"><h1>Glossário</h1><div class="busca"><input type="search" id="qglo" placeholder="Buscar termo" aria-label="Buscar termo"></div>
  <dl class="gl" id="lglo">${C.glossario.map(g => `<div data-k="${esc(norm(g[0] + ' ' + g[1]))}"><dt>${esc(g[0])}</dt><dd>${esc(g[1])}</dd></div>`).join('')}</dl></div></section>`;
}

// ---------- tira-dúvidas ----------
const PARADAS = new Set(['que', 'com', 'meu', 'minha', 'carro', 'quando', 'esta', 'para', 'uma', 'por', 'qual', 'como', 'tem', 'dos', 'das', 'nao', 'mas', 'muito', 'fica', 'quero', 'saber', 'sobre', 'pode', 'ser']);
let indice;
function montaIndice() {
  indice = [
    ...B.sintomas.map(s => ({ tipo: 'Sintoma', t: s.t, href: '#s-' + s.id, r: s.a, a: norm(s.t), b: norm(s.k + ' ' + s.sis), c: norm(s.a + ' ' + s.c.map(c => c.n + ' ' + c.pc).join(' ')) })),
    ...C.procedimentos.map(p => ({ tipo: 'Procedimento', t: p.t, href: '#p-' + p.id, r: p.cuid[0], a: norm(p.t), b: norm(p.sis + ' troca trocar desmontar montar'), c: norm(p.desm.concat(p.mont).join(' ')) })),
    ...C.modulos.map(m => ({ tipo: 'Módulo', t: m.t, href: '#m-' + m.id, r: m.d, a: norm(m.t), b: norm(m.d), c: norm(m.txt.join(' ')) })),
    ...C.glossario.map(g => ({ tipo: 'Glossário', t: g[0], href: '#glossario', r: g[1], a: norm(g[0]), b: '', c: norm(g[1]) })),
    ...M.modelos.map(m => ({ tipo: 'Modelo', t: m.nome, href: '#v-' + m.id, r: m.p[0].t, a: norm(m.nome + ' ' + m.busca), b: norm(m.marca + ' ' + m.motor), c: norm(m.p.map(p => p.t + ' ' + p.d).join(' ')) })),
    ...Object.entries(Eletrica.C).map(([k, c]) => ({ tipo: 'Diagrama', t: 'Diagrama elétrico: ' + c.n, href: '#e-' + k, r: c.d, a: norm(c.n + ' diagrama eletrico circuito'), b: norm(c.lacos.flatMap(l => l.el).map(e => e.n).join(' ')), c: norm(c.d) })),
    ...B.obd.map(o => ({ tipo: 'Código', t: o[0] + ': ' + o[1], href: '#obd-' + o[0], r: o[2], a: norm(o[0]), b: norm(o[1]), c: norm(o[2]) }))
  ];
}
function responde(q) {
  const cod = /\b([pcbu][0-3][0-9a-f]{3})\b/i.exec(q);
  const toks = norm(q).split(/[^a-z0-9]+/).filter(w => w.length >= 3 && !PARADAS.has(w));
  const res = indice.map(it => {
    let sc = 0;
    for (const w of toks) { const raiz = w.length > 5 ? w.slice(0, w.length - 2) : w; if (it.a.includes(raiz)) sc += 3; if (it.b.includes(raiz)) sc += 2; if (it.c.includes(raiz)) sc += 1; }
    return { ...it, sc };
  }).filter(x => x.sc > 0).sort((a, b) => b.sc - a.sc).slice(0, 8);
  let out = '';
  if (cod) out += `<div class="resp"><span class="tag">Código</span><br><a href="#obd-${cod[1].toUpperCase()}">Consultar ${esc(cod[1].toUpperCase())}</a></div>`;
  out += res.map(r => `<div class="resp"><span class="tag">${r.tipo}</span><br><a href="${r.href}">${esc(r.t)}</a><p>${esc(String(r.r).split('. ')[0])}.</p></div>`).join('');
  return out || '<p class="vazio">Não achei nada parecido. Tente descrever o sintoma de outro jeito, por exemplo “barulho ao frear” ou “luz da bateria”.</p>';
}
function telaDuvidas(q) {
  return `<section class="band"><div class="in"><h1>Tira-dúvidas</h1><p>Pergunte com suas palavras. As respostas são curtas e levam para o diagnóstico, o procedimento ou o módulo certo.</p>
  <form class="busca" id="fduv"><input type="search" id="qduv" value="${esc(q || '')}" placeholder="Ex.: carro morre quando liga o ar" aria-label="Sua dúvida"><button class="btn">Perguntar</button></form>
  <div id="rduv">${q ? responde(q) : ''}</div></div></section>`;
}

// ---------- modelos da frota brasileira ----------
let M, K, D;
let filtroMarca = '', filtroSisMod = '', buscaMod = '';
const casaModelo = (m, q) => !q || norm(m.marca + ' ' + m.nome + ' ' + m.busca + ' ' + m.motor).includes(q);
function modelosFiltrados() {
  const q = norm(buscaMod).trim();
  return M.modelos.filter(m => (!filtroMarca || m.marca.split(' e ').includes(filtroMarca)) && casaModelo(m, q) && (!filtroSisMod || m.p.some(p => p.sis === filtroSisMod)));
}
function cardsModelos() {
  const l = modelosFiltrados();
  if (!l.length) { const q = norm(buscaMod).trim(); const cat = q && Object.entries(K.marcas).flatMap(([mk, l]) => l.map(m => [mk, ...m])).find(m => norm(m[1]).startsWith(q)); return cat ? `<div class="card"><span class="tag">${esc(cat[0])} · ${cat[2]}–${cat[3] || 'hoje'}</span><h3>${esc(cat[1])}</h3>${geracao(cat[0], cat[1]) ? `<p class="peca">Gerações: ${esc(geracao(cat[0], cat[1]))}</p>` : ''}<p>Ainda não há pontos de atenção específicos cadastrados para este modelo. Use o <a href="#diagnostico">diagnóstico por sintoma</a> ou veja as peças no <a href="#carro3d">carro 3D</a>.</p></div>` : '<p class="vazio">Nenhum modelo encontrado. Tente o nome sem a versão, por exemplo “Onix” ou “Strada”.</p>'; }
  return l.map((m, i) => {
    const ps = m.p.filter(p => !filtroSisMod || p.sis === filtroSisMod);
    return `<a class="card modelo" style="--i:${i}" href="#v-${m.id}"><span class="tag">${esc(m.marca)} · ${esc(m.tipo)}</span><h3>${esc(m.nome)}</h3><p class="peca">${esc(m.motor)}</p><ul class="pontos">${ps.slice(0, 3).map(p => `<li><span class="sis">${esc(p.sis)}</span>${esc(p.t)}</li>`).join('')}</ul>${ps.length > 3 ? `<p class="peca">+${ps.length - 3} pontos de atenção</p>` : ''}</a>`;
  }).join('');
}
function barrasSistemas() {
  const cont = {};
  M.modelos.forEach(m => m.p.forEach(p => cont[p.sis] = (cont[p.sis] || 0) + 1));
  const l = Object.entries(cont).sort((a, b) => b[1] - a[1]); const max = l[0][1];
  return l.map(([s, n]) => `<button class="lin${filtroSisMod === s ? ' on' : ''}" data-sismod="${esc(s)}"><span>${esc(s)}</span><span class="trilho"><i style="width:${Math.round(100 * n / max)}%"></i></span><b>${n}</b></button>`).join('');
}
function telaModelos() {
  const marcas = [...new Set(M.modelos.flatMap(m => m.marca.split(' e ')))].sort();
  return `<section class="band faixa"><div class="in"><h1>Problemas comuns por modelo</h1>
  <p>Pesquise o carro que chegou na oficina e veja os pontos de atenção mais relatados da frota brasileira, com link para o diagnóstico completo.</p>
  <div class="busca"><input type="search" id="qmod" value="${esc(buscaMod)}" placeholder="Pesquise o modelo: Onix, HB20, Strada, Ka…" aria-label="Pesquisar modelo" list="lmodelos" autocomplete="off"><datalist id="lmodelos">${[...new Set(Object.values(K.marcas).flat().map(m => m[0]))].sort().map(m => `<option value="${esc(m)}">`).join('')}</datalist></div>
  <div class="chips" id="chmarca"><button class="chip" data-marca="" aria-pressed="${!filtroMarca}">Todas as marcas</button>${marcas.map(m => `<button class="chip" data-marca="${esc(m)}" aria-pressed="${filtroMarca === m}">${esc(m)}</button>`).join('')}</div>
  </div></section>
  <section class="band"><div class="in duas inv"><div><div class="grade" id="lmod">${cardsModelos()}</div><p class="peca" style="margin-top:16px">${esc(M.aviso)}</p></div>
  <aside><h3>Onde mais aparecem problemas</h3><p class="peca">Pontos de atenção por sistema. Toque para filtrar.</p><div class="barras" id="bsis">${barrasSistemas()}</div>${filtroSisMod ? '<button class="btn sec" data-sismod="" style="margin-top:10px">Limpar filtro de sistema</button>' : ''}</aside></div></section>`;
}
function telaModelo(id) {
  const m = M.modelos.find(x => x.id === id); if (!m) return telaModelos();
  return `<section class="band faixa"><div class="in"><p class="migalha"><a href="#modelos">Modelos</a> › ${esc(m.marca)}</p><h1>${esc(m.nome)}</h1><p>${esc(m.tipo)} · ${esc(m.motor)}</p>
  <div class="acoes"><button class="btn" data-cadmodelo="${m.id}">Cadastrar na minha garagem</button></div></div></section>
  <section class="band"><div class="in duas"><div><h2>Pontos de atenção</h2>${m.p.map((p, i) => `<article class="ponto" style="--i:${i}"><span class="tag">${esc(p.sis)}</span><h3>${esc(p.t)}</h3><p>${esc(p.d)}</p>${p.s && sint(p.s) ? `<a class="seta" href="#s-${p.s}">Diagnóstico: ${esc(sint(p.s).t)}</a>` : ''}</article>`).join('')}</div>
  <aside><div class="aprenda"><h3>Antes de abrir o carro</h3><p>${esc(M.aviso)}</p><p>Confira também o histórico de revisões: muitos desses problemas aparecem com óleo fora da especificação ou trocas atrasadas.</p><p><a href="#manuais">Onde achar o manual do fabricante</a></p></div></aside></div></section>`;
}
const modeloDoVeiculo = v => { const w = norm(v.modelo).split(/\s+/)[0]; if (!w) return null; const mb = norm(v.marca); return M.modelos.find(m => (!mb || norm(m.marca).includes(mb) || mb.includes(norm(m.marca))) && (' ' + norm(m.busca + ' ' + m.nome).replace(/[,()]/g, ' ') + ' ').includes(' ' + w + ' ')) || null; };

// ---------- minha garagem ----------
const ITENS = [
  ['rev', 'Revisão programada do fabricante', 10000, 12],
  ['oleo', 'Óleo e filtro do motor', 10000, 12],
  ['ar', 'Filtro de ar do motor', 20000, 24],
  ['cabine', 'Filtro de cabine', 10000, 12],
  ['comb', 'Filtro de combustível', 20000, 24],
  ['velas', 'Velas de ignição', 30000, 36],
  ['freio', 'Fluido de freio', 0, 24],
  ['arref', 'Líquido de arrefecimento', 40000, 36],
  ['correia', 'Correia dentada ou de comando', 0, 0],
  ['alin', 'Alinhamento e balanceamento', 10000, 12],
  ['insp', 'Inspeção de freios e suspensão', 10000, 12]
];
const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const garagem = () => store.get('garagem', []);
const salvaGaragem = g => { store.set('garagem', g); setTimeout(publicaResumo, 0); };
const dataLocal = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); };
const fmtData = s => s ? dataLocal(s).toLocaleDateString('pt-BR') : '—';
const fmtKm = n => (n == null || isNaN(n)) ? '—' : Math.round(n).toLocaleString('pt-BR') + ' km';
const addMeses = (s, n) => { const d = dataLocal(s); d.setMonth(d.getMonth() + n); return d; };
const DIA = 86400000;
function statusItem(v, it) {
  const feitos = v.hist.filter(h => h.itens.includes(it.id)).sort((a, b) => b.data.localeCompare(a.data) || b.km - a.km);
  const ult = feitos[0] ? { km: feitos[0].km, data: feitos[0].data, real: true } : { km: v.base.km, data: v.base.data, real: false };
  if (!it.km && !it.meses) return { it, ult, st: 'indef', txt: 'Defina o intervalo pelo manual', uso: 0 };
  const hj = dataLocal(hoje());
  const kmRest = it.km ? ult.km + it.km - v.km : null;
  const prazo = it.meses ? addMeses(ult.data, it.meses) : null;
  const diasRest = prazo ? Math.round((prazo - hj) / DIA) : null;
  const usoKm = it.km ? (v.km - ult.km) / it.km : 0;
  const usoT = it.meses ? (hj - dataLocal(ult.data)) / (prazo - dataLocal(ult.data)) : 0;
  const uso = Math.max(0, Math.min(1, Math.max(usoKm, usoT)));
  let st = 'ok';
  if ((kmRest != null && kmRest <= 0) || (diasRest != null && diasRest <= 0)) st = 'venc';
  else if ((kmRest != null && kmRest <= 1000) || (diasRest != null && diasRest <= 30)) st = 'prox';
  const partes = [];
  if (kmRest != null) partes.push(kmRest <= 0 ? `passou ${fmtKm(-kmRest)}` : `faltam ${fmtKm(kmRest)}`);
  if (prazo) partes.push(diasRest <= 0 ? `venceu em ${prazo.toLocaleDateString('pt-BR')}` : `até ${prazo.toLocaleDateString('pt-BR')}`);
  return { it, ult, st, txt: partes.join(' ou '), uso, kmRest, diasRest, prazo, quando: dataPrevista(v, kmRest, prazo) };
}
function kmPorDia(v) { const ini = v.hist.length ? [...v.hist].sort((a, b) => a.data.localeCompare(b.data))[0] : v.base; const d = (dataLocal(v.kmEm || hoje()) - dataLocal(ini.data)) / DIA; return d >= 20 && v.km > ini.km ? (v.km - ini.km) / d : null; }
function dataPrevista(v, kmRest, prazo) {
  const hj = dataLocal(hoje()); let d = prazo || null; const kd = kmPorDia(v);
  if (kmRest != null && kd) { const pk = new Date(hj.getTime() + Math.max(0, kmRest / kd) * DIA); if (!d || pk < d) d = pk; }
  if (d && d < hj) d = hj; return d;
}
const ymd = d => d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
function ics(eventos) {
  const e = s => String(s).replace(/[\\;,]/g, m => '\\' + m).replace(/\n/g, '\\n');
  const ag = new Date(); const st = ag.getUTCFullYear() + String(ag.getUTCMonth() + 1).padStart(2, '0') + String(ag.getUTCDate()).padStart(2, '0') + 'T' + String(ag.getUTCHours()).padStart(2, '0') + String(ag.getUTCMinutes()).padStart(2, '0') + '00Z';
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Mecanico confiante//PT-BR', 'CALSCALE:GREGORIAN', ...eventos.flatMap(x => { const f = new Date(x.d.getTime() + DIA); return ['BEGIN:VEVENT', 'UID:' + x.uid + '@mecanico-confiante', 'DTSTAMP:' + st, 'DTSTART;VALUE=DATE:' + ymd(x.d), 'DTEND;VALUE=DATE:' + ymd(f), 'SUMMARY:' + e(x.t), 'DESCRIPTION:' + e(x.desc), 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + e(x.t), 'TRIGGER:-P7D', 'END:VALARM', 'END:VEVENT']; }), 'END:VCALENDAR'].join('\r\n');
}
function eventoItem(v, x) { const nome = v.apelido || [v.marca, v.modelo].filter(Boolean).join(' '); return { uid: v.id + '-' + x.it.id + '-' + ymd(x.quando), d: x.quando, t: `${x.it.n}: ${nome}`, desc: `${x.it.n} do ${nome}${v.placa ? ' (' + v.placa + ')' : ''}. ${x.txt}. Km atual registrado: ${fmtKm(v.km)}. Lembrete criado pelo app Mecânico confiante.` }; }
function linkGoogle(ev) { const f = new Date(ev.d.getTime() + DIA); return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(ev.t) + '&dates=' + ymd(ev.d) + '/' + ymd(f) + '&details=' + encodeURIComponent(ev.desc); }
function baixar(nome, txt, tipo) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: tipo })); a.download = nome; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 3000); }

// avisos no aparelho
const avisos = () => store.get('avisos', { on: false, ultimo: '' });
function pendencias() { return garagem().map(v => ({ v, s: resumo(v).s.filter(x => x.st === 'venc' || x.st === 'prox') })).filter(x => x.s.length); }
async function publicaResumo() {
  try { if (!('caches' in window)) return; const c = await caches.open('mc-dados'); const p = pendencias().map(x => ({ id: x.v.id, nome: x.v.apelido || x.v.modelo, venc: x.s.filter(i => i.st === 'venc').map(i => i.it.n), prox: x.s.filter(i => i.st === 'prox').map(i => i.it.n) })); await c.put('lembretes.json', new Response(JSON.stringify({ on: avisos().on, p }), { headers: { 'Content-Type': 'application/json' } })); } catch (e) {}
}
async function avisarSePreciso() {
  const a = avisos(); if (!a.on || !('Notification' in window) || Notification.permission !== 'granted' || a.ultimo === hoje()) return;
  const p = pendencias(); store.set('avisos', { ...a, ultimo: hoje() }); if (!p.length) return;
  const x = p[0]; const corpo = p.length === 1 ? `${x.v.apelido || x.v.modelo}: ${x.s.map(i => i.it.n.toLowerCase()).join(', ')}` : `${p.length} veículos com revisões vencidas ou perto de vencer.`;
  try { const reg = await navigator.serviceWorker?.getRegistration(); const op = { body: corpo, icon: 'icones/icone-192.png', badge: 'icones/icone-192.png', tag: 'revisoes', data: { url: './#' + (p.length === 1 ? 'g-' + x.v.id : 'garagem') } }; if (reg) reg.showNotification('Revisões pedindo atenção', op); else new Notification('Revisões pedindo atenção', op); } catch (e) {}
}
async function ligaAvisos() {
  if (!('Notification' in window)) return 'Este navegador não mostra avisos. No iPhone, instale o app na Tela de Início primeiro.';
  const r = await Notification.requestPermission(); if (r !== 'granted') return 'Os avisos foram bloqueados. Libere nas configurações do navegador para este site.';
  store.set('avisos', { on: true, ultimo: '' }); publicaResumo(); avisarSePreciso();
  try { const reg = await navigator.serviceWorker?.ready; if (reg && reg.periodicSync) await reg.periodicSync.register('revisoes', { minInterval: 24 * 60 * 60 * 1000 }); } catch (e) {}
  return '';
}
function painelAvisos() {
  const a = avisos(); const ok = a.on && 'Notification' in window && Notification.permission === 'granted';
  return `<div class="avisos"><div><h3>Lembretes</h3><p>${ok ? 'Avisos ligados neste aparelho: ao abrir o app (e em segundo plano no Android com o app instalado), você é avisado das revisões vencidas ou perto de vencer.' : 'Receba um aviso neste aparelho quando uma revisão estiver vencendo, ou coloque as datas na sua agenda.'}</p></div>
  <div class="acoes">${ok ? '<button class="btn sec" id="desligaavisos">Desligar avisos</button>' : '<button class="btn" id="ligaavisos">Ativar avisos</button>'}</div></div>`;
}

const ORDEM = { venc: 0, prox: 1, ok: 2, indef: 3 };
const ROTULO = { venc: 'Vencido', prox: 'Próximo', ok: 'Em dia', indef: 'A definir' };
const resumo = v => { const s = v.itens.map(it => statusItem(v, it)); return { venc: s.filter(x => x.st === 'venc').length, prox: s.filter(x => x.st === 'prox').length, s }; };

function telaGaragem() {
  const g = garagem();
  const lista = g.length ? `<div class="grade">${g.map((v, i) => { const r = resumo(v); return `<a class="card veic" style="--i:${i}" href="#g-${v.id}">
    <span class="tag">${esc(v.placa || 'Sem placa')}${v.ano ? ' · ' + esc(v.ano) : ''}</span><h3>${esc(v.apelido || v.modelo)}</h3><p>${esc([v.marca, v.modelo].filter(Boolean).join(' '))} · ${fmtKm(v.km)}</p>
    <div class="selos">${r.venc ? `<span class="selo venc">${r.venc} vencido${r.venc > 1 ? 's' : ''}</span>` : ''}${r.prox ? `<span class="selo prox">${r.prox} próximo${r.prox > 1 ? 's' : ''}</span>` : ''}${!r.venc && !r.prox ? '<span class="selo ok">Tudo em dia</span>' : ''}</div></a>`; }).join('')}</div>`
    : `<div class="vaziog"><svg viewBox="0 0 200 90" aria-hidden="true"><path d="M20 62h160v-14l-22-8-20-18H72L48 40l-28 6z" fill="var(--panel)" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><circle cx="58" cy="64" r="13" fill="var(--bg)" stroke="currentColor" stroke-width="3"/><circle cx="146" cy="64" r="13" fill="var(--bg)" stroke="currentColor" stroke-width="3"/><path d="M78 26h30v16H62zM116 26h20l14 16h-34z" fill="var(--bg)" stroke="currentColor" stroke-width="2"/></svg><h3>Nenhum veículo cadastrado</h3><p>Cadastre o carro com a quilometragem atual e a data da última revisão. O app avisa o que está vencido ou perto de vencer.</p></div>`;
  return `<section class="band faixa"><div class="in"><h1>Minha garagem</h1><p>Acompanhe revisões e manutenções de cada veículo por quilometragem e por tempo.</p>
  <div class="acoes"><button class="btn" id="novoveic">Cadastrar veículo</button><button class="btn sec" id="exportar">Exportar backup</button><label class="btn sec" for="importar">Importar backup</label><input type="file" id="importar" accept=".json,application/json" hidden></div>
  <p class="peca" id="gmsg" role="status"></p></div></section>
  <section class="band"><div class="in">${g.length ? painelAvisos() : ''}${lista}<p class="peca" style="margin-top:18px">Os dados ficam salvos neste navegador. Use Exportar backup para guardar uma cópia ou passar para outro aparelho. Os intervalos sugeridos são referência: para manter a garantia, siga o plano de revisões do manual do veículo.</p></div></section>`;
}
function telaVeiculo(id) {
  const v = garagem().find(x => x.id === id); if (!v) return telaGaragem();
  const r = resumo(v); const s = r.s.sort((a, b) => ORDEM[a.st] - ORDEM[b.st] || b.uso - a.uso);
  const mod = modeloDoVeiculo(v);
  const hist = [...v.hist].sort((a, b) => b.data.localeCompare(a.data) || b.km - a.km);
  const nomeItem = idi => (v.itens.find(i => i.id === idi) || {}).n || idi;
  return `<section class="band faixa"><div class="in"><p class="migalha"><a href="#garagem">Minha garagem</a></p>
  <h1>${esc(v.apelido || v.modelo)}</h1><p>${esc([v.marca, v.modelo, v.ano, geracao(v.marca, v.modelo, v.ano)].filter(Boolean).join(' · '))}${v.placa ? ' · placa ' + esc(v.placa) : ''}</p>
  <div class="kmbox"><div><b>${fmtKm(v.km)}</b><span>atualizado em ${fmtData(v.kmEm)}</span></div>
  <form id="fkm" class="busca" style="margin:0"><input type="number" id="nkm" inputmode="numeric" min="0" step="1" placeholder="Nova quilometragem" aria-label="Nova quilometragem"><button class="btn">Atualizar km</button></form></div>
  <div class="acoes"><button class="btn" id="regserv">Registrar serviço</button><button class="btn sec" id="osveic">Nova ordem de serviço</button><button class="btn sec" id="editveic">Editar dados</button><button class="btn sec" id="editint">Ajustar intervalos</button><button class="btn sec perigo" id="delveic">Excluir</button></div>
  </div></section>
  <section class="band"><div class="in duas"><div><h2>${r.venc ? r.venc + (r.venc > 1 ? ' itens vencidos' : ' item vencido') : (r.prox ? r.prox + (r.prox > 1 ? ' itens' : ' item') + ' perto de vencer' : 'Manutenção em dia')}</h2>
  <div class="itens">${s.map((x, i) => `<div class="item ${x.st}" style="--i:${i}"><div class="topo"><span class="nome">${esc(x.it.n)}</span><span class="selo ${x.st}">${ROTULO[x.st]}</span></div>
    ${x.st !== 'indef' ? `<div class="trilho"><i style="width:${Math.round(x.uso * 100)}%"></i></div>` : ''}
    <p class="peca">${esc(x.txt)}${x.st !== 'indef' ? ` · última: ${x.ult.real ? fmtData(x.ult.data) + ', ' + fmtKm(x.ult.km) : 'base do cadastro'}` : ''}</p>
    ${x.quando ? `<p class="agenda">Previsto para ${x.quando.toLocaleDateString('pt-BR')}${x.kmRest != null && kmPorDia(v) ? ' (pela média de uso)' : ''} · <a href="${linkGoogle(eventoItem(v, x))}" target="_blank" rel="noopener">Google Agenda</a> · <button class="link" data-ics="${x.it.id}">Baixar para outra agenda</button></p>` : ''}</div>`).join('')}</div>
  <div class="acoes" style="margin-top:14px"><button class="btn sec" id="icstodos">Colocar todas as próximas revisões na agenda</button></div></div>
  <aside>${mod ? `<div class="aprenda"><h3>Pontos de atenção do modelo</h3><ul>${mod.p.slice(0, 3).map(p => `<li>${esc(p.t)}</li>`).join('')}</ul><p><a href="#v-${mod.id}">Ver todos</a></p></div>` : ''}
  ${ordens().some(o => o.vid === v.id) ? `<h3 style="margin-top:20px">Ordens de serviço</h3><ul>${ordens().filter(o => o.vid === v.id).sort((a, b) => b.num - a.num).map(o => `<li><a href="#os-${o.id}">Nº ${numOS(o)}</a> · ${fmtData(o.data)} · ${ST_OS[o.status]} · ${BRL(totais(o).total)}</li>`).join('')}</ul>` : ''}
  <h3 style="margin-top:20px">Histórico</h3>${hist.length ? `<ol class="hist">${hist.map(h => `<li><b>${fmtData(h.data)}</b> · ${fmtKm(h.km)}<br>${esc(h.itens.map(nomeItem).join(', '))}${h.obs ? `<br><span class="peca">${esc(h.obs)}</span>` : ''}${h.valor ? `<br><span class="peca">R$ ${esc(Number(h.valor).toLocaleString('pt-BR', { minimumFractionDigits: 2 }))}</span>` : ''} <button class="link" data-delh="${h.id}">remover</button></li>`).join('')}</ol>` : '<p class="vazio">Nenhum serviço registrado ainda.</p>'}</aside></div></section>`;
}

function registrarServico(vid, pre = {}) {
  const v = garagem().find(x => x.id === vid); if (!v) return;
  abrir('Registrar serviço', `<fieldset class="itensck"><legend>O que foi feito</legend>${v.itens.map(i => `<label><input type="checkbox" name="itens" value="${i.id}"${(pre.itens || []).includes(i.id) ? ' checked' : ''}> ${esc(i.n)}</label>`).join('')}</fieldset>
  <div class="campos">${campo('data', 'Data', `type="date" required max="${hoje()}"`, pre.data || hoje())}${campo('km', 'Quilometragem', 'type="number" min="0" required inputmode="numeric"', pre.km || v.km)}${campo('valor', 'Valor em R$ (opcional)', 'type="number" min="0" step="0.01" inputmode="decimal"', pre.valor || '')}${campo('obs', 'Oficina e observações (opcional)', 'maxlength="200"', pre.obs || '')}</div>`, 'Salvar', fd => {
    if (!fd._itens.length) return 'Marque pelo menos um item.';
    mudaVeic(vid, v => { v.hist.push({ id: novoId(), data: fd.data, km: +fd.km, itens: fd._itens, obs: fd.obs.trim(), valor: fd.valor ? +fd.valor : null }); if (+fd.km > v.km) { v.km = +fd.km; v.kmEm = fd.data; } });
    if (pre.osId) mudaOS(pre.osId, o => { o.lancada = true; });
  });
}

// ---------- ordens de serviço ----------
const ordens = () => store.get('os', []);
const salvaOrdens = l => store.set('os', l);
const oficina = () => store.get('oficina', { nome: '', doc: '', tel: '', end: '', garantia: 'Garantia de 90 dias para peças e serviços, conforme o Código de Defesa do Consumidor.' });
function mudaOS(id, fn) { const l = ordens(); const o = l.find(x => x.id === id); if (o) { fn(o); salvaOrdens(l); } return o; }
const BRL = n => (+n || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const totais = o => { const pecas = o.itens.filter(i => i.tipo === 'peca').reduce((s, i) => s + i.q * i.v, 0), mo = o.itens.filter(i => i.tipo === 'mo').reduce((s, i) => s + i.q * i.v, 0); return { pecas, mo, total: Math.max(0, pecas + mo - (+o.desc || 0)) }; };
const ST_OS = { orcamento: 'Orçamento', aprovada: 'Aprovada', concluida: 'Concluída', cancelada: 'Cancelada' };
const numOS = o => String(o.num).padStart(4, '0');
function novaOS(vid) {
  const l = ordens(); const v = vid && garagem().find(x => x.id === vid);
  const o = { id: novoId(), num: l.reduce((m, x) => Math.max(m, x.num), 0) + 1, vid: v ? v.id : null, veic: v ? { marca: v.marca, modelo: v.modelo, ano: v.ano, placa: v.placa, km: v.km } : { marca: '', modelo: '', ano: '', placa: '', km: '' },
    cliente: { nome: '', tel: '' }, data: hoje(), status: 'orcamento', relato: '', diag: '', itens: [{ tipo: 'mo', d: 'Diagnóstico', q: 1, v: 0 }], desc: 0, validade: 7, obs: '', lancada: false };
  l.push(o); salvaOrdens(l); location.hash = 'os-' + o.id;
}
function telaOrdens() {
  const l = ordens().sort((a, b) => b.num - a.num);
  return `<section class="band faixa"><div class="in"><h1>Ordens de serviço</h1><p>Monte orçamentos e ordens de serviço, imprima ou salve em PDF e envie ao cliente.</p>
  <div class="acoes"><button class="btn" id="novaos">Nova ordem de serviço</button><button class="btn sec" id="dadosofi">Dados da oficina</button></div></div></section>
  <section class="band"><div class="in">${l.length ? `<div class="grade">${l.map((o, i) => `<a class="card" style="--i:${i}" href="#os-${o.id}"><span class="tag">Nº ${numOS(o)} · ${fmtData(o.data)}</span><h3>${esc(o.cliente.nome || 'Cliente não informado')}</h3><p>${esc([o.veic.marca, o.veic.modelo, o.veic.placa].filter(Boolean).join(' · ') || 'Veículo não informado')}</p><div class="selos"><span class="selo st-${o.status}">${ST_OS[o.status]}</span><span class="selo">${BRL(totais(o).total)}</span></div></a>`).join('')}</div>`
    : '<div class="vaziog"><h3>Nenhuma ordem de serviço ainda</h3><p>Crie a primeira aqui ou pela página de um veículo da sua garagem, que já preenche os dados do carro.</p></div>'}
  <p class="peca" style="margin-top:18px">As ordens ficam salvas neste navegador, junto com a garagem, e entram no backup.</p></div></section>`;
}
function linhaItem(it, i) {
  return `<tr data-i="${i}"><td><select data-f="tipo" aria-label="Tipo"><option value="peca"${it.tipo === 'peca' ? ' selected' : ''}>Peça</option><option value="mo"${it.tipo === 'mo' ? ' selected' : ''}>Mão de obra</option></select></td>
  <td><input data-f="d" value="${esc(it.d)}" aria-label="Descrição" placeholder="Descrição"></td><td><input data-f="q" type="number" min="0" step="any" value="${it.q}" aria-label="Quantidade" inputmode="decimal"></td>
  <td><input data-f="v" type="number" min="0" step="0.01" value="${it.v}" aria-label="Valor unitário" inputmode="decimal"></td><td class="sub">${BRL(it.q * it.v)}</td><td><button class="link" data-rmit="${i}" aria-label="Remover item">remover</button></td></tr>`;
}
function docOS(o) {
  const f = oficina(), tt = totais(o);
  return `<div class="doc-cab"><div><h2>${esc(f.nome || 'Oficina')}</h2><p>${esc([f.doc, f.tel, f.end].filter(Boolean).join(' · '))}</p></div><div class="doc-num"><b>${o.status === 'orcamento' ? 'Orçamento' : 'Ordem de serviço'} nº ${numOS(o)}</b><span>${fmtData(o.data)}</span></div></div>
  <div class="doc-grid"><div><h4>Cliente</h4><p>${esc(o.cliente.nome || '—')}<br>${esc(o.cliente.tel || '')}</p></div><div><h4>Veículo</h4><p>${esc([o.veic.marca, o.veic.modelo, o.veic.ano].filter(Boolean).join(' ') || '—')}<br>${o.veic.placa ? 'Placa ' + esc(o.veic.placa) + ' · ' : ''}${o.veic.km ? fmtKm(+o.veic.km) : ''}</p></div></div>
  ${o.relato ? `<h4>Reclamação do cliente</h4><p>${esc(o.relato)}</p>` : ''}${o.diag ? `<h4>Diagnóstico</h4><p>${esc(o.diag)}</p>` : ''}
  <table class="doc-tab"><thead><tr><th>Descrição</th><th>Tipo</th><th>Qtd.</th><th>Unitário</th><th>Total</th></tr></thead><tbody>${o.itens.filter(i => i.d || i.v).map(i => `<tr><td>${esc(i.d)}</td><td>${i.tipo === 'peca' ? 'Peça' : 'Mão de obra'}</td><td>${String(i.q).replace('.', ',')}</td><td>${BRL(i.v)}</td><td>${BRL(i.q * i.v)}</td></tr>`).join('')}</tbody></table>
  <div class="doc-tot"><span>Peças ${BRL(tt.pecas)}</span><span>Mão de obra ${BRL(tt.mo)}</span>${+o.desc ? `<span>Desconto ${BRL(o.desc)}</span>` : ''}<b>Total ${BRL(tt.total)}</b></div>
  ${o.status === 'orcamento' ? `<p>Orçamento válido por ${o.validade} dias.</p>` : ''}${o.obs ? `<p>${esc(o.obs)}</p>` : ''}${f.garantia ? `<p class="peca">${esc(f.garantia)}</p>` : ''}
  <div class="doc-ass"><span>Assinatura do cliente</span><span>Responsável técnico</span></div>`;
}
function textoOS(o) {
  const tt = totais(o);
  return `${o.status === 'orcamento' ? 'Orçamento' : 'Ordem de serviço'} nº ${numOS(o)}${oficina().nome ? ' · ' + oficina().nome : ''}\n${[o.veic.marca, o.veic.modelo, o.veic.ano].filter(Boolean).join(' ')}${o.veic.placa ? ' · ' + o.veic.placa : ''}\n\n${o.diag ? 'Diagnóstico: ' + o.diag + '\n\n' : ''}${o.itens.filter(i => i.d).map(i => `• ${i.d}${i.q != 1 ? ' (' + String(i.q).replace('.', ',') + 'x)' : ''}: ${BRL(i.q * i.v)}`).join('\n')}\n${+o.desc ? 'Desconto: ' + BRL(o.desc) + '\n' : ''}Total: ${BRL(tt.total)}${o.status === 'orcamento' ? '\nVálido por ' + o.validade + ' dias.' : ''}`;
}
function telaOS(id) {
  const o = ordens().find(x => x.id === id); if (!o) return telaOrdens();
  const tt = totais(o); const v = o.vid && garagem().find(x => x.id === o.vid);
  const lidos = scan.res ? [...scan.res.armazenados, ...scan.res.pendentes] : [];
  const tel = String(o.cliente.tel || '').replace(/\D/g, '');
  return `<section class="band faixa nao-imprime"><div class="in"><p class="migalha"><a href="#ordens">Ordens de serviço</a>${v ? ` · <a href="#g-${v.id}">${esc(v.apelido || v.modelo)}</a>` : ''}</p>
  <h1>${o.status === 'orcamento' ? 'Orçamento' : 'Ordem de serviço'} nº ${numOS(o)}</h1>
  <div class="chips" id="stos">${Object.entries(ST_OS).map(([k, n]) => `<button class="chip" data-st="${k}" aria-pressed="${o.status === k}">${n}</button>`).join('')}</div>
  <div class="acoes"><button class="btn" id="imprimir">Imprimir ou salvar PDF</button>${tel.length >= 10 ? `<a class="btn sec" href="https://wa.me/${tel.length <= 11 ? '55' + tel : tel}?text=${encodeURIComponent(textoOS(o))}" target="_blank" rel="noopener">Enviar por WhatsApp</a>` : ''}<button class="btn sec" id="copiaos">Copiar texto</button>
  ${o.status === 'concluida' && v && !o.lancada ? '<button class="btn sec" id="lancaos">Lançar no histórico do veículo</button>' : ''}${o.lancada ? '<span class="selo ok">Lançada no histórico</span>' : ''}<button class="btn sec perigo" id="delos">Excluir</button></div><p class="peca" id="osmsg" role="status">${oficina().nome ? '' : 'O cabeçalho do PDF está sem o nome da oficina. <button class="link" id="dadosofi">Preencher dados da oficina</button>'}</p></div></section>
  <section class="band nao-imprime"><div class="in duas"><form id="fos" class="osform" autocomplete="off">
    <h2>Cliente e veículo</h2><div class="campos">
    ${campo('c_nome', 'Nome do cliente', '', o.cliente.nome)}${campo('c_tel', 'Telefone com DDD', 'type="tel" inputmode="tel"', o.cliente.tel)}${campo('data', 'Data', 'type="date"', o.data)}
    ${campo('v_marca', 'Marca', 'list="lmarcas2"', o.veic.marca)}${campo('v_modelo', 'Modelo', '', o.veic.modelo)}${campo('v_ano', 'Ano', 'type="number" inputmode="numeric"', o.veic.ano)}${campo('v_placa', 'Placa', 'maxlength="8"', o.veic.placa)}${campo('v_km', 'Km', 'type="number" inputmode="numeric"', o.veic.km)}</div>
    <datalist id="lmarcas2">${Object.keys(K.marcas).map(m => `<option value="${esc(m)}">`).join('')}</datalist>
    <h2>Problema e diagnóstico</h2>
    <label class="campo"><span>Reclamação do cliente</span><textarea name="relato" rows="2">${esc(o.relato)}</textarea></label>
    <label class="campo"><span>Diagnóstico</span><textarea name="diag" rows="3">${esc(o.diag)}</textarea></label>
    ${lidos.length ? `<button type="button" class="chip" id="poecod">Inserir códigos lidos: ${lidos.join(', ')}</button>` : ''}
    <h2>Peças e mão de obra</h2>
    <div class="scroll"><table class="itos"><thead><tr><th>Tipo</th><th>Descrição</th><th>Qtd.</th><th>Unitário</th><th>Total</th><th></th></tr></thead><tbody id="itos">${o.itens.map(linhaItem).join('')}</tbody></table></div>
    <div class="acoes"><button type="button" class="btn sec" data-addit="peca">Adicionar peça</button><button type="button" class="btn sec" data-addit="mo">Adicionar mão de obra</button></div>
    <div class="campos" style="margin-top:12px">${campo('desc', 'Desconto em R$', 'type="number" min="0" step="0.01" inputmode="decimal"', o.desc)}${campo('validade', 'Validade do orçamento (dias)', 'type="number" min="1"', o.validade)}</div>
    <label class="campo"><span>Observações</span><textarea name="obs" rows="2">${esc(o.obs)}</textarea></label>
  </form><aside><div class="totos" id="totos">${painelTotal(tt)}</div></aside></div></section>
  <section class="so-imprime"><div class="doc" id="docos">${docOS(o)}</div></section>`;
}
const painelTotal = tt => `<div><span>Peças</span><b>${BRL(tt.pecas)}</b></div><div><span>Mão de obra</span><b>${BRL(tt.mo)}</b></div><div class="t"><span>Total</span><b>${BRL(tt.total)}</b></div>`;
function salvaFormOS() {
  const f = $('#fos'); if (!f) return; const id = location.hash.slice(4);
  const fd = Object.fromEntries(new FormData(f).entries());
  const o = mudaOS(id, o => {
    o.cliente = { nome: fd.c_nome.trim(), tel: fd.c_tel.trim() }; o.data = fd.data || o.data;
    o.veic = { marca: fd.v_marca.trim(), modelo: fd.v_modelo.trim(), ano: fd.v_ano, placa: fd.v_placa.trim().toUpperCase(), km: fd.v_km };
    o.relato = fd.relato; o.diag = fd.diag; o.desc = Math.max(0, +fd.desc || 0); o.validade = Math.max(1, +fd.validade || 7); o.obs = fd.obs;
    o.itens = [...f.querySelectorAll('#itos tr')].map(tr => ({ tipo: tr.querySelector('[data-f=tipo]').value, d: tr.querySelector('[data-f=d]').value, q: Math.max(0, +tr.querySelector('[data-f=q]').value || 0), v: Math.max(0, +tr.querySelector('[data-f=v]').value || 0) }));
  });
  if (!o) return;
  f.querySelectorAll('#itos tr').forEach((tr, i) => tr.querySelector('.sub').textContent = BRL(o.itens[i].q * o.itens[i].v));
  $('#totos').innerHTML = painelTotal(totais(o)); $('#docos').innerHTML = docOS(o);
}

// ---------- diálogos ----------
const dlg = $('#dlg');
let aoEnviar = null;
function abrir(titulo, corpo, botao, fn) {
  dlg.innerHTML = `<form method="dialog" id="fdlg"><h2 id="dlgt">${titulo}</h2>${corpo}<div class="acoes"><button class="btn" value="ok">${botao}</button><button class="btn sec" value="cancel" formnovalidate>Cancelar</button></div></form>`;
  aoEnviar = fn; dlg.showModal();
  const f = dlg.querySelector('input,select'); if (f) f.focus();
}
dlg.addEventListener('submit', e => {
  if (e.submitter && e.submitter.value === 'cancel') { e.preventDefault(); dlg.close(); return; }
  e.preventDefault();
  const fd = Object.fromEntries(new FormData(e.target).entries());
  fd._itens = [...e.target.querySelectorAll('input[name=itens]:checked')].map(i => i.value);
  const erro = aoEnviar && aoEnviar(fd, e.target);
  if (erro) { let p = dlg.querySelector('.erro'); if (!p) { p = document.createElement('p'); p.className = 'erro'; p.setAttribute('role', 'alert'); e.target.querySelector('.acoes').before(p); } p.textContent = erro; return; }
  dlg.close(); rota();
});
dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
const campo = (id, rot, attrs = '', val = '') => `<label class="campo"><span>${rot}</span><input id="${id}" name="${id}" value="${esc(val)}" ${attrs}></label>`;
function catModelos(marca) { const k = Object.keys(K.marcas).find(x => norm(x) === norm(marca)); return k ? K.marcas[k] : []; }
function catAnos(marca, modelo) { const m = catModelos(marca).find(x => norm(x[0]) === norm(String(modelo).split(' ')[0]) || norm(x[0]) === norm(modelo)); if (!m) return null; const fim = m[2] || K.atual; const l = []; for (let a = fim; a >= m[1]; a--) l.push(a); return { de: m[1], ate: m[2], l }; }
function geracao(marca, modelo, ano) {
  const k = Object.keys(K.marcas).find(x => norm(x) === norm(marca)); const m = k && catModelos(k).find(x => norm(x[0]) === norm(String(modelo).split(' ')[0]) || norm(x[0]) === norm(modelo));
  const g = m && (K.geracoes || {})[k + '|' + m[0]]; if (!g) return '';
  if (!ano) return g.map(x => `${x[0]} (${x[1]}–${x[2] || 'hoje'})`).join(', ');
  return g.filter(x => +ano >= x[1] && +ano <= (x[2] || K.atual)).map(x => x[0]).join(' ou ');
}
function opcoesModelo(marca) { return catModelos(marca).map(m => `<option value="${esc(m[0])}">${m[1]}–${m[2] || 'hoje'}</option>`).join(''); }
function opcoesAno(marca, modelo) { const r = catAnos(marca, modelo); return r ? r.l.map(a => `<option value="${a}">`).join('') : ''; }
function formVeiculo(v = {}) {
  const marcas = Object.keys(K.marcas).sort((a, b) => a.localeCompare(b));
  return `<div class="campos">
  <label class="campo"><span>Marca</span><input name="marca" id="fmarca" list="lmarcas" value="${esc(v.marca || '')}" required autocomplete="off" placeholder="Ex.: Chevrolet"><datalist id="lmarcas">${marcas.map(m => `<option value="${esc(m)}">`).join('')}</datalist></label>
  <label class="campo"><span>Modelo</span><input name="modelo" id="fmodelo" list="lmods" value="${esc(v.modelo || '')}" required autocomplete="off" placeholder="Escolha ou digite"><datalist id="lmods">${opcoesModelo(v.marca || '')}</datalist></label>
  <label class="campo"><span>Ano-modelo</span><input name="ano" id="fano" list="lanos" type="number" min="1950" max="2100" inputmode="numeric" value="${esc(v.ano || '')}" autocomplete="off"><datalist id="lanos">${opcoesAno(v.marca || '', v.modelo || '')}</datalist><small class="peca" id="dano">${v.marca && v.modelo && catAnos(v.marca, v.modelo) ? 'Vendido no Brasil de ' + catAnos(v.marca, v.modelo).de + (catAnos(v.marca, v.modelo).ate ? ' a ' + catAnos(v.marca, v.modelo).ate : ' até hoje') + ' (aprox.)' : ''}</small></label>
  ${campo('apelido', 'Apelido (opcional)', 'placeholder="Ex.: Carro do João"', v.apelido)}
  ${campo('placa', 'Placa (opcional)', 'maxlength="8" autocapitalize="characters"', v.placa)}
  ${v.id ? '' : campo('km', 'Quilometragem atual', 'type="number" min="0" required inputmode="numeric"', '')}
  ${v.id ? '' : `<p class="peca full">Base para calcular as próximas revisões: a última revisão feita. Se nunca fez, use a data e o km da compra.</p>${campo('bkm', 'Km da última revisão', 'type="number" min="0" required inputmode="numeric"', '')}${campo('bdata', 'Data da última revisão', 'type="date" required', '')}`}</div>`;
}
dlg.addEventListener('input', e => {
  if (e.target.id === 'fmarca') { $('#lmods').innerHTML = opcoesModelo(e.target.value); }
  if (e.target.id === 'fmarca' || e.target.id === 'fmodelo') {
    const mk = $('#fmarca').value, md = $('#fmodelo').value; $('#lanos').innerHTML = opcoesAno(mk, md);
  }
  if (['fmarca', 'fmodelo', 'fano'].includes(e.target.id)) {
    const mk = $('#fmarca').value, md = $('#fmodelo').value, an = $('#fano').value; const r = catAnos(mk, md); const g = geracao(mk, md, an);
    $('#dano').textContent = r ? `Vendido no Brasil de ${r.de}${r.ate ? ' a ' + r.ate : ' até hoje'} (aprox.)${g ? (an ? ' · ' + g : ' · gerações: ' + g) : ''}` : '';
  }
});
function cadastrar(pre = {}) {
  abrir('Cadastrar veículo', formVeiculo(pre), 'Cadastrar', fd => {
    const km = +fd.km, bkm = +fd.bkm;
    if (bkm > km) return 'O km da última revisão não pode ser maior que o km atual.';
    if (fd.bdata > hoje()) return 'A data da última revisão não pode estar no futuro.';
    const r = catAnos(fd.marca, fd.modelo); if (r && fd.ano && (+fd.ano < r.de || +fd.ano > (r.ate || K.atual))) return `Esse modelo foi vendido no Brasil de ${r.de}${r.ate ? ' a ' + r.ate : ' até hoje'}. Confira o ano-modelo.`;
    const v = { id: novoId(), apelido: fd.apelido.trim(), marca: fd.marca.trim(), modelo: fd.modelo.trim(), ano: fd.ano, placa: fd.placa.trim().toUpperCase(), km, kmEm: hoje(), base: { km: bkm, data: fd.bdata }, itens: ITENS.map(([id, n, k, m]) => ({ id, n, km: k, meses: m })), hist: [] };
    const g = garagem(); g.push(v); salvaGaragem(g);
    history.replaceState(null, '', '#g-' + v.id);
  });
}
function mudaVeic(id, fn) { const g = garagem(); const v = g.find(x => x.id === id); if (v) { fn(v, g); salvaGaragem(g); } }

// ---------- menu ----------
const topo = $('.top'), nav = $('#nav'), ind = $('#ind');
function moveIndicador() {
  let a = nav.querySelector('a.on'); const mb = $('#maisbtn');
  const dentro = a && a.closest('.maislista'); mb.classList.toggle('on', !!dentro);
  if (!a || getComputedStyle($('#menu')).display !== 'none') { ind.style.opacity = 0; return; }
  if (dentro) a = mb;
  const x = a.getBoundingClientRect().left - nav.getBoundingClientRect().left;
  ind.style.opacity = 1; ind.style.width = a.offsetWidth + 'px'; ind.style.transform = `translateX(${x}px)`;
}
const fechaMais = () => { $('#mais').classList.remove('aberto'); $('#maisbtn').setAttribute('aria-expanded', 'false'); };
const fechaMenu = () => { topo.classList.remove('aberto'); $('#menu').setAttribute('aria-expanded', 'false'); fechaMais(); };
$('#maisbtn').addEventListener('click', () => { const ab = $('#mais').classList.toggle('aberto'); $('#maisbtn').setAttribute('aria-expanded', ab); if (ab) $('#maislista a').focus({ preventScroll: true }); });
document.addEventListener('click', e => { if (!e.target.closest('#mais')) fechaMais(); });
$('#menu').addEventListener('click', () => { const ab = topo.classList.toggle('aberto'); $('#menu').setAttribute('aria-expanded', ab); });
$('#veu').addEventListener('click', fechaMenu);
nav.addEventListener('click', e => { if (e.target.closest('a')) fechaMenu(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') fechaMenu(); });
const roIndicador = new ResizeObserver(moveIndicador); roIndicador.observe(nav);

// ---------- carro 3D ----------
const carregar = src => new Promise((ok, falha) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => falha(new Error(src)); document.head.append(s); });
let tresPronto = null;
const libs3D = () => tresPronto || (tresPronto = carregar('https://cdn.jsdelivr.net/npm/three@0.147.0/build/three.min.js')
  .then(() => carregar('https://cdn.jsdelivr.net/npm/three@0.147.0/examples/js/controls/OrbitControls.js')).then(() => carregar('carro3d.js'))
  .catch(e => { tresPronto = null; throw e; }));
let busca3D = '';
function lista3D() {
  const q = norm(busca3D).trim();
  return B.sistemas.map(s => { const l = D.componentes.filter(c => c.sis === s && (!q || norm(c.n + ' ' + c.d + ' ' + c.sis).includes(q))); return l.length ? `<h4>${esc(s)}</h4><div class="pecas">${l.map(c => `<button class="peca3d" data-c="${c.id}">${esc(c.n)}</button>`).join('')}</div>` : ''; }).join('') || '<p class="vazio">Nenhuma peça com esse nome.</p>';
}
function info3D(id) {
  const c = D.componentes.find(x => x.id === id);
  if (!c) return `<h3>Toque numa peça</h3><p>Arraste para girar, use a roda do mouse ou o gesto de pinça para aproximar. Toque numa peça no carro ou na lista para destacá-la.</p><h4>Ver um sistema funcionando</h4><div class="chips">${Object.entries(D.fluxos).map(([k, f]) => `<button class="chip" data-fluxo="${k}"><i class="pt" style="background:${f.cor}"></i>${esc(f.n)}</button>`).join('')}</div>`;
  const f = c.f && D.fluxos[c.f];
  return `<span class="tag">${esc(c.sis)}</span><h3>${esc(c.n)}</h3><p>${esc(c.d)}</p>
  <h4>Quando falha</h4><p>${esc(c.fal)}</p>
  ${f ? `<p class="fluxo"><i class="pt" style="background:${f.cor}"></i>${esc(f.d)}</p>` : ''}
  ${c.s.length ? `<h4>Diagnóstico</h4><ul>${c.s.filter(sint).map(s => `<li><a class="seta" href="#s-${s}">${esc(sint(s).t)}</a></li>`).join('')}</ul>` : ''}
  ${CIRC_PECA[c.id] ? `<h4>Circuito elétrico</h4><p><a class="seta" href="#e-${CIRC_PECA[c.id]}">Ver o diagrama animado: ${esc(Eletrica.C[CIRC_PECA[c.id]].n)}</a></p>` : ''}
  ${c.p.length ? `<h4>Desmontar e montar</h4><ul>${c.p.map(p => C.procedimentos.find(x => x.id === p)).filter(Boolean).map(p => `<li><a class="seta" href="#p-${p.id}">${esc(p.t)}</a></li>`).join('')}</ul>` : ''}
  <button class="btn sec" data-limpar3d>Ver o carro inteiro</button>`;
}
function tela3D() {
  return `<section class="band tres"><div class="in"><h1>Carro 3D</h1><p>Modelo esquemático de um carro de passeio com motor dianteiro transversal, como a maioria da frota brasileira. A posição exata das peças muda de modelo para modelo.</p></div>
  <div class="in palco3d"><div class="cena" id="cena"><span class="rot3d" hidden></span><div class="carregando" id="car3d">Carregando o modelo 3D…</div>
    <div class="ctl3d"><button class="chip" id="t-raio" aria-pressed="true">Raio-X</button><button class="chip" id="t-giro" aria-pressed="false">Girar</button>
    ${[['tres', '3/4'], ['lado', 'Lado'], ['frente', 'Frente'], ['cima', 'Cima'], ['baixo', 'Por baixo']].map(v => `<button class="chip" data-vista="${v[0]}">${v[1]}</button>`).join('')}</div></div>
  <aside class="painel3d"><div class="info3d" id="info3d">${info3D(null)}</div>
  <div class="busca"><input type="search" id="q3d" value="${esc(busca3D)}" placeholder="Buscar peça: bomba, sonda, radiador…" aria-label="Buscar peça"></div><div id="l3d">${lista3D()}</div></aside></div></section>`;
}
function escolhe3D(id) {
  if (window.Carro3D && Carro3D.ativo()) Carro3D.selecionar(id);
  const i = $('#info3d'); if (i) { i.innerHTML = info3D(id); i.classList.remove('troca'); void i.offsetWidth; i.classList.add('troca'); }
  document.querySelectorAll('.peca3d').forEach(b => b.setAttribute('aria-pressed', b.dataset.c === id));
  history.replaceState(null, '', id ? '#c-' + id : '#carro3d');
  const pn = $('.painel3d'); if (pn && pn.scrollTop) pn.scrollTo({ top: 0, behavior: 'smooth' });
  if (id && matchMedia('(max-width: 900px)').matches) $('#cena').scrollIntoView({ behavior: 'smooth', block: 'start' });
}
function monta3D(id) {
  libs3D().then(() => {
    const cena = $('#cena'); if (!cena) return;
    try { Carro3D.iniciar(cena, D, escolhe3D); } catch (e) { $('#car3d').textContent = 'Este navegador não conseguiu abrir o 3D (WebGL desativado).'; return; }
    $('#car3d').remove();
    const calma = matchMedia('(prefers-reduced-motion: reduce)').matches; $('#t-giro').setAttribute('aria-pressed', !calma);
    if (id) escolhe3D(id);
  }).catch(() => { const c = $('#car3d'); if (c) c.textContent = 'Não foi possível carregar o 3D. Verifique a internet e recarregue.'; });
}

// ---------- diagramas elétricos ----------
const ele = { c: 'partida', est: {}, def: '', pt: null, el: null, des: null, tent: 0, acertou: false, msg: '' };
let eleTimer = null;
const CIRC_SINT = { 'nao-gira': 'partida', 'gira-nao-pega': 'bomba', 'superaquecimento': 'ventoinha', 'bateria-carga': 'carga' };
const CIRC_PECA = { partida: 'partida', bateria: 'carga', alternador: 'carga', bomba: 'bomba', ventoinha: 'ventoinha' };
const circ = () => Eletrica.C[ele.c];
const noDesafio = () => ele.des != null && !ele.acertou;
const defAtivo = () => { const c = circ(); const d = ele.des != null ? c.def[ele.des] : ele.def !== '' ? c.def[+ele.def] : null; return d && { id: d[0], t: d[1], n: d[2] }; };
const fmtV = v => (Math.abs(v) < 0.05 ? 0 : v).toFixed(1).replace('.', ',') + ' V';
const elDe = (c, id) => c.lacos.flatMap(l => l.el).find(e => e.id === id);
function explicaV(v) {
  if (v > 13) return 'Tensão de carga: o alternador está gerando e a tensão chega até aqui.';
  if (v > 10.5) return 'Tensão de bateria chegando até este ponto. Se a carga depois dele não funciona, o defeito está mais adiante, ou a corrente não está passando (circuito aberto depois).';
  if (v > 1.5) return 'Tensão parcial: parte da tensão ficou num mau contato, numa bateria fraca ou numa carga antes deste ponto. Compare com o ponto anterior para achar onde ela cai.';
  return 'Perto de 0 V: este ponto está ligado à massa, ou o circuito está aberto antes dele. Se deveria ter tensão aqui, volte ponto a ponto até achar onde ela some.';
}
function statusEle(c, r) {
  const linhas = c.lacos.flatMap(l => l.el).filter(e => e.t === 'carga').map(e => {
    const p = r[e.id].p || 0; const cl = p > 0.8 ? 'ok' : p > 0.05 ? 'meio' : 'off';
    const t = e.sim === 'luz' ? (p > 0.5 ? 'acesa' : p > 0.05 ? 'acesa fraca' : 'apagada') : e.sim === 'bobina' ? (p > 0.6 ? 'energizada (relé estala)' : p > 0.05 ? 'fraca, relé pode não fechar' : 'sem energia') : (p > 0.8 ? 'funcionando' : p > 0.05 ? 'girando devagar' : 'sem funcionar');
    return `<li class="${cl}"><i></i><b>${esc(e.n)}</b><span>${t}</span></li>`;
  });
  if (c === Eletrica.C.carga) linhas.push(`<li class="${r.gera ? 'ok' : 'off'}"><i></i><b>Alternador</b><span>${r.gera ? 'carregando' : ele.est.motor ? 'não carrega' : 'parado'}</span></li>`);
  return `<ul class="st-ele">${linhas.join('')}</ul>`;
}
function leituraEle(c, r) {
  const desafio = noDesafio();
  if (ele.pt) {
    const [lid, i] = ele.pt.split(':'); const l = c.lacos.find(x => x.id === lid); const v = r['laco:' + lid].nos[+i];
    return `<div class="multi"><div class="visor" aria-live="polite"><small>V DC</small><b>${fmtV(v)}</b></div><h4>Ponto ${String.fromCharCode(65 + +i)}<small>${esc(l.n)}</small></h4><p class="peca larga">Entre ${esc(l.el[+i].n)} e ${esc(l.el[+i + 1].n)}. Ponta vermelha aqui, ponta preta no negativo da bateria.</p><p class="larga">${explicaV(v)}</p></div>`;
  }
  if (ele.el) {
    const e = elDe(c, ele.el); const s = r[e.id];
    const med = e.t === 'fonte' ? `Nos polos: <b>${fmtV(s.vout)}</b>` : e.t === 'massa' ? `Na massa: <b>${fmtV(s.vin)}</b>` : e.t === 'alt' ? `No terminal L: <b>${fmtV(s.vin)}</b>` : `Entrada: <b>${fmtV(s.vin)}</b> · Saída: <b>${fmtV(s.vout)}</b> · Queda: <b>${fmtV(Math.max(0, s.vin - s.vout))}</b>`;
    return `<div class="multi comp"><div><h4>${esc(e.n)}</h4>${e.i ? `<p>${esc(e.i)}</p>` : ''}<p class="medida">${med}</p>${e.tst ? `<p class="peca"><b>Como testar:</b> ${esc(e.tst)}</p>` : ''}
      ${desafio && e.t !== 'massa' ? '<button class="btn" id="chuta">O defeito está aqui</button>' : ''}</div></div>`;
  }
  return `<div class="multi vazio-m"><div class="visor"><small>V DC</small><b>– – –</b></div><p class="larga">Toque num ponto <b>A, B, C…</b> do fio para medir com o multímetro, ou num componente para ver as tensões dos dois lados e como testar.</p></div>`;
}
function ladoEle(c, r) {
  const d = defAtivo();
  let des = '';
  if (ele.des != null) {
    des = ele.acertou ? `<div class="desafio ok" role="status"><b>Acertou${ele.tent ? ` em ${ele.tent + 1} tentativas` : ' de primeira'}!</b> ${esc(d.n)}. As cores do circuito voltaram: veja onde a tensão some ou cai.</div><div class="acoes-e"><button class="btn" id="desnovo">Novo desafio</button><button class="btn sec" id="dessai">Sair do desafio</button></div>`
      : `<div class="desafio" role="status"><b>Desafio:</b> há um defeito escondido neste circuito. Acione os comandos, observe o que funciona e meça os pontos. Quando achar, toque no componente e em “O defeito está aqui”.${ele.msg ? `<p class="erro-d">${esc(ele.msg)}</p>` : ''}</div><div class="acoes-e"><button class="btn sec" id="desmostra">Desistir e mostrar</button></div>`;
  }
  return `<h3>O que está acontecendo</h3>${statusEle(c, r)}
  <h3>Multímetro</h3>${leituraEle(c, r)}
  <h3>Defeitos</h3>
  ${ele.des != null ? des : `<label class="campo"><span>Simular um defeito</span><select id="eledef"><option value="">Sem defeito (circuito bom)</option>${c.def.map((x, i) => `<option value="${i}"${ele.def === String(i) ? ' selected' : ''}>${esc(x[2])}</option>`).join('')}</select></label>
  ${d ? `<p class="peca">Defeito ativo: <b>${esc(d.n)}</b>. Acione o circuito e meça para ver como ele aparece.</p>` : ''}
  <button class="btn" id="desafio">Modo desafio: ache o defeito</button>`}`;
}
function diagEle(c, r) {
  const cego = noDesafio();
  return Eletrica.desenha(c, r, { sel: ele.pt, el: ele.el, cego, est: ele.est });
}
function acoesEle(c) {
  return c.acoes.map(a => `<button class="chip interr" data-acao="${a[0]}" aria-pressed="${!!ele.est[a[0]]}"><i></i>${esc(a[1])}</button>`).join('') + (c === Eletrica.C.bomba && ele.est.priming ? '<span class="dica-e">A ECU liga a bomba por uns 3 segundos para pressurizar a linha…</span>' : '');
}
function telaEletrica(k) {
  if (k && Eletrica.C[k] && k !== ele.c) Object.assign(ele, { c: k, est: {}, def: '', pt: null, el: null, des: null, tent: 0, acertou: false, msg: '' });
  const c = circ(); const r = Eletrica.simula(c, ele.est, defAtivo());
  return `<section class="band"><div class="in">
  <h1>Diagramas elétricos</h1>
  <p>Circuitos genéricos que se repetem em quase todo carro. Acione os comandos e veja a corrente passar, meça com o multímetro virtual e simule defeitos para aprender a achar onde a tensão some. Cores dos fios e números de pinos mudam de montadora para montadora: confira sempre no diagrama do modelo.</p>
  <div class="chips circs">${Object.entries(Eletrica.C).map(([id, x]) => `<a class="chip" href="#e-${id}" aria-pressed="${id === ele.c}">${esc(x.n)}</a>`).join('')}</div>
  <div class="ele-grade"><div class="ele-quadro">
    <h2>${esc(c.n)}</h2><p>${esc(c.d)}</p>
    <div class="chips" id="eleacoes">${acoesEle(c)}</div>
    <p class="arraste" aria-hidden="true">Arraste o diagrama para os lados para ver o circuito inteiro.</p>
    <div class="scroll diag-wrap" id="elediag">${diagEle(c, r)}</div>
    <p class="legenda-e" id="eleleg">${legendaEle()}</p>
  </div><aside class="ele-lado" id="elelado">${ladoEle(c, r)}</aside></div>
  </div></section>`;
}
const legendaEle = () => noDesafio() ? '<span>No desafio as cores dos fios ficam escondidas: use o multímetro, como na oficina.</span>' : '<span><i class="lg alta"></i>Tensão de bateria</span><span><i class="lg media"></i>Tensão parcial (queda)</span><span><i class="lg baixa"></i>Perto de 0 V (massa)</span><span><i class="lg corre"></i>Corrente passando</span>';
function redesenhaEle() {
  const c = circ(); const r = Eletrica.simula(c, ele.est, defAtivo());
  const d = $('#elediag'); if (!d) return;
  const sx = d.scrollLeft; d.innerHTML = diagEle(c, r); d.scrollLeft = sx;
  $('#eleacoes').innerHTML = acoesEle(c); $('#elelado').innerHTML = ladoEle(c, r); $('#eleleg').innerHTML = legendaEle();
  const m = $('#elelado .multi'); if (m) { m.classList.remove('troca'); void m.offsetWidth; m.classList.add('troca'); }
}
function acaoEle(k) {
  const on = !ele.est[k]; ele.est[k] = on;
  if (on && (k === 'gira' || k === 'motor')) ele.est.ign = true;
  if (!on && k === 'ign') { ele.est.gira = false; ele.est.motor = false; }
  if (ele.c === 'bomba' && (k === 'ign' || k === 'gira')) {
    clearTimeout(eleTimer); ele.est.priming = !!ele.est.ign && k === 'ign' && on;
    if (ele.est.priming) eleTimer = setTimeout(() => { ele.est.priming = false; if (location.hash.startsWith('#e')) redesenhaEle(); }, 3000);
  }
  redesenhaEle();
}
function cliqueEle(e) {
  if (!$('#elediag')) return false;
  const a = e.target.closest('[data-acao]'); if (a) { acaoEle(a.dataset.acao); return true; }
  const p = e.target.closest('[data-pt]'); if (p) { ele.pt = ele.pt === p.dataset.pt ? null : p.dataset.pt; ele.el = null; redesenhaEle(); return true; }
  const el = e.target.closest('[data-el]'); if (el) { ele.el = ele.el === el.dataset.el ? null : el.dataset.el; ele.pt = null; redesenhaEle(); return true; }
  const id = e.target.id;
  if (id === 'desafio' || id === 'desnovo') { const n = circ().def.length; let i; do { i = Math.floor(Math.random() * n); } while (n > 1 && i === ele.des); Object.assign(ele, { des: i, def: '', tent: 0, acertou: false, msg: '', pt: null, el: null, est: {} }); redesenhaEle(); return true; }
  if (id === 'dessai') { Object.assign(ele, { des: null, acertou: false, msg: '', pt: null, el: null }); redesenhaEle(); return true; }
  if (id === 'desmostra') { ele.acertou = true; ele.tent = -1; redesenhaEle(); $('#elelado .desafio').innerHTML = `<b>O defeito era:</b> ${esc(defAtivo().n)}. Veja nas cores onde a tensão some ou cai.`; return true; }
  if (id === 'chuta') {
    const alvo = ele.el === 'bat2' ? 'bat' : ele.el;
    if (alvo === defAtivo().id) { ele.acertou = true; ele.msg = ''; } else { ele.tent++; ele.msg = `${elDe(circ(), ele.el).n}: o defeito não está aqui. Meça antes e depois e siga por onde a tensão some.`; }
    redesenhaEle(); return true;
  }
  return false;
}

// ---------- roteamento ----------
let ultimaPergunta = '';
function rota() {
  const h = decodeURIComponent(location.hash.slice(1)) || 'inicio';
  let html, ativo = '';
  const eh3d = h === 'carro3d' || h.startsWith('c-');
  if (!(h === 'obd' || h.startsWith('obd-'))) scan.vivo = false;
  if (!eh3d && window.Carro3D && Carro3D.ativo()) Carro3D.parar();
  if (h === 'inicio') html = telaInicio();
  else if (eh3d) { html = tela3D(); ativo = 'carro3d'; }
  else if (h === 'eletrica' || h.startsWith('e-')) { html = telaEletrica(h.slice(2)); ativo = 'eletrica'; }
  else if (h === 'diagnostico') { html = telaDiagnostico(); ativo = h; }
  else if (h.startsWith('s-')) { html = telaSintoma(h.slice(2)); ativo = 'diagnostico'; }
  else if (h === 'modelos') { html = telaModelos(); ativo = h; }
  else if (h.startsWith('v-')) { html = telaModelo(h.slice(2)); ativo = 'modelos'; }
  else if (h === 'garagem') { html = telaGaragem(); ativo = h; }
  else if (h === 'ordens') { html = telaOrdens(); ativo = h; }
  else if (h.startsWith('os-')) { html = telaOS(h.slice(3)); ativo = 'ordens'; }
  else if (h.startsWith('g-')) { html = telaVeiculo(h.slice(2)); ativo = 'garagem'; }
  else if (h === 'obd') { html = telaOBD(''); ativo = 'obd'; }
  else if (h.startsWith('obd-')) { html = telaOBD(h.slice(4)); ativo = 'obd'; }
  else if (h === 'modulos') { html = telaModulos(); ativo = h; }
  else if (h.startsWith('m-')) { html = telaModulo(h.slice(2)); ativo = 'modulos'; }
  else if (h === 'procedimentos') { html = telaProcs(); ativo = h; }
  else if (h.startsWith('p-')) { html = telaProc(h.slice(2)); ativo = 'procedimentos'; }
  else if (h === 'manuais') { html = telaManuais(); ativo = h; }
  else if (h === 'glossario') { html = telaGlossario(); ativo = h; }
  else if (h === 'duvidas') { html = telaDuvidas(ultimaPergunta); ativo = h; }
  else html = telaInicio();
  app.innerHTML = html;
  if (eh3d) monta3D(h.startsWith('c-') ? h.slice(2) : null);
  app.classList.remove('entra'); void app.offsetWidth; app.classList.add('entra');
  nav.querySelectorAll('a').forEach(a => { const on = a.getAttribute('href') === '#' + ativo; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  moveIndicador();
  const t = app.querySelector('h1'); document.title = (t && h !== 'inicio' ? t.textContent + ' · ' : '') + 'Mecânica automotiva';
}
const rotaNova = () => { rota(); window.scrollTo(0, 0); };
const rotaFica = () => { const y = window.scrollY; rota(); window.scrollTo(0, y); app.classList.remove('entra'); };

// ---------- eventos (delegados) ----------
app.addEventListener('click', e => {
  const luz = e.target.closest('.luz'); if (luz) { location.hash = luz.dataset.href; return; }
  if (cliqueEle(e)) return;
  const ob = e.target.closest('[data-obd]');
  if (ob) { const tipo = ob.dataset.obd; scan.msg = ''; acaoScan(async () => { scan.nome = await OBD.conectar(tipo); scan.res = null; scan.vals = {}; scan.tensao = await OBD.tensao().catch(() => null); scan.msg = 'Pronto. Toque em Ler códigos.'; }, 'Conectando ao adaptador…'); return; }
  if (e.target.id === 'obd-ler') { acaoScan(async () => { scan.vivo = false; scan.res = await OBD.codigos(); scan.msg = ''; }, 'Lendo códigos…'); return; }
  if (e.target.id === 'obd-vivo') { scan.vivo = !scan.vivo; redesenhaScan(); if (scan.vivo) laçoVivo(); return; }
  if (e.target.id === 'obd-sair') { scan.vivo = false; OBD.desconectar(); Object.assign(scan, { nome: '', res: null, msg: '', vals: {} }); redesenhaScan(); return; }
  if (e.target.id === 'obd-apagar') {
    abrir('Apagar códigos de falha?', '<p>Isso apaga os códigos e os dados congelados (freeze frame) da ECU e reinicia os monitores de emissões. Anote os códigos antes. Se a causa não foi resolvida, a luz volta a acender.</p><p class="peca">Faça com a ignição ligada e o motor desligado.</p>', 'Apagar', () => {
      setTimeout(() => acaoScan(async () => { scan.vivo = false; const ok = await OBD.apagar(); scan.res = await OBD.codigos(); scan.msg = ok ? 'Códigos apagados.' : 'A ECU não confirmou. Tente com o motor desligado e a ignição ligada.'; }, 'Apagando…'), 0);
    }); return;
  }
  if (e.target.id === 'novaos') { novaOS(null); return; }
  if (e.target.id === 'dadosofi') {
    const f = oficina();
    abrir('Dados da oficina', `<p class="peca">Aparecem no cabeçalho dos orçamentos e ordens de serviço.</p><div class="campos">${campo('nome', 'Nome da oficina', '', f.nome)}${campo('doc', 'CNPJ ou CPF', '', f.doc)}${campo('tel', 'Telefone', 'type="tel"', f.tel)}${campo('end', 'Endereço', '', f.end)}</div><label class="campo"><span>Texto de garantia</span><textarea name="garantia" rows="3">${esc(f.garantia)}</textarea></label>`, 'Salvar', fd => { store.set('oficina', { nome: fd.nome.trim(), doc: fd.doc.trim(), tel: fd.tel.trim(), end: fd.end.trim(), garantia: fd.garantia.trim() }); });
    return;
  }
  const osid = location.hash.startsWith('#os-') ? location.hash.slice(4) : null;
  if (osid) {
    const st = e.target.closest('[data-st]'); if (st) { salvaFormOS(); mudaOS(osid, o => { o.status = st.dataset.st; }); rotaFica(); return; }
    const ad = e.target.closest('[data-addit]'); if (ad) { salvaFormOS(); mudaOS(osid, o => o.itens.push({ tipo: ad.dataset.addit, d: '', q: 1, v: 0 })); rotaFica(); const l = document.querySelectorAll('#itos tr'); l[l.length - 1].querySelector('[data-f=d]').focus(); return; }
    const rm = e.target.closest('[data-rmit]'); if (rm) { e.preventDefault(); salvaFormOS(); mudaOS(osid, o => o.itens.splice(+rm.dataset.rmit, 1)); rotaFica(); return; }
    if (e.target.id === 'poecod') { const ta = $('#fos [name=diag]'); const c = [...scan.res.armazenados, ...scan.res.pendentes].map(x => { const k = achaCodigo(x); return x + (k ? ' (' + k[1] + ')' : ''); }).join('; '); ta.value = (ta.value ? ta.value + '\n' : '') + 'Códigos lidos: ' + c; salvaFormOS(); return; }
    if (e.target.id === 'imprimir') { salvaFormOS(); window.print(); return; }
    if (e.target.id === 'copiaos') { salvaFormOS(); const o = ordens().find(x => x.id === osid); navigator.clipboard.writeText(textoOS(o)).then(() => $('#osmsg').textContent = 'Texto copiado.', () => $('#osmsg').textContent = 'Não foi possível copiar.'); return; }
    if (e.target.id === 'lancaos') { salvaFormOS(); const o = ordens().find(x => x.id === osid); registrarServico(o.vid, { km: o.veic.km, valor: totais(o).total.toFixed(2), obs: 'OS nº ' + numOS(o) + (oficina().nome ? ' · ' + oficina().nome : ''), osId: o.id }); return; }
    if (e.target.id === 'delos') { const o = ordens().find(x => x.id === osid); abrir('Excluir ordem de serviço?', `<p>A ordem nº ${numOS(o)} será apagada deste navegador. Não dá para desfazer.</p>`, 'Excluir', () => { salvaOrdens(ordens().filter(x => x.id !== osid)); history.replaceState(null, '', '#ordens'); }); return; }
  }
  const pc = e.target.closest('[data-c]'); if (pc) { escolhe3D(pc.dataset.c); return; }
  if (e.target.closest('[data-limpar3d]')) { escolhe3D(null); Carro3D.vista('tres'); return; }
  const fx = e.target.closest('[data-fluxo]'); if (fx && window.Carro3D && Carro3D.ativo()) { Carro3D.fluxo(fx.dataset.fluxo); document.querySelectorAll('[data-fluxo]').forEach(b => b.setAttribute('aria-pressed', b === fx)); return; }
  const vs = e.target.closest('[data-vista]'); if (vs && window.Carro3D && Carro3D.ativo()) { Carro3D.vista(vs.dataset.vista); return; }
  if (e.target.id === 't-raio' && window.Carro3D && Carro3D.ativo()) { const v = e.target.getAttribute('aria-pressed') !== 'true'; e.target.setAttribute('aria-pressed', v); Carro3D.raioX(v); return; }
  if (e.target.id === 't-giro' && window.Carro3D && Carro3D.ativo()) { const v = e.target.getAttribute('aria-pressed') !== 'true'; e.target.setAttribute('aria-pressed', v); Carro3D.girar(v); return; }
  const cs = e.target.closest('#chsis .chip'); if (cs) { filtroSis = cs.dataset.sis; rotaFica(); return; }
  const cm = e.target.closest('#chmarca .chip'); if (cm) { filtroMarca = cm.dataset.marca; rotaFica(); return; }
  const sm = e.target.closest('[data-sismod]'); if (sm) { filtroSisMod = filtroSisMod === sm.dataset.sismod ? '' : sm.dataset.sismod; rotaFica(); return; }
  const cq = e.target.closest('#chcond .chip');
  if (cq) { const id = location.hash.slice(3); const l = sel[id] || []; const q = cq.dataset.q; sel[id] = l.includes(q) ? l.filter(x => x !== q) : [...l, q]; rotaFica(); return; }
  const qb = e.target.closest('.quiz button');
  if (qb) { const box = qb.closest('.quiz'); const certa = +box.dataset.certa; const j = +qb.dataset.j; box.querySelectorAll('button').forEach((b, k) => { b.classList.remove('certo', 'errado'); if (k === certa) b.classList.add('certo'); }); if (j !== certa) qb.classList.add('errado'); box.querySelector('[role=status]').textContent = j === certa ? 'Certo!' : 'Não é essa. A correta está marcada em verde.'; return; }
  if (e.target.id === 'copiar') {
    const s = sint(location.hash.slice(3)); const r = pct(s, sel[s.id] || []);
    const txt = s.t + '\n\n' + r.map((c, i) => `${i + 1}. ${c.n} (${c.sc}%)\n` + c.t.map(t => '   - ' + t).join('\n')).join('\n\n');
    const ok = $('#copok');
    navigator.clipboard.writeText(txt).then(() => ok.textContent = 'Copiado.', () => ok.textContent = 'Não foi possível copiar neste navegador.');
    return;
  }
  const cmod = e.target.closest('[data-cadmodelo]');
  if (cmod) { const m = M.modelos.find(x => x.id === cmod.dataset.cadmodelo); cadastrar({ marca: m.marca.split(' ')[0], modelo: m.nome.split(/[,(]/)[0].split(' e ')[0].trim() }); return; }
  if (e.target.id === 'novoveic') { cadastrar(); return; }
  if (e.target.id === 'exportar') {
    const txt = JSON.stringify({ app: 'mecanico-confiante', versao: 2, garagem: garagem(), ordens: ordens(), oficina: oficina() }, null, 2);
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'application/json' })); a.download = 'garagem-' + hoje() + '.json'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000); $('#gmsg').textContent = 'Backup gerado.'; return;
  }
  const vid = location.hash.startsWith('#g-') ? location.hash.slice(3) : null;
  if (vid && e.target.id === 'regserv') { registrarServico(vid); return; }
  if (vid && e.target.id === 'osveic') { novaOS(vid); return; }
  const ic = e.target.closest('[data-ics]');
  if (vid && ic) { const v = garagem().find(x => x.id === vid); const x = resumo(v).s.find(s => s.it.id === ic.dataset.ics); baixar(`lembrete-${x.it.id}.ics`, ics([eventoItem(v, x)]), 'text/calendar'); return; }
  if (vid && e.target.id === 'icstodos') { const v = garagem().find(x => x.id === vid); const ev = resumo(v).s.filter(x => x.quando).map(x => eventoItem(v, x)); baixar(`revisoes-${(v.placa || v.modelo || 'veiculo').replace(/\W+/g, '-')}.ics`, ics(ev), 'text/calendar'); return; }
  if (e.target.id === 'ligaavisos') { ligaAvisos().then(m => { rotaFica(); if (m) { const g = $('#gmsg'); if (g) g.textContent = m; } }); return; }
  if (e.target.id === 'desligaavisos') { store.set('avisos', { on: false, ultimo: '' }); publicaResumo(); rotaFica(); return; }
  if (vid && e.target.id === 'editveic') {
    const v = garagem().find(x => x.id === vid);
    abrir('Editar veículo', formVeiculo(v), 'Salvar', fd => { mudaVeic(vid, v => Object.assign(v, { apelido: fd.apelido.trim(), marca: fd.marca.trim(), modelo: fd.modelo.trim(), ano: fd.ano, placa: fd.placa.trim().toUpperCase() })); }); return;
  }
  if (vid && e.target.id === 'editint') {
    const v = garagem().find(x => x.id === vid);
    abrir('Ajustar intervalos', `<p class="peca">Use o plano de manutenção do manual. Deixe 0 para não controlar por km ou por tempo.</p><div class="tabint">${v.itens.map(i => `<div><span>${esc(i.n)}</span><label><input type="number" min="0" step="500" name="km_${i.id}" value="${i.km}" aria-label="${esc(i.n)}: km"> km</label><label><input type="number" min="0" name="m_${i.id}" value="${i.meses}" aria-label="${esc(i.n)}: meses"> meses</label></div>`).join('')}</div>`, 'Salvar', fd => {
      mudaVeic(vid, v => v.itens.forEach(i => { i.km = Math.max(0, +fd['km_' + i.id] || 0); i.meses = Math.max(0, +fd['m_' + i.id] || 0); }));
    }); return;
  }
  if (vid && e.target.id === 'delveic') {
    const v = garagem().find(x => x.id === vid);
    abrir('Excluir veículo?', `<p>${esc(v.apelido || v.modelo)} e todo o histórico de serviços serão apagados deste navegador. Não dá para desfazer, a não ser que você tenha um backup.</p>`, 'Excluir', () => { salvaGaragem(garagem().filter(x => x.id !== vid)); history.replaceState(null, '', '#garagem'); }); return;
  }
  const dh = e.target.closest('[data-delh]');
  if (vid && dh) { mudaVeic(vid, v => { v.hist = v.hist.filter(h => h.id !== dh.dataset.delh); }); rotaFica(); }
});
app.addEventListener('change', e => {
  if (e.target.closest && e.target.closest('#fos')) { salvaFormOS(); return; }
  if (e.target.id === 'eledef') { ele.def = e.target.value; redesenhaEle(); return; }
  if (e.target.id !== 'importar' || !e.target.files[0]) return;
  e.target.files[0].text().then(t => {
    const d = JSON.parse(t); const l = Array.isArray(d) ? d : d.garagem;
    if (!Array.isArray(l) || l.some(v => !v.id || !Array.isArray(v.itens) || !Array.isArray(v.hist) || !v.base)) throw new Error('formato');
    const g = garagem(); l.forEach(v => { const i = g.findIndex(x => x.id === v.id); if (i >= 0) g[i] = v; else g.push(v); }); salvaGaragem(g);
    if (!Array.isArray(d) && Array.isArray(d.ordens)) { const os = ordens(); d.ordens.forEach(o => { if (!o.id || !Array.isArray(o.itens)) return; const i = os.findIndex(x => x.id === o.id); if (i >= 0) os[i] = o; else os.push(o); }); salvaOrdens(os); }
    if (!Array.isArray(d) && d.oficina && typeof d.oficina === 'object') store.set('oficina', d.oficina);
    rotaFica(); $('#gmsg').textContent = `${l.length} veículo(s) importado(s).`;
  }).catch(() => { $('#gmsg').textContent = 'Arquivo inválido. Use um backup exportado por este app.'; });
});
app.addEventListener('keydown', e => {
  const luz = e.target.closest && e.target.closest('.luz'); if (luz && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); location.hash = luz.dataset.href; }
  const g = e.target.closest && e.target.closest('[data-pt],[data-el]'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); const sel = g.dataset.pt ? `[data-pt="${g.dataset.pt}"]` : `[data-el="${g.dataset.el}"]`; cliqueEle({ target: g }); const n = document.querySelector(sel); if (n) n.focus(); }
});
app.addEventListener('submit', e => {
  e.preventDefault();
  if (e.target.id === 'fobd') location.hash = 'obd-' + $('#qobd').value.trim().toUpperCase();
  if (e.target.id === 'fduv') { ultimaPergunta = $('#qduv').value; $('#rduv').innerHTML = responde(ultimaPergunta); }
  if (e.target.id === 'fbusca') { const q = $('#qhome').value.trim(); const c = /^[pcbu][0-3][0-9a-f]{3}$/i.test(q); if (c) location.hash = 'obd-' + q.toUpperCase(); else { ultimaPergunta = q; location.hash = 'duvidas'; } }
  if (e.target.id === 'fkm') {
    const n = +$('#nkm').value; const vid = location.hash.slice(3);
    if (!$('#nkm').value || n < 0) return;
    mudaVeic(vid, v => { v.km = n; v.kmEm = hoje(); }); rotaFica();
  }
});
app.addEventListener('input', e => {
  if (e.target.id === 'qdiag') { const q = norm(e.target.value); document.querySelectorAll('#lsint .card').forEach(c => c.hidden = q && !c.dataset.k.includes(q)); }
  if (e.target.id === 'qglo') { const q = norm(e.target.value); document.querySelectorAll('#lglo > div').forEach(c => c.hidden = q && !c.dataset.k.includes(q)); }
  if (e.target.closest && e.target.closest('#fos')) { clearTimeout(window._tos); window._tos = setTimeout(salvaFormOS, 250); }
  if (e.target.id === 'q3d') { busca3D = e.target.value; $('#l3d').innerHTML = lista3D(); }
  if (e.target.id === 'qmod') { buscaMod = e.target.value; $('#lmod').innerHTML = cardsModelos(); }
});
window.addEventListener('hashchange', rotaNova);

// ---------- app instalável e offline ----------
let pedidoInstalar = null;
const ehIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.MSStream;
const instalado = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;
if ('serviceWorker' in navigator && location.protocol !== 'file:') window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); pedidoInstalar = e; const b = $('#instalar'); if (b) b.hidden = false; });
window.addEventListener('appinstalled', () => { pedidoInstalar = null; const b = $('#instalar'); if (b) b.hidden = true; });
function cartaoInstalar() {
  if (instalado()) return '';
  return `<div class="instalar"><div><h3>Use como aplicativo</h3><p>Instale no celular ou no computador: abre pelo ícone e funciona sem internet na oficina, depois da primeira visita.</p>${ehIOS ? '<p class="peca">No iPhone: toque em Compartilhar e depois em “Adicionar à Tela de Início”.</p>' : ''}</div>${ehIOS ? '' : `<button class="btn" id="instalar"${pedidoInstalar ? '' : ' hidden'}>Instalar aplicativo</button>`}</div>`;
}
document.addEventListener('click', e => { if (e.target.id === 'instalar' && pedidoInstalar) { pedidoInstalar.prompt(); pedidoInstalar.userChoice.finally(() => { pedidoInstalar = null; e.target.hidden = true; }); } });
const avisaRede = () => { const r = $('#rede'); r.hidden = navigator.onLine; r.textContent = 'Sem internet. O app continua funcionando com o que já foi aberto.'; };
window.addEventListener('online', avisaRede); window.addEventListener('offline', avisaRede); avisaRede();

Promise.all(['data/base.json', 'data/conteudo.json', 'data/modelos.json', 'data/catalogo.json', 'data/componentes.json'].map(u => fetch(u).then(r => { if (!r.ok) throw new Error(u); return r.json(); })))
  .then(([b, c, m, k, d]) => { B = b; C = c; M = m; K = k; D = d; montaIndice(); rota(); publicaResumo(); avisarSePreciso(); })
  .catch(err => { app.innerHTML = `<p class="band">Não foi possível carregar os dados (${esc(err.message)}). Recarregue a página.</p>`; });
}
