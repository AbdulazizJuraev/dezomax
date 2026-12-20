/* Yangi dizayn — 2026-12-20 dan hamma uchun; ?yangi=0 o'chiradi, ?yangi=1 qayta yoqadi. <head> ichida yuklanadi — hammasi sahifa birinchi marta
   chizilishidan OLDIN tayyor bo'ladi, shunda bo'limdan bo'limga o'tganda yuqori qator qayta yuklangandek ko'rinmaydi. */
(function () {
  try {
    var q = new URLSearchParams(location.search).get('yangi'); if (q) localStorage.setItem('dzYangi', q);
    if (localStorage.getItem('dzYangi') === '0') return;
    document.documentElement.classList.add('hbo');
    if (navigator.deviceMemory >= 6 && navigator.hardwareConcurrency >= 8) document.documentElement.classList.add('hbo-blur');   /* blur — faqat kuchli qurilmada, kuchsizi qotmasin */
    document.write('<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Montserrat:wght@200..900&display=swap">'
      + '<link rel="stylesheet" href="css/hbo-preview.css?v=59">'
      + '<link rel="expect" blocking="render" href="#dzxReady">'   /* sahifa to'liq yig'ilguncha eski sahifa ko'rinib turadi */
      + '<script src="js/hbo-preview.js?v=23"><\/script>');
  } catch (e) {}
})();
