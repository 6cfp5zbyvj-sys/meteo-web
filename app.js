const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';
const MODELS = [
  ['ecmwf_ifs025', 'ECMWF (europeo)'],
  ['gfs_seamless', 'GFS (USA)'],
  ['icon_seamless', 'ICON (tedesco)']
];
const $ = (selector) => document.querySelector(selector);
const form = $('#search-form');
const cityInput = $('#city-input');
const locationButton = $('#location-button');
const statusMessage = $('#status');
const weatherContent = $('#weather-content');

const weatherDescriptions = {
  0: ['Sereno', '☀'], 1: ['Prevalentemente sereno', '🌤'], 2: ['Parzialmente nuvoloso', '⛅'], 3: ['Coperto', '☁'],
  45: ['Nebbia', '🌫'], 48: ['Nebbia con brina', '🌫'], 51: ['Pioviggine leggera', '🌦'], 53: ['Pioviggine', '🌦'], 55: ['Pioviggine intensa', '🌧'],
  56: ['Pioviggine gelata leggera', '🌧'], 57: ['Pioviggine gelata intensa', '🌧'], 61: ['Pioggia leggera', '🌦'], 63: ['Pioggia', '🌧'], 65: ['Pioggia intensa', '🌧'],
  66: ['Pioggia gelata leggera', '🌧'], 67: ['Pioggia gelata intensa', '🌧'], 71: ['Neve leggera', '🌨'], 73: ['Neve', '🌨'], 75: ['Neve intensa', '❄'],
  77: ['Nevischio', '🌨'], 80: ['Rovesci leggeri', '🌦'], 81: ['Rovesci', '🌧'], 82: ['Rovesci intensi', '⛈'], 85: ['Rovesci di neve', '🌨'],
  86: ['Rovesci di neve intensi', '🌨'], 95: ['Temporale', '⛈'], 96: ['Temporale con grandine', '⛈'], 99: ['Temporale forte con grandine', '⛈']
};

function setStatus(message, kind = '') {
  statusMessage.textContent = message;
  statusMessage.className = `status ${kind}`.trim();
}

async function getJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Servizio meteo non raggiungibile (${response.status}).`);
  return response.json();
}

function getWeather(code) {
  return weatherDescriptions[code] || ['Condizioni variabili', '🌤'];
}

function formatDate(dateString, options = { weekday: 'long', day: 'numeric', month: 'long' }) {
  return new Intl.DateTimeFormat('it-IT', options).format(new Date(`${dateString}T12:00:00`));
}

function formatClock(dateString) {
  if (!dateString) return '—';
  return dateString.split('T')[1]?.slice(0, 5) || '—';
}

function valueOrDash(value, suffix = '') {
  return Number.isFinite(value) ? `${Math.round(value)}${suffix}` : '—';
}

function rainfall(value) {
  return Number.isFinite(value) ? `${new Intl.NumberFormat('it-IT', { maximumFractionDigits: 1 }).format(value)} mm` : '—';
}

function hourMean(times, values, date) {
  const readings = values.filter((value, index) => times[index]?.startsWith(`${date}T`) && Number.isFinite(value));
  if (!readings.length) return null;
  return readings.reduce((sum, item) => sum + item, 0) / readings.length;
}

function moonInformation(dateString) {
  const date = new Date(`${dateString}T12:00:00Z`);
  const epoch = Date.UTC(2000, 0, 6, 18, 14);
  const synodicMonth = 29.530588853;
  const cycle = ((date.getTime() - epoch) / 86400000 / synodicMonth % 1 + 1) % 1;
  const illumination = Math.round((1 - Math.cos(2 * Math.PI * cycle)) * 50);
  const phases = [
    [0.035, 'Luna nuova', '●'], [0.215, 'Luna crescente', '◔'], [0.285, 'Primo quarto', '◑'],
    [0.465, 'Gibbosa crescente', '◕'], [0.535, 'Luna piena', '○'], [0.715, 'Gibbosa calante', '◕'],
    [0.785, 'Ultimo quarto', '◑'], [0.965, 'Luna calante', '◔']
  ];
  const phase = phases.find(([boundary]) => cycle < boundary)?.[1] || 'Luna nuova';
  const icon = phases.find(([boundary]) => cycle < boundary)?.[2] || '●';
  return { phase, icon, illumination };
}

function renderForecast(data) {
  const daily = data.daily;
  const hourly = data.hourly;
  const grid = $('#forecast-grid');
  grid.replaceChildren();

  daily.time.forEach((date, index) => {
    const [description, icon] = getWeather(daily.weather_code[index]);
    const mean = hourMean(hourly.time, hourly.temperature_2m, date);
    const card = document.createElement('article');
    card.className = `forecast-card${index === 0 ? ' today' : ''}`;
    card.innerHTML = `
      <div class="forecast-top"><span class="forecast-day">${index === 0 ? 'Oggi' : formatDate(date, { weekday: 'short', day: 'numeric' })}</span><span class="forecast-icon" aria-hidden="true">${icon}</span></div>
      <p class="forecast-description">${description}</p>
      <div class="forecast-temperatures"><strong class="forecast-high">${valueOrDash(daily.temperature_2m_max[index], '°')}</strong><span class="forecast-low">${valueOrDash(daily.temperature_2m_min[index], '°')}</span><span class="forecast-mean">Media ${valueOrDash(mean, '°')}</span></div>
      <div class="forecast-meta"><span>☂ ${valueOrDash(daily.precipitation_probability_max[index], '%')} probabilità</span><span>☀ ${formatClock(daily.sunrise[index])} alba</span></div>`;
    grid.append(card);
  });
}

function renderWeather(place, data) {
  const current = data.current;
  const daily = data.daily;
  const [description, icon] = getWeather(current.weather_code);
  const today = daily.time[0];
  const moon = moonInformation(today);

  $('#place-name').textContent = [place.name, place.admin1, place.country].filter((value, index, list) => value && list.indexOf(value) === index).join(', ');
  $('#local-date').textContent = formatDate(today, { weekday: 'long', day: 'numeric', month: 'long' });
  $('#current-icon').textContent = icon;
  $('#current-temp').textContent = valueOrDash(current.temperature_2m, '°');
  $('#current-description').textContent = description;
  $('#feels-like').textContent = valueOrDash(current.apparent_temperature, '°');
  $('#humidity').textContent = valueOrDash(current.relative_humidity_2m, '%');
  $('#wind').textContent = valueOrDash(current.wind_speed_10m, ' km/h');
  $('#rain-today').textContent = rainfall(daily.precipitation_sum[0]);
  $('#sunrise').textContent = formatClock(daily.sunrise[0]);
  $('#sunset').textContent = formatClock(daily.sunset[0]);
  $('#moon-icon').textContent = moon.icon;
  $('#moon-phase').textContent = moon.phase;
  $('#moon-illumination').textContent = `${moon.illumination}% illuminata`;
  $('#uv-index').textContent = valueOrDash(daily.uv_index_max[0]);
  $('#wind-max').textContent = valueOrDash(daily.wind_speed_10m_max[0], ' km/h');
  const daylight = daily.daylight_duration[0];
  $('#day-length').textContent = Number.isFinite(daylight) ? `${Math.floor(daylight / 3600)} h ${Math.round(daylight % 3600 / 60)} min` : '—';
  renderForecast(data);
  weatherContent.hidden = false;
}

function agreement(values) {
  const valid = values.filter(Number.isFinite);
  if (valid.length < 2) return ['Dati insufficienti per il confronto', ''];
  const spread = Math.max(...valid) - Math.min(...valid);
  if (spread <= 2) return ['Modelli concordi sulla massima', 'good'];
  if (spread <= 4) return ['Qualche differenza sulla massima', 'fair'];
  return ['Modelli in disaccordo sulla massima', 'poor'];
}

function renderComparison(daily) {
  const grid = $('#compare-grid');
  grid.replaceChildren();
  daily.time.forEach((date, index) => {
    const read = (field, model) => daily[`${field}_${model}`]?.[index];
    const [verdict, level] = agreement(MODELS.map(([model]) => read('temperature_2m_max', model)));
    const rows = MODELS.map(([model, label]) => `
      <div class="compare-row"><span>${label}</span><strong>${valueOrDash(read('temperature_2m_max', model), '°')} / ${valueOrDash(read('temperature_2m_min', model), '°')}</strong><span>☂ ${rainfall(read('precipitation_sum', model))}</span></div>`).join('');
    const card = document.createElement('article');
    card.className = 'compare-card';
    card.innerHTML = `<div class="forecast-top"><span class="forecast-day">${index === 0 ? 'Oggi' : formatDate(date, { weekday: 'long', day: 'numeric' })}</span><span class="compare-verdict ${level}">${verdict}</span></div>${rows}`;
    grid.append(card);
  });
}

let comparisonRequest = 0;

async function loadComparison(place) {
  const request = ++comparisonRequest;
  const section = $('#compare-section');
  section.hidden = true;
  const params = new URLSearchParams({
    latitude: place.latitude,
    longitude: place.longitude,
    timezone: 'auto',
    forecast_days: '3',
    models: MODELS.map(([model]) => model).join(','),
    daily: 'temperature_2m_max,temperature_2m_min,precipitation_sum'
  });
  try {
    const data = await getJson(`${FORECAST_URL}?${params}`);
    if (request !== comparisonRequest) return;
    renderComparison(data.daily);
    section.hidden = false;
  } catch (error) {
    // Il confronto è facoltativo: se fallisce resta il meteo principale.
    console.warn('Confronto modelli non disponibile', error);
  }
}

async function loadWeather(place) {
  setStatus('Sto cercando le previsioni…', 'loading');
  weatherContent.hidden = true;
  const params = new URLSearchParams({
    latitude: place.latitude,
    longitude: place.longitude,
    timezone: 'auto',
    forecast_days: '3',
    current: 'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m',
    hourly: 'temperature_2m',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,sunrise,sunset,daylight_duration,uv_index_max,wind_speed_10m_max'
  });
  const data = await getJson(`${FORECAST_URL}?${params}`);
  renderWeather(place, data);
  loadComparison(place);
  setStatus(`Aggiornato ora · Dati meteo da Open-Meteo`, '');
}

async function searchCity(city) {
  const params = new URLSearchParams({ name: city, count: '1', language: 'it', format: 'json' });
  const result = await getJson(`${GEOCODING_URL}?${params}`);
  if (!result.results?.length) throw new Error(`Non trovo “${city}”. Prova con un altro nome o aggiungi il Paese.`);
  return result.results[0];
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const city = cityInput.value.trim();
  if (!city) return;
  try {
    setStatus('Cerco la città…', 'loading');
    const place = await searchCity(city);
    await loadWeather(place);
  } catch (error) {
    weatherContent.hidden = true;
    setStatus(error.message || 'Si è verificato un errore durante la ricerca.', 'error');
  }
});

locationButton.addEventListener('click', () => {
  if (!navigator.geolocation) {
    setStatus('La geolocalizzazione non è supportata da questo browser.', 'error');
    return;
  }
  setStatus('Attendo il permesso per la posizione…', 'loading');
  navigator.geolocation.getCurrentPosition(async ({ coords }) => {
    try {
      await loadWeather({ name: 'La tua posizione', latitude: coords.latitude, longitude: coords.longitude });
    } catch (error) {
      weatherContent.hidden = true;
      setStatus(error.message || 'Non riesco a caricare il meteo per questa posizione.', 'error');
    }
  }, (error) => {
    const message = error.code === error.PERMISSION_DENIED
      ? 'Permesso di posizione negato. Puoi cercare una città qui sopra.'
      : 'Non riesco a leggere la posizione. Controlla il GPS e riprova.';
    setStatus(message, 'error');
  }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 });
});
