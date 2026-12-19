// Konfigurasi Supabase: gunakan Publishable key/anon key, bukan service_role.
const SUPABASE_URL = "https://benuawmjmfoijioheeil.supabase.co";
const SUPABASE_KEY = "sb_publishable_IA5IlDh-63orGo4Ws2xDJg_IavfKKUW";
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
let adminData = null;

const modules = {
 polling:{title:"Pengaturan Polling",icon:"◉",description:"Kelola event polling, jadwal, status dibuka/ditutup, serta pengaturan tampilan polling."},
 pendaftaran:{title:"Pendaftaran Peserta",icon:"♙",description:"Cari anggota dari master anggota, daftarkan ke event, tambahkan anggota baru, dan periksa pendaftaran ganda."},
 absensi:{title:"Pengelolaan Absensi",icon:"☑",description:"Kelola daftar hadir peserta, pencatatan kehadiran, serta rekap absensi berdasarkan event."},
 verifikasi:{title:"Verifikasi Bendahara",icon:"✓",description:"Periksa dan verifikasi pendaftaran atau pembayaran oleh akun yang mempunyai peran BENDAHARA."},
 profil:{title:"Profil Admin",icon:"⚙",description:"Informasi akun administrator dan hak akses pada sistem."}
};
const firstRow = value => Array.isArray(value) ? value[0] : value;

function showLoginMessage(text){const el=document.getElementById("loginMessage");el.textContent=text;el.className="message error";}
async function validateAdmin(){
 const {data,error}=await supabaseClient.rpc("cek_admin_login");
 if(error) throw error;
 const admin=firstRow(data);
 if(!admin || admin.status_aktif!==true) throw new Error("Akun tidak memiliki hak akses administrator aktif.");
 return admin;
}
document.getElementById("loginForm").addEventListener("submit",async e=>{
 e.preventDefault();const btn=document.getElementById("loginButton");btn.disabled=true;btn.textContent="MEMERIKSA AKUN...";
 try{
  const email=document.getElementById("email").value.trim();
  const password=document.getElementById("password").value;
  const {error}=await supabaseClient.auth.signInWithPassword({email,password});if(error)throw error;
  adminData=await validateAdmin();openDashboard();
 }catch(err){await supabaseClient.auth.signOut();showLoginMessage(err.message||"Login gagal.");}
 finally{btn.disabled=false;btn.textContent="MASUK KE SISTEM";}
});
async function checkSession(){
 const {data}=await supabaseClient.auth.getSession();if(!data.session)return showLogin();
 try{adminData=await validateAdmin();openDashboard();}catch(err){await supabaseClient.auth.signOut();showLogin();}
}
function showLogin(){document.getElementById("loginPage").hidden=false;document.getElementById("dashboard").hidden=true;}
function openDashboard(){
 document.getElementById("loginPage").hidden=true;document.getElementById("dashboard").hidden=false;
 const name=adminData.nama||"Administrator";
 document.getElementById("adminName").textContent=name;document.getElementById("adminRole").textContent=adminData.peran||"ADMIN";
 document.getElementById("welcomeName").textContent=name;document.getElementById("avatar").textContent=name.trim().charAt(0).toUpperCase();
 loadEvents();
}
function escapeHTML(v){return String(v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
async function loadEvents(){
 const target=document.getElementById("eventList");target.textContent="Memuat data event...";
 const {data,error}=await supabaseClient.from("polling_events").select("id,id_event,judul,tanggal,status_event,batas_waktu").order("tanggal",{ascending:true});
 if(error){target.textContent="Gagal memuat event: "+error.message;return;}
 const now=new Date();const events=(data||[]).map(ev=>({...ev,status_aktual:ev.status_event==="DIBUKA"&&ev.batas_waktu&&now>new Date(ev.batas_waktu)?"DITUTUP":ev.status_event}));
 document.getElementById("totalEvent").textContent=events.length;
 document.getElementById("eventOpen").textContent=events.filter(x=>x.status_aktual==="DIBUKA").length;
 document.getElementById("eventClosed").textContent=events.filter(x=>x.status_aktual==="DITUTUP").length;
 if(!events.length){target.textContent="Belum ada event polling.";return;}
 target.innerHTML=events.map(ev=>`<div class="event-row"><strong>${escapeHTML(ev.judul||ev.id_event||"Event")}</strong><small>Tanggal: ${escapeHTML(ev.tanggal||"-")}</small><span class="status ${ev.status_aktual==="DIBUKA"?"open":"closed"}">${escapeHTML(ev.status_aktual||"-")}</span></div>`).join("");
}
function openPage(page){
 document.querySelectorAll(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.page===page));
 const home=document.getElementById("homePage"),mod=document.getElementById("modulePage");
 if(page==="dashboard"){home.hidden=false;mod.hidden=true;document.getElementById("pageTitle").textContent="Dashboard Administrator";}
 else{const m=modules[page];if(!m)return;home.hidden=true;mod.hidden=false;document.getElementById("pageTitle").textContent=m.title;document.getElementById("moduleTitle").textContent=m.title;document.getElementById("modulePlaceholderTitle").textContent=m.title;document.getElementById("modulePageIcon").textContent=m.icon;document.getElementById("moduleDescription").textContent=m.description;}
 document.getElementById("sidebar").classList.remove("show");
}
document.querySelectorAll(".nav-item").forEach(b=>b.addEventListener("click",()=>openPage(b.dataset.page)));
document.querySelectorAll("[data-open-page]").forEach(b=>b.addEventListener("click",()=>openPage(b.dataset.openPage)));
document.getElementById("backButton").addEventListener("click",()=>openPage("dashboard"));
document.getElementById("menuToggle").addEventListener("click",()=>document.getElementById("sidebar").classList.toggle("show"));
document.getElementById("logoutButton").addEventListener("click",async()=>{
 const {error}=await supabaseClient.auth.signOut();if(error){alert("Gagal keluar: "+error.message);return;}adminData=null;showLogin();
});
checkSession();
