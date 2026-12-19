/* ===================== STORAGE / STATE ===================== */

const STORAGE_KEY = 'travelPlanner.v1';
const THEME_KEY = 'travelPlanner.theme';

const Store = {
  data: { trips: [], activeTripId: null },

  load(){
    const emptyState = { trips: [], activeTripId: null };
    this.loadError = false;
    try{
      const raw = localStorage.getItem(STORAGE_KEY);
      if(!raw){
        this.data = emptyState;
        return;
      }
      const parsed = JSON.parse(raw);
      if(!parsed || typeof parsed !== 'object' || Array.isArray(parsed) || !Array.isArray(parsed.trips)){
        throw new Error('Stored trip data has an invalid structure.');
      }
      const validTrips = parsed.trips.every(trip =>
        trip && typeof trip === 'object' && !Array.isArray(trip) &&
        typeof trip.id === 'string' && trip.id.trim().length > 0
      );
      if(!validTrips) throw new Error('Stored trip records are invalid.');
      const activeTripId = parsed.trips.some(trip => trip.id === parsed.activeTripId)
        ? parsed.activeTripId
        : (parsed.trips[0]?.id || null);
      this.data = { ...parsed, trips: parsed.trips, activeTripId };
    }catch(e){
      console.error('Failed to load storage', e);
      this.data = emptyState;
      this.loadError = true;
    }
  },

  save(){
    const indicator = document.getElementById('saveIndicator');
    if(indicator){ indicator.classList.add('saving'); indicator.textContent = 'Saving…'; }
    let saved = false;
    try{
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
      saved = true;
      this.loadError = false;
    }catch(e){
      console.error('Failed to save', e);
      showToast('⚠️ Could not save — storage may be full');
    }
    clearTimeout(this._saveTimer);
    this._saveTimer = setTimeout(() => {
      if(indicator){
        indicator.classList.remove('saving');
        indicator.textContent = saved ? 'All changes saved' : 'Save failed';
      }
    }, 350);
    return saved;
  },

  get trips(){ return this.data.trips; },

  getActiveTrip(){
    return this.data.trips.find(t => t.id === this.data.activeTripId) || null;
  },

  setActiveTrip(id){
    this.data.activeTripId = id;
    this.save();
  },

  createTrip(fields){
    const trip = {
      id: uid(),
      name: fields.name || 'New Trip',
      country: fields.country || '',
      cities: fields.cities || '',
      startDate: fields.startDate || '',
      endDate: fields.endDate || '',
      travelers: fields.travelers || 1,
      currency: fields.currency || 'USD',
      travelerName: fields.travelerName || '',
      notes: fields.notes || '',
      richNotes: '',
      budget: { total: 0, currency: fields.currency || 'USD', expenses: [] },
      itinerary: [],
      destinations: [],
      hotels: [],
      transportation: [],
      packing: { categories: PACKING_DEFAULT_CATEGORIES.map(name => ({ id: uid(), name, items: [] })) },
      documents: { passportNumber:'', visa:'', insuranceNumber:'', emergencyContact:'', embassyContact:'', bookingReferences:'' },
      createdAt: fields.createdAt || Date.now()
    };
    this.data.trips.push(trip);
    this.data.activeTripId = trip.id;
    this.save();
    return trip;
  },

  updateTrip(id, patch){
    const trip = this.data.trips.find(t => t.id === id);
    if(!trip) return;
    Object.assign(trip, patch);
    this.save();
  },

  deleteTrip(id){
    this.data.trips = this.data.trips.filter(t => t.id !== id);
    if(this.data.activeTripId === id){
      this.data.activeTripId = this.data.trips.length ? this.data.trips[0].id : null;
    }
    this.save();
  }
};

const ThemeManager = {
  init(){
    const saved = localStorage.getItem(THEME_KEY);
    if(saved){ document.documentElement.setAttribute('data-theme', saved); }
    this.updateLabel();
  },
  toggle(){
    const current = document.documentElement.getAttribute('data-theme') ||
      (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem(THEME_KEY, next);
    this.updateLabel();
  },
  updateLabel(){
    const current = document.documentElement.getAttribute('data-theme') ||
      (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    const icon = document.getElementById('themeIcon');
    const label = document.getElementById('themeLabel');
    if(icon) icon.textContent = current === 'dark' ? '☀️' : '🌙';
    if(label) label.textContent = current === 'dark' ? 'Light Mode' : 'Dark Mode';
  }
};
