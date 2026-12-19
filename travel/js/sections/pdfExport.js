/* ===================== PDF EXPORT ===================== */

/* Booking-confirmation style: white pages, thin letterhead accent, orange used only
   for small tags/highlights — no large color blocks, no loud colors. */
const PDF_PRIMARY = [200, 74, 30];
const PDF_DARK = [33, 33, 31];
const PDF_GRAY = [122, 118, 113];
const PDF_LIGHT_TINT = [250, 249, 247];
const PDF_HEAD_TINT = [239, 236, 232];
const PDF_LINE = [222, 219, 214];
const PAGE_W = 210, PAGE_H = 297, MARGIN = 18;

const PDF_TABLE_DEFAULTS = {
  theme: 'grid',
  styles: { fontSize: 9, cellPadding: 3.2, textColor: PDF_DARK, lineColor: PDF_LINE, lineWidth: 0.15, valign: 'middle' },
  headStyles: { fillColor: PDF_HEAD_TINT, textColor: PDF_DARK, fontStyle: 'bold', fontSize: 9, cellPadding: 3.4, lineColor: PDF_LINE },
  alternateRowStyles: { fillColor: PDF_LIGHT_TINT },
};

function pdfSectionTitle(doc, title){
  doc.setFillColor(255,255,255);
  doc.rect(0, 0, PAGE_W, PAGE_H, 'F');
  doc.setFillColor(...PDF_PRIMARY);
  doc.rect(0, 0, PAGE_W, 3, 'F');

  doc.setTextColor(...PDF_GRAY);
  doc.setFont('helvetica','bold');
  doc.setFontSize(8);
  doc.text('TRAVEL ITINERARY', MARGIN, 16);
  doc.text(String(title).toUpperCase(), PAGE_W - MARGIN, 16, { align:'right' });

  doc.setTextColor(...PDF_DARK);
  doc.setFont('helvetica','bold');
  doc.setFontSize(18);
  doc.text(title, MARGIN, 27);

  doc.setDrawColor(...PDF_LINE);
  doc.setLineWidth(0.3);
  doc.line(MARGIN, 32, PAGE_W - MARGIN, 32);

  return 42;
}

function ensureSpace(doc, y, needed){
  if(y + needed > PAGE_H - 24){
    doc.addPage();
    return 42;
  }
  return y;
}

function pdfCalloutBox(doc, x, y, w, h, color){
  doc.setFillColor(...color);
  doc.setDrawColor(...PDF_LINE);
  doc.setLineWidth(0.25);
  doc.roundedRect(x, y, w, h, 2, 2, 'FD');
}

function pdfTag(doc, text, x, y, opts){
  const align = (opts && opts.align) || 'left';
  doc.setFont('helvetica','bold'); doc.setFontSize(7.5);
  const tw = doc.getTextWidth(text) + 6;
  const tx = align === 'right' ? x - tw : x;
  doc.setFillColor(...PDF_PRIMARY);
  doc.roundedRect(tx, y - 3.6, tw, 5.2, 2.6, 2.6, 'F');
  doc.setTextColor(255,255,255);
  doc.text(text, tx + tw/2, y, { align:'center' });
  doc.setTextColor(...PDF_DARK);
  return tw;
}

function buildTripPdf(trip){
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit:'mm', format:'a4' });
  const spent = (trip.budget.expenses||[]).reduce((s,e)=>s+(Number(e.amount)||0),0);
  const remaining = (Number(trip.budget.total)||0) - spent;
  const days = daysBetween(trip.startDate, trip.endDate);
  const toc = [];

  function startSection(title){
    doc.addPage();
    toc.push({ title, page: doc.internal.getNumberOfPages() });
    return pdfSectionTitle(doc, title);
  }

  /* ---------- COVER PAGE ---------- */
  doc.setFillColor(255,255,255);
  doc.rect(0,0,PAGE_W,PAGE_H,'F');
  doc.setFillColor(...PDF_PRIMARY);
  doc.rect(0, 0, PAGE_W, 5, 'F');

  doc.setTextColor(...PDF_GRAY);
  doc.setFont('helvetica','bold');
  doc.setFontSize(10);
  doc.text('T R A V E L   I T I N E R A R Y', MARGIN, 34);
  doc.setDrawColor(...PDF_PRIMARY);
  doc.setLineWidth(0.8);
  doc.line(MARGIN, 39, MARGIN + 26, 39);

  doc.setTextColor(...PDF_DARK);
  doc.setFont('helvetica','bold');
  doc.setFontSize(34);
  doc.text(trip.name || 'My Trip', MARGIN, 62, { maxWidth: PAGE_W - MARGIN*2 });

  doc.setFont('helvetica','normal');
  doc.setTextColor(...PDF_GRAY);
  doc.setFontSize(13);
  doc.text(`${trip.country || ''}${trip.cities ? '   ·   ' + trip.cities : ''}`, MARGIN, 72, { maxWidth: PAGE_W - MARGIN*2 });

  // confirmation summary panel, booking-style
  const panelY = 90, panelH = 62, panelW = PAGE_W - MARGIN*2;
  pdfCalloutBox(doc, MARGIN, panelY, panelW, panelH, PDF_LIGHT_TINT);
  doc.setDrawColor(...PDF_LINE); doc.setLineWidth(0.25);
  doc.line(MARGIN, panelY + 22, MARGIN + panelW, panelY + 22);
  doc.line(MARGIN + panelW/2, panelY + 22, MARGIN + panelW/2, panelY + panelH);

  doc.setFont('helvetica','bold'); doc.setFontSize(7.5); doc.setTextColor(...PDF_GRAY);
  doc.text('TRIP DATES', MARGIN + 8, panelY + 10);
  doc.setFont('helvetica','bold'); doc.setFontSize(13); doc.setTextColor(...PDF_DARK);
  doc.text(`${formatDate(trip.startDate)}  –  ${formatDate(trip.endDate)}`, MARGIN + 8, panelY + 17);
  if(days){
    doc.setFont('helvetica','normal'); doc.setFontSize(9); doc.setTextColor(...PDF_GRAY);
    doc.text(`${days} days`, PAGE_W - MARGIN - 8, panelY + 17, { align:'right' });
  }

  doc.setFont('helvetica','bold'); doc.setFontSize(7.5); doc.setTextColor(...PDF_GRAY);
  doc.text('PREPARED FOR', MARGIN + 8, panelY + 32);
  doc.setFont('helvetica','bold'); doc.setFontSize(13); doc.setTextColor(...PDF_DARK);
  doc.text(trip.travelerName || 'Traveler', MARGIN + 8, panelY + 39);

  doc.setFont('helvetica','bold'); doc.setFontSize(7.5); doc.setTextColor(...PDF_GRAY);
  doc.text('TRAVELERS', MARGIN + panelW/2 + 8, panelY + 32);
  doc.setFont('helvetica','bold'); doc.setFontSize(13); doc.setTextColor(...PDF_DARK);
  doc.text(String(trip.travelers || 1), MARGIN + panelW/2 + 8, panelY + 39);

  doc.setFont('helvetica','normal'); doc.setFontSize(8); doc.setTextColor(...PDF_GRAY);
  doc.text(`Generated on ${new Date().toISOString().slice(0,10)}`, MARGIN + 8, panelY + panelH - 8);

  /* ---------- TABLE OF CONTENTS (placeholder page) ---------- */
  doc.addPage();
  const tocPageIndex = doc.internal.getNumberOfPages();

  /* ---------- TRIP SUMMARY ---------- */
  let y = startSection('Trip Summary');

  const summaryCards = [
    { label:'Duration', value:`${days || '—'} days`, sub:`${formatDate(trip.startDate)} – ${formatDate(trip.endDate)}` },
    { label:'Travelers', value:String(trip.travelers || 1), sub:'people on this trip' },
    { label:'Budget Spent', value:currencyFormat(spent, trip.budget.currency), sub:`of ${currencyFormat(trip.budget.total, trip.budget.currency)}` },
    { label:'Destinations', value:String(trip.destinations.length), sub:`${trip.hotels.length} hotels · ${trip.transportation.length} transport` }
  ];
  const cardW = (PAGE_W - MARGIN*2 - 3*6) / 4;
  summaryCards.forEach((c, i) => {
    const cx = MARGIN + i*(cardW+6);
    pdfCalloutBox(doc, cx, y, cardW, 30, PDF_LIGHT_TINT);
    doc.setTextColor(...PDF_GRAY); doc.setFont('helvetica','bold'); doc.setFontSize(7.5);
    doc.text(c.label.toUpperCase(), cx+5, y+8, { maxWidth: cardW-10 });
    doc.setTextColor(...PDF_DARK); doc.setFont('helvetica','bold'); doc.setFontSize(13);
    doc.text(c.value, cx+5, y+17, { maxWidth: cardW-10 });
    doc.setTextColor(...PDF_GRAY); doc.setFont('helvetica','normal'); doc.setFontSize(6.8);
    doc.text(c.sub, cx+5, y+24, { maxWidth: cardW-10 });
  });
  y += 40;
  doc.setTextColor(...PDF_DARK);

  if(trip.notes){
    y = ensureSpace(doc, y, 24);
    doc.setFont('helvetica','bold'); doc.setFontSize(11);
    doc.text('Overview Notes', MARGIN, y); y += 2;
    doc.setDrawColor(...PDF_LINE); doc.line(MARGIN, y, PAGE_W-MARGIN, y); y += 6;
    doc.setFont('helvetica','normal'); doc.setFontSize(10); doc.setTextColor(...PDF_GRAY);
    const lines = doc.splitTextToSize(trip.notes, PAGE_W - MARGIN*2);
    doc.text(lines, MARGIN, y);
    doc.setTextColor(...PDF_DARK);
    y += lines.length * 5.2 + 6;
  }

  /* ---------- DAILY ITINERARY ---------- */
  if(trip.itinerary.length){
    y = startSection('Daily Itinerary');
    trip.itinerary.forEach((day, di) => {
      y = ensureSpace(doc, y, 18);
      if(di > 0) y += 4;
      pdfTag(doc, (day.dayLabel || 'Day').toUpperCase(), MARGIN, y);
      doc.setTextColor(...PDF_GRAY); doc.setFont('helvetica','normal'); doc.setFontSize(10);
      doc.text(formatDate(day.date), MARGIN + 32, y);
      const dayCost = (day.activities||[]).reduce((s,a)=>s+(Number(a.cost)||0),0);
      if(dayCost){
        doc.setFont('helvetica','bold'); doc.setTextColor(...PDF_DARK); doc.setFontSize(9.5);
        doc.text(`Est. ${currencyFormat(dayCost, trip.currency)}`, PAGE_W - MARGIN, y, { align:'right' });
      }
      y += 8;

      const body = (day.activities||[]).map(a => [
        a.time || '—',
        `${a.destination||'—'}${a.address ? '\n' + a.address : ''}`,
        a.description || '',
        a.transport || '—',
        a.cost ? currencyFormat(a.cost, trip.currency) : '—'
      ]);
      if(body.length){
        doc.autoTable({
          startY: y, margin:{ left: MARGIN, right: MARGIN },
          head: [['Time','Destination','Description','Transport','Cost']],
          body,
          ...PDF_TABLE_DEFAULTS,
          columnStyles:{ 0:{cellWidth:16}, 3:{cellWidth:24}, 4:{cellWidth:22} }
        });
        y = doc.lastAutoTable.finalY + 10;
      }else{
        doc.setFont('helvetica','italic'); doc.setFontSize(9.5); doc.setTextColor(...PDF_GRAY);
        doc.text('No activities planned.', MARGIN, y); y += 10;
        doc.setTextColor(...PDF_DARK);
      }
    });
  }

  /* ---------- AUTOMATIC WEATHER OUTLOOK ---------- */
  const weatherRows = [
    ...(trip.itinerary || []).flatMap(day => (day.activities || [])
      .filter(activity => activity.weatherForecast)
      .map(activity => ({...activity.weatherForecast, date:activity.weatherForecast.date || day.date, place:activity.destination || activity.weatherForecast.place}))),
    ...(trip.destinations || []).filter(destination => destination.weatherForecast)
      .map(destination => destination.weatherForecast)
  ].filter(item => item.date && item.condition)
   .sort((a,b) => a.date.localeCompare(b.date) || String(a.place).localeCompare(String(b.place)));

  if(weatherRows.length){
    y = startSection('Weather Outlook');
    doc.setFont('helvetica','normal'); doc.setFontSize(9); doc.setTextColor(...PDF_GRAY);
    doc.text('Daily forecast notes for planned activities and destinations.', MARGIN, y);
    y += 7;
    doc.autoTable({
      startY:y, margin:{left:MARGIN,right:MARGIN},
      head:[['Date','Place','Conditions','Temp.','Rain','Wind']],
      body:weatherRows.map(item=>[
        formatDate(item.date),
        item.place || '—',
        item.condition,
        Number.isFinite(item.min) && Number.isFinite(item.max) ? `${item.min}–${item.max}°C` : '—',
        Number.isFinite(item.rain) ? `${item.rain}%` : '—',
        Number.isFinite(item.wind) ? `${Math.round(item.wind)} km/h` : '—'
      ]),
      ...PDF_TABLE_DEFAULTS,
      columnStyles:{0:{cellWidth:25},1:{cellWidth:43},2:{cellWidth:39},3:{cellWidth:24},4:{cellWidth:19},5:{cellWidth:22}}
    });
    y = doc.lastAutoTable.finalY + 10;
  }

  /* ---------- HOTELS (booking-confirmation style cards) ---------- */
  if(trip.hotels.length){
    y = startSection('Hotels');
    const cardW = PAGE_W - MARGIN*2;

    trip.hotels.forEach((h, hi) => {
      const nights = daysBetween(h.checkIn, h.checkOut) > 0 ? daysBetween(h.checkIn, h.checkOut) - 1 : null;
      const cardH = 69;
      y = ensureSpace(doc, y, cardH + 6);
      if(hi > 0) y += 6;

      doc.setFillColor(255,255,255);
      doc.setDrawColor(...PDF_LINE); doc.setLineWidth(0.3);
      doc.roundedRect(MARGIN, y, cardW, cardH, 2, 2, 'FD');

      doc.setFont('helvetica','bold'); doc.setFontSize(13); doc.setTextColor(...PDF_DARK);
      doc.text(h.name || 'Untitled Hotel', MARGIN + 7, y + 11);
      if(h.city){ pdfTag(doc, h.city.toUpperCase(), MARGIN + cardW - 7, y + 11, { align:'right' }); }

      doc.setDrawColor(...PDF_LINE);
      doc.line(MARGIN + 7, y + 16, MARGIN + cardW - 7, y + 16);

      // check-in / check-out stat blocks
      const half = cardW / 2;
      doc.setTextColor(...PDF_GRAY); doc.setFont('helvetica','bold'); doc.setFontSize(7.5);
      doc.text('CHECK-IN', MARGIN + 7, y + 25);
      doc.text('CHECK-OUT', MARGIN + half + 7, y + 25);
      doc.setTextColor(...PDF_DARK); doc.setFont('helvetica','bold'); doc.setFontSize(12.5);
      doc.text(formatDate(h.checkIn), MARGIN + 7, y + 32);
      doc.text(formatDate(h.checkOut), MARGIN + half + 7, y + 32);
      doc.setDrawColor(...PDF_LINE);
      doc.line(MARGIN + half, y + 19, MARGIN + half, y + 34);
      if(nights){
        doc.setTextColor(...PDF_GRAY); doc.setFont('helvetica','normal'); doc.setFontSize(8);
        doc.text(`${nights} night${nights>1?'s':''}`, cardW + MARGIN - 7, y + 32, { align:'right' });
      }

      doc.setDrawColor(...PDF_LINE);
      doc.line(MARGIN + 7, y + 38, MARGIN + cardW - 7, y + 38);

      // details grid: small caps label above each value, booking-confirmation style
      const row1LabelY = y + 45, row1ValueY = y + 50.5;
      doc.setFont('helvetica','bold'); doc.setFontSize(7); doc.setTextColor(...PDF_GRAY);
      doc.text('ADDRESS', MARGIN + 7, row1LabelY);
      doc.text('PRICE', MARGIN + half + 7, row1LabelY);
      doc.setFont('helvetica','normal'); doc.setFontSize(9); doc.setTextColor(...PDF_DARK);
      doc.text(h.address || 'No address on file', MARGIN + 7, row1ValueY, { maxWidth: half - 12 });
      doc.text(h.price ? currencyFormat(h.price, trip.currency) : '—', MARGIN + half + 7, row1ValueY);

      const row2LabelY = y + 57, row2ValueY = y + 62.5;
      doc.setFont('helvetica','bold'); doc.setFontSize(7); doc.setTextColor(...PDF_GRAY);
      doc.text('BOOKING #', MARGIN + 7, row2LabelY);
      doc.text('PHONE', MARGIN + half + 7, row2LabelY);
      doc.setFont('helvetica','normal'); doc.setFontSize(9); doc.setTextColor(...PDF_DARK);
      doc.text(h.bookingNumber || '—', MARGIN + 7, row2ValueY);
      doc.text(h.phone || '—', MARGIN + half + 7, row2ValueY);

      doc.setTextColor(...PDF_DARK);

      y += cardH;

      if(h.website){
        doc.setFont('helvetica','normal'); doc.setFontSize(8); doc.setTextColor(...PDF_GRAY);
        doc.text(h.website, MARGIN + 7, y + 5);
        doc.setTextColor(...PDF_DARK);
        y += 8;
      }
    });
    y += 4;
  }

  /* ---------- BUDGET ---------- */
  y = startSection('Budget');
  doc.autoTable({
    startY: y, margin:{ left: MARGIN, right: MARGIN },
    head: [['Title','Category','Amount','Notes']],
    body: (trip.budget.expenses||[]).map(e => [e.title||'—', e.category||'—', currencyFormat(e.amount, trip.budget.currency), e.notes||'']),
    ...PDF_TABLE_DEFAULTS,
    foot: [['','Total Spent', currencyFormat(spent, trip.budget.currency), '']],
    footStyles:{ fillColor: PDF_DARK, textColor:255, fontStyle:'bold', fontSize:9.5 }
  });
  y = doc.lastAutoTable.finalY + 10;
  y = ensureSpace(doc, y, 26);
  const boxW = (PAGE_W - MARGIN*2 - 6) / 2;
  pdfCalloutBox(doc, MARGIN, y, boxW, 20, PDF_LIGHT_TINT);
  doc.setTextColor(...PDF_GRAY); doc.setFont('helvetica','bold'); doc.setFontSize(7.5);
  doc.text('TOTAL BUDGET', MARGIN+6, y+8);
  doc.setTextColor(...PDF_DARK); doc.setFont('helvetica','bold'); doc.setFontSize(14);
  doc.text(currencyFormat(trip.budget.total, trip.budget.currency), MARGIN+6, y+16);

  const box2x = MARGIN + boxW + 6;
  pdfCalloutBox(doc, box2x, y, boxW, 20, PDF_LIGHT_TINT);
  doc.setTextColor(...PDF_GRAY); doc.setFont('helvetica','bold'); doc.setFontSize(7.5);
  doc.text('REMAINING', box2x+6, y+8);
  doc.setTextColor(...(remaining < 0 ? PDF_PRIMARY : PDF_DARK));
  doc.setFont('helvetica','bold'); doc.setFontSize(14);
  doc.text(currencyFormat(remaining, trip.budget.currency), box2x+6, y+16);
  if(remaining < 0){
    doc.setFont('helvetica','italic'); doc.setFontSize(7); doc.setTextColor(...PDF_GRAY);
    doc.text('over budget', box2x + boxW - 6, y+16, { align:'right' });
  }
  doc.setTextColor(...PDF_DARK);

  /* ---------- DESTINATIONS ---------- */
  if(trip.destinations.length){
    y = startSection('Destinations');
    doc.autoTable({
      startY: y, margin:{ left: MARGIN, right: MARGIN },
      head: [['Name','City / Country','Visit Date','Address']],
      body: trip.destinations.map(d => [d.name||'—', [d.city,d.country].filter(Boolean).join(', ')||'—', formatDate(d.visitDate), d.address||'—']),
      ...PDF_TABLE_DEFAULTS
    });
  }

  /* ---------- TRANSPORTATION ---------- */
  if(trip.transportation.length){
    y = startSection('Transportation');
    doc.autoTable({
      startY: y, margin:{ left: MARGIN, right: MARGIN },
      head: [['Type','Company','Date','From','To','Confirmation','Price']],
      body: trip.transportation.map(t => [t.type||'—', t.company||'—', formatDate(t.date), t.departure||'—', t.arrival||'—', t.confirmation||'—', t.price?currencyFormat(t.price,trip.currency):'—']),
      ...PDF_TABLE_DEFAULTS
    });
  }

  /* ---------- PACKING CHECKLIST (printable, tick-as-you-pack) ---------- */
  const packingCats = trip.packing.categories.filter(c => c.items.length);
  if(packingCats.length){
    y = startSection('Packing Checklist');
    const allItems = packingCats.flatMap(c => c.items);
    const packed = allItems.filter(i=>i.done).length;

    doc.setFont('helvetica','normal'); doc.setFontSize(9.5); doc.setTextColor(...PDF_GRAY);
    doc.text(`${packed} of ${allItems.length} items already packed — tick the rest off as you go.`, MARGIN, y - 6);

    const colGap = 10;
    const colW = (PAGE_W - MARGIN*2 - colGap) / 2;
    const rowH = 8;
    const boxSize = 4;

    function drawCheckItem(x, cy, text, done){
      doc.setDrawColor(...PDF_GRAY); doc.setLineWidth(0.35);
      if(done){
        doc.setFillColor(...PDF_DARK);
        doc.roundedRect(x, cy - boxSize + 1.2, boxSize, boxSize, 0.8, 0.8, 'F');
        doc.setDrawColor(255,255,255); doc.setLineWidth(0.5);
        doc.line(x + 0.8, cy - 1.2, x + 1.6, cy - 0.2);
        doc.line(x + 1.6, cy - 0.2, x + boxSize - 0.7, cy - boxSize + 1.6);
      }else{
        doc.roundedRect(x, cy - boxSize + 1.2, boxSize, boxSize, 0.8, 0.8, 'S');
      }
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(done ? PDF_GRAY[0] : PDF_DARK[0], done ? PDF_GRAY[1] : PDF_DARK[1], done ? PDF_GRAY[2] : PDF_DARK[2]);
      doc.setFontSize(9.5);
      doc.text(text, x + boxSize + 3, cy, { maxWidth: colW - boxSize - 6 });
    }

    packingCats.forEach(cat => {
      y = ensureSpace(doc, y, 14);
      doc.setFont('helvetica','bold'); doc.setFontSize(10.5); doc.setTextColor(...PDF_DARK);
      const catPacked = cat.items.filter(i=>i.done).length;
      doc.text(cat.name, MARGIN, y);
      doc.setFont('helvetica','normal'); doc.setFontSize(8.5); doc.setTextColor(...PDF_GRAY);
      doc.text(`${catPacked}/${cat.items.length}`, PAGE_W - MARGIN, y, { align:'right' });
      doc.setDrawColor(...PDF_LINE);
      doc.line(MARGIN, y + 2, PAGE_W - MARGIN, y + 2);
      y += 9;

      for(let i = 0; i < cat.items.length; i += 2){
        y = ensureSpace(doc, y, rowH);
        drawCheckItem(MARGIN, y, cat.items[i].text || 'Item', cat.items[i].done);
        if(cat.items[i+1]){
          drawCheckItem(MARGIN + colW + colGap, y, cat.items[i+1].text || 'Item', cat.items[i+1].done);
        }
        y += rowH;
      }
      y += 4;
    });
    doc.setTextColor(...PDF_DARK);
  }

  /* ---------- NOTES ---------- */
  if(trip.richNotes && trip.richNotes.trim()){
    y = startSection('Notes');
    doc.setFont('helvetica','normal'); doc.setFontSize(10.5); doc.setTextColor(...PDF_DARK);
    const lines = doc.splitTextToSize(trip.richNotes, PAGE_W - MARGIN*2);
    let cy = y;
    lines.forEach(line => {
      cy = ensureSpace(doc, cy, 6);
      doc.text(line, MARGIN, cy);
      cy += 5.6;
    });
  }

  /* ---------- TABLE OF CONTENTS (fill in now that page numbers are known) ---------- */
  doc.setPage(tocPageIndex);
  let ty = pdfSectionTitle(doc, 'Table of Contents');
  ty += 4;
  toc.forEach((entry, ei) => {
    doc.setFont('helvetica','normal'); doc.setFontSize(8); doc.setTextColor(...PDF_GRAY);
    doc.text(String(ei + 1).padStart(2,'0'), MARGIN, ty);
    doc.setFont('helvetica','bold'); doc.setFontSize(11.5); doc.setTextColor(...PDF_DARK);
    doc.text(entry.title, MARGIN + 10, ty);
    doc.setFont('helvetica','normal'); doc.setFontSize(10); doc.setTextColor(...PDF_GRAY);
    const pageLabel = String(entry.page - 1);
    doc.text(pageLabel, PAGE_W - MARGIN, ty, { align:'right' });
    doc.setDrawColor(...PDF_LINE);
    doc.setLineDashPattern([0.6, 1], 0);
    doc.line(MARGIN + 66, ty - 1.2, PAGE_W - MARGIN - 8, ty - 1.2);
    doc.setLineDashPattern([], 0);
    ty += 12;
  });

  /* ---------- HEADERS / FOOTERS / PAGE NUMBERS ---------- */
  const pageCount = doc.internal.getNumberOfPages();
  for(let i=2; i<=pageCount; i++){
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(...PDF_GRAY);
    doc.setFont('helvetica','normal');
    doc.text(trip.name || 'Travel Itinerary', MARGIN, PAGE_H - 10);
    doc.text(`Page ${i-1} of ${pageCount-1}`, PAGE_W - MARGIN, PAGE_H - 10, { align:'right' });
    doc.setDrawColor(...PDF_LINE);
    doc.line(MARGIN, PAGE_H - 14, PAGE_W - MARGIN, PAGE_H - 14);
  }

  return doc;
}

Sections.export = function(container, trip){
  container.innerHTML = `
    <div class="section">
      <div class="section-header">
        <div><h2>📄 Export PDF</h2><p class="subtitle">Generate a professional, print-ready PDF of your entire trip.</p></div>
      </div>
      <div class="card" style="text-align:center; padding:50px 24px;">
        <div style="font-size:52px">📄</div>
        <h3 style="margin:14px 0 6px">${escapeHtml(trip.name)}</h3>
        <p class="text-faint" style="max-width:420px;margin:0 auto 22px">
          Includes a cover page, table of contents, trip summary, daily itinerary, hotels, budget,
          destinations, daily weather outlook, transportation, packing checklist and notes — with headers, footers and page numbers.
        </p>
        <button class="btn btn-primary" id="genPdfBtn" style="padding:14px 28px;font-size:15px">⬇ Download PDF</button>
      </div>
      <div class="grid grid-4">
        <div class="chip" style="justify-content:center">🗓️ ${trip.itinerary.length} days</div>
        <div class="chip" style="justify-content:center">🏨 ${trip.hotels.length} hotels</div>
        <div class="chip" style="justify-content:center">📍 ${trip.destinations.length} destinations</div>
        <div class="chip" style="justify-content:center">🚕 ${trip.transportation.length} transport</div>
      </div>
    </div>
  `;

  document.getElementById('genPdfBtn').addEventListener('click', () => {
    const btn = document.getElementById('genPdfBtn');
    btn.disabled = true; btn.textContent = 'Generating…';
    setTimeout(() => {
      try{
        const doc = buildTripPdf(trip);
        const filename = (trip.name || 'trip').replace(/[^a-z0-9]+/gi, '_').toLowerCase() + '_itinerary.pdf';
        doc.save(filename);
        showToast('PDF exported 🎉');
      }catch(e){
        console.error(e);
        showToast('⚠️ Failed to generate PDF');
      }
      btn.disabled = false; btn.textContent = '⬇ Download PDF';
    }, 50);
  });
};
