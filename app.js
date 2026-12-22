/* =========================================================
   ধানের হিসাব — সম্পূর্ণ হিসাব পরিচালনা (Vanilla JavaScript)
   ========================================================= */

(() => {
  'use strict';

  const STORAGE_KEY = 'dhaner_hisab_site_v1';
  const THEME_KEY = 'dhaner_hisab_theme_v1';

  const DEFAULT_DATA = {
    settings: {
      businessName: 'ধানের হিসাব খাতা',
      address: 'শেরপুর বাজার, বগুড়া',
      phone: '01700-000000'
    },
    defaultMaundKg: 49,
    purchases: [
      {
        id: 'p1', date: '2026-12-18', farmer: 'মো. রফিকুল ইসলাম', phone: '01711-223344',
        variety: 'মিনিকেট', maundKg: 49, maunds: 40, extraKg: 24.5, bags: 52, bagDeductionKg: 0,
        rate: 1320, labor: 1600, transport: 2200, other: 200, paid: 40000, note: 'উত্তর পাড়া মাঠ'
      },
      {
        id: 'p2', date: '2026-12-19', farmer: 'আব্দুল করিম মণ্ডল', phone: '01722-556677',
        variety: 'বিআর-২৮', maundKg: 50, maunds: 35, extraKg: 0, bags: 44, bagDeductionKg: 0,
        rate: 1240, labor: 1400, transport: 1800, other: 150, paid: 43400, note: 'চরের জমি'
      },
      {
        id: 'p3', date: '2026-12-20', farmer: 'সোহরাব হোসেন', phone: '01819-334455',
        variety: 'স্বর্ণা', maundKg: 49, maunds: 28, extraKg: 10, bags: 35, bagDeductionKg: 0,
        rate: 1150, labor: 1100, transport: 1500, other: 0, paid: 20000, note: 'পশ্চিম বিল'
      },
      {
        id: 'p4', date: '2026-12-21', farmer: 'মো. রফিকুল ইসলাম', phone: '01711-223344',
        variety: 'বিআর-২৯', maundKg: 50, maunds: 22, extraKg: 0, bags: 28, bagDeductionKg: 0,
        rate: 1200, labor: 900, transport: 1300, other: 100, paid: 16400, note: 'উত্তর পাড়া মাঠ'
      },
      {
        id: 'p5', date: '2026-12-22', farmer: 'জালাল উদ্দিন', phone: '01912-889900',
        variety: 'নাজিরশাইল', maundKg: 49, maunds: 18, extraKg: 0, bags: 24, bagDeductionKg: 0,
        rate: 1420, labor: 750, transport: 1000, other: 0, paid: 25560, note: 'বাজার সংলগ্ন'
      }
    ],
    sales: [
      {
        id: 's1', date: '2026-12-20', buyer: 'পদ্মা অটো রাইস মিল', phone: '01733-445566',
        variety: 'মিনিকেট', maundKg: 49, maunds: 40, extraKg: 24.5,
        rate: 1510, labor: 900, transport: 2000, received: 61155
      },
      {
        id: 's2', date: '2026-12-21', buyer: 'মধুমতি ট্রেডার্স', phone: '01844-667788',
        variety: 'বিআর-২৮', maundKg: 50, maunds: 35, extraKg: 0,
        rate: 1425, labor: 750, transport: 1700, received: 42000
      },
      {
        id: 's3', date: '2026-12-22', buyer: 'রহমান রাইস মিল', phone: '01955-778899',
        variety: 'স্বর্ণা', maundKg: 49, maunds: 25, extraKg: 0,
        rate: 1330, labor: 550, transport: 1200, received: 33250
      }
    ]
  };

  let state = loadState();
  let payContext = null; // { type: 'farmer' | 'buyer', name: string }
  let toastTimer = null;

  // Helpers
  const $ = (id) => document.getElementById(id);

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.purchases) && Array.isArray(parsed.sales)) {
          return {
            settings: { ...DEFAULT_DATA.settings, ...(parsed.settings || {}) },
            defaultMaundKg: Number(parsed.defaultMaundKg) || 49,
            purchases: parsed.purchases,
            sales: parsed.sales
          };
        }
      }
    } catch (err) {
      console.warn('Could not read saved data:', err);
    }
    return structuredClone(DEFAULT_DATA);
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      showToast('ব্রাউজার স্টোরেজে সেভ করা যায়নি');
    }
  }

  function showToast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
  }

  function fmtMoney(n) {
    const val = Math.round(Number(n) || 0);
    return (val < 0 ? '-' : '') + '৳ ' + Math.abs(val).toLocaleString('en-IN');
  }

  function fmtNum(n, maxDec = 2) {
    return (Number(n) || 0).toLocaleString('en-IN', { maximumFractionDigits: maxDec });
  }

  function esc(str) {
    return String(str ?? '').replace(/[&<>"']/g, (m) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[m]);
  }

  function todayISO() {
    return new Date().toISOString().slice(0, 10);
  }

  // Theme
  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    const icon = $('themeIcon');
    if (theme === 'dark') {
      icon.innerHTML = '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>';
    } else {
      icon.innerHTML = '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>';
    }
    try { localStorage.setItem(THEME_KEY, theme); } catch (_) {}
  }

  function initTheme() {
    let saved = 'light';
    try {
      saved = localStorage.getItem(THEME_KEY) || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    } catch (_) {}
    applyTheme(saved);
  }

  // Calculations
  function calcPurchase(p) {
    const maundKg = Number(p.maundKg) || 49;
    const grossKg = (Number(p.maunds) || 0) * maundKg + (Number(p.extraKg) || 0);
    const bagDed = Number(p.bagDeductionKg) || 0;
    const netKg = Math.max(0, grossKg - bagDed);
    const eqMaunds = netKg / maundKg;
    const paddyCost = eqMaunds * (Number(p.rate) || 0);
    const extraCost = (Number(p.labor) || 0) + (Number(p.transport) || 0) + (Number(p.other) || 0);
    const totalCost = paddyCost + extraCost;
    const costPerMaund = eqMaunds > 0 ? totalCost / eqMaunds : 0;
    const due = Math.max(0, paddyCost - (Number(p.paid) || 0));
    return { grossKg, bagDed, netKg, eqMaunds, paddyCost, extraCost, totalCost, costPerMaund, due };
  }

  function calcSale(s) {
    const maundKg = Number(s.maundKg) || 49;
    const netKg = (Number(s.maunds) || 0) * maundKg + (Number(s.extraKg) || 0);
    const eqMaunds = netKg / maundKg;
    const grossSale = eqMaunds * (Number(s.rate) || 0);
    const expense = (Number(s.labor) || 0) + (Number(s.transport) || 0);
    const netSale = grossSale - expense;
    const due = Math.max(0, grossSale - (Number(s.received) || 0));
    return { netKg, eqMaunds, grossSale, expense, netSale, due };
  }

  function getSummary() {
    let buyKg = 0, buyMaunds = 0, paddyBuyCost = 0, buyLabor = 0, buyTransport = 0, buyOther = 0, farmerDue = 0;
    for (const p of state.purchases) {
      const t = calcPurchase(p);
      buyKg += t.netKg;
      buyMaunds += t.eqMaunds;
      paddyBuyCost += t.paddyCost;
      buyLabor += Number(p.labor) || 0;
      buyTransport += Number(p.transport) || 0;
      buyOther += Number(p.other) || 0;
      farmerDue += t.due;
    }

    let sellKg = 0, sellMaunds = 0, grossSales = 0, sellLabor = 0, sellTransport = 0, buyerDue = 0;
    for (const s of state.sales) {
      const t = calcSale(s);
      sellKg += t.netKg;
      sellMaunds += t.eqMaunds;
      grossSales += t.grossSale;
      sellLabor += Number(s.labor) || 0;
      sellTransport += Number(s.transport) || 0;
      buyerDue += t.due;
    }

    const totalLabor = buyLabor + sellLabor;
    const totalTransport = buyTransport + sellTransport;
    const totalExpenses = totalLabor + totalTransport + buyOther;

    const totalBuyAllIn = paddyBuyCost + buyLabor + buyTransport + buyOther;
    const avgCostPerKg = buyKg > 0 ? totalBuyAllIn / buyKg : 0;
    const cogsSold = sellKg * avgCostPerKg;
    const saleExp = sellLabor + sellTransport;
    const netProfitOnSold = grossSales - cogsSold - saleExp;
    const remainingKg = buyKg - sellKg;
    const stockValue = Math.max(0, remainingKg) * avgCostPerKg;
    const avgProfitPerMaund = sellMaunds > 0 ? netProfitOnSold / sellMaunds : 0;

    return {
      buyKg, buyMaunds, paddyBuyCost, buyLabor, buyTransport, buyOther, farmerDue,
      sellKg, sellMaunds, grossSales, sellLabor, sellTransport, buyerDue,
      totalLabor, totalTransport, totalExpenses,
      avgCostPerKg, cogsSold, netProfitOnSold, remainingKg, stockValue, avgProfitPerMaund
    };
  }

  function getFarmerLedgers() {
    const map = new Map();
    for (const p of state.purchases) {
      const key = p.farmer.trim();
      if (!key) continue;
      const t = calcPurchase(p);
      if (!map.has(key)) {
        map.set(key, { name: key, phone: p.phone || '', lots: 0, kg: 0, maunds: 0, total: 0, paid: 0, due: 0, varieties: new Set() });
      }
      const f = map.get(key);
      if (!f.phone && p.phone) f.phone = p.phone;
      f.lots += 1;
      f.kg += t.netKg;
      f.maunds += t.eqMaunds;
      f.total += t.paddyCost;
      f.paid += Number(p.paid) || 0;
      f.due += t.due;
      f.varieties.add(p.variety);
    }
    return [...map.values()].sort((a, b) => b.due - a.due || b.total - a.total);
  }

  function getBuyerLedgers() {
    const map = new Map();
    for (const s of state.sales) {
      const key = s.buyer.trim();
      if (!key) continue;
      const t = calcSale(s);
      if (!map.has(key)) {
        map.set(key, { name: key, phone: s.phone || '', lots: 0, kg: 0, maunds: 0, total: 0, received: 0, due: 0, varieties: new Set() });
      }
      const b = map.get(key);
      if (!b.phone && s.phone) b.phone = s.phone;
      b.lots += 1;
      b.kg += t.netKg;
      b.maunds += t.eqMaunds;
      b.total += t.grossSale;
      b.received += Number(s.received) || 0;
      b.due += t.due;
      b.varieties.add(s.variety);
    }
    return [...map.values()].sort((a, b) => b.due - a.due || b.total - a.total);
  }

  // Rendering
  function renderHeader() {
    const name = state.settings.businessName || 'ধানের হিসাব খাতা';
    $('headerBusinessName').textContent = name;
    $('bizName').value = state.settings.businessName || '';
    $('bizAddress').value = state.settings.address || '';
    $('bizPhone').value = state.settings.phone || '';
    $('defaultMaundKg').value = String(state.defaultMaundKg || 49);
  }

  function renderKPIs(sum) {
    const defKg = Number(state.defaultMaundKg) || 49;
    const stockMaunds = Math.max(0, sum.remainingKg) / defKg;
    const isProfit = sum.netProfitOnSold >= 0;

    const cards = [
      {
        label: 'মোট ধান ক্রয়',
        value: fmtMoney(sum.paddyBuyCost),
        sub: `${fmtNum(sum.buyMaunds, 1)} মন (${fmtNum(sum.buyKg, 0)} কেজি) • বাকি ${fmtMoney(sum.farmerDue)}`,
        color: 'var(--chart-buy)',
        tintValue: false
      },
      {
        label: 'মোট বিক্রয়',
        value: fmtMoney(sum.grossSales),
        sub: `${fmtNum(sum.sellMaunds, 1)} মন বিক্রি • পাওনা ${fmtMoney(sum.buyerDue)}`,
        color: 'var(--chart-sell)',
        tintValue: false
      },
      {
        label: 'মোট লেবার ও গাড়ি ভাড়া',
        value: fmtMoney(sum.totalExpenses),
        sub: `লেবার ${fmtMoney(sum.totalLabor)} • গাড়ি ${fmtMoney(sum.totalTransport)}`,
        color: 'var(--chart-exp)',
        tintValue: false
      },
      {
        label: 'বিক্রিত ধানে নিট মুনাফা',
        value: fmtMoney(sum.netProfitOnSold),
        sub: `গড় ${fmtMoney(sum.avgProfitPerMaund)}/মন • মজুদ ~${fmtNum(stockMaunds, 1)} মন`,
        color: isProfit ? 'var(--success)' : 'var(--danger)',
        tintValue: true
      }
    ];

    $('kpiGrid').innerHTML = cards.map((c) => `
      <div class="kpi-card">
        <div class="kpi-top">
          <span class="kpi-label">${c.label}</span>
          <span class="kpi-dot" style="background:${c.color}"></span>
        </div>
        <div class="kpi-value tabular" style="${c.tintValue ? `color:${c.color}` : ''}">${c.value}</div>
        <div class="kpi-sub tabular">${c.sub}</div>
      </div>
    `).join('');

    $('stockFooterNote').textContent =
      `গড় খরচ: ${fmtMoney(sum.avgCostPerKg * defKg)}/মন (${defKg} কেজি) • মজুদ মূল্য: ${fmtMoney(sum.stockValue)}`;
  }

  function renderChart(sum) {
    const isProfit = sum.netProfitOnSold >= 0;
    const badge = $('profitBadge');
    badge.className = 'badge ' + (isProfit ? 'badge-success' : 'badge-danger');
    badge.textContent = (isProfit ? 'নিট লাভ: ' : 'নিট লোকসান: ') + fmtMoney(sum.netProfitOnSold);

    const bars = [
      { label: 'ধান ক্রয়', value: sum.paddyBuyCost, color: 'var(--chart-buy)' },
      { label: 'লেবার+ভাড়া', value: sum.totalExpenses, color: 'var(--chart-exp)' },
      { label: 'মোট বিক্রয়', value: sum.grossSales, color: 'var(--chart-sell)' },
      { label: isProfit ? 'নিট মুনাফা' : 'নিট লোকসান', value: sum.netProfitOnSold, color: isProfit ? 'var(--chart-profit)' : 'var(--danger)' }
    ];

    const maxVal = Math.max(1, ...bars.map((b) => Math.abs(b.value)));
    const w = 520, h = 216, padL = 14, padR = 14, padT = 28, padB = 34;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;
    const colW = plotW / bars.length;
    const barW = Math.min(72, colW * 0.56);

    const barSvg = bars.map((b, i) => {
      const barH = Math.max(4, (Math.abs(b.value) / maxVal) * plotH);
      const x = padL + i * colW + (colW - barW) / 2;
      const y = padT + (plotH - barH);
      const cx = x + barW / 2;
      return `
        <g>
          <rect x="${x}" y="${y}" width="${barW}" height="${barH}" rx="7" fill="${b.color}" opacity="0.93"></rect>
          <text x="${cx}" y="${y - 8}" text-anchor="middle" font-size="12" font-weight="700" fill="var(--text)">${fmtMoney(b.value)}</text>
          <text x="${cx}" y="${h - 10}" text-anchor="middle" font-size="12" font-weight="500" fill="var(--text-muted)">${b.label}</text>
        </g>
      `;
    }).join('');

    $('barChartContainer').innerHTML = `
      <svg viewBox="0 0 ${w} ${h}" role="img" aria-label="ক্রয়, খরচ, বিক্রয় এবং মুনাফার চার্ট">
        <line x1="${padL}" y1="${padT + plotH * 0.5}" x2="${w - padR}" y2="${padT + plotH * 0.5}" stroke="var(--border)" stroke-dasharray="4 4"></line>
        <line x1="${padL}" y1="${padT + plotH}" x2="${w - padR}" y2="${padT + plotH}" stroke="var(--border-strong)"></line>
        ${barSvg}
      </svg>
    `;

    $('expenseBreakdown').innerHTML = `
      <div class="expense-item"><span>মোট লেবার খরচ</span><strong class="tabular">${fmtMoney(sum.totalLabor)}</strong></div>
      <div class="expense-item"><span>মোট গাড়ি ভাড়া</span><strong class="tabular">${fmtMoney(sum.totalTransport)}</strong></div>
      <div class="expense-item"><span>অন্যান্য খরচ</span><strong class="tabular">${fmtMoney(sum.buyOther)}</strong></div>
    `;
  }

  function renderOverviewLists() {
    const recent = [...state.purchases].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4);
    $('recentPurchases').innerHTML = recent.length
      ? recent.map((p) => {
          const t = calcPurchase(p);
          return `
            <div class="list-item">
              <div class="list-item-main">
                <div class="list-item-title">${esc(p.farmer)}</div>
                <div class="list-item-sub">${esc(p.date)} • ${esc(p.variety)} • ${fmtNum(t.eqMaunds, 1)} মন (${p.maundKg} কেজি/মন)</div>
              </div>
              <div class="list-item-right tabular">
                <div style="font-weight:700">${fmtMoney(t.paddyCost)}</div>
                <div class="list-item-sub" style="color:${t.due > 0 ? 'var(--danger)' : 'var(--success)'}">
                  ${t.due > 0 ? 'বাকি ' + fmtMoney(t.due) : 'পরিশোধিত'}
                </div>
              </div>
            </div>
          `;
        }).join('')
      : '<p class="card-subtitle">এখনো কোনো ধান ক্রয়ের হিসাব যোগ করা হয়নি।</p>';

    const dues = getFarmerLedgers().filter((f) => f.due > 0).slice(0, 4);
    $('topDues').innerHTML = dues.length
      ? dues.map((f) => `
          <div class="list-item">
            <div class="list-item-main">
              <div class="list-item-title">${esc(f.name)}</div>
              <div class="list-item-sub">${f.lots}টি লট • ${fmtNum(f.maunds, 1)} মন ধান</div>
            </div>
            <div class="list-item-right" style="display:flex;align-items:center;gap:8px;">
              <strong class="tabular" style="color:var(--danger)">${fmtMoney(f.due)}</strong>
              <button type="button" class="btn btn-sm no-print" data-pay-type="farmer" data-pay-name="${esc(f.name)}">পরিশোধ</button>
            </div>
          </div>
        `).join('')
      : '<p class="card-subtitle">বর্তমানে কোনো মালিকের বাকি নেই।</p>';
  }

  function renderPurchasesTable() {
    const q = ($('purchaseSearch').value || '').trim().toLowerCase();
    const list = [...state.purchases]
      .sort((a, b) => b.date.localeCompare(a.date))
      .filter((p) => !q ||
        p.farmer.toLowerCase().includes(q) ||
        p.variety.toLowerCase().includes(q) ||
        (p.note || '').toLowerCase().includes(q));

    $('purchaseCountLabel').textContent = `মোট এন্ট্রি: ${list.length}টি`;

    $('purchaseTableBody').innerHTML = list.length
      ? list.map((p) => {
          const t = calcPurchase(p);
          return `
            <tr>
              <td class="tabular" style="color:var(--text-muted);white-space:nowrap;">${esc(p.date)}</td>
              <td>
                <div style="font-weight:600;">${esc(p.farmer)}</div>
                ${p.note ? `<div style="font-size:0.74rem;color:var(--text-muted);">${esc(p.note)}</div>` : ''}
              </td>
              <td><span class="badge badge-info">${esc(p.variety)}</span></td>
              <td class="num">${fmtNum(t.eqMaunds, 2)} মন <span style="color:var(--text-muted);font-size:0.75rem;">(${p.maundKg} কেজি)</span></td>
              <td class="num">${fmtMoney(p.rate)}</td>
              <td class="num" style="font-weight:600;">${fmtMoney(t.paddyCost)}</td>
              <td class="num" style="color:var(--text-muted);">${fmtMoney(t.extraCost)}</td>
              <td class="num" style="font-weight:600;">${fmtMoney(t.costPerMaund)}</td>
              <td class="num" style="color:${t.due > 0 ? 'var(--danger)' : 'var(--success)'};font-weight:600;">
                ${t.due > 0 ? fmtMoney(t.due) : 'নগদ'}
              </td>
              <td class="actions-cell no-print">
                <button type="button" class="btn btn-sm" data-memo-type="purchase" data-id="${esc(p.id)}" title="মেমো দেখুন">মেমো</button>
                <button type="button" class="btn btn-sm" data-edit-purchase="${esc(p.id)}" title="সম্পাদনা">এডিট</button>
                <button type="button" class="btn btn-danger-ghost btn-sm" data-del-purchase="${esc(p.id)}" title="মুছুন">মুছুন</button>
              </td>
            </tr>
          `;
        }).join('')
      : '<tr><td colspan="10" class="empty-cell">কোনো ক্রয়ের তথ্য পাওয়া যায়নি।</td></tr>';
  }

  function renderSalesTable() {
    const q = ($('saleSearch').value || '').trim().toLowerCase();
    const list = [...state.sales]
      .sort((a, b) => b.date.localeCompare(a.date))
      .filter((s) => !q || s.buyer.toLowerCase().includes(q) || s.variety.toLowerCase().includes(q));

    const sum = getSummary();
    $('salesSummaryBadge').textContent = `মোট বিক্রি: ${fmtNum(sum.sellMaunds, 1)} মন • ${fmtMoney(sum.grossSales)}`;

    $('saleTableBody').innerHTML = list.length
      ? list.map((s) => {
          const t = calcSale(s);
          return `
            <tr>
              <td class="tabular" style="color:var(--text-muted);white-space:nowrap;">${esc(s.date)}</td>
              <td style="font-weight:600;">${esc(s.buyer)}</td>
              <td><span class="badge badge-info">${esc(s.variety)}</span></td>
              <td class="num">${fmtNum(t.eqMaunds, 2)} মন <span style="color:var(--text-muted);font-size:0.75rem;">(${s.maundKg} কেজি)</span></td>
              <td class="num">${fmtMoney(s.rate)}</td>
              <td class="num" style="font-weight:600;">${fmtMoney(t.grossSale)}</td>
              <td class="num" style="color:var(--text-muted);">${fmtMoney(t.expense)}</td>
              <td class="num" style="color:${t.due > 0 ? 'var(--warning)' : 'var(--success)'};font-weight:600;">
                ${t.due > 0 ? fmtMoney(t.due) : 'প্রাপ্ত'}
              </td>
              <td class="actions-cell no-print">
                <button type="button" class="btn btn-sm" data-memo-type="sale" data-id="${esc(s.id)}">মেমো</button>
                <button type="button" class="btn btn-sm" data-edit-sale="${esc(s.id)}">এডিট</button>
                <button type="button" class="btn btn-danger-ghost btn-sm" data-del-sale="${esc(s.id)}">মুছুন</button>
              </td>
            </tr>
          `;
        }).join('')
      : '<tr><td colspan="9" class="empty-cell">কোনো বিক্রয়ের তথ্য পাওয়া যায়নি।</td></tr>';
  }

  function renderLedgers() {
    const farmers = getFarmerLedgers();
    const buyers = getBuyerLedgers();

    $('farmerSuggestions').innerHTML = farmers.map((f) => `<option value="${esc(f.name)}"></option>`).join('');
    $('buyerSuggestions').innerHTML = buyers.map((b) => `<option value="${esc(b.name)}"></option>`).join('');

    const fq = ($('farmerSearch').value || '').trim().toLowerCase();
    const fFiltered = farmers.filter((f) => !fq || f.name.toLowerCase().includes(fq));

    $('farmerCards').innerHTML = fFiltered.length
      ? fFiltered.map((f) => {
          const pct = f.total > 0 ? Math.min(100, Math.round((f.paid / f.total) * 100)) : 100;
          return `
            <div class="ledger-card">
              <div class="ledger-head">
                <div>
                  <div class="ledger-name">${esc(f.name)}</div>
                  <div class="ledger-meta">${f.lots}টি লট • ${[...f.varieties].map(esc).join(', ')}${f.phone ? ' • ' + esc(f.phone) : ''}</div>
                </div>
                <span class="badge ${f.due > 0 ? 'badge-danger' : 'badge-success'}">${f.due > 0 ? 'বাকি আছে' : 'পরিশোধিত'}</span>
              </div>
              <div class="ledger-stats tabular">
                <div><span>মোট ধান</span><strong>${fmtNum(f.maunds, 1)} মন</strong></div>
                <div><span>মোট মূল্য</span><strong>${fmtMoney(f.total)}</strong></div>
                <div><span>বাকি</span><strong style="color:${f.due > 0 ? 'var(--danger)' : 'var(--success)'}">${fmtMoney(f.due)}</strong></div>
              </div>
              <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
              <div class="ledger-foot">
                <span style="color:var(--text-muted)">পরিশোধ: ${fmtMoney(f.paid)} (${pct}%)</span>
                ${f.due > 0 ? `<button type="button" class="btn btn-primary btn-sm no-print" data-pay-type="farmer" data-pay-name="${esc(f.name)}">বাকি পরিশোধ</button>` : ''}
              </div>
            </div>
          `;
        }).join('')
      : '<p class="card-subtitle">কোনো মালিক পাওয়া যায়নি।</p>';

    const bq = ($('buyerSearch').value || '').trim().toLowerCase();
    const bFiltered = buyers.filter((b) => !bq || b.name.toLowerCase().includes(bq));

    $('buyerCards').innerHTML = bFiltered.length
      ? bFiltered.map((b) => {
          const pct = b.total > 0 ? Math.min(100, Math.round((b.received / b.total) * 100)) : 100;
          return `
            <div class="ledger-card">
              <div class="ledger-head">
                <div>
                  <div class="ledger-name">${esc(b.name)}</div>
                  <div class="ledger-meta">${b.lots}টি বিক্রয় • ${[...b.varieties].map(esc).join(', ')}${b.phone ? ' • ' + esc(b.phone) : ''}</div>
                </div>
                <span class="badge ${b.due > 0 ? 'badge-warning' : 'badge-success'}">${b.due > 0 ? 'পাওনা আছে' : 'আদায়কৃত'}</span>
              </div>
              <div class="ledger-stats tabular">
                <div><span>মোট ধান</span><strong>${fmtNum(b.maunds, 1)} মন</strong></div>
                <div><span>মোট বিক্রয়</span><strong>${fmtMoney(b.total)}</strong></div>
                <div><span>বাকি পাওনা</span><strong style="color:${b.due > 0 ? 'var(--warning)' : 'var(--success)'}">${fmtMoney(b.due)}</strong></div>
              </div>
              <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
              <div class="ledger-foot">
                <span style="color:var(--text-muted)">প্রাপ্ত: ${fmtMoney(b.received)} (${pct}%)</span>
                ${b.due > 0 ? `<button type="button" class="btn btn-primary btn-sm no-print" data-pay-type="buyer" data-pay-name="${esc(b.name)}">পাওনা আদায়</button>` : ''}
              </div>
            </div>
          `;
        }).join('')
      : '<p class="card-subtitle">কোনো ক্রেতা পাওয়া যায়নি।</p>';
  }

  function updatePurchasePreview() {
    const t = calcPurchase({
      maundKg: $('pMaundKg').value,
      maunds: $('pMaunds').value,
      extraKg: $('pExtraKg').value,
      bagDeductionKg: $('pBagDeductionKg').value,
      rate: $('pRate').value,
      labor: $('pLabor').value,
      transport: $('pTransport').value,
      other: $('pOther').value
    });
    const paidRaw = $('pPaid').value;
    const paid = paidRaw === '' ? t.paddyCost : Math.min(t.paddyCost, Math.max(0, Number(paidRaw) || 0));
    const due = Math.max(0, t.paddyCost - paid);
    $('purchaseLivePreview').innerHTML = `
      <span>নিট ওজন: <strong class="tabular">${fmtNum(t.netKg, 1)} কেজি</strong> (${fmtNum(t.eqMaunds, 2)} মন)</span>
      <span>ধানের দাম: <strong class="tabular">${fmtMoney(t.paddyCost)}</strong></span>
      <span>খরচসহ/মন: <strong class="tabular">${fmtMoney(t.costPerMaund)}</strong></span>
      <span>বাকি: <strong class="tabular" style="color:${due > 0 ? 'var(--danger)' : 'var(--success)'}">${fmtMoney(due)}</strong></span>
    `;
  }

  function updateSalePreview() {
    const t = calcSale({
      maundKg: $('sMaundKg').value,
      maunds: $('sMaunds').value,
      extraKg: $('sExtraKg').value,
      rate: $('sRate').value,
      labor: $('sLabor').value,
      transport: $('sTransport').value
    });
    const recRaw = $('sReceived').value;
    const rec = recRaw === '' ? t.grossSale : Math.min(t.grossSale, Math.max(0, Number(recRaw) || 0));
    const due = Math.max(0, t.grossSale - rec);
    $('saleLivePreview').innerHTML = `
      <span>মোট ওজন: <strong class="tabular">${fmtNum(t.netKg, 1)} কেজি</strong> (${fmtNum(t.eqMaunds, 2)} মন)</span>
      <span>মোট বিক্রয়: <strong class="tabular">${fmtMoney(t.grossSale)}</strong></span>
      <span>খরচ বাদে প্রাপ্তি: <strong class="tabular">${fmtMoney(t.netSale)}</strong></span>
      <span>বাকি পাওনা: <strong class="tabular" style="color:${due > 0 ? 'var(--warning)' : 'var(--success)'}">${fmtMoney(due)}</strong></span>
    `;
  }

  function updateCalculator() {
    const mKg = Number($('calcMaundKg').value) || 49;
    const maunds = Number($('calcMaunds').value) || 0;
    const buyRate = Number($('calcBuyRate').value) || 0;
    const sellRate = Number($('calcSellRate').value) || 0;
    const labor = Number($('calcLabor').value) || 0;
    const transport = Number($('calcTransport').value) || 0;

    const totalKg = maunds * mKg;
    const buyTotal = maunds * buyRate;
    const expTotal = labor + transport;
    const allIn = buyTotal + expTotal;
    const sellTotal = maunds * sellRate;
    const profit = sellTotal - allIn;
    const costPerMaund = maunds > 0 ? allIn / maunds : 0;
    const profitPerMaund = maunds > 0 ? profit / maunds : 0;
    const color = profit >= 0 ? 'var(--success)' : 'var(--danger)';

    $('calcOutput').innerHTML = `
      <div class="calc-row"><span>মোট ওজন</span><strong class="tabular">${fmtNum(totalKg, 1)} কেজি (${fmtNum(maunds, 1)} মন × ${mKg})</strong></div>
      <div class="calc-row"><span>ধানের দাম + খরচ</span><strong class="tabular">${fmtMoney(buyTotal)} + ${fmtMoney(expTotal)}</strong></div>
      <div class="calc-row"><span>খরচসহ দর / মন</span><strong class="tabular">${fmtMoney(costPerMaund)}</strong></div>
      <div class="calc-row"><span>মোট বিক্রয়মূল্য</span><strong class="tabular">${fmtMoney(sellTotal)}</strong></div>
      <div class="calc-row calc-row-total">
        <span>${profit >= 0 ? 'আনুমানিক মুনাফা' : 'আনুমানিক লোকসান'}</span>
        <span class="tabular" style="color:${color}">${fmtMoney(profit)} (${fmtMoney(profitPerMaund)}/মন)</span>
      </div>
    `;
  }

  function renderAll() {
    renderHeader();
    const sum = getSummary();
    renderKPIs(sum);
    renderChart(sum);
    renderOverviewLists();
    renderPurchasesTable();
    renderSalesTable();
    renderLedgers();
    updatePurchasePreview();
    updateSalePreview();
    updateCalculator();
  }

  // Navigation
  function switchTab(tab) {
    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === tab);
    });
    document.querySelectorAll('[data-panel]').forEach((panel) => {
      panel.classList.toggle('hidden', panel.dataset.panel !== tab);
    });
  }

  // Forms reset / edit helpers
  function resetPurchaseForm() {
    $('pEditId').value = '';
    $('purchaseFormTitle').textContent = 'নতুন ধান ক্রয় এন্ট্রি';
    $('purchaseSubmitBtn').textContent = '+ ক্রয় হিসাব সংরক্ষণ করুন';
    $('cancelEditPurchaseBtn').classList.add('hidden');
    $('pDate').value = todayISO();
    $('pFarmer').value = '';
    $('pPhone').value = '';
    $('pMaundKg').value = String(state.defaultMaundKg || 49);
    $('pExtraKg').value = '0';
    $('pBags').value = '0';
    $('pBagDeductionKg').value = '0';
    $('pPaid').value = '';
    $('pNote').value = '';
    updatePurchasePreview();
  }

  function resetSaleForm() {
    $('sEditId').value = '';
    $('saleFormTitle').textContent = 'নতুন ধান বিক্রয় এন্ট্রি';
    $('saleSubmitBtn').textContent = '+ বিক্রয় হিসাব সংরক্ষণ করুন';
    $('cancelEditSaleBtn').classList.add('hidden');
    $('sDate').value = todayISO();
    $('sBuyer').value = '';
    $('sPhone').value = '';
    $('sMaundKg').value = String(state.defaultMaundKg || 49);
    $('sExtraKg').value = '0';
    $('sReceived').value = '';
    updateSalePreview();
  }

  function openEditPurchase(id) {
    const p = state.purchases.find((x) => x.id === id);
    if (!p) return;
    $('pEditId').value = p.id;
    $('pDate').value = p.date;
    $('pFarmer').value = p.farmer;
    $('pPhone').value = p.phone || '';
    $('pVariety').value = p.variety;
    $('pMaundKg').value = p.maundKg;
    $('pMaunds').value = p.maunds;
    $('pExtraKg').value = p.extraKg || 0;
    $('pBags').value = p.bags || 0;
    $('pBagDeductionKg').value = p.bagDeductionKg || 0;
    $('pRate').value = p.rate;
    $('pPaid').value = p.paid;
    $('pLabor').value = p.labor || 0;
    $('pTransport').value = p.transport || 0;
    $('pOther').value = p.other || 0;
    $('pNote').value = p.note || '';
    $('purchaseFormTitle').textContent = 'ক্রয় হিসাব সম্পাদনা';
    $('purchaseSubmitBtn').textContent = 'পরিবর্তন সংরক্ষণ করুন';
    $('cancelEditPurchaseBtn').classList.remove('hidden');
    updatePurchasePreview();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function openEditSale(id) {
    const s = state.sales.find((x) => x.id === id);
    if (!s) return;
    $('sEditId').value = s.id;
    $('sDate').value = s.date;
    $('sBuyer').value = s.buyer;
    $('sPhone').value = s.phone || '';
    $('sVariety').value = s.variety;
    $('sMaundKg').value = s.maundKg;
    $('sMaunds').value = s.maunds;
    $('sExtraKg').value = s.extraKg || 0;
    $('sRate').value = s.rate;
    $('sLabor').value = s.labor || 0;
    $('sTransport').value = s.transport || 0;
    $('sReceived').value = s.received;
    $('saleFormTitle').textContent = 'বিক্রয় হিসাব সম্পাদনা';
    $('saleSubmitBtn').textContent = 'পরিবর্তন সংরক্ষণ করুন';
    $('cancelEditSaleBtn').classList.remove('hidden');
    updateSalePreview();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // Payment / Collection Modal
  function openPayModal(type, name) {
    const list = type === 'farmer' ? getFarmerLedgers() : getBuyerLedgers();
    const party = list.find((x) => x.name === name);
    if (!party || party.due <= 0) return;

    payContext = { type, name };
    $('payModalTitle').textContent = type === 'farmer' ? 'মালিকের বাকি পরিশোধ' : 'ক্রেতার পাওনা আদায়';
    $('payModalInfo').innerHTML = `
      <div>নাম: <strong style="color:var(--text)">${esc(party.name)}</strong></div>
      <div>বর্তমান বাকি: <strong class="tabular" style="color:var(--danger)">${fmtMoney(party.due)}</strong></div>
    `;
    $('payAmountInput').value = Math.round(party.due);
    $('payModal').classList.remove('hidden');
    $('payAmountInput').focus();
  }

  function closePayModal() {
    payContext = null;
    $('payModal').classList.add('hidden');
  }

  function confirmPayment() {
    if (!payContext) return;
    let amount = Math.max(0, Number($('payAmountInput').value) || 0);
    if (amount <= 0) return;

    if (payContext.type === 'farmer') {
      const lots = state.purchases
        .filter((p) => p.farmer.trim() === payContext.name)
        .sort((a, b) => a.date.localeCompare(b.date));
      for (const lot of lots) {
        if (amount <= 0) break;
        const due = calcPurchase(lot).due;
        if (due > 0) {
          const pay = Math.min(due, amount);
          lot.paid = (Number(lot.paid) || 0) + pay;
          amount -= pay;
        }
      }
      showToast('মালিকের বাকি পরিশোধ সংরক্ষিত হয়েছে');
    } else {
      const lots = state.sales
        .filter((s) => s.buyer.trim() === payContext.name)
        .sort((a, b) => a.date.localeCompare(b.date));
      for (const lot of lots) {
        if (amount <= 0) break;
        const due = calcSale(lot).due;
        if (due > 0) {
          const rec = Math.min(due, amount);
          lot.received = (Number(lot.received) || 0) + rec;
          amount -= rec;
        }
      }
      showToast('ক্রেতার পাওনা আদায় সংরক্ষিত হয়েছে');
    }

    saveState();
    closePayModal();
    renderAll();
  }

  // Printable Memo Modal
  function openMemo(type, id) {
    const biz = state.settings;
    let html = '';

    if (type === 'purchase') {
      const p = state.purchases.find((x) => x.id === id);
      if (!p) return;
      const t = calcPurchase(p);
      html = `
        <div class="memo-head">
          <h4>${esc(biz.businessName || 'ধানের হিসাব খাতা')}</h4>
          <div>${esc(biz.address || '')}${biz.phone ? ' • ' + esc(biz.phone) : ''}</div>
          <div style="margin-top:4px;font-weight:700;">ক্রয় রসিদ / ক্যাশ মেমো</div>
        </div>
        <div class="memo-row"><span><strong>মালিক / কৃষক:</strong> ${esc(p.farmer)}</span><span><strong>তারিখ:</strong> ${esc(p.date)}</span></div>
        ${p.phone ? `<div class="memo-row"><span><strong>মোবাইল:</strong> ${esc(p.phone)}</span><span>${p.note ? esc(p.note) : ''}</span></div>` : ''}
        <table class="memo-table">
          <thead><tr><th>বিবরণ</th><th class="num">ওজন</th><th class="num">দর/মন</th><th class="num">টাকা</th></tr></thead>
          <tbody>
            <tr>
              <td>${esc(p.variety)} ধান (${p.maundKg} কেজি/মন)${p.bagDeductionKg ? `<br/><small>বস্তা বাদ: ${p.bagDeductionKg} কেজি</small>` : ''}</td>
              <td class="num">${fmtNum(t.eqMaunds, 2)} মন<br/><small>${fmtNum(t.netKg, 1)} কেজি</small></td>
              <td class="num">${fmtMoney(p.rate)}</td>
              <td class="num">${fmtMoney(t.paddyCost)}</td>
            </tr>
          </tbody>
        </table>
        <div class="memo-row"><span>নগদ পরিশোধ</span><strong>${fmtMoney(p.paid)}</strong></div>
        <div class="memo-row memo-total"><span>মালিকের বাকি</span><span>${fmtMoney(t.due)}</span></div>
        <div style="margin-top:26px;display:flex;justify-content:space-between;font-size:0.78rem;">
          <span>মালিকের স্বাক্ষর</span><span>ক্রেতার স্বাক্ষর</span>
        </div>
      `;
    } else {
      const s = state.sales.find((x) => x.id === id);
      if (!s) return;
      const t = calcSale(s);
      html = `
        <div class="memo-head">
          <h4>${esc(biz.businessName || 'ধানের হিসাব খাতা')}</h4>
          <div>${esc(biz.address || '')}${biz.phone ? ' • ' + esc(biz.phone) : ''}</div>
          <div style="margin-top:4px;font-weight:700;">বিক্রয় রসিদ / ক্যাশ মেমো</div>
        </div>
        <div class="memo-row"><span><strong>ক্রেতা / মিল:</strong> ${esc(s.buyer)}</span><span><strong>তারিখ:</strong> ${esc(s.date)}</span></div>
        ${s.phone ? `<div class="memo-row"><span><strong>মোবাইল:</strong> ${esc(s.phone)}</span><span></span></div>` : ''}
        <table class="memo-table">
          <thead><tr><th>বিবরণ</th><th class="num">ওজন</th><th class="num">দর/মন</th><th class="num">টাকা</th></tr></thead>
          <tbody>
            <tr>
              <td>${esc(s.variety)} ধান (${s.maundKg} কেজি/মন)</td>
              <td class="num">${fmtNum(t.eqMaunds, 2)} মন<br/><small>${fmtNum(t.netKg, 1)} কেজি</small></td>
              <td class="num">${fmtMoney(s.rate)}</td>
              <td class="num">${fmtMoney(t.grossSale)}</td>
            </tr>
          </tbody>
        </table>
        <div class="memo-row"><span>প্রাপ্ত টাকা</span><strong>${fmtMoney(s.received)}</strong></div>
        <div class="memo-row memo-total"><span>বাকি পাওনা</span><span>${fmtMoney(t.due)}</span></div>
        <div style="margin-top:26px;display:flex;justify-content:space-between;font-size:0.78rem;">
          <span>ক্রেতার স্বাক্ষর</span><span>বিক্রেতার স্বাক্ষর</span>
        </div>
      `;
    }

    $('memoContent').innerHTML = html;
    $('memoModal').classList.remove('hidden');
  }

  function closeMemo() {
    $('memoModal').classList.add('hidden');
    document.body.classList.remove('printing-memo');
  }

  // Export CSV / JSON
  function exportCSV() {
    const csvEsc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = [
      ['ধরন', 'তারিখ', 'মালিক/ক্রেতা', 'মোবাইল', 'ধানের জাত', 'মনের ওজন(কেজি)', 'মোট মন', 'নিট কেজি', 'দর/মন', 'ধানের মূল্য', 'লেবার', 'গাড়ি ভাড়া', 'অন্যান্য', 'পরিশোধ/প্রাপ্ত', 'বাকি', 'মন্তব্য'].join(',')
    ];
    for (const p of state.purchases) {
      const t = calcPurchase(p);
      rows.push(['ক্রয়', p.date, csvEsc(p.farmer), csvEsc(p.phone), csvEsc(p.variety), p.maundKg, t.eqMaunds.toFixed(2), t.netKg.toFixed(1), p.rate, Math.round(t.paddyCost), p.labor || 0, p.transport || 0, p.other || 0, Math.round(p.paid || 0), Math.round(t.due), csvEsc(p.note)].join(','));
    }
    for (const s of state.sales) {
      const t = calcSale(s);
      rows.push(['বিক্রয়', s.date, csvEsc(s.buyer), csvEsc(s.phone), csvEsc(s.variety), s.maundKg, t.eqMaunds.toFixed(2), t.netKg.toFixed(1), s.rate, Math.round(t.grossSale), s.labor || 0, s.transport || 0, 0, Math.round(s.received || 0), Math.round(t.due), ''].join(','));
    }
    const blob = new Blob(['\uFEFF' + rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    downloadBlob(blob, `dhaner_hisab_${todayISO()}.csv`);
    showToast('CSV ফাইল ডাউনলোড হয়েছে');
  }

  function exportJSON() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    downloadBlob(blob, `dhaner_hisab_backup_${todayISO()}.json`);
    showToast('ব্যাকআপ ফাইল ডাউনলোড হয়েছে');
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  // Event Binding
  function bindEvents() {
    // Tabs
    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });
    document.querySelectorAll('[data-goto]').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.goto));
    });

    // Theme
    $('themeToggleBtn').addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme');
      applyTheme(current === 'dark' ? 'light' : 'dark');
    });

    // Default maund weight
    $('defaultMaundKg').addEventListener('change', (e) => {
      const val = Number(e.target.value) || 49;
      state.defaultMaundKg = val;
      $('pMaundKg').value = String(val);
      $('sMaundKg').value = String(val);
      $('calcMaundKg').value = String(val);
      saveState();
      renderAll();
      showToast(`ডিফল্ট মন ${val} কেজি সেট করা হয়েছে`);
    });

    // Live previews & calculator
    ['calcMaundKg', 'calcMaunds', 'calcBuyRate', 'calcSellRate', 'calcLabor', 'calcTransport'].forEach((id) => {
      $(id).addEventListener('input', updateCalculator);
    });
    ['pMaundKg', 'pMaunds', 'pExtraKg', 'pBagDeductionKg', 'pRate', 'pPaid', 'pLabor', 'pTransport', 'pOther'].forEach((id) => {
      $(id).addEventListener('input', updatePurchasePreview);
    });
    ['sMaundKg', 'sMaunds', 'sExtraKg', 'sRate', 'sLabor', 'sTransport', 'sReceived'].forEach((id) => {
      $(id).addEventListener('input', updateSalePreview);
    });

    // Search filters
    $('purchaseSearch').addEventListener('input', renderPurchasesTable);
    $('saleSearch').addEventListener('input', renderSalesTable);
    $('farmerSearch').addEventListener('input', renderLedgers);
    $('buyerSearch').addEventListener('input', renderLedgers);

    // Purchase form submit
    $('purchaseForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const editId = $('pEditId').value;
      const entry = {
        id: editId || 'p' + Date.now(),
        date: $('pDate').value || todayISO(),
        farmer: $('pFarmer').value.trim(),
        phone: $('pPhone').value.trim(),
        variety: $('pVariety').value,
        maundKg: Number($('pMaundKg').value) || 49,
        maunds: Number($('pMaunds').value) || 0,
        extraKg: Number($('pExtraKg').value) || 0,
        bags: Number($('pBags').value) || 0,
        bagDeductionKg: Number($('pBagDeductionKg').value) || 0,
        rate: Number($('pRate').value) || 0,
        labor: Number($('pLabor').value) || 0,
        transport: Number($('pTransport').value) || 0,
        other: Number($('pOther').value) || 0,
        note: $('pNote').value.trim(),
        paid: 0
      };
      const t = calcPurchase(entry);
      const paidRaw = $('pPaid').value;
      entry.paid = paidRaw === '' ? t.paddyCost : Math.min(t.paddyCost, Math.max(0, Number(paidRaw) || 0));

      if (editId) {
        const idx = state.purchases.findIndex((p) => p.id === editId);
        if (idx !== -1) state.purchases[idx] = entry;
        showToast('ক্রয় হিসাব আপডেট হয়েছে');
      } else {
        state.purchases.push(entry);
        showToast('নতুন ক্রয় হিসাব সংরক্ষিত হয়েছে');
      }
      saveState();
      resetPurchaseForm();
      renderAll();
    });

    $('cancelEditPurchaseBtn').addEventListener('click', resetPurchaseForm);

    // Sale form submit
    $('saleForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const editId = $('sEditId').value;
      const entry = {
        id: editId || 's' + Date.now(),
        date: $('sDate').value || todayISO(),
        buyer: $('sBuyer').value.trim(),
        phone: $('sPhone').value.trim(),
        variety: $('sVariety').value,
        maundKg: Number($('sMaundKg').value) || 49,
        maunds: Number($('sMaunds').value) || 0,
        extraKg: Number($('sExtraKg').value) || 0,
        rate: Number($('sRate').value) || 0,
        labor: Number($('sLabor').value) || 0,
        transport: Number($('sTransport').value) || 0,
        received: 0
      };
      const t = calcSale(entry);
      const recRaw = $('sReceived').value;
      entry.received = recRaw === '' ? t.grossSale : Math.min(t.grossSale, Math.max(0, Number(recRaw) || 0));

      if (editId) {
        const idx = state.sales.findIndex((s) => s.id === editId);
        if (idx !== -1) state.sales[idx] = entry;
        showToast('বিক্রয় হিসাব আপডেট হয়েছে');
      } else {
        state.sales.push(entry);
        showToast('নতুন বিক্রয় হিসাব সংরক্ষিত হয়েছে');
      }
      saveState();
      resetSaleForm();
      renderAll();
    });

    $('cancelEditSaleBtn').addEventListener('click', resetSaleForm);

    // Settings form
    $('settingsForm').addEventListener('submit', (e) => {
      e.preventDefault();
      state.settings = {
        businessName: $('bizName').value.trim() || 'ধানের হিসাব খাতা',
        address: $('bizAddress').value.trim(),
        phone: $('bizPhone').value.trim()
      };
      saveState();
      renderHeader();
      showToast('প্রতিষ্ঠানের তথ্য সংরক্ষিত হয়েছে');
    });

    // Delegated click actions (safe against special chars in names)
    document.addEventListener('click', (e) => {
      const btn = e.target.closest('button');
      if (!btn) return;

      if (btn.dataset.payType && btn.dataset.payName) {
        openPayModal(btn.dataset.payType, btn.dataset.payName);
      } else if (btn.dataset.memoType && btn.dataset.id) {
        openMemo(btn.dataset.memoType, btn.dataset.id);
      } else if (btn.dataset.editPurchase) {
        openEditPurchase(btn.dataset.editPurchase);
      } else if (btn.dataset.delPurchase) {
        if (confirm('এই ক্রয় হিসাবটি মুছে ফেলতে চান?')) {
          state.purchases = state.purchases.filter((p) => p.id !== btn.dataset.delPurchase);
          saveState();
          renderAll();
          showToast('ক্রয় হিসাব মুছে ফেলা হয়েছে');
        }
      } else if (btn.dataset.editSale) {
        openEditSale(btn.dataset.editSale);
      } else if (btn.dataset.delSale) {
        if (confirm('এই বিক্রয় হিসাবটি মুছে ফেলতে চান?')) {
          state.sales = state.sales.filter((s) => s.id !== btn.dataset.delSale);
          saveState();
          renderAll();
          showToast('বিক্রয় হিসাব মুছে ফেলা হয়েছে');
        }
      }
    });

    // Modals
    $('closePayModal').addEventListener('click', closePayModal);
    $('cancelPayBtn').addEventListener('click', closePayModal);
    $('confirmPayBtn').addEventListener('click', confirmPayment);
    $('payModal').addEventListener('click', (e) => { if (e.target === $('payModal')) closePayModal(); });

    $('closeMemoModal').addEventListener('click', closeMemo);
    $('cancelMemoBtn').addEventListener('click', closeMemo);
    $('printMemoBtn').addEventListener('click', () => {
      document.body.classList.add('printing-memo');
      window.print();
      setTimeout(() => document.body.classList.remove('printing-memo'), 400);
    });
    $('memoModal').addEventListener('click', (e) => { if (e.target === $('memoModal')) closeMemo(); });

    // Exports & Backup
    $('exportCsvBtn').addEventListener('click', exportCSV);
    $('printReportBtn').addEventListener('click', () => {
      document.body.classList.remove('printing-memo');
      window.print();
    });
    $('exportJsonBtn').addEventListener('click', exportJSON);

    $('importJsonInput').addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const imported = JSON.parse(String(reader.result));
          if (!imported || !Array.isArray(imported.purchases) || !Array.isArray(imported.sales)) {
            throw new Error('Invalid format');
          }
          state = {
            settings: { ...DEFAULT_DATA.settings, ...(imported.settings || {}) },
            defaultMaundKg: Number(imported.defaultMaundKg) || 49,
            purchases: imported.purchases,
            sales: imported.sales
          };
          saveState();
          renderAll();
          showToast('ব্যাকআপ সফলভাবে রিস্টোর হয়েছে');
        } catch (err) {
          showToast('ভুল ব্যাকআপ ফাইল! রিস্টোর করা যায়নি');
        }
      };
      reader.readAsText(file);
      e.target.value = '';
    });

    $('resetDemoBtn').addEventListener('click', () => {
      if (confirm('নমুনা ডাটা ফিরিয়ে আনলে বর্তমান ডাটা পরিবর্তন হবে। নিশ্চিত?')) {
        state = structuredClone(DEFAULT_DATA);
        saveState();
        resetPurchaseForm();
        resetSaleForm();
        renderAll();
        showToast('নমুনা ডাটা ফিরিয়ে আনা হয়েছে');
      }
    });

    $('clearAllBtn').addEventListener('click', () => {
      if (confirm('সকল ক্রয়-বিক্রয়ের হিসাব স্থায়ীভাবে মুছে নতুন করে শুরু করতে চান?')) {
        state = {
          settings: state.settings,
          defaultMaundKg: state.defaultMaundKg,
          purchases: [],
          sales: []
        };
        saveState();
        resetPurchaseForm();
        resetSaleForm();
        renderAll();
        showToast('সকল হিসাব মুছে পরিষ্কার করা হয়েছে');
      }
    });
  }

  // Init
  initTheme();
  $('pDate').value = todayISO();
  $('sDate').value = todayISO();
  $('pMaundKg').value = String(state.defaultMaundKg || 49);
  $('sMaundKg').value = String(state.defaultMaundKg || 49);
  $('calcMaundKg').value = String(state.defaultMaundKg || 49);
  bindEvents();
  renderAll();
})();
