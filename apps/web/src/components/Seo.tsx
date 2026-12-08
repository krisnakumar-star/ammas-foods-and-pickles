import { useEffect } from "react";
import { useLocation } from "react-router-dom";

const site = "https://ammasfoodsandpickles.com";
const pages: Record<string, { title: string; description: string; noIndex?: boolean }> = {
  "/": { title: "Amma's Foods and Pickles | Homemade Andhra Pickles in Hyderabad", description: "Explore Amma's Foods and Pickles: traditional homemade pickles and special food preparations in Hyderabad. Browse the catalogue and enquire about availability." },
  "/products": { title: "Homemade Pickles in Hyderabad | Amma's Foods and Pickles", description: "Browse Amma's pickle catalogue, including mango, gongura, lemon, tomato and mixed pickles. Current prices and availability are shown from the catalogue." },
  "/about": { title: "Our Story | Amma's Foods and Pickles", description: "Learn about Amma's Foods and Pickles and our focus on familiar traditional homemade flavours in Hyderabad." },
  "/special-foods": { title: "Special Food Orders in Hyderabad | Amma's Foods and Pickles", description: "Explore special dishes and sweets available by request. Please allow at least two days; availability and pricing are confirmed by the shop." },
  "/enquiry": { title: "Contact Amma's Foods and Pickles | Hyderabad", description: "Contact Amma's Foods and Pickles about products, special food requests, availability and delivery. Enquiries open in WhatsApp for shop confirmation." },
  "/cart": { title: "Your Cart | Amma's Foods and Pickles", description: "Review your Amma's Foods and Pickles selection before submitting an order.", noIndex: true },
  "/login": { title: "Sign In | Amma's Foods and Pickles", description: "Sign in to your Amma's Foods and Pickles customer account.", noIndex: true },
  "/register": { title: "Create an Account | Amma's Foods and Pickles", description: "Create a customer account to place orders and track requests.", noIndex: true },
  "/forgot-password": { title: "Reset Password | Amma's Foods and Pickles", description: "Request a password reset for your customer account.", noIndex: true },
  "/reset-password": { title: "Choose a New Password | Amma's Foods and Pickles", description: "Set a new password for your customer account.", noIndex: true },
  "/management": { title: "Management Sign In | Amma's Foods and Pickles", description: "Authorised management sign in.", noIndex: true },
  "/account": { title: "My Account | Amma's Foods and Pickles", description: "Customer account and order tracking.", noIndex: true },
  "/my-special-food-requests": { title: "My Food Requests | Amma's Foods and Pickles", description: "Review your special food requests.", noIndex: true },
};

export default function Seo({ title, description, image, product }: { title?: string; description?: string; image?: string; product?: { name: string; description: string; price: number; image: string; available: boolean; weight: string } }) {
  const { pathname } = useLocation();
  useEffect(() => {
    const page = pages[pathname];
    const finalTitle = title || page?.title || "Page not found | Amma's Foods and Pickles";
    const finalDescription = description || page?.description || "Explore Amma's Foods and Pickles in Hyderabad.";
    const canonical = `${site}${pathname === "/" ? "/" : pathname.replace(/\/$/, "")}`;
    document.title = finalTitle;
    const setMeta = (selector: string, attr: string, value: string) => {
      let element = document.head.querySelector<HTMLMetaElement>(selector);
      if (!element) { element = document.createElement("meta"); document.head.appendChild(element); }
      element.setAttribute(attr, value);
    };
    setMeta('meta[name="description"]', "content", finalDescription);
    setMeta('meta[name="robots"]', "content", page?.noIndex || pathname.startsWith("/admin") ? "noindex, nofollow" : "index, follow");
    setMeta('meta[property="og:title"]', "content", finalTitle);
    setMeta('meta[property="og:description"]', "content", finalDescription);
    setMeta('meta[property="og:url"]', "content", canonical);
    setMeta('meta[property="og:type"]', "content", product ? "product" : "website");
    if (image) setMeta('meta[property="og:image"]', "content", image.startsWith("http") ? image : `${site}${image}`);
    let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) { link = document.createElement("link"); link.rel = "canonical"; document.head.appendChild(link); }
    link.href = canonical;
    const organization = { "@context": "https://schema.org", "@type": "Organization", name: "Amma's Foods and Pickles", url: site, telephone: "+919440743111", areaServed: { "@type": "City", name: "Hyderabad" } };
    const website = { "@context": "https://schema.org", "@type": "WebSite", name: "Amma's Foods and Pickles", url: site };
    const schemas: object[] = [organization, website];
    if (pathname !== "/") schemas.push({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Home", item: site }, { "@type": "ListItem", position: 2, name: finalTitle.split("|")[0].trim(), item: canonical }] });
    if (product) schemas.push({ "@context": "https://schema.org", "@type": "Product", name: product.name, description: product.description, image: product.image.startsWith("http") ? product.image : `${site}${product.image}`, category: "Pickle", offers: { "@type": "Offer", url: canonical, priceCurrency: "INR", price: product.price, availability: product.available ? "https://schema.org/InStock" : "https://schema.org/OutOfStock", itemCondition: "https://schema.org/NewCondition" }, weight: product.weight });
    let script = document.getElementById("seo-jsonld") as HTMLScriptElement | null;
    if (!script) { script = document.createElement("script"); script.id = "seo-jsonld"; script.type = "application/ld+json"; document.head.appendChild(script); }
    script.textContent = JSON.stringify(schemas);
  }, [pathname, title, description, image, product]);
  return null;
}
