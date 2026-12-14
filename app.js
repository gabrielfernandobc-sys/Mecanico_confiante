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
  <section class="band"><div class="in"><h2>Por onde começar</h2><div class="grade">${secoes.map(s => `<a class="card" href="${s[0]}"><h3>${s[1]}</h3><p>${s[2]}</p></a>`).join('')}</div></div></section>
  <section class="band sec-cinza"><div class="in"><h2>Módulos por sistema</h2><div class="grade">${cardsModulos()}</div></div></section>`;
}
function cardsModulos() {
  const v = vistos();
  return C.modulos.map(m => `<a class="card" href="#m-${m.id}"><span class="tag${v.includes(m.id) ? ' ok' : ''}">${v.includes(m.id) ? 'Explorado' : 'Disponível'}</span><h3>${esc(m.t)}</h3><p>${esc(m.d)}</p></a>`).join('');
}
function telaDiagnostico() {
  const lista = B.sintomas.filter(s => !filtroSis || s.sis === filtroSis);
  return `<section class="band"><div class="in"><h1>Diagnóstico por sintoma</h1>
  <p>Escolha o que o carro apresenta. Em cada sintoma, marque quando acontece para reordenar as causas.</p>
  <div class="busca"><input type="search" id="qdiag" placeholder="Filtrar: barulho, luz, partida, vibração…" aria-label="Filtrar sintomas"></div>
  <div class="chips" id="chsis"><button class="chip" data-sis="" aria-pressed="${!filtroSis}">Todos</button>${B.sistemas.map(s => `<button class="chip" data-sis="${esc(s)}" aria-pressed="${filtroSis === s}">${esc(s)}</button>`).join('')}</div>
  <div class="grade" id="lsint">${cardsSint(lista)}</div></div></section>`;
}
const cardsSint = l => l.length ? l.map(s => `<a class="card" href="#s-${s.id}" data-k="${esc(norm(s.t + ' ' + s.k + ' ' + s.sis + ' ' + s.tipo))}"><span class="tag">${esc(s.sis)} · ${esc(s.tipo)}</span><h3>${esc(s.t)}</h3><p>${s.c.length} causas prováveis</p></a>`).join('') : '<p class="vazio">Nenhum sintoma neste filtro.</p>';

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
  return `<section class="band"><div class="in"><h1>Códigos OBD-II</h1>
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

// ---------- roteamento ----------
let ultimaPergunta = '';
function rota() {
  const h = decodeURIComponent(location.hash.slice(1)) || 'inicio';
  let html, ativo = '';
  if (h === 'inicio') html = telaInicio();
  else if (h === 'diagnostico') { html = telaDiagnostico(); ativo = h; }
  else if (h.startsWith('s-')) { html = telaSintoma(h.slice(2)); ativo = 'diagnostico'; }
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
  document.querySelectorAll('#nav a').forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + ativo));
  const t = app.querySelector('h1'); document.title = (t && h !== 'inicio' ? t.textContent + ' · ' : '') + 'Mecânica automotiva';
  window.scrollTo(0, 0);
}

// ---------- eventos (delegados) ----------
app.addEventListener('click', e => {
  const luz = e.target.closest('.luz'); if (luz) { location.hash = luz.dataset.href; return; }
  const cs = e.target.closest('#chsis .chip'); if (cs) { filtroSis = cs.dataset.sis; rota(); return; }
  const cq = e.target.closest('#chcond .chip');
  if (cq) { const id = location.hash.slice(3); const l = sel[id] || []; const q = cq.dataset.q; sel[id] = l.includes(q) ? l.filter(x => x !== q) : [...l, q]; const y = window.scrollY; rota(); window.scrollTo(0, y); return; }
  const qb = e.target.closest('.quiz button');
  if (qb) { const box = qb.closest('.quiz'); const certa = +box.dataset.certa; const j = +qb.dataset.j; box.querySelectorAll('button').forEach((b, k) => { b.classList.remove('certo', 'errado'); if (k === certa) b.classList.add('certo'); }); if (j !== certa) qb.classList.add('errado'); box.querySelector('[role=status]').textContent = j === certa ? 'Certo!' : 'Não é essa. A correta está marcada em verde.'; return; }
  if (e.target.id === 'copiar') {
    const s = sint(location.hash.slice(3)); const r = pct(s, sel[s.id] || []);
    const txt = s.t + '\n\n' + r.map((c, i) => `${i + 1}. ${c.n} (${c.sc}%)\n` + c.t.map(t => '   - ' + t).join('\n')).join('\n\n');
    const ok = $('#copok');
    navigator.clipboard.writeText(txt).then(() => ok.textContent = 'Copiado.', () => ok.textContent = 'Não foi possível copiar neste navegador.');
  }
});
app.addEventListener('keydown', e => { const luz = e.target.closest && e.target.closest('.luz'); if (luz && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); location.hash = luz.dataset.href; } });
app.addEventListener('submit', e => {
  e.preventDefault();
  if (e.target.id === 'fobd') location.hash = 'obd-' + $('#qobd').value.trim().toUpperCase();
  if (e.target.id === 'fduv') { ultimaPergunta = $('#qduv').value; $('#rduv').innerHTML = responde(ultimaPergunta); }
  if (e.target.id === 'fbusca') { const q = $('#qhome').value.trim(); const c = /^[pcbu][0-3][0-9a-f]{3}$/i.test(q); if (c) location.hash = 'obd-' + q.toUpperCase(); else { ultimaPergunta = q; location.hash = 'duvidas'; if (location.hash === '#duvidas') rota(); } }
});
app.addEventListener('input', e => {
  if (e.target.id === 'qdiag') { const q = norm(e.target.value); document.querySelectorAll('#lsint .card').forEach(c => c.hidden = q && !c.dataset.k.includes(q)); }
  if (e.target.id === 'qglo') { const q = norm(e.target.value); document.querySelectorAll('#lglo > div').forEach(c => c.hidden = q && !c.dataset.k.includes(q)); }
});
window.addEventListener('hashchange', rota);

Promise.all(['data/base.json', 'data/conteudo.json'].map(u => fetch(u).then(r => { if (!r.ok) throw new Error(u); return r.json(); })))
  .then(([b, c]) => { B = b; C = c; montaIndice(); rota(); })
  .catch(err => { app.innerHTML = `<p class="band">Não foi possível carregar os dados (${esc(err.message)}). Recarregue a página.</p>`; });
}
