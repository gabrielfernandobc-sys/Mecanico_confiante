/* Diagramas elétricos genéricos animados, com simulação de defeitos e pontos de medição. */
window.Eletrica = (() => {
  // tipos: fonte, fusivel, chave (u = ação do usuário), rele (contato, comandado por bobina do laço de controle), carga, conector, ecu (chave comandada pela simulação), massa, alt (terminal L do alternador)
  const C = {
    partida: {
      n: 'Partida', d: 'A chave na posição de partida energiza a bobina do solenoide, que fecha o contato de alta corrente e faz o motor de partida girar.',
      acoes: [['chave', 'Girar a chave até a partida'], ['embr', 'Pisar na embreagem (ou alavanca em P/N)']],
      lacos: [
        { id: 'pot', n: 'Circuito de potência', el: [
          { id: 'bat', t: 'fonte', n: 'Bateria', i: 'Fonte de 12 V. Em repouso, carregada, mede cerca de 12,6 V.', tst: 'Meça a tensão em repouso e durante a partida: abaixo de 9,6 V na partida, a bateria está fraca.' },
          { id: 'cabpos', t: 'conector', n: 'Cabo positivo', i: 'Cabo grosso da bateria ao solenoide.', tst: 'Queda de tensão entre o polo positivo e o terminal 30 do solenoide durante a partida: até 0,5 V.' },
          { id: 'sol', t: 'rele', n: 'Contato do solenoide', bob: 'bob', i: 'Contato de alta corrente fechado pela bobina do solenoide.', tst: 'Com a chave em partida, meça entre os dois terminais grossos: se marcar quase 12 V, o contato não está fechando.' },
          { id: 'mot', t: 'carga', sim: 'motor', n: 'Motor de partida', i: 'Motor elétrico de alta corrente (100 a 200 A).', tst: 'Com 12 V chegando e boa massa, se não gira, o defeito é interno (escovas, induzido).' },
          { id: 'cabm', t: 'conector', n: 'Cabo massa do motor', i: 'Liga o bloco do motor ao negativo da bateria.', tst: 'Queda de tensão entre o bloco e o negativo da bateria durante a partida: até 0,5 V.' },
          { id: 'gnd', t: 'massa', n: 'Massa' }
        ] },
        { id: 'ctl', n: 'Circuito de comando', el: [
          { id: 'bat2', t: 'fonte', n: 'Bateria', i: 'Mesma bateria.', tst: '' },
          { id: 'fus', t: 'fusivel', n: 'Fusível de partida', i: 'Protege o circuito de comando.', tst: 'Meça 12 V dos dois lados do fusível. Se só um lado tem tensão, está queimado.' },
          { id: 'chave', t: 'chave', u: 'chave', n: 'Comutador de ignição', i: 'Contato da chave na posição de partida.', tst: 'Com a chave em partida, a saída deve ter 12 V.' },
          { id: 'embr', t: 'chave', u: 'embr', n: 'Interruptor embreagem / P-N', i: 'Só libera a partida com a embreagem pisada ou o câmbio em P/N.', tst: 'Com o pedal pisado, os dois lados devem ter 12 V.' },
          { id: 'bob', t: 'carga', sim: 'bobina', n: 'Bobina do solenoide', i: 'Eletroímã que puxa o contato e engrena o pinhão.', tst: 'Com 12 V chegando no terminal 50 e o solenoide não estala, a bobina ou a massa dela está ruim.' },
          { id: 'gnd2', t: 'massa', n: 'Massa' }
        ] }
      ],
      def: [['fus', 'aberto', 'Fusível de partida queimado'], ['embr', 'aberto', 'Interruptor da embreagem com defeito'], ['sol', 'aberto', 'Contato do solenoide queimado'], ['cabpos', 'resist', 'Terminal do cabo positivo oxidado'], ['cabm', 'resist', 'Cabo massa com mau contato'], ['bat', 'fraca', 'Bateria fraca']]
    },
    bomba: {
      n: 'Bomba de combustível', d: 'Com a ignição ligada, a ECU aterra a bobina do relé por 2 a 3 segundos (e o tempo todo com o motor girando). O relé fecha e alimenta a bomba.',
      acoes: [['ign', 'Ligar a ignição'], ['gira', 'Motor girando (sinal de rotação para a ECU)']],
      lacos: [
        { id: 'pot', n: 'Circuito de potência', el: [
          { id: 'bat', t: 'fonte', n: 'Bateria', i: 'Fonte de 12 V.', tst: '' },
          { id: 'fus', t: 'fusivel', n: 'Fusível da bomba', i: 'Protege a linha da bomba.', tst: 'Meça 12 V dos dois lados do fusível.' },
          { id: 'rel', t: 'rele', bob: 'bob', n: 'Contato do relé (30-87)', i: 'Fecha quando a bobina do relé é energizada.', tst: 'Com o relé acionado, deve haver 12 V no terminal 87.' },
          { id: 'con', t: 'conector', n: 'Conector da bomba', i: 'Conector no tanque, sujeito a oxidação.', tst: 'Com a bomba ligada, meça no conector: menos de 11 V indica queda de tensão no caminho.' },
          { id: 'bom', t: 'carga', sim: 'motor', n: 'Bomba de combustível', i: 'Motor elétrico dentro do tanque.', tst: 'Com 12 V e massa boas no conector e sem funcionar, troque a bomba. Meça também a pressão.' },
          { id: 'mb', t: 'conector', n: 'Massa da bomba', i: 'Fio de massa até a carroceria.', tst: 'Com a bomba ligada, a massa deve marcar menos de 0,3 V em relação ao negativo da bateria.' },
          { id: 'gnd', t: 'massa', n: 'Massa' }
        ] },
        { id: 'ctl', n: 'Circuito de comando', el: [
          { id: 'bat2', t: 'fonte', n: 'Bateria', i: '', tst: '' },
          { id: 'fus2', t: 'fusivel', n: 'Fusível da ignição', i: 'Alimenta a bobina do relé com a ignição ligada.', tst: 'Com a ignição ligada, 12 V dos dois lados.' },
          { id: 'ign', t: 'chave', u: 'ign', n: 'Comutador de ignição', i: 'Contato da ignição (15).', tst: 'Ignição ligada: 12 V na saída.' },
          { id: 'bob', t: 'carga', sim: 'bobina', n: 'Bobina do relé (85-86)', i: 'Eletroímã do relé, cerca de 70 a 90 Ω.', tst: 'Meça a resistência da bobina com o relé fora.' },
          { id: 'ecu', t: 'ecu', n: 'ECU (aterra a bobina)', i: 'A ECU liga a bobina à massa: alguns segundos ao ligar a ignição e direto com sinal de rotação.', tst: 'No pino da ECU, com o relé acionado, a tensão cai para perto de 0 V.' },
          { id: 'gnd2', t: 'massa', n: 'Massa' }
        ] }
      ],
      def: [['fus', 'aberto', 'Fusível da bomba queimado'], ['rel', 'aberto', 'Contato do relé queimado'], ['con', 'resist', 'Conector da bomba oxidado'], ['mb', 'aberto', 'Massa da bomba solta'], ['ecu', 'aberto', 'ECU não comanda (sem sinal de rotação)'], ['bom', 'aberto', 'Bomba queimada']]
    },
    ventoinha: {
      n: 'Eletroventilador', d: 'O sensor ou a ECU aterra a bobina do relé quando o motor esquenta (ou com o ar ligado). O relé alimenta a ventoinha.',
      acoes: [['ign', 'Ligar a ignição'], ['quente', 'Motor quente (acima de uns 95 °C)']],
      lacos: [
        { id: 'pot', n: 'Circuito de potência', el: [
          { id: 'bat', t: 'fonte', n: 'Bateria', i: '', tst: '' },
          { id: 'fus', t: 'fusivel', n: 'Fusível da ventoinha (maxi)', i: 'Fusível de alta corrente.', tst: 'Meça 12 V dos dois lados.' },
          { id: 'rel', t: 'rele', bob: 'bob', n: 'Contato do relé', i: '', tst: 'Com o relé acionado, 12 V no terminal 87.' },
          { id: 'ven', t: 'carga', sim: 'motor', n: 'Motor da ventoinha', i: 'Motor elétrico de 10 a 30 A.', tst: 'Teste direto: 12 V e massa na ventoinha. Se não gira, motor ruim.' },
          { id: 'mv', t: 'conector', n: 'Massa da ventoinha', i: '', tst: 'Com a ventoinha ligada, menos de 0,3 V entre a massa e o negativo.' },
          { id: 'gnd', t: 'massa', n: 'Massa' }
        ] },
        { id: 'ctl', n: 'Circuito de comando', el: [
          { id: 'bat2', t: 'fonte', n: 'Bateria', i: '', tst: '' },
          { id: 'ign', t: 'chave', u: 'ign', n: 'Comutador de ignição', i: '', tst: '' },
          { id: 'bob', t: 'carga', sim: 'bobina', n: 'Bobina do relé', i: '', tst: 'Meça a resistência da bobina com o relé fora.' },
          { id: 'sens', t: 'chave', u: 'quente', n: 'Interruptor térmico / ECU', i: 'Fecha para a massa quando a temperatura passa do limite.', tst: 'Com o motor quente, faça um jumper no conector: se a ventoinha liga, o interruptor ou o sensor está ruim.' },
          { id: 'gnd2', t: 'massa', n: 'Massa' }
        ] }
      ],
      def: [['fus', 'aberto', 'Fusível queimado'], ['rel', 'aberto', 'Relé com contato queimado'], ['sens', 'aberto', 'Interruptor térmico não fecha'], ['mv', 'resist', 'Massa da ventoinha com mau contato'], ['ven', 'aberto', 'Motor da ventoinha queimado']]
    },
    carga: {
      n: 'Luz da bateria e carga', d: 'Com a ignição ligada e o motor parado, a luz acende porque o terminal L do alternador está perto de 0 V. Quando o alternador gera, o terminal L sobe para cerca de 14 V e a luz apaga.',
      acoes: [['ign', 'Ligar a ignição'], ['motor', 'Ligar o motor']],
      lacos: [
        { id: 'luz', n: 'Circuito da luz de carga', el: [
          { id: 'bat', t: 'fonte', n: 'Bateria', i: 'Com o motor ligado, recebe a tensão do alternador (13,5 a 14,5 V).', tst: 'Motor ligado: entre 13,5 e 14,5 V na bateria.' },
          { id: 'fus', t: 'fusivel', n: 'Fusível do painel', i: '', tst: 'Meça 12 V dos dois lados.' },
          { id: 'ign', t: 'chave', u: 'ign', n: 'Comutador de ignição', i: '', tst: '' },
          { id: 'lamp', t: 'carga', sim: 'luz', n: 'Luz da bateria no painel', i: 'Lâmpada ou LED com resistor no painel.', tst: 'Com a ignição ligada e o motor parado, a luz deve acender. Se não acende, o alternador pode não excitar.' },
          { id: 'fl', t: 'conector', n: 'Fio do terminal L', i: 'Liga o painel ao regulador do alternador.', tst: 'Motor ligado: cerca de 14 V no terminal L.' },
          { id: 'alt', t: 'alt', n: 'Alternador (terminal L)', i: 'Parado: puxa o terminal L para a massa. Gerando: sobe para a tensão de carga.', tst: 'Meça a tensão de carga e o ripple AC (menos de 0,5 V AC).' }
        ] }
      ],
      def: [['alt', 'semcarga', 'Alternador não carrega (regulador ou escovas)'], ['fl', 'aberto', 'Fio do terminal L rompido'], ['fus', 'aberto', 'Fusível do painel queimado'], ['bat', 'fraca', 'Bateria fraca']]
    }
  };

  // ---------- simulação ----------
  // Modelo simples de laço em série: cargas valem 1 Ω, mau contato 0,45 Ω, bateria fraca tem 0,35 Ω internos.
  // Relés fecham quando a bobina recebe 8 V ou mais. nos[i] é a tensão (em relação à massa) do fio depois do elemento i.
  function simula(c, est, def) {
    const d = def || {};
    const falha = (id, t) => d.t === t && (d.id === id || (id === 'bat2' && d.id === 'bat'));
    const res = {}, bob = {};
    const ehCarga = c === C.carga;
    const excita = ehCarga && !!est.ign && !['fus', 'fl', 'lamp'].some(i => falha(i, 'aberto'));
    const gera = ehCarga && !!est.motor && excita && d.id !== 'alt';
    res.gera = gera;
    const ordem = [...c.lacos.filter(l => l.id === 'ctl'), ...c.lacos.filter(l => l.id !== 'ctl')];
    ordem.forEach(l => {
      const el = l.el;
      let V = falha('bat', 'fraca') ? 12.1 : 12.6;
      if (gera) V = falha('bat', 'fraca') ? 13.9 : 14.2;
      else if (ehCarga && est.motor) V = 12.2;
      const Vfim = el[el.length - 1].t === 'alt' ? (gera ? V : 0.6) : 0;
      const aberto = e => falha(e.id, 'aberto') || (e.t === 'chave' && !est[e.u]) || (e.t === 'rele' && !(bob[e.bob] >= 8)) || (e.t === 'ecu' && !(est.gira || (est.ign && est.priming)));
      const motorAlto = el.some(e => e.sim === 'motor');
      const r = e => falha(e.id, 'resist') ? 0.45 : e.t === 'carga' ? 1 : e.t === 'fonte' ? (falha(e.id, 'fraca') ? 0.35 : motorAlto ? 0.04 : 0) : 0;
      const ab = el.map(aberto); const algum = ab.some(Boolean);
      const nos = []; let I = 0;
      if (!algum) {
        const tot = el.reduce((s, e) => s + r(e), 0) || 1; I = (V - Vfim) / tot; let acc = V;
        el.forEach((e, i) => { acc -= I * r(e); nos[i] = acc; });
        nos[el.length - 1] = Vfim;
      } else el.forEach((e, i) => { nos[i] = ab.slice(0, i + 1).some(Boolean) ? Vfim : V; });
      if (Math.abs(I) < 0.01) I = 0;
      el.forEach((e, i) => {
        const vin = i === 0 ? V : nos[i - 1], vout = nos[i];
        const o = res[e.id] = { vin, vout, I, aberto: ab[i] };
        if (e.t === 'carga') { o.p = algum ? 0 : Math.max(0, Math.min(1, (vin - vout) / 12.6)); if (e.sim === 'bobina') bob[e.id] = algum ? 0 : vin - vout; }
      });
      res['laco:' + l.id] = { V, nos, I };
    });
    return res;
  }

  // ---------- desenho ----------
  const W = 760, PASSO = 112, ALT = 190;
  const meia = e => ({ fonte: 6, fusivel: 20, chave: 18, rele: 18, ecu: 18, conector: 11, massa: 0, alt: 20 })[e.t] ?? (e.sim === 'luz' ? 17 : e.sim === 'bobina' ? 22 : 18);
  const quebra = n => {
    if (n.length < 14) return n;
    const ls = []; n.split(' ').forEach(w => { const u = ls[ls.length - 1]; if (u && (u + ' ' + w).length <= 13) ls[ls.length - 1] = u + ' ' + w; else ls.push(w); });
    return ls.map((l, i) => `<tspan x="0"${i ? ' dy="15"' : ''}>${l}</tspan>`).join('');
  };
  const corV = v => v > 10.5 ? 'alta' : v > 1.5 ? 'media' : 'baixa';
  function simbolo(e, x, y, r, o) {
    const s = r[e.id] || {}; const p = s.p || 0; const ativo = p > 0.05;
    // no desafio, fusíveis e contatos não mostram o defeito: só o que dá para ver ou ouvir na oficina
    let ab = s.aberto;
    if (o.cego) ab = e.t === 'chave' ? !o.est[e.u] : e.t === 'rele' ? !((r[e.bob] || {}).p > 0.6) : e.t === 'ecu' ? !(o.est.gira || (o.est.ign && o.est.priming)) : false;
    let g = '';
    switch (e.t) {
      case 'fonte': g = '<path d="M-6 -10v20" class="tr grossa"/><path d="M6 -18v36" class="tr grossa"/><text x="13" y="-12" class="sx">+</text><text x="-19" y="-12" class="sx">−</text>'; break;
      case 'fusivel': g = `<rect x="-20" y="-9" width="40" height="18" rx="4" class="caixa"/>${ab ? '<path d="M-14 0q4 -6 8 -2M6 2q4 4 8 -2" class="tr rompe"/>' : '<path d="M-14 0q7 -7 14 0t14 0" class="tr"/>'}`; break;
      case 'chave': case 'rele': case 'ecu':
        g = `<circle cx="-18" cy="0" r="3.5" class="pino"/><circle cx="18" cy="0" r="3.5" class="pino"/><path d="M-18 0 L16 ${ab ? -15 : -1}" class="tr alav"/>`;
        if (e.t === 'ecu') g += '<rect x="-25" y="-34" width="50" height="17" rx="3" class="caixa ecu"/><text y="-21" class="sx" text-anchor="middle">ECU</text>';
        break;
      case 'carga':
        if (e.sim === 'luz') g = `<circle r="17" class="caixa lamp${ativo ? ' acesa' : ''}" style="--p:${p.toFixed(2)}"/><path d="M-11 -11l22 22M11 -11l-22 22" class="tr"/>`;
        else if (e.sim === 'bobina') g = `<rect x="-22" y="-11" width="44" height="22" rx="3" class="caixa${p > 0.6 ? ' ener' : ''}"/><path d="M-16 0q3 -9 6 0t6 0t6 0t6 0t6 0" class="tr"/>`;
        else g = `<circle r="18" class="caixa${ativo ? ' ener' : ''}"/><text y="6" class="sm" text-anchor="middle">M</text>${ativo ? `<g class="gira" style="--v:${(0.35 / Math.max(0.15, p)).toFixed(2)}s"><path d="M0 -25a25 25 0 0 1 21 13" class="seta-gira"/><path d="M0 25a25 25 0 0 1 -21 -13" class="seta-gira"/></g>` : ''}`;
        break;
      case 'conector': g = '<circle cx="-6" r="5" class="caixa"/><circle cx="6" r="5" class="caixa"/>'; break;
      case 'massa': g = '<path d="M0 0v12M-16 12h32M-10 19h20M-4 26h8" class="tr"/>'; break;
      case 'alt': g = `<circle r="20" class="caixa${r.gera ? ' ener' : ''}"/><text y="6" class="sm" text-anchor="middle">G</text><text x="-24" y="-18" class="sx">L</text>`; break;
    }
    const sel = o.el === e.id ? ' sel' : '';
    return `<g class="el${sel}" data-el="${e.id}" tabindex="0" role="button" aria-label="${e.n}" transform="translate(${x},${y})"><rect class="hit" x="-40" y="-38" width="80" height="104" rx="10"/>${g}<text y="${e.t === 'massa' ? 48 : 44}" class="rot" text-anchor="middle">${quebra(e.n)}</text></g>`;
  }
  function desenha(c, r, o = {}) {
    let y = 74, fios = '', els = '', pts = '';
    const pos = {};
    c.lacos.forEach(l => {
      const el = l.el, n = el.length; const passo = Math.min(PASSO, (W - 120) / (n - 1)); const x0 = (W - (n - 1) * passo) / 2;
      const lr = r['laco:' + l.id];
      fios += `<text x="14" y="${y - 50}" class="tit">${l.n}</text>`;
      for (let i = 0; i < n - 1; i++) {
        const xa = x0 + i * passo + meia(el[i]), xb = x0 + (i + 1) * passo - meia(el[i + 1]); const v = lr.nos[i];
        fios += `<line x1="${xa}" y1="${y}" x2="${xb}" y2="${y}" class="fio ${o.cego ? 'cego' : corV(v)}"/>`;
        if (!o.cego && lr.I) fios += `<line x1="${xa}" y1="${y}" x2="${xb}" y2="${y}" class="corre" style="--t:${(5 / Math.max(1, lr.I)).toFixed(2)}s"/>`;
        const xm = (xa + xb) / 2, id = l.id + ':' + i;
        pts += `<g class="ponto${o.sel === id ? ' sel' : ''}" data-pt="${id}" tabindex="0" role="button" aria-label="Medir no ponto ${String.fromCharCode(65 + i)}, entre ${el[i].n} e ${el[i + 1].n}"><circle cx="${xm}" cy="${y}" r="13" class="alvo"/><circle cx="${xm}" cy="${y}" r="6.5"/><text x="${xm}" y="${y - 15}" text-anchor="middle">${String.fromCharCode(65 + i)}</text></g>`;
      }
      el.forEach((e, i) => { pos[e.id] = [x0 + i * passo, y]; els += simbolo(e, x0 + i * passo, y, r, o); });
      y += ALT;
    });
    // ligação magnética bobina → contato do relé
    let lig = '';
    c.lacos.forEach(l => l.el.filter(e => e.t === 'rele').forEach(e => {
      const a = pos[e.id], b = pos[e.bob]; if (!a || !b) return;
      const on = (r[e.bob] || {}).p > 0.6;
      lig += `<path d="M${b[0]} ${b[1] - 12}C${b[0]} ${b[1] - 90} ${a[0]} ${a[1] + 90} ${a[0]} ${a[1] + 2}" class="link${on ? ' on' : ''}"/>`;
    }));
    return `<svg viewBox="0 0 ${W} ${y - 90}" class="diag" role="group" aria-label="Diagrama do circuito ${c.n}">${lig}${fios}${els}${pts}</svg>`;
  }
  return { C, simula, desenha };
})();
