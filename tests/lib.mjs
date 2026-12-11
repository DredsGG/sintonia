// Base dos testes E2E da Sintonia: Chromium do Playwright com a extensão carregada, perfil novo e temporário.
import './env.mjs';
import { chromium } from 'playwright';
import path from 'path';
import os from 'os';
import fs from 'fs';
import { fileURLToPath } from 'url';


export const DIR = path.dirname(fileURLToPath(import.meta.url));
export const EXT = path.resolve(process.env.SINT_EXT || path.join(DIR, '..', 'extension'));
export const VER = JSON.parse(fs.readFileSync(path.join(EXT, 'manifest.json'), 'utf8')).version;
// o guia abre sozinho na instalação; num PC carregado pode passar de 5 s
export const esperarGuia = (ctx) => until(() => ctx.pages().find((p) => p.url().includes('COMO-INSTALAR')) || null, 25000);
export const SHOT = path.join(DIR, 'shots'); fs.mkdirSync(SHOT, { recursive: true });
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));

let falhas = 0, total = 0;
export function check(name, cond, info) {
  total++; if (!cond) falhas++;
  console.log((cond ? '✔' : '✘') + ' ' + name + (info !== undefined ? '  ' + JSON.stringify(info) : ''));
  return !!cond;
}
export function fim() {
  console.log(`\n${total - falhas}/${total} checagens · ${falhas ? 'FALHOU' : 'TUDO PASSOU'}`);
  process.exitCode = falhas ? 1 : 0;
}
// SINT_PRAZO_X: multiplicador único dos PRAZOS de espera (padrão 1). Só o tempo máximo que o teste espera; nenhuma asserção muda. PC mais lento: ci/pc.ps1 define.
const PRAZO_X = Math.max(1, Number(process.env.SINT_PRAZO_X) || 1);
export const until = async (fn, ms = 15000, step = 150) => { const end = Date.now() + ms * PRAZO_X; while (Date.now() < end) { let v; try { v = await fn(); } catch (_) { v = null; } if (v) return v; await wait(step); } return null; };

// REGRA 13: todo diretório temporário dos testes é apagado ao sair, mesmo com falha ou exceção.
const temporarios = new Set();
const contextos = new Set();
// guarda o contexto para ser fechado se o teste cair antes do ctx.close() (no Windows o Chromium vivo trava a pasta)
export function rastrear(ctx) { contextos.add(ctx); ctx.on('close', () => contextos.delete(ctx)); return ctx; }
async function fecharTodos() { await Promise.all([...contextos].map((c) => c.close().catch(() => {}))); }
for (const ev of ['uncaughtException', 'unhandledRejection']) process.on(ev, async (e) => { console.error(e); await fecharTodos(); limpar(); process.exit(1); });
export function temp(prefixo) { const d = fs.mkdtempSync(path.join(os.tmpdir(), prefixo)); temporarios.add(d); return d; }
export function limpar() { for (const d of temporarios) { try { fs.rmSync(d, { recursive: true, force: true, maxRetries: 3 }); } catch (_) {} } temporarios.clear(); }
process.on('exit', limpar);
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, async () => { await fecharTodos(); limpar(); process.exit(1); });
// fecha o contexto e apaga o perfil
export async function fechar(o) { try { await (o.ctx || o).close(); } catch (_) {} if (o.dir) { try { fs.rmSync(o.dir, { recursive: true, force: true, maxRetries: 3 }); } catch (_) {} temporarios.delete(o.dir); } }

export async function abrir({ locale = 'pt-BR', ext = EXT, headless = true, autoplay = true, dir: dirPronto } = {}) {
  const dir = dirPronto || temp('sint-prof-'); // dir: reabrir o MESMO perfil (teste de rollback); quem passa cria com temp()
  const ctx = await chromium.launchPersistentContext(dir, {
    channel: 'chromium', headless, viewport: { width: 1280, height: 860 }, locale, deviceScaleFactor: 1,
    args: [`--disable-extensions-except=${ext}`, `--load-extension=${ext}`, '--mute-audio'].concat(autoplay ? ['--autoplay-policy=no-user-gesture-required'] : []),
  });
  rastrear(ctx);
  ctx.setDefaultTimeout(60000);
  let [sw] = ctx.serviceWorkers(); if (!sw) sw = await ctx.waitForEvent('serviceworker');
  const extId = sw.url().split('/')[2];
  return { ctx, sw, extId, dir };
}

// estado da interface dentro dos shadow roots
export const estado = (p) => p.evaluate(() => {
  const h = document.querySelector('sintonia-ui'), r = h && h.shadowRoot;
  const card = r && r.querySelector('.card'), toast = r && r.querySelector('.toast');
  const ph = document.querySelector('#movie_player sintonia-player'), pr = ph && ph.shadowRoot, pn = pr && pr.querySelector('.pn');
  const fp = r && r.querySelector('.fpanel .pn');
  const b = document.getElementById('sintonia-btn');
  return {
    hosts: document.querySelectorAll('sintonia-ui').length, btns: document.querySelectorAll('#sintonia-btn').length,
    btn: !!b, btnAntesDaEngrenagem: !!(b && b.nextElementSibling && b.nextElementSibling.classList.contains('ytp-settings-button')),
    card: card && !card.hidden ? { title: (card.querySelector('.ttl b') || {}).textContent, x: !!card.querySelector('.x'), text: card.textContent } : null,
    toast: toast && !toast.hidden ? toast.querySelector('.msg').textContent : null,
    painel: pn ? 'player' : fp ? 'page' : null, painelTexto: (pn || fp || {}).textContent || '',
  };
});
// clica num seletor dentro de um shadow root (host = 'sintonia-ui' | '#movie_player sintonia-player')
export const clicar = (p, host, sel) => p.evaluate(([h, s]) => { const e = document.querySelector(h).shadowRoot.querySelector(s); if (!e) return false; e.click(); return true; }, [host, sel]);
export const shadowAttr = (p, host, sel, attr) => p.evaluate(([h, s, a]) => { const e = document.querySelector(h) && document.querySelector(h).shadowRoot.querySelector(s); return e ? (a === 'text' ? e.textContent : e.getAttribute(a)) : null; }, [host, sel, attr]);
export const PH = '#movie_player sintonia-player', UI = 'sintonia-ui';
