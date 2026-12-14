// (Daniel, 14 dez) Push para o telemóvel quando um autocarro (qualquer operadora) passa os 20 min de atraso.
// Abre o site no GitHub Pages num browser sem janela, corre a mesma simulação do site e manda as novas para o ntfy.
// Corre de 5 em 5 min pelo GitHub Actions (.github/workflows/avisos-atraso.yml). Tópico do ntfy no segredo NTFY_TOPIC.
import { chromium } from 'playwright-core';
import fs from 'node:fs';
const SITE = process.env.SITE || 'https://johanneeskens.github.io/autocarros-porto-norte/';
const TOPIC = process.env.NTFY_TOPIC;
const STATE = process.env.ATR_STATE || '.atr-state/seen.json';
if (!TOPIC) { console.error('Falta o segredo NTFY_TOPIC'); process.exit(1); }
const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || undefined, executablePath: process.env.PW_CHROME || undefined });
let L,Q=[];
try {
  const ctx = await browser.newContext({ timezoneId: 'Europe/Lisbon', locale: 'pt-PT' });
  const page = await ctx.newPage();
  page.on('pageerror', e => console.warn('erro na página:', e.message));
  await page.goto(SITE + '?t=' + Date.now(), { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.waitForFunction(() => typeof window.atrScanAll === 'function' && !document.getElementById('load'), null, { timeout: 120000 });
  L = await page.evaluate(() => window.atrScanAll());
  // (Daniel, 14 dez) queixas fictícias novas (separador «Queixas»)
  try { Q = await page.evaluate(() => window.qxScanAll ? window.qxScanAll() : []); } catch (e) { console.warn('queixas:', e.message); }
} finally { await browser.close(); }
// o dia do serviço vai das 03:00 às 03:00 (como no site)
const day = new Date(Date.now() - 180 * 60000).toLocaleDateString('sv-SE', { timeZone: 'Europe/Lisbon' });
let st = { day, seen: {} };
try { const o = JSON.parse(fs.readFileSync(STATE, 'utf8')); if (o.day === day) st = o; } catch (e) {}
// (Daniel, 14 dez) botão «Centro de comando» na notificação: abre o centro de comando já nessa viagem (Encurtar, Suprimir, Começar mais à frente)
const ccUrl = r => SITE + '#cc-' + r.oc + '~' + encodeURIComponent(r.id);
const acts = r => [{ action: 'view', label: '🎛️ Centro de comando', url: ccUrl(r), clear: true }, { action: 'view', label: '🚌 Ver a viagem', url: SITE + r.url, clear: true }];
const nw = L.filter(r => !st.seen[r.id]).sort((a, b) => b.dd - a.dd);
console.log(`${L.length} autocarros com mais de 20 min de atraso; ${nw.length} novos`);
const send = async m => {
  if (process.env.DRY) { console.log('[teste]', JSON.stringify(m)); return; }
  const r = await fetch('https://ntfy.sh/', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ topic: TOPIC, priority: 4, tags: ['bus'], ...m }) });
  if (!r.ok) throw new Error('ntfy ' + r.status + ' ' + await r.text());
};
if (nw.length > 3) {
  await send({ title: `⚠️ ${nw.length} autocarros com mais de 20 min de atraso`, message: nw.slice(0, 8).map(r => `${r.ln} (${r.op}) +${r.dd} min → ${r.dst}`).join('\n') + (nw.length > 8 ? '\n…' : ''), click: SITE + '#cc-all', actions: [{ action: 'view', label: '🎛️ Centro de comando geral', url: SITE + '#cc-all', clear: true }] }); // (Daniel, 14 dez) o aviso agrupado abre o centro de comando geral
} else {
  for (const r of nw) await send({ title: `🚌 ${r.ln} (${r.op}): ${r.dd} min de atraso`, message: r.pre ? `→ ${r.dst}\nAinda não partiu de ${r.org} (era às ${r.dep}): o autocarro vem atrasado da viagem anterior` : `→ ${r.dst}\nPróxima paragem: ${r.nx}\nPartiu às ${r.dep} de ${r.org}`, click: SITE + r.url, actions: acts(r) });
}
// (Daniel, 14 dez) queixas novas: cada uma abre no separador «Queixas», já nessa queixa
st.qx = st.qx || {};
const nq = Q.filter(q => !st.qx[q.id]);
console.log(`${Q.length} queixas recentes; ${nq.length} novas`);
if (nq.length > 3) {
  await send({ title: `💬 ${nq.length} queixas novas`, message: nq.slice(0, 8).map(q => `${q.ln} (${q.opn || '—'}): ${q.tit}`).join('\n'), click: SITE + '#qx', tags: ['speech_balloon'], priority: 3 });
} else {
  for (const q of nq) await send({ title: `💬 Queixa: ${q.tit}`, message: `${q.n}${q.opn ? ' · ' + q.opn : ''} · ${q.k}\n\n${q.txt.length > 300 ? q.txt.slice(0, 300) + '…' : q.txt}`, click: SITE + q.link, tags: ['speech_balloon'], priority: 3, actions: [{ action: 'view', label: '💬 Responder', url: SITE + q.link, clear: true }] });
}
for (const q of Q) st.qx[q.id] = 1;
for (const r of L) st.seen[r.id] = Math.max(st.seen[r.id] || 0, r.dd);
fs.mkdirSync(STATE.replace(/\/[^/]*$/, ''), { recursive: true });
fs.writeFileSync(STATE, JSON.stringify(st));
