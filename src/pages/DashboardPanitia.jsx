
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";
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
        </div>

        <button className="sidebar-logout" onClick={handleLogout}>
          ↪ Keluar
        </button>
      </aside>

      <main className="dashboard-main">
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
                : "Verifikasi Pembayaran"}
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

        {activeMenu === "dashboard" ? (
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
