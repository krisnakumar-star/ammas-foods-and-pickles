import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useCartStore } from "../store/cartStore";
import { apiRequest } from "../services/api";
import type { Product } from "../data/products";
import Seo from "../components/Seo";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";

export default function ProductPage() {
  const { productId = "" } = useParams();
  const addItem = useCartStore((state) => state.addItem);
  const [product, setProduct] = useState<Product | null>(null);
  useEffect(() => { setProduct(null); apiRequest<{ product: Omit<Product, "id"> & { productId: string } }>(`/products/${encodeURIComponent(productId)}`).then(({ product: p }) => setProduct({ ...p, id: p.productId })).catch(() => setProduct(null)); }, [productId]);
  const title = product ? `${product.name} | Homemade Pickle in Hyderabad | Amma's Foods` : "Pickle Product | Amma's Foods and Pickles";
  const description = product ? `${product.description} ${product.weight} pack, ₹${product.price}. Contact Amma's Foods and Pickles in Hyderabad to confirm current availability and ordering.` : "View Amma's Foods and Pickles product information.";
  return <><Seo title={title} description={description} image={product?.image} product={product ? { ...product, available: true } : undefined} /><Navbar /><main className="mx-auto min-h-[65vh] max-w-6xl px-5 py-16">{product ? <><nav aria-label="Breadcrumb" className="mb-8 text-sm"><Link to="/">Home</Link> / <Link to="/products">Pickles</Link> / {product.name}</nav><article className="grid gap-10 md:grid-cols-2"><img src={product.image} alt={`Amma's ${product.name.toLowerCase()} ${product.weight}`} fetchPriority="high" className="max-h-[32rem] w-full rounded-2xl object-cover"/><div><p className="text-sm uppercase tracking-widest text-stone-500">Traditional pickle · {product.weight}</p><h1 className="mt-3 font-serif text-5xl">{product.name}</h1><p className="mt-5 leading-7 text-stone-600">{product.description}</p><p className="mt-6 text-2xl font-semibold">₹{product.price}</p><p className="mt-2 text-sm text-stone-600">Please confirm current availability and delivery details with the shop.</p><button onClick={() => addItem(product)} className="mt-7 rounded-lg bg-[#293e2e] px-6 py-3 font-semibold text-white">Add to bag</button><p className="mt-6"><Link className="underline" to="/products">Browse all pickles</Link> · <Link className="underline" to="/enquiry">Ask about this pickle</Link></p></div></article></> : <><h1 className="font-serif text-4xl">Product not available</h1><p className="mt-3">This product may have been removed or is temporarily unavailable.</p><Link className="mt-4 inline-block underline" to="/products">Browse current pickles</Link></>}</main><Footer /></>;
}
