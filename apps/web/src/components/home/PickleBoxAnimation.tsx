import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, Leaf } from "lucide-react";
import { Link } from "react-router-dom";
import { products } from "../../data/products";
import Container from "../ui/Container";
import "./PickleBoxAnimation.css";

const pickleOrder = [
  "mango-pickle",
  "gongura-pickle",
  "lemon-pickle",
  "tomato-pickle",
];

const featuredPickles = pickleOrder
  .map((id) => products.find((product) => product.id === id))
  .filter((product) => product !== undefined);

const particles = [
  { left: "15%", top: "42%", delay: 0.08 },
  { left: "27%", top: "24%", delay: 0.22 },
  { left: "72%", top: "30%", delay: 0.14 },
  { left: "85%", top: "50%", delay: 0.3 },
  { left: "62%", top: "18%", delay: 0.38 },
];

export default function PickleBoxAnimation() {
  const [opened, setOpened] = useState(false);
  const reduceMotion = useReducedMotion();
  const transition = reduceMotion
    ? { duration: 0.01 }
    : { duration: 0.85, ease: [0.22, 0.75, 0.25, 1] as const };

  return (
    <section className="pickle-experience" aria-labelledby="pickle-experience-title">
      <Container className="pickle-experience-inner">
        <div className="pickle-copy">
          <span className="pickle-eyebrow">
            <Leaf size={14} aria-hidden="true" />
            A LITTLE BOX OF TRADITION
          </span>
          <h2 id="pickle-experience-title">
            A taste of home,
            <em> carefully packed.</em>
          </h2>
          <p>
            Open Amma&apos;s gift box to discover four favourites, made with the
            familiar flavours of home.
          </p>

          <div className="pickle-actions">
            <button
              className="pickle-open-button"
              type="button"
              onClick={() => setOpened((value) => !value)}
              aria-controls="pickle-box-scene"
              aria-expanded={opened}
            >
              {opened ? "Close the pickle box" : "Open the pickle box"}
            </button>
            <Link className="pickle-catalogue-link" to="/products">
              Explore our pickles
              <ArrowUpRight size={17} aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="pickle-scene-wrap">
          <div className="pickle-scene-glow" aria-hidden="true" />
          <div className="pickle-scene" id="pickle-box-scene">
            <motion.button
              className={`pickle-box-button${opened ? " is-open" : ""}`}
              type="button"
              onClick={() => setOpened((value) => !value)}
              aria-label={opened ? "Close Amma's pickle gift box" : "Open Amma's pickle gift box"}
              aria-expanded={opened}
              whileHover={reduceMotion ? undefined : { y: -3 }}
              whileTap={reduceMotion ? undefined : { scale: 0.985 }}
            >
              <span className="pickle-scene-shadow" aria-hidden="true" />
              <span className="pickle-box-interior" aria-hidden="true" />

              <AnimatePresence>
                {opened && (
                  <motion.span
                    className="pickle-box-products"
                    id="pickle-box-products"
                    aria-hidden="true"
                    initial={{ opacity: 0, y: reduceMotion ? 0 : 74 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: reduceMotion ? 0 : 58 }}
                    transition={transition}
                  >
                    {featuredPickles.map((product, index) => (
                      <motion.span
                        className="pickle-product"
                        key={product.id}
                        initial={{ opacity: 0, y: reduceMotion ? 0 : 48, rotate: 0, scale: 0.94 }}
                        animate={{
                          opacity: 1,
                          y: 0,
                          rotate: reduceMotion ? 0 : [0, index % 2 === 0 ? -1.5 : 1.5, 0],
                          scale: 1,
                        }}
                        exit={{ opacity: 0, y: reduceMotion ? 0 : 38, scale: 0.95 }}
                        transition={{
                          ...transition,
                          delay: reduceMotion ? 0 : index * 0.12,
                          rotate: reduceMotion
                            ? { duration: 0 }
                            : { duration: 1.2, delay: index * 0.12 + 0.7 },
                        }}
                      >
                        <span className="pickle-product-image">
                          <img
                            src={product.image}
                            alt=""
                            loading="lazy"
                            draggable={false}
                          />
                        </span>
                        <span className="pickle-product-name">
                          {product.name.replace(/\s+pickle$/i, "")}
                        </span>
                      </motion.span>
                    ))}
                  </motion.span>
                )}
              </AnimatePresence>

              <span className="pickle-box-well" aria-hidden="true" />
              <span className="pickle-box-side" aria-hidden="true" />
              <span className="pickle-box-front" aria-hidden="true">
                <span className="pickle-box-seal"><Leaf size={16} /></span>
                <span className="pickle-box-brand">Amma&apos;s</span>
                <span className="pickle-box-subbrand">FOODS &amp; PICKLES</span>
                <span className="pickle-box-rule" />
                <span className="pickle-box-tagline">HOMEMADE WITH LOVE</span>
              </span>

              <motion.span
                className="pickle-box-lid"
                aria-hidden="true"
                animate={opened ? { rotateX: -116, y: -3 } : { rotateX: 0, y: 0 }}
                transition={transition}
              >
                <span className="pickle-lid-stamp">
                  <span className="pickle-lid-brand">Amma&apos;s</span>
                  <span className="pickle-lid-subbrand">FOODS &amp; PICKLES</span>
                </span>
              </motion.span>
            </motion.button>

            <AnimatePresence>
              {opened && !reduceMotion && particles.map((particle, index) => (
                <motion.span
                  className="pickle-particle"
                  key={index}
                  aria-hidden="true"
                  style={{ left: particle.left, top: particle.top }}
                  initial={{ opacity: 0, scale: 0.5, y: 10 }}
                  animate={{ opacity: [0, 0.75, 0], scale: [0.5, 1, 0.7], y: -20 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 1.8, delay: particle.delay, ease: "easeOut" }}
                />
              ))}
            </AnimatePresence>
          </div>
          <p className="pickle-scene-caption" aria-live="polite">
            {opened
              ? "Mango, Gongura, Lemon and Tomato, made the Amma's way"
              : "A thoughtful gift, filled with homemade goodness"}
          </p>
        </div>
      </Container>
    </section>
  );
}
