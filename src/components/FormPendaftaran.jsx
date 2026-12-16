import { useState } from "react";
import { supabase } from "../lib/supabaseClient";
import "./FormPendaftaran.css";
import html2pdf from "html2pdf.js";

const dataAwal = {
  nama_lengkap: "",
  tempat_lahir: "",
  tanggal_lahir: "",
  jenis_kelamin: "",
  agama: "",
  alamat: "",
  nomor_hp: "",
  email: "",
  pangkalan: "",
  nomor_gudep: "",
  kwarran: "",
  jabatan_pramuka: "",
  golongan_dibina: "",
  pendidikan_terakhir: "",
  nama_ketua_mabigus: "",
  wa_pembina: "",
  bersedia_mengikuti: false,
  menyetujui_penggunaan_data: false,
  nama_pemilik_rekening: "",
  nama_bank_pengirim: "",
  tanggal_pembayaran: "",
  nominal_pembayaran: "2000000",
  metode_pembayaran: "",
};

const tahapan = [
  "Identitas Peserta",
  "Data Kepramukaan",
  "Data Administrasi",
  "Rincian Pembayaran",
  "Konfirmasi Data",
];

const NOMOR_WA_PANITIA = "6281297277822";
const BIAYA_PENDAFTARAN = 2000000;

function formatRupiah(angka) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(angka) || 0);
}

function formatTanggal(tanggal) {
  if (!tanggal) return "-";

  return new Date(`${tanggal}T00:00:00`).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

export default function FormPendaftaran() {
  const [form, setForm] = useState(dataAwal);
  const [tahap, setTahap] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [nomorRegistrasi, setNomorRegistrasi] = useState("");
  const [waktuPendaftaran, setWaktuPendaftaran] = useState("");

  function handleChange(e) {
    const { name, value, type, checked } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  }

  function validasiTahap() {
    setError("");

    const wajib = [
      [
        "nama_lengkap",
        "tempat_lahir",
        "tanggal_lahir",
        "jenis_kelamin",
        "agama",
        "alamat",
        "nomor_hp",
      ],
      [
        "pangkalan",
        "nomor_gudep",
        "kwarran",
        "jabatan_pramuka",
        "golongan_dibina",
        "pendidikan_terakhir",
      ],
      [
        "nama_ketua_mabigus",
        "wa_pembina",
      ],
      [
        "nama_pemilik_rekening",
        "nama_bank_pengirim",
        "tanggal_pembayaran",
        "nominal_pembayaran",
        "metode_pembayaran",
      ],
      [],
    ];

    const kolomKosong = wajib[tahap].filter(
      (kolom) => !String(form[kolom] ?? "").trim()
    );

    if (kolomKosong.length > 0) {
      setError("Masih ada kolom wajib yang belum diisi. Silakan periksa kembali.");
      return false;
    }

    if (tahap === 0 && form.email.trim()) {
      const polaEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

      if (!polaEmail.test(form.email.trim())) {
        setError("Format email belum benar.");
        return false;
      }
    }

    if (tahap === 2) {
      if (!form.bersedia_mengikuti || !form.menyetujui_penggunaan_data) {
        setError("Kedua pernyataan persetujuan wajib dicentang.");
        return false;
      }
    }

    if (tahap === 3) {
      if (Number(form.nominal_pembayaran) !== BIAYA_PENDAFTARAN) {
        setError("Nominal pembayaran harus tepat Rp2.000.000.");
        return false;
      }

      if (
        !/^\d{4}-\d{2}-\d{2}$/.test(form.tanggal_pembayaran)
      ) {
        setError("Tanggal pembayaran tidak valid.");
        return false;
      }
    }

    return true;
  }

  function lanjutTahap() {
    if (!validasiTahap()) return;

    setTahap((prev) => Math.min(prev + 1, 4));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function kembaliTahap() {
    setError("");
    setTahap((prev) => Math.max(prev - 1, 0));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function kirimPendaftaran() {
    if (loading) return;

    setError("");

    if (!form.bersedia_mengikuti || !form.menyetujui_penggunaan_data) {
      setError("Persetujuan peserta belum lengkap.");
      setTahap(2);
      return;
    }

    if (Number(form.nominal_pembayaran) !== BIAYA_PENDAFTARAN) {
      setError("Nominal pembayaran harus tepat Rp2.000.000.");
      setTahap(3);
      return;
    }

    setLoading(true);

    try {
      const dataKirim = {
        ...form,
        nama_lengkap: form.nama_lengkap.trim(),
        tempat_lahir: form.tempat_lahir.trim(),
        alamat: form.alamat.trim(),
        nomor_hp: form.nomor_hp.trim(),
        email: form.email.trim(),
        pangkalan: form.pangkalan.trim(),
        nomor_gudep: form.nomor_gudep.trim(),
        kwarran: form.kwarran.trim(),
        jabatan_pramuka: form.jabatan_pramuka.trim(),
        pendidikan_terakhir: form.pendidikan_terakhir.trim(),
        nama_ketua_mabigus: form.nama_ketua_mabigus.trim(),
        wa_pembina: form.wa_pembina.trim(),
        nama_pemilik_rekening: form.nama_pemilik_rekening.trim(),
        nama_bank_pengirim: form.nama_bank_pengirim.trim(),
        nominal_pembayaran: Number(form.nominal_pembayaran),
      };

      const { data, error: rpcError } = await supabase.rpc(
        "daftar_peserta_kmd",
        { p_data: dataKirim }
      );

      if (rpcError) throw rpcError;

      setNomorRegistrasi(data);
      setWaktuPendaftaran(
  new Date().toLocaleString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).replace(" pukul ", " pukul ")
);
    } catch (err) {
      console.error("Pendaftaran gagal:", err);
      setError(
        err.message || "Pendaftaran gagal. Silakan periksa data dan coba kembali."
      );
    } finally {
      setLoading(false);
    }
  }

  function kirimWhatsApp() {
    const pesan = `Halo Panitia KMD, saya ${form.nama_lengkap} dengan nomor pendaftaran ${nomorRegistrasi}. Saya ingin mengirim bukti pembayaran KMD 2026.`;
    const url = `https://wa.me/${NOMOR_WA_PANITIA}?text=${encodeURIComponent(pesan)}`;

    window.open(url, "_blank", "noopener,noreferrer");
  }

  function cetakBukti() {
    const elemen = document.getElementById("bukti-kmd");

    if (!elemen) {
      alert("Bukti pendaftaran tidak ditemukan.");
      return;
    }

    const namaFile = `Bukti-Pendaftaran-KMD-${nomorRegistrasi}.pdf`;

    const opsi = {
      margin: [12, 12, 12, 12],
      filename: namaFile,
      image: {
        type: "jpeg",
        quality: 0.98,
      },
      html2canvas: {
        scale: 2,
        useCORS: true,
        backgroundColor: "#ffffff",
        logging: false,
      },
      jsPDF: {
        unit: "mm",
        format: "a4",
        orientation: "portrait",
      },
      pagebreak: {
        mode: ["avoid-all", "css", "legacy"],
      },
    };

    html2pdf()
      .set(opsi)
      .from(elemen)
      .save()
      .catch((err) => {
        console.error("Gagal membuat PDF:", err);
        alert("PDF belum berhasil dibuat. Silakan coba kembali.");
      });
  }

  function barisKonfirmasi(label, nilai) {
    return (
      <div className="konfirmasi-row" key={label}>
        <span>{label}</span>
        <strong>{nilai || "-"}</strong>
      </div>
    );
  }

  
if (nomorRegistrasi) {
  return (
    <section className="form-kmd hasil-pendaftaran">
      <div className="hasil-header">
        <div className="hasil-icon">✓</div>
        <span className="form-kmd-label">PENDAFTARAN TERSIMPAN</span>
        <h2>Pendaftaran berhasil!</h2>
      </div>

      <div className="status-verifikasi">
        <strong>MENUNGGU VERIFIKASI</strong>
        <span>
          Data pendaftaran dan pembayaran Anda tersimpan.
          Status pembayaran MENUNGGU VERIFIKASI hingga diperiksa
          panitia. Simpan bukti pendaftaran Anda.
        </span>
      </div>

      <p className="catatan-whatsapp">
        Tekan tombol WhatsApp di bawah, lalu lampirkan foto atau PDF
        bukti transfer secara manual setelah percakapan terbuka.
        Menekan tombol saja tidak berarti bukti sudah diterima panitia.
      </p>

      <div className="bukti-elektronik" id="bukti-kmd">
        <div className="bukti-judul">
          <span>GERAKAN PRAMUKA</span>
          <h2>Bukti Pendaftaran E-KMD 2026</h2>
          <p>Kursus Mahir Dasar Kwarran Cikarang Utara 2026</p>
        </div>

        <div className="bukti-detail">
          {barisKonfirmasi("Nama peserta", form.nama_lengkap)}

          {barisKonfirmasi(
            "Nomor pendaftaran",
            nomorRegistrasi
          )}

          {barisKonfirmasi(
            "Kegiatan",
            "Kursus Mahir Dasar (KMD) Kwarran Cikarang Utara 2026"
          )}

          {barisKonfirmasi(
            "Biaya",
            "Rp2.000.000 / peserta"
          )}

          {barisKonfirmasi(
            "Status pembayaran",
            "MENUNGGU VERIFIKASI"
          )}

          {barisKonfirmasi(
            "Bukti pembayaran",
            "Harus dikirim manual melalui WhatsApp 081297277822 kepada panitia."
          )}

          {barisKonfirmasi(
            "Waktu pengiriman",
            waktuPendaftaran
          )}
        </div>

        <div className="bukti-catatan">
          Simpan bukti pendaftaran ini sebagai tanda bahwa
          data Anda telah dikirim kepada panitia KMD 2026.
        </div>
      </div>

      <div className="aksi-bukti no-print">
        <button
          type="button"
          className="tombol-whatsapp"
          onClick={kirimWhatsApp}
        >
          KIRIM BUKTI PEMBAYARAN VIA WHATSAPP
        </button>

        <button
          type="button"
          className="tombol-cetak"
          onClick={cetakBukti}
        >
          Cetak Bukti
        </button>
      </div>
    </section>
  );
}


  return (
    <section className="form-kmd">
      <div className="form-kmd-header">
        <span className="form-kmd-label">PENDAFTARAN PESERTA</span>
        <h2>Formulir E-KMD 2026</h2>
        <p>Kursus Mahir Dasar Gerakan Pramuka Kabupaten Bekasi</p>
        <p>Terbuka untuk seluruh Kwartir Ranting di Kabupaten Bekasi.</p>
      </div>

      <div className="progress-kmd">
        <div className="progress-info">
          <strong>Tahap {tahap + 1} dari 5</strong>
          <span>{Math.round(((tahap + 1) / 5) * 100)}%</span>
        </div>
        <div className="progress-track">
          <div
            className="progress-fill"
            style={{ width: `${((tahap + 1) / 5) * 100}%` }}
          />
        </div>
        <div className="progress-labels">
          {tahapan.map((nama, index) => (
            <span
              key={nama}
              className={index <= tahap ? "aktif" : ""}
            >
              {index + 1}
            </span>
          ))}
        </div>
        <h3 className="judul-tahap">{tahapan[tahap]}</h3>
      </div>

      {error && (
        <div className="pesan gagal" role="alert">
          {error}
        </div>
      )}

      {tahap === 0 && (
        <div className="isi-tahap">
          <p className="deskripsi-tahap">
            Lengkapi informasi dasar Anda sesuai data yang benar.
          </p>

          <label>Nama lengkap *</label>
          <input name="nama_lengkap" value={form.nama_lengkap} onChange={handleChange} placeholder="Masukkan nama lengkap" />

          <div className="form-grid">
            <div>
              <label>Tempat lahir *</label>
              <input name="tempat_lahir" value={form.tempat_lahir} onChange={handleChange} placeholder="Kota tempat lahir" />
            </div>
            <div>
              <label>Tanggal lahir *</label>
              <input type="date" name="tanggal_lahir" value={form.tanggal_lahir} onChange={handleChange} />
            </div>
          </div>

          <label>Jenis kelamin *</label>
          <select name="jenis_kelamin" value={form.jenis_kelamin} onChange={handleChange}>
            <option value="">Pilih jenis kelamin</option>
            <option value="Laki-laki">Laki-laki</option>
            <option value="Perempuan">Perempuan</option>
          </select>

          <label>Agama *</label>
          <select name="agama" value={form.agama} onChange={handleChange}>
            <option value="">Pilih agama</option>
            <option value="Islam">Islam</option>
            <option value="Kristen">Kristen</option>
            <option value="Katolik">Katolik</option>
            <option value="Hindu">Hindu</option>
            <option value="Buddha">Buddha</option>
            <option value="Khonghucu">Khonghucu</option>
            <option value="Lainnya">Lainnya</option>
          </select>

          <label>Alamat lengkap *</label>
          <textarea name="alamat" value={form.alamat} onChange={handleChange} rows="3" placeholder="Masukkan alamat lengkap" />

          <label>Nomor WhatsApp *</label>
          <input type="tel" name="nomor_hp" value={form.nomor_hp} onChange={handleChange} placeholder="Contoh: 081234567890" />

          <label>Email (opsional)</label>
          <input type="email" name="email" value={form.email} onChange={handleChange} placeholder="Masukkan email jika ada" />
        </div>
      )}

      {tahap === 1 && (
        <div className="isi-tahap">
          <p className="deskripsi-tahap">
            Isi informasi kepramukaan Anda.
          </p>

          <label>Nama pangkalan *</label>
          <input name="pangkalan" value={form.pangkalan} onChange={handleChange} placeholder="Nama sekolah atau pangkalan" />

          <label>Nomor Gugus Depan *</label>
          <input name="nomor_gudep" value={form.nomor_gudep} onChange={handleChange} placeholder="Masukkan nomor Gugus Depan" />

          <label>Kwartir Ranting *</label>
          <input name="kwarran" value={form.kwarran} onChange={handleChange} placeholder="Ketik nama Kwarran Anda" />

          <label>Jabatan dalam Gerakan Pramuka *</label>
          <input name="jabatan_pramuka" value={form.jabatan_pramuka} onChange={handleChange} placeholder="Contoh: Pembina, Mabigus, Andalan" />

          <label>Golongan yang dibina *</label>
          <select name="golongan_dibina" value={form.golongan_dibina} onChange={handleChange}>
            <option value="">Pilih golongan</option>
            <option value="Siaga">Siaga</option>
            <option value="Penggalang">Penggalang</option>
            <option value="Penegak">Penegak</option>
            <option value="Pandega">Pandega</option>
          </select>

          <label>Pendidikan terakhir *</label>
          <input name="pendidikan_terakhir" value={form.pendidikan_terakhir} onChange={handleChange} placeholder="Contoh: SMA, D3, S1, S2" />
        </div>
      )}

      {tahap === 2 && (
        <div className="isi-tahap">
          <p className="deskripsi-tahap">
            Lengkapi data administrasi dan persetujuan.
          </p>

          <label>Nama Ketua Mabigus / Kepala Sekolah *</label>
          <input name="nama_ketua_mabigus" value={form.nama_ketua_mabigus} onChange={handleChange} placeholder="Masukkan nama Ketua Mabigus / Kepala Sekolah" />

          <label>Nomor WhatsApp pembina *</label>
          <input type="tel" name="wa_pembina" value={form.wa_pembina} onChange={handleChange} placeholder="Masukkan nomor WhatsApp pembina" />

          <div className="persetujuan-kmd">
            <label className="check-kmd">
              <input
                type="checkbox"
                name="bersedia_mengikuti"
                checked={form.bersedia_mengikuti}
                onChange={handleChange}
              />
              <span>
                Saya bersedia mengikuti seluruh rangkaian kegiatan KMD 2026. *
              </span>
            </label>

            <label className="check-kmd">
              <input
                type="checkbox"
                name="menyetujui_penggunaan_data"
                checked={form.menyetujui_penggunaan_data}
                onChange={handleChange}
              />
              <span>
                Saya menyatakan data yang diisi benar dan menyetujui
                penggunaannya oleh panitia untuk keperluan pendaftaran kegiatan. *
              </span>
            </label>
          </div>
        </div>
      )}

      {tahap === 3 && (
        <div className="isi-tahap">
          <p className="deskripsi-tahap">
            Isi rincian pembayaran. Bukti dikirim manual lewat WhatsApp
            setelah pendaftaran tersimpan.
          </p>

          <div className="informasi-biaya">
            <strong>Biaya pendaftaran wajib dibayar lunas</strong>
            <b>{formatRupiah(BIAYA_PENDAFTARAN)} per peserta</b>
            <span>
              Untuk informasi pembayaran, hubungi panitia melalui WhatsApp
              081297277822.
            </span>
          </div>

          <label>Nama pemilik rekening pengirim *</label>
          <input name="nama_pemilik_rekening" value={form.nama_pemilik_rekening} onChange={handleChange} placeholder="Nama pemilik rekening" />

          <label>Nama bank pengirim *</label>
          <input name="nama_bank_pengirim" value={form.nama_bank_pengirim} onChange={handleChange} placeholder="Contoh: BSI, BRI, BNI, Mandiri" />

          <label>Tanggal pembayaran *</label>
          <input type="date" name="tanggal_pembayaran" value={form.tanggal_pembayaran} onChange={handleChange} />

          <label>Nominal pembayaran (Rp) *</label>
          <input
            type="number"
            name="nominal_pembayaran"
            value={form.nominal_pembayaran}
            onChange={handleChange}
            min="0"
          />

          <p className="peringatan-nominal">
            Harus tepat Rp2.000.000. Jika nominal berbeda, hubungi panitia
            di WhatsApp 081297277822.
          </p>

          <label>Metode pembayaran *</label>
          <select name="metode_pembayaran" value={form.metode_pembayaran} onChange={handleChange}>
            <option value="">Pilih metode</option>
            <option value="Transfer Bank">Transfer Bank</option>
            <option value="Tunai">Tunai</option>
          </select>

          <div className="catatan-pembayaran">
            Setelah pendaftaran tersimpan, kirim foto atau PDF bukti transfer
            secara manual melalui WhatsApp panitia 081297277822. Bukti belum
            dianggap diterima sebelum Anda melampirkannya dalam percakapan.
          </div>
        </div>
      )}

      {tahap === 4 && (
        <div className="isi-tahap">
          <p className="deskripsi-tahap">
            Periksa kembali seluruh informasi sebelum mengirim. Ringkasan ini
            hanya tampil di perangkat Anda dan tidak menampilkan nomor
            identitas pemerintah.
          </p>

          <div className="kelompok-konfirmasi">
            <h4>Identitas Peserta</h4>
            {barisKonfirmasi("Nama lengkap", form.nama_lengkap)}
            {barisKonfirmasi("Tempat lahir", form.tempat_lahir)}
            {barisKonfirmasi("Tanggal lahir", formatTanggal(form.tanggal_lahir))}
            {barisKonfirmasi("Jenis kelamin", form.jenis_kelamin)}
            {barisKonfirmasi("Agama", form.agama)}
            {barisKonfirmasi("Alamat lengkap", form.alamat)}
            {barisKonfirmasi("WhatsApp", form.nomor_hp)}
            {barisKonfirmasi("Email", form.email || "Tidak diisi")}
          </div>

          <div className="kelompok-konfirmasi">
            <h4>Data Kepramukaan</h4>
            {barisKonfirmasi("Pangkalan", form.pangkalan)}
            {barisKonfirmasi("Nomor Gugus Depan", form.nomor_gudep)}
            {barisKonfirmasi("Kwartir Ranting", form.kwarran)}
            {barisKonfirmasi("Jabatan", form.jabatan_pramuka)}
            {barisKonfirmasi("Golongan dibina", form.golongan_dibina)}
            {barisKonfirmasi("Pendidikan terakhir", form.pendidikan_terakhir)}
          </div>

          <div className="kelompok-konfirmasi">
            <h4>Data Administrasi</h4>
            {barisKonfirmasi("Ketua Mabigus / Kepala Sekolah", form.nama_ketua_mabigus)}
            {barisKonfirmasi("WhatsApp pembina", form.wa_pembina)}
            {barisKonfirmasi("Kesediaan dan persetujuan", "Disetujui")}
          </div>

          <div className="kelompok-konfirmasi">
            <h4>Rincian Pembayaran</h4>
            {barisKonfirmasi("Pemilik rekening pengirim", form.nama_pemilik_rekening)}
            {barisKonfirmasi("Nama bank pengirim", form.nama_bank_pengirim)}
            {barisKonfirmasi("Tanggal pembayaran", formatTanggal(form.tanggal_pembayaran))}
            {barisKonfirmasi("Metode pembayaran", form.metode_pembayaran)}
            {barisKonfirmasi("Nominal pembayaran", formatRupiah(form.nominal_pembayaran))}
            {barisKonfirmasi("Bukti pembayaran", "Akan dikirim manual melalui WhatsApp")}
            {barisKonfirmasi("Status", "MENUNGGU VERIFIKASI")}
          </div>

          <div className="catatan-pembayaran">
            Pastikan semua data sudah benar. Setelah dikirim, data akan
            tersimpan dan menunggu pemeriksaan panitia.
          </div>
        </div>
      )}

      <div className="navigasi-form no-print">
        {tahap > 0 && (
          <button
            type="button"
            className="tombol-kembali"
            onClick={kembaliTahap}
            disabled={loading}
          >
            Kembali
          </button>
        )}

        {tahap < 4 ? (
          <button
            type="button"
            className="tombol-lanjut"
            onClick={lanjutTahap}
          >
            Lanjut →
          </button>
        ) : (
          <button
            type="button"
            className="tombol-kirim"
            onClick={kirimPendaftaran}
            disabled={loading}
          >
            {loading ? "Menyimpan Pendaftaran..." : "Kirim Pendaftaran"}
          </button>
        )}
      </div>
    </section>
  );
}
