/* ===================== AUTOMATIC TRIP WEATHER NOTES ===================== */
const TRIP_WEATHER_FORECAST_DAYS = 16;
const TRIP_WEATHER_CACHE_HOURS = 6;
let tripWeatherSyncTimer = null;
const tripWeatherGeocodeCache = new Map();

function tripWeatherDescriptionEnglish(code){
  const labels = {
    0:"Clear sky",1:"Mainly clear",2:"Partly cloudy",3:"Overcast",
    45:"Fog",48:"Depositing rime fog",51:"Light drizzle",53:"Drizzle",55:"Dense drizzle",
    56:"Freezing drizzle",57:"Dense freezing drizzle",61:"Slight rain",63:"Rain",
    65:"Heavy rain",66:"Freezing rain",67:"Heavy freezing rain",71:"Slight snow",73:"Snow",
    75:"Heavy snow",77:"Snow grains",80:"Light rain showers",81:"Rain showers",82:"Violent rain showers",
    85:"Snow showers",86:"Heavy snow showers",95:"Thunderstorm",96:"Thunderstorm with hail",
    99:"Severe thunderstorm with hail"
  };
  return labels[code] || "Variable conditions";
}

function tripWeatherDescription(code){
  const labels = {
    0:"سماء صافية",1:"غائم جزئياً",2:"غائم جزئياً",3:"غائم",
    45:"ضباب",48:"ضباب كثيف",51:"رذاذ خفيف",53:"رذاذ",55:"رذاذ كثيف",
    56:"رذاذ متجمد",57:"رذاذ متجمد كثيف",61:"مطر خفيف",63:"مطر",
    65:"مطر غزير",66:"مطر متجمد",67:"مطر متجمد غزير",71:"ثلوج خفيفة",
    73:"ثلوج",75:"ثلوج كثيفة",77:"حبيبات ثلجية",80:"زخات مطر خفيفة",
    81:"زخات مطر",82:"زخات مطر غزيرة",85:"زخات ثلجية",86:"زخات ثلجية كثيفة",
    95:"عواصف رعدية",96:"عواصف رعدية مع برد",99:"عواصف رعدية شديدة"
  };
  return labels[code] || "أحوال جوية متغيرة";
}

function tripWeatherDateOffset(dateString){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(dateString || "")) return -1;
  const target = new Date(dateString + "T00:00:00Z");
  const today = new Date();
  const start = Date.UTC(today.getFullYear(),today.getMonth(),today.getDate());
  return Math.round((target.getTime()-start)/86400000);
}

async function tripWeatherGeocode(query){
  const normalized = query.trim().toLowerCase();
  if(tripWeatherGeocodeCache.has(normalized)) return tripWeatherGeocodeCache.get(normalized);
  const coords = await weatherService.geocode(query);
  tripWeatherGeocodeCache.set(normalized,coords);
  return coords;
}

async function tripWeatherForecast(coords){
  const cacheKey = "trip-auto-weather:" + coords.latitude.toFixed(3) + ":" + coords.longitude.toFixed(3);
  const cached = DataFreshness.read(cacheKey);
  if(cached && Date.now()-cached.savedAt < TRIP_WEATHER_CACHE_HOURS*3600000) return cached.data.forecast;
  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.search = new URLSearchParams({
    latitude:coords.latitude, longitude:coords.longitude,
    current:"temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m",
    daily:"weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max,uv_index_max",
    timezone:"auto", forecast_days:String(TRIP_WEATHER_FORECAST_DAYS)
  }).toString();
  const response = await fetchWithRetry(url);
  if(!response.ok) throw new Error("تعذر تحميل توقعات الطقس.");
  const forecast = await response.json();
  if(!forecast.daily || !Array.isArray(forecast.daily.time) ||
     !Array.isArray(forecast.daily.weather_code) ||
     !Array.isArray(forecast.daily.temperature_2m_max) ||
     !Array.isArray(forecast.daily.temperature_2m_min) ||
     !Array.isArray(forecast.daily.precipitation_probability_max)){
    throw new Error("بيانات توقعات الطقس غير مكتملة.");
  }
  DataFreshness.write(cacheKey,{forecast});
  return forecast;
}

function tripWeatherNoteForDate(forecast,date,place){
  const index = forecast.daily.time.indexOf(date);
  if(index < 0) return null;
  const daily = forecast.daily;
  const max = Math.round(daily.temperature_2m_max[index]);
  const min = Math.round(daily.temperature_2m_min[index]);
  const rain = daily.precipitation_probability_max[index];
  const code = daily.weather_code[index];
  const wind = daily.wind_speed_10m_max?.[index];
  return "🌦️ الطقس المتوقع في " + place + ": " + tripWeatherDescription(code) +
    "، الحرارة " + min + "–" + max + "°C، احتمال المطر " +
    (Number.isFinite(rain) ? rain + "%" : "غير متاح") +
    (Number.isFinite(wind) ? "، الرياح حتى " + Math.round(wind) + " كم/س" : "") + ".";
}

function collectTripWeatherTargets(trip){
  const targets = [];
  (trip.itinerary || []).forEach(day => {
    (day.activities || []).forEach(activity => {
      const place = [activity.destination,activity.address,trip.cities,trip.country].filter(Boolean).join(", ");
      if(day.date && (activity.destination || activity.address)){
        targets.push({date:day.date,place,displayPlace:activity.destination || activity.address,record:activity});
      }
    });
  });
  (trip.destinations || []).forEach(destination => {
    const place = [destination.address,destination.city,destination.country || trip.country,destination.name].filter(Boolean).join(", ");
    if(destination.visitDate && (destination.city || destination.address || destination.name)){
      targets.push({date:destination.visitDate,place,displayPlace:destination.name || destination.city,record:destination});
    }
  });
  return targets;
}

async function syncTripWeather(trip){
  if(!trip || trip._weatherSyncRunning) return;
  const targets = collectTripWeatherTargets(trip);
  if(!targets.length) return;
  trip._weatherSyncRunning = true;
  let changed = false;
  try{
    const grouped = new Map();
    for(const target of targets){
      const offset = tripWeatherDateOffset(target.date);
      const syncKey = target.date + "|" + target.place.toLowerCase();
      if(target.record.weatherSyncKey === syncKey && target.record.weatherNote && target.record.weatherForecast &&
       !target.record.weatherNote.includes("لم تصدر") && !target.record.weatherNote.includes("لم تصبح")) continue;
      if(offset < 0 || offset >= TRIP_WEATHER_FORECAST_DAYS){
        delete target.record.weatherForecast;
        target.record.weatherNote = offset >= TRIP_WEATHER_FORECAST_DAYS
          ? "⏳ لم تصدر توقعات الطقس لهذا التاريخ بعد. سيعيد Datum فحصها تلقائياً عند فتح الرحلة أو تعديلها بعد دخول التاريخ ضمن نافذة التوقعات (16 يوماً)."
          : "ℹ️ تاريخ النشاط مضى؛ لا تتوفر توقعات مستقبلية لهذا اليوم.";
        target.record.weatherSyncKey = syncKey;
        changed = true;
        continue;
      }
      if(!grouped.has(target.place)) grouped.set(target.place,[]);
      grouped.get(target.place).push(target);
    }
    for(const [query,items] of grouped){
      try{
        const coords = await tripWeatherGeocode(query);
        const forecast = await tripWeatherForecast(coords);
        for(const target of items){
          const note = tripWeatherNoteForDate(forecast,target.date,target.displayPlace);
          if(note){
            target.record.weatherNote = note;
            target.record.weatherSyncKey = target.date + "|" + target.place.toLowerCase();
            target.record.weatherCoords = {latitude:coords.latitude,longitude:coords.longitude};
            const index = forecast.daily.time.indexOf(target.date);
            target.record.weatherForecast = {
              date:target.date,
              place:target.displayPlace,
              condition:tripWeatherDescriptionEnglish(forecast.daily.weather_code[index]),
              min:Math.round(forecast.daily.temperature_2m_min[index]),
              max:Math.round(forecast.daily.temperature_2m_max[index]),
              rain:forecast.daily.precipitation_probability_max[index],
              wind:forecast.daily.wind_speed_10m_max?.[index] ?? null
            };
            if("visitDate" in target.record){target.record.lat=coords.latitude;target.record.lng=coords.longitude;}
            changed = true;
          }else{
            target.record.weatherNote = "⏳ توقعات هذا التاريخ لم تصبح متاحة بعد؛ ستُحدّث تلقائياً لاحقاً.";
            target.record.weatherSyncKey = target.date + "|" + target.place.toLowerCase();
            target.record.weatherSyncAttemptAt = Date.now();
            changed = true;
          }
        }
      }catch(error){
        for(const target of items){
          delete target.record.weatherForecast;
          target.record.weatherNote = "⚠️ تعذر جلب الطقس حالياً لهذا المكان. سيُعاد المحاولة عند تعديل التاريخ أو الموقع.";
          target.record.weatherSyncKey = "";
        }
        changed = true;
        console.warn("Automatic trip weather failed:",query,error);
      }
    }
  }finally{
    delete trip._weatherSyncRunning;
    if(changed){
      Store.save();
      document.querySelectorAll("[data-weather-note-for]").forEach(node=>{
        const activity = targets.find(target=>target.record.id===node.dataset.weatherNoteFor)?.record;
        if(activity){node.textContent=activity.weatherNote || "";node.hidden=!activity.weatherNote;}
      });
    }
  }
}

function scheduleTripWeatherSync(trip,delay=900){
  if(!trip) return;
  clearTimeout(tripWeatherSyncTimer);
  tripWeatherSyncTimer = setTimeout(()=>syncTripWeather(trip),delay);
}
