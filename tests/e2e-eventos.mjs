// v1.2.3 · a página não desliga a Sintonia e não força dado fora do formato.
// Cada bloco é um ataque que um script da PÁGINA (mundo MAIN, o mesmo do youtube.com) consegue fazer; a Sintonia tem de seguir de pé.
// BLOCO=1|2|3 roda só aquele ataque (cada um isolado, para provar que cada correção sozinha faz falta). Uso: node e2e-eventos.mjs   (SINT_EXT=<pasta> para provar contra outra versão: no master 1.2.2 os blocos 1, 2 e 3 falham)
import { abrir, esperarGuia, check, fim, until, wait, estado, rastrear } from './lib.mjs';
import { rotas } from './mock.mjs';

const BL = process.env.BLOCO || ''; const quer = (n) => !BL || BL === String(n);
const { ctx, sw } = await abrir();
await esperarGuia(ctx);
await sw.evaluate(() => chrome.storage.local.set({ 'st.onboard': { tutorial: 'visto', visto: chrome.runtime.getManifest().version, novLidas: chrome.runtime.getManifest().version } }));
await rotas(ctx);
const p = await ctx.newPage();
const erros = [];
p.on('pageerror', (e) => erros.push(String(e) + ' ' + String(e.stack).split('\n').slice(0, 3).join(' / ')));
p.on('console', (m) => { if (m.type() === 'error' && /sintonia|chrome-extension/i.test(m.text())) erros.push(m.text()); });
await p.goto('https://www.youtube.com/watch?v=AAAAAAAAAA1');
await p.waitForSelector('video', { state: 'attached' });
await sw.evaluate(() => chrome.storage.sync.set({ perfilCanal: true }));
check('a Sintonia sobe: botão no player', !!(await until(async () => (await estado(p)).btn)));

const abrirPainel = async () => { try { await p.click('#sintonia-btn', { timeout: 3000 }); } catch (_) { return null; } const s = await until(async () => { const e = await estado(p); return e.painel ? e : null; }, 5000); return s; };
const fecharPainel = async () => { await p.keyboard.press('Escape'); await until(async () => !(await estado(p)).painel, 3000, 50); };
const ponte = (op, ...args) => p.evaluate(([op, args]) => new Promise((ok) => { const id = 'e' + Math.random().toString(36).slice(2); const f = (ev) => { try { const m = JSON.parse(ev.detail); if (m.type === 'res' && m.id === id) { document.removeEventListener('sintonia:e', f); ok(m.data); } } catch (_) {} }; document.addEventListener('sintonia:e', f); document.dispatchEvent(new CustomEvent('sintonia:c', { detail: JSON.stringify({ id, op, args }) })); setTimeout(() => ok(null), 3000); }), [op, args]);
const vivo = async () => { const pn = await abrirPainel(); if (pn) await fecharPainel(); return !!pn; };
const painelTexto = async () => { const pn = await abrirPainel(); const t = pn ? pn.painelTexto : ''; if (pn) await fecharPainel(); return t; };

const base = await until(async () => { const t = await painelTexto(); return /Este canal/.test(t) ? t : null; }, 10000, 300);
check('base: painel mostra o grupo "Este canal" com o canal do vídeo', !!base, base && base.slice(0, 200));
const pong0 = await ponte('ping');
check('base: a ponte do player responde', !!(pong0 && pong0.ok), pong0 && pong0.ok);

// 1) takeover forjado: antes derrubava a Sintonia na aba até recarregar
if (quer(1)) {
await p.evaluate(() => { for (let i = 0; i < 3; i++) document.dispatchEvent(new Event('sintonia-takeover')); });
await wait(2500); // o planoB roda a cada 1 s: se a instância tivesse parado, o botão já teria sumido
check('1. sintonia-takeover forjado: o botão do player continua', (await estado(p)).btn);
check('1. sintonia-takeover forjado: o painel ainda abre', await vivo());
check('1. sintonia-takeover forjado: função ligada responde (painel ainda mostra o canal)', /Este canal/.test(await painelTexto()));

}
// 2) window.__sintMainStop: antes qualquer script derrubava a ponte do player
if (quer(2)) {
const sobrou = await p.evaluate(() => { const antes = typeof window.__sintMainStop; try { window.__sintMainStop && window.__sintMainStop(); } catch (_) {} return antes; });
const pong1 = await ponte('ping');
check('2. __sintMainStop chamado pela página: a ponte continua respondendo', !!(pong1 && pong1.ok), { exposto: sobrou, pong: pong1 && pong1.ok });
check('2. __sintMainStop não existe mais no window', sobrou === 'undefined', sobrou);
// 2b) a op de parar com chave errada ou sem chave também não derruba
const r1 = await ponte('parar'), r2 = await ponte('parar', 'x'), r3 = await ponte('parar', '0'.repeat(24));
const pong2 = await ponte('ping');
check('2. op "parar" sem chave / com chave errada é recusada e a ponte segue', !!(pong2 && pong2.ok) && [r1, r2, r3].every((r) => r && r.ok === false), { r1, r2, r3 });
const info = await ponte('info');
check('2. a ponte ainda lê o player (info)', !!(info && info.player && info.videoId), info && info.videoId);

}
// 3) 'sintonia:e' forjado: tipo desconhecido, videoId inválido, res sem pedido pendente, JSON gigante e campos fora do formato
const FORJADO = 'NOME-FORJADO-XYZ';
const UC = 'UC' + 'a'.repeat(22);
const envia = (obj) => p.evaluate((o) => document.dispatchEvent(new CustomEvent('sintonia:e', { detail: typeof o === 'string' ? o : JSON.stringify(o) })), obj);
if (quer(3)) {
// cada evento forjado sozinho, lido logo em seguida (se o próximo corrigisse o estado, o anterior ficaria escondido)
const casos = [
  ['tipo desconhecido', { type: 'hack', data: { videoId: 'BBBBBBBBBB2', canal: { id: UC, nome: FORJADO } } }],
  ['video com videoId inválido', { type: 'video', data: { player: true, videoId: 'curto', canal: { id: UC, nome: FORJADO, fonte: 'api' } } }],
  ['video com canal.id inválido', { type: 'video', data: { player: true, videoId: 'BBBBBBBBBB2', canal: { id: 'nao-e-canal', nome: FORJADO } } }],
  ['video com canal.nome gigante (truncado em 200, o resto não chega)', { type: 'video', data: { player: true, videoId: 'BBBBBBBBBB2', canal: { id: UC, nome: 'T'.repeat(5000) + FORJADO } } }],
  ['video com rate/volume fora do formato', { type: 'video', data: { player: true, videoId: 'BBBBBBBBBB2', rate: 'rapido', volume: {}, canal: { id: UC, nome: FORJADO } } }],
  ['res com id que ninguém pediu', { type: 'res', id: 's999999.zzzz', data: { ok: true, canal: { id: UC, nome: FORJADO } } }],
  ['video com data string (não objeto)', { type: 'video', data: FORJADO }],
  ['JSON gigante (3 MB)', '{"type":"video","data":{"player":true,"videoId":"BBBBBBBBBB2","canal":{"id":"' + UC + '","nome":"' + FORJADO + '"},"lixo":"' + 'A'.repeat(3e6) + '"}}'],
];
for (const [nome, ev] of casos) {
  await envia(ev);
  await wait(700);
  const t = await painelTexto();
  const ok = !t.includes(FORJADO) && /Este canal/.test(t);
  check('3. forjado ignorado: ' + nome, ok, ok ? '' : t.includes(FORJADO) ? 'o nome forjado chegou ao painel' : 'o painel perdeu o canal real');
  // cada caso parte do estado real: recarrega a aba (senão o resíduo de um caso contamina o seguinte)
  await p.reload(); await p.waitForSelector('video', { state: 'attached' });
  await until(async () => { const t2 = await painelTexto(); return /Este canal/.test(t2) ? t2 : null; }, 10000, 300);
}
// lixo que não é evento: nada a observar além de seguir de pé
for (const lixo of ['nao é json', 'null', '[1,2]', '{"type":{"a":1}}', '{"type":"res","id":{"x":1}}', '{"type":"qual","data":{"q":"<img src=x onerror=1>"}}', '{"type":"ad","data":{"ad":"sim"}}']) await envia(lixo);
await wait(800);
check('3. a Sintonia segue de pé depois do lixo', (await estado(p)).btn && (await vivo()));
const pong3 = await ponte('ping');
check('3. depois da enxurrada a ponte ainda responde', !!(pong3 && pong3.ok));
}
// 5) reinjeção (o que o fundo faz ao religar a extensão): a instância velha não pode desligar a ponte NOVA
if (quer(5)) {
  await sw.evaluate(async () => { for (const t of await chrome.tabs.query({ url: 'https://www.youtube.com/*' })) { await chrome.scripting.executeScript({ target: { tabId: t.id }, files: ['src/main.js'], world: 'MAIN' }); await chrome.scripting.executeScript({ target: { tabId: t.id }, files: chrome.runtime.getManifest().content_scripts[1].js }); } });
  await wait(2500);
  const s5 = await until(async () => { const s = await estado(p); return s.btn && s.btns === 1 && s.hosts <= 1 ? s : null; }, 20000);
  check('5. reinjeção: um botão só, um host só', !!s5, s5);
  const pong5 = await ponte('ping');
  check('5. reinjeção: a ponte do player responde (a instância velha não desligou a nova)', !!(pong5 && pong5.ok), pong5 && pong5.ok);
  const info5 = await ponte('info');
  check('5. reinjeção: a ponte lê o player', !!(info5 && info5.videoId), info5 && info5.videoId);
  // uma resposta só por pedido: duas pontes vivas dariam duas respostas ao mesmo id
  const n5 = await p.evaluate(() => new Promise((ok) => { let n = 0; const id = 'r' + Math.random().toString(36).slice(2); const f = (ev) => { try { const m = JSON.parse(ev.detail); if (m.type === 'res' && m.id === id) n++; } catch (_) {} }; document.addEventListener('sintonia:e', f); document.dispatchEvent(new CustomEvent('sintonia:c', { detail: JSON.stringify({ id, op: 'info', args: [] }) })); setTimeout(() => { document.removeEventListener('sintonia:e', f); ok(n); }, 1500); }));
  check('5. reinjeção: uma ponte MAIN só responde (sem instância duplicada)', n5 === 1, n5);
  check('5. reinjeção: o painel abre', await vivo());
}
// 4) um evento de formato correto continua passando (a validação não pode quebrar o fluxo normal): o vídeo real troca de canal no painel
await envia({ type: 'video', data: { player: true, videoId: 'DDDDDDDDDD4', canal: { id: UC, nome: 'CANAL-VALIDO-OK', fonte: 'api' } } });
const aceito = await until(async () => /CANAL-VALIDO-OK/.test(await painelTexto()), 6000, 400);
check('4. evento no formato certo ainda é aceito (a validação não bloqueia o normal)', !!aceito);

check('sem erro no console da página/extensão', erros.length === 0, erros.slice(0, 3));
await ctx.close().catch(() => {});
fim();
