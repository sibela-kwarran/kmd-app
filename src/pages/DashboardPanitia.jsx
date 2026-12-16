
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";
import * as XLSX from "xlsx";
import "./DashboardPanitia.css";

function DashboardPanitia() {
  const navigate = useNavigate();

  const [namaPanitia, setNamaPanitia] = useState("");
  const [userId, setUserId] = useState("");
  const [dataPeserta, setDataPeserta] = useState([]);
  const [pesertaDipilih, setPesertaDipilih] = useState(null);
  const [pencarian, setPencarian] = useState("");
  const [filterStatus, setFilterStatus] = useState("semua");
  const [loading, setLoading] = useState(true);
  const [pesan, setPesan] = useState("");
  const [proses, setProses] = useState(false);
  const [activeMenu, setActiveMenu] = useState("dashboard");

  const ambilDataPeserta = useCallback(async () => {
    const { data, error } = await supabase
      .from("pendaftaran")
      .select(`
        id,
        peserta_id,
        status,
        catatan_panitia,
        tanggal_daftar,
        diverifikasi_oleh,
        bersedia_mengikuti,
        menyetujui_penggunaan_data,
        nama_pemilik_rekening,
        nama_bank_pengirim,
        tanggal_pembayaran,
        nominal_pembayaran,
        metode_pembayaran,
        status_pembayaran,
        peserta (
          id,
          nomor_registrasi,
          nama_lengkap,
          tempat_lahir,
          tanggal_lahir,
          jenis_kelamin,
          agama,
          alamat,
          nomor_hp,
          email,
          pekerjaan,
          pangkalan,
          kwarran,
          golongan,
          nomor_gudep,
          jabatan_pramuka,
          golongan_dibina,
          pendidikan_terakhir,
          nama_ketua_mabigus,
          wa_pembina
        )
      `)
      .order("tanggal_daftar", { ascending: false });

    if (error) throw error;
    setDataPeserta(data || []);
  }, []);

  useEffect(() => {
    async function periksaAkses() {
      try {
        const {
          data: { user },
          error,
        } = await supabase.auth.getUser();

        if (error || !user) {
          navigate("/panitia/login", { replace: true });
          return;
        }

        const { data: profil, error: profilError } = await supabase
          .from("profil_panitia")
          .select("nama_lengkap, jabatan")
          .eq("id", user.id)
          .maybeSingle();

        if (profilError || !profil) {
          await supabase.auth.signOut();
          navigate("/panitia/login", { replace: true });
          return;
        }

        setUserId(user.id);
        setNamaPanitia(profil.nama_lengkap || "Panitia");
        await ambilDataPeserta();
      } catch (error) {
        setPesan(error.message || "Gagal mengambil data peserta.");
      } finally {
        setLoading(false);
      }
    }

    periksaAkses();
  }, [navigate, ambilDataPeserta]);

  async function handleLogout() {
    await supabase.auth.signOut();
    navigate("/panitia/login", { replace: true });
  }

  async function ubahStatus(id, perubahan) {
    const konfirmasi = window.confirm(
      "Apakah Anda yakin ingin mengubah status data ini?"
    );

    if (!konfirmasi) return;

    setProses(true);
    setPesan("");

    try {
      const { error } = await supabase
        .from("pendaftaran")
        .update({
          ...perubahan,
          diverifikasi_oleh: userId,
        })
        .eq("id", id);

      if (error) throw error;

      await ambilDataPeserta();

      const { data: terbaru, error: errorTerbaru } = await supabase
        .from("pendaftaran")
        .select(`
          id,
          peserta_id,
          status,
          catatan_panitia,
          tanggal_daftar,
          nama_pemilik_rekening,
          nama_bank_pengirim,
          tanggal_pembayaran,
          nominal_pembayaran,
          metode_pembayaran,
          status_pembayaran,
          peserta (
            id,
            nomor_registrasi,
            nama_lengkap,
            tempat_lahir,
            tanggal_lahir,
            jenis_kelamin,
            agama,
            alamat,
            nomor_hp,
            email,
            pekerjaan,
            pangkalan,
            kwarran,
            golongan,
            nomor_gudep,
            jabatan_pramuka,
            golongan_dibina,
            pendidikan_terakhir,
            nama_ketua_mabigus,
            wa_pembina
          )
        `)
        .eq("id", id)
        .single();

      if (errorTerbaru) throw errorTerbaru;

      setPesertaDipilih(terbaru);
      setPesan("Status pendaftaran berhasil diperbarui.");
    } catch (error) {
      setPesan(error.message || "Gagal memperbarui status.");
    } finally {
      setProses(false);
    }
  }

  const dataTerfilter = dataPeserta.filter((item) => {
    const peserta = item.peserta || {};
    const kata = pencarian.toLowerCase();

    const cocokPencarian =
      (peserta.nama_lengkap || "").toLowerCase().includes(kata) ||
      (peserta.nomor_registrasi || "").toLowerCase().includes(kata) ||
      (peserta.kwarran || "").toLowerCase().includes(kata) ||
      (peserta.pangkalan || "").toLowerCase().includes(kata);

    const cocokStatus =
      filterStatus === "semua" ||
      item.status_pembayaran === filterStatus;

    return cocokPencarian && cocokStatus;
  });

  const totalPeserta = dataPeserta.length;

  const menunggu = dataPeserta.filter(
    (item) => item.status_pembayaran === "menunggu_verifikasi"
  ).length;

  const terverifikasi = dataPeserta.filter(
    (item) => item.status_pembayaran === "terverifikasi"
  ).length;

  const ditolak = dataPeserta.filter(
    (item) =>
      item.status_pembayaran === "ditolak" ||
      item.status === "ditolak"
  ).length;

  function formatTanggal(tanggal) {
    if (!tanggal) return "-";

    return new Date(tanggal).toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  }

  function unduhLaporanExcel() {
    const barisExcel = dataTerfilter.map((item, index) => ({
      "No.": index + 1,
      "Nomor Registrasi": item.peserta?.nomor_registrasi || "-",
      "Nama Lengkap": item.peserta?.nama_lengkap || "-",
      "Tempat Lahir": item.peserta?.tempat_lahir || "-",
      "Tanggal Lahir": item.peserta?.tanggal_lahir || "-",
      "Jenis Kelamin": item.peserta?.jenis_kelamin || "-",
      "Agama": item.peserta?.agama || "-",
      "Alamat": item.peserta?.alamat || "-",
      "Nomor WhatsApp": item.peserta?.nomor_hp || "-",
      "Pangkalan": item.peserta?.pangkalan || "-",
      "Kwarran": item.peserta?.kwarran || "-",
      "Golongan": item.peserta?.golongan || "-",
      "Nomor Gudep": item.peserta?.nomor_gudep || "-",
      "Jabatan Pramuka": item.peserta?.jabatan_pramuka || "-",
      "Golongan Dibina": item.peserta?.golongan_dibina || "-",
      "Pendidikan Terakhir": item.peserta?.pendidikan_terakhir || "-",
      "Ketua Mabigus": item.peserta?.nama_ketua_mabigus || "-",
      "WhatsApp Pembina": item.peserta?.wa_pembina || "-",
      "Tanggal Daftar": item.tanggal_daftar ? new Date(item.tanggal_daftar).toLocaleString("id-ID") : "-",
      "Status Pendaftaran": labelStatus(item.status),
      "Nama Pemilik Rekening": item.nama_pemilik_rekening || "-",
      "Bank Pengirim": item.nama_bank_pengirim || "-",
      "Tanggal Pembayaran": item.tanggal_pembayaran || "-",
      "Nominal Pembayaran": Number(item.nominal_pembayaran || 0),
      "Metode Pembayaran": item.metode_pembayaran || "-",
      "Status Pembayaran": labelStatus(item.status_pembayaran),
    }));

    const lembar = XLSX.utils.json_to_sheet(barisExcel);
    lembar["!cols"] = Object.keys(barisExcel[0] || { "Data": "" }).map((judul) => ({ wch: Math.min(Math.max(judul.length + 4, 16), 32) }));
    const buku = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(buku, lembar, "Data Peserta");

    const ringkasan = [
      { "Keterangan": "LAPORAN DATA PESERTA E-KMD 2026", "Jumlah": "" },
      { "Keterangan": "Kwarran Cikarang Utara", "Jumlah": "" },
      { "Keterangan": "Tanggal Unduh", "Jumlah": new Date().toLocaleString("id-ID") },
      { "Keterangan": "Filter Status Pembayaran", "Jumlah": filterStatus === "semua" ? "Semua Status" : labelStatus(filterStatus) },
      { "Keterangan": "Total Peserta", "Jumlah": dataTerfilter.length },
      { "Keterangan": "Menunggu Verifikasi", "Jumlah": dataTerfilter.filter((item) => item.status_pembayaran === "menunggu_verifikasi").length },
      { "Keterangan": "Terverifikasi", "Jumlah": dataTerfilter.filter((item) => item.status_pembayaran === "terverifikasi").length },
      { "Keterangan": "Ditolak", "Jumlah": dataTerfilter.filter((item) => item.status_pembayaran === "ditolak" || item.status === "ditolak").length },
    ];
    const lembarRingkasan = XLSX.utils.json_to_sheet(ringkasan);
    lembarRingkasan["!cols"] = [{ wch: 32 }, { wch: 28 }];
    XLSX.utils.book_append_sheet(buku, lembarRingkasan, "Ringkasan");

    const tanggal = new Date().toISOString().slice(0, 10);
    XLSX.writeFile(buku, `Laporan_Peserta_E-KMD_2026_${tanggal}.xlsx`);
  }

  function formatRupiah(nominal) {
    return Number(nominal || 0).toLocaleString("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    });
  }

  function labelStatus(status) {
    const daftar = {
      menunggu_verifikasi: "Menunggu Verifikasi",
      terverifikasi: "Terverifikasi",
      ditolak: "Ditolak",
      menunggu: "Menunggu",
      diterima: "Diterima",
    };

    return daftar[status] || status || "-";
  }

  if (loading) {
    return (
      <div className="dashboard-loading">
        Memuat Dashboard Panitia...
      </div>
    );
  }

  return (
    <div className="dashboard-panitia">
      <aside className="dashboard-sidebar">
        <div className="dashboard-brand">
          <div className="dashboard-logo">⚜</div>
          <div>
            <strong>PANITIA KMD</strong>
            <span>KWARTIR RANTING CIKARANG UTARA</span>
          </div>
        </div>

        <div className="sidebar-menu">
          <span className="sidebar-label">MENU UTAMA</span>

          <button
            className={`sidebar-menu-item sidebar-menu-button ${
              activeMenu === "dashboard" ? "active" : ""
            }`}
            onClick={() => setActiveMenu("dashboard")}
          >
            ▦ Dashboard
          </button>

          <button
            className={`sidebar-menu-item sidebar-menu-button ${
              activeMenu === "peserta" ? "active" : ""
            }`}
            onClick={() => {
              setFilterStatus("semua");
              setActiveMenu("peserta");
            }}
          >
            ♙ Data Peserta
          </button>

          <button
            className={`sidebar-menu-item sidebar-menu-button ${
              activeMenu === "verifikasi" ? "active" : ""
            }`}
            onClick={() => {
              setFilterStatus("menunggu_verifikasi");
              setActiveMenu("verifikasi");
            }}
          >
            ✓ Verifikasi Pembayaran
          </button>
 
          <button
            className={`sidebar-menu-item sidebar-menu-button ${
              activeMenu === "laporan" ? "active" : ""
            }`}
            onClick={() => {
              setPencarian("");
              setFilterStatus("semua");
              setActiveMenu("laporan");
            }}
          >
            ▤ Laporan Data Peserta
          </button>
        </div>

        <button className="sidebar-logout" onClick={handleLogout}>
          ↪ Keluar
        </button>
      </aside>

      <main className="dashboard-main">
        <style>{`
          .print-only { display: none; }
          .laporan-actions { display: flex; gap: 8px; flex-wrap: wrap; }
          .laporan-ringkasan {
            display: flex;
            flex-wrap: wrap;
            gap: 18px;
            padding: 14px 0;
            color: #425348;
            font-size: 13px;
          }
          @media print {
            @page { size: landscape; margin: 12mm; }
            body * { visibility: hidden !important; }
            .laporan-print-area, .laporan-print-area * {
              visibility: visible !important;
            }
            .laporan-print-area {
              position: absolute !important;
              inset: 0 auto auto 0 !important;
              width: 100% !important;
              padding: 0 !important;
              margin: 0 !important;
              box-shadow: none !important;
              background: #fff !important;
            }
            .print-only { display: block !important; }
            .no-print, .dashboard-sidebar, .dashboard-header,
            .dashboard-message, .detail-overlay { display: none !important; }
            .laporan-print-heading { text-align: center; margin-bottom: 18px; }
            .laporan-print-heading h1 { font-size: 18px; margin: 0 0 5px; }
            .laporan-print-heading p { margin: 3px 0; font-size: 11px; }
            .laporan-print-area .dashboard-table-wrap { overflow: visible !important; }
            .laporan-table { width: 100% !important; border-collapse: collapse !important; font-size: 9px !important; }
            .laporan-table th, .laporan-table td {
              border: 1px solid #555 !important;
              padding: 5px !important;
              color: #111 !important;
              white-space: normal !important;
            }
            .laporan-table th { background: #eee !important; }
            .laporan-ringkasan { font-size: 10px; }
          }
        `}</style>
        <header className="dashboard-header">
          <div>
            <span className="dashboard-eyebrow">
              SISTEM INFORMASI PENDAFTARAN KMD
            </span>
            <h1>
              {activeMenu === "dashboard"
                ? "Dashboard Panitia"
                : activeMenu === "peserta"
                ? "Data Peserta"
                : activeMenu === "verifikasi"
                ? "Verifikasi Pembayaran"
                : "Laporan Data Peserta"}
            </h1>
            <p>Pengelolaan Peserta Kursus Mahir Dasar</p>
          </div>

          <div className="dashboard-user">
            <div className="dashboard-avatar">P</div>
            <div>
              <strong>{namaPanitia}</strong>
              <span>Administrator Panitia</span>
            </div>
          </div>
        </header>

        {pesan && (
          <div className="dashboard-message">
            {pesan}
            <button onClick={() => setPesan("")}>×</button>
          </div>
        )}

        {activeMenu === "laporan" ? (
          <section className="dashboard-table-section laporan-print-area" id="laporan-peserta">
            <div className="print-only laporan-print-heading">
              <h1>LAPORAN DATA PESERTA E-KMD 2026</h1>
              <p>KWARTIR RANTING CIKARANG UTARA</p>
              <p>Dicetak: {new Date().toLocaleString("id-ID")}</p>
            </div>

            <div className="table-heading no-print">
              <div>
                <h2>Laporan Data Peserta</h2>
                <p>Rekapitulasi seluruh peserta yang telah terdaftar pada E-KMD 2026.</p>
              </div>
              <div className="laporan-actions">
                <button
                  className="refresh-button"
                  onClick={unduhLaporanExcel}
                  disabled={dataTerfilter.length === 0}
                >
                  ↓ Unduh Excel
                </button>
                <button
                  className="refresh-button"
                  onClick={() => window.print()}
                >
                  ▣ Cetak Laporan
                </button>
                <button
                  className="refresh-button"
                  onClick={() => {
                    setLoading(true);
                    ambilDataPeserta()
                      .catch((error) => setPesan(error.message))
                      .finally(() => setLoading(false));
                  }}
                >
                  ↻ Muat Ulang
                </button>
              </div>
            </div>

            <div className="table-tools no-print">
              <input
                type="search"
                placeholder="Cari nama, nomor registrasi, Kwarran, pangkalan..."
                value={pencarian}
                onChange={(e) => setPencarian(e.target.value)}
              />
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
              >
                <option value="semua">Semua Status Pembayaran</option>
                <option value="menunggu_verifikasi">Menunggu Verifikasi</option>
                <option value="terverifikasi">Terverifikasi</option>
                <option value="ditolak">Ditolak</option>
              </select>
            </div>

            <div className="laporan-ringkasan">
              <strong>Total data: {dataTerfilter.length} peserta</strong>
              <span>Menunggu: {dataTerfilter.filter((item) => item.status_pembayaran === "menunggu_verifikasi").length}</span>
              <span>Terverifikasi: {dataTerfilter.filter((item) => item.status_pembayaran === "terverifikasi").length}</span>
              <span>Ditolak: {dataTerfilter.filter((item) => item.status_pembayaran === "ditolak" || item.status === "ditolak").length}</span>
            </div>

            <div className="dashboard-table-wrap">
              <table className="dashboard-table laporan-table">
                <thead>
                  <tr>
                    <th>No.</th>
                    <th>Nomor Registrasi</th>
                    <th>Nama Peserta</th>
                    <th>Kwarran</th>
                    <th>Pangkalan</th>
                    <th>WhatsApp</th>
                    <th>Tanggal Daftar</th>
                    <th>Status Pendaftaran</th>
                    <th>Status Pembayaran</th>
                  </tr>
                </thead>
                <tbody>
                  {dataTerfilter.length === 0 ? (
                    <tr>
                      <td colSpan="9" className="table-empty">
                        Belum ada data peserta yang ditemukan.
                      </td>
                    </tr>
                  ) : (
                    dataTerfilter.map((item, index) => (
                      <tr key={item.id}>
                        <td>{index + 1}</td>
                        <td><strong>{item.peserta?.nomor_registrasi || "-"}</strong></td>
                        <td>{item.peserta?.nama_lengkap || "-"}</td>
                        <td>{item.peserta?.kwarran || "-"}</td>
                        <td>{item.peserta?.pangkalan || "-"}</td>
                        <td>{item.peserta?.nomor_hp || "-"}</td>
                        <td>{formatTanggal(item.tanggal_daftar)}</td>
                        <td>{labelStatus(item.status)}</td>
                        <td>{labelStatus(item.status_pembayaran)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="table-footer no-print">
              Menampilkan {dataTerfilter.length} dari {totalPeserta} pendaftar.
            </div>
          </section>
        ) : activeMenu === "dashboard" ? (
          <>
            <section className="dashboard-welcome" id="dashboard-ringkasan">
              <div>
                <h2>Selamat Datang, {namaPanitia}!</h2>
                <p>
                  Berikut ringkasan data pendaftaran peserta KMD Kwarran Cikarang Utara.
                </p>
              </div>
              <div className="welcome-symbol">⚜</div>
            </section>

            <section className="dashboard-statistics">
              <article className="stat-card">
                <span className="stat-icon">♙</span>
                <div>
                  <span>Total Pendaftar</span>
                  <strong>{totalPeserta}</strong>
                </div>
              </article>

              <article className="stat-card waiting">
                <span className="stat-icon">◷</span>
                <div>
                  <span>Menunggu Verifikasi</span>
                  <strong>{menunggu}</strong>
                </div>
              </article>

              <article className="stat-card verified">
                <span className="stat-icon">✓</span>
                <div>
                  <span>Pembayaran Terverifikasi</span>
                  <strong>{terverifikasi}</strong>
                </div>
              </article>

              <article className="stat-card rejected">
                <span className="stat-icon">×</span>
                <div>
                  <span>Ditolak</span>
                  <strong>{ditolak}</strong>
                </div>
              </article>
            </section>
          </>
        ) : (
          <section className="dashboard-table-section" id="data-peserta">
            <div className="table-heading">
              <div>
                <h2>
                  {activeMenu === "verifikasi"
                    ? "Verifikasi Pembayaran Peserta"
                    : "Data Pendaftaran Peserta"}
                </h2>
                <p>
                  {activeMenu === "verifikasi"
                    ? "Periksa pembayaran peserta yang masih menunggu verifikasi."
                    : "Daftar seluruh peserta yang masuk ke sistem pendaftaran KMD."}
                </p>
              </div>

              <button
                className="refresh-button"
                onClick={() => {
                  setLoading(true);
                  ambilDataPeserta()
                    .catch((error) => setPesan(error.message))
                    .finally(() => setLoading(false));
                }}
              >
                ↻ Muat Ulang
              </button>
            </div>

            <div className="table-tools">
              <input
                type="search"
                placeholder="Cari nama, nomor registrasi, Kwarran..."
                value={pencarian}
                onChange={(e) => setPencarian(e.target.value)}
              />

              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
              >
                <option value="semua">Semua Pembayaran</option>
                <option value="menunggu_verifikasi">Menunggu Verifikasi</option>
                <option value="terverifikasi">Terverifikasi</option>
                <option value="ditolak">Ditolak</option>
              </select>
            </div>

            <div className="dashboard-table-wrap">
              <table className="dashboard-table">
                <thead>
                  <tr>
                    <th>No.</th>
                    <th>Nomor Registrasi</th>
                    <th>Nama Peserta</th>
                    <th>Kwarran</th>
                    <th>Tanggal Daftar</th>
                    <th>Pembayaran</th>
                    <th>Pendaftaran</th>
                    <th>Aksi</th>
                  </tr>
                </thead>

                <tbody>
                  {dataTerfilter.length === 0 ? (
                    <tr>
                      <td colSpan="8" className="table-empty">
                        Belum ada data peserta yang ditemukan.
                      </td>
                    </tr>
                  ) : (
                    dataTerfilter.map((item, index) => (
                      <tr key={item.id}>
                        <td>{index + 1}</td>
                        <td>
                          <strong>
                            {item.peserta?.nomor_registrasi || "-"}
                          </strong>
                        </td>
                        <td>{item.peserta?.nama_lengkap || "-"}</td>
                        <td>{item.peserta?.kwarran || "-"}</td>
                        <td>{formatTanggal(item.tanggal_daftar)}</td>
                        <td>
                          <span
                            className={`status-badge ${item.status_pembayaran}`}
                          >
                            {labelStatus(item.status_pembayaran)}
                          </span>
                        </td>
                        <td>
                          <span className={`status-badge ${item.status}`}>
                            {labelStatus(item.status)}
                          </span>
                        </td>
                        <td>
                          <button
                            className="detail-button"
                            onClick={() => setPesertaDipilih(item)}
                          >
                            Detail
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="table-footer">
              Menampilkan {dataTerfilter.length} dari {totalPeserta} pendaftar.
            </div>
          </section>
        )}

        {pesertaDipilih && (
          <div
            className="detail-overlay"
            onClick={() => setPesertaDipilih(null)}
          >
            <div
              className="detail-modal"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="detail-modal-header">
                <div>
                  <span>DETAIL PENDAFTARAN</span>
                  <h2>
                    {pesertaDipilih.peserta?.nama_lengkap || "Peserta"}
                  </h2>
                </div>
                <button onClick={() => setPesertaDipilih(null)}>×</button>
              </div>

              <div className="detail-content">
                <h3>Identitas Peserta</h3>
                <div className="detail-grid">
                  <div>
                    <span>Nomor Registrasi</span>
                    <strong>{pesertaDipilih.peserta?.nomor_registrasi || "-"}</strong>
                  </div>
                  <div>
                    <span>Tempat, Tanggal Lahir</span>
                    <strong>
                      {pesertaDipilih.peserta?.tempat_lahir || "-"},{" "}
                      {formatTanggal(pesertaDipilih.peserta?.tanggal_lahir)}
                    </strong>
                  </div>
                  <div>
                    <span>Jenis Kelamin</span>
                    <strong>{pesertaDipilih.peserta?.jenis_kelamin || "-"}</strong>
                  </div>
                  <div>
                    <span>Agama</span>
                    <strong>{pesertaDipilih.peserta?.agama || "-"}</strong>
                  </div>
                  <div>
                    <span>Nomor WhatsApp</span>
                    <strong>{pesertaDipilih.peserta?.nomor_hp || "-"}</strong>
                  </div>
                  <div>
                    <span>Email</span>
                    <strong>{pesertaDipilih.peserta?.email || "-"}</strong>
                  </div>
                  <div className="detail-full">
                    <span>Alamat</span>
                    <strong>{pesertaDipilih.peserta?.alamat || "-"}</strong>
                  </div>
                </div>

                <h3>Data Kepramukaan</h3>
                <div className="detail-grid">
                  <div>
                    <span>Pangkalan</span>
                    <strong>{pesertaDipilih.peserta?.pangkalan || "-"}</strong>
                  </div>
                  <div>
                    <span>Kwarran</span>
                    <strong>{pesertaDipilih.peserta?.kwarran || "-"}</strong>
                  </div>
                  <div>
                    <span>Nomor Gudep</span>
                    <strong>{pesertaDipilih.peserta?.nomor_gudep || "-"}</strong>
                  </div>
                  <div>
                    <span>Jabatan Pramuka</span>
                    <strong>{pesertaDipilih.peserta?.jabatan_pramuka || "-"}</strong>
                  </div>
                  <div>
                    <span>Golongan Dibina</span>
                    <strong>{pesertaDipilih.peserta?.golongan_dibina || "-"}</strong>
                  </div>
                  <div>
                    <span>Pendidikan Terakhir</span>
                    <strong>{pesertaDipilih.peserta?.pendidikan_terakhir || "-"}</strong>
                  </div>
                  <div>
                    <span>Ketua Mabigus</span>
                    <strong>{pesertaDipilih.peserta?.nama_ketua_mabigus || "-"}</strong>
                  </div>
                  <div>
                    <span>WhatsApp Mabigus</span>
                    <strong>{pesertaDipilih.peserta?.wa_mabigus || "-"}</strong>
                  </div>
                </div>

                <h3>Informasi Pembayaran</h3>
                <div className="detail-grid">
                  <div>
                    <span>Nominal</span>
                    <strong>{formatRupiah(pesertaDipilih.nominal_pembayaran)}</strong>
                  </div>
                  <div>
                    <span>Metode Pembayaran</span>
                    <strong>{pesertaDipilih.metode_pembayaran || "-"}</strong>
                  </div>
                  <div>
                    <span>Nama Pemilik Rekening</span>
                    <strong>{pesertaDipilih.nama_pemilik_rekening || "-"}</strong>
                  </div>
                  <div>
                    <span>Bank Pengirim</span>
                    <strong>{pesertaDipilih.nama_bank_pengirim || "-"}</strong>
                  </div>
                  <div>
                    <span>Tanggal Pembayaran</span>
                    <strong>{formatTanggal(pesertaDipilih.tanggal_pembayaran)}</strong>
                  </div>
                  <div>
                    <span>Status Pembayaran</span>
                    <strong>{labelStatus(pesertaDipilih.status_pembayaran)}</strong>
                  </div>
                </div>

                <div className="detail-actions">
                  <h3>Verifikasi Pembayaran</h3>
                  <p>
                    Bukti pembayaran dikirim peserta melalui WhatsApp panitia.
                    Periksa bukti tersebut sebelum mengubah status.
                  </p>

                  <button
                    className="action-verify"
                    disabled={
                      proses ||
                      pesertaDipilih.status_pembayaran === "terverifikasi"
                    }
                    onClick={() =>
                      ubahStatus(pesertaDipilih.id, {
                        status_pembayaran: "terverifikasi",
                      })
                    }
                  >
                    ✓ Verifikasi Pembayaran
                  </button>

                  <button
                    className="action-reject"
                    disabled={proses}
                    onClick={() =>
                      ubahStatus(pesertaDipilih.id, {
                        status_pembayaran: "ditolak",
                        status: "ditolak",
                      })
                    }
                  >
                    × Tolak Pembayaran
                  </button>
                </div>

                <div className="detail-registration-actions">
                  <h3>Status Pendaftaran</h3>
                  <button
                    disabled={proses}
                    onClick={() =>
                      ubahStatus(pesertaDipilih.id, {
                        status: "diterima",
                      })
                    }
                  >
                    Terima Peserta
                  </button>
                  <button
                    disabled={proses}
                    onClick={() =>
                      ubahStatus(pesertaDipilih.id, {
                        status: "ditolak",
                      })
                    }
                  >
                    Tolak Pendaftaran
                  </button>
                  <button
                    disabled={proses}
                    onClick={() =>
                      ubahStatus(pesertaDipilih.id, {
                        status: "menunggu",
                      })
                    }
                  >
                    Kembalikan ke Menunggu
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default DashboardPanitia;
