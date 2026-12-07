// Sintonia — núcleo no mundo isolado: instância única por aba, ajustes, ponte com o mundo MAIN (src/main.js),
// navegação interna do YouTube, troca de vídeo, perfil por canal e log. Os recursos (fases 1 a 7) ouvem os eventos daqui:
//   SINT.on('settings' | 'video' | 'nav' | 'ad' | 'lang' | 'ativo' | 'stop', fn)
(() => {
  'use strict';
  const ext = globalThis.chrome;
  const I = globalThis.SINT_I18N, C = globalThis.SINT_COMUM, DEF = globalThis.SINT_DEF;
  if (!ext || !ext.runtime || !I || !C || !DEF) return;

  // Instância única por aba (v1.2.3): a página NÃO desliga a Sintonia.
  //  · Reinjeção com a extensão viva (mesmo mundo isolado): a instância nova acha a velha em globalThis.SINT (a página não alcança o mundo
  //    isolado) e chama SINT.parar(). Nada passa por evento do DOM.
  //  · Recarga da extensão: a velha fica órfã (chrome.runtime.id some) e se desliga sozinha no planoB (1 s). O evento 'sintonia-takeover' continua
  //    sendo disparado só para instâncias órfãs de versões antigas; aqui o ouvinte só obedece se esta instância já está órfã. Forjado pela
  //    página com a extensão viva, é ignorado.
  try { const velha = globalThis.SINT; if (velha && typeof velha.parar === 'function') velha.parar(); } catch (_) {}
  document.dispatchEvent(new Event('sintonia-takeover'));
  let dead = false;
  const onTakeover = () => { if (!alive()) stop(); };
  setTimeout(() => document.addEventListener('sintonia-takeover', onTakeover), 0);
  const alive = () => { try { return !dead && !!ext.runtime.id; } catch (_) { return false; } };

  const SYNC = ext.storage.sync || ext.storage.local;
  const K = DEF.LOCAL;
  const VERSION = ext.runtime.getManifest().version;

  // ───────────────────────── barramento interno ─────────────────────────
  const subs = {};
  const on = (ev, fn) => { (subs[ev] = subs[ev] || []).push(fn); return () => { subs[ev] = (subs[ev] || []).filter((f) => f !== fn); }; };
  const emit = (ev, data) => { for (const fn of (subs[ev] || []).slice()) { try { fn(data); } catch (e) { console.warn('[Sintonia]', ev, e); } } };
  const stops = [];
  const onStop = (fn) => stops.push(fn);

  const S = Object.assign({}, DEF.SYNC);
  let lang = I.detect();

  // ───────────────────────── log local (sem URL, título nem canal) ─────────────────────────
  let logQ = Promise.resolve();
  function log(type, ok, extra) {
    logQ = logQ.then(async () => {
      try {
        const l = (await ext.storage.local.get(K.log))[K.log] || [];
        l.push(Object.assign({ em: Date.now(), type: String(type).slice(0, 40), ok: ok !== false }, extra || {}));
        await ext.storage.local.set({ [K.log]: l.slice(-30) });
      } catch (_) {}
    });
    return logQ;
  }

  // ───────────────────────── ponte com o mundo MAIN ─────────────────────────
  let seq = 0, mainOk = false, mainInfo = null,  chaves = []; // chaves: segredos das instâncias MAIN vistas (a nova e, por instantes, a velha), só para desligá-las na troca de instância (v1.2.3)
  // mainInfo.player // mainInfo.player = false: a ponte está de pé mas a API do player sumiu
  const pend = new Map();
  function bridge(op, ...args) {
    return new Promise((ok) => {
      const id = 's' + (++seq) + '.' + Math.random().toString(36).slice(2, 6);
      const t = setTimeout(() => { pend.delete(id); ok(null); }, 1500);
      pend.set(id, (d) => { clearTimeout(t); ok(d); });
      document.dispatchEvent(new CustomEvent('sintonia:c', { detail: JSON.stringify({ id, op, args }) }));
    });
  }
  // v1.2.3 · 'sintonia:e' vem do mundo MAIN, que é o da página: qualquer script dela pode disparar o mesmo evento. Nada aqui autentica o
  // remetente (um segredo trocado por evento seria legível pela página do mesmo jeito); o que se garante é o FORMATO: só tipos conhecidos,
  // campos conferidos um a um e reconstruídos (campo desconhecido não passa), tamanho limitado, 'res' só para pedido pendente.
  const MAX_EVT = 2e6;
  const isStr = (v, n) => typeof v === 'string' && v.length <= n;
  const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
  const opt = (v, ok) => v === undefined || v === null || ok(v);
  const reVid = /^[\w-]{11}$/, reUC = /^UC[\w-]{20,30}$/, reCanalId = /^(UC[\w-]{20,30}|h:@\S{1,100})$/;
  const vidOk = (v) => v === undefined || v === '' || (typeof v === 'string' && reVid.test(v));
  function canalOk(c) {
    if (c === null || c === undefined) return null;
    if (!c || typeof c !== 'object' || typeof c.id !== 'string' || !reCanalId.test(c.id) || typeof (c.nome || '') !== 'string' || !opt(c.fonte, (f) => ['api', 'inicial', 'dom', 'dom-handle'].includes(f))) return false;
    return { id: c.id, nome: (c.nome || '').slice(0, 200), fonte: c.fonte };
  }
  // devolve o objeto reconstruído, ou null se qualquer campo estiver fora do formato
  function infoOk(d) {
    if (!d || typeof d !== 'object' || Array.isArray(d)) return null;
    if (!vidOk(d.videoId) || !opt(d.player, (v) => typeof v === 'boolean') || !opt(d.shorts, (v) => typeof v === 'boolean') || !opt(d.live, (v) => typeof v === 'boolean')
      || !opt(d.premiere, (v) => typeof v === 'boolean') || !opt(d.ad, (v) => typeof v === 'boolean') || !opt(d.muted, (v) => typeof v === 'boolean')
      || !opt(d.url, (v) => isStr(v, 300) && v[0] === '/') || !opt(d.title, (v) => typeof v === 'string') || !opt(d.author, (v) => typeof v === 'string')
      || !opt(d.playlist, (v) => isStr(v, 100)) || !opt(d.quality, (v) => isStr(v, 40))
      || !opt(d.index, isNum) || !opt(d.rate, isNum) || !opt(d.volume, isNum) || !opt(d.duration, isNum)
      || !opt(d.qualities, (v) => Array.isArray(v) && v.length <= 30 && v.every((q) => isStr(q, 40)))) return null;
    const canal = canalOk(d.canal);
    if (canal === false) return null;
    const o = { player: d.player, shorts: d.shorts, url: d.url, videoId: d.videoId, title: typeof d.title === 'string' ? d.title.slice(0, 400) : d.title, author: typeof d.author === 'string' ? d.author.slice(0, 300) : d.author, live: d.live, premiere: d.premiere, canal, ad: d.ad,
      playlist: d.playlist, index: d.index, rate: d.rate, volume: d.volume, muted: d.muted, quality: d.quality, qualities: d.qualities, duration: d.duration };
    for (const k of Object.keys(o)) if (o[k] === undefined) delete o[k];
    return o;
  }
  const FORMA = {
    video: infoOk,
    ad: (d) => (d && typeof d === 'object' && typeof d.ad === 'boolean' && vidOk(d.videoId) ? { ad: d.ad, videoId: d.videoId } : null),
    qual: (d) => (d && typeof d === 'object' && typeof d.q === 'string' && /^[\w-]{1,40}$/.test(d.q) ? { q: d.q } : null),
    vol: (d) => (d === null ? null : d && typeof d === 'object' && opt(d.volume, isNum) && opt(d.muted, (v) => typeof v === 'boolean') ? { volume: d.volume, muted: d.muted } : undefined),
    inscritos: (d) => {
      if (!d || typeof d !== 'object' || typeof d.ok !== 'boolean') return null;
      const o = { ok: d.ok };
      if (d.motivo !== undefined) { if (!isStr(d.motivo, 40)) return null; o.motivo = d.motivo; }
      if (d.detalhe !== undefined) { if (!isStr(d.detalhe, 100)) return null; o.detalhe = d.detalhe; }
      if (d.paginas !== undefined) { if (!isNum(d.paginas)) return null; o.paginas = d.paginas; }
      if (d.ids !== undefined) { if (!Array.isArray(d.ids)) return null; d.ids = d.ids.slice(0, 5000); if (!d.ids.every((x) => typeof x === 'string' && /^UC[\w-]{22}$/.test(x))) return null; o.ids = d.ids; }
      if (d.handles !== undefined) { if (!Array.isArray(d.handles)) return null; d.handles = d.handles.slice(0, 5000); if (!d.handles.every((x) => isStr(x, 120))) return null; o.handles = d.handles; }
      return o;
    },
  };
  const guardaChave = (k) => { if (typeof k === 'string' && /^[0-9a-f]{24}$/.test(k) && !chaves.includes(k) && chaves.length < 6) { chaves.push(k); } };
  const reResId = /^s\d{1,9}\.[a-z0-9]{1,8}$/;
  const onEvt = (e) => {
    if (dead) return;
    let m;
    try {
      if (!e || typeof e.detail !== 'string' || e.detail.length > MAX_EVT) return;
      m = JSON.parse(e.detail);
    } catch (_) { return; }
    if (!m || typeof m !== 'object' || Array.isArray(m) || typeof m.type !== 'string') return;
    if (m.type === 'res') {
      if (typeof m.id !== 'string' || !reResId.test(m.id)) return;
      const f = pend.get(m.id);
      if (f) { pend.delete(m.id); f(m.data); }
      return;
    }
    // só guarda a chave enquanto ainda não há ponte: na reinjeção o main-ready da instância NOVA chega à instância velha (mainOk já true) e não pode entrar na lista dela, senão o stop() da velha desligaria a nova
    if (m.type === 'main-ready') { if (!mainOk) guardaChave(m.data && m.data.k); mainOk = true; return; }
    const forma = Object.prototype.hasOwnProperty.call(FORMA, m.type) ? FORMA[m.type] : null;
    if (!forma) return; // tipo desconhecido
    const d = forma(m.data);
    if (d === undefined || (d === null && m.type !== 'vol')) return; // fora do formato
    if (m.type === 'video') { mainOk = true; mainInfo = d; setVideo(d, 'main'); return; }
    if (m.type === 'ad') { page.ad = d.ad; emit('ad', page.ad); return; }
    emit(m.type, d);
  };
  document.addEventListener('sintonia:e', onEvt);

  // ───────────────────────── página e vídeo ─────────────────────────
  const kindOf = (p) => (p === '/watch' ? 'watch' : p.startsWith('/shorts/') ? 'shorts' : p === '/feed/subscriptions' ? 'subs' : p === '/' ? 'home' : 'other');
  const page = { kind: kindOf(location.pathname), videoId: '', canal: null, info: null, ad: false, url: location.pathname };
  function setVideo(inf, fonte) {
    if (!inf) return;
    const prevId = page.videoId, prevCanal = page.canal && page.canal.id;
    page.info = inf;
    page.videoId = inf.videoId || '';
    page.canal = inf.canal || null;
    if (inf.ad !== undefined) page.ad = !!inf.ad;
    if (page.videoId !== prevId || (page.canal && page.canal.id) !== prevCanal) {
      if (page.canal && page.canal.id) lembrarNome(page.canal);
      emit('video', { info: inf, fonte, trocou: page.videoId !== prevId });
    }
  }
  function onNav() {
    const k = kindOf(location.pathname);
    const mudou = k !== page.kind || location.pathname !== page.url;
    page.kind = k; page.url = location.pathname;
    emit('nav', { kind: k, mudou });
    if (mainOk) bridge('info').then((d) => { d = infoOk(d); if (d) { mainInfo = d; if (d.player) setVideo(d, 'nav'); } });
  }
  document.addEventListener('yt-navigate-finish', onNav);
  addEventListener('popstate', onNav);

  // Plano B: se a ponte MAIN não responder (bloqueada ou API mudou), lê o que der do DOM: id pela URL, canal pelo link do dono.
  function infoDom() {
    const v = new URLSearchParams(location.search).get('v') || '';
    let canal = null;
    const fl = document.querySelector('ytd-watch-flexy');
    if (v && fl && fl.getAttribute('video-id') === v) {
      const a = document.querySelector('ytd-watch-metadata ytd-video-owner-renderer a[href], #owner ytd-video-owner-renderer a[href]');
      const href = a ? a.getAttribute('href') || '' : '';
      const nome = ((document.querySelector('ytd-watch-metadata #channel-name a, #owner #channel-name a') || {}).textContent || '').trim();
      let m = href.match(/\/channel\/(UC[\w-]{20,})/);
      if (m) canal = { id: m[1], nome, fonte: 'dom' };
      else if ((m = href.match(/\/(@[^/?#]+)/))) canal = { id: 'h:' + decodeURIComponent(m[1]).toLowerCase(), nome, fonte: 'dom-handle' };
    }
    return { player: !!document.querySelector('#movie_player video'), videoId: v, canal, shorts: location.pathname.startsWith('/shorts/'), url: location.pathname };
  }
  let tPlanoB = 0;
  const planoB = () => {
    if (!dead && !alive()) { stop(); return; } // extensão desativada, removida ou trocada: esta instância órfã para tudo (achado da revisão)
    if (!dead && page.kind === 'watch' && (!mainOk || !mainInfo || !mainInfo.player)) setVideo(infoDom(), 'dom');
  };

  // ───────────────────────── perfil por canal (storage.local) ─────────────────────────
  // { [UC…|h:@handle]: { n: nome, em: última mudança, ...ajustes } }. Recursos gravam com SINT.perfil.set(id, {rate: 1.5}).
  let perfis = {};
  let perfQ = Promise.resolve();
  const perfil = {
    get: (id) => (id && perfis[id]) || null,
    all: () => perfis,
    set(id, patch) {
      if (!id) return Promise.resolve();
      perfQ = perfQ.then(async () => {
        const cur = (await ext.storage.local.get(K.perfis))[K.perfis] || {};
        const p = Object.assign({}, cur[id] || {}, patch, { em: Date.now() });
        for (const k of Object.keys(patch)) if (patch[k] === null) delete p[k];
        if (!p.n && page.canal && page.canal.id === id) p.n = page.canal.nome;
        cur[id] = p; perfis = cur;
        await ext.storage.local.set({ [K.perfis]: cur });
      }).catch(() => {});
      return perfQ;
    },
    forget(id) {
      perfQ = perfQ.then(async () => {
        const cur = (await ext.storage.local.get(K.perfis))[K.perfis] || {};
        delete cur[id]; perfis = cur;
        await ext.storage.local.set({ [K.perfis]: cur });
      }).catch(() => {});
      return perfQ;
    },
    // ajustes de verdade do perfil (sem nome nem data)
    ajustes: (id) => { const p = perfil.get(id); if (!p) return {}; const o = Object.assign({}, p); delete o.n; delete o.em; return o; },
  };
  function lembrarNome(c) { // só atualiza o nome de quem já tem perfil (não cria perfil por só assistir)
    const p = perfis[c.id];
    if (p && c.nome && p.n !== c.nome) perfil.set(c.id, { n: c.nome });
  }

  // ───────────────────────── ajustes ─────────────────────────
  let upd = {};
  const urgente = () => !!(upd.disponivel && upd.urgente && upd.ultima && C.cmpVer(upd.ultima, VERSION) > 0);
  const ativo = () => !!S.on && !urgente(); // versão urgente pausa a automação (regra 14d)
  async function setSetting(k, v) { S[k] = v; try { await SYNC.set({ [k]: v }); } catch (_) {} }
  async function setLang(l) { lang = I.LANGS.includes(l) ? l : I.detect(); await setSetting('lang', I.LANGS.includes(l) ? l : ''); emit('lang', lang); }

  const onStore = (ch, area) => {
    if (!alive()) return;
    if (area === 'sync') {
      const mud = {};
      for (const k of Object.keys(DEF.SYNC)) if (ch[k]) { S[k] = ch[k].newValue === undefined ? DEF.SYNC[k] : ch[k].newValue; mud[k] = S[k]; }
      if (ch.lang) { lang = I.LANGS.includes(S.lang) ? S.lang : I.detect(); emit('lang', lang); }
      if (Object.keys(mud).length) { emit('settings', mud); if ('on' in mud) emit('ativo', ativo()); }
    }
    if (area === 'local') {
      if (ch[K.perfis]) { perfis = ch[K.perfis].newValue || {}; emit('perfis', perfis); }
      if (ch[K.update]) { const antes = ativo(); upd = ch[K.update].newValue || {}; emit('update', upd); if (antes !== ativo()) emit('ativo', ativo()); }
    }
  };
  ext.storage.onChanged.addListener(onStore);
  const onMsg = (m, sender) => { let meu = false; try { meu = !!sender && sender.id === ext.runtime.id; } catch (_) {} if (meu && alive() && m && typeof m.type === 'string' && m.type.startsWith('sintonia:')) emit('msg', m); };
  ext.runtime.onMessage.addListener(onMsg);

  function stop() {
    if (dead) return;
    dead = true;
    emit('stop');
    for (const f of stops) { try { f(); } catch (_) {} }
    clearInterval(tPlanoB);
    // desliga a ponte MAIN desta instância (só ela, com o segredo que recebeu); a que vem depois já tem a sua
    for (const k of chaves) { try { document.dispatchEvent(new CustomEvent('sintonia:c', { detail: JSON.stringify({ id: 'x', op: 'parar', args: [k] }) })); } catch (_) {} }
    document.removeEventListener('sintonia-takeover', onTakeover);
    document.removeEventListener('sintonia:e', onEvt);
    document.removeEventListener('yt-navigate-finish', onNav);
    removeEventListener('popstate', onNav);
    try { ext.storage.onChanged.removeListener(onStore); ext.runtime.onMessage.removeListener(onMsg); } catch (_) {}
  }

  const SINT = globalThis.SINT = {
    ext, I, C, DEF, K, SYNC, VERSION, S, page, perfil,
    get lang() { return lang; }, L: () => I.T[lang] || I.T.en, setLang, setSetting,
    parar: stop, on, emit, onStop, log, bridge, alive, ativo, urgente, get upd() { return upd; }, get mainOk() { return mainOk; }, get dead() { return dead; },
    ready: null,
  };

  SINT.ready = Promise.all([
    SYNC.get(null).then((s) => { for (const k of Object.keys(DEF.SYNC)) if (k in s) S[k] = s[k]; if (I.LANGS.includes(s.lang)) lang = s.lang; }).catch(() => {}),
    ext.storage.local.get([K.perfis, K.update]).then((l) => { perfis = l[K.perfis] || {}; upd = l[K.update] || {}; }).catch(() => {}),
  ]).then(async () => {
    if (dead) return;
    // a ponte MAIN pode já estar de pé (página aberta antes): pergunta
    const pong = await bridge('ping');
    if (pong && pong.ok) { mainOk = true; const d = infoOk(await bridge('info')); if (d) { mainInfo = d; if (d.player) setVideo(d, 'main'); } }
    tPlanoB = setInterval(planoB, 1000);
    planoB();
    emit('ready');
  });
})();
