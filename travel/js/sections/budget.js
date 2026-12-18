/* ===================== BUDGET PLANNER ===================== */

const CATEGORY_ICONS = {
  'Flights':'✈️','Hotels':'🏨','Food':'🍜','Transportation':'🚕',
  'Shopping':'🛍️','Activities':'🎟️','Emergency Fund':'🚨','Other':'📦'
};

Sections.budget = function(container, trip){
  container.innerHTML = `
    <div class="section">
      <div class="section-header">
        <div><h2>💰 Budget Planner</h2><p class="subtitle">Track spending across every category of your trip.</p></div>
      </div>

      <div class="card">
        <div class="form-grid">
          <div class="field">
            <label class="field-label">Total Budget</label>
            <input class="input" type="number" min="0" step="0.01" id="b-total" value="${trip.budget.total || ''}">
          </div>
          <div class="field">
            <label class="field-label">Currency</label>
            <select class="select" id="b-currency">${CURRENCIES.map(c=>`<option value="${c}" ${trip.budget.currency===c?'selected':''}>${c}</option>`).join('')}</select>
          </div>
        </div>
      </div>

      <div class="grid grid-3" id="budgetStats"></div>

      <div class="card">
        <div class="progress-track"><div class="progress-fill" id="progressFill"></div></div>
        <div class="progress-label" id="progressLabel"></div>
      </div>

      <div>
        <div class="section-header" style="margin-bottom:2px"><h3 style="font-size:16px">Expenses</h3></div>
        <div id="expenseList"></div>
      </div>

      <div class="card">
        <h3 style="font-size:15px;margin-bottom:12px">By Category</h3>
        <div class="grid grid-4" id="catBreakdown"></div>
      </div>
    </div>
  `;

  function renderStats(){
    const spent = (trip.budget.expenses||[]).reduce((s,e)=>s+(Number(e.amount)||0),0);
    const remaining = (Number(trip.budget.total)||0) - spent;
    document.getElementById('budgetStats').innerHTML = `
      <div class="card stat-card"><div class="stat-icon">🎯</div><div class="stat-label">Total Budget</div><div class="stat-value">${currencyFormat(trip.budget.total, trip.budget.currency)}</div></div>
      <div class="card stat-card"><div class="stat-icon">💸</div><div class="stat-label">Total Spent</div><div class="stat-value">${currencyFormat(spent, trip.budget.currency)}</div></div>
      <div class="card stat-card"><div class="stat-icon">${remaining>=0?'✅':'⚠️'}</div><div class="stat-label">Remaining</div><div class="stat-value" style="color:${remaining<0?'var(--danger)':'inherit'}">${currencyFormat(remaining, trip.budget.currency)}</div></div>
    `;
    const pct = trip.budget.total > 0 ? Math.min(100, (spent/trip.budget.total)*100) : (spent>0?100:0);
    const fill = document.getElementById('progressFill');
    fill.style.width = pct + '%';
    fill.classList.toggle('over', spent > (Number(trip.budget.total)||0) && trip.budget.total > 0);
    document.getElementById('progressLabel').innerHTML = `<span>${pct.toFixed(0)}% of budget used</span><span>${currencyFormat(spent, trip.budget.currency)} / ${currencyFormat(trip.budget.total, trip.budget.currency)}</span>`;

    const cats = {};
    EXPENSE_CATEGORIES.forEach(c => cats[c] = 0);
    (trip.budget.expenses||[]).forEach(e => { cats[e.category] = (cats[e.category]||0) + (Number(e.amount)||0); });
    document.getElementById('catBreakdown').innerHTML = EXPENSE_CATEGORIES.map(c => `
      <div class="chip" style="justify-content:space-between;padding:10px 14px;">
        <span>${CATEGORY_ICONS[c]||'📦'} ${c}</span>
        <strong>${currencyFormat(cats[c], trip.budget.currency)}</strong>
      </div>
    `).join('');
  }

  document.getElementById('b-total').addEventListener('input', debounce((e) => {
    trip.budget.total = Number(e.target.value) || 0;
    Store.save();
    renderStats();
  }, 200));
  document.getElementById('b-currency').addEventListener('change', (e) => {
    trip.budget.currency = e.target.value;
    Store.save();
    renderStats();
  });

  mountDynamicList({
    container: document.getElementById('expenseList'),
    getItems: () => trip.budget.expenses,
    makeNew: () => ({ id: uid(), title:'', amount:0, category:'Other', notes:'' }),
    titleFn: (item) => item.title || 'Untitled Expense',
    emptyIcon:'💸', emptyTitle:'No expenses yet', emptyText:'Add your first expense to start tracking your budget.', addLabel:'Add Expense',
    renderBadge: (item) => `<span class="category-badge">${CATEGORY_ICONS[item.category]||'📦'} ${escapeHtml(item.category)}</span>`,
    fields: [
      { key:'title', label:'Title', span:1, placeholder:'Flight to Tokyo' },
      { key:'amount', label:'Amount', type:'number', step:'0.01', span:1 },
      { key:'category', label:'Category', type:'select', options: EXPENSE_CATEGORIES, span:1 },
      { key:'notes', label:'Notes', type:'textarea', span:3, placeholder:'Optional notes' }
    ],
    onChange: (items) => {
      trip.budget.expenses = items;
      Store.save();
      renderStats();
    }
  });

  renderStats();
};
