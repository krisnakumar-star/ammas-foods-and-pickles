
import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Eye,
  EyeOff,
  ArrowRight,
  Leaf,
} from "lucide-react";
import { motion } from "framer-motion";

import { useAuthStore } from "../store/authStore";
import { apiRequest } from "../services/api";

import "../styles/auth.css";

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");

  const login = useAuthStore((state) => state.login);

  const location = useLocation();
  const navigate = useNavigate();

  // LOGIN SUBMISSION
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage("");

    if (!email.trim() || !password.trim()) {
      setMessage("Please enter your email and password.");
      return;
    }

    try {
      const isAdminLogin = location.pathname.startsWith("/admin") || location.pathname === "/management";
      const data = await apiRequest<{
        accessToken: string;
        user: { name: string; email: string; phone?: string; role: "customer" | "admin" };
      }>(isAdminLogin ? "/auth/admin/login" : "/auth/customer/login", {
        method: "POST",
        body: { email: email.trim(), password },
      });
      login(data.user, data.accessToken, data.user.role);
    } catch (error) {
      setMessage(
        error instanceof TypeError
          ? "We couldn't connect to the sign-in service. Please try again in a moment."
          : error instanceof Error
            ? error.message
            : "Unable to log in. Please try again."
      );
      return;
    }

    const returnPath = `${location.state?.from?.pathname || ""}${location.state?.from?.search || ""}`;
    if (typeof returnPath === "string" && returnPath.startsWith("/")) {
      navigate(returnPath, { replace: true });
      return;
    }

    if (location.pathname.startsWith("/admin") || location.pathname === "/management") {
      navigate("/admin", { replace: true });
      return;
    }

    navigate("/", { replace: true });
  };

  return (
    <main className="auth-page">
      {/* LEFT BRANDING SECTION */}
      <section className="auth-visual">
        <Link to="/" className="auth-brand">
          <span className="auth-brand-name">
            Amma's
          </span>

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
            A taste of home,
            <br />
            wherever you are.
          </h1>

          <p>
            Traditional flavours, homemade goodness and
            the warmth of Amma's kitchen.
          </p>
        </div>

        <span className="auth-visual-footer">
          HOMEMADE • AUTHENTIC • HEARTFELT
        </span>
      </section>

      {/* RIGHT LOGIN SECTION */}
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
              WELCOME BACK
            </span>

            <h2>Good to see you again.</h2>

            <p className="auth-description">
              Sign in to your account and continue exploring
              your favourite homemade flavours.
            </p>

            <form
              onSubmit={handleSubmit}
              className="auth-form"
            >
              {/* EMAIL */}
              <div className="auth-field">
                <label htmlFor="email">
                  Email address
                </label>

                <input
                  id="email"
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(event) =>
                    setEmail(event.target.value)
                  }
                  autoComplete="email"
                  required
                />
              </div>

              {/* PASSWORD */}
              <div className="auth-field">
                <div className="auth-label-row">
                  <label htmlFor="password">
                    Password
                  </label>

                  <Link to="/forgot-password">
                    Forgot password?
                  </Link>
                </div>

                <div className="auth-password-wrapper">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(event) =>
                      setPassword(event.target.value)
                    }
                    autoComplete="current-password"
                    required
                  />

                  <button
                    type="button"
                    className="auth-password-toggle"
                    onClick={() =>
                      setShowPassword((value) => !value)
                    }
                    aria-label={
                      showPassword
                        ? "Hide password"
                        : "Show password"
                    }
                  >
                    {showPassword ? (
                      <EyeOff size={19} />
                    ) : (
                      <Eye size={19} />
                    )}
                  </button>
                </div>
              </div>

              {/* ERROR / INFORMATION */}
              {message && (
                <p
                  className="auth-info-message"
                  role="alert"
                >
                  {message}
                </p>
              )}

              {/* LOGIN BUTTON */}
              <button
                type="submit"
                className="auth-submit"
              >
                Sign in
                <ArrowRight size={18} />
              </button>
            </form>

            {/* REGISTRATION LINK */}
            <p className="auth-switch">
              New to Amma's?{" "}
              <Link to="/register" state={location.state}>
                Create an account
              </Link>
            </p>

            <div className="auth-divider">
              <span>OR</span>
            </div>

            {/* BACK TO STORE */}
            <Link
              to="/"
              className="auth-back-link"
            >
              Continue exploring our store
            </Link>
          </motion.div>

          {/* COPYRIGHT */}
          <p className="auth-copyright">
            © {new Date().getFullYear()} Amma's Foods & Pickles
          </p>
        </div>
      </section>
    </main>
  );
}
