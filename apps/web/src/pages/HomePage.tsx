
import Navbar from "../components/layout/Navbar";
import Hero from "../components/home/Hero";
import FeaturedProducts from "../components/home/FeaturedProducts";
import Story from "../components/home/Story";
import FoodExperience from "../components/home/FoodExperience";
import Footer from "../components/layout/Footer";
import OrderingFaq from "../components/home/OrderingFaq";

export default function HomePage() {
  return (
    <>
      <Navbar />

      <main>
        <Hero />
        <FeaturedProducts />
        <FoodExperience />
        <Story />
        <OrderingFaq />
      </main>

      <Footer />
    </>
  );
}

