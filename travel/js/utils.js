/* ===================== UTILITIES ===================== */

function uid(){
  return 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 9);
}

function escapeHtml(str){
  if(str === undefined || str === null) return '';
  return String(str)
    .replaceAll('&','&amp;')
    .replaceAll('<','&lt;')
    .replaceAll('>','&gt;')
    .replaceAll('"','&quot;')
    .replaceAll("'",'&#39;');
}

function formatDate(dateStr){
  if(!dateStr) return '—';
  const d = new Date(dateStr + 'T00:00:00');
  if(isNaN(d)) return dateStr;
  return d.toLocaleDateString(undefined, { year:'numeric', month:'short', day:'numeric' });
}

function formatDateShort(dateStr){
  if(!dateStr) return '—';
  const d = new Date(dateStr + 'T00:00:00');
  if(isNaN(d)) return dateStr;
  return d.toLocaleDateString(undefined, { month:'short', day:'numeric' });
}

function daysBetween(start, end){
  if(!start || !end) return 0;
  const a = new Date(start + 'T00:00:00');
  const b = new Date(end + 'T00:00:00');
  const diff = Math.round((b - a) / 86400000);
  return diff >= 0 ? diff + 1 : 0;
}

function currencyFormat(amount, currency){
  const n = Number(amount) || 0;
  try{
    return new Intl.NumberFormat(undefined, { style:'currency', currency: currency || 'USD', maximumFractionDigits: 2 }).format(n);
  }catch(e){
    return (currency || '') + ' ' + n.toFixed(2);
  }
}

function debounce(fn, wait){
  let t;
  return function(...args){
    clearTimeout(t);
    t = setTimeout(() => fn.apply(this, args), wait);
  };
}

let toastTimer;
function showToast(msg){
  const el = document.getElementById('toast');
  if(!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
}

function mapsLinkFor(query){
  return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(query);
}

function directionsLinkFor(query){
  return 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(query);
}

const CURRENCIES = ['USD','EUR','GBP','JPY','CHF','CAD','AUD','CNY','INR','THB','MXN','BRL','ZAR','AED','SEK','NOK'];

const EXPENSE_CATEGORIES = ['Flights','Hotels','Food','Transportation','Shopping','Activities','Emergency Fund','Other'];

const TRANSPORT_TYPES = ['Flight','Train','Bus','Taxi','Rental Car','Ferry','Other'];

const PACKING_DEFAULT_CATEGORIES = ['Clothes','Electronics','Documents','Medicine','Toiletries','Other'];
