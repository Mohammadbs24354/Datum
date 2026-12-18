/* ===================== REUSABLE DYNAMIC LIST COMPONENT =====================
   Renders a list of "cards" (hotels, destinations, transportation, expenses,
   activities, ...) each with a form of fields, plus add / remove / duplicate /
   drag-to-reorder support (SortableJS). Fully generic — driven by a field
   schema so every section reuses the same code.
================================================================================ */

function fieldInputHtml(item, field, itemId){
  const val = item[field.key] ?? '';
  const id = `f-${itemId}-${field.key}`;
  const common = `id="${id}" data-key="${escapeHtml(field.key)}"`;

  if(field.type === 'select'){
    const opts = field.options.map(o => `<option value="${escapeHtml(o)}" ${o===val?'selected':''}>${escapeHtml(o)}</option>`).join('');
    return `<select class="select" ${common}>${opts}</select>`;
  }
  if(field.type === 'textarea'){
    return `<textarea class="input" rows="2" ${common} placeholder="${escapeHtml(field.placeholder||'')}">${escapeHtml(val)}</textarea>`;
  }
  const type = field.type || 'text';
  return `<input class="input" type="${type}" ${common} value="${escapeHtml(val)}" placeholder="${escapeHtml(field.placeholder||'')}" ${field.step? `step="${field.step}"`:''}>`;
}

/**
 * @param {Object} opts
 *   container: HTMLElement to render into
 *   getItems: () => array (source of truth)
 *   fields: [{key,label,type,span,options,placeholder}]
 *   titleFn: (item, idx) => string
 *   emptyIcon, emptyTitle, emptyText, addLabel
 *   onChange: (items) => void   // called after add/remove/duplicate/reorder/edit — persist + re-render dependents
 *   makeNew: () => object
 *   renderBadge: optional (item) => html extra badge in header
 */
function mountDynamicList(opts){
  const { container } = opts;

  function persist(items){
    opts.onChange(items);
  }

  function render(){
    const items = opts.getItems();
    if(!items.length){
      container.innerHTML = `
        <div class="dyn-empty">
          <div class="emoji">${opts.emptyIcon || '📦'}</div>
          <strong>${escapeHtml(opts.emptyTitle || 'Nothing here yet')}</strong>
          <p>${escapeHtml(opts.emptyText || 'Add your first entry to get started.')}</p>
          <button class="btn btn-primary btn-sm add-first">+ ${escapeHtml(opts.addLabel || 'Add')}</button>
        </div>`;
      container.querySelector('.add-first').addEventListener('click', addItem);
      return;
    }

    container.innerHTML = `
      <div class="dyn-list" data-list>
        ${items.map((item, idx) => `
          <div class="dyn-item" data-id="${item.id}">
            <div class="dyn-item-head">
              <span class="drag-handle" title="Drag to reorder">⠿</span>
              <div class="dyn-item-title"><span class="idx">#${idx+1}</span>${escapeHtml(opts.titleFn(item, idx))}</div>
              ${opts.renderBadge ? opts.renderBadge(item) : ''}
              <div class="dyn-item-tools">
                <button class="icon-btn btn-dup" title="Duplicate">⧉</button>
                <button class="icon-btn btn-del" title="Delete">🗑</button>
              </div>
            </div>
            <div class="dyn-item-body">
              <div class="form-grid">
                ${opts.fields.map(f => `
                  <div class="field ${f.span ? 'span-'+f.span : ''}">
                    <label class="field-label" for="f-${item.id}-${f.key}">${escapeHtml(f.label)}</label>
                    ${fieldInputHtml(item, f, item.id)}
                  </div>`).join('')}
              </div>
              ${opts.renderExtra ? opts.renderExtra(item) : ''}
            </div>
          </div>
        `).join('')}
      </div>
      <button class="btn btn-secondary btn-block add-more">+ ${escapeHtml(opts.addLabel || 'Add another')}</button>
    `;

    container.querySelector('.add-more').addEventListener('click', addItem);

    container.querySelectorAll('.dyn-item').forEach(card => {
      const id = card.dataset.id;

      card.querySelector('.btn-del').addEventListener('click', () => {
        const cur = opts.getItems();
        const item = cur.find(i => i.id === id);
        const label = opts.titleFn(item, 0) || 'this item';
        if(confirm(`Delete "${label}"?`)){
          const next = cur.filter(i => i.id !== id);
          persist(next);
          render();
        }
      });

      card.querySelector('.btn-dup').addEventListener('click', () => {
        const cur = opts.getItems();
        const idx = cur.findIndex(i => i.id === id);
        const clone = { ...cur[idx], id: uid() };
        const next = [...cur.slice(0, idx+1), clone, ...cur.slice(idx+1)];
        persist(next);
        render();
        showToast('Duplicated');
      });

      card.querySelectorAll('[data-key]').forEach(inputEl => {
        inputEl.addEventListener('input', debounce(() => {
          const cur = opts.getItems();
          const item = cur.find(i => i.id === id);
          if(item){ item[inputEl.dataset.key] = inputEl.value; persist(cur); }
        }, 250));
      });
    });

    const listEl = container.querySelector('[data-list]');
    if(listEl && window.Sortable){
      Sortable.create(listEl, {
        handle: '.drag-handle',
        draggable: '.dyn-item',
        animation: 180,
        ghostClass: 'sortable-ghost',
        filter: 'input, select, textarea, button',
        preventOnFilter: false,
        onEnd: () => {
          const order = [...listEl.querySelectorAll('.dyn-item')].map(el => el.dataset.id);
          const cur = opts.getItems();
          const next = order.map(id => cur.find(i => i.id === id));
          persist(next);
          render();
        }
      });
    }
  }

  function addItem(){
    const cur = opts.getItems();
    const next = [...cur, opts.makeNew()];
    persist(next);
    render();
  }

  render();
  return { render };
}
