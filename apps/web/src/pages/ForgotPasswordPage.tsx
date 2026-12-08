
import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, Mail, Leaf, CheckCircle2 } from "lucide-react";
import { motion } from "framer-motion";

import "../styles/auth.css";
import { apiRequest } from "../services/api";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!email.trim()) {
      setMessage("Please enter your registered email address.");
      return;
    }

    setSubmitting(true);
    try {
      await apiRequest("/auth/forgot-password", {
        method: "POST",
        body: { email: email.trim() },
        retryOnAuth: false,
      });
      setMessage("");
      setSubmitted(true);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to request password reset.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="auth-page">
      {/* LEFT BRANDING */}
      <section className="auth-visual">
        <Link to="/" className="auth-brand">
          <span className="auth-brand-name">Amma's</span>
          <span className="auth-brand-subtitle">
            FOODS & PICKLES
          </span>
        </Link>

        <div className="auth-visual-content">
          <span className="auth-eyebrow">
            <Leaf size={15} />
            MADE WITH LOVE
          </span>

          <h1>
            A little help
            <br />
            getting back home.
          </h1>

          <p>
            Your favourite homemade flavours are waiting.
            Let's help you get back into your account.
          </p>
        </div>

        <span className="auth-visual-footer">
          HOMEMADE • AUTHENTIC • HEARTFELT
        </span>
      </section>

      {/* RIGHT FORM */}
      <section className="auth-form-section">
        <div className="auth-form-wrapper">
          <Link to="/" className="auth-mobile-brand">
            Amma's
            <span>Foods & Pickles</span>
          </Link>

          <motion.div
            className="auth-form-content"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
          >
            {submitted ? (
              /* SUCCESS STATE */
              <div className="forgot-success">
                <div className="forgot-success-icon">
                  <CheckCircle2 size={34} />
                </div>

                <span className="auth-overline">
                  REQUEST RECEIVED
                </span>

                <h2>Check your inbox.</h2>

                <p className="auth-description">
                  If an account exists with{" "}
                  <strong>{email}</strong>, password-reset
                  instructions will be sent to that address.
                </p>

                <p className="forgot-success-note">
                  Please also check your Spam or Junk folder.
                </p>

                <Link to="/login" className="auth-submit forgot-back-button">
                  <ArrowLeft size={17} />
                  Back to sign in
                </Link>
              </div>
            ) : (
              <>
                <span className="auth-overline">
                  ACCOUNT RECOVERY
                </span>

                <h2>Forgot your password?</h2>

                <p className="auth-description">
                  No worries. Enter the email address linked
                  to your account and we'll help you reset
                  your password.
                </p>

                <form
                  className="auth-form"
                  onSubmit={handleSubmit}
                >
                  <div className="auth-field">
                    <label htmlFor="recovery-email">
                      Email address
                    </label>

                    <div className="forgot-email-wrapper">
                      <Mail size={18} />

                      <input
                        id="recovery-email"
                        type="email"
                        placeholder="Enter your registered email"
                        value={email}
                        onChange={(event) => {
                          setEmail(event.target.value);
                          setMessage("");
                        }}
                        autoComplete="email"
                        required
                      />
                    </div>
                  </div>

                  {message && (
                    <p className="auth-info-message" role="alert">
                      {message}
                    </p>
                  )}

                  <button type="submit" className="auth-submit" disabled={submitting}>
                    {submitting ? "Sending…" : "Send reset instructions"}
                    <ArrowRight size={18} />
                  </button>
                </form>

                <p className="auth-switch">
                  Remembered your password?{" "}
                  <Link to="/login">Sign in</Link>
                </p>

                <div className="auth-divider">
                  <span>OR</span>
                </div>

                <Link to="/" className="auth-back-link">
                  Continue exploring our store
                </Link>
              </>
            )}
          </motion.div>

          <p className="auth-copyright">
            © {new Date().getFullYear()} Amma's Foods & Pickles
          </p>
        </div>
      </section>
    </main>
  );
}
