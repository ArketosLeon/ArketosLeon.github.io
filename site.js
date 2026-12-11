(() => {
  'use strict';

  // ===== CONFIGURAÇÕES REAIS ARKTOS LEON =====
  const WHATSAPP = '5511970742631';
  const EMAIL = 'arktos.leon.ia@gmail.com';
  const EVT_URL = 'https://rotbtpqkysoolsauexhg.supabase.co/functions/v1/evento';
  const LEAD_URL = 'https://rotbtpqkysoolsauexhg.supabase.co/functions/v1/lead';

  // ===== 1. TELEMETRIA SEM COOKIES (SUPABASE vendas.eventos) =====
  const ss = {
    get: (k) => { try { return sessionStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { sessionStorage.setItem(k, v); } catch {} }
  };

  const rid = () => {
    try { return crypto.randomUUID(); }
    catch { return 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 12); }
  };

  const SESSAO = ss.get('al_s') || (() => { const v = rid(); ss.set('al_s', v); return v; })();

  const ORIG = (() => {
    const saved = ss.get('al_o');
    if (saved) { try { return JSON.parse(saved); } catch {} }
    const q = new URLSearchParams(location.search);
    const ref = document.referrer || '';
    let host = '';
    try { host = ref ? new URL(ref).hostname : ''; } catch {}
    const porRef = !host || host === location.hostname ? 'direto'
      : /instagram/.test(host) ? 'instagram'
      : /facebook|fb\./.test(host) ? 'facebook'
      : /google/.test(host) ? 'google'
      : /whatsapp|wa\.me/.test(host) ? 'whatsapp'
      : /linkedin/.test(host) ? 'linkedin'
      : 'outro_site';
    const o = {
      origem: (q.get('origem') || q.get('utm_source') || porRef).toLowerCase().slice(0, 40),
      utm_source: q.get('utm_source'),
      utm_medium: q.get('utm_medium'),
      utm_campaign: q.get('utm_campaign'),
      referrer: host || null
    };
    ss.set('al_o', JSON.stringify(o));
    return o;
  })();

  const DISP = matchMedia('(max-width: 820px)').matches ? 'celular' : 'computador';
  let FILA = [];

  const enviar = (beacon) => {
    if (!FILA.length) return;
    const corpo = JSON.stringify({ sessao: SESSAO, dispositivo: DISP, ...ORIG, eventos: FILA.splice(0, 40) });
    try {
      if (beacon && navigator.sendBeacon && navigator.sendBeacon(EVT_URL, new Blob([corpo], { type: 'text/plain' }))) return;
      fetch(EVT_URL, { method: 'POST', headers: { 'content-type': 'text/plain' }, body: corpo, keepalive: true }).catch(() => {});
    } catch {}
  };

  const ev = (evento, dados) => {
    FILA.push({ evento, t: Date.now(), pagina: location.pathname, dados: dados || {} });
    if (FILA.length >= 15) enviar(false);
  };

  setInterval(() => enviar(false), 4000);

  const T0 = Date.now();
  let visivelMs = 0;
  let visivelDesde = document.hidden ? 0 : Date.now();
  let rolMax = 0;
  let saiu = false;
  const vistas = new Set();

  const fimVisivel = () => {
    if (visivelDesde) {
      visivelMs += Date.now() - visivelDesde;
      visivelDesde = 0;
    }
  };

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      fimVisivel();
      ev('aba_oculta', { segundos: Math.round(visivelMs / 1000) });
      enviar(true);
    } else {
      visivelDesde = Date.now();
      ev('aba_voltou');
    }
  });

  addEventListener('pagehide', () => {
    if (saiu) return;
    saiu = true;
    fimVisivel();
    ev('saida', {
      segundos_total: Math.round((Date.now() - T0) / 1000),
      segundos_ativos: Math.round(visivelMs / 1000),
      rolagem_max: rolMax,
      secoes_vistas: vistas.size,
      ultima_secao: [...vistas].pop() || null
    });
    enviar(true);
  });

  addEventListener('error', (e) => {
    ev('erro_js', { msg: String(e.message || '').slice(0, 150), linha: e.lineno || 0 });
  });

  ev('visita', {
    titulo: document.title.slice(0, 80),
    largura: innerWidth,
    idioma: navigator.language || '',
    hash: location.hash || null,
    volta: !!ss.get('al_v')
  });
  ss.set('al_v', '1');

  const secT = {};
  const ioSec = new IntersectionObserver((entries) => {
    entries.forEach((x) => {
      const id = x.target.id;
      if (!id) return;
      if (x.isIntersecting) {
        secT[id] = Date.now();
        if (!vistas.has(id)) {
          vistas.add(id);
          ev('secao_vista', { secao: id, ordem: vistas.size, segundos_desde_inicio: Math.round((Date.now() - T0) / 1000) });
        }
      } else if (secT[id]) {
        const seg = Math.round((Date.now() - secT[id]) / 1000);
        delete secT[id];
        if (seg >= 3) ev('secao_tempo', { secao: id, segundos: seg });
      }
    });
  }, { threshold: 0.35 });

  document.querySelectorAll('main section[id], footer[id]').forEach((el) => ioSec.observe(el));

  const marcos = [25, 50, 75, 90, 100];
  addEventListener('scroll', () => {
    const h = document.documentElement;
    const pct = Math.min(100, Math.round(((h.scrollTop + innerHeight) / h.scrollHeight) * 100));
    while (marcos.length && pct >= marcos[0]) {
      const m = marcos.shift();
      rolMax = m;
      ev('rolagem', { pct: m, segundos: Math.round((Date.now() - T0) / 1000) });
    }
  }, { passive: true });

  function track(n, d) {
    try { (window.dataLayer = window.dataLayer || []).push({ event: n }); } catch {}
    const m = String(n).match(/^(cta|plano)_(.+)$/);
    if (m && m[1] === 'cta') ev('cta_clique', { cta: m[2], ...(d || {}) });
    else if (m && m[1] === 'plano') ev('plano_clique', { plano: m[2] });
    else if (n === 'lead') ev('form_concluido', d || {});
    else if (/^[a-z][a-z0-9_]{1,39}$/.test(n)) ev(n, d || {});
  }

  document.addEventListener('click', (e) => {
    const ctaEl = e.target.closest('[data-cta]');
    if (ctaEl) track('cta_' + ctaEl.dataset.cta);

    const a = e.target.closest('a');
    if (!a || a.dataset.cta) return;
    const href = a.getAttribute('href') || '';
    if (href.startsWith('#')) ev('nav_clique', { destino: href, local: a.closest('nav') ? 'menu' : a.closest('footer') ? 'rodape' : 'pagina' });
    else if (href.startsWith('mailto:')) ev('email_clique');
    else if (/instagram\.com/.test(href)) ev('instagram_clique', { local: a.closest('footer') ? 'rodape' : 'pagina' });
    else if (/wa\.me|whatsapp/.test(href)) ev('whatsapp_clique');
    else ev('link_clique', { href: href.slice(0, 120) });
  }, true);


  // ===== 8. FORMULÁRIO DE LEAD (SUPABASE + FALLBACK WHATSAPP) =====
  const form = document.getElementById('form');
  const fmsg = document.getElementById('fmsg');
  let formIni = 0;

  document.querySelectorAll('[data-plano]').forEach((el) => {
    el.addEventListener('click', () => {
      const sel = document.getElementById('f-plano');
      if (sel) sel.value = el.dataset.plano;
      track('plano_' + el.dataset.plano);
    });
  });

  if (form) {
    form.addEventListener('focusin', () => {
      if (!formIni) {
        formIni = Date.now();
        ev('form_inicio');
      }
    });

    form.querySelectorAll('input, select').forEach((el) => {
      if (el.id === 'f-site') return;
      el.addEventListener('change', () => {
        ev('form_campo', {
          campo: el.id,
          preenchido: !!el.value.trim(),
          segundos: formIni ? Math.round((Date.now() - formIni) / 1000) : 0
        });
      });
    });

    addEventListener('pagehide', () => {
      if (formIni && !form.classList.contains('done')) {
        const campos = [...form.querySelectorAll('input, select')]
          .filter((x) => x.id !== 'f-site' && x.id !== 'f-plano' && x.value.trim())
          .map((x) => x.id);
        ev('form_abandonado', { campos, segundos: Math.round((Date.now() - formIni) / 1000) });
      }
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const val = (id) => (document.getElementById(id)?.value || '').trim();
      const tel = val('f-tel').replace(/\D/g, '');
      const falta = [
        !val('f-nome') && 'seu nome',
        !val('f-neg') && 'nome da empresa',
        tel.length < 10 && 'WhatsApp com DDD'
      ].filter(Boolean);

      if (falta.length) {
        ev('form_erro', { faltando: falta });
        fmsg.textContent = 'Falta preencher: ' + falta.join(', ') + '.';
        document.getElementById(!val('f-nome') ? 'f-nome' : !val('f-neg') ? 'f-neg' : 'f-tel')?.focus();
        return;
      }

      ev('form_enviado', {
        plano: val('f-plano'),
        tipo: val('f-tipo') || null,
        segundos: formIni ? Math.round((Date.now() - formIni) / 1000) : 0
      });

      const btn = document.getElementById('f-btn');
      btn.disabled = true;
      btn.textContent = 'Enviando…';
      fmsg.textContent = '';

      const dados = {
        nome: val('f-nome'),
        negocio: val('f-neg'),
        telefone: tel,
        tipo: val('f-tipo'),
        plano: val('f-plano'),
        site: val('f-site'),
        pagina: location.pathname + location.search,
        sessao: SESSAO,
        ...ORIG
      };

      let gravou = false;
      try {
        const r = await fetch(LEAD_URL, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(dados)
        });
        const d = await r.json();
        gravou = r.ok && d.ok;
        if (!gravou && d.erro) {
          ev('lead_recusado', { erro: String(d.erro).slice(0, 80) });
          fmsg.textContent = d.erro;
          btn.disabled = false;
          btn.textContent = 'Quero minha demonstração grátis';
          return;
        }
      } catch (err) {
        ev('lead_falhou', { erro: String(err?.message || err).slice(0, 80) });
      }

      if (!gravou) {
        const txt = `Olá, Arktos Leon! Sou ${val('f-nome')}, da empresa ${val('f-neg')}${val('f-tipo') ? ' (' + val('f-tipo') + ')' : ''}. WhatsApp: ${val('f-tel')}. Interesse: ${val('f-plano')}. Quero ver uma demonstração.`;
        const url = WHATSAPP
          ? `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(txt)}`
          : `mailto:${EMAIL}?subject=${encodeURIComponent('Demonstração - ' + val('f-neg'))}&body=${encodeURIComponent(txt)}`;
        ev('form_plano_b', { canal: WHATSAPP ? 'whatsapp' : 'email' });
        const a = document.createElement('a');
        a.href = url;
        if (WHATSAPP) { a.target = '_blank'; a.rel = 'noopener'; }
        document.body.appendChild(a);
        a.click();
        a.remove();
      }

      form.classList.add('done');
      track('lead', { gravou });
      enviar(false);
    });
  }


  // ===== 2.0.0: INTERAÇÕES DO NOVO SITE =====
  const $ = (s, r = document) => r.querySelector(s);
  const brl = (n) => 'R$ ' + Math.round(n).toLocaleString('pt-BR');
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Lanterna do hero: o painel só aparece nítido onde a luz passa
  const lant = $('#lanterna');
  if (lant) {
    const barras = [22, 30, 26, 41, 38, 55, 92, 70, 48, 35, 28, 20].map((h, i) => `<i style="--h:${h}%"${i === 6 ? ' class="pico"' : ''}></i>`).join('');
    const html = `
      <div class="p-kpis">
        <div class="p-kpi"><small>Vendas hoje</small><strong>R$ 4.180</strong> <span class="up">+18%</span></div>
        <div class="p-kpi"><small>Sem resposta</small><strong>23</strong> <span class="down">perdidas</span></div>
        <div class="p-kpi"><small>Top vendedor</small><strong>Juliana</strong></div>
      </div>
      <p class="p-alerta">Às 19h chegam 3x mais mensagens, e ninguém está atendendo.</p>
      <div class="p-graf">${barras}<span style="left:12px">8h</span><span style="left:50%">14h</span><span style="right:12px">20h</span></div>`;
    lant.querySelectorAll('.painel').forEach((p) => { p.innerHTML = html; });
    const dica = $('#lanterna-dica');
    let mexeu = false;
    const mover = (cx, cy) => {
      const r = lant.getBoundingClientRect();
      lant.style.setProperty('--x', ((cx - r.left) / r.width * 100) + '%');
      lant.style.setProperty('--y', ((cy - r.top) / r.height * 100) + '%');
      if (!mexeu) { mexeu = true; ev('lanterna_usada'); if (dica) dica.textContent = 'Isso é o que o painel do dono mostra todo dia.'; }
    };
    lant.addEventListener('pointermove', (e) => mover(e.clientX, e.clientY));
    lant.addEventListener('pointerdown', (e) => mover(e.clientX, e.clientY));
    if (!calmo) {
      let t = 0;
      const passeio = () => {
        if (mexeu) return;
        t += 0.012;
        lant.style.setProperty('--x', (50 + 34 * Math.cos(t)) + '%');
        lant.style.setProperty('--y', (50 + 26 * Math.sin(t * 1.6)) + '%');
        requestAnimationFrame(passeio);
      };
      requestAnimationFrame(passeio);
    } else {
      lant.style.setProperty('--raio', '9999px');
    }
  }

  // Calculadora de perda com a conta aberta
  const ids = ['msg', 'sem', 'conv', 'ticket'];
  const inp = Object.fromEntries(ids.map((k) => [k, $('#c-' + k)]));
  if (inp.msg) {
    let usou = false;
    const calc = () => {
      const v = Object.fromEntries(ids.map((k) => [k, +inp[k].value]));
      ids.forEach((k) => {
        const el = inp[k];
        el.style.setProperty('--p', ((el.value - el.min) / (el.max - el.min) * 100) + '%');
      });
      $('#o-msg').textContent = v.msg;
      $('#o-sem').textContent = v.sem + '%';
      $('#o-conv').textContent = v.conv;
      $('#o-ticket').textContent = brl(v.ticket);
      const mes = v.msg * 30 * (v.sem / 100) * (v.conv / 100) * v.ticket;
      $('#r-valor').textContent = brl(mes);
      $('#r-ano').textContent = brl(mes * 12);
      $('#r-conta').textContent = `${v.msg} mensagens × 30 dias × ${v.sem}% sem resposta × ${v.conv}% de conversão × ${brl(v.ticket)}`;
      return mes;
    };
    ids.forEach((k) => inp[k].addEventListener('input', () => {
      const m = calc();
      if (!usou) { usou = true; ev('calculadora_usada'); }
      clearTimeout(calc.t);
      calc.t = setTimeout(() => ev('calculadora_valor', { mensal: Math.round(m) }), 1500);
    }));
    calc();
  }

  // Interruptor: planilha no escuro x painel com visão
  const chave = $('#chave');
  const palco = $('#palco');
  const contar = (el) => {
    const alvo = +el.dataset.num; const pre = el.dataset.pre || ''; const suf = el.dataset.suf || '';
    if (calmo) return;
    const t0 = performance.now();
    const passo = (t) => {
      const k = Math.min(1, (t - t0) / 900);
      el.textContent = pre + Math.round(alvo * (1 - Math.pow(1 - k, 3))).toLocaleString('pt-BR') + suf;
      if (k < 1) requestAnimationFrame(passo);
    };
    requestAnimationFrame(passo);
  };
  if (chave && palco) {
    chave.addEventListener('click', () => {
      const on = chave.getAttribute('aria-checked') !== 'true';
      chave.setAttribute('aria-checked', String(on));
      palco.dataset.modo = on ? 'visao' : 'escuro';
      $('#chave-txt').textContent = on ? 'Com visão' : 'No escuro';
      if (on) palco.querySelectorAll('[data-num]').forEach(contar);
      ev('interruptor', { modo: on ? 'visao' : 'escuro' });
    });
  }

  // Mapa de calor: vendas por dia e hora
  const calor = $('#calor');
  if (calor) {
    const dias = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
    const horas = Array.from({ length: 12 }, (_, i) => 9 + i);
    const base = [0.3, 0.35, 0.4, 0.5, 0.75, 1, 0.45];
    const curva = (h) => (h >= 18 && h <= 20 ? 1 : h >= 12 && h <= 13 ? 0.7 : 0.35);
    let html = '<span></span>' + horas.map((h) => `<span class="hora">${h % 3 === 0 ? h + 'h' : ''}</span>`).join('');
    dias.forEach((d, di) => {
      html += `<span class="rot">${d}</span>`;
      horas.forEach((h) => {
        const n = Math.round(30 * base[di] * curva(h) + ((di * 7 + h * 3) % 5));
        const a = Math.min(1, 0.12 + n / 32);
        html += `<button type="button" aria-pressed="false" data-d="${d}" data-h="${h}" data-n="${n}" style="--a:${a.toFixed(2)}" class="${n >= 22 ? 'alto' : ''}" aria-label="${d} ${h}h: ${n} vendas"></button>`;
      });
    });
    calor.innerHTML = html;
    const info = $('#calor-info');
    calor.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      calor.querySelectorAll('[aria-pressed=true]').forEach((x) => x.setAttribute('aria-pressed', 'false'));
      b.setAttribute('aria-pressed', 'true');
      const n = +b.dataset.n;
      info.textContent = `${b.dataset.d}, ${b.dataset.h}h: ${n} vendas. ` + (n >= 22 ? 'Horário de pico: vale ter mais gente ou a IA atendendo.' : n <= 8 ? 'Horário fraco: bom momento para promoção ou mensagem para clientes antigos.' : 'Movimento normal.');
      ev('calor_clique');
    });
  }

  // Segmentos: conversa de exemplo + o que muda
  const SEG = {
    clinica: {
      p: 'Na clínica ou consultório',
      t: 'Clínica e consultório',
      chat: [['cli', 'Oi, tem horário com a dermatologista essa semana?'], ['ia', 'Oi! Tenho quinta às 14h ou sexta às 9h30. Qual prefere?'], ['cli', 'Quinta 14h'], ['ia', 'Pronto, agendado. Te lembro um dia antes e você confirma por aqui.'], ['dono', 'Resumo de hoje: 12 consultas marcadas pela IA, 2 faltas evitadas']],
      i: ['Agenda e confirma consultas 24h, inclusive à noite', 'Lembrete um dia antes reduz faltas', 'Painel com faltas, retornos e procedimentos que mais saem']
    },
    salao: {
      p: 'No salão ou estúdio de estética',
      t: 'Salão e estética',
      chat: [['cli', 'Quanto é escova + hidratação?'], ['ia', 'R$ 90 o combo. Tem vaga amanhã 10h com a Bia ou 16h com a Lu.'], ['cli', '16h com a Lu'], ['ia', 'Marcado! Quer adicionar design de sobrancelha por R$ 35?'], ['dono', 'Lu foi a profissional que mais faturou na semana']],
      i: ['Tabela de preços e agenda respondidas na hora', 'Oferta de serviço extra em cada agendamento', 'Ranking de profissionais e horários ociosos']
    },
    restaurante: {
      p: 'No restaurante ou delivery',
      t: 'Restaurante e delivery',
      chat: [['cli', 'Vocês entregam no Tatuapé?'], ['ia', 'Entregamos sim, taxa R$ 6 e uns 40 minutos. Quer ver o cardápio?'], ['cli', 'Quero 2 marmitas de frango'], ['ia', 'Anotado: 2 marmitas de frango, R$ 52 com entrega. Pix ou cartão na entrega?'], ['dono', 'Sexta 19h é seu pico. Frango vendeu 3x mais que peixe']],
      i: ['Pedidos anotados sem erro, direto do WhatsApp', 'Pratos que mais vendem e os que só dão prejuízo', 'Picos de horário para escalar a equipe certa']
    },
    loja: {
      p: 'Na loja física ou on-line',
      t: 'Loja e e-commerce',
      chat: [['cli', 'Tem o tênis branco no 38?'], ['ia', 'Tem sim, último par no 38. Separo pra você? Envio o link de pagamento.'], ['cli', 'Separa!'], ['ia', 'Separado por 2 horas. Link enviado.'], ['dono', '42 unidades de sabonete paradas há 30 dias. Sugestão: combo']],
      i: ['Estoque consultado e venda fechada no chat', 'Produtos que mais vendem e os encalhados', 'Vendedor que mais converte e por qual canal']
    },
    servico: {
      p: 'Na empresa de serviços',
      t: 'Serviços e escritório',
      chat: [['cli', 'Preciso de orçamento para manutenção do ar'], ['ia', 'Claro. Quantos aparelhos e qual bairro?'], ['cli', '3 aparelhos, Moema'], ['ia', 'Fica R$ 450. Posso agendar a visita técnica para terça?'], ['dono', '7 orçamentos enviados hoje, 3 aceitos. Cobrança de 2 vencidas enviada']],
      i: ['Orçamentos e agendamentos automáticos', 'Cobranças e lembretes sem planilha manual', 'Taxa de orçamentos aceitos por técnico ou vendedor']
    }
  };
  const segBtns = document.querySelectorAll('[data-seg]');
  let segTimer = [];
  const mostrarSeg = (k) => {
    const s = SEG[k];
    segBtns.forEach((b) => b.setAttribute('aria-selected', String(b.dataset.seg === k)));
    $('#seg-titulo').textContent = s.p + ', isso muda:';
    $('#seg-itens').innerHTML = s.i.map((x) => `<li>${x}</li>`).join('');
    const chat = $('#seg-chat');
    segTimer.forEach(clearTimeout); segTimer = [];
    chat.innerHTML = '';
    s.chat.forEach(([q, txt], i) => {
      const add = () => {
        chat.querySelector('.digitando')?.remove();
        const m = document.createElement('p');
        m.className = 'msg ' + q;
        m.textContent = txt;
        chat.appendChild(m);
        if (s.chat[i + 1] && s.chat[i + 1][0] === 'ia' && !calmo) {
          const d = document.createElement('div');
          d.className = 'digitando';
          d.innerHTML = '<i></i><i></i><i></i>';
          chat.appendChild(d);
        }
      };
      if (calmo) add(); else segTimer.push(setTimeout(add, i * 900));
    });
  };
  segBtns.forEach((b) => b.addEventListener('click', () => { mostrarSeg(b.dataset.seg); ev('segmento', { seg: b.dataset.seg }); }));
  if (segBtns.length) {
    const ioSeg = new IntersectionObserver((es) => {
      if (es[0].isIntersecting) { mostrarSeg('clinica'); ioSeg.disconnect(); }
    }, { threshold: 0.3 });
    ioSeg.observe($('#seg-painel'));
  }

  // Rodapé, WhatsApp flutuante e barra mobile
  const anoEl = $('#ano');
  if (anoEl) anoEl.textContent = new Date().getFullYear();
  const waBtn = $('#wa');
  if (waBtn && WHATSAPP) {
    waBtn.href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent('Olá, Arktos Leon! Quero conhecer as soluções de automação.')}`;
    waBtn.target = '_blank'; waBtn.rel = 'noopener'; waBtn.classList.add('on');
  }
  const mbar = $('#mbar');
  if (mbar) {
    let heroOut = false, contatoIn = false;
    const upd = () => mbar.classList.toggle('on', heroOut && !contatoIn);
    new IntersectionObserver((es) => es.forEach((x) => {
      if (x.target.id === 'hero') heroOut = !x.isIntersecting;
      if (x.target.id === 'contato') contatoIn = x.isIntersecting;
      upd();
    })).observe($('#hero'));
    new IntersectionObserver((es) => es.forEach((x) => { contatoIn = x.isIntersecting; upd(); })).observe($('#contato'));
  }
})();
