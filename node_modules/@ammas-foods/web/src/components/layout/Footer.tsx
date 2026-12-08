
import { motion } from "framer-motion";
import {
  ArrowRight,
  ArrowUp,
  Clock3,
  MapPin,
  MessageCircle,
} from "lucide-react";

const footerLinks = [
  { label: "Home", href: "/" },
  { label: "Our Pickles", href: "/products" },
  { label: "Our Story", href: "/about" },
  { label: "Special Foods", href: "/special-foods" },
];

export default function Footer() {
  return (
    <footer className="footer" id="contact">
      {/* CONTACT BANNER */}
      <div className="footer-contact-area">
        <div className="footer-container">
          <motion.div
            className="footer-contact-banner"
            initial={{ opacity: 0, y: 25 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <div>
              <span className="footer-eyebrow">
                WE WOULD LOVE TO HEAR FROM YOU
              </span>

              <h2>
                Bring a little taste
                <em>of home to your table.</em>
              </h2>

              <p>
                Explore our homemade pickles and special food
                preparations. Get in touch to enquire about
                your order.
              </p>
            </div>

            <a href="/enquiry" className="footer-cta">
              Send an Enquiry
              <ArrowRight size={18} />
            </a>
          </motion.div>
        </div>
      </div>

      {/* MAIN FOOTER */}
      <div className="footer-main">
        <div className="footer-container">
          <div className="footer-grid">

            {/* BRAND */}
            <div className="footer-brand">
              <a href="#home" className="footer-logo">
                <span>Amma's</span>
                <small>FOOD & PICKLES</small>
              </a>

              <p>
                Bringing the warmth of traditional homemade
                flavours to your table. Made with care,
                shared with love.
              </p>

              <div className="footer-location">
                <MapPin size={17} />
                <span>Hyderabad, Telangana, India</span>
              </div>
            </div>

            {/* QUICK LINKS */}
            <div className="footer-column">
              <h3>Explore</h3>

              {footerLinks.map((link) => (
                <a href={link.href} key={link.href}>
                  {link.label}
                </a>
              ))}
            </div>

            {/* ORDER INFORMATION */}
            <div className="footer-column">
              <h3>Ordering Information</h3>

              <a href="#pickles">Pickle Collection</a>
              <a href="#foods">Special Food Enquiries</a>

              <div className="footer-order-note">
                <Clock3 size={17} />
                <span>
                  Special food orders require at least
                  2 days' advance notice.
                </span>
              </div>
            </div>

            {/* CONTACT */}
            <div className="footer-column footer-contact-column">
              <h3>Get in Touch</h3>

              <p>
                Have a question about products, availability
                or delivery? Contact us to enquire.
              </p>

              <a
                href="/enquiry"
                className="footer-contact-link"
              >
                Ask the team
                <ArrowRight size={15} />
              </a>
              <a className="footer-contact-link" href="https://wa.me/919440743111" target="_blank" rel="noreferrer">WhatsApp +91 94407 43111</a>

              <div className="footer-contact-note">
                <MessageCircle size={17} />
                <span>
                  Enquiry messages open in WhatsApp. Orders, delivery and payment are confirmed by the shop.
                </span>
              </div>
            </div>
          </div>

          {/* BOTTOM BAR */}
          <div className="footer-bottom">
            <p>
              © {new Date().getFullYear()} Amma's Foods and Pickles.
              All rights reserved.
            </p>

            <span>MADE WITH LOVE</span>

            <a href="#home" className="footer-back-top">
              Back to top
              <ArrowUp size={15} />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
