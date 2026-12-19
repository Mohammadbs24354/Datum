/* ===================== NOTES ===================== */

Sections.notes = function(container, trip){
  container.innerHTML = `
    <div class="section">
      <div class="section-header">
        <div><h2>📝 Notes</h2><p class="subtitle">Anything else worth remembering about this trip.</p></div>
      </div>
      <div class="card" id="automaticWeatherNotes" style="margin-bottom:16px">
        <h3 style="font-size:15px;margin-bottom:8px">🌦️ Automatic weather notes</h3>
        <p class="text-faint" style="font-size:13px;margin-bottom:10px">Forecast notes are generated from each itinerary date and place. They update automatically when you change the plan and are included in PDF exports.</p>
        <div id="weatherNotesList"></div>
      </div>
      <div class="card">
        <textarea class="input" id="richNotes" rows="18" placeholder="Restaurant recommendations, phrases to learn, local customs, packing reminders, gift ideas... anything goes.">${escapeHtml(trip.richNotes)}</textarea>
      </div>
      <p class="text-faint" id="wordCount"></p>
    </div>
  `;

  const weatherList = document.getElementById('weatherNotesList');
  const weatherItems = [
    ...(trip.itinerary || []).flatMap(day => (day.activities || []).filter(a => a.weatherNote).map(a => ({date:day.date, place:a.destination || a.address || 'Planned stop', note:a.weatherNote}))),
    ...(trip.destinations || []).filter(d => d.weatherNote).map(d => ({date:d.visitDate, place:d.name || d.city || 'Destination', note:d.weatherNote}))
  ].sort((a,b) => (a.date || '').localeCompare(b.date || ''));
  weatherList.innerHTML = weatherItems.length ? weatherItems.map(item =>
    '<div class="weather-note-row"><strong>' + escapeHtml(item.date ? formatDate(item.date) : '') + ' · ' + escapeHtml(item.place) + '</strong><p>' + escapeHtml(item.note) + '</p></div>'
  ).join('') : '<p class="text-faint" style="font-size:13px">Add a date and a place to an itinerary activity or destination to generate weather notes automatically.</p>';

  const ta = document.getElementById('richNotes');
  function updateCount(){
    const words = ta.value.trim().split(/\s+/).filter(Boolean).length;
    document.getElementById('wordCount').textContent = `${words} words`;
  }
  updateCount();
  ta.addEventListener('input', debounce(() => {
    trip.richNotes = ta.value;
    Store.save();
    updateCount();
  }, 250));
};
