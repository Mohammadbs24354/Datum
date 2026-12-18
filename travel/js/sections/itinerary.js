/* ===================== DAILY ITINERARY ===================== */

const TRANSPORT_ICONS = { 'Flight':'✈️','Train':'🚄','Bus':'🚌','Taxi':'🚕','Rental Car':'🚗','Ferry':'⛴️','Other':'➡️','':'📍' };
const TRANSPORT_DOT_COLORS = { 'Flight':'#E95420','Train':'#77216F','Bus':'#efb73e','Taxi':'#C7162B','Rental Car':'#77216F','Ferry':'#0E8420','Other':'#8f8b86','':'#0E8420' };

function activityFieldsHtml(act){
  return `
    <div class="form-grid">
      <div class="field">
        <label class="field-label">Time</label>
        <input class="input" type="time" data-key="time" value="${escapeHtml(act.time)}">
      </div>
      <div class="field span-2">
        <label class="field-label">Destination</label>
        <input class="input" data-key="destination" value="${escapeHtml(act.destination)}" placeholder="e.g. Senso-ji Temple">
      </div>
      <div class="field span-2">
        <label class="field-label">Address</label>
        <input class="input" data-key="address" value="${escapeHtml(act.address)}" placeholder="Street, City">
      </div>
      <div class="field">
        <label class="field-label">Transportation</label>
        <select class="select" data-key="transport">
          ${TRANSPORT_TYPES.map(t=>`<option value="${t}" ${act.transport===t?'selected':''}>${t}</option>`).join('')}
          <option value="" ${!act.transport?'selected':''}>None / Walking</option>
        </select>
      </div>
      <div class="field span-3">
        <label class="field-label">Description</label>
        <textarea class="input" rows="2" data-key="description" placeholder="What are you doing here?">${escapeHtml(act.description)}</textarea>
      </div>
      <div class="field">
        <label class="field-label">Estimated Cost</label>
        <input class="input" type="number" step="0.01" data-key="cost" value="${act.cost||''}">
      </div>
      <div class="field span-2">
        <label class="field-label">Notes</label>
        <input class="input" data-key="notes" value="${escapeHtml(act.notes)}" placeholder="Optional notes">
      </div>
    </div>
  `;
}

Sections.itinerary = function(container, trip){
  container.innerHTML = `
    <div class="section">
      <div class="section-header">
        <div><h2>🗓️ Daily Itinerary</h2><p class="subtitle">Plan every day, hour by hour.</p></div>
        <div class="section-actions"><button class="btn btn-primary" id="addDayBtn">+ Add Day</button></div>
      </div>
      <p class="text-faint" style="font-size:13px;margin-top:-8px">Tip: click any field below (time, destination, address, cost...) to type directly into it — every keystroke saves automatically.</p>
      <div id="daysWrap"></div>
    </div>
  `;

  document.getElementById('addDayBtn').addEventListener('click', () => {
    trip.itinerary.push({ id: uid(), dayLabel: `Day ${trip.itinerary.length+1}`, date:'', activities: [] });
    Store.save();
    renderDays();
  });

  function renderDays(){
    const wrap = document.getElementById('daysWrap');
    if(!trip.itinerary.length){
      wrap.innerHTML = `<div class="dyn-empty"><div class="emoji">🗓️</div><strong>No days planned yet</strong><p>Add your first day to start building the itinerary.</p><button class="btn btn-primary btn-sm" id="addDayBtn2">+ Add Day</button></div>`;
      document.getElementById('addDayBtn2').addEventListener('click', () => {
        trip.itinerary.push({ id: uid(), dayLabel:'Day 1', date:'', activities: [] });
        Store.save();
        renderDays();
      });
      return;
    }

    wrap.innerHTML = `<div class="dyn-list" id="dayList">${trip.itinerary.map((day, di) => {
      const count = day.activities.length;
      const totalCost = day.activities.reduce((s,a) => s + (Number(a.cost)||0), 0);
      return `
      <div class="day-block dyn-item" data-day-id="${day.id}">
        <div class="day-header">
          <span class="drag-handle" title="Drag to reorder day">⠿</span>
          <span class="day-badge">${escapeHtml(day.dayLabel || 'Day ' + (di+1))}</span>
          <div class="field" style="gap:2px">
            <label class="field-label" style="font-size:10px">Date</label>
            <input class="input" type="date" data-day-date value="${day.date||''}" style="max-width:170px">
          </div>
          <div class="day-stats">
            <span class="chip">📌 ${count} ${count === 1 ? 'activity' : 'activities'}</span>
            ${totalCost ? `<span class="chip">💰 ${currencyFormat(totalCost, trip.currency)}</span>` : ''}
          </div>
          <div class="day-tools">
            <button class="icon-btn" data-dup-day title="Duplicate day">⧉</button>
            <button class="icon-btn" data-del-day title="Delete day">🗑</button>
          </div>
        </div>
        <div class="timeline" data-activities></div>
        <button class="btn btn-secondary btn-sm" data-add-act style="margin:12px 16px 16px">+ Add Activity</button>
      </div>
    `;}).join('')}</div>`;

    trip.itinerary.forEach((day, di) => {
      const dayEl = wrap.querySelector(`[data-day-id="${day.id}"]`);

      dayEl.querySelector('[data-day-date]').addEventListener('input', (e) => {
        day.date = e.target.value;
        Store.save();
        scheduleTripWeatherSync(trip);
      });
      dayEl.querySelector('[data-del-day]').addEventListener('click', () => {
        if(confirm(`Delete "${day.dayLabel}" and all its activities?`)){
          trip.itinerary = trip.itinerary.filter(d => d.id !== day.id);
          Store.save();
          renderDays();
        }
      });
      dayEl.querySelector('[data-dup-day]').addEventListener('click', () => {
        const clone = { ...day, id: uid(), activities: day.activities.map(a => ({...a, id: uid()})) };
        const idx = trip.itinerary.findIndex(d => d.id === day.id);
        trip.itinerary.splice(idx+1, 0, clone);
        Store.save();
        renderDays();
        showToast('Day duplicated');
      });
      dayEl.querySelector('[data-add-act]').addEventListener('click', () => {
        day.activities.push({ id: uid(), time:'', destination:'', address:'', description:'', transport:'', cost:'', notes:'', weatherNote:'' });
        Store.save();
        renderActivities(day, dayEl);
        refreshDayStats(day, dayEl);
      });

      renderActivities(day, dayEl);
    });

    const dayList = document.getElementById('dayList');
    if(window.Sortable){
      Sortable.create(dayList, {
        handle: '.drag-handle',
        draggable: '.day-block',
        animation: 180,
        ghostClass: 'sortable-ghost',
        filter: 'input, select, textarea, button, .timeline',
        preventOnFilter: false,
        onEnd: () => {
          const order = [...dayList.querySelectorAll('[data-day-id]')].map(el => el.dataset.dayId);
          trip.itinerary = order.map(id => trip.itinerary.find(d => d.id === id));
          Store.save();
          renderDays();
        }
      });
    }
  }

  function refreshDayStats(day, dayEl){
    const count = day.activities.length;
    const totalCost = day.activities.reduce((s,a) => s + (Number(a.cost)||0), 0);
    const statsEl = dayEl.querySelector('.day-stats');
    if(!statsEl) return;
    statsEl.innerHTML = `
      <span class="chip">📌 ${count} ${count === 1 ? 'activity' : 'activities'}</span>
      ${totalCost ? `<span class="chip">💰 ${currencyFormat(totalCost, trip.currency)}</span>` : ''}
    `;
  }

  function renderActivities(day, dayEl){
    const listEl = dayEl.querySelector('[data-activities]');
    if(!day.activities.length){
      listEl.innerHTML = `<div class="timeline-empty">✨ No activities yet — click "+ Add Activity" below to plan your first stop.</div>`;
      listEl.style.padding = '4px 0 0';
      return;
    }
    listEl.style.padding = '';
    listEl.innerHTML = day.activities.map(act => `
      <div class="tl-item" data-act-id="${act.id}">
        <div class="tl-dot" style="border-color:${TRANSPORT_DOT_COLORS[act.transport]||'#767ca0'}">${TRANSPORT_ICONS[act.transport]||'📍'}</div>
        <div class="tl-card card-hover">
          <div class="tl-head">
            <span class="act-handle" title="Drag to reorder">⠿</span>
            <span class="tl-time">${act.time || '--:--'}</span>
            <span class="tl-dest">${escapeHtml(act.destination) || 'Untitled activity'}</span>
            <button class="icon-btn btn-dup-act" title="Duplicate">⧉</button>
            <button class="icon-btn btn-del-act" title="Delete">🗑</button>
          </div>
          <div class="tl-body">${activityFieldsHtml(act)}</div>
        <div class="activity-weather-note" data-weather-note-for="${act.id}" ${act.weatherNote ? "" : "hidden"}>${escapeHtml(act.weatherNote || "")}</div>
        </div>
      </div>
    `).join('');

    listEl.querySelectorAll('.tl-item').forEach(el => {
      const actId = el.dataset.actId;
      const act = day.activities.find(a => a.id === actId);

      el.querySelector('.btn-del-act').addEventListener('click', () => {
        day.activities = day.activities.filter(a => a.id !== actId);
        Store.save();
        renderActivities(day, dayEl);
        refreshDayStats(day, dayEl);
      });
      el.querySelector('.btn-dup-act').addEventListener('click', () => {
        const idx = day.activities.findIndex(a => a.id === actId);
        const clone = { ...act, id: uid() };
        day.activities.splice(idx+1, 0, clone);
        Store.save();
        renderActivities(day, dayEl);
        refreshDayStats(day, dayEl);
      });
      el.querySelectorAll('[data-key]').forEach(input => {
        input.addEventListener('input', debounce(() => {
          act[input.dataset.key] = input.value;
          Store.save();
          const timeEl = el.querySelector('.tl-time');
          const destEl = el.querySelector('.tl-dest');
          if(input.dataset.key === 'time') timeEl.textContent = act.time || '--:--';
          if(input.dataset.key === 'destination') destEl.textContent = act.destination || 'Untitled activity';
          if(input.dataset.key === 'transport'){
            const dot = el.querySelector('.tl-dot');
            dot.textContent = TRANSPORT_ICONS[act.transport]||'📍';
            dot.style.borderColor = TRANSPORT_DOT_COLORS[act.transport]||'#767ca0';
          }
          if(input.dataset.key === 'cost' || input.dataset.key === 'time'){
            refreshDayStats(day, dayEl);
          }
          if(['destination','address'].includes(input.dataset.key)) scheduleTripWeatherSync(trip);
        }, 250));
      });
    });

    if(window.Sortable){
      Sortable.create(listEl, {
        handle: '.act-handle',
        draggable: '.tl-item',
        animation: 180,
        ghostClass: 'sortable-ghost',
        filter: 'input, select, textarea, button',
        preventOnFilter: false,
        onEnd: () => {
          const order = [...listEl.querySelectorAll('[data-act-id]')].map(el => el.dataset.actId);
          day.activities = order.map(id => day.activities.find(a => a.id === id));
          Store.save();
        }
      });
    }
  }

  renderDays();
  scheduleTripWeatherSync(trip);
};
