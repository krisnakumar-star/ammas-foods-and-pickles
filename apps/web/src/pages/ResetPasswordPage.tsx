import { useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { apiRequest } from "../services/api";
import "../styles/auth.css";

export default function ResetPasswordPage() {
  const [params] = useSearchParams();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [message, setMessage] = useState("");
  const [complete, setComplete] = useState(false);
  const [saving, setSaving] = useState(false);
  const token = params.get("token") || "";

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage("");
    if (!token) return setMessage("This reset link is missing its token. Request a new link.");
    if (password.length < 8) return setMessage("Password must contain at least 8 characters.");
    if (password !== confirmation) return setMessage("The passwords do not match.");
    setSaving(true);
    try {
      await apiRequest("/auth/reset-password", {
        method: "POST",
        body: { token, newPassword: password },
        retryOnAuth: false,
      });
      setComplete(true);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to reset your password.");
    } finally {
      setSaving(false);
    }
  };

  return <main className="auth-page"><section className="auth-form-section"><div className="auth-form-wrapper">
    <div className="auth-form-content"><span className="auth-overline">ACCOUNT RECOVERY</span><h2>Reset your password.</h2>
      {complete ? <><p className="auth-description">Your password has been reset. Sign in with your new password.</p><Link to="/login" className="auth-submit">Back to sign in</Link></> : <form className="auth-form" onSubmit={submit}>
        <div className="auth-field"><label htmlFor="new-password">New password</label><input id="new-password" type="password" minLength={8} autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} required /></div>
        <div className="auth-field"><label htmlFor="confirm-password">Confirm password</label><input id="confirm-password" type="password" minLength={8} autoComplete="new-password" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} required /></div>
        {message && <p className="auth-info-message" role="alert">{message}</p>}
        <button type="submit" className="auth-submit" disabled={saving}>{saving ? "Saving…" : "Reset password"}</button>
      </form>}
    </div>
  </div></section></main>;
}
