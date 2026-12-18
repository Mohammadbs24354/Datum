// Application composition root: connect feature controllers and start the dashboard.
class DatumApplication {
  constructor() {
    this.core = coreUtils;
    this.pwa = pwaManager;
    this.preferences = preferencesManager;
    this.weather = weatherService;
    this.financeNews = financeNewsService;
    this.customizer = dashboardCustomizer;
    this.calendar = calendarService;
    this.productivity = productivityManager;
    this.commandCenter = commandCenter;
    this.meetingPlanner = meetingPlanner;
    this.eventCountdown = eventCountdown;
    this.worldBriefing = worldBriefing;
    this.travelPlanner = travelPlanner;
    this.backupManager = backupManager;
    this.cityWatchlist = cityWatchlist;
  }

  bindEvents() {
    const on = (id, event, handler) => document.getElementById(id)?.addEventListener(event, handler);
    on("weather-search-button","click",()=>searchLocation("weather-search-input","weather-status",true));
    on("weather-search-input","keydown",event=>{if(event.key==="Enter")searchLocation("weather-search-input","weather-status",true);});
    on("map-search-button","click",()=>searchLocation("map-search-input","map-status",true));
    on("map-search-input","keydown",event=>{if(event.key==="Enter")searchLocation("map-search-input","map-status",true);});
    on("locate-button","click",()=>{
      const status=document.getElementById("map-status");
      if(!navigator.geolocation){if(status)status.textContent="المتصفح لا يدعم تحديد الموقع.";return;}
      if(status)status.textContent="يرجى السماح بالوصول إلى موقعك…";
      navigator.geolocation.getCurrentPosition(async position=>{
        const {latitude,longitude}=position.coords;const name=await reverseGeocode(latitude,longitude);
        setLocation({name,latitude,longitude});if(status)status.textContent="تم تحديد موقعك الحالي.";
      },()=>{if(status)status.textContent="لم نتمكن من تحديد موقعك. تحقق من الأذونات."},{enableHighAccuracy:true,timeout:10000});
    });
    on("refresh-button","click",refreshAllData);
    on("amount-input","input",convertCurrency);on("from-currency","change",convertCurrency);on("to-currency","change",convertCurrency);
    on("swap-currencies","click",()=>{const from=document.getElementById("from-currency"),to=document.getElementById("to-currency");if(!from||!to)return;const old=from.value;from.value=to.value;to.value=old;convertCurrency();});
    on("news-search-button","click",loadWorldNews);on("news-refresh","click",loadWorldNews);
    on("news-query","keydown",event=>{if(event.key==="Enter")loadWorldNews();});
    on("holiday-load","click",loadHolidays);on("holiday-country","change",loadHolidays);on("holiday-year","change",loadHolidays);
  }
  start() {
    this.bindEvents();this.commandCenter.init();initDashboardPreferences();initPwa();initCustomizer();updateClocks();
    if(document.getElementById("clock-grid"))window.setInterval(updateClocks,1000);
    if(document.getElementById("meeting-planner"))this.meetingPlanner.init();
    if(document.getElementById("event-form"))this.eventCountdown.init();
    if(document.getElementById("world-briefing"))this.worldBriefing.init();
    if(document.getElementById("travel-planner"))this.travelPlanner.init();
    if(document.getElementById("backup-center"))this.backupManager.init();
    if(document.getElementById("date-picker"))initDateTools();
    if(document.getElementById("task-form"))initProductivity();
    if(document.getElementById("favorite-places"))initFavorites();
    if(document.getElementById("map"))initMap();
    if(document.getElementById("weather"))fetchWeather(DEFAULT_LOCATION.latitude,DEFAULT_LOCATION.longitude,DEFAULT_LOCATION.name);
    if(document.getElementById("city-watchlist-form"))this.cityWatchlist.init();
    if(document.getElementById("amount-input"))convertCurrency();
    if(document.getElementById("news-query"))loadWorldNews();
    if(document.getElementById("holiday-country"))loadHolidays();
  }
}

window.datumApp = new DatumApplication();
window.datumApp.start();
