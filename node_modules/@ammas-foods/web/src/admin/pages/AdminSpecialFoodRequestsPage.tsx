
import { useCallback, useEffect, useState } from "react";
import {
  Search,
  RefreshCw,
  Eye,
  CheckCircle,
  XCircle,
  Clock,
  CalendarDays,
  User,
  Phone,
  MapPin,
  IndianRupee,
  X,
  ClipboardList,
  MessageSquare,
} from "lucide-react";

import { useAuthStore } from "../../store/authStore";
import { apiRequest } from "../../services/api";
import "../styles/admin-special-food-requests.css";


type RequestStatus =
  | "pending"
  | "under_review"
  | "approved"
  | "rejected"
  | "cancelled"
  | "completed";

interface RequestItem {
  foodId: string;
  foodName: string;
  quantity: number;
  unitPriceAtRequest: number;
  priceType?: "fixed" | "quotation";
}

interface SpecialFoodRequest {
  _id: string;
  requestNumber: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  items: RequestItem[];
  preferredDate: string;
  deliveryAddress: string;
  city: string;
  notes?: string;
  status: RequestStatus;
  confirmedTotalPrice?: number;
  adminResponse?: string;
  createdAt: string;
  reviewedAt?: string;
  statusHistory?: { fromStatus?: RequestStatus; toStatus: RequestStatus; changedBy?: string; changedAt: string; remarks?: string }[];
  updatedAt?: string;
}

interface Pagination {
  currentPage: number;
  totalPages: number;
  totalRequests: number;
  limit: number;
}

const statusLabels: Record<RequestStatus, string> = {
  pending: "Pending Approval",
  under_review: "Under Review",
  approved: "Approved",
  rejected: "Rejected",
  cancelled: "Cancelled",
  completed: "Completed",
};

const formatDate = (date: string) =>
  new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

const formatDateTime = (date: string) =>
  new Date(date).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(amount);

const AdminSpecialFoodRequestsPage = () => {
  const accessToken = useAuthStore((state) => state.accessToken);

  const [requests, setRequests] = useState<SpecialFoodRequest[]>([]);
  const [selectedRequest, setSelectedRequest] =
    useState<SpecialFoodRequest | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState<Pagination>({
    currentPage: 1,
    totalPages: 1,
    totalRequests: 0,
    limit: 10,
  });

  const [confirmedPrice, setConfirmedPrice] = useState("");
  const [adminResponse, setAdminResponse] = useState("");

  const fetchRequests = useCallback(async () => {
    if (!accessToken) {
      setError("Admin session not found. Please log in again.");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const params = new URLSearchParams({
        page: String(page),
        limit: "10",
        search,
        status: statusFilter,
      });

      const result = await apiRequest<{ requests: SpecialFoodRequest[]; pagination: Pagination }>(`/admin/special-food-requests?${params}`);

      setRequests(result.requests || []);
      setPagination(result.pagination);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load special food requests."
      );
    } finally {
      setLoading(false);
    }
  }, [accessToken, page, search, statusFilter]);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      void fetchRequests();
    }, 300);

    return () => window.clearTimeout(timeout);
  }, [fetchRequests]);

  const openRequest = async (request: SpecialFoodRequest) => {
    try {
      const result = await apiRequest<{ request: SpecialFoodRequest }>(`/admin/special-food-requests/${request._id}`);

      const details = result.request as SpecialFoodRequest;

      setSelectedRequest(details);
      setConfirmedPrice(
        details.confirmedTotalPrice !== undefined
          ? String(details.confirmedTotalPrice)
          : ""
      );
      setAdminResponse(details.adminResponse || "");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to open request."
      );
    }
  };

  const updateRequest = async (status: RequestStatus) => {
    if (!selectedRequest) return;

    const payload: {
      status: RequestStatus;
      confirmedTotalPrice?: number;
      adminResponse: string;
    } = {
      status,
      adminResponse: adminResponse.trim(),
    };

    if (status === "approved") {
      const price = Number(confirmedPrice);

      if (
        confirmedPrice.trim() === "" ||
        !Number.isFinite(price) ||
        price < 0
      ) {
        setError("Enter a valid confirmed total price before approval.");
        return;
      }

      payload.confirmedTotalPrice = price;
    }

    try {
      setSaving(true);
      setError("");

      const result = await apiRequest<{ request: SpecialFoodRequest }>(
        `/admin/special-food-requests/${selectedRequest._id}`,
        {
          method: "PATCH",
          body: payload,
        }
      );

      setSelectedRequest(result.request);
      await fetchRequests();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update request."
      );
    } finally {
      setSaving(false);
    }
  };

  const contactCustomer = async () => {
    if (!selectedRequest || !["approved", "rejected", "completed"].includes(selectedRequest.status)) return;
    const customerPhone = selectedRequest.customerPhone.replace(/\D/g, "");
    const customerWhatsapp = customerPhone.startsWith("91") ? customerPhone : `91${customerPhone}`;
    if (!/^91[6-9]\d{9}$/.test(customerWhatsapp)) {
      setError("The saved customer mobile number is not valid for WhatsApp.");
      return;
    }
    const whatsappWindow = window.open("about:blank", "_blank");
    if (!whatsappWindow) {
      setError("Allow pop-ups to open the customer WhatsApp message.");
      return;
    }
    whatsappWindow.opener = null;
    try {
      const settings = await apiRequest<{ settings: { whatsappNumber: string } }>("/shop/settings");
      const businessWhatsapp = settings.settings.whatsappNumber.replace(/\D/g, "");
      const message = [
        "SPECIAL FOOD REQUEST UPDATE — AMMA'S FOODS AND PICKLES",
        `Request reference: ${selectedRequest.requestNumber}`,
        `Customer: ${selectedRequest.customerName}`,
        "Requested foods:",
        ...selectedRequest.items.map((item) => `${item.foodName} × ${item.quantity}`),
        `Requested date: ${formatDate(selectedRequest.preferredDate)}`,
        `Decision: ${statusLabels[selectedRequest.status]}`,
        ...(selectedRequest.confirmedTotalPrice !== undefined ? [`Shop-confirmed request total: ${formatCurrency(selectedRequest.confirmedTotalPrice)}`] : []),
        `Admin remarks: ${selectedRequest.adminResponse?.trim() || adminResponse.trim() || "No additional remarks."}`,
        `Business WhatsApp contact: +${businessWhatsapp}`,
        "This is a special food request update, not an order confirmation. Payment has not been received or confirmed.",
      ].join("\n");
      whatsappWindow.location.href = `https://wa.me/${customerWhatsapp}?text=${encodeURIComponent(message)}`;
    } catch (err) {
      whatsappWindow.close();
      setError(err instanceof Error ? err.message : "Unable to prepare WhatsApp notification.");
    }
  };

  const pendingCount = requests.filter(
    (request) => request.status === "pending"
  ).length;

  const reviewCount = requests.filter(
    (request) => request.status === "under_review"
  ).length;

  const approvedCount = requests.filter(
    (request) => request.status === "approved"
  ).length;

  return (
    <div className="admin-content special-requests-page">
      <div className="special-requests-heading">
        <div>
          <span className="admin-eyebrow">ORDER MANAGEMENT</span>
          <h1>Special Food Requests</h1>
          <p>
            Review customer requests and confirm availability,
            quantities and final pricing.
          </p>
        </div>

        <button
          className="special-refresh-button"
          onClick={() => void fetchRequests()}
          disabled={loading}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      <div className="special-request-stats">
        <div className="special-stat-card">
          <span>Showing Pending</span>
          <strong>{pendingCount}</strong>
          <Clock size={21} />
        </div>

        <div className="special-stat-card">
          <span>Under Review</span>
          <strong>{reviewCount}</strong>
          <ClipboardList size={21} />
        </div>

        <div className="special-stat-card">
          <span>Approved</span>
          <strong>{approvedCount}</strong>
          <CheckCircle size={21} />
        </div>

        <div className="special-stat-card">
          <span>Total Requests</span>
          <strong>{pagination.totalRequests}</strong>
          <MessageSquare size={21} />
        </div>
      </div>

      {error && (
        <div className="special-request-error">
          {error}
          <button onClick={() => setError("")} aria-label="Dismiss error">
            <X size={16} />
          </button>
        </div>
      )}

      <div className="special-request-toolbar">
        <div className="special-search">
          <Search size={18} />
          <input
            type="search"
            placeholder="Search request number, customer, phone..."
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
          />
        </div>

        <select
          value={statusFilter}
          onChange={(event) => {
            setStatusFilter(event.target.value);
            setPage(1);
          }}
          aria-label="Filter requests by status"
        >
          <option value="all">All requests</option>
          <option value="pending">Pending</option>
          <option value="under_review">Under Review</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="cancelled">Cancelled</option>
          <option value="completed">Completed</option>
        </select>
      </div>

      <div className="special-request-table-card">
        <div className="special-table-title">
          <h2>Customer Requests</h2>
          <span>{pagination.totalRequests} requests</span>
        </div>

        {loading ? (
          <div className="special-empty-state">
            <RefreshCw className="special-spin" size={25} />
            <p>Loading food requests...</p>
          </div>
        ) : requests.length === 0 ? (
          <div className="special-empty-state">
            <ClipboardList size={35} />
            <h3>No requests found</h3>
            <p>New special food requests will appear here.</p>
          </div>
        ) : (
          <div className="special-table-scroll">
            <table className="special-request-table">
              <thead>
                <tr>
                  <th>Request</th>
                  <th>Customer</th>
                  <th>Food Items</th>
                  <th>Location</th>
                  <th>Occasion / Instructions</th>
                  <th>Preferred Date</th>
                  <th>Submitted</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {requests.map((request) => (
                  <tr key={request._id}>
                    <td>
                      <strong>{request.requestNumber}</strong>
                    </td>

                    <td>
                      <strong>{request.customerName}</strong>
                      <small>{request.customerPhone}</small>
                    </td>

                    <td>
                      <strong>{request.items.length} food item(s)</strong>
                      <small>
                        {request.items
                          .map((item) => `${item.foodName} × ${item.quantity}`)
                          .join(", ")}
                      </small>
                    </td>

                    <td>{request.city}</td>

                    <td>{request.notes || "—"}</td>

                    <td>{formatDate(request.preferredDate)}</td>

                    <td>{formatDateTime(request.createdAt)}</td>

                    <td>
                      <span
                        className={`special-status status-${request.status}`}
                      >
                        {statusLabels[request.status]}
                      </span>
                    </td>

                    <td>
                      <button
                        className="special-view-button"
                        onClick={() => void openRequest(request)}
                      >
                        <Eye size={15} />
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {pagination.totalPages > 1 && (
          <div className="special-pagination">
            <button
              disabled={page <= 1 || loading}
              onClick={() => setPage((current) => current - 1)}
            >
              Previous
            </button>

            <span>
              Page {pagination.currentPage} of {pagination.totalPages}
            </span>

            <button
              disabled={page >= pagination.totalPages || loading}
              onClick={() => setPage((current) => current + 1)}
            >
              Next
            </button>
          </div>
        )}
      </div>

      {selectedRequest && (
        <div
          className="special-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) {
              setSelectedRequest(null);
            }
          }}
        >
          <div
            className="special-request-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="special-modal-title"
          >
            <div className="special-modal-header">
              <div>
                <span className="admin-eyebrow">REQUEST DETAILS</span>
                <h2 id="special-modal-title">
                  {selectedRequest.requestNumber}
                </h2>
              </div>

              <button
                className="special-modal-close"
                onClick={() => setSelectedRequest(null)}
                disabled={saving}
                aria-label="Close request details"
              >
                <X size={20} />
              </button>
            </div>

            <div className="special-modal-body">
              <div className="special-detail-grid">
                <div>
                  <User size={17} />
                  <span>
                    <small>Customer</small>
                    <strong>{selectedRequest.customerName}</strong>
                  </span>
                </div>

                <div>
                  <Phone size={17} />
                  <span>
                    <small>Phone</small>
                    <strong>{selectedRequest.customerPhone}</strong>
                  </span>
                </div>

                <div>
                  <CalendarDays size={17} />
                  <span>
                    <small>Preferred date</small>
                    <strong>{formatDate(selectedRequest.preferredDate)}</strong>
                  </span>
                </div>

                <div>
                  <Clock size={17} />
                  <span>
                    <small>Submitted</small>
                    <strong>{formatDate(selectedRequest.createdAt)}</strong>
                  </span>
                </div>

                <div>
                  <MapPin size={17} />
                  <span>
                    <small>Location</small>
                    <strong>{selectedRequest.city}</strong>
                  </span>
                </div>
              </div>

              <div className="special-detail-address">
                <strong>Delivery address</strong>
                <p>{selectedRequest.deliveryAddress}</p>
              </div>

              <div className="special-detail-section">
                <h3>Requested food items</h3>

                {selectedRequest.items.map((item) => (
                  <div className="special-food-line" key={item.foodId}>
                    <div>
                      <strong>{item.foodName}</strong>
                      <small>Quantity: {item.quantity}</small>
                    </div>

                    <span>
                      {item.priceType === "quotation" ? "Price to confirm" : `${formatCurrency(item.unitPriceAtRequest)} / unit`}
                    </span>
                  </div>
                ))}
              </div>

              {selectedRequest.notes && (
                <div className="special-detail-address">
                  <strong>Customer instructions</strong>
                  <p>{selectedRequest.notes}</p>
                </div>
              )}

              <div className="special-current-status">
                Current status
                <span
                  className={`special-status status-${selectedRequest.status}`}
                >
                  {statusLabels[selectedRequest.status]}
                </span>
              </div>

              {(selectedRequest.status === "pending" ||
                selectedRequest.status === "under_review") && (
                  <div className="special-admin-form">
                    <label htmlFor="confirmed-price">
                      Confirmed total price (₹)
                    </label>

                    <div className="special-price-input">
                      <IndianRupee size={17} />
                      <input
                        id="confirmed-price"
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="Enter final price"
                        value={confirmedPrice}
                        onChange={(event) =>
                          setConfirmedPrice(event.target.value)
                        }
                      />
                    </div>

                    <label htmlFor="admin-response">
                      Response to customer
                    </label>

                    <textarea
                      id="admin-response"
                      rows={3}
                      maxLength={1000}
                      placeholder="Write an update for the customer..."
                      value={adminResponse}
                      onChange={(event) =>
                        setAdminResponse(event.target.value)
                      }
                    />

                    <div className="special-modal-actions">
                      <button
                        className="special-reject-button"
                        disabled={saving}
                        onClick={() => {
                          if (
                            window.confirm(
                              "Are you sure you want to reject this request?"
                            )
                          ) {
                            void updateRequest("rejected");
                          }
                        }}
                      >
                        <XCircle size={16} />
                        Reject
                      </button>

                      {(selectedRequest.status === "pending" || selectedRequest.status === "under_review") && (
                        <button
                          className="special-reject-button"
                          disabled={saving}
                          onClick={() => {
                            if (window.confirm("Are you sure you want to cancel this special food request?")) {
                              void updateRequest("cancelled");
                            }
                          }}
                        >
                          <XCircle size={16} />
                          Cancel Request
                        </button>
                      )}

                      <button
                        className="special-approve-button"
                        disabled={saving}
                        onClick={() => void updateRequest("approved")}
                      >
                        <CheckCircle size={16} />
                        Approve Request
                      </button>
                    </div>
                  </div>
                )}

              {selectedRequest.status === "approved" && (
                <div className="special-approved-summary">
                  <CheckCircle size={19} />
                  <div>
                    <strong>Request approved</strong>
                    <p>
                      Confirmed price:{" "}
                      {selectedRequest.confirmedTotalPrice !== undefined
                        ? formatCurrency(selectedRequest.confirmedTotalPrice)
                        : "Not recorded"}
                    </p>
                  </div>
                </div>
              )}

              {(selectedRequest.status === "approved" || selectedRequest.status === "completed") && (
                <div className="special-modal-actions">
                  {selectedRequest.status === "approved" && <button className="special-approve-button" disabled={saving} onClick={() => void updateRequest("completed")}>
                    <CheckCircle size={16} /> Mark Completed
                  </button>}
                  <button className="special-review-button" onClick={() => void contactCustomer()}>
                    <MessageSquare size={16} /> Notify Customer on WhatsApp
                  </button>
                  {selectedRequest.status === "approved" && <button className="special-reject-button" disabled={saving} onClick={() => {
                    if (window.confirm("Are you sure you want to cancel this approved request?")) void updateRequest("cancelled");
                  }}>
                    <XCircle size={16} /> Cancel Request
                  </button>}
                </div>
              )}

              {selectedRequest.status === "rejected" && (
                <div className="special-modal-actions">
                  <button className="special-review-button" onClick={() => void contactCustomer()}>
                    <MessageSquare size={16} /> Notify Customer on WhatsApp
                  </button>
                </div>
              )}

              {selectedRequest.adminResponse && (
                <div className="special-detail-address">
                  <strong>Saved admin response</strong>
                  <p>{selectedRequest.adminResponse}</p>
                </div>
              )}

              {Boolean(selectedRequest.statusHistory?.length) && (
                <div className="special-detail-section">
                  <h3>Status history</h3>
                  {selectedRequest.statusHistory?.map((change, index) => (
                    <p className="special-history-entry" key={`${change.toStatus}-${change.changedAt}-${index}`}>
                      <strong>{change.fromStatus ? `${statusLabels[change.fromStatus]} → ` : ""}{statusLabels[change.toStatus]}</strong>
                      <small>{formatDateTime(change.changedAt)}{change.remarks ? ` · ${change.remarks}` : ""}</small>
                    </p>
                  ))}
                </div>
              )}
            </div>

            {saving && (
              <div className="special-saving-message">
                Saving request...
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminSpecialFoodRequestsPage;
