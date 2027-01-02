'use strict';

// The two original Toronto cards are shortcuts. Google supplies the live pins.
const toronto = {label: 'Toronto, ON', term: 'downtown Toronto, ON, Canada', center: '43.659,-79.396'};
const hospitals = [
  {name: 'Women’s College Hospital', address: '76 Grenville St', type: 'Dermatology'},
  {name: 'Toronto Western Hospital', address: '399 Bathurst St', type: 'Hospital'}
];
const el = id => document.getElementById(id);
const locate = el('locate');
const input = el('place');
const feedback = el('feedback');
const categoryButtons = [...document.querySelectorAll('[data-category]')];
const mapLink = el('open-map');
const areaLabel = el('area');
const locationHint = el('permission');
const defaultHint = locationHint.textContent;
let area = toronto;
let category = 'Hospitals';
let selected = null;
let requestId = 0;
let locating = false;
let locationTimer;
let mapTimer;

function destination(hospital) {
  return [hospital.name, hospital.address, 'Toronto', 'ON', 'Canada'].join(', ');
}

function googleLink(query, directions = false) {
  const url = new URL(directions ? 'https://www.google.com/maps/dir/' : 'https://www.google.com/maps/search/');
  url.searchParams.set('api', '1');
  url.searchParams.set(directions ? 'destination' : 'query', query);
  return url.href;
}

function showMapNotice(message) {
  const retry = document.createElement('button');
  retry.type = 'button';
  retry.textContent = 'Retry map';
  retry.addEventListener('click', updateMap);
  el('map-note').replaceChildren(message, retry);
}

function updateMap() {
  const focus = selected === null ? null : hospitals[selected];
  const query = focus ? destination(focus) : category + ' near ' + area.term;
  const title = focus ? focus.name : category + (area.device ? ' near you' : ' near ' + area.label);

  // A Google-hosted map in an iframe. No credentials or Places API calls.
  const embed = new URL('https://www.google.com/maps');
  embed.searchParams.set('q', query);
  if (area.center && !focus) embed.searchParams.set('ll', area.center);
  // Let Google fit manually entered areas of different sizes.
  if (focus || area.center) embed.searchParams.set('z', focus ? '16' : '13');
  embed.searchParams.set('output', 'embed');

  const frame = document.createElement('iframe');
  frame.title = 'Google Maps — ' + title;
  frame.referrerPolicy = 'no-referrer';
  frame.allowFullscreen = true;
  frame.allow = "geolocation 'none'";
  frame.src = embed.href;

  // Replace the old frame, so browsing back does not revive prior searches.
  clearTimeout(mapTimer);
  el('map-note').replaceChildren();
  el('loading').hidden = false;
  mapTimer = setTimeout(() => {
    showMapNotice('If the map is slow, open Google Maps directly or try again.');
  }, 15000);
  frame.addEventListener('load', () => {
    if (!frame.isConnected) return;
    clearTimeout(mapTimer);
    el('loading').hidden = true;
    el('map-note').replaceChildren();
  });
  frame.addEventListener('error', () => {
    if (!frame.isConnected) return;
    clearTimeout(mapTimer);
    frame.remove();
    el('loading').textContent = 'Map unavailable';
    showMapNotice('Check your connection or open Google Maps directly.');
  });
  el('loading').textContent = 'Loading Google Maps…';
  el('map').replaceChildren(el('loading'), frame);

  mapLink.href = googleLink(query, !!focus);
  mapLink.querySelector('span').textContent = focus ? 'Get directions' : 'Open Google Maps';
  mapLink.setAttribute('aria-label', (focus ? 'Get directions to ' : 'Open Google Maps for ') + title + ' (new tab)');
  areaLabel.textContent = area.label;
  el('shortcuts').hidden = area !== toronto || category !== 'Hospitals';
  categoryButtons.forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.category === category && !focus));
  });
  cards.forEach((card, index) => card.setAttribute('aria-pressed', String(index === selected)));
}

const cards = hospitals.map((hospital, index) => {
  const row = el('row').content.firstElementChild.cloneNode(true);
  const card = row.querySelector('.select');
  card.querySelector('.number').textContent = String(index + 1);
  card.querySelector('strong').textContent = hospital.name;
  card.querySelector('.detail').textContent = hospital.address + ' · ' + hospital.type;
  card.setAttribute('aria-label', 'Show ' + hospital.name + ', ' + hospital.address + ' on map');
  card.addEventListener('click', () => {
    selected = selected === index ? null : index;
    updateMap();
    el('map').scrollIntoView({block: 'nearest'});
  });
  const route = row.querySelector('a');
  route.href = googleLink(destination(hospital), true);
  route.title = 'Directions to ' + hospital.name;
  route.setAttribute('aria-label', route.title + ' in Google Maps (new tab)');
  el('hospitals').append(row);
  return card;
});

categoryButtons.forEach(button => button.addEventListener('click', () => {
  if (category === button.dataset.category && selected === null) return;
  category = button.dataset.category;
  selected = null;
  updateMap();
}));

function locationUI() {
  locate.querySelector('span').textContent = locating ? 'Cancel' : area.device ? 'Clear location' : 'Use my location';
  locationHint.textContent = locating ? 'Waiting for location access…' : area.device
    ? 'Google Maps is using your approximate location. This app doesn’t save it.'
    : defaultHint;
}

// Invalidate callbacks when a user cancels, submits a search, or gets a timeout.
function stopLocating() {
  requestId++;
  clearTimeout(locationTimer);
  locating = false;
  feedback.textContent = '';
  el('standalone').hidden = true;
  locationUI();
}

function changeArea(next) {
  area = next;
  selected = null;
  stopLocating();
  input.value = '';
  updateMap();
}

el('search').addEventListener('submit', event => {
  event.preventDefault();
  const text = input.value.trim().replace(/\s+/g, ' ');
  if (!text) {
    input.setCustomValidity('Enter a city or postal code.');
    input.reportValidity();
    return;
  }
  const isToronto = /^toronto(?:,? (?:on|ontario))?(?:,? canada)?$/i.test(text);
  const isPostal = /^[A-Z]\d[A-Z] ?\d[A-Z]\d$/i.test(text);
  changeArea(isToronto ? toronto : {label: text, term: isPostal ? text + ', Canada' : text});
});
input.addEventListener('input', () => input.setCustomValidity(''));

function locationError(id, code) {
  if (id !== requestId) return;
  stopLocating();
  const errors = {
    1: 'Location access is off. Allow it in your browser’s site settings or enter a city or postal code.',
    2: 'We couldn’t find your location. Try again or enter a city or postal code.',
    3: 'The location request timed out. Try again or enter a city or postal code.',
    4: 'Location needs a secure browser page. Use HTTPS or localhost, or enter a city or postal code.',
    5: 'Location is unavailable in this browser. Enter a city or postal code.'
  };
  feedback.textContent = errors[code] || errors[2];
  if (window.self !== window.top) {
    el('standalone').href = window.location.href;
    el('standalone').hidden = false;
  }
}

function usePosition(id, position) {
  if (id !== requestId) return;
  const {latitude, longitude} = position.coords;
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) ||
      Math.abs(latitude) > 90 || Math.abs(longitude) > 180) {
    locationError(id, 2);
    return;
  }
  // Share only the rounded area with Google. Never persist the device position.
  const center = latitude.toFixed(2) + ',' + longitude.toFixed(2);
  changeArea({label: 'Near you', term: center, center, device: true});
}

// Only the user's explicit action can trigger a browser location request.
locate.addEventListener('click', () => {
  if (locating) return stopLocating();
  if (area.device) return changeArea(toronto);
  stopLocating();
  const id = requestId;
  if (!window.isSecureContext) return locationError(id, 4);
  if (!navigator.geolocation) return locationError(id, 5);
  locating = true;
  locationUI();
  locationTimer = setTimeout(() => locationError(id, 3), 30000);
  try {
    navigator.geolocation.getCurrentPosition(
      position => usePosition(id, position),
      error => locationError(id, error.code),
      {enableHighAccuracy: false, timeout: 12000, maximumAge: 60000}
    );
  } catch {
    locationError(id, 1);
  }
});

document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  if (locating) stopLocating();
  else if (selected !== null) {
    selected = null;
    updateMap();
  }
});

updateMap();
