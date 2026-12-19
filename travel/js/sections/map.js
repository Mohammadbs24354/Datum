/* ===================== INTERACTIVE MAP ===================== */

let _leafletMap = null;

async function geocodeTripLocation(query){
  if(!query || !query.trim()) return null;
  try{
    const url = 'https://nominatim.openstreetmap.org/search?format=json&limit=1&q=' + encodeURIComponent(query);
    const res = await fetch(url, { headers: { 'Accept': 'application/json' } });
    if(!res.ok) return null;
    const arr = await res.json();
    if(arr && arr.length){ return { lat: parseFloat(arr[0].lat), lng: parseFloat(arr[0].lon) }; }
  }catch(e){ console.warn('Geocode failed for', query, e); }
  return null;
}

function weatherSummaryForMap(item){
  const weather = item.weatherForecast;
  if(!weather) return '';
  const values = [weather.condition];
  if(Number.isFinite(weather.min) && Number.isFinite(weather.max)) values.push(Math.round(weather.min)+'–'+Math.round(weather.max)+'°C');
  if(Number.isFinite(weather.rain)) values.push('Rain '+Math.round(weather.rain)+'%');
  if(Number.isFinite(weather.wind)) values.push('Wind '+Math.round(weather.wind)+' km/h');
  return values.filter(Boolean).join(' · ');
}

function locationQueryFor(item, kind){
  if(kind === 'destination') return [item.name, item.city, item.country].filter(Boolean).join(', ');
  if(kind === 'hotel') return [item.name, item.city].filter(Boolean).join(', ');
  return item.name || '';
}

Sections.map = function(container, trip){
  container.innerHTML = `
    <div class="section">
      <div class="section-header">
        <div><h2>🗺️ Interactive Map</h2><p class="subtitle">All your destinations and hotels, plotted on the map.</p></div>
        <div class="section-actions"><button class="btn btn-secondary btn-sm" id="locateBtn">📡 Locate All</button></div>
      </div>
      <div id="mapView"></div>
      <div class="grid grid-2">
        <div>
          <h3 style="font-size:15px;margin-bottom:10px">📍 Destinations</h3>
          <div class="map-list" id="mapDest"></div>
        </div>
        <div>
          <h3 style="font-size:15px;margin-bottom:10px">🏨 Hotels</h3>
          <div class="map-list" id="mapHotels"></div>
        </div>
      </div>
    </div>
  `;

  if(_leafletMap){ _leafletMap.remove(); _leafletMap = null; }
  const markers = [];

  function addMarker(item, kind){
    if(item.lat == null || item.lng == null) return;
    const label = item.name || (kind === 'hotel' ? 'Hotel' : 'Destination');
    const q = locationQueryFor(item, kind);
    const marker = L.marker([item.lat, item.lng]).addTo(_leafletMap);
    marker.bindPopup(`
      <strong>${kind === 'hotel' ? '🏨' : '📍'} ${escapeHtml(label)}</strong><br>
      ${escapeHtml(item.city||'')}<br>
      <a href="${directionsLinkFor(q)}" target="_blank" rel="noopener">Get Directions →</a>
    `);
    markers.push(marker);
  }

  function renderLists(){
    const destWrap = document.getElementById('mapDest');
    const hotelWrap = document.getElementById('mapHotels');

    destWrap.innerHTML = trip.destinations.length ? trip.destinations.map(d => `
      <div class="map-list-item">
        <span class="pin">📍</span>
        <div class="meta">
          <div class="name">${escapeHtml(d.name || 'Untitled')}</div>
          <div class="sub">${escapeHtml([d.city, d.country].filter(Boolean).join(', ')) || 'No location set'}</div>
          ${d.weatherForecast ? `<div class="map-weather-summary">🌦️ ${escapeHtml(weatherSummaryForMap(d))}</div>` : ''}
        </div>
        <a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="${directionsLinkFor(locationQueryFor(d,'destination'))}">Directions</a>
      </div>
    `).join('') : `<p class="text-faint">No destinations added yet.</p>`;

    hotelWrap.innerHTML = trip.hotels.length ? trip.hotels.map(h => `
      <div class="map-list-item">
        <span class="pin">🏨</span>
        <div class="meta">
          <div class="name">${escapeHtml(h.name || 'Untitled')}</div>
          <div class="sub">${escapeHtml(h.city||'') || 'No location set'}</div>
        </div>
        <a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="${directionsLinkFor(locationQueryFor(h,'hotel'))}">Directions</a>
      </div>
    `).join('') : `<p class="text-faint">No hotels added yet.</p>`;
  }

  renderLists();
  if(typeof L === 'undefined'){
    document.getElementById('mapView').innerHTML = '<div class="map-unavailable" role="status">The map library is unavailable while offline. Your saved destinations and directions are still listed below.</div>';
    const locateButton = document.getElementById('locateBtn');
    locateButton.disabled = true;
    locateButton.title = 'Connect to the internet to load the map.';
    return;
  }

  _leafletMap = L.map('mapView').setView([20, 0], 2);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors',
    maxZoom: 19
  }).addTo(_leafletMap);

  async function loadAll(auto){
    markers.forEach(m => _leafletMap.removeLayer(m));
    markers.length = 0;

    const jobs = [
      ...trip.destinations.map(d => ({ item:d, kind:'destination' })),
      ...trip.hotels.map(h => ({ item:h, kind:'hotel' }))
    ];

    for(const job of jobs){
      const { item, kind } = job;
      if(item.lat == null || item.lng == null){
        if(!auto) continue;
        const q = locationQueryFor(item, kind);
        const coords = await geocodeTripLocation(q);
        if(coords){ item.lat = coords.lat; item.lng = coords.lng; Store.save(); }
        await new Promise(r => setTimeout(r, 1100)); // be polite to Nominatim
      }
      addMarker(item, kind);
    }

    if(markers.length){
      const group = L.featureGroup(markers);
      _leafletMap.fitBounds(group.getBounds().pad(0.25));
    }
  }

  document.getElementById('locateBtn').addEventListener('click', async () => {
    const btn = document.getElementById('locateBtn');
    btn.disabled = true; btn.textContent = 'Locating…';
    await loadAll(true);
    btn.disabled = false; btn.textContent = '📡 Locate All';
    showToast('Map updated');
  });

  loadAll(false);
};
