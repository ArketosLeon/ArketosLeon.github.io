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

  // ===== 2. CURSOR SPOTLIGHT TRACKING =====
  document.querySelectorAll('.spotlight').forEach((card) => {
    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
      card.style.setProperty('--my', `${e.clientY - rect.top}px`);
    });
  });

  // ===== 3. TEMA CLARO / ESCURO & MENU MOBILE =====
  const themeBtn = document.getElementById('theme-toggle');
  const themeIcon = themeBtn ? themeBtn.querySelector('.theme-icon') : null;
  const SUN_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>';
  const MOON_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>';

  const applyTheme = (theme) => {
    document.documentElement.setAttribute('data-theme', theme);
    if (themeIcon) themeIcon.innerHTML = theme === 'dark' ? SUN_SVG : MOON_SVG;
    try { localStorage.setItem('al_theme', theme); } catch {}
  };

  const savedTheme = (() => { try { return localStorage.getItem('al_theme'); } catch { return null; } })();
  applyTheme(savedTheme === 'light' ? 'light' : 'dark');

  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      ev('tema_alterado', { tema: next });
    });
  }

  const menuBtn = document.getElementById('menu-toggle');
  const drawer = document.getElementById('mobile-drawer');
  if (menuBtn && drawer) {
    menuBtn.addEventListener('click', () => {
      const isOpen = !drawer.hidden;
      drawer.hidden = isOpen;
      menuBtn.setAttribute('aria-expanded', String(!isOpen));
    });
    drawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        drawer.hidden = true;
        menuBtn.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // ===== 4. SIMULADOR INTERATIVO WHATSAPP 24H (HERO) =====
  const SCENARIOS = {
    cliente: {
      title: 'Assistente IA · Seu Negócio',
      status: 'online 24h · responde texto e áudio',
      messages: [
        { dir: 'in', text: 'Oi! Vocês têm horário amanhã à tarde?' },
        { dir: 'out', text: 'Olá! Tenho 14h, 15h30 e 17h disponíveis. Qual fica melhor para você?' },
        { dir: 'in', text: 'Pode ser 15h30!' },
        { dir: 'out', text: 'Reservado para amanhã às 15h30 ✓ Te envio um lembrete na véspera para confirmar. Posso ajudar em algo mais?' }
      ],
      quick: [
        { label: 'Aceitam Pix/cartão?', reply: 'Aceitamos Pix, crédito e débito. Se quiser, já envio o comprovante e localização!' },
        { label: 'Mandei um áudio', reply: 'Ouvi seu áudio perfeitamente! Já anotei sua observação no agendamento e avisei a equipe.' },
        { label: 'Preciso remarcar', reply: 'Sem problema! Tenho quinta às 10h ou sexta às 16h. Qual você prefere?' }
      ]
    },
    recepcao: {
      title: 'Modo Recepção · Agenda Viva',
      status: 'sincronizado com Google Agenda',
      messages: [
        { dir: 'in', text: 'agenda hoje' },
        { dir: 'out', text: 'Hoje (14 agendados · 2 vagas livres):\n• 09:00 Mariana S. (Confirmado)\n• 10:30 Carlos M. (Pendente)\n• 14:00 LIVRE\n• 15:30 Lucas R. (Confirmado)' },
        { dir: 'in', text: 'encaixar Juliana às 14h' },
        { dir: 'out', text: 'Pronto! Juliana encaixada hoje às 14h e confirmação enviada no WhatsApp dela ✓' }
      ],
      quick: [
        { label: 'Bloquear sexta 18h', reply: 'Horário de sexta às 18h bloqueado. Nenhum cliente verá essa vaga disponível.' },
        { label: 'Ver pendências', reply: '2 clientes ainda não confirmaram para amanhã. Deseja disparar lembrete agora?' },
        { label: 'Lista de espera', reply: '3 clientes estão na fila de espera. Posso oferecer a próxima vaga aberta automaticamente!' }
      ]
    },
    dono: {
      title: 'Painel do Dono · Controle Total',
      status: 'vendas, equipe e caixa no celular',
      messages: [
        { dir: 'in', text: 'quem vendeu mais essa semana?' },
        { dir: 'out', text: 'Ranking da Semana (Total R$ 28.450):\n1. IA 24h (noite/fds): 41 vendas · R$ 11.200\n2. Camila R.: 34 vendas · R$ 9.850\n3. Rafael M.: 25 vendas · R$ 7.400' }
      ],
      quick: [
        { label: 'Como está o mês?', reply: 'Faturamento +34% vs mês passado. 94 vendas aconteceram fora do horário comercial graças à IA 24h.' },
        { label: 'Quem responde mais rápido?', reply: 'IA 24h: 3,1s · Camila: 4 min · Rafael: 9 min. Zero clientes ficaram sem resposta hoje.' },
        { label: 'Pendências de hoje', reply: 'Tudo em dia! 18 agendamentos confirmados e planilhas sincronizadas sem nenhum erro.' }
      ]
    }
  };

  const chatBox = document.getElementById('demo-chat');
  const quickBox = document.getElementById('demo-quick');
  const demoTitle = document.getElementById('demo-title');
  const demoStatus = document.getElementById('demo-status');
  const demoTabs = document.querySelectorAll('.demo-tab');
  let demoTimer = null;

  const appendMsg = (dir, text, extraClass = '') => {
    const div = document.createElement('div');
    div.className = `msg ${dir}${extraClass ? ' ' + extraClass : ''}`;
    div.innerHTML = text.replace(/\n/g, '<br>');
    chatBox.appendChild(div);
    chatBox.scrollTop = chatBox.scrollHeight;
    return div;
  };

  const renderScenario = (role) => {
    const sc = SCENARIOS[role];
    if (!sc || !chatBox || !quickBox) return;
    if (demoTimer) clearTimeout(demoTimer);

    demoTitle.textContent = sc.title;
    demoStatus.textContent = sc.status;
    chatBox.innerHTML = '';
    quickBox.innerHTML = '';

    sc.messages.forEach((m, idx) => {
      setTimeout(() => appendMsg(m.dir, m.text), idx * 130);
    });

    sc.quick.forEach((q) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'quick-btn';
      btn.textContent = q.label;
      btn.addEventListener('click', () => {
        appendMsg('in', q.label);
        const typing = appendMsg('out', 'digitando…', 'typing');
        ev('simulador_interacao', { perfil: role, pergunta: q.label });
        demoTimer = setTimeout(() => {
          typing.remove();
          appendMsg('out', q.reply);
        }, 520);
      });
      quickBox.appendChild(btn);
    });
  };

  demoTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      demoTabs.forEach((t) => {
        t.classList.remove('active');
        t.setAttribute('aria-selected', 'false');
      });
      tab.classList.add('active');
      tab.setAttribute('aria-selected', 'true');
      const role = tab.dataset.role;
      renderScenario(role);
      ev('simulador_aba', { perfil: role });
    });
  });

  renderScenario('cliente');

  // ===== 5. VITRINE INTERATIVA: CADA NEGÓCIO UM EXEMPLO PRÁTICO =====
  const NICHES = {
    clinica: {
      badge: 'EXEMPLO REAL · CLÍNICAS, FISIOTERAPIA & ODONTO',
      title: 'Clínica atendendo paciente, recepção e dono no mesmo WhatsApp',
      desc: 'O paciente agenda, remarca ou cancela 24h sozinho e confirma pelo lembrete na véspera. A recepção vê vagas livres e encaixes. O dono recebe a taxa de ocupação dos próximos 7 dias no celular.',
      segmentSelect: 'Clínica médica ou consultório',
      previewLabel: 'clinica-3em1.whatsapp.arktos',
      steps: [
        ['01', 'Paciente chama às 21h40 no WhatsApp pedindo avaliação de fisioterapia.'],
        ['02', 'IA consulta a agenda real, reserva o horário e dispara lembrete automático 24h antes.'],
        ['03', 'Se houver desistência, a IA aciona a lista de espera e preenche o horário vago sozinha.']
      ],
      impacts: ['✓ Até -70% de faltas', '✓ Recepção sem sobrecarga', '✓ Resumo diário do dono'],
      preview: [
        { type: 'user', text: 'Boa noite! Preciso marcar uma avaliação de coluna para amanhã.' },
        { type: 'bot', text: 'Boa noite! Temos vaga amanhã às 10h com Dr. Rafael ou às 16h30 com Dra. Camila. Qual prefere?' },
        { type: 'sys', text: '[ARKTOS ENGINE] Google Agenda atualizado · Lembrete D-1 agendado · Painel do Dono: Ocupação subiu para 89%.' }
      ]
    },
    estetica: {
      badge: 'EXEMPLO REAL · SALÕES, BARBEARIAS & ESTÉTICA',
      title: 'Agenda cheia sem precisar parar o atendimento para responder celular',
      desc: 'Enquanto você ou sua equipe estão com a mão na massa atendendo um cliente, a IA responde valores, mostra horários disponíveis por profissional e envia lembrete com endereço.',
      segmentSelect: 'Salão ou barbearia',
      previewLabel: 'agenda-estetica.arktos',
      steps: [
        ['01', 'Cliente escolhe serviço (corte, coloração, limpeza de pele) e profissional preferido.'],
        ['02', 'IA verifica duração exata do procedimento e trava o bloco certo na agenda.'],
        ['03', '20 dias depois, a automação lembra o cliente do retorno de manutenção automaticamente.']
      ],
      impacts: ['✓ Mais retornos recorrentes', '✓ Zero interrupção no salão', '✓ Confirmação automática'],
      preview: [
        { type: 'user', text: 'Oi! Quero fazer corte + escova com a Carla no sábado.' },
        { type: 'bot', text: 'Oi! A Carla tem sábado às 11h e às 14h30 (duração 1h30). Posso reservar às 11h pra você?' },
        { type: 'sys', text: '[LEON COMERCIAL] Lembrete automático de retorno programado para +25 dias.' }
      ]
    },
    delivery: {
      badge: 'EXEMPLO REAL · RESTAURANTES, PIZZARIAS & DELIVERY',
      title: 'Atendimento sem fila no pico da noite + cardápio digital próprio',
      desc: 'Sexta às 20h30 com 30 mensagens ao mesmo tempo: ninguém fica esperando. A IA responde cardápio, tira dúvidas, envia link direto do pedido sem comissão abusiva e avisa quando sai para entrega.',
      segmentSelect: 'Restaurante ou delivery',
      previewLabel: 'pedido-express-24h.arktos',
      steps: [
        ['01', 'Cliente chama no WhatsApp pedindo cardápio ou promoção do dia.'],
        ['02', 'IA responde em 2 segundos, sugere combo/bebida (upsell) e gera o resumo do pedido.'],
        ['03', 'Integração envia status automático ("Em preparo" → "Saiu para entrega") no WhatsApp.']
      ],
      impacts: ['✓ Zero fila no horário de pico', '✓ Ticket médio maior com combos', '✓ Menos dependência de apps'],
      preview: [
        { type: 'user', text: 'Manda o cardápio! Quero 1 pizza meia calabresa meia portuguesa.' },
        { type: 'bot', text: 'Anotado! Quer adicionar borda recheada ou refrigerante 2L com R$ 6 de desconto no combo?' },
        { type: 'sys', text: '[PEDIDO #482] Enviado para cozinha · Previsão: 35 min · Status automático ativado.' }
      ]
    },
    loja: {
      badge: 'EXEMPLO REAL · LOJAS, E-COMMERCE & CATÁLOGO',
      title: 'Vendedor 24h no WhatsApp integrado ao seu site e estoque',
      desc: 'O cliente clica no anúncio do Instagram ou no seu site, tira dúvidas sobre tamanho, frete e parcelamento com a IA e já recebe o link de pagamento ou agendamento de retirada na loja.',
      segmentSelect: 'Loja ou e-commerce',
      previewLabel: 'vendas-loja-ia.arktos',
      steps: [
        ['01', 'Lead vem do Instagram ou do site desenvolvido pela Arktos Leon.'],
        ['02', 'IA responde medidas, cores, prazo de entrega e envia link direto de Pix ou cartão.'],
        ['03', 'Se o cliente não finalizar em 2 horas, um follow-up educado recupera a venda sozinho.']
      ],
      impacts: ['✓ Vendas de madrugada', '✓ Recuperação automática de carrinho', '✓ Site + WhatsApp integrados'],
      preview: [
        { type: 'user', text: 'Esse tênis tem no tamanho 41? Entrega em Osasco?' },
        { type: 'bot', text: 'Temos sim, últimas 2 unidades no 41! Para Osasco chega amanhã via motoboy. Quer que eu gere o link do Pix?' },
        { type: 'sys', text: '[CRM + SITE] Lead registrado · Origem: Instagram · Follow-up de 2h pronto caso não pague.' }
      ]
    },
    servicos: {
      badge: 'EXEMPLO REAL · ESCRITÓRIOS, PRESTADORES & B2B',
      title: 'Qualificação comercial automática + site executivo + IA com seus documentos',
      desc: 'Ideal para contabilidade, advocacia, engenharia, imobiliárias e prestadores: a IA faz a triagem inicial, coleta os dados do orçamento, agenda reunião e consulta seus documentos internos.',
      segmentSelect: 'Empresa B2B / Escritório',
      previewLabel: 'triagem-b2b-ia.arktos',
      steps: [
        ['01', 'Cliente preenche o formulário do site ou chama no WhatsApp pedindo orçamento.'],
        ['02', 'IA coleta escopo, urgência e cidade, registrando tudo organizado no CRM/planilha.'],
        ['03', 'Seu time comercial recebe o lead já qualificado e com horário de reunião reservado.']
      ],
      impacts: ['✓ Leads qualificados na hora', '✓ Orçamentos organizados', '✓ Opção de IA local e sigilosa'],
      preview: [
        { type: 'user', text: 'Preciso abrir uma empresa de serviços e saber o valor da mensalidade.' },
        { type: 'bot', text: 'Perfeito! Para passar a estimativa exata, sua operação terá sócios ou será individual, e qual o faturamento previsto?' },
        { type: 'sys', text: '[ARKTOS PRIVADA] Ficha salva no CRM · Reunião de 15 min agendada com consultor.' }
      ]
    }
  };

  const nicheTabs = document.querySelectorAll('.niche-tab');
  const nBadge = document.getElementById('niche-badge');
  const nTitle = document.getElementById('niche-title');
  const nDesc = document.getElementById('niche-desc');
  const nFlow = document.getElementById('niche-flow');
  const nImpact = document.getElementById('niche-impact');
  const nPreviewLabel = document.getElementById('niche-preview-label');
  const nPreviewBody = document.getElementById('niche-preview-body');
  const nCta = document.getElementById('niche-cta');

  const renderNiche = (key) => {
    const data = NICHES[key];
    if (!data || !nTitle) return;
    nBadge.textContent = data.badge;
    nTitle.textContent = data.title;
    nDesc.textContent = data.desc;
    nPreviewLabel.textContent = data.previewLabel;

    nFlow.innerHTML = data.steps
      .map(([num, txt]) => `<div class="flow-item"><span>${num}</span><div>${txt}</div></div>`)
      .join('');

    nImpact.innerHTML = data.impacts
      .map((imp) => `<span class="impact-pill">${imp}</span>`)
      .join('');

    nPreviewBody.innerHTML = data.preview
      .map((item) => {
        if (item.type === 'sys') return `<div class="pv-system">${item.text}</div>`;
        return `<div class="pv-bubble ${item.type}">${item.text}</div>`;
      })
      .join('');

    if (nCta) {
      nCta.dataset.segmento = data.segmentSelect;
    }
  };

  if (nCta) {
    nCta.addEventListener('click', () => {
      const tipoSel = document.getElementById('f-tipo');
      if (tipoSel && nCta.dataset.segmento) tipoSel.value = nCta.dataset.segmento;
    });
  }

  nicheTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      nicheTabs.forEach((t) => {
        t.classList.remove('active');
        t.setAttribute('aria-selected', 'false');
      });
      tab.classList.add('active');
      tab.setAttribute('aria-selected', 'true');
      const key = tab.dataset.niche;
      renderNiche(key);
      ev('exemplo_negocio_aba', { segmento: key });
    });
  });

  renderNiche('clinica');

  // ===== 6. CALCULADORA INTERATIVA DE ROI =====
  const inMsgs = document.getElementById('in-msgs');
  const inTicket = document.getElementById('in-ticket');
  const inPerdas = document.getElementById('in-perdas');
  const outMsgs = document.getElementById('out-msgs');
  const outTicket = document.getElementById('out-ticket');
  const outPerdas = document.getElementById('out-perdas');
  const resHoras = document.getElementById('res-horas');
  const resReceita = document.getElementById('res-receita');

  const fmtBRL = (val) => val.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });

  const updateCalc = () => {
    if (!inMsgs || !inTicket || !inPerdas) return;
    const msgs = Number(inMsgs.value);
    const ticket = Number(inTicket.value);
    const perdas = Number(inPerdas.value);

    const horasMes = Math.round((msgs * 2.5 * 24) / 60);
    const receitaMes = Math.round(perdas * 4 * ticket * 0.6);

    outMsgs.textContent = `${msgs} msgs/dia`;
    outTicket.textContent = fmtBRL(ticket);
    outPerdas.textContent = `${perdas} por semana`;
    resHoras.textContent = `${horasMes}h / mês`;
    resReceita.textContent = `${fmtBRL(receitaMes)} / mês`;
  };

  [inMsgs, inTicket, inPerdas].forEach((el) => {
    if (el) el.addEventListener('input', updateCalc);
  });
  updateCalc();

  // ===== 7. FAQ DINÂMICO =====
  const FAQ_ITEMS = [
    [
      'Quanto custa para começar?',
      'Temos planos a partir de R$ 100/mês para automação no WhatsApp. Para projetos com IA avançada, painel do dono, sites ou aplicativos, você testa uma demonstração grátis e recebe a proposta clara por escrito.'
    ],
    [
      'Como eu acompanho quem vende mais e como está meu negócio?',
      'Você recebe um painel simples e resumos direto no WhatsApp mostrando faturamento, vendas por pessoa da equipe, atendimentos feitos pela IA 24h e taxa de conversão.'
    ],
    [
      'Minha equipe usa planilhas hoje. Como a automação ajuda?',
      'Conectamos seu WhatsApp, agenda e planilhas para os dados serem preenchidos sozinhos — acabando com digitação manual, esquecimentos e erros humanos.'
    ],
    [
      'Tenho uma ideia de aplicativo, mas não entendo de tecnologia. Vocês fazem tudo?',
      'Sim! Você explica sua ideia em uma conversa simples. Nós desenhamos o protótipo para você ver no celular, desenvolvemos e publicamos o aplicativo pronto.'
    ],
    [
      'Preciso trocar meu número de WhatsApp ou sistema atual?',
      'Não. Integramos no WhatsApp e nas ferramentas que você já usa hoje, sem parar sua operação.'
    ],
    [
      'Meus dados e os dos meus clientes ficam seguros?',
      'Sim, seguimos a LGPD com acesso restrito. Para empresas que precisam de sigilo máximo, também implantamos IA local rodando na própria estrutura do cliente.'
    ]
  ];

  const faqList = document.getElementById('faq-list');
  if (faqList) {
    faqList.innerHTML = FAQ_ITEMS.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('');
    faqList.querySelectorAll('details').forEach((d, i) => {
      d.addEventListener('toggle', () => {
        if (d.open) ev('faq_aberta', { n: i + 1, pergunta: FAQ_ITEMS[i][0].slice(0, 80) });
      });
    });
  }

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
          btn.textContent = 'Pedir demonstração grátis';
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

  // ===== 9. RODAPÉ, WHATSAPP FLUTUANTE, BARRA MOBILE & REVEAL =====
  const anoEl = document.getElementById('ano');
  if (anoEl) anoEl.textContent = new Date().getFullYear();

  const waBtn = document.getElementById('wa');
  if (waBtn && WHATSAPP) {
    waBtn.href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent('Olá, Arktos Leon! Quero conhecer as soluções de automação.')}`;
    waBtn.target = '_blank';
    waBtn.rel = 'noopener';
    waBtn.classList.add('on');
  }

  const mbar = document.getElementById('mbar');
  const heroEl = document.getElementById('hero');
  const contactEl = document.getElementById('contato');
  if (mbar && heroEl && contactEl) {
    let heroOut = false;
    let contactIn = false;
    const upd = () => mbar.classList.toggle('on', heroOut && !contactIn);
    const ioBar = new IntersectionObserver((es) => {
      es.forEach((x) => {
        if (x.target.id === 'hero') heroOut = !x.isIntersecting;
        else contactIn = x.isIntersecting;
      });
      upd();
    });
    ioBar.observe(heroEl);
    ioBar.observe(contactEl);
  }

  const reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const ioRev = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    reveals.forEach((el) => ioRev.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('visible'));
  }

  // ===== 10. CONTADOR VIVO NO REEL DE WEBSITE =====
  const liveLeadsEl = document.getElementById('live-leads');
  if (liveLeadsEl) {
    let count = 28;
    setInterval(() => {
      count = count >= 34 ? 28 : count + 1;
      liveLeadsEl.textContent = `+${count}`;
    }, 3200);
  }

  // ===== 11. MONTAGEM PEÇA POR PEÇA SINCRONIZADA COM A BARRA (0% -> 100%) =====
  const buildReels = [...document.querySelectorAll('.build-reel')];
  if (buildReels.length) {
    const prefersReduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const CYCLE_MS = 7000; // 4.8s montando peça por peça + 2.2s pronto 100%
    const BUILD_MS = 4800;

    const states = buildReels.map((el, idx) => {
      const stage = el.querySelector('.build-stage');
      const statusEl = el.querySelector('.morph-status');
      const pctEl = el.querySelector('.morph-pct');
      const pieces = [...el.querySelectorAll('.piece')].map((p) => ({
        el: p,
        start: Number(p.dataset.start || 0),
        span: Number(p.dataset.span || 0.32),
        dx: Number(p.dataset.dx || 0),
        dy: Number(p.dataset.dy || 0),
        rot: Number(p.dataset.rot || 0)
      }));

      const state = {
        el,
        statusEl,
        pctEl,
        pieces,
        startLabel: el.dataset.labelStart || 'MONTANDO...',
        endLabel: el.dataset.labelEnd || 'PRONTO ✓',
        offset: idx * 1500,
        manualPct: null
      };

      if (stage) {
        stage.addEventListener('pointermove', (e) => {
          const r = stage.getBoundingClientRect();
          const ratio = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
          state.manualPct = ratio * 100;
        });
        stage.addEventListener('pointerleave', () => {
          state.manualPct = null;
        });
      }
      return state;
    });

    const applyBuild = (st, pct) => {
      const clamped = Math.max(0, Math.min(100, pct));
      const prog = clamped / 100;
      const rounded = Math.round(clamped);

      st.el.style.setProperty('--p', `${clamped.toFixed(2)}%`);
      if (st.pctEl) st.pctEl.textContent = `${rounded}%`;

      st.pieces.forEach((p) => {
        const raw = Math.max(0, Math.min(1, (prog - p.start) / p.span));
        // Ease out cubic para encaixe suave e físico
        const k = 1 - Math.pow(1 - raw, 3);
        const rem = 1 - k;
        const tx = (p.dx * rem).toFixed(1);
        const ty = (p.dy * rem).toFixed(1);
        const rot = (p.rot * rem).toFixed(1);
        const sc = (0.86 + 0.14 * k).toFixed(3);
        p.el.style.transform = `translate3d(${tx}px, ${ty}px, 0) rotate(${rot}deg) scale(${sc})`;
        p.el.style.opacity = (0.45 + 0.55 * k).toFixed(2);
        p.el.classList.toggle('snapped', raw >= 0.92);
      });

      const done = rounded >= 98;
      st.el.classList.toggle('is-done', done);
      if (st.statusEl) st.statusEl.textContent = done ? st.endLabel : st.startLabel;
    };

    if (prefersReduced) {
      states.forEach((st) => applyBuild(st, 100));
    } else {
      const tick = (now) => {
        states.forEach((st) => {
          if (st.manualPct !== null) {
            applyBuild(st, st.manualPct);
            return;
          }
          const t = (now + st.offset) % CYCLE_MS;
          let pct = 100;
          if (t < BUILD_MS) {
            pct = (t / BUILD_MS) * 100;
          }
          applyBuild(st, pct);
        });
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
  }
})();
