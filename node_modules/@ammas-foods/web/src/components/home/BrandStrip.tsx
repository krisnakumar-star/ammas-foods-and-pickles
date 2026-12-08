
import { motion } from "framer-motion";

const values = [
  "A TASTE OF TRADITION",
  "MADE WITH CARE",
  "SHARED WITH LOVE",
  "ROOTED IN HOMEMADE GOODNESS",
];

export default function BrandStrip() {
  return (
    <section className="brand-strip">
      <div className="brand-strip-track">
        {[...values, ...values].map((value, index) => (
          <motion.span
            key={`${value}-${index}`}
            className="brand-strip-item"
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
          >
            <span className="strip-star">✳</span>
            {value}
          </motion.span>
        ))}
      </div>
    </section>
  );
}
