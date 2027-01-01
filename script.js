// =====================================================
// NAVIGASI SATU PINTU (HANYA 1 HALAMAN/FORM YANG TAMPIL)
// =====================================================
window.tampilkanHalaman = function(idTarget) {
  // 1. Kumpulkan seluruh selektor halaman/form yang ada di aplikasi
  const selectorSemuaHalaman = `
    .halaman,
    .halaman-konten,
    .leaderboard-container,
    #beranda,
    #daftar-paket,
    #konfirmasi-paket-page,
    #metode-bayar-page,
    #detail-pembayaran-page,
    #konfirmasi-pembayaran-page,
    #data-prestasi,
    #login-page,
    #signup-page,
    #identity-form,
    #quiz-box,
    #leaderboard,
    [data-belajar="1"]
  `;

  // 2. Sembunyikan SEMUA halaman tanpa terkecuali
  document.querySelectorAll(selectorSemuaHalaman).forEach(el => {
    el.style.display = "none";
  });

  // 3. Tampilkan HANYA SATU halaman yang dituju
  const target = document.getElementById(idTarget);
  if (target) {
    // Khusus quiz-box menggunakan display flex, lainnya block
    target.style.display = (idTarget === "quiz-box") ? "flex" : "block";
    window.scrollTo({ top: 0, behavior: "smooth" });
  } else {
    console.warn("Halaman tidak ditemukan:", idTarget);
  }
};
// =====================================================
// SESSION QUIZ
// =====================================================

if (!sessionStorage.getItem("quizActive")) {

  // TAB / BROWSER BARU
  localStorage.removeItem("quizState");

}
let isReadonlyMode = false;
window.pesertaList = [];
let questions = [];
let current = 0;
let score = 0;
let userAnswers = [];
let timerInterval;
let startTime;

isReadonlyMode = true;

window.loggedInEmail = null; // 🆕 Menyimpan email login
const params = new URLSearchParams(window.location.search);
const emailFromURL = params.get("email");
if (emailFromURL) {
  window.loggedInEmail = emailFromURL.toLowerCase();
}


declareVariables();
// ✅ Fungsi penolong agar dropdown kelas selalu terisi baik di Laptop maupun HP
function pasangPaketAktifKeDropdown(namaPaket) {
  const kelasInput = document.getElementById("kelas");
  if (!kelasInput || !namaPaket) return;

  const targetClean = namaPaket.trim().toUpperCase();

  // 1. Cari apakah option sudah ada (secara fleksibel/case-insensitive)
  let optDitemukan = Array.from(kelasInput.options).find(opt => 
    opt.value.trim().toUpperCase() === targetClean ||
    opt.textContent.trim().toUpperCase() === targetClean
  );

  // 2. KHUSUS HP: Jika belum ada (karena fetch spreadsheet belum selesai),
  // buatkan langsung option-nya secara instan agar HP tidak gagal memilih!
  if (!optDitemukan) {
    optDitemukan = document.createElement("option");
    optDitemukan.value = namaPaket.trim();
    optDitemukan.textContent = namaPaket.trim();
    kelasInput.appendChild(optDitemukan);
  }

  // 3. Paksa pilih option tersebut
  optDitemukan.selected = true;
  kelasInput.value = optDitemukan.value;

  // 4. Muat mata pelajarannya & picu event
  loadMapelList(optDitemukan.value);
  kelasInput.dispatchEvent(new Event("change", { bubbles: true }));
  kelasInput.dispatchEvent(new Event("input", { bubbles: true }));
}
async function loadKelasPeserta(email) {

  const kelasInput =
    document.getElementById("kelas");

  kelasInput.innerHTML =
    '<option>Memuat...</option>';

  try {

    const url =
      "https://opensheet.elk.sh/15rUUAyWjGOMrT3Nz1hEbBQgn1OYY0OB-xUx4hHOcnfQ/Sheet1";

    const res = await fetch(url);
    const data = await res.json();

    const emailNormal = email.trim().toLowerCase();

    const rows = data.filter(r =>
      (r.Email || "")
        .toString()
        .trim()
        .toLowerCase() === emailNormal
    );

    const res2 = await fetch(
      "https://opensheet.elk.sh/15rUUAyWjGOMrT3Nz1hEbBQgn1OYY0OB-xUx4hHOcnfQ/Sheet2"
    );

    const data2 = await res2.json();

    kelasInput.innerHTML =
      '<option value="">Pilih paket yang dibeli</option>';

    const paketUnik = new Set();

    rows.forEach(row => {

      const paket = (row.Paket || "").trim();

      const rowsPaket = data2
        .filter(r =>
          (r.Email || "").trim().toLowerCase() === emailNormal &&
          (r.Paket || "").trim() === paket
        )
        .sort((a, b) =>
          new Date(b.Tanggal) - new Date(a.Tanggal)
        );

      const aktif =
        rowsPaket[0] &&
        (rowsPaket[0].Keaktifan || "").toUpperCase() === "AKTIF" &&
        (rowsPaket[0].Permission || "").toUpperCase() === "OK";

      if (!aktif) return;

      if (paketUnik.has(paket)) return;

      paketUnik.add(paket);

    });

    // URUTKAN PAKET ASCENDING (A-Z)
    const daftarPaket = [...paketUnik].sort((a, b) =>
      a.localeCompare(b, "id", {
        sensitivity: "base",
        numeric: true
      })
    );

    // TAMPILKAN DROPDOWN
    daftarPaket.forEach(paket => {

      const option = document.createElement("option");

      option.value = paket;
      option.textContent = paket;

      // ✅ Cek apakah sesuai dengan paket yang dipilih
      if (window.paketDipilih && paket.toUpperCase() === window.paketDipilih.toUpperCase()) {
        option.selected = true;
      }

      kelasInput.appendChild(option);

    });
    // ⬇️ TAMBAHKAN KODE INI SETELAH daftarPaket.forEach ⬇️
    if (window.paketDipilih) {
      pasangPaketAktifKeDropdown(window.paketDipilih);
    }

    // ✅ Set value dan otomatis muat mata pelajarannya jika paket sudah dipilih
    if (window.paketDipilih) {
      kelasInput.value = window.paketDipilih;
      loadMapelList(window.paketDipilih);
    }

  } catch (err) {

    console.error(err);

    kelasInput.innerHTML =
      '<option value="">Gagal memuat kelas</option>';

  }

}



// Ambil data peserta dari spreadsheet
fetch("https://opensheet.elk.sh/18mQe0-u4ma9mEemc5L6zN6AWe6IbfopdDIlhUKM1WEE/PESERTA")
  .then(res => res.json())
  .then(data => {
    window.pesertaList = data.map(row => ({
      email: (row.Email || "").trim().toLowerCase(),
      nama: row.Nama || "",
      asalSekolah: row["Asal Sekolah"] || "",
      kelas: row.Kelas || "",
      password: row.Password || "",
      pesan: row["Pesan Pribadi"] || ""
      
    }));

    if (window.loggedInEmail) {
      emailInput.value = window.loggedInEmail;
      emailInput.dispatchEvent(new Event("blur"));
    }
  })
  .catch(err => console.error("❌ Gagal memuat data peserta:", err));

const loginForm = document.getElementById("login-form");
if (loginForm) {
  loginForm.addEventListener("submit", function (e) {
    e.preventDefault();
    const email =
  document.getElementById("login-email")
    .value
    .trim()
    .toLowerCase();

const password =
  document.getElementById("login-password")
    .value
    .trim();

if (!email) {
  alert("Silakan isi Email");
  return;
}

if (!password) {
  alert("Silakan isi Password");
  return;
}

const regexEmail =
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

if (!regexEmail.test(email)) {
  alert("Format Email tidak valid");
  return;
}

const peserta =
  window.pesertaList?.find(
    p => p.email === email
  );

// EMAIL TIDAK TERDAFTAR
// EMAIL TIDAK TERDAFTAR
if (!peserta) {

  const daftar = confirm(
    "Kamu belum membuat Akun, silakan Sign Up terlebih dahulu.\n\nKlik OK untuk Sign Up.\nKlik Cancel untuk mencoba Trial Version."
  );

  document
    .querySelectorAll(
      ".halaman,.halaman-konten,#identity-form"
    )
    .forEach(
      el => el.style.display = "none"
    );

  if (daftar) {

    // OK → SIGN UP
    document
      .getElementById("signup-page")
      .style.display = "block";

  } else {

    // CANCEL → TRIAL VERSION
alert("Anda masuk mode Trial.");

window.isTrialMode = true;

// tampilkan halaman identitas
document
  .querySelectorAll(
    ".halaman,.halaman-konten,#identity-form"
  )
  .forEach(el =>
    el.style.display = "none"
  );

document.getElementById(
  "identity-form"
).style.display = "block";

// isi email login
const emailLogin =
  document.getElementById(
    "login-email"
  ).value.trim();

document.getElementById(
  "email"
).value = emailLogin;

// isi paket trial
document.getElementById(
  "kelas"
).innerHTML = `
  <option value="">Pilih paket yang dibeli</option>
  <option value="BAHASA INGGRIS Trial">BAHASA INGGRIS Trial</option>
  <option value="MATEMATIKA Trial">MATEMATIKA Trial</option>
  <option value="PENDIDIKAN PANCASILA Trial">PENDIDIKAN PANCASILA Trial</option>
`;

    startBtn.disabled = false;

  }

  return;
}
const user = peserta;

// LANJUTKAN KODE LOGIN
if (
  (user.status || "")
    .trim()
    .toUpperCase() === "OK"
) {

alert(
`✅ Login berhasil

Selamat datang ${user.nama}

Silakan klik menu Quiz untuk belajar atau menu Paket untuk pembelian`
);

  window.loggedInEmail =
    user.email;

  window.loggedInNama =
    user.nama;
  window.loggedInEmail = user.email;

  window.loggedInNama = user.nama;

 setTimeout(() => {

  updateInfoPaketTombol();

}, 1500);
  document
    .querySelectorAll(
      ".halaman,.halaman-konten,#identity-form"
    )
    .forEach(
      el =>
        el.style.display =
          "none"
    );

  document
  .querySelectorAll(
    ".halaman, .halaman-konten, #identity-form"
  )
  .forEach(el => {
    el.style.display = "none";
  });

document
  .getElementById(
    "beranda"
  )
  .style.display = "block";

  // Isi otomatis data peserta
  emailInput.value =
    user.email || "";

  nameInput.value =
    user.nama || "Belum diketahui";

  sekolahInput.value =
    user.asalSekolah ||
    "Belum diketahui";

  passwordInput.value =
    user.password || "";

  // Reset dropdown
  mapelInput.innerHTML =
    '<option value="">Pilih Mata Pelajaran</option>';

  babInput.innerHTML =
    '<option value="">Pilih Bab Materi</option>';

  paketInput.innerHTML =
    '<option value="">Pilih Paket</option>';

  // Muat paket yang dibeli
  loadKelasPeserta(
    user.email
  );

  // Validasi password
  validatePassword();

} else {

  if (
    confirm(
      "❗ Anda belum membeli paket.\nBelilah paket untuk mendapatkan lebih banyak soal\n\nKlik OK untuk kembali ke Beranda dan klik menu Beli Paket\nKlik Cancel untuk mencoba Soal Trial"
    )
  ) {

    document
      .querySelectorAll(
        ".halaman,.halaman-konten,#identity-form"
      )
      .forEach(
        el =>
          el.style.display =
            "none"
      );

    document
      .getElementById(
        "beranda"
      )
      .style.display =
        "block";

  } else {

  alert(
    "Anda masuk mode Trial."
  );

  window.loggedInEmail =
    user.email;

  window.loggedInNama =
    user.nama;

  window.isTrialMode = true; // MODE TRIAL
  
  document
    .querySelectorAll(
      ".halaman,.halaman-konten,#identity-form"
    )
    .forEach(
      el =>
        el.style.display =
          "none"
    );

  document
    .getElementById(
      "login-page"
    )
    .style.display =
      "none";

  document
  .getElementById(
    "identity-form"
  )
  .style.display =
    "block";
// ==============================
// IDENTITAS TRIAL
// ==============================

emailInput.value = user.email || "";

nameInput.value =
  user.nama || "Belum diketahui";

sekolahInput.value =
  user.asalSekolah || "Belum diketahui";

passwordInput.value =
  user.password || "";

// ==============================
// PAKET TRIAL
// ==============================

kelasInput.disabled = false;
kelasInput.style.opacity = "1";
kelasInput.style.pointerEvents = "auto";

kelasInput.innerHTML = `
  <option value="" selected>
    Pilih Paket yang dibeli
  </option>
  <option value="BAHASA INGGRIS Trial">
    BAHASA INGGRIS Trial
  </option>
  <option value="MATEMATIKA Trial">
    MATEMATIKA Trial
  </option>
  <option value="PENDIDIKAN PANCASILA Trial">
    PENDIDIKAN PANCASILA Trial
  </option>
`;

// ==============================
// RESET DROPDOWN
// ==============================

mapelInput.innerHTML = `
  <option value="">
    Pilih Mata Pelajaran
  </option>
`;

babInput.innerHTML = `
  <option value="">
    Pilih Bab Materi
  </option>
`;

paketInput.innerHTML = `
  <option value="">
    Pilih Paket
  </option>
`;

paketInput.disabled = false;

// aktifkan tombol mulai
passwordMessage.textContent = "";
startBtn.disabled = false;
// ==============================
// ISI OTOMATIS IDENTITAS PESERTA
// ==============================

emailInput.value = user.email || "";
nameInput.value =
  user.nama || "Belum diketahui";

sekolahInput.value =
  user.asalSekolah || "Belum diketahui";
passwordInput.value = user.password || "";


emailInput.readOnly = true;

passwordInput.readOnly = true;

// Aktifkan tombol MULAI
passwordMessage.textContent = "";
startBtn.disabled = false;

// ==============================
// ISI OTOMATIS PAKET TRIAL
// ==============================

kelasInput.innerHTML = `
  <option value="">Pilih paket yang dibeli</option>
  <option value="BAHASA INGGRIS Trial">BAHASA INGGRIS Trial</option>
  <option value="MATEMATIKA Trial">MATEMATIKA Trial</option>
  <option value="PENDIDIKAN PANCASILA Trial">PENDIDIKAN PANCASILA Trial</option>
`;



// trigger agar mapel terisi
kelasInput.dispatchEvent(
  new Event("change")
);

}

}


  });
}

// TOMBOL BELAJAR/TRYOUT AKTIFKAN FORM IDENTITAS DENGAN VALIDASI LOGIN

document.addEventListener(
  "click",
  function(e){

    const btn =
      e.target.closest(
        ".tombol-3d"
      );

    if (!btn) return;

    if (!window.loggedInEmail) {

      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();

      alert(
        "Silakan login terlebih dahulu"
      );

      document
        .querySelectorAll(
          ".halaman,.halaman-konten,#identity-form,#daftar-paket"
        )
        .forEach(el => {
          el.style.display = "none";
        });

      document
        .getElementById(
          "login-page"
        )
        .style.display = "block";

      return false;
    }

  },
  true
);

function declareVariables() {
  nameInput = document.getElementById("name");
  emailInput = document.getElementById("email");
  sekolahInput = document.getElementById("sekolah");
  
  kelasInput = document.getElementById("kelas");
  mapelInput = document.getElementById("mapel");
  babInput = document.getElementById("bab");
  bentukSoalInput = document.getElementById("bentukSoal"); // 👈 Tambahkan titik koma (;) di ujung
  paketInput = document.getElementById("paket");
  jumlahSoalInput = document.getElementById("jumlahSoal");
  durasiInput = document.getElementById("durasi");
  passwordInput = document.getElementById("password");
  startBtn = document.getElementById("start-btn");
  passwordMessage = document.getElementById("password-message");
  identityForm = document.getElementById("identity-form");
  quizBox = document.getElementById("quiz-box");
  questionEl = document.getElementById("question");
  optionsEl = document.getElementById("options");
  feedbackEl = document.getElementById("feedback");
  scoreEl = document.getElementById("score");
  timerEl = document.getElementById("timer");
  navigation = document.getElementById("navigation");
}

// Ambil data peserta dari spreadsheet
document.addEventListener("DOMContentLoaded", () => {
  const semuaHalaman = document.querySelectorAll(".halaman");
  semuaHalaman.forEach(hal => hal.style.display = "none");

  const halamanBeranda = document.getElementById("beranda");
  if (halamanBeranda) {
    halamanBeranda.style.display = "block";
  }

  fetch("https://opensheet.elk.sh/18mQe0-u4ma9mEemc5L6zN6AWe6IbfopdDIlhUKM1WEE/PESERTA")
    .then(res => res.json())
    .then(data => {
      window.pesertaList = data.map(row => ({
  email: (row.Email || "").trim().toLowerCase(),
  nama: row.Nama || "",
  asalSekolah: row["Asal Sekolah"] || "",
  
  kelas: row.Kelas || "",
  password: row.Password || "",
  pesan: row["Pesan Pribadi"] || "",
  status: row.Status || ""
}));
    })
    .catch(err => console.error("❌ Gagal memuat data peserta:", err));
});
// Ambil data status pembelian dari Sheet2
fetch("https://opensheet.elk.sh/15rUUAyWjGOMrT3Nz1hEbBQgn1OYY0OB-xUx4hHOcnfQ/Sheet2")
  .then(res => res.json())
  .then(data => {
    window.statusPaket = data;
  })
  .catch(err => console.error("❌ Gagal memuat status paket:", err));
// Autofill data berdasarkan email
emailInput.addEventListener("blur", () => {

  const email =
    emailInput.value.trim().toLowerCase();

  const peserta =
    window.pesertaList.find(
      p => p.email === email
    );

  if (peserta) {

    nameInput.value =
      peserta.nama || "Belum diketahui";

    sekolahInput.value =
      peserta.asalSekolah || "Belum diketahui";

    // HANYA UNTUK USER BERBAYAR
    if (!window.isTrialMode) {
      loadKelasPeserta(email);
    }

    passwordInput.value =
      peserta.password;

    document.getElementById(
      "pesan-motivasi"
    ).innerText =
      peserta.pesan || "Semangat ya!";

    validatePassword();

  }

});

passwordInput.addEventListener("input", validatePassword);
emailInput.addEventListener("input", validatePassword);

// Fungsi untuk memuat mapel
function loadMapelList(kelas) {

  const url =
    `https://script.google.com/macros/s/AKfycbzcFz3Tm6C9-TPHK7M5NqNykCEiXxROkOtYxZxTpaPsmnS1cxsfprG89cfz9C9DukGc/exec?kelas=${encodeURIComponent(kelas)}`;
  mapelInput.innerHTML = '<option>Memuat...</option>';

  fetch(url)
    .then(res => res.json())
    .then(data => {
    if (!Array.isArray(data) || data.length === 0) {

    mapelInput.innerHTML =
      '<option value="">Tidak ada mapel ditemukan</option>';

    return;
  }

  // 🔽 SORT ASCENDING
  const sortedMapel = data.sort((a, b) =>

    a.localeCompare(b, 'id', {
      numeric: true,
      sensitivity: 'base'
    })

  );

  mapelInput.innerHTML =
    '<option value="">Pilih Mata Pelajaran</option>';

  sortedMapel.forEach(nama => {

    const option =
      document.createElement("option");

    option.value = nama;

    option.textContent = nama;

    mapelInput.appendChild(option);

  });

})
    .catch(err => {
      console.error("Fetch error:", err);
      mapelInput.innerHTML = '<option value="">Gagal memuat mapel</option>';
    });
}

// Trigger saat kelas diubah (input, blur, atau change)
["change"].forEach(evt => {
  kelasInput.addEventListener(evt, () => {
    const selectedKelas = kelasInput.value.trim();
    if (selectedKelas) {
      loadMapelList(selectedKelas);
    }
  });
});



//INPUT NAMA BAB MATERI
const selectedSpreadsheetName = mapelInput.value; // ambil nama dari input
const sheetApiBaseUrl = "https://script.google.com/macros/s/AKfycbxMuFkeVk7gN6anQ79i37Whstx2k95FMWoaqOAwX8-6OaGjlj6_E66eDGczG8M9CTZO5Q/exec";


function loadSheetList(selectedSpreadsheetName) {
  if (!selectedSpreadsheetName) {
    babInput.innerHTML = '<option value="">Pilih Materi</option>';
    return;
  }

  // Buat URL dinamis berdasarkan pilihan mata pelajaran
  const sheetApiUrl = `${sheetApiBaseUrl}?action=getSheets&spreadsheetName=${encodeURIComponent(selectedSpreadsheetName)}`;

  babInput.innerHTML = '<option value="">Memuat Bab Materi...</option>';

  fetch(sheetApiUrl)
    .then(res => {
      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`);
      }
      return res.json();
    })
    .then(sheetNames => {
      babInput.innerHTML = '<option value="">Pilih Bab Materi</option>';

      if (Array.isArray(sheetNames) && sheetNames.length > 0) {
        sheetNames
      .filter(name => !/^Sheet\d*/i.test(name)) // menyaring nama sheet yang diawali "Sheet"
      .forEach(name => {
        const option = document.createElement("option");
        option.value = name;
        option.textContent = name;
        babInput.appendChild(option);
      });
      } else {
        const option = document.createElement("option");
        option.value = "";
        option.textContent = "Bab Materi tidak ditemukan";
        babInput.appendChild(option);
      }
    })
    .catch(err => {
      console.error("Gagal memuat daftar BAB:", err);
      babInput.innerHTML = '<option value="">Gagal memuat bab</option>';
    });
}

// Listener untuk perubahan pada input MATA PELAJARAN
if (mapelInput) {
  mapelInput.addEventListener("change", function() {
    const selectedSpreadsheet = mapelInput.value;
    loadSheetList(selectedSpreadsheet);
  });
}

//@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@
const sheetURL = "https://opensheet.elk.sh/1-XMEFrfkLfxd9AWi-EfLuGo8dnjO_kzYUCJ2gy9C-zs/Sheet2";
const pesertaURL = "https://opensheet.elk.sh/18mQe0-u4ma9mEemc5L6zN6AWe6IbfopdDIlhUKM1WEE/PESERTA";

babInput.addEventListener("change", () => {
  const selectedBab = babInput.value.trim();

  if (!selectedBab) {
    jumlahSoalInput.value = "";
    durasiInput.value = "";
    return;
  }

  // Ambil status peserta dulu
  fetch(pesertaURL)
    .then(res => res.json())
    .then(pesertaData => {
      const emailLogin = (window.loggedInEmail || "").trim().toLowerCase();
      const peserta = pesertaData.find(p => (p.Email || "").trim().toLowerCase() === emailLogin);
      const status = (peserta?.Status || "").trim().toUpperCase();

      const belumOK = status !== "OK";

      // Lanjut ambil data bab dari Sheet2
      return fetch(sheetURL).then(res => res.json()).then(sheetData => {
        const matchedRow = sheetData.find(row => row["Nama Sheet"]?.trim() === selectedBab);

        if (matchedRow) {
  const jumlahSoal = belumOK ? "10" : (matchedRow["Jumlah Soal Per Paket"] || "");
  const paketKe = belumOK ? "1" : (matchedRow["Paket Ke"] || "");
  const durasi = matchedRow["Durasi"] || "";

  // 1. Ubah tipe menjadi text agar bisa menampilkan teks/huruf
  jumlahSoalInput.type = "text";
  durasiInput.type = "text";

  // 2. Tambahkan teks "Butir Soal" dan "Menit"
  jumlahSoalInput.value = jumlahSoal ? `${jumlahSoal} Butir Soal` : "";
  paketInput.value = paketKe;
  durasiInput.value = durasi ? `${durasi} Menit` : "";

  // 🔒 Disable input paket jika hanya 1 pilihan
  paketInput.disabled =
    !window.isTrialMode &&
    paketKe === "1";

} else {
  jumlahSoalInput.value = "";
  paketInput.value = "";
  durasiInput.value = "";
  jumlahSoalInput.disabled = false;
  paketInput.disabled = false;
  console.warn("BAB MATERI tidak ditemukan di Sheet2.");
}
      });
    })
    .catch(error => {
      console.error("Gagal mengambil data:", error);
      jumlahSoalInput.value = "";
      durasiInput.value = "";
    });
});


//@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@
async function updatePaketDropdown(babMateriDipilih) {
  const paketInput = document.getElementById("paket");
  if (!paketInput) return;

  const email = (emailInput.value || "").trim().toLowerCase();
  const mapel = (mapelInput.value || "").trim().toLowerCase();
  const bab = (babMateriDipilih || "").trim().toLowerCase();

  paketInput.innerHTML = '<option value="">Memuat Paket...</option>';

  try {
    // 1) Ambil master jumlah paket per BAB
    const resMaster = await fetch('https://opensheet.elk.sh/1-XMEFrfkLfxd9AWi-EfLuGo8dnjO_kzYUCJ2gy9C-zs/Sheet2');
    if (!resMaster.ok) throw new Error("Fetch master gagal: " + resMaster.status);
    const dataMaster = await resMaster.json();

    const baris = dataMaster.find(r =>
      (r["Nama Sheet"] || "").trim().toLowerCase() === bab
    );

    if (!baris) {
      paketInput.innerHTML = '<option value="">BAB tidak ditemukan</option>';
      return;
    }

    const jumlahPaket = parseInt(baris["Paket Ke"], 10);
    if (isNaN(jumlahPaket) || jumlahPaket < 1) {
      paketInput.innerHTML = '<option value="">Data paket tidak valid</option>';
      return;
    }

    // 2) Tentukan default (fallback = 1)
    let paketDefault = 1;

    // 3) Ambil riwayat peserta (opsional tapi direkomendasikan)
    try {
      const resHasil = await fetch('https://opensheet.elk.sh/1sW3Yw1Ge_6yibNqXXvpyIzGgzrOnMzIePfIjqCHbqM0/DATANILAI');
      if (resHasil.ok) {
        const dataHasil = await resHasil.json();

        const riwayat = dataHasil.filter(r =>
          (r["email"] || "").trim().toLowerCase() === email &&
          (r["mapel"] || "").trim().toLowerCase() === mapel &&
          (r["bab"] || "").trim().toLowerCase() === bab
        );

        let maxPaket = 0;
        for (const r of riwayat) {
          const p = parseInt(r["paket"], 10);
          if (!isNaN(p) && p > maxPaket) maxPaket = p;
        }

        paketDefault = maxPaket + 1; // inti progres
      }
    } catch (e) {
      console.warn("Gagal ambil riwayat, fallback ke paket 1");
    }

    // 4) Render semua paket (tidak di-lock)
    paketInput.innerHTML = '<option value="">Pilih Paket</option>';

    for (let i = 1; i <= jumlahPaket; i++) {
  const opt = document.createElement("option");
  opt.value = String(i);

  if (i <= 100) {
    opt.textContent = `Paket ${i}`;
  } else {
    opt.textContent = `Paket ${i} Sukar - Kompleks (HOTS)`;
  }

  if (i === paketDefault && paketDefault <= jumlahPaket) {
    opt.selected = true;
  }

  paketInput.appendChild(opt);
}

    // 5) Final set value (memastikan default benar-benar terpilih)
    if (paketDefault <= jumlahPaket) {
      paketInput.value = String(paketDefault);
    } else {
      // Semua paket sudah dikerjakan → tidak memaksa pilihan
      paketInput.value = "";
      console.info("Semua paket sudah dikerjakan");
    }

  } catch (err) {
    console.error("Gagal memuat paket:", err);
    paketInput.innerHTML = '<option value="">Gagal memuat paket</option>';
  }
}

// URL sheet menggunakan OpenSheet
const pesertaSheetURL = "https://opensheet.elk.sh/18mQe0-u4ma9mEemc5L6zN6AWe6IbfopdDIlhUKM1WEE/PESERTA";

// Fungsi validasi password berdasarkan email
function validatePassword() {
  const email = emailInput.value.trim();
  const enteredPassword = passwordInput.value.trim();

  if (!email || !enteredPassword) {
    passwordMessage.textContent = "";
    startBtn.disabled = true;
    return;
  }

  fetch(pesertaSheetURL)
    .then(response => response.json())
    .then(data => {
      const user = data.find(row => row["Email"]?.trim().toLowerCase() === email.toLowerCase());

      if (!user) {
        passwordMessage.textContent = "Email tidak ditemukan.";
        startBtn.disabled = true;
      } else if (user["Password"]?.trim() === enteredPassword) {
        passwordMessage.textContent = "";
        startBtn.disabled = false;
      } else {
        passwordMessage.textContent = "SALAH PASSWORD";
        startBtn.disabled = true;
      }
    })
    .catch(error => {
      console.error("Gagal mengambil data password:", error);
      passwordMessage.textContent = "Terjadi kesalahan saat memeriksa password.";
      startBtn.disabled = true;
    });
}

// Event listener saat password atau email berubah
passwordInput.addEventListener("input", validatePassword);
emailInput.addEventListener("input", validatePassword);


function toProperCase(text) {
  return text
    .toLowerCase()
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}
startBtn.addEventListener("click",async () => {
  if (window.isTrialMode) {

  if (
    !emailInput.value ||
    !kelasInput.value ||
    !mapelInput.value ||
    !babInput.value ||
    !paketInput.value ||
    !durasiInput.value
  ) {
    alert("Harap lengkapi data terlebih dahulu!");
    return;
  }

} else {

  if (
    !nameInput.value ||
    !emailInput.value ||
    !sekolahInput.value ||
    !kelasInput.value ||
    !mapelInput.value ||
    !babInput.value ||
    !paketInput.value ||
    !durasiInput.value
  ) {
    alert("Harap lengkapi semua data terlebih dahulu!");
    return;
  }

}
//TOMBOL MULAI KUIZ
  try {
  await cekBatasPaketPerHari(); // ✅ Validasi batas 8 paket/hari
  await cekRiwayatKuis();       // ✅ Validasi riwayat sebelumnya
  startQuiz();                  // ✅ Lanjut kuis
  } catch (err) {
    console.warn("Start dibatalkan:", err);
  }
 
  
});


function saveQuizState() {

  sessionStorage.setItem(
    "quizActive",
    "true"
  );

  localStorage.setItem(
    "quizState",

    JSON.stringify({

      email: emailInput.value || "",

      nama: nameInput.value || "",

      sekolah: sekolahInput.value || "",

      kelas: kelasInput.value || "",

      mapel: mapelInput.value || "",

      bab: babInput.value || "",

      bentukSoal: bentukSoalInput ? bentukSoalInput.value : "LATIHAN", 

      paket: paketInput.value || "",

      jumlahSoal:
        document.getElementById("jumlahSoal").value || "",

      durasi:
        durasiInput.value || "",

      current,

      score,

      userAnswers,

      startTime:
        startTime
          ? startTime.getTime()
          : Date.now(),

      questions

    })

  );

}
//MASUK KE HALAMAN KUIZ
function startQuiz() {
  fetchQuestions().then(() => {
    startTime = new Date(); // waktu mulai dicatat di sini  

    // 🟢 Ambil mode LATIHAN atau UJIAN
    const bentukEl = document.getElementById("bentukSoal");
    window.bentukSoalMode = bentukEl ? bentukEl.value.trim().toUpperCase() : "LATIHAN";
    window.ujianSudahSelesai = false; // Reset status ujian

    // Tampilkan label info peserta
    document.getElementById("label-nama-siswa").textContent = (toProperCase(nameInput.value) || '').substring(0, 15);
    document.getElementById("label-asal-sekolah").textContent = (sekolahInput.value || '').substring(0, 15);
    document.getElementById("label-kelas").textContent = (kelasInput.value || '').substring(0, 15);
    document.getElementById("label-nama-paket").textContent = (paketInput.value || '').substring(0, 15);
    document.getElementById("label-bab-materi").textContent = (babInput.value || '').substring(0, 15);

    identityForm.style.display = "none";
    quizBox.style.display = "flex";
    userAnswers = Array(questions.length).fill(null);
    createNavigation();
    loadQuestion(0);
    startTimer(parseInt(durasiInput.value));
  });
}
function fetchQuestions() {
  const bab = babInput.value.trim();
  const mapel = mapelInput.value.trim();

  const mappingUrl = `https://opensheet.elk.sh/15R8bAIdfe9kGQu__Uois7Myc0fFY9rPzP5KBKZjxkY0/Sheet2`;

  console.log("Memfetch mapping dari:", mappingUrl);

  return fetch(mappingUrl)
    .then(mappingResponse => mappingResponse.json())
    .then(mappingData => {
      console.log("Data mapping:", mappingData);

      // Sesuaikan dengan nama kolom baru
      const mapping = mappingData.find(row => row["Nama File"] === mapel);

      if (!mapping) {
        alert(`❌ Nama file "${mapel}" tidak ditemukan di data mapping.`);
        throw new Error('Nama file tidak ditemukan');
      }

      console.log("Spreadsheet ID ditemukan:", mapping["ID File"]);

      const spreadsheetId = mapping["ID File"];
      const soalUrl = `https://opensheet.elk.sh/${spreadsheetId}/${bab}`;

      console.log("URL soal:", soalUrl);

      return fetch(soalUrl);
    })
    .then(soalResponse => soalResponse.json())
    .then(soalData => {
      console.log("Data soal:", soalData);

      const paketKe = parseInt(paketInput.value);
      const soalPerPaket = parseInt(document.getElementById("jumlahSoal").value) || 0;
      const startIndex = 1 + (paketKe - 1) * soalPerPaket;
      const endIndex = startIndex + soalPerPaket;
      const slicedData = soalData.slice(startIndex, endIndex);

      questions = slicedData.map(row => {
        const keyMap = { A: "1", B: "2", C: "3", D: "4", E: "5" };
        const answerKey = keyMap[row.Kunci?.toUpperCase()] || "1";

        const rawOptions = [
          {
            key: "1",
            value: row.Option1,
            explanation: row.PenjelasanOpsiA,
            image: row["GambarOpsiA"] || null
          },
          {
            key: "2",
            value: row.Option2,
            explanation: row.PenjelasanOpsiB,
            image: row["GambarOpsiB"] || null
          },
          {
            key: "3",
            value: row.Option3,
            explanation: row.PenjelasanOpsiC,
            image: row["GambarOpsiC"] || null
          },
          {
            key: "4",
            value: row.Option4,
            explanation: row.PenjelasanOpsiD,
            image: row["GambarOpsiD"] || null
          },
          {
            key: "5",
            value: row.Option5,
            explanation: row.PenjelasanOpsiE,
            image: row["GambarOpsiE"] || null
          }
        ].filter(opt => opt.value);

        const shuffled = rawOptions.sort(() => Math.random() - 0.5);

        const labeledOptions = shuffled.map((opt, index) => ({
          ...opt,
          label: String.fromCharCode(65 + index) // A-E
        }));

        const formattedExplanation = labeledOptions.map(opt => {
          const icon = opt.key === answerKey ? "✅" : "❌";
          return `${icon} <strong>Pilihan ${opt.label}</strong><br> ${opt.explanation}`;
        }).join("<br><br>");

        return {
          question: row.Soal,
          image: row["gambar soal"] || null,
          options: labeledOptions,
          answer: answerKey,
          explanation: formattedExplanation,
          pembahasanImageUrl: row["gambar penyelesaian"] || null
        };
      });
    })
    .catch(err => {
      console.error('Error detail:', err);
      alert(`❌ Gagal mengambil soal. Pastikan data tersedia dan formatnya benar.`);
    });
}

//MEMBUAT TOMBOL NAVIGASI SOAL
function createNavigation() {
  navigation.innerHTML = "";

  // Tambahkan tombol nomor soal
  
  questions.forEach((_, i) => {
    const btn = document.createElement("button");
    btn.id = `nav-btn-${i}`;
    btn.textContent = i + 1;
    btn.addEventListener("click", () => loadQuestion(i));
    navigation.appendChild(btn);
  });

  // Kontainer untuk tombol navigasi bawah
 // Baris 1: KEMBALI dan LANJUT
const navTopRow = document.createElement("div");
navTopRow.className = "nav-controls";

const backBtn = document.createElement("button");
backBtn.textContent = "⬅️ KEMBALI";
backBtn.addEventListener("click", () => {
  if (current > 0) loadQuestion(current - 1);
});

const nextBtn = document.createElement("button");
nextBtn.textContent = "LANJUT ➡️";
nextBtn.addEventListener("click", () => {
  if (current < questions.length - 1) loadQuestion(current + 1);
});

navTopRow.appendChild(backBtn);
navTopRow.appendChild(nextBtn);

// Baris 2: REFRESH dan SELESAI
const navBottomRow = document.createElement("div");
navBottomRow.className = "nav-controls";

const refreshBtn = document.createElement("button");
refreshBtn.textContent = "🔄 REFRESH";
refreshBtn.addEventListener("click", () => {
  const konfirmasi = confirm("Kembali ke halaman identitas? Semua jawaban akan hilang.");
  if (konfirmasi) {
    clearInterval(timerInterval); // hentikan timer
    quizBox.style.display = "none";
    identityForm.style.display = "block";
    navigation.innerHTML = ""; // bersihkan navigasi soal
    userAnswers = [];
    score = 0;
    current = 0;
    scoreEl.textContent = "Skor: 0";
    timerEl.textContent = "00:00";
  }

});

const finishBtn = document.createElement("button");
finishBtn.classList.add("finish-button");
finishBtn.textContent = "✅ KELUAR";
finishBtn.addEventListener("click", () => {
  const yakin = confirm("Yakin ingin keluar dari aplikasi?");
  if (yakin) {
     window.open('', '_self');
      window.location.href = "https://google.com";
  }
});

navBottomRow.appendChild(refreshBtn);
navBottomRow.appendChild(finishBtn);

// Tambahkan keduanya ke navigasi
navigation.appendChild(navTopRow);
navigation.appendChild(navBottomRow);
}

//ACAK OPTION SOAL
function shuffle(array) {
  return array.sort(() => Math.random() - 0.5);
}

//MULAI TAMPILKAN SOAL
function loadQuestion(index) {
  current = index;
  saveQuizState();

  // 🟢 Update tombol panah kiri & kanan
  const btnPrev = document.getElementById("float-prev-btn");
  const btnNext = document.getElementById("float-next-btn");
  if (btnPrev && btnNext) {
    btnPrev.disabled = (current <= 0);
    btnNext.disabled = (current >= questions.length - 1);
  }

  // Reset semua tombol navigasi
  document.querySelectorAll("#navigation button").forEach(btn => {
    btn.classList.remove("active");
  });

  // Tandai tombol soal yang sedang dibuka
  const navBtn = document.getElementById(`nav-btn-${index}`);
  if (navBtn) {
    navBtn.classList.add("active");
    if (userAnswers[index] === null) {
      navBtn.classList.remove("answered", "ujian-answered", "correct-answer", "wrong-answer");
    }
  }

  const q = questions[current];
  const currentAnswer = userAnswers[current];

  questionEl.innerHTML = `
    <h3>Nomor ${index + 1}</h3>
    ${q.image ? `<img src="${q.image}" alt="Gambar Soal" style="max-width: 50%; margin: 10px 0;" />` : ""}
    <div class="soal-teks">${renderMarkdown(q.question)}</div>
  `;
  optionsEl.innerHTML = "";
  feedbackEl.innerHTML = "";

  q.options.forEach((opt) => {
    const label = document.createElement("label");
    label.innerHTML = `
      <input type="radio" name="option" value="${opt.key}" data-label="${opt.label}" ${isReadonlyMode ? "disabled" : ""}>
      ${opt.label}. <span class="option-text">${renderMarkdown(opt.value)}</span>
      ${opt.image ? `<br><img src="${opt.image}" alt="Gambar Opsi" style="max-width: 100px; margin-top: 5px;">` : ""}
    `;
    optionsEl.appendChild(label);
  });

  // Efek sentuh (HP)
  document.querySelectorAll("#options label").forEach(label => {
    label.addEventListener("pointerdown", () => {
      document.querySelectorAll("#options label").forEach(l => l.classList.remove("hover-touch"));
      label.classList.add("hover-touch");
    });
  });

  const inputs = optionsEl.querySelectorAll("input");
  
  if (currentAnswer !== null) {
    // JIKA MODE UJIAN DAN BELUM SELESAI
    if (window.bentukSoalMode === "UJIAN" && !window.ujianSudahSelesai) {
      inputs.forEach(input => {
        input.disabled = true;
        if (input.value === currentAnswer.selectedKey) {
          input.checked = true;
          input.closest("label").classList.add("ujian-selected");
        }
      });
      feedbackEl.innerHTML = "";
    } else {
      // MODE LATIHAN ATAU UJIAN SUDAH SELESAI
      showAnswerResult(q, currentAnswer, inputs, current);
    }
  } else if (!isReadonlyMode) {
    inputs.forEach(input => {
      input.addEventListener("click", () => {
        const userConfirmed = confirm("Apakah kamu yakin dengan jawabanmu?");
        if (!userConfirmed) {
          input.checked = false;
          return;
        }
        
        const selectedKey = input.value;
        const isCorrect = selectedKey === q.answer;
        
        userAnswers[current] = {
          isCorrect,
          selectedKey
        };

        if (isCorrect) {
          score++;
          scoreEl.textContent = `Skor: ${score}`;
        }

        inputs.forEach(inp => inp.disabled = true);
        const navBtnCurrent = document.getElementById(`nav-btn-${current}`);

        // PERCABANGAN: UJIAN vs LATIHAN
        if (window.bentukSoalMode === "UJIAN" && !window.ujianSudahSelesai) {
          // 👉 MODE UJIAN
          input.closest("label").classList.add("ujian-selected");
          if (navBtnCurrent) {
            navBtnCurrent.classList.remove("answered", "correct-answer", "wrong-answer");
            navBtnCurrent.classList.add("ujian-answered");
          }
          feedbackEl.innerHTML = "";
        } else {
          // 👉 MODE LATIHAN
          if (navBtnCurrent) {
            navBtnCurrent.classList.add("answered");
          }
          showAnswerResult(q, userAnswers[current], inputs, current);
        }

        saveQuizState();

        if (userAnswers.every(ans => ans !== null)) {
          clearInterval(timerInterval);
          showSummary();
        }
      });
    });
  }
}

function showAnswerResult(q, answerObj, inputs, index) {
  const { isCorrect, selectedKey } = answerObj;

  inputs.forEach(input => {
    const isSelected = input.value === selectedKey;
    const isCorrectAnswer = input.value === q.answer;

    input.disabled = true;

    if (isCorrectAnswer) {
      input.closest("label").classList.add("correct"); // Hijau
    }

    if (isSelected && !isCorrectAnswer) {
      input.closest("label").classList.add("selected"); // Merah
    }

    if (isSelected) {
      input.checked = true;
    }
  });

  // Warna tombol navigasi
  const navBtn = document.getElementById(`nav-btn-${index}`);
  if (navBtn) {
    navBtn.classList.remove("answered");
    navBtn.classList.add(isCorrect ? "correct-answer" : "wrong-answer");
  }

  // Tampilkan feedback dan pembahasan
  feedbackEl.innerHTML = `
    <span style="font-size: 24px;">${isCorrect ? "✅ Benar!" : "❌ Salah!"}</span><br>
    ${q.pembahasanImageUrl ? `<img src="${q.pembahasanImageUrl}" alt="Gambar Pembahasan" style="max-width: 50%; height: auto; margin-top: 10px;"><br>` : ""}
    <strong style="display: block; margin-top: 20px;">Pembahasan:</strong><br>
    <p style="margin-top: 0px;">${q.explanation}</p>
  `;
  feedbackEl.style.color = isCorrect ? "green" : "green";
}





function startTimer(duration) {
  let timeLeft = duration * 60;
  updateTimer(timeLeft);
  timerInterval = setInterval(() => {
    timeLeft--;
    updateTimer(timeLeft);
    if (timeLeft <= 0) {
      clearInterval(timerInterval);
      showSummary();
    }
  }, 1000);
}

function updateTimer(seconds) {
  const m = Math.floor(seconds / 60).toString().padStart(2, "0");
  const s = (seconds % 60).toString().padStart(2, "0");
  timerEl.textContent = `${m}:${s}`;
}

// Fungsi showSummary diperbaiki untuk mengirim hasil ke spreadsheet
function showSummary() {
  const selesai = new Date();
  const durasiMenit = Math.round((selesai - startTime) / 60000);
  
  // Format Tanggal (Contoh: 28/12/2026) dan Jam (Contoh: 21.53 WIB)
  const tanggalSelesai = selesai.toLocaleDateString("id-ID");
  const jamSelesai = selesai.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }) + " WIB";
  const waktuSelesai = selesai.toLocaleString("id-ID");

  const jumlahSoal = questions.length;
  const jumlahBenar = userAnswers.filter(a => a && a.isCorrect).length;
  const jumlahSalah = jumlahSoal - jumlahBenar;
  const nilai = Math.round((jumlahBenar / jumlahSoal) * 100);

  const dataHasil = {
    nama: nameInput.value,
    email: emailInput.value,
    sekolah: sekolahInput.value,
    
    kelas: kelasInput.value,
    mapel: mapelInput.value,
    bab: babInput.value,
    paket: paketInput.value,
    jumlah_soal: jumlahBenar + jumlahSalah,
    benar: jumlahBenar,
    salah: jumlahSalah,
    nilai: nilai,
    waktu_selesai: waktuSelesai,
    durasi: durasiMenit
  };

  console.log("Mengirim data:", dataHasil);

  fetch("https://script.google.com/macros/s/AKfycbwiqaI9IKl2jOgm_iEiwT1SZOW5niPEg0fepR26rLGqeBXvrc2KKdWSuipDmhnC0SZ5/exec", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(dataHasil)
  }).then(() => {
    fetch("https://script.google.com/macros/s/AKfycbwfL1qOAcg2qwY_irdKi938Sm0GwAQgTWYbl0yvJ2wsbocEtEFo-oCr7XLMAd8SYm5UEg/exec", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams(dataHasil)
    }).then(() => {
      fetch(`https://opensheet.elk.sh/18mQe0-u4ma9mEemc5L6zN6AWe6IbfopdDIlhUKM1WEE/PESERTA`)
        .then(res => res.json())
        .then(pesertaData => {
          const peserta = pesertaData.find(p => p.Email === dataHasil.email);
          const nomorAyah = peserta["WA Ayah"];
          const nomorIbu = peserta["WA Ibu"];
          const nomorAnak = peserta["WA Anak"];

// Perhatikan penggunaan tiga backtick (```) di awal dan akhir teks agar sejajar
const pesan = `📋 *Laporan Hasil Kuis*
Halo *${dataHasil.nama}*...

Berikut hasil kuis yang Ananda kerjakan:

\`\`\`
🧾 PAKET SOAL
${dataHasil.kelas}
Mapel : ${dataHasil.mapel}
Topik : ${dataHasil.bab}
Paket : ${dataHasil.paket}

📈 HASIL KUIS
Soal  : ${dataHasil.jumlah_soal} butir
Benar : ${dataHasil.benar}
Salah : ${dataHasil.salah}
Nilai : ${dataHasil.nilai}/100
Waktu : ${durasiMenit} menit
Tgl   : ${tanggalSelesai}
Jam   : ${jamSelesai}
\`\`\`

🎉 Terima kasih telah mengikuti kuis ini.
- TEAM ANTIREMED`;

          const kirimWA = (nomor) => {
          if (!nomor) return Promise.resolve();
          const form = new FormData();
          form.append("appkey", "6b34474e-1b91-4142-be10-bee2370485de");
          form.append("authkey", "xA8fwZL9XESPEGpxnZmglU7omPps5MMRPQDleJE1tyBNQE6Yt9");
          form.append("to", nomor);
          form.append("message", pesan);
          return fetch("https://app.wapanels.com/api/create-message", {
            method: "POST",
            body: form
          });
        };

Promise.all([kirimWA(nomorAyah), kirimWA(nomorIbu), kirimWA(nomorAnak)])
            .then(() => {
              selesaiKuisAksi(nilai, jumlahBenar, jumlahSalah);
            }).catch(() => {
              selesaiKuisAksi(nilai, jumlahBenar, jumlahSalah);
            });
        }).catch(() => {
          selesaiKuisAksi(nilai, jumlahBenar, jumlahSalah);
        });
    });
  });

  localStorage.removeItem("quizState");
  sessionStorage.removeItem("quizActive");
}

// 🟢 FUNGSI PENYELESAIAN KUIS (LATIHAN vs UJIAN)
function selesaiKuisAksi(nilai, jumlahBenar, jumlahSalah) {
  if (window.bentukSoalMode === "UJIAN") {
    window.ujianSudahSelesai = true; // Tandai ujian selesai

    // 1. Ubah semua tombol nomor soal dari Ungu menjadi Biru (Benar) / Merah (Salah)
    questions.forEach((q, idx) => {
      const btn = document.getElementById(`nav-btn-${idx}`);
      if (btn && userAnswers[idx]) {
        btn.classList.remove("ujian-answered", "answered");
        btn.classList.add(userAnswers[idx].isCorrect ? "correct-answer" : "wrong-answer");
      }
    });

    // 2. Tambahkan tombol khusus "LIHAT LEADERBOARD" di panel navigasi kanan bawah
    if (!document.getElementById("btn-leaderboard-ujian")) {
      const navControls = document.createElement("div");
      navControls.className = "nav-controls";
      navControls.id = "btn-leaderboard-ujian";
      navControls.innerHTML = `
        <button type="button" style="background: linear-gradient(135deg, #f59e0b, #d97706) !important; color: white !important; width: 100% !important; border: none !important; margin-top: 10px;" onclick="tampilkanLeaderboard()">
          🏆 LIHAT LEADERBOARD
        </button>
      `;
      navigation.appendChild(navControls);
    }

    // 3. Notifikasi nilai & info bahwa pembahasan sudah terbuka
    alert(`🎉 UJIAN SELESAI!\n\nNilai Kamu: ${nilai}\nBenar: ${jumlahBenar} | Salah: ${jumlahSalah}\n\nKunci jawaban dan pembahasan seluruh soal sekarang sudah dibuka.\nSilakan klik nomor-nomor soal untuk mempelajari pembahasannya.`);

    // 4. Muat ulang nomor aktif agar langsung memunculkan kunci & pembahasannya
    loadQuestion(current);

  } else {
    // Mode LATIHAN: langsung tampilkan alert dan buka Leaderboard
    alert(`Kuis selesai!\nNilai: ${nilai}\nBenar: ${jumlahBenar}, Salah: ${jumlahSalah}`);
    tampilkanLeaderboard();
  }
}



// ==============================================================
// 🟢 SALIN / TEMPELKAN KODE FUNGSI DI SINI:
// ==============================================================
function selesaiKuisAksi(nilai, jumlahBenar, jumlahSalah) {
  if (window.bentukSoalMode === "UJIAN") {
    window.ujianSudahSelesai = true; // Tandai ujian selesai

    // 1. Buka semua warna nomor tombol: Ubah ungu menjadi Biru (Benar) atau Merah (Salah)
    questions.forEach((q, idx) => {
      const btn = document.getElementById(`nav-btn-${idx}`);
      if (btn && userAnswers[idx]) {
        btn.classList.remove("ujian-answered", "answered");
        btn.classList.add(userAnswers[idx].isCorrect ? "correct-answer" : "wrong-answer");
      }
    });

    // 2. Tambahkan tombol khusus "LIHAT LEADERBOARD" di navigasi kanan bawah
    if (!document.getElementById("btn-leaderboard-ujian")) {
      const navControls = document.createElement("div");
      navControls.className = "nav-controls";
      navControls.id = "btn-leaderboard-ujian";
      navControls.innerHTML = `
        <button type="button" style="background: linear-gradient(135deg, #f59e0b, #d97706) !important; color: white !important; width: 100% !important; border: none !important;" onclick="tampilkanLeaderboard()">
          🏆 LIHAT LEADERBOARD
        </button>
      `;
      navigation.appendChild(navControls);
    }

    // 3. Beri notifikasi hasil & informasi bahwa pembahasan telah terbuka
    alert(`🎉 UJIAN SELESAI!\n\nNilai Kamu: ${nilai}\nBenar: ${jumlahBenar} | Salah: ${jumlahSalah}\n\nKunci jawaban dan pembahasan seluruh soal sekarang sudah dibuka. Silakan klik nomor soal untuk mempelajarinya.`);

    // 4. Muat ulang soal yang aktif agar langsung memunculkan kunci & pembahasannya
    loadQuestion(current);

  } else {
    // Mode LATIHAN: langsung tampilkan alert dan buka leaderboard seperti biasa
    alert(`Kuis selesai!\nNilai: ${nilai}\nBenar: ${jumlahBenar}, Salah: ${jumlahSalah}`);
    tampilkanLeaderboard();
  }
}
// ==============================================================





function tampilkanLeaderboard() {
  const leaderboardDiv = document.getElementById("leaderboard");
  const tbody = document.querySelector("#leaderboard-table tbody");

  
  const kelas = document.getElementById("kelas").value;
  const mapel = document.getElementById("mapel").value;
  const bab = document.getElementById("bab").value;
  const paket = document.getElementById("paket").value;

  fetch("https://opensheet.elk.sh/1sW3Yw1Ge_6yibNqXXvpyIzGgzrOnMzIePfIjqCHbqM0/DATANILAI")
    .then(res => {
      if (!res.ok) throw new Error("HTTP error " + res.status);
      return res.json();
    })
    .then(data => {

      const ranking = data
        .filter(row =>
          row.nilai &&
          
          row.kelas === kelas &&
          row.mapel === mapel &&
          row.bab === bab &&
          row.paket === paket
        )
        .map(row => ({
          nama: row.nama,
          sekolah: row.sekolah,
          nilai: parseInt(row.nilai),
          waktu: row.waktu_selesai
        }))
        .sort((a, b) => b.nilai - a.nilai)
        .slice(0, 15);

      tbody.innerHTML = "";

      function sentenceCase(str) {
        if (!str) return "";
        return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
      }

      document.getElementById("filter-info").innerHTML = `
        <strong>Paket Soal:</strong> 
        
        ${sentenceCase(kelas)}, 
        ${sentenceCase(mapel)}, 
        Bab ${sentenceCase(bab)}, 
        Paket ${sentenceCase(paket)}
      `;

      ranking.forEach((item, index) => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
          <td>${index + 1}</td>
          <td style="text-align:left;">${item.nama}</td>
          <td>${item.sekolah}</td>
          <td>${item.nilai}</td>
          <td>${item.waktu}</td>
        `;
        tbody.appendChild(tr);
      });

      document.getElementById("quiz-box").style.display = "none";
      leaderboardDiv.style.display = "block";
    })
    .catch(err => {
      console.error("DETAIL ERROR:", err);
      alert("Gagal memuat leaderboard.");
    });
}


//@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@


document.addEventListener("DOMContentLoaded", () => {
  const exitBtn = document.getElementById("exit-btn");
  if (exitBtn) {
    // Pastikan tombol aktif/bisa diklik
    exitBtn.disabled = false;

    exitBtn.addEventListener("click", (e) => {
      e.preventDefault();

      // Hentikan timer jika ada
      if (typeof timerInterval !== "undefined") {
        clearInterval(timerInterval);
      }

      // Sembunyikan semua halaman dan modal
      document
        .querySelectorAll(
          ".halaman, .halaman-konten, #identity-form, #quiz-box, #daftar-paket, #login-page, #signup-page, #metode-bayar-page, #leaderboard"
        )
        .forEach(el => {
          el.style.display = "none";
        });

      // Tampilkan Beranda
      const beranda = document.getElementById("beranda");
      if (beranda) {
        beranda.style.display = "block";
      }

      // Scroll ke bagian atas layar
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }
});
async function cekRiwayatKuis() {
  const url = "https://opensheet.elk.sh/1sW3Yw1Ge_6yibNqXXvpyIzGgzrOnMzIePfIjqCHbqM0/DATANILAI";
  const email = emailInput.value.trim();
  
  const sekolah = sekolahInput.value;
  const kelas = kelasInput.value;
  const mapel = mapelInput.value;
  const bab = babInput.value;
  const paket = paketInput.value;

  const data = await fetch(url).then(res => res.json());

  const history = data.filter(row =>
    row.email?.toLowerCase() === email.toLowerCase() &&
    
    row.sekolah === sekolah &&
    row.kelas === kelas &&
    row.mapel === mapel &&
    row.bab === bab &&
    row.paket === paket
  );

  if (history.length >= 3) {
    // Sudah pernah ikut, ambil yang terakhir (asumsi paling bawah paling baru)
    const last = history[history.length - 1];

    isReadonlyMode = true;
     const konfirmasi = confirm("⚠️ Kamu sudah mengikuti kuis ini sebanyak 3 kali.\\nIngin melihat kembali jawaban terakhir dalam mode baca (readonly)?");
  if (!konfirmasi) {
    alert("Silakan kembali ke halaman identitas atau pilih paket lain.");
    throw "BATAL_READONLY";
  }

    await fetchQuestions();
    identityForm.style.display = "none";
    quizBox.style.display = "flex";
    userAnswers = questions.map((q, i) => ({
      isCorrect: true,
      selectedKey: q.answer
    }));
    createNavigation();
    loadQuestion(0);
    throw "SUDAH_DIISI";
  } else {
    isReadonlyMode = false;
  }

}

async function cekBatasPaketPerHari() {
  const url = "https://opensheet.elk.sh/1QvyeKW5f0vnnZnoJTSXAvAz6AoID8kAtrXLZts-c5Y0/DATANILAI";
  const email = emailInput.value.trim().toLowerCase();
  const tanggalHariIni = new Date().toISOString().slice(0, 10); // Format: YYYY-MM-DD
 
  const data = await fetch(url).then(res => res.json());
 
  const hariIni = data.filter(row => {
    const rawDate = row.waktu_selesai;
    if (!rawDate) return false;
 
    let dateObj = new Date(rawDate);
    if (isNaN(dateObj)) {
      // Jika gagal parse, coba manual pakai split format lokal
      const match = rawDate.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
      if (match) {
        const [_, d, m, y] = match;
        dateObj = new Date(`${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`);
      }
    }
 
if (isNaN(dateObj)) return false; // Tetap tolak jika masih invalid
const rowDate = dateObj.toISOString().slice(0, 10);
    return row.email?.toLowerCase() === email && rowDate === tanggalHariIni;
  });
  alert(`Hari ini kamu sudah mengerjakan ${hariIni.length} paket soal.`);
  if (hariIni.length >= 8) {
    alert("❌ Hari ini kamu sudah selesai mengerjakan batas maksimal 8 paket soal per hari. Bersiaplah belajar kembali untuk hari esok...");
    throw "BATAS_8_PAKET";
  }
}
async function jalankanReviewSoal(email, kelas, mapel, bab, paket) {
  const mappingUrl = `https://opensheet.elk.sh/15R8bAIdfe9kGQu__Uois7Myc0fFY9rPzP5KBKZjxkY0/Sheet2`;
  const hasilUrl = `https://opensheet.elk.sh/1QvyeKW5f0vnnZnoJTSXAvAz6AoID8kAtrXLZts-c5Y0/DATANILAI`;
 
  try {
    const mappingRes = await fetch(mappingUrl);
    const mappingData = await mappingRes.json();
    const map = mappingData.find(row => row["Nama File"] === mapel);
    if (!map) throw new Error("Nama file tidak ditemukan di mapping");
 
    const fileId = map["ID File"];
    const soalRes = await fetch(`https://opensheet.elk.sh/${fileId}/${bab}`);
    const soalData = await soalRes.json();
 
    const hasilRes = await fetch(hasilUrl);
    const hasilData = await hasilRes.json();
    const riwayat = hasilData.filter(row =>
      row.email?.toLowerCase() === email.toLowerCase() &&
      
      row.kelas === kelas &&
      row.mapel === mapel &&
      row.bab === bab &&
      row.paket === paket
    );
 
    if (!riwayat.length) throw new Error("Riwayat tidak ditemukan");
 
    const last = riwayat[riwayat.length - 1];
    const jumlahSoal = parseInt(last.jumlah_soal);
    const startIndex = 1 + (parseInt(paket) - 1) * jumlahSoal;
    const endIndex = startIndex + jumlahSoal;
    const sliced = soalData.slice(startIndex, endIndex);
 
    questions = sliced.map((row, i) => {
      const keyMap = { A: "1", B: "2", C: "3", D: "4", E: "5" };
      const answerKey = keyMap[row.Kunci?.toUpperCase()] || "1";
      const rawOptions = ["Option1", "Option2", "Option3", "Option4", "Option5"]
        .map((k, idx) => ({
          key: String(idx + 1),
          value: row[k],
          explanation: row[`PenjelasanOpsi${String.fromCharCode(65 + idx)}`],
          image: row[`GambarOpsi${String.fromCharCode(65 + idx)}`] || null
        })).filter(opt => opt.value);
 
      const shuffled = rawOptions.sort(() => Math.random() - 0.5);
      const labeled = shuffled.map((opt, i) => ({ ...opt, label: String.fromCharCode(65 + i) }));
      const explanation = labeled.map(opt => `${opt.key === answerKey ? "✅" : "❌"} <strong>${opt.label}</strong><br>${opt.explanation}`).join("<br><br>");
 
      return {
        question: row.Soal,
        image: row["gambar soal"] || null,
        options: labeled,
        answer: answerKey,
        explanation: explanation,
        pembahasanImageUrl: row["gambar penyelesaian"] || null
      };
    });
 
    isReadonlyMode = true;
    userAnswers = questions.map(q => ({ isCorrect: true, selectedKey: q.answer }));
 
    identityForm.style.display = "none";
    quizBox.style.display = "flex";
    createNavigation();
    loadQuestion(0);
 
  } catch (err) {
    alert("❌ Gagal menampilkan soal untuk review: " + err.message);
  }
}
 
// === Panggil otomatis jika mode review aktif ===
document.addEventListener("DOMContentLoaded", () => {
  const urlParams = new URLSearchParams(window.location.search);
  const isReview = urlParams.get("review") === "true";
 
  if (isReview) {
    const bab = urlParams.get("bab") || "";
    const paket = urlParams.get("paket") || "";
    const mapel = urlParams.get("mapel") || "";
    
    const kelas = urlParams.get("kelas") || "";
    const email = urlParams.get("email") || "";
    window.reviewMode = true;
    window.reviewInfo = { bab, paket, mapel, kelas };
 
    // ⏬ Tambahkan ini
    if (email && kelas && mapel && bab && paket) {
      jalankanReviewSoal(email, kelas, mapel, bab, paket);
    } else {
      alert("❌ Data tidak lengkap untuk review soal.");
    }
  }
});

function renderMarkdown(text) {
  if (!text) return "";
  return marked.parse(String(text), { breaks: true });
}
window.addEventListener("load", async () => {

  const saved =
    localStorage.getItem("quizState");

  if (!saved) return;

  const state =
    JSON.parse(saved);

  // RESTORE IDENTITAS
  emailInput.value =
    state.email || "";

  nameInput.value =
    state.nama || "";

  sekolahInput.value =
    state.sekolah || "";

  kelasInput.value =
    state.kelas || "";

  // RESTORE QUIZ
  mapelInput.value =
    state.mapel || "";

  await loadSheetList(state.mapel);

  babInput.value =
    state.bab || "";

    if (state.bentukSoal && bentukSoalInput) {
    bentukSoalInput.value = state.bentukSoal;
  }
   
  if (
    typeof updatePaketDropdown ===
    "function"
  ) {

    await updatePaketDropdown(
      state.bab
    );

  }

  paketInput.value =
    state.paket || "";

  document.getElementById(
    "jumlahSoal"
  ).value =
    state.jumlahSoal || "";

  durasiInput.value =
    state.durasi || "";

  current =
    state.current || 0;

  score =
    state.score || 0;

  userAnswers =
    state.userAnswers || [];

  questions =
    state.questions || [];

  if (state.startTime) {

    startTime =
      new Date(state.startTime);

  }

  // TAMPILKAN QUIZ
  identityForm.style.display =
    "none";

  quizBox.style.display =
    "flex";

  createNavigation();

  loadQuestion(current);

  scoreEl.textContent =
    `Skor: ${score}`;

});

document.addEventListener(
  "click",
  function(e){

    if(
      e.target.id ===
      "btn-metode-bayar"
    ){

      document
        .querySelectorAll(
          ".halaman,.halaman-konten,#identity-form"
        )
        .forEach(
          el => el.style.display = "none"
        );

      document.getElementById(
  "metode-bayar-page"
).style.display = "block";

    }

  }
);
document.addEventListener(
  "click",
  function (e) {

    if (
      e.target.classList.contains(
        "kembali-btn"
      )
    ) {

      document
        .querySelectorAll(
          ".halaman,.halaman-konten,#identity-form,#quiz-box"
        )
        .forEach(el => {
          el.style.display = "none";
        });

      document
        .getElementById(
          "beranda"
        )
        .style.display = "block";

    }

  }
);
// =========================================================
// PALET WARNA & IKON DINAMIS UNTUK SUBMENU QUIZ
// =========================================================
const PALETTE_QUIZ = [
  { grad: "grad-indigo", icon: "📘" },
  { grad: "grad-emerald", icon: "🌱" },
  { grad: "grad-purple", icon: "🚀" },
  { grad: "grad-orange", icon: "🎯" },
  { grad: "grad-cyan", icon: "💡" },
  { grad: "grad-rose", icon: "⭐" },
  { grad: "grad-amber", icon: "🏆" }
];

function getQuizItemStyle(nama, index) {
  const n = (nama || "").toUpperCase();
  let icon = "📚";
  if (n.includes("SD")) icon = "🎒";
  else if (n.includes("SMP")) icon = "📘";
  else if (n.includes("SMA") || n.includes("SMK")) icon = "🎓";
  else if (n.includes("UTBK") || n.includes("SNBT") || n.includes("PTN")) icon = "🏆";
  else if (n.includes("TKA")) icon = "🎯";
  else if (n.includes("TRYOUT")) icon = "📝";
  else if (n.includes("KEDINASAN")) icon = "🏛️";
  else if (n.includes("TRIAL")) icon = "🎁";
  
  const pal = PALETTE_QUIZ[index % PALETTE_QUIZ.length];
  return { grad: pal.grad, icon: icon };
}

async function loadMenuBelajar() {
  const menu = document.getElementById("menu-belajar-dinamis");
  if (!menu) return;

  try {
    // 1. Data Mapel
    const resData = await fetch(
      "https://opensheet.elk.sh/1DKNM74sV4SAVkOPmeSfCvQWmUxY8RDVrPmW6yuyi6Ww/Sheet1"
    );
    const data = await resData.json();

    // 2. Data Urutan Menu
    const resUrutan = await fetch(
      "https://opensheet.elk.sh/1XJxNFOri1o1ywVQynZRObZ5xJfXy3YfdQL0nuMJXa6g/Sheet1"
    );
    const urutan = await resUrutan.json();

    menu.innerHTML = "";

    // Hapus halaman lama agar tidak dobel
    document
      .querySelectorAll(".halaman-konten[data-belajar='1']")
      .forEach(el => el.remove());

    const sudahAda = new Set();
    let counter = 0;

    urutan.forEach(row => {
      const nama = (Object.values(row)[0] || "").trim();

      if (!nama) return;
      if (nama.toUpperCase() === "SOAL TRIAL VERSION") return;
      if (sudahAda.has(nama)) return;

      sudahAda.add(nama);
      counter++;

      const id = "belajar-" + nama.replace(/\s+/g, "-").toLowerCase();
      const styleInfo = getQuizItemStyle(nama, counter);

      // ========= SUBMENU DINAMIS DENGAN IKON & GRADASI =========
      menu.innerHTML += `
        <li>
          <a href="#"
             class="sub-link menu-belajar"
             data-target="${id}">
             <div class="sub-icon-box ${styleInfo.grad}">
               <span>${styleInfo.icon}</span>
             </div>
             <div class="sub-content">
               <span class="sub-title">${nama}</span>
               <span class="sub-desc">Latihan soal & pembahasan</span>
             </div>
             <span class="sub-arrow">›</span>
          </a>
        </li>
      `;

      // ========= TOMBOL KELAS DI DALAM HALAMAN =========
      const tombol = [...new Set(
        data
          .filter(r => (Object.values(r)[1] || "").toString().trim() === nama)
          .map(r => (Object.values(r)[2] || "").toString().trim())
      )]
      .filter(Boolean)
      .sort((a, b) => a.localeCompare(b, "id", { numeric: true, sensitivity: "base" }))
      .map(item => `
        <button class="tombol-3d" data-paket="${item}">
          ${item}
        </button>
      `)
      .join("");

      const halaman = document.createElement("div");
      halaman.className = "halaman-konten";
      halaman.dataset.belajar = "1";
      halaman.id = id;

      halaman.innerHTML = `
        <h2>${nama}</h2>
        <div class="tombol-kelas-container grid-kelas">
          ${tombol}
        </div>
        <button class="kembali-btn">KEMBALI</button>
      `;

      document.body.appendChild(halaman);
    });

    await updateInfoPaketTombol();

    // Event Klik Submenu Belajar
    document.querySelectorAll(".menu-belajar").forEach(link => {
      link.onclick = function(e) {
        e.preventDefault();
        const targetId = this.dataset.target;
        if (targetId && typeof window.tampilkanHalaman === "function") {
          window.tampilkanHalaman(targetId);
        }
        document.querySelectorAll(".dropdown.open").forEach(d => d.classList.remove("open"));
      };
    });

  } catch (err) {
    console.error("loadMenuBelajar:", err);
    menu.innerHTML = `
      <li>
        <a href="#" class="sub-link">
          <div class="sub-icon-box grad-rose"><span>⚠️</span></div>
          <div class="sub-content">
            <span class="sub-title">Gagal Memuat</span>
            <span class="sub-desc">Periksa koneksi internet</span>
          </div>
        </a>
      </li>
    `;
  }
}

document.addEventListener(
  "DOMContentLoaded",
  loadMenuBelajar
);

// Mengubah format dd/MM/yyyy HH:mm:ss menjadi Date
function parseTanggal(str) {

  if (!str) return new Date(0);

  const [tanggal, jam] = str.trim().split(" ");
  const [dd, mm, yyyy] = tanggal.split("/").map(Number);
  const [hh = 0, mi = 0, ss = 0] = (jam || "").split(":").map(Number);

  return new Date(yyyy, mm - 1, dd, hh, mi, ss);

}

document.addEventListener("click", function (e) {

  const btn = e.target.closest(".tombol-3d");
  if (!btn) return;

  const paket = (btn.dataset.paket || "").trim();

  // Simpan paket yang dipilih
  window.paketDipilih = paket;

  // Ambil data TERBARU berdasarkan Email + Paket
  const row = (window.statusPaket || [])
    .filter(r =>
      (r.Email || "").trim().toLowerCase() ===
      (window.loggedInEmail || "").trim().toLowerCase()

      &&

      (r.Paket || "").trim().toUpperCase() ===
      paket.toUpperCase()
    )
    .sort((a, b) =>
      new Date(b.Tanggal) - new Date(a.Tanggal)
    )[0];

  let bolehMasuk = false;

  if (row) {

    console.log("Data terbaru :", row);

    const keaktifan =
      (row.Keaktifan || "")
        .trim()
        .toUpperCase();

    const permission =
      (row.Permission || "")
        .trim()
        .toUpperCase();

    // Sedang diverifikasi
    if (
      keaktifan === "AKTIF" &&
      permission === ""
    ) {

      alert("⏳ Silakan coba lagi 1 x 24 jam. Sedang verifikasi data pembayaran. Mohon ditunggu.");
      return;

    }

    // Paket aktif
    if (
      keaktifan === "AKTIF" &&
      permission === "OK"
    ) {

      bolehMasuk = true;

    }

    // Masa aktif habis
    if (
      keaktifan === "NO" &&
      permission === "OK"
    ) {

      alert("⚠️ Masa berlaku habis, silakan beli paket kembali.");

    }

  }

  // Sembunyikan semua halaman
  document
    .querySelectorAll(
      ".halaman,.halaman-konten,#identity-form,#login-page,#signup-page,#metode-bayar-page,#quiz-box,#leaderboard"
    )
    .forEach(el => el.style.display = "none");

  /// Tampilkan halaman
  if (bolehMasuk) {

    document
      .getElementById("identity-form")
      .style.display = "block";

    // ✅ Panggil fungsi penolong untuk langsung memilih paket di HP & Laptop
    pasangPaketAktifKeDropdown(window.paketDipilih);

  } else {

    document
      .getElementById("daftar-paket")
      .style.display = "block";
    // tampilkan hanya paket yang sama
    // dengan nama tombol
    loadDaftarPaket(paket);
  }

});
// =========================================================================
// PERCANTIK KOTAK KELAS SUB MENU QUIZ DENGAN WARNA, IKON & EFEK MODERN
// =========================================================================
async function updateInfoPaketTombol() {
  const email = (window.loggedInEmail || "").trim().toLowerCase();

  try {
    // 1. Ambil Data Pendukung dari Spreadsheet
    const [resHarga, resStatus, resMapel, resPaket] = await Promise.all([
      fetch("https://opensheet.elk.sh/1kAxPCGnlXmoz2U8RjoZ1pZCNOHXsWroBte9nVkZMwvg/Sheet1"),
      fetch("https://opensheet.elk.sh/15rUUAyWjGOMrT3Nz1hEbBQgn1OYY0OB-xUx4hHOcnfQ/Sheet2"),
      fetch("https://opensheet.elk.sh/1DKNM74sV4SAVkOPmeSfCvQWmUxY8RDVrPmW6yuyi6Ww/Sheet1"),
      fetch("https://opensheet.elk.sh/1XzRacvaoHIZsvEqvoUhm4Knm97wEKIvBjjfl4vihxTI/Sheet4")
    ]);

    const [dataHarga, dataStatus, dataMapel, dataPaket] = await Promise.all([
      resHarga.json(),
      resStatus.json(),
      resMapel.json(),
      resPaket.json()
    ]);

    // 2. Format Setiap Kotak Kelas (.tombol-3d)
    document.querySelectorAll(".tombol-3d").forEach(btn => {
      const namaPaket = (btn.dataset.paket || "").trim();
      const targetClean = namaPaket.toUpperCase();

      // Cek Status Keaktifan Siswa
      const rowsPaket = dataStatus.filter(r =>
        (r.Email || "").trim().toLowerCase() === email &&
        (r.Paket || "").trim().toUpperCase() === targetClean
      );

      const statusRow = rowsPaket.sort((a, b) => new Date(b.Tanggal) - new Date(a.Tanggal))[0];
      const isAktif = (
        email &&
        statusRow &&
        (statusRow.Keaktifan || "").trim().toUpperCase() === "AKTIF" &&
        (statusRow.Permission || "").trim().toUpperCase() === "OK"
      );
      const status = isAktif ? "OK" : "BELI PAKET";

      // Ambil Harga dari Spreadsheet
      const hargaRow = dataHarga.find(r =>
        (Object.values(r)[1] || "").toString().trim().toUpperCase() === targetClean
      );
      const starter = hargaRow ? Object.values(hargaRow)[3] : "-";
      const premium = hargaRow ? Object.values(hargaRow)[4] : "-";
      const ultimate = hargaRow ? Object.values(hargaRow)[5] : "-";

      // Hitung Pelajaran & Paket Soal
      const jumlahPelajaran = dataMapel.filter(r => {
        const f3 = (r["Folder Level 3"] || Object.values(r)[2] || "").toString().trim().toUpperCase();
        const file = (r["Nama File"] || Object.values(r)[3] || "").toString().trim();
        return f3 === targetClean && file !== "";
      }).length;

      const rowPaket = dataPaket.find(r =>
        (Object.values(r)[0] || "").toString().trim().toUpperCase() === targetClean
      );
      const jumlahPaket = rowPaket ? Number(Object.values(rowPaket)[1] || 0) : 0;

      // Deteksi Warna & Ikon Jenjang Berdasarkan Nama
      let temaJenjang = "card-tema-umum";
      let ikonJenjang = "📚";
      let labelTingkat = "Kuis Pilihan";

      if (
        targetClean.includes("SMA") || targetClean.includes("SMK") || 
        /\b(KELAS|KLS)\s*(10|11|12|X|XI|XII)\b/.test(targetClean) || /\b(10|11|12)\s*(SMA|SMK)\b/.test(targetClean)
      ) {
        temaJenjang = "card-tema-sma";
        ikonJenjang = "🎓";
        labelTingkat = "SMA / SMK (Kelas 10 - 12)";
      } else if (
        targetClean.includes("SMP") || /\b(KELAS|KLS)\s*(7|8|9|VII|VIII|IX)\b/.test(targetClean) || /\b(7|8|9)\s*SMP\b/.test(targetClean)
      ) {
        temaJenjang = "card-tema-smp";
        ikonJenjang = "📘";
        labelTingkat = "SMP (Kelas 7 - 9)";
      } else if (
        targetClean.includes("SD") || targetClean.includes("BERHITUNG") || targetClean.includes("MEMBACA") || 
        targetClean.includes("BACA") || targetClean.includes("PENJUMLAHAN") || targetClean.includes("PERKALIAN") || 
        /\b(KELAS|KLS)\s*([1-6]|I|II|III|IV|V|VI)\b/.test(targetClean) || /\b([1-6])\s*SD\b/.test(targetClean)
      ) {
        temaJenjang = "card-tema-sd";
        ikonJenjang = "🎒";
        labelTingkat = "SD (Kelas 1 - 6)";
      } else if (targetClean.includes("UTBK") || targetClean.includes("SNBT") || targetClean.includes("TKA") || targetClean.includes("PTN")) {
        temaJenjang = "card-tema-utbk";
        ikonJenjang = "🏆";
        labelTingkat = "Ujian Seleksi & PTN";
      } else if (targetClean.includes("INGGRIS") || targetClean.includes("ENGLISH")) {
        temaJenjang = "card-tema-inggris";
        ikonJenjang = "🇬🇧";
        labelTingkat = "Bahasa Inggris";
      }

      btn.className = `tombol-3d card-kelas-modern ${temaJenjang} ${isAktif ? "status-aktif" : "status-beli"}`;
      btn.dataset.status = status;
      btn.dataset.paket = namaPaket;

      btn.innerHTML = `
        <!-- Badge Kategori Jenjang -->
        <div class="card-jenjang-pill">
          <span>${ikonJenjang}</span>
          <span>${labelTingkat}</span>
        </div>

        <!-- Header: Ikon & Judul Kelas -->
        <div class="card-kelas-head">
          <div class="card-icon-squircle">${ikonJenjang}</div>
          <div class="judul-kelas">${namaPaket}</div>
        </div>

        <!-- Mini Badges Pelajaran & Paket -->
        <div class="card-kelas-badges">
          <span class="badge-sub-stat badge-mapel">📚 ${jumlahPelajaran} Pelajaran</span>
          <span class="badge-sub-stat badge-paket">📦 ${jumlahPaket} Paket</span>
        </div>

        <!-- Kotak Harga Transparan -->
        <div class="card-harga-box">
          <div class="harga-row">
            <span class="durasi-tag">⚡ Starter (7 Hari)</span>
            <span class="nominal-tag">${starter}</span>
          </div>
          <div class="harga-row highlight-premium">
            <span class="durasi-tag">⭐ Premium (30 Hari)</span>
            <span class="nominal-tag">${premium}</span>
          </div>
          <div class="harga-row">
            <span class="durasi-tag">👑 Ultimate (360 Hari)</span>
            <span class="nominal-tag">${ultimate}</span>
          </div>
        </div>

        <!-- Tombol Aksi Status -->
        <div class="card-status-btn-wrap">
          <span class="status-badge-btn ${isAktif ? "btn-badge-aktif" : "btn-badge-beli"}">
            ${isAktif ? "✅ AKTIF (MULAI BELAJAR)" : "🛒 BELI PAKET KELAS"}
          </span>
        </div>
      `;
    });

  } catch(err) {
    console.error("Gagal memuat info kartu kelas:", err);
  }
}
async function cekStatusPaket(email, namaKelas) {

  try {

    const url =
      "https://opensheet.elk.sh/15rUUAyWjGOMrT3Nz1hEbBQgn1OYY0OB-xUx4hHOcnfQ/Sheet2";

    const res = await fetch(url);
    const data = await res.json();

    const row = data
      .filter(r =>
        (r.Email || "")
          .trim()
          .toLowerCase() === email.trim().toLowerCase()
        &&
        (r.Paket || r.D || "")
          .trim()
          .toUpperCase() === namaKelas.trim().toUpperCase()
      )
      .sort((a, b) => new Date(b.Tanggal) - new Date(a.Tanggal))[0];

    if (!row) return true;

    const keaktifan =
      (row.Keaktifan || row.O || "")
        .trim()
        .toUpperCase();

    const permission =
      (row.Permission || row.P || "")
        .trim()
        .toUpperCase();

    // O = AKTIF , P = kosong
    if (keaktifan === "AKTIF" && permission === "") {

      alert(
        "⏳ Mohon tunggu 1 x 24 jam sedang diverifikasi"
      );

      return false;
    }

    // O = NO , P = OK
    if (keaktifan === "NO" && permission === "OK") {

      alert(
        "⚠️ Masa berlaku habis, silahkan perpanjang dengan beli paket"
      );

      return false;
    }

    return true;

  } catch (err) {

    console.error(err);
    return true;

  }

}
document.addEventListener("DOMContentLoaded", () => {

  const menuLogout =
    document.getElementById("menu-logout");

  if (!menuLogout) return;

  menuLogout.addEventListener("click", function (e) {

    e.preventDefault();

    if (!confirm("Apakah Anda yakin ingin keluar dari aplikasi?")) {
      return;
    }

    // Hapus data login
    window.loggedInEmail = null;
    window.loggedInNama = null;
    window.isTrialMode = false;

    sessionStorage.clear();
    localStorage.clear();

    // Keluar ke Google
    window.location.href = "https://www.google.com";

  });

});
function resetDaftarPaket() {

  // Hilangkan semua pilihan radio
  document.querySelectorAll(
    '.subfolder-radio input[type="radio"]'
  ).forEach(radio => {
    radio.checked = false;
    radio.defaultChecked = false;
  });

  // Reset total biaya
  const total = document.getElementById("total-biaya");
  if (total) {
    total.textContent = "Rp 0";
  }

}


// =====================================================
// FUNGSI NAVIGASI MELAYANG (PREV & NEXT) GLOBAL
// =====================================================
window.prevSoal = function () {
  if (typeof current !== "undefined" && current > 0) {
    loadQuestion(current - 1);
  }
};

window.nextSoal = function () {
  if (
    typeof current !== "undefined" &&
    typeof questions !== "undefined" &&
    current < questions.length - 1
  ) {
    loadQuestion(current + 1);
  }
};
// =====================================================
// KONFIGURASI WEB APP TESTIMONI ONLINE
// =====================================================
// ⚠️ GANTI URL DI BAWAH DENGAN URL WEB APP DARI TAHAP 1
const URL_TESTIMONI_APP = "https://script.google.com/macros/s/AKfycbx1ab6VAhwyHn2sx6tY2WqgMGIS6xuNNQihk3MeLSxhLQUogtSPN3mXnZY2VftbrsW6/exec";

// 1. Fungsi menampilkan elemen kartu testimoni ke layar
function renderKartuTestimoni(data, posisiAtas = true) {
  const grid = document.getElementById("daftar-kartu-testimoni");
  if (!grid) return null;

  const inisial = (data.nama || "U")
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const card = document.createElement("div");
  card.className = "testimoni-card";
  card.innerHTML = `
    <div class="testimoni-rating">${data.rating || "⭐⭐⭐⭐⭐"}</div>
    <p class="testimoni-quote">"${data.pesan || ""}"</p>
    <div class="testimoni-user">
      <div class="testimoni-avatar" style="background: linear-gradient(135deg, #1976d2, #0d47a1);">${inisial}</div>
      <div class="testimoni-info">
        <h4>${data.nama}</h4>
        <span>${data.sekolah || "Siswa"}</span>
      </div>
    </div>
  `;

  if (posisiAtas) {
    grid.prepend(card);
  } else {
    grid.appendChild(card);
  }

  return card;
}

// 2. Fungsi memuat testimoni dari Spreadsheet secara Online
async function muatTestimoniOnline() {
  const grid = document.getElementById("daftar-kartu-testimoni");
  if (!grid) return;

  try {
    const res = await fetch(URL_TESTIMONI_APP);
    if (!res.ok) throw new Error("Gagal mengambil testimoni dari server");

    const dataOnline = await res.json();

    if (Array.isArray(dataOnline) && dataOnline.length > 0) {
      // Bersihkan kartu bawaan lama agar tidak dobel
      grid.innerHTML = "";

      // Tampilkan dari yang paling baru (urutan terbalik)
      dataOnline.reverse().forEach((item) => {
        renderKartuTestimoni(item, false);
      });

      // Cadangkan ke cache lokal
      localStorage.setItem("antiremed_testimoni_cache", JSON.stringify(dataOnline));
    }
  } catch (err) {
    console.warn("Koneksi online gagal, memuat cache lokal...", err);
    // Fallback: muat dari cache lokal jika internet lambat / offline
    const cache = localStorage.getItem("antiremed_testimoni_cache");
    if (cache) {
      grid.innerHTML = "";
      JSON.parse(cache).forEach((item) => renderKartuTestimoni(item, false));
    }
  }
}

// 3. Inisialisasi Form & Tombol
document.addEventListener("DOMContentLoaded", () => {
  // Ambil testimoni terbaru dari spreadsheet begitu halaman web dimuat
  muatTestimoniOnline();

  const btnBuka = document.getElementById("btn-buka-form-testi");
  const btnTutup = document.getElementById("btn-tutup-form-testi");
  const formBox = document.getElementById("kotak-form-testimoni");
  const form = document.getElementById("form-testimoni");

  if (!btnBuka || !formBox || !form) return;

  // Buka Form
  btnBuka.addEventListener("click", () => {
    formBox.style.display = "block";
    btnBuka.style.display = "none";

    if (window.loggedInNama) {
      document.getElementById("testi-nama").value = window.loggedInNama;
    }
    const asalSekolah = document.getElementById("sekolah")?.value;
    if (asalSekolah) {
      document.getElementById("testi-sekolah").value = asalSekolah;
    }
  });

  // Tutup Form
  btnTutup.addEventListener("click", () => {
    formBox.style.display = "none";
    btnBuka.style.display = "inline-flex";
  });

  // Kirim Testimoni ke Spreadsheet
  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const submitBtn = form.querySelector('button[type="submit"]');
    const teksAsli = submitBtn.innerHTML;

    const dataBaru = {
      nama: document.getElementById("testi-nama").value.trim(),
      sekolah: document.getElementById("testi-sekolah").value.trim(),
      rating: document.getElementById("testi-rating").value,
      pesan: document.getElementById("testi-pesan").value.trim()
    };

    if (!dataBaru.nama || !dataBaru.pesan) {
      alert("Harap isi nama dan pesan testimoni!");
      return;
    }

    // Ubah status tombol saat mengirim
    submitBtn.disabled = true;
    submitBtn.innerHTML = "⏳ Mengirim...";

    try {
      // Kirim via POST ke Google Apps Script
      await fetch(URL_TESTIMONI_APP, {
        method: "POST",
        mode: "no-cors", // Menghindari kendala CORS pada Apps Script
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(dataBaru)
      });

      // Tampilkan langsung di layar pengguna saat itu juga
      const cardBaru = renderKartuTestimoni(dataBaru, true);
      cardBaru.style.border = "2px solid #00c853";

      alert("✅ Testimoni Anda berhasil dikirim dan tersimpan di database!");

      // Reset form & tutup
      form.reset();
      formBox.style.display = "none";
      btnBuka.style.display = "inline-flex";

      cardBaru.scrollIntoView({ behavior: "smooth", block: "center" });
    } catch (err) {
      console.error(err);
      alert("⚠️ Gagal mengirim online. Testimoni hanya disimpan sementara di perangkat ini.");
      renderKartuTestimoni(dataBaru, true);
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = teksAsli;
    }
  });
  
});
// =========================================================================
// FITUR BARCODE QRIS SESUAI NOMINAL TOTAL PEMBAYARAN
// =========================================================================
document.addEventListener("click", function (e) {
  // Cek apakah yang diklik adalah item metode pembayaran
  const itemMetode = e.target.closest(".metode-item");
  if (!itemMetode) return;

  // 1. Ambil nama metode yang diklik (QRIS, DANA, GOPAY, TRANSFER, dll)
  const teksMetode = itemMetode.textContent.trim();
  const metodeUpper = teksMetode.toUpperCase();

  // 2. Ambil nilai total dari halaman konfirmasi sebelumnya
  const elemenTotalKonfirmasi = document.getElementById("konfirmasi-total-bayar");
  const teksTotal = elemenTotalKonfirmasi ? elemenTotalKonfirmasi.textContent.trim() : "Rp 0";
  
  // Ambil nominal angka murni (misal: "Rp 75.000" -> 75000)
  const nominalAngka = parseInt(teksTotal.replace(/[^\d]/g, ""), 10) || 0;

  // 3. Masukkan data ke halaman detail pembayaran
  const elMetodeDetail = document.getElementById("detail-metode-bayar");
  const elTotalDetail = document.getElementById("detail-total-bayar");
  if (elMetodeDetail) elMetodeDetail.textContent = teksMetode;
  if (elTotalDetail) elTotalDetail.textContent = teksTotal;

  const boxQRIS = document.getElementById("box-qris-dinamis");
  const boxBank = document.getElementById("box-transfer-bank");
  const imgQRIS = document.getElementById("gambar-qris");

  // 4. Jika memilih QRIS -> Tampilkan Barcode QRIS dengan nilai nominal tersebut
  if (metodeUpper.includes("QRIS")) {
    if (boxQRIS) boxQRIS.style.display = "block";
    if (boxBank) boxBank.style.display = "none";

    if (imgQRIS) {
      // Buat data payload QRIS yang memuat nominal tagihan
      const dataQR = `QRIS-BIMBEL-ANTIREMED|TAGIHAN:${nominalAngka}|TOTAL:${teksTotal}|OSDIRWAN-OSMAN`;
      
      // Mengambil gambar QR Code otomatis sesuai nilai nominal
      imgQRIS.src = `https://api.qrserver.com/v1/create-qr-code/?size=250x250&margin=8&data=${encodeURIComponent(dataQR)}`;
    }
  } else {
    // Jika memilih Transfer Bank / Lainnya -> Tampilkan no rekening
    if (boxQRIS) boxQRIS.style.display = "none";
    if (boxBank) boxBank.style.display = "block";
  }

  // 5. Pindah ke halaman detail pembayaran
  document.querySelectorAll(".halaman, .halaman-konten, #identity-form").forEach(el => {
    el.style.display = "none";
  });

  const pageDetail = document.getElementById("detail-pembayaran-page");
  if (pageDetail) {
    pageDetail.style.display = "block";
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
});
// ==============================================================
// 🟢 TEMPELKAN KODE TOMBOL LEADERBOARD DI SINI (PALING BAWAH):
// ==============================================================
document.addEventListener("DOMContentLoaded", () => {
  const btnLeaderboard = document.getElementById("btn-kembali-leaderboard");
  if (btnLeaderboard) {
    btnLeaderboard.addEventListener("click", () => {
      window.tampilkanHalaman("beranda");
    });
  }
});
