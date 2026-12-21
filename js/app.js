
// ======================================================
// KONFIGURASI SUPABASE
// Gunakan Publishable Key, bukan service_role.
// ======================================================

const SUPABASE_URL = "https://benuawmjmfoijioheeil.supabase.co";
const SUPABASE_KEY = "sb_publishable_IA5IlDh-63orGo4Ws2xDJg_IavfKKUW";

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

let adminData = null;
let adminRoles = [];

// ======================================================
// KONFIGURASI HALAMAN / MODUL
// ======================================================

const modules = {
  polling: {
    title: "Pengaturan Polling",
    icon: "◉",
    description: "Mengelola event polling, jadwal, status dibuka atau ditutup, dan pengaturan tampilan polling."
  },

  pesertaPolling: {
    title: "Daftar Peserta Polling",
    icon: "☷",
    description: "Menampilkan daftar peserta polling, pencarian nama, NIK, KTA, instansi, filter tanggal, filter event, dan pagination."
  },

  pendaftaran: {
    title: "Pengaturan Pendaftaran",
    icon: "♙",
    description: "Mengelola pendaftaran peserta kegiatan, pencarian anggota dari master anggota, serta penambahan peserta baru."
  },

  pesertaPendaftar: {
    title: "Daftar Peserta Pendaftar",
    icon: "☷",
    description: "Menampilkan seluruh peserta yang mendaftar kegiatan, dilengkapi pencarian, filter tanggal, filter event, dan status verifikasi."
  },

  verifikasiPendaftaran: {
    title: "Verifikasi Pendaftaran",
    icon: "✓",
    description: "Memeriksa dan memverifikasi pendaftaran peserta oleh bendahara sesuai kewenangan akun."
  },

  absensi: {
    title: "Pengelolaan Absensi",
    icon: "☑",
    description: "Mengelola pencatatan kehadiran peserta kegiatan berdasarkan event."
  },

  pesertaAbsensi: {
    title: "Daftar Peserta Absensi",
    icon: "☷",
    description: "Menampilkan daftar peserta yang tercatat dalam absensi, dilengkapi pencarian, filter tanggal, filter event, dan status verifikasi."
  },

  verifikasiAbsensi: {
    title: "Verifikasi Absensi",
    icon: "✓",
    description: "Memeriksa dan memverifikasi kehadiran peserta oleh pengurus atau pihak ketiga yang ditugaskan."
  },

  profil: {
    title: "Profil Admin",
    icon: "⚙",
    description: "Informasi akun administrator, identitas, peran, dan status akun."
  },

  manajemenAkun: {
    title: "Manajemen Akun",
    icon: "♙",
    description: "Mengelola akun administrator, bendahara, verifikator absensi, dan pihak ketiga penyelenggara kegiatan."
  }
};

// ======================================================
// UTILITAS
// ======================================================

const firstRow = value =>
  Array.isArray(value) ? value[0] : value;

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function showLoginMessage(message) {
  const element = document.getElementById("loginMessage");
  element.textContent = message;
  element.className = "message error";
}

// ======================================================
// VALIDASI ADMIN
// ======================================================

async function validateAdmin() {
  const { data, error } = await supabaseClient.rpc("cek_admin_login");

  if (error) throw error;

  const admin = firstRow(data);

  if (!admin || admin.status_aktif !== true) {
    throw new Error(
      "Akun tidak memiliki hak akses administrator aktif."
    );
  }

  return admin;
}


// ======================================================
// MEMUAT HAK AKSES DARI SUPABASE
// ======================================================

async function loadAdminRoles() {
  const { data, error } = await supabaseClient.rpc(
    "cek_hak_akses_admin"
  );

  if (error) {
    console.error("Gagal memuat hak akses:", error);
    throw error;
  }

  adminRoles = (data || []).filter(role =>
    role && role.role_code
  );

  if (adminRoles.length === 0) {
    throw new Error(
      "Akun belum memiliki penugasan hak akses aktif."
    );
  }

  console.log("Hak akses akun:", adminRoles);

  return adminRoles;
}

// ======================================================
// PEMERIKSAAN HAK AKSES HALAMAN
// ======================================================

function hasRole(...roles) {
  return adminRoles.some(item =>
    roles.includes(item.role_code)
  );
}

function canAccessPage(page) {
  if (hasRole("SUPER_ADMIN")) return true;

  const permissions = {
    dashboard: [
      "ADMIN",
      "BENDAHARA",
      "VERIFIKATOR_ABSENSI",
      "PIHAK_KETIGA"
    ],

    polling: ["ADMIN"],
    pesertaPolling: ["ADMIN"],

    pendaftaran: ["ADMIN"],
    pesertaPendaftar: ["ADMIN"],

    verifikasiPendaftaran: ["BENDAHARA"],

    absensi: ["ADMIN"],
    pesertaAbsensi: [
      "ADMIN",
      "VERIFIKATOR_ABSENSI",
      "PIHAK_KETIGA"
    ],

    verifikasiAbsensi: [
      "VERIFIKATOR_ABSENSI",
      "PIHAK_KETIGA"
    ],

    profil: [
      "ADMIN",
      "BENDAHARA",
      "VERIFIKATOR_ABSENSI",
      "PIHAK_KETIGA"
    ],

    manajemenAkun: []
  };

  return (permissions[page] || []).some(role =>
    hasRole(role)
  );
}

// ======================================================
// TAMPILKAN MENU SESUAI HAK AKSES
// ======================================================

function applyRoleMenu() {
  document.querySelectorAll(".nav-item").forEach(button => {
    const page = button.dataset.page;

    button.hidden = !canAccessPage(page);
  });

  document.querySelectorAll("[data-open-page]").forEach(button => {
    const page = button.dataset.openPage;

    button.hidden = !canAccessPage(page);
  });
}

// ======================================================
// LOGIN
// ======================================================

document.getElementById("loginForm").addEventListener("submit", async event => {
  event.preventDefault();

  const button = document.getElementById("loginButton");

  button.disabled = true;
  button.textContent = "MEMERIKSA AKUN...";

  try {
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    const { error } = await supabaseClient.auth.signInWithPassword({
      email,
      password
    });

    if (error) throw error;

    adminData = await validateAdmin();
    await openDashboard();

  } catch (error) {
    await supabaseClient.auth.signOut();
    showLoginMessage(error.message || "Login gagal.");

  } finally {
    button.disabled = false;
    button.textContent = "MASUK KE SISTEM";
  }
});

// ======================================================
// PEMERIKSAAN SESSION
// ======================================================

async function checkSession() {
  const { data, error } = await supabaseClient.auth.getSession();

  if (error || !data.session) {
    showLogin();
    return;
  }

  try {
    adminData = await validateAdmin();
    await openDashboard();

  } catch (error) {
    await supabaseClient.auth.signOut();
    showLogin();
  }
}

// ======================================================
// TAMPILAN LOGIN
// ======================================================

function showLogin() {
  document.getElementById("loginPage").hidden = false;
  document.getElementById("dashboard").hidden = true;
}

// ======================================================
// BUKA DASHBOARD
// ======================================================


async function openDashboard() {
  document.getElementById("loginPage").hidden = true;
  document.getElementById("dashboard").hidden = false;

  const name = adminData.nama || "Administrator";
  const role = adminData.peran || "ADMIN";

  document.getElementById("adminName").textContent = name;
  document.getElementById("adminRole").textContent = role;
  document.getElementById("welcomeName").textContent = name;

  document.getElementById("avatar").textContent =
    name.trim().charAt(0).toUpperCase();

  try {
    await loadAdminRoles();
    applyRoleMenu();
    openPage("dashboard");
    await loadEvents();

  } catch (error) {
    console.error("Gagal menyiapkan dashboard:", error);

    alert(
      "Tidak dapat memuat hak akses akun: " +
      error.message
    );

    await supabaseClient.auth.signOut();
    adminData = null;
    adminRoles = [];
    showLogin();
  }
}

// ======================================================
// NAVIGASI HALAMAN
// ======================================================

function openPage(page) {
    if (!canAccessPage(page)) {
    alert("Maaf, akun Anda tidak memiliki akses ke menu ini.");
    return;
  }
  const home = document.getElementById("homePage");
  const modulePage = document.getElementById("modulePage");

  document.querySelectorAll(".nav-item").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.page === page
    );
  });

  if (page === "dashboard") {
    home.hidden = false;
    modulePage.hidden = true;

    document.getElementById("pageTitle").textContent =
      "Dashboard Administrator";

  } else {
    const module = modules[page];

    if (!module) return;

    home.hidden = true;
    modulePage.hidden = false;

    document.getElementById("pageTitle").textContent = module.title;
    document.getElementById("moduleTitle").textContent = module.title;
    document.getElementById("modulePlaceholderTitle").textContent =
      module.title;

    document.getElementById("modulePageIcon").textContent =
      module.icon;

    document.getElementById("moduleDescription").textContent =
      module.description;

    document.getElementById("moduleNote").textContent =
      "Kerangka halaman sudah disiapkan. Fitur, tabel data, filter, pagination, dan hak akses akan dikembangkan pada tahap berikutnya.";
  }

  document.getElementById("sidebar").classList.remove("show");

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}

// ======================================================
// EVENT SIDEBAR
// ======================================================

document.querySelectorAll(".nav-item").forEach(button => {
  button.addEventListener("click", () => {
    openPage(button.dataset.page);
  });
});

// ======================================================
// TOMBOL BUKA MODUL DARI DASHBOARD
// ======================================================

document.querySelectorAll("[data-open-page]").forEach(button => {
  button.addEventListener("click", () => {
    openPage(button.dataset.openPage);
  });
});

// ======================================================
// TOMBOL KEMBALI KE DASHBOARD
// ======================================================

document.getElementById("backButton").addEventListener("click", () => {
  openPage("dashboard");
});

// ======================================================
// SIDEBAR MOBILE
// ======================================================

document.getElementById("menuToggle").addEventListener("click", () => {
  document.getElementById("sidebar").classList.toggle("show");
});

// ======================================================
// MEMUAT EVENT POLLING
// ======================================================

async function loadEvents() {
  const target = document.getElementById("eventList");

  target.textContent = "Memuat data event...";

  const { data, error } = await supabaseClient
    .from("polling_events")
    .select("id,id_event,judul,tanggal,status_event,batas_waktu")
    .order("tanggal", { ascending: true });

  if (error) {
    target.textContent = "Gagal memuat event: " + error.message;
    console.error("Kesalahan loadEvents:", error);
    return;
  }

  const now = new Date();

  const events = (data || []).map(event => {
    const status =
      event.status_event === "DIBUKA" &&
      event.batas_waktu &&
      now > new Date(event.batas_waktu)
        ? "DITUTUP"
        : event.status_event;

    return {
      ...event,
      status_aktual: status
    };
  });

  document.getElementById("totalEvent").textContent = events.length;

  document.getElementById("eventOpen").textContent =
    events.filter(event => event.status_aktual === "DIBUKA").length;

  document.getElementById("eventClosed").textContent =
    events.filter(event => event.status_aktual === "DITUTUP").length;

  if (events.length === 0) {
    target.textContent = "Belum ada event polling.";
    return;
  }

  target.innerHTML = events.map(event => {
    const status = event.status_aktual || "-";
    const className = status === "DIBUKA" ? "open" : "closed";

    return `
      <div class="event-row">
        <strong>${escapeHTML(event.judul || event.id_event || "Event")}</strong>
        <small>Tanggal: ${escapeHTML(event.tanggal || "-")}</small>
        <span class="status ${className}">
          ${escapeHTML(status)}
        </span>
      </div>
    `;
  }).join("");
}

// ======================================================
// LOGOUT
// ======================================================

document.getElementById("logoutButton").addEventListener("click", async () => {
  const { error } = await supabaseClient.auth.signOut();

  if (error) {
    alert("Gagal keluar: " + error.message);
    return;
  }

  adminData = null;
  showLogin();
});

// ======================================================
// MULAI APLIKASI
// ======================================================

checkSession();
