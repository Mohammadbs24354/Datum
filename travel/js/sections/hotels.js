/* ===================== HOTELS ===================== */

Sections.hotels = function(container, trip){
  container.innerHTML = `
    <div class="section">
      <div class="section-header">
        <div><h2>🏨 Hotels</h2><p class="subtitle">Where you're staying, and all the booking details.</p></div>
      </div>
      <div id="hotelList"></div>
    </div>
  `;

  mountDynamicList({
    container: document.getElementById('hotelList'),
    getItems: () => trip.hotels,
    makeNew: () => ({ id: uid(), name:'', address:'', city:'', checkIn:'', checkOut:'', price:'', bookingNumber:'', website:'', phone:'', notes:'' }),
    titleFn: (item) => item.name || 'Untitled Hotel',
    emptyIcon:'🏨', emptyTitle:'No hotels added yet', emptyText:'Add the hotels you have booked or are considering.', addLabel:'Add Hotel',
    fields: [
      { key:'name', label:'Hotel Name', span:2, placeholder:'Hotel Lutetia' },
      { key:'city', label:'City', placeholder:'Paris' },
      { key:'address', label:'Address', span:2, placeholder:'45 Bd Raspail' },
      { key:'price', label:'Price', type:'number', step:'0.01' },
      { key:'checkIn', label:'Check-in Date', type:'date' },
      { key:'checkOut', label:'Check-out Date', type:'date' },
      { key:'bookingNumber', label:'Booking Number', placeholder:'e.g. BR-84321' },
      { key:'website', label:'Website', type:'url', placeholder:'https://...' },
      { key:'phone', label:'Phone Number', type:'tel', placeholder:'+33 1 49 54 46 46' },
      { key:'notes', label:'Notes', type:'textarea', span:3, placeholder:'Room type, breakfast included, etc.' }
    ],
    onChange: (items) => { trip.hotels = items; Store.save(); }
  });
};
