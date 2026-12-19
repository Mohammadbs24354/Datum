/* ===================== IMPORTANT DOCUMENTS ===================== */

Sections.documents = function(container, trip){
  const d = trip.documents;
  container.innerHTML = `
    <div class="section">
      <div class="section-header">
        <div><h2>🛂 Important Documents</h2><p class="subtitle">Keep critical travel information in one safe place.</p></div>
      </div>
      <div class="card">
        <div class="form-grid">
          <div class="field">
            <label class="field-label">Passport Number</label>
            <input class="input" data-key="passportNumber" value="${escapeHtml(d.passportNumber)}">
          </div>
          <div class="field">
            <label class="field-label">Visa</label>
            <input class="input" data-key="visa" value="${escapeHtml(d.visa)}" placeholder="Type / number / expiry">
          </div>
          <div class="field">
            <label class="field-label">Insurance Number</label>
            <input class="input" data-key="insuranceNumber" value="${escapeHtml(d.insuranceNumber)}">
          </div>
          <div class="field span-2">
            <label class="field-label">Emergency Contact</label>
            <input class="input" data-key="emergencyContact" value="${escapeHtml(d.emergencyContact)}" placeholder="Name, relationship, phone number">
          </div>
          <div class="field">
            <label class="field-label">Embassy Contact</label>
            <input class="input" data-key="embassyContact" value="${escapeHtml(d.embassyContact)}" placeholder="Phone / address">
          </div>
          <div class="field span-3">
            <label class="field-label">Booking References</label>
            <textarea class="input" rows="4" data-key="bookingReferences" placeholder="List every confirmation number here...">${escapeHtml(d.bookingReferences)}</textarea>
          </div>
        </div>
      </div>
      <div class="card" style="background:var(--warn-soft); border-color:transparent">
        <strong>🔒 Privacy note:</strong> <span class="text-faint">All information is stored only in your browser's local storage — nothing is sent to a server.</span>
      </div>
    </div>
  `;

  container.querySelectorAll('[data-key]').forEach(el => {
    el.addEventListener('input', debounce(() => {
      d[el.dataset.key] = el.value;
      Store.save();
    }, 250));
  });
};
