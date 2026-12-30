/* DezoMax — qidiruv uchun o'zbekcha nomlar (2026-12-30). Ruscha nomli kino o'zbekcha nomi bilan ham topiladi.
   Qator: «ruscha nom=o'zbekcha nom|yana bir nomi». Faqat qidiruvga qo'shiladi — saytda ko'rinadigan nom o'zgarmaydi. */
(() => {
  if (window.dzxUzAlias) return;
  const RAW = `
Холодное сердце=Muzlagan yurak|Muz malikasi
Король Лев=Qirol sher|Sher qirol
Тачки=Mashinalar|Chaqmoq Makvin
Как приручить дракона=Ajdarni qanday o'rgatish|Ajdarho o'rgatuvchisi
История игрушек=O'yinchoqlar tarixi|O'yinchoqlar qissasi
В поисках Немо=Nemoni izlab
В поисках Дори=Dorini izlab
Головоломка=Boshqotirma
Зверополис=Zveropolis|Hayvonlar shahri
Гадкий я=Jirkanch men|Yovuz men
Миньоны=Minyonlar
Ледниковый период=Muzlik davri
Мадагаскар=Madagaskar
Кунг-фу Панда=Kung fu panda
Шрек=Shrek
Кот в сапогах=Etik kiygan mushuk
Корпорация монстров=Maxluqlar korporatsiyasi
Университет монстров=Maxluqlar universiteti
Монстры на каникулах=Maxluqlar ta'tilda
Рататуй=Ratatuy
Вверх=Yuqoriga
Душа=Qalb
Тайна Коко=Koko siri
Энканто=Enkanto
Моана=Moana
Рапунцель Запутанная история=Rapunzel
Русалочка=Suv parisi
Красавица и чудовище=Go'zal va maxluq
Аладдин=Aloddin
Белоснежка и семь гномов=Oppoqoy va yetti gnom
Золушка=Zolushka
Спящая красавица=Uyqudagi go'zal
Книга джунглей=Jungli kitobi
Пиноккио=Pinokkio
Дамбо=Dambo
Бэмби=Bembi
Лило и Стич=Lilo va Stich
Геркулес=Gerakl
Мулан=Mulan
Тарзан=Tarzan
Суперсемейка=Super oila
Ральф=Ralf
ВАЛЛ-И=Valli
Самолеты=Samolyotlar
Феи=Parilar
Тайная жизнь домашних животных=Uy hayvonlarining sirli hayoti
Зверопой=Qo'shiq ayt
Смурфики=Smurflar
Маша и Медведь=Masha va ayiq
Смешарики=Smeshariki
Фиксики=Fiksiklar
Три кота=Uch mushuk
Барбоскины=Barboskinlar
Лунтик и его друзья=Luntik
Свинка Пеппа=Peppa cho'chqacha
Щенячий патруль=Kuchuklar patruli
Губка Боб Квадратные Штаны=Gubka Bob|Sponge Bob
Черепашки-ниндзя=Ninja toshbaqalar
Том и Джерри=Tom va Jerri
Ну, погоди!=Shoshmay tur
Простоквашино=Prostokvashino
Чебурашка=Cheburashka
Винни-Пух=Vinni Pux
Маугли=Maugli
Снежная королева=Qor malikasi
Иван Царевич и Серый Волк=Ivan shahzoda va bo'ri
Три богатыря=Uch bahodir
Гарри Поттер и философский камень=Garri Potter va falsafa toshi
Гарри Поттер и Тайная комната=Garri Potter va maxfiy xona
Гарри Поттер и узник Азкабана=Garri Potter va Azkaban mahbusi
Властелин колец=Uzuklar hukmdori
Хоббит=Xobbit
Хроники Нарнии=Narniya solnomalari
Пираты Карибского моря=Karib dengizi qaroqchilari
Мстители=Qasoskorlar
Человек-паук=O'rgimchak odam
Бэтмен=Betmen
Железный человек=Temir odam
Капитан Америка=Kapitan Amerika
Черная Пантера=Qora qoplon
Трансформеры=Transformerlar
Форсаж=Forsaj|Tezlik va g'azab
Один дома=Uyda yolg'iz
Ночь в музее=Muzeydagi tun
Джуманджи=Jumanji
Парк юрского периода=Yura davri bog'i
Мир юрского периода=Yura davri dunyosi
Звездные войны=Yulduzlar jangi
Матрица=Matritsa
Терминатор=Terminator
Титаник=Titanik
Аватар=Avatar
Интерстеллар=Yulduzlararo
Начало=Ibtido
Назад в будущее=Kelajakka qaytish
Миссия невыполнима=Imkonsiz missiya
Крепкий орешек=Qattiq yong'oq
Челюсти=Akula jag'lari
Маска=Niqob
Чарли и шоколадная фабрика=Charli va shokolad fabrikasi
Алиса в стране чудес=Alisa mo'jizalar mamlakatida
Малефисента=Malefisenta
Дюна=Qumlik
Веном=Venom
Джокер=Joker
Аквамен=Akvamen
Шерлок Холмс=Sherlok Xolms
Великолепный век=Muhtasham yuz yil
Игра престолов=Taxtlar o'yini
Игра в кальмара=Kalmar o'yini
Ход королевы=Qirolicha yurishi`;

  const sn = s => (typeof norm === 'function' ? norm(s) : String(s || '').toLowerCase()).replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const map = new Map();
  for (const line of RAW.trim().split('\n')) {
    const [ru, uz] = line.split('=');
    map.set(sn(ru), uz.split('|').map(sn).join(' | '));
  }
  // nom to'liq mos kelsa yoki davomi qism raqami / «мультфильм» kabi so'z bo'lsa («Вверх тормашками» — boshqa kino)
  const TAIL = new RegExp('^(\\d|(' + ['мультфильм', 'мультсериал', 'фильм', 'сериал', 'все', 'сезон'].map(sn).join('|') + ')( |$))');
  window.dzxUzAlias = m => {
    for (const t of [m.title && m.title.ru, m.title && m.title.uz]) {
      if (!t) continue;
      const w = sn(t).split(' ');
      for (let k = Math.min(w.length, 8); k > 0; k--) {
        const uz = map.get(w.slice(0, k).join(' '));
        if (uz && (k === w.length || TAIL.test(w.slice(k).join(' ')))) return uz;
      }
    }
    return '';
  };
})();
