/* ===================== DESTINATIONS ===================== */

Sections.destinations = function(container, trip){
  container.innerHTML = `
    <div class="section">
      <div class="section-header">
        <div><h2>📍 Destinations</h2><p class="subtitle">Every place you plan to visit on this trip.</p></div>
      </div>
      <div id="destList"></div>
    </div>
  `;

  mountDynamicList({
    container: document.getElementById('destList'),
    getItems: () => trip.destinations,
    makeNew: () => ({ id: uid(), name:'', city:'', country:'', visitDate:'', arrivalTime:'', departureTime:'', address:'', mapsLink:'', notes:'' }),
    titleFn: (item) => item.name || 'Untitled Destination',
    emptyIcon:'📍', emptyTitle:'No destinations yet', emptyText:'Add the places you plan to visit.', addLabel:'Add Destination',
    fields: [
      { key:'name', label:'Name', span:2, placeholder:'Eiffel Tower' },
      { key:'city', label:'City', placeholder:'Paris' },
      { key:'country', label:'Country', placeholder:'France' },
      { key:'visitDate', label:'Visit Date', type:'date' },
      { key:'arrivalTime', label:'Arrival Time', type:'time' },
      { key:'departureTime', label:'Departure Time', type:'time' },
      { key:'address', label:'Address', span:2, placeholder:'Champ de Mars, 5 Av. Anatole France' },
      { key:'mapsLink', label:'Google Maps Link', type:'url', placeholder:'https://maps.google.com/...' },
      { key:'notes', label:'Notes', type:'textarea', span:3, placeholder:'Tickets, tips, opening hours...' }
    ],
    onChange: (items) => { trip.destinations = items; Store.save(); scheduleTripWeatherSync(trip); }
  });
};
