'use strict';

/* ---------- Constants & data ---------- */
const PDF_PATH = 'quran-in-english-clearquran-edtion-god-pdf-for-print/Quran.pdf';
const PDF_PAGES = 291;
const SURAH_COUNT = 114;
const STORAGE_KEY = 'ayah-every-day-v1';
const PREFS_KEY = 'ayah-prefs-v1';
const API = 'https://api.alquran.cloud/v1';
const TAFSIR_CDN = 'https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@main/tafsir';
const BISMILLAH = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ';
const ARABIC_SIZES = [1.5, 1.75, 2, 2.3, 2.7];
const SURAHS = window.SURAHS.map(([n, ar, en, tr, v, t]) => ({ n, ar, en, tr, v, t }));

const TAFSIRS = [
  { id: 'ar-muyassar', lang: 'ar', edition: 'ar.muyassar', name: { en: 'Al-Muyassar (simplified)', ar: 'التفسير الميسر' }, author: { en: 'King Fahd Quran Complex', ar: 'مجمع الملك فهد' } },
  { id: 'ar-saadi', lang: 'ar', slug: 'ar-tafseer-al-saddi', name: { en: 'Tafsir al-Saadi', ar: 'تفسير السعدي' }, author: { en: 'Abd al-Rahman al-Saadi', ar: 'عبد الرحمن السعدي' } },
  { id: 'ar-ibn-kathir', lang: 'ar', slug: 'ar-tafsir-ibn-kathir', name: { en: 'Tafsir Ibn Kathir (Arabic)', ar: 'تفسير ابن كثير' }, author: { en: 'Ismail ibn Kathir', ar: 'إسماعيل بن كثير' } },
  { id: 'ar-jalalayn', lang: 'ar', edition: 'ar.jalalayn', name: { en: 'Tafsir al-Jalalayn (Arabic)', ar: 'تفسير الجلالين' }, author: { en: 'al-Mahalli and al-Suyuti', ar: 'المحلي والسيوطي' } },
  { id: 'ar-qurtubi', lang: 'ar', edition: 'ar.qurtubi', name: { en: 'Tafsir al-Qurtubi', ar: 'تفسير القرطبي' }, author: { en: 'al-Qurtubi', ar: 'القرطبي' } },
  { id: 'ar-baghawi', lang: 'ar', edition: 'ar.baghawi', name: { en: 'Tafsir al-Baghawi', ar: 'تفسير البغوي' }, author: { en: 'al-Baghawi', ar: 'البغوي' } },
  { id: 'ar-waseet', lang: 'ar', edition: 'ar.waseet', name: { en: 'Al-Tafsir al-Waseet', ar: 'التفسير الوسيط' }, author: null },
  { id: 'en-ibn-kathir', lang: 'en', slug: 'en-tafisr-ibn-kathir', name: { en: 'Tafsir Ibn Kathir (English)', ar: 'تفسير ابن كثير (إنجليزي)' }, author: { en: 'Ismail ibn Kathir', ar: 'إسماعيل بن كثير' } },
  { id: 'en-maarif', lang: 'en', slug: 'en-tafsir-maarif-ul-quran', name: { en: 'Maarif-ul-Quran', ar: 'معارف القرآن (إنجليزي)' }, author: { en: 'Mufti Muhammad Shafi', ar: 'المفتي محمد شفيع' } },
  { id: 'en-jalalayn', lang: 'en', slug: 'en-al-jalalayn', name: { en: 'Tafsir al-Jalalayn (English)', ar: 'تفسير الجلالين (إنجليزي)' }, author: { en: 'al-Mahalli and al-Suyuti', ar: 'المحلي والسيوطي' } }
];

const THEMES = [
  { id: 'gratitude', icon: '☼', refs: ['14:7', '2:152'] },
  { id: 'patience', icon: '◌', refs: ['2:153', '39:10'] },
  { id: 'hope', icon: '✧', refs: ['94:5', '39:53'] },
  { id: 'mercy', icon: '♡', refs: ['21:107', '7:156'] },
  { id: 'purpose', icon: '❋', refs: ['51:56', '67:2'] },
  { id: 'peace', icon: '☾', refs: ['13:28', '89:27'] }
];
const DAILY_VERSES = THEMES.flatMap(theme => theme.refs);

const $ = id => document.getElementById(id);
const docEl = document.documentElement;

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/* ---------- Verse helpers ---------- */
const validPage = page => Number.isInteger(page) && page >= 1 && page <= PDF_PAGES;
const validSurah = n => Number.isInteger(n) && n >= 1 && n <= SURAH_COUNT;
const validVerse = (s, a) => validSurah(s) && Number.isInteger(a) && a >= 1 && a <= SURAHS[s - 1].v;
const refKey = (s, a) => `${s}:${a}`;

function parseRef(value) {
  const match = /^(\d{1,3}):(\d{1,3})$/.exec(String(value).trim());
  if (!match) return null;
  const s = Number(match[1]);
  const a = Number(match[2]);
  return validVerse(s, a) ? { s, a } : null;
}

const compareRefs = (x, y) => (x.s - y.s) || (x.a - y.a);

/* ---------- Preferences (theme, language, display) ---------- */
const prefs = {
  theme: docEl.dataset.theme === 'dark' ? 'dark' : 'light',
  lang: docEl.lang === 'ar' ? 'ar' : 'en',
  view: null,
  tafsir: null,
  size: 2,
  notifications: false,
  notificationTime: '07:00'
};

try {
  const stored = JSON.parse(localStorage.getItem(PREFS_KEY));
  if (stored && typeof stored === 'object') {
    if (['ar', 'en', 'both'].includes(stored.view)) prefs.view = stored.view;
    if (TAFSIRS.some(book => book.id === stored.tafsir)) prefs.tafsir = stored.tafsir;
    if (Number.isInteger(stored.size) && stored.size >= 0 && stored.size < ARABIC_SIZES.length) prefs.size = stored.size;
    if (typeof stored.notifications === 'boolean') prefs.notifications = stored.notifications;
    if (/^([01]\d|2[0-3]):[0-5]\d$/.test(stored.notificationTime || '')) prefs.notificationTime = stored.notificationTime;
  }
} catch (error) { /* defaults apply */ }

const defaultView = () => (prefs.lang === 'ar' ? 'ar' : 'both');
const defaultTafsir = () => (prefs.lang === 'ar' ? 'ar-muyassar' : 'en-ibn-kathir');
if (!prefs.view) prefs.view = defaultView();
if (!prefs.tafsir) prefs.tafsir = defaultTafsir();

function savePrefs() {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify({ theme: prefs.theme, lang: prefs.lang, view: prefs.view, tafsir: prefs.tafsir, size: prefs.size, notifications: prefs.notifications, notificationTime: prefs.notificationTime }));
  } catch (error) { /* preferences just won't persist */ }
}

/* ---------- Translations ---------- */
const EN = Object.assign({}, window.EN_STRINGS);
const AR = window.AR_STRINGS;

function parseAttrSpec(spec) {
  return spec.split(';').map(part => part.split(':').map(piece => piece.trim())).filter(pair => pair.length === 2 && pair[0] && pair[1]);
}

function captureEnglish() {
  document.querySelectorAll('[data-i18n]').forEach(node => {
    if (!(node.dataset.i18n in EN)) EN[node.dataset.i18n] = node.textContent;
  });
  document.querySelectorAll('[data-i18n-html]').forEach(node => {
    if (!(node.dataset.i18nHtml in EN)) EN[node.dataset.i18nHtml] = node.innerHTML;
  });
  document.querySelectorAll('[data-i18n-attr]').forEach(node => {
    parseAttrSpec(node.dataset.i18nAttr).forEach(([attr, key]) => {
      if (!(key in EN)) EN[key] = node.getAttribute(attr);
    });
  });
}

function t(key, vars) {
  let text = (prefs.lang === 'ar' ? AR[key] : EN[key]);
  if (text === undefined) text = EN[key];
  if (text === undefined) text = key;
  return vars ? text.replace(/\{(\w+)\}/g, (match, name) => (name in vars ? vars[name] : match)) : text;
}

const toNum = n => (prefs.lang === 'ar' ? String(n).replace(/\d/g, digit => '٠١٢٣٤٥٦٧٨٩'[digit]) : String(n));
const toArabicDigits = n => String(n).replace(/\d/g, digit => '٠١٢٣٤٥٦٧٨٩'[digit]);
const surahName = n => (prefs.lang === 'ar' ? SURAHS[n - 1].ar : SURAHS[n - 1].en);

function applyI18n() {
  docEl.lang = prefs.lang;
  docEl.dir = prefs.lang === 'ar' ? 'rtl' : 'ltr';
  document.title = t('doc.title');
  document.querySelectorAll('[data-i18n]').forEach(node => { node.textContent = t(node.dataset.i18n); });
  document.querySelectorAll('[data-i18n-html]').forEach(node => { node.innerHTML = t(node.dataset.i18nHtml); });
  document.querySelectorAll('[data-i18n-attr]').forEach(node => {
    parseAttrSpec(node.dataset.i18nAttr).forEach(([attr, key]) => node.setAttribute(attr, t(key)));
  });
}

/* ---------- Theme ---------- */
function applyTheme() {
  docEl.dataset.theme = prefs.theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = prefs.theme === 'dark' ? '#0e1815' : '#f8f8f3';
}

function updateToggles() {
  const langButton = $('lang-toggle');
  langButton.textContent = t('lang.label');
  langButton.setAttribute('aria-label', t('lang.aria'));
  langButton.lang = prefs.lang === 'ar' ? 'en' : 'ar';
  const themeButton = $('theme-toggle');
  const label = t(prefs.theme === 'dark' ? 'theme.toLight' : 'theme.toDark');
  themeButton.textContent = prefs.theme === 'dark' ? '☀' : '☾';
  themeButton.setAttribute('aria-label', label);
  themeButton.title = label;
}

/* ---------- Saved data ---------- */
const defaultState = () => ({ page: 1, surah: 1, bookmarks: [], verseBookmarks: [], readPages: [], readSurahs: [], notes: [], goal: 30 });
const unique = list => [...new Set(list)];
const asArray = value => (Array.isArray(value) ? value : []);
const storageMessage = $('storage-message');
let state = defaultState();
let storageWritable = true;
let storageErrorKey = null;

function showStorageError(key) {
  storageErrorKey = key;
  storageMessage.textContent = t(key);
  storageMessage.hidden = false;
}

function validNote(note) {
  return note && typeof note.id === 'string' && typeof note.body === 'string' && typeof note.title === 'string' && typeof note.date === 'string'
    && (note.page === null || validPage(note.page))
    && (note.verse === undefined || note.verse === null || parseRef(note.verse) !== null);
}

try {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    const data = JSON.parse(saved);
    if (!data || !Array.isArray(data.bookmarks) || !Array.isArray(data.readPages) || !Array.isArray(data.notes)) {
      throw new Error('Invalid saved data');
    }
    state = {
      page: validPage(data.page) ? data.page : 1,
      surah: validSurah(data.surah) ? data.surah : 1,
      bookmarks: unique(data.bookmarks.filter(validPage)),
      verseBookmarks: unique(asArray(data.verseBookmarks).filter(ref => parseRef(ref) !== null)),
      readPages: unique(data.readPages.filter(validPage)),
      readSurahs: unique(asArray(data.readSurahs).filter(validSurah)),
      notes: data.notes.filter(validNote).map(note => ({ ...note, verse: note.verse || null })),
      goal: validPage(data.goal) ? data.goal : 30
    };
  }
} catch (error) {
  storageWritable = false;
  storageErrorKey = 'err.load';
}

function save() {
  if (!storageWritable) return false;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    storageMessage.hidden = true;
    storageErrorKey = null;
    return true;
  } catch (error) {
    showStorageError('err.save');
    return false;
  }
}

function commit(change) {
  const previous = JSON.parse(JSON.stringify(state));
  change();
  if (save()) return true;
  state = previous;
  return false;
}

/* ---------- Data loading ---------- */
const cache = new Map();

function cached(key, loader) {
  if (!cache.has(key)) {
    cache.set(key, loader().catch(error => {
      cache.delete(key);
      throw error;
    }));
  }
  return cache.get(key);
}

async function getJSON(url) {
  const options = typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? { signal: AbortSignal.timeout(20000) } : {};
  const response = await fetch(url, options);
  if (!response.ok) {
    const error = new Error(`HTTP ${response.status}`);
    error.status = response.status;
    throw error;
  }
  return response.json();
}

const stripMarks = word => word.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '');

// The Arabic source prefixes the Bismillah to verse 1 of most surahs; it is shown once as a heading instead.
function cleanArabic(text, s, a) {
  let out = String(text).replace(/^\uFEFF/, '').trim();
  if (a === 1 && s !== 1 && s !== 9) {
    const words = out.split(/\s+/);
    if (stripMarks(words[0]) === 'بسم' && words.length > 4) out = words.slice(4).join(' ');
  }
  return out;
}

function loadSurah(n) {
  return cached(`surah:${n}`, async () => {
    const json = await getJSON(`${API}/surah/${n}/editions/quran-uthmani,en.itani`);
    const [arabic, english] = Array.isArray(json.data) ? json.data : [];
    const count = SURAHS[n - 1].v;
    if (!arabic || !english || arabic.ayahs.length !== count || english.ayahs.length !== count) throw new Error('Unexpected data');
    return arabic.ayahs.map((ayah, index) => ({
      n: ayah.numberInSurah,
      ar: cleanArabic(ayah.text, n, ayah.numberInSurah),
      en: String(english.ayahs[index].text).trim()
    }));
  });
}

function loadAyah(s, a) {
  return cached(`ayah:${s}:${a}`, async () => {
    const json = await getJSON(`${API}/ayah/${s}:${a}/editions/quran-uthmani,en.itani`);
    const [arabic, english] = Array.isArray(json.data) ? json.data : [];
    if (!arabic || !english) throw new Error('Unexpected data');
    return { n: a, ar: cleanArabic(arabic.text, s, a), en: String(english.text).trim() };
  });
}

function getVerse(s, a) {
  const surah = cache.get(`surah:${s}`);
  return surah ? surah.then(list => list[a - 1]) : loadAyah(s, a);
}

function loadTafsir(book, s, a) {
  return cached(`tafsir:${book.id}:${s}:${a}`, async () => {
    try {
      if (book.edition) {
        const json = await getJSON(`${API}/ayah/${s}:${a}/${book.edition}`);
        return String(json.data && json.data.text ? json.data.text : '').trim();
      }
      const json = await getJSON(`${TAFSIR_CDN}/${book.slug}/${s}/${a}.json`);
      return String(json.text || '').trim();
    } catch (error) {
      if (error.status === 404) return '';
      throw error;
    }
  });
}

/* ---------- Shared UI pieces ---------- */
function loadingBox() {
  const box = el('div', 'state-box');
  box.setAttribute('role', 'status');
  box.append(el('div', 'spinner'), document.createTextNode(t('msg.loading')));
  return box;
}

function errorBox(retry) {
  const box = el('div', 'state-box');
  box.setAttribute('role', 'alert');
  box.append(document.createTextNode(t('msg.loadError')), document.createElement('br'));
  const button = el('button', 'button button-outline', t('msg.retry'));
  button.type = 'button';
  button.addEventListener('click', retry);
  box.append(button);
  return box;
}

function emptyMessage(list, text) {
  const empty = el('div', 'empty');
  empty.append(el('span', '', '✧'), document.createTextNode(text));
  list.append(empty);
}

function verseText(verse, s) {
  const wrap = el('div', 'verses');
  wrap.dataset.view = prefs.view;
  const arabic = el('p', 'ayah-ar');
  arabic.lang = 'ar';
  arabic.dir = 'rtl';
  arabic.append(document.createTextNode(`${verse.ar} `), el('span', 'end-mark', `﴿${toArabicDigits(verse.n)}﴾`));
  const english = el('p', 'ayah-en', verse.en);
  english.lang = 'en';
  english.dir = 'ltr';
  wrap.append(arabic, english);
  return wrap;
}

function link(text, href, className) {
  const anchor = el('a', className || '', text);
  anchor.href = href;
  return anchor;
}

/* ---------- Router ---------- */
const ROUTES = ['home', 'read', 'tafsir', 'explore', 'journal', 'saved', 'journey'];
const pageEnter = { home: enterHome, read: enterRead, tafsir: enterTafsir, journal: enterJournal };
let activeRoute = 'home';

function route() {
  const [name, ...params] = location.hash.slice(1).split('/');
  activeRoute = ROUTES.includes(name) ? name : 'home';
  document.querySelectorAll('.page').forEach(section => { section.hidden = section.id !== activeRoute; });
  document.querySelectorAll('[data-route]').forEach(anchor => {
    const selected = anchor.dataset.route === activeRoute;
    anchor.classList.toggle('active', selected);
    if (selected) anchor.setAttribute('aria-current', 'page');
    else anchor.removeAttribute('aria-current');
  });
  window.scrollTo(0, 0);
  if (pageEnter[activeRoute]) pageEnter[activeRoute](params);
}

/* ---------- Home ---------- */
let votdToken = 0;

function enterHome() {
  renderVerseOfTheDay();
}

function dailyReference(date = new Date()) {
  const dayNumber = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
  return parseRef(DAILY_VERSES[dayNumber % DAILY_VERSES.length]);
}

function dailyKey(date = new Date()) {
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
}

async function renderVerseOfTheDay() {
  const token = ++votdToken;
  const body = $('votd-body');
  const now = new Date();
  const { s, a } = dailyReference(now);
  $('today-date').textContent = now.toLocaleDateString(prefs.lang, { weekday: 'long', month: 'short', day: 'numeric' });
  body.replaceChildren(loadingBox());
  try {
    const verse = await getVerse(s, a);
    if (token !== votdToken) return;
    const ref = `${surahName(s)} - ${toNum(s)}:${toNum(a)}`;
    const actions = el('div', 'votd-actions');
    const tafsirButton = el('button', 'button button-dark', `${t('home.detailTafsir')} \u2197`);
    tafsirButton.type = 'button';
    tafsirButton.addEventListener('click', () => openTafsirSheet(s, a));
    const saveButton = el('button', 'button button-outline');
    saveButton.type = 'button';
    saveButton.dataset.ref = refKey(s, a);
    saveButton.addEventListener('click', () => { if (toggleInList('verseBookmarks', refKey(s, a))) { refreshSaveButton(saveButton); renderSaved(); } });
    saveButton.dataset.action = 'save';
    refreshSaveButton(saveButton);
    const read = link(t('saved.read'), `#read/${s}/${a}`, 'button button-outline');
    actions.append(tafsirButton, saveButton, read);
    const meta = el('div', 'votd-ref');
    meta.append(el('span', 'meta', ref));
    const preview = el('div', 'today-tafsir-preview');
    preview.append(el('strong', '', t('home.previewTitle')), el('p', '', t('home.previewLoading')));
    body.replaceChildren(verseText(verse, s), meta, preview, actions);
    const previewBook = TAFSIRS.find(book => book.id === (prefs.lang === 'ar' ? 'ar-muyassar' : 'en-ibn-kathir'));
    loadTafsir(previewBook, s, a).then(text => {
      if (token === votdToken) preview.querySelector('p').textContent = text || t('tafsir.empty');
    }).catch(() => { if (token === votdToken) preview.remove(); });
  } catch (error) {
    if (token !== votdToken) return;
    const message = el('p', 'helper', t('votd.error'));
    const retry = el('button', 'button button-outline', t('msg.retry'));
    retry.type = 'button';
    retry.addEventListener('click', renderVerseOfTheDay);
    body.replaceChildren(message, retry);
  }
}

/* ---------- Reader ---------- */
let readerSurah = state.surah;
let readerTab = 'text';
let readToken = 0;

function enterRead(params) {
  if (params[0] === 'pdf') {
    const page = Number(params[1]);
    if (validPage(page) && page !== state.page) commit(() => { state.page = page; });
    setReaderTab('pdf');
    return;
  }
  const n = Number(params[0]);
  const a = Number(params[1]);
  const surah = validSurah(n) ? n : state.surah;
  setReaderTab('text');
  showSurah(surah, validVerse(surah, a) ? a : null);
}

function setReaderTab(tab) {
  readerTab = tab;
  $('panel-text').hidden = tab !== 'text';
  $('panel-pdf').hidden = tab !== 'pdf';
  [['text', $('tab-text')], ['pdf', $('tab-pdf')]].forEach(([name, button]) => {
    button.setAttribute('aria-selected', String(name === tab));
    button.tabIndex = name === tab ? 0 : -1;
  });
  if (tab === 'pdf') updatePdf();
}

async function showSurah(n, focusAyah) {
  readerSurah = n;
  const token = ++readToken;
  $('surah-select').value = String(n);
  if (state.surah !== n) commit(() => { state.surah = n; });
  const view = $('surah-view');
  $('surah-nav').hidden = true;
  view.replaceChildren(loadingBox());
  let ayahs;
  try {
    ayahs = await loadSurah(n);
  } catch (error) {
    if (token === readToken) view.replaceChildren(errorBox(() => showSurah(n, focusAyah)));
    return;
  }
  if (token !== readToken) return;
  renderSurah(n, ayahs);
  $('prev-surah').disabled = n === 1;
  $('next-surah').disabled = n === SURAH_COUNT;
  updateMarkSurah();
  $('surah-nav').hidden = false;
  if (focusAyah) focusVerse(n, focusAyah);
}

function renderSurah(n, ayahs) {
  const info = SURAHS[n - 1];
  const view = $('surah-view');
  view.dataset.view = prefs.view;

  const head = el('header', 'surah-head');
  head.append(el('p', 'eyebrow', t('read.meta', { n: toNum(n), type: t(`type.${info.t}`), v: toNum(info.v) })));
  const title = el('h2', 'surah-name', info.ar);
  title.lang = 'ar';
  title.dir = 'rtl';
  head.append(title);
  if (prefs.lang === 'en') head.append(el('p', 'surah-sub', `${info.en} — ${info.tr}`));

  const fragment = document.createDocumentFragment();
  fragment.append(head);
  if (n !== 1 && n !== 9) {
    const bismillah = el('p', 'bismillah', BISMILLAH);
    bismillah.lang = 'ar';
    bismillah.dir = 'rtl';
    fragment.append(bismillah);
  }
  const list = el('div', 'verse-list');
  ayahs.forEach(ayah => list.append(buildAyah(n, ayah)));
  fragment.append(list);
  view.replaceChildren(fragment);
}

function buildAyah(n, ayah) {
  const ref = refKey(n, ayah.n);
  const card = el('article', 'ayah');
  card.id = `ayah-${n}-${ayah.n}`;

  const bar = el('div', 'ayah-bar');
  bar.append(el('span', 'ayah-num', toNum(ayah.n)));
  const actions = el('div', 'ayah-actions');
  const save = el('button', 'mini');
  save.type = 'button';
  save.dataset.action = 'save';
  save.dataset.ref = ref;
  save.setAttribute('aria-label', t('act.saveAria', { ref }));
  const tafsir = el('button', 'mini', t('act.tafsir'));
  tafsir.type = 'button';
  tafsir.dataset.action = 'open-tafsir';
  tafsir.dataset.surah = String(n);
  tafsir.dataset.ayah = String(ayah.n);
  tafsir.setAttribute('aria-label', t('act.tafsirAria', { ref }));
  const reflect = link(t('act.reflect'), `#journal/${n}/${ayah.n}`, 'mini');
  reflect.setAttribute('aria-label', t('act.reflectAria', { ref }));
  actions.append(save, tafsir, reflect);
  bar.append(actions);

  const verse = verseText(ayah, n);
  card.append(bar, ...verse.children);
  refreshSaveButton(save);
  return card;
}

function refreshSaveButton(button) {
  const saved = state.verseBookmarks.includes(button.dataset.ref);
  button.textContent = t(saved ? 'act.saved' : 'act.save');
  button.setAttribute('aria-pressed', String(saved));
}

function focusVerse(n, a) {
  const card = $(`ayah-${n}-${a}`);
  if (!card) return;
  card.tabIndex = -1;
  card.scrollIntoView({ block: 'center' });
  card.focus({ preventScroll: true });
  card.classList.add('flash');
}

function updateMarkSurah() {
  const read = state.readSurahs.includes(readerSurah);
  const button = $('mark-surah');
  button.textContent = t(read ? 'read.marked' : 'read.markRead');
  button.setAttribute('aria-pressed', String(read));
}

function toggleInList(listName, value) {
  return commit(() => {
    const list = state[listName];
    state[listName] = list.includes(value) ? list.filter(item => item !== value) : [...list, value];
  });
}

$('surah-view').addEventListener('click', event => {
  const saveButton = event.target.closest('[data-action="save"]');
  if (saveButton && toggleInList('verseBookmarks', saveButton.dataset.ref)) {
    refreshSaveButton(saveButton);
    renderSaved();
    return;
  }
  const tafsirButton = event.target.closest('[data-action="open-tafsir"]');
  if (tafsirButton) openTafsirSheet(Number(tafsirButton.dataset.surah), Number(tafsirButton.dataset.ayah));
});
$('surah-select').addEventListener('change', event => { location.hash = `#read/${event.target.value}`; });
$('prev-surah').addEventListener('click', () => { location.hash = `#read/${readerSurah - 1}`; });
$('next-surah').addEventListener('click', () => { location.hash = `#read/${readerSurah + 1}`; });
$('mark-surah').addEventListener('click', () => {
  if (toggleInList('readSurahs', readerSurah)) {
    updateMarkSurah();
    renderProgress();
  }
});
$('view-select').addEventListener('change', event => {
  prefs.view = event.target.value;
  savePrefs();
  applyView();
});

function applyView() {
  $('view-select').value = prefs.view;
  document.querySelectorAll('.verses').forEach(node => { node.dataset.view = prefs.view; });
}

function applySize() {
  docEl.style.setProperty('--ar-size', `${ARABIC_SIZES[prefs.size]}rem`);
  $('size-down').disabled = prefs.size === 0;
  $('size-up').disabled = prefs.size === ARABIC_SIZES.length - 1;
}

$('size-down').addEventListener('click', () => { prefs.size = Math.max(0, prefs.size - 1); savePrefs(); applySize(); });
$('size-up').addEventListener('click', () => { prefs.size = Math.min(ARABIC_SIZES.length - 1, prefs.size + 1); savePrefs(); applySize(); });

['tab-text', 'tab-pdf'].forEach(id => {
  $(id).addEventListener('click', () => {
    const tab = id === 'tab-text' ? 'text' : 'pdf';
    setReaderTab(tab);
    if (tab === 'text' && !$('surah-view').childElementCount) showSurah(readerSurah, null);
  });
  $(id).addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    const other = id === 'tab-text' ? $('tab-pdf') : $('tab-text');
    other.click();
    other.focus();
  });
});

/* ---------- PDF edition ---------- */
function updatePdf() {
  $('page-input').value = state.page;
  const url = `${PDF_PATH}#page=${state.page}`;
  const viewer = $('pdf-viewer');
  if (viewer.getAttribute('src') !== url) viewer.setAttribute('src', url);
  $('pdf-link').href = url;
  updatePdfButtons();
}

function updatePdfButtons() {
  const bookmarked = state.bookmarks.includes(state.page);
  const read = state.readPages.includes(state.page);
  $('bookmark-page').textContent = t(bookmarked ? 'pdf.saved' : 'pdf.save');
  $('bookmark-page').setAttribute('aria-pressed', String(bookmarked));
  $('read-page').textContent = t(read ? 'pdf.marked' : 'pdf.mark');
  $('read-page').setAttribute('aria-pressed', String(read));
}

$('page-form').addEventListener('submit', event => {
  event.preventDefault();
  const page = Number($('page-input').value);
  if (!validPage(page)) return;
  if (commit(() => { state.page = page; })) updatePdf();
});
$('bookmark-page').addEventListener('click', () => {
  if (!commit(() => {
    state.bookmarks = state.bookmarks.includes(state.page) ? state.bookmarks.filter(page => page !== state.page) : [...state.bookmarks, state.page];
  })) return;
  updatePdfButtons();
  renderSaved();
});
$('read-page').addEventListener('click', () => {
  if (!commit(() => {
    state.readPages = state.readPages.includes(state.page) ? state.readPages.filter(page => page !== state.page) : [...state.readPages, state.page];
  })) return;
  updatePdfButtons();
  renderProgress();
});

/* ---------- Tafsir ---------- */
let tafsirPos = null;
let tafsirToken = 0;

function enterTafsir(params) {
  let s = Number(params[0]);
  let a = Number(params[1]);
  if (!validVerse(s, a)) {
    s = tafsirPos ? tafsirPos.s : state.surah;
    a = tafsirPos ? tafsirPos.a : 1;
  }
  showTafsir(s, a);
}

function fillAyahSelect(s) {
  const select = $('tafsir-ayah');
  select.replaceChildren();
  for (let a = 1; a <= SURAHS[s - 1].v; a++) {
    const option = el('option', '', toNum(a));
    option.value = String(a);
    select.append(option);
  }
}

function neighbours(s, a) {
  const prev = a > 1 ? { s, a: a - 1 } : (s > 1 ? { s: s - 1, a: SURAHS[s - 2].v } : null);
  const next = a < SURAHS[s - 1].v ? { s, a: a + 1 } : (s < SURAH_COUNT ? { s: s + 1, a: 1 } : null);
  return { prev, next };
}

function showTafsir(s, a) {
  tafsirPos = { s, a };
  const token = ++tafsirToken;
  const book = TAFSIRS.find(item => item.id === prefs.tafsir) || TAFSIRS[0];
  $('tafsir-surah').value = String(s);
  fillAyahSelect(s);
  $('tafsir-ayah').value = String(a);
  $('tafsir-book').value = book.id;

  const verseBox = el('div', 'tafsir-verse');
  const card = el('div', 'tafsir-card');
  const nav = el('div', 'tafsir-nav');
  const { prev, next } = neighbours(s, a);
  const prevLink = prev ? link('', `#tafsir/${prev.s}/${prev.a}`, 'button button-outline') : el('span');
  if (prev) prevLink.append(el('span', 'arr', '←'), document.createTextNode(` ${t('tafsir.prevVerse')}`));
  const nextLink = next ? link('', `#tafsir/${next.s}/${next.a}`, 'button button-outline') : el('span');
  if (next) nextLink.append(document.createTextNode(`${t('tafsir.nextVerse')} `), el('span', 'arr', '→'));
  nav.append(prevLink, nextLink);

  verseBox.append(loadingBox());
  card.append(loadingBox());
  $('tafsir-view').replaceChildren(verseBox, nav, card);

  const ref = `${surahName(s)} ${toNum(s)}:${toNum(a)}`;
  const loadVerse = () => {
    verseBox.replaceChildren(loadingBox());
    getVerse(s, a).then(verse => {
      if (token !== tafsirToken) return;
      verseBox.replaceChildren(el('p', 'eyebrow', t('tafsir.verseLabel', { ref })), verseText(verse, s));
    }).catch(() => {
      if (token === tafsirToken) verseBox.replaceChildren(errorBox(loadVerse));
    });
  };
  const loadCommentary = () => {
    card.replaceChildren(loadingBox());
    loadTafsir(book, s, a).then(text => {
      if (token !== tafsirToken) return;
      const bookName = book.name[prefs.lang];
      const meta = [book.author ? book.author[prefs.lang] : null, t('tafsir.verseLabel', { ref: refKey(s, a) })].filter(Boolean).join(' · ');
      const body = el('div', 'tafsir-text', text || t('tafsir.empty'));
      if (text) {
        body.lang = book.lang;
        body.dir = book.lang === 'ar' ? 'rtl' : 'ltr';
      }
      card.replaceChildren(el('h2', '', bookName), el('p', 'meta', meta), body);
    }).catch(() => {
      if (token === tafsirToken) card.replaceChildren(errorBox(loadCommentary));
    });
  };
  loadVerse();
  loadCommentary();
}

$('tafsir-surah').addEventListener('change', event => { location.hash = `#tafsir/${event.target.value}/1`; });
$('tafsir-ayah').addEventListener('change', event => { location.hash = `#tafsir/${tafsirPos.s}/${event.target.value}`; });
$('tafsir-book').addEventListener('change', event => {
  prefs.tafsir = event.target.value;
  savePrefs();
  showTafsir(tafsirPos.s, tafsirPos.a);
});


/* ---------- Tafsir bottom sheet ---------- */
let sheetPos = null;
let sheetToken = 0;

function fillSheetBookSelect() {
  const select = $('sheet-tafsir-book');
  if (!select) return;
  select.replaceChildren();
  const order = prefs.lang === 'ar' ? ['ar', 'en'] : ['en', 'ar'];
  order.forEach(lang => {
    const group = document.createElement('optgroup');
    group.label = t(lang === 'ar' ? 'tafsir.groupAr' : 'tafsir.groupEn');
    TAFSIRS.filter(book => book.lang === lang).forEach(book => {
      const option = el('option', '', book.name[prefs.lang]);
      option.value = book.id;
      group.append(option);
    });
    select.append(group);
  });
  select.value = prefs.tafsir;
}

function openTafsirSheet(s, a) {
  if (!validVerse(s, a)) return;
  sheetPos = { s, a };
  const sheet = $('tafsir-sheet');
  $('sheet-ref').textContent = `${surahName(s)} - ${toNum(s)}:${toNum(a)}`;
  $('sheet-full-page').href = `#tafsir/${s}/${a}`;
  fillSheetBookSelect();
  if (!sheet.open) sheet.showModal();
  renderSheet();
}

async function renderSheet() {
  if (!sheetPos) return;
  const token = ++sheetToken;
  const { s, a } = sheetPos;
  const verseBox = $('sheet-verse');
  const commentary = $('sheet-commentary');
  const book = TAFSIRS.find(item => item.id === $('sheet-tafsir-book').value) || TAFSIRS.find(item => item.id === prefs.tafsir) || TAFSIRS[0];
  verseBox.replaceChildren(loadingBox());
  commentary.replaceChildren(loadingBox());
  try {
    const verse = await getVerse(s, a);
    if (token !== sheetToken) return;
    verseBox.replaceChildren(verseText(verse, s));
  } catch {
    if (token === sheetToken) verseBox.replaceChildren(errorBox(() => renderSheet()));
  }
  try {
    const text = await loadTafsir(book, s, a);
    if (token !== sheetToken) return;
    const card = el('article', 'tafsir-card sheet-commentary');
    card.append(el('h2', '', book.name[prefs.lang]), el('p', 'meta', [book.author ? book.author[prefs.lang] : '', t('tafsir.verseLabel', { ref: refKey(s, a) })].filter(Boolean).join(' - ')));
    const body = el('div', 'tafsir-text', text || t('tafsir.empty'));
    if (text) { body.lang = book.lang; body.dir = book.lang === 'ar' ? 'rtl' : 'ltr'; }
    card.append(body);
    commentary.replaceChildren(card);
  } catch {
    if (token === sheetToken) commentary.replaceChildren(errorBox(() => renderSheet()));
  }
}

$('sheet-tafsir-book').addEventListener('change', renderSheet);
$('close-tafsir-sheet').addEventListener('click', () => $('tafsir-sheet').close());
$('sheet-full-page').addEventListener('click', () => $('tafsir-sheet').close());
$('tafsir-sheet').addEventListener('click', event => {
  if (event.target === event.currentTarget) event.currentTarget.close();
});

/* ---------- Explore ---------- */
let journalDraft = null;

function renderExplore() {
  const grid = $('theme-grid');
  grid.replaceChildren();
  THEMES.forEach((theme, index) => {
    const card = el('article', 'theme-card');
    const title = t(`theme.${theme.id}.title`);
    const prompt = t(`theme.${theme.id}.prompt`);
    card.append(
      el('span', 'theme-symbol', theme.icon),
      el('p', 'eyebrow', `${toNum(String(index + 1).padStart(2, '0'))} / ${t(`theme.${theme.id}.name`)}`),
      el('h3', '', title),
      el('p', '', prompt)
    );
    card.querySelector('.theme-symbol').setAttribute('aria-hidden', 'true');
    const verses = el('div', 'theme-verses');
    verses.append(el('span', 'label', t('explore.verses')));
    theme.refs.forEach(ref => {
      const { s, a } = parseRef(ref);
      const pill = link(ref, `#read/${s}/${a}`, 'pill');
      pill.title = `${surahName(s)} ${ref}`;
      verses.append(pill);
    });
    const reflect = link('', '#journal', 'reflect');
    reflect.append(document.createTextNode(`${t('explore.reflect')} `), el('span', 'arr', '→'));
    reflect.addEventListener('click', () => { journalDraft = { title, prompt }; });
    card.append(verses, reflect);
    grid.append(card);
  });
}

/* ---------- Journal ---------- */
function enterJournal(params) {
  const draft = journalDraft;
  journalDraft = null;
  const s = Number(params[0]);
  const a = Number(params[1]);
  const body = $('note-body');
  body.placeholder = draft ? draft.prompt : t('journal.bodyPh');
  if (draft) $('note-title').value = draft.title;
  if (validVerse(s, a)) $('note-verse').value = refKey(s, a);
  if (draft || validVerse(s, a)) body.focus({ preventScroll: true });
}

function renderNotes() {
  const list = $('notes-list');
  list.replaceChildren();
  $('note-count').textContent = t('journal.count', { n: toNum(state.notes.length) });
  if (!state.notes.length) return emptyMessage(list, t('journal.empty'));
  [...state.notes].reverse().forEach(note => {
    const card = el('article', 'item');
    const date = new Date(note.date);
    const dateText = Number.isNaN(date.getTime()) ? t('journal.noDate') : date.toLocaleDateString(prefs.lang, { year: 'numeric', month: 'short', day: 'numeric' });
    const parts = [dateText];
    const verse = note.verse ? parseRef(note.verse) : null;
    if (verse) parts.push(`${surahName(verse.s)} ${toNum(verse.s)}:${toNum(verse.a)}`);
    if (note.page) parts.push(t('journal.pdfPage', { n: toNum(note.page) }));
    const title = el('h3', '', note.title || t('journal.untitled'));
    title.dir = 'auto';
    const body = el('p', 'item-body', note.body);
    body.dir = 'auto';
    card.append(title, el('div', 'item-meta', parts.join(' · ')), body);
    const actions = el('div', 'item-actions');
    if (verse) {
      actions.append(link(t('journal.openVerse'), `#read/${verse.s}/${verse.a}`), link(t('act.tafsir'), `#tafsir/${verse.s}/${verse.a}`));
    }
    if (note.page) actions.append(link(t('journal.openPage'), `#read/pdf/${note.page}`));
    const remove = el('button', '', t('journal.delete'));
    remove.type = 'button';
    remove.addEventListener('click', () => {
      if (!confirm(t('journal.confirmDelete'))) return;
      if (commit(() => { state.notes = state.notes.filter(item => item.id !== note.id); })) renderNotes();
    });
    actions.append(remove);
    card.append(actions);
    list.append(card);
  });
}

$('journal-form').addEventListener('submit', event => {
  event.preventDefault();
  const bodyInput = $('note-body');
  const verseInput = $('note-verse');
  const body = bodyInput.value.trim();
  if (!body) {
    bodyInput.setCustomValidity(t('journal.writeFirst'));
    bodyInput.reportValidity();
    return;
  }
  const verseText = verseInput.value.trim();
  const verse = verseText ? parseRef(verseText) : null;
  if (verseText && !verse) {
    verseInput.setCustomValidity(t('journal.badVerse'));
    verseInput.reportValidity();
    return;
  }
  const pageValue = $('note-page').value;
  const note = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    title: $('note-title').value.trim(),
    body,
    page: pageValue ? Number(pageValue) : null,
    verse: verse ? refKey(verse.s, verse.a) : null,
    date: new Date().toISOString()
  };
  if (!commit(() => { state.notes.push(note); })) return;
  event.target.reset();
  bodyInput.placeholder = t('journal.bodyPh');
  renderNotes();
});
$('note-body').addEventListener('input', event => event.target.setCustomValidity(''));
$('note-verse').addEventListener('input', event => event.target.setCustomValidity(''));

/* ---------- Saved ---------- */
function renderSaved() {
  const verses = $('verses-list');
  verses.replaceChildren();
  const saved = state.verseBookmarks.map(parseRef).filter(Boolean).sort(compareRefs);
  $('verse-count').textContent = t('saved.count', { n: toNum(saved.length) });
  if (!saved.length) emptyMessage(verses, t('saved.emptyVerses'));
  saved.forEach(({ s, a }) => {
    const card = el('article', 'item');
    card.append(
      el('h3', '', t('saved.verseTitle', { name: surahName(s), ref: `${toNum(s)}:${toNum(a)}` })),
      el('div', 'item-meta', t('read.meta', { n: toNum(s), type: t(`type.${SURAHS[s - 1].t}`), v: toNum(SURAHS[s - 1].v) }))
    );
    const actions = el('div', 'item-actions');
    const remove = el('button', '', t('saved.remove'));
    remove.type = 'button';
    remove.addEventListener('click', () => {
      if (commit(() => { state.verseBookmarks = state.verseBookmarks.filter(ref => ref !== refKey(s, a)); })) {
        renderSaved();
        document.querySelectorAll('[data-action="save"]').forEach(refreshSaveButton);
      }
    });
    actions.append(link(t('saved.read'), `#read/${s}/${a}`), link(t('saved.tafsir'), `#tafsir/${s}/${a}`), remove);
    card.append(actions);
    verses.append(card);
  });

  const pages = $('bookmarks-list');
  pages.replaceChildren();
  $('bookmark-count').textContent = t('saved.count', { n: toNum(state.bookmarks.length) });
  if (!state.bookmarks.length) emptyMessage(pages, t('saved.emptyPages'));
  [...state.bookmarks].sort((x, y) => x - y).forEach(page => {
    const card = el('article', 'item');
    card.append(el('h3', '', t('journal.pdfPage', { n: toNum(page) })), el('div', 'item-meta', t('saved.source')));
    const actions = el('div', 'item-actions');
    const remove = el('button', '', t('saved.remove'));
    remove.type = 'button';
    remove.addEventListener('click', () => {
      if (commit(() => { state.bookmarks = state.bookmarks.filter(saved => saved !== page); })) {
        renderSaved();
        updatePdfButtons();
      }
    });
    actions.append(link(t('saved.openPage'), `#read/pdf/${page}`), remove);
    card.append(actions);
    pages.append(card);
  });
}

/* ---------- Journey ---------- */
function renderProgress() {
  const surahs = state.readSurahs.length;
  const pages = state.readPages.length;
  $('surahs-read').textContent = toNum(surahs);
  $('surah-bar').setAttribute('aria-valuenow', String(surahs));
  $('surah-fill').style.width = `${surahs / SURAH_COUNT * 100}%`;
  $('pages-read').textContent = toNum(pages);
  $('progress-bar').setAttribute('aria-valuenow', String(pages));
  $('progress-fill').style.width = `${pages / PDF_PAGES * 100}%`;
  $('home-progress').textContent = t('journey.teaser', { s: toNum(surahs), p: toNum(pages) });
  $('goal-input').value = state.goal;
  const vars = { n: toNum(pages), goal: toNum(state.goal) };
  $('goal-message').textContent = pages >= state.goal ? t('journey.goalReached', vars) : t('journey.goalProgress', vars);
}

$('goal-form').addEventListener('submit', event => {
  event.preventDefault();
  const goal = Number($('goal-input').value);
  if (validPage(goal) && commit(() => { state.goal = goal; })) renderProgress();
});

/* ---------- Selects ---------- */
function fillSurahSelects() {
  ['surah-select', 'tafsir-surah'].forEach(id => {
    const select = $(id);
    const current = select.value;
    select.replaceChildren();
    SURAHS.forEach(info => {
      const option = el('option', '', prefs.lang === 'ar' ? `${info.n}. ${info.ar}` : `${info.n}. ${info.en} — ${info.tr}`);
      option.value = String(info.n);
      select.append(option);
    });
    select.value = current || '1';
  });
}

function fillBookSelect() {
  const select = $('tafsir-book');
  select.replaceChildren();
  const order = prefs.lang === 'ar' ? ['ar', 'en'] : ['en', 'ar'];
  order.forEach(lang => {
    const group = document.createElement('optgroup');
    group.label = t(lang === 'ar' ? 'tafsir.groupAr' : 'tafsir.groupEn');
    TAFSIRS.filter(book => book.lang === lang).forEach(book => {
      const option = el('option', '', book.name[prefs.lang]);
      option.value = book.id;
      group.append(option);
    });
    select.append(group);
  });
  select.value = prefs.tafsir;
}



/* ---------- Installable app & daily reminders ---------- */
let installPrompt = null;
let notificationTimer = null;
let serviceWorkerRegistration = null;

window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  installPrompt = event;
  $('install-app').hidden = false;
});
window.addEventListener('appinstalled', () => {
  installPrompt = null;
  $('install-app').hidden = true;
});
$('install-app').addEventListener('click', async () => {
  if (!installPrompt) return;
  await installPrompt.prompt();
  const choice = await installPrompt.userChoice;
  if (choice.outcome === 'accepted') $('install-app').hidden = true;
  installPrompt = null;
});

function notificationsAvailable() {
  return 'Notification' in window && 'serviceWorker' in navigator && window.isSecureContext;
}

function nextNotificationDate(from = new Date()) {
  const [hours, minutes] = prefs.notificationTime.split(':').map(Number);
  const next = new Date(from);
  next.setHours(hours, minutes, 0, 0);
  if (next <= from) next.setDate(next.getDate() + 1);
  return next;
}

async function notificationPayload(date = new Date()) {
  const { s, a } = dailyReference(date);
  const verse = await getVerse(s, a);
  const bodyText = prefs.lang === 'ar' ? verse.ar : verse.en;
  return { ref: refKey(s, a), ar: verse.ar, en: verse.en, body: bodyText.slice(0, 500), lang: prefs.lang };
}

async function postWorkerConfig() {
  if (!serviceWorkerRegistration) return;
  serviceWorkerRegistration.active?.postMessage({
    type: 'DAILY_CONFIG',
    config: { enabled: prefs.notifications, time: prefs.notificationTime, lang: prefs.lang }
  });
  if ('PeriodicSyncManager' in window && prefs.notifications) {
    try {
      const permission = await serviceWorkerRegistration.periodicSync.register('daily-ayah', { minInterval: 24 * 60 * 60 * 1000 });
      return permission;
    } catch { /* The app falls back to triggers and foreground checks. */ }
  }
}


async function clearDailyNotifications() {
  if (!serviceWorkerRegistration) return;
  try {
    const notifications = await serviceWorkerRegistration.getNotifications({ includeTriggered: true });
    notifications.filter(note => note.tag.startsWith('daily-ayah-')).forEach(note => note.close());
  } catch { /* Older browsers can still clear currently shown notifications. */ }
}

async function scheduleDailyTriggers() {
  const Trigger = window.TimestampTrigger || window.NotificationTrigger;
  if (!serviceWorkerRegistration || !Trigger || !prefs.notifications) return false;
  await clearDailyNotifications();
  let scheduled = 0;
  const base = new Date();
  for (let day = 0; day < 21; day++) {
    const date = nextNotificationDate(base);
    date.setDate(date.getDate() + day);
    const key = dailyKey(date);
    try {
      const payload = await notificationPayload(date);
      await serviceWorkerRegistration.showNotification(t('notify.notificationTitle'), {
        body: `${payload.body}\n${payload.ref}`,
        tag: `daily-ayah-${key}`,
        icon: './icons/app-icon.svg',
        badge: './icons/app-icon.svg',
        data: { url: './#home', ref: payload.ref },
        showTrigger: new Trigger(date.getTime())
      });
      scheduled += 1;
    } catch { break; }
  }
  return scheduled > 0;
}

async function sendForegroundNotification() {
  if (!prefs.notifications || Notification.permission !== 'granted' || document.hidden) return;
  const key = dailyKey();
  if (localStorage.getItem('ayah-last-notified') === key) return;
  try {
    const reg = serviceWorkerRegistration || await navigator.serviceWorker.ready;
    reg.active?.postMessage({ type: 'TEST_NOTIFICATION', payload: { ...(await notificationPayload()), lang: prefs.lang } });
    localStorage.setItem('ayah-last-notified', key);
  } catch { /* The user still sees the daily verse on launch. */ }
}

function scheduleForegroundCheck() {
  clearTimeout(notificationTimer);
  if (!prefs.notifications) return;
  const delay = Math.max(1000, nextNotificationDate().getTime() - Date.now());
  notificationTimer = window.setTimeout(async () => {
    await sendForegroundNotification();
    scheduleForegroundCheck();
  }, Math.min(delay, 2147483647));
}

function updateNotificationUI(detail) {
  const button = $('enable-notifications');
  const input = $('notification-time');
  const status = $('notification-status');
  input.value = prefs.notificationTime;
  button.disabled = false;
  if (!notificationsAvailable()) {
    status.textContent = t('notify.unsupported');
    button.disabled = true;
    return;
  }
  if (Notification.permission === 'denied') {
    status.textContent = t('notify.denied');
    button.textContent = t('notify.openSettings');
    return;
  }
  if (prefs.notifications && Notification.permission === 'granted') {
    button.textContent = t('notify.disable');
    status.textContent = detail || t('notify.enabledAt', { time: prefs.notificationTime });
  } else {
    button.textContent = t('notify.enable');
    status.textContent = detail || t('notify.ready');
  }
}

async function configureNotifications() {
  if (!notificationsAvailable()) return;
  if (prefs.notifications) {
    prefs.notifications = false;
    savePrefs();
    await clearDailyNotifications();
    updateNotificationUI();
    scheduleForegroundCheck();
    await postWorkerConfig();
    return;
  }
  const permission = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
  if (permission !== 'granted') {
    updateNotificationUI(t('notify.denied'));
    return;
  }
  prefs.notifications = true;
  prefs.notificationTime = $('notification-time').value || prefs.notificationTime;
  savePrefs();
  await postWorkerConfig();
  const exact = await scheduleDailyTriggers();
  scheduleForegroundCheck();
  updateNotificationUI(exact ? t('notify.enabledAt', { time: prefs.notificationTime }) : t('notify.bestEffort'));
}

$('enable-notifications').addEventListener('click', configureNotifications);
$('notification-time').addEventListener('change', async event => {
  prefs.notificationTime = event.target.value || prefs.notificationTime;
  savePrefs();
  await postWorkerConfig();
  if (prefs.notifications) { await clearDailyNotifications(); await scheduleDailyTriggers(); }
  scheduleForegroundCheck();
  updateNotificationUI();
});
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && prefs.notifications) {
    const [hour, minute] = prefs.notificationTime.split(':').map(Number);
    const now = new Date();
    if (now.getHours() * 60 + now.getMinutes() >= hour * 60 + minute) sendForegroundNotification();
  }
});

async function startMobileApp() {
  try {
    serviceWorkerRegistration = await navigator.serviceWorker.register('./sw.js');
    await navigator.serviceWorker.ready;
    serviceWorkerRegistration = await navigator.serviceWorker.ready;
    await postWorkerConfig();
    if (prefs.notifications && Notification.permission === 'granted') await scheduleDailyTriggers();
  } catch {
    serviceWorkerRegistration = null;
  }
  updateNotificationUI();
  scheduleForegroundCheck();
}

/* ---------- Global rendering ---------- */
function renderAll() {
  applyI18n();
  updateToggles();
  fillSurahSelects();
  fillBookSelect();
  fillSheetBookSelect();
  updateNotificationUI();
  applyView();
  applySize();
  renderExplore();
  renderNotes();
  renderSaved();
  renderProgress();
  updatePdfButtons();
  updateMarkSurah();
  if (storageErrorKey) showStorageError(storageErrorKey);
}

function refreshCurrentPage() {
  if (activeRoute === 'home') renderVerseOfTheDay();
  if (activeRoute === 'read' && readerTab === 'text') showSurah(readerSurah, null);
  if (activeRoute === 'tafsir' && tafsirPos) showTafsir(tafsirPos.s, tafsirPos.a);
}

$('lang-toggle').addEventListener('click', () => {
  prefs.lang = prefs.lang === 'ar' ? 'en' : 'ar';
  prefs.view = defaultView();
  prefs.tafsir = defaultTafsir();
  savePrefs();
  renderAll();
  refreshCurrentPage();
});

$('theme-toggle').addEventListener('click', () => {
  prefs.theme = prefs.theme === 'dark' ? 'light' : 'dark';
  savePrefs();
  applyTheme();
  updateToggles();
});

window.addEventListener('hashchange', route);
captureEnglish();
applyTheme();
renderAll();
route();
if ('serviceWorker' in navigator) startMobileApp();
else updateNotificationUI();
