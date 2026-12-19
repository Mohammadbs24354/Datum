/* ===================== PACKING CHECKLIST ===================== */

const PACKING_CAT_ICONS = { 'Clothes':'👕','Electronics':'🔌','Documents':'📄','Medicine':'💊','Toiletries':'🧴','Other':'🎒' };

Sections.packing = function(container, trip){
  container.innerHTML = `
    <div class="section">
      <div class="section-header">
        <div><h2>🎒 Packing Checklist</h2><p class="subtitle">Never forget an item again.</p></div>
        <div class="section-actions"><button class="btn btn-primary" id="addCatBtn">+ Add Category</button></div>
      </div>

      <div class="card">
        <div class="progress-track"><div class="progress-fill" id="packProgress"></div></div>
        <div class="progress-label" id="packProgressLabel"></div>
      </div>

      <div class="grid grid-2" id="packWrap"></div>
    </div>
  `;

  document.getElementById('addCatBtn').addEventListener('click', () => {
    const name = prompt('Category name:');
    if(!name) return;
    trip.packing.categories.push({ id: uid(), name, items: [] });
    Store.save();
    render();
  });

  function updateProgress(){
    let total = 0, done = 0;
    trip.packing.categories.forEach(c => c.items.forEach(i => { total++; if(i.done) done++; }));
    const pct = total ? Math.round((done/total)*100) : 0;
    document.getElementById('packProgress').style.width = pct + '%';
    document.getElementById('packProgressLabel').innerHTML = `<span>${pct}% packed</span><span>${done} / ${total} items</span>`;
  }

  function render(){
    const wrap = document.getElementById('packWrap');
    if(!trip.packing.categories.length){
      wrap.innerHTML = `<div class="dyn-empty" style="grid-column:1/-1"><div class="emoji">🎒</div><strong>No categories yet</strong><p>Add a category to start your packing list.</p></div>`;
      updateProgress();
      return;
    }
    wrap.innerHTML = trip.packing.categories.map(cat => `
      <div class="pack-category" data-cat-id="${cat.id}">
        <div class="pack-cat-head">
          <span>${PACKING_CAT_ICONS[cat.name] || '🧳'}</span>
          <span class="pack-cat-title">${escapeHtml(cat.name)}</span>
          <span class="chip" data-count></span>
          <button class="icon-btn" data-del-cat title="Delete category">🗑</button>
        </div>
        <div class="pack-items" data-items></div>
        <div class="pack-add-row">
          <input class="input" placeholder="Add an item and press Enter..." data-new-item>
          <button class="btn btn-secondary btn-sm" data-add-item>Add</button>
        </div>
      </div>
    `).join('');

    trip.packing.categories.forEach(cat => {
      const catEl = wrap.querySelector(`[data-cat-id="${cat.id}"]`);
      const itemsEl = catEl.querySelector('[data-items]');

      function renderItems(){
        const doneCount = cat.items.filter(i=>i.done).length;
        catEl.querySelector('[data-count]').textContent = `${doneCount}/${cat.items.length}`;
        itemsEl.innerHTML = cat.items.map(item => `
          <label class="pack-item ${item.done ? 'done' : ''}" data-item-id="${item.id}">
            <input type="checkbox" data-check ${item.done ? 'checked' : ''}>
            <span class="txt">${escapeHtml(item.text)}</span>
            <button type="button" class="icon-btn" data-del-item style="width:28px;height:28px;font-size:13px">✕</button>
          </label>
        `).join('');
        itemsEl.querySelectorAll('[data-item-id]').forEach(row => {
          const id = row.dataset.itemId;
          const item = cat.items.find(i => i.id === id);
          row.querySelector('[data-check]').addEventListener('change', (e) => {
            item.done = e.target.checked;
            Store.save();
            renderItems();
            updateProgress();
          });
          row.querySelector('[data-del-item]').addEventListener('click', (e) => {
            e.preventDefault();
            cat.items = cat.items.filter(i => i.id !== id);
            Store.save();
            renderItems();
            updateProgress();
          });
        });
      }

      function addItem(){
        const input = catEl.querySelector('[data-new-item]');
        const text = input.value.trim();
        if(!text) return;
        cat.items.push({ id: uid(), text, done:false });
        input.value = '';
        Store.save();
        renderItems();
        updateProgress();
        input.focus();
      }

      catEl.querySelector('[data-add-item]').addEventListener('click', addItem);
      catEl.querySelector('[data-new-item]').addEventListener('keydown', (e) => { if(e.key === 'Enter') addItem(); });
      catEl.querySelector('[data-del-cat]').addEventListener('click', () => {
        if(confirm(`Delete category "${cat.name}" and all its items?`)){
          trip.packing.categories = trip.packing.categories.filter(c => c.id !== cat.id);
          Store.save();
          render();
          updateProgress();
        }
      });

      renderItems();
    });

    updateProgress();
  }

  render();
};
