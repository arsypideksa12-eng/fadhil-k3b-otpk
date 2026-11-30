import React, { useState } from 'react';
import {
  Container as ContainerIcon,
  Eye,
  EyeOff,
  Lock,
  Mail,
  User,
  AlertCircle,
  ArrowRight,
  KeyRound,
  ExternalLink,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { DEMO_ACCOUNT, FIREBASE_PROJECT_ID } from '../lib/firebase';

export function LoginPage() {
  const { loginWithEmail, loginDemoAccount, registerWithEmail } = useAuth();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [providerDisabledNotice, setProviderDisabledNotice] = useState(false);
  const [imageError, setImageError] = useState(false);

  const handleAuthError = (err: unknown) => {
    const code = (err as { code?: string })?.code || '';
    if (code === 'auth/operation-not-allowed') {
      setProviderDisabledNotice(true);
      setErrorMsg(
        'Provider Email/Password belum diaktifkan pada Firebase Console proyek ini. Aktifkan Email/Password terlebih dahulu agar akun demo dan admin dapat login.'
      );
    } else if (
      code === 'auth/invalid-credential' ||
      code === 'auth/wrong-password' ||
      code === 'auth/user-not-found'
    ) {
      setErrorMsg('Username/Email atau Password tidak sesuai.');
    } else if (code === 'auth/email-already-in-use') {
      setErrorMsg('Username/Email tersebut sudah terdaftar. Silakan masuk melalui tab Masuk Admin.');
    } else if (code === 'auth/invalid-email') {
      setErrorMsg('Format username atau alamat email tidak valid.');
    } else if (code === 'auth/too-many-requests') {
      setErrorMsg('Terlalu banyak percobaan login. Silakan tunggu beberapa saat.');
    } else {
      setErrorMsg((err as Error)?.message || 'Gagal melakukan autentikasi.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setProviderDisabledNotice(false);

    if (!identifier.trim() || !password) {
      setErrorMsg('Harap isi Username/Email dan Password admin.');
      return;
    }

    if (password.length < 6) {
      setErrorMsg('Password minimal 6 karakter.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        await loginWithEmail(identifier, password);
      } else {
        await registerWithEmail(identifier, password, displayName || 'Admin Terminal');
      }
    } catch (err: unknown) {
      handleAuthError(err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleFillDemo = () => {
    setMode('login');
    setIdentifier(DEMO_ACCOUNT.username);
    setPassword(DEMO_ACCOUNT.password);
    setErrorMsg(null);
    setProviderDisabledNotice(false);
  };

  const handleDemoLogin = async () => {
    setMode('login');
    setIdentifier(DEMO_ACCOUNT.username);
    setPassword(DEMO_ACCOUNT.password);
    setErrorMsg(null);
    setProviderDisabledNotice(false);
    setSubmitting(true);
    try {
      await loginDemoAccount();
    } catch (err: unknown) {
      handleAuthError(err);
    } finally {
      setSubmitting(false);
    }
  };

  const providersConsoleUrl = `https://console.firebase.google.com/project/${FIREBASE_PROJECT_ID}/authentication/providers`;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Left Architectural Visual Panel */}
      <div className="relative lg:w-1/2 xl:w-[54%] min-h-[260px] lg:min-h-screen bg-slate-900 overflow-hidden flex flex-col justify-between">
        {!imageError ? (
          <img
            src="/src/assets/images/port_container_terminal_1796047862253.jpg"
            alt="Operasional terminal peti kemas dan gantry crane di pelabuhan"
            referrerPolicy="no-referrer"
            onError={() => setImageError(true)}
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-sky-950 to-slate-900" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-slate-950/35" />

        <div className="relative z-10 p-8 lg:p-12 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-sky-600 text-white flex items-center justify-center shrink-0">
            <ContainerIcon className="w-5 h-5" />
          </div>
          <span className="font-display text-lg font-bold tracking-tight text-white">
            TerminalOps
          </span>
        </div>

        <div className="relative z-10 p-8 lg:p-12 max-w-xl">
          <h1 className="font-display text-3xl lg:text-4xl font-semibold text-white tracking-tight leading-tight text-balance">
            Kendali Operasional Terminal Peti Kemas Terpadu
          </h1>
          <p className="mt-4 text-sm lg:text-base text-slate-200 leading-relaxed">
            Kelola Master Kapal, Blok Lapangan Penumpukan, Inventaris Peti Kemas, Transaksi Gate &amp; Bongkar Muat, serta Laporan Operasional dengan sinkronisasi real-time antar perangkat.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3 text-xs text-slate-300">
            <span>Master Data</span>
            <span aria-hidden="true">·</span>
            <span>Transaksi Gate &amp; Yard</span>
            <span aria-hidden="true">·</span>
            <span>Laporan &amp; Ekspor CSV</span>
            <span aria-hidden="true">·</span>
            <span>Sinkronisasi Real-Time</span>
          </div>
        </div>
      </div>

      {/* Right Admin Login Form Panel */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10 lg:p-14 bg-white">
        <div className="w-full max-w-md">
          <div>
            <h2 className="font-display text-2xl font-semibold text-slate-900 tracking-tight">
              {mode === 'login' ? 'Login Admin Terminal' : 'Registrasi Admin Baru'}
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              {mode === 'login'
                ? 'Masuk dengan username/email dan password atau gunakan akun demo.'
                : 'Buat akun admin baru dengan username/email dan password.'}
            </p>
          </div>

          {/* Segmented Auth Mode Control */}
          <div className="mt-6 grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setErrorMsg(null);
                setProviderDisabledNotice(false);
              }}
              className={`py-2 px-3 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                mode === 'login'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Masuk Admin
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setErrorMsg(null);
                setProviderDisabledNotice(false);
              }}
              className={`py-2 px-3 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                mode === 'register'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Daftar Admin Baru
            </button>
          </div>

          {errorMsg && (
            <div className="mt-5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 space-y-2.5">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span className="leading-relaxed">{errorMsg}</span>
              </div>
              {providerDisabledNotice && (
                <div className="pl-6 text-[11px] text-red-700 space-y-1.5 leading-relaxed">
                  <p className="font-semibold">Langkah mengaktifkan Email/Password (10 detik):</p>
                  <p>1. Buka Firebase Console Authentication proyek <span className="font-mono">{FIREBASE_PROJECT_ID}</span>.</p>
                  <p>2. Klik <strong>Add new provider</strong> &rarr; pilih <strong>Email/Password</strong> &rarr; aktifkan <strong>Enable</strong> &rarr; klik <strong>Save</strong>.</p>
                  <p>3. Kembali ke halaman ini lalu klik <strong>Masuk Akun Demo</strong>.</p>
                  <a
                    href={providersConsoleUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-red-800 underline hover:text-red-950 pt-0.5"
                  >
                    Buka Pengaturan Authentication Firebase
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === 'register' && (
              <div>
                <label htmlFor="admin-name" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Nama Lengkap Admin
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="admin-name"
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Contoh: Budi Santoso"
                    className="w-full pl-9 pr-3 py-2.5 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600/20 focus:border-sky-600"
                  />
                </div>
              </div>
            )}

            <div>
              <label htmlFor="admin-identifier" className="block text-xs font-medium text-slate-700 mb-1.5">
                Username atau Email Admin
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="admin-identifier"
                  type="text"
                  autoComplete="username"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="admin atau admin@terminalops.id"
                  className="w-full pl-9 pr-3 py-2.5 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600/20 focus:border-sky-600"
                />
              </div>
            </div>

            <div>
              <label htmlFor="admin-password" className="block text-xs font-medium text-slate-700 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password"
                  className="w-full pl-9 pr-10 py-2.5 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600/20 focus:border-sky-600"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-sky-700 rounded-lg hover:bg-sky-800 transition-colors disabled:opacity-60 cursor-pointer"
            >
              <span>
                {submitting
                  ? 'Memproses...'
                  : mode === 'login'
                  ? 'Masuk ke Konsol Terminal'
                  : 'Buat Akun Admin'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Demo Admin Account Box */}
          <div className="mt-6 p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                <KeyRound className="w-4 h-4 text-sky-700 shrink-0" />
                <span>Akun Demo Admin</span>
              </div>
              <button
                type="button"
                onClick={handleFillDemo}
                className="text-xs font-medium text-sky-700 hover:text-sky-800 cursor-pointer"
              >
                Isi Form
              </button>
            </div>

            <div className="mt-3 space-y-1.5 text-xs text-slate-600">
              <div className="flex items-center justify-between gap-2">
                <span>Username / Email</span>
                <span className="font-mono font-medium text-slate-900">
                  {DEMO_ACCOUNT.username} ({DEMO_ACCOUNT.email})
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span>Password</span>
                <span className="font-mono font-medium text-slate-900">{DEMO_ACCOUNT.password}</span>
              </div>
            </div>

            <button
              type="button"
              disabled={submitting}
              onClick={handleDemoLogin}
              className="mt-3.5 w-full flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-slate-900 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors disabled:opacity-60 cursor-pointer"
            >
              <span>{submitting ? 'Memproses...' : 'Masuk Langsung dengan Akun Demo'}</span>
            </button>
          </div>

          <p className="mt-5 text-xs text-slate-500 text-center leading-relaxed">
            Gunakan akun demo yang sama di laptop maupun ponsel untuk melihat sinkronisasi data real-time antar perangkat.
          </p>
        </div>
      </div>
    </div>
  );
}
