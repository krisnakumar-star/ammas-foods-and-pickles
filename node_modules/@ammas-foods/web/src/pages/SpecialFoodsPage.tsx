import { useEffect, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AlertCircle, CalendarDays, CheckCircle2, ChefHat, Image as ImageIcon, Loader2 } from "lucide-react";
import { apiRequest } from "../services/api";
import { useAuthStore } from "../store/authStore";
import type { SpecialFood as Food } from "../data/specialFoods";
type CreatedRequest = { requestNumber: string; status: string };

const dateAfterDays = (days: number) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

export default function SpecialFoodsPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const role = useAuthStore((state) => state.role);
  const customer = useAuthStore((state) => state.customer);
  const [foods, setFoods] = useState<Food[]>([]);
  const [shopIsOpen, setShopIsOpen] = useState(true);
  const [weekendEnabled, setWeekendEnabled] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [requestError, setRequestError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [preferredDate, setPreferredDate] = useState(dateAfterDays(2));
  const [city, setCity] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [createdRequest, setCreatedRequest] = useState<CreatedRequest | null>(null);

  useEffect(() => {
    apiRequest<{ foods: Food[]; shopIsOpen: boolean; weekendSpecialsEnabled: boolean }>("/foods")
      .then((data) => {
        setFoods(Array.isArray(data.foods) ? data.foods : []);
        setShopIsOpen(data.shopIsOpen);
        setWeekendEnabled(data.weekendSpecialsEnabled);
      })
      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Food availability could not be loaded."))
      .finally(() => setLoading(false));
  }, []);

  const selectedFoods = foods.filter((food) => (quantities[food.foodId] || 0) > 0);
  const canRequestFood = (food: Food) => {
    if (!shopIsOpen || !food.isActive || !food.isCustomerVisible || food.availability === "unavailable") return false;
    if (food.availability === "weekends_only") {
      const date = new Date(`${preferredDate}T12:00:00`);
      return weekendEnabled && (date.getDay() === 0 || date.getDay() === 6);
    }
    return true;
  };

  const submitRequest = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setRequestError("");
    setCreatedRequest(null);
    if (!isAuthenticated || !role) {
      navigate("/login", { state: { from: { pathname: location.pathname, search: location.search } } });
      return;
    }
    if (role !== "customer") {
      setRequestError("Sign in with a customer account to submit a special food request.");
      return;
    }
    const items = Object.entries(quantities)
      .filter(([, quantity]) => quantity > 0)
      .map(([foodId, quantity]) => ({ foodId, quantity }));
    if (!items.length) {
      setRequestError("Select at least one special food and quantity.");
      return;
    }
    if (items.some((item) => !foods.some((food) => food.foodId === item.foodId && canRequestFood(food)))) {
      setRequestError("One or more selected foods are no longer available for that requested date. Update your selection and try again.");
      return;
    }
    const quantityError = selectedFoods.find((food) => (quantities[food.foodId] || 0) < food.minimumQuantity);
    if (quantityError) {
      setRequestError(`${quantityError.name} requires a minimum quantity of ${quantityError.minimumQuantity}.`);
      return;
    }
    setSubmitting(true);
    try {
      const result = await apiRequest<{ request: CreatedRequest }>("/special-food-requests", {
        method: "POST",
        body: { items, preferredDate, city: city.trim(), deliveryAddress: deliveryAddress.trim(), ...(notes.trim() ? { notes: notes.trim() } : {}) },
      });
      setCreatedRequest(result.request);
      setQuantities({});
      setNotes("");
    } catch (err) {
      setRequestError(err instanceof Error ? err.message : "Unable to submit your request.");
    } finally {
      setSubmitting(false);
    }
  };

  const requestedLeadDays = Math.max(2, ...selectedFoods.map((food) => food.requiresAdvanceOrder ? food.advanceOrderDays : 2));

  return (
    <main className="min-h-screen bg-[#faf8f3] text-[#25251f]">
      <header className="bg-[#263b2c] px-5 py-16 text-white md:px-8 md:py-24">
        <div className="mx-auto max-w-7xl">
          <p className="mb-5 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.3em] text-[#d8c69b]"><ChefHat size={16} /> Amma's special menu</p>
          <h1 className="max-w-3xl font-serif text-5xl leading-tight md:text-7xl">Made for special<br />moments.</h1>
          <p className="mt-6 max-w-2xl text-sm leading-7 text-white/75 md:text-base">Traditional main dishes and sweets prepared for family gatherings and occasions. Requests are reviewed and confirmed by our team.</p>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-5 py-12 md:px-8 md:py-16">
        <div className="mb-8 flex items-start gap-4 rounded-xl border border-[#e1d7bc] bg-[#f6f0e1] p-5 md:p-6">
          <CalendarDays className="mt-1 shrink-0 text-[#8f7546]" size={22} />
          <p className="text-sm leading-7 text-[#514a3a]">Special foods are prepared on advance request. Please place your request at least 2 days in advance. Large quantities and bulk orders are welcome. Availability, quantity and pricing will be confirmed by our team.</p>
        </div>

        {!shopIsOpen && <p className="mb-5 rounded-lg bg-amber-50 p-4 text-sm text-amber-800">The shop is currently closed and cannot accept special-food requests.</p>}
        {!weekendEnabled && <p className="mb-5 rounded-lg bg-[#edf1e9] p-4 text-sm text-[#526b49]">Weekend special availability is currently disabled. Ask the team about future availability.</p>}
        {error && <p className="mb-5 rounded-lg bg-red-50 p-4 text-sm text-red-700" role="alert">Menu availability could not be refreshed. Requests will still be checked by the server.</p>}
        {loading && <p className="mb-5 flex items-center gap-2 text-sm text-[#77756d]" role="status"><Loader2 size={17} className="animate-spin" />Loading current food availability…</p>}

        {(["Main dishes", "Sweets"] as const).map((category) => (
          <div className="mb-14" key={category}>
            <div className="mb-6 flex items-end justify-between border-b border-[#e2ddd1] pb-3">
              <div><p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#9a8051]">Our preparations</p><h2 className="mt-2 font-serif text-3xl">{category}</h2></div>
              <span className="hidden text-sm text-[#77756d] sm:block">Prepared fresh for enquiries</span>
            </div>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {foods.filter((food) => food.category === category).map((food) => {
                const selectable = canRequestFood(food);
                return <article className="overflow-hidden rounded-2xl border border-[#e9e4d9] bg-white shadow-sm" key={food.foodId}>
                  <div className="relative h-64 overflow-hidden bg-[#eee9df]">
                    {food.image ? <img src={food.image} alt={`${food.name} from Amma's special foods menu`} loading="lazy" className="h-full w-full object-cover" /> : <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center text-[#84795f]"><ImageIcon size={34} strokeWidth={1.2} /><span className="text-xs font-medium uppercase tracking-wider">Food photo can be added in Admin Foods</span></div>}
                    {food.availability === "weekends_only" && <span className="absolute left-4 top-4 rounded-full bg-[#d9c69a] px-3 py-1 text-xs font-semibold text-[#393323]">Weekend special</span>}
                  </div>
                  <div className="p-5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#9a8051]">{food.category}</p>
                    <h3 className="font-serif text-2xl">{food.name}</h3>
                    <p className="mt-2 min-h-12 text-sm leading-6 text-[#77756d]">{food.description || "Prepared fresh for your occasion."}</p>
                    {food.preparationInfo && <p className="mt-2 text-sm leading-6 text-[#77756d]">{food.preparationInfo}</p>}
                    <p className="mt-4 text-xs text-[#526b49]">At least {Math.max(2, food.requiresAdvanceOrder ? food.advanceOrderDays : 2)} days' advance notice.</p>
                    <p className="mt-2 text-sm font-semibold text-[#526b49]">{food.priceType === "quotation" ? "Price confirmed after request review" : `INR ${food.price}`}</p>
                    {selectable && (
                      <label className="mt-4 block text-sm font-medium">Quantity (minimum {food.minimumQuantity})
                      <input type="number" min="0" max="100" value={quantities[food.foodId] || 0} onChange={(event) => setQuantities((current) => ({ ...current, [food.foodId]: Math.max(0, Number(event.target.value)) }))} className="mt-2 w-full rounded-lg border border-[#e5e0d5] px-3 py-2" />
                      </label>
                    )}
                    {!selectable && <p className="mt-4 text-xs text-amber-800">{food.availability === "weekends_only" ? "Select a weekend date to request this item." : "This item is currently unavailable for requests."}</p>}
                  </div>
                </article>;
              })}
            </div>
          </div>
        ))}

        <section className="rounded-2xl border border-[#e9e4d9] bg-white p-6 md:p-9" aria-labelledby="special-request-title">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#9a8051]">Separate special-food request</p>
          <h2 id="special-request-title" className="mt-2 font-serif text-3xl">Request a special preparation</h2>
          <p className="mt-3 text-sm leading-6 text-[#77756d]">Requests are saved for shop review. Submission is not an order confirmation; availability and final pricing must be approved by the shop.</p>
          {createdRequest && <div role="status" className="mt-5 flex items-start gap-3 rounded-xl bg-[#edf1e9] p-4 text-sm text-[#40583d]"><CheckCircle2 size={19} className="shrink-0" /><p>Your request {createdRequest.requestNumber} was submitted for shop review. <Link className="font-semibold underline" to="/my-special-food-requests">View request history</Link>.</p></div>}
          {requestError && <p role="alert" className="mt-5 flex items-start gap-2 rounded-xl bg-red-50 p-4 text-sm text-red-700"><AlertCircle size={18} className="shrink-0" />{requestError}</p>}
          {foods.length === 0 && !loading ? <p className="mt-5 text-sm text-amber-800">No special foods are currently available to request. Please check again later.</p> : (
            <form onSubmit={submitRequest} className="mt-6 grid gap-4 sm:grid-cols-2">
              {isAuthenticated && role === "customer" && customer && <p className="rounded-lg bg-[#f6f0e1] px-4 py-3 text-sm text-[#514a3a] sm:col-span-2">Requesting as <strong>{customer.name}</strong>{customer.phone ? ` · ${customer.phone}` : ""}. We use your registered account details.</p>}
              <label className="text-sm font-medium">Preferred date
                <input required type="date" min={dateAfterDays(requestedLeadDays)} value={preferredDate} onChange={(event) => setPreferredDate(event.target.value)} className="mt-2 w-full rounded-lg border border-[#e5e0d5] px-3 py-3" />
              </label>
              <label className="text-sm font-medium">City
                <input required minLength={2} maxLength={100} value={city} onChange={(event) => setCity(event.target.value)} className="mt-2 w-full rounded-lg border border-[#e5e0d5] px-3 py-3" />
              </label>
              <label className="text-sm font-medium sm:col-span-2">Delivery address
                <textarea required minLength={5} maxLength={500} rows={3} value={deliveryAddress} onChange={(event) => setDeliveryAddress(event.target.value)} className="mt-2 w-full rounded-lg border border-[#e5e0d5] px-3 py-3" />
              </label>
              <label className="text-sm font-medium sm:col-span-2">Occasion / additional instructions (optional)
                <textarea maxLength={1000} rows={3} value={notes} onChange={(event) => setNotes(event.target.value)} className="mt-2 w-full rounded-lg border border-[#e5e0d5] px-3 py-3" />
              </label>
              {!isAuthenticated && <p className="text-sm text-[#77756d] sm:col-span-2">Sign in to submit a request. <Link className="font-semibold underline" to="/login" state={{ from: { pathname: location.pathname, search: location.search } }}>Sign in</Link>. You can continue browsing without an account.</p>}
              <button type="submit" disabled={submitting || loading || !shopIsOpen || foods.length === 0} className="rounded-lg bg-[#293e2e] px-5 py-4 text-sm font-semibold text-white disabled:opacity-50 sm:col-span-2">{submitting ? "Submitting request…" : isAuthenticated && role === "customer" ? "Submit special-food request for review" : "Sign in to submit request"}</button>
              <Link to="/my-special-food-requests" className="text-center text-sm font-semibold text-[#526b49] sm:col-span-2">View my special-food request history</Link>
            </form>
          )}
        </section>
      </section>
    </main>
  );
}
