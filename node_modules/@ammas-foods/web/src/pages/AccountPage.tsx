
import { Link, useNavigate } from "react-router-dom";
import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  UserRound,
  Mail,
  ShieldCheck,
  ShoppingBag,
  LogOut,
  ClipboardList,
  Package,
  ChevronRight,
  Loader2,
  AlertCircle,
  Check,
  Circle,
  Upload,
  X,
} from "lucide-react";

import { useAuthStore } from "../store/authStore";
import { apiRequest } from "../services/api";
import { products as catalogueProducts } from "../data/products";
import "../styles/auth.css";

const formatCurrency = (value: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(value);

interface Order {
  _id: string;
  orderNumber: string;
  createdAt: string;
  items: { productId?: string; productName: string; quantity: number; unit: string; unitPrice?: number; subtotal: number; image?: string }[];
  subtotal: number;
  discount: number;
  totalAmount: number;
  deliveryMethod: string;
  deliveryCharge: number | null;
  deliveryAddress: string;
  city: string;
  status: string;
  paymentStatus?: string;
  customerPhone?: string;
  updatedAt?: string;
  paymentHistory?: Array<{ action: string; status?: string; amount?: number; createdAt: string }>;
  paymentSubmissions?: Array<{ status: string; submittedAt?: string; verifiedAt?: string; rejectionReason?: string; screenshot?: { mimeType: string; size: number } }>;
  shipment?: { method: "rapido" | "porter" | "courier" | "other"; providerName?: string; status?: string; courierCompany?: string; trackingNumber?: string; trackingUrl?: string; dispatchDate?: string; estimatedDeliveryDate?: string; deliveryContactNumber?: string; deliveryInstructions?: string; dispatchedAt?: string };
  deliveryConfirmation?: { status: "none" | "pending" | "confirmed" | "not_confirmed"; requestedAt?: string; reviewedAt?: string };
  deliveryStatusHistory?: Array<{ status: string; createdAt: string }>;
}

function OrderProgress({ order }: { order: Order }) {
  const steps = ["Order Placed", "Payment Confirmed", "Order Processing", "Preparing Your Order", "Ready for Dispatch", "Shipped / Out for Delivery", "Delivered"];
  const deliveryRank = ["pending", "reviewed", "awaiting_payment", "confirmed", "preparing", "ready_for_dispatch", "shipped", "out_for_delivery", "delivered"].indexOf(order.status);
  const paid = order.paymentStatus === "paid";
  const current = order.status === "delivered" ? 6 : order.status === "out_for_delivery" || order.status === "shipped" ? 5 : order.status === "ready_for_dispatch" ? 4 : order.status === "preparing" ? 3 : order.status === "confirmed" ? 2 : paid ? 2 : 1;
  const timestampFor = (index: number) => {
    if (index === 0) return order.createdAt;
    if (index === 1) return order.paymentHistory?.find((entry) => entry.action === "paid" || entry.status === "paid")?.createdAt;
    const target = index === 2 ? "confirmed" : index === 3 ? "preparing" : index === 4 ? "ready_for_dispatch" : index === 5 ? "shipped" : "delivered";
    return order.deliveryStatusHistory?.find((entry) => entry.status === target)?.createdAt || (index === 5 ? order.deliveryStatusHistory?.find((entry) => entry.status === "out_for_delivery")?.createdAt : undefined) || order.paymentHistory?.find((entry) => entry.action === "order_status_updated" && entry.status === target)?.createdAt || (index === 6 && order.status === "delivered" ? order.updatedAt : undefined);
  };
  const complete = (index: number) => index === 0 || (index === 1 && paid) || (index === 2 && deliveryRank >= 3) || (index === 3 && deliveryRank >= 4) || (index === 4 && deliveryRank >= 5) || (index === 5 && deliveryRank >= 7) || (index === 6 && deliveryRank >= 8);
  const progress = Math.max(0, (current / (steps.length - 1)) * 100);
  return <div className="customer-order-progress" aria-label="Order progress">
    <div className="tracking-progress-track"><motion.div className="tracking-progress-fill" initial={{ width: "0%" }} animate={{ width: `${progress}%` }} transition={{ duration: .7, ease: "easeOut" }} /></div>
    <ol>{steps.map((label, index) => {
      const done = complete(index); const active = index === current && !done; const date = timestampFor(index);
      return <motion.li key={label} className={`${done ? "tracking-step-done" : active ? "tracking-step-current" : "tracking-step-upcoming"}`} initial={{ opacity: 0, x: -5 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: index * .05 }}>
        <span className="tracking-step-icon">{done ? <Check size={16} /> : <Circle size={15} />}</span><div><strong>{label}</strong>{(done || active) && date && <time>{new Date(date).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</time>}{active && <small>Current step</small>}</div>
      </motion.li>;
    })}</ol>
  </div>;
}


export default function AccountPage() {
  const navigate = useNavigate();

  const { customer, isAuthenticated, accessToken, logout } = useAuthStore();
  const [profile, setProfile] = useState(customer);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [trackingOrder, setTrackingOrder] = useState<Order | null>(null);
  const [trackingLoading, setTrackingLoading] = useState(false);
  const [screenshotPreview, setScreenshotPreview] = useState("");
  const [uploadingScreenshot, setUploadingScreenshot] = useState(false);
  const [screenshotMessage, setScreenshotMessage] = useState("");
  const [screenshotError, setScreenshotError] = useState("");
  const [deliverySubmitting, setDeliverySubmitting] = useState(false);

  const loadAccount = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    setError("");
    try {
      const [profileData, ordersData] = await Promise.all([
        apiRequest<{ user: typeof customer }>("/customer/profile"),
        apiRequest<{ orders: Order[] }>("/orders/my-orders"),
      ]);
      setProfile(profileData.user);
      setOrders(Array.isArray(ordersData.orders) ? ordersData.orders : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load your account.");
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => { void loadAccount(); }, [loadAccount]);

  useEffect(() => {
    if (!accessToken) return;
    let active = true;
    const refresh = async () => {
      try {
        const result = await apiRequest<{ orders: Order[] }>("/orders/my-orders");
        if (active) setOrders(result.orders || []);
        if (trackingOrder?._id) {
          const detail = await apiRequest<{ order: Order }>(`/orders/${encodeURIComponent(trackingOrder._id)}`);
          if (active) setTrackingOrder(detail.order);
        }
      } catch { /* Keep the last account snapshot when a background refresh fails. */ }
    };
    const timer = window.setInterval(() => void refresh(), 15000);
    window.addEventListener("focus", refresh);
    return () => { active = false; window.clearInterval(timer); window.removeEventListener("focus", refresh); };
  }, [accessToken, trackingOrder?._id]);

  if (!isAuthenticated || !profile) {
    return (
      <main className="account-page">
        <div className="account-guest">
          <UserRound size={42} />
          <h2>Login required</h2>
          <p>Please log in to view your account.</p>
          <Link to="/login" className="account-primary-button">
            Login to your account
          </Link>
        </div>
      </main>
    );
  }

  const handleLogout = () => {
    void apiRequest("/auth/logout", { method: "POST", retryOnAuth: false }).catch(() => undefined);
    logout();
    navigate("/", { replace: true });
  };

  const initials = profile.name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const getStatusClass = (status: Order["status"]) => {
    return `order-status order-status-${status.toLowerCase()}`;
  };

  const openOrderDetails = async (order: Order) => {
    setTrackingOrder(order);
    setScreenshotPreview(""); setScreenshotMessage(""); setScreenshotError("");
    setTrackingLoading(true);
    try {
      const result = await apiRequest<{ order: Order }>(`/orders/${encodeURIComponent(order._id)}`);
      setTrackingOrder(result.order);
    } catch (err) { setScreenshotError(err instanceof Error ? err.message : "Unable to load order details."); }
    finally { setTrackingLoading(false); }
  };

  const selectScreenshot = (file?: File) => {
    setScreenshotError(""); setScreenshotMessage("");
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type) || !/\.(jpe?g|png|webp)$/i.test(file.name)) { setScreenshotError("Choose a JPG, JPEG, PNG or WEBP image."); return; }
    if (file.size > 2 * 1024 * 1024) { setScreenshotError("Screenshot must be 2 MB or smaller."); return; }
    const reader = new FileReader();
    reader.onload = () => setScreenshotPreview(typeof reader.result === "string" ? reader.result : "");
    reader.onerror = () => setScreenshotError("Unable to read this image. Choose another file.");
    reader.readAsDataURL(file);
  };

  const submitScreenshot = async () => {
    if (!trackingOrder || !screenshotPreview) return;
    setUploadingScreenshot(true); setScreenshotError(""); setScreenshotMessage("");
    try {
      const result = await apiRequest<{ message: string }>(`/orders/${encodeURIComponent(trackingOrder._id)}/payment-screenshot`, { method: "POST", body: { screenshotDataUrl: screenshotPreview } });
      setScreenshotMessage(result.message);
      setScreenshotPreview("");
      const details = await apiRequest<{ order: Order }>(`/orders/${encodeURIComponent(trackingOrder._id)}`);
      setTrackingOrder(details.order);
      const history = await apiRequest<{ orders: Order[] }>("/orders/my-orders");
      setOrders(history.orders || []);
    } catch (err) { setScreenshotError(err instanceof Error ? err.message : "Unable to submit the screenshot."); }
    finally { setUploadingScreenshot(false); }
  };

  const confirmOrderReceived = async () => {
    if (!trackingOrder || !window.confirm("Confirm that you have received this order? An admin will review your confirmation.")) return;
    setDeliverySubmitting(true); setScreenshotError("");
    try {
      await apiRequest(`/orders/${encodeURIComponent(trackingOrder._id)}/delivery-confirmation`, { method: "POST", body: {} });
      const details = await apiRequest<{ order: Order }>(`/orders/${encodeURIComponent(trackingOrder._id)}`);
      setTrackingOrder(details.order);
      const history = await apiRequest<{ orders: Order[] }>("/orders/my-orders"); setOrders(history.orders || []);
    } catch (err) { setScreenshotError(err instanceof Error ? err.message : "Unable to send delivery confirmation."); }
    finally { setDeliverySubmitting(false); }
  };

  return (
    <main className="account-page">
      <div className="account-container">

        <Link to="/" className="account-back-link">
          <ArrowLeft size={17} />
          Back to home
        </Link>

        {/* PAGE HEADING */}
        <div className="account-heading">
          <span className="account-eyebrow">YOUR PERSONAL SPACE</span>
          <h1>My Account</h1>
          <p>
            Manage your account, track your orders and explore your
            Amma's Foods experience.
          </p>
        </div>

        {/* CUSTOMER PROFILE */}
        <section className="account-profile-card">
          <div className="account-avatar">{initials}</div>

          <div className="account-profile-info">
            <span className="account-welcome">WELCOME BACK</span>
            <h2>{profile.name}</h2>
            <p>{profile.email}</p>
          </div>

          <div className="account-member-status">
            <ShieldCheck size={17} />
            <span>Customer Account</span>
          </div>
        </section>

        {/* ACCOUNT DETAILS AND SHORTCUTS */}
        <div className="account-content-grid">

          <section className="account-details-card">
            <div className="account-section-heading">
              <div>
                <span className="account-eyebrow">
                  PERSONAL INFORMATION
                </span>
                <h3>Account Details</h3>
              </div>
              <UserRound size={21} />
            </div>

            <div className="account-detail-row">
              <div className="account-detail-icon">
                <UserRound size={18} />
              </div>
              <div>
                <span>Full Name</span>
                <strong>{profile.name}</strong>
              </div>
            </div>

            <div className="account-detail-row">
              <div className="account-detail-icon">
                <Mail size={18} />
              </div>
              <div>
                <span>Email Address</span>
                <strong>{profile.email}</strong>
              </div>
            </div>

            {profile.phone && <div className="account-detail-row">
              <div className="account-detail-icon"><UserRound size={18} /></div>
              <div><span>Phone Number</span><strong>{profile.phone}</strong></div>
            </div>}

            <p className="account-detail-note">
              Your profile details are loaded from your customer account.
            </p>
          </section>

          <section className="account-shortcuts-card">
            <span className="account-eyebrow">QUICK ACCESS</span>
            <h3>Explore</h3>

            <Link to="/#pickles" className="account-shortcut">
              <ShoppingBag size={19} />
              <span>
                <strong>Explore Pickles</strong>
                <small>Discover our homemade collection</small>
              </span>
              <ChevronRight size={17} />
            </Link>

            <Link to="/my-special-food-requests" className="account-shortcut">
              <ClipboardList size={19} />
              <span>
                <strong>Special Food Requests</strong>
                <small>View request status and history</small>
              </span>
              <ChevronRight size={17} />
            </Link>
            <Link to="/#pickles" className="account-shortcut">
              <ShoppingBag size={19} />
              <span>
                <strong>Place an Order</strong>
                <small>Order your favourite products</small>
              </span>
              <ChevronRight size={17} />
            </Link>
          </section>
        </div>

        {/* ORDER HISTORY */}
        <section className="account-order-history" id="order-history">

          <div className="account-order-heading">
            <div>
              <span className="account-eyebrow">YOUR PURCHASES</span>
              <h3>Order History</h3>
              <p>
                Keep track of your previous orders and their status.
              </p>
            </div>

            <div className="account-order-icon">
              <ClipboardList size={23} />
            </div>
          </div>

          {error && <p role="alert" className="account-detail-note"><AlertCircle size={16} /> {error}</p>}
          {loading ? (
            <p className="account-detail-note"><Loader2 className="inline animate-spin" size={16} /> Loading account and orders…</p>
          ) : orders.length > 0 ? (
            <div className="account-orders-list">
              {orders.map((order) => (
                <article className="account-order-item" key={order._id}>
                  <div className="account-order-product-icon">
                    <Package size={21} />
                  </div>

                  <div className="account-order-info">
                    <strong>Order #{order.orderNumber}</strong>
                    <span>{order.items.map((item) => `${item.productName} × ${item.quantity}`).join(", ")}</span>
                    <small>{new Date(order.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</small>
                    <button type="button" className="account-order-details-trigger" onClick={() => void openOrderDetails(order)}>View Order Details</button>
                  </div>

                  <div className="account-order-total">
                    <strong>₹{order.totalAmount.toFixed(2)}</strong>
                    <span className={getStatusClass(order.status)}>
                      {order.status.replaceAll("_", " ")}
                    </span>
                    <span className={`payment-pill ${order.paymentStatus === "paid" ? "payment-pill-paid" : "payment-pill-pending"}`}>{order.paymentStatus === "paid" ? "Paid / Verified" : "Payment Pending"}</span>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="account-empty-orders">
              <div className="account-empty-icon">
                <ShoppingBag size={30} />
              </div>

              <h4>No orders yet</h4>

              <p>
                You haven't placed any orders with us yet.
                Your purchases will appear here once you start ordering.
              </p>

              <Link
                to="/#pickles"
                className="account-shop-button"
              >
                Explore Our Pickles
                <ChevronRight size={17} />
              </Link>
            </div>
          )}
        </section>

        <AnimatePresence>
          {trackingOrder && (
            <motion.div className="customer-tracking-overlay" role="presentation" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setTrackingOrder(null)}>
              <motion.section className="customer-tracking-modal" role="dialog" aria-modal="true" aria-labelledby="tracking-title" initial={{ opacity: 0, y: 18, scale: .99 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 14 }} transition={{ duration: .22 }} onClick={(event) => event.stopPropagation()}>
                <header className="customer-tracking-header"><div><span className="account-eyebrow">ORDER TRACKING</span><h2 id="tracking-title">Track your order</h2><p>Registered mobile: {profile.phone || trackingOrder.customerPhone || "Not available"}</p></div><button type="button" aria-label="Close order details" onClick={() => setTrackingOrder(null)}><X size={20} /></button></header>
                {trackingLoading ? <p className="account-detail-note"><Loader2 className="inline animate-spin" size={17} /> Loading order tracking...</p> : <>
                  <div className="tracking-current-status"><span>Current order status</span><strong>{trackingOrder.status.replaceAll("_", " ")}</strong><span className={`payment-pill ${trackingOrder.paymentStatus === "paid" ? "payment-pill-paid" : "payment-pill-pending"}`}>Payment: {trackingOrder.paymentStatus === "paid" ? "Paid / Verified" : (trackingOrder.paymentStatus || "pending").replaceAll("_", " ")}</span></div>
                  <OrderProgress order={trackingOrder} />
                  {trackingOrder.shipment && <section className="tracking-order-items shipment-customer-card"><h3>Shipment Details</h3><p><strong>Delivery Partner:</strong> {trackingOrder.shipment.providerName || trackingOrder.shipment.courierCompany || ({ rapido: "Rapido", porter: "Porter", courier: "Courier", other: "Other" } as const)[trackingOrder.shipment.method]}</p>{trackingOrder.shipment.trackingNumber && <p><strong>{trackingOrder.shipment.method === "courier" ? "Consignment Number" : trackingOrder.shipment.method === "porter" ? "Booking ID" : "Delivery ID"}:</strong> <span className="shipment-reference-value">{trackingOrder.shipment.trackingNumber}</span></p>}{trackingOrder.shipment.deliveryContactNumber && <p><strong>Delivery Contact:</strong> {trackingOrder.shipment.deliveryContactNumber}</p>}<p><strong>Delivery Address:</strong> {trackingOrder.deliveryAddress}{trackingOrder.city ? `, ${trackingOrder.city}` : ""}</p><p><strong>Dispatch Date:</strong> {trackingOrder.shipment.dispatchedAt || trackingOrder.shipment.dispatchDate ? new Date(trackingOrder.shipment.dispatchedAt || trackingOrder.shipment.dispatchDate!).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "Not available"}</p>{trackingOrder.shipment.estimatedDeliveryDate && <p><strong>Expected Delivery:</strong> {new Date(trackingOrder.shipment.estimatedDeliveryDate).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</p>}{trackingOrder.shipment.deliveryInstructions && <p><strong>Instructions:</strong> {trackingOrder.shipment.deliveryInstructions}</p>}{trackingOrder.shipment.trackingUrl && <a className="shipment-track-button" href={trackingOrder.shipment.trackingUrl} target="_blank" rel="noopener noreferrer">Track Delivery <ChevronRight size={15} /></a>}</section>}
                  {trackingOrder.status === "out_for_delivery" && trackingOrder.deliveryConfirmation?.status !== "pending" && trackingOrder.deliveryConfirmation?.status !== "confirmed" && <button type="button" className="screenshot-submit" disabled={deliverySubmitting} onClick={() => void confirmOrderReceived()}>{deliverySubmitting ? "Sending..." : "I Received My Order"}</button>}
                  {trackingOrder.deliveryConfirmation?.status === "pending" && <p className="screenshot-pending">Your receipt confirmation is awaiting admin review.</p>}
                  {trackingOrder.deliveryConfirmation?.status === "confirmed" && <p className="screenshot-confirmed">Delivery confirmed by Amma's Foods.</p>}
                  <section className="tracking-order-items"><h3>Items in this order</h3>{trackingOrder.items.map((item, index) => { const image = item.image || catalogueProducts.find((product) => product.id === item.productId)?.image; return <div className="tracking-order-product" key={`${trackingOrder._id}-${index}`}>{image && <img src={image} alt={item.productName} loading="lazy" />}<span>{item.productName} <small>&times; {item.quantity} ({item.unit})</small></span><strong>{formatCurrency(item.subtotal)}</strong></div>; })}<div><span>Product subtotal</span><strong>{formatCurrency(trackingOrder.subtotal)}</strong></div>{trackingOrder.discount > 0 && <div><span>Discount</span><strong>&minus;{formatCurrency(trackingOrder.discount)}</strong></div>}<div><span>Delivery charges</span><strong>{trackingOrder.deliveryCharge == null ? "To be confirmed" : formatCurrency(trackingOrder.deliveryCharge)}</strong></div><div className="tracking-grand-total"><span>Final amount</span><strong>{formatCurrency(trackingOrder.totalAmount)}</strong></div></section><section className="payment-screenshot-card"><div><h3>Payment Screenshot</h3><p>Registered mobile: <strong>{profile.phone || trackingOrder.customerPhone || "Not available"}</strong></p></div>
                    {trackingOrder.paymentStatus === "paid" || trackingOrder.paymentStatus === "refunded" ? <p className="screenshot-confirmed">Payment is {trackingOrder.paymentStatus === "paid" ? "verified" : "refunded"}.</p> : <>
                      {trackingOrder.paymentSubmissions?.some((submission) => submission.status === "submitted") && <p className="screenshot-pending">Screenshot submitted &#8211; Awaiting verification</p>}
                      {trackingOrder.paymentSubmissions?.slice(-1)[0]?.status === "rejected" && <p className="screenshot-error">Previous screenshot was rejected. {trackingOrder.paymentSubmissions.slice(-1)[0].rejectionReason}</p>}
                      <label className={`screenshot-file-button ${trackingOrder.paymentSubmissions?.slice(-1)[0]?.status === "submitted" ? "disabled" : ""}`}><Upload size={15} /> Upload Screenshot<input type="file" disabled={trackingOrder.paymentSubmissions?.slice(-1)[0]?.status === "submitted"} accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" onChange={(event) => { selectScreenshot(event.target.files?.[0]); event.currentTarget.value = ""; }} /></label>
                      {screenshotPreview && <div className="screenshot-preview"><img src={screenshotPreview} alt="Selected payment screenshot preview" /><button type="button" onClick={() => setScreenshotPreview("")}>Remove</button></div>}
                      {screenshotError && <p role="alert" className="screenshot-error">{screenshotError}</p>}{screenshotMessage && <p role="status" className="screenshot-pending">{screenshotMessage}</p>}
                      {screenshotPreview && <button type="button" className="screenshot-submit" disabled={uploadingScreenshot} onClick={() => void submitScreenshot()}>{uploadingScreenshot ? "Submitting..." : "Submit"}</button>}
                    </>}
                  </section>
                </>}
              </motion.section>
            </motion.div>
          )}
        </AnimatePresence>

        {/* LOGOUT */}
        <section className="account-logout-card">
          <div>
            <h3>Ready to leave?</h3>
            <p>
              You can sign out of your account on this device.
            </p>
          </div>

          <button
            type="button"
            className="account-logout-button"
            onClick={handleLogout}
          >
            <LogOut size={17} />
            Logout
          </button>
        </section>

        <p className="account-footer">
          Thank you for choosing Amma's Foods and Pickles.
        </p>

      </div>
    </main>
  );
}
