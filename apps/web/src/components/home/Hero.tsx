
import { motion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  Leaf,
} from "lucide-react";
import Container from "../ui/Container";

export default function Hero() {
  return (
    <section className="hero-section" id="home">
      <Container>
        <div className="hero-grid">

          {/* LEFT CONTENT */}
          <motion.div
            className="hero-content"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
          >
            <div className="hero-eyebrow">
              <span className="hero-eyebrow-line" />
              <Leaf size={14} />
              HOMEMADE · HEARTFELT · AUTHENTIC
            </div>

            <h1 className="hero-title">
              A Taste of Home,
              <span className="hero-title-highlight">
                Made with Love.
              </span>
            </h1>

            <p className="hero-description">
              Bringing the warmth of traditional homemade
              flavours to your table. Discover authentic
              pickles and special treats made with care.
            </p>

            <div className="hero-actions">
              <a href="#pickles" className="hero-primary-button">
                Explore Our Collection
                <ArrowUpRight size={18} />
              </a>

              <a href="#story" className="hero-secondary-button">
                Discover Our Story
                <ArrowRight size={16} />
              </a>
            </div>

            <div className="hero-trust">
              <span className="hero-trust-line" />
              <span>TRADITIONAL RECIPES · HOMEMADE GOODNESS</span>
            </div>
          </motion.div>

          {/* RIGHT IMAGE */}
          <motion.div
            className="hero-visual"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1, delay: 0.15 }}
          >
            <div className="hero-image-frame">
              <img
                src="/images/pickle-product-01.jpeg"
                alt="Traditional homemade pickle from Amma's Foods and Pickles"
                fetchPriority="high"
              />

              <div className="hero-image-overlay" />
            </div>

            {/* FLOATING BRAND LABEL */}
            <motion.div
              className="hero-floating-card"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.8, duration: 0.6 }}
            >
              <span className="hero-card-icon">
                <Leaf size={18} />
              </span>

              <div>
                <strong>Made with Love</strong>
                <span>Traditional Homemade Taste</span>
              </div>
            </motion.div>

            <div className="hero-image-caption">
              AMMA'S SPECIAL COLLECTION
            </div>
          </motion.div>
        </div>
      </Container>
    </section>
  );
}
