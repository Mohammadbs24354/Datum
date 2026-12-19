/* ===================== OVERVIEW / TRIP MANAGEMENT ===================== */

Sections.overview = function(container, trip){
  const days = daysBetween(trip.startDate, trip.endDate);
  const spent = (trip.budget.expenses || []).reduce((s,e) => s + (Number(e.amount)||0), 0);

  container.innerHTML = `
    <div class="section">
      <div class="section-header">
        <div>
          <h2>👋 ${escapeHtml(trip.name)}</h2>
          <p class="subtitle">${escapeHtml(trip.country || 'No destination set')} ${trip.cities ? '· ' + escapeHtml(trip.cities) : ''}</p>
        </div>
        <div class="section-actions">
          <button class="btn btn-ghost" id="editTripBtn">✎ Edit Trip</button>
          <button class="btn btn-danger" id="deleteTripBtn">🗑 Delete Trip</button>
        </div>
      </div>

      <div class="grid grid-4">
        <div class="card stat-card">
          <div class="stat-icon">🗓️</div>
          <div class="stat-label">Duration</div>
          <div class="stat-value">${days || '—'} ${days ? 'days' : ''}</div>
          <div class="text-faint" style="font-size:12.5px">${formatDateShort(trip.startDate)} – ${formatDateShort(trip.endDate)}</div>
        </div>
        <div class="card stat-card">
          <div class="stat-icon">👥</div>
          <div class="stat-label">Travelers</div>
          <div class="stat-value">${trip.travelers || 1}</div>
        </div>
        <div class="card stat-card">
          <div class="stat-icon">💰</div>
          <div class="stat-label">Budget Spent</div>
          <div class="stat-value">${currencyFormat(spent, trip.currency)}</div>
          <div class="text-faint" style="font-size:12.5px">of ${currencyFormat(trip.budget.total, trip.currency)}</div>
        </div>
        <div class="card stat-card">
          <div class="stat-icon">📍</div>
          <div class="stat-label">Destinations</div>
          <div class="stat-value">${trip.destinations.length}</div>
          <div class="text-faint" style="font-size:12.5px">${trip.hotels.length} hotels · ${trip.transportation.length} transport</div>
        </div>
      </div>

      <div class="card">
        <h3 style="margin-bottom:10px;font-size:15px">Trip Notes</h3>
        <p class="text-faint" style="white-space:pre-wrap">${escapeHtml(trip.notes) || 'No notes added yet. Click "Edit Trip" to add some.'}</p>
      </div>

      <div>
        <div class="section-header" style="margin-bottom:2px">
          <h3 style="font-size:16px">All Trips</h3>
          <button class="btn btn-secondary btn-sm" id="ovNewTripBtn">+ New Trip</button>
        </div>
        <div class="grid grid-3" id="tripCards"></div>
      </div>
    </div>
  `;

  document.getElementById('editTripBtn').addEventListener('click', () => App.openTripModal(trip));
  document.getElementById('deleteTripBtn').addEventListener('click', () => {
    if(confirm(`Delete "${trip.name}" and all its data? This cannot be undone.`)){
      Store.deleteTrip(trip.id);
      App.refreshTripSelect();
      App.renderSection();
      showToast('Trip deleted');
    }
  });
  document.getElementById('ovNewTripBtn').addEventListener('click', () => App.openTripModal());

  const cardsEl = document.getElementById('tripCards');
  cardsEl.innerHTML = Store.trips.map(t => `
    <div class="card card-hover trip-card ${t.id === trip.id ? '' : ''}" data-id="${t.id}" style="${t.id===trip.id ? 'border-color:var(--primary); box-shadow:0 0 0 3px var(--primary-soft);':''}">
      <button class="icon-btn del" data-del="${t.id}" title="Delete">🗑</button>
      <div class="flag">🌍</div>
      <h3>${escapeHtml(t.name)}</h3>
      <div class="meta">${escapeHtml(t.country || 'No country')} · ${formatDateShort(t.startDate)} – ${formatDateShort(t.endDate)}</div>
    </div>
  `).join('');

  cardsEl.querySelectorAll('.trip-card').forEach(card => {
    card.addEventListener('click', (e) => {
      if(e.target.closest('[data-del]')) return;
      Store.setActiveTrip(card.dataset.id);
      App.refreshTripSelect();
      App.renderSection();
    });
  });
  cardsEl.querySelectorAll('[data-del]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = btn.dataset.del;
      const t = Store.trips.find(x=>x.id===id);
      if(confirm(`Delete "${t.name}"?`)){
        Store.deleteTrip(id);
        App.refreshTripSelect();
        App.renderSection();
      }
    });
  });
};
