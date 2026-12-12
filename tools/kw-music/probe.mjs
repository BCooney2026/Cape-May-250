// One-off source finder. Runs on a throwaway branch only (probe-sources), never on main.
// Fetches candidate Key West music sources from the GitHub runner, checks robots.txt, and saves
// what each page uses for its calendar so real parsers can be written against real data.
import { writeFile, mkdir } from 'node:fs/promises';

const UA = 'Mozilla/5.0 (compatible; CooneyVacationPortal/1.0; +https://vacation.cooneysparadise.com/)';
const OUT = 'probe-out';
await mkdir(OUT, { recursive: true });

const SEED = [
  // aggregators
  'https://www.bandsintown.com/c/key-west-fl',
  'https://www.bandsintown.com/c/key-west-fl/all-dates/genre/all-genres',
  'https://www.bandsintown.com/v/10031072-sunset-pier',
  'https://www.songkick.com/metro-areas/84661-us-key-west',
  'https://allevents.in/key-west/live-music',
  'https://keywestmusicmagazine.com/',
  'https://fla-keys.com/calendar/key-west/',
  'https://visitfloridakeys.com/plan-your-trip/plan-book/events',
  'https://www.keywesttourist.com/live-entertainment/',
  'https://www.keywesttourist.com/live-music/',
  'https://konklife.com/',
  'https://keysweekly.com/',
  // venues
  'https://www.oceankey.com/calendar',
  'https://www.oceankey.com/wp-json/tribe/events/v1/events',
  'https://greenparrot.com/key-west-live-music',
  'https://joetheshow.com/wp-json/tribe/events/v1/events',
  'https://rockhouselive.com/',
  'https://www.keywesttheater.com/',
  'https://www.thekeywesttheater.com/',
  'https://www.keywestconcertseries.com/',
  'https://www.firstflightkw.com/',
  'https://www.celticconch.com/',
  'https://www.islanddogsbar.com/',
  'https://www.capttonyssaloon.com/',
  'https://www.williets.com/',
  'https://www.hankshairofthedog.com/',
  'https://www.hogfishbar.com/',
  'https://www.halfshellrawbar.com/',
  'https://www.surlysiren.com/',
  'https://www.thesurlysiren.com/',
  'https://www.mangoeskeywest.com/',
  'https://www.blueheavenkw.com/',
  'https://www.lateda.com/',
  'https://www.pierhouse.com/',
  'https://www.rickskeywest.com/',
  'https://www.twofriendskeywest.com/',
  'https://www.bourbonstpub.com/',
  'https://www.sunsettikibar.com/',
  'https://www.tikihousekeywest.com/',
  'https://www.virgilioskeywest.com/',
  'https://www.sloppyjoes.com/',
  'https://www.smokintunasaloon.com/',
  // performers
  'https://www.tonybaltimore.com/',
  'https://www.nicknormanmusic.com/',
  'https://www.thedurtbags.com/',
  'https://www.durtbags.com/',
  'https://www.joalrush.com/',
  'https://www.drewbearmusic.com/',
  'https://www.nickbrownell.com/',
  'https://www.ravencooper.com/',
];

const robotsCache = {};
async function allowed(url) {
  const u = new URL(url);
  if (!(u.host in robotsCache)) {
    try {
      const r = await fetch(`${u.origin}/robots.txt`, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(15000) });
      robotsCache[u.host] = r.ok ? await r.text() : '';
    } catch { robotsCache[u.host] = ''; }
  }
  // Rules for "*" (and any CooneyVacationPortal group). Longest matching rule wins.
  const groups = robotsCache[u.host].split(/\n(?=\s*user-agent)/i);
  let rules = [];
  for (const g of groups) {
    const agents = [...g.matchAll(/^\s*user-agent:\s*(.+)$/gim)].map(m => m[1].trim().toLowerCase());
    if (agents.includes('*') || agents.some(a => 'cooneyvacationportal'.includes(a) && a.length > 3)) {
      rules.push(...[...g.matchAll(/^\s*(allow|disallow):\s*(\S*)/gim)].map(m => [m[1].toLowerCase(), m[2]]));
    }
  }
  const path = u.pathname + u.search;
  let best = null;
  for (const [kind, p] of rules) {
    if (!p) continue;
    const re = new RegExp('^' + p.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\\\$$/, '$'));
    if (re.test(path) && (!best || p.length > best[1].length)) best = [kind, p];
  }
  return best ? best[0] === 'allow' : true;
}

function signatures(html) {
  const s = {};
  const hit = (k, re) => { const m = html.match(re); if (m) s[k] = m[1] || true; };
  hit('tribe', /wp-json\/tribe\/events/);
  hit('elfsight', /elfsight-app-([0-9a-f-]{36})/);
  hit('ics', /(https?:[^"'\s>]+\.ics[^"'\s>]*)/);
  hit('gcal', /(calendar\.google\.com\/calendar\/(?:embed|ical)[^"'\s<>]+)/);
  hit('tockify', /tockify\.com\/([^"'\s<>]+)/);
  hit('timely', /(time\.ly|timely)[^"']{0,80}/);
  hit('boomte', /(boomte\.ch|boomtech)/);
  hit('squarespace', /(static1\.squarespace\.com)/);
  hit('wix', /(wix\.com|wixstatic)/);
  hit('bitWidget', /widget\.bandsintown\.com|bit-widget/);
  hit('songkickWidget', /widget\.songkick\.com/);
  hit('nextData', /__NEXT_DATA__/);
  hit('mec', /modern-events-calendar|mec-events/);
  hit('eventon', /eventon/i);
  hit('simplecal', /simple-calendar/);
  hit('ai1ec', /all-in-one-event-calendar|ai1ec/);
  hit('eventbrite', /eventbrite\.com\/[eo]\//);
  hit('addevent', /addevent\.com/);
  hit('popmenu', /popmenu/);
  hit('bentobox', /getbento/);
  hit('toast', /toasttab/);
  hit('ticketmaster', /ticketmaster|axs\.com/);
  hit('ldEvents', /"@type"\s*:\s*"(?:Music)?Event"/);
  hit('botCheck', /(cf-challenge|captcha|please wait while your request is being verified|Just a moment\.\.\.)/i);
  const ldCount = (html.match(/"@type"\s*:\s*"(?:Music|Social|Comedy)?Event"/g) || []).length;
  if (ldCount) s.ldCount = ldCount;
  const links = [...new Set([...html.matchAll(/href="([^"#]+)"/g)].map(m => m[1]).filter(h => /music|entertain|event|calendar|schedule|live|shows|tour|gigs/i.test(h)))].slice(0, 25);
  if (links.length) s.links = links;
  return s;
}

const report = [];
let n = 0;
async function probe(url, depth) {
  if (report.some(r => r.url === url)) return;
  const rec = { url };
  report.push(rec);
  try {
    if (!(await allowed(url))) { rec.robots = 'disallowed'; return; }
    const r = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'text/html,application/json;q=0.9,*/*;q=0.8' }, redirect: 'follow', signal: AbortSignal.timeout(25000) });
    rec.status = r.status; rec.finalUrl = r.url; rec.type = r.headers.get('content-type');
    const body = await r.text();
    rec.bytes = body.length;
    rec.title = (body.match(/<title[^>]*>([^<]*)/i) || [])[1]?.trim().slice(0, 100);
    Object.assign(rec, signatures(body));
    const file = `${OUT}/${String(++n).padStart(3, '0')}_${new URL(url).host.replace(/^www\./, '')}.${/json/.test(rec.type || '') ? 'json' : 'html'}`;
    await writeFile(file, body.slice(0, 3_000_000));
    rec.file = file;
    if (depth === 0 && r.ok && rec.links) {
      const origin = new URL(r.url).origin;
      for (const l of rec.links.slice(0, 4)) {
        try { const abs = new URL(l, r.url); if (abs.origin === origin) await probe(abs.href, 1); } catch {}
      }
    }
  } catch (e) { rec.error = String(e.cause?.code || e.message || e); }
}

for (const u of SEED) await probe(u, 0);

// Auto-discover venue websites from KeyWestTourist venue pages ("Website" links).
try {
  const html = await (await fetch('https://www.keywesttourist.com/live-music/', { headers: { 'User-Agent': UA } })).text();
  const venuePages = [...new Set([...html.matchAll(/href="(https?:\/\/(?:www\.)?keywesttourist\.com\/(?:bars-saloons|casual-restaurants|fine-dining|[a-z-]+)\/[a-z0-9-]+\/?)"/g)].map(m => m[1]))].slice(0, 80);
  const found = {};
  for (const p of venuePages) {
    try {
      const h = await (await fetch(p, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(20000) })).text();
      const name = (h.match(/<h1[^>]*>([^<]+)/) || [])[1]?.trim();
      const site = (h.match(/href="(https?:\/\/(?!(?:www\.)?keywesttourist)[^"]+)"[^>]*>\s*Website/i) || [])[1];
      if (site) found[name || p] = site;
    } catch {}
  }
  await writeFile(`${OUT}/kwt_venue_sites.json`, JSON.stringify(found, null, 1));
  for (const site of Object.values(found)) await probe(site, 0);
} catch (e) { report.push({ url: 'kwt-discovery', error: String(e.message) }); }

await writeFile(`${OUT}/report.json`, JSON.stringify(report, null, 1));
for (const r of report) console.log(`${r.status || r.robots || r.error}\t${r.url}\t${Object.keys(r).filter(k => !['url', 'status', 'finalUrl', 'type', 'bytes', 'title', 'file', 'links'].includes(k)).join(',')}`);
