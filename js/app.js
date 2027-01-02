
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
  description: "Membuat dan mengelola event, jadwal, periode, dan status absensi kegiatan."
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
  },
  
  masterAnggota: {
  title: "Master Anggota",
  icon: "♙",
  description: "Mengelola data induk anggota PC IAI Grobogan."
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

    masterAnggota: ["ADMIN"],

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

// ======================================================
// NAVIGASI SELURUH HALAMAN ADMINISTRATOR
// ======================================================

function openPage(page) {

  // Tandai menu aktif
  document.querySelectorAll(".nav-item").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.page === page
    );
  });

  const home = document.getElementById("homePage");
  const mod = document.getElementById("modulePage");

  // Semua halaman modul yang harus disembunyikan
  const pageElements = [
    "pollingManagement",
    "pesertaPollingPage",
    "pendaftaranManagement",
    "pesertaPendaftarPage",
    "masterAnggotaPage",
    "verifikasiPendaftaranPage",
    "absensiPage",
    "pesertaAbsensiPage",
    "verifikasiAbsensiPage"
  ];

  // ====================================================
  // DASHBOARD
  // ====================================================

  if (page === "dashboard") {

    home.hidden = false;
    mod.hidden = true;

    document.getElementById("pageTitle").textContent =
      "Dashboard Administrator";

  } else {

    home.hidden = true;
    mod.hidden = false;

    // Sembunyikan semua halaman modul
    pageElements.forEach(id => {
      const element = document.getElementById(id);
      if (element) element.hidden = true;
    });

    const module = modules[page];

    const title = module
      ? module.title
      : "Modul";

    document.getElementById("pageTitle").textContent = title;
    document.getElementById("moduleTitle").textContent = title;

    // ==================================================
    // MODUL POLLING
    // ==================================================

    if (page === "polling") {
      document.getElementById("pollingManagement").hidden = false;
      loadPollingManagement();
    }

    if (page === "pesertaPolling") {
      document.getElementById("pesertaPollingPage").hidden = false;
      pollingState.page = 1;
      loadPollingParticipants();
    }

    // ==================================================
    // MODUL PENDAFTARAN
    // ==================================================

    if (page === "pendaftaran") {
      document.getElementById("pendaftaranManagement").hidden = false;
      loadPendaftaranManagement();
    }

    if (page === "pesertaPendaftar") {
      document.getElementById("pesertaPendaftarPage").hidden = false;
      pendaftarState.page = 1;
      loadPendaftarEvents();
      loadPesertaPendaftar();
    }

    if (page === "verifikasiPendaftaran") {
      document.getElementById("verifikasiPendaftaranPage").hidden = false;
      loadVerifikasiPendaftaran();
    }

    // ==================================================
    // MASTER ANGGOTA
    // ==================================================

    if (page === "masterAnggota") {
      document.getElementById("masterAnggotaPage").hidden = false;
      masterAnggotaState.page = 1;
      loadMasterAnggota();
    }

    
    // ==================================================
    // MODUL ABSENSI
    // ==================================================

    // 1. PENGELOLAAN ABSENSI
    if (page === "absensi") {
      const absensiPage = document.getElementById("absensiPage");

      if (absensiPage) {
        absensiPage.hidden = false;
      }

      // Muat event, peserta, dan data absensi
      loadAbsensiPage();
    }

    // 2. DAFTAR PESERTA ABSENSI
    if (page === "pesertaAbsensi") {
      const pesertaPage = document.getElementById("pesertaAbsensiPage");

      if (pesertaPage) {
        pesertaPage.hidden = false;
      }

      absensiListState.page = 1;

      loadAbsensiEvents()
        .then(() => loadDaftarAbsensi())
        .catch(error => {
          console.error("Gagal membuka daftar absensi:", error);
          abSetMessage("paMessage", error.message, true);
        });
    }

    // 3. VERIFIKASI ABSENSI
    if (page === "verifikasiAbsensi") {
      const verifikasiPage = document.getElementById("verifikasiAbsensiPage");

      if (verifikasiPage) {
        verifikasiPage.hidden = false;
      }

      verifikasiAbsensiState.page = 1;

      loadAbsensiEvents()
        .then(() => loadVerifikasiAbsensi())
        .catch(error => {
          console.error("Gagal membuka verifikasi absensi:", error);
          abSetMessage("vaMessage", error.message, true);
        });
    }
  }
  // Tutup sidebar pada tampilan mobile
  document.getElementById("sidebar").classList.remove("show");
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

// ============================================
// KONFIGURASI UPLOAD FLYER POLLING
// ============================================

const POLLING_FLYER_BUCKET = "flyer-kegiatan";

let currentPollingFlyerUrl = null;
// URL flyer event pendaftaran yang sedang diedit
let currentPendaftaranFlyerUrl = null;

// ============================================
// UPLOAD FLYER KE SUPABASE STORAGE
// ============================================

async function uploadPollingFlyer(file, eventCode) {
  if (!file) return null;

  const allowedTypes = [
    "image/jpeg",
    "image/png",
    "image/webp"
  ];

  if (!allowedTypes.includes(file.type)) {
    throw new Error(
      "Format flyer harus JPG, PNG, atau WEBP."
    );
  }

  if (file.size > 5 * 1024 * 1024) {
    throw new Error(
      "Ukuran flyer maksimal 5 MB."
    );
  }

  const extensions = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp"
  };

  const extension = extensions[file.type];

  const safeCode = String(eventCode)
    .replace(/[^a-zA-Z0-9_-]/g, "");

  const filePath =
    `${safeCode}/flyer-${Date.now()}.${extension}`;

  const { data, error } = await supabaseClient
    .storage
    .from(POLLING_FLYER_BUCKET)
    .upload(filePath, file, {
      cacheControl: "3600",
      upsert: false,
      contentType: file.type
    });

  if (error) throw error;

  const { data: urlData } = supabaseClient
    .storage
    .from(POLLING_FLYER_BUCKET)
    .getPublicUrl(data.path);

  if (!urlData?.publicUrl) {
    throw new Error(
      "Gagal mendapatkan URL flyer."
    );
  }

  return urlData.publicUrl;
}

// ============================================
// PREVIEW FLYER POLLING
// ============================================

function showPollingFlyerPreview(url) {
  const preview = document.getElementById(
    "pollingFlyerPreview"
  );

  const image = document.getElementById(
    "pollingFlyerPreviewImage"
  );

  if (!preview || !image) return;

  if (!url) {
    image.src = "";
    preview.hidden = true;
    return;
  }

  image.src = url;
  preview.hidden = false;
}

function clearPollingFlyerSelection() {
  const input = document.getElementById(
    "pollingEventFlyer"
  );

  if (input) {
    input.value = "";
  }

  // Kembali menampilkan flyer lama jika sedang edit.
  showPollingFlyerPreview(currentPollingFlyerUrl);
}

// ============================================
// PREVIEW FLYER PENDAFTARAN
// ============================================

function showPendaftaranFlyerPreview(url) {
  const preview = document.getElementById(
    "pendaftaranFlyerPreview"
  );

  const image = document.getElementById(
    "pendaftaranFlyerPreviewImage"
  );

  if (!preview || !image) return;

  if (!url) {
    image.src = "";
    preview.hidden = true;
    return;
  }

  image.src = url;
  preview.hidden = false;
}


function clearPendaftaranFlyerSelection() {
  const input = document.getElementById(
    "pendaftaranFlyer"
  );

  if (input) {
    input.value = "";
  }

  // Jika sedang edit, tampilkan kembali flyer lama.
  showPendaftaranFlyerPreview(
    currentPendaftaranFlyerUrl
  );
}

// ============================================
// PENGELOLAAN EVENT POLLING
// ============================================

function generatePollingCode() {
  const now = new Date();
  const pad = n => String(n).padStart(2, "0");

  return "EVT-" +
    now.getFullYear() +
    pad(now.getMonth() + 1) +
    pad(now.getDate()) + "-" +
    pad(now.getHours()) +
    pad(now.getMinutes()) +
    pad(now.getSeconds());
}

function showPollingMessage(message, success = false) {
  const el = document.getElementById("pollingFormMessage");
  if (!el) return;

  el.textContent = message;
  el.className = success ? "message success" : "message error";
}

function resetPollingForm() {
  const form = document.getElementById(
    "pollingEventForm"
  );

  if (!form) return;

  form.reset();

  document.getElementById("pollingRowId").value = "";
  document.getElementById("pollingEventCode").value = "";

  document.getElementById("pollingFormTitle").textContent =
    "Buat Event Polling Baru";

  document.getElementById("pollingSaveButton").textContent =
    "Simpan Event";

  currentPollingFlyerUrl = null;

  showPollingFlyerPreview(null);

  showPollingMessage("");
}

async function loadPollingManagement() {
  const tbody = document.getElementById("pollingEventTable");
  if (!tbody) return;

  tbody.innerHTML =
    '<tr><td colspan="7">Memuat data event...</td></tr>';

  const { data, error } = await supabaseClient
    .from("polling_events")
    .select("id,id_event,judul,tanggal,status_event,batas_waktu")
    .order("tanggal", { ascending: false });

  if (error) {
    tbody.innerHTML =
      `<tr><td colspan="7">Gagal memuat: ${escapeHTML(error.message)}</td></tr>`;
    return;
  }

  const events = data || [];

  if (!events.length) {
    tbody.innerHTML =
      '<tr><td colspan="7" style="text-align:center;padding:30px;">Belum ada event polling. Silakan buat event baru.</td></tr>';
    return;
  }

  tbody.innerHTML = events.map((ev, index) => {
    const status = ev.status_event || "DITUTUP";
    const statusClass = status === "DIBUKA" ? "open" : "closed";

    const tanggal = ev.tanggal
      ? new Date(ev.tanggal + "T00:00:00").toLocaleDateString("id-ID")
      : "-";

    const batas = ev.batas_waktu
      ? new Date(ev.batas_waktu).toLocaleString("id-ID")
      : "-";

    return `
      <tr>
        <td>${index + 1}</td>
        <td>${escapeHTML(ev.id_event || "-")}</td>
        <td><strong>${escapeHTML(ev.judul || "-")}</strong></td>
        <td>${escapeHTML(tanggal)}</td>
        <td>${escapeHTML(batas)}</td>
        <td>
          <span class="status-badge ${statusClass}">
            ${escapeHTML(status)}
          </span>
        </td>
        <td>
          <div class="action-buttons">
            <button class="btn-small btn-edit"
              onclick="editPollingEvent('${ev.id}')">
              Edit
            </button>
            <button class="btn-small btn-delete"
  onclick="deletePollingEvent('${escapeHTML(ev.id_event)}')">
  Hapus
</button>
          </div>
        </td>
      </tr>
    `;
  }).join("");
}


async function savePollingEvent(event) {
  event.preventDefault();

  const button = document.getElementById(
    "pollingSaveButton"
  );

  button.disabled = true;
  button.textContent = "Menyimpan...";

  try {
    const rowId = document.getElementById(
      "pollingRowId"
    ).value;

    const kodeEvent = document.getElementById(
      "pollingEventCode"
    ).value.trim();

    const judul = document.getElementById(
      "pollingEventTitle"
    ).value.trim();

    const tanggal = document.getElementById(
      "pollingEventDate"
    ).value;

    const batasInput = document.getElementById(
      "pollingEventDeadline"
    ).value;

    const status = document.getElementById(
      "pollingEventStatus"
    ).value;

    const flyerInput = document.getElementById(
      "pollingEventFlyer"
    );

    const flyerFile = flyerInput?.files?.[0] || null;

    if (!judul || !tanggal) {
      throw new Error(
        "Nama event dan tanggal wajib diisi."
      );
    }

    const batasWaktu = batasInput
      ? new Date(batasInput).toISOString()
      : null;

    // Tentukan kode event.
    const eventCode = rowId
      ? kodeEvent
      : generatePollingCode();

    if (!eventCode) {
      throw new Error(
        "Kode event tidak ditemukan."
      );
    }

    // ========================================
    // UPLOAD FLYER JIKA ADA FILE BARU
    // ========================================

    let flyerUrl = null;

    if (flyerFile) {
      button.textContent = "Mengunggah flyer...";

      flyerUrl = await uploadPollingFlyer(
        flyerFile,
        eventCode
      );
    }

    // ========================================
    // SIMPAN / UPDATE DATA EVENT
    // ========================================

    button.textContent = "Menyimpan data event...";

    const payload = {
      p_id_event: eventCode,
      p_judul: judul,
      p_tanggal: tanggal,
      p_status_event: status,
      p_batas_waktu: batasWaktu,
      p_flyer_url: flyerUrl
    };

    let result;

    if (rowId) {
      // EDIT EVENT
      result = await supabaseClient.rpc(
        "rpc_edit_event_polling_v2",
        payload
      );

    } else {
      // EVENT BARU
      result = await supabaseClient.rpc(
        "rpc_simpan_event_polling_v2",
        payload
      );
    }

    if (result.error) {
      throw result.error;
    }

    const response = firstRow(result.data);

    if (!response || response.success !== true) {
      throw new Error(
        response?.message ||
        "Gagal menyimpan data event polling."
      );
    }

    // ========================================
    // BERHASIL
    // ========================================

    resetPollingForm();

    showPollingMessage(
      response.message ||
      "Data event berhasil disimpan.",
      true
    );

    await loadPollingManagement();
    await loadEvents();

  } catch (error) {
    console.error(
      "Gagal menyimpan event polling:",
      error
    );

    showPollingMessage(
      error.message ||
      "Gagal menyimpan event polling."
    );

  } finally {
    button.disabled = false;

    button.textContent =
      document.getElementById("pollingRowId").value
        ? "Simpan Perubahan"
        : "Simpan Event";
  }
}

async function editPollingEvent(id) {
  try {
    const { data, error } = await supabaseClient
      .from("polling_events")
      .select(`
        id,
        id_event,
        judul,
        tanggal,
        status_event,
        batas_waktu,
        flyer_url
      `)
      .eq("id", id)
      .single();

    if (error) throw error;

    document.getElementById("pollingRowId").value =
      data.id || "";

    document.getElementById("pollingEventCode").value =
      data.id_event || "";

    document.getElementById("pollingEventTitle").value =
      data.judul || "";

    document.getElementById("pollingEventDate").value =
      data.tanggal || "";

    document.getElementById("pollingEventStatus").value =
      data.status_event || "DITUTUP";

    document.getElementById("pollingEventDeadline").value =
      data.batas_waktu
        ? new Date(data.batas_waktu)
            .toISOString()
            .slice(0, 16)
        : "";

    // Simpan URL flyer lama untuk mempertahankannya.
    currentPollingFlyerUrl = data.flyer_url || null;

    // Kosongkan input file agar tidak membawa pilihan sebelumnya.
    document.getElementById("pollingEventFlyer").value = "";

    // Tampilkan flyer lama jika tersedia.
    showPollingFlyerPreview(currentPollingFlyerUrl);

    document.getElementById("pollingFormTitle").textContent =
      "Edit Event Polling";

    document.getElementById("pollingSaveButton").textContent =
      "Simpan Perubahan";

    document.getElementById("pollingManagement")
      .scrollIntoView({
        behavior: "smooth"
      });

    showPollingMessage("");

  } catch (error) {
    console.error(
      "Gagal mengambil data event:",
      error
    );

    alert(
      "Gagal mengambil data event: " +
      error.message
    );
  }
}

async function deletePollingEvent(idEvent) {
  if (!confirm("Yakin ingin menghapus event ini?")) return;

  try {
    const { data, error } = await supabaseClient.rpc(
      "rpc_hapus_event_polling",
      {
        p_id_event: idEvent
      }
    );

    if (error) throw error;

    alert(data?.message || "Event berhasil dihapus.");

    await loadPollingManagement();
    await loadEvents();

  } catch (error) {
    console.error("Gagal menghapus event:", error);
    alert("Gagal menghapus event: " + error.message);
  }
}

/* =========================================
   MODUL DAFTAR PESERTA POLLING
========================================= */

const pollingState = {
  page: 1,
  pageSize: 10,
  total: 0,
  totalPages: 0,
  loading: false
};

// Menyimpan data respons polling berdasarkan ID respons
const pollingRowsById = new Map();
function pollingElement(id) {
  return document.getElementById(id);
}

function pollingDateValue(id) {
  return pollingElement(id).value || null;
}

function pollingCellValue(value) {
  if (value === null || value === undefined || value === "") return "-";

  if (typeof value === "object") {
    return escapeHTML(JSON.stringify(value));
  }

  return escapeHTML(String(value));
}

function pollingColumnLabel(key) {
  const labels = {
    id: "ID",
    id_event: "ID Event",
    judul_event: "Nama Event",
    nama_event: "Nama Event",
    nama: "Nama Peserta",
    nik: "NIK",
    kta: "Nomor KTA",
    no_kta: "Nomor KTA",
    instansi: "Instansi",
    tanggal: "Tanggal",
    tanggal_daftar: "Tanggal Daftar",
    created_at: "Waktu Pendaftaran",
    status: "Status",
    status_polling: "Status Polling",
    pilihan: "Pilihan",
    kehadiran: "Kehadiran"
  };

  return labels[key] || key.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase());
}

// ============================================
// MODAL EDIT KEHADIRAN POLLING
// ============================================

function openPollingEditModal(responseId) {
  const row = pollingRowsById.get(String(responseId));

  if (!row) {
    alert("Data polling tidak ditemukan. Muat ulang tabel.");
    return;
  }

  document.getElementById("pollingEditResponseId").value =
    responseId;

  document.getElementById("pollingEditNama").value =
    row.nama || "-";

  document.getElementById("pollingEditEvent").value =
    row.judul_event ||
    row.nama_event ||
    row.judul ||
    "-";

  document.getElementById("pollingEditKehadiran").value =
    row.kehadiran || "Hadir";

  const message = document.getElementById("pollingEditMessage");
message.textContent = "";
message.className = "message";

document.getElementById("pollingEditModal").hidden = false;
}

function closePollingEditModal() {
  document.getElementById("pollingEditModal").hidden = true;
  document.getElementById("pollingEditForm").reset();

  const message = document.getElementById("pollingEditMessage");
  message.textContent = "";
  message.className = "message";
}

// ============================================
// SIMPAN PERUBAHAN KEHADIRAN
// ============================================


async function savePollingAttendanceEdit(event) {
  event.preventDefault();

  const responseId = document
    .getElementById("pollingEditResponseId").value;

  const kehadiran = document
    .getElementById("pollingEditKehadiran").value;

  const button = document.getElementById("pollingEditSave");
  const message = document.getElementById("pollingEditMessage");

  if (!responseId) {
    message.className = "message error";
    message.textContent = "ID jawaban polling tidak ditemukan.";
    return;
  }

  if (!["Hadir", "Tidak Hadir"].includes(kehadiran)) {
    message.className = "message error";
    message.textContent = "Status kehadiran tidak valid.";
    return;
  }

  button.disabled = true;
  button.textContent = "Menyimpan...";

  message.className = "message";
  message.textContent = "";

  try {
    const { data, error } = await supabaseClient.rpc(
      "admin_update_polling_attendance",
      {
        p_response_id: responseId,
        p_kehadiran: kehadiran
      }
    );

    if (error) throw error;

    if (!data || data.success !== true) {
      throw new Error("Server tidak mengonfirmasi perubahan data.");
    }

    message.className = "message success";
    message.textContent = "Kehadiran berhasil diperbarui.";

    await loadPollingParticipants();
    await loadEvents();

    closePollingEditModal();

    alert("Kehadiran peserta berhasil diperbarui.");

  } catch (error) {
    console.error("EDIT KEHADIRAN POLLING:", error);

    message.className = "message error";
    message.textContent =
      "Gagal menyimpan perubahan: " + error.message;

  } finally {
    button.disabled = false;
    button.textContent = "Simpan Perubahan";
  }
}

// ============================================
// HAPUS CATATAN KEHADIRAN POLLING
// ============================================


async function deletePollingAttendance(responseId) {
  if (!responseId) {
    alert("ID jawaban polling tidak ditemukan.");
    return;
  }

  const row = pollingRowsById.get(String(responseId));

  if (!row) {
    alert("Data peserta tidak ditemukan.");
    return;
  }

  const nama = row.nama || "peserta";

  const yakin = confirm(
    `Yakin ingin menghapus catatan kehadiran ${nama}?\n\n` +
    "Yang dihapus hanya jawaban polling pada kegiatan ini. " +
    "Identitas anggota dan data pendaftaran event tidak dihapus."
  );

  if (!yakin) return;

  try {
    const { data, error } = await supabaseClient.rpc(
      "admin_delete_polling_response",
      {
        p_response_id: responseId
      }
    );

    if (error) throw error;

    if (!data || data.success !== true) {
      throw new Error("Server tidak mengonfirmasi penghapusan data.");
    }

    await loadPollingParticipants();
    await loadEvents();

    alert("Catatan kehadiran berhasil dihapus.");

  } catch (error) {
    console.error("HAPUS KEHADIRAN POLLING:", error);

    alert(
      "Gagal menghapus catatan kehadiran: " + error.message
    );
  }
}


function renderPollingTable(rows) {
  const head = pollingElement("pollingTableHead");
  const body = pollingElement("pollingTableBody");

  if (!rows || !rows.length) {
    head.innerHTML = "";
    body.innerHTML = `
      <tr>
        <td colspan="20" style="text-align:center;padding:30px">
          Belum ada data peserta polling.
        </td>
      </tr>
    `;
    return;
  }

  const columns = Object.keys(rows[0]);

  head.innerHTML = `
    <tr>
      <th>No.</th>
      ${columns.map(key =>
        `<th>${escapeHTML(pollingColumnLabel(key))}</th>`
      ).join("")}
      <th style="text-align:center;min-width:170px">Aksi</th>
    </tr>
  `;

  const startNumber =
    (pollingState.page - 1) * pollingState.pageSize;

  body.innerHTML = rows.map((row, index) => {
    // Jangan memakai anggota_id sebagai ID respons polling.
    const responseId = row.response_id || null;

    return `
      <tr>
        <td>${startNumber + index + 1}</td>

        ${columns.map(key =>
          `<td>${pollingCellValue(row[key])}</td>`
        ).join("")}

        <td style="text-align:center;min-width:170px">
          <div class="action-buttons">
            <button
              type="button"
              class="btn-edit"
              data-polling-edit="${escapeHTML(responseId || "")}"
              ${responseId ? "" : "disabled"}
              title="${responseId ? "Edit Kehadiran" : "ID respons belum tersedia"}"
            >
              Edit
            </button>

            <button
              type="button"
              class="btn-danger"
              data-polling-delete="${escapeHTML(responseId || "")}"
              ${responseId ? "" : "disabled"}
              title="${responseId ? "Hapus Kehadiran" : "ID respons belum tersedia"}"
            >
              Hapus
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join("");
}


// ============================================
// PAGINATION DAFTAR PESERTA POLLING
// ============================================
function renderPollingPagination() {
  const container = pollingElement("pollingPagination");
  if (!container) return;

  container.innerHTML = "";

  const totalPages = pollingState.totalPages;
  const current = pollingState.page;

  const start = Math.max(1, current - 2);
  const end = Math.min(totalPages, current + 2);

  for (let page = start; page <= end; page++) {
    const button = document.createElement("button");

    button.type = "button";
    button.textContent = page;

    if (page === current) {
      button.classList.add("active");
    }

    button.addEventListener("click", () => {
      pollingState.page = page;
      loadPollingParticipants();
    });

    container.appendChild(button);
  }

  pollingElement("pollingPrev").disabled =
    pollingState.loading || current <= 1;

  pollingElement("pollingNext").disabled =
    pollingState.loading || current >= totalPages;
}

async function loadPollingParticipants() {
  if (pollingState.loading) return;

  pollingState.loading = true;

  const message = pollingElement("pollingTableMessage");
  const body = pollingElement("pollingTableBody");

  message.className = "table-message";
  message.textContent = "Memuat data peserta polling...";
  body.innerHTML = "";

  renderPollingPagination();

  try {
    const search = pollingElement("pollingSearch").value.trim();

    const { data, error } = await supabaseClient.rpc(
      "rpc_daftar_peserta_polling",
      {
        p_event_id: null,
        p_search: search || null,
        p_tanggal_mulai: pollingDateValue("pollingDateStart"),
        p_tanggal_selesai: pollingDateValue("pollingDateEnd"),
        p_page: pollingState.page,
        p_page_size: pollingState.pageSize
      }
    );

    if (error) throw error;

    const result = firstRow(data) || {};

    // RPC mengembalikan objek berisi data, page, total, page_size,
    // dan total_pages sesuai hasil pengujian sebelumnya.
    const rows = Array.isArray(result.data) ? result.data : [];

// Kosongkan penyimpanan sebelum mengisi data terbaru
pollingRowsById.clear();

// Simpan data berdasarkan ID respons polling
rows.forEach(row => {
  if (row.response_id) {
    pollingRowsById.set(String(row.response_id), row);
  }
});

// Pemeriksaan data RPC
console.log("DATA RPC PESERTA POLLING:", rows);
console.log("FIELD BARIS PERTAMA:", rows[0]);
console.log(
  "ID RESPONS POLLING:",
  rows.map(row => row.response_id)
);

    pollingState.total = Number(result.total || 0);
    pollingState.page = Number(result.page || pollingState.page);
    pollingState.totalPages = Number(result.total_pages || 0);

    pollingElement("pollingTotal").textContent =
      pollingState.total.toLocaleString("id-ID");

    pollingElement("pollingPageInfo").textContent =
      `${pollingState.totalPages ? pollingState.page : 0} / ${pollingState.totalPages}`;

    pollingElement("pollingShowing").textContent =
      rows.length.toLocaleString("id-ID");

    message.textContent = rows.length
      ? ""
      : "Data peserta polling belum tersedia untuk filter tersebut.";

    renderPollingTable(rows);

  } catch (error) {
    console.error("Kesalahan loadPollingParticipants:", error);

    message.className = "table-message error";
    message.textContent = "Gagal memuat peserta polling: " + error.message;

    pollingElement("pollingTotal").textContent = "0";
    pollingElement("pollingPageInfo").textContent = "0 / 0";
    pollingElement("pollingShowing").textContent = "0";

    renderPollingTable([]);
  } finally {
    pollingState.loading = false;
    renderPollingPagination();
  }
}

/* TOMBOL FILTER DAN PAGINATION */

pollingElement("searchPolling").addEventListener("click", () => {
  pollingState.page = 1;
  loadPollingParticipants();
});

pollingElement("resetPolling").addEventListener("click", () => {
  pollingElement("pollingSearch").value = "";
  pollingElement("pollingDateStart").value = "";
  pollingElement("pollingDateEnd").value = "";

  pollingState.page = 1;
  loadPollingParticipants();
});

pollingElement("refreshPolling").addEventListener("click", () => {
  loadPollingParticipants();
});

pollingElement("pollingPrev").addEventListener("click", () => {
  if (pollingState.page > 1) {
    pollingState.page--;
    loadPollingParticipants();
  }
});

pollingElement("pollingNext").addEventListener("click", () => {
  if (pollingState.page < pollingState.totalPages) {
    pollingState.page++;
    loadPollingParticipants();
  }
});

// ============================================
// EVENT LISTENER EDIT DAN HAPUS KEHADIRAN
// ============================================

// Klik tombol Edit atau Hapus pada tabel
pollingElement("pollingTableBody").addEventListener("click", event => {

  const editButton = event.target.closest("[data-polling-edit]");

  if (editButton) {
    const id = editButton.dataset.pollingEdit;

    if (id) {
      openPollingEditModal(id);
    }

    return;
  }

  const deleteButton = event.target.closest("[data-polling-delete]");

  if (deleteButton) {
    const id = deleteButton.dataset.pollingDelete;

    if (id) {
      deletePollingAttendance(id);
    }
  }
});

// Simpan perubahan dari modal
pollingElement("pollingEditForm").addEventListener(
  "submit",
  savePollingAttendanceEdit
);

// Tutup modal
pollingElement("pollingEditClose").addEventListener(
  "click",
  closePollingEditModal
);

pollingElement("pollingEditCancel").addEventListener(
  "click",
  closePollingEditModal
);

pollingElement("pollingEditBackdrop").addEventListener(
  "click",
  closePollingEditModal
);

// ============================================
// HUBUNGKAN FORM SIMPAN DAN EDIT EVENT POLLING
// ============================================

document.addEventListener("DOMContentLoaded", function () {

  const pollingForm = document.getElementById(
    "pollingEventForm"
  );

  const flyerInput = document.getElementById(
    "pollingEventFlyer"
  );

  const flyerRemove = document.getElementById(
    "pollingFlyerRemove"
  );

  // Submit form event polling.
  if (pollingForm) {
    pollingForm.addEventListener(
      "submit",
      savePollingEvent
    );
  }

  // Preview saat memilih file flyer.
  if (flyerInput) {
    flyerInput.addEventListener("change", function () {

      const file = this.files?.[0];

      if (!file) {
        showPollingFlyerPreview(
          currentPollingFlyerUrl
        );
        return;
      }

      const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp"
      ];

      if (!allowedTypes.includes(file.type)) {
        alert(
          "Format flyer harus JPG, PNG, atau WEBP."
        );

        clearPollingFlyerSelection();
        return;
      }

      if (file.size > 5 * 1024 * 1024) {
        alert(
          "Ukuran flyer maksimal 5 MB."
        );

        clearPollingFlyerSelection();
        return;
      }

      const previewUrl = URL.createObjectURL(file);

      showPollingFlyerPreview(previewUrl);
    });
  }

  // Batalkan pilihan flyer baru.
  if (flyerRemove) {
    flyerRemove.addEventListener(
      "click",
      clearPollingFlyerSelection
    );
  }

  // ============================================
// EVENT LISTENER FLYER PENDAFTARAN
// ============================================

const pendaftaranFlyerInput =
  document.getElementById("pendaftaranFlyer");

if (pendaftaranFlyerInput) {
  pendaftaranFlyerInput.addEventListener(
    "change",
    function () {

      const file = this.files?.[0];

      if (!file) {
        showPendaftaranFlyerPreview(
          currentPendaftaranFlyerUrl
        );
        return;
      }

      const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp"
      ];

      if (!allowedTypes.includes(file.type)) {
        alert(
          "Format flyer harus JPG, PNG, atau WEBP."
        );

        clearPendaftaranFlyerSelection();
        return;
      }

      if (file.size > 5 * 1024 * 1024) {
        alert(
          "Ukuran flyer maksimal 5 MB."
        );

        clearPendaftaranFlyerSelection();
        return;
      }

      const previewUrl = URL.createObjectURL(file);

      showPendaftaranFlyerPreview(previewUrl);
    }
  );
}

const pendaftaranFlyerRemove =
  document.getElementById("pendaftaranFlyerRemove");

if (pendaftaranFlyerRemove) {
  pendaftaranFlyerRemove.addEventListener(
    "click",
    clearPendaftaranFlyerSelection
  );
}

});


// =====================================================
// MODUL PENGELOLAAN PENDAFTARAN
// =====================================================

function generatePendaftaranCode() {
  const now = new Date();
  const pad = n => String(n).padStart(2, "0");

  return "REG-" +
    now.getFullYear() +
    pad(now.getMonth() + 1) +
    pad(now.getDate()) + "-" +
    pad(now.getHours()) +
    pad(now.getMinutes()) +
    pad(now.getSeconds());
}


function showPendaftaranMessage(message, success = false) {
  const el = document.getElementById("pendaftaranFormMessage");
  if (!el) return;

  el.textContent = message;
  el.className = success
    ? "message success"
    : "message error";
}


function resetPendaftaranForm() {
  const form = document.getElementById(
    "pendaftaranEventForm"
  );

  if (!form) return;

  form.reset();

  document.getElementById(
    "pendaftaranRowId"
  ).value = "";

  document.getElementById(
    "pendaftaranKode"
  ).value = "";

  document.getElementById(
    "pendaftaranBiaya"
  ).value = "0";

  document.getElementById(
    "pendaftaranFormTitle"
  ).textContent = "Buat Event Pendaftaran Baru";

  document.getElementById(
    "pendaftaranSaveButton"
  ).textContent = "Simpan Event";

  // Reset flyer
  currentPendaftaranFlyerUrl = null;

  showPendaftaranFlyerPreview(null);

  showPendaftaranMessage("");
}

// =====================================================
// MEMUAT DAFTAR EVENT PENDAFTARAN
// =====================================================

async function loadPendaftaranManagement() {
  const tbody = document.getElementById("pendaftaranEventTable");
  if (!tbody) return;

  tbody.innerHTML =
    '<tr><td colspan="9">Memuat data event...</td></tr>';

  try {
    const { data, error } = await supabaseClient.rpc(
      "rpc_daftar_event_pendaftaran"
    );

    if (error) throw error;

    const events = data || [];

    if (!events.length) {
      tbody.innerHTML = `
        <tr>
          <td colspan="9" style="text-align:center;padding:30px">
            Belum ada event pendaftaran.
            Silakan buat event baru.
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = events.map((ev, index) => {
      const tanggalMulai = ev.tanggal_mulai
        ? new Date(ev.tanggal_mulai + "T00:00:00")
            .toLocaleDateString("id-ID")
        : "-";

      const tanggalSelesai = ev.tanggal_selesai
        ? new Date(ev.tanggal_selesai + "T00:00:00")
            .toLocaleDateString("id-ID")
        : "-";

      const batas = ev.batas_pendaftaran
        ? new Date(ev.batas_pendaftaran)
            .toLocaleString("id-ID")
        : "-";

      const biaya = Number(ev.biaya || 0)
        .toLocaleString("id-ID");

      const status = ev.status_pendaftaran || "DITUTUP";

      const statusClass = status === "DIBUKA"
        ? "open"
        : "closed";

      return `
        <tr>
          <td>${index + 1}</td>

          <td>${escapeHTML(ev.kode_event || "-")}</td>

          <td>
            <strong>${escapeHTML(ev.judul || "-")}</strong>
          </td>

          <td>
            ${escapeHTML(tanggalMulai)}
            <br>
            s.d. ${escapeHTML(tanggalSelesai)}
          </td>

          <td>${escapeHTML(batas)}</td>

          <td>Rp ${biaya}</td>

          <td>${Number(ev.jumlah_peserta || 0)}</td>

          <td>
            <span class="status-badge ${statusClass}">
              ${escapeHTML(status)}
            </span>
          </td>

          <td>
            <div class="action-buttons">

              <button type="button"
                class="btn-small btn-edit"
                onclick="editPendaftaranEvent('${ev.id}')">
                Edit
              </button>

              <button type="button"
                class="btn-small btn-delete"
                onclick="deletePendaftaranEvent('${ev.id}')">
                Hapus
              </button>

            </div>
          </td>
        </tr>
      `;
    }).join("");

  } catch (error) {
    console.error("Gagal memuat event pendaftaran:", error);

    tbody.innerHTML = `
      <tr>
        <td colspan="9">
          Gagal memuat data: ${escapeHTML(error.message)}
        </td>
      </tr>
    `;
  }
}


// =====================================================
// SIMPAN EVENT BARU DAN EDIT EVENT
// =====================================================

async function savePendaftaranEvent(event) {
  event.preventDefault();

  const button = document.getElementById(
    "pendaftaranSaveButton"
  );

  button.disabled = true;
  button.textContent = "Menyimpan...";

  try {
    const id = document.getElementById(
      "pendaftaranRowId"
    ).value || null;

    const kode = document.getElementById(
      "pendaftaranKode"
    ).value.trim() || generatePendaftaranCode();

    const judul = document.getElementById(
      "pendaftaranJudul"
    ).value.trim();

    const deskripsi = document.getElementById(
      "pendaftaranDeskripsi"
    ).value.trim();

    const tanggalMulai = document.getElementById(
      "pendaftaranTanggalMulai"
    ).value;

    const tanggalSelesai = document.getElementById(
      "pendaftaranTanggalSelesai"
    ).value;

    const batasInput = document.getElementById(
      "pendaftaranBatas"
    ).value;

    const biaya = Number(document.getElementById(
      "pendaftaranBiaya"
    ).value || 0);

    const status = document.getElementById(
      "pendaftaranStatus"
    ).value;

    const flyerFile = document.getElementById(
  "pendaftaranFlyer"
).files?.[0] || null;

// Pertahankan flyer lama saat edit.
let flyerUrl = id
  ? currentPendaftaranFlyerUrl
  : null;

// Upload flyer baru jika dipilih.
if (flyerFile) {
  button.textContent = "Mengunggah Flyer...";

  flyerUrl = await uploadPollingFlyer(
    flyerFile,
    kode
  );
}

    if (!judul || !tanggalMulai || !tanggalSelesai) {
      throw new Error(
        "Nama event dan tanggal mulai serta selesai wajib diisi."
      );
    }

    if (tanggalSelesai < tanggalMulai) {
      throw new Error(
        "Tanggal selesai tidak boleh sebelum tanggal mulai."
      );
    }

    if (biaya < 0) {
      throw new Error("Biaya tidak boleh negatif.");
    }

    const batasWaktu = batasInput
      ? new Date(batasInput).toISOString()
      : null;

    const { data, error } = await supabaseClient.rpc(
      "rpc_simpan_event_pendaftaran",
      {
        p_id: id,
        p_kode_event: kode,
        p_judul: judul,
        p_deskripsi: deskripsi,
        p_tanggal_mulai: tanggalMulai,
        p_tanggal_selesai: tanggalSelesai,
        p_batas_pendaftaran: batasWaktu,
        p_biaya: biaya,
        p_status: status,
        p_flyer_url: flyerUrl
      }
    );

    if (error) throw error;

    resetPendaftaranForm();

    showPendaftaranMessage(
      data?.message || "Event berhasil disimpan.",
      true
    );

    await loadPendaftaranManagement();

  } catch (error) {
    console.error("Gagal menyimpan event:", error);

    showPendaftaranMessage(
      error.message || "Gagal menyimpan event."
    );

  } finally {
    button.disabled = false;
    button.textContent = "Simpan Event";
  }
}


// =====================================================
// EDIT EVENT PENDAFTARAN
// =====================================================


async function editPendaftaranEvent(id) {
  try {
    // Ambil detail event melalui RPC admin
    const { data, error } = await supabaseClient.rpc(
      "rpc_detail_event_pendaftaran",
      {
        p_id: id
      }
    );

    if (error) throw error;

    // RPC RETURNS TABLE menghasilkan array
    const event = Array.isArray(data) ? data[0] : data;

    if (!event) {
      throw new Error("Data event tidak ditemukan.");
    }

    // Format timestamp menjadi datetime-local
    // mengikuti waktu lokal perangkat
    function formatDateTimeLocal(value) {
      if (!value) return "";

      const date = new Date(value);

      if (Number.isNaN(date.getTime())) return "";

      const pad = number => String(number).padStart(2, "0");

      return (
        date.getFullYear() + "-" +
        pad(date.getMonth() + 1) + "-" +
        pad(date.getDate()) + "T" +
        pad(date.getHours()) + ":" +
        pad(date.getMinutes())
      );
    }

    // Isi form dengan data event
    document.getElementById("pendaftaranRowId").value =
      event.id || "";

    document.getElementById("pendaftaranKode").value =
      event.kode_event || "";

    document.getElementById("pendaftaranJudul").value =
      event.judul || "";

    document.getElementById("pendaftaranDeskripsi").value =
      event.deskripsi || "";

    document.getElementById("pendaftaranTanggalMulai").value =
      event.tanggal_mulai || "";

    document.getElementById("pendaftaranTanggalSelesai").value =
      event.tanggal_selesai || "";

    document.getElementById("pendaftaranBatas").value =
      formatDateTimeLocal(event.batas_pendaftaran);

    document.getElementById("pendaftaranBiaya").value =
      event.biaya ?? 0;

    document.getElementById("pendaftaranStatus").value =
      event.status_pendaftaran || "DITUTUP";

    // Simpan URL flyer lama.
currentPendaftaranFlyerUrl =
  event.flyer_url || null;

// Kosongkan pilihan file sebelumnya.
document.getElementById(
  "pendaftaranFlyer"
).value = "";

// Tampilkan flyer lama saat edit.
showPendaftaranFlyerPreview(
  currentPendaftaranFlyerUrl
);

    // Ubah judul dan tombol form
    document.getElementById("pendaftaranFormTitle").textContent =
      "Edit Event Pendaftaran";

    document.getElementById("pendaftaranSaveButton").textContent =
      "Simpan Perubahan";

    // Arahkan tampilan ke form
    document.getElementById("pendaftaranManagement")
      .scrollIntoView({
        behavior: "smooth",
        block: "start"
      });

    showPendaftaranMessage("");

  } catch (error) {
    console.error("Gagal mengambil event:", error);

    alert(
      "Gagal mengambil data event: " +
      (error.message || "Kesalahan tidak diketahui")
    );
  }
}

// =====================================================
// HAPUS EVENT PENDAFTARAN
// =====================================================

async function deletePendaftaranEvent(id) {
  if (!confirm(
    "Yakin ingin menghapus event pendaftaran ini?"
  )) return;

  try {
    const { data, error } = await supabaseClient.rpc(
      "rpc_hapus_event_pendaftaran",
      {
        p_id: id
      }
    );

    if (error) throw error;

    alert(
      data?.message || "Event berhasil dihapus."
    );

    await loadPendaftaranManagement();

  } catch (error) {
    console.error("Gagal menghapus event:", error);

    alert(
      "Gagal menghapus event: " + error.message
    );
  }
}


// =====================================================
// HUBUNGKAN FORM PENDAFTARAN
// =====================================================

const pendaftaranForm = document.getElementById(
  "pendaftaranEventForm"
);

if (pendaftaranForm) {
  pendaftaranForm.addEventListener(
    "submit",
    savePendaftaranEvent
  );
}


/* =====================================================
   MODUL DAFTAR PESERTA PENDAFTAR
===================================================== */

const pendaftarState = {
  page: 1,
  pageSize: 10,
  total: 0,
  totalPages: 0,
  loading: false
};

function pendaftarElement(id) {
  return document.getElementById(id);
}

/* Memuat pilihan event */

async function loadPendaftarEvents() {
  const select = pendaftarElement("pendaftarEventFilter");

  if (!select) return;

  const nilaiLama = select.value;

  try {
    const { data, error } = await supabaseClient.rpc(
      "rpc_daftar_event_pendaftaran"
    );

    if (error) throw error;

    select.innerHTML =
      '<option value="">Semua Event</option>';

    (data || []).forEach(event => {
      const option = document.createElement("option");

      option.value = event.id;
      option.textContent = event.judul || event.kode_event;

      select.appendChild(option);
    });

    select.value = nilaiLama;

  } catch (error) {
    console.error("Gagal memuat pilihan event:", error);
  }
}

/* Label kolom */

function pendaftarColumnLabel(key) {
  const labels = {
    id: "ID",
    event_id: "ID Event",
    judul_event: "Nama Event",
    kode_event: "Kode Event",
    nama: "Nama Peserta",
    nama_lengkap: "Nama Peserta",
    nik: "NIK",
    kta: "Nomor KTA",
    no_kta: "Nomor KTA",
    instansi: "Instansi",
    email: "Email",
    no_hp: "Nomor HP",
    nomor_hp: "Nomor HP",
    tanggal_daftar: "Tanggal Daftar",
    created_at: "Waktu Daftar",
    biaya: "Biaya",
    status_pembayaran: "Status Pembayaran",
    status_verifikasi: "Status Verifikasi"
  };

  return labels[key] ||
    key.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase());
}

/* Format isi tabel */

function pendaftarCellValue(key, value) {
  if (value === null || value === undefined || value === "") {
    return "-";
  }

  if (key === "created_at" || key === "tanggal_daftar") {
    const date = new Date(value);

    if (!isNaN(date.getTime())) {
      return escapeHTML(date.toLocaleString("id-ID"));
    }
  }

  if (key === "biaya") {
    return "Rp " + Number(value).toLocaleString("id-ID");
  }

  if (typeof value === "object") {
    return escapeHTML(JSON.stringify(value));
  }

  return escapeHTML(String(value));
}

/* Tampilkan tabel */

function renderPesertaPendaftar(rows) {
  const head = pendaftarElement("pendaftarTableHead");
  const body = pendaftarElement("pendaftarTableBody");

  if (!rows || rows.length === 0) {
    head.innerHTML = "";
    body.innerHTML = `
      <tr>
        <td colspan="12" style="text-align:center;padding:30px">
          Belum ada peserta pendaftaran.
        </td>
      </tr>
    `;
    return;
  }

  const columns = Object.keys(rows[0]);

  head.innerHTML = `
    <tr>
      <th>No.</th>
      ${columns.map(key =>
        `<th>${escapeHTML(pendaftarColumnLabel(key))}</th>`
      ).join("")}
    </tr>
  `;

  const nomorAwal =
    (pendaftarState.page - 1) * pendaftarState.pageSize;

  body.innerHTML = rows.map((row, index) => `
    <tr>
      <td>${nomorAwal + index + 1}</td>
      ${columns.map(key =>
        `<td>${pendaftarCellValue(key, row[key])}</td>`
      ).join("")}
    </tr>
  `).join("");
}

/* Pagination */

function renderPendaftarPagination() {
  const container = pendaftarElement("pendaftarPagination");

  container.innerHTML = "";

  const current = pendaftarState.page;
  const total = pendaftarState.totalPages;

  for (
    let page = Math.max(1, current - 2);
    page <= Math.min(total, current + 2);
    page++
  ) {
    const button = document.createElement("button");

    button.type = "button";
    button.textContent = page;

    if (page === current) {
      button.classList.add("active");
    }

    button.addEventListener("click", () => {
      pendaftarState.page = page;
      loadPesertaPendaftar();
    });

    container.appendChild(button);
  }

  pendaftarElement("pendaftarPrev").disabled =
    pendaftarState.loading || current <= 1;

  pendaftarElement("pendaftarNext").disabled =
    pendaftarState.loading || current >= total;
}

/* Pengambilan data RPC */

async function loadPesertaPendaftar() {
  if (pendaftarState.loading) return;

  pendaftarState.loading = true;

  const message = pendaftarElement("pendaftarTableMessage");
  const body = pendaftarElement("pendaftarTableBody");

  message.className = "table-message";
  message.textContent = "Memuat data peserta pendaftaran...";
  body.innerHTML = "";

  renderPendaftarPagination();

  try {
    const { data, error } = await supabaseClient.rpc(
      "rpc_daftar_peserta_pendaftaran",
      {
        p_event_id:
          pendaftarElement("pendaftarEventFilter").value || null,

        p_search:
          pendaftarElement("pendaftarSearch").value.trim() || null,

        p_tanggal_mulai:
          pendaftarElement("pendaftarTanggalMulai").value || null,

        p_tanggal_selesai:
          pendaftarElement("pendaftarTanggalSelesai").value || null,

        p_status_pembayaran:
          pendaftarElement("pendaftarStatusPembayaran").value || null,

        p_status_verifikasi:
          pendaftarElement("pendaftarStatusVerifikasi").value || null,

        p_page: pendaftarState.page,
        p_page_size: pendaftarState.pageSize
      }
    );

    if (error) throw error;

    const result = Array.isArray(data) ? data[0] : data;

    const rows = Array.isArray(result?.data)
      ? result.data
      : [];

    pendaftarState.total = Number(result?.total || 0);
    pendaftarState.page = Number(result?.page || 1);
    pendaftarState.totalPages =
      Number(result?.total_pages || 0);

    pendaftarElement("pendaftarTotal").textContent =
      pendaftarState.total.toLocaleString("id-ID");

    pendaftarElement("pendaftarPageInfo").textContent =
      `${pendaftarState.totalPages ? pendaftarState.page : 0} / ${pendaftarState.totalPages}`;

    pendaftarElement("pendaftarShowing").textContent =
      rows.length.toLocaleString("id-ID");

    message.textContent = rows.length
      ? ""
      : "Belum ada peserta pendaftaran untuk filter tersebut.";

    renderPesertaPendaftar(rows);

  } catch (error) {
    console.error("Gagal memuat peserta pendaftaran:", error);

    message.className = "table-message error";
    message.textContent =
      "Gagal memuat peserta: " + error.message;

    renderPesertaPendaftar([]);

  } finally {
    pendaftarState.loading = false;
    renderPendaftarPagination();
  }
}

/* Tombol filter, reset, refresh dan pagination */

pendaftarElement("searchPendaftar").addEventListener("click", () => {
  pendaftarState.page = 1;
  loadPesertaPendaftar();
});

pendaftarElement("resetPendaftar").addEventListener("click", () => {
  pendaftarElement("pendaftarSearch").value = "";
  pendaftarElement("pendaftarEventFilter").value = "";
  pendaftarElement("pendaftarTanggalMulai").value = "";
  pendaftarElement("pendaftarTanggalSelesai").value = "";
  pendaftarElement("pendaftarStatusPembayaran").value = "";
  pendaftarElement("pendaftarStatusVerifikasi").value = "";

  pendaftarState.page = 1;
  loadPesertaPendaftar();
});

pendaftarElement("refreshPendaftar").addEventListener("click", () => {
  loadPendaftarEvents();
  loadPesertaPendaftar();
});

pendaftarElement("pendaftarPrev").addEventListener("click", () => {
  if (pendaftarState.page > 1) {
    pendaftarState.page--;
    loadPesertaPendaftar();
  }
});

pendaftarElement("pendaftarNext").addEventListener("click", () => {
  if (pendaftarState.page < pendaftarState.totalPages) {
    pendaftarState.page++;
    loadPesertaPendaftar();
  }
});

// ======================================================
// MASTER ANGGOTA PC IAI GROBOGAN
// ======================================================

const masterAnggotaState = {
  page: 1,
  pageSize: 10,
  total: 0,
  totalPages: 0,
  loading: false,
  rows: []
};

function maElement(id) {
  return document.getElementById(id);
}

function showMaMessage(message, success = false) {
  const el = maElement("maFormMessage");
  el.textContent = message;
  el.className = success
    ? "message success"
    : "message error";
}

function resetMasterAnggotaForm() {
  maElement("masterAnggotaForm").reset();
  maElement("masterAnggotaId").value = "";
  maElement("maAsalPc").value = "PC IAI Kabupaten Grobogan";

  maElement("masterAnggotaFormTitle").textContent =
    "Tambah Anggota";

  maElement("maSaveButton").textContent =
    "Simpan Anggota";

  showMaMessage("");
  maElement("masterAnggotaFormCard").hidden = true;
}

function openMasterAnggotaForm() {
  resetMasterAnggotaForm();
  maElement("masterAnggotaFormCard").hidden = false;
  maElement("masterAnggotaFormCard").scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
  maElement("maNama").focus();
}

function renderMasterAnggota(rows) {
  const body = maElement("maTableBody");

  if (!rows.length) {
    body.innerHTML = `
      <tr>
        <td colspan="9" style="text-align:center;padding:30px">
          Belum ada data anggota yang sesuai dengan pencarian.
        </td>
      </tr>
    `;
    return;
  }

  const nomorAwal =
    (masterAnggotaState.page - 1) *
    masterAnggotaState.pageSize;

  body.innerHTML = rows.map((row, index) => {
    const aktif = row.status_anggota === "aktif";

    return `
      <tr>
        <td>${nomorAwal + index + 1}</td>
        <td>${escapeHTML(row.nomor_anggota || "-")}</td>
        <td><strong>${escapeHTML(row.nama || "-")}</strong></td>
        <td>${escapeHTML(row.nik || "-")}</td>
        <td>${escapeHTML(row.email || "-")}</td>
        <td>${escapeHTML(row.no_hp || "-")}</td>
        <td>${escapeHTML(row.instansi || "-")}</td>
        <td>
          <span class="status-badge ${aktif ? "open" : "closed"}">
            ${aktif ? "AKTIF" : "NONAKTIF"}
          </span>
        </td>
        <td>
          <div class="action-buttons">
            <button type="button"
              class="btn-small btn-edit"
              data-ma-action="edit"
              data-ma-id="${escapeHTML(row.id)}">
              Edit
            </button>

            <button type="button"
              class="btn-small ${aktif ? "btn-delete" : "btn-edit"}"
              data-ma-action="status"
              data-ma-id="${escapeHTML(row.id)}"
              data-ma-status="${aktif ? "nonaktif" : "aktif"}">
              ${aktif ? "Nonaktifkan" : "Aktifkan"}
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join("");
}

function renderMasterAnggotaPagination() {
  const container = maElement("maPagination");
  container.innerHTML = "";

  const current = masterAnggotaState.page;
  const total = masterAnggotaState.totalPages;

  for (
    let page = Math.max(1, current - 2);
    page <= Math.min(total, current + 2);
    page++
  ) {
    const button = document.createElement("button");

    button.type = "button";
    button.textContent = page;

    if (page === current) {
      button.classList.add("active");
    }

    button.addEventListener("click", () => {
      masterAnggotaState.page = page;
      loadMasterAnggota();
    });

    container.appendChild(button);
  }

  maElement("maPrev").disabled =
    masterAnggotaState.loading || current <= 1;

  maElement("maNext").disabled =
    masterAnggotaState.loading ||
    current >= total ||
    total === 0;
}

async function loadMasterAnggota() {
  if (masterAnggotaState.loading) return;

  masterAnggotaState.loading = true;

  const message = maElement("maTableMessage");
  message.className = "table-message";
  message.textContent = "Memuat data Master Anggota...";

  maElement("maTableBody").innerHTML = "";

  renderMasterAnggotaPagination();

  try {
    const { data, error } = await supabaseClient.rpc(
      "rpc_daftar_master_anggota",
      {
        p_search: maElement("maSearch").value.trim() || null,
        p_status: maElement("maFilterStatus").value || null,
        p_page: masterAnggotaState.page,
        p_page_size: masterAnggotaState.pageSize
      }
    );

    if (error) throw error;

    const result = firstRow(data);

    if (!result || result.success !== true) {
      throw new Error("Respons data Master Anggota tidak valid.");
    }

    const rows = Array.isArray(result.data)
      ? result.data
      : [];

    masterAnggotaState.rows = rows;
    masterAnggotaState.total = Number(result.total || 0);
    masterAnggotaState.page = Number(result.page || 1);
    masterAnggotaState.totalPages =
      Number(result.total_pages || 0);

    maElement("maTotal").textContent =
      masterAnggotaState.total.toLocaleString("id-ID");

    maElement("maPageInfo").textContent =
      `${masterAnggotaState.totalPages ? masterAnggotaState.page : 0} / ${masterAnggotaState.totalPages}`;

    maElement("maShowing").textContent =
      rows.length.toLocaleString("id-ID");

    message.textContent = rows.length
      ? ""
      : "Belum ada data anggota yang sesuai dengan filter.";

    renderMasterAnggota(rows);

  } catch (error) {
    console.error("Gagal memuat Master Anggota:", error);

    message.className = "table-message error";
    message.textContent =
      "Gagal memuat Master Anggota: " + error.message;

    maElement("maTableBody").innerHTML = "";
    maElement("maTotal").textContent = "0";
    maElement("maPageInfo").textContent = "0 / 0";
    maElement("maShowing").textContent = "0";

  } finally {
    masterAnggotaState.loading = false;
    renderMasterAnggotaPagination();
  }
}

// ======================================================
// SIMPAN TAMBAH / EDIT ANGGOTA
// ======================================================

maElement("masterAnggotaForm").addEventListener(
  "submit",
  async event => {
    event.preventDefault();

    const button = maElement("maSaveButton");
    button.disabled = true;
    button.textContent = "Menyimpan...";

    try {
      const id = maElement("masterAnggotaId").value || null;

      const payload = {
        p_id: id,
        p_nomor_anggota:
          maElement("maNomor").value.trim() || null,
        p_nama:
          maElement("maNama").value.trim(),
        p_nik:
          maElement("maNik").value.trim() || null,
        p_email:
          maElement("maEmail").value.trim() || null,
        p_no_hp:
          maElement("maNoHp").value.trim() || null,
        p_asal_pc:
          maElement("maAsalPc").value.trim() || null,
        p_instansi:
          maElement("maInstansi").value.trim() || null,
        p_status_anggota:
          maElement("maStatus").value
      };

      if (!payload.p_nama) {
        throw new Error("Nama anggota wajib diisi.");
      }

      const { data, error } = await supabaseClient.rpc(
        "rpc_simpan_master_anggota",
        payload
      );

      if (error) throw error;

      if (!data || data.success !== true) {
        throw new Error(data?.message || "Gagal menyimpan anggota.");
      }

      resetMasterAnggotaForm();

      alert(data.message || "Data anggota berhasil disimpan.");

      masterAnggotaState.page = 1;
      await loadMasterAnggota();

    } catch (error) {
      console.error("Gagal menyimpan anggota:", error);
      showMaMessage(error.message);

    } finally {
      button.disabled = false;
      button.textContent =
        maElement("masterAnggotaId").value
          ? "Simpan Perubahan"
          : "Simpan Anggota";
    }
  }
);

// ======================================================
// EDIT ANGGOTA
// ======================================================

function editMasterAnggota(id) {
  const row = masterAnggotaState.rows.find(
    item => String(item.id) === String(id)
  );

  if (!row) {
    alert("Data anggota tidak ditemukan pada halaman ini.");
    return;
  }

  maElement("masterAnggotaId").value = row.id || "";
  maElement("maNomor").value = row.nomor_anggota || "";
  maElement("maNama").value = row.nama || "";
  maElement("maNik").value = row.nik || "";
  maElement("maEmail").value = row.email || "";
  maElement("maNoHp").value = row.no_hp || "";
  maElement("maAsalPc").value = row.asal_pc || "";
  maElement("maInstansi").value = row.instansi || "";
  maElement("maStatus").value = row.status_anggota || "aktif";

  maElement("masterAnggotaFormTitle").textContent =
    "Edit Data Anggota";

  maElement("maSaveButton").textContent =
    "Simpan Perubahan";

  showMaMessage("");

  maElement("masterAnggotaFormCard").hidden = false;
  maElement("masterAnggotaFormCard").scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
}

// ======================================================
// UBAH STATUS ANGGOTA
// ======================================================

async function changeMasterAnggotaStatus(id, status) {
  const pertanyaan = status === "nonaktif"
    ? "Nonaktifkan anggota ini?"
    : "Aktifkan kembali anggota ini?";

  if (!confirm(pertanyaan)) return;

  try {
    const { data, error } = await supabaseClient.rpc(
      "rpc_ubah_status_master_anggota",
      {
        p_id: id,
        p_status: status
      }
    );

    if (error) throw error;

    if (!data || data.success !== true) {
      throw new Error(data?.message || "Gagal mengubah status.");
    }

    alert(data.message || "Status anggota berhasil diubah.");
    await loadMasterAnggota();

  } catch (error) {
    console.error("Gagal mengubah status anggota:", error);
    alert("Gagal mengubah status: " + error.message);
  }
}

// ======================================================
// EVENT TOMBOL DAN FILTER
// ======================================================

maElement("maAddButton").addEventListener(
  "click",
  openMasterAnggotaForm
);

maElement("maCancelButton").addEventListener(
  "click",
  resetMasterAnggotaForm
);

maElement("maSearchButton").addEventListener("click", () => {
  masterAnggotaState.page = 1;
  loadMasterAnggota();
});

maElement("maResetButton").addEventListener("click", () => {
  maElement("maSearch").value = "";
  maElement("maFilterStatus").value = "";

  masterAnggotaState.page = 1;
  loadMasterAnggota();
});

maElement("refreshMasterAnggota").addEventListener(
  "click",
  loadMasterAnggota
);

maElement("maPrev").addEventListener("click", () => {
  if (masterAnggotaState.page > 1) {
    masterAnggotaState.page--;
    loadMasterAnggota();
  }
});

maElement("maNext").addEventListener("click", () => {
  if (
    masterAnggotaState.page <
    masterAnggotaState.totalPages
  ) {
    masterAnggotaState.page++;
    loadMasterAnggota();
  }
});

maElement("maTableBody").addEventListener("click", event => {
  const button = event.target.closest("[data-ma-action]");
  if (!button) return;

  const id = button.dataset.maId;
  const action = button.dataset.maAction;

  if (action === "edit") {
    editMasterAnggota(id);
  }

  if (action === "status") {
    changeMasterAnggotaStatus(
      id,
      button.dataset.maStatus
    );
  }
});


/* =====================================================
   VERIFIKASI BENDAHARA
   TAHAP 1: PENGAMBILAN DATA DARI SUPABASE
===================================================== */

const verifikasiState = {
  page: 1,
  pageSize: 10,
  total: 0,
  totalPages: 0,
  loading: false
};

/* Elemen halaman verifikasi */
function vpElement(id) {
  return document.getElementById(id);
}

/* Pemanggilan RPC daftar peserta */
async function vpAmbilData(status = null) {

  const { data, error } = await supabaseClient.rpc(
    "rpc_daftar_peserta_pendaftaran",
    {
      p_event_id: null,

      p_search: null,

      p_tanggal_mulai: null,

      p_tanggal_selesai: null,

      p_status_pembayaran: null,

      p_status_verifikasi: status,

      p_page: 1,

      p_page_size: 1
    }
  );

  if (error) throw error;

  const result = Array.isArray(data) ? data[0] : data;

  return result || {
    data: [],
    total: 0,
    page: 1,
    total_pages: 0
  };
}

/* Memformat tanggal */
function vpFormatTanggal(value) {

  if (!value) return "-";

  const tanggal = new Date(value);

  if (isNaN(tanggal.getTime())) {
    return escapeHTML(value);
  }

  return tanggal.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric"
  });
}

/* Memformat biaya */
function vpFormatBiaya(value) {

  if (value === null || value === undefined || value === "") {
    return "-";
  }

  return "Rp " + Number(value).toLocaleString("id-ID");
}

/* Mengambil nilai nama dari variasi nama kolom */
function vpNilai(row, keys) {

  for (const key of keys) {

    if (
      row[key] !== undefined &&
      row[key] !== null &&
      row[key] !== ""
    ) {
      return row[key];
    }

  }

  return null;
}

/* Label status */
function vpLabelStatus(status) {
  const nilai = String(status || "").toUpperCase();

  if (nilai === "MENUNGGU") {
    return '<span class="status-badge pending">Menunggu Verifikasi</span>';
  }

  if (nilai === "DITERIMA") {
    return '<span class="status-badge open">Diterima</span>';
  }

  if (nilai === "DITOLAK") {
    return '<span class="status-badge closed">Ditolak</span>';
  }

  return escapeHTML(status || "-");
}


/* =====================================================
   DETAIL VERIFIKASI BENDAHARA
===================================================== */

let vpCurrentRows = [];

function renderVerifikasiPendaftaran(rows) {

  const tbody = vpElement("vpTableBody");

  vpCurrentRows = Array.isArray(rows) ? rows : [];

  if (vpCurrentRows.length === 0) {

    tbody.innerHTML = `
      <tr>
        <td colspan="7"
            style="text-align:center;padding:30px">
          Tidak ada pendaftaran yang sesuai.
        </td>
      </tr>
    `;

    return;
  }

  const nomorAwal =
    (verifikasiState.page - 1) *
    verifikasiState.pageSize;

  tbody.innerHTML = vpCurrentRows.map((row, index) => {

    const nama = vpNilai(row, [
      "nama",
      "nama_lengkap",
      "nama_peserta"
    ]);

    const event = vpNilai(row, [
      "judul_event",
      "nama_event",
      "event",
      "kode_event"
    ]);

    const tanggal = vpNilai(row, [
      "tanggal_daftar",
      "created_at"
    ]);

    const biaya = vpNilai(row, [
      "biaya"
    ]);

    const status = vpNilai(row, [
      "status_verifikasi"
    ]);

    return `
      <tr>
        <td>${nomorAwal + index + 1}</td>

        <td>
          <strong>${escapeHTML(nama || "-")}</strong>
        </td>

        <td>${escapeHTML(event || "-")}</td>

        <td>${vpFormatTanggal(tanggal)}</td>

        <td>${vpFormatBiaya(biaya)}</td>

        <td>${vpLabelStatus(status)}</td>

        <td>
  <div class="vp-action-group">

    <button
      type="button"
      class="vp-detail-btn"
      data-vp-detail="${index}">
      Periksa Detail
    </button>

    ${
      ["DITERIMA", "DITOLAK"].includes(
        String(status || "").toUpperCase()
      )
        ? `
          <button
            type="button"
            class="vp-edit-btn"
            data-vp-edit="${index}">
            ✎ Edit
          </button>
        `
        : ""
    }

  </div>
</td>
      </tr>
    `;

  }).join("");
}


/* =====================================================
   DETAIL PESERTA + BUKTI PEMBAYARAN STORAGE
   Menggunakan RPC:
   rpc_detail_peserta_pendaftaran
===================================================== */

/* Membuat URL sementara untuk file private Storage */

async function vpBuatSignedUrl(pathFile) {

  if (!pathFile) return null;

  let filePath = String(pathFile).trim();

  // Mendukung path Storage maupun URL Storage lama.
  if (/^https?:\/\//i.test(filePath)) {

    const url = new URL(filePath);

    const marker = "/storage/v1/object/";
    const posisi = url.pathname.indexOf(marker);

    if (posisi === -1) {
      throw new Error("URL bukti pembayaran bukan URL Storage.");
    }

    let bagian = url.pathname.substring(
      posisi + marker.length
    );

    bagian = bagian.replace(/^(sign|public|authenticated)\//, "");

    const prefix = "bukti-pembayaran/";

    if (!bagian.startsWith(prefix)) {
      throw new Error("File tidak berada di bucket bukti-pembayaran.");
    }

    filePath = decodeURIComponent(
      bagian.substring(prefix.length)
    );
  }

  const { data, error } = await supabaseClient.storage
    .from("bukti-pembayaran")
    .createSignedUrl(filePath, 300);

  if (error) throw error;

  return data.signedUrl;
}


/* Memuat detail lengkap dari RPC */

async function vpAmbilDetailPeserta(idPendaftaran) {

  const { data, error } = await supabaseClient.rpc(
    "rpc_detail_peserta_pendaftaran",
    {
      p_pendaftaran_id: idPendaftaran
    }
  );

  if (error) throw error;

  const result = Array.isArray(data) ? data[0] : data;

  if (!result || result.success !== true || !result.data) {
    throw new Error(
      result?.message || "Detail peserta tidak ditemukan."
    );
  }

  return result.data;
}


/* Format tanggal dan waktu */

function vpFormatTanggalWaktu(value) {

  if (!value) return "-";

  const date = new Date(value);

  if (isNaN(date.getTime())) {
    return escapeHTML(value);
  }

  return date.toLocaleString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}

let vpCurrentDetailId = null;

/* Membuat tampilan detail */

async function vpBukaDetail(index) {

  const row = vpCurrentRows[index];

  if (!row) return;

  const modal = vpElement("vpDetailModal");
  const content = vpElement("vpDetailContent");

  // Tampilkan modal dan indikator pemuatan.
  modal.hidden = false;

  content.innerHTML = `
    <div class="vp-proof-empty">
      Mengambil detail peserta dan memeriksa bukti pembayaran...
    </div>
  `;

  try {

    // ID berasal dari baris RPC daftar peserta.
    const idPendaftaran = vpNilai(row, [
      "id",
      "id_pendaftaran"
    ]);

    if (!idPendaftaran) {
      throw new Error(
        "ID pendaftaran tidak ditemukan pada data peserta."
      );
    }

    // Ambil data lengkap dari RPC detail.
    const detail = await vpAmbilDetailPeserta(
      idPendaftaran
    );

    vpCurrentDetailId = detail.id_pendaftaran;

    // Kolom informasi yang akan ditampilkan.
    const fields = [
      ["nomor_pendaftaran", "Nomor Pendaftaran"],
      ["nama", "Nama Peserta"],
      ["nomor_anggota", "Nomor Anggota / KTA"],
      ["nik", "NIK"],
      ["email", "Email"],
      ["no_hp", "Nomor HP"],
      ["asal_pc", "Asal PC"],
      ["instansi", "Instansi"],
      ["kode_event", "Kode Event"],
      ["nama_event", "Nama Kegiatan"],
      ["tanggal_mulai", "Tanggal Mulai Kegiatan"],
      ["tanggal_selesai", "Tanggal Selesai Kegiatan"],
      ["biaya", "Biaya Pendaftaran"],
      ["status_pembayaran", "Status Pembayaran"],
      ["status_verifikasi", "Status Verifikasi"],
      ["catatan_verifikasi", "Catatan Verifikasi"],
      ["verified_at", "Waktu Verifikasi"],
      ["created_at", "Waktu Pendaftaran"]
    ];

    const detailHTML = fields.map(([key, label]) => {

      const value = detail[key];

      if (
        value === null ||
        value === undefined ||
        value === ""
      ) {
        return "";
      }

      let formatted = value;

      if (key === "biaya") {
        formatted = vpFormatBiaya(value);
      }

      if (
        key === "created_at" ||
        key === "verified_at"
      ) {
        formatted = vpFormatTanggalWaktu(value);
      }

      if (
        key === "tanggal_mulai" ||
        key === "tanggal_selesai"
      ) {
        formatted = vpFormatTanggal(value);
      }

      return `
        <div class="vp-detail-item">
          <span>${escapeHTML(label)}</span>
          <strong>${escapeHTML(String(formatted))}</strong>
        </div>
      `;

    }).join("");


    // ============================================
    // BUKTI PEMBAYARAN
    // ============================================

    const proof = detail.bukti_pembayaran;

    let proofHTML = "";

    if (proof) {

      try {

        const signedUrl = await vpBuatSignedUrl(proof);

        const isImage =
          /\.(jpg|jpeg|png|webp|gif)(\?.*)?$/i.test(
            new URL(signedUrl).pathname
          );

        const isPDF =
          /\.pdf(\?.*)?$/i.test(
            new URL(signedUrl).pathname
          );

        proofHTML = `
          <div class="vp-proof-box">

            <h3>Bukti Pembayaran</h3>

            ${
              isImage
                ? `
                  <img
                    src="${escapeHTML(signedUrl)}"
                    class="vp-proof-image"
                    alt="Bukti pembayaran peserta">
                `
                : `
                  <div class="vp-proof-empty">
                    ${
                      isPDF
                        ? "Dokumen PDF tersedia."
                        : "File bukti pembayaran tersedia."
                    }
                    Silakan buka untuk pemeriksaan.
                  </div>
                `
            }

            <a
              href="${escapeHTML(signedUrl)}"
              target="_blank"
              rel="noopener noreferrer"
              class="vp-proof-link">
              Buka Bukti Pembayaran
            </a>

            <p style="font-size:11px;color:#718096;margin-top:10px">
              Tautan keamanan berlaku selama 5 menit.
            </p>

          </div>
        `;

      } catch (error) {

        console.error("Gagal membuka bukti:", error);

        proofHTML = `
          <div class="vp-proof-box">
            <h3>Bukti Pembayaran</h3>
            <div class="vp-proof-empty">
              File tercatat, tetapi belum dapat dibuka:
              ${escapeHTML(error.message)}
            </div>
          </div>
        `;

      }

    } else {

      proofHTML = `
        <div class="vp-proof-box">
          <h3>Bukti Pembayaran</h3>
          <div class="vp-proof-empty">
            Peserta belum mengunggah bukti pembayaran.
          </div>
        </div>
      `;

    }


    // ============================================
// PANEL KEPUTUSAN BENDAHARA
// ============================================

const statusSaatIni = String(
  detail.status_verifikasi || ""
).toUpperCase();

const biayaEvent = Number(detail.biaya || 0);

const adaBukti = Boolean(
  detail.bukti_pembayaran &&
  String(detail.bukti_pembayaran).trim()
);

let keputusanHTML = "";

if (statusSaatIni === "MENUNGGU") {

  const approveDisabled =
    biayaEvent > 0 && !adaBukti;

  keputusanHTML = `
    <div class="vp-decision-box">

      <div class="vp-decision-heading">
        <h3>Keputusan Bendahara</h3>
        <p>
          Pastikan identitas peserta dan bukti pembayaran
          sudah diperiksa sebelum mengambil keputusan.
        </p>
      </div>

      ${
        approveDisabled
          ? `
            <div class="vp-decision-warning">
              Bukti pembayaran belum tersedia.
              Pendaftaran berbayar belum dapat diterima.
            </div>
          `
          : ""
      }

      <div class="vp-decision-note">
        <label for="vpDecisionNote">
          Catatan Keputusan
        </label>

        <textarea
          id="vpDecisionNote"
          rows="3"
          placeholder="Isi alasan jika pendaftaran ditolak..."
        ></textarea>

        <small>
          Catatan wajib diisi apabila memilih Tolak Pendaftaran.
        </small>
      </div>

      <div class="vp-decision-actions">

        <button
          type="button"
          class="vp-btn-accept"
          data-vp-keputusan="SETUJUI"
          ${approveDisabled ? "disabled" : ""}>
          ✓ Terima Pendaftaran
        </button>

        <button
          type="button"
          class="vp-btn-reject"
          data-vp-keputusan="TOLAK">
          ✕ Tolak Pendaftaran
        </button>

      </div>

    </div>
  `;

} else {

  keputusanHTML = `
    <div class="vp-decision-box vp-decision-finished">
      <h3>Pendaftaran Sudah Diproses</h3>
      <p>
        Status verifikasi:
        <strong>${escapeHTML(statusSaatIni)}</strong>
      </p>
      ${
        detail.catatan_verifikasi
          ? `<p>Catatan: ${escapeHTML(detail.catatan_verifikasi)}</p>`
          : ""
      }
    </div>
  `;
}


// ============================================
// TAMPILKAN DETAIL + BUKTI + KEPUTUSAN
// ============================================

content.innerHTML = `
  <div class="vp-detail-grid">
    ${detailHTML || `
      <div class="vp-detail-item">
        Data detail belum tersedia.
      </div>
    `}
  </div>

  ${proofHTML}

  ${keputusanHTML}
`;

  } catch (error) {

    console.error("Gagal membuka detail peserta:", error);

    content.innerHTML = `
      <div class="vp-proof-empty">
        <strong>Gagal mengambil detail peserta.</strong>
        <p>${escapeHTML(error.message)}</p>
      </div>
    `;

  }

}

/* =====================================================
   PROSES KEPUTUSAN BENDAHARA
===================================================== */

async function vpProsesKeputusan(keputusan) {

  const content = vpElement("vpDetailContent");

  const noteElement = vpElement("vpDecisionNote");

  const catatan = noteElement
    ? noteElement.value.trim()
    : "";

  // Validasi catatan penolakan
  if (keputusan === "TOLAK" && !catatan) {
    alert("Catatan penolakan wajib diisi.");
    noteElement?.focus();
    return;
  }

  const konfirmasi = keputusan === "SETUJUI"
    ? confirm(
        "Apakah Anda yakin menerima pendaftaran peserta ini?"
      )
    : confirm(
        "Apakah Anda yakin menolak pendaftaran peserta ini?"
      );

  if (!konfirmasi) return;

  const buttons = content.querySelectorAll(
    "[data-vp-keputusan]"
  );

  buttons.forEach(button => {
    button.disabled = true;
  });

  const message = keputusan === "SETUJUI"
    ? "Menyimpan keputusan penerimaan..."
    : "Menyimpan keputusan penolakan...";

  const loading = document.createElement("div");
  loading.className = "vp-decision-loading";
  loading.textContent = message;

  content.appendChild(loading);

  try {

    // Panggil RPC yang sudah tersedia di Supabase
    const { data, error } = await supabaseClient.rpc(
      "rpc_verifikasi_bendahara",
      {
        p_id: vpCurrentDetailId,
        p_keputusan: keputusan,
        p_catatan: catatan || null
      }
    );

    if (error) throw error;

    const result = Array.isArray(data)
      ? data[0]
      : data;

    if (!result || result.success !== true) {
      throw new Error(
        result?.message ||
        "Keputusan gagal disimpan."
      );
    }

    alert(result.message || "Keputusan berhasil disimpan.");

    // Tutup modal
    vpTutupDetail();

    // Muat ulang daftar dan ringkasan
    await loadVerifikasiPendaftaran();

  } catch (error) {

    console.error(
      "Gagal menyimpan keputusan bendahara:",
      error
    );

    alert(
      "Gagal menyimpan keputusan:\n" +
      (error.message || "Terjadi kesalahan.")
    );

    // Aktifkan kembali tombol jika terjadi kegagalan
    buttons.forEach(button => {
      button.disabled = false;
    });

    loading.remove();
  }
}
// ============================================
// FORM KOREKSI KEPUTUSAN VERIFIKASI
// ============================================

function vpMulaiKoreksi() {

  const content = vpElement("vpDetailContent");
  const panel = content.querySelector(".vp-decision-box");

  if (!panel) {
    alert("Panel keputusan tidak ditemukan.");
    return;
  }

  const statusSaatIni = String(
    panel.querySelector("strong")?.textContent || ""
  ).toUpperCase();

  if (!["DITERIMA", "DITOLAK"].includes(statusSaatIni)) {
    alert("Koreksi hanya tersedia setelah verifikasi.");
    return;
  }

  panel.innerHTML = `
    <div class="vp-decision-heading">
      <h3>Koreksi Keputusan Verifikasi</h3>
      <p>
        Periksa kembali keputusan sebelumnya sebelum menyimpan koreksi.
      </p>
    </div>

    <div class="vp-decision-note">

      <label for="vpKoreksiKeputusan">
        Keputusan Baru
      </label>

      <select id="vpKoreksiKeputusan">
        <option value="SETUJUI"
          ${statusSaatIni === "DITERIMA" ? "selected" : ""}>
          DITERIMA
        </option>

        <option value="TOLAK"
          ${statusSaatIni === "DITOLAK" ? "selected" : ""}>
          DITOLAK
        </option>
      </select>

      <label for="vpAlasanKoreksi" style="margin-top:15px">
        Alasan Koreksi
      </label>

      <textarea
        id="vpAlasanKoreksi"
        rows="4"
        placeholder="Tuliskan alasan perubahan keputusan..."
      ></textarea>

      <small>
        Alasan koreksi wajib diisi dan akan disimpan dalam riwayat.
      </small>

    </div>

    <div class="vp-decision-actions">

      <button
        type="button"
        class="vp-btn-accept"
        id="vpSimpanKoreksi">
        Simpan Koreksi
      </button>

      <button
        type="button"
        class="vp-btn-reject"
        id="vpBatalKoreksi">
        Batal
      </button>

    </div>
  `;

  vpElement("vpSimpanKoreksi").addEventListener(
    "click",
    vpSimpanKoreksi
  );

  vpElement("vpBatalKoreksi").addEventListener(
    "click",
    () => vpBukaDetail(
      vpCurrentRows.findIndex(row =>
        String(row.id || row.pendaftaran_id || "") ===
        String(vpCurrentDetailId)
      )
    )
  );
}


// ============================================
// SIMPAN KOREKSI KE SUPABASE
// ============================================

async function vpSimpanKoreksi() {

  const keputusan = vpElement(
    "vpKoreksiKeputusan"
  ).value;

  const alasan = vpElement(
    "vpAlasanKoreksi"
  ).value.trim();

  if (!alasan) {
    alert("Alasan koreksi wajib diisi.");
    return;
  }

  if (!confirm(
    "Apakah Anda yakin ingin mengubah keputusan verifikasi ini?"
  )) {
    return;
  }

  const tombol = vpElement("vpSimpanKoreksi");
  tombol.disabled = true;
  tombol.textContent = "Menyimpan...";

  try {

    const { data, error } = await supabaseClient.rpc(
      "rpc_koreksi_verifikasi",
      {
        p_id: vpCurrentDetailId,
        p_keputusan: keputusan,
        p_alasan_koreksi: alasan
      }
    );

    if (error) throw error;

    const result = Array.isArray(data) ? data[0] : data;

    if (!result || result.success !== true) {
      throw new Error(
        result?.message || "Koreksi gagal disimpan."
      );
    }

    alert(result.message || "Koreksi berhasil disimpan.");

    vpTutupDetail();

    await loadVerifikasiPendaftaran();

  } catch (error) {

    console.error("Gagal menyimpan koreksi:", error);

    alert(
      "Gagal menyimpan koreksi:\n" +
      (error.message || "Terjadi kesalahan.")
    );

    tombol.disabled = false;
    tombol.textContent = "Simpan Koreksi";

  }
}

/* Event tombol keputusan di dalam modal */

vpElement("vpDetailContent").addEventListener(
  "click",
  event => {

    const button = event.target.closest(
      "[data-vp-keputusan]"
    );

    if (!button) return;

    const keputusan = button.dataset.vpKeputusan;

    vpProsesKeputusan(keputusan);
  }
);

/* =====================================================
   EVENT MODAL DETAIL
===================================================== */

vpElement("vpTableBody").addEventListener("click", event => {

  const editButton = event.target.closest("[data-vp-edit]");

if (editButton) {
  const index = Number(editButton.dataset.vpEdit);

  vpBukaDetail(index);

  // Form koreksi dibuka setelah detail selesai dimuat.
  setTimeout(() => {
    vpMulaiKoreksi();
  }, 500);

  return;
}
  const button = event.target.closest("[data-vp-detail]");

  if (!button) return;

  const index = Number(button.dataset.vpDetail);

  vpBukaDetail(index);

});

function vpTutupDetail() {
  vpElement("vpDetailModal").hidden = true;
}

vpElement("vpModalClose").addEventListener(
  "click",
  vpTutupDetail
);

vpElement("vpModalCloseBottom").addEventListener(
  "click",
  vpTutupDetail
);

vpElement("vpModalBackdrop").addEventListener(
  "click",
  vpTutupDetail
);

document.addEventListener("keydown", event => {

  if (event.key === "Escape") {
    vpTutupDetail();
  }

});

/* Pagination */
function renderVpPagination() {

  const container = vpElement("vpPagination");

  container.innerHTML = "";

  const current = verifikasiState.page;
  const total = verifikasiState.totalPages;

  for (
    let page = Math.max(1, current - 2);
    page <= Math.min(total, current + 2);
    page++
  ) {

    const button = document.createElement("button");

    button.type = "button";
    button.textContent = page;

    if (page === current) {
      button.classList.add("active");
    }

    button.addEventListener("click", () => {
      verifikasiState.page = page;
      loadVerifikasiPendaftaran();
    });

    container.appendChild(button);
  }

  vpElement("vpPrev").disabled =
    verifikasiState.loading || current <= 1;

  vpElement("vpNext").disabled =
    verifikasiState.loading ||
    current >= total;
}

/* Fungsi utama */
async function loadVerifikasiPendaftaran() {

  if (verifikasiState.loading) return;

  verifikasiState.loading = true;

  const message = vpElement("vpMessage");
  const tbody = vpElement("vpTableBody");

  message.className = "table-message";
  message.textContent = "Mengambil data pendaftaran dari Supabase...";

  tbody.innerHTML = "";

  renderVpPagination();

  try {

    const keyword =
      vpElement("vpSearch").value.trim() || null;

    const status =
      vpElement("vpStatus").value || null;

    /* Ambil daftar sesuai filter dan halaman */
    const { data, error } = await supabaseClient.rpc(
      "rpc_daftar_peserta_pendaftaran",
      {
        p_event_id: null,

        p_search: keyword,

        p_tanggal_mulai: null,

        p_tanggal_selesai: null,

        p_status_pembayaran: null,

        p_status_verifikasi: status,

        p_page: verifikasiState.page,

        p_page_size: verifikasiState.pageSize
      }
    );

    if (error) throw error;

    const result = Array.isArray(data) ? data[0] : data;

    const rows = Array.isArray(result?.data)
      ? result.data
      : [];

    verifikasiState.total =
      Number(result?.total || 0);

    verifikasiState.page =
      Number(result?.page || 1);

    verifikasiState.totalPages =
      Number(result?.total_pages || 0);

    /* Hitung ringkasan seluruh status */
    const [semua, menunggu, disetujui] =
      await Promise.all([

        vpAmbilData(null),

        vpAmbilData("MENUNGGU"),
vpAmbilData("DITERIMA")

      ]);

    vpElement("vpTotal").textContent =
      Number(semua.total || 0).toLocaleString("id-ID");

    vpElement("vpMenunggu").textContent =
      Number(menunggu.total || 0).toLocaleString("id-ID");

    vpElement("vpDisetujui").textContent =
      Number(disetujui.total || 0).toLocaleString("id-ID");

    /* Tampilkan tabel */
    renderVerifikasiPendaftaran(rows);

    message.textContent = rows.length
      ? ""
      : "Belum ada pendaftaran untuk filter tersebut.";

    vpElement("vpPrev").disabled =
      verifikasiState.page <= 1;

    vpElement("vpNext").disabled =
      verifikasiState.page >= verifikasiState.totalPages;

  } catch (error) {

    console.error(
      "Gagal memuat verifikasi bendahara:",
      error
    );

    message.className = "table-message error";

    message.textContent =
      "Gagal mengambil data: " + error.message;

    tbody.innerHTML = `
      <tr>
        <td colspan="7"
            style="text-align:center;padding:30px">
          Data belum dapat dimuat.
        </td>
      </tr>
    `;

  } finally {

    verifikasiState.loading = false;

    renderVpPagination();

  }
}

/* =====================================================
   TOMBOL FILTER DAN NAVIGASI
===================================================== */

vpElement("vpSearchButton").addEventListener("click", () => {

  verifikasiState.page = 1;

  loadVerifikasiPendaftaran();

});

vpElement("vpResetButton").addEventListener("click", () => {

  vpElement("vpSearch").value = "";
  vpElement("vpStatus").value = "";

  verifikasiState.page = 1;

  loadVerifikasiPendaftaran();

});

vpElement("vpRefresh").addEventListener("click", () => {

  verifikasiState.page = 1;

  loadVerifikasiPendaftaran();

});

vpElement("vpPrev").addEventListener("click", () => {

  if (verifikasiState.page > 1) {

    verifikasiState.page--;

    loadVerifikasiPendaftaran();

  }

});

vpElement("vpNext").addEventListener("click", () => {

  if (
    verifikasiState.page <
    verifikasiState.totalPages
  ) {

    verifikasiState.page++;

    loadVerifikasiPendaftaran();

  }

});

/* =====================================================
   MODUL ABSENSI PC IAI GROBOGAN
   RPC:
   - rpc_simpan_absensi_admin
   - rpc_daftar_absensi_admin
   - rpc_verifikasi_absensi
   - rpc_daftar_verifikasi_absensi
===================================================== */

const absensiState = {
  events: [],
  participants: [],
  loading: false
};

const absensiListState = {
  page: 1,
  pageSize: 10,
  total: 0,
  totalPages: 0,
  loading: false
};

const verifikasiAbsensiState = {
  page: 1,
  pageSize: 10,
  total: 0,
  totalPages: 0,
  loading: false,
  rows: [],
  selected: null
};

function abElement(id) {
  return document.getElementById(id);
}

function abFormatTanggal(value) {
  if (!value) return "-";
  const d = new Date(value + "T00:00:00");
  if (isNaN(d.getTime())) return escapeHTML(value);

  return d.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric"
  });
}

function abStatusKehadiran(value) {
  const status = String(value || "").toUpperCase();

  const map = {
    HADIR: ["Hadir", "open"],
    IZIN: ["Izin", "pending"],
    SAKIT: ["Sakit", "pending"],
    TIDAK_HADIR: ["Tidak Hadir", "closed"]
  };

  const item = map[status];

  return item
    ? `<span class="status-badge ${item[1]}">${item[0]}</span>`
    : escapeHTML(value || "-");
}

function abStatusVerifikasi(value) {
  const status = String(value || "").toUpperCase();

  const map = {
    MENUNGGU: ["Menunggu", "pending"],
    DITERIMA: ["Diterima", "open"],
    DITOLAK: ["Ditolak", "closed"]
  };

  const item = map[status];

  return item
    ? `<span class="status-badge ${item[1]}">${item[0]}</span>`
    : escapeHTML(value || "-");
}

function abSetMessage(id, message, error = false) {
  const el = abElement(id);
  if (!el) return;

  el.textContent = message;
  el.className = error
    ? "table-message error"
    : "table-message";
}

function abGetResult(data) {
  return Array.isArray(data) ? data[0] : data;
}


/* =====================================================
   CRUD EVENT ABSENSI - KHUSUS ADMIN
===================================================== */

const absensiEventAdminState = {
  events: [],
  registrationEvents: [],
  loading: false
};


// Membuat kode event otomatis
function generateAbsensiEventCode() {
  const now = new Date();
  const pad = n => String(n).padStart(2, "0");

  return "ABS-" +
    now.getFullYear() +
    pad(now.getMonth() + 1) +
    pad(now.getDate()) + "-" +
    pad(now.getHours()) +
    pad(now.getMinutes()) +
    pad(now.getSeconds()) +
    String(Math.floor(Math.random() * 900) + 100);
}


// Menampilkan pesan form
function showAbsensiEventMessage(message, success = false) {
  const el = abElement("aeMessage");
  if (!el) return;

  el.textContent = message;
  el.className = success
    ? "message success"
    : "message error";
}


// Format tanggal
function aeFormatDate(value) {
  if (!value) return "-";

  const date = new Date(value + "T00:00:00");

  if (isNaN(date.getTime())) return "-";

  return date.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric"
  });
}


// Format batas waktu
function aeFormatDateTime(value) {
  if (!value) return "-";

  const date = new Date(value);

  if (isNaN(date.getTime())) return "-";

  return date.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}


// Reset form
function resetAbsensiEventForm() {
  const form = abElement("aeForm");
  if (!form) return;

  form.reset();

  abElement("aeRowId").value = "";
  abElement("aeCode").value = "";

  abElement("aeStatus").value = "DITUTUP";

  abElement("aeFormTitle").textContent =
    "Buat Event Absensi Baru";

  abElement("aeSaveButton").textContent =
    "Simpan Event";

  showAbsensiEventMessage("");
}


// Memuat event pendaftaran sebagai sumber peserta
async function loadAbsensiRegistrationEvents() {
  const select = abElement("aeRegistrationEvent");

  select.innerHTML =
    `<option value="">Memuat event pendaftaran...</option>`;

  const { data, error } = await supabaseClient.rpc(
    "rpc_daftar_event_pendaftaran"
  );

  if (error) throw error;

  absensiEventAdminState.registrationEvents = data || [];

  if (!data || data.length === 0) {
    select.innerHTML =
      `<option value="">Belum ada event pendaftaran</option>`;
    return;
  }

  select.innerHTML =
    `<option value="">Pilih event pendaftaran sumber peserta</option>` +
    data.map(ev => `
      <option value="${escapeHTML(ev.id)}">
        ${escapeHTML(ev.kode_event || "-")}
        - ${escapeHTML(ev.judul || "-")}
        (${escapeHTML(ev.status_pendaftaran || "STATUS TIDAK DIKETAHUI")})
      </option>
    `).join("");
}


// Memuat daftar event absensi
async function loadAbsensiManagementEvents() {
  const tbody = abElement("aeTableBody");
  const message = abElement("aeTableMessage");

  if (!tbody) return;

  tbody.innerHTML =
    `<tr><td colspan="7">Memuat event absensi...</td></tr>`;

  try {
    const { data, error } = await supabaseClient
      .from("absensi_events")
      .select(`
        id,
        kode_event,
        judul,
        pendaftaran_event_id,
        tanggal_mulai,
        tanggal_selesai,
        batas_absensi,
        status_absensi,
        deskripsi
      `)
      .order("tanggal_mulai", { ascending: false });

    if (error) throw error;

    absensiEventAdminState.events = data || [];

    const events = absensiEventAdminState.events;

    // Ringkasan
    abElement("aeTotal").textContent =
      events.length.toLocaleString("id-ID");

    abElement("aeOpen").textContent =
      events.filter(x => x.status_absensi === "DIBUKA").length;

    abElement("aeClosed").textContent =
      events.filter(x => x.status_absensi === "DITUTUP").length;

    if (!events.length) {
      tbody.innerHTML = `
        <tr>
          <td colspan="7" style="text-align:center;padding:30px">
            Belum ada event absensi.
            Silakan buat event baru.
          </td>
        </tr>
      `;

      message.textContent = "Belum ada event absensi.";
      return;
    }

    tbody.innerHTML = events.map((ev, index) => {
      const status = ev.status_absensi || "DITUTUP";

      const statusClass = status === "DIBUKA"
        ? "open"
        : "closed";

      const periode =
        `${aeFormatDate(ev.tanggal_mulai)}<br>` +
        `s.d. ${aeFormatDate(ev.tanggal_selesai)}`;

      return `
        <tr>
          <td>${index + 1}</td>

          <td>${escapeHTML(ev.kode_event || "-")}</td>

          <td>
            <strong>${escapeHTML(ev.judul || "-")}</strong>
          </td>

          <td>${periode}</td>

          <td>${escapeHTML(aeFormatDateTime(ev.batas_absensi))}</td>

          <td>
            <span class="status-badge ${statusClass}">
              ${escapeHTML(status)}
            </span>
          </td>

          <td>
            <div class="action-buttons">

              <button
                type="button"
                class="btn-small btn-edit"
                onclick="editAbsensiEvent('${ev.id}')"
              >
                Edit
              </button>

              <button
                type="button"
                class="btn-small btn-delete"
                onclick="deleteAbsensiEvent('${ev.id}')"
              >
                Hapus
              </button>

            </div>
          </td>
        </tr>
      `;
    }).join("");

    message.textContent =
      `Menampilkan ${events.length} event absensi.`;

  } catch (error) {
    console.error("Gagal memuat event absensi:", error);

    tbody.innerHTML = `
      <tr>
        <td colspan="7">
          Gagal memuat data: ${escapeHTML(error.message)}
        </td>
      </tr>
    `;

    message.textContent =
      "Gagal memuat event absensi: " + error.message;
  }
}

// Simpan event absensi dan otomatis sinkronkan peserta diterima
async function saveAbsensiEvent(event) {
  event.preventDefault();

  const button = abElement("aeSaveButton");
  const isEdit = Boolean(abElement("aeRowId").value);

  button.disabled = true;
  button.textContent = "Menyimpan...";

  try {
    const id = abElement("aeRowId").value || null;

    const kode =
      abElement("aeCode").value.trim() ||
      generateAbsensiEventCode();

    const judul = abElement("aeTitle").value.trim();
    const pendaftaranEventId =
      abElement("aeRegistrationEvent").value;

    const tanggalMulai = abElement("aeStart").value;
    const tanggalSelesai = abElement("aeEnd").value;
    const batasInput = abElement("aeDeadline").value;
    const status = abElement("aeStatus").value;
    const deskripsi =
      abElement("aeDescription").value.trim() || null;

    if (
      !judul ||
      !pendaftaranEventId ||
      !tanggalMulai ||
      !tanggalSelesai
    ) {
      throw new Error(
        "Nama event, sumber peserta, tanggal mulai, dan tanggal selesai wajib diisi."
      );
    }

    if (tanggalSelesai < tanggalMulai) {
      throw new Error(
        "Tanggal selesai tidak boleh sebelum tanggal mulai."
      );
    }

    const batasAbsensi = batasInput
      ? new Date(batasInput).toISOString()
      : null;

    const payload = {
      kode_event: kode,
      judul,
      pendaftaran_event_id: pendaftaranEventId,
      tanggal_mulai: tanggalMulai,
      tanggal_selesai: tanggalSelesai,
      batas_absensi: batasAbsensi,
      status_absensi: status,
      deskripsi,
      updated_at: new Date().toISOString()
    };

    // LANGKAH 1: Simpan event dan ambil ID event absensi
    let savedEvent;

    if (id) {
      const { data, error } = await supabaseClient
        .from("absensi_events")
        .update(payload)
        .eq("id", id)
        .select("id")
        .single();

      if (error) throw error;
      savedEvent = data;

    } else {
      const { data, error } = await supabaseClient
        .from("absensi_events")
        .insert(payload)
        .select("id")
        .single();

      if (error) throw error;
      savedEvent = data;
    }

    if (!savedEvent?.id) {
      throw new Error(
        "Event tersimpan tetapi ID event tidak berhasil diperoleh."
      );
    }

    // LANGKAH 2: Otomatis sinkronkan peserta dari event pendaftaran
    button.textContent = "Menyinkronkan Peserta...";

    const { data: syncData, error: syncError } =
      await supabaseClient.rpc(
        "rpc_sinkron_peserta_absensi",
        {
          p_absensi_event_id: savedEvent.id
        }
      );

    if (syncError) throw syncError;

    const syncResult = Array.isArray(syncData)
      ? syncData[0]
      : syncData;

    if (syncResult?.success === false) {
      throw new Error(
        syncResult.message || "Sinkronisasi peserta gagal."
      );
    }

    // LANGKAH 3: Perbarui tampilan event
    resetAbsensiEventForm();

    await loadAbsensiManagementEvents();

    // LANGKAH 4: Perbarui daftar peserta absensi
    await loadDaftarAbsensi();

    showAbsensiEventMessage(
      isEdit
        ? "Event berhasil diperbarui dan sinkronisasi peserta dijalankan."
        : "Event berhasil dibuat dan peserta dari pendaftaran berhasil disinkronkan.",
      true
    );

    console.log("Hasil sinkronisasi peserta:", syncData);

  } catch (error) {
    console.error("Simpan dan sinkronisasi event:", error);

    showAbsensiEventMessage(
      error.message ||
      "Gagal menyimpan event atau menyinkronkan peserta."
    );

  } finally {
    button.disabled = false;

    button.textContent =
      abElement("aeRowId").value
        ? "Perbarui Event"
        : "Simpan Event";
  }
}


// Edit event
function editAbsensiEvent(id) {
  const ev = absensiEventAdminState.events.find(
    item => item.id === id
  );

  if (!ev) {
    alert("Event absensi tidak ditemukan.");
    return;
  }

  abElement("aeRowId").value = ev.id;
  abElement("aeCode").value = ev.kode_event || "";
  abElement("aeTitle").value = ev.judul || "";

  abElement("aeRegistrationEvent").value =
    ev.pendaftaran_event_id || "";

  abElement("aeStart").value =
    ev.tanggal_mulai || "";

  abElement("aeEnd").value =
    ev.tanggal_selesai || "";

  if (ev.batas_absensi) {
    const date = new Date(ev.batas_absensi);

    const localValue =
      new Date(date.getTime() - date.getTimezoneOffset() * 60000)
        .toISOString()
        .slice(0, 16);

    abElement("aeDeadline").value = localValue;
  } else {
    abElement("aeDeadline").value = "";
  }

  abElement("aeStatus").value =
    ev.status_absensi || "DITUTUP";

  abElement("aeDescription").value =
    ev.deskripsi || "";

  abElement("aeFormTitle").textContent =
    "Edit Event Absensi";

  abElement("aeSaveButton").textContent =
    "Perbarui Event";

  showAbsensiEventMessage("");

  abElement("aeForm").scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
}


// Hapus event
async function deleteAbsensiEvent(id) {
  const ev = absensiEventAdminState.events.find(
    item => item.id === id
  );

  if (!ev) {
    alert("Event absensi tidak ditemukan.");
    return;
  }

  const confirmed = confirm(
    `Hapus event "${ev.judul}"?\n\nTindakan ini tidak dapat dibatalkan.`
  );

  if (!confirmed) return;

  try {
    const { error } = await supabaseClient
      .from("absensi_events")
      .delete()
      .eq("id", id);

    if (error) throw error;

    alert("Event absensi berhasil dihapus.");

    if (abElement("aeRowId").value === id) {
      resetAbsensiEventForm();
    }

    await loadAbsensiManagementEvents();

  } catch (error) {
    console.error("Hapus event absensi:", error);

    alert(
      "Gagal menghapus event absensi: " + error.message
    );
  }
}


async function loadAbsensiPage() {
  try {
    // Memuat event pendaftaran sebagai sumber peserta.
    await loadAbsensiRegistrationEvents();

    // Memuat daftar event absensi yang dikelola admin.
    await loadAbsensiManagementEvents();

  } catch (error) {
    console.error("Inisialisasi pengelolaan absensi:", error);

    showAbsensiEventMessage(
      error.message || "Gagal memuat halaman pengelolaan absensi."
    );
  }
}

// Memuat event absensi melalui RPC sesuai hak akses akun.
async function loadAbsensiEvents() {
  const { data, error } = await supabaseClient.rpc(
    "rpc_daftar_event_absensi"
  );

  if (error) throw error;

  absensiState.events = data || [];

  const targets = [
  {
    id: "paEvent",
    placeholder: "Semua Event",
    all: true
  },
  {
    id: "vaEvent",
    placeholder: "Semua Event",
    all: true
  }
];
  
  targets.forEach(target => {
    const select = abElement(target.id);
    if (!select) return;

    const oldValue = select.value;

    select.innerHTML =
      `<option value="">${target.placeholder}</option>` +
      absensiState.events.map(ev => `
        <option value="${escapeHTML(ev.id)}">
          ${escapeHTML(ev.kode_event || "-")}
          - ${escapeHTML(ev.judul || "-")}
          (${escapeHTML(ev.status_absensi || "-")})
        </option>
      `).join("");

    if (
      oldValue &&
      absensiState.events.some(ev => ev.id === oldValue)
    ) {
      select.value = oldValue;
    }
  });
}

/* =====================================================
   4. DAFTAR ABSENSI
===================================================== */

async function loadDaftarAbsensi() {
  if (absensiListState.loading) return;

  absensiListState.loading = true;

  const body = abElement("paTableBody");
  const message = abElement("paMessage");

  body.innerHTML = "";
  message.textContent = "Memuat data absensi...";

  try {
    const { data, error } = await supabaseClient.rpc(
      "rpc_daftar_absensi_admin",
      {
        p_event_id: abElement("paEvent").value || null,
        p_tanggal: abElement("paTanggal").value || null,
        p_search: abElement("paSearch").value.trim() || null,
        p_page: absensiListState.page,
        p_page_size: absensiListState.pageSize
      }
    );

    if (error) throw error;

    const result = abGetResult(data);
    const rows = Array.isArray(result?.data) ? result.data : [];

    absensiListState.total = Number(result?.total || 0);
    absensiListState.page = Number(result?.page || 1);
    absensiListState.totalPages = Number(result?.total_pages || 0);
    
// Perbarui kartu ringkasan daftar absensi
abElement("paTotal").textContent =
  absensiListState.total.toLocaleString("id-ID");

abElement("paPageSummary").textContent =
  `${absensiListState.totalPages ? absensiListState.page : 0} / ${absensiListState.totalPages}`;

abElement("paShowing").textContent =
  rows.length.toLocaleString("id-ID");


    
body.innerHTML = rows.map((row, index) => `
  <tr>
    <td>${(absensiListState.page - 1) * absensiListState.pageSize + index + 1}</td>
    <td>${escapeHTML(row.nomor_pendaftaran || "-")}</td>
    <td><strong>${escapeHTML(row.nama || "-")}</strong></td>
    <td>${escapeHTML(row.nik || "-")}</td>
    <td>${escapeHTML(row.email || "-")}</td>
    <td>${escapeHTML(row.nama_event || "-")}</td>
    <td>${abFormatTanggal(row.tanggal_absensi)}</td>
    <td>${escapeHTML(row.jam_masuk || "-")}</td>
    <td>${abStatusKehadiran(row.status_kehadiran)}</td>
    <td>${abStatusVerifikasi(row.status_verifikasi)}</td>
  </tr>
`).join("");

    message.textContent = rows.length
      ? `Menampilkan ${rows.length} dari ${absensiListState.total} catatan absensi.`
      : "Belum ada catatan absensi.";

    abElement("paPageInfo").textContent =
      `Halaman ${absensiListState.totalPages ? absensiListState.page : 0} dari ${absensiListState.totalPages}`;

    renderAbsensiPagination();

  } catch (error) {
    console.error("Daftar absensi:", error);
    message.textContent = "Gagal memuat data: " + error.message;
    message.className = "table-message error";

  } finally {
    absensiListState.loading = false;
    renderAbsensiPagination();
  }
}


/* =====================================================
   5. PAGINATION DAFTAR ABSENSI
===================================================== */

function renderAbsensiPagination() {
  const container = abElement("paPagination");
  if (!container) return;

  container.innerHTML = "";

  const total = absensiListState.totalPages;
  const current = absensiListState.page;

  const pages = [];

  if (total <= 5) {
    for (let i = 1; i <= total; i++) pages.push(i);
  } else {
    let start = Math.max(1, current - 2);
    let end = Math.min(total, start + 4);

    if (end - start < 4) start = Math.max(1, end - 4);

    for (let i = start; i <= end; i++) pages.push(i);
  }

  pages.forEach(page => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = page === current ? "active" : "";
    button.textContent = page;

    button.addEventListener("click", () => {
      absensiListState.page = page;
      loadDaftarAbsensi();
    });

    container.appendChild(button);
  });

  abElement("paPrev").disabled =
    absensiListState.loading || current <= 1;

  abElement("paNext").disabled =
    absensiListState.loading || current >= total;
}


/* =====================================================
   6. RINGKASAN ABSENSI
===================================================== */

async function loadAbsensiSummary() {
  try {
    const { data, error } = await supabaseClient.rpc(
      "rpc_daftar_absensi_admin",
      {
        p_event_id: null,
        p_tanggal: null,
        p_search: null,
        p_page: 1,
        p_page_size: 100
      }
    );

    if (error) throw error;

    const result = abGetResult(data);
    const rows = Array.isArray(result?.data) ? result.data : [];

    abElement("abTotal").textContent =
      Number(result?.total || 0).toLocaleString("id-ID");

    abElement("abMenunggu").textContent =
      rows.filter(x => x.status_verifikasi === "MENUNGGU").length;

    abElement("abDiterima").textContent =
      rows.filter(x => x.status_verifikasi === "DITERIMA").length;

  } catch (error) {
    console.warn("Ringkasan absensi belum tersedia:", error.message);
  }
}


/* =====================================================
   7. DAFTAR VERIFIKASI ABSENSI
===================================================== */

async function loadVerifikasiAbsensi() {
  if (verifikasiAbsensiState.loading) return;

  verifikasiAbsensiState.loading = true;

  const body = abElement("vaTableBody");
  const message = abElement("vaMessage");

  body.innerHTML = "";
  message.textContent = "Memuat data verifikasi absensi...";

  try {
    const { data, error } = await supabaseClient.rpc(
      "rpc_daftar_verifikasi_absensi",
      {
        p_event_id: abElement("vaEvent").value || null,
        p_status_verifikasi: abElement("vaStatus").value || null,
        p_search: abElement("vaSearch").value.trim() || null,
        p_page: verifikasiAbsensiState.page,
        p_page_size: verifikasiAbsensiState.pageSize
      }
    );

    if (error) throw error;

    const result = abGetResult(data);
    const rows = Array.isArray(result?.data) ? result.data : [];

    verifikasiAbsensiState.rows = rows;
    verifikasiAbsensiState.total = Number(result?.total || 0);
    verifikasiAbsensiState.page = Number(result?.page || 1);
    verifikasiAbsensiState.totalPages =
      Number(result?.total_pages || 0);

    
body.innerHTML = rows.map((row, index) => `
  <tr>
    <td>${(verifikasiAbsensiState.page - 1) * verifikasiAbsensiState.pageSize + index + 1}</td>
    <td><strong>${escapeHTML(row.nama || "-")}</strong></td>
    <td>${escapeHTML(row.nik || "-")}</td>
    <td>${escapeHTML(row.email || "-")}</td>
    <td>${escapeHTML(row.nama_event || "-")}</td>
    <td>${abFormatTanggal(row.tanggal_absensi)}</td>
    <td>${abStatusKehadiran(row.status_kehadiran)}</td>
    <td>${abStatusVerifikasi(row.status_verifikasi)}</td>
    <td>
      <button type="button"
        class="btn-outline"
        data-va-detail="${escapeHTML(row.id)}">
        Periksa Detail
      </button>
    </td>
  </tr>
`).join("");

    message.textContent = rows.length
      ? `Menampilkan ${rows.length} dari ${verifikasiAbsensiState.total} catatan.`
      : "Belum ada catatan absensi untuk diverifikasi.";

    abElement("vaPageInfo").textContent =
      `Halaman ${verifikasiAbsensiState.totalPages ? verifikasiAbsensiState.page : 0} dari ${verifikasiAbsensiState.totalPages}`;

    abElement("vaTotal").textContent =
      Number(result?.total || 0).toLocaleString("id-ID");

    
// Ringkasan status pada halaman yang sedang ditampilkan
abElement("vaMenunggu").textContent =
  rows.filter(x => x.status_verifikasi === "MENUNGGU")
      .length.toLocaleString("id-ID");

abElement("vaDiterima").textContent =
  rows.filter(x => x.status_verifikasi === "DITERIMA")
      .length.toLocaleString("id-ID");

    renderVerifikasiAbsensiPagination();

  } catch (error) {
    console.error("Verifikasi absensi:", error);
    message.textContent = "Gagal memuat data: " + error.message;
    message.className = "table-message error";

  } finally {
    verifikasiAbsensiState.loading = false;
    renderVerifikasiAbsensiPagination();
  }
}


/* =====================================================
   8. PAGINATION VERIFIKASI ABSENSI
===================================================== */

function renderVerifikasiAbsensiPagination() {
  const container = abElement("vaPagination");
  if (!container) return;

  container.innerHTML = "";

  const total = verifikasiAbsensiState.totalPages;
  const current = verifikasiAbsensiState.page;

  const start = Math.max(1, Math.min(current - 2, total - 4));

  for (let page = start; page <= Math.min(total, start + 4); page++) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = page;
    button.className = page === current ? "active" : "";

    button.addEventListener("click", () => {
      verifikasiAbsensiState.page = page;
      loadVerifikasiAbsensi();
    });

    container.appendChild(button);
  }

  abElement("vaPrev").disabled =
    verifikasiAbsensiState.loading || current <= 1;

  abElement("vaNext").disabled =
    verifikasiAbsensiState.loading || current >= total;
}


/* =====================================================
   9. MODAL DETAIL VERIFIKASI
===================================================== */


function openVerifikasiAbsensiDetail(id) {
  const row = verifikasiAbsensiState.rows.find(
    item => String(item.id) === String(id)
  );

  if (!row) {
    alert("Data absensi tidak ditemukan.");
    return;
  }

  verifikasiAbsensiState.selected = row;

  const canDecide = row.status_verifikasi === "MENUNGGU";
  const sudahDiproses = ["DITERIMA", "DITOLAK"].includes(
    row.status_verifikasi
  );

  abElement("vaDetail").innerHTML = `
    <div class="vp-detail-grid">
      <div class="vp-detail-item">
        <span>Nomor Pendaftaran</span>
        <strong>${escapeHTML(row.nomor_pendaftaran || "-")}</strong>
      </div>
      <div class="vp-detail-item">
        <span>Nama Peserta</span>
        <strong>${escapeHTML(row.nama || "-")}</strong>
      </div>
      <div class="vp-detail-item">
        <span>Nomor Anggota</span>
        <strong>${escapeHTML(row.nomor_anggota || "-")}</strong>
      </div>
      <div class="vp-detail-item">
        <span>NIK</span>
        <strong>${escapeHTML(row.nik || "-")}</strong>
      </div>
      <div class="vp-detail-item">
        <span>Instansi</span>
        <strong>${escapeHTML(row.instansi || "-")}</strong>
      </div>
      <div class="vp-detail-item">
        <span>Event</span>
        <strong>${escapeHTML(row.nama_event || "-")}</strong>
      </div>
      <div class="vp-detail-item">
        <span>Tanggal Absensi</span>
        <strong>${abFormatTanggal(row.tanggal_absensi)}</strong>
      </div>
      <div class="vp-detail-item">
        <span>Jam Masuk</span>
        <strong>${escapeHTML(row.jam_masuk || "-")}</strong>
      </div>
      <div class="vp-detail-item">
        <span>Status Kehadiran</span>
        <strong>${abStatusKehadiran(row.status_kehadiran)}</strong>
      </div>
      <div class="vp-detail-item">
        <span>Status Verifikasi</span>
        <strong>${abStatusVerifikasi(row.status_verifikasi)}</strong>
      </div>
      <div class="vp-detail-item">
        <span>Keterangan</span>
        <strong>${escapeHTML(row.keterangan || "-")}</strong>
      </div>
      <div class="vp-detail-item">
        <span>Catatan Verifikasi</span>
        <strong>${escapeHTML(row.catatan_verifikasi || "-")}</strong>
      </div>
    </div>

    ${
      canDecide
      ? `
        <div class="vp-decision-box">
          <h3>Keputusan Verifikator</h3>
          <label for="vaNote">Catatan Verifikasi</label>
          <textarea id="vaNote" rows="3"
            placeholder="Wajib diisi apabila absensi ditolak"></textarea>
          <div class="vp-decision-actions">
            <button type="button" class="vp-btn-accept" id="vaApprove">
              ✓ Terima Absensi
            </button>
            <button type="button" class="vp-btn-reject" id="vaReject">
              ✕ Tolak Absensi
            </button>
          </div>
        </div>
      `
      : `
        <div class="vp-decision-box vp-decision-finished">
          <strong>Catatan ini sudah diproses.</strong>
          <p>${escapeHTML(row.catatan_verifikasi || "Tidak ada catatan tambahan.")}</p>

          ${
            sudahDiproses
            ? `
              <button type="button" class="btn-primary" id="vaEditDecision">
                ✎ Edit Keputusan
              </button>

              <div id="vaEditDecisionForm" hidden>
                <h3>Edit Keputusan Verifikasi</h3>

                <label for="vaEditStatus">Status Verifikasi</label>
                <select id="vaEditStatus">
                  <option value="DITERIMA">Diterima</option>
                  <option value="DITOLAK">Ditolak</option>
                </select>

                <label for="vaEditNote">Catatan Verifikasi</label>
                <textarea id="vaEditNote" rows="3"
                  placeholder="Wajib diisi apabila status ditolak"></textarea>

                <div class="vp-decision-actions">
                  <button type="button" class="vp-btn-accept" id="vaSaveEdit">
                    Simpan Perubahan
                  </button>
                  <button type="button" class="btn-outline" id="vaCancelEdit">
                    Batal
                  </button>
                </div>
              </div>
            `
            : ""
          }
        </div>
      `
    }
  `;

  // Tombol edit hanya tersedia untuk status DITERIMA atau DITOLAK
  const editButton = abElement("vaEditDecision");

  if (editButton) {
    editButton.addEventListener("click", () => {
      const form = abElement("vaEditDecisionForm");

      form.hidden = false;
      editButton.hidden = true;

      abElement("vaEditStatus").value = row.status_verifikasi;
      abElement("vaEditNote").value = row.catatan_verifikasi || "";
    });
  }

  const cancelButton = abElement("vaCancelEdit");

  if (cancelButton) {
    cancelButton.addEventListener("click", () => {
      abElement("vaEditDecisionForm").hidden = true;
      abElement("vaEditDecision").hidden = false;
    });
  }

  const saveButton = abElement("vaSaveEdit");

  if (saveButton) {
    saveButton.addEventListener("click", simpanKoreksiVerifikasiAbsensi);
  }

  abElement("vaModal").hidden = false;
}


// =====================================================
// SIMPAN KOREKSI KEPUTUSAN VERIFIKASI
// =====================================================

async function simpanKoreksiVerifikasiAbsensi() {
  const row = verifikasiAbsensiState.selected;
  if (!row) return;

  const status = abElement("vaEditStatus").value;
  const catatan = abElement("vaEditNote").value.trim();

  if (status === "DITOLAK" && !catatan) {
    alert("Catatan wajib diisi apabila absensi ditolak.");
    abElement("vaEditNote").focus();
    return;
  }

  const konfirmasi = confirm(
    `Ubah keputusan verifikasi menjadi ${status === "DITERIMA" ? "DITERIMA" : "DITOLAK"}?`
  );

  if (!konfirmasi) return;

  const button = abElement("vaSaveEdit");
  button.disabled = true;
  button.textContent = "Menyimpan...";

  try {
    const { data, error } = await supabaseClient.rpc(
      "rpc_koreksi_verifikasi_absensi",
      {
        p_id: row.id,
        p_status_verifikasi: status,
        p_catatan: catatan || null
      }
    );

    if (error) throw error;

    const result = abGetResult(data);

    if (!result?.success) {
      throw new Error(
        result?.message || "Koreksi keputusan gagal disimpan."
      );
    }

    alert(result.message || "Koreksi berhasil disimpan.");

    closeVerifikasiAbsensiDetail();
    await loadVerifikasiAbsensi();

  } catch (error) {
    console.error("Koreksi verifikasi absensi:", error);
    alert("Gagal menyimpan koreksi: " + error.message);

    button.disabled = false;
    button.textContent = "Simpan Perubahan";
  }
}

function closeVerifikasiAbsensiDetail() {
  abElement("vaModal").hidden = true;
  verifikasiAbsensiState.selected = null;
}


/* =====================================================
   10. SIMPAN KEPUTUSAN VERIFIKASI
===================================================== */

async function prosesKeputusanAbsensi(keputusan) {
  const row = verifikasiAbsensiState.selected;
  if (!row) return;

  const note = abElement("vaNote");
  const catatan = note ? note.value.trim() : "";

  if (keputusan === "TOLAK" && !catatan) {
    alert("Catatan penolakan wajib diisi.");
    note?.focus();
    return;
  }

  const konfirmasi = keputusan === "SETUJUI"
    ? confirm("Terima catatan absensi ini?")
    : confirm("Tolak catatan absensi ini?");

  if (!konfirmasi) return;

  const buttons = [
    abElement("vaApprove"),
    abElement("vaReject")
  ].filter(Boolean);

  buttons.forEach(button => button.disabled = true);

  try {
    const { data, error } = await supabaseClient.rpc(
      "rpc_verifikasi_absensi",
      {
        p_id: row.id,
        p_keputusan: keputusan,
        p_catatan: catatan || null
      }
    );

    if (error) throw error;

    const result = abGetResult(data);

    if (!result?.success) {
      throw new Error(result?.message || "Keputusan gagal disimpan.");
    }

    alert(result.message || "Verifikasi berhasil disimpan.");

    closeVerifikasiAbsensiDetail();
    await loadVerifikasiAbsensi();

  } catch (error) {
    console.error("Keputusan verifikasi absensi:", error);
    alert("Gagal menyimpan keputusan: " + error.message);

    buttons.forEach(button => button.disabled = false);
  }
}

/* =====================================================
   EVENT LISTENER PENGELOLAAN EVENT ABSENSI
===================================================== */

// Simpan / perbarui event
abElement("aeForm").addEventListener(
  "submit",
  saveAbsensiEvent
);

// Bersihkan form
abElement("aeReset").addEventListener("click", () => {
  resetAbsensiEventForm();
});

// Muat ulang pengelolaan event
abElement("abRefresh").addEventListener("click", () => {
  loadAbsensiPage();
});

// Filter daftar absensi
abElement("paSearchButton").addEventListener("click", () => {
  absensiListState.page = 1;
  loadDaftarAbsensi();
});

abElement("paReset").addEventListener("click", () => {
  abElement("paSearch").value = "";
  abElement("paEvent").value = "";
  abElement("paTanggal").value = "";

  absensiListState.page = 1;
  loadDaftarAbsensi();
});

abElement("paRefresh").addEventListener("click", () => {
  absensiListState.page = 1;
  loadAbsensiEvents().then(loadDaftarAbsensi);
});

abElement("paPrev").addEventListener("click", () => {
  if (absensiListState.page > 1) {
    absensiListState.page--;
    loadDaftarAbsensi();
  }
});

abElement("paNext").addEventListener("click", () => {
  if (absensiListState.page < absensiListState.totalPages) {
    absensiListState.page++;
    loadDaftarAbsensi();
  }
});

// Filter verifikasi
abElement("vaSearchButton").addEventListener("click", () => {
  verifikasiAbsensiState.page = 1;
  loadVerifikasiAbsensi();
});

abElement("vaReset").addEventListener("click", () => {
  abElement("vaSearch").value = "";
  abElement("vaEvent").value = "";
  abElement("vaStatus").value = "";

  verifikasiAbsensiState.page = 1;
  loadVerifikasiAbsensi();
});

abElement("vaRefresh").addEventListener("click", () => {
  verifikasiAbsensiState.page = 1;
  loadAbsensiEvents().then(loadVerifikasiAbsensi);
});

abElement("vaPrev").addEventListener("click", () => {
  if (verifikasiAbsensiState.page > 1) {
    verifikasiAbsensiState.page--;
    loadVerifikasiAbsensi();
  }
});

abElement("vaNext").addEventListener("click", () => {
  if (verifikasiAbsensiState.page < verifikasiAbsensiState.totalPages) {
    verifikasiAbsensiState.page++;
    loadVerifikasiAbsensi();
  }
});

// Klik detail peserta
abElement("vaTableBody").addEventListener("click", event => {
  const button = event.target.closest("[data-va-detail]");
  if (!button) return;

  openVerifikasiAbsensiDetail(button.dataset.vaDetail);
});

// Tombol keputusan modal
abElement("vaDetail").addEventListener("click", event => {
  if (event.target.id === "vaApprove") {
    prosesKeputusanAbsensi("SETUJUI");
  }

  if (event.target.id === "vaReject") {
    prosesKeputusanAbsensi("TOLAK");
  }
});

// Tutup modal
abElement("vaClose").addEventListener(
  "click",
  closeVerifikasiAbsensiDetail
);

abElement("vaCloseBottom").addEventListener(
  "click",
  closeVerifikasiAbsensiDetail
);

abElement("vaBackdrop").addEventListener(
  "click",
  closeVerifikasiAbsensiDetail
);
