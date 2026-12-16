
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";
import "./LoginPanitia.css";

function LoginPanitia() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [pesan, setPesan] = useState("");

  async function handleLogin(e) {
    e.preventDefault();
    setPesan("");
    setLoading(true);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;

      const { data: profil, error: profilError } = await supabase
        .from("profil_panitia")
        .select("id, nama_lengkap, jabatan")
        .eq("id", data.user.id)
        .maybeSingle();

      if (profilError) throw profilError;

      if (!profil) {
        await supabase.auth.signOut();
        throw new Error("Akun ini tidak terdaftar sebagai panitia.");
      }

      navigate("/panitia/dashboard", { replace: true });
    } catch (error) {
      setPesan(error.message || "Login gagal. Periksa kembali akun Anda.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-panitia-page">
      <div className="login-panitia-card">
        <div className="login-panitia-logo">⚜</div>

        <span className="login-panitia-eyebrow">
          GERAKAN PRAMUKA KWARTIR RANTING CIKARANG UTARA
        </span>

        <h1>Login Panitia</h1>
        <p className="login-panitia-description">
          Silakan masuk menggunakan akun resmi panitia KMD.
        </p>

        <form onSubmit={handleLogin}>
          <label>Email Panitia</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Masukkan email"
            required
          />

          <label>Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Masukkan password"
            required
          />

          {pesan && <div className="login-panitia-error">{pesan}</div>}

          <button type="submit" disabled={loading}>
            {loading ? "Memeriksa akun..." : "Masuk ke Dashboard"}
          </button>
        </form>

        <button
          className="login-panitia-back"
          type="button"
          onClick={() => navigate("/")}
        >
          ← Kembali ke halaman pendaftaran
        </button>
      </div>
    </div>
  );
}

export default LoginPanitia;
