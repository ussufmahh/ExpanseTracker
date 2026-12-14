(() => {
  "use strict";

  const STORAGE_KEY = "expensetracker_records_v1";

  const elements = {
    form: document.getElementById("transaction-form"),
    descInput: document.getElementById("desc-input"),
    amountInput: document.getElementById("amount-input"),
    typeSelect: document.getElementById("type-select"),
    categorySelect: document.getElementById("category-select"),
    formError: document.getElementById("form-error"),
    totalBalance: document.getElementById("total-balance"),
    totalIncome: document.getElementById("total-income"),
    totalExpense: document.getElementById("total-expense"),
    filterButtons: Array.from(document.querySelectorAll(".filter-btn")),
    clearAllBtn: document.getElementById("clear-all-btn"),
    emptyState: document.getElementById("empty-state"),
    emptyTitle: document.getElementById("empty-title"),
    emptySubtitle: document.getElementById("empty-subtitle"),
    transactionsList: document.getElementById("transactions-list"),
    confirmDialog: document.getElementById("confirm-dialog"),
    confirmCancelBtn: document.getElementById("confirm-cancel-btn"),
    confirmAcceptBtn: document.getElementById("confirm-accept-btn"),
    aboutBtn: document.getElementById("about-btn"),
    aboutDialog: document.getElementById("about-dialog"),
    aboutCloseBtn: document.getElementById("about-close-btn"),
    toastContainer: document.getElementById("toast-container"),
  };

  let transactions = [];
  let activeFilter = "all";
  let toastTimeoutId = null;

  function formatCurrency(value) {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(Math.abs(value));
  }

  function formatDate(isoString) {
    try {
      return new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date(isoString));
    } catch {
      return "";
    }
  }

  function isValidRecord(item) {
    return (
      item &&
      typeof item === "object" &&
      typeof item.id === "string" &&
      typeof item.description === "string" &&
      item.description.trim().length > 0 &&
      typeof item.amount === "number" &&
      Number.isFinite(item.amount) &&
      item.amount > 0 &&
      (item.type === "income" || item.type === "expense") &&
      typeof item.category === "string"
    );
  }

  function loadTransactions() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return [];
      }
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        window.localStorage.removeItem(STORAGE_KEY);
        return [];
      }
      const valid = parsed.filter(isValidRecord);
      if (valid.length !== parsed.length) {
        saveTransactions(valid);
      }
      return valid;
    } catch {
      try {
        window.localStorage.removeItem(STORAGE_KEY);
      } catch {
        // Ignore storage cleanup errors.
      }
      return [];
    }
  }

  function saveTransactions(items) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      showToast("Unable to save records to local storage.", "error");
    }
  }

  function showError(message) {
    elements.formError.textContent = message;
    elements.formError.hidden = false;
  }

  function clearError() {
    elements.formError.textContent = "";
    elements.formError.hidden = true;
    elements.descInput.classList.remove("is-invalid");
    elements.amountInput.classList.remove("is-invalid");
  }

  function showToast(message, type = "success") {
    if (toastTimeoutId !== null) {
      window.clearTimeout(toastTimeoutId);
    }

    elements.toastContainer.textContent = "";

    const toast = document.createElement("div");
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    elements.toastContainer.appendChild(toast);

    toastTimeoutId = window.setTimeout(() => {
      elements.toastContainer.textContent = "";
      toastTimeoutId = null;
    }, 2600);
  }

  function createIconSvg(paths, size = 16) {
    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("width", String(size));
    svg.setAttribute("height", String(size));
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");

    for (const def of paths) {
      const el = document.createElementNS(svgNS, def.tag);
      for (const [attr, value] of Object.entries(def.attrs)) {
        el.setAttribute(attr, value);
      }
      svg.appendChild(el);
    }

    return svg;
  }

  const ICONS = {
    income: [
      { tag: "polyline", attrs: { points: "23 6 13.5 15.5 8.5 10.5 1 18" } },
      { tag: "polyline", attrs: { points: "17 6 23 6 23 12" } },
    ],
    expense: [
      { tag: "polyline", attrs: { points: "23 18 13.5 8.5 8.5 13.5 1 6" } },
      { tag: "polyline", attrs: { points: "17 18 23 18 23 12" } },
    ],
    trash: [
      { tag: "polyline", attrs: { points: "3 6 5 6 21 6" } },
      { tag: "path", attrs: { d: "M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" } },
      { tag: "path", attrs: { d: "M10 11v6" } },
      { tag: "path", attrs: { d: "M14 11v6" } },
      { tag: "path", attrs: { d: "M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" } },
    ],
  };

  function renderSummary() {
    let income = 0;
    let expense = 0;

    for (const item of transactions) {
      if (item.type === "income") {
        income += item.amount;
      } else {
        expense += item.amount;
      }
    }

    const balance = income - expense;
    const balancePrefix = balance < 0 ? "-" : "";

    elements.totalBalance.textContent = `${balancePrefix}${formatCurrency(balance)}`;
    elements.totalIncome.textContent = `+${formatCurrency(income)}`;
    elements.totalExpense.textContent = `-${formatCurrency(expense)}`;
  }

  function createTransactionElement(item) {
    const li = document.createElement("li");
    li.className = "transaction-item";

    const iconBox = document.createElement("div");
    iconBox.className = `tx-icon-box is-${item.type}`;
    iconBox.appendChild(createIconSvg(ICONS[item.type], 17));

    const details = document.createElement("div");
    details.className = "tx-details";

    const title = document.createElement("span");
    title.className = "tx-title";
    title.textContent = item.description;
    title.title = item.description;

    const meta = document.createElement("div");
    meta.className = "tx-meta";

    const badge = document.createElement("span");
    badge.className = "tx-badge";
    badge.textContent = item.category;

    const dateEl = document.createElement("span");
    dateEl.textContent = formatDate(item.createdAt);

    meta.appendChild(badge);
    if (dateEl.textContent) {
      meta.appendChild(dateEl);
    }

    details.appendChild(title);
    details.appendChild(meta);

    const right = document.createElement("div");
    right.className = "tx-right";

    const amountEl = document.createElement("span");
    amountEl.className = `tx-amount is-${item.type}`;
    amountEl.textContent = `${item.type === "income" ? "+" : "-"}${formatCurrency(item.amount)}`;

    const divider = document.createElement("span");
    divider.className = "action-divider";
    divider.setAttribute("aria-hidden", "true");

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "icon-action icon-action-danger";
    deleteBtn.title = "Delete transaction";
    deleteBtn.setAttribute("aria-label", `Delete ${item.description}`);
    deleteBtn.appendChild(createIconSvg(ICONS.trash, 16));
    deleteBtn.addEventListener("click", () => {
      deleteTransaction(item.id);
    });

    right.appendChild(amountEl);
    right.appendChild(divider);
    right.appendChild(deleteBtn);

    li.appendChild(iconBox);
    li.appendChild(details);
    li.appendChild(right);

    return li;
  }

  function renderTransactions() {
    renderSummary();

    const hasAny = transactions.length > 0;
    elements.clearAllBtn.hidden = !hasAny;

    const visible = transactions.filter((item) => {
      if (activeFilter === "all") {
        return true;
      }
      return item.type === activeFilter;
    });

    const hasVisible = visible.length > 0;
    elements.emptyState.hidden = hasVisible;
    elements.transactionsList.hidden = !hasVisible;

    if (!hasVisible) {
      if (hasAny) {
        elements.emptyTitle.textContent = `No ${activeFilter} records`;
        elements.emptySubtitle.textContent = "Switch filters or add a new entry above.";
      } else {
        elements.emptyTitle.textContent = "No transactions yet";
        elements.emptySubtitle.textContent = "Add an income or expense entry above to start tracking your balance.";
      }
    }

    elements.transactionsList.textContent = "";
    const fragment = document.createDocumentFragment();
    for (const item of visible) {
      fragment.appendChild(createTransactionElement(item));
    }
    elements.transactionsList.appendChild(fragment);
  }

  function deleteTransaction(id) {
    transactions = transactions.filter((item) => item.id !== id);
    saveTransactions(transactions);
    renderTransactions();
    showToast("Transaction deleted.", "success");
  }

  function clearAllTransactions() {
    transactions = [];
    saveTransactions(transactions);
    renderTransactions();
    showToast("All transactions cleared.", "success");
  }

  function handleFormSubmit(event) {
    event.preventDefault();
    clearError();

    const description = elements.descInput.value.trim();
    const amount = Number.parseFloat(elements.amountInput.value);
    const type = elements.typeSelect.value === "income" ? "income" : "expense";
    const category = elements.categorySelect.value || "Other";

    if (!description) {
      elements.descInput.classList.add("is-invalid");
      showError("Please enter a description for the transaction.");
      elements.descInput.focus();
      return;
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      elements.amountInput.classList.add("is-invalid");
      showError("Please enter a valid amount greater than 0.");
      elements.amountInput.focus();
      return;
    }

    const record = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      description,
      amount: Math.round(amount * 100) / 100,
      type,
      category,
      createdAt: new Date().toISOString(),
    };

    transactions.unshift(record);
    saveTransactions(transactions);
    renderTransactions();

    elements.descInput.value = "";
    elements.amountInput.value = "";
    elements.descInput.focus();
    showToast("Transaction added.", "success");
  }

  function setupBackdropClose(dialog) {
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) {
        dialog.close();
      }
    });
  }

  function init() {
    transactions = loadTransactions();
    renderTransactions();

    elements.form.addEventListener("submit", handleFormSubmit);
    elements.descInput.addEventListener("input", clearError);
    elements.amountInput.addEventListener("input", clearError);

    for (const btn of elements.filterButtons) {
      btn.addEventListener("click", () => {
        activeFilter = btn.dataset.filter || "all";
        for (const other of elements.filterButtons) {
          other.classList.toggle("is-active", other === btn);
        }
        renderTransactions();
      });
    }

    elements.clearAllBtn.addEventListener("click", () => {
      if (typeof elements.confirmDialog.showModal === "function") {
        elements.confirmDialog.showModal();
        elements.confirmCancelBtn.focus();
      } else if (window.confirm("Clear all transactions? This cannot be undone.")) {
        clearAllTransactions();
      }
    });

    elements.confirmCancelBtn.addEventListener("click", () => {
      elements.confirmDialog.close();
    });

    elements.confirmAcceptBtn.addEventListener("click", () => {
      elements.confirmDialog.close();
      clearAllTransactions();
    });

    elements.aboutBtn.addEventListener("click", () => {
      if (typeof elements.aboutDialog.showModal === "function") {
        elements.aboutDialog.showModal();
        elements.aboutCloseBtn.focus();
      }
    });

    elements.aboutCloseBtn.addEventListener("click", () => {
      elements.aboutDialog.close();
    });

    setupBackdropClose(elements.confirmDialog);
    setupBackdropClose(elements.aboutDialog);
  }

  document.addEventListener("DOMContentLoaded", init);
})();
