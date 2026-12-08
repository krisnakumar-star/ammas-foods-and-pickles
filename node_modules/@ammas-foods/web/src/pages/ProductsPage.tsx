import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Seo from "../components/Seo";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import { apiRequest } from "../services/api";
import type { Product } from "../data/products";

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  useEffect(() => { apiRequest<{ products: Array<Omit<Product, "id"> & { productId: string }> }>("/products").then(({ products: list }) => setProducts(list.map(({ productId, ...item }) => ({ ...item, id: productId })))).catch(() => setProducts([])); }, []);
  return <><Seo /><Navbar /><main className="mx-auto min-h-screen max-w-7xl px-5 py-16"><h1 className="font-serif text-5xl">Homemade pickles in Hyderabad</h1><p className="mt-4 max-w-3xl leading-7 text-stone-600">Browse the current Amma's Foods and Pickles catalogue. Product prices and availability come from the shop catalogue and may change.</p><div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{products.map((p) => <article key={p.id} className="overflow-hidden rounded-2xl border border-stone-200 bg-white"><Link to={`/products/${encodeURIComponent(p.id)}`}><img src={p.image} alt={`Amma's ${p.name.toLowerCase()} ${p.weight}`} loading="lazy" className="h-64 w-full object-cover"/><div className="p-5"><h2 className="font-serif text-2xl">{p.name}</h2><p className="mt-2 text-sm text-stone-600">{p.description}</p><p className="mt-3 font-semibold">₹{p.price} · {p.weight}</p><span className="mt-3 inline-block text-sm underline">Product details</span></div></Link></article>)}</div>{!products.length && <p className="mt-8">The product catalogue is temporarily unavailable. Please try again later.</p>}</main><Footer /></>;
}
