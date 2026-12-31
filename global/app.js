/* Dezo Global — dunyo uchun sinov sahifasi. Faqat rasmiy/ochiq litsenziyali videolar (films.json). */
(() => {
  const list = document.getElementById('list'), q = document.getElementById('q'), dlg = document.getElementById('player'),
    frame = document.getElementById('frame'), name = document.getElementById('name');
  let rows = [];
  const el = (tag, props) => Object.assign(document.createElement(tag), props);
  function render() {
    const s = q.value.trim().toLowerCase();
    list.textContent = '';
    for (const r of rows) {
      const items = r.items.filter(x => (x.title + ' ' + r.name).toLowerCase().includes(s));
      if (!items.length) continue;
      const grid = el('div', { className: 'grid' });
      for (const x of items) {
        const card = el('button', { type: 'button', className: 'card' });
        card.append(el('img', { src: `https://i.ytimg.com/vi/${x.id}/hqdefault.jpg`, alt: '', loading: 'lazy' }),
          el('b', { textContent: x.title }), el('small', { textContent: [x.year, x.note].filter(Boolean).join(' · ') }));
        card.onclick = () => play(x);
        grid.append(card);
      }
      list.append(el('h2', { textContent: r.name }), el('p', { textContent: r.about }), grid);
    }
    if (!list.childElementCount) list.append(el('div', { className: 'empty', textContent: 'Nothing found' }));
  }
  function play(x) {
    name.textContent = x.title;
    frame.replaceChildren(el('iframe', { src: `https://www.youtube-nocookie.com/embed/${x.id}?autoplay=1&rel=0&playsinline=1`,
      allow: 'autoplay; fullscreen; encrypted-media; picture-in-picture', allowFullscreen: true, title: x.title }));
    dlg.showModal();
  }
  document.getElementById('close').onclick = () => dlg.close();
  dlg.addEventListener('close', () => frame.replaceChildren());
  q.addEventListener('input', render);
  fetch('films.json').then(r => r.json()).then(d => { rows = d; render(); })
    .catch(() => list.append(el('div', { className: 'empty', textContent: 'Could not load the list. Please reload.' })));
})();
