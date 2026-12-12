/* ============================================================
   DezoMax — «Siz uchun Qiziqarli» bo'limi (2026-11-22: Audio Kitoblar o'rniga Oshxona, Ilm-fan, Sayohat, Avto) (qiziqarli.html, bosh sahifadagi qator). 2026-11-21
   Har bo'lim — kanallari. Videolar kanalning o'zidan, YouTube pleyerida ko'rsatiladi
   (ko'rishlar, layklar va reklama daromadi kanal egasida). Shortslar chiqmaydi: kanalning faqat uzun videolari
   (UULF… pleylisti) olinadi.
   Karta rasmi: images/fun/<key>.webp (gameplay 420x600, qolganlari 600x600).
   Ro'yxat: dezomax.uz/_yt/feed?ch=UC…,UC… (cloudflare/site/worker.js — YouTube RSS, 30 daqiqa kesh).
   Kanal qo'shish: { id: 'UC…', name: '…' } — id kanal sahifasidagi «channel_id».
   ============================================================ */
const FUN_SECTIONS = [
  {
    key: 'gameplay', uz: 'Gameplaylar', ru: 'Геймплеи', c1: '#A78BFA', c2: '#DDD6FE',
    sub: ['O‘zbekcha va dunyo o‘yinlari', 'Прохождения игр'],
    icon: '<rect x="2.5" y="7" width="19" height="11" rx="5.5"/><path d="M7.5 10.5v4M5.5 12.5h4"/><circle cx="15.5" cy="11.5" r=".9"/><circle cx="17.8" cy="13.8" r=".9"/>',
    ch: [
      // 2026-11-23: faqat FEZOT (egasidan ruxsat olingan); rasm — kanalning avatari (images/fun/fezot.webp)
      { id: 'UCxIDGzyWz-leezRPIIQnAkQ', name: 'FEZOT', av: 'images/fun/fezot.webp', ban: 'images/fun/fezot-banner.webp',
        all: 'data/fun-fezot.json',   // barcha videolar/shorts/jonli — tools/fetch-fun-all.js
        title: 'Fezot', color: '#E040FB', handle: '@FEZOT', subs: ['722 ming obunachi', '722 тыс. подписчиков'], url: 'https://www.youtube.com/@FEZOT', vf: true },
      // FEZOT'ning ikkinchi kanali (jonli efirlar) — 2026-11-23 qo'shildi; YouTube'da tasdiqlanmagan (vf yo'q)
      { id: 'UCHHXVY9x-9oq5l5TyQFaKqg', name: 'FEZOT LIVE', av: 'images/fun/fezotlive.webp', ban: 'images/fun/fezotlive-banner.webp',
        all: 'data/fun-fezotlive.json',
        title: 'Fezot Live', handle: '@FEZOTLIVE', subs: ['178 ming obunachi', '178 тыс. подписчиков'], url: 'https://www.youtube.com/@FEZOTLIVE' }
    ]
  },
  {
    key: 'podcast', uz: 'Podcast', ru: 'Подкасты', c1: '#FB7185', c2: '#FECDD3',
    sub: ['O‘zbekcha suhbatlar', 'Узбекские подкасты'],
    icon: '<rect x="9" y="2.5" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5v4M8.5 21.5h7"/>',
    ch: [
      // 2026-11-23: faqat NmaGap (foydalanuvchi so'rovi — kanal adminlariga ko'rsatish uchun), FEZOT'dagidek kanal sahifasi; qolgan podkastlar olib tashlandi
      { id: 'UC0iyxdzqjDgajBX8KJBhd7Q', name: 'NmaGap', av: 'images/fun/nmagap.webp', ban: 'images/fun/nmagap-banner.webp',
        all: 'data/fun-nmagap.json',
        title: 'NmaGap', handle: '@nmagap', subs: ['24,3 ming obunachi', '24,3 тыс. подписчиков'], url: 'https://www.youtube.com/@nmagap' }
    ]
  },
  {
    key: 'animals', uz: 'National Animals', ru: 'Мир животных', c1: '#FBBF24', c2: '#FDE68A',
    sub: ['Hayvonot olami haqida', 'Дикая природа'],
    icon: '<circle cx="6" cy="9.5" r="1.8"/><circle cx="10" cy="5.8" r="1.8"/><circle cx="14" cy="5.8" r="1.8"/><circle cx="18" cy="9.5" r="1.8"/><path d="M12 11c-3 0-5.5 3.6-5.5 6.2 0 1.6 1.3 2.3 2.8 2.3 1.2 0 1.8-.6 2.7-.6s1.5.6 2.7.6c1.5 0 2.8-.7 2.8-2.3C17.5 14.6 15 11 12 11z"/>',
    ch: [
      { id: 'UCDPk9MG2RexnOMGTD-YnSnA', name: 'Nat Geo Animals', logo: 'images/fun/ch-UCDPk9MG2RexnOMGTD-YnSnA.webp' },
      { id: 'UCwmZiChSryoWQCZMIQezgTg', name: 'BBC Earth', logo: 'images/fun/ch-UCwmZiChSryoWQCZMIQezgTg.webp' },
      { id: 'UCXVCgDuD_QCkI7gTKU7-tpg', name: 'Nat Geo Kids', logo: 'images/fun/ch-UCXVCgDuD_QCkI7gTKU7-tpg.webp' },
      { id: 'UCO_DaPp4ifhMAmiyybSLx9w', name: 'BBC Earth Kids', logo: 'images/fun/ch-UCO_DaPp4ifhMAmiyybSLx9w.webp' }
    ]
  },
  {
    key: 'music', uz: 'Music', ru: 'Музыка', c1: '#60A5FA', c2: '#BFDBFE',
    sub: ['Yangi o‘zbek qo‘shiqlari', 'Новые узбекские песни'],
    icon: '<path d="M9 18V5.5l11-2V16"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
    ch: [
      { id: 'UCkaUg9b9LplVoJdx1JwwyOg', name: 'NevoMusic', logo: 'images/fun/ch-UCkaUg9b9LplVoJdx1JwwyOg.webp' },
      { id: 'UCrwGAQfaJhRapPETC-la2pQ', name: 'Yulduz Usmonova', logo: 'images/fun/ch-UCrwGAQfaJhRapPETC-la2pQ.webp' },
      { id: 'UCBTkFkZUXfuPKisU6kZdn5A', name: 'Ozoda', logo: 'images/fun/ch-UCBTkFkZUXfuPKisU6kZdn5A.webp' },
      { id: 'UCh9shDtuxe5Wyp5W4E1715A', name: 'Jaloliddin Ahmadaliyev', logo: 'images/fun/ch-UCh9shDtuxe5Wyp5W4E1715A.webp' },
      { id: 'UC4O88FyMTPqFckXLhvdDeTg', name: 'Ulug‘bek Rahmatullayev', logo: 'images/fun/ch-UC4O88FyMTPqFckXLhvdDeTg.webp' }
    ]
  },
  {
    key: 'oshxona', uz: 'Oshxona', ru: 'Кухня', c1: '#FB923C', c2: '#FED7AA',
    sub: ['Taomlar va retseptlar', 'Рецепты и блюда'],
    ch: []   // 2026-11-25: foydalanuvchi o'zi kanal beradi — hozircha bo'sh
  },
  {
    key: 'ilm', uz: 'Ilm-fan', ru: 'Наука', c1: '#22D3EE', c2: '#A5F3FC',
    sub: ['Kosmos, texnologiya, faktlar', 'Космос, технологии, факты'],
    ch: []   // 2026-11-25: foydalanuvchi o'zi kanal beradi — hozircha bo'sh
  },
  {
    key: 'sayohat', uz: 'Sayohat', ru: 'Путешествия', c1: '#A3E635', c2: '#D9F99D',
    sub: ['O‘zbekiston va dunyo', 'Узбекистан и мир'],
    ch: []   // 2026-11-25: foydalanuvchi o'zi kanal beradi — hozircha bo'sh
  },
  {
    key: 'avto', uz: 'Avto', ru: 'Авто', c1: '#818CF8', c2: '#C7D2FE',
    sub: ['Mashina sharhlari', 'Обзоры авто'],
    ch: []   // 2026-11-25: foydalanuvchi o'zi kanal beradi — hozircha bo'sh
  }
];
