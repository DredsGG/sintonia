// Service worker morto NO MEIO de cada fluxo que passa pelo sw.js (foto, atualização, SponsorBlock, avisos). Uso: node e2e-sw.mjs
// Em cada fluxo com trabalho assíncrono o worker é morto (CDP ServiceWorker.stopAllWorkers) COM O TRABALHO NO AR e se prova que a morte veio
// antes da resposta: ou a rede simulada recebeu o pedido e só o responde depois da morte, ou o método do Chrome (download/gravação) foi
// segurado dentro do worker e deixou uma marca em chrome.storage.session antes de esperar. Depois confere: (1) o worker parou de verdade
// (evento do CDP, não leitura de estado); (2) nenhuma resposta válida chegou; (3) o chrome.storage não ficou pela metade; (4) o pedido
// seguinte funciona sozinho. guide/opts/diag não têm "meio" (resolvem na hora): a checagem deles é "morto, o pedido seguinte funciona".
import { abrir, fechar, esperarGuia, check, fim, until, wait } from './lib.mjs';
import { rotas } from './mock.mjs';

const seg = (c, s, e, u) => ({ category: c, actionType: 'skip', segment: [s, e], UUID: u, videoDuration: 100, locked: 0, votes: 1 });
const SB = { AAAAAAAAAA1: [seg('sponsor', 20, 30, 'u-sp-1'), seg('intro', 2, 8, 'u-in-1')] };
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';
const SEGURA_MS = 2500; // a rede simulada só responde tanto tempo depois de receber o pedido

const o = await abrir(); const { ctx, extId } = o;
await rotas(ctx, { sb: SB, gh: { tag: 'v9.9.9', name: 'v9.9.9', body: '- novidade' } });
// rede simulada que SEGURA a resposta: registra quando o pedido chegou e quando foi respondido
function segurar(padrao) {
  const r = { chegou: 0, respondida: 0, n: 0, segurar: false, aviso: null };
  ctx.route(padrao, async (rt) => {
    if (!r.segurar) return rt.fallback();
    r.n++; r.chegou = Date.now(); if (r.aviso) r.aviso();
    await wait(SEGURA_MS); r.respondida = Date.now();
    return rt.fallback().catch(() => {});
  });
  return r;
}
const redeSb = segurar('https://sponsor.ajay.app/**'), redeGh = segurar('https://api.github.com/**');
await esperarGuia(ctx);
const op = await ctx.newPage(); await op.goto(`chrome-extension://${extId}/options/options.html`);
const erros = []; op.on('pageerror', (e) => erros.push(String(e)));
await op.evaluate(() => chrome.storage.local.set({ 'st.onboard': { tutorial: 'visto', visto: chrome.runtime.getManifest().version, novLidas: chrome.runtime.getManifest().version } }));

const cdp = await ctx.newCDPSession(op);
const estadoDe = new Map(); let paradas = 0; // paradas = quantas vezes algum worker passou a "stopped" (contador de eventos, não leitura de estado)
cdp.on('ServiceWorker.workerVersionUpdated', (e) => { for (const v of e.versions) { const antes = estadoDe.get(v.versionId); if (v.runningStatus === 'stopped' && antes && antes !== 'stopped') paradas++; estadoDe.set(v.versionId, v.runningStatus); } });
await cdp.send('ServiceWorker.enable');
const msg = (m) => Promise.race([op.evaluate((m) => chrome.runtime.sendMessage(m).then((r) => ({ r }), (e) => ({ erro: String(e && e.message || e) })), m), wait(15000).then(() => ({ erro: 'timeout' }))]);
const get = (area, k) => op.evaluate(([a, k]) => chrome.storage[a].get(k).then((x) => x[k]), [area, k]);
const acordar = async () => { await msg({ type: 'sintonia:update', cmd: 'diag' }); await until(() => [...estadoDe.values()].some((s) => s === 'running'), 8000, 50); };
const swVivo = async () => { await acordar(); const l = ctx.serviceWorkers().filter((w) => w.url().includes(extId)); return l[l.length - 1]; };
// segura um método do Chrome DENTRO do worker: grava a marca em storage.session e espera `ms` antes de chamar o de verdade
async function segurarMetodo(objeto, metodo, nome, ms) {
  await op.evaluate(() => chrome.storage.session.remove('t.noAr'));
  const sw = await swVivo();
  await sw.evaluate(([objeto, metodo, nome, ms]) => {
    const alvo = objeto.split('.').reduce((a, k) => a[k], chrome), orig = alvo[metodo].bind(alvo), marcar = chrome.storage.session.set.bind(chrome.storage.session);
    alvo[metodo] = async (...a) => { await marcar({ 't.noAr': nome }); await new Promise((r) => setTimeout(r, ms)); return orig(...a); };
  }, [objeto, metodo, nome, ms]);
}
const marcaNoAr = (nome) => until(async () => (await get('session', 't.noAr')) === nome, 8000, 30);
const noArRede = (rede) => new Promise((res) => { rede.aviso = res; if (rede.chegou) res(); setTimeout(() => res(null), 8000); }).then(() => rede.chegou > 0);

// dispara o fluxo, espera o trabalho estar no ar, mata o worker e devolve a resposta (ou o erro de canal fechado)
async function matarNoMeio(m, esperarNoAr) {
  await acordar();
  const p0 = paradas, env = msg(m);
  const noAr = await esperarNoAr();
  await cdp.send('ServiceWorker.stopAllWorkers');
  const pararam = !!(await until(() => paradas > p0, 8000, 30)); const tMorte = Date.now();
  return { out: await env, noAr: !!noAr, pararam, tMorte };
}
const semResposta = (out) => out.erro !== undefined || out.r === undefined;
const storageInteiro = async () => {
  const u = await get('local', 'st.update'), sb = await get('local', 'st.sb.cache');
  const updOk = u === undefined || (u && typeof u === 'object' && typeof u.procuradoEm === 'number' && typeof u.atual === 'string');
  const sbOk = sb === undefined || (sb && typeof sb === 'object' && Object.values(sb).every((c) => c && typeof c.em === 'number' && Array.isArray(c.segs)));
  return { updOk, sbOk, u, sb };
};
await acordar();

// 1) SponsorBlock: o pedido ao servidor chegou e está sem resposta quando o worker morre
redeSb.segurar = true; redeSb.chegou = 0; redeSb.respondida = 0;
let k = await matarNoMeio({ type: 'sintonia:sb', videoId: 'AAAAAAAAAA1' }, () => noArRede(redeSb));
check('sb: o pedido chegou à rede simulada e o trabalho estava no ar', k.noAr, { chegou: redeSb.chegou });
check('sb: o worker parou de verdade (evento do CDP)', k.pararam);
check('sb: a morte veio ANTES da resposta (chegou < morte < respondida)', await until(() => redeSb.respondida > 0, SEGURA_MS + 3000, 100) && redeSb.chegou < k.tMorte && k.tMorte < redeSb.respondida, { chegou: redeSb.chegou, morte: k.tMorte, respondida: redeSb.respondida });
check('sb: nenhuma resposta válida chegou a quem pediu', semResposta(k.out), k.out);
let s = await storageInteiro();
check('sb: depois da morte, st.sb.cache e st.update inteiros e sem o vídeo (nada pela metade)', s.updOk && s.sbOk && !(s.sb && s.sb.AAAAAAAAAA1), { sb: s.sb });
redeSb.segurar = false;
let r = await msg({ type: 'sintonia:sb', videoId: 'AAAAAAAAAA1' });
check('sb: o pedido seguinte funciona sozinho (segmentos certos)', r.r && r.r.segs && r.r.segs.length === 2 && r.r.segs.some((x) => x.c === 'sponsor' && x.s === 20 && x.e === 30) && r.r.segs.some((x) => x.c === 'intro'), r);
s = await storageInteiro();
check('sb: o cache gravado tem em + segs', s.sbOk && s.sb && s.sb.AAAAAAAAAA1 && s.sb.AAAAAAAAAA1.segs.length === 2, s.sb);
await acordar(); const pc = paradas; await cdp.send('ServiceWorker.stopAllWorkers'); await until(() => paradas > pc, 8000, 30);
r = await msg({ type: 'sintonia:sb', videoId: 'AAAAAAAAAA1' });
check('sb: com o worker recém-parado, o cache local responde sem pedir de novo', r.r && r.r.cache === true && r.r.segs.length === 2, r);

// 2) procurar atualização (api.github.com simulado)
const antesCheck = await get('local', 'st.update'); // o worker já pode ter procurado sozinho ao subir (onInstalled): o que importa é que o check morto não altere nada
redeGh.segurar = true; redeGh.chegou = 0; redeGh.respondida = 0;
k = await matarNoMeio({ type: 'sintonia:update', cmd: 'check' }, () => noArRede(redeGh));
check('update/check: o pedido chegou à rede simulada e o trabalho estava no ar', k.noAr, { chegou: redeGh.chegou });
check('update/check: o worker parou de verdade (evento do CDP)', k.pararam);
check('update/check: a morte veio ANTES da resposta (chegou < morte < respondida)', await until(() => redeGh.respondida > 0, SEGURA_MS + 3000, 100) && redeGh.chegou < k.tMorte && k.tMorte < redeGh.respondida, { chegou: redeGh.chegou, morte: k.tMorte, respondida: redeGh.respondida });
check('update/check: nenhuma resposta válida chegou a quem pediu', semResposta(k.out), k.out);
s = await storageInteiro();
check('update/check: st.update inteiro e idêntico ao de antes (o check morto no ar não gravou nada)', s.updOk && JSON.stringify(s.u) === JSON.stringify(antesCheck), { antes: antesCheck && antesCheck.procuradoEm, depois: s.u && s.u.procuradoEm });
redeGh.segurar = false;
r = await msg({ type: 'sintonia:update', cmd: 'check' });
check('update/check: o pedido seguinte acha a versão 9.9.9 e marca disponível', r.r && r.r.ultima === '9.9.9' && r.r.disponivel === true && r.r.erro === null, r.r && { ultima: r.r.ultima, disponivel: r.r.disponivel, erro: r.r.erro });
s = await storageInteiro();
check('update/check: o registro gravado tem procuradoEm, atual, ultima e zip', s.updOk && s.u.ultima === '9.9.9' && /^https:\/\/github\.com\//.test(s.u.zip || ''), s.u);

// 3) check-soft: registro velho → procura de novo (rede segurada)
await op.evaluate(() => chrome.storage.local.get('st.update').then((x) => chrome.storage.local.set({ 'st.update': Object.assign({}, x['st.update'], { procuradoEm: 1 }) })));
redeGh.segurar = true; redeGh.chegou = 0; redeGh.respondida = 0;
k = await matarNoMeio({ type: 'sintonia:update', cmd: 'check-soft' }, () => noArRede(redeGh));
check('check-soft: o pedido chegou à rede simulada e o trabalho estava no ar', k.noAr);
check('check-soft: o worker parou de verdade (evento do CDP)', k.pararam);
check('check-soft: a morte veio ANTES da resposta', await until(() => redeGh.respondida > 0, SEGURA_MS + 3000, 100) && redeGh.chegou < k.tMorte && k.tMorte < redeGh.respondida && semResposta(k.out), { out: k.out });
s = await storageInteiro();
check('check-soft: st.update continua inteiro (procuradoEm antigo, nada pela metade)', s.updOk && s.u.procuradoEm === 1 && s.u.ultima === '9.9.9', s.u);
redeGh.segurar = false;
r = await msg({ type: 'sintonia:update', cmd: 'check-soft' });
check('check-soft: o pedido seguinte procura de novo e responde com o registro inteiro', r.r && r.r.ultima === '9.9.9' && r.r.procuradoEm > 1, r.r && r.r.procuradoEm);

// 4) dispensar o aviso: ler-mudar-gravar. A GRAVAÇÃO (storage.local.set) fica segurada dentro do worker e o worker morre antes dela.
await segurarMetodo('storage.local', 'set', 'dismiss', 2500);
const antesU = await get('local', 'st.update');
k = await matarNoMeio({ type: 'sintonia:update', cmd: 'dismiss', data: '9.9.9' }, () => marcaNoAr('dismiss'));
check('dismiss: a leitura já tinha acontecido e a gravação estava no ar (marca em storage.session)', k.noAr);
check('dismiss: o worker parou de verdade (evento do CDP)', k.pararam);
check('dismiss: nenhuma resposta válida chegou a quem pediu', semResposta(k.out), k.out);
await wait(300);
s = await storageInteiro();
check('dismiss: st.update ficou exatamente como estava (sem dispensada, nada pela metade)', s.updOk && s.u.dispensada === undefined && JSON.stringify(s.u) === JSON.stringify(antesU), s.u);
r = await msg({ type: 'sintonia:update', cmd: 'dismiss', data: '9.9.9' });
check('dismiss: o pedido seguinte grava a dispensa sem perder o resto', r.r && r.r.dispensada === '9.9.9' && r.r.ultima === '9.9.9' && typeof r.r.atual === 'string', r);

// 5) aplicar: baixar o zip do Release simulado (downloads.download segurado dentro do worker)
await segurarMetodo('downloads', 'download', 'apply', 2500);
const dls0 = await op.evaluate(() => chrome.downloads.search({}).then((l) => l.length));
k = await matarNoMeio({ type: 'sintonia:update', cmd: 'apply' }, () => marcaNoAr('apply'));
check('apply: o download estava no ar (chamada segurada, marca em storage.session)', k.noAr);
check('apply: o worker parou de verdade (evento do CDP)', k.pararam);
check('apply: nenhuma resposta válida chegou a quem pediu', semResposta(k.out), k.out);
await wait(300);
check('apply: o download de verdade nunca começou (total de downloads igual) e st.update sem baixadoEm', (await op.evaluate(() => chrome.downloads.search({}).then((l) => l.length))) === dls0 && (await get('local', 'st.update')).baixadoEm === undefined);
r = await msg({ type: 'sintonia:update', cmd: 'apply' });
check('apply: o pedido seguinte responde modo download', r.r && r.r.modo === 'download', r);
s = await storageInteiro();
check('apply: st.update tem baixadoEm e continua inteiro', s.updOk && typeof s.u.baixadoEm === 'number', s.u && s.u.baixadoEm);

// 6) foto do quadro: o download do PNG segurado dentro do worker
await segurarMetodo('downloads', 'download', 'foto', 2500);
const dls1 = await op.evaluate(() => chrome.downloads.search({}).then((l) => l.length));
k = await matarNoMeio({ type: 'sintonia:foto', url: PNG, nome: 'Video teste 0:01' }, () => marcaNoAr('foto'));
check('foto: o download estava no ar (chamada segurada, marca em storage.session)', k.noAr);
check('foto: o worker parou de verdade (evento do CDP)', k.pararam);
check('foto: nenhuma resposta válida chegou a quem pediu', semResposta(k.out), k.out);
await wait(300);
check('foto: o download de verdade nunca começou (total de downloads igual)', (await op.evaluate(() => chrome.downloads.search({}).then((l) => l.length))) === dls1);
r = await msg({ type: 'sintonia:foto', url: PNG, nome: 'Video teste 0:02' });
check('foto: o pedido seguinte baixa o PNG (ok e id)', r.r && r.r.ok === true && typeof r.r.id === 'number', r);
const dl = await op.evaluate((id) => chrome.downloads.search({ id }).then((l) => l[0] || null), r.r && r.r.id); // (concluir o download depende do Chromium; o nome pedido é conferido em e2e-imagem)
check('foto: o download foi registrado no navegador', !!dl && !dl.error, dl && { id: dl.id, state: dl.state });
const rr = await msg({ type: 'sintonia:foto', url: 'https://evil.example/x.png', nome: 'x' });
check('foto: URL que não é data:image/png é recusada', rr.r && rr.r.ok === false, rr);

// 7) sem "meio": guide, opts e diag resolvem na hora. A checagem é "morto logo depois do envio, o pedido seguinte funciona".
for (const [nome, m, bom] of [['guide', { type: 'sintonia:update', cmd: 'guide', data: '#usar' }, (x) => x && x.ok === true], ['opts', { type: 'sintonia:opts' }, (x) => x && x.ok === true], ['diag', { type: 'sintonia:update', cmd: 'diag' }, (x) => x && x.instalacao === 'development']]) {
  k = await matarNoMeio(m, async () => true);
  check(`${nome}: (sem passo assíncrono) o worker parou de verdade`, k.pararam);
  r = await msg(m);
  check(`${nome}: o pedido seguinte responde certo`, bom(r.r), r);
}
await msg({ type: 'qualquer:coisa' }); // sem tratador: o canal fecha, sem resposta
check('mensagem desconhecida não trava o worker: o pedido seguinte responde', ((await msg({ type: 'sintonia:update', cmd: 'diag' })).r || {}).instalacao === 'development');
check('sem erro de página nos Ajustes durante tudo', erros.length === 0, erros.slice(0, 3));
await fechar(o);
fim();
