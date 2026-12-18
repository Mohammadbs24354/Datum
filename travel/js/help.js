/* ===================== HELP BUBBLE (in-app quick guide) ===================== */

const HELP_TOPICS = [
  { key:'overview', icon:'🏠', title:'Overview', text:'Your dashboard for the active trip: duration, travelers, budget spent vs. total, and counts of destinations/hotels/transport. Use "+ New Trip", "✎ Edit Trip" or "🗑 Delete Trip" here, and switch trips by clicking a card under "All Trips".' },
  { key:'budget', icon:'💰', title:'Budget', text:'Set a total budget and currency, then click "+ Add Expense" to log spending by category. A progress bar and category breakdown update live; "Remaining" turns red if you go over budget.' },
  { key:'itinerary', icon:'🗓️', title:'Itinerary', text:'Click "+ Add Day", then "+ Add Activity" inside a day to plan time, destination, transport and cost. Drag the ⠿ handle to reorder days or activities, ⧉ to duplicate, 🗑 to delete.' },
  { key:'destinations', icon:'📍', title:'Destinations', text:'Add every place you plan to visit: name, city, country, visit date/times, address, and an optional Google Maps link. These also appear on the Map and in the PDF export.' },
  { key:'hotels', icon:'🏨', title:'Hotels', text:'Track where you\'re staying: name, address, check-in/out dates, price, booking number, phone and website. Nights are calculated automatically in the PDF export.' },
  { key:'transportation', icon:'🚕', title:'Transportation', text:'Log flights, trains, buses, taxis, rental cars or ferries with company, date/time, route, confirmation number and price.' },
  { key:'packing', icon:'🎒', title:'Packing List', text:'Default categories (Clothes, Electronics, Documents, Medicine, Toiletries, Other) are pre-filled. Type an item and press Enter to add it, then check items off as you pack. Add your own categories with "+ Add Category".' },
  { key:'documents', icon:'🛂', title:'Documents', text:'A single form per trip for passport number, visa, insurance, emergency and embassy contacts, and booking references. Everything here stays only in your browser.' },
  { key:'map', icon:'🗺️', title:'Map', text:'Shows all destinations and hotels as pins. Click "📡 Locate All" to auto-geocode any entries that don\'t have coordinates yet (needs an internet connection). Each pin links to Google Maps directions.' },
  { key:'notes', icon:'📝', title:'Notes', text:'A free-text scratchpad for anything else — restaurant tips, phrases, local customs, reminders. Word count updates as you type.' },
  { key:'export', icon:'📄', title:'Export PDF', text:'Click "⬇ Download PDF" to generate a full, print-ready itinerary: cover page, table of contents, daily plan, hotels, budget, destinations, transport, packing checklist and notes.' }
];

const HelpBubble = {
  init(){
    this.fab = document.getElementById('helpFabBtn');
    this.bubble = document.getElementById('helpBubble');
    this.body = document.getElementById('helpBubbleBody');
    if(!this.fab || !this.bubble) return;

    this.fab.addEventListener('click', () => this.toggle());
    document.getElementById('helpBubbleClose').addEventListener('click', () => this.close());
    document.addEventListener('keydown', (e) => {
      if(e.key === 'Escape' && this.isOpen()) this.close();
    });
    document.addEventListener('click', (e) => {
      if(!this.isOpen()) return;
      if(this.bubble.contains(e.target) || this.fab.contains(e.target)) return;
      this.close();
    });
  },

  isOpen(){ return this.bubble.classList.contains('show'); },

  toggle(){ this.isOpen() ? this.close() : this.open(); },

  open(){
    this.render();
    this.bubble.classList.add('show');
    this.bubble.setAttribute('aria-hidden', 'false');
    this.fab.setAttribute('aria-expanded', 'true');
    this.fab.classList.add('active');
  },

  close(){
    this.bubble.classList.remove('show');
    this.bubble.setAttribute('aria-hidden', 'true');
    this.fab.setAttribute('aria-expanded', 'false');
    this.fab.classList.remove('active');
  },

  render(){
    const current = (typeof App !== 'undefined') ? App.currentSection : null;
    const currentTopic = HELP_TOPICS.find(t => t.key === current);

    const currentHtml = currentTopic ? `
      <div class="help-bubble-current">
        <strong>${currentTopic.icon} You're on: ${currentTopic.title}</strong>
        <p style="margin-top:6px">${currentTopic.text}</p>
      </div>
    ` : '';

    this.body.innerHTML = `
      ${currentHtml}
      <h4>All sections</h4>
      ${HELP_TOPICS.map(t => `
        <details class="help-item" ${t.key === current ? '' : ''}>
          <summary>${t.icon} ${t.title}</summary>
          <p>${t.text}</p>
        </details>
      `).join('')}
      <h4>Good to know</h4>
      <ul>
        <li>Every change saves automatically — no save button needed.</li>
        <li>Drag the ⠿ handle to reorder list items; use ⧉ to duplicate and 🗑 to delete.</li>
        <li>All data stays in this browser only (localStorage) — nothing is uploaded anywhere.</li>
      </ul>
    `;
  }
};

document.addEventListener('DOMContentLoaded', () => HelpBubble.init());
