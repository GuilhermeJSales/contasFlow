/**
 * ContasFlow - Sistema de Gestão de Dívidas, Contas Fixas e Pagamentos
 * Vanilla JavaScript (HTML5 + CSS3 + JS)
 */

(function () {
  'use strict';

  // Chaves de armazenamento LocalStorage
  const STORAGE_KEY_BILLS = 'contasflow_bills_v2';
  const STORAGE_KEY_FIXED = 'contasflow_fixed_v2';
  const STORAGE_KEY_HISTORY = 'contasflow_history_v2';
  const THEME_KEY = 'contasflow_theme_pref';
  const VIEW_KEY = 'contasflow_view_mode';

  // Configurações e Ícones por Categoria e Tipo
  const PRESET_ICONS = {
    'Enel': { icon: 'fa-bolt', color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.15)' },
    'Claro': { icon: 'fa-wifi', color: '#f43f5e', bg: 'rgba(244, 63, 94, 0.15)' },
    'Gás': { icon: 'fa-fire-burner', color: '#a855f7', bg: 'rgba(168, 85, 247, 0.15)' },
    'Condomínio': { icon: 'fa-building', color: '#3b82f6', bg: 'rgba(59, 130, 246, 0.15)' },
    'Seguro do Carro': { icon: 'fa-shield-halved', color: '#10b981', bg: 'rgba(16, 185, 129, 0.15)' },
    'Água/Saneamento': { icon: 'fa-droplet', color: '#06b6d4', bg: 'rgba(6, 182, 212, 0.15)' },
    'Outro': { icon: 'fa-receipt', color: '#94a3b8', bg: 'rgba(148, 163, 184, 0.15)' }
  };

  const CATEGORIES = {
    'Cartão de Crédito': { icon: 'fa-credit-card', color: '#8b5cf6', bg: 'rgba(139, 92, 246, 0.15)' },
    'Moradia': { icon: 'fa-house', color: '#3b82f6', bg: 'rgba(59, 130, 246, 0.15)' },
    'Serviços': { icon: 'fa-bolt', color: '#06b6d4', bg: 'rgba(6, 182, 212, 0.15)' },
    'Empréstimo/Financiamento': { icon: 'fa-car', color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.15)' },
    'Transporte': { icon: 'fa-gas-pump', color: '#ec4899', bg: 'rgba(236, 72, 153, 0.15)' },
    'Saúde': { icon: 'fa-notes-medical', color: '#10b981', bg: 'rgba(16, 185, 129, 0.15)' },
    'Educação': { icon: 'fa-graduation-cap', color: '#6366f1', bg: 'rgba(99, 102, 241, 0.15)' },
    'Lazer': { icon: 'fa-film', color: '#f43f5e', bg: 'rgba(244, 63, 94, 0.15)' },
    'Outros': { icon: 'fa-tags', color: '#94a3b8', bg: 'rgba(148, 163, 184, 0.15)' }
  };

  // Estado Geral da Aplicação
  let state = {
    activeTab: 'tab-debts', // 'tab-debts' | 'tab-fixed' | 'tab-history'
    bills: [],              // Dívidas parceladas com abatimento
    fixedBills: [],         // Contas fixas mensais ativas
    historyRecords: [],     // Histórico geral de pagamentos realizados
    currentFilter: 'all',
    currentCategory: 'all',
    currentSort: 'dueDate-asc',
    searchTerm: '',
    historyTypeFilter: 'all',
    historySearchTerm: '',
    viewMode: 'grid',
    activeBillForPayment: null,
    activeBillForHistory: null,
    activeBillForPurchases: null,
    editingPurchases: [],
    activeFixedForPayment: null,
    confirmActionCallback: null
  };

  // Utilitários de Formatação
  function formatMoney(value) {
    const num = Number(value) || 0;
    return num.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }

  function formatDateBR(dateStr) {
    if (!dateStr) return '-';
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('pt-BR');
  }

  function getTodayDateISO() {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  function addOneMonthToDate(dateStr) {
    if (!dateStr) return getTodayDateISO();
    const [y, m, d] = dateStr.split('-').map(Number);
    const date = new Date(y, m - 1, d);
    date.setMonth(date.getMonth() + 1);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  function getNextMonthlyDueDate(dateStr) {
    const [year, month, day] = dateStr.split('-').map(Number);
    const nextMonth = new Date(year, month, 1);
    const lastDayOfNextMonth = new Date(nextMonth.getFullYear(), nextMonth.getMonth() + 1, 0).getDate();
    const nextDay = String(Math.min(day, lastDayOfNextMonth)).padStart(2, '0');
    const nextYear = nextMonth.getFullYear();
    const nextMonthNumber = String(nextMonth.getMonth() + 1).padStart(2, '0');
    return `${nextYear}-${nextMonthNumber}-${nextDay}`;
  }

  function advanceCreditCardDueDate(bill) {
    if (bill.category !== 'Cartão de Crédito' || !bill.dueDate) return false;
    bill.dueDate = getNextMonthlyDueDate(bill.dueDate);
    return true;
  }

  function generateId() {
    return 'id_' + Date.now() + '_' + Math.random().toString(36).substring(2, 9);
  }

  function escapeHTML(str) {
    if (!str) return '';
    return str.toString()
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  // Notificações Toast
  function showToast(message, type = 'info') {
    const icons = {
      success: 'fa-circle-check',
      warning: 'fa-triangle-exclamation',
      error: 'fa-circle-xmark',
      info: 'fa-circle-info'
    };

    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
      <i class="fa-solid ${icons[type] || 'fa-circle-info'}"></i>
      <span>${message}</span>
    `;

    container.appendChild(toast);

    setTimeout(() => {
      toast.style.animation = 'toastFadeOut 0.3s forwards';
      setTimeout(() => toast.remove(), 300);
    }, 4000);
  }

  // Persistência em LocalStorage
  function saveToLocalStorage() {
    try {
      localStorage.setItem(STORAGE_KEY_BILLS, JSON.stringify(state.bills));
      localStorage.setItem(STORAGE_KEY_FIXED, JSON.stringify(state.fixedBills));
      localStorage.setItem(STORAGE_KEY_HISTORY, JSON.stringify(state.historyRecords));
    } catch (e) {
      console.error('Erro ao salvar no LocalStorage:', e);
      showToast('Erro ao salvar no armazenamento local.', 'error');
    }
  }

  function loadFromLocalStorage() {
    try {
      const billsData = localStorage.getItem(STORAGE_KEY_BILLS);
      state.bills = billsData ? JSON.parse(billsData) : [];

      const fixedData = localStorage.getItem(STORAGE_KEY_FIXED);
      state.fixedBills = fixedData ? JSON.parse(fixedData) : [];

      const historyData = localStorage.getItem(STORAGE_KEY_HISTORY);
      state.historyRecords = historyData ? JSON.parse(historyData) : [];
    } catch (e) {
      console.error('Erro ao carregar do LocalStorage:', e);
      state.bills = [];
      state.fixedBills = [];
      state.historyRecords = [];
    }
  }

  // Gestão de Tema (Dark / Light)
  function initTheme() {
    const savedTheme = localStorage.getItem(THEME_KEY) || 'theme-dark';
    document.body.className = savedTheme;
    updateThemeIcon(savedTheme);
  }

  function updateThemeIcon(theme) {
    const icon = document.getElementById('theme-icon');
    const btn = document.getElementById('theme-toggle-btn');
    if (theme === 'theme-light') {
      icon.className = 'fa-solid fa-moon';
      btn.title = 'Alternar para Modo Escuro';
    } else {
      icon.className = 'fa-solid fa-sun';
      btn.title = 'Alternar para Modo Claro';
    }
  }

  function toggleTheme() {
    const isDark = document.body.classList.contains('theme-dark');
    const newTheme = isDark ? 'theme-light' : 'theme-dark';
    document.body.className = newTheme;
    localStorage.setItem(THEME_KEY, newTheme);
    updateThemeIcon(newTheme);
  }

  // Navegação entre Abas
  function switchTab(tabId) {
    state.activeTab = tabId;

    // Atualiza botões da barra de navegação
    document.querySelectorAll('.nav-tab').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === tabId);
    });

    // Alterna visibilidade dos painéis
    document.querySelectorAll('.tab-pane').forEach(pane => {
      pane.style.display = pane.id === tabId ? 'flex' : 'none';
      if (pane.id === tabId) pane.classList.add('active');
    });

    // Atualiza o botão principal de criação no topo
    const mainAddBtn = document.getElementById('main-add-action-btn');
    const mainAddLabel = document.getElementById('main-add-action-label');

    if (tabId === 'tab-fixed') {
      mainAddLabel.textContent = 'Nova Conta Fixa';
      mainAddBtn.style.display = 'inline-flex';
    } else if (tabId === 'tab-debts') {
      mainAddLabel.textContent = 'Nova Dívida';
      mainAddBtn.style.display = 'inline-flex';
    } else {
      mainAddBtn.style.display = 'none'; // Na aba de histórico, oculta
    }

    renderAll();
  }

  // Métricas Individuais de uma Compra do Cartão de Crédito
  function getPurchaseMetrics(p, closingDay) {
    const totalAmount = Number(p.totalAmount) || 0;
    const installmentsCount = Math.max(1, parseInt(p.installmentsCount) || 1);
    const paidInstallments = Math.min(installmentsCount, Math.max(0, parseInt(p.paidInstallments) || 0));
    const remainingInstallments = Math.max(0, installmentsCount - paidInstallments);
    const installmentAmount = p.installmentAmount ? Number(p.installmentAmount) : (totalAmount / installmentsCount);
    const paidAmount = paidInstallments * installmentAmount;
    const remainingAmount = Math.max(0, remainingInstallments * installmentAmount);
    const isCompleted = remainingInstallments === 0;
    const currentMonth = getTodayDateISO().slice(0, 7);
    let paidThisMonth = false;
    let currentClosingDay = null;
    const configuredClosingDay = Number(closingDay);
    if (Number.isInteger(configuredClosingDay) && configuredClosingDay >= 1 && configuredClosingDay <= 31) {
      const [year, month] = currentMonth.split('-').map(Number);
      const lastDayOfMonth = new Date(year, month, 0).getDate();
      currentClosingDay = Math.min(configuredClosingDay, lastDayOfMonth);
    }

    if (p.lastInstallmentPaidInvoiceMonth === currentMonth) {
      paidThisMonth = true;
    } else if (p.lastInstallmentPaidDate && p.lastInstallmentPaidDate.slice(0, 7) === currentMonth) {
      if (currentClosingDay !== null) {
        const lastPaidDay = Number(p.lastInstallmentPaidDate.slice(8, 10));
        paidThisMonth = lastPaidDay >= currentClosingDay;
      } else {
        paidThisMonth = true;
      }
    }

    const purchaseDate = p.purchaseDate || (p.createdAt ? p.createdAt.slice(0, 10) : '');
    const purchaseAfterCurrentClosing = currentClosingDay !== null &&
      purchaseDate.slice(0, 7) === currentMonth &&
      Number(purchaseDate.slice(8, 10)) > currentClosingDay;
    const monthAmount = remainingInstallments > 0 && !paidThisMonth && !purchaseAfterCurrentClosing
      ? installmentAmount
      : 0;
    const percentPaid = Math.min(100, Math.round((paidInstallments / installmentsCount) * 100));

    return {
      totalAmount,
      installmentsCount,
      paidInstallments,
      remainingInstallments,
      installmentAmount,
      paidAmount,
      remainingAmount,
      isCompleted,
      monthAmount,
      percentPaid
    };
  }

  // Métricas Consolidadas das Compras de um Cartão de Crédito
  function getCreditCardMetrics(bill) {
    const isCreditCard = bill && bill.category === 'Cartão de Crédito';
    const purchases = (bill && Array.isArray(bill.purchases)) ? bill.purchases : [];

    if (!isCreditCard || purchases.length === 0) {
      return {
        isCreditCard,
        hasPurchases: false,
        purchasesCount: 0,
        activePurchasesCount: 0,
        purchasesTotal: 0,
        monthAmount: 0,
        nextMonthAmount: null,
        paidTotal: 0,
        remainingTotal: 0,
        percentPaid: 0,
        purchases: []
      };
    }

    let purchasesTotal = 0;
    let monthAmount = 0;
    let nextMonthAmount = 0;
    let paidTotal = 0;
    let remainingTotal = 0;
    let activePurchasesCount = 0;

    const mappedPurchases = purchases.map(p => {
      const pm = getPurchaseMetrics(p, bill.closingDay);
      purchasesTotal += pm.totalAmount;
      monthAmount += pm.monthAmount;
      if (pm.remainingInstallments > (pm.monthAmount > 0 ? 1 : 0)) {
        nextMonthAmount += pm.installmentAmount;
      }
      paidTotal += pm.paidAmount;
      remainingTotal += pm.remainingAmount;
      if (!pm.isCompleted) activePurchasesCount++;
      return { ...p, metrics: pm };
    });

    const percentPaid = purchasesTotal > 0 ? Math.min(100, Math.round((paidTotal / purchasesTotal) * 100)) : 0;

    const currentMonth = getTodayDateISO().slice(0, 7);
    const invoicePaidAmount = (Array.isArray(bill.payments) ? bill.payments : [])
      .filter(payment => payment.invoiceMonth === currentMonth)
      .reduce((sum, payment) => sum + (Number(payment.amount) || 0), 0);
    monthAmount = Math.max(0, monthAmount - invoicePaidAmount);
    paidTotal += invoicePaidAmount;
    remainingTotal = Math.max(0, remainingTotal - invoicePaidAmount);

    return {
      isCreditCard: true,
      hasPurchases: true,
      purchasesCount: purchases.length,
      activePurchasesCount,
      purchasesTotal,
      monthAmount,
      nextMonthAmount,
      paidTotal,
      remainingTotal,
      percentPaid,
      purchases: mappedPurchases
    };
  }

  function completeCreditCardInvoice(bill, paymentDate) {
    const invoiceMonth = paymentDate.slice(0, 7);
    bill.purchases.forEach(p => {
      const pm = getPurchaseMetrics(p, bill.closingDay);
      if (pm.monthAmount > 0) {
        p.paidInstallments = pm.paidInstallments + 1;
        p.lastInstallmentPaidDate = paymentDate;
        p.lastInstallmentPaidInvoiceMonth = invoiceMonth;
      }
    });

    bill.payments.forEach(payment => {
      if (payment.invoiceMonth === invoiceMonth) delete payment.invoiceMonth;
    });

    return advanceCreditCardDueDate(bill);
  }

  // Métricas de Dívidas
  function getBillMetrics(bill) {
    const cardMetrics = getCreditCardMetrics(bill);
    const payments = Array.isArray(bill.payments) ? bill.payments : [];

    let totalAmount, totalPaid, remainingAmount, percentPaid, paymentsCount;

    if (cardMetrics.hasPurchases) {
      // Para cartão com compras cadastradas: usar métricas das parcelas como fonte autoritativa
      totalAmount = cardMetrics.purchasesTotal;
      totalPaid = cardMetrics.paidTotal;
      remainingAmount = Math.max(0, cardMetrics.remainingTotal);
      percentPaid = cardMetrics.percentPaid;
      paymentsCount = cardMetrics.purchases.filter(p => p.metrics && p.metrics.paidInstallments > 0).length;
    } else {
      // Dívida comum ou cartão sem compras: usar array de pagamentos
      totalAmount = Number(bill.totalAmount) || 0;
      const paymentsPaid = payments.reduce((acc, p) => acc + (Number(p.amount) || 0), 0);
      totalPaid = paymentsPaid;
      remainingAmount = Math.max(0, totalAmount - totalPaid);
      percentPaid = totalAmount > 0 ? Math.min(100, Math.round((totalPaid / totalAmount) * 100)) : 0;
      paymentsCount = payments.length;
    }

    const today = getTodayDateISO();
    const isPaid = remainingAmount <= 0.009;
    const isOverdue = !isPaid && bill.dueDate && bill.dueDate < today;
    const isToday = !isPaid && bill.dueDate === today;

    let status = 'pending';
    let statusLabel = 'A Vencer';

    if (isPaid) {
      status = 'paid';
      statusLabel = '100% Quitado';
    } else if (isOverdue) {
      status = 'overdue';
      statusLabel = 'Vencida';
    } else if (totalPaid > 0) {
      status = 'partial';
      statusLabel = 'Parcial';
    } else {
      status = 'pending';
      statusLabel = isToday ? 'Vence Hoje' : 'A Vencer';
    }

    return {
      totalAmount,
      totalPaid,
      remainingAmount,
      percentPaid,
      isPaid,
      isOverdue,
      isToday,
      status,
      statusLabel,
      paymentsCount,
      payments,
      cardMetrics
    };
  }

  // Atualização dos Painéis de Métricas
  function updateBadgesAndTotals() {
    // 1. Dívidas
    let debtsTotal = 0;
    let debtsPaid = 0;
    let debtsRemaining = 0;
    let debtsOverdue = 0;
    let debtsPendingCount = 0;
    let debtsOverdueCount = 0;
    let debtsPaymentsCount = 0;

    state.bills.forEach(bill => {
      const m = getBillMetrics(bill);
      debtsTotal += m.totalAmount;
      debtsPaid += m.totalPaid;
      debtsRemaining += m.remainingAmount;
      debtsPaymentsCount += m.paymentsCount;

      if (!m.isPaid) debtsPendingCount++;
      if (m.isOverdue) {
        debtsOverdue += m.remainingAmount;
        debtsOverdueCount++;
      }
    });

    const globalPercent = debtsTotal > 0 ? Math.min(100, Math.round((debtsPaid / debtsTotal) * 100)) : 0;

    document.getElementById('stat-total-amount').textContent = formatMoney(debtsTotal);
    document.getElementById('stat-count-total').textContent = `${state.bills.length} dívidas cadastradas`;
    document.getElementById('stat-total-paid').textContent = formatMoney(debtsPaid);
    document.getElementById('stat-paid-percentage').textContent = `${globalPercent}% quitado`;
    document.getElementById('stat-payments-count').textContent = `${debtsPaymentsCount} abatimentos`;
    document.getElementById('stat-total-remaining').textContent = formatMoney(debtsRemaining);
    document.getElementById('stat-pending-count').textContent = `${debtsPendingCount} pendentes`;
    document.getElementById('stat-total-overdue').textContent = formatMoney(debtsOverdue);
    document.getElementById('stat-overdue-count').textContent = `${debtsOverdueCount} vencidas`;

    document.getElementById('global-progress-text').textContent = `${globalPercent}%`;
    document.getElementById('global-progress-bar').style.width = `${globalPercent}%`;
    document.getElementById('progress-paid-detail').textContent = `Pago: ${formatMoney(debtsPaid)}`;
    document.getElementById('progress-remaining-detail').textContent = `Falta: ${formatMoney(debtsRemaining)}`;

    // 2. Contas Fixas
    const today = getTodayDateISO();
    let fixedTotal = 0;
    let fixedOverdue = 0;
    let fixedOverdueCount = 0;

    state.fixedBills.forEach(fb => {
      const val = Number(fb.amount) || 0;
      fixedTotal += val;
      if (fb.dueDate && fb.dueDate < today) {
        fixedOverdue += val;
        fixedOverdueCount++;
      }
    });

    // Contas fixas pagas no histórico neste mês
    const currentMonth = today.substring(0, 7); // YYYY-MM
    const fixedPaidThisMonth = state.historyRecords
      .filter(r => r.type === 'fixed' && (r.paidDate || '').startsWith(currentMonth))
      .reduce((acc, r) => acc + (Number(r.amount) || 0), 0);
    const fixedPaidCountThisMonth = state.historyRecords
      .filter(r => r.type === 'fixed' && (r.paidDate || '').startsWith(currentMonth)).length;

    document.getElementById('fixed-stat-total').textContent = formatMoney(fixedTotal);
    document.getElementById('fixed-stat-count').textContent = `${state.fixedBills.length} ativas`;
    document.getElementById('fixed-stat-paid').textContent = formatMoney(fixedPaidThisMonth);
    document.getElementById('fixed-stat-paid-count').textContent = `${fixedPaidCountThisMonth} pagas este mês`;
    document.getElementById('fixed-stat-pending').textContent = formatMoney(fixedTotal);
    document.getElementById('fixed-stat-pending-count').textContent = `${state.fixedBills.length} pendentes`;
    document.getElementById('fixed-stat-overdue').textContent = formatMoney(fixedOverdue);
    document.getElementById('fixed-stat-overdue-count').textContent = `${fixedOverdueCount} vencidas`;

    // 3. Histórico Geral
    let totalHistoryPaid = 0;
    let totalFixedPaidInHist = 0;
    let totalDebtsPaidInHist = 0;
    let fixedRecordsCount = 0;
    let debtRecordsCount = 0;

    state.historyRecords.forEach(r => {
      const val = Number(r.amount) || 0;
      totalHistoryPaid += val;
      if (r.type === 'fixed') {
        totalFixedPaidInHist += val;
        fixedRecordsCount++;
      } else {
        totalDebtsPaidInHist += val;
        debtRecordsCount++;
      }
    });

    document.getElementById('hist-tab-total-paid').textContent = formatMoney(totalHistoryPaid);
    document.getElementById('hist-tab-total-records').textContent = `${state.historyRecords.length} lançamentos no total`;
    document.getElementById('hist-tab-fixed-paid').textContent = formatMoney(totalFixedPaidInHist);
    document.getElementById('hist-tab-fixed-count').textContent = `${fixedRecordsCount} contas fixas quitadas`;
    document.getElementById('hist-tab-debts-paid').textContent = formatMoney(totalDebtsPaidInHist);
    document.getElementById('hist-tab-debts-count').textContent = `${debtRecordsCount} parcelas abatidas`;

    // 4. Badges do Cabeçalho de Abas
    document.getElementById('badge-debts-count').textContent = state.bills.length;
    document.getElementById('badge-fixed-count').textContent = state.fixedBills.length;
    document.getElementById('badge-history-count').textContent = state.historyRecords.length;
  }

  // ========================================================================
  // RENDERIZAÇÃO ABA 1: DÍVIDAS & ABATIMENTOS (Com Dropdown de Datas)
  // ========================================================================
  function renderDebts() {
    const container = document.getElementById('bills-container');
    const emptyState = document.getElementById('empty-state');
    const countBadge = document.getElementById('visible-bills-count');

    // Filtros e ordenação
    let filtered = [...state.bills];

    if (state.searchTerm) {
      const q = state.searchTerm.toLowerCase();
      filtered = filtered.filter(b =>
        (b.title || '').toLowerCase().includes(q) ||
        (b.category || '').toLowerCase().includes(q) ||
        (b.notes || '').toLowerCase().includes(q)
      );
    }

    if (state.currentCategory !== 'all') {
      filtered = filtered.filter(b => b.category === state.currentCategory);
    }

    if (state.currentFilter !== 'all') {
      filtered = filtered.filter(b => {
        const m = getBillMetrics(b);
        if (state.currentFilter === 'paid') return m.isPaid;
        if (state.currentFilter === 'pending') return m.status === 'pending';
        if (state.currentFilter === 'partial') return m.status === 'partial';
        if (state.currentFilter === 'overdue') return m.isOverdue;
        return true;
      });
    }

    countBadge.textContent = filtered.length;

    if (state.bills.length === 0) {
      container.innerHTML = '';
      container.style.display = 'none';
      emptyState.style.display = 'flex';
      return;
    }

    if (filtered.length === 0) {
      container.innerHTML = '';
      container.style.display = 'none';
      emptyState.style.display = 'flex';
      return;
    }

    emptyState.style.display = 'none';
    container.style.display = state.viewMode === 'list' ? 'flex' : 'grid';

    container.innerHTML = filtered.map(bill => createDebtCardHTML(bill)).join('');
    attachDebtEvents();
  }

  function createDebtCardHTML(bill) {
    const m = getBillMetrics(bill);
    const cat = CATEGORIES[bill.category] || CATEGORIES['Outros'];

    let dueClass = '';
    let dueText = `Vence em: ${formatDateBR(bill.dueDate)}`;
    if (m.isPaid) {
      dueText = `Quitada • Vencimento: ${formatDateBR(bill.dueDate)}`;
    } else if (m.isOverdue) {
      dueClass = 'is-overdue';
      dueText = `Atrasada desde ${formatDateBR(bill.dueDate)}!`;
    } else if (m.isToday) {
      dueClass = 'is-today';
      dueText = `VENCE HOJE (${formatDateBR(bill.dueDate)})!`;
    }

    // Lista de pagamentos para o Dropdown / Acordeão (Item 2 do pedido do usuário!)
    const sortedPayments = [...m.payments].sort((a, b) => new Date(b.date) - new Date(a.date));
    let dropdownRowsHTML = '';

    if (sortedPayments.length > 0) {
      dropdownRowsHTML = sortedPayments.map(p => `
        <div class="dropdown-payment-row">
          <div class="pay-row-date">
            <i class="fa-regular fa-calendar-check"></i>
            <span>${formatDateBR(p.date)}</span>
            <span style="color: var(--text-muted); font-weight: normal; margin-left: 0.35rem;">(${escapeHTML(p.method || 'Pagamento')}${p.note ? ' - ' + escapeHTML(p.note) : ''})</span>
          </div>
          <div style="display: flex; align-items: center; gap: 0.5rem;">
            <span class="pay-row-val">-${formatMoney(p.amount)}</span>
            <button class="pay-row-del-btn" data-bill-id="${bill.id}" data-payment-id="${p.id}" title="Estornar esta parcela">
              <i class="fa-solid fa-trash-can"></i>
            </button>
          </div>
        </div>
      `).join('');
    } else {
      dropdownRowsHTML = `<div style="font-size: 0.75rem; color: var(--text-subtle); padding: 0.25rem 0;">Nenhum pagamento registrado ainda.</div>`;
    }

    // Dropdown de Compras do Cartão de Crédito (se houver compras)
    const isCreditCard = bill.category === 'Cartão de Crédito';
    let cardMonthBannerHTML = '';
    let cardPurchasesDropdownHTML = '';

    if (isCreditCard) {
      const invoiceAmount = m.cardMetrics.hasPurchases ? m.cardMetrics.monthAmount : m.remainingAmount;
      cardMonthBannerHTML = `
        <div class="card-invoice-month-banner">
          <div class="invoice-month-info">
            <span class="invoice-month-label">
              <i class="fa-solid fa-credit-card"></i> Fatura Deste Mês (A Pagar)
            </span>
            <span class="invoice-month-val">${formatMoney(invoiceAmount)}</span>
          </div>
          <div class="invoice-next-info">
            <span class="invoice-next-label">
              <i class="fa-solid fa-calendar-plus"></i> Próxima fatura (estimativa)
            </span>
            <span class="invoice-next-val">${m.cardMetrics.hasPurchases ? formatMoney(m.cardMetrics.nextMonthAmount) : '—'}</span>
          </div>
          <span class="invoice-month-badge">
            ${m.cardMetrics.hasPurchases ? `${m.cardMetrics.activePurchasesCount} compra(s) ativas` : 'A vencer'}
          </span>
        </div>
      `;

      if (m.cardMetrics.hasPurchases) {
        cardPurchasesDropdownHTML = `
          <div class="card-purchases-dropdown" id="card-dropdown-${bill.id}">
            <button type="button" class="dropdown-toggle-btn" data-toggle-card-dropdown="card-dropdown-${bill.id}">
              <span class="toggle-text">
                <i class="fa-solid fa-bag-shopping" style="color: #a78bfa;"></i>
                <span>Ver ${bill.purchases.length} compra(s) e parcelas faltantes</span>
              </span>
              <span class="toggle-amount" style="color: #c084fc;">Fatura: ${formatMoney(m.cardMetrics.monthAmount)}</span>
              <i class="fa-solid fa-chevron-down toggle-arrow"></i>
            </button>
            <div class="dropdown-content">
              ${m.cardMetrics.purchases.map(p => `
                <div class="card-purchase-item-row">
                  <div class="purchase-row-left">
                    <span class="purchase-row-store">${escapeHTML(p.description)}</span>
                    <span class="purchase-row-plan">${formatMoney(p.metrics.totalAmount)} em ${p.metrics.installmentsCount}x de ${formatMoney(p.metrics.installmentAmount)}</span>
                  </div>
                  <div class="purchase-row-right">
                    <span class="purchase-row-month-val">${p.metrics.isCompleted ? 'Quitada' : formatMoney(p.metrics.installmentAmount) + '/mês'}</span>
                    <span class="remaining-installments-badge ${p.metrics.isCompleted ? 'completed' : ''}">
                      ${p.metrics.isCompleted ? '✓ Quitada' : `⏳ Faltam ${p.metrics.remainingInstallments} de ${p.metrics.installmentsCount} (${formatMoney(p.metrics.remainingAmount)})`}
                    </span>
                  </div>
                </div>
              `).join('')}
              <div class="card-purchases-drawer-footer">
                <button type="button" class="btn-sm btn-secondary btn-manage-purchases-drawer" data-id="${bill.id}">
                  <i class="fa-solid fa-pen-to-square"></i> Gerenciar / Adicionar Compras
                </button>
              </div>
            </div>
          </div>
        `;
      }
    }

    return `
      <div class="bill-card status-${m.status}" data-bill-id="${bill.id}">
        <!-- Topo: Categoria e Status -->
        <div class="bill-card-top">
          <span class="bill-category-tag" style="color: ${cat.color};">
            <i class="fa-solid ${cat.icon}"></i>
            <span>${escapeHTML(bill.category)}</span>
          </span>
          <span class="bill-status-pill ${m.status}">
            <i class="fa-solid ${m.isPaid ? 'fa-circle-check' : m.isOverdue ? 'fa-triangle-exclamation' : 'fa-hourglass-half'}"></i>
            ${m.statusLabel}
          </span>
        </div>

        <!-- Título e Vencimento -->
        <div class="bill-card-title-row">
          <h3 class="bill-title">${escapeHTML(bill.title)}</h3>
          <div class="bill-due-info ${dueClass}">
            <i class="fa-regular fa-calendar-days"></i>
            <span>${dueText}</span>
          </div>
        </div>

        ${cardMonthBannerHTML}

        <!-- Bloco de Valores (Diminui conforme paga!) -->
        <div class="bill-amounts-grid">
          <div class="amount-col">
            <span class="amount-label">${isCreditCard ? 'Total Compras' : 'Valor Original'}</span>
            <span class="amount-val">${formatMoney(m.totalAmount)}</span>
          </div>
          <div class="amount-col remaining-col">
            <span class="amount-label">${m.isPaid ? 'Total Quitado' : 'Saldo Restante'}</span>
            <span class="amount-val">${formatMoney(m.remainingAmount)}</span>
          </div>
          <div class="amount-col paid-col">
            <span class="amount-label">${isCreditCard && m.cardMetrics.hasPurchases ? `Já Pago (parcelas)` : `Já Pago (${m.paymentsCount}x)`}</span>
            <span class="amount-val">${formatMoney(m.totalPaid)}</span>
          </div>
          <div class="amount-col">
            <span class="amount-label">Quitação</span>
            <span class="amount-val" style="color: ${m.isPaid ? 'var(--emerald)' : 'var(--text-main)'};">${m.percentPaid}%</span>
          </div>
        </div>

        <!-- Barra de Progresso com Cores -->
        <div class="bill-progress-wrapper">
          <div class="bill-progress-meta">
            <span>Progresso da Quitação</span>
            <span>${m.percentPaid}%</span>
          </div>
          <div class="bill-progress-bar">
            <div class="bill-progress-fill" style="width: ${m.percentPaid}%"></div>
          </div>
        </div>

        ${cardPurchasesDropdownHTML}

        <!-- DROPDOWN DE DATAS DE PAGAMENTO (ITEM 2 DO USUÁRIO) -->
        <div class="bill-payments-dropdown" id="dropdown-${bill.id}">
          <button type="button" class="dropdown-toggle-btn" data-toggle-dropdown="dropdown-${bill.id}">
            <span class="toggle-text">
              <i class="fa-solid fa-calendar-days"></i>
              <span>${m.paymentsCount === 0 ? 'Nenhum pagamento' : `Ver ${m.paymentsCount} pagamento(s) e datas`}</span>
            </span>
            <span class="toggle-amount">${formatMoney(m.totalPaid)}</span>
            <i class="fa-solid fa-chevron-down toggle-arrow"></i>
          </button>
          <div class="dropdown-content">
            ${dropdownRowsHTML}
          </div>
        </div>

        <!-- Ações do Card -->
        <div class="bill-card-actions">
          ${m.isPaid ? `
            <button class="btn-pay-action" disabled title="Esta dívida já está 100% quitada">
              <i class="fa-solid fa-check"></i> Dívida Quitada
            </button>
          ` : `
            <button class="btn-pay-action btn-trigger-payment" data-id="${bill.id}" title="Lançar valor pago nesta conta">
              ${isCreditCard ? '<i class="fa-solid fa-credit-card"></i> Pagar Fatura' : '<i class="fa-solid fa-hand-holding-dollar"></i> Abater / Pagar'}
            </button>
          `}
          
          ${isCreditCard ? `
            <button class="card-icon-btn btn-trigger-card-modal" data-id="${bill.id}" title="Ver compras e parcelas deste cartão">
              <i class="fa-solid fa-bag-shopping"></i>
            </button>
          ` : ''}

          <button class="card-icon-btn btn-trigger-history" data-id="${bill.id}" title="Ver histórico completo em modal">
            <i class="fa-solid fa-clock-rotate-left"></i>
          </button>
          
          <button class="card-icon-btn btn-trigger-edit" data-id="${bill.id}" title="Editar dados da dívida">
            <i class="fa-solid fa-pen-to-square"></i>
          </button>
          
          <button class="card-icon-btn btn-delete-card btn-trigger-delete" data-id="${bill.id}" title="Excluir dívida">
            <i class="fa-solid fa-trash-can"></i>
          </button>
        </div>
      </div>
    `;
  }

  function attachDebtEvents() {
    // Dropdown de Datas do Card
    document.querySelectorAll('[data-toggle-dropdown]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const targetId = btn.getAttribute('data-toggle-dropdown');
        const dropdown = document.getElementById(targetId);
        if (dropdown) {
          dropdown.classList.toggle('expanded');
        }
      });
    });

    // Dropdown de Compras do Cartão
    document.querySelectorAll('[data-toggle-card-dropdown]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const targetId = btn.getAttribute('data-toggle-card-dropdown');
        const dropdown = document.getElementById(targetId);
        if (dropdown) {
          dropdown.classList.toggle('expanded');
        }
      });
    });

    // Abrir Modal de Compras e Parcelas do Cartão
    document.querySelectorAll('.btn-trigger-card-modal, .btn-manage-purchases-drawer').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        openCardPurchasesModal(btn.dataset.id);
      });
    });

    // Exclusão rápida de parcela dentro do dropdown
    document.querySelectorAll('.pay-row-del-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const billId = btn.dataset.billId;
        const paymentId = btn.dataset.paymentId;
        confirmDeletePayment(billId, paymentId);
      });
    });

    // Botão de Pagamento
    document.querySelectorAll('.btn-trigger-payment').forEach(btn => {
      btn.addEventListener('click', () => openPaymentModal(btn.dataset.id));
    });

    // Botão de Histórico
    document.querySelectorAll('.btn-trigger-history').forEach(btn => {
      btn.addEventListener('click', () => openHistoryModal(btn.dataset.id));
    });

    // Botão de Editar
    document.querySelectorAll('.btn-trigger-edit').forEach(btn => {
      btn.addEventListener('click', () => openEditBillModal(btn.dataset.id));
    });

    // Botão de Excluir
    document.querySelectorAll('.btn-trigger-delete').forEach(btn => {
      btn.addEventListener('click', () => confirmDeleteBill(btn.dataset.id));
    });
  }

  // ========================================================================
  // RENDERIZAÇÃO ABA 2: CONTAS FIXAS (Enel, Claro, Gás, Condomínio, Seguro)
  // ========================================================================
  function renderFixedBills() {
    const container = document.getElementById('fixed-bills-container');
    const emptyState = document.getElementById('fixed-empty-state');
    const countBadge = document.getElementById('fixed-visible-count');

    countBadge.textContent = state.fixedBills.length;

    if (state.fixedBills.length === 0) {
      container.innerHTML = '';
      container.style.display = 'none';
      emptyState.style.display = 'flex';
      return;
    }

    emptyState.style.display = 'none';
    container.style.display = 'grid';

    const today = getTodayDateISO();

    container.innerHTML = state.fixedBills.map(fb => {
      const preset = PRESET_ICONS[fb.type] || PRESET_ICONS['Outro'];
      const isOverdue = fb.dueDate && fb.dueDate < today;
      const isToday = fb.dueDate === today;

      let statusClass = 'status-ok';
      let dueText = `Vence em: ${formatDateBR(fb.dueDate)}`;

      if (isOverdue) {
        statusClass = 'status-overdue';
        dueText = `Atrasada desde ${formatDateBR(fb.dueDate)}!`;
      } else if (isToday) {
        statusClass = 'status-today';
        dueText = `VENCE HOJE (${formatDateBR(fb.dueDate)})!`;
      }

      return `
        <div class="fixed-bill-card ${statusClass}" data-fixed-id="${fb.id}">
          <div class="fixed-card-header">
            <div class="fixed-brand-badge">
              <div class="fixed-icon-avatar" style="background: ${preset.bg}; color: ${preset.color};">
                <i class="fa-solid ${preset.icon}"></i>
              </div>
              <div class="fixed-title-wrap">
                <h3>${escapeHTML(fb.name)}</h3>
                <span>${escapeHTML(fb.type)} ${fb.notes ? '• ' + escapeHTML(fb.notes) : ''}</span>
              </div>
            </div>
            <span class="bill-status-pill ${isOverdue ? 'overdue' : isToday ? 'partial' : 'pending'}">
              <i class="fa-solid ${isOverdue ? 'fa-triangle-exclamation' : 'fa-clock'}"></i>
              ${isOverdue ? 'Vencida' : isToday ? 'Vence Hoje' : 'Pendente'}
            </span>
          </div>

          <div class="fixed-details-box">
            <div class="fixed-amount-editable">
              <span class="amount-label">Valor da Fatura</span>
              <span class="val">${formatMoney(fb.amount)}</span>
            </div>
            <div class="fixed-due-col">
              <span class="amount-label">Vencimento</span>
              <span class="val ${isOverdue ? 'is-overdue' : isToday ? 'is-today' : ''}">
                ${formatDateBR(fb.dueDate)}
              </span>
            </div>
          </div>

          <div class="fixed-card-actions">
            <button class="btn-mark-fixed-paid" data-fixed-id="${fb.id}">
              <i class="fa-solid fa-circle-check"></i> Marcar como Paga
            </button>
            <button class="card-icon-btn btn-edit-fixed" data-fixed-id="${fb.id}" title="Editar valor ou vencimento">
              <i class="fa-solid fa-pen-to-square"></i>
            </button>
            <button class="card-icon-btn btn-delete-card btn-delete-fixed" data-fixed-id="${fb.id}" title="Excluir conta fixa">
              <i class="fa-solid fa-trash-can"></i>
            </button>
          </div>
        </div>
      `;
    }).join('');

    attachFixedEvents();
  }

  function attachFixedEvents() {
    // Botão Marcar como Paga
    document.querySelectorAll('.btn-mark-fixed-paid').forEach(btn => {
      btn.addEventListener('click', () => openPayFixedModal(btn.dataset.fixedId));
    });

    // Botão Editar Conta Fixa
    document.querySelectorAll('.btn-edit-fixed').forEach(btn => {
      btn.addEventListener('click', () => openEditFixedModal(btn.dataset.fixedId));
    });

    // Botão Excluir Conta Fixa
    document.querySelectorAll('.btn-delete-fixed').forEach(btn => {
      btn.addEventListener('click', () => confirmDeleteFixed(btn.dataset.fixedId));
    });
  }

  // ========================================================================
  // RENDERIZAÇÃO ABA 3: HISTÓRICO GERAL DE PAGAMENTOS
  // ========================================================================
  function renderGeneralHistory() {
    const container = document.getElementById('general-history-container');
    const emptyState = document.getElementById('history-empty-state');
    const countBadge = document.getElementById('history-visible-count');

    let list = [...state.historyRecords];

    // Filtro por tipo
    if (state.historyTypeFilter !== 'all') {
      list = list.filter(r => r.type === state.historyTypeFilter);
    }

    // Busca por texto
    if (state.historySearchTerm) {
      const q = state.historySearchTerm.toLowerCase();
      list = list.filter(r =>
        (r.title || '').toLowerCase().includes(q) ||
        (r.notes || '').toLowerCase().includes(q) ||
        (r.method || '').toLowerCase().includes(q)
      );
    }

    // Ordena do mais recente para o mais antigo por data de pagamento
    list.sort((a, b) => new Date(b.paidDate || b.createdAt) - new Date(a.paidDate || a.createdAt));

    countBadge.textContent = list.length;

    if (state.historyRecords.length === 0) {
      container.innerHTML = '';
      emptyState.style.display = 'flex';
      return;
    }

    if (list.length === 0) {
      container.innerHTML = '';
      emptyState.style.display = 'flex';
      return;
    }

    emptyState.style.display = 'none';

    container.innerHTML = list.map(item => {
      const isFixed = item.type === 'fixed';
      const icon = isFixed ? 'fa-repeat' : 'fa-receipt';

      return `
        <div class="history-record-card" data-record-id="${item.id}">
          <div class="record-left">
            <div class="record-icon-badge ${isFixed ? 'type-fixed' : 'type-debt'}">
              <i class="fa-solid ${icon}"></i>
            </div>
            <div class="record-info">
              <h4>${escapeHTML(item.title)}</h4>
              <div class="record-meta">
                <span class="record-date-badge">
                  <i class="fa-regular fa-calendar-check"></i> Pago em: ${formatDateBR(item.paidDate)}
                </span>
                <span>• ${escapeHTML(item.method || 'Pagamento')}</span>
                ${item.notes ? `<span>• ${escapeHTML(item.notes)}</span>` : ''}
              </div>
            </div>
          </div>

          <div class="record-right">
            <div>
              <div class="record-amount">-${formatMoney(item.amount)}</div>
              <span class="record-type-pill ${isFixed ? 'bg-blue-soft' : 'bg-purple-soft'}">
                ${isFixed ? 'Conta Fixa Quitada' : 'Abatimento de Dívida'}
              </span>
            </div>
            <button class="card-icon-btn btn-delete-card btn-delete-history-record" data-record-id="${item.id}" title="Remover do histórico">
              <i class="fa-solid fa-trash-can"></i>
            </button>
          </div>
        </div>
      `;
    }).join('');

    // Listener para excluir registro do histórico
    container.querySelectorAll('.btn-delete-history-record').forEach(btn => {
      btn.addEventListener('click', () => {
        const recId = btn.dataset.recordId;
        confirmDeleteHistoryRecord(recId);
      });
    });
  }

  function renderAll() {
    updateBadgesAndTotals();
    if (state.activeTab === 'tab-debts') {
      renderDebts();
    } else if (state.activeTab === 'tab-fixed') {
      renderFixedBills();
    } else if (state.activeTab === 'tab-history') {
      renderGeneralHistory();
    }
  }

  // ========================================================================
  // MODAIS E CONTROLES DE FLUXO
  // ========================================================================
  function openModal(modalEl) {
    modalEl.classList.add('active');
    modalEl.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeModal(modalEl) {
    modalEl.classList.remove('active');
    modalEl.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  function initModalDismissHandlers() {
    document.querySelectorAll('.modal-overlay').forEach(overlay => {
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) closeModal(overlay);
      });
    });

    document.querySelectorAll('[data-close-modal]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-close-modal');
        const modal = document.getElementById(id);
        if (modal) closeModal(modal);
      });
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        const activeModal = document.querySelector('.modal-overlay.active');
        if (activeModal) closeModal(activeModal);
      }
    });
  }

  // ========================================================================
  // GERENCIAMENTO DE COMPRAS DO CARTÃO NO FORMULÁRIO DE CADASTRO/EDIÇÃO
  // ========================================================================
  function handleCategoryChangeInModal(category) {
    const sec = document.getElementById('card-purchases-form-section');
    if (!sec) return;
    if (category === 'Cartão de Crédito') {
      sec.style.display = 'flex';
      renderModalPurchasesTable();
    } else {
      sec.style.display = 'none';
    }
  }

  function renderModalPurchasesTable() {
    const tbody = document.getElementById('modal-purchases-tbody');
    const empty = document.getElementById('modal-purchases-empty');
    const totalEl = document.getElementById('purch-calc-total');
    const monthEl = document.getElementById('purch-calc-month');

    if (!tbody) return;

    let total = 0;
    let month = 0;

    if (!state.editingPurchases || state.editingPurchases.length === 0) {
      tbody.innerHTML = '';
      if (empty) empty.style.display = 'block';
      if (totalEl) totalEl.textContent = formatMoney(0);
      if (monthEl) monthEl.textContent = formatMoney(0);
      return;
    }

    if (empty) empty.style.display = 'none';

    const closingDayInput = document.getElementById('bill-closing-day');
    const closingDay = closingDayInput ? Number(closingDayInput.value) : null;
    const billId = document.getElementById('bill-id').value;
    const bill = state.bills.find(item => item.id === billId);
    const savedPurchaseIds = new Set(
      bill && Array.isArray(bill.purchases) ? bill.purchases.map(purchase => purchase.id) : []
    );

    tbody.innerHTML = state.editingPurchases.map((p, index) => {
      const pm = getPurchaseMetrics(p, closingDay);
      total += pm.totalAmount;
      month += pm.monthAmount;
      const canPayInstallment = savedPurchaseIds.has(p.id) && !pm.isCompleted;

      return `
        <tr>
          <td><strong>${escapeHTML(p.description)}</strong></td>
          <td>${formatMoney(pm.totalAmount)}</td>
          <td>${pm.installmentsCount}x</td>
          <td style="color: #a78bfa; font-weight: 700;">${formatMoney(pm.installmentAmount)}</td>
          <td>
            <div class="purchase-installment-cell">
              ${canPayInstallment ? `
                <button type="button" class="btn-pay-modal-installment" data-purchase-id="${p.id}" title="Quitar mais uma parcela agora" aria-label="Quitar mais uma parcela de ${escapeHTML(p.description)}">
                  <i class="fa-solid fa-circle-check"></i>
                </button>
              ` : ''}
              <span class="remaining-installments-badge ${pm.isCompleted ? 'completed' : ''}">
                ${pm.isCompleted ? 'Quitada' : `Faltam ${pm.remainingInstallments}x`}
              </span>
            </div>
          </td>
          <td>
            <button type="button" class="btn-delete-purchase btn-remove-modal-purchase" data-index="${index}" title="Remover compra">
              <i class="fa-solid fa-trash-can"></i>
            </button>
          </td>
        </tr>
      `;
    }).join('');

    if (totalEl) totalEl.textContent = formatMoney(total);
    if (monthEl) monthEl.textContent = formatMoney(month);

    tbody.querySelectorAll('.btn-remove-modal-purchase').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.dataset.index);
        state.editingPurchases.splice(idx, 1);
        renderModalPurchasesTable();
      });
    });

    tbody.querySelectorAll('.btn-pay-modal-installment').forEach(btn => {
      btn.addEventListener('click', () => {
        payModalPurchaseInstallment(btn.dataset.purchaseId);
      });
    });
  }

  function payModalPurchaseInstallment(purchaseId) {
    const billId = document.getElementById('bill-id').value;
    const bill = state.bills.find(item => item.id === billId);
    const savedPurchase = bill && Array.isArray(bill.purchases)
      ? bill.purchases.find(purchase => purchase.id === purchaseId)
      : null;
    const editingPurchase = state.editingPurchases.find(purchase => purchase.id === purchaseId);

    if (!bill || !savedPurchase || !editingPurchase) return;

    const dueDateBeforePayment = bill.dueDate;
    paySingleInstallment(bill.id, savedPurchase.id);
    Object.assign(editingPurchase, savedPurchase);

    const dueDateInput = document.getElementById('bill-due-date');
    if (dueDateInput && bill.dueDate !== dueDateBeforePayment) {
      dueDateInput.value = bill.dueDate;
    }

    renderModalPurchasesTable();
  }

  function addModalPurchaseRow() {
    const descInput = document.getElementById('new-purch-desc');
    const amountInput = document.getElementById('new-purch-amount');
    const instSelect = document.getElementById('new-purch-installments');
    const paidInput = document.getElementById('new-purch-paid-count');
    const paidDateInput = document.getElementById('new-purch-last-paid-date');

    if (!descInput || !amountInput) return;

    const desc = descInput.value.trim();
    const amount = parseFloat(amountInput.value);
    const installments = parseInt(instSelect.value) || 1;
    const paidCount = Number(paidInput.value) || 0;
    const paidDate = paidDateInput.value;

    if (!desc || isNaN(amount) || amount <= 0) {
      showToast('Informe o nome da loja/compra e um valor válido.', 'warning');
      return;
    }
    if (!Number.isInteger(paidCount) || paidCount < 0 || paidCount > installments) {
      showToast(`Informe uma quantidade de parcelas pagas entre 0 e ${installments}.`, 'warning');
      return;
    }
    if (paidCount > 0 && (!paidDate || paidDate > getTodayDateISO())) {
      showToast('Informe uma data válida da última parcela paga.', 'warning');
      return;
    }

    state.editingPurchases.push({
      id: generateId(),
      description: desc,
      totalAmount: amount,
      installmentsCount: installments,
      paidInstallments: paidCount,
      lastInstallmentPaidDate: paidCount > 0 ? paidDate : '',
      installmentAmount: amount / installments,
      purchaseDate: getTodayDateISO(),
      createdAt: new Date().toISOString()
    });

    descInput.value = '';
    amountInput.value = '';
    paidInput.value = '0';
    paidDateInput.value = '';
    descInput.focus();

    renderModalPurchasesTable();

    // Se o valor total da dívida estiver em branco ou 0, preenche automaticamente
    const billAmountInput = document.getElementById('bill-amount');
    const sum = state.editingPurchases.reduce((acc, p) => acc + (Number(p.totalAmount) || 0), 0);
    if (!billAmountInput.value || parseFloat(billAmountInput.value) <= 0) {
      billAmountInput.value = sum.toFixed(2);
    }
  }

  // ========================================================================
  // MODAL DEDICADO DE COMPRAS E PARCELAS DO CARTÃO ("AO ABRIR ELA")
  // ========================================================================
  function openCardPurchasesModal(billId) {
    const bill = state.bills.find(b => b.id === billId);
    if (!bill) return;

    state.activeBillForPurchases = bill;
    if (!Array.isArray(bill.purchases)) bill.purchases = [];

    renderCardPurchasesModal();
    openModal(document.getElementById('card-purchases-modal'));
    setTimeout(() => {
      const descInput = document.getElementById('cpm-desc');
      if (descInput) descInput.focus();
    }, 100);
  }

  function renderCardPurchasesModal() {
    const bill = state.activeBillForPurchases;
    if (!bill) return;

    const cm = getCreditCardMetrics(bill);

    document.getElementById('cpm-card-title').textContent = `Compras & Parcelas: ${bill.title}`;
    document.getElementById('cpm-card-subtitle').textContent = `Vencimento da fatura: ${formatDateBR(bill.dueDate)} • Total acumulado em compras: ${formatMoney(cm.purchasesTotal)}`;

    document.getElementById('cpm-stat-month').textContent = formatMoney(cm.monthAmount);
    document.getElementById('cpm-stat-next-month').textContent = cm.hasPurchases ? formatMoney(cm.nextMonthAmount) : '—';
    document.getElementById('cpm-stat-total').textContent = formatMoney(cm.purchasesTotal);
    document.getElementById('cpm-stat-paid').textContent = formatMoney(cm.paidTotal);
    document.getElementById('cpm-stat-remaining').textContent = formatMoney(cm.remainingTotal);
    document.getElementById('cpm-stat-count').textContent = `${cm.purchasesCount} compra(s) cadastrada(s)`;
    document.getElementById('cpm-stat-progress').textContent = `${cm.percentPaid}% liquidado`;
    document.getElementById('cpm-list-count').textContent = cm.purchasesCount;
    document.getElementById('cpm-footer-month-amount').textContent = formatMoney(cm.monthAmount);

    const container = document.getElementById('cpm-purchases-container');
    const emptyState = document.getElementById('cpm-empty-state');

    if (cm.purchases.length === 0) {
      container.innerHTML = '';
      emptyState.style.display = 'flex';
      return;
    }

    emptyState.style.display = 'none';

    container.innerHTML = cm.purchases.map(p => {
      const pm = p.metrics;
      return `
        <div class="cpm-purchase-card ${pm.isCompleted ? 'completed' : ''}" data-purchase-id="${p.id}">
          <div class="cpm-card-top-row">
            <div class="cpm-store-info">
              <div class="cpm-store-avatar">
                <i class="fa-solid fa-bag-shopping"></i>
              </div>
              <div class="cpm-store-text">
                <span class="cpm-store-name">${escapeHTML(p.description)}</span>
                <span class="cpm-store-meta">
                  Valor total da compra: <strong>${formatMoney(pm.totalAmount)}</strong> em <strong>${pm.installmentsCount}x de ${formatMoney(pm.installmentAmount)}</strong>
                </span>
              </div>
            </div>

            <div class="cpm-amounts-badge-box">
              <div class="cpm-month-due-info">
                <span class="month-label">${pm.isCompleted ? 'Status' : pm.monthAmount > 0 ? 'Neste Mês' : 'Próxima Fatura'}</span>
                <span class="month-val">${pm.isCompleted ? 'Quitado' : formatMoney(pm.installmentAmount)}</span>
              </div>
              <span class="remaining-installments-badge ${pm.isCompleted ? 'completed' : ''}">
                ${pm.isCompleted ? '✓ Totalmente Quitado' : `⏳ Faltam ${pm.remainingInstallments} de ${pm.installmentsCount} parcelas`}
              </span>
            </div>
          </div>

          <!-- Barra de Progresso de Parcelas -->
          <div class="cpm-installment-progress-box">
            <div class="cpm-progress-labels">
              <span>Parcelas: <strong>${pm.paidInstallments} de ${pm.installmentsCount} pagas</strong> (${formatMoney(pm.paidAmount)})</span>
              <span class="remaining-text ${pm.isCompleted ? 'done' : ''}">
                ${pm.isCompleted ? 'Quitada' : `Falta: ${formatMoney(pm.remainingAmount)}`}
              </span>
            </div>
            <div class="cpm-progress-track">
              <div class="cpm-progress-fill" style="width: ${pm.percentPaid}%;"></div>
            </div>
          </div>

          <!-- Ações da Compra Individual -->
          <div class="cpm-card-actions">
            <div class="actions-left">
              ${pm.isCompleted ? `
                <span style="font-size: 0.75rem; color: var(--emerald); font-weight: 700;">
                  <i class="fa-solid fa-circle-check"></i> Todas as ${pm.installmentsCount} parcelas foram quitadas!
                </span>
              ` : `
                <button type="button" class="btn-pay-single-installment" data-bill-id="${bill.id}" data-purchase-id="${p.id}" title="Registrar quitação de 1 parcela deste item">
                  <i class="fa-solid fa-circle-check"></i> Baixar 1 Parcela (${formatMoney(pm.installmentAmount)})
                </button>
              `}
            </div>
            <button type="button" class="btn-delete-purchase btn-delete-cpm-row" data-bill-id="${bill.id}" data-purchase-id="${p.id}" title="Excluir esta compra">
              <i class="fa-solid fa-trash-can"></i>
            </button>
          </div>
        </div>
      `;
    }).join('');

    container.querySelectorAll('.btn-pay-single-installment').forEach(btn => {
      btn.addEventListener('click', () => {
        paySingleInstallment(btn.dataset.billId, btn.dataset.purchaseId);
      });
    });

    container.querySelectorAll('.btn-delete-cpm-row').forEach(btn => {
      btn.addEventListener('click', () => {
        deletePurchaseFromCard(btn.dataset.billId, btn.dataset.purchaseId);
      });
    });
  }

  function handleCpmAddPurchase(e) {
    e.preventDefault();
    const bill = state.activeBillForPurchases;
    if (!bill) return;

    const descInput = document.getElementById('cpm-desc');
    const amountInput = document.getElementById('cpm-amount');
    const instSelect = document.getElementById('cpm-installments');
    const paidInput = document.getElementById('cpm-paid-count');
    const paidDateInput = document.getElementById('cpm-last-paid-date');

    const desc = descInput.value.trim();
    const amount = parseFloat(amountInput.value);
    const installments = parseInt(instSelect.value) || 1;
    const paidCount = Number(paidInput.value) || 0;

    if (!desc || isNaN(amount) || amount <= 0) {
      showToast('Preencha a descrição e o valor da compra corretamente.', 'warning');
      return;
    }
    if (!Number.isInteger(paidCount) || paidCount < 0 || paidCount > installments) {
      showToast(`Informe uma quantidade de parcelas pagas entre 0 e ${installments}.`, 'warning');
      return;
    }
    if (paidCount > 0 && (!paidDateInput.value || paidDateInput.value > getTodayDateISO())) {
      showToast('Informe uma data válida da última parcela paga.', 'warning');
      return;
    }

    if (!Array.isArray(bill.purchases)) bill.purchases = [];

    const newPurch = {
      id: generateId(),
      description: desc,
      totalAmount: amount,
      installmentsCount: installments,
      paidInstallments: paidCount,
      lastInstallmentPaidDate: paidCount > 0 ? paidDateInput.value : '',
      installmentAmount: amount / installments,
      purchaseDate: getTodayDateISO(),
      createdAt: new Date().toISOString()
    };

    bill.purchases.push(newPurch);

    // Atualiza o valor total da dívida se o total das compras for superior ao cadastrado
    const cm = getCreditCardMetrics(bill);
    if (cm.purchasesTotal > (Number(bill.totalAmount) || 0)) {
      bill.totalAmount = cm.purchasesTotal;
    }

    saveToLocalStorage();
    renderAll();
    renderCardPurchasesModal();

    descInput.value = '';
    amountInput.value = '';
    paidInput.value = '0';
    paidDateInput.value = '';
    descInput.focus();

    showToast(`Compra "${desc}" de ${formatMoney(amount)} em ${installments}x adicionada com sucesso!`, 'success');
  }

  function paySingleInstallment(billId, purchaseId) {
    const bill = state.bills.find(b => b.id === billId);
    if (!bill || !Array.isArray(bill.purchases)) return;

    const purchase = bill.purchases.find(p => p.id === purchaseId);
    if (!purchase) return;

    const pm = getPurchaseMetrics(purchase, bill.closingDay);
    if (pm.isCompleted) {
      showToast('Todas as parcelas desta compra já foram quitadas.', 'info');
      return;
    }

    const invoiceAmountBefore = getCreditCardMetrics(bill).monthAmount;
    purchase.paidInstallments = (parseInt(purchase.paidInstallments) || 0) + 1;
    const paymentAmount = pm.installmentAmount;
    const paymentDate = getTodayDateISO();
    purchase.lastInstallmentPaidDate = paymentDate;
    purchase.lastInstallmentPaidInvoiceMonth = paymentDate.slice(0, 7);
    const paymentId = generateId();

    if (!Array.isArray(bill.payments)) bill.payments = [];
    bill.payments.push({
      id: paymentId,
      amount: paymentAmount,
      date: paymentDate,
      method: 'Cartão de Crédito',
      note: `Parcela quitada: ${purchase.description} (${purchase.paidInstallments}/${purchase.installmentsCount})`,
      createdAt: new Date().toISOString()
    });

    state.historyRecords.unshift({
      id: paymentId,
      type: 'debt',
      billId: bill.id,
      title: `${bill.title} - ${purchase.description}`,
      amount: paymentAmount,
      paidDate: paymentDate,
      method: 'Cartão de Crédito',
      notes: `Parcela ${purchase.paidInstallments}/${purchase.installmentsCount} liquidada`,
      createdAt: new Date().toISOString()
    });

    const invoiceAmountAfter = getCreditCardMetrics(bill).monthAmount;
    const dueDateAdvanced = invoiceAmountBefore > 0 &&
      invoiceAmountAfter <= 0.009 &&
      completeCreditCardInvoice(bill, paymentDate);

    saveToLocalStorage();
    renderAll();
    renderCardPurchasesModal();

    const newPm = getPurchaseMetrics(purchase, bill.closingDay);
    const nextDueDateMessage = dueDateAdvanced ? ` Próximo vencimento: ${formatDateBR(bill.dueDate)}.` : '';
    if (newPm.isCompleted) {
      showToast(`Parabéns! A compra "${purchase.description}" foi 100% quitada! 🎉${nextDueDateMessage}`, 'success');
    } else {
      showToast(`1 parcela de "${purchase.description}" (${formatMoney(paymentAmount)}) baixada! Faltam ${newPm.remainingInstallments} parcelas.${nextDueDateMessage}`, 'success');
    }
  }

  function deletePurchaseFromCard(billId, purchaseId) {
    const bill = state.bills.find(b => b.id === billId);
    if (!bill || !Array.isArray(bill.purchases)) return;

    const purchase = bill.purchases.find(p => p.id === purchaseId);
    if (!purchase) return;

    openConfirmModal({
      title: 'Excluir Compra?',
      subtitle: 'A compra e suas parcelas serão removidas deste cartão.',
      message: `Deseja remover a compra <strong>"${escapeHTML(purchase.description)}"</strong> no valor de <strong>${formatMoney(purchase.totalAmount)}</strong>?`,
      onConfirm: () => {
        bill.purchases = bill.purchases.filter(p => p.id !== purchaseId);
        saveToLocalStorage();
        renderAll();
        renderCardPurchasesModal();
        showToast(`Compra "${purchase.description}" removida do cartão.`, 'info');
      }
    });
  }

  // MODAL: Dívidas
  function openCreateBillModal() {
    const form = document.getElementById('bill-form');
    form.reset();
    document.getElementById('bill-id').value = '';
    document.getElementById('bill-closing-day-error').textContent = '';
    document.getElementById('bill-modal-title').textContent = 'Lançar Nova Dívida';
    document.getElementById('bill-modal-subtitle').textContent = 'Cadastre a dívida para abater os valores pagos conforme quitar';
    document.getElementById('bill-initial-paid').closest('.form-group').style.display = 'flex';

    state.editingPurchases = [];
    const catSelect = document.getElementById('bill-category');
    catSelect.value = 'Cartão de Crédito';
    handleCategoryChangeInModal('Cartão de Crédito');

    // 15 dias de vencimento padrão
    const defaultDate = new Date();
    defaultDate.setDate(defaultDate.getDate() + 15);
    document.getElementById('bill-due-date').value = defaultDate.toISOString().split('T')[0];

    openModal(document.getElementById('bill-modal'));
    setTimeout(() => document.getElementById('bill-name').focus(), 100);
  }

  function openEditBillModal(billId) {
    const bill = state.bills.find(b => b.id === billId);
    if (!bill) return;

    document.getElementById('bill-id').value = bill.id;
    document.getElementById('bill-modal-title').textContent = 'Editar Dívida';
    document.getElementById('bill-modal-subtitle').textContent = 'Altere as informações da dívida cadastrada';
    document.getElementById('bill-name').value = bill.title;
    document.getElementById('bill-amount').value = bill.totalAmount;
    document.getElementById('bill-due-date').value = bill.dueDate || '';
    document.getElementById('bill-closing-day').value = bill.closingDay || '';
    document.getElementById('bill-closing-day-error').textContent = '';
    document.getElementById('bill-category').value = bill.category || 'Outros';
    document.getElementById('bill-notes').value = bill.notes || '';
    document.getElementById('bill-initial-paid').closest('.form-group').style.display = 'none';

    state.editingPurchases = Array.isArray(bill.purchases) ? JSON.parse(JSON.stringify(bill.purchases)) : [];
    handleCategoryChangeInModal(bill.category || 'Outros');

    openModal(document.getElementById('bill-modal'));
    setTimeout(() => document.getElementById('bill-name').focus(), 100);
  }

  function handleBillFormSubmit(e) {
    e.preventDefault();
    const title = document.getElementById('bill-name').value.trim();
    let totalAmount = parseFloat(document.getElementById('bill-amount').value);
    const dueDate = document.getElementById('bill-due-date').value;
    const category = document.getElementById('bill-category').value;
    const closingDay = Number(document.getElementById('bill-closing-day').value);
    const notes = document.getElementById('bill-notes').value.trim();
    const initialPaid = parseFloat(document.getElementById('bill-initial-paid').value) || 0;
    const billId = document.getElementById('bill-id').value;

    // Se for Cartão de Crédito com compras mas sem valor total digitado, calcula automaticamente da soma das compras
    if (category === 'Cartão de Crédito' && (isNaN(totalAmount) || totalAmount <= 0) && state.editingPurchases.length > 0) {
      totalAmount = state.editingPurchases.reduce((acc, p) => acc + (Number(p.totalAmount) || 0), 0);
      document.getElementById('bill-amount').value = totalAmount.toFixed(2);
    }

    if (!title || isNaN(totalAmount) || totalAmount <= 0 || !dueDate) {
      showToast('Preencha os campos obrigatórios corretamente.', 'warning');
      return;
    }
    if (category === 'Cartão de Crédito' &&
      (!Number.isInteger(closingDay) || closingDay < 1 || closingDay > 31)) {
      const error = 'Informe um dia de fechamento da fatura entre 1 e 31.';
      document.getElementById('bill-closing-day-error').textContent = error;
      showToast(error, 'warning');
      return;
    }

    if (billId) {
      const billIndex = state.bills.findIndex(b => b.id === billId);
      if (billIndex > -1) {
        state.bills[billIndex].title = title;
        state.bills[billIndex].totalAmount = totalAmount;
        state.bills[billIndex].dueDate = dueDate;
        state.bills[billIndex].category = category;
        state.bills[billIndex].notes = notes;
        if (category === 'Cartão de Crédito') {
          state.bills[billIndex].purchases = state.editingPurchases;
          state.bills[billIndex].closingDay = closingDay;
        } else {
          delete state.bills[billIndex].closingDay;
        }
        saveToLocalStorage();
        renderAll();
        closeModal(document.getElementById('bill-modal'));
        showToast(`Dívida "${title}" atualizada com sucesso!`, 'success');
      }
    } else {
      const newBill = {
        id: generateId(),
        title,
        totalAmount,
        dueDate,
        category,
        closingDay: category === 'Cartão de Crédito' ? closingDay : null,
        notes,
        createdAt: new Date().toISOString(),
        purchases: category === 'Cartão de Crédito' ? state.editingPurchases : [],
        payments: []
      };

      if (initialPaid > 0) {
        const actualInitial = Math.min(initialPaid, totalAmount);
        const pId = generateId();
        const today = getTodayDateISO();
        newBill.payments.push({
          id: pId,
          amount: actualInitial,
          date: today,
          method: 'Lançamento Inicial',
          note: 'Pagamento informado no cadastro',
          createdAt: new Date().toISOString()
        });

        // Adiciona também ao Histórico Geral
        state.historyRecords.unshift({
          id: pId,
          type: 'debt',
          billId: newBill.id,
          title: newBill.title,
          amount: actualInitial,
          paidDate: today,
          method: 'Lançamento Inicial',
          notes: 'Pagamento informado no cadastro',
          createdAt: new Date().toISOString()
        });
      }

      state.bills.unshift(newBill);
      saveToLocalStorage();
      renderAll();
      closeModal(document.getElementById('bill-modal'));
      showToast(`Dívida "${title}" cadastrada com sucesso!`, 'success');
    }
  }

  // MODAL: Lançar Pagamento / Abatimento de Dívida
  function openPaymentModal(billId) {
    const bill = state.bills.find(b => b.id === billId);
    if (!bill) return;

    const m = getBillMetrics(bill);
    state.activeBillForPayment = bill;

    document.getElementById('payment-form').reset();
    document.getElementById('pay-bill-id').value = bill.id;
    document.getElementById('pay-modal-bill-name').textContent = bill.title;
    document.getElementById('pay-modal-category-badge').textContent = bill.category;
    document.getElementById('pay-modal-total').textContent = formatMoney(m.totalAmount);
    document.getElementById('pay-modal-paid').textContent = formatMoney(m.totalPaid);
    document.getElementById('pay-modal-remaining').textContent = formatMoney(m.remainingAmount);
    document.getElementById('pay-quick-remaining-label').textContent = formatMoney(m.remainingAmount);

    document.getElementById('pay-amount').value = '';
    document.getElementById('pay-amount').max = m.remainingAmount;
    document.getElementById('pay-date').value = getTodayDateISO(); // Data do dia pré-preenchida

    document.getElementById('pay-amount-error').textContent = '';
    document.getElementById('pay-date-error').textContent = '';

    // Botão de Fatura Deste Mês e Checkbox de avançar parcelas (para Cartão de Crédito)
    const payMonthBtn = document.getElementById('pay-fill-month-btn');
    const payAdvanceBox = document.getElementById('pay-advance-installments-box');

    if (m.cardMetrics && m.cardMetrics.hasPurchases && m.cardMetrics.monthAmount > 0) {
      if (payMonthBtn) {
        payMonthBtn.style.display = 'inline-flex';
        document.getElementById('pay-quick-month-label').textContent = formatMoney(m.cardMetrics.monthAmount);
      }
      if (payAdvanceBox) {
        payAdvanceBox.style.display = 'block';
        document.getElementById('pay-advance-installments').checked = true;
      }
    } else {
      if (payMonthBtn) payMonthBtn.style.display = 'none';
      if (payAdvanceBox) payAdvanceBox.style.display = 'none';
    }

    openModal(document.getElementById('payment-modal'));
    setTimeout(() => document.getElementById('pay-amount').focus(), 100);
  }

  function handlePaymentFormSubmit(e) {
    e.preventDefault();
    const billId = document.getElementById('pay-bill-id').value;
    const amount = parseFloat(document.getElementById('pay-amount').value);
    const date = document.getElementById('pay-date').value;
    const method = document.getElementById('pay-method').value;
    const note = document.getElementById('pay-note').value.trim();

    const bill = state.bills.find(b => b.id === billId);
    if (!bill) return;

    const m = getBillMetrics(bill);

    if (isNaN(amount) || amount <= 0) {
      document.getElementById('pay-amount-error').textContent = 'Informe um valor maior que zero.';
      return;
    }
    if (amount > m.remainingAmount + 0.001) {
      document.getElementById('pay-amount-error').textContent = `O valor não pode exceder o restante (${formatMoney(m.remainingAmount)}).`;
      return;
    }
    if (!date) {
      document.getElementById('pay-date-error').textContent = 'Selecione a data que pagou.';
      return;
    }

    const advanceEl = document.getElementById('pay-advance-installments');
    const advanceInstallments = advanceEl ? advanceEl.checked : false;
    const currentMonth = getTodayDateISO().slice(0, 7);
    const cardInvoiceAmount = bill.category === 'Cartão de Crédito' &&
      m.cardMetrics.hasPurchases ? m.cardMetrics.monthAmount : 0;
    const isCardInvoicePayment = advanceInstallments &&
      cardInvoiceAmount > 0 &&
      date.slice(0, 7) === currentMonth;
    const paidFullCardInvoice = isCardInvoicePayment &&
      amount + 0.001 >= cardInvoiceAmount;

    if (!Array.isArray(bill.payments)) bill.payments = [];

    const paymentId = generateId();
    const newPayment = {
      id: paymentId,
      amount: amount,
      date: date, // Data exata do pagamento
      method: method,
      note: note,
      createdAt: new Date().toISOString()
    };
    if (isCardInvoicePayment) newPayment.invoiceMonth = currentMonth;

    bill.payments.push(newPayment);

    const dueDateAdvanced = paidFullCardInvoice && completeCreditCardInvoice(bill, date);

    // Salva também no Histórico Geral de Pagamentos
    state.historyRecords.unshift({
      id: paymentId,
      type: 'debt',
      billId: bill.id,
      title: bill.title,
      amount: amount,
      paidDate: date,
      method: method,
      notes: note,
      createdAt: new Date().toISOString()
    });

    saveToLocalStorage();
    renderAll();
    closeModal(document.getElementById('payment-modal'));

    const updatedM = getBillMetrics(bill);
    if (updatedM.isPaid) {
      const nextDueDateMessage = dueDateAdvanced ? ` Próximo vencimento: ${formatDateBR(bill.dueDate)}.` : '';
      showToast(`Parabéns! "${bill.title}" foi 100% quitada! 🎉${nextDueDateMessage}`, 'success');
    } else {
      const nextDueDateMessage = dueDateAdvanced ? ` Próximo vencimento: ${formatDateBR(bill.dueDate)}.` : '';
      showToast(`Abatimento de ${formatMoney(amount)} em ${formatDateBR(date)} registrado! Restante: ${formatMoney(updatedM.remainingAmount)}${nextDueDateMessage}`, 'success');
    }
  }

  // MODAL: Histórico de uma Dívida
  function openHistoryModal(billId) {
    const bill = state.bills.find(b => b.id === billId);
    if (!bill) return;

    state.activeBillForHistory = bill;
    const m = getBillMetrics(bill);

    document.getElementById('history-modal-title').textContent = `Histórico: ${bill.title}`;
    document.getElementById('history-modal-subtitle').textContent = `Categoria: ${bill.category} • Vencimento: ${formatDateBR(bill.dueDate)}`;
    document.getElementById('hist-total').textContent = formatMoney(m.totalAmount);
    document.getElementById('hist-paid').textContent = formatMoney(m.totalPaid);
    document.getElementById('hist-remaining').textContent = formatMoney(m.remainingAmount);
    document.getElementById('hist-percent').textContent = `${m.percentPaid}%`;
    document.getElementById('hist-count').textContent = m.paymentsCount;

    const container = document.getElementById('history-items-container');
    const sortedPayments = [...m.payments].sort((a, b) => new Date(b.date) - new Date(a.date));

    if (sortedPayments.length === 0) {
      container.innerHTML = `<div class="history-empty">Nenhum pagamento registrado nesta dívida ainda.</div>`;
    } else {
      container.innerHTML = sortedPayments.map(p => `
        <div class="payment-log-item">
          <div class="payment-log-left">
            <div class="pay-log-icon"><i class="fa-solid fa-check"></i></div>
            <div class="pay-log-details">
              <div class="pay-log-date-tag">
                <i class="fa-regular fa-calendar-check"></i>
                <span>Data do Pagamento: ${formatDateBR(p.date)}</span>
              </div>
              <div class="pay-log-meta">
                <span class="pay-method-pill">${escapeHTML(p.method || 'Pagamento')}</span>
                ${p.note ? `<span>• ${escapeHTML(p.note)}</span>` : ''}
              </div>
            </div>
          </div>
          <div class="payment-log-right">
            <div class="pay-log-amount">-${formatMoney(p.amount)}</div>
            <button class="btn-delete-payment" data-bill-id="${bill.id}" data-payment-id="${p.id}" title="Estornar">
              <i class="fa-solid fa-trash-can"></i>
            </button>
          </div>
        </div>
      `).join('');

      container.querySelectorAll('.btn-delete-payment').forEach(btn => {
        btn.addEventListener('click', () => {
          confirmDeletePayment(btn.dataset.billId, btn.dataset.paymentId);
          closeModal(document.getElementById('history-modal'));
        });
      });
    }

    openModal(document.getElementById('history-modal'));
  }

  // ========================================================================
  // CONTAS FIXAS (Enel, Claro, Gás, Condomínio, Seguro do Carro)
  // ========================================================================
  function openCreateFixedModal(presetName = '') {
    const form = document.getElementById('fixed-form');
    form.reset();
    document.getElementById('fixed-id').value = '';
    document.getElementById('fixed-modal-title').textContent = 'Cadastrar Conta Fixa';

    const nameInput = document.getElementById('fixed-name');
    const typeSelect = document.getElementById('fixed-preset-type');
    const dateInput = document.getElementById('fixed-due-date');

    // Data padrão: dia 10 ou 20 do mês atual
    const today = new Date();
    today.setDate(today.getDate() + 10);
    dateInput.value = today.toISOString().split('T')[0];

    if (presetName) {
      nameInput.value = presetName;
      typeSelect.value = PRESET_ICONS[presetName] ? presetName : 'Outro';
    } else {
      nameInput.value = '';
      typeSelect.value = 'Outro';
    }

    openModal(document.getElementById('fixed-modal'));
    setTimeout(() => {
      if (!nameInput.value) nameInput.focus();
      else document.getElementById('fixed-amount').focus();
    }, 100);
  }

  function openEditFixedModal(fixedId) {
    const fb = state.fixedBills.find(f => f.id === fixedId);
    if (!fb) return;

    document.getElementById('fixed-id').value = fb.id;
    document.getElementById('fixed-modal-title').textContent = 'Editar Conta Fixa';
    document.getElementById('fixed-name').value = fb.name;
    document.getElementById('fixed-amount').value = fb.amount;
    document.getElementById('fixed-due-date').value = fb.dueDate;
    document.getElementById('fixed-preset-type').value = fb.type || 'Outro';
    document.getElementById('fixed-notes').value = fb.notes || '';

    openModal(document.getElementById('fixed-modal'));
    setTimeout(() => document.getElementById('fixed-amount').focus(), 100);
  }

  function handleFixedFormSubmit(e) {
    e.preventDefault();
    const id = document.getElementById('fixed-id').value;
    const name = document.getElementById('fixed-name').value.trim();
    const amount = parseFloat(document.getElementById('fixed-amount').value);
    const dueDate = document.getElementById('fixed-due-date').value;
    const type = document.getElementById('fixed-preset-type').value;
    const notes = document.getElementById('fixed-notes').value.trim();

    if (!name || isNaN(amount) || amount <= 0 || !dueDate) {
      showToast('Preencha os campos obrigatórios corretamente.', 'warning');
      return;
    }

    if (id) {
      const idx = state.fixedBills.findIndex(f => f.id === id);
      if (idx > -1) {
        state.fixedBills[idx].name = name;
        state.fixedBills[idx].amount = amount;
        state.fixedBills[idx].dueDate = dueDate;
        state.fixedBills[idx].type = type;
        state.fixedBills[idx].notes = notes;
        saveToLocalStorage();
        renderAll();
        closeModal(document.getElementById('fixed-modal'));
        showToast(`Conta fixa "${name}" atualizada!`, 'success');
      }
    } else {
      const newFixed = {
        id: generateId(),
        name,
        amount,
        dueDate,
        type,
        notes,
        createdAt: new Date().toISOString()
      };

      state.fixedBills.push(newFixed);
      saveToLocalStorage();
      renderAll();
      closeModal(document.getElementById('fixed-modal'));
      showToast(`Conta fixa "${name}" adicionada com sucesso!`, 'success');
    }
  }

  // FLUXO DE MARCAR CONTA FIXA COMO PAGA (COM DATA E PRÓXIMO MÊS)
  function openPayFixedModal(fixedId) {
    const fb = state.fixedBills.find(f => f.id === fixedId);
    if (!fb) return;

    state.activeFixedForPayment = fb;

    document.getElementById('pay-fixed-item-id').value = fb.id;
    document.getElementById('pay-fixed-display-name').textContent = fb.name;
    document.getElementById('pay-fixed-display-badge').textContent = fb.type;
    document.getElementById('pay-fixed-display-due').textContent = formatDateBR(fb.dueDate);
    document.getElementById('pay-fixed-display-amount').textContent = formatMoney(fb.amount);

    // Campos preenchidos e editáveis
    document.getElementById('pay-fixed-amount').value = fb.amount;
    document.getElementById('pay-fixed-date').value = getTodayDateISO(); // Data do pagamento
    document.getElementById('pay-fixed-note').value = '';

    // Configuração da próxima fatura (+1 mês)
    document.getElementById('pay-fixed-generate-next').checked = true;
    document.getElementById('next-cycle-fields').style.display = 'grid';
    document.getElementById('next-cycle-date').value = addOneMonthToDate(fb.dueDate);
    document.getElementById('next-cycle-amount').value = fb.amount;

    openModal(document.getElementById('pay-fixed-modal'));
  }

  function handlePayFixedFormSubmit(e) {
    e.preventDefault();
    const fixedId = document.getElementById('pay-fixed-item-id').value;
    const paidAmount = parseFloat(document.getElementById('pay-fixed-amount').value);
    const paidDate = document.getElementById('pay-fixed-date').value;
    const method = document.getElementById('pay-fixed-method').value;
    const note = document.getElementById('pay-fixed-note').value.trim();
    const generateNext = document.getElementById('pay-fixed-generate-next').checked;
    const nextDate = document.getElementById('next-cycle-date').value;
    const nextAmount = parseFloat(document.getElementById('next-cycle-amount').value);

    const fb = state.fixedBills.find(f => f.id === fixedId);
    if (!fb) return;

    if (isNaN(paidAmount) || paidAmount <= 0 || !paidDate) {
      showToast('Informe o valor pago e a data do pagamento.', 'warning');
      return;
    }

    // 1. Arquiva no Histórico Geral de Pagamentos
    state.historyRecords.unshift({
      id: generateId(),
      type: 'fixed',
      fixedId: fb.id,
      title: fb.name,
      concessionaire: fb.type,
      amount: paidAmount,
      paidDate: paidDate, // Data do pagamento
      originalDueDate: fb.dueDate,
      method: method,
      notes: note || `Ref. vencimento ${formatDateBR(fb.dueDate)}`,
      createdAt: new Date().toISOString()
    });

    // 2. Trata o próximo ciclo ou remove a fatura quitada
    if (generateNext && nextDate && !isNaN(nextAmount) && nextAmount > 0) {
      // Atualiza a conta fixa para o próximo mês
      fb.dueDate = nextDate;
      fb.amount = nextAmount;
      fb.updatedAt = new Date().toISOString();
      showToast(`Conta "${fb.name}" quitada em ${formatDateBR(paidDate)} e arquivada! Nova fatura agendada para ${formatDateBR(nextDate)}.`, 'success');
    } else {
      // Remove da lista de ativas (fica só no histórico)
      state.fixedBills = state.fixedBills.filter(f => f.id !== fixedId);
      showToast(`Conta "${fb.name}" quitada e arquivada no Histórico!`, 'success');
    }

    saveToLocalStorage();
    renderAll();
    closeModal(document.getElementById('pay-fixed-modal'));
  }

  // ========================================================================
  // EXCLUSÕES COM CONFIRMAÇÃO
  // ========================================================================
  function openConfirmModal({ title, subtitle, message, onConfirm }) {
    document.getElementById('confirm-title').textContent = title;
    document.getElementById('confirm-subtitle').textContent = subtitle;
    document.getElementById('confirm-message').innerHTML = message;
    state.confirmActionCallback = onConfirm;
    openModal(document.getElementById('confirm-modal'));
  }

  function confirmDeleteBill(billId) {
    const bill = state.bills.find(b => b.id === billId);
    if (!bill) return;

    openConfirmModal({
      title: 'Excluir Dívida?',
      subtitle: 'Essa ação removerá a dívida do sistema.',
      message: `Deseja realmente apagar a dívida <strong>"${escapeHTML(bill.title)}"</strong> no valor de <strong>${formatMoney(bill.totalAmount)}</strong>?`,
      onConfirm: () => {
        state.bills = state.bills.filter(b => b.id !== billId);
        saveToLocalStorage();
        renderAll();
        showToast(`Dívida "${bill.title}" excluída.`, 'info');
      }
    });
  }

  function confirmDeleteFixed(fixedId) {
    const fb = state.fixedBills.find(f => f.id === fixedId);
    if (!fb) return;

    openConfirmModal({
      title: 'Excluir Conta Fixa?',
      subtitle: 'A conta será removida das contas ativas.',
      message: `Deseja apagar a conta fixa <strong>"${escapeHTML(fb.name)}"</strong> de <strong>${formatMoney(fb.amount)}</strong>?`,
      onConfirm: () => {
        state.fixedBills = state.fixedBills.filter(f => f.id !== fixedId);
        saveToLocalStorage();
        renderAll();
        showToast(`Conta fixa "${fb.name}" removida.`, 'info');
      }
    });
  }

  function confirmDeletePayment(billId, paymentId) {
    const bill = state.bills.find(b => b.id === billId);
    if (!bill) return;

    const p = bill.payments.find(pay => pay.id === paymentId);
    if (!p) return;

    openConfirmModal({
      title: 'Estornar Pagamento?',
      subtitle: 'O valor será devolvido ao saldo restante da dívida.',
      message: `Deseja estornar a parcela de <strong>${formatMoney(p.amount)}</strong> paga em <strong>${formatDateBR(p.date)}</strong>?`,
      onConfirm: () => {
        bill.payments = bill.payments.filter(pay => pay.id !== paymentId);
        state.historyRecords = state.historyRecords.filter(r => r.id !== paymentId);
        saveToLocalStorage();
        renderAll();
        showToast('Parcela estornada e saldo recalculado!', 'info');
      }
    });
  }

  function confirmDeleteHistoryRecord(recordId) {
    const rec = state.historyRecords.find(r => r.id === recordId);
    if (!rec) return;

    openConfirmModal({
      title: 'Remover do Histórico?',
      subtitle: 'O registro de quitação será apagado deste extrato.',
      message: `Deseja remover o pagamento de <strong>"${escapeHTML(rec.title)}"</strong> (${formatMoney(rec.amount)}) do histórico?`,
      onConfirm: () => {
        state.historyRecords = state.historyRecords.filter(r => r.id !== recordId);
        saveToLocalStorage();
        renderAll();
        showToast('Registro removido do histórico.', 'info');
      }
    });
  }

  // ========================================================================
  // EXPORTAÇÃO PARA PLANILHA DO EXCEL (.XLSX) E CSV
  // ========================================================================
  function exportToExcel() {
    if (state.bills.length === 0 && state.fixedBills.length === 0 && state.historyRecords.length === 0) {
      showToast('Não há dados para exportar no momento.', 'warning');
      return;
    }

    // Se a biblioteca SheetJS estiver presente, gera arquivo .XLSX com abas separadas
    if (typeof XLSX !== 'undefined') {
      try {
        const wb = XLSX.utils.book_new();

        // Aba 1: Dívidas & Abatimentos
        const debtsData = state.bills.map(b => {
          const m = getBillMetrics(b);
          return {
            'Nome da Dívida': b.title,
            'Categoria': b.category,
            'Valor Total Original (R$)': m.totalAmount,
            'Total Já Pago (R$)': m.totalPaid,
            'Saldo Restante (R$)': m.remainingAmount,
            '% Quitado': `${m.percentPaid}%`,
            'Vencimento': formatDateBR(b.dueDate),
            'Status': m.statusLabel,
            'Parcelas Pagas': m.paymentsCount,
            'Observações': b.notes || ''
          };
        });

        // Aba 2: Detalhamento de Parcelas Pagas com Datas
        const paymentRows = [];
        state.bills.forEach(b => {
          (b.payments || []).forEach(p => {
            paymentRows.push({
              'Dívida Relacionada': b.title,
              'Data do Pagamento': formatDateBR(p.date),
              'Valor Pago (R$)': Number(p.amount) || 0,
              'Forma de Pagamento': p.method || 'Não especificada',
              'Comprovante / Anotação': p.note || ''
            });
          });
        });

        // Aba 3: Contas Fixas Mensais
        const today = getTodayDateISO();
        const fixedData = state.fixedBills.map(fb => {
          const isOverdue = fb.dueDate && fb.dueDate < today;
          return {
            'Conta Fixa': fb.name,
            'Tipo / Concessionária': fb.type,
            'Valor da Fatura (R$)': Number(fb.amount) || 0,
            'Data de Vencimento': formatDateBR(fb.dueDate),
            'Situação': isOverdue ? 'Atrasada / Vencida' : 'Em dia',
            'Observações': fb.notes || ''
          };
        });

        // Aba 4: Histórico Geral Consolidado
        const historyData = state.historyRecords.map(r => ({
          'Tipo de Lançamento': r.type === 'fixed' ? 'Conta Fixa Quitada' : 'Abatimento de Dívida',
          'Conta / Dívida': r.title,
          'Data do Pagamento': formatDateBR(r.paidDate),
          'Valor Quitado (R$)': Number(r.amount) || 0,
          'Forma de Pagamento': r.method || '',
          'Anotações / Comprovante': r.notes || ''
        }));

        // Aba 5: Compras de Cartão de Crédito e Parcelas Faltantes
        const cardPurchasesData = [];
        state.bills.forEach(b => {
          if (b.category === 'Cartão de Crédito' && Array.isArray(b.purchases)) {
            b.purchases.forEach(p => {
              const pm = getPurchaseMetrics(p, b.closingDay);
              cardPurchasesData.push({
                'Cartão': b.title,
                'Loja / Compra': p.description,
                'Valor Total da Compra (R$)': pm.totalAmount,
                'Plano (Parcelas)': `${pm.installmentsCount}x`,
                'Parcelas Pagas': pm.paidInstallments,
                'Parcelas Faltantes': pm.remainingInstallments,
                'Parcela / Mês (R$)': pm.installmentAmount,
                'A Pagar Neste Mês (R$)': pm.monthAmount,
                'Saldo Restante Futuro (R$)': pm.remainingAmount,
                'Situação': pm.isCompleted ? 'Quitada' : 'Em andamento'
              });
            });
          }
        });

        // Adiciona as planilhas ao Workbook
        const wsDebts = XLSX.utils.json_to_sheet(debtsData.length ? debtsData : [{ 'Aviso': 'Nenhuma dívida cadastrada' }]);
        const wsPayments = XLSX.utils.json_to_sheet(paymentRows.length ? paymentRows : [{ 'Aviso': 'Nenhum pagamento registrado' }]);
        const wsFixed = XLSX.utils.json_to_sheet(fixedData.length ? fixedData : [{ 'Aviso': 'Nenhuma conta fixa cadastrada' }]);
        const wsHistory = XLSX.utils.json_to_sheet(historyData.length ? historyData : [{ 'Aviso': 'Nenhum histórico registrado' }]);

        // Ajusta larguras de colunas automaticamente
        [wsDebts, wsPayments, wsFixed, wsHistory].forEach(ws => {
          ws['!cols'] = [
            { wch: 28 }, { wch: 22 }, { wch: 20 }, { wch: 20 }, { wch: 20 }, { wch: 15 }, { wch: 18 }, { wch: 25 }
          ];
        });

        XLSX.utils.book_append_sheet(wb, wsDebts, 'Dívidas & Abatimentos');
        XLSX.utils.book_append_sheet(wb, wsPayments, 'Parcelas Pagas (Datas)');
        XLSX.utils.book_append_sheet(wb, wsFixed, 'Contas Fixas');
        XLSX.utils.book_append_sheet(wb, wsHistory, 'Histórico Geral');

        if (cardPurchasesData.length > 0) {
          const wsCardPurchases = XLSX.utils.json_to_sheet(cardPurchasesData);
          wsCardPurchases['!cols'] = [
            { wch: 25 }, { wch: 25 }, { wch: 20 }, { wch: 15 }, { wch: 15 }, { wch: 15 }, { wch: 18 }, { wch: 20 }, { wch: 22 }, { wch: 15 }
          ];
          XLSX.utils.book_append_sheet(wb, wsCardPurchases, 'Compras Cartão (Parcelas)');
        }

        // Dispara download do arquivo .xlsx
        const fileName = `ContasFlow_Planilha_${getTodayDateISO()}.xlsx`;
        XLSX.writeFile(wb, fileName);

        const modal = document.getElementById('backup-modal');
        if (modal.classList.contains('active')) closeModal(modal);

        showToast('Planilha Excel (.xlsx) baixada com sucesso! 📊', 'success');
        return;
      } catch (err) {
        console.warn('Erro ao gerar via SheetJS, usando exportador CSV:', err);
      }
    }

    // Se estiver offline ou sem biblioteca, gera CSV padrão Excel
    exportToCSV();
  }

  function exportToCSV() {
    // Formato CSV com delimitador ';' e BOM UTF-8 (\uFEFF) para abrir diretamente no Excel Brasil
    let csvContent = '\uFEFF';

    // 1. DÍVIDAS
    csvContent += '--- DÍVIDAS & ABATIMENTOS ---\n';
    csvContent += 'Nome da Dívida;Categoria;Valor Original (R$);Já Pago (R$);Saldo Restante (R$);% Quitado;Vencimento;Status;Qtd Parcelas;Observações\n';
    state.bills.forEach(b => {
      const m = getBillMetrics(b);
      csvContent += `"${b.title}";"${b.category}";"${m.totalAmount.toFixed(2)}";"${m.totalPaid.toFixed(2)}";"${m.remainingAmount.toFixed(2)}";"${m.percentPaid}%";"${formatDateBR(b.dueDate)}";"${m.statusLabel}";"${m.paymentsCount}";"${b.notes || ''}"\n`;
    });

    // 2. PARCELAS PAGAS COM DATAS
    csvContent += '\n--- PARCELAS PAGAS (DATAS) ---\n';
    csvContent += 'Dívida;Data do Pagamento;Valor Pago (R$);Forma de Pagamento;Comprovante / Anotação\n';
    state.bills.forEach(b => {
      (b.payments || []).forEach(p => {
        csvContent += `"${b.title}";"${formatDateBR(p.date)}";"${Number(p.amount).toFixed(2)}";"${p.method || ''}";"${p.note || ''}"\n`;
      });
    });

    // 3. CONTAS FIXAS
    csvContent += '\n--- CONTAS FIXAS MENSAIS ---\n';
    csvContent += 'Conta Fixa;Tipo / Concessionária;Valor da Fatura (R$);Vencimento;Status;Observações\n';
    const today = getTodayDateISO();
    state.fixedBills.forEach(fb => {
      const isOverdue = fb.dueDate && fb.dueDate < today;
      csvContent += `"${fb.name}";"${fb.type}";"${Number(fb.amount).toFixed(2)}";"${formatDateBR(fb.dueDate)}";"${isOverdue ? 'Vencida' : 'Em dia'}";"${fb.notes || ''}"\n`;
    });

    // 4. HISTÓRICO GERAL
    csvContent += '\n--- HISTÓRICO GERAL DE PAGAMENTOS ---\n';
    csvContent += 'Tipo;Conta / Dívida;Data do Pagamento;Valor Quitado (R$);Forma de Pagamento;Anotações\n';
    state.historyRecords.forEach(r => {
      csvContent += `"${r.type === 'fixed' ? 'Conta Fixa' : 'Abatimento'}";"${r.title}";"${formatDateBR(r.paidDate)}";"${Number(r.amount).toFixed(2)}";"${r.method || ''}";"${r.notes || ''}"\n`;
    });

    // 5. COMPRAS DE CARTÃO DE CRÉDITO & PARCELAS FALTANTES
    csvContent += '\n--- COMPRAS DE CARTÃO DE CRÉDITO & PARCELAS FALTANTES ---\n';
    csvContent += 'Cartão;Loja / Compra;Valor Total (R$);Plano;Parcelas Pagas;Parcelas Faltantes;Parcela / Mês (R$);A Pagar Este Mês (R$);Saldo Restante (R$);Situação\n';
    state.bills.forEach(b => {
      if (b.category === 'Cartão de Crédito' && Array.isArray(b.purchases)) {
        b.purchases.forEach(p => {
          const pm = getPurchaseMetrics(p, b.closingDay);
          csvContent += `"${b.title}";"${p.description}";"${pm.totalAmount.toFixed(2)}";"${pm.installmentsCount}x";"${pm.paidInstallments}";"${pm.remainingInstallments}";"${pm.installmentAmount.toFixed(2)}";"${pm.monthAmount.toFixed(2)}";"${pm.remainingAmount.toFixed(2)}";"${pm.isCompleted ? 'Quitada' : 'Em andamento'}"\n`;
        });
      }
    });

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ContasFlow_Planilha_${getTodayDateISO()}.csv`;
    link.click();
    URL.revokeObjectURL(url);

    const modal = document.getElementById('backup-modal');
    if (modal.classList.contains('active')) closeModal(modal);

    showToast('Planilha CSV compatível com Excel baixada com sucesso!', 'success');
  }

  function exportHistoryToExcel() {
    if (state.historyRecords.length === 0) {
      showToast('O histórico ainda não possui pagamentos para exportar.', 'warning');
      return;
    }

    if (typeof XLSX !== 'undefined') {
      try {
        const wb = XLSX.utils.book_new();
        const historyData = state.historyRecords.map(r => ({
          'Tipo de Pagamento': r.type === 'fixed' ? 'Conta Fixa Quitada' : 'Abatimento de Dívida',
          'Conta / Dívida': r.title,
          'Data do Pagamento': formatDateBR(r.paidDate),
          'Valor Quitado (R$)': Number(r.amount) || 0,
          'Forma de Pagamento': r.method || 'Não especificada',
          'Detalhes / Comprovante': r.notes || ''
        }));

        const ws = XLSX.utils.json_to_sheet(historyData);
        ws['!cols'] = [{ wch: 22 }, { wch: 28 }, { wch: 18 }, { wch: 18 }, { wch: 20 }, { wch: 30 }];
        XLSX.utils.book_append_sheet(wb, ws, 'Extrato de Pagamentos');
        XLSX.writeFile(wb, `ContasFlow_Extrato_${getTodayDateISO()}.xlsx`);
        showToast('Extrato do Histórico em Excel baixado com sucesso!', 'success');
        return;
      } catch (e) {
        console.warn(e);
      }
    }
    exportToCSV();
  }

  // ========================================================================
  // BACKUP & DADOS DE EXEMPLO (Completo com dívida de 8k e 1.5k pago em 3x)
  // ========================================================================
  function exportDataAsJSON() {
    const dataToExport = {
      app: 'ContasFlow',
      version: '2.0',
      exportedAt: new Date().toISOString(),
      bills: state.bills,
      fixedBills: state.fixedBills,
      historyRecords: state.historyRecords
    };

    const blob = new Blob([JSON.stringify(dataToExport, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `backup_contasflow_${getTodayDateISO()}.json`;
    link.click();
    URL.revokeObjectURL(url);
    showToast('Backup completo exportado com sucesso!', 'success');
  }

  function handleImportJSON(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function (e) {
      try {
        const importedData = JSON.parse(e.target.result);
        if (importedData && (importedData.bills || importedData.fixedBills)) {
          state.bills = importedData.bills || [];
          state.fixedBills = importedData.fixedBills || [];
          state.historyRecords = importedData.historyRecords || [];
        } else if (Array.isArray(importedData)) {
          state.bills = importedData;
        } else {
          throw new Error('Arquivo de backup inválido.');
        }

        saveToLocalStorage();
        renderAll();
        closeModal(document.getElementById('backup-modal'));
        showToast('Dados restaurados com sucesso!', 'success');
      } catch (err) {
        showToast('Erro ao importar backup: ' + err.message, 'error');
      } finally {
        event.target.value = '';
      }
    };
    reader.readAsText(file);
  }

  function resetAllData() {
    openConfirmModal({
      title: 'Zerar Todos os Dados?',
      subtitle: 'Atenção: todos os registros serão perdidos.',
      message: 'Tem certeza absoluta que deseja apagar todas as dívidas, contas fixas e histórico?',
      onConfirm: () => {
        state.bills = [];
        state.fixedBills = [];
        state.historyRecords = [];
        saveToLocalStorage();
        renderAll();
        closeModal(document.getElementById('backup-modal'));
        showToast('Todos os dados foram resetados.', 'info');
      }
    });
  }

  // Carregar Dados de Exemplo (com dívida de 8k e 1.5k pago em 3x + contas fixas)
  function loadSampleData() {
    const today = new Date();
    const plusDays = (days) => {
      const d = new Date(today);
      d.setDate(d.getDate() + days);
      return d.toISOString().split('T')[0];
    };
    const minusDays = (days) => {
      const d = new Date(today);
      d.setDate(d.getDate() - days);
      return d.toISOString().split('T')[0];
    };

    // 1. Dívida exatamente como o usuário exemplificou (R$ 8.000,00 com R$ 1.500,00 pago em 3 meses!)
    const debtId = generateId();
    const p1Id = generateId();
    const p2Id = generateId();
    const p3Id = generateId();

    const sampleBills = [
      {
        id: debtId,
        title: 'Acordo Empréstimo Bancário',
        category: 'Empréstimo/Financiamento',
        totalAmount: 8000.00,
        dueDate: plusDays(15),
        notes: 'Total de 8 mil renegociado em parcelas de 500',
        createdAt: new Date().toISOString(),
        payments: [
          {
            id: p1Id,
            amount: 500.00,
            date: minusDays(60), // Pago há 2 meses
            method: 'Pix',
            note: '1ª Parcela quitada',
            createdAt: new Date().toISOString()
          },
          {
            id: p2Id,
            amount: 500.00,
            date: minusDays(30), // Pago há 1 mês
            method: 'Boleto',
            note: '2ª Parcela quitada',
            createdAt: new Date().toISOString()
          },
          {
            id: p3Id,
            amount: 500.00,
            date: minusDays(5), // Pago neste mês
            method: 'Pix',
            note: '3ª Parcela quitada',
            createdAt: new Date().toISOString()
          }
        ]
      },
      {
        id: generateId(),
        title: 'Fatura Cartão Nubank',
        category: 'Cartão de Crédito',
        totalAmount: 1000.00,
        dueDate: plusDays(5),
        notes: 'Cartão com compras parceladas em diferentes lojas',
        createdAt: new Date().toISOString(),
        purchases: [
          {
            id: generateId(),
            description: 'Loja A - Magazine Luiza',
            totalAmount: 500.00,
            installmentsCount: 2,
            paidInstallments: 0,
            installmentAmount: 250.00,
            createdAt: new Date().toISOString()
          },
          {
            id: generateId(),
            description: 'Loja B - Zara Roupas',
            totalAmount: 500.00,
            installmentsCount: 5,
            paidInstallments: 0,
            installmentAmount: 100.00,
            createdAt: new Date().toISOString()
          }
        ],
        payments: []
      }
    ];

    // 2. Contas Fixas solicitadas pelo usuário (Enel, Claro, Gás, Condomínio, Seguro do Carro)
    // Inclui duas faturas da Enel (uma vencida e uma nova) conforme pedido do usuário!
    const sampleFixed = [
      {
        id: generateId(),
        name: 'Enel - Fatura Mês Anterior (Atrasada)',
        type: 'Enel',
        amount: 215.40,
        dueDate: minusDays(12), // Vencida!
        notes: 'Segunda via pendente',
        createdAt: new Date().toISOString()
      },
      {
        id: generateId(),
        name: 'Enel - Energia Elétrica (Mês Atual)',
        type: 'Enel',
        amount: 195.80,
        dueDate: plusDays(8),
        notes: 'Consumo do mês',
        createdAt: new Date().toISOString()
      },
      {
        id: generateId(),
        name: 'Claro - Internet Fibra + Celular',
        type: 'Claro',
        amount: 149.90,
        dueDate: plusDays(10),
        notes: 'Plano 500 Mega',
        createdAt: new Date().toISOString()
      },
      {
        id: generateId(),
        name: 'Gás Encanado (Naturgy)',
        type: 'Gás',
        amount: 68.50,
        dueDate: plusDays(14),
        notes: 'Consumo doméstico',
        createdAt: new Date().toISOString()
      },
      {
        id: generateId(),
        name: 'Taxa de Condomínio',
        type: 'Condomínio',
        amount: 580.00,
        dueDate: plusDays(5),
        notes: 'Incluso fundo de reserva',
        createdAt: new Date().toISOString()
      },
      {
        id: generateId(),
        name: 'Seguro do Carro (Porto Seguro)',
        type: 'Seguro do Carro',
        amount: 285.00,
        dueDate: plusDays(18),
        notes: 'Parcela da apólice anual',
        createdAt: new Date().toISOString()
      }
    ];

    // 3. Registros de Histórico Geral
    const sampleHistory = [
      {
        id: p1Id,
        type: 'debt',
        billId: debtId,
        title: 'Acordo Empréstimo Bancário',
        amount: 500.00,
        paidDate: minusDays(60),
        method: 'Pix',
        notes: '1ª Parcela quitada',
        createdAt: new Date().toISOString()
      },
      {
        id: p2Id,
        type: 'debt',
        billId: debtId,
        title: 'Acordo Empréstimo Bancário',
        amount: 500.00,
        paidDate: minusDays(30),
        method: 'Boleto',
        notes: '2ª Parcela quitada',
        createdAt: new Date().toISOString()
      },
      {
        id: p3Id,
        type: 'debt',
        billId: debtId,
        title: 'Acordo Empréstimo Bancário',
        amount: 500.00,
        paidDate: minusDays(5),
        method: 'Pix',
        notes: '3ª Parcela quitada',
        createdAt: new Date().toISOString()
      },
      {
        id: generateId(),
        type: 'fixed',
        title: 'Claro - Internet',
        amount: 149.90,
        paidDate: minusDays(20),
        method: 'Pix',
        notes: 'Fatura do mês anterior liquidada',
        createdAt: new Date().toISOString()
      },
      {
        id: generateId(),
        type: 'fixed',
        title: 'Gás Encanado',
        amount: 72.10,
        paidDate: minusDays(22),
        method: 'Débito Automático',
        notes: 'Quitado no vencimento',
        createdAt: new Date().toISOString()
      }
    ];

    state.bills = sampleBills;
    state.fixedBills = sampleFixed;
    state.historyRecords = sampleHistory;

    saveToLocalStorage();
    renderAll();
    closeModal(document.getElementById('backup-modal'));
    showToast('Exemplos carregados com sucesso! Veja as 3 abas e o dropdown de pagamentos.', 'success');
  }

  // ========================================================================
  // INICIALIZAÇÃO DE EVENTOS DO SISTEMA
  // ========================================================================
  function initEvents() {
    // Tema
    document.getElementById('theme-toggle-btn').addEventListener('click', toggleTheme);

    // Navegação por Abas
    document.querySelectorAll('.nav-tab').forEach(btn => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    // Botão Principal no Header ("Nova Dívida" ou "Nova Conta Fixa")
    document.getElementById('main-add-action-btn').addEventListener('click', () => {
      if (state.activeTab === 'tab-fixed') {
        openCreateFixedModal();
      } else {
        openCreateBillModal();
      }
    });

    // Botão de Criar na Dívida Empty
    document.getElementById('empty-create-btn').addEventListener('click', openCreateBillModal);
    document.getElementById('load-sample-btn').addEventListener('click', loadSampleData);
    document.getElementById('modal-sample-btn').addEventListener('click', loadSampleData);

    // Botões de Contas Fixas
    document.getElementById('btn-new-custom-fixed').addEventListener('click', () => openCreateFixedModal());
    document.getElementById('fixed-empty-add-btn').addEventListener('click', () => openCreateFixedModal());

    // Atalhos Rápidos de Contas Fixas (Enel, Claro, Gás, Condomínio, Seguro)
    document.querySelectorAll('.preset-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        openCreateFixedModal(chip.dataset.preset);
      });
    });

    // Submissão dos Formulários
    document.getElementById('bill-form').addEventListener('submit', handleBillFormSubmit);
    document.getElementById('payment-form').addEventListener('submit', handlePaymentFormSubmit);
    document.getElementById('fixed-form').addEventListener('submit', handleFixedFormSubmit);
    document.getElementById('pay-fixed-form').addEventListener('submit', handlePayFixedFormSubmit);

    // Eventos de Cartão de Crédito (Compras & Parcelas)
    const billCatSelect = document.getElementById('bill-category');
    if (billCatSelect) {
      billCatSelect.addEventListener('change', (e) => handleCategoryChangeInModal(e.target.value));
    }

    const billClosingDayInput = document.getElementById('bill-closing-day');
    if (billClosingDayInput) {
      billClosingDayInput.addEventListener('input', () => {
        document.getElementById('bill-closing-day-error').textContent = '';
        renderModalPurchasesTable();
      });
    }

    const addPurchRowBtn = document.getElementById('btn-add-purchase-row');
    if (addPurchRowBtn) {
      addPurchRowBtn.addEventListener('click', addModalPurchaseRow);
    }

    const syncBillAmountBtn = document.getElementById('btn-sync-bill-amount');
    if (syncBillAmountBtn) {
      syncBillAmountBtn.addEventListener('click', () => {
        const sum = state.editingPurchases.reduce((acc, p) => acc + (Number(p.totalAmount) || 0), 0);
        if (sum > 0) {
          document.getElementById('bill-amount').value = sum.toFixed(2);
          showToast(`Valor total da dívida sincronizado para ${formatMoney(sum)}!`, 'info');
        }
      });
    }

    const cpmForm = document.getElementById('cpm-add-purchase-form');
    if (cpmForm) {
      cpmForm.addEventListener('submit', handleCpmAddPurchase);
    }

    const payMonthBtn = document.getElementById('pay-fill-month-btn');
    if (payMonthBtn) {
      payMonthBtn.addEventListener('click', () => {
        if (!state.activeBillForPayment) return;
        const m = getBillMetrics(state.activeBillForPayment);
        if (m.cardMetrics && m.cardMetrics.monthAmount > 0) {
          document.getElementById('pay-amount').value = m.cardMetrics.monthAmount.toFixed(2);
        }
      });
    }

    const cpmPayMonthBtn = document.getElementById('cpm-pay-month-btn');
    if (cpmPayMonthBtn) {
      cpmPayMonthBtn.addEventListener('click', () => {
        if (state.activeBillForPurchases) {
          const bId = state.activeBillForPurchases.id;
          const cm = getCreditCardMetrics(state.activeBillForPurchases);
          closeModal(document.getElementById('card-purchases-modal'));
          openPaymentModal(bId);
          if (cm.monthAmount > 0) {
            document.getElementById('pay-amount').value = cm.monthAmount.toFixed(2);
          }
        }
      });
    }

    // Checkbox de próximo ciclo
    document.getElementById('pay-fixed-generate-next').addEventListener('change', (e) => {
      document.getElementById('next-cycle-fields').style.display = e.target.checked ? 'grid' : 'none';
    });

    // Ações Rápidas de Pagamento de Dívida (Quitar Tudo / 50%)
    document.getElementById('pay-fill-full-btn').addEventListener('click', () => {
      if (!state.activeBillForPayment) return;
      const m = getBillMetrics(state.activeBillForPayment);
      document.getElementById('pay-amount').value = m.remainingAmount.toFixed(2);
    });

    document.getElementById('pay-fill-half-btn').addEventListener('click', () => {
      if (!state.activeBillForPayment) return;
      const m = getBillMetrics(state.activeBillForPayment);
      document.getElementById('pay-amount').value = (m.remainingAmount / 2).toFixed(2);
    });

    // Botão "Novo Pagamento" no Modal de Histórico Individual
    document.getElementById('hist-add-pay-btn').addEventListener('click', () => {
      if (state.activeBillForHistory) {
        closeModal(document.getElementById('history-modal'));
        openPaymentModal(state.activeBillForHistory.id);
      }
    });

    // Modal de Confirmação
    document.getElementById('confirm-action-btn').addEventListener('click', () => {
      if (typeof state.confirmActionCallback === 'function') {
        state.confirmActionCallback();
      }
      closeModal(document.getElementById('confirm-modal'));
    });

    // Backup & Exportação Excel
    document.getElementById('backup-btn').addEventListener('click', () => openModal(document.getElementById('backup-modal')));
    document.getElementById('export-json-btn').addEventListener('click', exportDataAsJSON);
    document.getElementById('import-json-input').addEventListener('change', handleImportJSON);
    document.getElementById('reset-all-btn').addEventListener('click', resetAllData);

    // Botões de Exportar Planilha Excel
    const headerExcelBtn = document.getElementById('excel-export-header-btn');
    if (headerExcelBtn) headerExcelBtn.addEventListener('click', exportToExcel);

    const modalXlsxBtn = document.getElementById('modal-export-xlsx-btn');
    if (modalXlsxBtn) modalXlsxBtn.addEventListener('click', exportToExcel);

    const modalCsvBtn = document.getElementById('modal-export-csv-btn');
    if (modalCsvBtn) modalCsvBtn.addEventListener('click', exportToCSV);

    const histExcelBtn = document.getElementById('btn-export-history-excel');
    if (histExcelBtn) histExcelBtn.addEventListener('click', exportHistoryToExcel);

    // Busca e Filtros de Dívidas
    let searchTimer = null;
    const searchInput = document.getElementById('search-input');
    const clearSearchBtn = document.getElementById('clear-search-btn');

    searchInput.addEventListener('input', (e) => {
      clearTimeout(searchTimer);
      state.searchTerm = e.target.value.trim();
      clearSearchBtn.style.display = state.searchTerm ? 'block' : 'none';
      searchTimer = setTimeout(renderDebts, 150);
    });

    clearSearchBtn.addEventListener('click', () => {
      searchInput.value = '';
      state.searchTerm = '';
      clearSearchBtn.style.display = 'none';
      renderDebts();
      searchInput.focus();
    });

    document.querySelectorAll('#status-filters .filter-pill').forEach(pill => {
      pill.addEventListener('click', () => {
        document.querySelectorAll('#status-filters .filter-pill').forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
        state.currentFilter = pill.dataset.filter;
        renderDebts();
      });
    });

    document.getElementById('category-filter').addEventListener('change', (e) => {
      state.currentCategory = e.target.value;
      renderDebts();
    });

    document.getElementById('sort-select').addEventListener('change', (e) => {
      state.currentSort = e.target.value;
      renderDebts();
    });

    // Visualização (Grid vs Lista)
    document.getElementById('view-grid-btn').addEventListener('click', () => {
      state.viewMode = 'grid';
      localStorage.setItem(VIEW_KEY, 'grid');
      document.getElementById('view-grid-btn').classList.add('active');
      document.getElementById('view-list-btn').classList.remove('active');
      renderDebts();
    });

    document.getElementById('view-list-btn').addEventListener('click', () => {
      state.viewMode = 'list';
      localStorage.setItem(VIEW_KEY, 'list');
      document.getElementById('view-list-btn').classList.add('active');
      document.getElementById('view-grid-btn').classList.remove('active');
      renderDebts();
    });

    // Filtros da Aba de Histórico Geral
    document.querySelectorAll('#history-type-filters .filter-pill').forEach(pill => {
      pill.addEventListener('click', () => {
        document.querySelectorAll('#history-type-filters .filter-pill').forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
        state.historyTypeFilter = pill.dataset.type;
        renderGeneralHistory();
      });
    });

    document.getElementById('history-search-input').addEventListener('input', (e) => {
      state.historySearchTerm = e.target.value.trim();
      renderGeneralHistory();
    });

    initModalDismissHandlers();
  }

  // Inicialização
  function init() {
    initTheme();
    loadFromLocalStorage();
    initEvents();

    // Se estiver vazio na primeira abertura, carrega os exemplos automaticamente para surpreender positivamente
    if (state.bills.length === 0 && state.fixedBills.length === 0 && state.historyRecords.length === 0) {
      loadSampleData();
    } else {
      renderAll();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
