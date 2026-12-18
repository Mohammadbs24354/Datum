/* ===================== DESTINATION WEATHER ===================== */
Sections.weather = function(container, trip){
  const destinations = trip.destinations || [];
  container.innerHTML = `
    <div class="section">
      <div class="section-header">
        <div><h2>🌦️ Destination Weather</h2><p class="subtitle">Check the forecast and air quality for a saved trip destination.</p></div>
      </div>
      <div class="card">
        <div class="trip-weather-toolbar">
          <div class="field">
            <label class="field-label" for="tripWeatherDestination">Choose destination</label>
            <select class="select" id="tripWeatherDestination">
              ${destinations.map((d,i)=>'<option value="'+i+'">'+escapeHtml(d.name || d.city || ('Destination '+(i+1)))+'</option>').join('')}
            </select>
          </div>
          <button class="btn btn-primary" id="tripWeatherLoad" ${destinations.length?'':'disabled'}>Get weather</button>
        </div>
        <p class="text-faint" id="tripWeatherHint">${destinations.length ? 'Select a destination and load its latest forecast.' : 'Add a destination first in the Destinations section.'}</p>
        <div id="tripWeatherOutput" aria-live="polite"></div>
      </div>
    </div>`;
  if(!destinations.length) return;
  const select=document.getElementById('tripWeatherDestination');
  const output=document.getElementById('tripWeatherOutput');
  const status=document.getElementById('tripWeatherHint');
  const button=document.getElementById('tripWeatherLoad');
  const weatherDescription=code=>{
    if(code===0)return 'Clear sky'; if([1,2].includes(code))return 'Partly cloudy';
    if(code===3)return 'Overcast'; if([45,48].includes(code))return 'Fog';
    if([51,53,55,61,63,65,80,81,82].includes(code))return 'Rain';
    if([71,73,75,77,85,86].includes(code))return 'Snow';
    if([95,96,99].includes(code))return 'Thunderstorm'; return 'Changeable conditions';
  };
  const metric=(label,value)=>'<div class="trip-weather-metric"><div class="label">'+escapeHtml(label)+'</div><div class="value">'+escapeHtml(value)+'</div></div>';
  async function load(){
    const destination=destinations[Number(select.value)];
    if(!destination)return;
    const query=[destination.city,destination.country].filter(Boolean).join(', ') || destination.name;
    if(!destination.lat || !destination.lng){
      if(!query){status.textContent='Add a city or address to this destination first.';return;}
    }
    button.disabled=true; button.textContent='Loading…'; status.textContent='Finding destination and requesting current data…';
    try{
      let coords;
      if(Number.isFinite(destination.lat)&&Number.isFinite(destination.lng)){
        coords={latitude:destination.lat,longitude:destination.lng,name:query};
      }else{
        coords=await weatherService.geocode(query);
        destination.lat=coords.latitude; destination.lng=coords.longitude;
        Store.save();
      }
      const key='trip-weather:'+coords.latitude.toFixed(3)+':'+coords.longitude.toFixed(3);
      let forecast, air;
      const forecastUrl=new URL('https://api.open-meteo.com/v1/forecast');
      forecastUrl.search=new URLSearchParams({latitude:coords.latitude,longitude:coords.longitude,
        current:'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m',
        daily:'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset,uv_index_max',
        timezone:'auto',forecast_days:'3'}).toString();
      const airUrl=new URL('https://air-quality-api.open-meteo.com/v1/air-quality');
      airUrl.search=new URLSearchParams({latitude:coords.latitude,longitude:coords.longitude,
        current:'european_aqi,pm2_5,pm10',timezone:'auto'}).toString();
      const [weatherResponse,airResponse]=await Promise.all([
        fetchWithRetry(forecastUrl),fetchWithRetry(airUrl)
      ]);
      if(!weatherResponse.ok)throw new Error('Weather provider is unavailable.');
      forecast=await weatherResponse.json();
      if(!weatherService.validateWeatherPayload(forecast))throw new Error('Forecast data is incomplete.');
      DataFreshness.write(key,{forecast,placeName:coords.name});
      if(airResponse.ok){
        const airPayload=await airResponse.json();
        const current=airPayload?.current;
        if(current&&Number.isFinite(current.european_aqi)&&Number.isFinite(current.pm2_5)&&Number.isFinite(current.pm10)){
          air=current; DataFreshness.write(key+':air',{current:air});
        }
      }
      if(!air)air=DataFreshness.read(key+':air')?.data?.current||null;
      const current=forecast.current, daily=forecast.daily;
      const aqi=air?Math.round(air.european_aqi):null;
      const airLabel=aqi===null?'Unavailable':aqi<=20?'Good':aqi<=40?'Fair':aqi<=60?'Moderate':aqi<=80?'Poor':aqi<=100?'Very poor':'Extremely poor';
      output.innerHTML='<div class="trip-weather-result">'+
        metric('Current temperature',Math.round(current.temperature_2m)+'°C')+
        metric('Conditions',weatherDescription(current.weather_code))+
        metric('Today high / low',Math.round(daily.temperature_2m_max[0])+'° / '+Math.round(daily.temperature_2m_min[0])+'°')+
        metric('Rain probability',daily.precipitation_probability_max[0]+'%')+
        metric('Wind',Math.round(current.wind_speed_10m)+' km/h')+
        metric('Air quality · AQI',aqi===null?'Unavailable':aqi+' · '+airLabel)+
        metric('PM2.5 / PM10',air?air.pm2_5.toFixed(1)+' / '+air.pm10.toFixed(1)+' µg/m³':'Unavailable')+
        '</div><div class="trip-weather-actions"><a class="btn btn-secondary btn-sm" target="_blank" rel="noopener" href="'+directionsLinkFor(query)+'">Open directions</a><button class="btn btn-ghost btn-sm" id="tripWeatherMap">Show on trip map</button></div>';
      status.textContent='Updated for '+(coords.name||query)+'. Coordinates saved to this destination and available to the trip map.';
      document.getElementById('tripWeatherMap').addEventListener('click',()=>{App.currentSection='map';document.querySelectorAll('.nav-item').forEach(item=>item.classList.toggle('active',item.dataset.section==='map'));App.renderSection();});
    }catch(error){
      const fallbackQuery=[destination.city,destination.country].filter(Boolean).join(', ')||destination.name;
      const fallbackKey=destination.lat&&destination.lng?'trip-weather:'+destination.lat.toFixed(3)+':'+destination.lng.toFixed(3):null;
      const cached=fallbackKey?DataFreshness.read(fallbackKey):null;
      if(cached?.data?.forecast){
        const current=cached.data.forecast.current;
        output.innerHTML='<div class="trip-weather-result">'+metric('Saved temperature',Math.round(current.temperature_2m)+'°C')+metric('Conditions',weatherDescription(current.weather_code))+'</div>';
        status.textContent='Live request failed. Showing the last saved forecast.';
      }else{
        status.textContent=error.message||'Could not load destination weather.';
      }
    }finally{button.disabled=false;button.textContent='Get weather';}
  }
  button.addEventListener('click',load);
};
