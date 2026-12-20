/* ============================================================
   Internetsiz rejim fayllarini APK ichiga joylaydi (faqat «site» ilovasi):
   android/app/src/site/assets/pack/ — sahifalar, kod, kinolar bazasi, doimiy rasmlar.
   Ilova tomoni: PackAssets.java. gradle.js har Site yig'ishdan oldin o'zi chaqiradi.
   Faqat git'dagi fayllar olinadi (sinov va shaxsiy fayllar APK'ga tushib qolmasin).
   ============================================================ */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..', '..');
const OUT = path.resolve(__dirname, '..', 'android', 'app', 'src', 'site', 'assets', 'pack');
const man = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'offline-manifest.json'), 'utf8'));
const tracked = new Set(execFileSync('git', ['ls-files', '-z'], { cwd: ROOT, maxBuffer: 64 << 20 }).toString().split('\0'));

// kod manzillari (?v= bilan) manifestdan emas, sahifalarning o'zidan — APK ichidagi sahifa va kod mos bo'lsin
const shell = new Set(man.shell);
for (const p of man.pages) {
  if (!tracked.has(p)) continue;
  for (const m of fs.readFileSync(path.join(ROOT, p), 'utf8').matchAll(/(?:src|href)="((?:js|css)\/[^"]+\.(?:js|css)(?:\?[^"]*)?)"/g)) {
    if (!/[?&]t=/.test(m[1]) && !/admin|data-lib(?!-gate)/.test(m[1])) shell.add(m[1]);
  }
}

// sahifada havolasi yo'q, JS ichidan ulanadigan fayllar (yangi dizayn: hbo-boot.js → hbo-preview)
for (const f of ['js/hbo-boot.js', 'js/hbo-preview.js']) {
  for (const m of fs.readFileSync(path.join(ROOT, f), 'utf8').matchAll(/["']((?:js|css)\/[\w./-]+\.(?:js|css)(?:\?v=\d+)?)/g)) shell.add(m[1]);
}

fs.rmSync(OUT, { recursive: true, force: true });
let n = 0, bytes = 0;
const done = new Set();
const logos = [...tracked].filter(f => /^images\/yangi-logo\/([^/]+\.svg|ilova-128\.webp)$/.test(f));
for (const u of [...man.pages, ...shell, ...man.data, ...man.images, ...logos]) {
  const rel = decodeURI(u.split('?')[0]);
  if (done.has(rel) || !tracked.has(rel)) continue;
  done.add(rel);
  const to = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(path.join(ROOT, rel), to);
  n++; bytes += fs.statSync(to).size;
}
fs.writeFileSync(path.join(OUT, 'shell.json'), JSON.stringify([...shell]));
console.log(`pack: ${n} fayl, ${(bytes / 1048576).toFixed(1)} MB`);
