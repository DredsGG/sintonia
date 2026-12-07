// Remetente das mensagens internas (v1.2.2): os dois ouvintes de chrome.runtime.onMessage (src/sw.js e src/core.js) só obedecem a mensagem cujo
// sender.id é o da própria extensão. Roda o CÓDIGO REAL de extension/ (EXT) num vm com um `chrome` de mentira que captura o ouvinte e deixa o teste
// chamá-lo com um `sender` falso. Por que não pelo Chrome: o manifest não tem externally_connectable, então outra extensão não consegue mandar
// mensagem a este ouvinte (o Chrome já barra); o que se testa aqui é a defesa em profundidade, que só dá para exercitar chamando o tratador.
// Cada caso tem a contraprova com o id certo (senão "ignorou" poderia ser só "quebrou"). Uso: node mensagens-teste.mjs
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import { EXT, check, fim } from './lib.mjs';

const ID = 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', OUTRO = 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb';
const ler = (f) => fs.readFileSync(path.join(EXT, 'src', f), 'utf8');
// objeto "qualquer coisa": aceita qualquer leitura/chamada (e devolve promessa) para o código de entrada dos scripts rodar sem navegador
const tudo = () => new Proxy(function () {}, { get: (t, k) => (k === 'then' || k === Symbol.toPrimitive ? undefined : tudo()), apply: () => Promise.resolve(tudo()), construct: () => tudo(), set: () => true });
function chromeFalso(extra = {}) {
  const c = { ouvintes: [], aberturas: 0, downloads: 0 };
  const rt = { id: ID, onMessage: { addListener: (f) => c.ouvintes.push(f), removeListener() {} }, getManifest: () => ({ version: '0.0.0' }), getURL: (x) => 'chrome-extension://' + ID + '/' + x,
    openOptionsPage: () => { c.aberturas++; return Promise.resolve(); }, onStartup: tudo(), onInstalled: tudo() };
  const armazem = () => ({ get: () => Promise.resolve({}), set: () => Promise.resolve(), remove: () => Promise.resolve(), onChanged: tudo() });
  c.chrome = Object.assign(new Proxy({}, { get: (t, k) => (k in t ? t[k] : tudo()) }), { runtime: rt, storage: { sync: armazem(), local: armazem(), session: armazem(), onChanged: { addListener() {}, removeListener() {} } },
    downloads: { download: () => { c.downloads++; return Promise.resolve(1); } }, alarms: { get: () => Promise.resolve(null), create() {}, onAlarm: tudo() } }, extra);
  return c;
}
const rodar = (arquivos, c, globais = {}) => {
  const sandbox = Object.assign({ chrome: c.chrome, console, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {}, URL, TextEncoder, Promise, Event: class { constructor(t) { this.type = t; } }, CustomEvent: class { constructor(t, o) { this.type = t; this.detail = o && o.detail; } },
    document: tudo(), location: { href: 'https://www.youtube.com/watch?v=AAAAAAAAAA1', pathname: '/watch', search: '?v=AAAAAAAAAA1', hostname: 'www.youtube.com' }, addEventListener() {}, removeEventListener() {},
    MutationObserver: class { observe() {} disconnect() {} }, navigator: { languages: ['pt-BR'], language: 'pt-BR' }, crypto: { subtle: { digest: () => Promise.resolve(new ArrayBuffer(32)) } }, fetch: () => Promise.reject(new Error('sem rede')) }, globais);
  sandbox.globalThis = sandbox; sandbox.window = sandbox;
  const ctx = vm.createContext(sandbox);
  for (const f of arquivos) vm.runInContext(ler(f), ctx, { filename: f });
  return ctx;
};

// ── src/sw.js: tratador de runtime.onMessage ──
{
  const c = chromeFalso(); rodar(['sw.js'], c);
  const ouv = c.ouvintes[0]; check('sw.js registra um ouvinte de onMessage', c.ouvintes.length === 1 && typeof ouv === 'function', c.ouvintes.length);
  const chamar = (msg, sender) => { const r = { resp: 0 }; const ret = ouv(msg, sender, () => { r.resp++; }); return Object.assign(r, { ret }); };
  c.aberturas = 0; let r = chamar({ type: 'sintonia:opts' }, { id: ID });
  check('sw.js: o id certo abre os Ajustes (contraprova)', r.ret === true && c.aberturas === 1, { ret: r.ret, aberturas: c.aberturas });
  for (const [nome, sender] of [['id de outra extensão', { id: OUTRO }], ['sender sem id', {}], ['sem sender', undefined]]) {
    c.aberturas = 0; c.downloads = 0;
    r = chamar({ type: 'sintonia:opts' }, sender);
    check(`sw.js: ${nome} → sintonia:opts ignorada (sem resposta, sem abrir os Ajustes)`, r.ret !== true && r.resp === 0 && c.aberturas === 0, { ret: r.ret, resp: r.resp, aberturas: c.aberturas });
    r = chamar({ type: 'sintonia:foto', url: 'data:image/png;base64,AAAA', nome: 'x' }, sender);
    check(`sw.js: ${nome} → sintonia:foto ignorada (nenhum download)`, r.ret !== true && r.resp === 0 && c.downloads === 0, { ret: r.ret, resp: r.resp, downloads: c.downloads });
    r = chamar({ type: 'sintonia:update', cmd: 'diag' }, sender);
    check(`sw.js: ${nome} → sintonia:update ignorada (sem resposta)`, r.ret !== true && r.resp === 0, { ret: r.ret, resp: r.resp });
  }
  c.downloads = 0; r = chamar({ type: 'sintonia:foto', url: 'data:image/png;base64,AAAA', nome: 'x' }, { id: ID });
  check('sw.js: o id certo baixa a foto (contraprova)', r.ret === true && c.downloads === 1, { ret: r.ret, downloads: c.downloads });
}

// ── src/core.js: tratador de runtime.onMessage → evento 'msg' ──
{
  const c = chromeFalso(); const ctx = rodar(['defaults.js', 'i18n.js', 'comum.js', 'core.js'], c);
  const SINT = ctx.SINT; check('core.js sobe com o chrome de mentira (SINT criado)', !!SINT && c.ouvintes.length === 1, { sint: !!SINT, ouvintes: c.ouvintes.length });
  const ouv = c.ouvintes[0], vistos = []; SINT.on('msg', (m) => vistos.push(m.type));
  for (const [nome, sender] of [['id de outra extensão', { id: OUTRO }], ['sender sem id', {}], ['sem sender', undefined]]) {
    vistos.length = 0; ouv({ type: 'sintonia:painel' }, sender);
    check(`core.js: ${nome} → sintonia:painel não chega aos recursos`, vistos.length === 0, vistos.slice());
  }
  vistos.length = 0; ouv({ type: 'sintonia:painel' }, { id: ID });
  check('core.js: o id certo entrega sintonia:painel aos recursos (contraprova)', vistos.length === 1 && vistos[0] === 'sintonia:painel', vistos.slice());
  vistos.length = 0; ouv({ type: 'qualquer:coisa' }, { id: ID }); ouv(null, { id: ID });
  check('core.js: a checagem de forma continua (tipo sem o prefixo sintonia: e mensagem vazia ignorados)', vistos.length === 0, vistos.slice());
}
fim();
