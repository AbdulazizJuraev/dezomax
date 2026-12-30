/* ============================================================
   DezoMax 5.0 — bosh sahifa (index.html, css/home5.css)
   ------------------------------------------------------------
   Foydalanuvchi maketi (2026-11-18). Ma'lumot va mantiq js/v4.js dagidek:
   - Hero: admin → «Sayt» → slayder kinolari (SITE_CONFIG.hero.ids) + eng ko'p ko'rilganlar; o'ngda kichik posterlar
   - Qatorlar: admin qatorlari (SITE_CONFIG.rows) maket bloklariga joylanadi — trend, janr plitkalari, TOP 10,
     Shorts paneli, yangi kinolar panjarasi, jonli efir paneli, ilova banneri, seriallar, multfilmlar
   - Navbar: qidiruv palitrasi (/ tugmasi), til, yangi kinolar qo'ng'irog'i, profil menyusi
   Yordamchilar — js/common.js (MOVIES, heroMovie, heroCompose, partsOf, watchStatus, movieHref ...)
   ============================================================ */
(function () {
  const PREVIEW = /[?&]preview=1(?:&|$)/.test(location.search);
  let previewCfg = null;
  if (PREVIEW) {
    try { previewCfg = JSON.parse(localStorage.getItem('dzx_preview_cfg') || 'null'); } catch {}
    document.documentElement.classList.add('dzx-preview');
  }
  const CFG = previewCfg || (typeof SITE_CONFIG !== 'undefined' && SITE_CONFIG) || {};
  const $ = id => document.getElementById(id);
  const ru = LANG === 'ru';
  const L = (uz, r) => ru ? r : uz;
  /* chiroyli manzil: dezomax.uz'da film/<nom>-<id>.html, ilova/lokalda movie.html?id= (2026-12-04) */
  const filmPath = (m, q) => { const p = typeof FILM_URLS !== 'undefined' && FILM_URLS ? `film/${filmSlug(m)}` : `movie.html?id=${m.id}`; return q ? p + (p.includes('?') ? '&' : '?') + q : p; };
  /* Kinopoisk uslubi — TEST (?kp=1 yoqadi, ?kp=0 o'chiradi): 16:9 kartochkalar, nomsiz, bosilsa qator tagida kino paneli */
  const KP_ON = (() => { const q = (location.search.match(/[?&]kp=([01])/) || [])[1];
    try { if (q === '0') localStorage.setItem('dzx_kp', '0'); else if (q === '1') localStorage.removeItem('dzx_kp'); return localStorage.getItem('dzx_kp') !== '0' && !document.documentElement.classList.contains('hbo'); } catch { return true; } })();   // 2026-11-30: hamma uchun yoqildi (?kp=0 — o'chirish)
  if (KP_ON && !document.documentElement.classList.contains('hbo')) document.documentElement.classList.add('dzx-kp');

  /* ---------- rasmlar ---------- */
  const okBig = u => !!u && !/dezocloud\.uz|images\/custom\//.test(String(u));
  const tmSize = (u, size) => String(u).replace(/(image\.tmdb\.org\/t\/p\/)(w\d+|original)\//, `$1${window.DZX_SLOW ? ({ w1280: 'w780', original: 'w780', w780: 'w500', w500: 'w342', w342: 'w185' }[size] || size) : size}/`);   // sekin internet — bir pog'ona kichik
  const ytOf = m => (String(m.video || m.trailer || '').match(/(?:[?&]v=|youtu\.be\/|embed\/)([\w-]{11})/) || [])[1];
  // yozuvsiz/to'g'ri keng kadr: bazadagi «cover»/«hposter»da kino nomi yozilgan yoki keng kadr yo'q. Ro'yxatni tools/fetch-hero-art.js to'ldiradi
  const WIDE_FIX = /*HERO*/{"2343":"h3js4rulxzKMOokM2oO5Kr0mBZU","4483":"iQFcwSGbZXMkeyKrxbPnwnRo5fl","4817":"zuYEvft5fuzBDOeq4ClYpiu9LlO","4818":"hziiv14OpD73u9gAak4XDDfBKa2","9296":"AdyJH8kDm8xT8IKTlgpEC15ny4u","10372":"eKUk4oN4ucwnLJml7wRnjuB9AQH","10373":"slW0M2G9txC0aUbftCTm1nYX1K8","10374":"mITJS77BV4TSqdFB5FPGBc7JKXj","10375":"9svsJni0pNROt53QBEj9JqZMuEK","10376":"8f9dnOtpArDrOMEylpSN9Sc6fuz","10377":"htmYEfH7TQgzsXHCnNXxmoYKQtL","10831":"cYQvXNPZLow73lhspVQ7CYlT3Mi","21606":"fj0hwDJEOOHllRim2BMt5L7tbjf","61837":"nk5gq5rNLBJiHvNGMRT6I9VRQX7","7406264":"iQFcwSGbZXMkeyKrxbPnwnRo5fl"}/*END*/;
  function wideOf(m, size) {
    if (WIDE_FIX[m.id]) return tmSize('https://image.tmdb.org/t/p/w1280/' + WIDE_FIX[m.id] + '.jpg', size);
    if (okBig(m.hposter)) return tmSize(m.hposter, size);
    if (okBig(m.cover)) {
      if (/image\.tmdb\.org/.test(m.cover)) return tmSize(m.cover, size);
      // kichik karta (w500 va kichik) — YouTube'ning 1280 px muqovasi o'rniga 480 px hqdefault (~6 barobar yengil), 2026-11-28
      const yt = /^w(\d+)$/.test(size) && +size.slice(1) <= 500 && (String(m.cover).match(/i\.ytimg\.com\/vi(?:_webp)?\/([\w-]{11})\/(?:maxresdefault|hq720|sddefault)\./) || [])[1];
      return yt ? ytWebp(`https://i.ytimg.com/vi/${yt}/hqdefault.jpg`) : imgBig(m.cover);
    }
    const yt = ytOf(m);
    return yt ? `https://i.ytimg.com/vi/${yt}/hqdefault.jpg` : null;
  }
  const isFrame = u => /rtbcdn\.ru|i\.ytimg\.com/.test(String(u || ''));
  // tik poster (2:3): TMDB / vposter / o'zimizdagi poster; YouTube/RuTube kadri — tik poster emas
  // YouTube'dan kelgan, o'z tik posteri yo'q seriallar — TMDB'dagi asl posteri (2026-12-29). Import fayllari qayta yozilsa ham saqlanadi
  const TALL_FIX = { 7306129: 'https://image.tmdb.org/t/p/w780/ctiscB2Ld4knyXADjE6IkdR7G5K.jpg' };   // Meni tingla (Duy Beni)
  function tallOf(m, size = 'w500') {
    if (TALL_FIX[m.id]) return tmSize(TALL_FIX[m.id], size);
    if (okBig(m.vposter)) return tmSize(m.vposter, size);
    if (m.poster && /image\.tmdb\.org/.test(m.poster)) return tmSize(m.poster, size);
    if (m.poster && !isFrame(m.poster)) return imgSmall(m.poster) || m.poster;
    return null;
  }
  const hasTall = m => !!tallOf(m);
  // banner (telefon): nom posterning ustiga o'zimiz yoziladi — TMDB'ning yozuvsiz posteri olinadi (2026-12-20)
  const HERO_CLEAN = Object.fromEntries('nf5qaSEvyYSNeFH0YhSs5EsBLX9:63ZbwVdLPG8zjyMCqvhzVtDdL0W 17jpMUQlxNaZtj6MgtT4wmPIOHf:4evZ6c9HcAvvEtNcRz5dO1IxDHf oSgFMhJB4LnuAdZ1BJGPnEZcYJx:dW88Lx1nwaUQgXIvjg2kRrbIOH1 9LRFNLthb0jfWC0HUDUWjYgpP9F:69VMA7Ioc5Bdc0WBT1a8HSq7adZ WGyAyBPncfuu8MZhLY9RtfZPM0:jfltxthL5nDD14AxOd6gxbBYX6v seyWFgGInaLqW7nOZvu0ZC95rtx:fqrrLsQ5S6NyX7OHWqhnTFozaEh 9ySiEgMlFKeCavSVRrePEWaqWzE:dwzrB0gvzKtfGp1V2ANl7hvOqHm 4QNM5xkAjekFFhvmttyA6aX76ne:4N47LeBPDcMFvll0hjC9Q76Uo5s oJdVHUYrjdS2IqiNztVIP4GPB1p:lch4lTR1gZxXp3L8wzaBM86v4Zi eOoCzH0MqeGr2taUZO4SwG416PF:mdkTuVfBe9elq1Ph4Sq5738Xe8t s5nELMHR1L2agJXVIPiWxu6dWl8:rHiAGsy3CJfdaX5GVYjj12LBziF xNwlAIdx1Ln28GRiQttUP9Gojy2:f5lFnRzx8bULgu3aKdvYByn8kdt brELZkSbkLrcCXJ0xt5hQUMXhut:qQ7CUsNDMkvclyShVIkS0FpSjx2 jHl15NgLPBdUsXgIZzrgBB1QJcc:azNXbQb4AUVOhWTszTW0Gkw0kS8 hOuEgnB9jfVneEsulMcqEJE4kSL:zRfYaSHatFcFTkx7OlM0hzEUXqg As8WTtxXs9e3cBit3ztTf7zoRmm:za94xtNjZTLtHvfA8bg0f2fzYkn 51uqWhxKrwxfdk9e1V1AnkfjnaP:pAxYNjhGf9wEn4moyRp528HtfNn zM4ulQLKxBpmzanvPQNkj3VV4a5:6m9XIEXnJJ0rRPf9grycmAvvkX1 AtsgWhDnHTq68L0lLsUrCnM7TjG:vS3KS4PO4iKcGLCSg4ujWCElMAj 9BAjt8nSSms62uOVYn1t3C3dVto:aVR67pcoN9q9erIICI6gUbW2Nkb ufl63EFcc5XpByEV2Ecdw6WJZAI:rKQv0EhWYXmoZ5UbeZrCcMitJuH xxh6CFgwzYW29dSOsRjRBTpfqWT:glE6Rm5LzO0JwKQlu8aqZhadkBi jbwYaoYWZwxtPP76AZnfYKQjCEB:kHYkLHSkI5h5mrkUZJul4qVMoKv pzIddUEMWhWzfvLI3TwxUG2wGoi:56mIu1630ALe3F9RP1Szlv0qVyb bVpTTg0NvaS905U2oXVr0awgCbM:uyh673GUi1MBHMlisNBfOeNl70O 5JcuLWpKf85q5oy1NbzyFAGkhqx:fuZRRfnw3lS30YUJ2CDSex8GkHM 8dqXyslZ2hv49Oiob9UjlGSHSTR:k7rGI5YMDWdbwFxGKtAzGjEHqVK sv1xJUazXeYqALzczSZ3O6nkH75:y3kPL0EGxmTnuoVpMAMqI2ul8P9 dS7WNjAy8kD3Ad096IlpmKFxzN5:3QEZxV6N45oxKq1PpbjK9mrSLap 9f2Q0U3IOsLgrI2HkvldwSABZy5:tkLx5J3B9wyehrBeEM5umM6VYtU cFQEO687n1K6umXbInzocxcnAQz:oSeG3qqCZggWqJX2PL5wjFb5ltv d2dAPVLfokz4ioN6wZZcK8dVmhO:8xx5qgBlWqJ29w2j0349k9g1FTR u86KxygjxoOYxE0lYCeOtRdbgnn:dYLNWexWOfB3Vnu8ADYV6as6TP0 5JzVWJvjOe9Y9YOrg8iOsLJDNne:fW6pOb6EEJ8wAoIhwtcOuuKY4v3 bFjcrDJSMmDgnRVKVvEQDVepXZB:fNHBT8jiQu7JoqpUiMmLGFkHgt4 r7vmZjiyZw9rpJMQJdXpjgiCOk9:1v2d0ysTQHja2HzJjG1sCdUSkM1 l79VoTIPEXwo9zCTPTnpqdASvus:7YIqWtYTsUQXlgyAw4Twcuqrwmk vcFeElC8eXI668WSIxcDNkJSBxv:ebK5g7FhJRuGMANsoDGOTXeZGrx AqnvU0lPV3LW1XcjmjkQk3w1PxL:jB4WRGpUVLzTPwYZf3foY5GQnJr inTKQni4YW8syrfgnXHwzmNeSo4:lLpOjqHE5ivedNRsun0t0cd9er1 oci8iE17bqVgKoXkR3WmFnSQ3JW:jvFksKVAC6z4b0HH5nwGIvWJFsn Al7DMUp8bqUN4JwXVNxfJYyv5cH:27U5WJd2vqUznevZg0iuqDEm3R3 5OPCH713UIEeWuvRZpVkkzrZ3Hd:tSy7UYVycENxeAZZU59ybrjfhsC 9x4i9uKGXt8IiiIF5Ey0DIoY738:kYjeOiCks3sMh5CDYpNk31OrBCz rMm94JsRfcOPiPVsTRcBiiVBOhz:48EVmLKWR2YikjWn8J4tNJH96L vl2geBaVhcSEjzyk3WeL55ghd3i:1uqFMTScHlgy1tAD5vjOrd8UVqW ceGk1VcuI8pSXQhSlnqsqTFCPLD:mZubJSvetEMAoupDh88uhintqNn 6AK3uOHaIbl6EDaytHYe4FinZMu:s9ZDjcCJ252SYcR5N6utKk6KpQF nBfeTZ5ftAbkZXCnGMaCsiA3vOa:sJXtYj10MA8jA9tYwfvbNnnuvG2 bC1I1Mwa0moDpewUdj4RuDWLYnJ:lSiahhKJEDErKCwubPK6YUi12QA b2hGF0jHZjP9OXWr7LF8P1iq3XP:cyrfS4wDshBaeZER6L1QPDTf7Sp 26JexO3d17GyCviclr7ctxxU0e2:6SBEO6lXmnqIzPkAuGdg0Rui8KN w2ARwtc1zoh0pyfwmyhpZHwuXgK:aQ4IBwoJAjucUIZh33wOKAQmxcQ 9ScRf5CGfnjYXHveTJ64oF6hIEY:yf8qPugPdAgIy01AmgJFQBc1l7W oJ7g2CifqpStmoYQyaLQgEU32qO:qNxXc05bpFxEHMH13QhEiiwtWcI 1Xfh2PPZsjEwFyLqp6bisrbdxZs:6jlXPWqh6rPGEcyfJ94uZd1R2jx pmpBY7sDHLZPW3mXfDs2T6swcgp:oQAPXu70CeaSKOvuwDLz1CgfiqK gOVdfrRfzQjYwezOxIap13j05d8:3DUJtxVRMevbr0rmN9KsfTh9MpA oyGb5JpEYMEqDDjfJKLEvPTVSjK:Y9Lu8qDjywymZS3zOSsw9Y79I uR3uhztTAxGGK7Co0yyxVy4Gc7H:a8DBVJclnx1RsOiK2jHitVaX9eS b2yaSPwbcl8Lvjj8kK7xe7CqOu0:l856PJ6IV23IOy5CKufgf9LMWCR q125RHUDgR4gjwh1QkfYuJLYkL:9nQ0TpPCZPiSSLTRxUv8Ua5ccFB 4j0PNHkMr5ax3IA8tjtxcmPU3QT:zhsoeR291Wm5nzgkO4sXUak3OiX x9AvkYek0bGdxQSZ8W3lAjGrREm:c04qkRNor1hF2nUe76MQYD9n6Jh bB3G6Ug1jfsOUptb0RJsqrgMVta:nOUnWEb6mERkSdcEKq3uNX1q0Ve tbksijr6g340yFWRgI4JfwrtM9h:xd63DNn2qagoSdy7rXGYugJcMaY 8eeK3OB5PeSRQD7BpZcGZKkehG:5bOVv0BR7DBQla3guYEKdlyCL4h aqZ9CEbXVLrEVAZFpT2F7PAE7dV:prAQEUrSmRspwCZrisKZriixTcy 9bNsqXpPKSdcqPeBgWg9HsrwYJe:wgifTIYOnOkPZmMQGB5vSgT7gF4 wxeiDiZmTWmHxeQzDNTbcNNB7VT:fzf1t59Ia0wATrg0SJnVkR2SY9d jTPqEKJDnv2yPIRt4tUHcuV3mcU:llj2XqaNKodd2QcttQwZA7bI4Sz 1y4hiISidFouTSHkF5tOzy8fvyU:hTMQxYjNUM4EdBCFXwwr3ml2OFL jAbexAtB0aSfP5Ay4TpWHARyVnG:wHomVepUuu5VP8wcGajKnJLO1xR jyzrfx2WaeY60kYZpPYepSjGz4S:vvlwjkDE4omWQaXqmvhiuAtHRdS s5HQf2Gb3lIO2cRcFwNL9sn1o1o:l6igrRQDXtOFW7CknekrwwTqs7c pLBb0whOzVDtJvyD4DPeQyQNOqp:z2SPRx3QfDdEUDVKeseVNf4zjeF 28YlCLrFhONteYSs9hKjD1Km0Cj:3Si80E4yq3AZ9FsgGAmSasZTOmt lkZ9gqCEjzX85lKR6Jjd1uGAXNp:yi1mmaByZdkcawDuEX3MmDz1EmB odVv1sqVs0KxBXiA8bhIBlPgalx:3YG8jMt2DeZyu1SH6ggqaZVcSWP hLZHJjsZ83Wfn3MRteNb6ew0WC7:o2UGxd0xY4ehuNKSDTPJG7ppJiz nrSaXF39nDfAAeLKksRCyvSzI2a:iolc5VLP4PFU0XvjTVRiCb80mUR wuMc08IPKEatf9rnMNXvIDxqP4W:vq3E1U5WmAIPpqBoUHi77zYVIij kwdWTa5wjFGJbFY2mpofgg91xHp:fnV1OUMdI7wReVkkk6LyIQQAFfc 3E53WEZJqP6aM84D8CckXx4pIHw:gBYgQQe5mmh8fIQTWRht8gzJV8G s4ir4nkaFIml44ruKoYlCSGmRIa:z4pKjZ7m8twgafsace8vpdwVH7v 8hoD5BQuUV9dDecAbiyVIxLjzZ9:yyrBBEHvwdJEgNgALxuh0EyWmsN xf8PbyQcR5ucXErmZNzdKR0s8ya:drbrMcU7oDleH0wl9MyRJr23C9h o9KmWrG9rbFhB7jWW4vFHTmqv28:p08i3v3vkKOfrXoxJbguNF7kNbi jWnbuXuzMIl3FDIs0qY9ZdDPxCl:kOaKa9doAJanZexIxqzbGkWQ52C pIkRyD18kl4FhoCNQuWxWu5cBLM:jreWbt8Wu52kAkYPJhejrirl7vR wp6OxE4poJ4G7c0U2ZIXasTSMR7:gsmwnqBdTJxVciOXA2lkdIflBpX 6cZmJOZ6jpLF4jflBZqGCa2f4IP:iUDRCBA0wykBZBeNy0bEVQY1oP8 2tltWMvvTqscFtdujTXDsRFTqKQ:zRto0lLEJlaCld4MUc3WIxXmJyw 2dBjfntdxZ1A1XjjyAAwhn922cL:r94AYFpJRTMrRtirfdckC7Sc6t4 sQT7QFmRU283gxy5kb8dYToLGNm:aKUje0BYhOToSPYGme5gg2QR6p4 8hnNdUFlUkjPWxKDyiE4Kn8h7Q5:bYXcvOcg08MXBiDVR7giqUjJ0lg qAZ0pzat24kLdO3o8ejmbLxyOac:m5HGwOz92gKrAAqZHkcMF09nXFm rQRnQfUl3kfp78nCWq8Ks04vnq1:fRUOBtv8njiN7bOX2lR83db1vMe t4P8jFGcs2PsWJfp8QwcBg8NvNb:vioYkmuRlnWr4dZQSblkGSIlzS9 dMc96Rn0XutMaIYJNwkJ5yO9oTh:jFIAI6kSPHLo4qbyjDW7igioI6I sAolMRD9rFSTU7tssfFuLEJJa7w:mQ1rev02r8CNK6UaPh3bNUabJGK 7WTsnHkbA0FaG6R9twfFde0I9hl:6OUiohotV1sSSBBw7AGwNN6t81l bUBuXOa64h45uybuxBb6FTATzb4:vM1HOr8PeAukK2XJe07IaGdwtpE 4rbcp3ng8n1MKHjpeqW0L7Fnpzz:aFgFvGLAeDTCtpnR9y9tnnciNpB 81cSsWzjTfR3cJSqnTiHwy1eyPK:yT4uT7RVIHlCBIxcQlVgmAJoPq0 gPbM0MK8CP8A174rmUwGsADNYKD:3EhiKCgQSjjX3nNyrSK4rokz9Ma c54HpQmuwXjHq2C9wmoACjxoom3:6YwEmMurNra5Oh12HeqLTJt8AnK aWxwnYoe8p2d2fcxOqtvAtJ72Rw:kWhG5vXkuQ2chpbXk9Ygjlnbwqt hjS9mH8KvRiGHgjk6VUZH7OT0Ng:1MDAtvdSk6IIikI11PrgLBsOCO5 eEJtzD1F05xDipFEDY98CTH5yZn:cWc32pEDI5ET27Z5CiAmG1aAwC7 4F2QwCOYHJJjecSvdOjStuVLkpu:2MMWe9lpUvzqArKZxp4xZUWfAJV kW9LmvYHAaS9iA0tHmZVq8hQYoq:uutxsGjxZfZhGCp9IjoR1PNXDZh AuGiPiGMYMkSosOJ3BQjDEAiwtO:oG1mL3IgPJQsEdqilmXOpw5uDV0 q5MQhvVnEUc8VztssOVcrt1WocP:ywgfhAcai45TSlVAXrRnsDdvwNW z0XiwdrCQ9yVIr4O0pxzaAYRxdW:zP9JLrwXJayAFmnbveLMucWDXbX 5qMupAz4A9EN5Rutrkmov45mNXZ:cIkPTcc2efwHBh1Ahpjs962r6K6 aDb548BOkFfI4nFm0kx8A3Ezh7H:jKCaGq8dJoc4IDGqmDSjU36b7ee lZOODJzwuQo0etJJyBBZJOSdZcW:iNLQDdRJKXF0ZpuDYjTLp2CxCV3 c74AWPtTUGhTV7u7bcTdyMHQoqi:4ZHaTx6rILex2sTV6zDTZtpKDa hwRdDFIhaEmpRgoki805YvyyjZf:mUExj4VneG3S0Ysufxnj9JPZEHQ gziIkUSnYuj9ChCi8qOu2ZunpSC:zFa5k1XomqXniHLJqL1AoLRQiLA m4WQ1dBIrEIHZNCoAjdpxwSKWyH:ekAYhEsFnZVLTDVcY8cl8oA4mHz ddZ7Q2WZ0xAHkVXYvcEgNGFgVkw:n6KDGrmLSMrX9rLglmW5bs3QzkE sAT1P3FGhtJ68anUyJScnMu8t1l:jAy8v3e3RrySS9tnAZPY3JHLKMU evmzCQZhU0sBXG8CDZIrjrrH5Di:4QL5F8oTeYfVX6CDkhAQzS8TP0G'.split(' ').map(p => p.split(':').map(f => f.includes('.') ? f : f + '.jpg')));
  const heroTall = (m, size) => { const u = tallOf(m, size); return u && u.replace(/[\w-]+\.(?:jpg|png)$/, f => HERO_CLEAN[f] || f); };
  // kartadagi rasm: tik poster bo'lsa — u, bo'lmasa keng kadr (kartada o'rtasidan kesiladi)
  const cardImg = m => tallOf(m) || (m.poster ? imgSmall(m.poster) : null) || wideOf(m, 'w500');
  const colorsOf = m => m.colors || ['#17402B', '#06140C'];

  /* ---------- matnlar ---------- */
  const DAY = 86400000;
  const yr = m => m.year || 0;
  const rt = m => m.rating || 0;
  function lenText(m, parts) {
    if (parts > 1) return `${parts} ${L('qism', 'серий')}`;
    const d = Math.round(+m.duration || 0);
    if (!d) return '';
    return d >= 60 ? `${Math.floor(d / 60)} ${L('soat', 'ч')} ${d % 60 ? (d % 60) + L(' daq', ' мин') : ''}`.trim() : `${d} ${L('daq', 'мин')}`;
  }
  function descOk(m) {
    const d = String((m.desc && (m.desc[LANG] || m.desc.uz)) || '').replace(/\s+/g, ' ').trim();
    return d.length > 50 && !/obuna|kanal|t\.me|@\w|http|720p|1080p|tilida\s*$|🎬|📀/i.test(d) ? d : '';
  }
  const subOf = m => {
    const parts = partsOf(m).length;
    if (parts > 1) return [m.year, `${parts} ${L('qism', 'серий')}`].filter(Boolean).join(' · ');
    return [m.year, durShort(m), genreName((m.genres || [])[0]) || typeName(m.type)].filter(Boolean).join(' · ');
  };
  const fmtN = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

  /* ---------- poster karta ---------- */
  /* Albom (gorizontal) rasmlar tik kartada kesilib qolmasin (foydalanuvchi so'rovi, 2026-11-18):
     - qatorning ko'pchiligida tik poster bo'lmasa — butun qator gorizontal 16:9 kartalar (land)
     - tik qatorga albom rasm tushsa (yoki aksincha) — rasm yuklanganda o'lchami tekshiriladi va kesilmay joylanadi (is-fit) */
  /* «Maxsus taklif»: tik (9:16 / 2:3) posterlar tepadagi qatorda, keng (16:9) posterlar pastdagi qatorda.
     Rasm yuklanganda uning haqiqiy nisbati tekshiriladi — noto'g'ri qatorga tushgan karta o'z qatoriga ko'chadi (asl tartibida). */
  function nyPlace(card, wide) {
    const pair = card.closest('.ny-pair');
    card.classList.toggle('is-land', wide); card.classList.remove('is-fit');
    if (!wide) { card.classList.remove('is-tfill'); const bg = card.querySelector('.h5-tbg'); if (bg) bg.remove(); }
    const to = pair.querySelector(wide ? '.ny-r-wide' : '.ny-r-tall');
    if (to && card.parentElement !== to) {
      const order = (pair.dataset.order || '').split(',');
      const idx = id => order.indexOf(String(id));
      const next = [...to.children].find(c => idx(c.dataset.id) > idx(card.dataset.id));
      to.insertBefore(card, next || null);
    }
    pair.querySelectorAll('.ny-list').forEach(r => { r.hidden = !r.children.length; });
  }
  window.h5Fit = img => {
    const card = img.closest('.h5-poster');
    if (!card || !img.naturalWidth) return;
    // «Maxsus taklif» (Yangi yil): har bir poster o'z nisbatida — tik (2:3) o'z o'lchamida, keng (16:9) o'z o'lchamida
    if (card.closest('.ny-pair')) { nyPlace(card, img.naturalWidth / img.naturalHeight > 1.2); return; }
    if (KP_ON && card.closest('#h5Rows .h5-row')) return;
    const r = img.naturalWidth / img.naturalHeight;
    if (card.classList.contains('is-land') ? r < 1.2 : r > .9) card.classList.add('is-fit');
    // tik qatorda kartalarning yarmidan ko'pi albom rasm bo'lib chiqsa — butun qator gorizontal kartalarga o'tadi
    const row = card.parentElement.closest('.h5-row, .h5-grid');
    if (!row || row.classList.contains('is-land') || row.classList.contains('is-stack') || row.closest('.h5-top')) return;
    const cards = row.querySelectorAll('.h5-poster');
    // yuklangan rasmlarning 1/3 dan ko'pi albom bo'lsa — qator albom (masalan Konsertlar; qolganlari lazy, hali yuklanmagan)
    const loaded = [...cards].filter(c => { const i = c.querySelector('img'); return i && i.complete && i.naturalWidth; }).length;
    if (loaded < 3 || row.querySelectorAll('.h5-poster.is-fit').length * 3 <= loaded) return;
    row.classList.add('is-land');
    cards.forEach(c => { c.classList.add('is-land'); c.classList.remove('is-fit'); const i = c.querySelector('img'); if (i && i.complete) window.h5Fit(i); });
  };
  /* Studiya taxlami: bitta poster oldinda, surilsa (yoki strelka/orqadagi karta bosilsa) keyingisi chiqadi (2026-12-29) */
  const DECK_PAIRS = [['marvel', 'potter'], ['tf', 'dc'], ['disney', 'pixar'], ['dreamworks', 'illumination'], ['hq', 'trend']];
  // «Barchasi» — katalogda aynan shu olamning kinolari (js/catalog.js ?ids=)
  const olamHref = (name, list) => `catalog.html?ids=${list.map(m => m.id).join(',')}&title=${encodeURIComponent(name)}`;
  function initDecks(box) {
    // yonma-yon ikki ustun — ikkita boshqa kino olami (bittasi yo'q bo'lsa, qolgani yolg'iz turadi)
    DECK_PAIRS.forEach(([x, y]) => {
      const sx = box.querySelector(`.h5-row.u-${x}`)?.closest('section'), sy = box.querySelector(`.h5-row.u-${y}`)?.closest('section');
      if (!sx || !sy || sx.querySelector('.h5-decks')) return;
      const wrap = document.createElement('div');
      wrap.className = 'h5-decks';
      [sx, sy].forEach(sec => { const col = document.createElement('div'); col.append(...sec.children); wrap.append(col); });
      sx.append(wrap);
      sy.remove();
    });
    box.querySelectorAll('.h5-row.is-stack').forEach(row => {
      const cards = [...row.querySelectorAll(':scope > .h5-poster')], n = cards.length;
      if (n < 2 || row.dataset.deck) return;
      row.dataset.deck = '1';
      let cur = 0, x0 = null, y0 = 0, dx = 0, dragged = false;
      const paint = () => cards.forEach((c, i) => {
        const p = (i - cur + n) % n;
        c.dataset.pos = p < 3 ? p : p === n - 1 ? 'prev' : 'rest';
        c.tabIndex = p ? -1 : 0;
        c.style.transform = '';
      });
      const count = () => { nav.firstElementChild.nextElementSibling.innerHTML = `<b>${cur + 1}</b> / ${n}`; };
      const step = d => { cur = (cur + d + n) % n; paint(); count(); };
      const nav = document.createElement('div');
      nav.className = 'h5-deck-nav';
      nav.innerHTML = [[-1, 'M15 5l-7 7 7 7', L('Oldingi', 'Назад')], [1, 'M9 5l7 7-7 7', L('Keyingi', 'Вперёд')]]
        .map(([d, p, t]) => `<button type="button" data-step="${d}" aria-label="${t}"><svg viewBox="0 0 24 24"><path d="${p}"/></svg></button>`).join('<span class="h5-deck-num" aria-live="polite"></span>');
      row.after(nav);
      nav.addEventListener('click', e => { const b = e.target.closest('[data-step]'); if (b) step(+b.dataset.step); });
      row.addEventListener('dragstart', e => e.preventDefault());
      row.addEventListener('pointerdown', e => { x0 = e.clientX; y0 = e.clientY; dx = 0; dragged = false; });
      row.addEventListener('pointermove', e => {
        if (x0 === null) return;
        dx = e.clientX - x0;
        if (!dragged && (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(e.clientY - y0))) return;
        if (!dragged) { dragged = true; row.dataset.drag = '1'; row.classList.add('is-drag'); try { row.setPointerCapture(e.pointerId); } catch {} }
        cards[cur].style.transform = `translateX(${dx}px) rotate(${dx / 28}deg)`;
      });
      const end = e => {
        if (x0 === null) return;
        x0 = null; row.classList.remove('is-drag'); setTimeout(() => delete row.dataset.drag, 0);
        if (dragged && e.type === 'pointerup' && Math.abs(dx) > 50) step(dx < 0 ? 1 : -1); else paint();
      };
      row.addEventListener('pointerup', end);
      row.addEventListener('pointercancel', end);
      // surishdan keyingi bosish va orqadagi kartani bosish — sahifaga o'tmaydi
      row.addEventListener('click', e => {
        const c = e.target.closest('.h5-poster');
        if (dragged || (c && c.dataset.pos !== '0')) { e.preventDefault(); e.stopPropagation(); if (!dragged && c) step(cards.indexOf(c) - cur); dragged = false; }
      }, true);
      paint();
      count();
    });
  }

  const landRow = list => list.filter(m => !tallOf(m)).length * 2 >= list.length;
  /* TEST ?kp=1: keng kadri yo'q kino — saytdagi shu kinoning boshqa nusxasidan (yil + nom bir xil) TMDB keng kadri.
     Faqat TMDB rasmi olinadi (YouTube muqovalarida yozuvlar bo'ladi — haqiqiy kadr emas) */
  let twinN = -1, twins = null;
  const twinKey = (y, t) => y + '|' + String(t || '').toLowerCase().replace(/[^\p{L}\d]+/gu, ' ').trim();
  const tmdbWide = x => /image\.tmdb\.org/.test(x.hposter || '') || /image\.tmdb\.org/.test(x.cover || '');
  function twinWide(m, size) {
    if (!KP_ON || !m.year) return null;
    if (twinN !== MOVIES.length) {
      twins = new Map(); twinN = MOVIES.length;
      for (const x of MOVIES) if (x.year && x.title && tmdbWide(x)) for (const t of [x.title.ru, x.title.uz]) { const k = twinKey(x.year, t); if (t && !twins.has(k)) twins.set(k, x); }
    }
    for (const t of [m.title && m.title.ru, m.title && m.title.uz]) { const x = t && twins.get(twinKey(m.year, t)); if (x && x !== m) return wideOf(x, size); }
    return null;
  }
  const wideAny = (m, size) => wideOf(m, size) || twinWide(m, size);
  // Kompyuterda sichqoncha poster ustiga kelganda: yil, davlat, janr va reyting (css/home5.css .h5-hx)
  const hoverHX = m => {
    const c0 = typeof countryOf === 'function' ? countryOf(m) : '', c = /[\p{L}]/u.test(c0) ? c0 : '';
    const meta = [m.year, c, genreName((m.genres || [])[0]) || typeName(m.type)].filter(Boolean).join(', ');
    const r = m.rating ? `<span class="h5-hr"><i>★ ${L('Reyting', 'Рейтинг')}</i><b>${(+m.rating).toFixed(1)}</b></span>` : '';
    return `<span class="h5-hx"><span class="h5-hm">${esc(meta)}</span>${r}</span>`;
  };
  function posterHTML(m, extra = '', land = false) {
    const wide = land && wideAny(m, matchMedia('(max-width: 860px)').matches ? 'w500' : 'w780');   // telefonda keng karta ~300 px — w500 yetadi
    const img = land ? (wide || cardImg(m)) : cardImg(m);
    const fill = KP_ON && land && !wide && img;   // faqat tik poster: kesilmaydi — o'z nisbatida, orqasida xira fon
    const [c1, c2] = colorsOf(m);
    const st = watchStatus(m);
    const dur = durShort(m);
    return `<a class="h5-poster${land ? ' is-land' : ''}${fill ? ' is-tfill' : ''}" data-id="${m.id}" href="${movieHref(m)}" style="--c1:${esc(c1)};--c2:${esc(c2)}" aria-label="${esc(title(m))}">
      ${fill ? `<img class="h5-tbg" src="${esc(img)}" alt="" loading="lazy" decoding="async" aria-hidden="true">` : ''}${img ? `<img src="${esc(img)}" alt="" loading="lazy" decoding="async" onload="h5Fit(this)" onerror="this.remove()">` : ''}
      ${m.rating ? `<span class="h5-badge">★ ${(+m.rating).toFixed(1)}</span>` : ''}
      ${st === 'uz' ? `<span class="h5-badge is-uz">UZ</span>` : ''}
      ${dur ? `<span class="h5-dur">${dur}</span>` : ''}
      ${q4kHTML(m)}
      <span class="h5-shade"></span><span class="h5-info"><span class="h5-t">${langTag(m)}${esc(title(m))}</span><span class="h5-m">${esc(subOf(m))}</span>${hoverHX(m)}</span>${extra}</a>`;
  }
  // bitta serialning alohida qo'shilgan qismlari — qatorda bir marta
  const baseTitle = m => norm(title(m)).replace(/[\s.,:–—-]*\d+\s*-?\s*(qism|seriya|серия|bolim|bo‘lim)(\s.*)?$/i, '').trim();
  function uniq(list) {
    const seen = new Set();
    // bitta filmning boshqa nomdagi takror yozuvlari ham (Momaqaldiroqchilar* / Thunderbolts) — js/common.js isDupCopy
    return list.filter(m => { if (isDupCopy(m)) return false; const k = baseTitle(m); if (seen.has(k)) return false; seen.add(k); return true; });
  }
  const seeAll = L('Barchasi', 'Все');
  const headHTML = (t, all, pre = '', post = '') => `<div class="h5-head">${pre}<h2>${esc(t)}</h2>${post}${all ? `<a class="h5-all" href="${all}">${seeAll} ›</a>` : ''}</div>`;
  const rowSec = (t, all, list, cls = '') => { const land = !cls.includes('is-stack') && (KP_ON || landRow(list));
    return `<section class="h5-sec h5-wrap">${headHTML(t, all)}<div class="h5-row${cls}${land ? ' is-land' : ''}">${list.map(m => posterHTML(m, '', land)).join('')}</div></section>`; };
  const gridSec = (t, all, list) => { const land = landRow(list);
    return `<section class="h5-sec h5-wrap">${headHTML(t, all)}<div class="h5-grid${land ? ' is-land' : ''}">${list.map(m => posterHTML(m, '', land)).join('')}</div></section>`; };

  /* ---------- hero ---------- */
  const heroIsUzbek = m => m.franchise === 'uzbek' || m.ch === 'rizanova' || m.ch === 'uzbekkinoofficial' || /^(rn|uzbekk)-/.test(m.slug || '')
    || /o.?zbekiston|узбекистан/i.test(`${m.country?.uz || ''} ${m.country?.ru || ''}`) || String(m.poster || '').startsWith('images/uz/');
  const heroArtOk = m => !!m && !heroIsUzbek(m) && !isExtraVideo(m) && watchStatus(m) !== 'trailer'
    && (okBig(m.vposter) || /image\.tmdb\.org/.test(m.poster || '') || okBig(m.hposter) || (okBig(m.cover) && /^images\//.test(m.cover)));
  const HERO_POP_KEY = 'dzxHeroPop';
  const HERO_HIDE_KEY = 'dzxHeroHidden';
  const heroHidden = () => { try { return JSON.parse(localStorage.getItem(HERO_HIDE_KEY) || '[]'); } catch { return []; } };
  function heroList(popIds) {
    if (kidsMode()) return kidsHero(CFG.hero && CFG.hero.kidsIds).slice(0, 8);
    const admin = ((CFG.hero && CFG.hero.ids) || []).map(heroMovie).filter(heroArtOk);
    const byId = new Map(MOVIES.map(m => [m.id, m]));
    const pop = (popIds || []).map(id => byId.get(id)).filter(heroArtOk);
    const hid = new Set(heroHidden());
    let all = heroDedupe([...admin, ...pop]).filter(m => !hid.has(m.id));   // bitta film — bir marta (js/common.js)
    // admin → «Katta slayder» → «Tasodifiy tartib»: HAR KUNI boshqa kinolar (2026-12-05, foydalanuvchi: «1 oydan beri bir xil»).
    // Avval faqat admin ro'yxati (18 ta) + eng ko'p ko'rilganlar aralashtirilardi — bir oy o'sha filmlar chiqardi.
    // Endi kun raqami bilan aralashtiriladi (bir kun ichida barqaror, ertasi — boshqa) va katalogdagi reytingi yaxshi,
    // katta rasmi bor filmlardan ham qo'shiladi: 3 ta admin tanlovi + 2 ta mashhur + qolgani katalogdan.
    if (CFG.hero && CFG.hero.random) {
      const day = Math.floor((Date.now() + 5 * 3600e3) / 864e5);   // Toshkent vaqti bo'yicha kun
      let seed = Math.imul(day, 2654435761) >>> 0;
      const rnd = () => { seed = (seed + 0x6D2B79F5) >>> 0; let t = seed; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
      const mix = l => l.map(m => [rnd(), m]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
      const taken = new Set(all.map(m => m.id));
      const extra = MOVIES.filter(m => !taken.has(m.id) && !hid.has(m.id) && (+m.rating || 0) >= 6.5 && /image\.tmdb\.org/.test(m.poster || '')
        && m.type !== 'tahlil' && heroArtOk(m));
      const a = mix(all.filter(m => admin.includes(m))), p = mix(all.filter(m => !admin.includes(m)));
      all = heroDedupe(mix([...a.slice(0, 3), ...p.slice(0, 2), ...mix(extra).slice(0, 12)])).concat(a.slice(3), p.slice(2));
    }
    const list = all.slice(0, 8);
    return list.length ? list : heroCompose([]).slice(0, 8);
  }
  /* Sekin internet: index.html faqat js/data-home.js ni yuklaydi — kerakli kino unda bo'lmasa, to'liq ro'yxat bir marta */
  let fullP = null;
  window.dzxLoadFull = () => {
    if (!window.DZX_HOME_PART || !window.DZX_BASE) return Promise.resolve(false);
    return fullP || (fullP = (async () => {
      const v = (document.querySelector('script[src*="data-home.js"]')?.src.split('?')[1]) || '';
      const urls = ['data-channels', 'data-site'].map(n => `js/${n}.js${v ? '?' + v : ''}`);
      const codes = await Promise.all(urls.map(u => fetch(u).then(r => r.ok ? r.text() : null, () => null)));
      if (!codes.every(Boolean)) { fullP = null; return false; }
      const keep = MOVIES.slice();
      MOVIES.splice(0, MOVIES.length, ...window.DZX_BASE);
      try {
        for (const code of codes) { const s = document.createElement('script'); s.text = code; document.head.appendChild(s); }
      } catch { MOVIES.splice(0, MOVIES.length, ...keep); fullP = null; return false; }
      // data-site.js endi kichik: qolgan kinolar bo'laklarda (js/data-site-<k>.json) — hammasi kelguncha kutamiz
      if (window.dzxData) {
        await window.dzxData.load();
        if (!window.dzxData.full) { MOVIES.splice(0, MOVIES.length, ...keep); fullP = null; return false; }
      }
      if (typeof buildParts === 'function') buildParts();
      window.DZX_HOME_PART = false;
      return true;
    })());
  };
  const hasMovie = id => MOVIES.some(m => m.id === id) || PART_MOVIES.has(id);
  const gone = new Set([...(window.DZX_GONE || []), ...(typeof HIDDEN_MOVIES !== 'undefined' ? HIDDEN_MOVIES : [])]);
  const needFull = ids => !!window.DZX_HOME_PART && ids.some(id => id && !gone.has(id) && !hasMovie(id));

  let popCached = [];
  try { popCached = JSON.parse(localStorage.getItem(HERO_POP_KEY) || '[]'); } catch {}
  const picks = heroList(popCached);
  const DELAY = Math.min(60, Math.max(6, Number(CFG.hero && CFG.hero.delay) || 8)) * 1000;
  const PHONE = matchMedia('(max-width: 860px)');
  let cur = 0, timer = null;

  const PLAY_SVG = '<svg viewBox="0 0 16 16"><path d="M4 2.5v11l9-5.5z" fill="#04160B"/></svg>';
  const INFO_SVG = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg>';
  const MARK_SVG = '<svg viewBox="0 0 24 24"><path d="M6 3.5h12v17l-6-4-6 4z"/></svg>';
  // sinov dizayni (?yangi=1): matnsiz keng kadr («cover») va TMDB'ning eng katta o'lchami
  const HBO = document.documentElement.classList.contains('hbo');
  function hboArt(m) {
    if (WIDE_FIX[m.id]) return wideOf(m, 'original');   // tuzatilgan kadr bazadagidan ustun
    const u = [m.cover, m.hposter].find(x => x && (/image\.tmdb\.org/.test(x) || /^images\/(?!custom\/|w\/)/.test(x)));
    return u ? tmSize(u, 'original') : null;
  }
  // sarlavha: asosiy nom qalin, qism raqami / kichik nom ingichka; «(2024)» olib tashlanadi (yil pastda bor)
  function hboTitle(t) {
    const s = String(t).replace(/\s*\((19|20)\d\d\)\s*$/, '');
    const x = s.match(/^(.+?)(?:\s*[:—–]\s+|\s+(?=\d{1,2}(?!\d)))(.+)$/);
    if (!x) return esc(s);
    return `${esc(x[1].replace(/[.,]+$/, ''))} <span class="hbo-thin${x[2].length > 3 ? ' is-sub' : ''}">${esc(x[2])}</span>`;
  }
  function heroArt(m) {
    if (HBO && !PHONE.matches) { const u = hboArt(m); if (u) return u; }
    // kompyuterda keng kadr (maketdagidek chapga eriydi), telefonda tik poster
    return PHONE.matches ? (heroTall(m, 'w780') || wideOf(m, 'w780')) : (wideOf(m, 'w1280') || tallOf(m, 'w780'));
  }
  function show(i) {
    if (!picks.length) return;
    cur = (i + picks.length) % picks.length;
    const m = picks[cur];
    const parts = partsOf(m).length;
    const st = watchStatus(m);
    const last = parts > 1 ? partsOf(m)[parts - 1] : null;
    const fresh = last && last.addedAt && Date.now() - last.addedAt < 21 * DAY;
    $('h5Kind').textContent = fresh ? `${L('Yangi qism', 'Новая серия')} · ${parts}` : st === 'uz' ? L('O‘zbek tilida', 'На узбекском') : L('Bugun trendda', 'Сегодня в тренде');
    const h = $('h5Title');
    if (HBO) h.innerHTML = hboTitle(title(m)); else h.textContent = title(m);
    h.classList.toggle('is-long', title(m).length > 26);
    $('h5Meta').innerHTML = [
      m.rating ? `<span class="h5-rt">★ ${(+m.rating).toFixed(1)}</span>` : '',
      m.year ? `<span>${esc(m.year)}</span>` : '',
      m.age ? `<span class="h5-age">${esc(m.age)}+</span>` : '',
      `<span>${esc([typeName(m.type), genreName((m.genres || [])[0])].filter(Boolean).join(' · '))}</span>`,
      lenText(m, parts) ? `<span>${esc(lenText(m, parts))}</span>` : ''
    ].join('');
    $('h5Desc').textContent = descOk(m);
    const play = st === 'none' ? null
      : st === 'trailer' ? { href: `movie.html?id=${m.id}&play=1`, text: L('Treyler', 'Трейлер') }
      : parts > 1 ? { href: filmPath(m, `part=${parts}&play=1`), text: L('Ko‘rish', 'Смотреть') }
      : { href: `movie.html?id=${m.id}&play=1`, text: L('Ko‘rish', 'Смотреть') };
    $('h5Acts').innerHTML = `${play ? `<a class="h5-btn is-green" href="${play.href}">${PLAY_SVG}${esc(play.text)}</a>` : ''}
      <a class="h5-btn is-soft" href="${movieHref(m)}">${INFO_SVG}${L('Batafsil', 'Подробнее')}</a>
      <button class="h5-btn is-soft is-ic${isFav(m.id) ? ' is-on' : ''}" type="button" data-fav="${m.id}" aria-label="${L('Ro‘yxatga', 'В список')}">${MARK_SVG}</button>`;
    $('h5Slider').querySelectorAll('button').forEach((b, j) => b.setAttribute('aria-current', j === cur));
    document.querySelectorAll('#h5Dots i').forEach((d, j) => d.classList.toggle('is-on', j === cur));
    layDeck();
    const [c1, c2] = colorsOf(m);
    const im = $('h5Art');
    // Telefon (2026-11-26, qotish tuzatildi): orqa fon — kinoning rangidan oddiy gradient. Avval har almashishda 780px rasm yuklanib,
    // ustiga blur(26px) qo'yilardi — telefonda eng og'ir amal, aynan posterlar surilayotgan paytda. Endi rasm umuman yuklanmaydi.
    if (PHONE.matches) {
      im.classList.remove('is-in');
      $('h5Hero').style.background = `radial-gradient(130% 70% at 50% 18%, color-mix(in srgb, ${c1} 75%, transparent), color-mix(in srgb, ${c2 || c1} 35%, transparent) 55%, transparent 85%)`;
      return;
    }
    $('h5Hero').style.background = `radial-gradient(800px 500px at 10% 20%, ${c1}44, transparent 70%)`;
    const src = heroArt(m);
    im.classList.remove('is-in');
    if (!src) return;
    const pre = new Image();
    pre.onload = () => { if (picks[cur] !== m) return; im.src = src; im.alt = title(m); requestAnimationFrame(() => im.classList.add('is-in')); };
    pre.src = src;
    const nx = picks[(cur + 1) % picks.length];
    const nsrc = nx && !window.DZX_SLOW && heroArt(nx);       // sekin internetda keyingi rasm oldindan olinmaydi
    if (nsrc) new Image().src = nsrc;
  }
  function restart() {
    clearInterval(timer);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || window.DZX_SLOW) return;   // sekin internet — o'zi aylanmaydi
    timer = setInterval(() => { if (!document.hidden && window.scrollY < 600) show(cur + 1); }, DELAY);
  }
  function sliderHTML() {
    return picks.map((m, i) => { const img = tallOf(m, 'w185') || cardImg(m); const [c1, c2] = colorsOf(m);
      return `<button type="button" role="tab" data-i="${i}" aria-label="${esc(title(m))}" style="background:linear-gradient(160deg,${esc(c1)},${esc(c2)})">${img ? `<img src="${esc(img)}" alt="" loading="lazy" onerror="this.remove()">` : ''}</button>`; }).join('');
  }
  /* Telefonda poster dastasi (2026-11-26, foydalanuvchi so'rovi): o'rtada joriy kino posteri, ikki yonidan oldingi/keyingilari
     kichrayib chiqib turadi (yana chetrog'ida — ikkitasi xira). show() har safar joylashtiradi — surilganda orqadagisi o'rtaga chiqadi.
     O'rtadagisi bosilsa — film sahifasi, yondagisi — o'sha kino o'rtaga. Kompyuterda (.h5-deck) ko'rinmaydi (css/style.css). */
  function deckHTML() {
    const n = picks.length;
    // faqat ko'rinadigan 5 tasi (o'rtadagi ± 2) darhol yuklanadi, qolganlari — yaqinlashganda (layDeck), 2026-11-28
    const wc = document.documentElement.classList.contains('welcome-lock');   // welcome ochiq — rasmlar u yopilganda (js/welcome.js)
    const near = i => { if (wc) return false; const d = Math.abs(i - cur); return Math.min(d, n - d) <= 2; };
    return picks.map((m, i) => { const img = heroTall(m, 'w500') || cardImg(m); const [c1, c2] = colorsOf(m);
      return `<button type="button" class="h5-dk" data-dk="${i}" aria-label="${esc(title(m))}" style="background:linear-gradient(160deg,${esc(c1)},${esc(c2)})">${img ? `<img ${near(i) ? 'src' : 'data-src'}="${esc(img)}" alt="" decoding="async"${i === cur ? ' fetchpriority="high"' : ''} onerror="this.remove()">` : ''}</button>`; }).join('');
  }
  function layDeck() {
    const deck = $('h5Deck'), n = picks.length;
    if (!deck || !n) return;
    deck.querySelectorAll('[data-dk]').forEach(b => {
      let d = +b.dataset.dk - cur;
      if (d > n / 2) d -= n; else if (d < -n / 2) d += n;        // eng qisqa yo'l: chap yoki o'ng
      const a = Math.abs(d), s = Math.sign(d);
      // 2026-12-03 (foydalanuvchi so'rovi): butun ekran poster — kartalar yonma-yon, surilganda butun ekran bo'ylab siljiydi
      b.style.transform = `translateX(${(a <= 1 ? d : s * 2) * 100}%)`;
      b.style.opacity = a <= 1 ? 1 : 0;
      b.style.visibility = a <= 1 ? '' : 'hidden';
      b.style.zIndex = 10 - a;
      b.style.setProperty('--dim', 0);
      b.style.pointerEvents = a > 2 ? 'none' : '';
      b.tabIndex = a === 0 ? 0 : -1;
      b.classList.toggle('is-on', a === 0);
      const im = a <= 2 && b.querySelector('img[data-src]');
      if (im) { im.src = im.dataset.src; im.removeAttribute('data-src'); }
    });
  }
  function initHero() {
    if (!picks.length) { $('h5Hero').hidden = true; return; }
    // dasta joyi index.html'da oldindan bor (telefonda balandligi CSS'da) — keyin qo'shilib, matnni pastga sakratmasin (CLS), 2026-11-28
    let deck = $('h5Deck');
    if (!deck) { deck = document.createElement('div'); deck.className = 'h5-deck'; deck.id = 'h5Deck'; $('h5Hero').querySelector('.h5-hero-body').before(deck); }
    deck.innerHTML = deckHTML();
    if (!$('h5Dots') && picks.length > 1) { const dots = document.createElement('div'); dots.className = 'h5-dots'; dots.id = 'h5Dots'; dots.setAttribute('aria-hidden', 'true'); dots.innerHTML = picks.map(() => '<i></i>').join(''); $('h5Hero').querySelector('.h5-hero-body').appendChild(dots); dots.style.setProperty('--hd', DELAY + 'ms'); if (HBO) dots.addEventListener('click', e => { const j = [...dots.children].indexOf(e.target); if (j >= 0) { show(j); restart(); } }); if (HBO) dots.children[cur]?.classList.add('is-on'); }
    deck.addEventListener('click', e => {
      const b = e.target.closest('[data-dk]');
      if (!b) return;
      if (+b.dataset.dk === cur) { location.href = movieHref(picks[cur]); return; }
      show(+b.dataset.dk); restart();
    });
    $('h5Slider').innerHTML = sliderHTML();
    $('h5Slider').addEventListener('click', e => {
      const b = e.target.closest('button[data-i]');
      if (!b) return;
      if (+b.dataset.i === cur) { location.href = movieHref(picks[cur]); return; }
      show(+b.dataset.i); restart();
    });
    // telefonda barmoq bilan surish
    let x0 = null, y0 = 0;
    const hero = $('h5Hero');
    hero.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    hero.addEventListener('touchend', e => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
      x0 = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) { show(cur + (dx < 0 ? 1 : -1)); restart(); }
    }, { passive: true });
    PHONE.addEventListener('change', () => show(cur));
    show(0); restart();
  }

  /* ---------- qator manbalari (admin → «Sayt» → qatorlar) ---------- */
  const libRow = fr => MOVIES.filter(m => m.franchise === fr && m.poster);
  const ROW_SOURCES = {
    uzbek:     { all: 'catalog.html?watch=uz',             list: () => MOVIES.filter(m => m.franchise === 'uzbek').sort((a, b) => yr(b) - yr(a)) },
    tahlil:    { all: 'catalog.html?franchise=tahlil',     list: () => MOVIES.filter(m => m.franchise === 'tahlil').sort((a, b) => (b.addedAt || 0) - (a.addedAt || 0)) },
    konsert:   { all: 'catalog.html?franchise=konsert',    list: () => MOVIES.filter(m => m.franchise === 'konsert').sort((a, b) => yr(b) - yr(a)) },
    trending:  { all: 'catalog.html?sort=rating',          list: () => MOVIES.filter(m => rt(m) && hasTall(m)).sort((a, b) => rt(b) * (yr(b) >= 2014 ? 1.1 : 1) - rt(a) * (yr(a) >= 2014 ? 1.1 : 1)) },
    new:       { all: 'catalog.html?sort=new',             list: () => MOVIES.filter(m => m.addedAt && hasFilm(m) && !isExtraVideo(m)).sort((a, b) => b.addedAt - a.addedAt) },
    dorama:    { all: 'catalog.html?franchise=dorama',     list: () => libRow('dorama') },
    klassika:  { all: 'catalog.html?franchise=klassika',   list: () => MOVIES.filter(m => m.franchise === 'klassika' && m.type !== 'multfilm').sort((a, b) => (b.addedAt || 0) - (a.addedAt || 0) || yr(b) - yr(a)) },
    hollywood: { all: 'catalog.html?franchise=hollywood',  list: () => MOVIES.filter(m => m.franchise === 'hollywood').sort((a, b) => (b.addedAt || 0) - (a.addedAt || 0)) },
    anime:     { all: 'catalog.html?franchise=anime',      list: () => libRow('anime') },
    hind:      { all: 'catalog.html?franchise=hind',       list: () => libRow('hind') },
    marvel:    { all: 'marvel.html',                       list: () => MOVIES.filter(m => m.franchise === 'marvel').sort((a, b) => yr(a) - yr(b)) },
    dc:        { all: 'catalog.html?franchise=dc',         list: () => MOVIES.filter(m => m.franchise === 'dc').sort((a, b) => yr(a) - yr(b)) },
    top:       { all: null,                                list: () => MOVIES.filter(m => rt(m) && !isExtraVideo(m)).sort((a, b) => rt(b) - rt(a)) },
    popular:   { all: null,                                list: () => MOVIES.filter(m => rt(m) && !isExtraVideo(m)).sort((a, b) => rt(b) - rt(a)) },
    series:    { all: 'catalog.html?type=serial',          list: () => MOVIES.filter(m => m.type === 'serial' && watchStatus(m) !== 'none') },
    cartoons:  { all: 'catalog.html?type=multfilm',        list: () => MOVIES.filter(m => m.type === 'multfilm' && hasFilm(m)) },
    // «Ruscha kinolar»: haqiqiy to'liq metrajli filmlar (YouTube lavhalari va multfilmlar emas), faqat haqiqiy TMDB posterli (RuTube video kadrlari emas); reytingli va yangilari oldin.
    // Xuddi shu qoida tools/gen-home-data.js da ham (bosh sahifa ro'yxatiga tushishi uchun) — ikkalasini birga o'zgartiring.
    russian:   { all: 'catalog.html?lang=ru',               list: () => langFilms(MOVIES, 'ru').filter(m => m.type === 'film' && !/youtu/.test(m.video || '') && (m.duration || 0) >= 60 && /image\.tmdb\.org/.test(m.poster || m.vposter || ''))
      .sort((a, b) => rt(b) - rt(a) || yr(b) - yr(a)) },
    english:   { all: 'catalog.html?lang=en',               list: () => langFilms(MOVIES, 'en').sort((a, b) => (b.addedAt || 0) - (a.addedAt || 0) || yr(b) - yr(a)) },
    custom:    { all: null,                                list: row => (row.ids || []).map(id => MOVIES.find(m => m.id === id)).filter(Boolean) }
  };
  const DEFAULT_ROWS = ['popular', 'uzbek', 'klassika', 'konsert', 'trending', 'new', 'dorama', 'anime', 'hind', 'marvel', 'dc', 'top', 'series', 'cartoons'].map(source => ({ source, visible: true }));
  // tik posterli kinolar oldinda — maketdagi poster qatorlari chiroyli chiqsin (tartib ichida saqlanadi)
  const tallFirst = list => [...list.filter(hasTall), ...list.filter(m => !hasTall(m))];

  /* «Ko'rishni davom ettiring» — js/movie.js → dezomax_watch_history */
  const WATCH_HISTORY_KEY = 'dezomax_watch_history';
  function watchHistory() {
    try {
      const hidden = typeof HIDDEN_MOVIES !== 'undefined' ? HIDDEN_MOVIES : [];
      return JSON.parse(localStorage.getItem(WATCH_HISTORY_KEY) || '[]')
        .filter(x => x && x.id && x.dur > 0 && !x.done && !hidden.includes(x.id))
        .map(x => ({ x, m: MOVIES.find(m => m.id === x.id) || PART_MOVIES.get(x.id) }))
        .filter(o => o.m).slice(0, 12);
    } catch { return []; }
  }
  function continueHTML() {
    const list = watchHistory();
    if (!list.length) return '';
    return `<section class="h5-sec h5-wrap" id="h5Cw">${headHTML(L('Ko‘rishni davom ettiring', 'Продолжить просмотр'), 'favorites.html')}
      <div class="h5-row is-sm">${list.map(({ x, m }) => {
        const pct = Math.min(100, Math.max(2, x.t / x.dur * 100));
        const card = t10Poster(m, `<span class="h5-prog"><i style="width:${pct.toFixed(1)}%"></i></span>`).replace(`href="${movieHref(m)}"`, `href="${esc(x.path || `movie.html?id=${m.id}`)}"`);
        return `<div class="h5-cw">${card}<button class="h5-cw-x" type="button" data-cw-del="${m.id}" aria-label="${L('Olib tashlash', 'Убрать')}">×</button></div>`;
      }).join('')}</div></section>`;
  }

  /* TOP 10 — eng ko'p ko'rilganlar (to'lov serveri /top), kam bo'lsa — reyting bo'yicha */
  const TOP_TABS = [[1, 'top.day'], [7, 'top.week'], [30, 'top.month']];
  let topDays = 1;
  const topCache = new Map();
  async function topIds(days) {
    if (topCache.has(days)) return topCache.get(days);
    const api = typeof PAY_API !== 'undefined' && PAY_API ? String(PAY_API).replace(/\/+$/, '') : '';
    if (!api) return [];
    const r = await fetch(`${api}/top?days=${days}&limit=40`).catch(() => null);
    const j = r && r.ok ? await r.json().catch(() => null) : null;
    const ids = (j?.items || []).map(x => x.movie);
    topCache.set(days, ids);
    return ids;
  }
  // TOP 10: hamma karta bir xil tik o'lchamda. Faqat yotiq rasmi bori kesilmaydi — orqasida xira fon (2026-12-29)
  // rasmning haqiqiy shakli yuklangach aniqlanadi (h5Fit o'rniga): yotiq bo'lsa is-wide10
  const t10Poster = (m, extra = '') => posterHTML(m, extra)
    .replace(' onload="h5Fit(this)"', ' onload="this.naturalWidth>this.naturalHeight&&this.parentNode.classList.add(\'is-wide10\')"')
    .replace(/<a [^>]*>/, a => `${a}<img class="h5-t10bg" src="${esc(cardImg(m))}" alt="" loading="lazy" aria-hidden="true">`)
    .replace(/<\/a>\s*$/, `<b class="h5-t10name">${esc(String(title(m)).replace(/\s*\(.*$/, '').replace(/\s+(barcha\s+)?qismlar\b.*$/i, ''))}</b></a>`);   // yotiq rasm tagidagi nom
  const t10Cards = list => list.filter(cardImg).slice(0, 10).map((m, i) => `<div class="h5-item"><span class="h5-num" aria-hidden="true">${i + 1}</span>${t10Poster(m)}</div>`).join('');
  function top10HTML(t) {
    return `<section class="h5-sec h5-wrap h5-top" id="h5Top">${headHTML(t, null, '', `<div class="h5-tabs">${TOP_TABS.map(([d, k]) => `<button type="button" data-days="${d}" class="${d === topDays ? 'is-on' : ''}">${esc(window.t(k))}</button>`).join('')}</div>`)}
      <div class="h5-row" id="h5T10">${t10Cards(tallFirst(ROW_SOURCES.popular.list()))}</div></section>`;
  }
  async function loadTop10() {
    const row = $('h5T10');
    if (!row) return;
    const byId = new Map(MOVIES.map(m => [m.id, m]));
    const days = topDays;
    const top = await topIds(days);
    // yengil ro'yxatda yo'q kinolar o'tkazib yuboriladi — TOP 10 uchun 12 MB to'liq ro'yxat yuklanmaydi (telefon, sekin internet)
    const real = top.map(id => byId.get(id)).filter(m => m && !isExtraVideo(m));
    if (days !== topDays) return;
    const all = real.length < 10 ? (await topIds('all')).map(id => byId.get(id)).filter(m => m && !isExtraVideo(m)) : [];
    row.innerHTML = t10Cards([...new Set([...real, ...all, ...tallFirst(ROW_SOURCES.popular.list())])]);
    row.scrollLeft = 0;
  }

  /* Janr plitkalari — har janrda nechta kino bor, yonida ikkita poster */
  // 12 ta janr (foydalanuvchi so'rovi, 2026-11-22); har plitkada boshqa kinolarning posterlari (takrorlanmaydi)
  const GENRE_TILES = [['comedy', 38], ['action', 2], ['drama', 265], ['scifi', 190], ['animation', 320], ['history', 95], ['thriller', 225], ['crime', 18], ['fantasy', 290], ['adventure', 140], ['romance', 340], ['family', 165]];
  function genresHTML() {
    const watchable = MOVIES.filter(m => watchStatus(m) !== 'none' && !isExtraVideo(m));
    const usedPic = new Set();
    // bitta filmning ikki nusxasi (ikki «Titanik», ikki «Qasoskorlar») yonma-yon chiqmasin: rasm va nom bo'yicha ham tekshiriladi (2026-12-29)
    const picKeys = m => [String(tallOf(m, 'w342')).split('/').pop(), title(m).toLowerCase().replace(/\(.*?\)|\d+|[^\p{L}]+/gu, '').slice(0, 14)].filter(Boolean);
    const tiles = GENRE_TILES.map(([g, h]) => {
      const list = g === 'animation' ? watchable.filter(m => m.type === 'multfilm' || (m.genres || []).includes('animation')) : watchable.filter(m => (m.genres || []).includes(g));
      // 5 tagacha poster (2026-11-26): telefondagi kvadrat dastada yelpig'ich bo'lib chiqadi; kompyuterda 2 tasi ko'rinadi (style.css)
      const pics = [], own = new Set();
      const add = (m, pass) => { if (pics.length >= 5 || !hasTall(m) || !pass(m)) return; const k = picKeys(m); if (k.some(x => own.has(x))) return; k.forEach(x => own.add(x)); pics.push(m); };
      const best = list.filter(m => hasTall(m) && rt(m)).sort((a, b) => rt(b) - rt(a));
      best.forEach(m => add(m, x => !picKeys(x).some(k => usedPic.has(k))));
      // kam bo'lsa (Tarixiy, Jinoyat…) — reytingsiz yoki boshqa janrda chiqqan posterlar bilan to'ldiriladi: har janrda kamida 4–5 ta
      if (pics.length < 5) for (const pass of [x => !picKeys(x).some(k => usedPic.has(k)), () => true]) for (const m of list) add(m, pass);
      pics.slice(0, 3).forEach(m => picKeys(m).forEach(k => usedPic.add(k)));   // ko‘rinadigan uchtasi boshqa janrda qaytmaydi
      const href = g === 'animation' ? 'catalog.html?type=multfilm' : `catalog.html?genre=${g}`;
      return list.length < 3 ? '' : `<a class="h5-genre" href="${href}" style="--h:${h}"><b>${esc(g === 'animation' ? L('Multfilm', 'Мультфильмы') : genreName(g))}</b>
        <small>${fmtN(Math.max(list.length, (window.DZX_GENRE_N || {})[g] || 0))} ${L('ta kino', 'фильмов')}</small>
        <span class="h5-stack">${pics.map(m => `<img src="${esc(tallOf(m, 'w342'))}" alt="" loading="lazy" onerror="this.remove()">`).join('')}</span></a>`;
    }).join('');
    return tiles ? `<section class="h5-sec h5-wrap">${headHTML(L('Janr bo‘yicha', 'По жанрам'), 'catalog.html')}<div class="h5-genres">${tiles}</div></section>` : '';
  }

  /* Shorts paneli (js/data-shorts.js) — kanallar aralash */
  function shortsHTML() {
    const all = typeof SHORTS !== 'undefined' ? SHORTS.filter(s => s && s.id) : [];
    if (!all.length) return '';
    const groups = {};
    all.forEach(s => (groups[s.ch] = groups[s.ch] || []).push(s));
    const q = Object.values(groups).map(g => g.sort(() => Math.random() - .5).sort((a, b) => !!b.p - !!a.p));
    const list = [];
    for (let i = 0; list.length < 20 && q.some(g => g[i]); i++) q.forEach(g => { if (g[i] && list.length < 20) list.push(g[i]); });
    const usedP = new Set();
    return `<section class="h5-sec h5-wrap"><div class="h5-panel is-violet">
      ${headHTML('Shorts', 'shorts.html', `<span class="h5-tag" style="background:#7B5CFF">${L('YANGI', 'НОВОЕ')}</span>`).replace('class="h5-all"', 'class="h5-all" style="color:var(--violet)"')}
      <div class="h5-row">${list.map(s => {
        // bitta kino posteri bir necha shortsda (Qasoskorlar) — takrorlanmasin: ikkinchisidan boshlab videoning o'z kadri
        const own = `https://i.ytimg.com/vi/${s.id}/oardefault.jpg`;
        const img = s.p && !usedP.has(s.p) ? (usedP.add(s.p), s.p) : own;
        return `<a class="h5-short" href="shorts.html#${s.id}" aria-label="${esc(s.t)}">
        <span class="h5-short-v"><img src="${esc(img)}" alt="" loading="lazy" decoding="async" onerror="this.onerror=()=>this.closest('a').remove();this.src='https://i.ytimg.com/vi/${s.id}/hqdefault.jpg'">
        <span class="h5-play"><svg viewBox="0 0 16 16"><path d="M4 2.5v11l9-5.5z" fill="#fff"/></svg></span></span><span class="h5-short-t">${esc(s.t)}</span></a>`;
      }).join('')}</div></div></section>`;
  }

  /* Kino studiyalari paneli (2026-11-19, foydalanuvchi so'rovi): Shorts paneli uslubida, tablar — Marvel, DC, Disney, Pixar…;
     kinolar chiqqan yili bo'yicha (ro'yxat — tools/gen-home-data.js → window.DZX_STUDIOS) */
  // «Barchasi» faqat o'z sahifasi borlarida (Marvel); boshqalarida butun ro'yxat panelning o'zida — umumiy katalogga olib bormaydi
  const KS = [['marvel', 'Marvel', 'marvel.html'], ['dc', 'DC', ''], ['disney', 'Disney', ''], ['pixar', 'Pixar', ''],
    ['dreamworks', 'DreamWorks', ''], ['illumination', 'Illumination', ''], ['bluesky', 'Blue Sky', '']];
  let ksCur = 'marvel';
  const ksName = m => title(m).replace(/^[^\p{L}\d]+/u, '').replace(/\s*\((?:asilmedia|qisqa|\d{4}).*?\)/ig, '').replace(/\s+(multfilm|o['‘’]?zbek tilida|uzbek tilida).*$/i, '').replace(/["«»]/g, '').trim() || title(m);
  const ksList = k => { const byId = new Map(MOVIES.map(m => [m.id, m])); return ((window.DZX_STUDIOS || {})[k] || []).map(id => byId.get(id)).filter(m => m && cardImg(m)); };
  // TEST ?kp=1: studiya kartochkalari ham 16:9 — TMDB keng kadri (w780, telefonda w500); bo'lmasa haqiqiy poster, kesilmaydi (xira fon ustida)
  const ksCards = k => ksList(k).map(m => { const w = KP_ON && wideAny(m, PHONE.matches ? 'w500' : 'w780'), fill = KP_ON && !w;
    return `<a class="h5-ks-c${fill ? ' is-tfill' : ''}" href="${movieHref(m)}">${fill ? `<img class="h5-tbg" src="${esc(cardImg(m))}" alt="" aria-hidden="true" loading="lazy" decoding="async">` : ''}<img src="${esc(w || cardImg(m))}" alt="" loading="lazy" decoding="async" onerror="this.closest('a').remove()"><span class="h5-shade"></span><b class="h5-ks-y">${m.year}</b><span class="h5-sc">${esc(ksName(m))}</span></a>`; }).join('');
  function kinoStudioHTML() {
    const tabs = KS.filter(([k]) => ksList(k).length >= 3);
    if (!tabs.length) return '';
    if (!tabs.some(([k]) => k === ksCur)) ksCur = tabs[0][0];
    const all = (tabs.find(([k]) => k === ksCur) || tabs[0])[2];
    return `<section class="h5-sec h5-wrap"><div class="h5-panel is-violet h5-ks" id="h5Ks">
      ${headHTML(L('Kino studiyalar', 'Киностудии'), 'marvel.html').replace('class="h5-all"', `class="h5-all" id="h5KsAll" style="color:var(--violet)"${all ? '' : ' hidden'}`)}
      <div class="h5-ks-tabs" role="tablist">${tabs.map(([k, n]) => `<button type="button" role="tab" data-ks="${k}"${k === ksCur ? ' class="is-on" aria-selected="true"' : ''}>${n}</button>`).join('')}</div>
      <div class="h5-row" id="h5KsRow">${ksCards(ksCur)}</div></div></section>`;
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-ks]');
    if (!b) return;
    ksCur = b.dataset.ks;
    document.querySelectorAll('[data-ks]').forEach(x => { x.classList.toggle('is-on', x === b); x.toggleAttribute('aria-selected', x === b); });
    const row = $('h5KsRow');
    if (row) { row.innerHTML = ksCards(ksCur); row.scrollLeft = 0; }
    const a = $('h5KsAll'), k = KS.find(([x]) => x === ksCur);
    if (a && k) { a.hidden = !k[2]; if (k[2]) a.href = k[2]; }
  });

  /* «Kino tahlillari» — alohida panel (2026-12-07, foydalanuvchi so'rovi: «Kino tahlillarga alohida bo'lim, Kino studiyalarda — kinolari»).
     «Kino studiyalar» tagida turadi; tablar — kanallar (Hammasi, Mr. Moment Inc, FarZidGuy…), kartalar 16:9 (YouTube kadri) */
  let khCur = '';
  const khAll = () => MOVIES.filter(m => m.franchise === 'tahlil' && cardImg(m)).sort((a, b) => (b.addedAt || 0) - (a.addedAt || 0));
  const khSrc = m => (m.source && m.source.name) || '';
  const khCards = k => uniq(khAll().filter(m => !k || khSrc(m) === k)).slice(0, 24).map(m => posterHTML(m, '', true)).join('');
  function kinoTahlilHTML() {
    const list = khAll();
    if (list.length < 4) return '';
    const n = {};
    list.forEach(m => { const s = khSrc(m); if (s) n[s] = (n[s] || 0) + 1; });
    const chans = Object.keys(n).filter(s => n[s] >= 2).sort((a, b) => n[b] - n[a]);
    const tabs = [['', L('Hammasi', 'Все')], ...chans.map(s => [s, s])];
    return `<section class="h5-sec h5-wrap"><div class="h5-panel is-amber h5-kh" id="h5Kh">
      ${headHTML(L('Kino tahlillari', 'Кинообзоры'), 'catalog.html?franchise=tahlil').replace('class="h5-all"', 'class="h5-all" style="color:#FFB648"')}
      ${chans.length > 1 ? `<div class="h5-ks-tabs" role="tablist">${tabs.map(([k, t]) => `<button type="button" role="tab" data-kh="${esc(k)}"${k === khCur ? ' class="is-on" aria-selected="true"' : ''}>${esc(t)}</button>`).join('')}</div>` : ''}
      <div class="h5-row is-sm is-land" id="h5KhRow">${khCards(khCur)}</div></div></section>`;
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-kh]');
    if (!b) return;
    khCur = b.dataset.kh;
    document.querySelectorAll('[data-kh]').forEach(x => { x.classList.toggle('is-on', x === b); x.toggleAttribute('aria-selected', x === b); });
    const row = $('h5KhRow');
    if (row) { row.innerHTML = khCards(khCur); row.scrollLeft = 0; }
  });

  /* Jonli efir va sport paneli (js/channels.js → TV_CHANNELS) */
  const CAT = { general: ['Umumiy', 'Общий'], sports: ['Sport', 'Спорт'], music: ['Musiqa', 'Музыка'], kids: ['Bolalar', 'Детский'], movies: ['Kino', 'Кино'], news: ['Yangiliklar', 'Новости'] };
  function liveHTML() {
    if (typeof TV_CHANNELS === 'undefined') return '';
    const list = TV_CHANNELS.filter(c => c.country === 'uz' && c.logo).slice(0, 10);
    if (!list.length) return '';
    const sport = `<a class="h5-live" href="sport.html" style="--c1:#1f5a2c;--c2:#04140a"><span class="h5-lg"><svg viewBox="0 0 24 24" width="64" height="64" fill="none" stroke="#B8EC4A" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/></svg></span>
      <span class="h5-shade"></span><span class="h5-kind">${L('Natijalar', 'Результаты')}</span><span class="h5-tx"><small>DezoMax Sport</small><b>${L('Futbol, tennis, F1 — natija va yangiliklar', 'Футбол, теннис, F1 — результаты и новости')}</b></span></a>`;
    return `<section class="h5-sec h5-wrap"><div class="h5-panel is-blue">
      ${headHTML(L('Telekanallar va sport', 'Телеканалы и спорт'), 'tv.html', `<span class="h5-tag" style="background:var(--red)">${L('JONLI', 'ЭФИР')}</span>`).replace('class="h5-all"', 'class="h5-all" style="color:var(--blue)"')}
      <div class="h5-row">${list.map(c => `<a class="h5-live" href="tv.html?ch=${encodeURIComponent(c.id)}" style="--c1:${esc(c.colors[0])};--c2:${esc(c.colors[1])}">
        <span class="h5-lg${c.tile === 'dark' ? '' : ' is-tile'}"><img src="${esc(c.logo)}" alt="" loading="lazy" onerror="this.remove()"></span><span class="h5-shade"></span>
        <span class="h5-lv"><i></i>${L('JONLI', 'ЭФИР')}</span><span class="h5-kind">${esc((CAT[c.category] || CAT.general)[ru ? 1 : 0])}</span>
        <span class="h5-tx"><small>${L('Telekanal', 'Телеканал')}</small><b>${esc(c.name)}</b></span></a>`).join('')}${sport}</div></div></section>`;
  }

  /* «Siz uchun Qiziqarli» (js/fun-data.js → FUN_SECTIONS; sahifa — qiziqarli.html). Yengil: rasm yo'q, faqat rang va belgi. 2026-11-21 */
  function funHTML() {
    if (typeof FUN_SECTIONS === 'undefined') return '';
    return `<section class="h5-sec h5-wrap" id="qiziqarli">${headHTML(L('Siz uchun Qiziqarli', 'Интересное для вас'), 'qiziqarli.html')}<div class="h5-row h5-fun">${FUN_SECTIONS.map(s => `<a class="h5-fn h5-fn-${s.key}" href="qiziqarli.html#${s.key}" style="--c1:${s.c1};--c2:${s.c2}"><i class="h5-fn-im"><img src="images/fun/${s.key}.webp" alt="" loading="lazy" decoding="async"></i><b>${esc(ru ? s.ru : s.uz)}</b></a>`).join('')}</div></section>`;
  }

  /* Ilova banneri: poster devori + telefon va planshet */
  /* «Har qanday ekranda» bloki — foydalanuvchi namunasi (2026-11-19): yashil ramka, qurilmalar — tayyor rasmlar (images/devices/) */
  /* Android ilova reklamasi (2026-11-29): butun banner bosiladi → to'g'ridan-to'g'ri Google Play; ilovaning o'zida ko'rinmaydi */
  const PLAY_URL = 'https://play.google.com/store/apps/details?id=uz.dezomax.app';
  function playHTML() {
    if (typeof IS_APP !== 'undefined' && IS_APP) return '';
    return `<a class="h5-gplay" href="${PLAY_URL}" target="_blank" rel="noopener" aria-label="${L('DezoMax ilovasini Google Play’dan yuklab olish', 'Скачать приложение DezoMax в Google Play')}">
      <img class="h5-gplay-ic" src="${document.documentElement.classList.contains('hbo') ? 'images/yangi-logo/ilova-128.webp' : 'images/logo/app-icon-2026.png'}" width="96" height="96" alt="" loading="lazy" decoding="async">
      <span class="h5-gplay-copy">
        <span class="h5-gplay-eye">${L('Android uchun ilova', 'Приложение для Android')}</span>
        <strong>${L('DezoMax endi <em>telefoningizda</em>', 'DezoMax теперь <em>в телефоне</em>')}</strong>
        <span class="h5-gplay-txt">${L('Kinolarni yuklab olib internetsiz ko‘ring, yangi kinolar haqida birinchi bo‘lib xabar oling', 'Скачивайте фильмы и смотрите без интернета, узнавайте о новинках первыми')}</span>
      </span>
      <span class="h5-gplay-btn"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#00D7FE" d="M3.6 2.3 13.8 12 3.6 21.7c-.4-.2-.6-.6-.6-1.1V3.4c0-.5.2-.9.6-1.1z"/><path fill="#FFCE00" d="m17.2 8.6-3.4 3.4 3.4 3.4 3.9-2.2c1.1-.6 1.1-1.8 0-2.4z"/><path fill="#00F076" d="M3.6 2.3c.3-.2.8-.2 1.3.1l12.3 6.2-3.4 3.4z"/><path fill="#FF3A44" d="m13.8 12 3.4 3.4-12.3 6.2c-.5.3-1 .3-1.3.1z"/></svg><span><small>${L('Yuklab olish', 'Скачать в')}</small>Google Play</span></span>
    </a>`;
  }

  /* Telegram bot banneri (2026-12-04): bot kino qidiradi, saytni Mini App sifatida ochadi */
  const TG_BOT_URL = 'https://t.me/dezomaxuserbot';
  function tgBotHTML() {
    return `<a class="h5-gplay is-tgbot" href="${TG_BOT_URL}" target="_blank" rel="noopener" aria-label="${L('DezoMax Telegram botini ochish', 'Открыть Telegram-бот DezoMax')}">
      <span class="h5-gplay-ic h5-tg-ic"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M21.9 4.3 18.6 19.9c-.2 1.1-.9 1.4-1.8.9l-5-3.7-2.4 2.3c-.3.3-.5.5-1 .5l.4-5.1 9.3-8.4c.4-.4-.1-.6-.6-.2L6 13.4l-4.9-1.5c-1.1-.3-1.1-1.1.2-1.6L20.5 2.9c.9-.3 1.7.2 1.4 1.4z"/></svg></span>
      <span class="h5-gplay-copy">
        <span class="h5-gplay-eye">@dezomaxuserbot</span>
        <strong>${L('Kinolarni <em>Telegram’da</em> qidiring', 'Ищите фильмы <em>в Telegram</em>')}</strong>
        <span class="h5-gplay-txt">${L('Kino nomini yozing — bot darhol topib beradi. DezoMax Telegram ichida ham ochiladi', 'Напишите название — бот сразу найдёт фильм. DezoMax открывается прямо в Telegram')}</span>
      </span>
      <span class="h5-gplay-btn h5-tg-btn"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M21.9 4.3 18.6 19.9c-.2 1.1-.9 1.4-1.8.9l-5-3.7-2.4 2.3c-.3.3-.5.5-1 .5l.4-5.1 9.3-8.4c.4-.4-.1-.6-.6-.2L6 13.4l-4.9-1.5c-1.1-.3-1.1-1.1.2-1.6L20.5 2.9c.9-.3 1.7.2 1.4 1.4z"/></svg><span><small>Telegram</small>${L('Botni ochish', 'Открыть бота')}</span></span>
    </a>`;
  }

  /* Ilova va Telegram banneri — bitta qatorda yonma-yon (2026-12-16); ilovada faqat Telegram, tor ekranda ustma-ust */
  function bannersHTML() {
    return `<section class="h5-sec h5-wrap"><div class="h5-gp-row">${playHTML()}${tgBotHTML()}</div></section>`;
  }

  function appHTML() {
    const dev = (k, w, h) => `<img class="h5-ae-${k}" src="images/devices/${k}.webp" width="${w}" height="${h}" alt="" loading="lazy" decoding="async">`;
    return `<section class="h5-sec h5-wrap"><div class="h5-ae">
      <div class="h5-ae-copy">
        <div class="h5-ae-eye">${L('Har qanday ekranda', 'На любом экране')}</div>
        <h2>${L('Bitta sayt - <em>barcha ekranlarda</em>', 'Один сайт - <em>на всех экранах</em>')}</h2>
        <p>${L('Telefon, planshet, kompyuter yoki televizor: DezoMax har bir ekranga o‘zi moslashadi. Android uchun ilovasi ham mavjud', 'Телефон, планшет, компьютер или телевизор: DezoMax сам подстраивается под любой экран. Есть и приложение для Android')}</p>
      </div>
      <div class="h5-ae-btns">
        <a class="h5-ae-go" href="catalog.html"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2.5v11l9-5.5z"/></svg>${L('Hozir ko‘rish', 'Смотреть')}</a>
        <a class="h5-ae-tg" href="https://t.me/dezomaxuz" target="_blank" rel="noopener">${L('Yangiliklar', 'Новости')}<b>${L('Telegramda', 'в Telegram')}</b></a>
      </div>
      <div class="h5-ae-devs" aria-hidden="true">${dev('laptop', 960, 571)}${dev('tv', 1000, 930)}${dev('tablet', 820, 593)}${dev('phone', 520, 618)}</div>
    </div></section>`;
  }

  /* Kinostudiyalar (js/common.js → STUDIOS) */
  const studioReady = s => !!s.href || MOVIES.some(m => m.franchise === s.key && m.ch);
  // Kinostudiyalar qatori (2026-11-19 yangi dizayn): faqat ishlaydigan kartalar — rasmiy sahifasi bor (Marvel) yoki
  // «Kino studiyalar» panelida ro'yxati bor studiyalar (bosilganda panelning o'sha tabi ochiladi); «Tez orada» kartalari ko'rsatilmaydi
  // doira fonlari — studiyaning o'z rangida gradient (foydalanuvchi tanlovi: Figma «C Doiralar», 2026-11-19)
  const ST_GRAD = { marvel: ['#D40317', '#D40317'], dc: ['#1E3A66', '#05080F'], pixar: ['#5E7189', '#141B24'], disney: ['#3F63E8', '#1A1257'],
    dreamworks: ['#F5B942', '#7A3F0A'], warner: ['#2F6FD0', '#0C2550'], universal: ['#2E7BD6', '#071A36'], sony: ['#5A5A5A', '#121212'], lucasfilm: ['#444', '#000'], paramount: ['#2A6FDB', '#0A1F55'] };
  function studiosHTML(t) {
    const inPanel = k => KS.some(([x]) => x === k) && ksList(k).length >= 3;
    const list = STUDIOS.filter(s => studioReady(s) || inPanel(s.key));
    if (list.length < 2) return '';
    return `<section class="h5-sec h5-wrap">${headHTML(t)}<div class="h5-row h5-sc-row">${list.map(s => {
      const href = studioReady(s) ? studioHref(s) : '#h5Ks';
      const go = studioReady(s) ? '' : ` data-ks-go="${s.key}"`;
      const n = inPanel(s.key) ? ksList(s.key).length : 0;
      const [g1, g2] = ST_GRAD[s.key] || ['#3a3f3c', '#111'];
      return `<a class="h5-sc" href="${href}"${go} aria-label="${esc(s.name)}"><span class="h5-sc-ring" style="--g1:${g1};--g2:${g2}"><span class="h5-sc-in is-${s.key}">${s.logo}</span></span>
        <b>${esc(s.name)}</b>${n ? `<small>${n} ${L('ta kino', 'фильмов')}</small>` : ''}</a>`;
    }).join('')}</div></section>`;
  }
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-ks-go]');
    if (!a) return;
    const tab = document.querySelector(`[data-ks="${a.dataset.ksGo}"]`);
    if (!tab) return;
    e.preventDefault();
    tab.click();
    document.getElementById('h5Ks')?.scrollIntoView({ block: 'center' });
  });

  const ctaHTML = () => `<section class="h5-sec h5-wrap"><div class="h5-cta"><div><h2>${L('Tijorat takliflari', 'Коммерческие предложения')}</h2>
    <p>${L('Reklama, hamkorlik va boshqa tijorat takliflari bo‘yicha biz bilan bog‘laning — sayt va DezoMax ilovasi.', 'Реклама, сотрудничество и другие коммерческие предложения — свяжитесь с нами: сайт и приложение DezoMax.')}</p></div>
    <a class="h5-btn" href="https://t.me/dezomaxuz" target="_blank" rel="noopener">${L('Bog‘lanish', 'Связаться')} ↗</a></div></section>`;

  /* ================= Reklama-uslubidagi bloklar (foydalanuvchi namunalari, 2026-11-18) =================
     Hammasi yengil: harakat faqat CSS transform, ekrandan chiqsa to'xtaydi (initAnims), rasmlar kichik o'lchamda va lazy */
  // sonlar data-home.js dagi DZX_TYPE_N dan (har chaqirilganda o'qiladi); topilmasa — '' va matn sonsiz chiqadi («0 ta kino» emas)
  const nOf = (k, f) => { const n = Math.max((window.DZX_TYPE_N || {})[k] || 0, f()); return n > 0 ? fmtN(n) : ''; };
  const withN = (n, uz, ru, uz0, ru0) => (n ? L(`${n} ${uz}`, `${n} ${ru}`) : L(uz0, ru0));
  const ICO = {
    film: '<path d="M4 4h16v16H4zM8 4v16M16 4v16M4 9h4M4 15h4M16 9h4M16 15h4"/>',
    tv: '<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 21h8M12 17v4"/>',
    toon: '<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0M9 9.5h.01M15 9.5h.01"/>',
    shorts: '<rect x="6" y="2.5" width="12" height="19" rx="3"/><path d="m10.5 9.5 4 2.5-4 2.5z"/>',
    live: '<circle cx="12" cy="12" r="2"/><path d="M16.2 7.8a6 6 0 0 1 0 8.4M7.8 16.2a6 6 0 0 1 0-8.4M19 5a10 10 0 0 1 0 14M5 19A10 10 0 0 1 5 5"/>',
    cup: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>',
    speed: '<path d="M12 13l4-4"/><path d="M3.5 18a9 9 0 1 1 17 0"/>',
    resume: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 8v4l3 2"/>',
    next: '<path d="m5 4 10 8-10 8z"/><path d="M19 5v14"/>',
    spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>',
    inf: '<path d="M7 9a3 3 0 1 0 0 6c2.5 0 7.5-6 10-6a3 3 0 1 1 0 6c-2.5 0-7.5-6-10-6"/>',
    ext: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>'
  };
  const ic = (k, cls = '') => `<svg class="h5-ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICO[k]}</svg>`;
  const backOf = (m, s = 'w780') => wideOf(m, s) || tallOf(m, 'w342');
  const pool = (pred, n) => tallFirst(ROW_SOURCES.popular.list()).filter(m => pred(m)).slice(0, n);
  const pickOne = (list, used) => { const m = list.find(x => !used.has(x.id)); if (m) used.add(m.id); return m; };

  /* 1) To'q banner + yelpig'ich kartalar (namuna 1) */
  /* «Cheksiz tomosha» posterlari aylanadi (2026-11-19): har 2.6 soniyada bir pog'ona, faqat ko'rinib turganda; yengil — faqat transform */
  let fanTimer = 0;
  function fanSpin(box) {
    clearInterval(fanTimer);
    const deck = box.querySelector('.h5-fan-cards');
    if (!deck || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const cards = [...deck.children], n = cards.length;
    const place = c => { const o = +c.style.getPropertyValue('--k') - (n - 1) / 2; c.style.zIndex = String(10 - Math.round(Math.abs(o) * 2)); };
    cards.forEach(place);
    let seen = false;
    new IntersectionObserver(es => { seen = es[0].isIntersecting; }).observe(deck);
    fanTimer = setInterval(() => {
      if (!seen || document.hidden || deck.matches(':hover')) return;
      cards.forEach(c => {
        const k = (+c.style.getPropertyValue('--k') + 1) % n;
        if (k === 0) { c.style.transition = 'none'; c.style.setProperty('--k', k); place(c); void c.offsetWidth; c.style.transition = ''; }
        else { c.style.setProperty('--k', k); place(c); }
      });
    }, 1500);
  }
  function fanHTML() {
    const used = new Set();
    const cards = [
      [L('Multfilmlar', 'Мультфильмы'), 'toon', 'catalog.html?type=multfilm', m => m.type === 'multfilm' || (m.genres || []).includes('animation')],
      [L('Kinolar', 'Фильмы'), 'film', 'catalog.html?type=film', m => m.type === 'film'],
      [L('Seriallar', 'Сериалы'), 'tv', 'catalog.html?type=serial', m => m.type === 'serial'],
      ['Shorts', 'shorts', 'shorts.html', m => m.franchise === 'marvel'],
      [L('Jonli efir', 'Прямой эфир'), 'live', 'live.html', m => m.type === 'film' && rt(m) > 7.5],
      [L('Sport', 'Спорт'), 'cup', 'sport.html', m => (m.genres || []).includes('action')]
    ].map(([n, i, h, f]) => [n, i, h, pickOne(pool(f, 40), used)]).filter(x => x[3]);
    if (cards.length < 4) return '';
    return `<section class="h5-sec h5-wrap"><div class="h5-fan">
      <div class="h5-fan-copy">
        <h2><b>${L('Cheksiz tomosha', 'Смотрите без ограничений')}</b> <a href="catalog.html?type=film">${L('kinolar', 'фильмы')}</a>, <a href="catalog.html?type=serial">${L('seriallar', 'сериалы')}</a>, <a href="catalog.html?type=multfilm">${L('multfilmlar', 'мультфильмы')}</a> ${L('va', 'и')} <em class="h5-fan-more">${L('yana ko‘p.', 'многое другое.')}</em></h2>
        <p>${L('O‘zbek tilidagi eng katta onlayn kino katalogi — bepul, ro‘yxatdan o‘tmasdan.', 'Крупнейший онлайн-каталог кино на узбекском — бесплатно и без регистрации.')}</p>
        <a class="h5-sq" href="catalog.html">${L('Boshlash', 'Начать')} ${ic('ext')}</a>
      </div>
      <div class="h5-fan-cards">${cards.map(([n, i, h, m], k) => `<a class="h5-fan-c" href="${h}" style="--k:${k};--n:${cards.length}">
        <img src="${esc(tallOf(m, 'w342') || backOf(m, 'w500'))}" alt="" loading="lazy" onerror="this.remove()"><span>${ic(i)}${esc(n)}</span></a>`).join('')}</div>
    </div></section>`;
  }

  /* 2) Och fonli «hammasi bir joyda» bloki (namuna 2) */
  function aioHTML() {
    const used = new Set();
    const T = [
      ['Kinolar', 'Фильмы', 'catalog.html?type=film', m => m.type === 'film', 'is-g'], ['Seriallar', 'Сериалы', 'catalog.html?type=serial', m => m.type === 'serial', 'is-g'],
      ['O‘zbek kinolari', 'Узбекское кино', 'catalog.html?watch=uz', m => m.franchise === 'uzbek', ''], ['Marvel', 'Marvel', 'marvel.html', m => m.franchise === 'marvel', ''],
      ['Multfilmlar', 'Мультфильмы', 'catalog.html?type=multfilm', m => m.type === 'multfilm', 'is-g'], ['Anime', 'Аниме', 'catalog.html?franchise=anime', m => m.franchise === 'anime', 'is-g'],
      ['Konsertlar', 'Концерты', 'catalog.html?franchise=konsert', m => m.franchise === 'konsert', ''], ['Dorama', 'Дорамы', 'catalog.html?franchise=dorama', m => m.franchise === 'dorama', ''],
      ['Hind kinolari', 'Индийское кино', 'catalog.html?franchise=hind', m => m.franchise === 'hind', 'is-g'], ['Klassika', 'Классика', 'catalog.html?franchise=klassika', m => m.franchise === 'klassika', ''],
      ['DC', 'DC', 'catalog.html?franchise=dc', m => m.franchise === 'dc', ''], ['Va yana…', 'И ещё…', 'catalog.html', m => rt(m) > 8, '']
    ].map(([u, r, h, f, c]) => { const all = MOVIES.filter(f).filter(m => backOf(m, 'w342')); const m = pickOne(tallFirst(all.sort((a, b) => rt(b) - rt(a))), used); return m && [ru ? r : u, h, m, c]; }).filter(Boolean);
    if (T.length < 8) return '';
    const cols = [0, 1, 2, 3].map(c => T.filter((_, i) => i % 4 === c));
    return `<section class="h5-sec"><div class="h5-aio"><div class="h5-aio-in h5-wrap">
      <div class="h5-aio-copy">
        <div class="h5-aio-logo"><span>Dezo</span><b>Max</b></div>
        <h2>${L('Sizning <em>hammasi bir joyda</em> kinoteatringiz', 'Ваш кинотеатр <em>всё в одном</em>')}</h2>
        <ul><li>${ic('spark')}${L('O‘zbek tilida kinolar, seriallar va multfilmlar', 'Фильмы, сериалы и мультфильмы на узбекском')}</li>
          <li>${ic('inf')}${L('Cheksiz va bepul — rasmiy kanallardan', 'Без ограничений и бесплатно — с официальных каналов')}</li></ul>
        <p>${L('Telekanallar, sport va Shorts ham shu yerda.', 'Телеканалы, спорт и Shorts — тоже здесь.')}</p>
        <a class="h5-sq" href="catalog.html">${L('Boshlash', 'Начать')} ${ic('ext')}</a>
      </div>
      <div class="h5-aio-grid">${cols.map((col, c) => `<div class="h5-aio-col" style="--o:${[0, 18, -12, 10][c]}px">${col.map(([n, h, m, cl]) => { const tall = tallOf(m, 'w342');   // rasm shakliga mos karta: tik poster — tik karta, albom kadr — albom karta (kesilmaydi)
        return `<a class="h5-aio-t ${cl}${tall ? '' : ' is-land'}" href="${h}">
        <span>${esc(n)}</span><img src="${esc(tall || backOf(m, 'w342'))}" alt="" loading="lazy" onerror="this.remove()"></a>`; }).join('')}</div>`).join('')}</div>
    </div></div></section>`;
  }

  /* 3) Pleyerning yangi funksiyalari — mini ko'rsatma (namuna 3): uchta belgi navbat bilan yonadi */
  const TOUR = [
    ['speed', L('Tezlik va sifat', 'Скорость и качество'), L('0.5× dan 2× gacha tezlik, 360p dan 1080p gacha sifat — bitta menyuda.', 'Скорость от 0.5× до 2× и качество от 360p до 1080p — в одном меню.')],
    ['resume', L('To‘xtagan joydan', 'С места остановки'), L('Kinoni yopsangiz ham, keyingi safar aynan o‘sha daqiqadan davom etadi.', 'Закрыли фильм — в следующий раз он продолжится с той же минуты.')],
    ['next', L('Keyingi qism', 'Следующая серия'), L('Serialda keyingi qism bir bosishda, qismlar mavsumlar bo‘yicha pleyer ostida.', 'Следующая серия в одно касание, серии по сезонам — под плеером.')]
  ];
  function tourHTML() {
    const m = pool(m => okBig(m.hposter) || (okBig(m.cover) && /tmdb/.test(m.cover)), 12)[3];
    const img = m && wideOf(m, 'w1280');
    if (!img) return '';
    return `<section class="h5-sec h5-wrap">${headHTML(L('Yangi pleyer', 'Новый плеер'), null, `<span class="h5-tag" style="background:#2FA84A">${L('YANGI', 'НОВОЕ')}</span>`)}
      <div class="h5-tour" id="h5Tour" data-anim>
        <img class="h5-tour-bg" src="${esc(wideOf(m, 'w780'))}" srcset="${esc(wideOf(m, 'w780'))} 780w, ${esc(img)} 1280w" sizes="(max-width: 900px) 100vw, 1100px" alt="" loading="lazy" decoding="async">
        <div class="h5-tour-bar" role="tablist">${TOUR.map(([k, t], i) => `<button type="button" role="tab" data-t="${i}" aria-label="${esc(t)}"${i ? '' : ' class="is-on"'}>${ic(k)}</button>`).join('')}</div>
        <div class="h5-tour-demo" aria-hidden="true">
          <div class="h5-td is-on" data-d="0"><b>${L('Tezlik', 'Скорость')}</b><span>0.5×</span><span>1×</span><span class="is-on">1.5×</span><span>2×</span><b>${L('Sifat', 'Качество')}</b><span>720p</span><span class="is-on">1080p</span></div>
          <div class="h5-td" data-d="1">${ic('resume')}<span>${L('Davom ettirish:', 'Продолжить с')} <b>42:15</b></span><i></i></div>
          <div class="h5-td" data-d="2"><small>${L('Keyingi qism', 'Следующая серия')}</small><b>${esc(title(m))} · 2</b><i></i></div>
        </div>
        <div class="h5-tour-cap">${TOUR.map(([, t, d], i) => `<div class="h5-tc${i ? '' : ' is-on'}" data-c="${i}"><b>${esc(t)}</b><p>${esc(d)}</p></div>`).join('')}</div>
      </div></section>`;
  }
  function initTour() {
    const box = $('h5Tour');
    if (!box) return;
    let i = 0, tm = null;
    const set = n => { i = n; box.querySelectorAll('[data-t],[data-d],[data-c]').forEach(el => el.classList.toggle('is-on', +(el.dataset.t ?? el.dataset.d ?? el.dataset.c) === n)); };
    const run = on => { clearInterval(tm); if (on && !matchMedia('(prefers-reduced-motion: reduce)').matches) tm = setInterval(() => set((i + 1) % TOUR.length), 3800); };
    box.addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b) { set(+b.dataset.t); run(true); } });
    box._anim = run;
  }

  /* 4) Bento: katta karta + Kinolar / Seriallar / Multfilmlar + O'zbek kinolari (namuna 4) */
  function bentoHTML() {
    const used = new Set();
    // kichik kartalar — matnsiz keng kadr (TMDB backdrop «cover»): «hposter»da kino nomi yozilgan, karta matni bilan ustma-ust tushardi
    const isTm = u => /image\.tmdb\.org/.test(u || '');
    const usedU = new Set(), srcOf = m => (isTm(m.cover) ? m.cover : m.hposter);   // bir xil rasm ikki kartada chiqmasin
    const wideBg = f => { const m = pickOne(MOVIES.filter(m => f(m) && ((isTm(m.cover) && okBig(m.cover)) || (isTm(m.hposter) && okBig(m.hposter))) && !usedU.has(srcOf(m))).sort((a, b) => (isTm(b.cover) - isTm(a.cover)) || rt(b) - rt(a)), used);
      if (m) usedU.add(srcOf(m)); return m ? tmSize(srcOf(m), 'w780') : ''; };
    // katta tik karta — tik poster (kompyuterda); telefonda karta keng bo'ladi — keng kadr
    const tallM = pickOne(MOVIES.filter(m => (m.genres || []).includes('scifi') && isTm(m.vposter || m.poster) && tallOf(m)).sort((a, b) => rt(b) - rt(a)), used);
    const bigT = tallM ? tallOf(tallM, 'w500') : '';
    const bigW = wideBg(m => (m.genres || []).includes('scifi'));
    const nF = nOf('film', () => 0), nS = nOf('serial', () => 0), nU = nOf('uzbek', () => 0);
    const C = [
      [L('Kinolar', 'Фильмы'), withN(nF, 'ta kino: jangari, drama, komediya, fantastika — har kuni yangilari.', 'фильмов: боевики, драмы, комедии, фантастика — новые каждый день.', 'Jangari, drama, komediya, fantastika — har kuni yangilari.', 'Боевики, драмы, комедии, фантастика — новые каждый день.'), L('Kinolarni ko‘rish', 'Смотреть фильмы'), 'catalog.html?type=film', wideBg(m => m.type === 'film')],
      [L('Seriallar', 'Сериалы'), withN(nS, 'ta serial — qism-baqism, to‘xtagan joydan davom eting.', 'сериалов — серия за серией, с места остановки.', 'Qism-baqism, to‘xtagan joydan davom eting.', 'Серия за серией, с места остановки.'), L('Seriallarni ko‘rish', 'Смотреть сериалы'), 'catalog.html?type=serial', wideBg(m => m.type === 'serial')],
      [L('Multfilmlar', 'Мультфильмы'), L('Butun oila uchun: klassik va yangi multfilmlar, bolalar rejimi bilan.', 'Для всей семьи: классика и новинки, с детским режимом.'), L('Multfilmlarni ko‘rish', 'Смотреть мультфильмы'), 'catalog.html?type=multfilm', wideBg(m => m.type === 'multfilm' || (m.genres || []).includes('animation'))]
    ];
    const wide = wideBg(m => (m.genres || []).includes('history') || (m.genres || []).includes('adventure'));
    return `<section class="h5-sec h5-wrap"><div class="h5-bento">
      <a class="h5-bc is-big" href="catalog.html" style="--bg:url('${esc(bigW || bigT)}');--bgt:url('${esc(bigT || bigW)}')"><h3>${L('Har kayfiyatga — kino, serial va multfilm', 'На любое настроение — фильмы, сериалы и мультфильмы')}</h3></a>
      ${C.map(([t, d, b, h, im]) => `<a class="h5-bc" href="${h}" style="--bg:url('${esc(im)}')"><h3>${esc(t)}</h3><p>${esc(d)}</p><span class="h5-pill">${esc(b)}</span></a>`).join('')}
      <a class="h5-bc is-wide" href="catalog.html?watch=uz" style="--bg:url('${esc(wide)}')"><h3>${L('O‘zbek kinolari va seriallari', 'Узбекские фильмы и сериалы')}</h3>
        <p>${withN(nU, 'ta milliy kino va serial — o‘zbek tilida, rasmiy kanallardan.', 'национальных фильмов и сериалов — на узбекском, с официальных каналов.', 'Milliy kino va seriallar — o‘zbek tilida, rasmiy kanallardan.', 'Национальные фильмы и сериалы — на узбекском, с официальных каналов.')}</p><span class="h5-pill">${L('O‘zbek kinolari', 'Узбекское кино')}</span></a>
    </div></section>`;
  }

  /* 5) Aylanib turadigan kadrlar mozaikasi (namuna 5): ustunlar — bitta baland yoki ikkita ustma-ust */
  function marqueeHTML() {
    const list = uniq(MOVIES.filter(m => rt(m) >= 6.8 && /tmdb/.test(m.hposter || m.cover || '') && okBig(m.hposter || m.cover)).sort((a, b) => rt(b) - rt(a))).slice(0, 22);
    if (list.length < 10) return '';
    const im = m => `<a href="${movieHref(m)}" tabindex="-1" aria-label="${esc(title(m))}"><img src="${esc(wideOf(m, 'w500'))}" alt="" loading="lazy" onerror="this.remove()"><span>${esc(title(m))}</span></a>`;
    const cols = [];
    for (let i = 0, k = 0; i < list.length; k++) {
      if (k % 3 === 1) cols.push(`<div class="h5-mq-c is-tall">${im(list[i++])}</div>`);
      else if (list[i + 1]) { cols.push(`<div class="h5-mq-c${k % 3 === 2 ? ' is-w' : ''}">${im(list[i])}${im(list[i + 1])}</div>`); i += 2; } else break;
    }
    return `<section class="h5-sec"><div class="h5-wrap">${headHTML(L('Eng yaxshi kadrlar', 'Лучшие кадры'), 'catalog.html')}</div>
      <div class="h5-mq" data-anim><div class="h5-mq-t">${cols.join('')}${cols.join('')}</div></div></section>`;
  }

  /* 6) Oq kartalar: ustida nomi; sichqoncha borsa — treyler yoki kinodan sahna (ovozsiz, boshqaruvlarsiz) (namuna 6–7) */
  const ytId = u => (String(u || '').match(/(?:[?&]v=|youtu\.be\/|embed\/)([\w-]{11})/) || [])[1];
  function hoverHTML() {
    const list = uniq(MOVIES.filter(m => (ytId(m.trailer) || ytId(m.video)) && rt(m) >= 6.5 && !isExtraVideo(m)).sort((a, b) => rt(b) - rt(a))).slice(0, 14);
    if (list.length < 6) return '';
    return `<section class="h5-sec h5-wrap">${headHTML(L('Treylerlar', 'Трейлеры'), 'catalog.html?watch=trailer')}
      <div class="h5-row h5-hv-row">${list.map(m => { const tr = ytId(m.trailer), id = tr || ytId(m.video);
        return `<a class="h5-hv" href="${movieHref(m)}" data-yt="${id}" data-st="${tr ? 0 : 300}" style="--thumb:url('https://i.ytimg.com/vi/${id}/hqdefault.jpg')"><span class="h5-hv-t">${ic(m.type === 'serial' ? 'tv' : m.type === 'multfilm' ? 'toon' : 'film')}${esc(title(m))}</span><small>${esc(subOf(m))}</small></a>`; }).join('')}</div></section>`;
  }
  function initHover() {
    // faqat treylerning tayyor kadrlari almashinadi — YouTube pleyeri fonda ishlatilmaydi (2026-12-14, API qoidalari)
    const stop = c => { clearTimeout(c._vt); c.classList.remove('is-play', 'is-hov'); c.querySelector('iframe')?.remove(); c.querySelector('.h5-hv-sl')?.remove(); };
    const play = c => {
      document.querySelectorAll('.h5-hv.is-hov').forEach(x => { if (x !== c) stop(x); });
      if (c.classList.contains('is-hov')) return;
      const id = c.dataset.yt;
      c.style.setProperty('--thumb', `url('https://i.ytimg.com/vi/${id}/hqdefault.jpg')`);
      c.classList.add('is-hov');
      c.insertAdjacentHTML('afterbegin', `<span class="h5-hv-sl" aria-hidden="true">${[1, 2, 3].map(n => `<img src="https://i.ytimg.com/vi/${id}/hq${n}.jpg" alt="" decoding="async" onerror="this.remove()">`).join('')}</span>`);
    };
    if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
      let tm = null;
      document.addEventListener('mouseover', e => {
        const c = e.target.closest('.h5-hv');
        if (!c || c.classList.contains('is-hov')) return;
        clearTimeout(tm);
        tm = setTimeout(() => { if (c.matches(':hover')) play(c); }, 180);
      });
      document.addEventListener('mouseout', e => {
        const c = e.target.closest('.h5-hv');
        if (!c || c.contains(e.relatedTarget)) return;
        clearTimeout(tm);
        stop(c);
      });
      return;
    }
    /* Telefon/planshet (sichqoncha yo'q): qator ekranda bo'lsa — o'rtadagi karta o'zi ovozsiz o'ynaydi; suring — keyingisi.
       Bir vaqtda faqat bitta pleyer; qator ekrandan chiqsa yoki trafik tejash yoqilgan bo'lsa — o'ynamaydi. */
    if (navigator.connection && navigator.connection.saveData) return;
    const bind = () => document.querySelectorAll('.h5-hv-row:not([data-hvb])').forEach(row => {
      row.dataset.hvb = 1;
      let on = false, tm = null;
      const pick = () => {
        if (!on) return;
        const mid = row.getBoundingClientRect().left + row.clientWidth / 2;
        let best = null, bd = 1e9;
        row.querySelectorAll('.h5-hv').forEach(c => { const r = c.getBoundingClientRect(); const d = Math.abs(r.left + r.width / 2 - mid); if (d < bd) { bd = d; best = c; } });
        if (best) play(best);
      };
      new IntersectionObserver(([en]) => {
        on = en.isIntersecting && en.intersectionRatio >= 0.6;
        clearTimeout(tm);
        if (on) tm = setTimeout(pick, 500); else row.querySelectorAll('.h5-hv.is-hov').forEach(stop);
      }, { threshold: [0, 0.6] }).observe(row);
      row.addEventListener('scroll', () => { clearTimeout(tm); tm = setTimeout(pick, 250); }, { passive: true });
    });
    bind();
    // qatorlar qayta chizilsa (to'liq ro'yxat yuklangach) — yangi qator ham kuzatiladi
    const rows = $('h5Rows');
    rows && new MutationObserver(bind).observe(rows, { childList: true });
  }

  /* 7) Posterlar ustunlari yuqoriga-pastga aylanadi + yozuv (namuna 8) */
  function mosaicHTML() {
    // takrorsiz (2026-11-19): bir kino turli nom bilan bir necha marta qo'shilgan bo'lsa (Титаник / Titanik) — rasm fayli,
    // TMDB raqami va nomi bo'yicha bittasi qoladi; ustunda 4 ta rasm (aylanish uchun ikki marta) — sekin internetda ham tez ochiladi
    const seen = new Set();
    const key = m => [String(tallOf(m, 'w185') || '').replace(/^.*\/(?:w\d+\/)?/, ''), m.tmdb && m.tmdb.id ? 't' + m.tmdb.id : '', baseTitle(m)];
    const list = tallFirst(ROW_SOURCES.popular.list()).filter(hasTall).filter(m => {
      const ks = key(m).filter(Boolean);
      if (ks.some(k => seen.has(k))) return false;
      ks.forEach(k => seen.add(k)); return true;
    }).slice(20, 40);
    if (list.length < 12) return '';
    const cols = [0, 1, 2, 3, 4].map(c => list.filter((_, i) => i % 5 === c));
    const col = (c, k) => `<div class="h5-mos-c${k % 2 ? ' is-down' : ''}" style="--d:${40 + k * 6}s"><div>${[...c, ...c].map((m, i) => `<img src="${esc(tallOf(m, 'w342'))}" srcset="${esc(tallOf(m, 'w185'))} 185w, ${esc(tallOf(m, 'w342'))} 342w, ${esc(tallOf(m, 'w500'))} 500w" sizes="(max-width: 760px) 34vw, 20vw" alt="" loading="lazy" decoding="async"${i >= c.length ? ' aria-hidden="true"' : ''} onerror="this.style.visibility='hidden'">`).join('')}</div></div>`;
    return `<section class="h5-sec h5-wrap"><div class="h5-mos" data-anim>
      <div class="h5-mos-in" aria-hidden="true">${cols.map(col).join('')}</div>
      <div class="h5-mos-cap"><b>${L(`${nOf('all', () => MOVIES.length)} ta kino — yoki faqat sevganlaringiz.`, `${nOf('all', () => MOVIES.length)} фильмов — или только любимые.`)}</b>
        <p>${L('Sevimlilarga qo‘shing va istalgan ekranda davom ettiring.', 'Добавляйте в избранное и продолжайте на любом экране.')}</p><a class="h5-pill is-dark" href="favorites.html">${L('Kutubxonam', 'Моя библиотека')}</a></div>
    </div></section>`;
  }

  /* animatsiyalar faqat ekranda ko'ringanda (CPU tejaladi) */
  function initAnims() {
    const els = document.querySelectorAll('[data-anim]');
    if (!els.length) return;
    if (!('IntersectionObserver' in window)) { els.forEach(el => { el.classList.add('is-run'); el._anim && el._anim(true); }); return; }
    const io = new IntersectionObserver(es => es.forEach(e => { e.target.classList.toggle('is-run', e.isIntersecting); e.target._anim && e.target._anim(e.isIntersecting); }), { rootMargin: '100px' });
    els.forEach(el => io.observe(el));
  }

  /* ---------- barcha bloklar ---------- */
  /* Yangi yil «Maxsus taklif» (2026-12-03): kinolar va multfilmlar — ro'yxat data/newyear.json → js/data-home.js (DZX_NY).
     Faqat 1-dekabr – 14-yanvar (?ny=1 — sinov, ?ny=0 — o'chiq), js/newyear.js bilan bir xil. */
  /* «Marvel filmlari» — Yangi yil kinolaridan keyin (2026-12-12): katalogdagi to'liq filmlar, chiqqan yili bo'yicha. «Barchasi» → marvel.html */
  const MARVEL_HOME = [9320, 9318, 9319, 8109, 9322, 8216, 5347, 8116, 9313, 9312, 9310, 9309, 9308, 9304, 6318, 9311, 9305, 9303, 9306, 9301, 9302, 8581, 40, 9299, 9307, 9300, 9298, 4483, 9296, 8111, 9294, 9292, 9291, 9287, 9289, 9290, 147, 7482407];
  function marvelHTML() {
    const byId = new Map(MOVIES.map(m => [m.id, m]));
    const list = (window.DZX_MARVEL && window.DZX_MARVEL.length ? window.DZX_MARVEL : MARVEL_HOME).map(id => byId.get(id)).filter(m => m && hasFilm(m) && wideAny(m, 'w500'));
    if (list.length < 6) return '';
    return rowSec(L('Marvel filmlari', 'Фильмы Marvel'), 'marvel.html', list, ' is-stack u-marvel');
  }
  /* Boshqa studiyalar qatorlari — Marvel tagida (preview, 2026-12-20); ro'yxat window.DZX_STUDIOS, faqat to'liq filmlar */
  function studioRowsHTML() {
    if (!HBO) return '';
    // Transformerlar — qismlar tartibida (2026-12-20)
    const byId = new Map(MOVIES.map(m => [m.id, m]));
    const tf = [2205, 2436, 2343, 2613, 2924, 10296].map(id => byId.get(id)).filter(m => m && hasFilm(m));
    // Garri Potter — Marvel yonidagi ustun (2026-12-29)
    const hp = [4818, 4817, 10377, 10376, 10375, 10374, 10373, 10372].map(id => byId.get(id)).filter(m => m && hasFilm(m));
    return (hp.length < 3 ? '' : rowSec(L('Garri Potter', 'Гарри Поттер'), olamHref(L('Garri Potter', 'Гарри Поттер'), hp), hp, ' is-stack u-potter')) + (tf.length < 3 ? '' : rowSec(L('Transformerlar', 'Трансформеры'), olamHref(L('Transformerlar', 'Трансформеры'), tf), tf, ' is-stack u-tf')) +KS.filter(([k]) => k !== 'marvel').map(([k, n]) => {
      const list = ksList(k).filter(hasFilm);
      return list.length < 3 ? '' : rowSec(L(`${n} filmlari`, `Фильмы ${n}`), k === 'dc' ? 'catalog.html?franchise=dc' : olamHref(L(`${n} filmlari`, `Фильмы ${n}`), list), list, ` is-stack u-${k}`);
    }).join('');
  }
  function nyHTML() {
    const q = new URLSearchParams(location.search).get('ny'), d = new Date();
    const season = d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 14);
    const NY = window.DZX_NY;
    if (!NY || q === '0' || (!season && q !== '1')) return '';
    const byId = new Map(MOVIES.map(m => [m.id, m]));
    const get = ids => (ids || []).map(id => byId.get(id)).filter(m => m && cardImg(m));
    const films = get(NY.films), toons = get(NY.toons);
    if (films.length + toons.length < 4) return '';
    const tab = (k, n, c, on) => `<button type="button" class="ny-tab${on ? ' is-on' : ''}" data-ny="${k}" aria-pressed="${on}">${n} <small>${c}</small></button>`;
    // tik (9:16) poster — tepada, keng (16:9) — pastda; har bir qator alohida suriladi
    const guessTall = m => { if (m.wideCard) return false;   /* 16:9 rasmli kartalar — keng qatorda */ const t = tallOf(m); return !!t && !/images\/uz\//.test(t); };
    const row = (k, l, on) => {
      const tall = l.filter(guessTall), wide = l.filter(m => !guessTall(m));
      return `<div class="ny-pair" data-ny="${k}" data-order="${l.map(m => m.id).join(',')}"${on ? '' : ' hidden'}>
        <div class="h5-row ny-list ny-r-tall"${tall.length ? '' : ' hidden'}>${tall.map(m => posterHTML(m, '', false)).join('')}</div>
        <div class="h5-row ny-list ny-r-wide"${wide.length ? '' : ' hidden'}>${wide.map(m => posterHTML(m, '', true)).join('')}</div></div>`;
    };
    const first = films.length ? 'films' : 'toons';
    return `<section class="h5-sec h5-wrap ny-offer" id="nyOffer">
      <div class="h5-head"><span class="ny-offer-k">🎁 ${L('Maxsus taklif', 'Спецпредложение')}</span><h2>${L('Yangi yil kinolari', 'Новогоднее кино')}</h2></div>
      ${HBO ? '' : `<div class="ny-tabs" role="group">${films.length ? tab('films', L('Kinolar', 'Фильмы'), films.length, first === 'films') : ''}${toons.length ? tab('toons', L('Multfilmlar', 'Мультфильмы'), toons.length, first === 'toons') : ''}</div>`}
      ${films.length ? row('films', films, first === 'films') : ''}${HBO && toons.length ? `<h3 class="ny-sub">${L('Multfilmlar', 'Мультфильмы')}</h3>` : ''}${toons.length ? row('toons', toons, HBO || first === 'toons') : ''}</section>`;
  }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('.ny-tab');
    if (!b) return;
    const sec = b.closest('.ny-offer'), k = b.dataset.ny;
    sec.querySelectorAll('.ny-tab').forEach(x => { const on = x === b; x.classList.toggle('is-on', on); x.setAttribute('aria-pressed', on); });
    sec.querySelectorAll('.ny-pair').forEach(x => { x.hidden = x.dataset.ny !== k; });
  });
  /* O'zbek YouTube kanallari — o'zi aylanadigan karusel (2026-12-04, foydalanuvchi so'rovi).
     Ro'yxat: js/data-home.js → window.DZX_UZCH (tools/gen-home-data.js: data-channels.js dagi o'zbek kanallari + har biridan 4 ta video).
     Karta bosilsa — catalog.html?ch=<kanal>. Avtomatik aylanish: har 4 soniyada; sichqoncha/barmoq tegsa to'xtaydi; «harakatni kamaytirish»
     yoqilgan bo'lsa o'zi aylanmaydi (qo'lda suriladi). */
  function chanHTML() {
    const C = window.DZX_UZCH;
    if (!C || C.length < 2) return '';
    const byId = new Map(MOVIES.map(m => [m.id, m]));
    const slides = C.map(c => {
      const ms = (c.ids || []).map(id => byId.get(id)).filter(m => m && cardImg(m));
      if (!ms.length) return '';
      // yirik aniq muqova + kanal belgisi (bosh harfi) va nomi (2026-12-20)
      const shot = String(cardImg(ms[0])).replace('/mqdefault.', '/hqdefault.');
      const hue = [...c.key].reduce((h, x) => (h * 31 + x.charCodeAt(0)) % 360, 7);
      return `<a class="h5-ch-s" href="catalog.html?ch=${encodeURIComponent(c.key)}" aria-label="${esc(c.name)}">
        <span class="h5-ch-top" aria-hidden="true"><img src="${esc(shot)}" alt="" loading="lazy" decoding="async" onerror="this.remove()"><span class="h5-ch-play"></span></span>
        <span class="h5-ch-row"><span class="h5-ch-ava" style="--h:${hue}" aria-hidden="true">${esc(c.name.trim().charAt(0).toUpperCase())}</span>
          <span class="h5-ch-body"><b class="h5-ch-n">${esc(c.name)}</b>${c.count ? `<small>${fmtN(c.count)} ${L('ta video', 'видео')}</small>` : ''}</span>
          <span class="h5-ch-go">${L('Ochish', 'Открыть')}</span></span></a>`;
    }).filter(Boolean);
    if (slides.length < 2) return '';
    return `<section class="h5-sec h5-wrap h5-ch" id="h5Ch" aria-label="${L('O‘zbek kanallari', 'Узбекские каналы')}">
      <div class="h5-head"><h2>${L('O‘zbek kanallari', 'Узбекские каналы')}</h2></div>
      <div class="h5-ch-track" id="h5ChTrack">${slides.join('')}</div>
      <div class="h5-ch-dots" id="h5ChDots">${slides.map((_, i) => `<button type="button" data-i="${i}" aria-label="${i + 1}"></button>`).join('')}</div></section>`;
  }
  function initChan() {
    const box = document.getElementById('h5Ch'), tr = document.getElementById('h5ChTrack'), dots = document.getElementById('h5ChDots');
    if (!box || !tr || tr.dataset.on) return;
    tr.dataset.on = '1';
    const sl = [...tr.children], ds = dots ? [...dots.children] : [];
    let cur = 0, hold = 0, tm = 0, vis = false;
    const left = i => sl[i].offsetLeft - sl[0].offsetLeft;
    const mark = () => {
      let best = 0, d = 1e9;
      sl.forEach((_, i) => { const x = Math.abs(left(i) - tr.scrollLeft); if (x < d) { d = x; best = i; } });
      cur = best; ds.forEach((b, i) => b.classList.toggle('is-on', i === best));
    };
    const go = i => { cur = (i + sl.length) % sl.length; tr.scrollTo({ left: left(cur), behavior: 'smooth' }); };
    tr.addEventListener('scroll', () => { clearTimeout(tm); tm = setTimeout(mark, 60); }, { passive: true });
    ds.forEach((b, i) => b.addEventListener('click', () => { hold = Date.now() + 8000; go(i); }));
    ['pointerdown', 'touchstart', 'wheel', 'mouseenter', 'focusin'].forEach(ev => tr.addEventListener(ev, () => { hold = Date.now() + 8000; }, { passive: true }));
    if ('IntersectionObserver' in window) new IntersectionObserver(es => { vis = es[0].isIntersecting; }).observe(box); else vis = true;
    mark();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;   // karusel yengil — sekin internetda ham aylanadi
    setInterval(() => { if (!document.hidden && vis && Date.now() > hold) go(cur + 1); }, 4000);
  }
  /* Katak shakli rasmga mos kelmasa (tik katakda yotiq rasm yoki aksincha) — kesilmaydi (css/home5.css: .dz-fit) */
  document.addEventListener('load', e => {
    const i = e.target;
    if (!i.naturalWidth || !i.closest?.('.h5-short-v, .h5-mq-c, .h5-aio-t')) return;
    // Shorts qatorida faqat tik rasmlilar: yotiq rasmli video qatordan olib tashlanadi (2026-12-11)
    if (i.naturalWidth > i.naturalHeight && i.closest('.h5-short-v')) { i.closest('a')?.remove(); return; }
    const r = i.naturalWidth / i.naturalHeight, c = i.offsetWidth / (i.offsetHeight || 1);
    if (!i.classList.contains('dz-fit') && ((r > 1.15 && c < .85) || (r < .85 && c > 1.15))) i.classList.add('dz-fit');
  }, true);
  /* Shorts ro'yxati katta (~560 KB) — sahifa ochilishini sekinlatmasligi uchun keyin yuklanadi */
  let shortsAsked = false;
  function fillShorts() {
    const box = document.getElementById('dzxShorts');
    if (!box) return;
    if (typeof SHORTS_OFF !== 'undefined' && SHORTS_OFF) { box.remove(); return; }   // Shorts vaqtincha o'chiq (js/common.js SHORTS_OFF)
    if (typeof SHORTS !== 'undefined') { box.outerHTML = shortsHTML(); return; }
    if (shortsAsked) return;
    shortsAsked = true;
    const s = document.createElement('script');
    s.src = 'js/data-shorts.js?d=' + new Date().toISOString().slice(0, 10);
    s.onload = fillShorts;
    s.onerror = () => { shortsAsked = false; };
    document.head.appendChild(s);
  }
  function renderRows() {
    // faqat treylerlar — bosh sahifada yo'q (ular «Treylerlar» bo'limida); MOVIES joyida qisqartiriladi
    { let w = 0; for (let i = 0; i < MOVIES.length; i++) if (!isTrailerOnly(MOVIES[i])) MOVIES[w++] = MOVIES[i]; MOVIES.length = w; }
    const rows = ((CFG.rows && CFG.rows.length) ? CFG.rows : DEFAULT_ROWS).filter(r => r.visible !== false);
    const titleOf = row => (row.title && (row.title[LANG] || row.title.uz)) || (row.source !== 'custom' ? t('row.' + row.source) : '');
    const take = src => { const i = rows.findIndex(r => r.source === src); return i < 0 ? null : rows.splice(i, 1)[0]; };
    const listOf = (row, n = 18) => uniq((ROW_SOURCES[row.source] || ROW_SOURCES.custom).list(row).filter(cardImg)).slice(0, n);
    const out = [];
    let shown = 0;
    const push = html => { if (!html) return; out.push(html); if (++shown % 2 === 0) out.push('<div class="ad-slot h5-wrap" data-ad-slot="home"></div>'); };

    // eng tepada, banner ostida: «Ko'rishni davom ettiring», keyin ob-havo va valyuta (foydalanuvchi so'rovi, 2026-12-29)
    out.push(continueHTML());
    // «Kunlik» — ob-havo va dollar kursi (2026-11-24; ma'lumot js/kunlik.js orqali, sahifa ochilgach yuklanadi)
    out.push(`<section class="kunlik h5-wrap" id="dzxKunlik" aria-label="${L('Kunlik', 'На сегодня')}"></section>`);
    out.push(nyHTML());   // Yangi yil «Maxsus taklif» — banner ostida, faqat mavsumda
    const hboUp = document.documentElement.classList.contains('hbo');   // yangi dizaynda ilova + Telegram bannerlari tepada (2026-12-20)
    if (hboUp) out.push(bannersHTML());
    out.push(marvelHTML());   // Marvel filmlari — Yangi yil kinolaridan keyin
    out.push(studioRowsHTML());
    out.push('<div id="dzxShorts"></div>');   // Shorts — pastki menyudan shu yerga ko'chdi (2026-12-11), fillShorts() to'ldiradi
    if (!hboUp) out.push(bannersHTML());   // Android ilova → Google Play (2026-11-29) + Telegram bot (2026-12-04), bitta qatorda
    // «Yuqori sifatli filmlar» — aniq 4K filmlar (UHD_IDS, js/common.js); 1 ta bo'lsa ham ko'rsatiladi
    { const l = uniq(MOVIES.filter(isHQ).sort((a, b) => is4k(b) - is4k(a)).filter(cardImg)); const t = L('Yuqori sifatli filmlar', 'Фильмы в высоком качестве'); if (l.length) push(rowSec(t, l.length <= 150 ? olamHref(t, l) : '', l, ' is-stack u-hq')); }
    const trending = take('trending'), uzbek = take('uzbek'), popular = take('popular') || take('top'), fresh = take('new');
    const series = take('series'), cartoons = take('cartoons'), tahlil = take('tahlil'), studios = take('studios');
    take('top');
    if (trending) { const l = listOf(trending); if (l.length >= 4) push(rowSec(L('Hozir trendda', 'Сейчас в тренде'), ROW_SOURCES.trending.all, l, ' is-stack u-trend')); }
    // «Siz uchun Qiziqarli» va «Janr bo'yicha» — bitta qatorda yonma-yon (telefonda 2 ustun; foydalanuvchi so'rovi, 2026-12-05).
    // Kompyuterda .h5-duo «display: contents» — bo'limlar avvalgidek alohida, keng ko'rinishda.
    { const f = funHTML(), g = genresHTML(); push(f && g ? `<div class="h5-duo">${f}${g}</div>` : f || g); }
    // «O'zbek kinolari» qatori olib tashlandi (foydalanuvchi so'rovi, 2026-12-04)
    // Ruscha kinolar — bosh sahifaning yuqori qismida (foydalanuvchi so'rovi, 2026-12-04)
    // tik posterlar o'z o'lchamida (2:3), kesilmaydi va xira fonsiz
    { const l = uniq(ROW_SOURCES.russian.list().filter(cardImg)).slice(0, 18);
      if (l.length >= 4) push(`<section class="h5-sec h5-wrap">${headHTML(L('Ruscha kinolar', 'Русские фильмы'), ROW_SOURCES.russian.all)}<div class="h5-row">${l.map(m => posterHTML(m, '', false)).join('')}</div></section>`); }
    push(chanHTML());     // O'zbek YouTube kanallari — o'zi aylanadigan karusel
    // Kino studiyalar — teparoqda, janrlardan keyin (foydalanuvchi so'rovi, 2026-11-22)
    const marvelRow = take('marvel'), dcRow = take('dc');   // Marvel va DC qatorlari endi «Kino studiyalar» panelida
    if (marvelRow || dcRow || window.DZX_STUDIOS) push(kinoStudioHTML());
    push(kinoTahlilHTML());   // Kino tahlillari — alohida panel, studiyalar tagida (2026-12-07)
    push(bentoHTML());
    if (popular) push(top10HTML(L('Bugungi TOP 10', 'ТОП-10 сегодня')));
    push(hoverHTML());
    push(fanHTML());
    // «Yangi kinolar» to'ri bosh sahifadan olib tashlandi (foydalanuvchi so'rovi, 2026-12-23); yangilar — catalog.html?sort=new
    // Rus / ingliz tilidagi kinolar (2026-11-19) — kamida 4 ta bo'lsa chiqadi
    for (const [src, l] of [['english', 'en']]) {
      const list = uniq(ROW_SOURCES[src].list().filter(cardImg)).slice(0, 18);
      if (list.length >= 4) push(rowSec(L(...LANG_ROWS[l]), ROW_SOURCES[src].all, list));
    }
    // «Eng yaxshi kadrlar» (marqueeHTML) va «Telekanallar va sport» (liveHTML) bosh sahifadan olindi — foydalanuvchi so'rovi, 2026-12-29
    push(tourHTML());
    // qolgan admin qatorlari (o'zbek klassikasi, konsertlar, dorama, anime, hind, Marvel, DC, tanlanganlar…) — admin tartibida
    let extra = 0, appDone = false;
    rows.forEach(row => {
      if (row.source === 'studios') return;
      const l = listOf(row);
      if (l.length < (row.source === 'custom' ? 1 : 4)) return;
      push(rowSec(titleOf(row), (ROW_SOURCES[row.source] || {}).all, l));
      if (++extra === 2) { push(appHTML()); appDone = true; }
    });
    if (!appDone) push(appHTML());
    push(aioHTML());
    if (series) { const l = listOf(series); if (l.length >= 4) push(rowSec(titleOf(series), ROW_SOURCES.series.all, l, ' is-sm')); }
    // YouTube'dagi multfilmlar (Pomidor Do'ppi, Bek va Lola…) — alohida albom karusel, rasmi kesilmaydi
    const ytToons = MOVIES.filter(m => (m.type === 'multfilm' || (m.genres || []).includes('animation')) && /youtube\.com|youtu\.be/.test(m.video || '') && cardImg(m));
    if (ytToons.length >= 3) push(`<section class="h5-sec h5-wrap">${headHTML(L('Bolalar uchun', 'Детям'), 'catalog.html?type=multfilm')}<div class="h5-row is-land h5-toons">${uniq(ytToons).slice(0, 14).map(m => posterHTML(m, '', true)).join('')}</div></section>`);
    if (cartoons) { const l = uniq(tallFirst(ROW_SOURCES.cartoons.list().filter(cardImg)).filter(m => hasTall(m) || !ytToons.includes(m))).slice(0, 12); if (l.length >= 4) push(gridSec(titleOf(cartoons), ROW_SOURCES.cartoons.all, l)); }
    push(mosaicHTML());
    push(studiosHTML(studios ? titleOf(studios) : t('row.studios')));
    // eski «Kino tahlillari» qatori (sahifa oxirida) — endi yuqoridagi alohida panelda (kinoTahlilHTML)
    out.push(ctaHTML());

    const box = $('h5Rows');
    box.innerHTML = out.join('');
    fillShorts();
    { const v = ((document.querySelector('script[src*="js/home5.js"]') || {}).src || '').split('?v=')[1] || '1';
      const go = () => { const k = document.createElement('script'); k.src = 'js/kunlik.js?v=' + v; k.async = true; document.body.appendChild(k); };
      'requestIdleCallback' in window ? requestIdleCallback(go, { timeout: 1500 }) : setTimeout(go, 400); }
    // qiziqarli.html «Orqaga» → index.html#qiziqarli: qatorlar JS bilan chizilgani uchun brauzer o'zi aylantirmaydi
    if (location.hash === '#qiziqarli') {
      const go = () => $('qiziqarli')?.scrollIntoView({ block: 'start' });
      requestAnimationFrame(go);
      if (document.readyState !== 'complete') addEventListener('load', go, { once: true });   // yuqoridagi rasmlar yuklanib joy siljisa ham
    }
    if (typeof Ads !== 'undefined') Ads.fill(box);
    fanSpin(box);
    initDecks(box);
    box.querySelectorAll('[data-days]').forEach(b => b.addEventListener('click', () => {
      topDays = +b.dataset.days;
      box.querySelectorAll('[data-days]').forEach(x => x.classList.toggle('is-on', x === b));
      loadTop10();
    }));
    if (popular) loadTop10();
    initTour();
    initAnims();
    initChan();
  }

  /* ---------- janr chiplari ---------- */
  function initChips() {
    const chips = [['', L('Hammasi', 'Все')], ['catalog.html?watch=uz', L('O‘zbekcha', 'На узбекском')], ...['comedy', 'drama', 'thriller', 'action', 'history', 'scifi'].map(g => [`catalog.html?genre=${g}`, genreName(g)]),
      ['catalog.html?type=serial', L('Seriallar', 'Сериалы')], ['catalog.html?type=multfilm', L('Multfilmlar', 'Мультфильмы')], ['catalog.html?franchise=anime', 'Anime'], ['marvel.html', 'Marvel']];
    $('h5Chips').innerHTML = chips.map(([h, n], i) => i ? `<a class="h5-chip" href="${h}">${esc(n)}</a>` : `<span class="h5-chip is-on">${esc(n)}</span>`).join('');
  }

  /* ---------- navbar: qidiruv palitrasi, qo'ng'iroq, profil ---------- */
  function initNav() {
    // telefonda: aylantirganda panel to'q fonga o'tadi, pastga — bo'limlar yashirinadi, tepaga — qaytadi
    const nav = document.querySelector('.h5-nav');
    let lastY = scrollY;
    const onScroll = () => {
      const y = scrollY;
      nav.classList.toggle('is-solid', y > 40);
      if (Math.abs(y - lastY) > 6) { nav.classList.toggle('is-up', y < lastY); lastY = y; }
    };
    addEventListener('scroll', onScroll, { passive: true }); onScroll();
    // menyu balandligi (bo'limlar qatori ochiq holatda) — telefonda katta rasm shundan pastda boshlanadi
    const navH = () => { if (scrollY < 40) document.documentElement.style.setProperty('--h5nav', nav.offsetHeight + 'px'); };
    navH(); addEventListener('resize', navH); document.fonts && document.fonts.ready.then(navH);
    const pal = $('h5Pal'), inp = $('h5PalQ'), res = $('h5PalRes');
    let items = [], sel = 0;
    const hay = m => norm([m.title.uz, m.title.ru, m.title.en, ...(m.tags || []), m.year, m.director, ...(m.cast || [])].filter(Boolean).join(' '));
    // qidiruv oynasida faqat kino/serial/multfilm; «Kino tahlillari» natijalarda chiqmaydi (2026-12-23, foydalanuvchi so'rovi)
    const pool = () => MOVIES.filter(m => watchStatus(m) !== 'none' && m.franchise !== 'tahlil');
    const QUICK = `<div class="h5-pal-q">${[['catalog.html?type=film', L('Filmlar', 'Фильмы')], ['catalog.html?type=serial', L('Seriallar', 'Сериалы')], ['catalog.html?type=multfilm', L('Multfilmlar', 'Мультфильмы')], ['catalog.html?franchise=anime', 'Anime'], ['marvel.html', 'Marvel'], ['catalog.html?franchise=tahlil', L('Kino tahlillari', 'Разборы')], ['catalog.html?sort=new', L('Yangilar', 'Новинки')]].map(([h, n]) => `<a href="${h}">${esc(n)}</a>`).join('')}</div>`;
    const render = () => {
      const q = norm(inp.value.trim());
      items = q ? pool().filter(m => hay(m).includes(q)).sort((a, b) => (norm(title(b)).startsWith(q) - norm(title(a)).startsWith(q)) || rt(b) - rt(a)).slice(0, 8)
        : tallFirst(ROW_SOURCES.popular.list()).slice(0, 6);
      sel = 0;
      pal.classList.toggle('has-q', !!q);
      res.innerHTML = (q ? '' : QUICK) + (items.length ? `<div class="h5-pal-h">${q ? L('NATIJALAR', 'РЕЗУЛЬТАТЫ') : L('MASHHUR', 'ПОПУЛЯРНОЕ')}</div>` + items.map((m, k) => {
        const tallImg = matchMedia('(min-width: 861px)').matches && tallOf(m, 'w185');
        const img = tallImg || wideOf(m, 'w300') || cardImg(m);   // kompyuterda — tik poster; bo'lmasa yotiq rasm (to'liq, kesilmasdan)
        return `<a class="h5-pal-it${k ? '' : ' is-on'}" role="option" href="${movieHref(m)}" data-k="${k}">${img ? `<img src="${esc(img)}" alt="" loading="lazy">` : '<span class="h5-pal-ph"></span>'}
          <span><b>${langTag(m)}${esc(title(m))}</b><small>${m.rating ? `<i class="h5-pal-rt">★ ${(+m.rating).toFixed(1)}</i>` : ''}${esc(subOf(m))}</small>${m.cast && m.cast.length ? `<small>${esc(m.cast.slice(0, 3).join(', '))}</small>` : ''}</span><span class="h5-go">${L('Ochish', 'Открыть')} ↵</span></a>`;
      }).join('') : `<div class="h5-pal-empty">«${esc(inp.value)}» ${L('bo‘yicha hech narsa topilmadi.', '— ничего не найдено.')}</div>`);
      $('h5PalAll').href = 'search.html' + (inp.value.trim() ? '?q=' + encodeURIComponent(inp.value.trim()) : '');
    };
    const mark = () => res.querySelectorAll('.h5-pal-it').forEach((e, k) => { e.classList.toggle('is-on', k === sel); if (k === sel) e.scrollIntoView({ block: 'nearest' }); });
    // kompyuterda (2026-12-03, foydalanuvchi so'rovi): qidiruv oynasi ekran o'rtasida emas — qidiruv tugmasining o'zidan, tagida ochiladi
    const DESK = matchMedia('(min-width: 861px)');
    const anchor = () => {
      const on = DESK.matches;
      pal.classList.toggle('is-anchored', on);
      if (!on) return;
      const r = $('h5Search').getBoundingClientRect(), lk = document.querySelector('.h5-links');
      const left = lk ? lk.getBoundingClientRect().left : r.right - 460;
      pal.style.setProperty('--pal-t', Math.round(r.top) + 'px');                 // maydon navbar ichida, tugma bilan bir qatorda
      pal.style.setProperty('--pal-h', Math.round(r.height) + 'px');
      pal.style.setProperty('--pal-r', Math.max(12, Math.round(innerWidth - r.right)) + 'px');
      pal.style.setProperty('--pal-w', Math.round(Math.min(620, Math.max(320, r.right - left))) + 'px');
    };
    const open = () => { if (closing) { clearTimeout(closing); closing = null; } pal.classList.remove('is-closing'); anchor(); document.documentElement.classList.toggle('h5-searching', DESK.matches); pal.hidden = false; inp.value = ''; render(); setTimeout(() => inp.focus(), 10); if (!DESK.matches) document.documentElement.style.overflow = 'hidden';
      // bosh sahifada yengil ro'yxat — qidiruv butun katalog bo'yicha bo'lsin: to'liq ro'yxat fonda yuklanadi, kelgach natijalar yangilanadi
      if (window.DZX_HOME_PART && window.dzxLoadFull) window.dzxLoadFull().then(ok => { if (ok && !pal.hidden) render(); });
    };
    addEventListener('resize', () => { if (!pal.hidden) anchor(); });
    // yopilganda ham animatsiya: .is-closing (CSS) tugagach yashiriladi
    let closing = null;
    const close = () => {
      if (pal.hidden || closing) return;
      document.documentElement.style.overflow = '';
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) { pal.hidden = true; document.documentElement.classList.remove('h5-searching'); return; }
      pal.classList.add('is-closing');
      closing = setTimeout(() => { closing = null; pal.classList.remove('is-closing'); pal.hidden = true; document.documentElement.classList.remove('h5-searching'); }, 190);
    };
    const kb = pal.querySelector('.h5-pal-in kbd');
    if (kb) { const xb = document.createElement('button'); xb.type = 'button'; xb.className = 'h5-pal-x'; xb.setAttribute('aria-label', L('Yopish', 'Закрыть')); xb.innerHTML = '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>'; xb.addEventListener('click', close); kb.replaceWith(xb); }
    $('h5Search').addEventListener('click', open);
    pal.addEventListener('click', e => { if (e.target === pal) close(); });
    res.addEventListener('mousemove', e => { const it = e.target.closest('.h5-pal-it'); if (it && +it.dataset.k !== sel) { sel = +it.dataset.k; mark(); } });
    let tmr = null;
    inp.addEventListener('input', () => { clearTimeout(tmr); tmr = setTimeout(render, 120); });
    inp.addEventListener('keydown', e => {
      const n = res.querySelectorAll('.h5-pal-it').length;
      if (e.key === 'ArrowDown') { e.preventDefault(); sel = (sel + 1) % Math.max(n, 1); mark(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); sel = (sel - 1 + Math.max(n, 1)) % Math.max(n, 1); mark(); }
      else if (e.key === 'Enter') {
        e.preventDefault();
        const it = res.querySelectorAll('.h5-pal-it')[sel];
        location.href = it && inp.value.trim() ? it.href : $('h5PalAll').href;
      }
    });
    addEventListener('keydown', e => {
      if (e.key === 'Escape' && !pal.hidden) close();
      if (e.key === '/' && pal.hidden && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); open(); }
    });

    // qo'ng'iroq: oxirgi kirishdan keyin yangi kino qo'shilgan bo'lsa — qizil nuqta
    const SEEN = 'dzxBellSeen';
    const newest = Math.max(0, ...MOVIES.filter(m => m.addedAt && hasFilm(m)).map(m => m.addedAt));
    const seen = +localStorage.getItem(SEEN) || 0;
    const bell = $('h5Bell');
    bell.querySelector('i').hidden = !(newest > seen);
    // bosilganda — bildirishnomalar oynasi: oxirgi qo'shilgan kinolar (yangilari belgili), katalogga o'tib ketmaydi
    const box = document.createElement('div');
    box.className = 'h5-notif';
    box.hidden = true;
    bell.after(box);
    const ago = t => { const d = Math.floor((Date.now() - t) / DAY); return d < 1 ? L('bugun', 'сегодня') : d === 1 ? L('kecha', 'вчера') : d < 30 ? L(`${d} kun oldin`, `${d} дн. назад`) : L(`${Math.floor(d / 30)} oy oldin`, `${Math.floor(d / 30)} мес. назад`); };
    const fill = () => {
      const list = uniq(MOVIES.filter(m => m.addedAt && hasFilm(m) && !isExtraVideo(m)).sort((a, b) => b.addedAt - a.addedAt)).slice(0, 8);
      let day = '';
      const fresh = list.filter(m => m.addedAt > seen).length;
      box.innerHTML = `<div class="h5-notif-h"><span><b>${L('Bildirishnomalar', 'Уведомления')}</b><small>${L('Yangi qo‘shilgan kinolar', 'Новые фильмы')}</small></span>${fresh ? `<em class="h5-notif-n">${fresh} ${L('yangi', 'новых')}</em>` : ''}</div>
        ${list.length ? list.map(m => { const img = wideOf(m, 'w300') || cardImg(m), d = ago(m.addedAt), sep = d !== day ? `<div class="h5-notif-day">${day = d}</div>` : '';
          const meta = String(subOf(m)).split(' · ').reverse();
          return `${sep}<a class="h5-notif-it${m.addedAt > seen ? ' is-new' : ''}" href="${movieHref(m)}">${img ? `<img src="${esc(img)}" alt="" loading="lazy" onerror="this.remove()">` : '<span></span>'}
          <span><b>${esc(title(m))}</b><small>${meta.filter(Boolean).map(x => `<i>${esc(x)}</i>`).join('')}</small></span></a>`; }).join('') : `<p>${L('Hozircha yangilik yo‘q', 'Пока ничего нового')}</p>`}
        <a class="h5-notif-all" href="catalog.html?sort=new">${L('Barcha yangi kinolar', 'Все новинки')} ›</a>`;
    };
    bell.addEventListener('click', e => {
      e.preventDefault(); e.stopPropagation();
      if (box.hidden) { fill(); box.hidden = false; $('h5Menu').classList.remove('is-open'); } else box.hidden = true;
      bell.querySelector('i').hidden = true;
      try { localStorage.setItem(SEEN, String(newest || Date.now())); } catch {}
    });
    document.addEventListener('click', e => { if (!box.hidden && !e.target.closest('.h5-notif')) box.hidden = true; });
    addEventListener('keydown', e => { if (e.key === 'Escape') box.hidden = true; });

    // profil menyusi
    const user = typeof Auth !== 'undefined' && Auth.user ? Auth.user() : null;
    const ava = $('h5Ava'), menu = $('h5Menu');
    if (user) {
      const nm = user.name || user.email || '';
      ava.innerHTML = user.photo ? `<img src="${esc(user.photo)}" alt="" referrerpolicy="no-referrer">` : esc((nm[0] || 'D').toUpperCase());
    }
    if (typeof dzxAcctMenu === 'function') dzxAcctMenu(menu);   // YouTube uslubidagi profil menyusi (common.js)
    ava.addEventListener('click', e => { e.stopPropagation(); const o = menu.classList.toggle('is-open'); ava.setAttribute('aria-expanded', o); });
    document.addEventListener('click', e => { if (!e.target.closest('.h5-me')) { menu.classList.remove('is-open'); ava.setAttribute('aria-expanded', 'false'); } });
    addEventListener('keydown', e => { if (e.key === 'Escape') menu.classList.remove('is-open'); });
    // til: dezomax.uz da /ru/ manzil (setLang), boshqa joyda — sahifa qayta chiziladi
    document.querySelectorAll('[data-setlang]').forEach(a => a.addEventListener('click', e => {
      e.preventDefault();
      if (a.dataset.setlang === LANG) return;
      setLang(a.dataset.setlang);
      if (location.hostname !== 'dezomax.uz') location.reload();
    }));
  }

  /* ---------- hodisalar ---------- */
  document.addEventListener('click', e => {
    const f = e.target.closest('[data-fav]');
    if (f) { f.classList.toggle('is-on', toggleFav(f.dataset.fav)); return; }
    const b = e.target.closest('[data-cw-del]');
    if (!b) return;
    e.preventDefault();
    const id = +b.dataset.cwDel;
    try { localStorage.setItem(WATCH_HISTORY_KEY, JSON.stringify(JSON.parse(localStorage.getItem(WATCH_HISTORY_KEY) || '[]').filter(x => x && x.id !== id))); } catch {}
    b.closest('.h5-cw').remove();
    if (!document.querySelector('#h5Cw .h5-cw')) $('h5Cw')?.remove();
  });
  addEventListener('pageshow', e => { if (e.persisted) renderRows(); });
  document.addEventListener('keydown', e => {
    if (/INPUT|TEXTAREA/.test(document.activeElement.tagName) || window.scrollY > 300) return;
    if (e.key === 'ArrowRight') { show(cur + 1); restart(); }
    if (e.key === 'ArrowLeft') { show(cur - 1); restart(); }
  });

  /* ---------- ishga tushirish ---------- */
  // ruscha: /ru/ sahifa tools/gen-ru.js da tarjima qilinadi; boshqa joyda (test, til tugmasi) — shu yerda data-ru bo'yicha
  if (ru) {
    document.querySelectorAll('.h5 [data-ru], .h5[data-ru]').forEach(el => { if (!el.children.length || el.matches('span')) el.lastChild.textContent = el.dataset.ru; });
    document.querySelectorAll('.h5 [data-ru-ph]').forEach(el => { el.placeholder = el.dataset.ruPh; });
  }
  document.querySelectorAll('[data-setlang]').forEach(a => a.toggleAttribute('aria-current', a.dataset.setlang === LANG));
  initNav();
  initChips();
  initHero();
  renderRows();
  initHover();   // qatorlar chizilgandan keyin (telefonda treyler qatori kuzatiladi)
  // yengil ro'yxatda yo'q kino kerak bo'lsa — to'liq ro'yxat
  (() => {
    if (!window.DZX_HOME_PART) return;
    let cw = [];
    try { cw = JSON.parse(localStorage.getItem(WATCH_HISTORY_KEY) || '[]').filter(x => x && !x.done).map(x => x.id); } catch {}
    // eng ko'p ko'rilganlar (popCached) bu yerda yo'q — ular uchun to'liq ro'yxat yuklanmaydi, slayder borlaridan tuziladi
    const want = [...((CFG.hero && CFG.hero.ids) || []), ...cw.slice(0, 12), ...(CFG.rows || []).flatMap(r => r.visible === false ? [] : r.ids || [])];
    if (!kidsMode() && !needFull(want)) return;
    window.dzxLoadFull().then(ok => {
      if (!ok) return;
      const next = heroList(popCached);
      if (next.length && next.map(m => m.id).join() !== picks.map(m => m.id).join()) {
        picks.splice(0, picks.length, ...next);
        $('h5Slider').innerHTML = sliderHTML();
        if ($('h5Deck')) $('h5Deck').innerHTML = deckHTML();   // telefondagi poster dastasi ham
        show(0); restart();
      }
      renderRows();
    });
  })();
  const yEl = $('v4Year'); if (yEl) yEl.textContent = new Date().getFullYear();
  if (typeof renderTabbar === 'function') renderTabbar();
  if (typeof applyI18n === 'function') applyI18n();
  // eng ko'p ko'rilganlar keyingi ochilish uchun saqlanadi
  if (!kidsMode()) (async () => {
    const t0 = Date.now();
    const week = await topIds(7);
    const ids = week.length >= 5 ? week : [...week, ...await topIds('all')];
    if (!ids.length) return;
    try { localStorage.setItem(HERO_POP_KEY, JSON.stringify(ids.slice(0, 30))); } catch {}
    if (!popCached.length && Date.now() - t0 < 4000 && cur === 0) {
      const next = heroList(ids);
      if (next.map(m => m.id).join() !== picks.map(m => m.id).join()) {
        picks.splice(0, picks.length, ...next);
        $('h5Slider').innerHTML = sliderHTML();
        if ($('h5Deck')) $('h5Deck').innerHTML = deckHTML();   // telefondagi poster dastasi ham
        show(0); restart();
      }
    }
  })();

  /* ---------- Kino paneli (Kinopoisk uslubida, TEST, 2026-11-30) ----------
     Qatordagi kartochka bosilsa — sahifaga o'tmasdan qator tagida katta ma'lumot paneli ochiladi.
     Hozircha faqat test rejimida: ?kp=1 yoqadi (eslab qoladi), ?kp=0 o'chiradi. */
  const kpOn = () => KP_ON || HBO;   // preview: poster bosilsa tagida «Kino haqida» paneli (2026-12-20)
  const CLOSE_SVG = '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  const SND_SVG = '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/></svg>';
  const kpDesc = m => {
    if (descOk(m)) return Promise.resolve(descOk(m));
    const D = window.dzxData;
    if (!D || !D.S || !D.S.desc) return Promise.resolve('');
    const k = D.keyOf(m.id), h = D.S.desc[k];
    if (!h) return Promise.resolve('');
    return fetch(`js/data-desc-${k}.json?h=${h}`).then(r => r.json()).then(map => { if (map[m.id]) m.desc = map[m.id]; return descOk(m); }).catch(() => '');
  };
  function kpHTML(m) {
    const parts = partsOf(m).length, st = watchStatus(m);
    const art = wideAny(m, PHONE.matches ? 'w780' : 'w1280') || tallOf(m, 'w780');
    const [c1] = colorsOf(m);
    const country = m.country && (m.country[LANG] || m.country.uz);
    const genres = (m.genres || []).slice(0, 2).map(genreName).filter(Boolean).join(', ');
    const info = [m.year, genres || typeName(m.type), country && country !== '—' ? country : '', lenText(m, parts), m.age ? m.age + '+' : ''].filter(Boolean);
    const lang = st === 'uz' ? L('O‘zbek tilida', 'На узбекском') : m.lang === 'ru' ? L('Rus tilida', 'На русском') : m.lang === 'en' ? L('Ingliz tilida', 'На английском') : '';
    const play = st === 'none' ? null
      : st === 'trailer' ? { href: `movie.html?id=${m.id}&play=1`, text: L('Treylerni ko‘rish', 'Смотреть трейлер') }
      : { href: filmPath(m, `${parts > 1 ? `part=${parts}&` : ''}play=1`), text: L('Kinoni ko‘rish', 'Смотреть фильм') };
    const trailer = st !== 'trailer' && st !== 'none' && m.trailer ? `<a class="kp-btn" href="${movieHref(m)}">${L('Treyler', 'Трейлер')}</a>` : '';
    const cast = (m.cast || []).slice(0, 8).join(', ');
    const row = (k, v) => v ? `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>` : '';
    return `<div class="kp-x" style="--c1:${esc(c1)}" role="region" aria-label="${esc(title(m))}">
      ${art ? `<img class="kp-art" src="${esc(art)}" alt="" decoding="async" onerror="this.remove()">` : ''}<span class="kp-fade"></span>
      <div class="kp-tabs" role="tablist"><button type="button" class="is-on" data-kp-tab="a">${L('Kino haqida', 'О фильме')}</button><button type="button" data-kp-tab="d">${L('Tafsilotlar', 'Детали')}</button></div>
      <button type="button" class="kp-close" data-kp-close aria-label="${L('Yopish', 'Закрыть')}">${CLOSE_SVG}</button>
      <div class="kp-body">
        <h3 class="kp-t${title(m).length > 22 ? ' is-long' : ''}">${esc(title(m))}</h3>
        <div class="kp-meta">${m.rating ? `<b class="kp-rt">★ ${(+m.rating).toFixed(1)}</b>` : ''}${esc(info.join(', '))}</div>
        <div class="kp-chips">${st !== 'none' && st !== 'trailer' ? '<span class="kp-chip">HD</span>' : ''}${parts > 1 ? `<span class="kp-chip">${parts} ${L('qism', 'серий')}</span>` : ''}${lang ? `<span class="kp-snd">${SND_SVG}${esc(lang)}</span>` : ''}</div>
        <div class="kp-pane" data-kp-pane="a"><p class="kp-desc">${esc(descOk(m))}</p></div>
        <dl class="kp-pane kp-det" data-kp-pane="d" hidden>${row(L('Rejissyor', 'Режиссёр'), m.director)}${row(L('Rollarda', 'В ролях'), cast)}${row(L('Janr', 'Жанр'), (m.genres || []).map(genreName).filter(Boolean).join(', '))}${row(L('Davlat', 'Страна'), country !== '—' ? country : '')}${row(L('Yil', 'Год'), m.year)}</dl>
        <div class="kp-acts">${play ? `<a class="kp-btn is-go" href="${play.href}">${PLAY_SVG}${esc(play.text)}</a>` : ''}${trailer}
          <button class="kp-btn is-ic${isFav(m.id) ? ' is-on' : ''}" type="button" data-fav="${m.id}" aria-label="${L('Ro‘yxatga', 'В список')}">${MARK_SVG}</button>
          <a class="kp-btn is-ic" href="${movieHref(m)}" aria-label="${L('Batafsil', 'Подробнее')}">${INFO_SVG}</a></div>
      </div></div>`;
  }
  function kpClose() {
    const x = document.querySelector('.kp-x');
    document.querySelectorAll('.is-kp').forEach(c => c.classList.remove('is-kp'));
    if (!x) return;
    x.classList.remove('is-in');
    setTimeout(() => x.remove(), 260);
  }
  /* panel qayerga qo'yiladi: bir qatorli lentada — lentadan keyin; ko'p qatorli to'rda (Yangi kinolar) — shu qatordagi oxirgi kartadan keyin */
  const kpAnchor = card => {
    const g = card.closest('.h5-grid');
    if (!g) return card.closest('.h5-decks') || card.closest('.h5-row');
    if (getComputedStyle(g).display !== 'grid') return g;   // telefonda to'r — gorizontal lenta: panel lentaning ostida
    let last = card;
    for (let n = card.nextElementSibling; n && !n.classList.contains('kp-x') && Math.abs(n.offsetTop - card.offsetTop) < 4; n = n.nextElementSibling) last = n;
    return last;
  };
  function kpOpen(card, m) {
    const old = document.querySelector('.kp-x');
    const prev = old && old.previousElementSibling;
    if (old) old.remove();
    const row = kpAnchor(card), same = prev === row;
    document.querySelectorAll('.is-kp').forEach(c => c.classList.remove('is-kp'));
    card.classList.add('is-kp');
    row.insertAdjacentHTML('afterend', kpHTML(m));
    const x = row.nextElementSibling;
    if (same) x.classList.add('is-in', 'no-anim'); else { void x.offsetHeight; x.classList.add('is-in'); }
    if (!descOk(m)) kpDesc(m).then(d => { const p = x.querySelector('.kp-desc'); if (p && d) p.textContent = d; });
    setTimeout(() => {
      const r = x.getBoundingClientRect(), top = row.getBoundingClientRect().top;
      if (r.bottom > innerHeight || top < 60) scrollBy({ top: Math.min(top - 80, r.bottom - innerHeight + 16), behavior: 'smooth' });
    }, same ? 0 : 300);
  }
  document.addEventListener('click', e => {
    if (!kpOn()) return;
    const tab = e.target.closest('[data-kp-tab]');
    if (tab) {
      const x = tab.closest('.kp-x');
      x.querySelectorAll('[data-kp-tab]').forEach(b => b.classList.toggle('is-on', b === tab));
      x.querySelectorAll('[data-kp-pane]').forEach(p => { p.hidden = p.dataset.kpPane !== tab.dataset.kpTab; });
      return;
    }
    if (e.target.closest('[data-kp-close]')) { kpClose(); return; }
    // barcha kino kartalari: asosiy qatorlar, Yangi kinolar, TOP 10, Kino studiyalar (treylerlar — o'z sahifasiga)
    const card = e.target.closest('#h5Rows .h5-row > .h5-poster[data-id], .h5-grid > .h5-poster[data-id], #h5T10 .h5-poster[data-id], #h5KsRow .h5-ks-c[href*="id="]');
    if (!card || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
    // taxlamda: surishdan keyingi bosish va orqadagi karta panel ochmaydi
    const deck = card.closest('.h5-row.is-stack');
    if (deck && (deck.dataset.drag || card.dataset.pos !== '0')) return;
    const id = +card.dataset.id || +((card.getAttribute('href') || '').match(/[?&]id=(\d+)/) || [])[1];
    const m = MOVIES.find(x => x.id === id);
    if (!m) return;
    e.preventDefault();
    if (card.classList.contains('is-kp')) kpClose(); else kpOpen(card, m);
  }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.querySelector('.kp-x')) kpClose(); });
})();


/* «Janr bo'yicha» — telefonda kartalar dastasi (2026-11-26).
   Oldinda bitta karta; orqasida keyingi 2 tasi o'ngga surilib, kichrayib chiqib turadi. Chapga surilsa (yoki har 3,2 s da o'zi)
   oldingi karta chapga uchib ketadi va orqadagi oldinga chiqadi; o'ngga surilsa — oldingi karta qaytib keladi.
   Barmoq tekkanda avto-aylanish 7 s to'xtaydi; «harakatni kamaytirish» yoqilgan bo'lsa — o'zi aylanmaydi.
   Bo'lim qayta chizilsa ham ishlaydi (har 600 ms da tekshiriladi). Kompyuterda (>760px) — oddiy panjara, tegilmaydi. */
(function () {
  const mq = matchMedia('(max-width: 760px)');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tf = (d, n, dx) => {
    if (d === 0) return [`translateX(${dx}px) rotate(${dx / 40}deg)`, 1, 10];
    if (d === n - 1) return ['translateX(-115%) rotate(-8deg) scale(.9)', 0, 11];          // ketgan karta — chapda, ko'rinmas
    if (d <= 3) return [`translateX(${d * 15}px) scale(${1 - d * .08})`, d === 3 ? 0 : 1 - d * .28, 10 - d];
    return ['translateX(42px) scale(.79)', 0, 1];
  };
  function lay(el) {
    const cards = [...el.children], n = cards.length, a = +el.dataset.a || 0, dx = +el.dataset.dx || 0;
    cards.forEach((c, i) => {
      const d = (i - a + n) % n, [t, o, z] = tf(d, n, d === 0 ? dx : 0);
      c.style.setProperty('--tf', t);
      c.style.transform = t; c.style.opacity = o; c.style.zIndex = z;
      c.style.setProperty('--dim', d === 0 ? 0 : Math.min(.6, d * .18));   // qorong'ilash — qatlam opacity'si (filter animatsiyasi qotirardi)
      c.style.pointerEvents = d === 0 ? '' : 'none';
      c.setAttribute('aria-hidden', d === 0 ? 'false' : 'true');
      c.tabIndex = d === 0 ? 0 : -1;
    });
  }
  const go = (el, step) => { const n = el.children.length; el.dataset.a = ((+el.dataset.a || 0) + step + n) % n; el.dataset.dx = 0; lay(el); };
  function init(el) {
    el.dataset.stack = '1'; el.dataset.a = 0; el._pause = 0; el.classList.add('is-stack'); lay(el);
    let x0 = 0, y0 = 0, dragging = false, moved = false;
    el.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; dragging = true; moved = false; el._pause = Date.now() + 7000; }, { passive: true });
    el.addEventListener('touchmove', e => {
      if (!dragging) return;
      const dx = e.touches[0].clientX - x0, dy = e.touches[0].clientY - y0;
      if (!moved && Math.abs(dy) > Math.abs(dx)) { dragging = false; return; }   // vertikal — sahifa aylanadi
      moved = true; el.classList.add('is-drag'); el.dataset.dx = dx; lay(el);
    }, { passive: true });
    el.addEventListener('touchend', () => {
      if (!dragging) return; dragging = false; el.classList.remove('is-drag');
      const dx = +el.dataset.dx || 0;
      if (dx < -45) go(el, 1); else if (dx > 45) go(el, -1); else { el.dataset.dx = 0; lay(el); }
      el._pause = Date.now() + 7000;
    });
    el.addEventListener('click', e => { if (moved) { e.preventDefault(); moved = false; } }, true);   // surilgandan keyin karta ochilmasin
  }
  function off(el) { el.classList.remove('is-stack'); delete el.dataset.stack; [...el.children].forEach(c => { c.style.cssText = c.style.cssText.replace(/(transform|opacity|z-index|filter|pointer-events|--tf|--dim)[^;]*;?/g, ''); c.removeAttribute('aria-hidden'); c.removeAttribute('tabindex'); }); }
  // Dasta bo'limlari: «Janr bo'yicha» va «Siz uchun Qiziqarli» (2026-11-26). Har birining o'z tanaffusi va vaqti bor.
  const STACKS = '.h5-genres, .h5-fun';
  setInterval(() => {
    document.querySelectorAll(STACKS).forEach(el => {
      if (el.children.length < 3) return;
      if (!mq.matches) { if (el.dataset.stack) off(el); return; }
      if (!el.dataset.stack) init(el);
      if (still || document.hidden || Date.now() < (el._pause || 0) || el.classList.contains('is-drag')) return;
      const r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      const now = Date.now();
      if (!el._t) el._t = now;
      if (now - el._t >= 3200) { el._t = now; go(el, 1); }
    });
  }, 600);
})();
