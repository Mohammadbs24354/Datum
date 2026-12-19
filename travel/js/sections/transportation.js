/* ===================== TRANSPORTATION ===================== */

Sections.transportation = function(container, trip){
  container.innerHTML = `
    <div class="section">
      <div class="section-header">
        <div><h2>🚕 Transportation</h2><p class="subtitle">Flights, trains, taxis, and every way you'll get around.</p></div>
      </div>
      <div id="transList"></div>
    </div>
  `;

  mountDynamicList({
    container: document.getElementById('transList'),
    getItems: () => trip.transportation,
    makeNew: () => ({ id: uid(), type:'Flight', company:'', departure:'', arrival:'', date:'', time:'', confirmation:'', price:'', notes:'' }),
    titleFn: (item) => `${item.type||'Transport'}${item.company ? ' · ' + item.company : ''}`,
    emptyIcon:'🚕', emptyTitle:'No transportation booked yet', emptyText:'Add flights, trains, rental cars, and more.', addLabel:'Add Transportation',
    renderBadge: (item) => `<span class="category-badge">${TRANSPORT_ICONS ? (TRANSPORT_ICONS[item.type]||'➡️') : ''} ${escapeHtml(item.type)}</span>`,
    fields: [
      { key:'type', label:'Type', type:'select', options: TRANSPORT_TYPES },
      { key:'company', label:'Company', placeholder:'Japan Airlines' },
      { key:'date', label:'Date', type:'date' },
      { key:'time', label:'Time', type:'time' },
      { key:'departure', label:'Departure', placeholder:'JFK Airport' },
      { key:'arrival', label:'Arrival', placeholder:'Narita Airport' },
      { key:'confirmation', label:'Confirmation Number', placeholder:'ABC123' },
      { key:'price', label:'Price', type:'number', step:'0.01' },
      { key:'notes', label:'Notes', type:'textarea', span:3, placeholder:'Seat number, terminal, etc.' }
    ],
    onChange: (items) => { trip.transportation = items; Store.save(); }
  });
};
