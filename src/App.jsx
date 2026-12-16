
import './App.css'
import FormPendaftaran from "./components/FormPendaftaran";
import { Routes, Route, Link } from "react-router-dom";
import { useState } from "react";
import LoginPanitia from "./pages/LoginPanitia";
import DashboardPanitia from "./pages/DashboardPanitia";

function Beranda() {
  const [menuTerbuka, setMenuTerbuka] = useState(false);

  const tutupMenu = () => {
    setMenuTerbuka(false);
  };

  return (
    <div className="app">

      {/* TOMBOL MENU UNTUK HP */}
      <button
        className="mobile-menu-toggle"
        type="button"
        onClick={() => setMenuTerbuka(!menuTerbuka)}
        aria-label={menuTerbuka ? "Tutup menu" : "Buka menu"}
        aria-expanded={menuTerbuka}
      >
        {menuTerbuka ? "✕" : "☰"}
      </button>

      {/* LATAR BELAKANG MENU MOBILE */}
      <div
        className={`sidebar-overlay ${menuTerbuka ? "show" : ""}`}
        onClick={tutupMenu}
        aria-hidden="true"
      />

      {/* SIDEBAR KIRI */}
      <aside className={`sidebar ${menuTerbuka ? "sidebar-open" : ""}`}>

        <a
          href="#beranda"
          className="sidebar-brand"
          onClick={tutupMenu}
        >
          <div className="brand-logo">⚜</div>

          <div className="sidebar-brand-text">
            <strong>E-KMD 2026</strong>
            <span>KWARRAN CIKARANG UTARA</span>
          </div>
        </a>

        <div className="sidebar-caption">
          MENU UTAMA
        </div>

        <nav className="sidebar-nav">
          <a href="#beranda" onClick={tutupMenu}>
            <span>⌂</span>
            Beranda
          </a>

          <a href="#informasi" onClick={tutupMenu}>
            <span>▣</span>
            Informasi Kegiatan
          </a>

          <a href="#pendaftaran" onClick={tutupMenu}>
            <span>✎</span>
            Pendaftaran
          </a>

          <a href="#kontak" onClick={tutupMenu}>
            <span>☎</span>
            Hubungi Panitia
          </a>
        </nav>

        <div className="sidebar-bottom">
          <p>Butuh bantuan pendaftaran?</p>

          <a
            href="https://wa.me/6281297277822"
            target="_blank"
            rel="noreferrer"
            className="sidebar-whatsapp"
          >
            WhatsApp Panitia
          </a>

          <Link
            to="/panitia/login"
            onClick={tutupMenu}
            className="sidebar-login"
          >
            Login Panitia
          </Link>
        </div>

        <div className="sidebar-copyright">
          © 2026 E-KMD
        </div>

      </aside>

      {/* KONTEN UTAMA */}
      <main className="main-content">

        {/* BERANDA */}
        <section className="hero" id="beranda">
          <div className="hero-content">

            <span className="eyebrow">
              KWARTIR RANTING GERAKAN PRAMUKA CIKARANG UTARA
            </span>

            <h1>
              KURSUS MAHIR
              <span>DASAR</span>
            </h1>

            <h2 className="hero-subtitle">
              KWARRAN CIKARANG UTARA 2026
            </h2>

            <p className="hero-description">
              Langkah awal menjadi pembina yang terampil, tangguh,
              dan berdampak. Daftarkan diri Anda untuk Kursus Mahir
              Dasar Kwarran Cikarang Utara 2026.
            </p>

            <div className="hero-actions">
              <a href="#pendaftaran" className="primary-button">
                DAFTAR SEKARANG →
              </a>

              <a href="#informasi" className="secondary-button">
                Lihat Informasi
              </a>
            </div>

            <div className="hero-note">
              <span className="status-dot"></span>
              Pendaftaran peserta KMD Tahun 2026
            </div>

          </div>

          <div className="hero-visual">
            <div className="visual-circle">
              <div className="visual-inner">
                <span className="scout-symbol">⚜</span>
                <strong>E-KMD</strong>
                <strong>2026</strong>
                <span className="visual-caption">
                  SIAP MEMBINA
                </span>
              </div>
            </div>

            <div className="floating-card">
              <span>🎓</span>
              <div>
                <strong>Calon Pembina</strong>
                <small>Pramuka Indonesia</small>
              </div>
            </div>
          </div>
        </section>

        {/* INFORMASI KEGIATAN */}
        <section className="section information" id="informasi">

          <div className="section-heading">
            <span className="eyebrow">
              TENTANG KEGIATAN
            </span>

            <h2>
              Persiapkan Langkah Pengabdian Anda
            </h2>

            <p>
              Kursus Mahir Dasar (KMD) Kwarran Cikarang Utara 2026
              diselenggarakan dalam rangkaian pembelajaran indoor
              dan outdoor.
            </p>
          </div>

          <div className="activity-grid">

            <article className="activity-card">
              <div className="activity-icon">🏫</div>

              <span className="activity-label">
                PEMBELAJARAN INDOOR
              </span>

              <h3>Kegiatan Indoor</h3>

              <strong>26, 27, 28 Desember 2026</strong>

              <p>SDN Mekarmukti 06</p>
            </article>

            <article className="activity-card">
              <div className="activity-icon">🏕️</div>

              <span className="activity-label">
                PEMBELAJARAN OUTDOOR
              </span>

              <h3>Kegiatan Outdoor</h3>

              <strong>29, 30, 31 Desember 2026</strong>

              <p>Kaliwungu KIIC Karawang</p>
            </article>

            <article className="activity-card deadline-card">
              <div className="activity-icon">📅</div>

              <span className="activity-label">
                BATAS PENDAFTARAN
              </span>

              <h3>Segera Daftarkan Diri</h3>

              <strong>23 Desember 2026</strong>

              <p>
                Pastikan formulir terkirim sebelum batas pendaftaran.
              </p>
            </article>

          </div>

          <div className="event-details">

            <div>
              <span>PENYELENGGARA</span>
              <strong>Panitia KMD Kwarran Cikarang Utara</strong>
            </div>

            <div>
              <span>BIAYA PESERTA</span>
              <strong>Rp2.000.000 / orang</strong>
            </div>

          </div>

        </section>

        {/* PENDAFTARAN */}
        <section className="registration" id="pendaftaran">

          <div className="registration-heading">
            <span className="eyebrow">
              PENDAFTARAN PESERTA
            </span>

            <h2>
              Mulai Perjalanan KMD Anda.
            </h2>

            <p>
              Isi data secara lengkap dan teliti. Periksa kembali
              ringkasan sebelum mengirim pendaftaran.
            </p>
          </div>

        </section>

        {/* FORMULIR PENDAFTARAN */}
        <div className="registration-form">
          <FormPendaftaran />
        </div>

        {/* HUBUNGI PANITIA */}
        <section className="contact-section" id="kontak">

          <div className="contact-icon">💬</div>

          <span className="eyebrow">
            LAYANAN INFORMASI
          </span>

          <h2>
            Ada Pertanyaan tentang Pendaftaran?
          </h2>

          <p>
            Panitia KMD Kwarran Cikarang Utara siap membantu
            informasi kegiatan dan proses pembayaran.
          </p>

          <div className="contact-card">
            <span>WHATSAPP PANITIA</span>

            <strong>081297277822</strong>

            <a
              href="https://wa.me/6281297277822"
              target="_blank"
              rel="noreferrer"
              className="whatsapp-button"
            >
              Mulai Percakapan →
            </a>
          </div>

        </section>

        {/* FOOTER */}
        <footer className="footer">

          <div className="footer-brand">
            <div className="brand-logo">⚜</div>

            <div>
              <strong>E-KMD 2026</strong>
              <span>KWARRAN CIKARANG UTARA</span>
            </div>
          </div>

          <p>
            © 2026 Sistem Pendaftaran KMD Kwarran Cikarang Utara.
          </p>

        </footer>

      </main>
    </div>
  );
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<Beranda />} />
      <Route path="/panitia/login" element={<LoginPanitia />} />
      <Route path="/panitia/dashboard" element={<DashboardPanitia />} />
    </Routes>
  );
}

export default App;
