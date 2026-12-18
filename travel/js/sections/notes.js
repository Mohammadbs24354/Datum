/* ===================== NOTES ===================== */

Sections.notes = function(container, trip){
  container.innerHTML = `
    <div class="section">
      <div class="section-header">
        <div><h2>📝 Notes</h2><p class="subtitle">Anything else worth remembering about this trip.</p></div>
      </div>
      <div class="card">
        <textarea class="input" id="richNotes" rows="18" placeholder="Restaurant recommendations, phrases to learn, local customs, packing reminders, gift ideas... anything goes.">${escapeHtml(trip.richNotes)}</textarea>
      </div>
      <p class="text-faint" id="wordCount"></p>
    </div>
  `;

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
