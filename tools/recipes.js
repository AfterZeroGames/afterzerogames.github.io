// Builds the recipe pages of the brand site from the game's own recipe book (texts, translations, drawings).
//   node tools/recipes.js [path to the layer-cafe repo]          → recipes/**.html, recipes/recipes.json, sitemap-recipes.xml
//   node tools/recipes-img.js [path]                             → recipes/img/*.jpg (pictures) and recipes/pins/*.jpg (Pinterest)
// Never edit the generated pages by hand: change this file or the game's recipes, then build again.
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..'), GAME = path.resolve(process.argv[2] || path.join(ROOT, '..', 'layer-cafe'));
const SITE = 'https://afterzerogames.github.io', OUT = path.join(ROOT, 'recipes');
const rd = f => fs.readFileSync(path.join(GAME, f), 'utf8');
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const slug = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').replace(/ł/gi, 'l').replace(/ø/gi, 'o').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// ---- the words around the recipe ----
const L = {
  en: { name: 'English', all: 'Recipes', title: n => `${n} recipe`, ing: 'Ingredients', how: 'How to make it', fact: 'Did you know?', more: 'More to try', drink: 'Coffee, tea and other drinks', mocktail: 'Alcohol-free cocktails', sweet: 'Sweets for coffee',
    intro: 'Real recipes from the recipe book of Layer Café, our cozy drink puzzle: coffees, teas, alcohol-free cocktails and sweets from around the world.', cta: 'Pour drinks like this one, layer by layer, in our free Android puzzle game.', get: 'Get it free on Google Play' },
  ro: { name: 'Română', all: 'Rețete', title: n => `${n}: rețetă`, ing: 'Ingrediente', how: 'Mod de preparare', fact: 'Știai că?', more: 'Mai încearcă', drink: 'Cafea, ceai și alte băuturi', mocktail: 'Cocktailuri fără alcool', sweet: 'Dulciuri la cafea',
    intro: 'Rețete adevărate din cartea de rețete Layer Café, jocul nostru puzzle cu băuturi: cafele, ceaiuri, cocktailuri fără alcool și dulciuri din toată lumea.', cta: 'Toarnă băuturi ca aceasta, strat cu strat, în jocul nostru puzzle gratuit pentru Android.', get: 'Descarcă gratuit din Google Play' },
  es: { name: 'Español', all: 'Recetas', title: n => `${n}: receta`, ing: 'Ingredientes', how: 'Preparación', fact: '¿Sabías que…?', more: 'Prueba también', drink: 'Café, té y otras bebidas', mocktail: 'Cócteles sin alcohol', sweet: 'Dulces para el café',
    intro: 'Recetas reales del recetario de Layer Café, nuestro puzle de bebidas: cafés, tés, cócteles sin alcohol y dulces de todo el mundo.', cta: 'Sirve bebidas como esta, capa a capa, en nuestro juego de puzles gratis para Android.', get: 'Descárgalo gratis en Google Play' },
  pt: { name: 'Português', all: 'Receitas', title: n => `${n}: receita`, ing: 'Ingredientes', how: 'Modo de preparo', fact: 'Você sabia?', more: 'Experimente também', drink: 'Café, chá e outras bebidas', mocktail: 'Coquetéis sem álcool', sweet: 'Doces para o café',
    intro: 'Receitas de verdade do livro de receitas do Layer Café, nosso puzzle de bebidas: cafés, chás, coquetéis sem álcool e doces do mundo todo.', cta: 'Sirva bebidas como esta, camada por camada, no nosso jogo de puzzle grátis para Android.', get: 'Baixe grátis no Google Play' },
  de: { name: 'Deutsch', all: 'Rezepte', title: n => `${n}: Rezept`, ing: 'Zutaten', how: 'Zubereitung', fact: 'Schon gewusst?', more: 'Auch lecker', drink: 'Kaffee, Tee und andere Getränke', mocktail: 'Alkoholfreie Cocktails', sweet: 'Süßes zum Kaffee',
    intro: 'Echte Rezepte aus dem Rezeptbuch von Layer Café, unserem gemütlichen Getränke-Puzzle: Kaffee, Tee, alkoholfreie Cocktails und Süßes aus aller Welt.', cta: 'Gieße Getränke wie dieses Schicht für Schicht in unserem kostenlosen Puzzlespiel für Android.', get: 'Kostenlos bei Google Play' },
  fr: { name: 'Français', all: 'Recettes', title: n => `${n} : recette`, ing: 'Ingrédients', how: 'Préparation', fact: 'Le saviez-vous ?', more: 'À essayer aussi', drink: 'Café, thé et autres boissons', mocktail: 'Cocktails sans alcool', sweet: 'Douceurs avec le café',
    intro: 'De vraies recettes tirées du livre de recettes de Layer Café, notre puzzle de boissons : cafés, thés, cocktails sans alcool et douceurs du monde entier.', cta: 'Versez des boissons comme celle-ci, couche par couche, dans notre jeu de puzzle gratuit pour Android.', get: 'Gratuit sur Google Play' },
  it: { name: 'Italiano', all: 'Ricette', title: n => `${n}: ricetta`, ing: 'Ingredienti', how: 'Preparazione', fact: 'Lo sapevi?', more: 'Prova anche', drink: 'Caffè, tè e altre bevande', mocktail: 'Cocktail analcolici', sweet: 'Dolci per il caffè',
    intro: 'Ricette vere dal ricettario di Layer Café, il nostro puzzle di bevande: caffè, tè, cocktail analcolici e dolci da tutto il mondo.', cta: 'Versa bevande come questa, strato dopo strato, nel nostro puzzle gratuito per Android.', get: 'Scaricalo gratis su Google Play' },
  tr: { name: 'Türkçe', all: 'Tarifler', title: n => `${n} tarifi`, ing: 'Malzemeler', how: 'Yapılışı', fact: 'Biliyor muydunuz?', more: 'Bunları da deneyin', drink: 'Kahve, çay ve diğer içecekler', mocktail: 'Alkolsüz kokteyller', sweet: 'Kahve yanına tatlılar',
    intro: 'İçecek bulmacamız Layer Café’nin tarif kitabından gerçek tarifler: dünyanın dört bir yanından kahveler, çaylar, alkolsüz kokteyller ve tatlılar.', cta: 'Android için ücretsiz bulmaca oyunumuzda bunun gibi içecekleri kat kat doldurun.', get: 'Google Play’den ücretsiz indirin' },
  pl: { name: 'Polski', all: 'Przepisy', title: n => `${n}: przepis`, ing: 'Składniki', how: 'Przygotowanie', fact: 'Czy wiesz, że…?', more: 'Wypróbuj też', drink: 'Kawa, herbata i inne napoje', mocktail: 'Koktajle bezalkoholowe', sweet: 'Słodkości do kawy',
    intro: 'Prawdziwe przepisy z książki kucharskiej Layer Café, naszej łamigłówki z napojami: kawy, herbaty, koktajle bezalkoholowe i słodkości z całego świata.', cta: 'Nalewaj takie napoje warstwa po warstwie w naszej darmowej łamigłówce na Androida.', get: 'Pobierz za darmo z Google Play' },
};
const LANGS = Object.keys(L);

// ---- the game's recipes, drawings and translations ----
function load() {
  const mod = { exports: {} };
  const ctx = vm.createContext({ module: mod, exports: mod.exports, console });
  vm.runInContext(rd('src/core.js'), ctx);
  ctx.CORE = mod.exports.LIQ ? mod.exports : vm.runInContext('typeof CORE !== "undefined" ? CORE : {}', ctx);
  if (!ctx.CORE.LIQ) throw new Error('CORE.LIQ not found in src/core.js');
  vm.runInContext('var __R = (() => {' + rd('src/recipes-more.js') + '\n' + rd('src/recipes.js').split('\n').slice(0, 103).join('\n').replace(/\/\*@@.*?@@\*\//g, '') + '\nreturn RECIPES; })();', ctx);
  vm.runInContext(rd('src/recipe-art.js') + '\nvar __A = RECIPE_ART;', ctx);
  const list = [...vm.runInContext('__R', ctx), ...JSON.parse(rd('content/content.json')).recipes];
  return { list, art: r => vm.runInContext('__A', ctx).art(r) };
}
// same rule as the game: whole text first, then with its numbers as {0} {1}…
const NUM = /[+−-]?\d[\d,.]*(?:Qa|Qi|Sx|Sp|Oc|No|Dc|[kMBTmhds%])?(?![\w])/g;
const miss = {}, same = {};
function tr(code, dict, s, own, must) {
  if (code === 'en') return s;
  if (own != null) return own;
  if (dict[s] != null) return dict[s];
  const nums = [], k = s.replace(NUM, m => { nums.push(m); return `{${nums.length - 1}}`; });
  if (dict[k] != null) return dict[k].replace(/\{(\d)\}/g, (m, i) => nums[i] != null ? nums[i] : m);
  if (must) (miss[code] = miss[code] || new Set()).add(s); else (same[code] = same[code] || new Set()).add(s);   // names, places and "30 ml espresso" may stay as they are
  return s;
}
function all() {
  const { list, art } = load(), seen = new Set();
  return list.map(r => {
    const s = slug(r.n); if (seen.has(s)) throw new Error('two recipes with the slug ' + s); seen.add(s);
    const t = {};
    for (const c of LANGS) {
      const d = c === 'en' ? {} : DICT[c], o = (r.tr && r.tr[c]) || {};
      t[c] = { n: tr(c, d, r.n, o.n), from: tr(c, d, r.from, o.from), ing: r.ing.map((x, i) => tr(c, d, x, o.ing && o.ing[i])), steps: r.steps.map((x, i) => tr(c, d, x, o.steps && o.steps[i], true)), fact: tr(c, d, r.fact, o.fact, true) };
    }
    return { slug: s, cat: r.cat || 'drink', t, art: art(r) };
  });
}
const DICT = {}; for (const c of LANGS) if (c !== 'en') DICT[c] = JSON.parse(rd(`src/i18n/${c}.json`));

// ---- pages ----
const dir = c => c === 'en' ? '/recipes/' : `/recipes/${c}/`;
const url = (c, s) => SITE + dir(c) + (s ? s + '.html' : '');
const play = (c, s) => `https://play.google.com/store/apps/details?id=com.afterzero.layercafe&hl=${c === 'pt' ? 'pt_BR' : c}&referrer=${encodeURIComponent(`utm_source=recipes&utm_medium=site&utm_campaign=${s || 'index'}-${c}`)}`;
const head = (c, s, title, desc, img, ld) => `<!doctype html>
<html lang="${c}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} · After Zero</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:type" content="article">
<meta property="og:url" content="${url(c, s)}">
<meta property="og:image" content="${img}">
<meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="${url(c, s)}">
${LANGS.map(x => `<link rel="alternate" hreflang="${x}" href="${url(x, s)}">`).join('\n')}
<link rel="alternate" hreflang="x-default" href="${url('en', s)}">
<link rel="icon" href="/favicon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400;12..96,600;12..96,800&family=Caprasimo&display=swap">
<link rel="stylesheet" href="/blog/blog.css">
<link rel="stylesheet" href="/recipes/recipes.css">${ld ? `\n<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>` : ''}
</head>
<body>
<div class="wrap">
  <a class="top" href="/"><img src="/img/afterzero-256.png" alt="">After Zero</a>
`;
const foot = (c, s) => `
  <nav class="langs" aria-label="Languages">${LANGS.map(x => x === c ? `<b>${L[x].name}</b>` : `<a href="${dir(x)}${s ? s + '.html' : ''}" lang="${x}" hreflang="${x}">${L[x].name}</a>`).join('')}</nav>
  <footer><a href="/">After Zero</a> · <a href="mailto:afterzero.contact@gmail.com">afterzero.contact@gmail.com</a></footer>
</div>
</body>
</html>
`;
const cta = (c, s) => `<div class="cta"><img src="/img/layer-cafe-icon.png" alt=""><div><b>Layer Café</b><br>${esc(L[c].cta)}</div><a class="pill" href="${esc(play(c, s))}">${esc(L[c].get)}</a></div>`;
const tile = (c, r) => `<a class="rt" href="${dir(c)}${r.slug}.html"><img src="/recipes/img/${r.slug}.jpg" alt="" width="300" height="300" loading="lazy"><span>${esc(r.t[c].n)}</span></a>`;

function page(c, r, list) {
  const w = L[c], t = r.t[c], img = `${SITE}/recipes/img/${r.slug}.jpg`, title = w.title(t.n);
  const desc = `${t.from}. ${w.ing}: ${t.ing.join(', ')}.`.slice(0, 155);
  const same = list.filter(x => x.cat === r.cat), at = same.indexOf(r), more = [1, 2, 3, 4].map(i => same[(at + i) % same.length]).filter(x => x !== r);
  const ld = { '@context': 'https://schema.org', '@type': 'Recipe', name: t.n, image: [img], description: t.fact, inLanguage: c, author: { '@type': 'Organization', name: 'After Zero Studio', url: SITE + '/' },
    recipeCategory: w[r.cat], recipeIngredient: t.ing, recipeInstructions: t.steps.map(x => ({ '@type': 'HowToStep', text: x })) };
  return head(c, r.slug, title, desc, img, ld) + `  <div class="kicker"><a href="${dir(c)}">${esc(w.all)}</a> · ${esc(w[r.cat])}</div>
  <article class="recipe">
    <img class="pic" src="/recipes/img/${r.slug}.jpg" alt="${esc(t.n)}" width="1000" height="1000">
    <div class="date">${esc(t.from)}</div>
    <h1>${esc(t.n)}</h1>
    <h2>${esc(w.ing)}</h2>
    <ul>${t.ing.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
    <h2>${esc(w.how)}</h2>
    <ol>${t.steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol>
    <h2>${esc(w.fact)}</h2>
    <p>${esc(t.fact)}</p>
    ${cta(c, r.slug)}
  </article>
  <div class="kicker">${esc(w.more)}</div>
  <div class="tiles">${more.map(x => tile(c, x)).join('')}</div>
` + foot(c, r.slug);
}
function index(c, list) {
  const w = L[c];
  return head(c, '', w.all, w.intro, SITE + '/img/layer-cafe-now-1.jpg') + `  <h1 class="page">${esc(w.all)}</h1>
  <p class="intro">${esc(w.intro)}</p>
${['drink', 'mocktail', 'sweet'].map(k => `  <h2 class="kicker">${esc(w[k])}</h2>\n  <div class="tiles">${list.filter(r => r.cat === k).map(r => tile(c, r)).join('')}</div>`).join('\n')}
  <article class="only">${cta(c, '')}</article>
` + foot(c, '');
}
const CSS = `/* generated by tools/recipes.js */
.kicker a { text-decoration: none; } .kicker { color: var(--muted); }
.intro { max-width: 60ch; margin: -12px 0 32px; }
.recipe .pic { width: min(100%, 360px); height: auto; aspect-ratio: 1; margin: 0 auto 22px; }
.recipe ol { padding-left: 24px; } .recipe h1 { overflow-wrap: anywhere; }
.recipe .cta, .only .cta { margin-bottom: 0; } .only { margin-top: 36px; padding: 22px; } .only .cta { margin-top: 0; }
.tiles { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 14px; }
.rt { background: var(--paper); color: var(--ink); border-radius: 18px; padding: 10px 10px 14px; text-decoration: none; text-align: center; font-weight: 600; font-size: 15px; line-height: 1.3; }
.rt img { width: 100%; height: auto; aspect-ratio: 1; border-radius: 12px; display: block; margin-bottom: 10px; }
.langs { display: flex; flex-wrap: wrap; gap: 8px 16px; justify-content: center; margin-top: 44px; font-size: 15px; color: var(--muted); }
.langs b { color: var(--text); }
`;
function build() {
  const list = all();
  const bad = LANGS.filter(c => miss[c] && miss[c].size);
  if (bad.length) { for (const c of bad) console.log(c, 'not translated:', [...miss[c]]); throw new Error('missing translations'); }
  if (process.argv.includes('--same')) console.log(same);
  fs.mkdirSync(OUT, { recursive: true });
  const keep = new Set(list.map(r => r.slug + '.html').concat('index.html'));
  for (const c of LANGS) {
    const d = path.join(ROOT, dir(c)); fs.mkdirSync(d, { recursive: true });
    for (const f of fs.readdirSync(d)) if (f.endsWith('.html') && !keep.has(f)) fs.unlinkSync(path.join(d, f));
    fs.writeFileSync(path.join(d, 'index.html'), index(c, list));
    for (const r of list) fs.writeFileSync(path.join(d, r.slug + '.html'), page(c, r, list));
  }
  fs.writeFileSync(path.join(OUT, 'recipes.css'), CSS);
  // for the Pinterest task: what to pin, in which language, with which link
  fs.writeFileSync(path.join(OUT, 'recipes.json'), JSON.stringify(list.map(r => ({ slug: r.slug, cat: r.cat, name: Object.fromEntries(LANGS.map(c => [c, r.t[c].n])), fact: r.t.en.fact })), null, 1));
  const urls = [''].concat(list.map(r => r.slug));
  fs.writeFileSync(path.join(ROOT, 'sitemap-recipes.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${LANGS.map(c => urls.map(s => `  <url><loc>${url(c, s)}</loc></url>`).join('\n')).join('\n')}\n</urlset>\n`);
  console.log(`${list.length} recipes × ${LANGS.length} languages = ${urls.length * LANGS.length} pages`);
}
module.exports = { all, ROOT, OUT, GAME };
if (require.main === module) build();
