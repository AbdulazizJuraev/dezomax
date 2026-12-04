/* DezoMax maqolalari — tools/gen-articles.js shu ro'yxatdan maqola/<slug>.html sahifalarini yasaydi.
   Har bir maqola — o'zimiz yozgan noyob matn (AdSense / Google uchun sifatli kontent).
   body ichida {{kino:ID}} — saytdagi kino kartasi (kino/<sahifa>.html ga havola, posteri bilan),
   {{marvel:slug|Nomi}} — marvel/<slug>.html ga havola. Yangi maqola qo'shsangiz — ro'yxat boshiga qo'ying. */
module.exports = [
  {
    slug: 'marvel-filmlarini-tartib-bilan-korish',
    date: '2026-12-03',
    title: 'Marvel filmlarini qaysi tartibda ko‘rish kerak: to‘liq qo‘llanma (2008–2026)',
    desc: 'Marvel kinoolamining barcha filmlari chiqish tartibida: Temir odamdan «Qasoskorlar: Qiyomat kuni»gacha. Qaysi filmdan boshlash, qaysilarini o‘tkazib yuborish mumkin — maslahatlar.',
    cover: 'marvel',
    tags: ['Marvel', 'Qo‘llanma'],
    body: `
<p>Marvel kinoolami (MCU) — kino tarixidagi eng katta seriya. 2008-yildan beri 40 ga yaqin film chiqdi va ularning ko‘pchiligi bir-biri bilan bog‘langan: bir filmda paydo bo‘lgan qahramon keyingisida asosiy rolga chiqadi, kichik sahna esa yillar o‘tib katta voqeaga aylanadi. Shuning uchun yangi tomoshabin ko‘pincha «qaysi filmdan boshlay?» degan savolga duch keladi. Bu maqolada barcha filmlarni bosqichma-bosqich, chiqish tartibida jamladik va har bir bosqichda nimaga e’tibor berish kerakligini yozdik.</p>

<h2>Nega chiqish tartibida ko‘rish yaxshiroq</h2>
<p>Ba’zi muxlislar filmlarni voqealar xronologiyasi bo‘yicha ko‘rishni maslahat beradi — masalan, Ikkinchi jahon urushi davrida bo‘lib o‘tadigan «Kapitan Amerika: Birinchi qasoskor»dan boshlash. Lekin birinchi marta ko‘rayotgan bo‘lsangiz, <strong>chiqish tartibi</strong> qulayroq: filmlar aynan shu ketma-ketlikda tomoshabinga sir ochib borish uchun yozilgan. Titrlardan keyingi sahnalar ham keyingi filmga ishora qiladi — ularni o‘tkazib yubormang.</p>

<h2>1-bosqich: qahramonlar bilan tanishuv (2008–2012)</h2>
<p>Birinchi bosqichning vazifasi — asosiy qahramonlarni tanishtirib, ularni bitta jamoaga yig‘ish. Hammasi milliarder ixtirochi Toni Stark hikoyasidan boshlanadi.</p>
<ol>
<li>{{marvel:iron-man|Temir odam}} (2008)</li>
<li>{{marvel:the-incredible-hulk|Aql bovar qilmas Xalk}} (2008)</li>
<li>{{marvel:iron-man-2|Temir odam 2}} (2010)</li>
<li>{{marvel:thor|Tor}} (2011)</li>
<li>{{marvel:captain-america-the-first-avenger|Kapitan Amerika: Birinchi qasoskor}} (2011)</li>
<li>{{marvel:the-avengers|Qasoskorlar}} (2012)</li>
</ol>
<p><strong>Maslahat:</strong> vaqtingiz kam bo‘lsa, «Aql bovar qilmas Xalk»ni o‘tkazib yuborish mumkin — keyingi filmlarda Xalk rolini boshqa aktyor ijro etadi va voqealarga ta’siri kichik. Ammo «Temir odam» va «Qasoskorlar» — majburiy.</p>

<h2>2-bosqich: jamoadan keyingi hayot (2013–2015)</h2>
<p>Nyu-Yorkdagi jangdan keyin qahramonlar o‘z muammolari bilan yolg‘iz qoladi. Bu bosqichda koinot kengayadi: kosmosdagi «Galaktika qo‘riqchilari» paydo bo‘ladi, cheksizlik toshlari haqidagi hikoya esa asta-sekin asosiy chiziqqa aylanadi.</p>
<ol>
<li>{{marvel:iron-man-3|Temir odam 3}} (2013)</li>
<li>{{marvel:thor-the-dark-world|Tor 2: Zulmat saltanati}} (2013)</li>
<li>{{marvel:captain-america-the-winter-soldier|Kapitan Amerika: Qish askari}} (2014)</li>
<li>{{marvel:guardians-of-the-galaxy|Galaktika qo‘riqchilari}} (2014)</li>
<li>{{marvel:avengers-age-of-ultron|Qasoskorlar: Altron asri}} (2015)</li>
<li>{{marvel:ant-man|Chumoli-odam}} (2015)</li>
</ol>
<p>Ko‘p tanqidchilar «Qish askari»ni butun seriyaning eng yaxshi filmlaridan biri deb hisoblaydi: u superqahramonlik filmidan ko‘ra josuslik trilleriga yaqin.</p>

<h2>3-bosqich: Cheksizlik dostoni (2016–2019)</h2>
<p>Uchinchi bosqich — o‘n yil davomida qurilgan hikoyaning cho‘qqisi. Qahramonlar o‘zaro bo‘linadi, yangi personajlar — Doktor Streyndj, Qora pantera, O‘rgimchak-odam qo‘shiladi va hammasi Tanos bilan to‘qnashuvga olib keladi.</p>
<ol>
<li>{{marvel:captain-america-civil-war|Kapitan Amerika: Fuqarolar urushi}} (2016)</li>
<li>{{marvel:doctor-strange|Doktor Streyndj}} (2016)</li>
<li>{{marvel:guardians-of-the-galaxy-vol-2|Galaktika qo‘riqchilari 2}} (2017)</li>
<li>{{marvel:spider-man-homecoming|O‘rgimchak-odam: Uyga qaytish}} (2017)</li>
<li>{{marvel:thor-ragnarok|Tor: Ragnarok}} (2017)</li>
<li>{{marvel:black-panther|Qora pantera}} (2018)</li>
<li>{{marvel:avengers-infinity-war|Qasoskorlar: Cheksizlik urushi}} (2018)</li>
<li>{{marvel:ant-man-and-the-wasp|Chumoli-odam va Ari}} (2018)</li>
<li>{{marvel:captain-marvel|Kapitan Marvel}} (2019)</li>
<li>{{marvel:avengers-endgame|Qasoskorlar: Final}} (2019)</li>
<li>{{marvel:spider-man-far-from-home|O‘rgimchak-odam: Uydan uzoqda}} (2019)</li>
</ol>
<p><strong>Muhim:</strong> «Cheksizlik urushi» va «Final» — bitta katta hikoyaning ikki qismi. Ularni ketma-ket ko‘rish eng yaxshi tajriba beradi. «Kapitan Marvel» esa «Final»dan oldin ko‘rilishi kerak — u yerdagi qahramon finalda muhim rol o‘ynaydi.</p>

<h2>4-bosqich: multiolam ochiladi (2021–2022)</h2>
<p>«Final»dan keyin MCU yangi yo‘nalishga o‘tdi: parallel olamlar, yangi qahramonlar avlodi va eski qahramonlarning vidolashuvi.</p>
<ol>
<li>{{marvel:black-widow|Qora beva}} (2021)</li>
<li>{{marvel:shang-chi-and-the-legend-of-the-ten-rings|Shan-Chi va o‘n uzuk afsonasi}} (2021)</li>
<li>{{marvel:eternals|Abadiylar}} (2021)</li>
<li>{{marvel:spider-man-no-way-home|O‘rgimchak-odam: Uyga yo‘l yo‘q}} (2021)</li>
<li>{{marvel:doctor-strange-in-the-multiverse-of-madness|Doktor Streyndj: Jinnilik multiolamida}} (2022)</li>
<li>{{marvel:thor-love-and-thunder|Tor: Muhabbat va momaqaldiroq}} (2022)</li>
<li>{{marvel:black-panther-wakanda-forever|Qora pantera: Vakanda abadiy}} (2022)</li>
</ol>
<p>«Uyga yo‘l yo‘q» — avvalgi O‘rgimchak-odam filmlarini ko‘rganlar uchun ayniqsa qiziqarli: unda turli avlod tomoshabinlari uchun kutilmagan uchrashuvlar bor.</p>

<h2>5-bosqich va undan keyin (2023–2026)</h2>
<ol>
<li>{{marvel:ant-man-and-the-wasp-quantumania|Chumoli-odam va Ari: Kvantomaniya}} (2023)</li>
<li>{{marvel:guardians-of-the-galaxy-vol-3|Galaktika qo‘riqchilari 3}} (2023)</li>
<li>{{marvel:the-marvels|Marvellar}} (2023)</li>
<li>{{marvel:deadpool-and-wolverine|Dedpul va Rosomaxa}} (2024)</li>
<li>{{marvel:captain-america-brave-new-world|Kapitan Amerika: Yangi dunyo}} (2025)</li>
<li>{{marvel:thunderbolts|Momaqaldiroqlar*}} (2025)</li>
<li>{{marvel:the-fantastic-four-first-steps|Fantastik to‘rtlik: Ilk qadamlar}} (2025)</li>
<li>{{marvel:spider-man-brand-new-day|O‘rgimchak-odam: Butunlay yangi kun}} (2026)</li>
<li>{{marvel:avengers-doomsday|Qasoskorlar: Qiyomat kuni}} (premyera — 2026-yil 18-dekabr)</li>
</ol>
<p>«Galaktika qo‘riqchilari 3» bu qahramonlar trilogiyasini chiroyli yakunlaydi, «Dedpul va Rosomaxa» esa kattalar uchun mo‘ljallangan, qo‘pol hazilli film — bolalar bilan ko‘rishdan oldin buni hisobga oling.</p>

<h2>Vaqtingiz kam bo‘lsa: 12 ta asosiy film</h2>
<p>Barcha filmlarni ko‘rishga vaqt yo‘q bo‘lsa, asosiy hikoyani tushunish uchun quyidagilar yetarli: «Temir odam», «Kapitan Amerika: Birinchi qasoskor», «Qasoskorlar», «Qish askari», «Galaktika qo‘riqchilari», «Fuqarolar urushi», «Tor: Ragnarok», «Qora pantera», «Cheksizlik urushi», «Kapitan Marvel», «Final» va «Uyga yo‘l yo‘q».</p>

<h2>Marvel filmlari DezoMax’da</h2>
<p>DezoMax’dagi <a href="marvel.html">Marvel bo‘limida</a> har bir film uchun alohida sahifa bor: rasmiy treyler, aktyorlar, rejissyor, byudjet, kassa yig‘imi va premyera sanasi. Yangi filmlar e’lon qilinishi bilan ro‘yxat yangilanib boradi.</p>
`
  },
  {
    slug: 'sovet-kino-klassikasi',
    date: '2026-12-03',
    title: 'Sovet kinosi klassikasi: albatta ko‘rish kerak bo‘lgan 10 ta film',
    desc: '«Bronenosets Potyomkin»dan «Sherlok Xolms»gacha — kino tarixiga kirgan sovet filmlari, ular nimasi bilan mashhur va DezoMax’da qayerdan ko‘rish mumkin.',
    cover: 18875,
    tags: ['Klassika', 'Ro‘yxat'],
    body: `
<p>Sovet kinosi jahon kino tarixida alohida o‘rin tutadi. Montaj nazariyasi, ovozli kinoning ilk tajribalari, urush haqidagi ta’sirchan dramalar va hozirgacha televizorda takrorlanadigan komediyalar — bularning barchasi o‘sha davrda yaratilgan. DezoMax’dagi klassik filmlar asosan Rossiya davlat kinofondi (Госфильмофонд) va kinostudiyalarning rasmiy kanallaridan olingan. Quyida turli davrlardan 10 ta muhim filmni tanladik.</p>

<h2>1. «Bronenosets Potyomkin» (1925)</h2>
{{kino:18875}}
<p>Sergey Eyzenshteynning bu filmi kino tarixidagi eng ko‘p o‘rganilgan asarlardan biri. 1905-yilgi harbiy kemadagi qo‘zg‘olon haqida hikoya qiladi, ammo mashhurligi syujetidan ko‘ra <strong>montaji</strong> bilan bog‘liq: Odessa zinapoyasidagi sahna kadrlarni bir-biriga ulash orqali tomoshabinda kuchli his uyg‘otishning darsligiga aylangan. Film ovozsiz, lekin bugun ham qiziqarli tomosha qilinadi.</p>

<h2>2. «Aelita» (1924)</h2>
{{kino:18874}}
<p>Yakov Protazanovning «Aelita»si — sovet kinosidagi ilk ilmiy-fantastik filmlardan biri. Aleksey Tolstoy asari asosida Marsga sayohat haqida hikoya qiladi. Filmning konstruktivizm uslubidagi liboslari va dekoratsiyalari keyinchalik ko‘plab fantastik filmlarga ilhom bergan.</p>

<h2>3. «Hayotga yo‘llanma» — «Путевка в жизнь» (1931)</h2>
{{kino:18880}}
<p>Nikolay Ekk filmi sovet kinosidagi birinchi to‘liq metrajli ovozli badiiy filmlardan biri sifatida tarixga kirgan. Fuqarolar urushidan keyin ko‘chada qolgan bolalarni mehnat kommunasida qayta tarbiyalash haqida hikoya qiladi.</p>

<h2>4. «Chapaev» (1934)</h2>
{{kino:19061}}
<p>«Aka-uka Vasilyevlar» taxallusi bilan ishlagan (aslida qarindosh bo‘lmagan) rejissyorlar Georgiy va Sergey Vasilyev suratga olgan «Chapaev» o‘z davrining eng ko‘p tomosha qilingan filmlaridan biri bo‘lgan. Fuqarolar urushi qahramoni Vasiliy Chapaev obrazi shu filmdan keyin xalq latifalarining ham qahramoniga aylangan.</p>

<h2>5. «Darvozabon» — «Вратарь» (1936)</h2>
{{kino:18889}}
<p>Sport haqidagi ilk sovet musiqiy komediyalaridan biri. Tarvuz ortib ketayotgan yigit uchib kelayotgan tarvuzlarni mohirona ushlashi bilan e’tiborga tushadi va futbol jamoasining darvozaboniga aylanadi. Filmdagi qo‘shiq uzoq yillar mashhur bo‘lgan.</p>

<h2>6. «Ivan Grozniy» (1944)</h2>
{{kino:96882910}}
<p>Eyzenshteynning so‘nggi yirik asari — rus podshosi Ivan IV haqidagi ikki seriyali tarixiy drama. Yorug‘lik va soya o‘yini, aktyorlarning teatrga xos ifodali harakatlari va Sergey Prokofyev musiqasi filmni haqiqiy san’at asariga aylantirgan. Ikkinchi seriya yillar davomida ekranga chiqarilmagan va faqat 1958-yilda keng tomoshabinga yetib borgan.</p>

<h2>7. «Yosh gvardiya» (1948)</h2>
{{kino:18911}}
<p>Sergey Gerasimov Aleksandr Fadeyev romani asosida suratga olgan bu film Ikkinchi jahon urushi yillarida fashistlar bosib olgan shaharchadagi yoshlarning yashirin tashkiloti haqida hikoya qiladi. Filmda keyinchalik mashhur bo‘lgan ko‘plab aktyorlar ilk rollarini ijro etgan.</p>

<h2>8. «Odam-amfibiya» — «Человек-амфибия» (1961)</h2>
{{kino:19109}}
<p>Aleksandr Belyayev romani asosidagi bu film chiqqan yili millionlab tomoshabin to‘plagan. Suv ostida nafas ola oladigan yigit Ixtiandr va uning muhabbati haqidagi romantik fantastika suv osti suratlari bilan o‘z davri uchun texnik jihatdan katta yutuq bo‘lgan.</p>

<h2>9. «Malinovkadagi to‘y» — «Свадьба в Малиновке» (1967)</h2>
{{kino:19171}}
<p>Shu nomdagi operetta asosidagi musiqiy komediya. Fuqarolar urushi davridagi qishloqda bo‘lib o‘tadigan kulgili voqealar, esda qoladigan qo‘shiqlar va personajlarning iboralari filmni bir necha avlod uchun sevimli qilgan.</p>

<h2>10. «Sherlok Xolms va doktor Vatson sarguzashtlari» (1979–1986)</h2>
{{kino:19090}}
<p>Igor Maslennikovning telefilmlar seriyasi Artur Konan Doyl qahramonlarining eng yaxshi ekran talqinlaridan biri hisoblanadi. Vasiliy Livanov ijrosidagi Xolms obrazi shu qadar muvaffaqiyatli chiqqanki, Britaniyada ham yuqori baholangan. DezoMax’da «Baskervillar iti», «Agra xazinasi» va «Yigirmanchi asr boshlanadi» qismlarini ko‘rish mumkin.</p>

<h2>Klassik filmlarni qanday tomosha qilish kerak</h2>
<p>Eski filmlarni ko‘rishda bir nechta maslahat foydali: ovozsiz filmlarni katta ekranda va shoshilmasdan ko‘ring — ularda har bir kadr muhim; tarixiy filmlardan oldin o‘sha davr haqida qisqacha o‘qib oling; ikki seriyali filmlarni bir kunda ko‘rishga harakat qiling. Barcha klassik filmlar DezoMax <a href="catalog.html">katalogida</a> yil va janr bo‘yicha saralangan.</p>
`
  },
  {
    slug: 'bolalar-uchun-multfilmlar',
    date: '2026-12-03',
    title: 'Bolalar uchun o‘zbekcha multfilmlar: foydali va xavfsiz tomosha',
    desc: '«Pomidor Do‘ppi», «Bek va Lola» va «Senimi, shoshmay tur!» — bolalar uchun multfilmlar, qaysi yoshga mos, ota-onalarga ekran vaqti bo‘yicha maslahatlar.',
    cover: 5064,
    tags: ['Bolalar', 'Multfilmlar'],
    body: `
<p>Bola uchun multfilm tanlash oson ko‘rinadi, lekin aslida ota-onadan e’tibor talab qiladi. Internetdagi ko‘plab «bolalar» videolari tez almashinuvchi rang-barang kadrlar va baland ovoz bilan diqqatni tortadi, ammo hech narsa o‘rgatmaydi. Yaxshi multfilm esa bolani kuldiradi, ona tilini boyitadi va oddiy hayotiy ko‘nikmalarni o‘yin tarzida tushuntiradi. Quyida DezoMax’dagi bolalar uchun eng yaxshi tanlovlarni jamladik.</p>

<h2>«Pomidor Do‘ppi» — o‘zbek tilidagi quvnoq multserial</h2>
{{kino:5064}}
<p>Quvnoq pomidorcha Do‘ppining sarguzashtlari haqidagi o‘zbek multseriali. Har bir qismda Do‘ppi futbol o‘ynaydi, sayohatga chiqadi, turli kasblar bilan tanishadi yoki do‘stlari bilan muammoni hal qiladi. Qismlar qisqa bo‘lgani uchun kichik yoshdagi bolalar uchun ham qulay. Multserial DezoMax’da rasmiy «Pomidor Do‘ppi» YouTube kanalidan, egasining ruxsati bilan ko‘rsatiladi.</p>
<p>Uzoqroq tomosha kerak bo‘lsa — masalan, safarda — bir nechta qism jamlangan to‘plamlar ham bor:</p>
{{kino:5065}}

<h2>«Bek va Lola» — o‘ynab o‘rganish</h2>
{{kino:5063}}
<p>Aka-singil Bek va Lola haqidagi bu multserialning asosiy afzalligi — tarbiyaviy mazmuni. Qismlarda bolalar gigiyena (qo‘l yuvish, tish tozalash), yo‘l harakati qoidalari, kasblar, bayramlar va do‘stlik haqida bilib oladi. Mavzular bolaning kundalik hayotiga yaqin bo‘lgani uchun ota-ona tomoshadan keyin multfilmdagi voqeani muhokama qilishi mumkin: «Bek ko‘chadan qanday o‘tdi? Sen-chi?»</p>

<h2>«Senimi, shoshmay tur!» — avlodlar sevgan klassika</h2>
{{kino:5062}}
<p>Bo‘ri va Quyon haqidagi bu multfilmni ota-onalar ham, buvalar ham yaxshi biladi. Unda deyarli so‘z yo‘q — hazil harakat va musiqa orqali beriladi, shuning uchun til to‘sig‘i bo‘lmaydi. DezoMax’da 1–16-qismlar bitta videoda jamlangan. Oilaviy tomosha uchun ajoyib tanlov: kattalar bolaligini eslaydi, bolalar esa birinchi marta kuladi.</p>

<h2>Qaysi yoshga nima mos</h2>
<ul>
<li><strong>2–4 yosh:</strong> qisqa qismlar (5–10 daqiqa), sodda syujet, sekin sur’at. «Pomidor Do‘ppi»ning alohida qismlari mos keladi.</li>
<li><strong>4–7 yosh:</strong> tarbiyaviy mazmunli multseriallar — «Bek va Lola» ayni shu yosh uchun. Bola eshitgan qoidalarni hayotda qo‘llashni boshlaydi.</li>
<li><strong>7 yoshdan katta:</strong> kulgili klassika, sarguzasht va oilaviy filmlar. «Senimi, shoshmay tur!» bu yoshda ham qiziqarli.</li>
</ul>

<h2>Ota-onalar uchun 5 ta maslahat</h2>
<ol>
<li><strong>Ekran vaqtini cheklang.</strong> Jahon sog‘liqni saqlash tashkiloti 2–4 yoshli bolalar uchun kuniga 1 soatdan ko‘p bo‘lmagan ekran vaqtini tavsiya qiladi — qanchalik kam bo‘lsa, shunchalik yaxshi.</li>
<li><strong>Birga ko‘ring.</strong> Bola bilan birga ko‘rib, voqealarni muhokama qilish multfilm foydasini bir necha baravar oshiradi.</li>
<li><strong>Uxlashdan oldin ko‘rsatmang.</strong> Yorqin ekran va hayajonli voqealar uyquni qiyinlashtiradi. Yotishdan kamida bir soat oldin ekranni o‘chiring.</li>
<li><strong>Avtomatik ijroni kuzating.</strong> Bir qism tugagach, keyingisi o‘zi boshlanmasin — tomosha qachon tugashini oldindan kelishib oling.</li>
<li><strong>Ona tilidagi kontentni tanlang.</strong> O‘zbek tilidagi multfilmlar bolaning nutqi va so‘z boyligini rivojlantirishga yordam beradi.</li>
</ol>

<h2>DezoMax’da bolalar rejimi</h2>
<p>DezoMax’da faqat bolalarga mos kontent ko‘rsatiladigan bolalar rejimi bor — uni yoqsangiz, kattalar uchun filmlar ro‘yxatlarda ko‘rinmaydi. Barcha multfilmlar <a href="toplam/multfilmlar.html">«Multfilmlar» to‘plamida</a> jamlangan.</p>
`
  },
  {
    slug: 'ozbek-komediyalari',
    date: '2026-12-03',
    title: 'Eng kulgili o‘zbek komediyalari: oila bilan ko‘rish uchun tanlov',
    desc: '«Super kelinchak», «Ichkuyov», «Zamonaviy sovchilar 4», «Xoreograf» va boshqa o‘zbek komediyalari — nima uchun sevimli va kimga mos.',
    cover: 77,
    tags: ['O‘zbek kinosi', 'Komediya'],
    body: `
<p>O‘zbek komediyalari — milliy kinoning eng ko‘p tomosha qilinadigan janri. Ularning siri oddiy: voqealar tanish muhitda — mahallada, to‘yda, qaynona va kelin o‘rtasida, sovchilik paytida bo‘lib o‘tadi, hazil esa har bir oilada uchraydigan holatlardan olinadi. Shuning uchun bunday filmlarni butun oila bilan ko‘rish mumkin. Quyida DezoMax’dagi turli yillarga oid komediyalardan tanlov.</p>

<h2>2000-yillar klassikasi</h2>
<h3>«Super kelinchak» (2008)</h3>
{{kino:68}}
<p>Rejissyor Bahrom Yoqubovning bu filmi 2000-yillar o‘zbek komediyalarining eng tanilganlaridan biri. Bosh rollarda Diana Yagofarova va Adiz Rajabov. Kelinning yangi oiladagi hayoti va oilaviy munosabatlar atrofidagi kulgili vaziyatlar film mazmunining asosini tashkil qiladi.</p>

<h3>«Ichkuyov» (2009)</h3>
{{kino:75}}
<p>Yana Bahrom Yoqubov va o‘sha aktyorlar jamoasi — Adiz Rajabov, Diana Yagofarova, Murod Rajabov. Nomidan ko‘rinib turibdiki, film xotinining uyiga ko‘chib kelgan kuyovning holatlari haqida. Ichkuyovlik o‘zbek jamiyatida doim hazil mavzusi bo‘lib kelgan va film bu mavzuni yengil, kulgili tarzda ochadi.</p>

<h2>Oilaviy komediyalar</h2>
<h3>«Tilim qursin 2»</h3>
{{kino:73}}
<h3>«Oling quda — bering quda»</h3>
{{kino:78}}
<p>Rejissyor Jahongir Ahmedovning bu ikki filmi ham oilaviy komediya janrida. Ayniqsa «Oling quda — bering quda» nomining o‘ziyoq qudachilik va to‘y tashvishlari haqida ekanini bildiradi — bu mavzuda o‘zbek tomoshabini kulmasdan qolmaydi.</p>

<h2>Yangi davr komediyalari</h2>
<h3>«Zamonaviy sovchilar 4» (2022)</h3>
{{kino:77}}
<p>Muhammad Iso Abdulhairov rejissyorligi va bosh rolidagi seriyaning to‘rtinchi qismi. Sovchilar yana bir yosh juftlikni oila qurishga undashga harakat qiladi, ammo qarindoshlar bosimi, turli qarashlar va kutilmagan vaziyatlar ishni chigallashtirib yuboradi. Zamonaviy turmush qurish jarayonidagi kulgili va murakkab holatlar haqida.</p>

<h3>«Xoreograf» (2025)</h3>
{{kino:76}}
<p>Komediya va jangari janrlarini aralashtirgan yangi film. Otabek Mirzaxolov va Sunnat Namozov rejissyorligida, rollarda G‘ayrat Ahmedov, Dilshod Mirzamurodov va boshqalar. Voqealar giyohvand moddalarni chegaradan noqonuniy olib o‘tuvchi guruh va narkobaronning ayyorona usulda qo‘lga olinishi atrofida quriladi — jiddiy mavzu kulgili vaziyatlar orqali hikoya qilinadi.</p>

<h2>Nima uchun o‘zbek komediyalari sevimli</h2>
<ul>
<li><strong>Tanish muhit.</strong> Mahalla, to‘y, oilaviy davra — tomoshabin o‘zini va qo‘shnilarini ekranda ko‘radi.</li>
<li><strong>Sevimli aktyorlar.</strong> Bir aktyorlar jamoasi bir necha filmda birga o‘ynaydi va tomoshabin ular bilan «tanish» bo‘lib qoladi.</li>
<li><strong>Oilaviy tomosha.</strong> Ko‘pchilik komediyalar barcha yoshdagilar uchun mos keladi.</li>
<li><strong>Til.</strong> Jonli so‘zlashuv tili, shevalar va iboralar hazilning katta qismini tashkil qiladi — buni tarjima filmlarda topib bo‘lmaydi.</li>
</ul>

<h2>Yana nimalarni ko‘rish mumkin</h2>
<p>Kulgi yetmasa, <a href="toplam/ozbek-komediya.html">«O‘zbek komediyalari» to‘plamiga</a> va <a href="toplam/konsertlar.html">hajviy konsertlar</a> bo‘limiga kiring — u yerda Avaz Oxun va «Million» jamoasining turli yillardagi konsertlari bor. DezoMax’dagi o‘zbek filmlari mualliflik huquqi egalarining rasmiy YouTube kanallaridan ko‘rsatiladi.</p>
`
  },
  {
    slug: 'vatanparvarlik-filmlari',
    date: '2026-12-03',
    title: 'Real voqealarga asoslangan o‘zbek filmlari: «Snayper», «101 reys», «Tutqunlik»',
    desc: 'Haqiqiy voqealar asosida suratga olingan o‘zbek filmlari: vatan himoyachilari, 11-sentabr kuni o‘zbek uchuvchilari va urush o‘chog‘idan qaytgan insonlar haqida.',
    cover: 90,
    tags: ['O‘zbek kinosi', 'Drama'],
    body: `
<p>So‘nggi yillarda o‘zbek kinosida haqiqiy voqealarga asoslangan filmlar soni ko‘paydi. Ular ko‘ngilochar komediyalardan farqli o‘laroq, tomoshabinni jiddiy mavzular — vatan himoyasi, terrorizm, insonning og‘ir vaziyatdagi tanlovi haqida o‘ylashga undaydi. Quyida DezoMax’da ko‘rish mumkin bo‘lgan shunday filmlarni jamladik.</p>

<h2>«101 reys» (2021)</h2>
{{kino:90}}
<p>Film 2001-yil 11-sentabr kuni Nyu-Yorkda sodir bo‘lgan terroristik hujum paytida havoda bo‘lgan o‘zbek uchuvchilari Z. Saidazimov va B. Asatulloyevlar haqida. O‘sha kuni AQSh havo hududi yopilib, barcha samolyotlarga zudlik bilan qo‘nish buyurilgan edi. Film uchuvchilarning shunday tahlikali vaziyatda qabul qilgan oqilona va qat’iy qarorlarini tasvirlaydi. Biografik drama va triller elementlari uyg‘unlashgan bu film o‘zbek kinosi uchun noodatiy mavzuni ochib bergan.</p>

<h2>«Tutqunlik» (2020)</h2>
{{kino:89}}
<p>Bir necha taqdir parallel hikoya qilinadi: ish izlab Yaqin Sharqqa yo‘l olgan yosh feldsher, turmush o‘rtog‘i ortidan ketgan ayol va «haqiqiy e’tiqod»ni topish umidida urush o‘chog‘iga borgan oila. Film yolg‘on va'dalarga ishonib begona yurtga ketgan insonlar boshiga tushgan fojialar haqida ogohlantiruvchi hikoya sifatida suratga olingan. Mavzusi og‘ir, shuning uchun voyaga yetgan tomoshabinlarga tavsiya qilinadi.</p>

<h2>«Jasur»</h2>
{{kino:81}}
<p>Terrorizmga qarshi kurashda yurt tinchligi va osoyishtaligi uchun jon fido qilgan vatan himoyachilariga bag‘ishlangan film. Real voqealarga asoslangan, rejissyorlari — Bahodir Odilov va Najmiddin G‘ulomov. Harbiy drama janridagi bu film jangovar sahnalar bilan birga qahramonlarning oilasi va shaxsiy hayotini ham ko‘rsatadi.</p>

<h2>«Snayper» (2019)</h2>
{{kino:79}}
<p>Ozod Shams rejissyorligidagi harbiy-jangari serial. Bosh rollarda Ulug‘bek Qodirov, Bonu Nur, Matyoqub Matchonov va Behzod Muhammadkarimov. Serial formatida bo‘lgani uchun qahramonlar xarakteri va ular orasidagi munosabatlar kengroq ochilgan — bir kechada emas, bir necha kun davomida ko‘rish qulay.</p>

<h2>Nega bunday filmlar muhim</h2>
<p>Haqiqiy voqealarga asoslangan filmlar tarixni darslikdan ko‘ra jonliroq yetkazadi. «101 reys» ko‘pchilik bilmagan o‘zbek uchuvchilari jasoratini keng tanitdi, «Tutqunlik» esa yoshlarni xorijdagi «oson pul» va soxta targ‘ibot xavfidan ogohlantiradi. Bunday filmlarni oila bilan — ayniqsa o‘smirlar bilan ko‘rib, keyin muhokama qilish foydali.</p>

<h2>Tomoshabinlar uchun eslatma</h2>
<ul>
<li>Ba’zi filmlarda zo‘ravonlik sahnalari bor — kichik bolalar bilan ko‘rishdan oldin buni hisobga oling.</li>
<li>Film real voqealarga «asoslangan» bo‘lsa ham, badiiy asar sifatida ba’zi sahnalar va personajlar o‘zgartirilgan bo‘lishi mumkin.</li>
<li>Barcha filmlar mualliflik huquqi egalarining rasmiy kanallaridan ko‘rsatiladi.</li>
</ul>
<p>Boshqa o‘zbek filmlari — <a href="toplam/ozbek-filmlari.html">«O‘zbek filmlari» to‘plamida</a>, seriallar esa <a href="toplam/ozbek-seriallari.html">«O‘zbek seriallari»</a> bo‘limida.</p>
`
  },
  {
    slug: 'sekin-internetda-kino-korish',
    date: '2026-12-03',
    title: 'Sekin internetda kino qanday ko‘riladi: 8 ta amaliy maslahat',
    desc: 'Video to‘xtab qolyaptimi? Sekin yoki mobil internetda kino va seriallarni uzilishlarsiz ko‘rish uchun sifat sozlamalari, trafikni tejash va boshqa amaliy maslahatlar.',
    cover: 'tips',
    tags: ['Maslahatlar'],
    body: `
<p>Kino ko‘rayotganda videoning tez-tez to‘xtab, «yuklanmoqda» belgisi aylanib turishi — eng zerikarli holat. Ayniqsa viloyatlarda, mobil internetda yoki kechqurun hamma internetdan foydalanayotgan paytda bu ko‘p uchraydi. Yaxshi xabar shuki, ko‘pincha muammoni internet tarifini o‘zgartirmasdan ham hal qilish mumkin. Quyida eng samarali usullarni jamladik.</p>

<h2>1. Video sifatini qo‘lda pasaytiring</h2>
<p>Bu eng muhim maslahat. Avtomatik rejimda pleyer ba’zan internetingiz ko‘tara olmaydigan yuqori sifatni tanlaydi va video to‘xtab qoladi. Telefon ekranida 480p va 720p o‘rtasidagi farq deyarli sezilmaydi, lekin trafik ikki baravarga yaqin kamayadi. Taxminiy hisob:</p>
<ul>
<li><strong>360p</strong> — taxminan 1 Mbit/s, soatiga ~300–400 MB;</li>
<li><strong>480p</strong> — taxminan 1,5–2 Mbit/s, soatiga ~500–700 MB;</li>
<li><strong>720p</strong> — taxminan 3–5 Mbit/s, soatiga ~1–1,5 GB;</li>
<li><strong>1080p</strong> — taxminan 5–8 Mbit/s, soatiga ~2–3 GB.</li>
</ul>
<p>DezoMax pleyerida sifatni ⚙ (sozlamalar) tugmasi orqali tanlash mumkin.</p>

<h2>2. Videoni biroz oldindan yuklab oling</h2>
<p>Videoni boshlab, 1–2 daqiqa pauzada qoldiring. Bu vaqtda pleyer oldindagi qismni xotiraga yuklab oladi va tomosha uzilishlarsiz boshlanadi. Ayniqsa uzun filmlarda foydali.</p>

<h2>3. Boshqa qurilmalardagi yuklanishlarni to‘xtating</h2>
<p>Uydagi Wi-Fi’dan bir vaqtning o‘zida bir nechta kishi video ko‘rayotgan, telefon ilovalarni yangilayotgan yoki kompyuter katta fayl yuklayotgan bo‘lsa, kinoga tezlik yetmaydi. Telefonda ilovalarning avtomatik yangilanishini faqat tunda yoki qo‘lda yangilanadigan qilib qo‘ying.</p>

<h2>4. Wi-Fi routerga yaqinroq o‘tiring</h2>
<p>Devorlar va masofa Wi-Fi signalini sezilarli kamaytiradi. Agar routeringiz 5 GHz rejimini qo‘llasa, unga yaqin xonada shu tarmoqqa ulaning — u tezroq. Uzoq xonalarda esa 2,4 GHz barqarorroq ishlaydi.</p>

<h2>5. Brauzer o‘rniga ilovadan foydalaning</h2>
<p>Ko‘p ochiq vkladkalar va kengaytmalar brauzerni sekinlashtiradi. DezoMax’ning <a href="ilovalar.html">Android ilovasi</a> yengilroq ishlaydi va telefon resurslarini kamroq sarflaydi.</p>

<h2>6. Eng band soatlardan qoching</h2>
<p>Kechqurun soat 20:00–23:00 oralig‘ida internet tarmog‘i eng ko‘p yuklangan bo‘ladi. Agar imkon bo‘lsa, uzun filmni kunduzi boshlang yoki shu paytda sifatni pastroq qilib ko‘ring.</p>

<h2>7. Mobil internetda trafikni hisoblang</h2>
<p>Mobil tarifda kino ko‘rishdan oldin qolgan trafikni tekshiring. 2 soatlik film 480p sifatda taxminan 1–1,5 GB sarflaydi. Ba’zi operatorlarning tunda yoki ma’lum xizmatlar uchun cheksiz trafik beradigan paketlari bor — ulardan foydalanish arzonroq tushadi.</p>

<h2>8. Brauzer keshi va qurilmani tozalang</h2>
<p>Telefon xotirasi to‘lib qolgan bo‘lsa, video yuklash ham sekinlashadi. Keraksiz fayllarni o‘chiring, brauzerni vaqti-vaqti bilan qayta ishga tushiring.</p>

<h2>DezoMax sekin internet uchun nima qiladi</h2>
<p>Biz saytni sekin internetda ham tez ochilishi uchun doimiy optimallashtiramiz: bosh sahifa faqat kerakli ma’lumotlarni yuklaydi, rasmlar zamonaviy siqilgan formatda beriladi, ko‘p qismi esa foydalanuvchiga yaqin serverlardan (CDN) yetkaziladi. Muammo bo‘lsa, <a href="contacts.html">bizga yozing</a> — har bir xabarni o‘qiymiz.</p>
`
  }
].concat(require('./maqolalar-2.js'));
