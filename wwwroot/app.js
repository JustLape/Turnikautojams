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

// Vilniaus centras (perdavimo dokumento 4 skyrius)
const START_LAT = 54.6872;

const START_LNG = 25.2797;

const START_ZOOM = 13;

const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';


/* ---------------------------------------------------------------------
   3. Puslapio būsena
   --------------------------------------------------------------------- */

let map = null;

const el = {};               // nuorodos į HTML elementus


/* ---------------------------------------------------------------------
   4. Paleidimas
   --------------------------------------------------------------------- */

function cacheElements() {
  const ids = [
    'mapWrap', 'map'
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
  createMap();
}

document.addEventListener('DOMContentLoaded', init);
