import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, CheckCircle2, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { useAuthStore } from "../store/authStore";
import { useCartStore } from "../store/cartStore";
import { apiRequest } from "../services/api";

type ShopRules = {
  minimumOrderAmount: number;
  bulkDiscountEnabled: boolean;
  bulkDiscountThreshold: number;
  bulkDiscountPercentage: number;
  localDeliveryCities: string[];
  localMinimumWeightGrams: number;
};

type CreatedOrder = {
  orderNumber: string;
  subtotal: number;
  discount: number;
  totalAmount: number;
};

const parseWeightInGrams = (weight: string): number | null => {
  const match = weight.trim().toLowerCase().match(/^(\d+(?:\.\d+)?)\s*(g|gram|grams|kg|kilogram|kilograms)$/);
  if (!match) return null;
  const value = Number(match[1]);
  return match[2].startsWith("kg") || match[2].startsWith("kilo") ? value * 1000 : value;
};

const normalizeCity = (city: string) => city.trim().toLowerCase().replace(/\s+/g, " ");

export default function CartPage() {
  const navigate = useNavigate();
  const items = useCartStore((state) => state.items);
  const updateQuantity = useCartStore((state) => state.updateQuantity);
  const removeItem = useCartStore((state) => state.removeItem);
  const clearCart = useCartStore((state) => state.clearCart);
  const customer = useAuthStore((state) => state.customer);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const role = useAuthStore((state) => state.role);

  const [rules, setRules] = useState<ShopRules | null>(null);
  const [settingsError, setSettingsError] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [city, setCity] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [placedOrder, setPlacedOrder] = useState<CreatedOrder | null>(null);

  useEffect(() => {
    apiRequest<{ settings: ShopRules }>("/shop/settings")
      .then((result) => setRules(result.settings))
      .catch((err: unknown) => setSettingsError(err instanceof Error ? err.message : "Shop rules could not be loaded."));
  }, []);

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.product.price * item.quantity, 0),
    [items]
  );
  const estimatedDiscount = rules?.bulkDiscountEnabled && subtotal > rules.bulkDiscountThreshold
    ? Number((subtotal * rules.bulkDiscountPercentage / 100).toFixed(2))
    : 0;
  const estimatedTotal = subtotal - estimatedDiscount;
  const localCity = Boolean(rules?.localDeliveryCities.some((local) => normalizeCity(local) === normalizeCity(city)));
  const totalWeightGrams = items.reduce((total, item) => {
    const grams = parseWeightInGrams(item.product.weight);
    return total + (grams === null ? 0 : grams * item.quantity);
  }, 0);

  const submitOrder = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    if (!isAuthenticated || !role) {
      navigate("/login", { state: { from: { pathname: "/cart" } } });
      return;
    }
    if (role !== "customer") {
      setError("Sign in with a customer account to place an order.");
      return;
    }
    if (items.length === 0) {
      setError("Add at least one product to your cart.");
      return;
    }
    if (rules && subtotal < rules.minimumOrderAmount) {
      setError(`The minimum order is ₹${rules.minimumOrderAmount}. Add ₹${(rules.minimumOrderAmount - subtotal).toFixed(2)} more.`);
      return;
    }
    if (localCity && rules && totalWeightGrams < rules.localMinimumWeightGrams) {
      setError(`${city} orders require at least ${rules.localMinimumWeightGrams}g. Your cart currently has ${totalWeightGrams}g.`);
      return;
    }

    setSubmitting(true);
    try {
      const result = await apiRequest<{ order: CreatedOrder }>("/orders", {
        method: "POST",
        body: {
          items: items.map(({ product, quantity }) => ({ productId: product.id, quantity })),
          deliveryAddress: deliveryAddress.trim(),
          city: city.trim(),
          ...(notes.trim() ? { notes: notes.trim() } : {}),
        },
      });
      clearCart();
      setPlacedOrder(result.order);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to submit your order. Your cart is still saved.");
    } finally {
      setSubmitting(false);
    }
  };

  if (placedOrder) {
    return (
      <main className="min-h-screen bg-[#faf8f3] px-5 py-12 text-[#25251f] md:px-8">
        <section className="mx-auto max-w-2xl rounded-2xl border border-[#e9e4d9] bg-white p-7 text-center shadow-sm md:p-10">
          <CheckCircle2 size={42} className="mx-auto text-[#526b49]" />
          <p className="mt-5 text-xs font-semibold uppercase tracking-[0.25em] text-[#9a8051]">Order submitted</p>
          <h1 className="mt-2 font-serif text-3xl">Thank you, {customer?.name || "your order is received"}.</h1>
          <p className="mt-3 text-sm leading-6 text-[#77756d]">Order {placedOrder.orderNumber} has been saved. The shop will review your items and delivery location, confirm the delivery charge, and send final payment details.</p>
          <p className="mt-5 rounded-xl bg-[#f5f3ec] p-4 text-sm">Payment status: <strong>Pending</strong><br />Order status: <strong>Pending shop review</strong></p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link to="/account" className="rounded-lg bg-[#293e2e] px-5 py-3 text-sm font-semibold text-white">View my orders</Link>
            <Link to="/#pickles" className="rounded-lg border border-[#d8d1c3] px-5 py-3 text-sm font-semibold text-[#526b49]">Continue shopping</Link>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#faf8f3] px-5 py-12 text-[#25251f] md:px-8">
      <div className="mx-auto max-w-5xl">
        <Link to="/#pickles" className="text-sm font-semibold text-[#526b49]">← Continue shopping</Link>
        <p className="mt-8 text-xs font-semibold uppercase tracking-[0.25em] text-[#9a8051]">Your pickle order</p>
        <h1 className="mt-2 font-serif text-4xl">Shopping cart</h1>
        {error && <p role="alert" className="mt-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"><AlertCircle size={18} className="shrink-0" />{error}</p>}
        {settingsError && <p role="status" className="mt-4 text-sm text-amber-800">Shop rules could not be loaded for the estimate. The server will validate the current rules when you submit.</p>}
        {items.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-[#e9e4d9] bg-white px-6 py-14 text-center">
            <ShoppingBag size={38} className="mx-auto text-[#a99a7e]" />
            <h2 className="mt-4 font-serif text-2xl">Your cart is empty</h2>
            <Link to="/#pickles" className="mt-6 inline-block rounded-lg bg-[#293e2e] px-5 py-3 text-sm font-semibold text-white">Browse pickles</Link>
          </div>
        ) : (
          <div className="mt-8 grid gap-7 lg:grid-cols-[1.2fr_0.8fr]">
            <section className="rounded-2xl border border-[#e9e4d9] bg-white p-5 md:p-7">
              <h2 className="font-serif text-2xl">Review your products</h2>
              <div className="mt-6 space-y-5">
                {items.map(({ product, quantity }) => (
                  <article className="flex flex-wrap items-center gap-4 border-b border-[#eeeae1] pb-5 last:border-0" key={product.id}>
                    <img className="h-20 w-20 rounded-xl object-cover" src={product.image} alt={product.name} />
                    <div className="min-w-0 flex-1">
                      <h3 className="font-serif text-xl">{product.name}</h3>
                      <p className="mt-1 text-sm text-[#77756d]">{product.weight} · ₹{product.price} each</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <button type="button" aria-label={`Decrease ${product.name} quantity`} onClick={() => updateQuantity(product.id, Math.max(1, quantity - 1))}><Minus size={16} /></button>
                      <span>{quantity}</span>
                      <button type="button" aria-label={`Increase ${product.name} quantity`} onClick={() => updateQuantity(product.id, quantity + 1)}><Plus size={16} /></button>
                      <button type="button" aria-label={`Remove ${product.name}`} onClick={() => removeItem(product.id)} className="ml-2 text-red-700"><Trash2 size={17} /></button>
                    </div>
                  </article>
                ))}
              </div>
              <div className="mt-5 space-y-2 border-t border-[#eeeae1] pt-5 text-sm">
                <div className="flex justify-between"><span>Subtotal</span><strong>₹{subtotal.toFixed(2)}</strong></div>
                <div className="flex justify-between"><span>Estimated discount{rules ? ` (${rules.bulkDiscountPercentage}%)` : ""}</span><strong>−₹{estimatedDiscount.toFixed(2)}</strong></div>
                <div className="flex justify-between border-t border-[#eeeae1] pt-3 text-base"><span>Estimated product total</span><strong>₹{estimatedTotal.toFixed(2)}</strong></div>
              </div>
              <p className="mt-3 text-xs leading-5 text-[#77756d]">Prices and discount are estimates. The server recalculates the order from the current product catalogue and shop settings. Delivery charges are confirmed separately.</p>
              {localCity && rules && <p className="mt-3 text-xs text-[#526b49]">Local delivery weight: {totalWeightGrams}g / {rules.localMinimumWeightGrams}g minimum.</p>}
            </section>

            <form onSubmit={submitOrder} className="h-fit rounded-2xl border border-[#e9e4d9] bg-white p-5 md:p-7">
              <h2 className="font-serif text-2xl">Delivery information</h2>
              <p className="mt-2 text-sm text-[#77756d]">{customer?.name ? `Ordering as ${customer.name}` : "Sign in with your customer account to submit this order."}</p>
              <label className="mt-5 block text-sm font-medium">City
                <input required minLength={2} maxLength={100} autoComplete="address-level2" value={city} onChange={(event) => setCity(event.target.value)} className="mt-2 w-full rounded-lg border border-[#e5e0d5] px-3 py-3" />
              </label>
              <label className="mt-4 block text-sm font-medium">Delivery address
                <textarea required minLength={5} maxLength={500} autoComplete="street-address" value={deliveryAddress} onChange={(event) => setDeliveryAddress(event.target.value)} className="mt-2 w-full rounded-lg border border-[#e5e0d5] px-3 py-3" rows={4} />
              </label>
              <label className="mt-4 block text-sm font-medium">Delivery notes (optional)
                <textarea maxLength={1000} value={notes} onChange={(event) => setNotes(event.target.value)} className="mt-2 w-full rounded-lg border border-[#e5e0d5] px-3 py-3" rows={3} />
              </label>
              {rules && subtotal < rules.minimumOrderAmount && <p className="mt-4 text-sm text-amber-800">Minimum order: ₹{rules.minimumOrderAmount}.</p>}
              <button type="submit" disabled={submitting} className="mt-6 w-full rounded-lg bg-[#293e2e] px-5 py-4 text-sm font-semibold text-white disabled:opacity-60">{submitting ? "Submitting order…" : isAuthenticated && role === "customer" ? "Submit order" : "Sign in to submit order"}</button>
              <p className="mt-3 text-xs leading-5 text-[#77756d]">No payment is collected here. The shop will confirm delivery charges and send payment instructions after reviewing your order.</p>
            </form>
          </div>
        )}
      </div>
    </main>
  );
}
