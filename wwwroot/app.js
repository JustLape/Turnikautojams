'use strict';

/* =====================================================================
   Turnikautojams – puslapio logika (be karkasų, be kūrimo įrankių)

   Sutartis: docs/MVP apimtis ir API.md, 6 skyrius.
   Visos užklausos į serverį eina tik per getBars(), addBar() ir rateBar().
   ===================================================================== */


/* ---------------------------------------------------------------------
   1. Režimas: bandomieji duomenys ar tikras serveris

   true  – puslapis dirba su mock/bars.json (serverio dar nereikia).
   false – puslapis dirba su tikru serveriu (http://localhost:5080).

   Integracijos dieną pakeičiama į false ir nieko daugiau keisti nereikia.
   --------------------------------------------------------------------- */

const USE_MOCK = true;


/* ---------------------------------------------------------------------
   2. Pastovios reikšmės
   --------------------------------------------------------------------- */

// Be pasvirojo brūkšnio pradžioje: Live Server tiekia puslapį iš poaplankio.
const MOCK_URL = 'mock/bars.json';

// Su pasviruoju brūkšniu: tikras serveris tiekia puslapį iš šaknies.

// Su pasviruoju brūkšniu: tikras serveris tiekia puslapį iš šaknies.
const API_BARS = '/bars';

// Vilniaus centras (perdavimo dokumento 4 skyrius)
const START_LAT = 54.6872;

const START_LNG = 25.2797;

const START_ZOOM = 13;

const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

// Visi naudotojui rodomi tekstai vienoje vietoje.
// Validacijos pranešimai sutampa su serverio pranešimais (sutarties 6.4 ir 6.5).
const T = {
  generic: 'Nepavyko susisiekti su serveriu. Bandykite dar kartą.',
  loading: 'Kraunami skersiniai…',
  empty: 'Kol kas nėra pažymėtų skersinių. Pridėkite pirmąjį.'
};


/* ---------------------------------------------------------------------
   3. Klaidos tipas

   errors – serverio grąžintas objektas { laukas: "pranešimas" } arba null.
   null reiškia, kad konkretaus pranešimo nėra (tuščias 400, 500 arba
   serveris visai nepasiekiamas), tada rodomas bendras pranešimas.
   --------------------------------------------------------------------- */

class ApiError extends Error {
  constructor(errors, status) {
    super('API klaida');
    this.name = 'ApiError';
    this.errors = errors || null;
    this.status = status || 0;
  }
}

/** Pirmas žinutės tekstas iš klaidos, arba bendras pranešimas. */

/** Pirmas žinutės tekstas iš klaidos, arba bendras pranešimas. */
function messageFrom(error) {
  if (error && error.errors) {
    const keys = Object.keys(error.errors);
    if (keys.length > 0) {
      return String(error.errors[keys[0]]);
    }
  }
  return T.generic;
}


/* ---------------------------------------------------------------------
   4. Bandomieji duomenys (mock)

   Mock režime pakeičia serverį: tikrina tas pačias taisykles ir grąžina
   tokios pat formos atsakymus. Pakeitimai gyvuoja tik iki perkrovimo.
   --------------------------------------------------------------------- */

const mockStore = {
  loaded: false,
  bars: [],
  seeds: new Map(),   // id -> { sum, count } pradinių įvertinimų suma ir skaičius
  ratings: new Map(), // id -> Map(clientId -> įvertinimas)

  async load() {
    if (this.loaded) {
      return;
    }
    const data = await requestJson(MOCK_URL, { cache: 'no-store' });
    if (!Array.isArray(data)) {
      throw new ApiError(null, 0);
    }
    this.bars = data.map(function (bar) { return Object.assign({}, bar); });
    const seeds = this.seeds;
    this.bars.forEach(function (bar) {
      const count = Number(bar.ratingCount) || 0;
      const average = bar.averageRating === null || bar.averageRating === undefined
        ? 0
        : Number(bar.averageRating);
      seeds.set(bar.id, { sum: average * count, count: count });
    });
    this.loaded = true;
  },

  list() {
    return this.bars.map(function (bar) { return Object.assign({}, bar); });
  }


};


/* ---------------------------------------------------------------------
   5. Užklausų pagalbinė funkcija
   --------------------------------------------------------------------- */

async function requestJson(url, options) {
  let response;
  try {
    response = await fetch(url, options);
  } catch (e) {
    throw new ApiError(null, 0); // serveris nepasiekiamas
  }

  let text = '';
  try {
    text = await response.text();
  } catch (e) {
    text = '';
  }

  let body = null;
  if (text) {
    try {
      body = JSON.parse(text);
    } catch (e) {
      body = null;
    }
  }

  if (!response.ok) {
    const errors = body && typeof body.errors === 'object' && body.errors ? body.errors : null;
    throw new ApiError(errors, response.status);
  }
  if (body === null) {
    throw new ApiError(null, response.status);
  }
  return body;
}


/* ---------------------------------------------------------------------
   6. API sluoksnis

   Tik šios trys funkcijos kreipiasi į duomenis. Visa kita puslapio dalis
   naudoja jas, todėl perjungti USE_MOCK pakanka.
   --------------------------------------------------------------------- */

/** GET /bars – visi skersiniai. */
async function getBars() {
  if (USE_MOCK) {
    await mockStore.load();
    return mockStore.list();
  }
  const data = await requestJson(API_BARS, {
    method: 'GET',
    headers: { 'Accept': 'application/json' }
  });
  return Array.isArray(data) ? data : [];
}

/** POST /bars – naujas skersinis. Grąžina sukurtą skersinį. */


/* ---------------------------------------------------------------------
   7. Puslapio būsena
   --------------------------------------------------------------------- */

let map = null;

const markers = new Map();   // id -> L.Marker

const barsById = new Map();  // id -> skersinio objektas

const el = {};               // nuorodos į HTML elementus


/* ---------------------------------------------------------------------
   8. Rodymo pagalbinės funkcijos
   --------------------------------------------------------------------- */

function showStatus(text, isError) {
  el.statusText.textContent = text;
  el.statusChip.className = isError ? 'status-chip status-chip--error' : 'status-chip';
  el.statusChip.hidden = false;
}

function hideStatus() {
  el.statusChip.hidden = true;
}


/* ---------------------------------------------------------------------
   9. Žymekliai
   --------------------------------------------------------------------- */

/** Įrašo arba atnaujina vieną skersinį žemėlapyje. */
function upsertBar(bar) {
  barsById.set(bar.id, bar);

  let marker = markers.get(bar.id);
  if (!marker) {
    marker = L.marker([bar.latitude, bar.longitude], { title: bar.name }).addTo(map);
    markers.set(bar.id, marker);
  } else {
    marker.setLatLng([bar.latitude, bar.longitude]);
  }
  return marker;
}

/** Perrašo visą sąrašą: prideda naujus, atnaujina esamus, pašalina išnykusius. */
function renderBars(list) {
  const seen = new Set(list.map(function (bar) { return bar.id; }));

  Array.from(markers.keys()).forEach(function (id) {
    if (!seen.has(id)) {
      map.removeLayer(markers.get(id));
      markers.delete(id);
      barsById.delete(id);
    }
  });

  list.forEach(function (bar) { upsertBar(bar); });
}

async function loadBars() {
  showStatus(T.loading, false);
  try {
    const list = await getBars();
    renderBars(list);
    if (list.length === 0) {
      // Tuščias sąrašas nėra klaida (sutarties N1).
      showStatus(T.empty, false);
    } else {
      hideStatus();
    }
  } catch (error) {
    showStatus(messageFrom(error), true);
  }
}


/* ---------------------------------------------------------------------
   10. Paleidimas
   --------------------------------------------------------------------- */

function cacheElements() {
  const ids = [
    'mapWrap', 'map', 'mockBadge', 'statusChip',
    'statusText'
  ];
  ids.forEach(function (id) {
    el[id] = document.getElementById(id);
  });
}

function createMap() {
  map = L.map('map', { zoomControl: true }).setView([START_LAT, START_LNG], START_ZOOM);
  L.tileLayer(TILE_URL, { maxZoom: 19, attribution: TILE_ATTRIBUTION }).addTo(map);
}

function init() {
  cacheElements();
  el.mockBadge.hidden = !USE_MOCK;
  createMap();
  loadBars();
}

document.addEventListener('DOMContentLoaded', init);
