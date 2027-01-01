# DezoMax — loyiha qo'llanmasi (Claude uchun)

dezomax.uz — onlayn kinoteatr. Statik sayt (HTML/CSS/JS, freymvorksiz) + Cloudflare Worker.
Egasi o'zbekcha (lotin) yozadi: javoblar o'zbekcha.

## Qoidalar

- `push` faqat egasi aytganda qilinadi. `main` ga tushgan har bir o'zgarish saytga avtomatik chiqadi
  (`.github/workflows/cf-site.yml`). Boshqa branchdagi o'zgarish `main` ga qo'shilmaguncha saytda ko'rinmaydi.
- Ikonka sifatida emoji ishlatilmaydi — SVG ikonkalar.
- Ombor **ommaviy**: parol, kalit, token, server manzili, shaxsiy hujjat commit qilinmaydi.
- `git add -A` ishlatilmaydi (yordamchi fayllar ko'p): `git add -u` yoki aniq fayl nomi.
- `main` ga botlar ham commit qiladi (kino importi, yangiliklar) — push'dan oldin `git pull --rebase`.

## Asosiy joylar

| Nima | Qayerda |
|---|---|
| Sahifalar | ildizdagi `*.html`; statik kino sahifalari `kino/`, `ru/`, `maqola/` |
| Kod va uslub | `js/`, `css/` |
| Kino ma'lumoti (admin to'liq fayli) | `js/data-custom.js`, `js/data.js`, `js/data-channels.js` |
| RuTube importi | `tools/rutube-import.js`, `data/rutube-sources.json` → `js/data-rutube*.js` |
| Saytga yuklanadigan bo'laklar (qo'lda o'zgartirilmaydi) | `js/data-site*`, `js/data-desc*`, `js/data-home.js` |
| Bo'laklarni yasovchi | `js/site-data-build.js`, `tools/gen-site-data.js`, `tools/gen-home-data.js` |
| Worker (`/film/...` manzillari) | `cloudflare/site/worker.js` |

`js/data-rutube*.js` saytga yuklanmaydi (hajmi hosting chegarasi 25 MB dan katta).

## O'zgartirgandan keyin

1. **Versiya.** Brauzer JS/CSS ni 7 kun keshlaydi. O'zgargan faylning `?v=` qiymatini uni chaqiruvchi
   barcha sahifalarda yangilang — ildiz, `kino/`, `ru/`, `maqola/` (masalan `js/movie.js?v=YYYYMMDDHHMM`).
   Deploy buni o'zi qilmaydi.
2. **Tekshiruv:** `node tools/check-site.js` (SEO manzillari uchun `node tools/test-movie-seo.mjs`).
3. **Ko'rish:** `python3 -m http.server 5500` → `http://localhost:5500/`. Mahalliy serverda kino sahifasi
   `movie.html?id=N`; `/film/...` manzillari faqat jonli saytda ishlaydi. `pay.dezomax.uz` ga CORS xatosi
   mahalliy serverda odatiy hol.

## Bulutda yo'q narsalar

Android imzo kalitlari, server kalitlari va serverlarning o'ziga kirish faqat egasining kompyuterida.
Server ustida ish, APK imzolash bulut sessiyasida bajarilmaydi.

## Dezo Global (dezomax.uz/global/)

Inglizcha, boshqa davlatlar uchun alohida sahifa (`global/`). Dizayni — «Cinema».

| Nima | Qayerda |
|---|---|
| Sahifa | `global/index.html`, `app.js`, `global.css`, `account.js` (Google orqali kirish, ma'lumot qurilmada) |
| Filmlar va qatorlar | `global/films.json` (public domain, Internet Archive; `poster`/`backdrop` — TMDB) |
| Posterlarni qo'shish | `tools/global-posters.py` (kalit `TMDB_KEY` muhitdan, omborga yozilmaydi) |
| Rasmiy studiya kanallari | `global/channels.json`, `global/ch/`, `tools/global-channels.py` |
| Admin | `js/admin-global.js` (admin ochilganda «DezoMax / Dezo Global» tanlovi) |

- Global'ga faqat public domain, ochiq litsenziyali yoki huquq egasining o'z kanalidagi videolar qo'shiladi.
  Filmach kanali (RuTube 77958230) ruxsatsiz kontent sababli qo'shilmaydi.
