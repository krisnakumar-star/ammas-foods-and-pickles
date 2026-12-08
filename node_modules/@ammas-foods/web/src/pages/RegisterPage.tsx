
import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Eye,
  EyeOff,
  ArrowRight,
  Leaf,
  UserRound,
} from "lucide-react";
import { motion } from "framer-motion";

import { apiRequest } from "../services/api";

import "../styles/auth.css";

interface RegistrationDetails {
  name: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
}

const initialDetails: RegistrationDetails = {
  name: "",
  email: "",
  phone: "",
  password: "",
  confirmPassword: "",
};

export default function RegisterPage() {
  const [details, setDetails] =
    useState<RegistrationDetails>(initialDetails);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] =
    useState(false);

  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const location = useLocation();
  const navigate = useNavigate();

  const updateField = (
    field: keyof RegistrationDetails,
    value: string
  ) => {
    setDetails((current) => ({
      ...current,
      [field]: value,
    }));

    setMessage("");
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage("");

    const name = details.name.trim();
    const email = details.email.trim().toLowerCase();
    const phone = details.phone.trim();

    if (name.length < 2) {
      setMessage("Please enter your full name.");
      return;
    }

    if (!/^[6-9]\d{9}$/.test(phone)) {
      setMessage("Enter a valid 10-digit Indian mobile number.");
      return;
    }

    if (details.password.length < 8) {
      setMessage("Password must contain at least 8 characters.");
      return;
    }

    if (details.password !== details.confirmPassword) {
      setMessage("Your passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      await apiRequest("/auth/register", {
        method: "POST",
        body: { name, email, phone, password: details.password },
      });
      navigate("/login", {
        replace: true,
        state: { ...location.state, registrationComplete: true },
      });
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to create your account.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="auth-page auth-page-register">
      {/* LEFT BRANDING SECTION */}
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
            Bring home
            <br />
            the taste of tradition.
          </h1>

          <p>
            Create your account and discover authentic
            homemade flavours, prepared with care and love.
          </p>
        </div>

        <span className="auth-visual-footer">
          HOMEMADE • AUTHENTIC • HEARTFELT
        </span>
      </section>

      {/* RIGHT REGISTRATION SECTION */}
      <section className="auth-form-section">
        <div className="auth-form-wrapper">

          {/* MOBILE BRAND */}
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
            <span className="auth-overline">
              JOIN OUR FAMILY
            </span>

            <h2>Create your account.</h2>

            <p className="auth-description">
              A little taste of home is just a few details away.
              Register to start ordering your favourites.
            </p>

            <form
              onSubmit={handleSubmit}
              className="auth-form"
            >
              {/* FULL NAME */}
              <div className="auth-field">
                <label htmlFor="register-name">
                  Full name
                </label>

                <input
                  id="register-name"
                  type="text"
                  placeholder="Enter your full name"
                  value={details.name}
                  onChange={(event) =>
                    updateField("name", event.target.value)
                  }
                  autoComplete="name"
                  minLength={2}
                  required
                />
              </div>

              {/* EMAIL */}
              <div className="auth-field">
                <label htmlFor="register-email">
                  Email address
                </label>

                <input
                  id="register-email"
                  type="email"
                  placeholder="Enter your email"
                  value={details.email}
                  onChange={(event) =>
                    updateField("email", event.target.value)
                  }
                  autoComplete="email"
                  required
                />
              </div>

              {/* MOBILE NUMBER */}
              <div className="auth-field">
                <label htmlFor="register-phone">
                  Mobile number
                </label>

                <input
                  id="register-phone"
                  type="tel"
                  placeholder="Enter your 10-digit mobile number"
                  value={details.phone}
                  onChange={(event) =>
                    updateField("phone", event.target.value)
                  }
                  pattern="[6-9][0-9]{9}"
                  maxLength={10}
                  autoComplete="tel-national"
                  required
                />
              </div>

              {/* PASSWORD */}
              <div className="auth-field">
                <label htmlFor="register-password">
                  Password
                </label>

                <div className="auth-password-wrapper">
                  <input
                    id="register-password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Create a password"
                    value={details.password}
                    onChange={(event) =>
                      updateField("password", event.target.value)
                    }
                    autoComplete="new-password"
                    minLength={8}
                    required
                  />

                  <button
                    type="button"
                    className="auth-password-toggle"
                    onClick={() =>
                      setShowPassword((value) => !value)
                    }
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                  >
                    {showPassword ? (
                      <EyeOff size={19} />
                    ) : (
                      <Eye size={19} />
                    )}
                  </button>
                </div>

                <span className="auth-field-hint">
                  Use at least 8 characters.
                </span>
              </div>

              {/* CONFIRM PASSWORD */}
              <div className="auth-field">
                <label htmlFor="confirm-password">
                  Confirm password
                </label>

                <div className="auth-password-wrapper">
                  <input
                    id="confirm-password"
                    type={
                      showConfirmPassword ? "text" : "password"
                    }
                    placeholder="Re-enter your password"
                    value={details.confirmPassword}
                    onChange={(event) =>
                      updateField(
                        "confirmPassword",
                        event.target.value
                      )
                    }
                    autoComplete="new-password"
                    required
                  />

                  <button
                    type="button"
                    className="auth-password-toggle"
                    onClick={() =>
                      setShowConfirmPassword((value) => !value)
                    }
                    aria-label={
                      showConfirmPassword
                        ? "Hide confirm password"
                        : "Show confirm password"
                    }
                  >
                    {showConfirmPassword ? (
                      <EyeOff size={19} />
                    ) : (
                      <Eye size={19} />
                    )}
                  </button>
                </div>
              </div>

              {/* VALIDATION MESSAGE */}
              {message && (
                <p className="auth-info-message" role="alert">
                  {message}
                </p>
              )}

              {/* REGISTER BUTTON */}
              <button
                type="submit"
                className="auth-submit"
                disabled={submitting}
              >
                <UserRound size={18} />
                {submitting ? "Creating account…" : "Create account"}
                <ArrowRight size={18} />
              </button>
            </form>

            {/* LOGIN LINK */}
            <p className="auth-switch">
              Already have an account?{" "}
              <Link
                to="/login"
                state={location.state}
              >
                Sign in
              </Link>
            </p>

            <div className="auth-divider">
              <span>OR</span>
            </div>

            <Link to="/" className="auth-back-link">
              Continue exploring our store
            </Link>
          </motion.div>

          <p className="auth-copyright">
            © {new Date().getFullYear()} Amma's Foods & Pickles
          </p>
        </div>
      </section>
    </main>
  );
}
