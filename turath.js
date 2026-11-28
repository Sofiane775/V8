'use strict';
/* =========================================================
   Turath — le patrimoine
   · Calendrier de la Sunna (date hégirienne Umm al-Qurā)
   · Cursus des mutūn (parcours traditionnel de l'étudiant)
   · Colophon « تمّ بحمد الله » et khawātim (achèvements)
   ========================================================= */

NORMALIZERS.push((d) => { if (!Array.isArray(d.milestones)) d.milestones = []; });
NORMALIZERS[NORMALIZERS.length - 1](data);

/* ---------- Date hégirienne ---------- */
const HIJRI_MONTHS = ['Muḥarram', 'Ṣafar', 'Rabīʿ al-awwal', 'Rabīʿ ath-thānī', 'Jumādā al-ūlā', 'Jumādā al-ākhira', 'Rajab', 'Shaʿbān', 'Ramaḍān', 'Shawwāl', 'Dhū al-Qaʿda', 'Dhū al-Ḥijja'];
function hijriParts(date) {
  try {
    const f = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric' });
    const p = Object.fromEntries(f.formatToParts(date).map(x => [x.type, x.value]));
    return { d: parseInt(p.day, 10), m: parseInt(p.month, 10), y: parseInt(p.year, 10) };
  } catch (e) { return null; }
}
const hijriFr = (date) => { const h = hijriParts(date); return h ? `${h.d} ${HIJRI_MONTHS[h.m - 1]} ${h.y}` : ''; };
function hijriAr(date) {
  try { return new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', { day: 'numeric', month: 'long', year: 'numeric' }).format(date); } catch (e) { return ''; }
}

/* ---------- Jours de la Sunna ----------
   Uniquement ce qui est établi dans la Sunna : jeûne du lundi et du jeudi,
   jours blancs, ʿĀshūrāʾ (et le 9), ʿArafa, les dix jours de Dhū al-Ḥijja,
   Ramaḍān, les six jours de Shawwāl, le vendredi. */
function sunnahDay(date) {
  const h = hijriParts(date); if (!h) return [];
  const wd = date.getDay(), out = [];
  const add = (key, title, detail, kind, link) => out.push({ key, title, detail, kind, link });
  const forbiddenFast = (h.m === 10 && h.d === 1) || (h.m === 12 && h.d >= 10 && h.d <= 13);
  if (h.m === 9) add('ramadan', `Ramaḍān, jour ${h.d}`, h.d >= 21 ? 'Les dix dernières nuits : recherche Laylat al-Qadr.' : 'Le mois du jeûne et du Coran.', 'big');
  if (h.m === 10 && h.d === 1) add('fitr', 'ʿĪd al-Fiṭr', 'Jour de fête : pas de jeûne ce jour.', 'big');
  if (h.m === 10 && h.d >= 2) add('shawwal', 'Les six jours de Shawwāl', 'Jeûner six jours de Shawwāl après Ramaḍān.', 'fast');
  if (h.m === 12 && h.d <= 8) add('dhulhijja', 'Les dix jours de Dhū al-Ḥijja', 'Les meilleurs jours de l\'année : multiplie les bonnes œuvres et le dhikr.', 'big');
  if (h.m === 12 && h.d === 9) add('arafa', 'Jour de ʿArafa', 'Jeûne recommandé pour celui qui n\'accomplit pas le ḥajj.', 'big');
  if (h.m === 12 && h.d === 10) add('adha', 'ʿĪd al-Aḍḥā', 'Jour de fête et du sacrifice : pas de jeûne ce jour.', 'big');
  if (h.m === 12 && h.d >= 11 && h.d <= 13) add('tashriq', 'Jours de Tashrīq', 'Jours de manger, de boire et d\'évoquer Allah : pas de jeûne.', 'big');
  if (h.m === 1 && h.d === 9) add('tasua', 'Tāsūʿāʾ (9 Muḥarram)', 'Jeûner le 9 avec le 10.', 'fast');
  if (h.m === 1 && h.d === 10) add('ashura', 'ʿĀshūrāʾ (10 Muḥarram)', 'Jeûne recommandé.', 'big');
  if (h.d >= 13 && h.d <= 15 && h.m !== 9 && !forbiddenFast) add('bid', `Jour blanc (${h.d} ${HIJRI_MONTHS[h.m - 1]})`, 'Jeûner les 13, 14 et 15 du mois hégirien.', 'fast');
  if ((wd === 1 || wd === 4) && h.m !== 9 && !forbiddenFast) add(wd === 1 ? 'mon' : 'thu', wd === 1 ? 'Lundi' : 'Jeudi', 'Jeûne surérogatoire de la Sunna.', 'week');
  if (wd === 5) add('jumua', 'Jumuʿa', 'Lis sourate al-Kahf et multiplie les prières sur le Prophète ﷺ.', 'week', '#/lire/18');
  return out;
}
function upcomingSunnah(days = 75) {
  const list = []; let last = '';
  for (let i = 1; i <= days; i++) {
    const d = new Date(); d.setDate(d.getDate() + i);
    for (const ev of sunnahDay(d)) {
      if (ev.kind === 'week') continue;
      if (ev.key === last) continue;
      list.push({ ...ev, date: d });
    }
    const ks = sunnahDay(d).filter(e => e.kind !== 'week').map(e => e.key);
    last = ks.length ? ks[ks.length - 1] : '';
  }
  return list;
}
const KIND_ICON = { big: 'star', fast: 'moon', week: 'sun' };

function renderCalendar() {
  const now = new Date(), h = hijriParts(now);
  const today = sunnahDay(now);
  const tm = new Date(); tm.setDate(tm.getDate() + 1);
  const tomorrow = sunnahDay(tm).filter(e => e.kind !== 'week' || e.key !== 'jumua');
  const up = upcomingSunnah();
  const row = (e, when) => `<li class="row cal-row k-${e.kind}">
      <span class="row-ico${e.kind === 'big' ? ' ico-gold' : ''}">${ic(KIND_ICON[e.kind] || 'sun')}</span>
      <span class="grow"><span class="t">${esc(e.title)}</span><span class="m">${esc(e.detail)}</span></span>
      ${when ? `<span class="cal-when">${when}</span>` : ''}${e.link ? `<a class="btn small" href="${e.link}">Lire</a>` : ''}</li>`;
  return hero({
    fr: 'Calendrier', ar: 'التقويم', back: `<a class="hero-back" href="#/accueil">${ic('back')}Accueil</a>`,
    sub: h ? `${h.d} ${HIJRI_MONTHS[h.m - 1]} ${h.y} H` : '',
    extra: `<p class="hero-hijri" lang="ar" dir="rtl">${esc(hijriAr(now))}</p>`
  }) + content(`
    <section class="block first">
      <div class="block-head"><h2>Aujourd'hui</h2></div>
      ${today.length ? `<ul class="group">${today.map(e => row(e)).join('')}</ul>` : `<div class="card soft"><p class="m">Pas de jour particulier aujourd'hui.</p></div>`}
    </section>
    ${tomorrow.length ? `<section class="block"><div class="block-head"><h2>Demain</h2><span class="m">pense à ton intention dès ce soir</span></div><ul class="group">${tomorrow.map(e => row(e)).join('')}</ul></section>` : ''}
    <section class="block">
      <div class="block-head"><h2>Prochains jours de la Sunna</h2></div>
      <ul class="group">${up.slice(0, 14).map(e => row(e, `${e.date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}<small>${esc(hijriFr(e.date).replace(/ \d+$/, ''))}</small>`)).join('') || '<li class="row m">Rien dans les semaines à venir.</li>'}</ul>
    </section>
    <p class="m pad">Dates selon le calendrier Umm al-Qurā : elles peuvent différer d'un jour de l'observation de la lune dans ton pays. Pour Ramaḍān et les fêtes, suis l'annonce de ta communauté.</p>`);
}
VIEWS.calendrier = renderCalendar;
TODAY_ROWS.unshift(() => {
  const now = new Date(), t = sunnahDay(now).filter(e => e.key !== 'jumua' || true);
  const tm = new Date(); tm.setDate(tm.getDate() + 1);
  const next = sunnahDay(tm).find(e => e.kind === 'fast' || e.key === 'mon' || e.key === 'thu' || e.key === 'arafa' || e.key === 'ashura');
  const e = t.find(x => x.kind === 'big') || t.find(x => x.kind === 'fast') || t[0];
  if (e) return `<a class="row plain" href="#/calendrier"><span class="row-ico ico-gold">${ic(KIND_ICON[e.kind])}</span><span class="grow"><span class="t">${esc(e.title)}</span><span class="m">${esc(e.detail)}</span></span>${ic('chevron', 'chev')}</a>`;
  if (next) return `<a class="row plain" href="#/calendrier"><span class="row-ico ico-gold">${ic('moon')}</span><span class="grow"><span class="t">Demain : ${esc(next.title.toLowerCase())}</span><span class="m">${esc(next.detail)}</span></span>${ic('chevron', 'chev')}</a>`;
  return '';
});

/* ---------- Cursus des mutūn ---------- */
const CURSUS = [
  { id: 'aqida', name: 'ʿAqīda', ar: 'العقيدة', texts: [
    ['Al-Uṣūl ath-Thalātha', 'Muḥammad ibn ʿAbd al-Wahhāb'],
    ['Al-Qawāʿid al-Arbaʿ', 'Muḥammad ibn ʿAbd al-Wahhāb'],
    ['Kashf ash-Shubuhāt', 'Muḥammad ibn ʿAbd al-Wahhāb'],
    ['Kitāb at-Tawḥīd', 'Muḥammad ibn ʿAbd al-Wahhāb'],
    ['Al-ʿAqīda al-Wāsiṭiyya', 'Ibn Taymiyya'],
    ['Al-ʿAqīda aṭ-Ṭaḥāwiyya', 'Abū Jaʿfar aṭ-Ṭaḥāwī']] },
  { id: 'manhaj', name: 'Sunna et manhaj', ar: 'السنة والمنهج', texts: [
    ['Uṣūl as-Sunna', 'L\'imam Aḥmad ibn Ḥanbal'],
    ['Sharḥ as-Sunna', 'Al-Barbahārī'],
    ['Ḥilyat Ṭālib al-ʿIlm', 'Bakr Abū Zayd']] },
  { id: 'hadith', name: 'Ḥadīth', ar: 'الحديث', texts: [
    ['Al-Arbaʿūn an-Nawawiyya', 'An-Nawawī'],
    ['ʿUmdat al-Aḥkām', 'ʿAbd al-Ghanī al-Maqdisī'],
    ['Bulūgh al-Marām', 'Ibn Ḥajar al-ʿAsqalānī'],
    ['Riyāḍ aṣ-Ṣāliḥīn', 'An-Nawawī']] },
  { id: 'fiqh', name: 'Fiqh', ar: 'الفقه', texts: [
    ['Shurūṭ aṣ-Ṣalāt wa Arkānuhā wa Wājibātuhā', 'Muḥammad ibn ʿAbd al-Wahhāb'],
    ['Ādāb al-Mashy ilā aṣ-Ṣalāt', 'Muḥammad ibn ʿAbd al-Wahhāb'],
    ['Manhaj as-Sālikīn', 'ʿAbd ar-Raḥmān as-Saʿdī'],
    ['ʿUmdat al-Fiqh', 'Ibn Qudāma']] },
  { id: 'usul', name: 'Uṣūl et muṣṭalaḥ', ar: 'الأصول والمصطلح', texts: [
    ['Al-Manẓūma al-Bayqūniyya', 'Al-Bayqūnī'],
    ['Nukhbat al-Fikar', 'Ibn Ḥajar al-ʿAsqalānī'],
    ['Al-Uṣūl min ʿIlm al-Uṣūl', 'Ibn ʿUthaymīn']] },
  { id: 'quran', name: 'Coran et tajwid', ar: 'القرآن والتجويد', texts: [
    ['Tuḥfat al-Aṭfāl', 'Sulaymān al-Jamzūrī'],
    ['Al-Muqaddima al-Jazariyya', 'Ibn al-Jazarī'],
    ['Tafsīr as-Saʿdī', 'ʿAbd ar-Raḥmān as-Saʿdī']] }
];
const programByTitle = (t) => data.programs.find(p => norm(p.title) === norm(t));
function renderCursus() {
  const all = CURSUS.flatMap(c => c.texts), started = all.filter(t => programByTitle(t[0])).length;
  const done = all.filter(t => { const p = programByTitle(t[0]); return p && p.lessons.length && progOf(p).done === progOf(p).total; }).length;
  return hero({
    fr: 'Cursus des mutūn', ar: 'المتون', back: `<a class="hero-back" href="#/science">${ic('back')}Science</a>`,
    sub: `${started} commencé${started > 1 ? 's' : ''} · ${done} achevé${done > 1 ? 's' : ''} sur ${all.length} textes`
  }) + content(`
    <p class="lead">Les textes de base que l'on étudie traditionnellement, du plus court au plus long, dans chaque discipline. L'ordre est indicatif : suis le conseil de ton enseignant.</p>
    ${CURSUS.map(c => `<section class="block">
      <div class="block-head"><h2>${c.name}</h2><span class="cursus-ar" lang="ar">${c.ar}</span></div>
      <ul class="group">${c.texts.map(([t, a], i) => {
        const p = programByTitle(t), pr = p ? progOf(p) : null, fin = pr && pr.total && pr.done === pr.total;
        return `<li class="row cursus-row${fin ? ' fin' : ''}">
          <span class="lvl">${i + 1}</span>
          <span class="grow"><span class="t">${esc(t)}</span><span class="m">${esc(a)}${pr ? ` · ${pr.done}/${pr.total} leçons` : ''}</span></span>
          ${p ? (fin ? `<a class="pill pill-ok" href="#/programmes/${p.id}">${ic('check')}Achevé</a>` : `<a class="ring sm" style="--p:${pr.pct}" href="#/programmes/${p.id}" aria-label="Ouvrir"><span>${Math.round(pr.pct * 100)}%</span></a>`)
            : `<button class="btn small" data-action="cursus-start" data-t="${esc(t)}" data-a="${esc(a)}">${ic('plus')}Étudier</button>`}
        </li>`;
      }).join('')}</ul></section>`).join('')}`);
}
VIEWS.cursus = renderCursus;
NAV_OF.cursus = 'science'; NAV_OF.calendrier = 'accueil';
actions['cursus-start'] = (el) => programForm(null, { title: el.dataset.t, author: el.dataset.a });

/* ---------- Colophon et khawātim ---------- */
function celebrate(type, label) {
  const now = new Date();
  data.milestones.unshift({ id: uid(), type, label, date: todayISO(), hijri: hijriFr(now) });
  if (data.milestones.length > 500) data.milestones.length = 500;
  save();
  openModal('Achèvement', `
    <div class="khatm">
      <div class="voussoir"></div>
      <p class="col-ar" lang="ar">تَمَّ بِحَمْدِ اللَّهِ</p>
      <p class="col-what">${esc(label)}</p>
      <p class="col-date"><span lang="ar" dir="rtl">${esc(hijriAr(now))}</span><span>${now.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}</span></p>
      <div class="col-orn" aria-hidden="true"><i></i><i></i><i></i></div>
      <p class="col-dua" lang="ar" dir="rtl">اللَّهُمَّ انْفَعْنِي بِمَا عَلَّمْتَنِي، وَعَلِّمْنِي مَا يَنْفَعُنِي، وَزِدْنِي عِلْمًا</p>
      <p class="m">« Ô Allah, fais-moi profiter de ce que Tu m'as appris, apprends-moi ce qui m'est utile, et augmente-moi en science. » Rapporté par at-Tirmidhī et Ibn Mājah.</p>
      <div class="voussoir"></div>
    </div>`);
}
const MILESTONE_ICON = { surah: 'quran', program: 'layers', book: 'library' };
function milestonesHTML(limit = 5) {
  if (!data.milestones.length) return '';
  return `<section class="block">
    <div class="block-head"><h2>Tes khawātim</h2><span class="m">${plural(data.milestones.length, 'achèvement')}</span></div>
    <ul class="group">${data.milestones.slice(0, limit).map(m => `<li class="row"><span class="row-ico ico-gold">${ic(MILESTONE_ICON[m.type] || 'star')}</span>
      <span class="grow"><span class="t">${esc(m.label)}</span><span class="m">${esc(m.hijri || '')}${m.hijri ? ' · ' : ''}${fmtDate(m.date)}</span></span></li>`).join('')}</ul>
  </section>`;
}
