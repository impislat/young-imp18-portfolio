"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function AdminLogin() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setError("");
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim().toLowerCase(),
      options: { emailRedirectTo: `${window.location.origin}/auth/callback`, shouldCreateUser: false },
    });
    if (error) setError(error.message);
    else setSent(true);
    setBusy(false);
  }

  return <main className="admin-shell">
    <a className="wordmark" href="/">YI<span>18</span></a>
    <section className="login-card">
      <span className="section-index">[ PRIVATE AREA ]</span>
      <h1>Вход<br/><em>в студию.</em></h1>
      {sent ? <p className="admin-muted">Ссылка для входа отправлена на {email}. Открой письмо и перейди по ссылке.</p> :
        <form onSubmit={submit} className="admin-form">
          <label htmlFor="email">EMAIL ВЛАДЕЛЬЦА</label>
          <input id="email" type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com" />
          <button disabled={busy}>{busy ? "ОТПРАВЛЯЮ..." : "ПОЛУЧИТЬ ССЫЛКУ ДЛЯ ВХОДА ↗"}</button>
          {error && <p className="admin-error">{error}</p>}
        </form>}
      <a className="back-link" href="/">← На главную</a>
    </section>
  </main>;
}
