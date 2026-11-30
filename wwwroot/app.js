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

const CLIENT_ID_KEY = 'turnikautojams.clientId';

const MY_RATINGS_KEY = 'turnikautojams.myRatings';

// Vilniaus centras (perdavimo dokumento 4 skyrius)

// Vilniaus centras (perdavimo dokumento 4 skyrius)
const START_LAT = 54.6872;

const START_LNG = 25.2797;

const START_ZOOM = 13;

const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

const NAME_MAX = 100;

const DESC_MAX = 500;

// Visi naudotojui rodomi tekstai vienoje vietoje.
// Validacijos pranešimai sutampa su serverio pranešimais (sutarties 6.4 ir 6.5).

// Visi naudotojui rodomi tekstai vienoje vietoje.
// Validacijos pranešimai sutampa su serverio pranešimais (sutarties 6.4 ir 6.5).
const T = {
  generic: 'Nepavyko susisiekti su serveriu. Bandykite dar kartą.',
  loading: 'Kraunami skersiniai…',
  empty: 'Kol kas nėra pažymėtų skersinių. Pridėkite pirmąjį.',
  saved: 'Skersinis išsaugotas.',
  rated: 'Įvertinimas išsaugotas.',
  notRated: 'Dar neįvertinta',
  ratingsWord: 'įvertinimų',
  rateGroup: 'Įvertinkite nuo 1 iki 5',
  myRating: 'Jūsų įvertinimas:',
  geoUnsupported: 'Ši naršyklė nenustato vietos. Pasirinkite vietą stumdami žemėlapį.',
  geoDenied: 'Vietos nustatyti neleidžiama. Pasirinkite vietą stumdami žemėlapį.',
  geoFailed: 'Nepavyko nustatyti vietos. Pasirinkite vietą stumdami žemėlapį.',
  geoSearching: 'Nustatoma…',
  myLocation: 'Jūsų vieta',
  saving: 'Saugoma…',
  nameRequired: 'Įveskite pavadinimą.',
  nameTooLong: 'Pavadinimas turi būti ne ilgesnis kaip 100 simbolių.',
  descTooLong: 'Aprašymas turi būti ne ilgesnis kaip 500 simbolių.',
  latInvalid: 'Platuma turi būti skaičius nuo -90 iki 90.',
  lngInvalid: 'Ilguma turi būti skaičius nuo -180 iki 180.',
  ratingInvalid: 'Įvertinimas turi būti sveikasis skaičius nuo 1 iki 5.',
  clientIdMissing: 'Trūksta naršyklės identifikatoriaus.',
  notFound: 'Skersinis nerastas.'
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
   4. Validacija

   Tos pačios taisyklės kaip serveryje, kad naudotojas gautų atsakymą
   iš karto, nelaukdamas užklausos.
   --------------------------------------------------------------------- */

function isNumberInRange(value, min, max) {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
}

/** Grąžina { laukas: "pranešimas" } arba null, jei duomenys tinkami. */

/** Grąžina { laukas: "pranešimas" } arba null, jei duomenys tinkami. */
function validateNewBar(data) {
  const errors = {};

  const name = typeof data.name === 'string' ? data.name.trim() : '';
  if (name.length === 0) {
    errors.name = T.nameRequired;
  } else if (name.length > NAME_MAX) {
    errors.name = T.nameTooLong;
  }

  const description = typeof data.description === 'string' ? data.description.trim() : '';
  if (description.length > DESC_MAX) {
    errors.description = T.descTooLong;
  }

  if (!isNumberInRange(data.latitude, -90, 90)) {
    errors.latitude = T.latInvalid;
  }
  if (!isNumberInRange(data.longitude, -180, 180)) {
    errors.longitude = T.lngInvalid;
  }

  return Object.keys(errors).length > 0 ? errors : null;
}

/** Grąžina { laukas: "pranešimas" } arba null, jei įvertinimas tinkamas. */

/** Grąžina { laukas: "pranešimas" } arba null, jei įvertinimas tinkamas. */
function validateRating(rating, clientId) {
  const errors = {};

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    errors.rating = T.ratingInvalid;
  }
  if (typeof clientId !== 'string' || clientId.length < 1 || clientId.length > 64) {
    errors.clientId = T.clientIdMissing;
  }

  return Object.keys(errors).length > 0 ? errors : null;
}


/* ---------------------------------------------------------------------
   5. Naršyklės identifikatorius (clientId)

   Sukuriamas vieną kartą, saugomas localStorage ir siunčiamas su
   kiekvienu įvertinimu (sutarties 6.5).
   --------------------------------------------------------------------- */

function storageGet(key) {
  try {
    return window.localStorage.getItem(key);
  } catch (e) {
    return null; // privatus režimas ar išjungta atmintis – veikiame be jos
  }
}

function storageSet(key, value) {
  try {
    window.localStorage.setItem(key, value);
  } catch (e) {
    // tyliai praleidžiame: be localStorage puslapis vis tiek veikia
  }
}

function randomId() {
  if (window.crypto && typeof window.crypto.randomUUID === 'function') {
    return window.crypto.randomUUID();
  }
  // Atsarginis variantas senesnėms naršyklėms (sutartis leidžia 1–64 simbolius).
  const bytes = new Uint8Array(16);
  if (window.crypto && typeof window.crypto.getRandomValues === 'function') {
    window.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes, function (b) { return b.toString(16).padStart(2, '0'); }).join('');
}

let cachedClientId = null;

function getClientId() {
  if (cachedClientId) {
    return cachedClientId;
  }
  cachedClientId = storageGet(CLIENT_ID_KEY);
  if (!cachedClientId) {
    cachedClientId = randomId();
    storageSet(CLIENT_ID_KEY, cachedClientId);
  }
  return cachedClientId;
}

/* Savo įvertinimai – tik tam, kad langelyje matytųsi, kurį skaičių
   paspaudėte. Tikrus skaičius visada skaičiuoja serveris. */

function getMyRatings() {
  const raw = storageGet(MY_RATINGS_KEY);
  if (!raw) {
    return {};
  }
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (e) {
    return {};
  }
}

function getMyRating(id) {
  const value = getMyRatings()[String(id)];
  return Number.isInteger(value) ? value : null;
}

function setMyRating(id, value) {
  const all = getMyRatings();
  all[String(id)] = value;
  storageSet(MY_RATINGS_KEY, JSON.stringify(all));
}


/* ---------------------------------------------------------------------
   6. Bandomieji duomenys (mock)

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
  },

  add(payload) {
    const errors = validateNewBar(payload);
    if (errors) {
      throw new ApiError(errors, 400);
    }
    const nextId = this.bars.reduce(function (max, bar) {
      return Math.max(max, Number(bar.id) || 0);
    }, 0) + 1;

    const bar = {
      id: nextId,
      name: payload.name,
      description: payload.description ? payload.description : null,
      latitude: payload.latitude,
      longitude: payload.longitude,
      photoUrl: null,
      averageRating: null,
      ratingCount: 0
    };
    this.bars.push(bar);
    this.seeds.set(bar.id, { sum: 0, count: 0 });
    return Object.assign({}, bar);
  },

  rate(id, payload) {
    const errors = validateRating(payload.rating, payload.clientId);
    if (errors) {
      throw new ApiError(errors, 400);
    }
    const bar = this.bars.find(function (item) { return String(item.id) === String(id); });
    if (!bar) {
      throw new ApiError({ id: T.notFound }, 404);
    }

    let own = this.ratings.get(bar.id);
    if (!own) {
      own = new Map();
      this.ratings.set(bar.id, own);
    }
    // Ta pati naršyklė perrašo savo ankstesnį įvertinimą, skaičius nedidėja.
    own.set(payload.clientId, payload.rating);

    const seed = this.seeds.get(bar.id) || { sum: 0, count: 0 };
    const values = Array.from(own.values());
    const count = seed.count + values.length;
    const sum = seed.sum + values.reduce(function (a, b) { return a + b; }, 0);

    bar.ratingCount = count;
    bar.averageRating = count === 0 ? null : Math.round((sum / count) * 10) / 10;
    return Object.assign({}, bar);
  }
};


/* ---------------------------------------------------------------------
   7. Užklausų pagalbinė funkcija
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
   8. API sluoksnis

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

/** POST /bars – naujas skersinis. Grąžina sukurtą skersinį. */
async function addBar(data) {
  const name = typeof data.name === 'string' ? data.name.trim() : '';
  const description = typeof data.description === 'string' ? data.description.trim() : '';

  const payload = {
    name: name,
    description: description.length > 0 ? description : null,
    latitude: data.latitude,
    longitude: data.longitude
  };

  if (USE_MOCK) {
    await mockStore.load();
    return mockStore.add(payload);
  }
  return requestJson(API_BARS, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
    body: JSON.stringify(payload)
  });
}

/** POST /bars/{id}/rating – įvertinimas. Grąžina atnaujintą skersinį. */

/** POST /bars/{id}/rating – įvertinimas. Grąžina atnaujintą skersinį. */
async function rateBar(id, rating) {
  const payload = { clientId: getClientId(), rating: rating };

  if (USE_MOCK) {
    await mockStore.load();
    return mockStore.rate(id, payload);
  }
  return requestJson(API_BARS + '/' + encodeURIComponent(id) + '/rating', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
    body: JSON.stringify(payload)
  });
}


/* ---------------------------------------------------------------------
   9. Puslapio būsena
   --------------------------------------------------------------------- */

let map = null;

let myLocationMarker = null;

let addMode = false;

let saving = false;

let toastTimer = null;

const markers = new Map();   // id -> L.Marker

const barsById = new Map();  // id -> skersinio objektas

const el = {};               // nuorodos į HTML elementus


/* ---------------------------------------------------------------------
   10. Rodymo pagalbinės funkcijos
   --------------------------------------------------------------------- */

/** „4,5 (įvertinimų: 2)" arba „Dar neįvertinta" (sutarties N3). */
function formatRating(bar) {
  if (bar.averageRating === null || bar.averageRating === undefined || !bar.ratingCount) {
    return T.notRated;
  }
  const average = Number(bar.averageRating).toFixed(1).replace('.', ',');
  return average + ' (' + T.ratingsWord + ': ' + bar.ratingCount + ')';
}

function toast(message, kind) {
  el.toast.textContent = message;
  el.toast.className = kind === 'error' ? 'toast toast--error' : 'toast';
  el.toast.hidden = false;
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(function () { el.toast.hidden = true; }, 4500);
}

function showStatus(text, isError) {
  el.statusText.textContent = text;
  el.retryBtn.hidden = !isError;
  el.statusChip.className = isError ? 'status-chip status-chip--error' : 'status-chip';
  el.statusChip.hidden = false;
}

function hideStatus() {
  el.statusChip.hidden = true;
}

function showError(element, message) {
  element.textContent = message;
  element.hidden = false;
}

function hideError(element) {
  element.textContent = '';
  element.hidden = true;
}

function clearFormErrors() {
  hideError(el.nameError);
  hideError(el.descError);
  hideError(el.formError);
  el.nameInput.classList.remove('field__input--bad');
  el.descInput.classList.remove('field__input--bad');
}

/**
 * Parodo serverio arba vietinės validacijos klaidas.
 * Žinomi laukai rodomi prie savo įvesties, visi kiti – bendroje vietoje.
 */

/**
 * Parodo serverio arba vietinės validacijos klaidas.
 * Žinomi laukai rodomi prie savo įvesties, visi kiti – bendroje vietoje.
 */
function showFormErrors(errors) {
  clearFormErrors();
  const other = [];

  Object.keys(errors).forEach(function (key) {
    const message = String(errors[key]);
    if (key === 'name') {
      showError(el.nameError, message);
      el.nameInput.classList.add('field__input--bad');
    } else if (key === 'description') {
      showError(el.descError, message);
      el.descInput.classList.add('field__input--bad');
    } else {
      other.push(message);
    }
  });

  if (other.length > 0) {
    showError(el.formError, other.join(' '));
  }
}


/* ---------------------------------------------------------------------
   11. Žymeklio langelis
   --------------------------------------------------------------------- */

function buildPopup(bar) {
  const wrap = document.createElement('div');
  wrap.className = 'popup';

  const title = document.createElement('h3');
  title.className = 'popup__title';
  title.textContent = bar.name;
  wrap.appendChild(title);

  if (bar.photoUrl) {
    const photo = document.createElement('img');
    photo.className = 'popup__photo';
    photo.src = bar.photoUrl;
    photo.alt = bar.name;
    photo.loading = 'lazy';
    // Jei nuotraukos nėra, langelis nerodo tuščio kvadrato.
    photo.addEventListener('error', function () { photo.remove(); });
    wrap.appendChild(photo);
  }

  if (bar.description) {
    const text = document.createElement('p');
    text.className = 'popup__text';
    text.textContent = bar.description;
    wrap.appendChild(text);
  }

  const rating = document.createElement('p');
  rating.className = 'popup__rating';
  rating.textContent = formatRating(bar);
  wrap.appendChild(rating);

  const mine = getMyRating(bar.id);
  if (mine !== null) {
    const mineText = document.createElement('p');
    mineText.className = 'popup__mine';
    mineText.textContent = T.myRating + ' ' + mine;
    wrap.appendChild(mineText);
  }

  const group = document.createElement('div');
  group.className = 'rate';
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', T.rateGroup);

  for (let value = 1; value <= 5; value++) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = mine === value ? 'rate__btn rate__btn--mine' : 'rate__btn';
    button.textContent = String(value);
    button.setAttribute('aria-label', value + ' iš 5');
    button.dataset.value = String(value);
    button.addEventListener('click', function () {
      onRate(bar.id, value, group);
    });
    group.appendChild(button);
  }
  wrap.appendChild(group);

  return wrap;
}

/**
 * Atnaujina atidarytą langelį vietoje, neperrašant viso turinio:
 * langelis nešokteli, nuotrauka nemirksi.
 */

/**
 * Atnaujina atidarytą langelį vietoje, neperrašant viso turinio:
 * langelis nešokteli, nuotrauka nemirksi.
 */
function refreshPopupContent(group, bar) {
  const wrap = group.parentElement;
  if (!wrap) {
    return;
  }

  const ratingText = wrap.querySelector('.popup__rating');
  if (ratingText) {
    ratingText.textContent = formatRating(bar);
  }

  const mine = getMyRating(bar.id);
  let mineText = wrap.querySelector('.popup__mine');
  if (mine !== null) {
    if (!mineText) {
      mineText = document.createElement('p');
      mineText.className = 'popup__mine';
      wrap.insertBefore(mineText, group);
    }
    mineText.textContent = T.myRating + ' ' + mine;
  } else if (mineText) {
    mineText.remove();
  }

  Array.prototype.forEach.call(group.querySelectorAll('button'), function (button) {
    const isMine = Number(button.dataset.value) === mine;
    button.className = isMine ? 'rate__btn rate__btn--mine' : 'rate__btn';
    if (isMine) {
      button.setAttribute('aria-pressed', 'true');
    } else {
      button.removeAttribute('aria-pressed');
    }
  });
}

async function onRate(id, value, group) {
  const buttons = Array.prototype.slice.call(group.querySelectorAll('button'));
  buttons.forEach(function (button) { button.disabled = true; });

  try {
    const bar = await rateBar(id, value);
    setMyRating(id, value);
    upsertBar(bar);
    refreshPopupContent(group, bar);
    toast(T.rated);
  } catch (error) {
    toast(messageFrom(error), 'error');
  } finally {
    buttons.forEach(function (button) { button.disabled = false; });
  }
}


/* ---------------------------------------------------------------------
   12. Žymekliai
   --------------------------------------------------------------------- */

/** Įrašo arba atnaujina vieną skersinį žemėlapyje. */
function upsertBar(bar) {
  barsById.set(bar.id, bar);

  let marker = markers.get(bar.id);
  if (!marker) {
    marker = L.marker([bar.latitude, bar.longitude], { title: bar.name }).addTo(map);
    // Turinys – funkcija, todėl kiekvieną kartą atidarant imami naujausi duomenys.
    marker.bindPopup(function () {
      return buildPopup(barsById.get(bar.id));
    }, { maxWidth: 280, minWidth: 220, autoPanPadding: [16, 24] });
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
   13. Naujo skersinio pridėjimas
   --------------------------------------------------------------------- */

function updateCoordsText() {
  if (!map) {
    return;
  }
  const center = map.getCenter();
  el.coordsText.textContent = center.lat.toFixed(6) + ', ' + center.lng.toFixed(6);
}

/** Leaflet turi perskaičiuoti dydį, kai žemėlapio sritis pasikeičia. */

/** Leaflet turi perskaičiuoti dydį, kai žemėlapio sritis pasikeičia. */
function refreshMapSize() {
  window.requestAnimationFrame(function () {
    map.invalidateSize({ animate: false });
    updateCoordsText();
  });
}

function enterAddMode() {
  if (addMode) {
    return;
  }
  addMode = true;
  map.closePopup();
  hideStatus();
  clearFormErrors();

  el.actionBar.hidden = true;
  el.addPanel.hidden = false;
  el.centerPin.hidden = false;
  el.mapHint.hidden = false;

  refreshMapSize();
}

function exitAddMode(resetFields) {
  if (!addMode) {
    return;
  }
  addMode = false;

  el.addPanel.hidden = true;
  el.actionBar.hidden = false;
  el.centerPin.hidden = true;
  el.mapHint.hidden = true;

  if (resetFields !== false) {
    el.addForm.reset();
    updateCounters();
    clearFormErrors();
  }
  refreshMapSize();
}

function updateCounters() {
  const nameLength = el.nameInput.value.trim().length;
  const descLength = el.descInput.value.trim().length;

  el.nameCount.textContent = String(nameLength);
  el.descCount.textContent = String(descLength);

  el.nameCount.parentElement.className =
    nameLength > NAME_MAX ? 'field__meta field__meta--over' : 'field__meta';
  el.descCount.parentElement.className =
    descLength > DESC_MAX ? 'field__meta field__meta--over' : 'field__meta';
}

function setSaving(isSaving) {
  saving = isSaving;
  el.saveBtn.disabled = isSaving;
  el.cancelBtn.disabled = isSaving;
  el.saveBtn.textContent = isSaving ? T.saving : 'Išsaugoti';
}

async function onSubmit(event) {
  event.preventDefault();
  if (saving) {
    return;
  }

  const center = map.getCenter();
  const data = {
    name: el.nameInput.value,
    description: el.descInput.value,
    // Koordinatės visada iš žemėlapio, naudotojas jų neįvedinėja.
    latitude: Number(center.lat.toFixed(6)),
    longitude: Number(center.lng.toFixed(6))
  };

  // Tikriname puslapyje, kad atsakymas būtų iš karto.
  const localErrors = validateNewBar(data);
  if (localErrors) {
    showFormErrors(localErrors);
    return;
  }

  clearFormErrors();
  setSaving(true);
  try {
    const bar = await addBar(data);
    const marker = upsertBar(bar);
    exitAddMode(true);
    map.setView([bar.latitude, bar.longitude], Math.max(map.getZoom(), 16));
    marker.openPopup();
    toast(T.saved);
  } catch (error) {
    // Įvesti duomenys lieka formoje (sutarties N4).
    if (error && error.errors) {
      showFormErrors(error.errors);
    } else {
      showError(el.formError, T.generic);
    }
  } finally {
    setSaving(false);
  }
}

function onMyLocation() {
  if (!navigator.geolocation) {
    toast(T.geoUnsupported, 'error');
    return;
  }

  el.locBtn.disabled = true;
  const originalText = el.locBtn.textContent;
  el.locBtn.textContent = T.geoSearching;

  const done = function () {
    el.locBtn.disabled = false;
    el.locBtn.textContent = originalText;
  };

  navigator.geolocation.getCurrentPosition(
    function (position) {
      const lat = position.coords.latitude;
      const lng = position.coords.longitude;
      map.setView([lat, lng], Math.max(map.getZoom(), 17));

      if (!myLocationMarker) {
        myLocationMarker = L.circleMarker([lat, lng], {
          radius: 7,
          color: '#ffffff',
          weight: 2,
          fillColor: '#1d4ed8',
          fillOpacity: 1
        }).addTo(map);
        myLocationMarker.bindTooltip(T.myLocation);
      } else {
        myLocationMarker.setLatLng([lat, lng]);
      }
      done();
    },
    function (error) {
      // Vietą vis tiek galima pasirinkti stumdant žemėlapį (sutarties N2).
      toast(error && error.code === 1 ? T.geoDenied : T.geoFailed, 'error');
      done();
    },
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
  );
}


/* ---------------------------------------------------------------------
   14. Paleidimas
   --------------------------------------------------------------------- */

function cacheElements() {
  const ids = [
    'mapWrap', 'map', 'mockBadge', 'statusChip',
    'statusText', 'centerPin', 'mapHint', 'actionBar',
    'addBtn', 'addPanel', 'coordsText', 'addForm',
    'nameInput', 'nameCount', 'nameError', 'descInput',
    'descCount', 'descError', 'formError', 'cancelBtn',
    'saveBtn', 'toast', 'retryBtn', 'locBtn'
  ];
  ids.forEach(function (id) {
    el[id] = document.getElementById(id);
  });
}

function createMap() {
  map = L.map('map', { zoomControl: true }).setView([START_LAT, START_LNG], START_ZOOM);
  L.tileLayer(TILE_URL, { maxZoom: 19, attribution: TILE_ATTRIBUTION }).addTo(map);
  map.on('move', updateCoordsText);
}

function bindEvents() {
  el.addBtn.addEventListener('click', enterAddMode);
  el.cancelBtn.addEventListener('click', function () { exitAddMode(true); });
  el.addForm.addEventListener('submit', onSubmit);
  el.locBtn.addEventListener('click', onMyLocation);
  el.retryBtn.addEventListener('click', loadBars);

  el.nameInput.addEventListener('input', function () {
    updateCounters();
    hideError(el.nameError);
    el.nameInput.classList.remove('field__input--bad');
  });
  el.descInput.addEventListener('input', function () {
    updateCounters();
    hideError(el.descError);
    el.descInput.classList.remove('field__input--bad');
  });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && addMode && !saving) {
      exitAddMode(true);
    }
  });
}

function init() {
  cacheElements();
  el.mockBadge.hidden = !USE_MOCK;
  createMap();
  bindEvents();
  updateCounters();
  updateCoordsText();
  loadBars();
}

document.addEventListener('DOMContentLoaded', init);


/* Derinimui iš naršyklės konsolės, pvz.: Turnikautojams.getBars()
   arba Turnikautojams.map.getCenter() */
window.Turnikautojams = {
  USE_MOCK: USE_MOCK,
  get map() { return map; },
  getBars: getBars,
  addBar: addBar,
  rateBar: rateBar,
  getClientId: getClientId,
  validateNewBar: validateNewBar,
  validateRating: validateRating,
  formatRating: formatRating,
  mockStore: mockStore
};
