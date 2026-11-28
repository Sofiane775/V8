'use strict';
/* =========================================================
   Catalogue de librairie (Maktaba Al-Qalam) + couvertures
   ========================================================= */
const low = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[’`]/g, "'");

/* --- Auteur : déduit du titre de la fiche ------------------ */
const AUTHOR_WORDS = /\b(cheikh|cheik|shaykh|chaykh|imam|l'imam|dr|ibn|al|ad|ar|as|at|an|ach|abd|'abd|abu|abou|abdoul|abdullah|abdoullah|muhammad|mohammed|mohammad|muhammed|salih|sulayman|raslan|albani|albani|fawzan|baz|uthaymin|outhaymin|othaymine|qayyim|jawzi|kathir|taymiyya|sa'di|sadi|badr|ruhayli|madkhali|wora|sindi|hilali|suyuti|rajab|hanbali|maqdisi|mundhiri|tawil|kalbi|zahir|dehlawi|busti|humayid|rajihi|jami|harithi|fourayh|chammari|rayss|souhaymi|usaymi|ferkous|qarawy|qassim|hachemi|hazm|andalusi|muzani|wadi'i|mazrou'i|hamad|ahmed)\b/;
const looksLikeAuthor = (s) => s.length < 75 && AUTHOR_WORDS.test(low(s)) && !/^(le|la|les|l'(?!imam)|un|une|des|du|de)\b/.test(low(s).trim());
const CAT_LABEL_ONLY = /^(bilingue.*|ebook|format de poche|mini format)$/i;

function parseCatalogueItem([handle, rawTitle, path, authorOverride]) {
  let t = rawTitle.replace(/\s+/g, ' ').trim();
  const tags = [];
  if (/bilingue|\(fran[cç]ais.?-.?arabe\)|\(ar.?-.?fr\)|\(arabe.?\/.?fran[cç]ais\)|\(fran[cç]ais.?-.?arabe\)/i.test(t)) tags.push('Bilingue');
  if (/\(ebook\)/i.test(t)) tags.push('E-book');
  t = t.replace(/\s*\(ebook\)/i, '')
       .replace(/\s*[-–,]\s*bilingue\s*\([^)]*\)/i, '')
       .replace(/,?\s*bilingue\s*\([^)]*\)/i, '')
       .replace(/\s*\(bilingue[^)]*\)/i, '')
       .trim();
  let author = authorOverride || '';
  if (!author) {
    const parts = t.split(/\s+[-–]\s+/);
    if (parts.length > 1 && looksLikeAuthor(parts[parts.length - 1]) && !CAT_LABEL_ONLY.test(parts[parts.length - 1])) {
      author = parts.pop(); t = parts.join(' - ');
    } else {
      const m = t.match(/^(.{12,}?)(?:,\s*de |,\s*d'après |,\s*par |\s+par |\s+d'après |\s+de (?=(?:cheikh|shaykh|dr)\b))(.+)$/i);
      if (m && looksLikeAuthor(m[2])) { t = m[1].replace(/[,\s]+$/, ''); author = m[2]; }
    }
  }
  author = author.replace(/^(de|par)\s+/i, '').replace(/\s*\((?:fran[cç]ais|ar)[^)]*\)\s*$/i, '').trim();
  return { handle, title: t, author, tags, cover: MAKTABA.img + path + (path.includes('?') ? '&' : '?') + 'width=400', url: MAKTABA.shop + handle };
}

/* --- Catégories -------------------------------------------- */
const CAT_DEFS = [
  ['enfants', 'Enfants', /7\/12|pour les enfants|j'apprends|qui est allah|je n'adore|mon livre des invocations|invocations pour les enfants/],
  ['langue', 'Langue arabe', /tome de medine|lexique|dictionnaire|nouraniya/],
  ['coran', 'Coran et tafsir', /coran|qur'an|quran|tafsir|exegese|juz 'amma|fatiha|rappels coraniques|memorisateur|qour'an/],
  ['priere', 'Prière et adoration', /priere|ablutions|prosternation|zakat|hajj|omra|ramadan|\bjeune\b|dhikr|invocation|adhkar|citadelle|istighfar|demande de pardon/],
  ['famille', 'Femme et famille', /mariage|epou|maris|femme|croyantes|famille|parents|enfants|nouveau-ne|divorce|soeur|menstrues|sangs naturels|\bmere\b|\bpere\b|parente|\bvoile\b/],
  ['fiqh', 'Fiqh', /fiqh|jurisprudence|commerce|usuraire|usure|riba|fatawa|akhdari|manhaj as-salikin|guide destine/],
  ['hadith', 'Hadith', /hadith|riyad|boulough|bukhari|jibril|conseil du prophete/],
  ['aqida', 'ʿAqīda et tawḥīd', /tawhid|croyance|foi|unicite|monotheisme|fondements|principes|quatre bases|quatre regles|kashf|kachf|chubuhat|choubouhat|annulatifs|polytheisme|tahawiyya|wassitiyya|hamawiyyah|noms d'allah|jour dernier|apres la mort|athe|chiites|jahiliyyah|servitude|polytheiste|energies|juifs|chretiens|sorcellerie|rouqyah|mauvais oeil|la ilaha/],
  ['manhaj', 'Sunna et manhaj', /sunna|sounna|predecesseurs|salaf|savants|predication|appel a allah|gouverneurs|verifier les informations|innovations|traditions prophetiques|apprendre sa religion|parure de l'etudiant|ideologies/],
  ['sira', 'Sīra et histoire', /prophete|messager|muhammad|mohammed|mohammad|califes|compagnons|histoire|biographie|epouses|cousins|houssayn|'a'isha|aisha|personnalites|civilisation|medine|mecque|704|idoles|femmes d'exception|recits/],
  ['coeur', 'Cœur et comportement', /./]
];
const CAT_NAME = Object.fromEntries(CAT_DEFS.map(([k, l]) => [k, l]));
function catOfBook(title) {
  const t = low(title).replace(/(a la lumiere|tire\w*|puisee?s?) du (coran|quran)( et de la sou?nn?ah?)?/g, '');
  if (/priere sur le messager|amour d'allah/.test(t)) return 'coeur';
  for (const [k, , re] of CAT_DEFS) if (re.test(t)) return k;
  return 'coeur';
}

let _catalogue = null;
function catalogue() {
  if (_catalogue) return _catalogue;
  const seen = new Map();
  MAKTABA.items.forEach(it => {
    const b = parseCatalogueItem(it);
    b.cat = catOfBook(b.title);
    b.key = norm(b.title + b.author);
    seen.set(norm(b.title), b);
  });
  _catalogue = [...seen.values()];
  _catalogue.forEach((b, i) => { b.i = i; b.q = low(`${b.title} ${b.author} ${CAT_NAME[b.cat]} ${b.tags.join(' ')}`); });
  return _catalogue;
}
const catByHandle = (h) => catalogue().find(b => b.handle === h);
const ownedFromCatalogue = (c) => data.books.find(b => b.handle === c.handle || norm(b.title) === norm(c.title));

/* --- Couverture (image ou couverture générée) -------------- */
const COVER_TONES = ['c-cedar', 'c-brick', 'c-gold', 'c-stone', 'c-ink'];
function coverTone(title) { let h = 0; for (const ch of String(title)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return COVER_TONES[h % COVER_TONES.length]; }
function coverHTML(b, cls = '') {
  const fb = `<span class="cover-fb ${coverTone(b.title)}" aria-hidden="true"><span class="cfb-band"></span><span class="cfb-t">${esc(b.title)}</span>${b.author ? `<span class="cfb-a">${esc(b.author)}</span>` : ''}</span>`;
  const img = b.cover ? `<img src="${esc(b.cover)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onload="this.parentNode.classList.add('loaded')" onerror="this.remove()">` : '';
  return `<span class="cover ${cls}">${fb}${img}</span>`;
}

/* --- Bibliothèque : onglets ------------------------------- */
Object.assign(ui, { catQuery: '', catFilter: 'all', catLimit: 36 });
if (ui.libTab === 'livres') ui.libTab = data.books.length ? 'livres' : 'catalogue';

function renderLibrary() {
  const tabs = seg([['livres', 'Mes livres'], ['catalogue', 'Catalogue'], ['editions', 'Éditions']], ui.libTab, 'lib-tab');
  const sub = ui.libTab === 'catalogue'
    ? `${catalogue().length} livres de ${MAKTABA.name}`
    : `${plural(data.books.length, 'livre')} · ${data.publishers.length} maison${data.publishers.length > 1 ? 's' : ''} d'édition`;
  const act = ui.libTab === 'livres' ? btnHero('add-book', 'Livre') : ui.libTab === 'editions' ? btnHero('add-pub', 'Maison d\'édition') : '';
  const body = ui.libTab === 'livres' ? booksView() : ui.libTab === 'editions' ? publishersView() : catalogueView();
  return hero({ fr: 'Bibliothèque', ar: 'المكتبة', back: `<a class="hero-back" href="#/science">${ic('back')}Science</a>`, sub, extra: tabs, actions: act }) + content(body);
}
VIEWS.bibliotheque = renderLibrary;

function booksView() {
  if (!data.books.length) return `<div class="empty"><p class="empty-t">Ta bibliothèque est vide</p>
    <p class="empty-d">Choisis des livres dans le catalogue de ${MAKTABA.name}, avec leur couverture, ou ajoute un livre à la main.</p>
    <div class="empty-acts"><button class="btn primary" data-action="lib-tab" data-key="catalogue">${ic('library')}Parcourir le catalogue</button>
    <button class="btn" data-action="add-book">${ic('plus')}Ajouter à la main</button></div></div>`;
  const c = { all: data.books.length, toread: 0, reading: 0, read: 0 };
  data.books.forEach(b => c[b.status]++);
  return `
    ${searchBox('book-query', ui.bookQuery, 'Titre, auteur, édition')}
    ${chips([['all', 'Tous', c.all], ['reading', 'En cours', c.reading], ['toread', 'À lire', c.toread], ['read', 'Lus', c.read]], ui.bookFilter, 'book-filter')}
    <ul class="group books" id="book-list">${bookListHTML()}</ul>
    <button class="btn wide ghost-line" data-action="lib-tab" data-key="catalogue">${ic('library')}Ajouter depuis le catalogue</button>`;
}
function bookListHTML() {
  const q = norm(ui.bookQuery);
  const order = { reading: 0, toread: 1, read: 2 };
  const list = data.books
    .filter(b => (ui.bookFilter === 'all' || b.status === ui.bookFilter) && (!q || norm(`${b.title} ${b.author} ${b.publisher}`).includes(q)))
    .sort((a, b) => order[a.status] - order[b.status] || a.title.localeCompare(b.title, 'fr'));
  if (!list.length) return `<li class="row m">Aucun livre ne correspond.</li>`;
  return list.map(b => `<li><button class="row plain book" data-action="open-book" data-id="${b.id}">
    ${coverHTML(b, 'cover-s')}
    <span class="grow">
      <span class="t">${esc(b.title)}</span>
      ${b.author ? `<span class="m">${esc(b.author)}</span>` : ''}
      ${b.publisher ? `<span class="b-pub">${publisherLabel(b.publisher)}</span>` : ''}
      ${b.summary ? `<span class="ex">${esc(b.summary)}</span>` : ''}
    </span>
    <span class="pill pill-${BOOK_PILL[b.status]}">${BOOK_STATUS[b.status]}</span>
  </button></li>`).join('');
}
function openBook(id) {
  const b = data.books.find(x => x.id === id); if (!b) return;
  const statusBtns = Object.entries(BOOK_STATUS).map(([k, l]) =>
    `<button type="button" class="${b.status === k ? 'on' : ''}" data-action="book-status" data-id="${b.id}" data-key="${k}">${l}</button>`).join('');
  openModal(b.title, `
    <div class="book-head">${coverHTML(b, 'cover-l')}
      <div class="book-meta">
        ${b.author ? `<p class="bm-author">${esc(b.author)}</p>` : ''}
        ${b.category && CAT_NAME[b.category] ? `<p class="m">${CAT_NAME[b.category]}</p>` : ''}
        <div class="seg seg-light" role="group" aria-label="Statut">${statusBtns}</div>
        ${b.finishedAt && b.status === 'read' ? `<p class="m">Terminé le ${fmtDate(b.finishedAt)}</p>` : ''}
        ${b.sourceUrl ? `<a class="ext" href="${esc(b.sourceUrl)}" target="_blank" rel="noopener">Voir la fiche sur ${MAKTABA.name} ↗</a>` : ''}
      </div></div>
    <dl class="facts">
      ${b.publisher ? `<dt>Édition</dt><dd>${publisherLabel(b.publisher)}</dd>` : ''}
      ${b.recommendedBy ? `<dt>Recommandé par</dt><dd>${esc(b.recommendedBy)}</dd>` : ''}
    </dl>
    <h3>Résumé</h3><p>${b.summary ? linkify(b.summary) : '<span class="m">Pas encore de résumé. Ajoute le tien avec « Modifier ».</span>'}</p>
    ${b.benefits ? `<h3>Bénéfices (fawāʾid)</h3><p>${linkify(b.benefits)}</p>` : ''}
    <div class="row-actions"><button type="button" class="btn" data-action="edit-book" data-id="${b.id}">${ic('edit')}Modifier</button></div>`);
}
const _bookForm = bookForm;
bookForm = function (id) {
  _bookForm(id);
  const b = id ? data.books.find(x => x.id === id) : null;
  const body = $('#modal .sheet-body'); if (!body) return;
  body.insertAdjacentHTML('beforeend', `<label class="field">Couverture : lien d'une image (facultatif) <input name="cover" type="url" inputmode="url" value="${esc((b && b.cover) || '')}" placeholder="https://…"></label>`);
  const prev = modalSubmit;
  modalSubmit = (fd) => {
    const r = prev(fd);
    if (r === false) return r;
    const cover = String(fd.get('cover') || '').trim();
    const target = id ? data.books.find(x => x.id === id) : data.books[data.books.length - 1];
    if (target) { if (cover) target.cover = cover; else delete target.cover; save(); }
    return r;
  };
};

/* --- Catalogue -------------------------------------------- */
function catalogueList() {
  const q = low(ui.catQuery).trim();
  const words = q.split(/\s+/).filter(Boolean);
  return catalogue().filter(b => (ui.catFilter === 'all' || b.cat === ui.catFilter) && words.every(w => b.q.includes(w)));
}
function catalogueView() {
  const all = catalogue();
  const counts = {}; all.forEach(b => counts[b.cat] = (counts[b.cat] || 0) + 1);
  const items = [['all', 'Tout', all.length], ...CAT_DEFS.map(([k, l]) => [k, l, counts[k] || 0]).filter(x => x[2])];
  return `
    <p class="lead cat-lead">Les livres en français de <a href="${MAKTABA.site}" target="_blank" rel="noopener">${MAKTABA.name}</a>. Touche une couverture pour l'ajouter à ta bibliothèque. Les images s'affichent depuis leur site.</p>
    ${searchBox('cat-query', ui.catQuery, 'Titre, auteur, thème')}
    ${chips(items, ui.catFilter, 'cat-filter')}
    <div id="cat-results">${catalogueGridHTML()}</div>
    <p class="m cat-foot">Liste relevée le ${fmtDate(MAKTABA.date)}. Prix et disponibilités sur le site de la librairie.</p>`;
}
function catalogueGridHTML() {
  const list = catalogueList();
  if (!list.length) return `<p class="empty-d cat-none">Aucun livre ne correspond. Tu peux l'ajouter <button class="link" data-action="add-book">à la main</button>.</p>`;
  const shown = list.slice(0, ui.catLimit);
  return `<p class="m cat-count">${plural(list.length, 'livre')}</p>
    <div class="cat-grid">${shown.map(b => {
      const own = ownedFromCatalogue(b);
      return `<button class="cat-card" data-action="open-cat" data-h="${esc(b.handle)}">
        ${coverHTML(b)}
        ${own ? `<span class="cat-own pill pill-${BOOK_PILL[own.status]}">${BOOK_STATUS[own.status]}</span>` : ''}
        <span class="cat-t">${esc(b.title)}</span>
        ${b.author ? `<span class="cat-a">${esc(b.author)}</span>` : ''}
      </button>`;
    }).join('')}</div>
    ${list.length > shown.length ? `<button class="btn wide" data-action="cat-more">Voir plus <span class="m">(${list.length - shown.length})</span></button>` : ''}`;
}
function refreshCatalogue(animate) {
  const box = $('#cat-results'); if (!box) return;
  box.innerHTML = catalogueGridHTML();
  if (animate) staggerIn(box);
}
function openCatalogueBook(handle) {
  const b = catByHandle(handle); if (!b) return;
  const own = ownedFromCatalogue(b);
  const btns = Object.entries(BOOK_STATUS).map(([k, l]) =>
    `<button type="button" class="btn ${own && own.status === k ? 'primary' : ''}" data-action="cat-add" data-h="${esc(b.handle)}" data-key="${k}">${own && own.status === k ? ic('check') : ''}${l}</button>`).join('');
  openModal(b.title, `
    <div class="book-head">${coverHTML(b, 'cover-l')}
      <div class="book-meta">
        ${b.author ? `<p class="bm-author">${esc(b.author)}</p>` : '<p class="m">Auteur non indiqué</p>'}
        <p class="m">${CAT_NAME[b.cat]}${b.tags.length ? ' · ' + b.tags.join(' · ') : ''}</p>
        <a class="ext" href="${esc(b.url)}" target="_blank" rel="noopener">Voir sur ${MAKTABA.name} ↗</a>
      </div></div>
    <h3>${own ? 'Dans ta bibliothèque' : 'Ajouter à ma bibliothèque'}</h3>
    <div class="cat-actions">${btns}</div>
    ${own ? `<div class="row-actions"><button type="button" class="btn" data-action="open-book" data-id="${own.id}">Ouvrir ma fiche</button></div>` : '<p class="m">Tu pourras ensuite écrire ton résumé et tes bénéfices.</p>'}`);
}
function addFromCatalogue(handle, status) {
  const c = catByHandle(handle); if (!c) return;
  let b = ownedFromCatalogue(c);
  const was = b && b.status;
  if (b) b.status = status;
  else {
    b = { id: uid(), addedAt: todayISO(), title: c.title, author: c.author, publisher: '', status, summary: '', benefits: '', recommendedBy: '',
      cover: c.cover, sourceUrl: c.url, handle: c.handle, category: c.cat };
    data.books.push(b);
  }
  if (status === 'read' && was !== 'read') { b.finishedAt = todayISO(); }
  save(); closeModal();
  if (status === 'read' && was !== 'read') setTimeout(() => celebrate('book', `Lecture de ${b.title}`), 80);
  else toast(was ? `Statut : ${BOOK_STATUS[status]}` : `Ajouté : ${BOOK_STATUS[status]}`);
  if (currentRoute.page === 'bibliotheque' && ui.libTab === 'catalogue') {
    const card = document.querySelector(`.cat-card[data-h="${CSS.escape(handle)}"]`);
    refreshCatalogue(false);
    const nc = document.querySelector(`.cat-card[data-h="${CSS.escape(handle)}"]`);
    if (nc) nc.classList.add('just-added');
  } else render();
}

Object.assign(actions, {
  'lib-tab': (el) => { ui.libTab = el.dataset.key; closeModal(); animateNext = true; render(); },
  'open-cat': (el) => openCatalogueBook(el.dataset.h),
  'cat-add': (el) => addFromCatalogue(el.dataset.h, el.dataset.key),
  'cat-filter': (el) => { ui.catFilter = el.dataset.key; ui.catLimit = 36; document.querySelectorAll('[data-action="cat-filter"]').forEach(c => { c.classList.toggle('on', c === el); c.setAttribute('aria-selected', c === el); }); refreshCatalogue(true); },
  'cat-more': () => { const before = ui.catLimit; ui.catLimit += 36; refreshCatalogue(false); staggerIn($('#cat-results'), before); },
  'book-status': (el) => {
    const b = data.books.find(x => x.id === el.dataset.id); if (!b) return;
    const k = el.dataset.key; if (b.status === k) return;
    const wasRead = b.status === 'read';
    b.status = k; if (k === 'read') b.finishedAt = todayISO();
    save(); closeModal(); render();
    if (k === 'read' && !wasRead) setTimeout(() => celebrate('book', `Lecture de ${b.title}`), 80);
    else toast(`Statut : ${BOOK_STATUS[k]}`);
  }
});
let catTimer;
INPUTS['cat-query'] = (e) => { ui.catQuery = e.target.value; ui.catLimit = 36; clearTimeout(catTimer); catTimer = setTimeout(() => refreshCatalogue(false), 120); };
