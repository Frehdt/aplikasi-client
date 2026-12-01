// ==========================================================
// Austiar House Go — Client Ordering App
// ==========================================================
// Isi URL & Publishable Key Supabase Anda di sini agar terhubung ke backend.
// Jika dibiarkan kosong, aplikasi otomatis berjalan dalam Mode Demo lokal.
const SUPABASE_CONFIG = {
  url: window.ENV?.SUPABASE_URL || "https://vkfpsusvcishokkqneqk.supabase.co",
  anonKey: window.ENV?.SUPABASE_PUBLISHABLE_KEY || "sb_publishable_K5C7bRpRKunWewKWC_8raQ_p6N6A2gB",
};

const LOCAL_MENU_FALLBACK = [
  {
    id: "nasi-kucing-bakar-cakalang",
    name: "Nasi Kucing Bakar Cakalang",
    category: "nasi",
    price: 18000,
    description: "Nasi pulen dibakar daun pisang dengan suwiran cakalang asap pedas.",
    image: "assets/menu/nasi-kucing-bakar-cakalang.png",
  },
  {
    id: "nasi-kucing-teri-medan",
    name: "Nasi Kucing Teri Medan",
    category: "nasi",
    price: 15000,
    description: "Nasi hangat dengan sambal teri medan renyah dan aroma arang.",
    image: "assets/menu/nasi-kucing-teri-medan.png",
  },
  {
    id: "nasi-liwet-ayam-suwir",
    name: "Nasi Liwet Ayam Suwir",
    category: "nasi",
    price: 28000,
    description: "Nasi liwet gurih khas Surakarta dengan ayam suwir opor dan areh.",
    image: "assets/menu/nasi-liwet-ayam-suwir.png",
  },
  {
    id: "nasi-bakar-jamur-kemangi",
    name: "Nasi Bakar Jamur Kemangi",
    category: "nasi",
    price: 22000,
    description: "Nasi bakar harum kemangi berisi tumis jamur merang berbumbu.",
    image: "assets/menu/nasi-bakar-jamur-kemangi.png",
  },
  {
    id: "sego-gurih-krecek",
    name: "Sego Gurih Sambal Krecek",
    category: "nasi",
    price: 26000,
    description: "Nasi uduk keraton berpadu sambal goreng krecek pedas legit.",
    image: "assets/menu/sego-gurih-krecek.png",
  },
  {
    id: "sate-klathak-kambing",
    name: "Sate Klathak Kambing Muda",
    category: "sate",
    price: 45000,
    description: "Daging kambing muda tusuk jeruji, bumbu garam ketumbar, kuah gulai.",
    image: "assets/menu/sate-klathak-kambing.png",
  },
  {
    id: "sate-kulit-bacem",
    name: "Sate Kulit Bumbu Bacem",
    category: "sate",
    price: 12000,
    description: "Kulit ayam ungkep gula jawa yang dibakar karamel di atas arang.",
    image: "assets/menu/sate-kulit-bacem.png",
  },
  {
    id: "sate-telur-puyuh-bacem",
    name: "Sate Telur Puyuh Bacem",
    category: "sate",
    price: 12000,
    description: "Telur puyuh bacem manis gurih khas angkringan Yogyakarta.",
    image: "assets/menu/sate-telur-puyuh-bacem.png",
  },
  {
    id: "jadah-bakar-tempe-mendoan",
    name: "Jadah Bakar & Tempe Mendoan",
    category: "kudapan",
    price: 18000,
    description: "Ketan bakar gurih Merapi disajikan bersama tempe mendoan hangat.",
    image: "assets/menu/jadah-bakar-tempe-mendoan.png",
  },
  {
    id: "pisang-kepok-bakar",
    name: "Pisang Kepok Bakar Keraton",
    category: "kudapan",
    price: 20000,
    description: "Pisang kepok panggang mentega, siraman gula aren dan keju parut.",
    image: "assets/menu/pisang-kepok-bakar.png",
  },
  {
    id: "kue-royal-keraton",
    name: "Kue Royal Keraton",
    category: "kudapan",
    price: 24000,
    description: "Kudapan manis klasik sajian ningrat dengan aroma pandan dan santan.",
    image: "assets/menu/kue-royal-keraton.png",
  },
  {
    id: "wedang-uwuh-imogiri",
    name: "Wedang Uwuh Imogiri",
    category: "minuman",
    price: 16000,
    description: "Seduhan rempah jahe, secang, cengkeh, dan gula batu penghangat jiwa.",
    image: "assets/menu/wedang-uwuh-imogiri.png",
  },
  {
    id: "bir-jawa-keraton",
    name: "Bir Jawa Keraton (Non-Alkohol)",
    category: "minuman",
    price: 22000,
    description: "Minuman rempah berkarbonasi ringan warisan bangsawan Keraton.",
    image: "assets/menu/bir-jawa-keraton.png",
  },
];

// State aplikasi
const state = {
  supabase: null,
  isDemoMode: true,
  menuItems: [],
  cart: new Map(), // key: menu_item_id -> { item, quantity }
  activeCategory: "all",
  searchQuery: "",
  guest: {
    name: sessionStorage.getItem("austiar_guest_name") || "",
    tableCode: sessionStorage.getItem("austiar_table_code") || "",
    sessionActive: sessionStorage.getItem("austiar_session_active") === "true",
    requestId: sessionStorage.getItem("austiar_request_id") || null,
  },
  realtimeChannel: null,
  pollTimer: null,
  pendingRequestId: null,
  isSubmitting: false,
  seatStartedAt: Number(sessionStorage.getItem("austiar_seat_started")) || 0,
  seatTimer: null,
};

// Batas waktu duduk per tamu. Setelah habis, meja dilepas otomatis.
const SEAT_HOLD_MINUTES = 3;
const SEAT_HOLD_MS = SEAT_HOLD_MINUTES * 60 * 1000;

// DOM Refs
const el = {
  loginView: document.getElementById("loginView"),
  menuView: document.getElementById("menuView"),
  loginConnectionBadge: document.getElementById("loginConnectionBadge"),
  loginConnectionText: document.getElementById("loginConnectionText"),
  nameStepForm: document.getElementById("nameStepForm"),
  guestNameInput: document.getElementById("guestNameInput"),
  nameStepError: document.getElementById("nameStepError"),
  tableStepForm: document.getElementById("tableStepForm"),
  greetingGuestName: document.getElementById("greetingGuestName"),
  waiterQueueStatus: document.getElementById("waiterQueueStatus"),
  waiterQueueText: document.getElementById("waiterQueueText"),
  assignedCardStage: document.getElementById("assignedCardStage"),
  assignedTableCard3D: document.getElementById("assignedTableCard3D"),
  card3dTableCode: document.getElementById("card3dTableCode"),
  card3dGuestName: document.getElementById("card3dGuestName"),
  tableCodeInput: document.getElementById("tableCodeInput"),
  tableStepError: document.getElementById("tableStepError"),
  guestSubmitBtn: document.getElementById("guestSubmitBtn"),
  backToNameBtn: document.getElementById("backToNameBtn"),
  connectionBadge: document.getElementById("connectionBadge"),
  connectionText: document.getElementById("connectionText"),
  tableBadgeText: document.getElementById("tableBadgeText"),
  logoutGuestBtn: document.getElementById("logoutGuestBtn"),
  seatTimerBadge: document.getElementById("seatTimerBadge"),
  seatTimerText: document.getElementById("seatTimerText"),
  themeToggleBtn: document.getElementById("themeToggleBtn"),
  searchInput: document.getElementById("searchInput"),
  categoryChips: document.getElementById("categoryChips"),
  menuGrid: document.getElementById("menuGrid"),
  dockCountBadge: document.getElementById("dockCountBadge"),
  dockGuestInfo: document.getElementById("dockGuestInfo"),
  cartItemsContainer: document.getElementById("cartItemsContainer"),
  cartTotalText: document.getElementById("cartTotalText"),
  submitOrderBtn: document.getElementById("submitOrderBtn"),
  mobileCartBar: document.getElementById("mobileCartBar"),
  mobileCartCount: document.getElementById("mobileCartCount"),
  mobileCartTotal: document.getElementById("mobileCartTotal"),
  openCartSheetBtn: document.getElementById("openCartSheetBtn"),
  cartSheetBackdrop: document.getElementById("cartSheetBackdrop"),
  closeCartSheetBtn: document.getElementById("closeCartSheetBtn"),
  mobileCartItemsContainer: document.getElementById("mobileCartItemsContainer"),
  mobileSheetTotal: document.getElementById("mobileSheetTotal"),
  mobileSubmitOrderBtn: document.getElementById("mobileSubmitOrderBtn"),
  receiptModalBackdrop: document.getElementById("receiptModalBackdrop"),
  closeReceiptModalBtn: document.getElementById("closeReceiptModalBtn"),
  receiptDoneBtn: document.getElementById("receiptDoneBtn"),
  receiptBody: document.getElementById("receiptBody"),
  toastContainer: document.getElementById("toastContainer"),
};

// Formatters & Helpers
function formatRupiah(num) {
  return "Rp " + Number(num || 0).toLocaleString("id-ID");
}

function slugify(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

const MENU_PHOTO = {
  "cilok bumbu kacang": "assets/menu/cilok-bumbu-kacang.png",
  "cireng bumbu rujak": "assets/menu/cireng-bumbu-rujak.png",
  "emping melinjo balado": "assets/menu/emping-melinjo-balado.png",
  "kacang goreng bawang": "assets/menu/kacang-goreng-bawang.png",
  "kerupuk udang besar": "assets/menu/kerupuk-udang-besar.png",
  "pisang goreng kipas": "assets/menu/pisang-goreng-kipas.png",
  "rempeyek kacang": "assets/menu/rempeyek-kacang.png",
  "singkong goreng keju": "assets/menu/singkong-goreng-keju.png",
  "bakwan jagung manis": "assets/menu/bakwan-jagung-manis.png",
  "bubur ayam kampung": "assets/menu/bubur-ayam-kampung.png",
  "gado-gado siram": "assets/menu/gado-gado-siram.png",
  "getuk lindri pelangi": "assets/menu/getuk-lindri-pelangi.png",
  "jadah bakar tempe mendoan": "assets/menu/jadah-bakar-tempe-mendoan.png",
  "ketoprak jakarta": "assets/menu/ketoprak-jakarta.png",
  "klepon gula aren": "assets/menu/klepon-gula-aren.png",
  "kue lumpur labu": "assets/menu/kue-lumpur-labu.png",
  "kue royal keraton": "assets/menu/kue-royal-keraton.png",
  "lontong sayur padang": "assets/menu/lontong-sayur-padang.png",
  "lumpia semarang": "assets/menu/lumpia-semarang.png",
  "martabak manis cokelat keju": "assets/menu/martabak-manis-cokelat-keju.png",
  "onde-onde wijen": "assets/menu/onde-onde-wijen.png",
  "pisang kepok bakar keju aren": "assets/menu/pisang-kepok-bakar.png",
  "risoles ragout ayam": "assets/menu/risoles-ragout-ayam.png",
  "serabi kuah kinca": "assets/menu/serabi-kuah-kinca.png",
  "tahu gejrot cirebon": "assets/menu/tahu-gejrot-cirebon.png",
  "ayam bakar taliwang": "assets/menu/ayam-bakar-taliwang.png",
  "ayam goreng kalasan": "assets/menu/ayam-goreng-kalasan.png",
  "capcay kuah rumahan": "assets/menu/capcay-kuah-rumahan.png",
  "empal gentong cirebon": "assets/menu/empal-gentong-cirebon.png",
  "gudeg nangka jogja": "assets/menu/gudeg-nangka-jogja.png",
  "gulai kambing padang": "assets/menu/gulai-kambing-padang.png",
  "ikan asam pedas melayu": "assets/menu/ikan-asam-pedas-melayu.png",
  "ikan bakar jimbaran": "assets/menu/ikan-bakar-jimbaran.png",
  "mie goreng jawa": "assets/menu/mie-goreng-jawa.png",
  "nasi bakar jamur kemangi": "assets/menu/nasi-bakar-jamur-kemangi.png",
  "nasi bebek madura": "assets/menu/nasi-bebek-madura.png",
  "nasi campur bali": "assets/menu/nasi-campur-bali.png",
  "nasi goreng kampung": "assets/menu/nasi-goreng-kampung.png",
  "nasi goreng nusantara": "assets/menu/nasi-goreng-nusantara.png",
  "nasi kucing bakar cakalang": "assets/menu/nasi-kucing-bakar-cakalang.png",
  "nasi kucing teri medan": "assets/menu/nasi-kucing-teri-medan.png",
  "nasi kuning tumpeng mini": "assets/menu/nasi-kuning-tumpeng-mini.png",
  "nasi liwet ayam suwir": "assets/menu/nasi-liwet-ayam-suwir.png",
  "nasi padang rendang mini": "assets/menu/nasi-padang-rendang-mini.png",
  "nasi pecel madiun": "assets/menu/nasi-pecel-madiun.png",
  "nasi uduk betawi komplit": "assets/menu/nasi-uduk-betawi-komplit.png",
  "perkedel kentang daging": "assets/menu/perkedel-kentang-daging.png",
  "rawon daging surabaya": "assets/menu/rawon-daging-surabaya.png",
  "rendang daging padang": "assets/menu/rendang-daging-padang.png",
  "sate ayam madura": "assets/menu/sate-klathak-kambing.png",
  "sayur asem jakarta": "assets/menu/nasi-bakar-jamur-kemangi.png",
  "sego gurih krecek": "assets/menu/sego-gurih-krecek.png",
  "sop buntut sapi": "assets/menu/sego-gurih-krecek.png",
  "soto ayam lamongan": "assets/menu/nasi-liwet-ayam-suwir.png",
  "soto banjar haruan": "assets/menu/nasi-kucing-bakar-cakalang.png",
  "soto betawi daging": "assets/menu/sego-gurih-krecek.png",
  "telur balado padang": "assets/menu/sate-telur-puyuh-bacem.png",
  "tumis kangkung terasi": "assets/menu/nasi-bakar-jamur-kemangi.png",
  "bandrek hangat": "assets/menu/bandrek-hangat.png",
  "bir jawa keraton": "assets/menu/bir-jawa-keraton.png",
  "es cendol gula aren": "assets/menu/es-cendol-gula-aren.png",
  "es cincau hijau": "assets/menu/es-cincau-hijau.png",
  "es dawet ayu banjarnegara": "assets/menu/es-dawet-ayu.png",
  "es jeruk peras segar": "assets/menu/es-jeruk-peras.png",
  "es kelapa muda gula aren": "assets/menu/es-kelapa-muda-gula-aren.png",
  "es kopi susu gula aren": "assets/menu/es-kopi-susu-gula-aren.png",
  "es teh manis jumbo": "assets/menu/es-teh-manis.png",
  "es teler nusantara": "assets/menu/es-teler-nusantara.png",
  "jus alpukat cokelat": "assets/menu/jus-alpukat-cokelat.png",
  "jus mangga harum manis": "assets/menu/jus-mangga.png",
  "kopi tubruk gula aren": "assets/menu/kopi-tubruk-gula-aren.png",
  "teh poci gula batu": "assets/menu/teh-poci-gula-batu.png",
  "wedang jahe merah": "assets/menu/wedang-uwuh-imogiri.png",
  "wedang ronde": "assets/menu/wedang-uwuh-imogiri.png",
  "wedang uwuh imogiri": "assets/menu/wedang-uwuh-imogiri.png",
  "sate buntel solo": "assets/menu/sate-klathak-kambing.png",
  "sate klathak kambing": "assets/menu/sate-klathak-kambing.png",
  "sate kulit bacem": "assets/menu/sate-kulit-bacem.png",
  "sate lilit ikan bali": "assets/menu/sate-klathak-kambing.png",
  "sate maranggi sapi": "assets/menu/sate-klathak-kambing.png",
  "sate padang daging": "assets/menu/sate-klathak-kambing.png",
  "sate taichan pedas": "assets/menu/sate-kulit-bacem.png",
  "sate telur puyuh bacem": "assets/menu/sate-telur-puyuh-bacem.png",
  "sate usus ayam": "assets/menu/sate-usus-ayam.png",
};

function resolveImageForItem(item) {
  const named = MENU_PHOTO[String(item.name || "").toLowerCase().trim()];
  if (named) return named;
  if (item.image_url && /^https?:/i.test(item.image_url)) return item.image_url;
  if (item.image) return item.image;
  const slug = slugify(item.name);
  const exact = LOCAL_MENU_FALLBACK.find(
    (m) => slug.includes(m.id) || m.id.includes(slug)
  );
  if (exact) return exact.image;

  if (slug.includes("telur") || slug.includes("puyuh")) return "assets/menu/sate-telur-puyuh-bacem.png";
  if (slug.includes("kulit") || slug.includes("usus")) return "assets/menu/sate-kulit-bacem.png";
  if (slug.includes("sate") || slug.includes("maranggi") || slug.includes("klathak")) {
    return "assets/menu/sate-klathak-kambing.png";
  }
  if (slug.includes("krecek") || slug.includes("gudeg") || slug.includes("rawon") || slug.includes("rendang") || slug.includes("soto")) {
    return "assets/menu/sego-gurih-krecek.png";
  }
  if (slug.includes("bakar") || slug.includes("ayam") || slug.includes("pecel")) {
    return "assets/menu/nasi-bakar-jamur-kemangi.png";
  }
  if (slug.includes("nasi") || slug.includes("sego") || slug.includes("liwet")) {
    return "assets/menu/nasi-liwet-ayam-suwir.png";
  }
  if (slug.includes("jadah") || slug.includes("mendoan") || slug.includes("tahu") || slug.includes("bakwan")) {
    return "assets/menu/jadah-bakar-tempe-mendoan.png";
  }
  if (slug.includes("pisang") || slug.includes("klepon") || slug.includes("getuk")) {
    return "assets/menu/pisang-kepok-bakar.png";
  }
  if (slug.includes("wedang") || slug.includes("jahe") || slug.includes("teh") || slug.includes("kopi")) {
    return "assets/menu/wedang-uwuh-imogiri.png";
  }
  if (
    slug.includes("es") ||
    slug.includes("cendol") ||
    slug.includes("bir") ||
    slug.includes("dawet") ||
    (item.category || "").toLowerCase().includes("minum")
  ) {
    return "assets/menu/bir-jawa-keraton.png";
  }
  return "assets/menu/kue-royal-keraton.png";
}

function showToast(message, isError = false) {
  const toast = document.createElement("div");
  toast.className = `toast ${isError ? "toast--error" : ""}`;
  toast.textContent = message;
  el.toastContainer.appendChild(toast);
  setTimeout(() => toast.remove(), 3500);
}

function setConnectionStatus(text, isDemo) {
  el.connectionText.textContent = text;
  el.loginConnectionText.textContent = text;
  el.connectionBadge.classList.toggle("status-pill--demo", isDemo);
  el.loginConnectionBadge.classList.toggle("status-pill--demo", isDemo);
}

function showAssignedTableCard3D(guestName, code) {
  el.card3dTableCode.textContent = code;
  el.card3dGuestName.textContent = guestName || "Tamu";
  el.assignedCardStage.classList.remove("is-hidden");
  el.tableCodeInput.value = code;
  el.tableCodeInput.readOnly = true;
  el.guestSubmitBtn.textContent = `Masuk ke Menu (Meja ${code}) ◆`;
}

function hideAssignedTableCard3D() {
  el.assignedCardStage.classList.add("is-hidden");
  el.tableCodeInput.readOnly = false;
  el.guestSubmitBtn.textContent = "Masuk ke Menu ◆";
}

function showLoginView() {
  el.loginView.classList.remove("is-hidden");
  el.menuView.classList.add("is-hidden");
  document.body.classList.remove("menu-mode");
  el.guestNameInput.value = state.guest.name || "";
  el.tableCodeInput.value = state.guest.tableCode || "";
  hideAssignedTableCard3D();
  el.nameStepForm.classList.remove("is-hidden");
  el.tableStepForm.classList.add("is-hidden");
  el.nameStepError.classList.add("is-hidden");
  el.tableStepError.classList.add("is-hidden");
}

function showMenuView() {
  el.loginView.classList.add("is-hidden");
  el.menuView.classList.remove("is-hidden");
  document.body.classList.add("menu-mode");
  el.tableBadgeText.textContent = `Meja ${state.guest.tableCode}`;
  el.dockGuestInfo.innerHTML = `Tamu: <strong>${state.guest.name}</strong> • Meja <strong>${state.guest.tableCode}</strong>`;
  startSeatTimer();
}

// ==========================================================
// Batas Waktu Duduk — meja dilepas otomatis setelah 3 menit
// ==========================================================
function formatSeatClock(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function seatRemainingMs() {
  if (!state.seatStartedAt) return SEAT_HOLD_MS;
  return state.seatStartedAt + SEAT_HOLD_MS - Date.now();
}

function startSeatTimer() {
  stopSeatTimer();
  if (!state.guest.sessionActive) return;

  if (!state.seatStartedAt) {
    state.seatStartedAt = Date.now();
    sessionStorage.setItem("austiar_seat_started", String(state.seatStartedAt));
  }

  updateSeatTimerUI();
  state.seatTimer = setInterval(updateSeatTimerUI, 1000);
}

function stopSeatTimer() {
  if (state.seatTimer) {
    clearInterval(state.seatTimer);
    state.seatTimer = null;
  }
  if (el.seatTimerBadge) {
    el.seatTimerBadge.classList.add("is-hidden");
    el.seatTimerBadge.classList.remove("is-warning", "is-danger");
  }
}

function updateSeatTimerUI() {
  if (!state.guest.sessionActive) return;

  const left = seatRemainingMs();
  if (left <= 0) {
    expireSeat();
    return;
  }

  el.seatTimerBadge.classList.remove("is-hidden");
  el.seatTimerText.textContent = formatSeatClock(left);
  el.seatTimerBadge.classList.toggle("is-warning", left <= 60_000);
  el.seatTimerBadge.classList.toggle("is-danger", left <= 30_000);
}

async function expireSeat() {
  stopSeatTimer();
  const requestId = state.guest.requestId;

  // Lepas meja di database supaya pelayan melihatnya kosong
  if (!state.isDemoMode && state.supabase && requestId) {
    try {
      await state.supabase.rpc("cancel_table_request", { p_request_id: requestId });
    } catch (err) {
      console.warn("Gagal melepas meja:", err?.message);
    }
  }

  state.seatStartedAt = 0;
  state.guest = { name: "", tableCode: "", sessionActive: false, requestId: null };
  state.cart.clear();
  state.pendingRequestId = null;
  sessionStorage.removeItem("austiar_guest_name");
  sessionStorage.removeItem("austiar_table_code");
  sessionStorage.removeItem("austiar_session_active");
  sessionStorage.removeItem("austiar_request_id");
  sessionStorage.removeItem("austiar_seat_started");

  renderMenu();
  renderCart();
  showLoginView();
  showToast(`Waktu duduk ${SEAT_HOLD_MINUTES} menit habis — meja dilepas otomatis.`, true);
  window.scrollTo({ top: 0, behavior: "smooth" });
}

// ==========================================================
// Inisialisasi Supabase & Data Menu
// ==========================================================
async function initBackend() {
  const hasConfig = Boolean(SUPABASE_CONFIG.url && SUPABASE_CONFIG.anonKey && window.supabase);

  if (!hasConfig) {
    state.isDemoMode = true;
    setConnectionStatus("Mode Demo", true);
    state.menuItems = LOCAL_MENU_FALLBACK;
    renderCategories();
    renderMenu();
    return;
  }

  try {
    state.supabase = window.supabase.createClient(
      SUPABASE_CONFIG.url,
      SUPABASE_CONFIG.anonKey
    );

    const { error: authError } = await state.supabase.auth.signInAnonymously();
    if (authError) throw authError;

    const { data: rows, error: menuError } = await state.supabase
      .from("menu_items")
      .select("*")
      .eq("available", true);

    if (menuError) throw menuError;

    state.isDemoMode = false;
    setConnectionStatus("Terhubung", false);

    state.menuItems = (rows && rows.length > 0 ? rows : LOCAL_MENU_FALLBACK).map(
      (row) => ({
        id: row.id,
        name: row.name,
        category: (row.category || "Lainnya").trim(),
        price: Number(row.price || 0),
        description: row.description || "Hidangan pilihan khas Keraton Yogyakarta.",
        image: resolveImageForItem(row),
      })
    );
  } catch (err) {
    console.error("Gagal terhubung ke Supabase, beralih ke Mode Demo:", err);
    state.isDemoMode = true;
    setConnectionStatus("Mode Demo", true);
    state.menuItems = LOCAL_MENU_FALLBACK;
    showToast("Koneksi server gagal, memakai menu lokal.", true);
  }

  renderCategories();
  renderMenu();
}

function renderCategories() {
  const uniqueCategories = Array.from(
    new Set(state.menuItems.map((m) => m.category).filter(Boolean))
  );

  const buttons = [
    `<button class="chip ${state.activeCategory === "all" ? "is-active" : ""}" data-category="all" type="button">Semua</button>`,
    ...uniqueCategories.map(
      (cat) =>
        `<button class="chip ${state.activeCategory.toLowerCase() === cat.toLowerCase() ? "is-active" : ""}" data-category="${cat}" type="button">${cat}</button>`
    ),
  ];

  el.categoryChips.innerHTML = buttons.join("");
}

// ==========================================================
// Render Menu & Keranjang
// ==========================================================
function getFilteredMenu() {
  const q = state.searchQuery.trim().toLowerCase();
  return state.menuItems.filter((item) => {
    const matchCategory =
      state.activeCategory === "all" ||
      item.category.toLowerCase() === state.activeCategory.toLowerCase();
    const matchQuery =
      !q ||
      item.name.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q);
    return matchCategory && matchQuery;
  });
}

function renderMenu() {
  const items = getFilteredMenu();
  if (items.length === 0) {
    el.menuGrid.innerHTML = `<p class="cart-empty">Tidak ada menu yang cocok dengan pencarian Anda.</p>`;
    return;
  }

  const groups = [];
  items.forEach((item) => {
    let group = groups.find((g) => g.name === item.category);
    if (!group) {
      group = { name: item.category, items: [] };
      groups.push(group);
    }
    group.items.push(item);
  });

  el.menuGrid.classList.add("menu-book");
  el.menuGrid.innerHTML = groups
    .map(
      (group, gi) => `
      <section class="chapter" style="--chapter-i:${gi}">
        <header class="chapter-head">
          <span class="chapter-orn">◆</span>
          <h2 class="chapter-title">${group.name}</h2>
          <span class="chapter-rule"></span>
          <span class="chapter-count">${group.items.length} hidangan</span>
        </header>
        <div class="chapter-list">
          ${group.items
            .map((item) => {
              const inCart = state.cart.get(item.id);
              const qty = inCart ? inCart.quantity : 0;
              const actionHtml =
                qty > 0
                  ? `<div class="qty-stepper">
                       <button class="qty-btn" data-action="dec" data-id="${item.id}" type="button">−</button>
                       <span class="qty-val">${qty}</span>
                       <button class="qty-btn" data-action="inc" data-id="${item.id}" type="button">+</button>
                     </div>`
                  : `<button class="dish-add" data-action="add" data-id="${item.id}" type="button" aria-label="Tambah ${item.name}">+</button>`;

              return `
                <article class="dish">
                  <div class="dish-photo"><img src="${item.image}" alt="${item.name}" loading="lazy" /></div>
                  <div class="dish-info">
                    <h3 class="dish-name">${item.name}</h3>
                    <p class="dish-desc">${item.description}</p>
                    <div class="dish-line"><span class="dish-dots"></span><span class="dish-price">${formatRupiah(item.price)}</span></div>
                  </div>
                  <div class="dish-action">${actionHtml}</div>
                </article>
              `;
            })
            .join("")}
        </div>
      </section>
    `
    )
    .join("");
}

function updateCartQuantity(itemId, delta) {
  const item = state.menuItems.find((m) => String(m.id) === String(itemId));
  if (!item) return;

  const existing = state.cart.get(item.id);
  const nextQty = (existing ? existing.quantity : 0) + delta;

  if (nextQty <= 0) {
    state.cart.delete(item.id);
  } else {
    state.cart.set(item.id, { item, quantity: nextQty });
  }

  // Setiap kali isi keranjang berubah, reset idempotency key agar order baru unik
  state.pendingRequestId = null;

  renderMenu();
  renderCart();
}

function renderCart() {
  let totalQty = 0;
  let totalPrice = 0;
  const rows = [];

  state.cart.forEach(({ item, quantity }) => {
    totalQty += quantity;
    totalPrice += item.price * quantity;
    rows.push(`
      <div class="cart-row">
        <div>
          <div class="cart-row-name">${item.name}</div>
          <div class="cart-row-price">${formatRupiah(item.price)} × ${quantity}</div>
        </div>
        <div class="qty-stepper">
          <button class="qty-btn" data-action="dec" data-id="${item.id}" type="button">−</button>
          <span class="qty-val">${quantity}</span>
          <button class="qty-btn" data-action="inc" data-id="${item.id}" type="button">+</button>
        </div>
      </div>
    `);
  });

  const emptyHtml = `<p class="cart-empty">Belum ada hidangan dipilih. Sentuh <strong>+ Tambah</strong> pada menu.</p>`;
  const listHtml = rows.length > 0 ? rows.join("") : emptyHtml;

  el.cartItemsContainer.innerHTML = listHtml;
  el.mobileCartItemsContainer.innerHTML = listHtml;

  el.dockCountBadge.textContent = `${totalQty} item`;
  el.cartTotalText.textContent = formatRupiah(totalPrice);
  el.mobileSheetTotal.textContent = formatRupiah(totalPrice);
  el.mobileCartCount.textContent = `${totalQty} item`;
  el.mobileCartTotal.textContent = formatRupiah(totalPrice);

  el.mobileCartBar.classList.toggle("is-hidden", totalQty === 0);

  const canSubmit = totalQty > 0 && !state.isSubmitting;
  el.submitOrderBtn.disabled = !canSubmit;
  el.mobileSubmitOrderBtn.disabled = !canSubmit;
}

// ==========================================================
// Alur Login 2 Langkah (Nama -> Antrean Pelayan -> Kode Meja)
// ==========================================================
function stopWaitingForTable() {
  if (state.realtimeChannel && state.supabase) {
    state.supabase.removeChannel(state.realtimeChannel);
    state.realtimeChannel = null;
  }
  if (state.pollTimer) {
    clearInterval(state.pollTimer);
    state.pollTimer = null;
  }
}

async function completeGuestLogin(name, tableCode) {
  stopWaitingForTable();

  if (!state.isDemoMode && state.supabase) {
    const { error } = await state.supabase.rpc("start_guest", {
      p_name: name,
      p_table_code: tableCode,
    });
    if (error) throw error;
  }

  state.guest = {
    name,
    tableCode,
    sessionActive: true,
    requestId: state.guest.requestId,
  };
  sessionStorage.setItem("austiar_guest_name", name);
  sessionStorage.setItem("austiar_table_code", tableCode);
  sessionStorage.setItem("austiar_session_active", "true");

  showMenuView();
  showToast(`Sugeng rawuh, ${name} (Meja ${tableCode})`);
}

function listenForAssignedTable(requestId) {
  if (!requestId || state.isDemoMode || !state.supabase) return;

  stopWaitingForTable();
  el.waiterQueueStatus.classList.remove("is-hidden");
  el.waiterQueueText.textContent = "Menunggu kode meja dari aplikasi pelayan...";

  const handleAssignedRow = async (row) => {
    if (!row || row.status !== "assigned" || !row.assigned_table_code) return;
    stopWaitingForTable();
    const code = row.assigned_table_code.trim().toUpperCase();
    el.waiterQueueStatus.classList.add("is-hidden");
    showAssignedTableCard3D(state.guest.name, code);
    showToast(`Pelayan memberikan kode meja ${code}`);
  };

  // 1. Realtime listener
  state.realtimeChannel = state.supabase
    .channel(`guest-req-${requestId}`)
    .on(
      "postgres_changes",
      {
        event: "UPDATE",
        schema: "public",
        table: "guest_table_requests",
        filter: `id=eq.${requestId}`,
      },
      (payload) => handleAssignedRow(payload.new)
    )
    .subscribe();

  // 2. Polling cadangan setiap 4 detik
  state.pollTimer = setInterval(async () => {
    const { data } = await state.supabase
      .from("guest_table_requests")
      .select("status, assigned_table_code")
      .eq("id", requestId)
      .maybeSingle();
    if (data) handleAssignedRow(data);
  }, 4000);
}

async function handleNameStepSubmit(e) {
  e.preventDefault();
  const name = el.guestNameInput.value.trim();

  if (name.length < 2) {
    el.nameStepError.textContent = "Nama tamu minimal 2 karakter.";
    el.nameStepError.classList.remove("is-hidden");
    return;
  }

  el.nameStepError.classList.add("is-hidden");
  state.guest.name = name;
  el.greetingGuestName.textContent = name;
  el.nameStepForm.classList.add("is-hidden");
  el.tableStepForm.classList.remove("is-hidden");

  if (!state.isDemoMode && state.supabase) {
    try {
      el.waiterQueueStatus.classList.remove("is-hidden");
      el.waiterQueueText.textContent = "Mengirim permintaan ke aplikasi pelayan...";
      const { data, error } = await state.supabase.rpc("request_table_code", {
        p_name: name,
      });
      if (error) throw error;
      if (data?.id) {
        state.guest.requestId = data.id;
        sessionStorage.setItem("austiar_request_id", data.id);
        listenForAssignedTable(data.id);
      }
    } catch (err) {
      console.warn("request_table_code fallback ke input manual:", err);
      el.waiterQueueStatus.classList.add("is-hidden");
    }
  } else {
    el.waiterQueueStatus.classList.add("is-hidden");
  }

  el.tableCodeInput.focus();
}

function handleBackToName() {
  stopWaitingForTable();
  hideAssignedTableCard3D();
  el.waiterQueueStatus.classList.add("is-hidden");
  el.tableStepError.classList.add("is-hidden");
  el.tableStepForm.classList.add("is-hidden");
  el.nameStepForm.classList.remove("is-hidden");
  el.guestNameInput.focus();
}

function setup3DCardTilt() {
  const card = el.assignedTableCard3D;
  if (!card) return;

  const applyTilt = (clientX, clientY) => {
    const rect = card.getBoundingClientRect();
    const x = (clientX - rect.left) / rect.width;
    const y = (clientY - rect.top) / rect.height;
    const rotateY = (x - 0.5) * 22;
    const rotateX = (0.5 - y) * 18;
    card.style.transform = `rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) scale(1.02)`;
    card.style.setProperty("--gx", `${(x * 100).toFixed(1)}%`);
    card.style.setProperty("--gy", `${(y * 100).toFixed(1)}%`);
  };

  const resetTilt = () => {
    card.style.transform = "rotateX(0deg) rotateY(0deg) scale(1)";
    card.style.setProperty("--gx", "50%");
    card.style.setProperty("--gy", "50%");
  };

  card.addEventListener("pointermove", (e) => applyTilt(e.clientX, e.clientY));
  card.addEventListener("pointerleave", resetTilt);
  card.addEventListener("pointercancel", resetTilt);
}

async function handleTableStepSubmit(e) {
  e.preventDefault();
  const name = state.guest.name.trim();
  const tableCode = el.tableCodeInput.value.trim().toUpperCase();

  if (!tableCode) {
    el.tableStepError.textContent = "Masukkan kode meja yang diberikan pelayan.";
    el.tableStepError.classList.remove("is-hidden");
    return;
  }

  el.guestSubmitBtn.disabled = true;
  el.tableStepError.classList.add("is-hidden");

  try {
    await completeGuestLogin(name, tableCode);
  } catch (err) {
    el.tableStepError.textContent =
      err.message || "Kode meja tidak valid. Silakan periksa kembali dengan pelayan.";
    el.tableStepError.classList.remove("is-hidden");
  } finally {
    el.guestSubmitBtn.disabled = false;
  }
}

function handleLogoutGuest() {
  stopWaitingForTable();
  stopSeatTimer();
  state.seatStartedAt = 0;
  state.guest = { name: "", tableCode: "", sessionActive: false, requestId: null };
  state.cart.clear();
  state.pendingRequestId = null;
  sessionStorage.removeItem("austiar_guest_name");
  sessionStorage.removeItem("austiar_table_code");
  sessionStorage.removeItem("austiar_session_active");
  sessionStorage.removeItem("austiar_request_id");
  sessionStorage.removeItem("austiar_seat_started");
  renderMenu();
  renderCart();
  showLoginView();
}

// ==========================================================
// Kirim Pesanan Idempotent (create_order)
// ==========================================================
async function submitOrder() {
  if (state.cart.size === 0 || state.isSubmitting) return;

  if (!state.guest.sessionActive) {
    showLoginView();
    showToast("Sesi meja berakhir. Silakan login kembali.", true);
    return;
  }

  if (seatRemainingMs() <= 0) {
    await expireSeat();
    return;
  }

  state.isSubmitting = true;
  renderCart();

  if (!state.pendingRequestId) {
    state.pendingRequestId = crypto.randomUUID();
  }

  // Pastikan menu_item_id unik (Map menjamin tidak ada item duplikat)
  const itemsPayload = Array.from(state.cart.values()).map(({ item, quantity }) => ({
    menu_item_id: item.id,
    quantity,
  }));

  try {
    let orderResult = null;

    if (!state.isDemoMode && state.supabase) {
      const { data, error } = await state.supabase.rpc("create_order", {
        p_client_request_id: state.pendingRequestId,
        p_items: itemsPayload,
      });
      if (error) throw error;
      orderResult = data;
    } else {
      orderResult = {
        id: "DEMO-" + state.pendingRequestId.slice(0, 8).toUpperCase(),
      };
    }

    showReceiptModal(orderResult?.id || state.pendingRequestId);
    state.cart.clear();
    state.pendingRequestId = null;
    el.cartSheetBackdrop.classList.add("is-hidden");
    renderMenu();
    renderCart();
  } catch (err) {
    console.error("Order gagal:", err);
    showToast(err.message || "Gagal mengirim pesanan. Silakan coba lagi.", true);
  } finally {
    state.isSubmitting = false;
    renderCart();
  }
}

function showReceiptModal(orderId) {
  let total = 0;
  const lines = [];

  state.cart.forEach(({ item, quantity }) => {
    const sub = item.price * quantity;
    total += sub;
    lines.push(
      `<div class="receipt-line"><span>${quantity}× ${item.name}</span><span>${formatRupiah(sub)}</span></div>`
    );
  });

  el.receiptBody.innerHTML = `
    <div class="receipt-meta">
      <div><strong>No. Pesanan:</strong> ${orderId}</div>
      <div><strong>Tamu:</strong> ${state.guest.name} (Meja ${state.guest.tableCode})</div>
    </div>
    ${lines.join("")}
    <div class="receipt-line" style="margin-top:0.75rem; font-weight:700;">
      <span>Total</span>
      <span>${formatRupiah(total)}</span>
    </div>
  `;

  el.receiptModalBackdrop.classList.remove("is-hidden");
}

// ==========================================================
// Event Listeners
// ==========================================================
function setupEventListeners() {
  el.themeToggleBtn.addEventListener("click", () => {
    const html = document.documentElement;
    const next = html.getAttribute("data-theme") === "dark" ? "light" : "dark";
    html.setAttribute("data-theme", next);
  });

  el.searchInput.addEventListener("input", (e) => {
    state.searchQuery = e.target.value;
    renderMenu();
  });

  el.categoryChips.addEventListener("click", (e) => {
    const btn = e.target.closest(".chip");
    if (!btn) return;
    el.categoryChips.querySelectorAll(".chip").forEach((c) => c.classList.remove("is-active"));
    btn.classList.add("is-active");
    state.activeCategory = btn.dataset.category;
    renderMenu();
  });

  const handleQtyClick = (e) => {
    const btn = e.target.closest("button[data-action]");
    if (!btn) return;
    const id = btn.dataset.id;
    const action = btn.dataset.action;
    if (action === "add" || action === "inc") updateCartQuantity(id, 1);
    if (action === "dec") updateCartQuantity(id, -1);
  };

  el.menuGrid.addEventListener("click", handleQtyClick);
  el.cartItemsContainer.addEventListener("click", handleQtyClick);
  el.mobileCartItemsContainer.addEventListener("click", handleQtyClick);

  el.nameStepForm.addEventListener("submit", handleNameStepSubmit);
  el.backToNameBtn.addEventListener("click", handleBackToName);
  el.tableStepForm.addEventListener("submit", handleTableStepSubmit);
  el.logoutGuestBtn.addEventListener("click", handleLogoutGuest);

  el.openCartSheetBtn.addEventListener("click", () =>
    el.cartSheetBackdrop.classList.remove("is-hidden")
  );
  el.closeCartSheetBtn.addEventListener("click", () =>
    el.cartSheetBackdrop.classList.add("is-hidden")
  );

  el.submitOrderBtn.addEventListener("click", submitOrder);
  el.mobileSubmitOrderBtn.addEventListener("click", submitOrder);

  const closeReceipt = () => el.receiptModalBackdrop.classList.add("is-hidden");
  el.closeReceiptModalBtn.addEventListener("click", closeReceipt);
  el.receiptDoneBtn.addEventListener("click", closeReceipt);
}

// ==========================================================
// Boot
// ==========================================================
(async function boot() {
  const params = new URLSearchParams(window.location.search);
  const urlTable = params.get("table");
  if (urlTable) {
    state.guest.tableCode = urlTable.toUpperCase();
  }

  setupEventListeners();
  setup3DCardTilt();
  renderCart();

  if (state.guest.sessionActive && state.guest.name && state.guest.tableCode) {
    showMenuView();
  } else {
    showLoginView();
  }

  await initBackend();
})();
