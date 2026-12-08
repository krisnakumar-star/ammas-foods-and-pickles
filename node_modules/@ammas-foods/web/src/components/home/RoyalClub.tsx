
import { motion } from "framer-motion";
import { ArrowUpRight, Crown } from "lucide-react";
import Container from "../ui/Container";

export default function RoyalClub() {
  return (
    <section className="royal-section">
      <Container>
        <motion.div
          className="royal-panel"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
        >
          <div className="royal-content">
            <span className="royal-eyebrow">
              <Crown size={15} /> A LITTLE THANK YOU
            </span>

            <h2>
              First 50.
              <br />
              Forever <em>special.</em>
            </h2>

            <p>
              Our first 50 customers receive exclusive Royal Customer
              recognition, with special discounts on subsequent purchases.
            </p>

            <a href="#contact" className="royal-link">
              DISCOVER ROYAL BENEFITS <ArrowUpRight size={16} />
            </a>
          </div>

          <div className="royal-art">
            <div className="royal-circle">
              <Crown size={55} strokeWidth={1} />
              <span>50</span>
              <small>ROYAL CUSTOMERS</small>
            </div>
          </div>
        </motion.div>
      </Container>
    </section>
  );
}
