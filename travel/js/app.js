/* ===================== APP SHELL / ROUTER ===================== */

const Sections = {}; // populated by js/sections/*.js -> Sections.key = function(container, trip)

const SECTION_TITLES = {
  overview: 'Overview',
  budget: 'Budget Planner',
  weather: 'Destination Weather',
  itinerary: 'Daily Itinerary',
  destinations: 'Destinations',
  hotels: 'Hotels',
  transportation: 'Transportation',
  packing: 'Packing Checklist',
  documents: 'Important Documents',
  map: 'Interactive Map',
  notes: 'Notes',
  export: 'Export PDF'
};

const App = {
  currentSection: 'overview',

  init(){
    Store.load();
    ThemeManager.init();
    this.bindShell();
    this.refreshTripSelect();

    if(!Store.getActiveTrip() && Store.trips.length){
      Store.setActiveTrip(Store.trips[0].id);
    }
    this.renderSection();
  },

  bindShell(){
    document.querySelectorAll('.nav-item').forEach(btn => {
      btn.addEventListener('click', () => {
        this.currentSection = btn.dataset.section;
        document.querySelectorAll('.nav-item').forEach(b => b.classList.toggle('active', b === btn));
        this.renderSection();
        this.closeSidebar();
      });
    });

    document.getElementById('themeToggle').addEventListener('click', () => ThemeManager.toggle());

    document.getElementById('tripSelect').addEventListener('change', (e) => {
      Store.setActiveTrip(e.target.value);
      this.updateTopbarTrip();
      this.renderSection();
    });

    document.getElementById('newTripBtn').addEventListener('click', () => this.openTripModal());

    document.getElementById('menuBtn').addEventListener('click', () => this.toggleSidebar());
    document.getElementById('sidebarClose').addEventListener('click', () => this.closeSidebar());
    document.getElementById('sidebarOverlay').addEventListener('click', () => this.closeSidebar());
    document.addEventListener('keydown', (e) => {
      if(e.key === 'Escape' && document.getElementById('sidebar').classList.contains('open')){
        this.closeSidebar();
      }
    });
  },

  toggleSidebar(){
    const isOpen = document.getElementById('sidebar').classList.contains('open');
    if(isOpen){ this.closeSidebar(); } else { this.openSidebar(); }
  },
  openSidebar(){
    document.getElementById('sidebar').classList.add('open');
    document.getElementById('sidebarOverlay').classList.add('show');
    document.getElementById('menuBtn').setAttribute('aria-expanded', 'true');
    document.getElementById('sidebarClose').focus();
  },
  closeSidebar(){
    const sidebar = document.getElementById('sidebar');
    const wasOpen = sidebar.classList.contains('open');
    sidebar.classList.remove('open');
    document.getElementById('sidebarOverlay').classList.remove('show');
    document.getElementById('menuBtn').setAttribute('aria-expanded', 'false');
    if(wasOpen){ document.getElementById('menuBtn').focus(); }
  },

  refreshTripSelect(){
    const sel = document.getElementById('tripSelect');
    const trips = Store.trips;
    sel.innerHTML = trips.map(t => `<option value="${t.id}">${escapeHtml(t.name)}</option>`).join('');
    if(Store.data.activeTripId){ sel.value = Store.data.activeTripId; }
    this.updateTopbarTrip();
  },

  updateTopbarTrip(){
    const trip = Store.getActiveTrip();
    document.getElementById('topbarTrip').textContent = trip ? `${trip.name}${trip.country ? ' · ' + trip.country : ''}` : '';
  },

  renderSection(){
    document.getElementById('topbarTitle').textContent = SECTION_TITLES[this.currentSection] || '';
    this.updateTopbarTrip();
    const content = document.getElementById('content');
    const trip = Store.getActiveTrip();

    if(!trip){
      const tpl = document.getElementById('tpl-empty-trips');
      content.innerHTML = '';
      content.appendChild(tpl.content.cloneNode(true));
      document.getElementById('emptyNewTripBtn').addEventListener('click', () => this.openTripModal());
      return;
    }

    scheduleTripWeatherSync(trip, 1200);
    const renderFn = Sections[this.currentSection];
    content.innerHTML = '';
    if(renderFn){
      renderFn(content, trip);
    }else{
      content.innerHTML = '<div class="section"><div class="card"><h2>Section unavailable</h2><p>This section could not be loaded. Please refresh the app.</p></div></div>';
      console.error('Missing travel planner section renderer:', this.currentSection);
    }
  },

  openTripModal(existingTrip){
    const isEdit = !!existingTrip;
    const t = existingTrip || {};
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.innerHTML = `
      <div class="modal" style="max-width:640px">
        <h3>${isEdit ? 'Edit Trip' : 'Create a New Trip'}</h3>
        <div class="form-grid">
          <div class="field span-2">
            <label class="field-label">Trip Name</label>
            <input class="input" id="m-name" value="${escapeHtml(t.name||'')}" placeholder="Summer in Japan">
          </div>
          <div class="field">
            <label class="field-label">Currency</label>
            <select class="select" id="m-currency">${CURRENCIES.map(c=>`<option value="${c}" ${t.currency===c?'selected':''}>${c}</option>`).join('')}</select>
          </div>
          <div class="field span-2">
            <label class="field-label">Destination Country</label>
            <input class="input" id="m-country" value="${escapeHtml(t.country||'')}" placeholder="Japan">
          </div>
          <div class="field">
            <label class="field-label">Travelers</label>
            <input class="input" type="number" min="1" id="m-travelers" value="${t.travelers||1}">
          </div>
          <div class="field span-3">
            <label class="field-label">Cities</label>
            <input class="input" id="m-cities" value="${escapeHtml(t.cities||'')}" placeholder="Tokyo, Kyoto, Osaka">
          </div>
          <div class="field">
            <label class="field-label">Start Date</label>
            <input class="input" type="date" id="m-start" value="${t.startDate||''}">
          </div>
          <div class="field">
            <label class="field-label">End Date</label>
            <input class="input" type="date" id="m-end" value="${t.endDate||''}">
          </div>
          <div class="field">
            <label class="field-label">Traveler Name</label>
            <input class="input" id="m-travelername" value="${escapeHtml(t.travelerName||'')}" placeholder="For PDF cover">
          </div>
          <div class="field span-3">
            <label class="field-label">Notes</label>
            <textarea class="input" id="m-notes" rows="3">${escapeHtml(t.notes||'')}</textarea>
          </div>
        </div>
        <div class="modal-actions">
          <button class="btn btn-ghost" id="m-cancel">Cancel</button>
          <button class="btn btn-primary" id="m-save">${isEdit ? 'Save Changes' : 'Create Trip'}</button>
        </div>
      </div>
    `;
    document.body.appendChild(backdrop);

    backdrop.addEventListener('click', (e) => { if(e.target === backdrop) backdrop.remove(); });
    backdrop.querySelector('#m-cancel').addEventListener('click', () => backdrop.remove());
    backdrop.querySelector('#m-save').addEventListener('click', () => {
      const nameVal = backdrop.querySelector('#m-name').value.trim();
      if(!nameVal){
        backdrop.querySelector('#m-name').classList.add('error');
        showToast('Trip name is required');
        return;
      }
      const fields = {
        name: nameVal,
        country: backdrop.querySelector('#m-country').value.trim(),
        cities: backdrop.querySelector('#m-cities').value.trim(),
        startDate: backdrop.querySelector('#m-start').value,
        endDate: backdrop.querySelector('#m-end').value,
        travelers: Number(backdrop.querySelector('#m-travelers').value) || 1,
        currency: backdrop.querySelector('#m-currency').value,
        travelerName: backdrop.querySelector('#m-travelername').value.trim(),
        notes: backdrop.querySelector('#m-notes').value
      };
      if(isEdit){
        Store.updateTrip(existingTrip.id, fields);
        showToast('Trip updated');
      }else{
        Store.createTrip(fields);
        showToast('Trip created 🎉');
      }
      backdrop.remove();
      this.refreshTripSelect();
      this.renderSection();
    });
  }
};

document.addEventListener('DOMContentLoaded', () => App.init());
