/* Tavsifdan Telegram post reklamasini olib tashlaydi («obuna bo‘ling», «rasmiy kanalimiz», «reaksiya bosing», @kanal, havola).
   Manba (data-custom) o‘zgarmaydi — faqat saytga va Google'ga chiqadigan nusxa tozalanadi. 2026-12-12 */
const PROMO = new RegExp([
  String.raw`(?:rasmiy\s+)?kanal(?:imiz|larimiz)`,
  String.raw`kanal(?:ga|imizga)?\s+(?:obuna|ulan|a['‘’ʻ]?zo)`,
  String.raw`kanalni\s+kuzatib`,
  String.raw`(?:shu|endi)\s+(?:telegram\s+)?kanalda`,
  String.raw`telegram\s+kanal`,
  String.raw`(?:premium\s+)?kanalda\s+tomosha`,
  String.raw`^[^\p{L}\p{N}]*kanal\s*[:|}]`,
  String.raw`obuna\s+bo['‘’ʻ]?l`,
  String.raw`(?:qancha|har\s+[hx]il)\s+(?:ko['‘’ʻ]?p\s+)?reaksiya`,
  String.raw`reaksiya(?:lar)?\s+(?:qancha|bos|bildir|qoldir|kutib|esdan)`,
  String.raw`yoqsa\s+reaksiya`,
  String.raw`do['‘’ʻ]?stlaringizga\s+(?:ham\s+)?ulashing`,
  String.raw`d[oöѳ]['‘’ʻ]?st+lar\S*\s+(?:(?:ham|xam)\s+)?ulashing`,
  String.raw`reaksiyani\s+bos`,
  String.raw`\d+\+?\s*reaksiya`,
  String.raw`reaksiya\s*[—–-]?\s*\d+%?`,
  String.raw`(?:tg|bizning)\s+kanal`,
  String.raw`kanalga\s+qo['‘’ʻ]?shil`,
  String.raw`yoqsa\s+(?:1\s*ta|bitta)`,
  String.raw`kerakli\s+kanal`,
  String.raw`подпис(?:ывайтесь|аться|ыватьс|ка на)`,
  String.raw`(?:https?:\/\/|t\.me\/)\S+`,
  String.raw`(?<![\w.])@[A-Za-z0-9_]{4,}`,
].join('|'), 'iu');
// bo'lak chegaralari: yangi qator, gap oxiri, «|», emoji (Telegram postlarida tinish belgisi o'rnida turadi)
const SPLIT = /(\n+|(?<=[.!?…])\s+|\s*\|\s*|(?:[\p{Extended_Pictographic}\u{FE0F}\u{200D}]\s*)+)/u;

function cleanDesc(value) {
  const text = String(value == null ? '' : value);
  if (!PROMO.test(text) && !text.split(SPLIT).some(p => p && PROMO.test(p))) return text;
  const out = text.split(SPLIT).map((part, i) => {
    if (i % 2 || !part) return part;            // toq indekslar — ajratkichlar
    const m = part.match(PROMO);
    if (!m) return part;
    // reklama oldidan mazmunli matn bo'lsa — o'sha qoladi
    const head = part.slice(0, m.index).replace(/[^\p{L}\p{N})»"”!?.]+$/u, '');
    return (head.match(/\p{L}/gu) || []).length >= 25 ? head : '';
  }).join('');
  return out.replace(/[ \t]{2,}/g, ' ').replace(/\s*\|\s*(?=\||$)/g, '').replace(/(\n\s*){3,}/g, '\n\n').trim();
}

module.exports = { cleanDesc, PROMO };
