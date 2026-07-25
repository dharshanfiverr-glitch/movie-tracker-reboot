/* ═══════════════════════════════════════════════════════════════
   CINETRACK - Premium Movie & Series Tracker
   Main Application Script (Vanilla JS ES6+)
   ═══════════════════════════════════════════════════════════════ */

'use strict';

/* --- CONFIGURATION & CONSTANTS --- */
var STORAGE_PREFIX = 'cinetrack_';
var TOAST_DURATION = 3000;
var GOAL_PER_DAY = 1;

/* Achievement definitions */
var ACHIEVEMENTS = [
  { id: 'first_movie',    icon: '\uD83C\uDFAC', title: 'First Steps',      desc: 'Watch your first movie',        check: function(s) { return s.watched >= 1; } },
  { id: 'ten_movies',     icon: '\uD83D\uDD1F', title: 'Getting Hooked',   desc: 'Watch 10 movies',               check: function(s) { return s.watched >= 10; } },
  { id: 'twenty_five',    icon: '\uD83C\uDFC5', title: 'Quarter Century',  desc: 'Watch 25 movies',               check: function(s) { return s.watched >= 25; } },
  { id: 'fifty_movies',   icon: '\uD83E\uDD47', title: 'Half Century',     desc: 'Watch 50 movies',               check: function(s) { return s.watched >= 50; } },
  { id: 'hundred_movies', icon: '\uD83D\uDCAF', title: 'Century Club',     desc: 'Watch 100 movies',              check: function(s) { return s.watched >= 100; } },
  { id: 'first_fav',      icon: '\u2764\uFE0F',  title: 'Heart Collector',  desc: 'Add your first favorite',       check: function(s) { return s.favorites >= 1; } },
  { id: 'ten_favs',       icon: '\uD83D\uDC96', title: 'Love List',        desc: 'Add 10 favorites',              check: function(s) { return s.favorites >= 10; } },
  { id: 'phase1',         icon: '\u2B50', title: 'Phase 1 Complete', desc: 'Finish all Phase 1',        check: function(s) { return s.phaseComplete[1]; } },
  { id: 'phase2',         icon: '\u2B50', title: 'Phase 2 Complete', desc: 'Finish all Phase 2',        check: function(s) { return s.phaseComplete[2]; } },
  { id: 'phase3',         icon: '\u2B50', title: 'Phase 3 Complete', desc: 'Finish all Phase 3',        check: function(s) { return s.phaseComplete[3]; } },
  { id: 'infinity_saga',  icon: '\uD83D\uDC8E', title: 'Infinity Saga',    desc: 'Complete the Infinity Saga',    check: function(s) { return s.phaseComplete[1] && s.phaseComplete[2] && s.phaseComplete[3]; } },
  { id: 'hundred_hours',  icon: '\u23F1\uFE0F',  title: '100 Hours Club',   desc: 'Watch 100+ hours of content',   check: function(s) { return s.hoursWatched >= 100; } },
  { id: 'streak_7',       icon: '\uD83D\uDD25', title: 'Week Warrior',     desc: '7-day watch streak',            check: function(s) { return s.streak >= 7; } },
  { id: 'all_rated',      icon: '\u2B50', title: 'Critic',           desc: 'Rate 10 movies',              check: function(s) { return s.rated >= 10; } }
];

/* --- STATE MANAGEMENT --- */
var State = {
  collections: {},
  activeCollection: 'marvel',
  currentPage: 'dashboard',
  filter: 'all',
  sort: 'timelineOrder',
  phaseFilter: 'all',
  searchQuery: '',
  settings: { darkMode: true, accent: '#FFD54A', animations: true },
  calendarDate: new Date(),
  sidebarCollapsed: false,
  unlockedAchievements: [],
  watchHistory: {},
  streak: 0,
  activeStoryline: null,
  searchHistory: [],
  lastScrollTop: 0
};

/* Storyline data */
var STORYLINES = [];

/* DOM reference cache */
var DOM = {};

/* Currently open modal movie id */
var currentModalMovieId = null;

/* Pending import data */
var importData = null;

/* ═══════════════════════════════════════════════════════════════
   INITIALIZATION
   ═══════════════════════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', init);

function init() {
  cacheDOM();
  loadFromStorage();
  loadMarvelData().then(function() {
    return loadStorylineData();
  }).then(function() {
    applySettings();
    renderSidebar();
    renderCollectionTabs();
    renderMovies();
    updateDashboard();
    updateStats();
    renderAchievements();
    renderCalendar();
    renderStorylines();
    renderCharacters();
    bindEvents();
    initEffects();
    initLoadingScreen();
  });
}

/* Cache all frequently accessed DOM elements */
function cacheDOM() {
  DOM = {
    loadingScreen: el('loadingScreen'),
    loadingBar: el('loadingBar'),
    loadingText: el('loadingText'),
    app: el('app'),
    sidebar: el('sidebar'),
    sidebarToggle: el('sidebarToggle'),
    mobileMenuBtn: el('mobileMenuBtn'),
    navList: el('navList'),
    searchInput: el('searchInput'),
    searchClear: el('searchClear'),
    mainContent: el('mainContent'),
    pages: document.querySelectorAll('.page'),
    heroTitle: el('heroTitle'),
    heroSubtitle: el('heroSubtitle'),
    progressRing: el('progressRing'),
    progressPercent: el('progressPercent'),
    statWatched: el('statWatched'),
    statRemaining: el('statRemaining'),
    statHoursWatched: el('statHoursWatched'),
    statHoursRemaining: el('statHoursRemaining'),
    streakDays: el('streakDays'),
    goalBar: el('goalBar'),
    goalText: el('goalText'),
    countdownValue: el('countdownValue'),
    continueWatching: el('continueWatching'),
    recentlyWatched: el('recentlyWatched'),
    upNext: el('upNext'),
    moviesGrid: el('moviesGrid'),
    emptyState: el('emptyState'),
    filterGroup: el('filterGroup'),
    sortSelect: el('sortSelect'),
    phaseFilter: el('phaseFilter'),
    collectionTabs: el('collectionTabs'),
    addCollectionBtn: el('addCollectionBtn'),
    monthlyChart: el('monthlyChart'),
    phaseChart: el('phaseChart'),
    achievementsGrid: el('achievementsGrid'),
    achievementPopup: el('achievementPopup'),
    achievementIcon: el('achievementIcon'),
    achievementTitle: el('achievementTitle'),
    achievementDesc: el('achievementDesc'),
    achievementClose: el('achievementClose'),
    calMonthLabel: el('calMonthLabel'),
    calPrev: el('calPrev'),
    calNext: el('calNext'),
    calendarGrid: el('calendarGrid'),
    importDropArea: el('importDropArea'),
    importFileInput: el('importFileInput'),
    importBrowseBtn: el('importBrowseBtn'),
    importPreview: el('importPreview'),
    importPreviewContent: el('importPreviewContent'),
    importConfirmBtn: el('importConfirmBtn'),
    importCancelBtn: el('importCancelBtn'),
    exportJsonBtn: el('exportJsonBtn'),
    exportCsvBtn: el('exportCsvBtn'),
    settingDarkMode: el('settingDarkMode'),
    settingAnimations: el('settingAnimations'),
    accentPicker: el('accentPicker'),
    resetProgressBtn: el('resetProgressBtn'),
    showShortcutsBtn: el('showShortcutsBtn'),
    movieModal: el('movieModal'),
    modalClose: el('modalClose'),
    modalPoster: el('modalPoster'),
    modalBadge: el('modalBadge'),
    modalTitle: el('modalTitle'),
    modalYear: el('modalYear'),
    modalRuntime: el('modalRuntime'),
    modalPhase: el('modalPhase'),
    modalStars: el('modalStars'),
    modalWatched: el('modalWatched'),
    modalFavBtn: el('modalFavBtn'),
    modalNotesInput: el('modalNotesInput'),
    modalWatchDate: el('modalWatchDate'),
    modalSaveBtn: el('modalSaveBtn'),
    collectionModal: el('collectionModal'),
    collectionModalClose: el('collectionModalClose'),
    collectionNameInput: el('collectionNameInput'),
    collectionDescInput: el('collectionDescInput'),
    collectionCreateBtn: el('collectionCreateBtn'),
    shortcutsModal: el('shortcutsModal'),
    shortcutsModalClose: el('shortcutsModalClose'),
    toastContainer: el('toastContainer'),
    backToTop: el('backToTop'),
    fabBtn: el('fabBtn'),
    fabMenu: el('fabMenu'),
    fabRandom: el('fabRandom'),
    fabAddCollection: el('fabAddCollection'),
    fabImport: el('fabImport'),
    randomMovieBtn: el('randomMovieBtn'),
    fullscreenBtn: el('fullscreenBtn'),
    confettiCanvas: el('confettiCanvas'),
    particleCanvas: el('particleCanvas'),
    scrollProgressFill: document.querySelector('.scroll-progress-fill'),
    searchDropdown: el('searchDropdown'),
    searchResults: el('searchResults'),
    searchHistory: el('searchHistory'),
    fullscreenPreview: el('fullscreenPreview'),
    previewBg: el('previewBg'),
    previewPoster: el('previewPoster'),
    previewTitle: el('previewTitle'),
    previewMeta: el('previewMeta'),
    previewOpenBtn: el('previewOpenBtn'),
    previewCloseBtn: el('previewCloseBtn'),
    storylinesGrid: el('storylinesGrid'),
    storylinesView: el('storylinesView'),
    storylineDetailView: el('storylineDetailView'),
    storylineDetailTitle: el('storylineDetailTitle'),
    storylineDetailContent: el('storylineDetailContent'),
    storylineBackBtn: el('storylineBackBtn'),
    charactersGrid: el('charactersGrid'),
    moreGrid: el('moreGrid'),
    mobileBottomNav: el('mobileBottomNav'),
    aboutPage: el('page-about'),
    morePage: el('page-more'),
    charactersPage: el('page-characters')
  };
}

function el(id) { return document.getElementById(id); }

/* ═══════════════════════════════════════════════════════════════
   LOADING SCREEN
   ═══════════════════════════════════════════════════════════════ */
function initLoadingScreen() {
  var progress = 0;
  var steps = [
    { target: 30, text: 'Loading collections...' },
    { target: 60, text: 'Rendering cards...' },
    { target: 85, text: 'Applying settings...' },
    { target: 100, text: 'Ready!' }
  ];
  var stepIndex = 0;

  var interval = setInterval(function() {
    if (stepIndex < steps.length) {
      var step = steps[stepIndex];
      progress += (step.target - progress) * 0.3;
      if (progress >= step.target - 1) {
        progress = step.target;
        stepIndex++;
      }
      DOM.loadingBar.style.width = progress + '%';
      DOM.loadingText.textContent = steps[Math.min(stepIndex, steps.length - 1)] ? steps[Math.min(stepIndex, steps.length - 1)].text : 'Ready!';
    }
    if (progress >= 100) {
      clearInterval(interval);
      setTimeout(function() {
        DOM.loadingScreen.classList.add('fade-out');
        DOM.app.classList.add('visible');
        setTimeout(function() { DOM.loadingScreen.style.display = 'none'; }, 600);
      }, 300);
    }
  }, 120);
}

/* ═══════════════════════════════════════════════════════════════
   DATA LOADING - Marvel JSON & LocalStorage
   ═══════════════════════════════════════════════════════════════ */
function loadMarvelData() {
  return fetch('data/marvel.json')
    .then(function(res) { return res.json(); })
    .then(function(data) {
      var existingItems = (State.collections.marvel && State.collections.marvel.items) || [];
      var existingMap = {};
      existingItems.forEach(function(item) { existingMap[item.id] = item; });
      State.collections.marvel = {
        name: data.collection,
        description: data.description,
        items: data.items.map(function(item) {
          var existing = existingMap[item.id];
          return Object.assign({}, item, existing ? {
            watched: existing.watched || false,
            favorite: existing.favorite || false,
            rating: existing.rating || 0,
            notes: existing.notes || '',
            watchDate: existing.watchDate || ''
          } : {
            watched: false,
            favorite: false,
            rating: 0,
            notes: '',
            watchDate: ''
          });
        })
      };
      saveToStorage();
    })
    .catch(function(err) {
      console.warn('Could not load marvel.json:', err);
      if (!State.collections.marvel) {
        State.collections.marvel = { name: 'Marvel Cinematic Universe', description: 'Complete MCU Timeline', items: [] };
      }
    });
}

/* ═══════════════════════════════════════════════════════════════
   STORYLINE DATA LOADING
   ═══════════════════════════════════════════════════════════════ */
function loadStorylineData() {
  return fetch('data/storylines.json')
    .then(function(res) { return res.json(); })
    .then(function(data) {
      STORYLINES = data.storylines || [];
    })
    .catch(function(err) {
      console.warn('Could not load storylines.json:', err);
      STORYLINES = [];
    });
}

/* ═══════════════════════════════════════════════════════════════
   LOCAL STORAGE
   ═══════════════════════════════════════════════════════════════ */
function saveToStorage() {
  try {
    localStorage.setItem(STORAGE_PREFIX + 'collections', JSON.stringify(State.collections));
    localStorage.setItem(STORAGE_PREFIX + 'settings', JSON.stringify(State.settings));
    localStorage.setItem(STORAGE_PREFIX + 'activeCollection', State.activeCollection);
    localStorage.setItem(STORAGE_PREFIX + 'achievements', JSON.stringify(State.unlockedAchievements));
    localStorage.setItem(STORAGE_PREFIX + 'watchHistory', JSON.stringify(State.watchHistory));
    localStorage.setItem(STORAGE_PREFIX + 'streak', String(State.streak));
    localStorage.setItem(STORAGE_PREFIX + 'sidebarCollapsed', String(State.sidebarCollapsed));
    localStorage.setItem(STORAGE_PREFIX + 'searchHistory', JSON.stringify(State.searchHistory));
  } catch (e) { console.warn('LocalStorage save failed:', e); }
}

function loadFromStorage() {
  try {
    var c = localStorage.getItem(STORAGE_PREFIX + 'collections');
    if (c) State.collections = JSON.parse(c);
    var s = localStorage.getItem(STORAGE_PREFIX + 'settings');
    if (s) State.settings = Object.assign({}, State.settings, JSON.parse(s));
    var a = localStorage.getItem(STORAGE_PREFIX + 'activeCollection');
    if (a) State.activeCollection = a;
    var ach = localStorage.getItem(STORAGE_PREFIX + 'achievements');
    if (ach) State.unlockedAchievements = JSON.parse(ach);
    var h = localStorage.getItem(STORAGE_PREFIX + 'watchHistory');
    if (h) State.watchHistory = JSON.parse(h);
    var st = localStorage.getItem(STORAGE_PREFIX + 'streak');
    if (st) State.streak = parseInt(st, 10) || 0;
    var sb = localStorage.getItem(STORAGE_PREFIX + 'sidebarCollapsed');
    if (sb === 'true') State.sidebarCollapsed = true;
    var sh = localStorage.getItem(STORAGE_PREFIX + 'searchHistory');
    if (sh) State.searchHistory = JSON.parse(sh);
  } catch (e) { console.warn('LocalStorage load failed:', e); }
}

/* ═══════════════════════════════════════════════════════════════
   HELPERS
   ═══════════════════════════════════════════════════════════════ */
function getActiveCollection() {
  return State.collections[State.activeCollection] || { name: '', items: [] };
}

function getFilteredItems() {
  var items = (getActiveCollection().items || []).slice();
  var q = State.searchQuery.toLowerCase();
  if (q) {
    items = items.filter(function(m) {
      return m.title.toLowerCase().indexOf(q) !== -1 ||
        String(m.year).indexOf(q) !== -1 ||
        (m.phase && String(m.phase).toLowerCase().indexOf(q) !== -1) ||
        (m.type && m.type.toLowerCase().indexOf(q) !== -1);
    });
  }
  switch (State.filter) {
    case 'watched': items = items.filter(function(m) { return m.watched; }); break;
    case 'unwatched': items = items.filter(function(m) { return !m.watched; }); break;
    case 'favorites': items = items.filter(function(m) { return m.favorite; }); break;
    case 'movie': items = items.filter(function(m) { return m.type === 'movie'; }); break;
    case 'series': items = items.filter(function(m) { return m.type === 'series'; }); break;
  }
  if (State.phaseFilter !== 'all') {
    items = items.filter(function(m) { return String(m.phase) === State.phaseFilter; });
  }
  items.sort(function(a, b) {
    switch (State.sort) {
      case 'title': return a.title.localeCompare(b.title);
      case 'year': return a.year - b.year;
      case 'runtime': return (a.runtime || 0) - (b.runtime || 0);
      case 'releaseOrder': return (a.releaseOrder || 0) - (b.releaseOrder || 0);
      default: return (a.timelineOrder || 0) - (b.timelineOrder || 0);
    }
  });
  return items;
}

function debounce(fn, delay) {
  var timer;
  return function() {
    var args = arguments;
    var self = this;
    clearTimeout(timer);
    timer = setTimeout(function() { fn.apply(self, args); }, delay);
  };
}

function formatMinutes(mins) {
  if (!mins) return '0m';
  var h = Math.floor(mins / 60);
  var m = mins % 60;
  if (h === 0) return m + 'm';
  if (m === 0) return h + 'h';
  return h + 'h ' + m + 'm';
}

function formatHours(mins) {
  if (!mins) return '0h';
  return Math.round(mins / 60) + 'h';
}

function todayStr() {
  return new Date().toISOString().split('T')[0];
}

function escapeHTML(str) {
  var div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

/* ═══════════════════════════════════════════════════════════════
   TOAST NOTIFICATIONS
   ═══════════════════════════════════════════════════════════════ */
function showToast(message, type) {
  type = type || 'success';
  var toast = document.createElement('div');
  toast.className = 'toast toast-' + type;
  var icons = { success: '\u2713', error: '\u2717', info: '\u2139' };
  toast.innerHTML = '<span class="toast-icon">' + (icons[type] || '') + '</span><span>' + message + '</span>';
  DOM.toastContainer.appendChild(toast);
  setTimeout(function() {
    toast.classList.add('toast-exit');
    setTimeout(function() { toast.remove(); }, 300);
  }, TOAST_DURATION);
}

/* ═══════════════════════════════════════════════════════════════
   CONFETTI ANIMATION
   ═══════════════════════════════════════════════════════════════ */
function fireConfetti() {
  var canvas = DOM.confettiCanvas;
  var ctx = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  var colors = ['#FFD54A', '#E62429', '#00B4D8', '#06D6A0', '#BB86FC', '#FF6B6B'];
  var particles = [];
  var i;
  for (i = 0; i < 120; i++) {
    particles.push({
      x: Math.random() * canvas.width,
      y: -20 - Math.random() * 200,
      w: 6 + Math.random() * 6,
      h: 4 + Math.random() * 4,
      color: colors[Math.floor(Math.random() * colors.length)],
      vx: (Math.random() - 0.5) * 4,
      vy: 2 + Math.random() * 4,
      rotation: Math.random() * 360,
      rotSpeed: (Math.random() - 0.5) * 10,
      life: 1
    });
  }
  var running = true;
  function animate() {
    if (!running) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    var alive = false;
    for (var j = 0; j < particles.length; j++) {
      var p = particles[j];
      if (p.life <= 0) continue;
      alive = true;
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.05;
      p.rotation += p.rotSpeed;
      p.life -= 0.008;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate((p.rotation * Math.PI) / 180);
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }
    if (alive) {
      requestAnimationFrame(animate);
    } else {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      running = false;
    }
  }
  animate();
}

/* ═══════════════════════════════════════════════════════════════
   SIDEBAR & NAVIGATION
   ═══════════════════════════════════════════════════════════════ */
function renderSidebar() {
  if (State.sidebarCollapsed) DOM.sidebar.classList.add('collapsed');
  else DOM.sidebar.classList.remove('collapsed');
  updateActiveNav();
}

function updateActiveNav() {
  document.querySelectorAll('.nav-item').forEach(function(item) {
    item.classList.toggle('active', item.dataset.page === State.currentPage);
  });
}

function updateBottomNav() {
  if (!DOM.mobileBottomNav) return;
  DOM.mobileBottomNav.querySelectorAll('.bottom-nav-item').forEach(function(item) {
    var page = item.dataset.page;
    var isActive = page === State.currentPage;
    if (page === 'storylines' && item.dataset.hint === 'timeline') {
      isActive = false;
    }
    item.classList.toggle('active', isActive);
  });
}

function navigateTo(page) {
  State.currentPage = page;
  DOM.pages.forEach(function(p) { p.classList.toggle('active', p.id === 'page-' + page); });
  updateActiveNav();
  updateBottomNav();
  DOM.mainContent.scrollTop = 0;
  if (page === 'statistics') updateStats();
  if (page === 'achievements') renderAchievements();
  if (page === 'calendar') renderCalendar();
  if (page === 'settings') syncSettingsUI();
  if (page === 'storylines') {
    closeStorylineDetail();
    renderStorylines();
  }
  if (page === 'characters') renderCharacters();
  closeSearchDropdown();
  requestAnimationFrame(function() {
    revealScrollElements();
    initCardTilt();
  });
}

/* ═══════════════════════════════════════════════════════════════
   COLLECTION TABS
   ═══════════════════════════════════════════════════════════════ */
function renderCollectionTabs() {
  var frag = document.createDocumentFragment();
  Object.keys(State.collections).forEach(function(key) {
    var col = State.collections[key];
    var tab = document.createElement('button');
    tab.className = 'collection-tab' + (key === State.activeCollection ? ' active' : '');
    tab.dataset.collection = key;
    tab.textContent = col.name;
    var count = document.createElement('span');
    count.className = 'tab-count';
    count.textContent = ' (' + (col.items || []).length + ')';
    tab.appendChild(count);
    frag.appendChild(tab);
  });
  DOM.collectionTabs.innerHTML = '';
  DOM.collectionTabs.appendChild(frag);
}

/* ═══════════════════════════════════════════════════════════════
   MOVIE CARDS RENDERING
   ═══════════════════════════════════════════════════════════════ */
function renderMovies() {
  var items = getFilteredItems();
  var frag = document.createDocumentFragment();
  if (items.length === 0) {
    DOM.moviesGrid.innerHTML = '';
    DOM.moviesGrid.appendChild(DOM.emptyState);
    DOM.emptyState.classList.remove('hidden');
    return;
  }
  DOM.emptyState.classList.add('hidden');
  items.forEach(function(movie, index) {
    frag.appendChild(createMovieCard(movie, index));
  });
  DOM.moviesGrid.innerHTML = '';
  DOM.moviesGrid.appendChild(frag);
}

function createMovieCard(movie, index) {
  var card = document.createElement('div');
  card.className = 'movie-card';
  card.dataset.id = movie.id;
  card.style.animationDelay = Math.min(index * 0.03, 0.6) + 's';
  var starsHTML = '';
  for (var i = 1; i <= 5; i++) {
    starsHTML += '<span class="card-star ' + (i <= movie.rating ? 'filled' : '') + '">\u2605</span>';
  }
  var posterContent = movie.poster
    ? '<img class="card-poster-img" src="' + movie.poster + '" alt="' + escapeHTML(movie.title) + '" loading="lazy">'
    : '<div class="poster-placeholder"><span>' + (movie.type === 'series' ? '\uD83D\uDCFA' : '\uD83C\uDFAC') + '</span><span class="poster-placeholder-text">' + (movie.type === 'series' ? 'Series' : 'Movie') + '</span></div>';
  card.innerHTML =
    '<div class="card-poster">' +
      posterContent +
      '<div class="card-badges">' +
        '<span class="card-badge ' + (movie.type === 'series' ? 'badge-series' : 'badge-movie') + '">' + (movie.type === 'series' ? 'Series' : 'Movie') + '</span>' +
        '<span class="card-badge badge-phase">P' + movie.phase + '</span>' +
      '</div>' +
      '<button class="card-fav-btn ' + (movie.favorite ? 'active' : '') + '" data-action="fav" aria-label="Toggle favorite">\u2665</button>' +
      '<div class="card-check ' + (movie.watched ? 'checked' : '') + '" data-action="check" aria-label="Toggle watched">\u2713</div>' +
    '</div>' +
    '<div class="card-info">' +
      '<div class="card-title">' + escapeHTML(movie.title) + '</div>' +
      '<div class="card-meta">' +
        '<span>' + movie.year + '</span><span>\u00B7</span><span>' + formatMinutes(movie.runtime) + '</span>' +
      '</div>' +
      '<div class="card-rating">' + starsHTML + '</div>' +
    '</div>';
  return card;
}

/* ═══════════════════════════════════════════════════════════════
   DASHBOARD
   ═══════════════════════════════════════════════════════════════ */
function updateDashboard() {
  var items = getActiveCollection().items || [];
  var total = items.length;
  var watched = items.filter(function(m) { return m.watched; }).length;
  var remaining = total - watched;
  var percent = total > 0 ? Math.round((watched / total) * 100) : 0;
  var totalMinutes = items.reduce(function(s, m) { return s + (m.runtime || 0); }, 0);
  var watchedMinutes = items.filter(function(m) { return m.watched; }).reduce(function(s, m) { return s + (m.runtime || 0); }, 0);
  var remainingMinutes = totalMinutes - watchedMinutes;
  var circumference = 2 * Math.PI * 52;
  var offset = circumference - (percent / 100) * circumference;
  DOM.progressRing.style.strokeDashoffset = offset;
  animateCounter(DOM.statWatched, watched);
  animateCounter(DOM.statRemaining, remaining);
  DOM.statHoursWatched.textContent = formatHours(watchedMinutes);
  DOM.statHoursRemaining.textContent = formatHours(remainingMinutes);
  DOM.progressPercent.textContent = percent + '%';
  DOM.countdownValue.textContent = remaining;
  var col = getActiveCollection();
  DOM.heroTitle.textContent = col.name || 'CineTrack';
  DOM.heroSubtitle.textContent = 'Track your journey through ' + (col.name || 'your collection');
  var today = todayStr();
  var watchedToday = Object.keys(State.watchHistory).filter(function(d) { return d === today; }).length;
  var goalPct = Math.min((watchedToday / GOAL_PER_DAY) * 100, 100);
  DOM.goalBar.style.width = goalPct + '%';
  DOM.goalText.textContent = watchedToday + ' / ' + GOAL_PER_DAY + ' movies today';
  calculateStreak();
  DOM.streakDays.textContent = State.streak;
  var recentlyWatchedItems = items.filter(function(m) { return m.watched && m.watchDate; })
    .sort(function(a, b) { return new Date(b.watchDate) - new Date(a.watchDate); }).slice(0, 8);
  renderHorizontalCards(DOM.continueWatching, recentlyWatchedItems, 'Start watching to see your progress here.');
  var lastWatched = items.filter(function(m) { return m.watchDate; })
    .sort(function(a, b) { return new Date(b.watchDate) - new Date(a.watchDate); }).slice(0, 8);
  renderHorizontalCards(DOM.recentlyWatched, lastWatched, 'No recently watched items.');
  var nextUp = items.find(function(m) { return !m.watched; });
  if (nextUp) {
    var nextUpPoster = nextUp.poster
      ? '<img src="' + nextUp.poster + '" alt="' + escapeHTML(nextUp.title) + '" style="width:100%;height:100%;object-fit:cover;border-radius:var(--radius-md);" loading="lazy">'
      : '<div class="poster-placeholder" style="width:100%;height:100%;border-radius:var(--radius-md);"><span>\uD83C\uDFAC</span></div>';
    DOM.upNext.innerHTML =
      '<div class="up-next-poster">' + nextUpPoster + '</div>' +
      '<div class="up-next-info"><h3>' + escapeHTML(nextUp.title) + '</h3><p>' + nextUp.year + ' \u00B7 ' + formatMinutes(nextUp.runtime) + ' \u00B7 Phase ' + nextUp.phase + '</p></div>';
  } else {
    DOM.upNext.innerHTML = '<div class="empty-state-mini">You have watched everything! Great job!</div>';
  }
}

function renderHorizontalCards(container, items, emptyMsg) {
  if (items.length === 0) {
    container.innerHTML = '<div class="empty-state-mini">' + emptyMsg + '</div>';
    return;
  }
  var frag = document.createDocumentFragment();
  items.forEach(function(movie, i) {
    var card = document.createElement('div');
    card.className = 'movie-card';
    card.style.minWidth = '180px';
    card.style.maxWidth = '200px';
    card.style.animationDelay = (i * 0.05) + 's';
    card.dataset.id = movie.id;
    var posterHTML = movie.poster
      ? '<img class="card-poster-img" src="' + movie.poster + '" alt="' + escapeHTML(movie.title) + '" loading="lazy">'
      : '<div class="poster-placeholder"><span>' + (movie.type === 'series' ? '\uD83D\uDCFA' : '\uD83C\uDFAC') + '</span></div>';
    card.innerHTML =
      '<div class="card-poster">' + posterHTML +
        '<div class="card-badges"><span class="card-badge ' + (movie.type === 'series' ? 'badge-series' : 'badge-movie') + '">' + (movie.type === 'series' ? 'Series' : 'Movie') + '</span></div>' +
      '</div>' +
      '<div class="card-info"><div class="card-title">' + escapeHTML(movie.title) + '</div><div class="card-meta"><span>' + movie.year + '</span></div></div>';
    frag.appendChild(card);
  });
  container.innerHTML = '';
  container.appendChild(frag);
  requestAnimationFrame(function() {
    initCardTilt();
    initProgressiveImages();
  });
}

function animateCounter(el, target) {
  var current = parseInt(el.textContent, 10) || 0;
  if (current === target) { el.textContent = target; return; }
  var diff = target - current;
  var steps = 20;
  var step = 0;
  var interval = setInterval(function() {
    step++;
    el.textContent = Math.round(current + (diff * step) / steps);
    if (step >= steps) clearInterval(interval);
  }, 20);
}

/* ═══════════════════════════════════════════════════════════════
   STREAK CALCULATION
   ═══════════════════════════════════════════════════════════════ */
function calculateStreak() {
  var dates = Object.keys(State.watchHistory).sort().reverse();
  if (dates.length === 0) { State.streak = 0; return; }
  var streak = 1;
  var today = new Date(); today.setHours(0, 0, 0, 0);
  var lastWatch = new Date(dates[0]); lastWatch.setHours(0, 0, 0, 0);
  var diffDays = Math.floor((today - lastWatch) / (1000 * 60 * 60 * 24));
  if (diffDays > 1) { State.streak = 0; return; }
  for (var i = 1; i < dates.length; i++) {
    var curr = new Date(dates[i - 1]); curr.setHours(0, 0, 0, 0);
    var prev = new Date(dates[i]); prev.setHours(0, 0, 0, 0);
    var diff = Math.floor((curr - prev) / (1000 * 60 * 60 * 24));
    if (diff <= 1) streak++;
    else break;
  }
  State.streak = streak;
}

/* ═══════════════════════════════════════════════════════════════
   STATISTICS
   ═══════════════════════════════════════════════════════════════ */
function updateStats() {
  var items = getActiveCollection().items || [];
  var total = items.length;
  var completed = items.filter(function(m) { return m.watched; }).length;
  var remaining = total - completed;
  var pct = total > 0 ? Math.round((completed / total) * 100) : 0;
  var watchedMin = items.filter(function(m) { return m.watched; }).reduce(function(s, m) { return s + (m.runtime || 0); }, 0);
  var remainingMin = items.filter(function(m) { return !m.watched; }).reduce(function(s, m) { return s + (m.runtime || 0); }, 0);
  var favs = items.filter(function(m) { return m.favorite; }).length;
  var rated = items.filter(function(m) { return m.rating > 0; });
  var avgRating = rated.length > 0 ? (rated.reduce(function(s, m) { return s + m.rating; }, 0) / rated.length).toFixed(1) : '0';
  var runtimes = items.map(function(m) { return m.runtime; }).filter(function(r) { return r > 0; });
  var longest = runtimes.length > 0 ? Math.max.apply(null, runtimes) : 0;
  var shortest = runtimes.length > 0 ? Math.min.apply(null, runtimes) : 0;
  var longestItem = items.find(function(m) { return m.runtime === longest; });
  var shortestItem = items.find(function(m) { return m.runtime === shortest; });
  document.getElementById('sdTotal').textContent = total;
  document.getElementById('sdCompleted').textContent = completed;
  document.getElementById('sdRemaining2').textContent = remaining;
  document.getElementById('sdPercent').textContent = pct + '%';
  document.getElementById('sdHoursW').textContent = formatHours(watchedMin);
  document.getElementById('sdHoursR').textContent = formatHours(remainingMin);
  document.getElementById('sdFavs').textContent = favs;
  document.getElementById('sdAvgRating').textContent = avgRating;
  document.getElementById('sdLongest').textContent = longestItem ? longestItem.title.substring(0, 15) : '\u2014';
  document.getElementById('sdShortest').textContent = shortestItem ? shortestItem.title.substring(0, 15) : '\u2014';
  document.getElementById('sdStreak').textContent = State.streak;
  drawMonthlyChart(items);
  drawPhaseChart(items);
}

function drawMonthlyChart(items) {
  var canvas = DOM.monthlyChart;
  if (!canvas) return;
  var ctx = canvas.getContext('2d');
  var dpr = window.devicePixelRatio || 1;
  canvas.width = canvas.offsetWidth * dpr;
  canvas.height = 300 * dpr;
  ctx.scale(dpr, dpr);
  var W = canvas.offsetWidth, H = 300;
  ctx.clearRect(0, 0, W, H);
  var months = [];
  var now = new Date();
  var i;
  for (i = 11; i >= 0; i--) {
    var d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    var label = d.toLocaleDateString('en-US', { month: 'short' });
    var y = d.getFullYear(), m = d.getMonth();
    var count = items.filter(function(item) {
      if (!item.watchDate) return false;
      var wd = new Date(item.watchDate);
      return wd.getFullYear() === y && wd.getMonth() === m;
    }).length;
    months.push({ label: label, count: count });
  }
  var maxVal = Math.max.apply(null, months.map(function(m) { return m.count; }).concat([1]));
  var barWidth = (W - 80) / 12 - 8;
  var chartHeight = H - 60;
  var borderColor = getComputedStyle(document.documentElement).getPropertyValue('--border').trim() || '#2A2A2A';
  var textColor = getComputedStyle(document.documentElement).getPropertyValue('--text-muted').trim() || '#666';
  var textPrimary = getComputedStyle(document.documentElement).getPropertyValue('--text-primary').trim() || '#fff';
  var accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#FFD54A';
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 0.5;
  for (i = 0; i <= 4; i++) {
    var gy = 30 + (chartHeight / 4) * i;
    ctx.beginPath(); ctx.moveTo(50, gy); ctx.lineTo(W - 10, gy); ctx.stroke();
  }
  months.forEach(function(month, idx) {
    var x = 50 + idx * (barWidth + 8);
    var barH = (month.count / maxVal) * chartHeight;
    var by = 30 + chartHeight - barH;
    var grad = ctx.createLinearGradient(x, by, x, 30 + chartHeight);
    grad.addColorStop(0, accent);
    grad.addColorStop(1, accent + '33');
    ctx.fillStyle = grad;
    var r = Math.min(4, barWidth / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, by); ctx.lineTo(x + barWidth - r, by);
    ctx.quadraticCurveTo(x + barWidth, by, x + barWidth, by + r);
    ctx.lineTo(x + barWidth, 30 + chartHeight); ctx.lineTo(x, 30 + chartHeight);
    ctx.lineTo(x, by + r); ctx.quadraticCurveTo(x, by, x + r, by);
    ctx.fill();
    ctx.fillStyle = textColor;
    ctx.font = '11px -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(month.label, x + barWidth / 2, H - 10);
    if (month.count > 0) {
      ctx.fillStyle = textPrimary;
      ctx.font = 'bold 11px -apple-system, sans-serif';
      ctx.fillText(month.count, x + barWidth / 2, by - 6);
    }
  });
}

function drawPhaseChart(items) {
  var canvas = DOM.phaseChart;
  if (!canvas) return;
  var ctx = canvas.getContext('2d');
  var dpr = window.devicePixelRatio || 1;
  canvas.width = canvas.offsetWidth * dpr;
  canvas.height = 300 * dpr;
  ctx.scale(dpr, dpr);
  var W = canvas.offsetWidth, H = 300;
  ctx.clearRect(0, 0, W, H);
  var phases = {};
  items.forEach(function(m) {
    var p = m.phase || 0;
    if (!phases[p]) phases[p] = { total: 0, watched: 0 };
    phases[p].total++;
    if (m.watched) phases[p].watched++;
  });
  var phaseKeys = Object.keys(phases).sort(function(a, b) { return a - b; });
  var barHeight = 36, gap = 16, leftPad = 80, rightPad = 40;
  var chartWidth = W - leftPad - rightPad;
  var borderColor = getComputedStyle(document.documentElement).getPropertyValue('--border').trim() || '#2A2A2A';
  var textSecondary = getComputedStyle(document.documentElement).getPropertyValue('--text-secondary').trim() || '#A0A0A0';
  var accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#FFD54A';
  phaseKeys.forEach(function(key, i) {
    var y = 30 + i * (barHeight + gap);
    var p = phases[key];
    ctx.fillStyle = textSecondary;
    ctx.font = '13px -apple-system, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('Phase ' + key, leftPad - 12, y + barHeight / 2 + 4);
    ctx.fillStyle = borderColor;
    roundRect(ctx, leftPad, y, chartWidth, barHeight, 6);
    ctx.fill();
    var pct = p.total > 0 ? p.watched / p.total : 0;
    var pw = Math.max(pct * chartWidth, pct > 0 ? 4 : 0);
    if (pw > 0) {
      var grad = ctx.createLinearGradient(leftPad, 0, leftPad + pw, 0);
      grad.addColorStop(0, accent);
      grad.addColorStop(1, accent + 'AA');
      ctx.fillStyle = grad;
      roundRect(ctx, leftPad, y, pw, barHeight, 6);
      ctx.fill();
    }
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(p.watched + ' / ' + p.total, leftPad + 8, y + barHeight / 2 + 4);
  });
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r); ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h); ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r); ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/* ═══════════════════════════════════════════════════════════════
   ACHIEVEMENTS
   ═══════════════════════════════════════════════════════════════ */
function renderAchievements() {
  var items = getActiveCollection().items || [];
  var stats = buildAchievementStats(items);
  var frag = document.createDocumentFragment();
  ACHIEVEMENTS.forEach(function(ach) {
    var unlocked = State.unlockedAchievements.indexOf(ach.id) !== -1;
    var card = document.createElement('div');
    card.className = 'achievement-card ' + (unlocked ? 'unlocked' : 'locked');
    card.innerHTML =
      '<div class="achievement-card-icon">' + ach.icon + '</div>' +
      '<div class="achievement-card-title">' + ach.title + '</div>' +
      '<div class="achievement-card-desc">' + ach.desc + '</div>' +
      (unlocked ? '<div class="unlock-date">\u2713 Unlocked</div>' : '');
    frag.appendChild(card);
  });
  DOM.achievementsGrid.innerHTML = '';
  DOM.achievementsGrid.appendChild(frag);
}

function buildAchievementStats(items) {
  var stats = {
    watched: items.filter(function(m) { return m.watched; }).length,
    favorites: items.filter(function(m) { return m.favorite; }).length,
    rated: items.filter(function(m) { return m.rating > 0; }).length,
    hoursWatched: items.filter(function(m) { return m.watched; }).reduce(function(s, m) { return s + (m.runtime || 0); }, 0) / 60,
    streak: State.streak,
    phaseComplete: {}
  };
  for (var p = 1; p <= 6; p++) {
    var phaseItems = items.filter(function(m) { return m.phase === p; });
    stats.phaseComplete[p] = phaseItems.length > 0 && phaseItems.every(function(m) { return m.watched; });
  }
  return stats;
}

function checkAchievements() {
  var items = getActiveCollection().items || [];
  var stats = buildAchievementStats(items);
  ACHIEVEMENTS.forEach(function(ach) {
    if (State.unlockedAchievements.indexOf(ach.id) === -1 && ach.check(stats)) {
      State.unlockedAchievements.push(ach.id);
      showAchievementPopup(ach);
      saveToStorage();
    }
  });
}

function showAchievementPopup(ach) {
  DOM.achievementIcon.textContent = ach.icon;
  DOM.achievementTitle.textContent = ach.title;
  DOM.achievementDesc.textContent = ach.desc;
  DOM.achievementPopup.classList.remove('hidden');
  fireConfetti();
}

/* ═══════════════════════════════════════════════════════════════
   CALENDAR
   ═══════════════════════════════════════════════════════════════ */
function renderCalendar() {
  var date = State.calendarDate;
  var year = date.getFullYear(), month = date.getMonth();
  DOM.calMonthLabel.textContent = date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  var firstDay = new Date(year, month, 1).getDay();
  var daysInMonth = new Date(year, month + 1, 0).getDate();
  var today = new Date();
  var days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var frag = document.createDocumentFragment();
  days.forEach(function(d) {
    var header = document.createElement('div');
    header.className = 'cal-header';
    header.textContent = d;
    frag.appendChild(header);
  });
  for (var i = 0; i < firstDay; i++) {
    var empty = document.createElement('div');
    empty.className = 'cal-day empty';
    frag.appendChild(empty);
  }
  for (var d = 1; d <= daysInMonth; d++) {
    var cell = document.createElement('div');
    cell.className = 'cal-day';
    var dateStr = year + '-' + String(month + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0');
    if (today.getFullYear() === year && today.getMonth() === month && today.getDate() === d) cell.classList.add('today');
    var hasWatch = State.watchHistory[dateStr];
    cell.innerHTML = '<span class="cal-day-num">' + d + '</span>' + (hasWatch ? '<span class="cal-dot"></span>' : '');
    frag.appendChild(cell);
  }
  DOM.calendarGrid.innerHTML = '';
  DOM.calendarGrid.appendChild(frag);
}

/* ═══════════════════════════════════════════════════════════════
   STORYLINES
   ═══════════════════════════════════════════════════════════════ */
function getStorylineProgress(storyline) {
  var items = getActiveCollection().items || [];
  var total = storyline.items.length;
  if (total === 0) return { watched: 0, total: 0, percent: 0 };
  var watched = storyline.items.filter(function(si) {
    var movie = items.find(function(m) { return m.id === si.id; });
    return movie && movie.watched;
  }).length;
  return { watched: watched, total: total, percent: Math.round((watched / total) * 100) };
}

function getStorylineStatus(progress) {
  if (progress.percent === 100) return 'completed';
  if (progress.percent > 0) return 'in-progress';
  return 'not-started';
}

function getStatusLabel(status) {
  switch (status) {
    case 'completed': return 'Completed';
    case 'in-progress': return 'In Progress';
    default: return 'Not Started';
  }
}

function getNextStorylineProject(storyline) {
  var items = getActiveCollection().items || [];
  for (var i = 0; i < storyline.items.length; i++) {
    var movie = items.find(function(m) { return m.id === storyline.items[i].id; });
    if (movie && !movie.watched) return movie;
  }
  return null;
}

function getLastWatchedStorylineProject(storyline) {
  var items = getActiveCollection().items || [];
  var last = null;
  storyline.items.forEach(function(si) {
    var movie = items.find(function(m) { return m.id === si.id; });
    if (movie && movie.watched && movie.watchDate) {
      if (!last || new Date(movie.watchDate) > new Date(last.watchDate)) {
        last = movie;
      }
    }
  });
  return last;
}

function renderStorylines() {
  if (!DOM.storylinesGrid) return;
  var frag = document.createDocumentFragment();
  STORYLINES.forEach(function(storyline, index) {
    var progress = getStorylineProgress(storyline);
    var status = getStorylineStatus(progress);
    var card = document.createElement('div');
    card.className = 'storyline-card';
    card.dataset.storyline = storyline.id;
    card.style.animationDelay = Math.min(index * 0.05, 0.6) + 's';
    card.innerHTML =
      '<div class="storyline-card-icon">' + storyline.icon + '</div>' +
      '<div class="storyline-card-title">' + escapeHTML(storyline.title) + '</div>' +
      '<div class="storyline-card-status storyline-status-' + status + '">' + getStatusLabel(status) + '</div>' +
      '<div class="storyline-progress">' +
        '<div class="storyline-progress-bar-track"><div class="storyline-progress-bar-fill" style="width:' + progress.percent + '%"></div></div>' +
        '<div class="storyline-progress-text"><span>' + progress.watched + ' / ' + progress.total + '</span><span>' + progress.percent + '%</span></div>' +
      '</div>' +
      '<div class="storyline-card-meta">' +
        '<span>' + storyline.items.length + ' projects</span>' +
        '<span>' + (progress.percent === 100 ? 'Complete' : (progress.percent > 0 ? 'In Progress' : 'Not Started')) + '</span>' +
      '</div>';
    frag.appendChild(card);
  });
  DOM.storylinesGrid.innerHTML = '';
  DOM.storylinesGrid.appendChild(frag);
}

function openStorylineDetail(storylineId) {
  var storyline = STORYLINES.find(function(s) { return s.id === storylineId; });
  if (!storyline) return;
  State.activeStoryline = storylineId;
  DOM.storylinesView.classList.add('hidden');
  DOM.storylineDetailView.classList.remove('hidden');
  renderStorylineDetail(storyline);
}

function closeStorylineDetail() {
  State.activeStoryline = null;
  DOM.storylinesView.classList.remove('hidden');
  DOM.storylineDetailView.classList.add('hidden');
  renderStorylines();
}

function renderStorylineDetail(storyline) {
  var items = getActiveCollection().items || [];
  var progress = getStorylineProgress(storyline);
  var status = getStorylineStatus(progress);
  var nextProject = getNextStorylineProject(storyline);
  var lastWatched = getLastWatchedStorylineProject(storyline);
  DOM.storylineDetailTitle.textContent = storyline.title;

  var html = '<div class="storyline-timeline">';
  html += '<h3 class="storyline-timeline-header">Timeline</h3>';

  storyline.items.forEach(function(si, index) {
    var movie = items.find(function(m) { return m.id === si.id; });
    if (!movie) return;
    var isWatched = movie.watched;
    var isLastWatched = lastWatched && movie.id === lastWatched.id;
    var isNext = nextProject && movie.id === nextProject.id;
    var isLocked = !isWatched && !isNext;

    var dotClass = 'storyline-timeline-dot';
    if (isWatched) dotClass += ' watched';
    else if (isNext) dotClass += ' current';
    else if (isLocked) dotClass += ' locked';

    var lineClass = 'storyline-timeline-line';
    if (isWatched) lineClass += ' watched';

    var cardClass = 'storyline-timeline-card';
    if (isLocked) cardClass += ' locked-card';

    var posterHTML = movie.poster
      ? '<img src="' + movie.poster + '" alt="' + escapeHTML(movie.title) + '" loading="lazy">'
      : '<div class="poster-placeholder"><span>' + (movie.type === 'series' ? '\uD83D\uDCFA' : '\uD83C\uDFAC') + '</span></div>';

    var spoilerText = '';
    if (isWatched && si.spoilers) {
      spoilerText = '<div class="storyline-timeline-spoiler">' + escapeHTML(si.spoilers) + '</div>';
    } else if (!isWatched) {
      spoilerText = '<div class="storyline-timeline-spoiler spoiler-hidden">Watch to reveal details</div>';
    }

    var checkHTML = isWatched
      ? '<div class="storyline-timeline-check watched">\u2713 Watched</div>'
      : '<div class="storyline-timeline-check unwatched">Not watched</div>';

    html += '<div class="storyline-timeline-item">';
    html += '<div class="storyline-timeline-connector">';
    html += '<div class="' + dotClass + '"></div>';
    if (index < storyline.items.length - 1) {
      html += '<div class="' + lineClass + '"></div>';
    }
    html += '</div>';
    html += '<div class="storyline-timeline-content">';
    html += '<div class="' + cardClass + '" data-movie-id="' + movie.id + '">';
    html += '<div class="storyline-timeline-poster">' + posterHTML + '</div>';
    html += '<div class="storyline-timeline-info">';
    html += '<div class="storyline-timeline-title">' + escapeHTML(movie.title) + '</div>';
    html += '<div class="storyline-timeline-meta">' + movie.year + ' \u00B7 ' + formatMinutes(movie.runtime) + ' \u00B7 ' + (movie.type === 'series' ? 'Series' : 'Movie') + '</div>';
    html += spoilerText;
    html += checkHTML;
    html += '</div></div></div></div>';
  });

  html += '</div>';

  html += '<div class="storyline-info-panel">';

  html += '<div class="storyline-info-card">';
  html += '<div class="info-hero-icon">' + storyline.icon + '</div>';
  html += '<div class="info-hero-title">' + escapeHTML(storyline.title) + '</div>';
  html += '<div class="storyline-card-status storyline-status-' + status + '" style="display:inline-block;margin-bottom:8px;">' + getStatusLabel(status) + '</div>';
  html += '<div class="storyline-progress">';
  html += '<div class="storyline-progress-bar-track"><div class="storyline-progress-bar-fill" style="width:' + progress.percent + '%"></div></div>';
  html += '<div class="storyline-progress-text"><span>' + progress.watched + ' / ' + progress.total + ' completed</span><span>' + progress.percent + '%</span></div>';
  html += '</div>';
  html += '</div>';

  html += '<div class="storyline-info-card">';
  html += '<h3>Story Summary</h3>';
  html += '<p>' + escapeHTML(storyline.summary) + '</p>';
  html += '</div>';

  if (nextProject) {
    var nextPoster = nextProject.poster
      ? '<img src="' + nextProject.poster + '" alt="' + escapeHTML(nextProject.title) + '" loading="lazy">'
      : '<div class="poster-placeholder"><span>\uD83C\uDFAC</span></div>';
    html += '<div class="storyline-info-card">';
    html += '<h3>Next Project</h3>';
    html += '<div class="storyline-next-project">';
    html += '<div class="storyline-next-poster">' + nextPoster + '</div>';
    html += '<div class="storyline-next-info">';
    html += '<div class="next-label">Up Next</div>';
    html += '<div class="next-title">' + escapeHTML(nextProject.title) + '</div>';
    html += '</div></div></div>';
  }

  html += '<div class="storyline-info-card">';
  html += '<h3>Main Characters</h3>';
  html += '<div class="storyline-characters-list">';
  storyline.characters.forEach(function(c) {
    html += '<span class="storyline-tag">' + escapeHTML(c) + '</span>';
  });
  html += '</div></div>';

  html += '<div class="storyline-info-card">';
  html += '<h3>Current Villain</h3>';
  html += '<div class="storyline-characters-list">';
  html += '<span class="storyline-tag villain-tag">' + escapeHTML(storyline.villain) + '</span>';
  html += '</div></div>';

  if (storyline.relatedStorylines && storyline.relatedStorylines.length > 0) {
    html += '<div class="storyline-info-card">';
    html += '<h3>Related Storylines</h3>';
    html += '<div class="storyline-characters-list">';
    storyline.relatedStorylines.forEach(function(rid) {
      var rel = STORYLINES.find(function(s) { return s.id === rid; });
      if (rel) {
        html += '<span class="storyline-related-link" data-storyline="' + rel.id + '">' + rel.icon + ' ' + escapeHTML(rel.title) + '</span>';
      }
    });
    html += '</div></div>';
  }

  html += '</div>';

  DOM.storylineDetailContent.innerHTML = html;
}

/* ═══════════════════════════════════════════════════════════════
   CHARACTERS PAGE
   ═══════════════════════════════════════════════════════════════ */
function renderCharacters() {
  var characterMap = {};
  STORYLINES.forEach(function(sl) {
    if (!sl.characters) return;
    sl.characters.forEach(function(name) {
      var key = name.toLowerCase();
      if (!characterMap[key]) {
        characterMap[key] = { name: name, storylines: [] };
      }
      if (characterMap[key].storylines.indexOf(sl.id) === -1) {
        characterMap[key].storylines.push(sl.id);
      }
    });
  });
  var chars = Object.values(characterMap).sort(function(a, b) {
    return a.name.localeCompare(b.name);
  });
  var frag = document.createDocumentFragment();
  chars.forEach(function(c) {
    var card = document.createElement('div');
    card.className = 'character-card';
    var initial = c.name.charAt(0).toUpperCase();
    var storylineTags = c.storylines.map(function(sid) {
      var sl = STORYLINES.find(function(s) { return s.id === sid; });
      return sl ? '<span class="character-storyline-tag" data-storyline="' + sl.id + '">' + sl.icon + ' ' + escapeHTML(sl.title) + '</span>' : '';
    }).join('');
    card.innerHTML =
      '<div class="character-avatar">' + initial + '</div>' +
      '<div class="character-info">' +
        '<div class="character-name">' + escapeHTML(c.name) + '</div>' +
        '<div class="character-storyline-count">' + c.storylines.length + ' storyline' + (c.storylines.length !== 1 ? 's' : '') + '</div>' +
        '<div class="character-storylines-list">' + storylineTags + '</div>' +
      '</div>';
    frag.appendChild(card);
  });
  DOM.charactersGrid.innerHTML = '';
  if (chars.length === 0) {
    DOM.charactersGrid.innerHTML = '<div class="empty-state"><div class="empty-icon">👤</div><h3>No characters found</h3></div>';
  } else {
    DOM.charactersGrid.appendChild(frag);
  }
}

/* ═══════════════════════════════════════════════════════════════
   COLLAPSIBLE CARDS
   ═══════════════════════════════════════════════════════════════ */
function initCollapsibles() {
  document.querySelectorAll('.collapsible-header').forEach(function(header) {
    header.addEventListener('click', function() {
      var card = header.closest('.collapsible-card');
      if (!card) return;
      card.classList.toggle('collapsed');
      var expanded = !card.classList.contains('collapsed');
      header.setAttribute('aria-expanded', expanded);
    });
    header.addEventListener('keydown', function(e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        header.click();
      }
    });
  });
}

/* ═══════════════════════════════════════════════════════════════
   SWIPE GESTURE ENGINE
   ═══════════════════════════════════════════════════════════════ */
var swipeState = { startX: 0, startY: 0, tracking: false };

function initSwipeGestures() {
  var mainEl = DOM.mainContent;
  var swipeHint = document.createElement('div');
  swipeHint.className = 'swipe-hint';
  swipeHint.textContent = '← Swipe to navigate →';
  swipeHint.setAttribute('aria-hidden', 'true');
  var swipePages = ['dashboard', 'storylines', 'statistics'];
  mainEl.addEventListener('touchstart', function(e) {
    if (e.touches.length !== 1) return;
    swipeState.startX = e.touches[0].clientX;
    swipeState.startY = e.touches[0].clientY;
    swipeState.tracking = true;
  }, { passive: true });

  mainEl.addEventListener('touchend', function(e) {
    if (!swipeState.tracking) return;
    swipeState.tracking = false;
    var touch = e.changedTouches[0];
    var dx = touch.clientX - swipeState.startX;
    var dy = touch.clientY - swipeState.startY;
    var absDx = Math.abs(dx);
    var absDy = Math.abs(dy);
    if (absDx < 60 || absDy > absDx) return;
    var idx = swipePages.indexOf(State.currentPage);
    if (idx === -1) return;
    if (dx < 0 && idx < swipePages.length - 1) {
      navigateTo(swipePages[idx + 1]);
    } else if (dx > 0 && idx > 0) {
      navigateTo(swipePages[idx - 1]);
    }
  }, { passive: true });
}

/* ═══════════════════════════════════════════════════════════════
   MOVIE MODAL
   ═══════════════════════════════════════════════════════════════ */
function openMovieModal(movieId) {
  var items = getActiveCollection().items || [];
  var movie = items.find(function(m) { return m.id === movieId; });
  if (!movie) return;
  currentModalMovieId = movieId;
  DOM.modalPoster.innerHTML = movie.poster
    ? '<img src="' + movie.poster + '" alt="' + escapeHTML(movie.title) + '" style="width:100%;height:100%;object-fit:cover;">'
    : '<div class="poster-placeholder" style="width:100%;height:100%;"><span>\uD83C\uDFAC</span></div>';
  DOM.modalBadge.textContent = movie.type === 'series' ? 'SERIES' : 'MOVIE';
  DOM.modalBadge.className = 'modal-badge ' + (movie.type === 'series' ? 'series-badge' : 'movie-badge');
  DOM.modalTitle.textContent = movie.title;
  DOM.modalYear.textContent = movie.year;
  DOM.modalRuntime.textContent = formatMinutes(movie.runtime);
  DOM.modalPhase.textContent = 'Phase ' + movie.phase;
  DOM.modalStars.innerHTML = '';
  for (var i = 1; i <= 5; i++) {
    var btn = document.createElement('button');
    btn.className = 'star-btn' + (i <= movie.rating ? ' filled' : '');
    btn.textContent = '\u2605';
    btn.dataset.rating = i;
    btn.setAttribute('aria-label', 'Rate ' + i + ' stars');
    DOM.modalStars.appendChild(btn);
  }
  DOM.modalWatched.checked = movie.watched;
  DOM.modalFavBtn.textContent = movie.favorite ? '\u2665' : '\u2661';
  DOM.modalFavBtn.classList.toggle('active', movie.favorite);
  DOM.modalNotesInput.value = movie.notes || '';
  DOM.modalWatchDate.value = movie.watchDate || '';
  DOM.movieModal.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function closeMovieModal() {
  DOM.movieModal.classList.add('hidden');
  document.body.style.overflow = '';
  currentModalMovieId = null;
}

function saveModalData() {
  if (currentModalMovieId === null) return;
  var items = getActiveCollection().items || [];
  var movie = items.find(function(m) { return m.id === currentModalMovieId; });
  if (!movie) return;
  var wasWatched = movie.watched;
  movie.watched = DOM.modalWatched.checked;
  movie.favorite = DOM.modalFavBtn.classList.contains('active');
  movie.notes = DOM.modalNotesInput.value;
  movie.watchDate = DOM.modalWatchDate.value;
  if (movie.watched && !wasWatched) {
    var watchDate = movie.watchDate || todayStr();
    State.watchHistory[watchDate] = (State.watchHistory[watchDate] || 0) + 1;
    showToast('"' + movie.title + '" marked as watched!');
  } else if (!movie.watched && wasWatched) {
    var wd = movie.watchDate || todayStr();
    if (State.watchHistory[wd]) {
      State.watchHistory[wd]--;
      if (State.watchHistory[wd] <= 0) delete State.watchHistory[wd];
    }
  }
  var activeStars = DOM.modalStars.querySelectorAll('.star-btn.filled');
  movie.rating = activeStars.length;
  saveToStorage();
  closeMovieModal();
  renderMovies();
  updateDashboard();
  checkAchievements();
  if (State.currentPage === 'storylines' && State.activeStoryline) {
    var storyline = STORYLINES.find(function(s) { return s.id === State.activeStoryline; });
    if (storyline) renderStorylineDetail(storyline);
  }
}

/* ═══════════════════════════════════════════════════════════════
   IMPORT / EXPORT
   ═══════════════════════════════════════════════════════════════ */
function handleImportFile(file) {
  var reader = new FileReader();
  reader.onload = function(e) {
    var content = e.target.result;
    try {
      if (file.name.endsWith('.json')) {
        importData = JSON.parse(content);
      } else if (file.name.endsWith('.csv')) {
        importData = parseCSV(content);
      } else {
        importData = {
          name: file.name.replace(/\.[^.]+$/, ''),
          items: content.split('\n').filter(function(l) { return l.trim(); }).map(function(title, i) {
            return {
              id: Date.now() + i, title: title.trim(), year: 0, runtime: 0, phase: 0,
              timelineOrder: i + 1, releaseOrder: i + 1, type: 'movie', poster: '',
              watched: false, favorite: false, rating: 0, notes: '', watchDate: ''
            };
          })
        };
      }
      var count = importData.items ? importData.items.length : 0;
      DOM.importPreviewContent.textContent = count + ' items found in "' + (importData.name || file.name) + '"';
      DOM.importPreview.classList.remove('hidden');
    } catch (err) {
      showToast('Failed to parse file: ' + err.message, 'error');
    }
  };
  reader.readAsText(file);
}

function parseCSV(text) {
  var lines = text.trim().split('\n');
  if (lines.length < 2) return { name: 'Imported', items: [] };
  var headers = lines[0].split(',').map(function(h) { return h.trim().toLowerCase(); });
  var items = [];
  for (var i = 1; i < lines.length; i++) {
    var values = lines[i].split(',');
    var item = {
      id: Date.now() + i, title: '', year: 0, runtime: 0, phase: 0,
      timelineOrder: i, releaseOrder: i, type: 'movie', poster: '',
      watched: false, favorite: false, rating: 0, notes: '', watchDate: ''
    };
    headers.forEach(function(h, j) {
      var val = (values[j] || '').trim();
      if (h === 'title' || h === 'name') item.title = val;
      else if (h === 'year') item.year = parseInt(val) || 0;
      else if (h === 'runtime') item.runtime = parseInt(val) || 0;
      else if (h === 'phase') item.phase = parseInt(val) || 0;
      else if (h === 'type') item.type = val || 'movie';
      else if (h === 'watched') item.watched = val === 'true' || val === '1';
      else if (h === 'favorite' || h === 'favourite') item.favorite = val === 'true' || val === '1';
      else if (h === 'rating') item.rating = parseInt(val) || 0;
      else if (h === 'notes') item.notes = val;
    });
    if (item.title) items.push(item);
  }
  return { name: 'Imported Collection', items: items };
}

function confirmImport() {
  if (!importData) return;
  var key = 'imported_' + Date.now();
  var items = importData.items || [];
  State.collections[key] = {
    name: importData.name || importData.collection || 'Imported',
    description: importData.description || '',
    items: items.map(function(item) {
      return {
        id: item.id || Date.now() + Math.random(),
        title: item.title || 'Untitled', year: item.year || 0, runtime: item.runtime || 0,
        phase: item.phase || 0, timelineOrder: item.timelineOrder || 0,
        releaseOrder: item.releaseOrder || 0, type: item.type || 'movie',
        poster: item.poster || '', watched: item.watched || false,
        favorite: item.favorite || false, rating: item.rating || 0,
        notes: item.notes || '', watchDate: item.watchDate || ''
      };
    })
  };
  State.activeCollection = key;
  saveToStorage();
  renderCollectionTabs();
  renderMovies();
  updateDashboard();
  importData = null;
  DOM.importPreview.classList.add('hidden');
  navigateTo('collections');
  showToast('Imported ' + items.length + ' items!');
}

function exportJSON() {
  var col = getActiveCollection();
  var data = JSON.stringify(col, null, 2);
  downloadFile(data, (col.name || 'cinetrack') + '.json', 'application/json');
  showToast('Exported as JSON!');
}

function exportCSV() {
  var items = getActiveCollection().items || [];
  if (items.length === 0) { showToast('No data to export', 'error'); return; }
  var headers = ['title', 'year', 'runtime', 'phase', 'type', 'watched', 'favorite', 'rating', 'notes', 'watchDate'];
  var rows = [headers.join(',')];
  items.forEach(function(m) {
    rows.push(headers.map(function(h) {
      var val = m[h];
      if (typeof val === 'string' && val.indexOf(',') !== -1) val = '"' + val + '"';
      return val != null ? val : '';
    }).join(','));
  });
  downloadFile(rows.join('\n'), (getActiveCollection().name || 'cinetrack') + '.csv', 'text/csv');
  showToast('Exported as CSV!');
}

function downloadFile(content, filename, mimeType) {
  var blob = new Blob([content], { type: mimeType });
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/* ═══════════════════════════════════════════════════════════════
   SETTINGS
   ═══════════════════════════════════════════════════════════════ */
function applySettings() {
  var root = document.documentElement;
  root.setAttribute('data-theme', State.settings.darkMode ? 'dark' : 'light');
  root.style.setProperty('--accent', State.settings.accent);
  if (!State.settings.animations) {
    root.classList.add('no-animations');
    var particle = DOM.particleCanvas;
    if (particle) particle.style.display = 'none';
    var ambient = document.querySelector('.ambient-bg');
    if (ambient) ambient.style.display = 'none';
  } else {
    root.classList.remove('no-animations');
    var particle = DOM.particleCanvas;
    if (particle) particle.style.display = '';
    var ambient = document.querySelector('.ambient-bg');
    if (ambient) ambient.style.display = '';
  }
  syncSettingsUI();
}

function syncSettingsUI() {
  if (DOM.settingDarkMode) DOM.settingDarkMode.checked = State.settings.darkMode;
  if (DOM.settingAnimations) DOM.settingAnimations.checked = State.settings.animations;
  if (DOM.accentPicker) {
    DOM.accentPicker.querySelectorAll('.accent-dot').forEach(function(dot) {
      dot.classList.toggle('active', dot.dataset.color === State.settings.accent);
    });
  }
}

/* ═══════════════════════════════════════════════════════════════
   RANDOM MOVIE PICKER
   ═══════════════════════════════════════════════════════════════ */
function pickRandomMovie() {
  var items = getActiveCollection().items || [];
  if (items.length === 0) { showToast('No movies in collection', 'info'); return; }
  var movie = items[Math.floor(Math.random() * items.length)];
  openMovieModal(movie.id);
  showToast('Random pick: ' + movie.title, 'info');
}

/* ═══════════════════════════════════════════════════════════════
   EVENT BINDING
   ═══════════════════════════════════════════════════════════════ */
function bindEvents() {
  /* Navigation */
  DOM.navList.addEventListener('click', function(e) {
    var item = e.target.closest('.nav-item');
    if (item && item.dataset.page) {
      e.preventDefault();
      navigateTo(item.dataset.page);
    }
  });

  /* Sidebar toggle */
  DOM.sidebarToggle.addEventListener('click', function() {
    State.sidebarCollapsed = !State.sidebarCollapsed;
    renderSidebar();
    saveToStorage();
  });

  /* Mobile menu */
  DOM.mobileMenuBtn.addEventListener('click', function() {
    DOM.sidebar.classList.toggle('mobile-open');
  });

  /* Close mobile sidebar on page click */
  DOM.mainContent.addEventListener('click', function() {
    DOM.sidebar.classList.remove('mobile-open');
  });

  /* Bottom navigation bar */
  if (DOM.mobileBottomNav) {
    DOM.mobileBottomNav.addEventListener('click', function(e) {
      var item = e.target.closest('.bottom-nav-item');
      if (!item) return;
      e.preventDefault();
      var page = item.dataset.page;
      if (page) navigateTo(page);
    });
  }

  /* More page items */
  if (DOM.moreGrid) {
    DOM.moreGrid.addEventListener('click', function(e) {
      var item = e.target.closest('.more-item');
      if (!item) return;
      e.preventDefault();
      var page = item.dataset.page;
      if (page) navigateTo(page);
    });
  }

  /* Characters page — tap storyline tags to open storyline */
  if (DOM.charactersGrid) {
    DOM.charactersGrid.addEventListener('click', function(e) {
      var tag = e.target.closest('.character-storyline-tag');
      if (tag && tag.dataset.storyline) {
        e.preventDefault();
        navigateTo('storylines');
        setTimeout(function() {
          openStorylineDetail(tag.dataset.storyline);
        }, 100);
      }
    });
  }

  /* Initialize collapsible cards */
  initCollapsibles();

  /* Initialize swipe gestures */
  initSwipeGestures();

  /* Search */
  var debouncedSearch = debounce(function() {
    State.searchQuery = DOM.searchInput.value;
    DOM.searchClear.classList.toggle('hidden', !State.searchQuery);
    renderMovies();
  }, 250);
  DOM.searchInput.addEventListener('input', debouncedSearch);
  DOM.searchClear.addEventListener('click', function() {
    DOM.searchInput.value = '';
    State.searchQuery = '';
    DOM.searchClear.classList.add('hidden');
    closeSearchDropdown();
    renderMovies();
  });

  /* Filter buttons */
  DOM.filterGroup.addEventListener('click', function(e) {
    var btn = e.target.closest('.filter-btn');
    if (btn && btn.dataset.filter) {
      DOM.filterGroup.querySelectorAll('.filter-btn').forEach(function(b) { b.classList.remove('active'); });
      btn.classList.add('active');
      State.filter = btn.dataset.filter;
      renderMovies();
    }
  });

  /* Sort select */
  DOM.sortSelect.addEventListener('change', function() {
    State.sort = DOM.sortSelect.value;
    renderMovies();
  });

  /* Phase filter */
  DOM.phaseFilter.addEventListener('change', function() {
    State.phaseFilter = DOM.phaseFilter.value;
    renderMovies();
  });

  /* Collection tabs */
  DOM.collectionTabs.addEventListener('click', function(e) {
    var tab = e.target.closest('.collection-tab');
    if (tab && tab.dataset.collection) {
      State.activeCollection = tab.dataset.collection;
      saveToStorage();
      renderCollectionTabs();
      renderMovies();
      updateDashboard();
    }
  });

  /* Movie grid — event delegation for cards */
  DOM.moviesGrid.addEventListener('click', function(e) {
    var card = e.target.closest('.movie-card');
    if (!card) return;
    var movieId = Number(card.dataset.id);
    var items = getActiveCollection().items || [];
    var movie = items.find(function(m) { return m.id === movieId; });
    if (!movie) return;

    /* Check button */
    var check = e.target.closest('[data-action="check"]');
    if (check) {
      movie.watched = !movie.watched;
      if (movie.watched) {
        var wd = movie.watchDate || todayStr();
        movie.watchDate = movie.watchDate || wd;
        State.watchHistory[wd] = (State.watchHistory[wd] || 0) + 1;
        showToast('"' + movie.title + '" watched!');
      } else {
        var wd2 = movie.watchDate || todayStr();
        if (State.watchHistory[wd2]) {
          State.watchHistory[wd2]--;
          if (State.watchHistory[wd2] <= 0) delete State.watchHistory[wd2];
        }
      }
      saveToStorage();
      renderMovies();
      updateDashboard();
      checkAchievements();
      if (State.currentPage === 'storylines' && State.activeStoryline) {
        var storyline = STORYLINES.find(function(s) { return s.id === State.activeStoryline; });
        if (storyline) renderStorylineDetail(storyline);
      }
      return;
    }

    /* Favorite button */
    var fav = e.target.closest('[data-action="fav"]');
    if (fav) {
      movie.favorite = !movie.favorite;
      saveToStorage();
      renderMovies();
      updateDashboard();
      checkAchievements();
      return;
    }

    /* Otherwise open modal */
    openMovieModal(movieId);
  });

  /* Continue Watching / Recently Watched / UpNext horizontal scroll click */
  [DOM.continueWatching, DOM.recentlyWatched].forEach(function(container) {
    container.addEventListener('click', function(e) {
      var card = e.target.closest('.movie-card');
      if (card && card.dataset.id) {
        openMovieModal(Number(card.dataset.id));
      }
    });
  });

  /* Modal events */
  DOM.modalClose.addEventListener('click', closeMovieModal);
  DOM.movieModal.addEventListener('click', function(e) {
    if (e.target === DOM.movieModal) closeMovieModal();
  });
  DOM.modalSaveBtn.addEventListener('click', saveModalData);

  /* Modal star rating */
  DOM.modalStars.addEventListener('click', function(e) {
    var btn = e.target.closest('.star-btn');
    if (btn) {
      var rating = Number(btn.dataset.rating);
      DOM.modalStars.querySelectorAll('.star-btn').forEach(function(star, i) {
        star.classList.toggle('filled', i < rating);
      });
    }
  });

  /* Modal favorite */
  DOM.modalFavBtn.addEventListener('click', function() {
    DOM.modalFavBtn.classList.toggle('active');
    DOM.modalFavBtn.textContent = DOM.modalFavBtn.classList.contains('active') ? '\u2665' : '\u2661';
  });

  /* Achievement close */
  DOM.achievementClose.addEventListener('click', function() {
    DOM.achievementPopup.classList.add('hidden');
  });

  /* Add collection */
  DOM.addCollectionBtn.addEventListener('click', function() {
    DOM.collectionModal.classList.remove('hidden');
  });
  DOM.collectionModalClose.addEventListener('click', function() {
    DOM.collectionModal.classList.add('hidden');
  });
  DOM.collectionModal.addEventListener('click', function(e) {
    if (e.target === DOM.collectionModal) DOM.collectionModal.classList.add('hidden');
  });
  DOM.collectionCreateBtn.addEventListener('click', function() {
    var name = DOM.collectionNameInput.value.trim();
    if (!name) { showToast('Please enter a name', 'error'); return; }
    var key = name.toLowerCase().replace(/[^a-z0-9]/g, '_');
    State.collections[key] = {
      name: name,
      description: DOM.collectionDescInput.value.trim(),
      items: []
    };
    State.activeCollection = key;
    saveToStorage();
    renderCollectionTabs();
    renderMovies();
    updateDashboard();
    DOM.collectionNameInput.value = '';
    DOM.collectionDescInput.value = '';
    DOM.collectionModal.classList.add('hidden');
    showToast('Collection "' + name + '" created!');
  });

  /* Import */
  DOM.importBrowseBtn.addEventListener('click', function(e) {
    e.stopPropagation();
    DOM.importFileInput.click();
  });
  DOM.importDropArea.addEventListener('click', function() {
    DOM.importFileInput.click();
  });
  DOM.importFileInput.addEventListener('change', function() {
    if (DOM.importFileInput.files.length > 0) {
      handleImportFile(DOM.importFileInput.files[0]);
    }
  });
  DOM.importDropArea.addEventListener('dragover', function(e) {
    e.preventDefault();
    DOM.importDropArea.classList.add('drag-over');
  });
  DOM.importDropArea.addEventListener('dragleave', function() {
    DOM.importDropArea.classList.remove('drag-over');
  });
  DOM.importDropArea.addEventListener('drop', function(e) {
    e.preventDefault();
    DOM.importDropArea.classList.remove('drag-over');
    if (e.dataTransfer.files.length > 0) {
      handleImportFile(e.dataTransfer.files[0]);
    }
  });
  DOM.importConfirmBtn.addEventListener('click', confirmImport);
  DOM.importCancelBtn.addEventListener('click', function() {
    importData = null;
    DOM.importPreview.classList.add('hidden');
  });

  /* Export */
  DOM.exportJsonBtn.addEventListener('click', exportJSON);
  DOM.exportCsvBtn.addEventListener('click', exportCSV);

  /* Settings */
  DOM.settingDarkMode.addEventListener('change', function() {
    State.settings.darkMode = DOM.settingDarkMode.checked;
    applySettings();
    saveToStorage();
  });
  DOM.settingAnimations.addEventListener('change', function() {
    State.settings.animations = DOM.settingAnimations.checked;
    applySettings();
    saveToStorage();
  });
  DOM.accentPicker.addEventListener('click', function(e) {
    var dot = e.target.closest('.accent-dot');
    if (dot && dot.dataset.color) {
      State.settings.accent = dot.dataset.color;
      applySettings();
      saveToStorage();
    }
  });
  DOM.resetProgressBtn.addEventListener('click', function() {
    if (confirm('Are you sure you want to reset all progress? This cannot be undone.')) {
      Object.keys(State.collections).forEach(function(key) {
        State.collections[key].items.forEach(function(m) {
          m.watched = false;
          m.favorite = false;
          m.rating = 0;
          m.notes = '';
          m.watchDate = '';
        });
      });
      State.watchHistory = {};
      State.streak = 0;
      State.unlockedAchievements = [];
      saveToStorage();
      renderMovies();
      updateDashboard();
      updateStats();
      renderAchievements();
      renderStorylines();
      if (State.activeStoryline) closeStorylineDetail();
      showToast('All progress has been reset.', 'info');
    }
  });
  DOM.showShortcutsBtn.addEventListener('click', function() {
    DOM.shortcutsModal.classList.remove('hidden');
  });
  DOM.shortcutsModalClose.addEventListener('click', function() {
    DOM.shortcutsModal.classList.add('hidden');
  });
  DOM.shortcutsModal.addEventListener('click', function(e) {
    if (e.target === DOM.shortcutsModal) DOM.shortcutsModal.classList.add('hidden');
  });

  /* Calendar navigation */
  DOM.calPrev.addEventListener('click', function() {
    State.calendarDate = new Date(State.calendarDate.getFullYear(), State.calendarDate.getMonth() - 1, 1);
    renderCalendar();
  });
  DOM.calNext.addEventListener('click', function() {
    State.calendarDate = new Date(State.calendarDate.getFullYear(), State.calendarDate.getMonth() + 1, 1);
    renderCalendar();
  });

  /* Random movie */
  DOM.randomMovieBtn.addEventListener('click', pickRandomMovie);
  DOM.fabRandom.addEventListener('click', function() {
    pickRandomMovie();
    DOM.fabMenu.classList.add('hidden');
  });

  /* FAB */
  DOM.fabBtn.addEventListener('click', function() {
    DOM.fabMenu.classList.toggle('hidden');
  });
  DOM.fabAddCollection.addEventListener('click', function() {
    DOM.collectionModal.classList.remove('hidden');
    DOM.fabMenu.classList.add('hidden');
  });
  DOM.fabImport.addEventListener('click', function() {
    navigateTo('import');
    DOM.fabMenu.classList.add('hidden');
  });

  /* Fullscreen */
  DOM.fullscreenBtn.addEventListener('click', function() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(function() {});
    } else {
      document.exitFullscreen();
    }
  });

  /* Back to top */
  DOM.mainContent.addEventListener('scroll', function() {
    DOM.backToTop.classList.toggle('visible', DOM.mainContent.scrollTop > 300);
  });
  DOM.backToTop.addEventListener('click', function() {
    DOM.mainContent.scrollTo({ top: 0, behavior: 'smooth' });
  });

  /* Close FAB menu on outside click */
  document.addEventListener('click', function(e) {
    if (!DOM.fabBtn.contains(e.target) && !DOM.fabMenu.contains(e.target)) {
      DOM.fabMenu.classList.add('hidden');
    }
  });

  /* Storylines - grid click */
  DOM.storylinesGrid.addEventListener('click', function(e) {
    var card = e.target.closest('.storyline-card');
    if (card && card.dataset.storyline) {
      openStorylineDetail(card.dataset.storyline);
    }
  });

  /* Storylines - back button */
  DOM.storylineBackBtn.addEventListener('click', function() {
    closeStorylineDetail();
  });

  /* Storylines - detail click delegation (timeline cards + related links) */
  DOM.storylineDetailContent.addEventListener('click', function(e) {
    var relatedLink = e.target.closest('.storyline-related-link');
    if (relatedLink && relatedLink.dataset.storyline) {
      openStorylineDetail(relatedLink.dataset.storyline);
      return;
    }
    var timelineCard = e.target.closest('.storyline-timeline-card');
    if (timelineCard && timelineCard.dataset.movieId) {
      openMovieModal(Number(timelineCard.dataset.movieId));
    }
  });

  /* Keyboard shortcuts */
  document.addEventListener('keydown', function(e) {
    /* Don't trigger shortcuts when typing in inputs */
    var tag = e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    switch (e.key) {
      case '/':
        e.preventDefault();
        DOM.searchInput.focus();
        break;
      case 'Escape':
        if (DOM.fullscreenPreview && !DOM.fullscreenPreview.classList.contains('hidden')) {
          closeFullscreenPreview();
        } else if (!DOM.searchDropdown.classList.contains('hidden')) {
          closeSearchDropdown();
          DOM.searchInput.blur();
        } else if (State.activeStoryline) {
          closeStorylineDetail();
        } else {
          closeMovieModal();
          DOM.collectionModal.classList.add('hidden');
          DOM.shortcutsModal.classList.add('hidden');
          DOM.achievementPopup.classList.add('hidden');
          DOM.fabMenu.classList.add('hidden');
          DOM.sidebar.classList.remove('mobile-open');
        }
        break;
      case 'd': case 'D':
        navigateTo('dashboard');
        break;
      case 'c': case 'C':
        navigateTo('collections');
        break;
      case 't': case 'T':
        navigateTo('storylines');
        break;
      case 's': case 'S':
        navigateTo('statistics');
        break;
      case 'a': case 'A':
        navigateTo('achievements');
        break;
      case 'h': case 'H':
        navigateTo('characters');
        break;
      case 'i': case 'I':
        navigateTo('about');
        break;
      case 'f': case 'F':
        if (!document.fullscreenElement) {
          document.documentElement.requestFullscreen().catch(function() {});
        } else {
          document.exitFullscreen();
        }
        break;
      case 'r': case 'R':
        pickRandomMovie();
        break;
    }
  });

  /* Window resize — redraw charts */
  var debouncedResize = debounce(function() {
    if (State.currentPage === 'statistics') updateStats();
  }, 300);
  window.addEventListener('resize', debouncedResize);
}

/* ═══════════════════════════════════════════════════════════════
   EFFECTS ENGINE — Premium UI/UX Polish
   ═══════════════════════════════════════════════════════════════ */

function initEffects() {
  createAmbientBackground();
  initParticleCanvas();
  initScrollProgress();
  initScrollReveal();
  initCardTilt();
  initCardRipple();
  initSearchDropdown();
  initNavbarAutoHide();
  initHeroMouseFollow();
  initProgressiveImages();
  initMagneticButtons();
  initFullscreenPreview();
}

/* ─── AMBIENT BACKGROUND ─── */
function createAmbientBackground() {
  var ambient = document.createElement('div');
  ambient.className = 'ambient-bg';
  ambient.innerHTML =
    '<div class="ambient-orb ambient-orb-1"></div>' +
    '<div class="ambient-orb ambient-orb-2"></div>' +
    '<div class="ambient-orb ambient-orb-3"></div>';
  document.body.insertBefore(ambient, document.body.firstChild);
}

/* ─── PARTICLE CANVAS ─── */
function initParticleCanvas() {
  var canvas = DOM.particleCanvas;
  if (!canvas) return;
  var ctx = canvas.getContext('2d');
  var particles = [];
  var particleCount = 30;
  var animFrameId;

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }

  function createParticle() {
    return {
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      vx: (Math.random() - 0.5) * 0.3,
      vy: (Math.random() - 0.5) * 0.3,
      radius: Math.random() * 1.5 + 0.5,
      opacity: Math.random() * 0.5 + 0.1,
      pulse: Math.random() * Math.PI * 2
    };
  }

  function init() {
    resize();
    particles = [];
    for (var i = 0; i < particleCount; i++) {
      particles.push(createParticle());
    }
  }

  function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    var accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#FFD54A';
    particles.forEach(function(p) {
      p.x += p.vx;
      p.y += p.vy;
      p.pulse += 0.01;
      var currentOpacity = p.opacity * (0.6 + Math.sin(p.pulse) * 0.4);
      if (p.x < 0) p.x = canvas.width;
      if (p.x > canvas.width) p.x = 0;
      if (p.y < 0) p.y = canvas.height;
      if (p.y > canvas.height) p.y = 0;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fillStyle = accent;
      ctx.globalAlpha = currentOpacity;
      ctx.fill();
    });
    ctx.globalAlpha = 1;
    animFrameId = requestAnimationFrame(animate);
  }

  init();
  animate();
  window.addEventListener('resize', debounce(function() {
    resize();
  }, 200));
}

/* ─── SCROLL PROGRESS ─── */
function initScrollProgress() {
  var fill = DOM.scrollProgressFill;
  if (!fill) return;
  DOM.mainContent.addEventListener('scroll', function() {
    var el = DOM.mainContent;
    var scrollTop = el.scrollTop;
    var scrollHeight = el.scrollHeight - el.clientHeight;
    var progress = scrollHeight > 0 ? (scrollTop / scrollHeight) * 100 : 0;
    fill.style.width = progress + '%';
  });
}

/* ─── SCROLL REVEAL ─── */
var scrollRevealObserver;

function initScrollReveal() {
  if (scrollRevealObserver) scrollRevealObserver.disconnect();
  scrollRevealObserver = new IntersectionObserver(function(entries) {
    entries.forEach(function(entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add('revealed');
        scrollRevealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });
  revealScrollElements();
}

function revealScrollElements() {
  var elements = document.querySelectorAll('.section-block, .dashboard-row, .chart-section, .settings-list, .import-zone, .export-options');
  elements.forEach(function(el) {
    if (!el.classList.contains('scroll-reveal') && !el.classList.contains('revealed')) {
      el.classList.add('scroll-reveal');
      if (scrollRevealObserver) {
        scrollRevealObserver.observe(el);
      }
    }
  });
}

/* ─── CARD TILT (3D Parallax) ─── */
function initCardTilt() {
  document.querySelectorAll('.movie-card').forEach(function(card) {
    if (card._tiltBound) return;
    card._tiltBound = true;
    card.addEventListener('mousemove', function(e) {
      if (!State.settings.animations) return;
      var rect = card.getBoundingClientRect();
      var x = (e.clientX - rect.left) / rect.width;
      var y = (e.clientY - rect.top) / rect.height;
      var rotateX = (y - 0.5) * -8;
      var rotateY = (x - 0.5) * 8;
      card.style.transform = 'perspective(600px) rotateX(' + rotateX + 'deg) rotateY(' + rotateY + 'deg) translateY(-4px) scale(1.02)';
    });
    card.addEventListener('mouseleave', function() {
      card.style.transform = '';
    });
  });
}

/* ─── CARD RIPPLE ─── */
function initCardRipple() {
  document.querySelectorAll('.movie-card').forEach(function(card) {
    if (card._rippleBound) return;
    card._rippleBound = true;
    card.addEventListener('click', function(e) {
      if (!State.settings.animations) return;
      var rect = card.getBoundingClientRect();
      var ripple = document.createElement('span');
      ripple.className = 'ripple-effect';
      var size = Math.max(rect.width, rect.height);
      ripple.style.width = ripple.style.height = size + 'px';
      ripple.style.left = (e.clientX - rect.left - size / 2) + 'px';
      ripple.style.top = (e.clientY - rect.top - size / 2) + 'px';
      card.appendChild(ripple);
      setTimeout(function() { ripple.remove(); }, 600);
    });
  });
}

/* ─── SEARCH DROPDOWN ─── */
var searchActiveIndex = -1;

function initSearchDropdown() {
  DOM.searchInput.addEventListener('focus', function() {
    updateSearchDropdown();
  });
  DOM.searchInput.addEventListener('input', debounce(function() {
    updateSearchDropdown();
  }, 200));
  DOM.searchInput.addEventListener('keydown', function(e) {
    var items = DOM.searchDropdown.querySelectorAll('.search-result-item, .search-history-item');
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      searchActiveIndex = Math.min(searchActiveIndex + 1, items.length - 1);
      updateSearchActive(items);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      searchActiveIndex = Math.max(searchActiveIndex - 1, 0);
      updateSearchActive(items);
    } else if (e.key === 'Enter' && searchActiveIndex >= 0 && items[searchActiveIndex]) {
      e.preventDefault();
      items[searchActiveIndex].click();
    }
  });
  document.addEventListener('click', function(e) {
    if (!e.target.closest('.search-container')) {
      closeSearchDropdown();
    }
  });
}

function updateSearchDropdown() {
  var query = DOM.searchInput.value.trim();
  searchActiveIndex = -1;
  if (!query && State.searchHistory.length === 0) {
    closeSearchDropdown();
    return;
  }
  DOM.searchDropdown.classList.remove('hidden');
  DOM.searchResults.innerHTML = '';
  DOM.searchHistory.innerHTML = '';
  if (query) {
    var items = getActiveCollection().items || [];
    var q = query.toLowerCase();
    var matches = items.filter(function(m) {
      return m.title.toLowerCase().indexOf(q) !== -1 ||
        String(m.year).indexOf(q) !== -1;
    }).slice(0, 8);
    matches.forEach(function(movie) {
      var div = document.createElement('div');
      div.className = 'search-result-item';
      div.dataset.movieId = movie.id;
      var posterHTML = movie.poster
        ? '<img src="' + movie.poster + '" alt="">'
        : '<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-size:14px;color:var(--text-muted);">' + (movie.type === 'series' ? '\uD83D\uDCFA' : '\uD83C\uDFAC') + '</div>';
      div.innerHTML =
        '<div class="search-result-poster">' + posterHTML + '</div>' +
        '<div class="search-result-info">' +
          '<div class="search-result-title">' + escapeHTML(movie.title) + '</div>' +
          '<div class="search-result-meta">' + movie.year + ' \u00B7 Phase ' + movie.phase + '</div>' +
        '</div>' +
        '<span class="search-result-badge ' + (movie.type === 'series' ? 'badge-series' : 'badge-movie') + '">' + (movie.type === 'series' ? 'Series' : 'Movie') + '</span>';
      div.addEventListener('click', function() {
        addToSearchHistory(movie.title);
        closeSearchDropdown();
        openMovieModal(movie.id);
      });
      DOM.searchResults.appendChild(div);
    });
    if (matches.length === 0) {
      DOM.searchResults.innerHTML = '<div class="search-result-item" style="cursor:default;color:var(--text-muted);justify-content:center;">No results found</div>';
    }
  }
  if (State.searchHistory.length > 0 && !query) {
    var label = document.createElement('div');
    label.className = 'search-history-label';
    label.textContent = 'Recent Searches';
    DOM.searchHistory.appendChild(label);
    State.searchHistory.slice(0, 5).forEach(function(term) {
      var item = document.createElement('div');
      item.className = 'search-history-item';
      item.innerHTML = '<span class="search-history-icon">\u231B</span>' + escapeHTML(term);
      item.addEventListener('click', function() {
        DOM.searchInput.value = term;
        State.searchQuery = term;
        DOM.searchClear.classList.remove('hidden');
        renderMovies();
        updateSearchDropdown();
      });
      DOM.searchHistory.appendChild(item);
    });
  }
}

function updateSearchActive(items) {
  items.forEach(function(item, i) {
    item.classList.toggle('active', i === searchActiveIndex);
  });
  if (items[searchActiveIndex]) {
    items[searchActiveIndex].scrollIntoView({ block: 'nearest' });
  }
}

function closeSearchDropdown() {
  if (DOM.searchDropdown) DOM.searchDropdown.classList.add('hidden');
  searchActiveIndex = -1;
}

function addToSearchHistory(term) {
  State.searchHistory = State.searchHistory.filter(function(t) { return t !== term; });
  State.searchHistory.unshift(term);
  if (State.searchHistory.length > 10) State.searchHistory.pop();
}

/* ─── NAVBAR AUTO-HIDE ─── */
function initNavbarAutoHide() {
  var topbar = document.querySelector('.topbar');
  var lastScroll = 0;
  DOM.mainContent.addEventListener('scroll', function() {
    var currentScroll = DOM.mainContent.scrollTop;
    if (currentScroll > lastScroll && currentScroll > 100) {
      topbar.classList.add('navbar-hidden');
    } else {
      topbar.classList.remove('navbar-hidden');
    }
    topbar.classList.toggle('navbar-scrolled', currentScroll > 10);
    lastScroll = currentScroll;
  });
}

/* ─── HERO MOUSE FOLLOW ─── */
function initHeroMouseFollow() {
  var hero = document.querySelector('.hero-section');
  if (!hero) return;
  hero.addEventListener('mousemove', function(e) {
    var rect = hero.getBoundingClientRect();
    var x = ((e.clientX - rect.left) / rect.width) * 100;
    var y = ((e.clientY - rect.top) / rect.height) * 100;
    hero.style.setProperty('--mouse-x', x + '%');
    hero.style.setProperty('--mouse-y', y + '%');
  });
}

/* ─── PROGRESSIVE IMAGE LOADING ─── */
function initProgressiveImages() {
  var images = document.querySelectorAll('.card-poster-img');
  images.forEach(function(img) {
    if (img.dataset.loaded) return;
    img.style.opacity = '0';
    img.style.transition = 'opacity 0.4s ease';
    if (img.complete) {
      img.style.opacity = '1';
      img.dataset.loaded = 'true';
    } else {
      img.addEventListener('load', function() {
        img.style.opacity = '1';
        img.dataset.loaded = 'true';
      });
      img.addEventListener('error', function() {
        img.style.opacity = '1';
        img.dataset.loaded = 'true';
      });
    }
  });
}

/* ─── MAGNETIC BUTTONS ─── */
function initMagneticButtons() {
  document.querySelectorAll('.btn-gold, .topbar-btn, .fab').forEach(function(btn) {
    if (btn._magneticBound) return;
    btn._magneticBound = true;
    btn.addEventListener('mousemove', function(e) {
      if (!State.settings.animations) return;
      var rect = btn.getBoundingClientRect();
      var x = e.clientX - rect.left - rect.width / 2;
      var y = e.clientY - rect.top - rect.height / 2;
      btn.style.transform = 'translate(' + (x * 0.15) + 'px, ' + (y * 0.15) + 'px)';
    });
    btn.addEventListener('mouseleave', function() {
      btn.style.transform = '';
    });
  });
}

/* ─── FULLSCREEN PREVIEW ─── */
var previewMovieId = null;

function initFullscreenPreview() {
  if (DOM.previewCloseBtn) {
    DOM.previewCloseBtn.addEventListener('click', closeFullscreenPreview);
  }
  if (DOM.previewOpenBtn) {
    DOM.previewOpenBtn.addEventListener('click', function() {
      closeFullscreenPreview();
      if (previewMovieId) openMovieModal(previewMovieId);
    });
  }
  if (DOM.fullscreenPreview) {
    DOM.fullscreenPreview.addEventListener('click', function(e) {
      if (e.target === DOM.fullscreenPreview || e.target === DOM.previewBg) {
        closeFullscreenPreview();
      }
    });
  }
  document.querySelectorAll('.movie-card').forEach(function(card) {
    if (card._previewBound) return;
    card._previewBound = true;
    card.addEventListener('dblclick', function(e) {
      var movieId = Number(card.dataset.id);
      if (!movieId) return;
      var items = getActiveCollection().items || [];
      var movie = items.find(function(m) { return m.id === movieId; });
      if (!movie) return;
      e.preventDefault();
      openFullscreenPreview(movie);
    });
  });
}

function openFullscreenPreview(movie) {
  previewMovieId = movie.id;
  DOM.previewPoster.innerHTML = movie.poster
    ? '<img src="' + movie.poster + '" alt="' + escapeHTML(movie.title) + '">'
    : '<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-size:48px;background:var(--bg-tertiary);">\uD83C\uDFAC</div>';
  DOM.previewTitle.textContent = movie.title;
  DOM.previewMeta.textContent = movie.year + ' \u00B7 ' + formatMinutes(movie.runtime) + ' \u00B7 Phase ' + movie.phase + ' \u00B7 ' + (movie.type === 'series' ? 'Series' : 'Movie');
  if (movie.poster) {
    DOM.previewBg.style.background = 'url(' + movie.poster + ') center/cover no-repeat';
    DOM.previewBg.style.filter = 'blur(40px) brightness(0.3)';
  } else {
    DOM.previewBg.style.background = '';
    DOM.previewBg.style.filter = '';
  }
  DOM.fullscreenPreview.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function closeFullscreenPreview() {
  DOM.fullscreenPreview.classList.add('hidden');
  document.body.style.overflow = '';
  previewMovieId = null;
}

/* ─── INTEGRATION: Enhance existing renderMovies ─── */
var _originalRenderMovies = renderMovies;
renderMovies = function() {
  _originalRenderMovies();
  requestAnimationFrame(function() {
    initCardTilt();
    initCardRipple();
    initProgressiveImages();
    initMagneticButtons();
    initFullscreenPreview();
  });
};
