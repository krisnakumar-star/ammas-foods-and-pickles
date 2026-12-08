
import { motion } from "framer-motion";
import {
  ArrowRight,
  Heart,
  Leaf,
  Sparkles,
} from "lucide-react";
import Container from "../ui/Container";

const values = [
  {
    icon: <Leaf size={19} />,
    title: "Traditional Flavours",
    description: "Inspired by familiar homemade food traditions.",
  },
  {
    icon: <Heart size={19} />,
    title: "Made with Care",
    description: "Prepared with attention and a love for good food.",
  },
  {
    icon: <Sparkles size={19} />,
    title: "A Taste of Home",
    description: "Flavours made to bring warmth to everyday meals.",
  },
];

export default function Story() {
  return (
    <section className="story-section" id="story">
      <Container className="story-container">
        <div className="story-grid">

          {/* IMAGE SIDE */}
          <motion.div
            className="story-visual"
            initial={{ opacity: 0, x: -35 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.8 }}
          >
            <div className="story-image-main">
              <img
                src="/images/story-brand.jpeg"
                alt="Amma's Foods and Pickles story artwork with the homemade pickle range"
                loading="lazy"
              />
            </div>

            <div className="story-image-decoration">
              <span>AMMA'S</span>
              <strong>Made with Love</strong>
              <span>FOOD & PICKLES</span>
            </div>

            <div className="story-image-caption">
              A LITTLE TASTE OF HOME
            </div>
          </motion.div>

          {/* CONTENT SIDE */}
          <motion.div
            className="story-content"
            initial={{ opacity: 0, x: 35 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.8 }}
          >
            <span className="story-eyebrow">
              A LITTLE ABOUT US
            </span>

            <h2>
              Food that feels
              <em>like home.</em>
            </h2>

            <p className="story-intro">
              At Amma's Foods and Pickles, we believe that
              good food is more than just a meal. It brings
              people together, creates memories and makes
              everyday moments special.
            </p>

            <p className="story-description">
              From traditional homemade pickles to special
              food preparations, our aim is to bring familiar
              flavours and the warmth of homemade goodness
              to your table.
            </p>

            <div className="story-values">
              {values.map((value, index) => (
                <motion.div
                  className="story-value"
                  key={value.title}
                  initial={{ opacity: 0, y: 15 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{
                    duration: 0.5,
                    delay: index * 0.12,
                  }}
                >
                  <div className="story-value-icon">
                    {value.icon}
                  </div>

                  <div>
                    <h3>{value.title}</h3>
                    <p>{value.description}</p>
                  </div>
                </motion.div>
              ))}
            </div>

            <a href="#pickles" className="story-link">
              Explore Our Products
              <ArrowRight size={17} />
            </a>
          </motion.div>
        </div>
      </Container>
    </section>
  );
}
