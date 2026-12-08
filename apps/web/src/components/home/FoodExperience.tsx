import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Image as ImageIcon } from "lucide-react";
import { Link } from "react-router-dom";
import Container from "../ui/Container";
import { apiRequest } from "../../services/api";
import type { SpecialFood } from "../../data/specialFoods";

function FoodImage({ src, name }: { src?: string; name: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className={`food-image ${!src || failed ? "food-image-placeholder" : ""}`}>
      {src && !failed ? <img src={src} alt={`${name} from Amma's special foods menu`} loading="lazy" onError={() => setFailed(true)} /> : <div className="food-placeholder-content"><ImageIcon size={30} strokeWidth={1.2} /><span>Food photo can be added in Admin Foods</span></div>}
    </div>
  );
}

export default function FoodExperience() {
  const [foods, setFoods] = useState<SpecialFood[]>([]);
  const [shopIsOpen, setShopIsOpen] = useState(true);
  const [weekendSpecialsEnabled, setWeekendSpecialsEnabled] = useState(true);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<{ foods: SpecialFood[]; shopIsOpen: boolean; weekendSpecialsEnabled: boolean }>("/foods")
      .then((data) => {
        setFoods(Array.isArray(data.foods) ? data.foods : []);
        setShopIsOpen(data.shopIsOpen);
        setWeekendSpecialsEnabled(data.weekendSpecialsEnabled);
      })
      .catch(() => setFoods([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <section className="food-section" id="foods">
      <Container>
        <motion.div className="food-header" initial={{ opacity: 0, y: 25 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.65 }}>
          <span className="food-eyebrow">MADE FOR SPECIAL MOMENTS</span>
          <h2>More than Pickles,<em>Something Special.</em></h2>
          <p>Traditional dishes and sweets prepared on advance request for family gatherings and special occasions.</p>
        </motion.div>

        {loading ? <p role="status">Loading our special food catalogue...</p> : foods.length === 0 ? <p className="food-catalogue-empty">Special foods will appear here when the shop publishes its catalogue.</p> : (
          <div className="food-grid">
            {foods.map((food, index) => {
              const unavailable = !shopIsOpen || !food.isActive || food.availability === "unavailable" || (!weekendSpecialsEnabled && food.availability === "weekends_only");
              return (
                <motion.article className="food-card" key={food.foodId} initial={{ opacity: 0, y: 25 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.15 }} transition={{ duration: 0.5, delay: index * 0.06 }}>
                  <FoodImage src={food.image} name={food.name} />
                  <div className="food-card-content">
                    <span className="food-card-category">{food.category}</span>
                    <h3>{food.name}</h3>
                    <p>{food.description || food.preparationInfo || "Prepared fresh for your occasion."}</p>
                    {food.preparationInfo && food.description && <p>{food.preparationInfo}</p>}
                    {unavailable && <span className="food-unavailable-label">Currently unavailable</span>}
                  </div>
                </motion.article>
              );
            })}
          </div>
        )}

        <div className="food-order-panel food-explore-panel">
          <div className="food-order-intro">
            <span className="food-order-label">PLANNING A SPECIAL MEAL?</span>
            <h3>Let us prepare something <em>for your occasion.</em></h3>
            <p>Submit a separate special-food request with your selected dishes, quantities and preferred date. The shop will review availability and pricing.</p>
          </div>
          <div className="food-order-details">
            <div className="food-order-detail">
              <ImageIcon size={21} />
              <div><strong>{foods.length} catalogue items</strong><span>Special preparations managed by our team.</span></div>
            </div>
            <Link to="/special-foods" className="food-enquire-button">Explore Special Foods <ArrowRight size={16} /></Link>
            <span className="food-confirmation-note">Requests are reviewed separately and are not pickle orders.</span>
          </div>
        </div>
      </Container>
    </section>
  );
}
