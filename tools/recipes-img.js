// Pictures for the recipe pages: recipes/img/<slug>.jpg (1000×1000, no words, every language) and
// recipes/pins/<slug>.jpg (1000×1500, English, for Pinterest). Existing files are kept; --force redraws all.
//   node tools/recipes-img.js [path to layer-cafe] [--force]      (needs Playwright: /opt/node-tools or npm i playwright)
const fs = require('fs'), path = require('path');
const { all, OUT, GAME } = require('./recipes.js');
let pw; try { pw = require('playwright'); } catch (e) { pw = require('/opt/node-tools/node_modules/playwright'); }
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const font = f => `data:font/woff;base64,${fs.readFileSync(path.join(GAME, 'fonts', f)).toString('base64')}`;
(async () => {
  const force = process.argv.includes('--force'), list = all();
  for (const d of ['img', 'pins']) fs.mkdirSync(path.join(OUT, d), { recursive: true });
  const exe = ['/usr/bin/google-chrome', '/usr/bin/chromium'].find(f => fs.existsSync(f));
  const b = await pw.chromium.launch({ executablePath: exe, args: ['--no-sandbox'] }), p = await b.newPage();
  const css = `@font-face{font-family:Capra;src:url(${font('caprasimo.woff')})}@font-face{font-family:Brico;src:url(${font('bricolage.woff')})}
    *{box-sizing:border-box;margin:0}body{background:#f6efe4;color:#1f2e29;font-family:Brico,sans-serif}`;
  let n = 0;
  for (const r of list) {
    const t = r.t.en, a = path.join(OUT, 'img', r.slug + '.jpg'), q = path.join(OUT, 'pins', r.slug + '.jpg');
    if (force || !fs.existsSync(a)) {
      await p.setViewportSize({ width: 1000, height: 1000 });
      await p.setContent(`<style>${css}body{display:grid;place-items:center;height:1000px}svg{height:940px;width:auto}</style>${r.art}`);
      await p.evaluate(() => document.fonts.ready); await p.screenshot({ path: a, type: 'jpeg', quality: 84 }); n++;
    }
    if (force || !fs.existsSync(q)) {
      await p.setViewportSize({ width: 1000, height: 1500 });
      await p.setContent(`<style>${css}body{height:1500px;padding:70px 76px 60px;display:flex;flex-direction:column}
        .f{font-size:32px;color:#a83246;font-weight:600;text-align:center}h1{font:400 92px/1.02 Capra;text-align:center;margin:10px 0 0;text-wrap:balance}
        .a{flex:1;min-height:0;display:flex;justify-content:center;margin:10px 0 24px}.a svg{height:100%;width:auto}
        ul{list-style:none;padding:0;font-size:34px;line-height:1.3;display:grid;grid-template-columns:1fr 1fr;gap:12px 44px}li{border-top:3px solid #e2d5bd;padding-top:10px}
        .b{margin-top:34px;text-align:center;font-size:30px;font-weight:600;color:#566a61}</style>
        <div class="f">${esc(t.from)}</div><h1>${esc(t.n)}</h1><div class="a">${r.art}</div><ul>${t.ing.map(x => `<li>${esc(x)}</li>`).join('')}</ul><div class="b">From the recipe book of Layer Café</div>`);
      await p.evaluate(async () => { await document.fonts.ready; const h = document.querySelector('h1'); let s = 92; while (s > 50 && h.getBoundingClientRect().height > 200) h.style.fontSize = (s -= 4) + 'px';
        const u = document.querySelector('ul'); let z = 34; while (z > 24 && u.getBoundingClientRect().height > 440) u.style.fontSize = (z -= 1) + 'px'; });
      await p.screenshot({ path: q, type: 'jpeg', quality: 86 }); n++;
    }
  }
  await b.close(); console.log(n + ' pictures drawn');
})();
