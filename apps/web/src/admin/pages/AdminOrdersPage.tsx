
import "../styles/admin-orders.css";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { motion } from "framer-motion";
import {
  Search,
  RefreshCw,
  Package,
  Clock,
  CheckCircle,
  Truck,
  X,
  MapPin,
  CalendarDays,
  User,
  Phone,
  Mail,
  CreditCard,
  Eye,
  Plus,
  MessageCircle,
} from "lucide-react";

import { useAuthStore } from "../../store/authStore";
import { apiRequest } from "../../services/api";

type OrderStatus =
  | "pending"
  | "reviewed"
  | "awaiting_payment"
  | "confirmed"
  | "preparing"
  | "ready_for_dispatch"
  | "shipped"
  | "out_for_delivery"
  | "delivered"
  | "cancelled";

interface OrderItem {
  productId?: string;
  image?: string;
  productName: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  subtotal: number;
}

interface Order {
  _id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  totalAmount: number;
  city: string;
  deliveryAddress: string;
  deliveryMethod: DeliveryMethod;
  deliveryCharge: number | null;
  deliveryReference?: string;
  adminNote?: string;
  notes?: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentHistory?: Array<{ action: string; status?: string; amount?: number; note?: string; adminId?: string; createdAt: string; reference?: string; version?: number }>;
  paymentSubmissions?: Array<{ status: string; submittedAt?: string; rejectionReason?: string; screenshot?: { mimeType: string; size: number } }>;
  createdAt: string;
  updatedAt?: string;
  shipment?: { method: "rapido" | "porter" | "courier" | "other"; providerName?: string; courierCompany?: string; trackingNumber?: string; trackingUrl?: string; status?: OrderStatus; dispatchDate?: string; estimatedDeliveryDate?: string; deliveryContactNumber?: string; deliveryInstructions?: string; dispatchedAt?: string };
  deliveryConfirmation?: { status: "none" | "pending" | "confirmed" | "not_confirmed"; requestedAt?: string };
}

type DeliveryMethod = "rapido" | "porter" | "courier" | "other" | "pickup";
type PaymentStatus = "unpaid" | "pending" | "under_review" | "instructions_sent" | "paid" | "rejected" | "refunded";
interface ProductOption { productId: string; name: string; weight: string; price: number; isAvailable: boolean }


const statuses: OrderStatus[] = [
  "pending",
  "reviewed",
  "awaiting_payment",
  "confirmed",
  "preparing",
  "ready_for_dispatch",
  "shipped",
  "out_for_delivery",
  "delivered",
  "cancelled",
];
const editableStatuses = statuses.filter((item) => item !== "shipped" && item !== "out_for_delivery" && item !== "delivered");

const statusLabels: Record<OrderStatus, string> = {
  pending: "Pending",
  reviewed: "Reviewed",
  awaiting_payment: "Awaiting payment",
  confirmed: "Confirmed",
  preparing: "Preparing",
  ready_for_dispatch: "Ready for dispatch",
  shipped: "Shipped",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(amount);

const formatDate = (date?: string) => {
  if (!date) return "Not available";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Not available";
  }

  return parsedDate.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

const localDateTimeValue = () => {
  const date = new Date();
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 16);
};
const localDateTimeFromIso = (value?: string) => {
  if (!value) return localDateTimeValue();
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return localDateTimeValue();
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 16);
};

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const ordersPresentRef = useRef(false);
  ordersPresentRef.current = orders.length > 0;
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [paymentFilter, setPaymentFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [updatingId, setUpdatingId] = useState("");

  // Order details modal
  const [selectedOrder, setSelectedOrder] =
    useState<Order | null>(null);

  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState("");
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [creating, setCreating] = useState(false);
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [manualOrder, setManualOrder] = useState({ customerEmail: "", city: "", deliveryAddress: "", notes: "", items: [{ productId: "", quantity: 1 }] });
  const [deliveryChargeDraft, setDeliveryChargeDraft] = useState("");
  const [paymentSummary, setPaymentSummary] = useState<Record<string, number>>({});
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [summaryError, setSummaryError] = useState("");
  const [paymentPreview, setPaymentPreview] = useState<{ order: Order; message: string; waUrl: string; isResend: boolean } | null>(null);
  const [paymentScreenshotUrl, setPaymentScreenshotUrl] = useState("");
  const [shipmentDraft, setShipmentDraft] = useState({ method: "rapido" as "rapido" | "porter" | "courier" | "other", providerName: "", courierCompany: "", trackingNumber: "", trackingUrl: "", dispatchDate: localDateTimeValue(), estimatedDeliveryDate: "", deliveryContactNumber: "", deliveryInstructions: "" });

  const getAdminToken = () => {
    const { accessToken, role, isAuthenticated } =
      useAuthStore.getState();

    if (!isAuthenticated || role !== "admin" || !accessToken) {
      throw new Error(
        "Admin authentication required. Please log in again."
      );
    }

    return accessToken;
  };

  // Fetch all orders
  const fetchOrders = useCallback(async (signal?: AbortSignal) => {
    setLoading(!ordersPresentRef.current);
    setRefreshing(true);
    setError("");

    try {
      getAdminToken();

      const params = new URLSearchParams();

      if (search.trim()) {
        params.set("search", search.trim());
      }

      if (status !== "all") {
        params.set("status", status);
      }
      if (paymentFilter !== "all") params.set("paymentStatus", paymentFilter);
      if (dateFrom) params.set("from", dateFrom);
      if (dateTo) params.set("to", dateTo);

      const result = await apiRequest<{ orders: Order[] }>(`/admin/orders?${params.toString()}`, signal ? { signal } : {});

      setOrders(Array.isArray(result.orders) ? result.orders : []);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      setError(
        typeof err === "object" && err !== null && "status" in err && err.status === 429
          ? "Too many requests. Please wait a moment."
          : err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [search, status, paymentFilter, dateFrom, dateTo]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      void fetchOrders(controller.signal);
    }, 300);

    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [fetchOrders]);

  const fetchPaymentSummary = useCallback(async (signal?: AbortSignal) => {
    setSummaryLoading(true);
    try {
      const data = await apiRequest<{ summary: Record<string, number> }>("/admin/orders/payment-summary", signal ? { signal } : {});
      setPaymentSummary(data.summary);
      setSummaryError("");
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      setSummaryError(typeof err === "object" && err !== null && "status" in err && err.status === 429
        ? "Too many requests. Please wait a moment."
        : err instanceof Error ? err.message : "Payment summary could not be refreshed.");
    } finally {
      setSummaryLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => void fetchPaymentSummary(controller.signal), 300);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [fetchPaymentSummary]);

  const updatePaymentSummary = useCallback((from: PaymentStatus, to: PaymentStatus, previousAmount: number, nextAmount: number) => {
    setPaymentSummary((current) => {
      const next = { ...current };
      if (from in next) next[from] = Math.max(0, (next[from] ?? 0) - 1);
      if (to in next) next[to] = (next[to] ?? 0) + 1;
      if (from === "paid") next.collected = Math.max(0, (next.collected ?? 0) - previousAmount);
      if (to === "paid") next.collected = (next.collected ?? 0) + nextAmount;
      return next;
    });
  }, []);

  // Fetch one order's full details
  const fetchOrderDetails = async (order: Order) => {
    setSelectedOrder(order);
    setDeliveryChargeDraft(order.deliveryCharge === null ? "" : String(order.deliveryCharge));
    setDetailsLoading(true);
    setDetailsError("");

    try {
      getAdminToken();

      const result = await apiRequest<{ order: Order }>(`/admin/orders/${order._id}`);
      const detailedOrder = result.order;

      if (!detailedOrder?._id) {
        throw new Error("The server returned an invalid order.");
      }

      setSelectedOrder(detailedOrder);
      setShipmentDraft({ method: detailedOrder.shipment?.method || "rapido", providerName: detailedOrder.shipment?.providerName || detailedOrder.shipment?.courierCompany || "", courierCompany: detailedOrder.shipment?.courierCompany || "", trackingNumber: detailedOrder.shipment?.trackingNumber || detailedOrder.deliveryReference || "", trackingUrl: detailedOrder.shipment?.trackingUrl || "", dispatchDate: localDateTimeFromIso(detailedOrder.shipment?.dispatchDate), estimatedDeliveryDate: detailedOrder.shipment?.estimatedDeliveryDate ? localDateTimeFromIso(detailedOrder.shipment.estimatedDeliveryDate) : "", deliveryContactNumber: detailedOrder.shipment?.deliveryContactNumber || "", deliveryInstructions: detailedOrder.shipment?.deliveryInstructions || "" });
    } catch (err) {
      setDetailsError(
        err instanceof Error
          ? err.message
          : "Unable to load order details."
      );
    } finally {
      setDetailsLoading(false);
    }
  };

  const saveShipment = async (action: "save" | "shipped" | "out_for_delivery" | "delivered" = "save") => {
    if (!selectedOrder) return;
    try {
      const result = await apiRequest<{ order: Order }>(`/admin/orders/${selectedOrder._id}/shipment`, { method: "POST", body: { ...shipmentDraft, dispatchDate: shipmentDraft.dispatchDate ? new Date(shipmentDraft.dispatchDate).toISOString() : undefined, estimatedDeliveryDate: shipmentDraft.estimatedDeliveryDate ? new Date(shipmentDraft.estimatedDeliveryDate).toISOString() : undefined, action } });
      setSelectedOrder(result.order); setOrders((current) => current.map((item) => item._id === result.order._id ? result.order : item));
      setSuccess(action === "save" ? "Shipment details saved." : `Order marked ${action.replaceAll("_", " ")}.`);
    } catch (err) { setDetailsError(err instanceof Error ? err.message : "Unable to save shipment."); }
  };

  const reviewDelivery = async (action: "confirm_delivered" | "keep_out_for_delivery") => {
    if (!selectedOrder) return;
    try {
      const result = await apiRequest<{ order: Order }>(`/admin/orders/${selectedOrder._id}/delivery-confirmation`, { method: "POST", body: { action } });
      setSelectedOrder(result.order); setOrders((current) => current.map((item) => item._id === result.order._id ? result.order : item));
      setSuccess(action === "confirm_delivered" ? "Order confirmed delivered." : "Order remains out for delivery.");
    } catch (err) { setDetailsError(err instanceof Error ? err.message : "Unable to review delivery confirmation."); }
  };

  // Update order status
  const updateStatus = async (
    orderId: string,
    newStatus: OrderStatus
  ) => {
    setUpdatingId(orderId);
    setError("");
    setSuccess("");

    try {
      getAdminToken();

      const result = await apiRequest<{ order?: Order }>(
        `/admin/orders/${orderId}`,
        {
          method: "PATCH",
          body: { status: newStatus },
        }
      );

      // Update the currently selected order immediately
      setSelectedOrder((current) =>
        current && current._id === orderId
          ? { ...current, ...(result.order ?? {}), status: newStatus }
          : current
      );

      await fetchOrders();
      setSuccess(`Order status updated to ${statusLabels[newStatus]}.`);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Status update failed."
      );
    } finally {
      setUpdatingId("");
    }
  };

  const openCreateForm = async () => {
    setError("");
    try {
      getAdminToken();
      const result = await apiRequest<{ products: ProductOption[] }>("/admin/products");
      setProducts((result.products || []).filter((product) => product.isAvailable));
      setShowCreateForm(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load products for the order.");
    }
  };

  const createManualOrder = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setCreating(true);
    setError("");
    try {
      getAdminToken();
      await apiRequest("/admin/orders", {
        method: "POST",
        body: {
          ...manualOrder,
          items: manualOrder.items.filter((item) => item.productId),
        },
      });
      setShowCreateForm(false);
      setManualOrder({ customerEmail: "", city: "", deliveryAddress: "", notes: "", items: [{ productId: "", quantity: 1 }] });
      setSuccess("Order recorded using current product prices and shop discount settings.");
      await fetchOrders();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to record the order.");
    } finally {
      setCreating(false);
    }
  };

  const saveDelivery = async () => {
    if (!selectedOrder) return;
    const deliveryCharge = deliveryChargeDraft.trim() === "" ? null : Number(deliveryChargeDraft);
    if (deliveryCharge !== null && (!Number.isFinite(deliveryCharge) || deliveryCharge < 0)) {
      setDetailsError("Enter a valid delivery charge or leave it blank until confirmed.");
      return;
    }
    try {
      const result = await apiRequest<{ order: Order }>(`/admin/orders/${selectedOrder._id}`, {
        method: "PATCH",
        body: { deliveryMethod: selectedOrder.deliveryMethod, deliveryCharge, deliveryReference: selectedOrder.deliveryReference || "", adminNote: selectedOrder.adminNote || "" },
      });
      updatePaymentSummary(selectedOrder.paymentStatus, result.order.paymentStatus, selectedOrder.totalAmount, result.order.totalAmount);
      setSelectedOrder(result.order);
      setOrders((current) => current.map((order) => order._id === result.order._id ? result.order : order));
      setDetailsError("");
      setSuccess("Delivery details and final payable amount saved.");
    } catch (err) {
      setDetailsError(err instanceof Error ? err.message : "Unable to save delivery details.");
    }
  };

  const reviewPayment = async (paymentStatus: "paid" | "rejected" | "refunded" | "under_review" | "pending") => {
    if (!selectedOrder || !window.confirm(`Change payment status to ${paymentStatus.replaceAll("_", " ")}?`)) return;
    const verifiedAmount = paymentStatus === "paid" ? Number(window.prompt("Enter the amount verified in your bank/UPI account:", String(selectedOrder.totalAmount))) : undefined;
    const note = ["rejected", "refunded"].includes(paymentStatus) ? window.prompt("Enter an explanation:") : undefined;
    if (paymentStatus === "paid" && verifiedAmount !== selectedOrder.totalAmount) { setDetailsError("Verified amount must match the current payable amount."); return; }
    if (note !== undefined && (!note || note.trim().length < 3)) return;
    try {
      const result = await apiRequest<{ order: Order }>(`/admin/orders/${selectedOrder._id}`, { method: "PATCH", body: { paymentStatus, verifiedAmount, ...(paymentStatus === "rejected" ? { paymentRejectionReason: note } : {}), ...(paymentStatus === "refunded" ? { refundNote: note } : {}) } });
      updatePaymentSummary(selectedOrder.paymentStatus, result.order.paymentStatus, selectedOrder.totalAmount, result.order.totalAmount);
      setSelectedOrder(result.order); setOrders((current) => current.map((order) => order._id === result.order._id ? result.order : order));
      setSuccess(`Payment status updated to ${paymentStatus.replaceAll("_", " ")}.`);
    } catch (err) { setDetailsError(err instanceof Error ? err.message : "Unable to update payment status."); }
  };

  const setPaymentDone = async (order: Order, done: boolean) => {
    try {
      const result = await apiRequest<{ order: Order }>(`/admin/orders/${order._id}`, { method: "PATCH", body: { paymentStatus: done ? "paid" : "pending", ...(done ? { verifiedAmount: order.totalAmount } : {}) } });
      updatePaymentSummary(order.paymentStatus, result.order.paymentStatus, order.totalAmount, result.order.totalAmount);
      setOrders((current) => current.map((item) => item._id === order._id ? result.order : item));
      setSelectedOrder((current) => current?._id === order._id ? result.order : current);
      setSuccess(done ? "Payment marked Paid / Verified." : "Payment marked Payment Pending.");
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to update payment status."); }
  };

  const previewPaymentScreenshot = async (orderId: string) => {
    try {
      const blob = await apiRequest<Blob>(`/admin/orders/${orderId}/payment-screenshot`, { responseType: "blob" });
      setPaymentScreenshotUrl(URL.createObjectURL(blob));
    } catch (err) { setDetailsError(err instanceof Error ? err.message : "Unable to load payment screenshot."); }
  };

  const previewPaymentInstructions = async (order: Order) => {
    setDetailsError("");
    setPaymentPreview(null);
    if (order.deliveryCharge === null) { setDetailsError("Save the delivery partner and actual delivery charge before preparing payment instructions."); return; }
    const isResend = Boolean(order.paymentHistory?.some((event) => ["payment_instructions_generated", "payment_instructions_updated", "payment_instructions_initiated", "payment_instructions_resent"].includes(event.action)));
    try {
      const result = await apiRequest<{ message: string; waUrl: string }>(`/admin/orders/${order._id}/payment-instructions`, { method: "POST", body: { preview: true } });
      setPaymentPreview({ order, message: result.message, waUrl: result.waUrl, isResend });
    } catch (err) { setDetailsError(err instanceof Error ? err.message : "Unable to preview payment instructions."); }
  };

  const sendPaymentInstructions = async () => {
    if (!paymentPreview) return;
    if (paymentPreview.isResend && !window.confirm("The latest payment instructions may already have been shared. Open a revised copy in WhatsApp?")) return;

    // Open synchronously from the admin click so the browser does not block the later URL update.
    const whatsappWindow = window.open("about:blank", "_blank");
    if (!whatsappWindow) {
      setDetailsError("Allow pop-ups to open WhatsApp. You can still copy the complete message below.");
      return;
    }
    whatsappWindow.opener = null;
    setDetailsError("");
    try {
      const result = await apiRequest<{ waUrl: string; message: string; order: Order }>(`/admin/orders/${paymentPreview.order._id}/payment-instructions`, {
        method: "POST",
        body: { confirmResend: paymentPreview.isResend },
      });
      if (!result.waUrl || !result.order?._id) throw new Error("The server did not return valid payment instructions.");
      whatsappWindow.location.href = result.waUrl;
      updatePaymentSummary(paymentPreview.order.paymentStatus, result.order.paymentStatus, paymentPreview.order.totalAmount, result.order.totalAmount);
      setOrders((current) => current.map((order) => order._id === result.order._id ? result.order : order));
      setSelectedOrder((current) => current?._id === result.order._id ? result.order : current);
      setPaymentPreview(null);
      setSuccess("Payment instructions were initiated in WhatsApp. Review the message and press Send there; this does not confirm delivery or payment.");
    } catch (err) {
      whatsappWindow.close();
      setDetailsError(err instanceof Error ? err.message : "Unable to open payment instructions in WhatsApp.");
    }
  };

  const copyPaymentMessage = async () => {
    if (!paymentPreview) return;
    try {
      await navigator.clipboard.writeText(paymentPreview.message);
      setSuccess("Payment message copied.");
    } catch {
      setDetailsError("The message could not be copied. Select and copy the preview text instead.");
    }
  };


  // Close modal with Escape key
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSelectedOrder(null);
      }
    };

    window.addEventListener("keydown", handleEscape);

    return () =>
      window.removeEventListener("keydown", handleEscape);
  }, []);

  const closeDetails = () => {
    if (!detailsLoading) {
      setSelectedOrder(null);
      setDetailsError("");
    }
  };

  // Statistics for currently loaded results
  const totalOrders = orders.length;

  const pendingOrders = orders.filter(
    (order) => order.status === "pending"
  ).length;

  const deliveredOrders = orders.filter(
    (order) => order.status === "delivered"
  ).length;
  const latestPaymentSubmission = (selectedOrder?.paymentSubmissions || []).slice(-1)[0];

  return (
    <main className="admin-orders-page">

      {/* PAGE HEADER */}
      <header className="admin-orders-header">
        <div>
          <p className="admin-eyebrow">
            ORDER MANAGEMENT
          </p>

          <h1>Customer Orders</h1>

          <p>
            View, track and manage orders placed by your customers.
          </p>
        </div>

        <div className="admin-order-header-actions">
          <button type="button" className="admin-refresh-button" onClick={() => void openCreateForm()}>
            <Plus size={16} /> Record order
          </button>
          <button
            type="button"
            className="admin-refresh-button"
            onClick={() => { void fetchOrders(); void fetchPaymentSummary(); }}
            disabled={loading || refreshing}
          >
            <RefreshCw size={16} className={refreshing ? "admin-spinning" : ""} />
            {refreshing ? "Refreshing" : "Refresh"}
          </button>
        </div>
      </header>

      {/* ERROR MESSAGE */}
      {error && (
        <div className="admin-error" role="alert">
          {error}
        </div>
      )}

      {success && (
        <div className="admin-success" role="status">
          {success}
        </div>
      )}

      {/* ORDER STATISTICS */}
      <section className="admin-order-stats">
        <article>
          <Package size={20} />
          <span>Orders shown</span>
          <strong>{totalOrders}</strong>
        </article>

        <article>
          <Clock size={20} />
          <span>Pending orders shown</span>
          <strong>{pendingOrders}</strong>
        </article>

        <article>
          <CheckCircle size={20} />
          <span>Delivered orders shown</span>
          <strong>{deliveredOrders}</strong>
        </article>
      </section>

      <section className="admin-order-stats payment-stats" aria-label="Payment summary">
        {[["pending", "Pending"], ["under_review", "Under review"], ["instructions_sent", "Instructions sent"], ["paid", "Verified"], ["rejected", "Rejected"]].map(([key, label]) => <article key={key}><CreditCard size={20} /><span>{label}</span><strong>{paymentSummary[key] ?? (summaryLoading ? "…" : "—")}</strong></article>)}
        <article><CheckCircle size={20} /><span>Total collected</span><strong>{summaryLoading && paymentSummary.collected === undefined ? "…" : formatCurrency(paymentSummary.collected ?? 0)}</strong></article>
      </section>
      {summaryError && <p className="admin-error" role="status">{summaryError}</p>}

      {/* SEARCH AND FILTER */}
      <section className="admin-orders-toolbar">
        <div className="admin-search">
          <Search size={18} />

          <input
            type="search"
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
            placeholder="Search order number, customer or phone..."
          />
        </div>

        <select
          value={status}
          onChange={(event) =>
            setStatus(event.target.value)
          }
          aria-label="Filter orders by status"
        >
          <option value="all">All statuses</option>

          {statuses.map((item) => (
            <option key={item} value={item}>
              {statusLabels[item]}
            </option>
          ))}
        </select>
        <select value={paymentFilter} onChange={(event) => setPaymentFilter(event.target.value)} aria-label="Filter by payment status">
          <option value="all">All payment statuses</option>
          <option value="pending">Payment pending</option><option value="under_review">Under review</option><option value="instructions_sent">Instructions sent</option><option value="paid">Paid / verified</option><option value="rejected">Rejected</option><option value="refunded">Refunded</option>
        </select>
        <label>From <input aria-label="Orders from date" type="date" value={dateFrom} onChange={(event) => setDateFrom(event.target.value)} /></label>
        <label>To <input aria-label="Orders to date" type="date" value={dateTo} onChange={(event) => setDateTo(event.target.value)} /></label>
      </section>

      {/* ORDERS LIST */}
      <section className="admin-orders-list">
        {loading ? (
          <div className="admin-orders-message">
            <RefreshCw size={22} className="admin-spinning" />
            <p>Loading orders...</p>
          </div>
        ) : orders.length === 0 ? (
          <div className="admin-orders-message">
            <Package size={30} />
            <p>No orders found.</p>
            <span>
              New customer orders will appear here.
            </span>
          </div>
        ) : (
          orders.map((order) => (
            <article
              className="admin-order-card"
              key={order._id}
            >

              {/* ORDER HEADER */}
              <div className="admin-order-card-top">
                <div>
                  <strong>{order.orderNumber}</strong>
                  <span>{formatDate(order.createdAt)}</span>
                </div>

                <span
                  className={`order-status status-${order.status}`}
                >
                  {statusLabels[order.status]}
                </span>
                {order.deliveryConfirmation?.status === "pending" && <span className="order-status status-ready_for_dispatch">Customer reports received · review</span>}
              </div>

              {/* CUSTOMER */}
              <div className="admin-order-customer">
                <strong>{order.customerName}</strong>
                <span>{order.customerPhone}</span>
                <span>{order.customerEmail}</span>
              </div>

              {/* PRODUCTS */}
              <div className="admin-order-items">
                {order.items.map((item, index) => (
                  <div key={`${order._id}-${index}`}>
                    <span>
                      {item.productName} × {item.quantity}
                    </span>

                    <strong>
                      {formatCurrency(item.subtotal)}
                    </strong>
                  </div>
                ))}
              </div>

              {/* PRICE SUMMARY */}
              <div className="admin-order-total">
                <span>Subtotal</span>
                <span>{formatCurrency(order.subtotal)}</span>

                <span>Discount</span>
                <span>−{formatCurrency(order.discount)}</span>

                <strong>Total</strong>
                <strong>
                  {formatCurrency(order.totalAmount)}
                </strong>
              </div>

              {/* DELIVERY */}
              <div className="admin-order-delivery">
                <Truck size={17} />

                <span>
                  {order.deliveryMethod} · {order.city}
                </span>

                <span>
                  Delivery:{" "}
                  {order.deliveryCharge === null
                    ? "To be confirmed"
                    : formatCurrency(order.deliveryCharge)}
                </span>
              </div>

              {/* ADDRESS */}
              <div className="admin-order-address">
                <strong>Delivery address</strong>
                <p>{order.deliveryAddress}</p>
              </div>

              {/* ACTIONS */}
              <div className="admin-order-footer">
                <span>
                  Payment: <strong>{order.paymentStatus === "unpaid" ? "Pending" : order.paymentStatus.replaceAll("_", " ")}</strong>
                </span>
                <div className="admin-payment-quick-actions" role="group" aria-label="Update payment status">
                  <button type="button" className="payment-done-button" aria-pressed={order.paymentStatus === "paid"} disabled={order.paymentStatus === "refunded"} onClick={() => void setPaymentDone(order, true)}>Payment Done</button>
                  <button type="button" className="payment-not-done-button" aria-pressed={order.paymentStatus !== "paid" && order.paymentStatus !== "refunded"} disabled={order.paymentStatus === "refunded"} onClick={() => void setPaymentDone(order, false)}>Payment Not Done</button>
                </div>

                <label>
                  Update status

                  <select
                    value={order.status}
                    disabled={updatingId === order._id}
                    onChange={(event) =>
                      void updateStatus(
                        order._id,
                        event.target.value as OrderStatus
                      )
                    }
                  >
                    {editableStatuses.map((item) => (
                      <option key={item} value={item}>
                        {statusLabels[item]}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {/* VIEW DETAILS */}
              <button
                type="button"
                className="admin-view-details"
                onClick={() => void fetchOrderDetails(order)}
              >
                <Eye size={16} />
                View full order details
              </button>
              {(order.status === "reviewed" || order.status === "awaiting_payment") && (order.paymentStatus === "pending" || order.paymentStatus === "under_review" || order.paymentStatus === "rejected" || order.paymentStatus === "instructions_sent") && (
                <button type="button" className="admin-view-details" onClick={() => void previewPaymentInstructions(order)}>
                  <MessageCircle size={16} /> Send Payment Instructions
                </button>
              )}
            </article>
          ))
        )}
      </section>

      {showCreateForm && (
        <div className="admin-modal-overlay" onClick={() => setShowCreateForm(false)}>
          <section className="admin-order-modal admin-manual-order-modal" role="dialog" aria-modal="true" aria-labelledby="create-order-title" onClick={(event) => event.stopPropagation()}>
            <header className="admin-modal-header">
              <div><p className="admin-eyebrow">WHATSAPP ENQUIRY FOLLOW-UP</p><h2 id="create-order-title">Record reviewed order</h2></div>
              <button type="button" className="admin-modal-close" onClick={() => setShowCreateForm(false)} aria-label="Close"> <X size={20} /></button>
            </header>
            <p className="admin-order-help">Use an existing customer account. Product prices and discounts are recalculated by the server.</p>
            <form className="admin-manual-order-form" onSubmit={createManualOrder}>
              <label>Customer account email<input type="email" required value={manualOrder.customerEmail} onChange={(event) => setManualOrder({ ...manualOrder, customerEmail: event.target.value })} /></label>
              <div className="admin-manual-items">
                {manualOrder.items.map((item, index) => (
                  <div className="admin-manual-item-row" key={index}>
                    <select required value={item.productId} onChange={(event) => setManualOrder((current) => ({ ...current, items: current.items.map((entry, entryIndex) => entryIndex === index ? { ...entry, productId: event.target.value } : entry) }))}>
                      <option value="">Choose available product</option>
                      {products.map((product) => <option key={product.productId} value={product.productId}>{product.name} · {product.weight} · ₹{product.price}</option>)}
                    </select>
                    <input aria-label="Quantity" type="number" min="1" max="100" required value={item.quantity} onChange={(event) => setManualOrder((current) => ({ ...current, items: current.items.map((entry, entryIndex) => entryIndex === index ? { ...entry, quantity: Number(event.target.value) } : entry) }))} />
                    {manualOrder.items.length > 1 && <button type="button" onClick={() => setManualOrder((current) => ({ ...current, items: current.items.filter((_, entryIndex) => entryIndex !== index) }))}>Remove</button>}
                  </div>
                ))}
                <button type="button" className="admin-add-order-item" onClick={() => setManualOrder((current) => ({ ...current, items: [...current.items, { productId: "", quantity: 1 }] }))}>Add product</button>
              </div>
              <label>City<input required minLength={2} value={manualOrder.city} onChange={(event) => setManualOrder({ ...manualOrder, city: event.target.value })} /></label>
              <label>Delivery address<textarea required minLength={5} value={manualOrder.deliveryAddress} onChange={(event) => setManualOrder({ ...manualOrder, deliveryAddress: event.target.value })} /></label>
              <label>Order notes<textarea value={manualOrder.notes} onChange={(event) => setManualOrder({ ...manualOrder, notes: event.target.value })} /></label>
              {error && <p className="admin-error" role="alert">{error}</p>}
              <button type="submit" className="admin-refresh-button" disabled={creating}>{creating ? "Recording..." : "Record order"}</button>
            </form>
          </section>
        </div>
      )}

      {/* ORDER DETAILS MODAL */}
      {selectedOrder && (
        <div
          className="admin-modal-overlay"
          onClick={closeDetails}
        >
          <section
            className="admin-order-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-order-modal-title"
            onClick={(event) => event.stopPropagation()}
          >

            {/* MODAL HEADER */}
            <header className="admin-modal-header">
              <div>
                <p className="admin-eyebrow">
                  ORDER DETAILS
                </p>

                <h2 id="admin-order-modal-title">
                  {selectedOrder.orderNumber}
                </h2>

                <span className="admin-modal-date">
                  <CalendarDays size={14} />
                  {formatDate(selectedOrder.createdAt)}
                </span>
              </div>

              <button
                type="button"
                className="admin-modal-close"
                onClick={closeDetails}
                aria-label="Close order details"
                disabled={detailsLoading}
              >
                <X size={20} />
              </button>
            </header>

            {detailsError && (
              <div className="admin-error" role="alert">
                {detailsError}
              </div>
            )}

            {detailsLoading ? (
              <div className="admin-detail-loading">
                <RefreshCw
                  size={24}
                  className="admin-spinning"
                />
                <p>Loading complete order details...</p>
              </div>
            ) : (
              <>

                {/* CURRENT STATUS */}
                <div className="admin-detail-status">
                  <span>Current order status</span>

                  <span
                    className={`order-status status-${selectedOrder.status}`}
                  >
                    {statusLabels[selectedOrder.status]}
                  </span>
                </div>

                {/* CUSTOMER INFORMATION */}
                <div className="admin-detail-section">
                  <h3>
                    <User size={18} />
                    Customer information
                  </h3>

                  <div className="admin-detail-info">
                    <p>
                      <User size={15} />
                      <span>
                        <strong>Name</strong>
                        {selectedOrder.customerName}
                      </span>
                    </p>

                    <p>
                      <Phone size={15} />
                      <span>
                        <strong>Phone</strong>
                        {selectedOrder.customerPhone}
                      </span>
                    </p>

                    <p>
                      <Mail size={15} />
                      <span>
                        <strong>Email</strong>
                        {selectedOrder.customerEmail}
                      </span>
                    </p>
                  </div>
                </div>

                {/* DELIVERY INFORMATION */}
                <div className="admin-detail-section">
                  <h3>
                    <MapPin size={18} />
                    Delivery information
                  </h3>

                  <div className="admin-detail-info">
                    <p>
                      <MapPin size={15} />
                      <span>
                        <strong>Address</strong>
                        {selectedOrder.deliveryAddress}
                      </span>
                    </p>

                    <p>
                      <span>
                        <strong>City</strong>
                        {selectedOrder.city}
                      </span>
                    </p>

                    <p>
                      <span>
                        <strong>Delivery method</strong>
                        {selectedOrder.deliveryMethod}
                      </span>
                    </p>

                    <p>
                      <span>
                        <strong>Delivery charge</strong>
                        {selectedOrder.deliveryCharge === null
                          ? "To be confirmed"
                          : formatCurrency(
                              selectedOrder.deliveryCharge
                            )}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="admin-detail-section">
                  <h3><Truck size={18} /> Delivery charge management</h3>
                  <div className="admin-delivery-editor">
                    <label>Delivery partner
                      <select value={selectedOrder.deliveryMethod} onChange={(event) => setSelectedOrder({ ...selectedOrder, deliveryMethod: event.target.value as DeliveryMethod })}>
                        <option value="rapido">Rapido</option>
                        <option value="porter">Porter</option>
                        <option value="courier">Courier</option>
                        <option value="other">Other / Manual</option>
                      </select>
                    </label>
                    <label>Actual delivery charge
                      <input type="number" min="0" step="0.01" value={deliveryChargeDraft} onChange={(event) => setDeliveryChargeDraft(event.target.value)} placeholder="Leave blank until confirmed" />
                    </label>
                    <label>Delivery reference / tracking (optional)
                      <input maxLength={200} value={selectedOrder.deliveryReference || ""} onChange={(event) => setSelectedOrder({ ...selectedOrder, deliveryReference: event.target.value })} />
                    </label>
                    <label>Internal admin note (optional)
                      <textarea maxLength={1000} value={selectedOrder.adminNote || ""} onChange={(event) => setSelectedOrder({ ...selectedOrder, adminNote: event.target.value })} />
                    </label>
                    <button type="button" className="admin-refresh-button" onClick={() => void saveDelivery()}>Save delivery and total</button>
                    <p>Final payable amount is calculated by the backend from subtotal − discount + confirmed delivery charge.</p>
                  </div>
                </div>

                <div className="admin-detail-section">
                  <h3><Truck size={18} /> Shipment management</h3>
                  {selectedOrder.status !== "ready_for_dispatch" && selectedOrder.status !== "shipped" && selectedOrder.status !== "out_for_delivery" && selectedOrder.status !== "delivered" && <button type="button" className="admin-refresh-button" onClick={() => void updateStatus(selectedOrder._id, "ready_for_dispatch")}>Mark Ready for Dispatch</button>}
                  {["ready_for_dispatch", "shipped", "out_for_delivery", "delivered"].includes(selectedOrder.status) && <div className="admin-delivery-editor shipment-management-editor">
                    <p className="shipment-status-current">Current delivery status: <strong>{statusLabels[selectedOrder.status]}</strong></p>
                    <label>Delivery status<select value={selectedOrder.status} onChange={(event) => { const next = event.target.value; if (next === "shipped" || next === "out_for_delivery" || next === "delivered") void saveShipment(next); }}><option value="ready_for_dispatch">Ready for Dispatch</option><option value="shipped" disabled={selectedOrder.status !== "ready_for_dispatch" && selectedOrder.status !== "shipped"}>Shipped</option><option value="out_for_delivery" disabled={selectedOrder.status !== "shipped" && selectedOrder.status !== "out_for_delivery"}>Out for Delivery</option><option value="delivered" disabled={selectedOrder.status !== "out_for_delivery" && selectedOrder.status !== "delivered"}>Delivered</option></select></label>
                    <label>Delivery partner / shipping service<select value={shipmentDraft.method} onChange={(event) => setShipmentDraft({ ...shipmentDraft, method: event.target.value as typeof shipmentDraft.method })}><option value="rapido">Rapido</option><option value="porter">Porter</option><option value="courier">Courier</option><option value="other">Other</option></select></label>
                    {(shipmentDraft.method === "courier" || shipmentDraft.method === "other") && <label>{shipmentDraft.method === "courier" ? "Courier company" : "Delivery partner name"}<input required maxLength={100} value={shipmentDraft.providerName} onChange={(event) => setShipmentDraft({ ...shipmentDraft, providerName: event.target.value, courierCompany: event.target.value })} placeholder={shipmentDraft.method === "courier" ? "e.g. DTDC" : "Enter service name"} /></label>}
                    <label>{shipmentDraft.method === "courier" ? "Consignment number" : shipmentDraft.method === "porter" ? "Booking ID" : "Delivery ID / Booking ID"}<input required maxLength={120} value={shipmentDraft.trackingNumber} onChange={(event) => setShipmentDraft({ ...shipmentDraft, trackingNumber: event.target.value })} placeholder="Enter the actual shipment reference" /></label>
                    <label>Delivery partner contact (optional)<input value={shipmentDraft.deliveryContactNumber} onChange={(event) => setShipmentDraft({ ...shipmentDraft, deliveryContactNumber: event.target.value })} /></label>
                    <label>Tracking website URL (optional)<input type="url" value={shipmentDraft.trackingUrl} onChange={(event) => setShipmentDraft({ ...shipmentDraft, trackingUrl: event.target.value })} placeholder="https://…" /></label>
                    <label>Dispatch date and time<input type="datetime-local" value={shipmentDraft.dispatchDate} onChange={(event) => setShipmentDraft({ ...shipmentDraft, dispatchDate: event.target.value })} /></label>
                    <label>Expected delivery date (optional)<input type="datetime-local" value={shipmentDraft.estimatedDeliveryDate} onChange={(event) => setShipmentDraft({ ...shipmentDraft, estimatedDeliveryDate: event.target.value })} /></label>
                    <label>Delivery instructions (optional)<textarea maxLength={500} value={shipmentDraft.deliveryInstructions} onChange={(event) => setShipmentDraft({ ...shipmentDraft, deliveryInstructions: event.target.value })} /></label>
                    <div className="shipment-action-row"><button type="button" className="admin-refresh-button" onClick={() => void saveShipment("save")}>Save Shipment Details</button>
                      {selectedOrder.status === "ready_for_dispatch" && <button type="button" className="payment-done-button" onClick={() => void saveShipment("shipped")}>Mark as Shipped</button>}
                      {selectedOrder.status === "shipped" && <button type="button" className="payment-done-button" onClick={() => void saveShipment("out_for_delivery")}>Mark as Out for Delivery</button>}
                      {selectedOrder.status === "out_for_delivery" && <button type="button" className="payment-done-button" onClick={() => void saveShipment("delivered")}>Confirm Delivered</button>}
                    </div>
                    {selectedOrder.shipment && <p className="shipment-saved-summary">{selectedOrder.shipment.providerName || selectedOrder.shipment.courierCompany || selectedOrder.shipment.method} · ID {selectedOrder.shipment.trackingNumber || "Not set"}{selectedOrder.shipment.dispatchedAt ? ` · Shipped ${formatDate(selectedOrder.shipment.dispatchedAt)}` : ""}</p>}
                  </div>}
                  {selectedOrder.deliveryConfirmation?.status === "pending" && <section className="admin-payment-proof-card"><h4>Customer reports receiving this order</h4><p>{selectedOrder.customerName} · {selectedOrder.customerPhone}</p><p>Requested {formatDate(selectedOrder.deliveryConfirmation.requestedAt)}</p><div className="admin-proof-actions"><button type="button" className="payment-done-button" onClick={() => void reviewDelivery("confirm_delivered")}>Confirm Delivered</button><button type="button" className="payment-not-done-button" onClick={() => void reviewDelivery("keep_out_for_delivery")}>Keep as Out for Delivery</button></div></section>}
                  {selectedOrder.deliveryConfirmation?.status === "confirmed" && <p>Customer delivery confirmation reviewed and marked delivered.</p>}
                </div>

                <div className="admin-detail-section payment-management-panel">
                  <h3><CreditCard size={18} /> Payment management</h3>
                  <p>Customer WhatsApp: <strong>{selectedOrder.customerPhone}</strong></p>
                  <section className="admin-payment-proof-card">
                    <h4>Payment Screenshot</h4>
                    {latestPaymentSubmission?.screenshot ? <>
                      <p>Uploaded {formatDate(latestPaymentSubmission.submittedAt)} · {latestPaymentSubmission.status}</p>
                      <button type="button" className="admin-view-details" onClick={() => void previewPaymentScreenshot(selectedOrder._id)}>Preview screenshot</button>
                      {paymentScreenshotUrl && <div className="admin-proof-preview"><img src={paymentScreenshotUrl} alt={`Payment screenshot from ${selectedOrder.customerPhone}`} /><button type="button" className="admin-view-details" onClick={() => { URL.revokeObjectURL(paymentScreenshotUrl); setPaymentScreenshotUrl(""); }}>Close preview</button></div>}
                      {latestPaymentSubmission.status === "submitted" && <div className="admin-proof-actions"><button type="button" className="payment-done-button" onClick={() => void setPaymentDone(selectedOrder, true)}>Verify Payment</button><button type="button" className="payment-not-done-button" onClick={() => void reviewPayment("rejected")}>Reject Payment</button></div>}
                    </> : <p>No payment screenshot uploaded.</p>}
                  </section>
                  <div className="payment-status-cards">
                    {([["pending", "Payment Pending"], ["under_review", "Under Review"], ["instructions_sent", "Instructions Sent"], ["paid", "Paid / Verified"], ["rejected", "Payment Rejected"], ["refunded", "Refunded"]] as const).map(([key, label], index) => <motion.button type="button" key={key} className={`payment-status-card ${selectedOrder.paymentStatus === key ? "active" : ""}`} aria-pressed={selectedOrder.paymentStatus === key} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.035 }} whileTap={{ scale: 0.98 }} onClick={() => key === "paid" || key === "rejected" || key === "refunded" || key === "under_review" || key === "pending" ? void reviewPayment(key) : undefined}>{label}</motion.button>)}
                  </div>
                  {selectedOrder.paymentStatus !== "paid" && selectedOrder.paymentStatus !== "refunded" && ["pending", "under_review", "instructions_sent", "rejected"].includes(selectedOrder.paymentStatus) && <button type="button" className="admin-refresh-button" disabled={selectedOrder.deliveryCharge === null} onClick={() => void previewPaymentInstructions(selectedOrder)}><MessageCircle size={16} /> {selectedOrder.paymentStatus === "instructions_sent" ? "Resend Instructions" : "Send Payment Instructions"}</button>}
                  {selectedOrder.paymentStatus === "paid" && <button type="button" className="admin-view-details" onClick={() => void reviewPayment("refunded")}>Mark refunded</button>}
                  <p className="payment-manual-note">WhatsApp opens with a prepared message to the customer's mobile. Review and press Send manually. Verify payment against the bank account before marking paid.</p>
                  <h4>Payment history</h4>
                  <ol className="payment-history-timeline">
                    {(selectedOrder.paymentHistory || []).slice().reverse().map((event, index) => <motion.li key={`${event.createdAt}-${index}`} initial={{ opacity: 0, x: -5 }} animate={{ opacity: 1, x: 0 }}><strong>{event.action.replaceAll("_", " ")}{event.version ? ` · v${event.version}` : ""}</strong><span>{formatDate(event.createdAt)}{event.adminId ? ` - Admin ${event.adminId}` : ""}</span>{event.reference && <span>Reference {event.reference}</span>}{event.amount !== undefined && <span>{formatCurrency(event.amount)}</span>}{event.note && <p>{event.note}</p>}</motion.li>)}
                    {!selectedOrder.paymentHistory?.length && <li><strong>Payment pending</strong><span>{formatDate(selectedOrder.createdAt)}</span></li>}
                  </ol>
                  {paymentPreview?.order._id === selectedOrder._id && <div className="payment-message-preview" role="dialog" aria-modal="true" aria-label="Payment instruction preview">
                    <h4>{paymentPreview.isResend ? "Resend Payment Instructions" : "Payment Instructions Preview"}</h4>
                    <p>Order {paymentPreview.order.orderNumber} · payable {formatCurrency(paymentPreview.order.totalAmount)}</p>
                    <pre>{paymentPreview.message}</pre>
                    <div className="admin-proof-actions">
                      <button type="button" className="admin-view-details" onClick={() => setPaymentPreview(null)}>Cancel</button>
                      <button type="button" className="admin-view-details" onClick={() => void copyPaymentMessage()}>Copy Message</button>
                      <button type="button" className="admin-refresh-button" onClick={() => void sendPaymentInstructions()}>Open WhatsApp &amp; Send Instructions</button>
                    </div>
                  </div>}
                </div>

                {/* ORDERED PRODUCTS */}
                <div className="admin-detail-section">
                  <h3>
                    <Package size={18} />
                    Ordered products
                  </h3>

                  <div className="admin-detail-products">
                    {selectedOrder.items.map((item, index) => (
                      <div
                        className="admin-detail-product"
                        key={`${selectedOrder._id}-${index}`}
                      >
                        {item.image && <img src={item.image} alt={item.productName} loading="lazy" width={46} height={46} style={{ objectFit: "cover", borderRadius: 8, marginRight: 10 }} />}
                        <div>
                          <strong>{item.productName}</strong>

                          <p>
                            {item.quantity} × {item.unit}
                            {" · "}
                            {formatCurrency(item.unitPrice)}
                          </p>
                        </div>

                        <strong>
                          {formatCurrency(item.subtotal)}
                        </strong>
                      </div>
                    ))}
                  </div>
                </div>

                {/* PAYMENT SUMMARY */}
                <div className="admin-detail-section">
                  <h3>
                    <CreditCard size={18} />
                    Payment summary
                  </h3>

                  <div className="admin-detail-product">
                    <span>Subtotal</span>
                    <strong>
                      {formatCurrency(selectedOrder.subtotal)}
                    </strong>
                  </div>

                  <div className="admin-detail-product">
                    <span>Discount</span>
                    <strong>
                      −{formatCurrency(selectedOrder.discount)}
                    </strong>
                  </div>

                  <div className="admin-detail-product">
                    <span>Delivery charge</span>
                    <strong>
                      {selectedOrder.deliveryCharge === null
                        ? "To be confirmed"
                        : formatCurrency(
                            selectedOrder.deliveryCharge
                          )}
                    </strong>
                  </div>

                  <div className="admin-detail-grand-total">
                    <strong>Order total</strong>
                    <strong>
                      {formatCurrency(selectedOrder.totalAmount)}
                    </strong>
                  </div>

                  <p className="admin-detail-payment">
                    Payment status:{" "}
                    <strong>
                      {selectedOrder.paymentStatus.toUpperCase()}
                    </strong>
                  </p>
                </div>

                {/* CUSTOMER NOTES */}
                {selectedOrder.notes && (
                  <div className="admin-detail-section">
                    <h3>Customer notes</h3>
                    <p className="admin-customer-notes">
                      {selectedOrder.notes}
                    </p>
                  </div>
                )}

                {/* ORDER TIMELINE */}
                <div className="admin-detail-section">
                  <h3>
                    <Clock size={18} />
                    Order information
                  </h3>

                  <div className="admin-order-timeline">
                    <div>
                      <span className="timeline-dot" />
                      <span>
                        <strong>Order placed</strong>
                        <p>{formatDate(selectedOrder.createdAt)}</p>
                      </span>
                    </div>

                    {selectedOrder.updatedAt &&
                      selectedOrder.updatedAt !==
                        selectedOrder.createdAt && (
                        <div>
                          <span className="timeline-dot" />
                          <span>
                            <strong>Last updated</strong>
                            <p>
                              {formatDate(selectedOrder.updatedAt)}
                            </p>
                          </span>
                        </div>
                      )}
                  </div>
                </div>

                {/* MODAL FOOTER */}
                <footer className="admin-modal-footer">
                  <button
                    type="button"
                    onClick={closeDetails}
                  >
                    Close details
                  </button>
                </footer>
              </>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
