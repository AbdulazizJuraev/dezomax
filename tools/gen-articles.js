/* ============================================================
   Maqolalar: data/maqolalar.js → maqola/index.html + maqola/<slug>.html
   Sahifa qolipi about.html dan olinadi (analitika, reklama, header, footer bir xil bo'lsin).
   {{kino:ID}} — saytdagi kino kartasi, {{marvel:slug|Nomi}} — Marvel sahifasiga havola.
   tools/gen-sitemap.js chaqiradi (sitemap'ga qo'shadi). Qo'lda: node tools/gen-articles.js
   ============================================================ */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const SITE = 'https://dezomax.uz/';
const OUT = path.join(root, 'maqola');
const ARTS = require('../data/maqolalar.js');

// kinolar: id → { nomi, yili, posteri, sahifasi }
const ctx = { window: {}, console };
vm.createContext(ctx);
for (const f of ['data.js', 'data-channels.js', 'data-rutube.js', 'data-site.js', 'seo-pages.js']) {
  const p = path.join(root, 'js', f);
  if (fs.existsSync(p)) vm.runInContext(fs.readFileSync(p, 'utf8').replace(/^(const|let) /gm, 'var '), ctx, { filename: f });
  if (f === 'data-site.js') require('../js/site-data-build.js').loadSiteShards(ctx, root);
}
const byId = new Map((ctx.MOVIES || []).map(m => [m.id, m]));
const SP = ctx.SEO_PAGES || {};

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const img = src => !src ? '' : /^https?:/.test(src) ? src : src.replace(/^\.?\//, '');

function movieOf(id) {
  const m = byId.get(+id), page = SP[id];
  if (!m || !page || !fs.existsSync(path.join(root, 'kino', page + '.html'))) throw new Error(`maqola: kino ${id} sahifasi topilmadi`);
  return { m, href: `kino/${page}.html`, title: (m.title && (m.title.uz || m.title.ru)) || '', poster: img(m.poster) };
}
function marvelOg(slug) {
  const f = path.join(root, 'marvel', slug + '.html');
  if (!fs.existsSync(f)) throw new Error(`maqola: marvel/${slug}.html topilmadi`);
  return (fs.readFileSync(f, 'utf8').match(/<meta property="og:image" content="([^"]+)"/) || [])[1] || '';
}
function card(id) {
  const { m, href, title, poster } = movieOf(id);
  const meta = [m.year, ((m.country && m.country.uz) || '').replace(/^[—-]$/, ''), m.type === 'serial' ? 'serial' : m.type === 'multfilm' ? 'multfilm' : 'film'].filter(Boolean).join(' · ');
  return `<a class="mq-kino" href="${href}">${poster ? `<img src="${esc(poster)}" alt="${esc(title)}" loading="lazy" width="92" height="138">` : '<span class="mq-kino-ph"></span>'}<span><b>${esc(title)}</b><small>${esc(meta)}</small><em>Ko‘rish ›</em></span></a>`;
}
const render = body => body
  .replace(/\{\{kino:(\d+)\}\}/g, (_, id) => card(id))
  .replace(/\{\{marvel:([a-z0-9-]+)\|([^}]+)\}\}/g, (_, slug, name) => { marvelOg(slug); return `<a href="marvel/${slug}.html">${name}</a>`; });
function coverOf(a) {
  if (typeof a.cover === 'number') return movieOf(a.cover).poster;
  if (a.cover === 'marvel') return marvelOg('avengers-endgame');
  if (/^marvel:/.test(a.cover || '')) return marvelOg(a.cover.slice(7));
  return '';
}
const words = html => html.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
const OY = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
const sana = d => { const [y, m, k] = d.split('-').map(Number); return `${k}-${OY[m - 1]}, ${y}`; };

// qolip — about.html
const TPL = fs.readFileSync(path.join(root, 'about.html'), 'utf8');
const head0 = TPL.slice(0, TPL.indexOf('<title>'));
const head1 = TPL.slice(TPL.indexOf('<link rel="icon"'), TPL.indexOf('<style>'));
const head2 = TPL.slice(TPL.indexOf('</style>') + 8, TPL.indexOf('<meta name="dzx:ru-title"'));
const bodyTop = TPL.slice(TPL.indexOf('</head>'), TPL.indexOf('<main'));
const bodyEnd = TPL.slice(TPL.indexOf('</main>') + 7);
// maqola/ ichida — <base href="../"> (kino/, toplam/, marvel/ dagidek): barcha nisbiy manzillar sayt ildiziga nisbatan

const CSS = `<style>
.mq{max-width:780px;margin:0 auto;padding:calc(var(--header-h) + 34px) 20px 80px}
.mq-crumb{font-size:13px;color:var(--text-dim);margin:0 0 18px}.mq-crumb a{color:var(--text-dim)}
.mq h1{font-size:clamp(26px,4.2vw,38px);font-weight:800;letter-spacing:-.02em;line-height:1.2;margin:0 0 12px}
.mq-meta{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;color:var(--text-dim);font-size:13.5px;margin:0 0 26px}
.mq-tag{padding:3px 10px;border-radius:999px;background:var(--surface);border:1px solid var(--line);font-size:12px;font-weight:600}
.mq-lead{font-size:17px!important;color:var(--text)!important}
.mq h2{font-size:21px;font-weight:750;margin:38px 0 12px;letter-spacing:-.01em}
.mq h3{font-size:17px;font-weight:700;margin:26px 0 10px}
.mq p,.mq li{color:var(--text-dim);font-size:15.5px;line-height:1.75}
.mq ul,.mq ol{margin:0 0 14px;padding-left:22px}.mq li{margin-bottom:6px}
.mq a{color:var(--accent)}.mq strong{color:var(--text)}
.mq-kino{display:flex;gap:14px;align-items:center;margin:14px 0 16px;padding:10px;border-radius:14px;background:var(--surface);border:1px solid var(--line);text-decoration:none;max-width:520px}
.mq-kino img,.mq-kino-ph{width:72px;height:108px;object-fit:cover;border-radius:9px;flex:none;background:#222}
.mq-kino b{display:block;color:var(--text);font-size:15.5px;margin-bottom:4px}
.mq-kino small{display:block;color:var(--text-dim);font-size:13px;margin-bottom:8px}
.mq-kino em{font-style:normal;font-weight:700;font-size:13.5px;color:var(--accent)}
.mq-kino:hover{border-color:var(--accent)}
.mq-more{margin-top:44px;padding-top:22px;border-top:1px solid var(--line)}
.mq-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:18px;margin-top:24px}
.mq-item{display:flex;flex-direction:column;border-radius:16px;overflow:hidden;background:var(--surface);border:1px solid var(--line);text-decoration:none}
.mq-item:hover{border-color:var(--accent)}
.mq-cov{aspect-ratio:16/9;background:linear-gradient(135deg,#3a1d5c,#0d1b2a);overflow:hidden}
.mq-cov img{width:100%;height:100%;object-fit:cover}
.mq-item div{padding:14px 16px 18px}
.mq-item b{display:block;color:var(--text);font-size:16px;line-height:1.35;margin-bottom:8px}
.mq-item p{font-size:13.5px!important;line-height:1.55!important;margin:0}
.mq-item small{display:block;color:var(--text-dim);font-size:12px;margin-top:10px}
</style>`;

function page({ file, title, desc, canonical, ogImage, ld, main }) {
  const t = esc(title), d = esc(desc);
  const meta = `<title>${t}</title>
<meta name="description" content="${d}">
<meta name="theme-color" content="#000000">
<meta property="og:type" content="${ld['@type'] === 'Article' ? 'article' : 'website'}">
<meta property="og:site_name" content="DezoMax">
<meta property="og:title" content="${t}">
<meta property="og:description" content="${d}">
<meta property="og:url" content="${canonical}">
${ogImage ? `<meta property="og:image" content="${esc(ogImage)}">\n` : ''}<link rel="canonical" href="${canonical}">
<meta property="og:locale" content="uz_UZ">
<meta name="twitter:card" content="${ogImage ? 'summary_large_image' : 'summary'}">
<meta name="twitter:title" content="${t}">
<meta name="twitter:description" content="${d}">
<script type="application/ld+json">${JSON.stringify(ld)}</script>
`;
  const html = head0.replace('<meta charset="UTF-8">', '<meta charset="UTF-8">\n<base href="../">') + meta + head1 + CSS + head2 + bodyTop + main + bodyEnd;
  fs.writeFileSync(path.join(OUT, file), html);
}

fs.mkdirSync(OUT, { recursive: true });
for (const f of fs.readdirSync(OUT)) if (f.endsWith('.html')) fs.unlinkSync(path.join(OUT, f));

const abs = u => !u ? '' : /^https?:/.test(u) ? u : SITE + u.replace(/^(\.\.\/)+/, '');
const list = [...ARTS].sort((a, b) => b.date.localeCompare(a.date));
for (const a of list) {
  const html = render(a.body.trim());
  const n = words(html);
  if (n < 350) throw new Error(`maqola ${a.slug}: matn juda qisqa (${n} so‘z)`);
  const canonical = `${SITE}maqola/${a.slug}.html`;
  const cover = coverOf(a);
  const others = list.filter(x => x !== a).slice(0, 4);
  const main = `<main class="mq">
  <p class="mq-crumb"><a href="index.html">Bosh sahifa</a> › <a href="maqola/index.html">Maqolalar</a></p>
  <article>
    <h1>${esc(a.title)}</h1>
    <p class="mq-meta"><time datetime="${a.date}">${sana(a.date)}</time><span>${Math.max(1, Math.round(n / 150))} daqiqa o‘qish</span>${(a.tags || []).map(t => `<span class="mq-tag">${esc(t)}</span>`).join('')}</p>
    ${html.replace('<p>', '<p class="mq-lead">')}
  </article>
  <section class="mq-more">
    <h2>Boshqa maqolalar</h2>
    <ul>${others.map(o => `<li><a href="maqola/${o.slug}.html">${esc(o.title)}</a></li>`).join('')}</ul>
    <p><a href="maqola/index.html">Barcha maqolalar ›</a></p>
  </section>
</main>`;
  page({
    file: a.slug + '.html', title: `${a.title} | DezoMax`, desc: a.desc, canonical, ogImage: abs(cover),
    ld: { '@context': 'https://schema.org', '@type': 'Article', headline: a.title, description: a.desc, datePublished: a.date, dateModified: a.updated || a.date, inLanguage: 'uz', mainEntityOfPage: canonical, ...(cover ? { image: abs(cover) } : {}), author: { '@type': 'Organization', name: 'DezoMax', url: SITE }, publisher: { '@type': 'Organization', name: 'DezoMax', logo: { '@type': 'ImageObject', url: SITE + 'images/logo/favicon-192.png' } } },
    main
  });
}

const idxMain = `<main class="mq">
  <p class="mq-crumb"><a href="index.html">Bosh sahifa</a> › Maqolalar</p>
  <h1>Maqolalar</h1>
  <p class="mq-lead">Kino va seriallar haqida DezoMax jamoasi yozgan maqolalar: tomosha ro‘yxatlari, qo‘llanmalar, klassik filmlar tarixi va foydali maslahatlar.</p>
  <div class="mq-list">
${list.map(a => { const c = coverOf(a); return `    <a class="mq-item" href="maqola/${a.slug}.html"><span class="mq-cov">${c ? `<img src="${esc(/^https?:/.test(c) ? c : c)}" alt="" loading="lazy">` : ''}</span><div><b>${esc(a.title)}</b><p>${esc(a.desc)}</p><small>${sana(a.date)}</small></div></a>`; }).join('\n')}
  </div>
</main>`;
page({
  file: 'index.html', title: 'Maqolalar — kino haqida qo‘llanmalar va tavsiyalar | DezoMax',
  desc: 'Kino va seriallar haqida maqolalar: Marvel filmlarini ko‘rish tartibi, sovet klassikasi, o‘zbek komediyalari, bolalar uchun multfilmlar va tomosha bo‘yicha maslahatlar.',
  canonical: `${SITE}maqola/index.html`, ogImage: '',
  ld: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Maqolalar — DezoMax', url: `${SITE}maqola/index.html`, inLanguage: 'uz', hasPart: list.map(a => ({ '@type': 'Article', headline: a.title, url: `${SITE}maqola/${a.slug}.html`, datePublished: a.date })) },
  main: idxMain
});

const pages = list.map(a => ({ slug: a.slug, date: a.updated || a.date }));
module.exports = { pages };
if (require.main === module) console.log(`maqola/: ${pages.length} ta maqola + index.html`);
