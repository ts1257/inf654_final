document.addEventListener("DOMContentLoaded", function () {
  const mobile = document.querySelector(".sidenav#mobile-menu");
  if (mobile) M.Sidenav.init(mobile, { edge: "left" });
  const formSide = document.querySelector(".side-form");
  M.Sidenav.init(formSide, { edge: "left" });

  M.FormSelect.init(document.querySelectorAll("select"));
  M.Tooltip.init(document.querySelectorAll(".tooltipped"));
  M.Modal.init(document.querySelectorAll(".modal"));
  initializeFilters();
  setupAuthentication();
  setupInstallPrompt();

  document
    .getElementById("fab-add")
    .addEventListener("click", () => {
      // Check authentication before opening form
      const authService = window.authService;
      if (!authService || !authService.getCurrentUser()) {
        M.toast({
          html: "Please sign in to add transactions.",
          classes: "orange darken-2",
        });
        const authModal = document.getElementById("auth-modal");
        if (authModal) {
          M.Modal.getInstance(authModal).open();
        }
        return;
      }
      enterAddMode(true);
    });

  document
    .querySelector(".add-transaction")
    .addEventListener("submit", async (e) => {
      e.preventDefault();
      
      // Check authentication
      const authService = window.authService;
      if (!authService || !authService.getCurrentUser()) {
        M.toast({
          html: "Please sign in to add transactions.",
          classes: "orange darken-2",
        });
        const authModal = document.getElementById("auth-modal");
        if (authModal) {
          M.Modal.getInstance(authModal).open();
        }
        return;
      }

      const payload = collectTxFromForm();
      if (!payload) return;

      const isEdit = Boolean(payload.id);
      try {
        if (!store) {
          throw new Error("Data store unavailable.");
        }
        if (isEdit) {
          const original = currentTransactions.find((t) => t.id === payload.id);
          if (!original) {
            throw new Error("Transaction not found for editing.");
          }
          await store.update({ ...original, ...payload });
        } else {
          await store.create(payload);
        }
        enterAddMode(true);
        M.Sidenav.getInstance(formSide).close();
      } catch (error) {
        console.error("[UI] Failed to save transaction", error);
        let errorMessage = "Unable to save transaction. Please try again.";
        if (error.message && error.message.includes("authenticated")) {
          errorMessage = "Please sign in to save transactions.";
        }
        M.toast({
          html: errorMessage,
          classes: "red darken-2",
        });
      }
    });

  document.getElementById("cancel-edit").addEventListener("click", () => {
    enterAddMode(true);
    M.Sidenav.getInstance(formSide).close();
  });

  renderAll();

  setupDataLayer();
});

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("/serviceWorker.js").catch((error) => {
    console.warn("[ServiceWorker] Registration failed", error);
  });
}

let currentTransactions = [];
let store = null;
let lastOfflineToastTime = 0;
let lastOnlineToastTime = 0;
const OFFLINE_TOAST_COOLDOWN = 3000; // 3 seconds cooldown
const ONLINE_TOAST_COOLDOWN = 2000; // 2 seconds cooldown

async function setupDataLayer() {
  store = window.dataStore;
  if (!store) {
    console.error(
      "[UI] Data store is not available. Check script loading order."
    );
    return;
  }

  // Wait a bit for auth to initialize
  await new Promise((resolve) => setTimeout(resolve, 100));

  try {
    currentTransactions = await store.init();
    renderAll();
    store.subscribe(handleDataUpdate);
    // Don't show offline toast here - let handleDataUpdate handle it
  } catch (error) {
    console.error("[UI] Failed to initialize data layer", error);
    M.toast({
      html: "Unable to load data. Using offline cache.",
      classes: "orange darken-2",
    });
    currentTransactions = [];
    renderAll();
  }
}

function handleDataUpdate({ data, reason, meta }) {
  currentTransactions = Array.isArray(data) ? data.slice() : [];
  renderAll();

  const now = Date.now();
  const isOfflineReason = reason === "initial-offline" || reason === "offline" || reason === "sync-failed";
  const isOnlineReason = reason === "online" || reason === "sync-complete";
  const timeSinceLastOfflineToast = now - lastOfflineToastTime;
  const timeSinceLastOnlineToast = now - lastOnlineToastTime;
  const shouldShowOfflineToast = isOfflineReason && timeSinceLastOfflineToast > OFFLINE_TOAST_COOLDOWN;
  const shouldShowOnlineToast = isOnlineReason && timeSinceLastOnlineToast > ONLINE_TOAST_COOLDOWN;

  if (meta && meta.toast && meta.toast.message) {
    // For offline toasts, check cooldown to prevent duplicates
    if (isOfflineReason && !shouldShowOfflineToast) {
      // Skip this offline toast - one was shown recently
      return;
    }
    // For online toasts, check cooldown to prevent duplicates
    if (isOnlineReason && !shouldShowOnlineToast) {
      // Skip this online toast - one was shown recently
      return;
    }
    // Show toast from meta
    M.toast({
      html: meta.toast.message,
      classes: meta.toast.classes || "grey darken-3 white-text",
    });
    if (isOfflineReason) {
      lastOfflineToastTime = now;
    }
    if (isOnlineReason) {
      lastOnlineToastTime = now;
    }
    // Reset cooldown when switching states
    if (isOnlineReason) {
      lastOfflineToastTime = 0;
    }
    if (isOfflineReason) {
      lastOnlineToastTime = 0;
    }
  } else if (shouldShowOfflineToast) {
    // Only show offline toast if enough time has passed since last one
    M.toast({
      html: "Working offline. We'll sync changes when we can.",
      classes: "blue darken-2",
    });
    lastOfflineToastTime = now;
  }
  
  // Reset cooldown when switching states
  if (isOnlineReason) {
    lastOfflineToastTime = 0;
  }
  if (isOfflineReason) {
    lastOnlineToastTime = 0;
  }
}

function enterAddMode(reset = false) {
  document.getElementById("form-title").textContent = "Add Transaction";
  document.getElementById("submit-label").textContent = "Save";
  document.getElementById("cancel-edit").style.display = "none";
  document.getElementById("tx-id").value = "";
  if (reset) {
    document.querySelector(".add-transaction").reset();
    setSelectValue("tx-type", "expense");
    setSelectValue("tx-category", "Other");
    document.getElementById("tx-date").value = today(0);
    M.updateTextFields();
  }
}

function enterEditMode(tx) {
  document.getElementById("form-title").textContent = "Edit Transaction";
  document.getElementById("submit-label").textContent = "Update";
  document.getElementById("cancel-edit").style.display = "inline-block";
  document.getElementById("tx-id").value = tx.id;
  document.getElementById("tx-date").value = tx.date;
  document.getElementById("tx-desc").value = tx.desc;
  document.getElementById("tx-amount").value = tx.amount;
  setSelectValue("tx-type", tx.type);
  setSelectValue("tx-category", tx.category);
  M.updateTextFields();
}

window.__editTx = function (id) {
  const tx = currentTransactions.find((t) => t.id === id);
  if (!tx) {
    M.toast({
      html: "Transaction not found. It may have been removed.",
      classes: "orange darken-2",
    });
    return;
  }
  enterEditMode(tx);
  const formSide = document.querySelector(".side-form");
  M.Sidenav.getInstance(formSide).open();
};

function setSelectValue(id, val) {
  const el = document.getElementById(id);
  el.value = val;
  const inst = M.FormSelect.getInstance(el);
  if (inst) inst.destroy();
  M.FormSelect.init(el);
}

function today(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d.toISOString().slice(0, 10);
}

function collectTxFromForm() {
  const idValue = document.getElementById("tx-id").value;
  const id = idValue ? idValue : undefined;
  const date = document.getElementById("tx-date").value || today(0);
  const desc = document.getElementById("tx-desc").value.trim();
  const amount = parseFloat(document.getElementById("tx-amount").value);
  const type = document.getElementById("tx-type").value;
  const category = document.getElementById("tx-category").value;
  if (!desc || isNaN(amount)) {
    M.toast({
      html: "Please enter description and amount",
      classes: "red darken-2",
    });
    return null;
  }
  return {
    id,
    date,
    desc,
    amount: Number(amount),
    type,
    category,
  };
}

function renderAll() {
  const list = document.getElementById("tx-list");
  const empty = document.getElementById("empty");
  const filteredData = getFilteredData(currentTransactions)
    .slice()
    .sort((a, b) => (a.date < b.date ? 1 : -1));

  list.innerHTML = "";
  if (filteredData.length === 0) {
    empty.style.display = "block";
    const emptyMessage = document.querySelector("#empty p");
    
    // Check if user is signed in
    const authService = window.authService;
    const isSignedIn = authService && authService.getCurrentUser();
    
    if (
      currentFilters.search ||
      currentFilters.type ||
      currentFilters.category
    ) {
      emptyMessage.textContent =
        "No transactions match your current filters. Try adjusting your search criteria.";
    } else if (!isSignedIn) {
      emptyMessage.textContent = "Please sign in to access your finance data.";
    } else if (navigator.onLine) {
      emptyMessage.textContent =
        "No transactions yet. Click the + button to add one.";
    } else {
      emptyMessage.textContent =
        "No transactions found offline. Add one and we'll sync it later.";
    }
  } else {
    empty.style.display = "none";
    filteredData.forEach((tx) => list.appendChild(renderCard(tx)));
  }

  const income = currentTransactions
    .filter((t) => t.type === "income")
    .reduce((sum, t) => sum + Number(t.amount || 0), 0);
  const expense = currentTransactions
    .filter((t) => t.type === "expense")
    .reduce((sum, t) => sum + Number(t.amount || 0), 0);

  document.getElementById("sum-income").textContent = money(income);
  document.getElementById("sum-expense").textContent = money(expense);
  document.getElementById("sum-balance").textContent = money(income - expense);
}

function money(n) {
  return `$${Number(n).toFixed(2)}`;
}

function iconFor(category) {
  switch (category) {
    case "Food":
      return "restaurant";
    case "Transport":
      return "directions_bus";
    case "Bills":
      return "receipt_long";
    case "Shopping":
      return "shopping_bag";
    case "Salary":
      return "attach_money";
    default:
      return "category";
  }
}

function renderCard(tx) {
  const row = document.createElement("div");
  row.className = "card-panel white row valign-wrapper";

  row.innerHTML = `
    <div class="col s2 m1">
      <div class="tx-icon"><i class="material-icons">${iconFor(
        tx.category
      )}</i></div>
    </div>
    <div class="col s7 m9">
      <h6 class="black-text" style="margin:0;">
        ${escapeHtml(tx.desc)}
        <small class="amount"> ${tx.type === "income" ? "+" : "-"} ${money(
    tx.amount
  )}</small>
      </h6>
      <p class="tx-meta">${escapeHtml(tx.category)} • ${escapeHtml(tx.date)}</p>
    </div>
    <div class="actions col s3 m2 right-align">
      <button class="btn-flat" data-action="edit" title="Edit"><i class="material-icons">edit</i></button>
      <button class="btn-flat" data-action="delete" title="Delete"><i class="material-icons">delete_outline</i></button>
    </div>
  `;

  row
    .querySelector("[data-action='edit']")
    .addEventListener("click", () => window.__editTx(tx.id));
  row
    .querySelector("[data-action='delete']")
    .addEventListener("click", () => handleDelete(tx.id));

  return row;
}

async function handleDelete(id) {
  // Check authentication
  const authService = window.authService;
  if (!authService || !authService.getCurrentUser()) {
    M.toast({
      html: "Please sign in to delete transactions.",
      classes: "orange darken-2",
    });
    return;
  }

  try {
    if (!store) {
      throw new Error("Data store unavailable.");
    }
    await store.remove(id);
  } catch (error) {
    console.error("[UI] Failed to delete transaction", error);
    let errorMessage = "Unable to delete right now. Please try again.";
    if (error.message && error.message.includes("authenticated")) {
      errorMessage = "Please sign in to delete transactions.";
    }
    M.toast({
      html: errorMessage,
      classes: "red darken-2",
    });
  }
}

function escapeHtml(s) {
  return String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

let currentFilters = {
  search: "",
  type: "",
  category: "",
};

function initializeFilters() {
  const searchInput = document.getElementById("search-input");
  const filterType = document.getElementById("filter-type");
  const filterCategory = document.getElementById("filter-category");

  searchInput.addEventListener("input", (e) => {
    currentFilters.search = e.target.value.toLowerCase().trim();
    renderAll();
  });

  filterType.addEventListener("change", (e) => {
    currentFilters.type = e.target.value;
    renderAll();
  });

  filterCategory.addEventListener("change", (e) => {
    currentFilters.category = e.target.value;
    renderAll();
  });

  document.getElementById("clear-filters").addEventListener("click", () => {
    currentFilters = { search: "", type: "", category: "" };
    document.getElementById("search-input").value = "";
    document.getElementById("filter-type").value = "";
    document.getElementById("filter-category").value = "";

    M.FormSelect.init(document.querySelectorAll("select"));
    M.updateTextFields();

    renderAll();
  });
}

function filterTransactions(data) {
  return data.filter((tx) => {
    if (currentFilters.search) {
      const searchTerm = currentFilters.search;
      const matchesSearch =
        tx.desc.toLowerCase().includes(searchTerm) ||
        tx.category.toLowerCase().includes(searchTerm) ||
        tx.amount.toString().includes(searchTerm) ||
        tx.date.includes(searchTerm);

      if (!matchesSearch) return false;
    }

    if (currentFilters.type && tx.type !== currentFilters.type) {
      return false;
    }

    if (currentFilters.category && tx.category !== currentFilters.category) {
      return false;
    }

    return true;
  });
}

function getFilteredData(data) {
  return filterTransactions(data);
}

// Authentication UI handlers
function setupAuthentication() {
  const authService = window.authService;
  if (!authService) {
    console.error("[UI] Auth service not available");
    return;
  }

  // Subscribe to auth state changes
  authService.subscribe(handleAuthStateChange);

  // Initialize dropdown for user menu
  let userDropdown = null;

  // Auth form submission
  const authForm = document.getElementById("auth-form");
  const authModal = document.getElementById("auth-modal");
  const authSubmitLabel = document.getElementById("auth-submit-label");
  let isSignupMode = false;

  // Function to toggle between sign in and sign up
  function setupToggleLink() {
    const toggleContainer = document.querySelector("#auth-form .input-field.center p");
    const modalTitle = document.getElementById("auth-modal-title");
    const modalDescription = document.getElementById("auth-modal-description");
    
    if (!toggleContainer) return;

    // Update modal title and description
    if (modalTitle) {
      modalTitle.textContent = isSignupMode ? "Sign Up" : "Sign In";
    }
    if (modalDescription) {
      modalDescription.textContent = isSignupMode
        ? "Create a new account to start tracking your personal finance data."
        : "Please sign in to access your personal finance data.";
    }

    toggleContainer.innerHTML = isSignupMode
      ? 'Already have an account? <a href="#" id="toggle-auth" class="orange-text" style="text-decoration: underline; cursor: pointer;">Sign in</a>'
      : 'Don\'t have an account? <a href="#" id="toggle-auth" class="orange-text" style="text-decoration: underline; cursor: pointer;">Sign up</a>';

    const toggleLink = document.getElementById("toggle-auth");
    if (toggleLink) {
      toggleLink.addEventListener("click", (e) => {
        e.preventDefault();
        isSignupMode = !isSignupMode;
        authSubmitLabel.textContent = isSignupMode ? "Sign Up" : "Sign In";
        setupToggleLink();
      });
    }
  }

  // Set up initial toggle link
  const initialToggleLink = document.getElementById("toggle-signup");
  if (initialToggleLink) {
    initialToggleLink.addEventListener("click", (e) => {
      e.preventDefault();
      isSignupMode = true;
      authSubmitLabel.textContent = "Sign Up";
      setupToggleLink();
    });
  }

  // Initialize modal text on load
  setupToggleLink();

  authForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = document.getElementById("auth-email").value.trim();
    const password = document.getElementById("auth-password").value;
    const errorDiv = document.getElementById("auth-error");

    errorDiv.style.display = "none";
    errorDiv.textContent = "";

    try {
      if (isSignupMode) {
        await authService.signUp(email, password);
        M.toast({
          html: "Account created successfully! You are now signed in.",
          classes: "green darken-2",
        });
      } else {
        await authService.signIn(email, password);
        M.toast({
          html: "Signed in successfully!",
          classes: "green darken-2",
        });
      }
      const modalInstance = M.Modal.getInstance(authModal);
      modalInstance.close();
      authForm.reset();
    } catch (error) {
      console.error("[UI] Auth error", error);
      errorDiv.textContent = getAuthErrorMessage(error);
      errorDiv.style.display = "block";
    }
  });

  // Sign out handlers
  document.getElementById("sign-out-btn").addEventListener("click", async () => {
    try {
      await authService.signOut();
      M.toast({
        html: "Signed out successfully.",
        classes: "orange darken-2",
      });
    } catch (error) {
      console.error("[UI] Sign out error", error);
      M.toast({
        html: "Error signing out. Please try again.",
        classes: "red darken-2",
      });
    }
  });

  document
    .getElementById("sign-out-btn-mobile")
    .addEventListener("click", async () => {
      try {
        await authService.signOut();
        M.toast({
          html: "Signed out successfully.",
          classes: "orange darken-2",
        });
      } catch (error) {
        console.error("[UI] Sign out error", error);
        M.toast({
          html: "Error signing out. Please try again.",
          classes: "red darken-2",
        });
      }
    });
}

function handleAuthStateChange(user) {
  const signInNavItem = document.getElementById("sign-in-nav-item");
  const signInMobileItem = document.getElementById("sign-in-mobile-item");
  const authStatusNav = document.getElementById("auth-status-nav");
  const authStatusMobile = document.getElementById("auth-status-mobile");
  const authUserEmail = document.querySelector(".auth-user-email");
  const authUserEmailMobile = document.querySelector(".auth-user-email-mobile");
  const signOutBtnMobile = document.getElementById("sign-out-btn-mobile");
  const fabAdd = document.getElementById("fab-add");

  if (user) {
    // User is signed in
    signInNavItem.style.display = "none";
    signInMobileItem.style.display = "none";
    authStatusNav.style.display = "block";
    authStatusMobile.style.display = "block";
    if (authUserEmail) {
      authUserEmail.textContent = user.email;
      const signOutBtn = document.getElementById("sign-out-btn");
      // Add click handler for desktop to show sign out below email
      authUserEmail.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (signOutBtn) {
          signOutBtn.style.display = signOutBtn.style.display === "none" ? "block" : "none";
        }
      };
      // Close sign out button when clicking outside
      document.addEventListener("click", (e) => {
        if (signOutBtn && signOutBtn.style.display === "block") {
          if (!authUserEmail.contains(e.target) && !signOutBtn.contains(e.target)) {
            signOutBtn.style.display = "none";
          }
        }
      });
    }
    if (authUserEmailMobile) {
      authUserEmailMobile.textContent = user.email;
      // Add click handler for mobile to show sign out
      authUserEmailMobile.onclick = (e) => {
        e.preventDefault();
        if (signOutBtnMobile) {
          signOutBtnMobile.style.display = signOutBtnMobile.style.display === "none" ? "block" : "none";
        }
      };
    }
    
    // Show FAB button when signed in
    if (fabAdd) fabAdd.style.display = "block";

    // Reinitialize data store with user context
    if (window.dataStore && typeof window.dataStore.init === "function") {
      window.dataStore.init().then(() => {
        renderAll();
      });
    }
  } else {
    // User is signed out
    signInNavItem.style.display = "block";
    signInMobileItem.style.display = "block";
    authStatusNav.style.display = "none";
    authStatusMobile.style.display = "none";
    if (signOutBtnMobile) signOutBtnMobile.style.display = "none";
    
    // Hide FAB button when signed out
    if (fabAdd) fabAdd.style.display = "none";

    // Clear transactions when signed out
    currentTransactions = [];
    renderAll();
  }
}

function getAuthErrorMessage(error) {
  if (!error || !error.code) {
    return "An error occurred. Please try again.";
  }

  switch (error.code) {
    case "auth/user-not-found":
      return "No account found with this email. Check the email or sign up.";
    case "auth/wrong-password":
      return "Incorrect password. Please try again.";
    case "auth/email-already-in-use":
      return "This email is already registered. Please sign in instead.";
    case "auth/weak-password":
      return "Password should be at least 6 characters.";
    case "auth/invalid-email":
      return "Invalid email address.";
    case "auth/network-request-failed":
      return "Network error. Please check your connection.";
    default:
      return error.message || "Authentication failed. Please try again.";
  }
}

// PWA Installation Prompt
let deferredPrompt;

function setupInstallPrompt() {
  window.addEventListener("beforeinstallprompt", (e) => {
    // Prevent the mini-infobar from appearing on mobile
    e.preventDefault();
    // Stash the event so it can be triggered later
    deferredPrompt = e;
    // Show custom install button/prompt
    showInstallPrompt();
  });

  window.addEventListener("appinstalled", () => {
    console.log("PWA was installed");
    deferredPrompt = null;
    hideInstallPrompt();
    M.toast({
      html: "App installed successfully!",
      classes: "green darken-2",
    });
  });
}

function showInstallPrompt() {
  // Check if install prompt already exists
  let installBanner = document.getElementById("install-banner");
  if (installBanner) {
    installBanner.style.display = "block";
    return;
  }

  // Create install banner
  installBanner = document.createElement("div");
  installBanner.id = "install-banner";
  installBanner.className = "install-banner card-panel orange white-text";
  installBanner.innerHTML = `
    <div style="display: flex; align-items: center; gap: 12px;">
      <i class="material-icons">get_app</i>
      <div style="flex: 1;">
        <strong style="display: block; font-size: 0.95em;">Install Finance Tracker</strong>
        <span style="font-size: 0.85em; opacity: 0.9;">Better experience & offline access</span>
      </div>
      <button id="install-btn" class="btn white orange-text" style="margin: 0;">
        Install
      </button>
      <button id="dismiss-install" class="btn-flat white-text" style="min-width: 36px; padding: 0 8px;">
        <i class="material-icons">close</i>
      </button>
    </div>
  `;

  document.body.appendChild(installBanner);

  document.getElementById("install-btn").addEventListener("click", async () => {
    if (!deferredPrompt) {
      return;
    }

    // Show the install prompt
    deferredPrompt.prompt();

    // Wait for the user to respond to the prompt
    const { outcome } = await deferredPrompt.userChoice;

    if (outcome === "accepted") {
      console.log("User accepted the install prompt");
    } else {
      console.log("User dismissed the install prompt");
    }

    deferredPrompt = null;
    hideInstallPrompt();
  });

  document.getElementById("dismiss-install").addEventListener("click", () => {
    hideInstallPrompt();
    // Store dismissal in localStorage to avoid showing again for a while
    localStorage.setItem("install-prompt-dismissed", Date.now().toString());
  });

  // Auto-hide if user dismissed recently (within 7 days)
  const dismissed = localStorage.getItem("install-prompt-dismissed");
  if (dismissed) {
    const dismissedTime = parseInt(dismissed, 10);
    const sevenDays = 7 * 24 * 60 * 60 * 1000;
    if (Date.now() - dismissedTime < sevenDays) {
      hideInstallPrompt();
    }
  }
}

function hideInstallPrompt() {
  const installBanner = document.getElementById("install-banner");
  if (installBanner) {
    installBanner.style.display = "none";
  }
}
