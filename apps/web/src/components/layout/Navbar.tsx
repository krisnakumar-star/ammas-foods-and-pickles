import { useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  Menu,
  X,
  ShoppingBag,
  ChevronRight,
  UserRound,
  LogOut,
} from "lucide-react";

import CartDrawer from "../cart/CartDrawer";
import { useAuthStore } from "../../store/authStore";
import { useCartStore } from "../../store/cartStore";
import { apiRequest } from "../../services/api";

const navigationLinks = [
  { label: "Home", href: "/" },
  { label: "Our Pickles", href: "/products" },
  { label: "Our Story", href: "/about" },
  { label: "Special Foods", href: "/special-foods" },
  { label: "Enquiry", href: "/enquiry" },
];

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);

  const customer = useAuthStore((state) => state.customer);
  const isAuthenticated = useAuthStore(
    (state) => state.isAuthenticated
  );
  const logout = useAuthStore((state) => state.logout);

  const closeCart = useCartStore((state) => state.closeCart);

  const closeMenu = () => setMenuOpen(false);

  const handleLogout = () => {
    closeCart();
    void apiRequest("/auth/logout", { method: "POST", retryOnAuth: false }).catch(() => undefined);
    logout();
    closeMenu();
  };

  return (
    <>
      <header className="navbar">
        <div className="nav-inner">

          {/* BRAND LOGO */}
          <Link
            to="/"
            className="brand-logo"
            onClick={closeMenu}
            aria-label="Amma's Foods and Pickles home"
          >
            <span className="brand-name">Amma's</span>
            <span className="brand-subtitle">
              FOOD & PICKLES
            </span>
          </Link>

          {/* DESKTOP NAVIGATION */}
          <nav
            className="desktop-nav"
            aria-label="Main navigation"
          >
            {navigationLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="nav-link"
              >
                {link.label}
              </a>
            ))}
          </nav>

          {/* DESKTOP ACTIONS */}
          <div className="nav-actions">

            <a href="/enquiry" className="nav-order">
              <ShoppingBag size={17} strokeWidth={1.8} />
              <span>Send an Enquiry</span>
              <ChevronRight size={15} />
            </a>

            {/* CUSTOMER LOGIN / ACCOUNT */}
            {isAuthenticated ? (
              <div className="nav-account">

                <Link
                  to="/account"
                  className="nav-customer-name"
                  aria-label="Open my account"
                >
                  <UserRound size={16} />
                  Hi, {customer?.name}
                </Link>

                <button
                  type="button"
                  className="nav-auth-button"
                  onClick={handleLogout}
                >
                  <LogOut size={16} />
                  Logout
                </button>

              </div>
            ) : (
              <Link
                to="/login"
                className="nav-login-button"
              >
                <UserRound size={17} />
                Login
              </Link>
            )}

            {/* SHOPPING CART */}
            <CartDrawer />

          </div>

          {/* MOBILE MENU BUTTON */}
          <button
            type="button"
            className="mobile-menu-button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label={
              menuOpen ? "Close navigation" : "Open navigation"
            }
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={menuOpen ? "close" : "open"}
                initial={{ opacity: 0, rotate: -45 }}
                animate={{ opacity: 1, rotate: 0 }}
                exit={{ opacity: 0, rotate: 45 }}
                transition={{ duration: 0.18 }}
              >
                {menuOpen ? (
                  <X size={24} />
                ) : (
                  <Menu size={24} />
                )}
              </motion.span>
            </AnimatePresence>
          </button>

        </div>

        {/* MOBILE NAVIGATION */}
        <AnimatePresence>
          {menuOpen && (
            <motion.nav
              id="mobile-navigation"
              className="mobile-nav"
              aria-label="Mobile navigation"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{
                duration: 0.25,
                ease: "easeInOut",
              }}
            >

              {navigationLinks.map((link, index) => (
                <motion.a
                  key={link.href}
                  href={link.href}
                  onClick={closeMenu}
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.05 }}
                >
                  {link.label}
                  <ChevronRight size={16} />
                </motion.a>
              ))}

              <a
                href="#pickles"
                className="mobile-order-button"
                onClick={closeMenu}
              >
                <ShoppingBag size={17} />
                Explore Products
              </a>

              {/* MOBILE CUSTOMER ACCOUNT / LOGIN */}
              {isAuthenticated ? (
                <div className="mobile-account-actions">

                  <Link
                    to="/account"
                    className="mobile-customer-name"
                    onClick={closeMenu}
                  >
                    <UserRound size={17} />
                    Hi, {customer?.name}
                    <ChevronRight size={16} />
                  </Link>

                  <button
                    type="button"
                    className="mobile-auth-button"
                    onClick={handleLogout}
                  >
                    <LogOut size={17} />
                    Logout
                  </button>

                </div>
              ) : (
                <Link
                  to="/login"
                  className="mobile-login-button"
                  onClick={closeMenu}
                >
                  <UserRound size={17} />
                  Login to Your Account
                  <ChevronRight size={16} />
                </Link>
              )}

            </motion.nav>
          )}
        </AnimatePresence>

      </header>
    </>
  );
}
