
import { useCartStore } from "../../store/cartStore";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  ShoppingBag,
} from "lucide-react";
import type { Product } from "../../data/products";
import { apiRequest } from "../../services/api";
import Container from "../ui/Container";
import { Link } from "react-router-dom";

export default function FeaturedProducts() {
  const addItem = useCartStore((state) => state.addItem);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    apiRequest<{ products: Array<Omit<Product, "id"> & { productId: string }> }>("/products")
      .then((result) => setProducts(result.products.map(({ productId, ...product }) => ({ ...product, id: productId }))))
      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Unable to load products."))
      .finally(() => setLoading(false));
  }, []);

  return (
    <section className="featured-section" id="pickles">
      <Container>
        {/* SECTION HEADER */}
        <div className="featured-header">
          <motion.div
            className="featured-heading"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.6 }}
          >
            <span className="featured-eyebrow">
              OUR SIGNATURE COLLECTION
            </span>

            <h2>
              Pickles Made with
              <em>Tradition & Love.</em>
            </h2>

            <p>
              Discover the flavours of home with our collection
              of traditional homemade pickles.
            </p>
          </motion.div>

          <Link to="/products" className="featured-view-all">
            Discover Our Collection
            <ArrowRight size={17} />
          </Link>
        </div>

        {/* PRODUCT GRID */}
        <div className="product-grid">
          {loading && <p role="status">Loading products…</p>}
          {error && <p role="alert">{error}</p>}
          {!loading && !error && products.length === 0 && <p>No products are currently available.</p>}
          {products.map((product, index) => (
            <motion.article
              className="product-card"
              key={product.id}
              initial={{ opacity: 0, y: 35 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{
                duration: 0.55,
                delay: index * 0.08,
              }}
            >
              {/* PRODUCT IMAGE */}
              <div className="product-image-wrapper">
                <img
                  src={product.image}
                  alt={`Amma's ${product.name.toLowerCase()} ${product.weight}`}
                  loading="lazy"
                />

                <span className="product-category">
                  {product.category}
                </span>

                <span className="product-weight">
                  {product.weight}
                </span>
              </div>

              {/* PRODUCT INFORMATION */}
              <div className="product-information">
                <div className="product-name-row">
                  <h3>{product.name}</h3>

                  <span className="product-price">
                    ₹{product.price}
                  </span>
                </div>

                <p>{product.description}</p>

                {/* ADD TO BAG */}
                <button
                  type="button"
                  className="product-add-button"
                  onClick={() => addItem(product)}
                >
                  <ShoppingBag size={16} />
                  Add to Bag
                </button>

                <a
                  href={`/products/${encodeURIComponent(product.id)}`}
                  className="product-enquire-link"
                  aria-label={`Enquire about ${product.name}`}
                >
                  View {product.name} details
                  <ArrowUpRight size={16} />
                </a>
              </div>
            </motion.article>
          ))}
        </div>

        {/* BOTTOM NOTE */}
        <div className="featured-bottom">
          <span>
            TRADITIONAL RECIPES · HOMEMADE GOODNESS
          </span>

          <a href="#foods">
            Explore special foods
            <ArrowRight size={15} />
          </a>
        </div>
      </Container>
    </section>
  );
}
