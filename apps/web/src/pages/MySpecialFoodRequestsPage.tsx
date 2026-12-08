
import { useCallback, useEffect, useState } from "react";
import {
  CalendarDays,
  Clock,
  RefreshCw,
  ClipboardList,
  XCircle,
  Loader2,
  MessageCircle,
  MapPin,
  IndianRupee,
} from "lucide-react";
import { useAuthStore } from "../store/authStore";
import { apiRequest } from "../services/api";


type RequestStatus =
  | "pending"
  | "under_review"
  | "approved"
  | "rejected"
  | "cancelled"
  | "completed";

type RequestItem = {
  foodId: string;
  foodName: string;
  quantity: number;
  unitPriceAtRequest: number;
  priceType?: "fixed" | "quotation";
};

type SpecialFoodRequest = {
  _id: string;
  requestNumber: string;
  items: RequestItem[];
  preferredDate: string;
  deliveryAddress: string;
  city: string;
  customerName: string;
  customerPhone: string;
  notes?: string;
  status: RequestStatus;
  confirmedTotalPrice?: number;
  adminResponse?: string;
  createdAt: string;
  reviewedAt?: string;
};

const statusDetails: Record<
  RequestStatus,
  { label: string; className: string; description: string }
> = {
  pending: {
    label: "Pending Approval",
    className: "bg-amber-100 text-amber-800",
    description: "Your request is waiting for the shop to review it.",
  },
  under_review: {
    label: "Under Review",
    className: "bg-blue-100 text-blue-800",
    description: "The shop is checking availability and pricing.",
  },
  approved: {
    label: "Approved",
    className: "bg-green-100 text-green-800",
    description: "The shop has approved your request.",
  },
  rejected: {
    label: "Rejected",
    className: "bg-red-100 text-red-800",
    description: "The shop could not accept this request.",
  },
  cancelled: {
    label: "Cancelled",
    className: "bg-gray-100 text-gray-700",
    description: "This request has been cancelled.",
  },
  completed: {
    label: "Completed",
    className: "bg-green-100 text-green-800",
    description: "The shop has completed this special food request.",
  },
};

function formatDate(date: string) {
  if (!date) return "Not specified";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatDateTime(date: string) {
  if (!date) return "Not available";

  return new Date(date).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function MySpecialFoodRequestsPage() {
  const accessToken = useAuthStore((state) => state.accessToken);

  const [requests, setRequests] = useState<SpecialFoodRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [filter, setFilter] = useState<"all" | RequestStatus>("all");

  const fetchRequests = useCallback(async (isRefresh = false) => {
    if (!accessToken) {
      setError("Please log in to view your food requests.");
      setLoading(false);
      return;
    }

    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const data = await apiRequest<{ requests: SpecialFoodRequest[] }>("/special-food-requests/my-requests");

      setRequests(Array.isArray(data.requests) ? data.requests : []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load your requests."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [accessToken]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  const cancelRequest = async (requestId: string) => {
    const confirmed = window.confirm(
      "Are you sure you want to cancel this food request?"
    );

    if (!confirmed || !accessToken) return;

    try {
      setCancellingId(requestId);
      setError("");
      setSuccess("");

      const data = await apiRequest<{ message?: string }>(`/special-food-requests/${requestId}/cancel`, { method: "PATCH" });

      setSuccess(data.message || "Your request has been cancelled.");
      await fetchRequests(true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to cancel this request."
      );
    } finally {
      setCancellingId(null);
    }
  };

  const filteredRequests =
    filter === "all"
      ? requests
      : requests.filter((request) => request.status === filter);

  const counts = {
    all: requests.length,
    pending: requests.filter((item) => item.status === "pending").length,
    under_review: requests.filter((item) => item.status === "under_review").length,
    approved: requests.filter((item) => item.status === "approved").length,
    rejected: requests.filter((item) => item.status === "rejected").length,
    cancelled: requests.filter((item) => item.status === "cancelled").length,
    completed: requests.filter((item) => item.status === "completed").length,
  };

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#faf8f3]">
        <div className="flex items-center gap-3 text-[#64745a]">
          <Loader2 className="animate-spin" />
          Loading your requests...
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#faf8f3] px-5 py-12 text-[#25251f] md:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.25em] text-[#9a8051]">
              Your account
            </p>
            <h1 className="font-serif text-4xl md:text-5xl">
              My Food Requests
            </h1>
            <p className="mt-3 text-sm leading-6 text-[#77756d]">
              Track your submitted requests and shop decisions. Approval does not create a pickle order.
            </p>
          </div>

          <button
            type="button"
            onClick={() => fetchRequests(true)}
            disabled={refreshing}
            className="flex items-center gap-2 rounded-lg border border-[#ddd7ca] bg-white px-4 py-3 text-sm font-medium transition hover:bg-[#f3f0e8] disabled:opacity-60"
          >
            <RefreshCw
              size={16}
              className={refreshing ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>

        {error && (
          <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-5 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800">
            {success}
          </div>
        )}

        <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {(
            [
              ["all", "All Requests"],
              ["pending", "Pending"],
              ["under_review", "Under Review"],
              ["approved", "Approved"],
              ["rejected", "Rejected"],
              ["cancelled", "Cancelled"],
              ["completed", "Completed"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`rounded-xl border p-4 text-left transition ${
                filter === key
                  ? "border-[#526b49] bg-[#edf1e9]"
                  : "border-[#e9e4d9] bg-white hover:border-[#b9c2ae]"
              }`}
            >
              <p className="text-xs text-[#77756d]">{label}</p>
              <p className="mt-2 font-serif text-2xl">{counts[key]}</p>
            </button>
          ))}
        </div>

        {filteredRequests.length === 0 ? (
          <div className="rounded-2xl border border-[#e9e4d9] bg-white px-6 py-16 text-center">
            <ClipboardList
              size={42}
              className="mx-auto mb-4 text-[#a99a7e]"
            />
            <h2 className="font-serif text-2xl">
              {filter === "all"
                ? "No food requests yet"
                : `No ${statusDetails[filter].label.toLowerCase()} requests`}
            </h2>
            <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-[#77756d]">
              {filter === "all"
                ? "Your special food requests will appear here after you submit one."
                : "There are currently no requests in this category."}
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {filteredRequests.map((request) => {
              const status = statusDetails[request.status];

              return (
                <article
                  key={request._id}
                  className="overflow-hidden rounded-2xl border border-[#e9e4d9] bg-white"
                >
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#eeeae1] px-5 py-5 md:px-7">
                    <div>
                      <p className="text-xs uppercase tracking-wider text-[#999184]">
                        Request number
                      </p>
                      <h2 className="mt-1 font-semibold">
                        {request.requestNumber}
                      </h2>
                      <p className="mt-1 text-xs text-[#89857b]">
                        Submitted {formatDateTime(request.createdAt)}
                      </p>
                    </div>

                    <span
                      className={`rounded-full px-4 py-2 text-xs font-semibold ${status.className}`}
                    >
                      {status.label}
                    </span>
                  </div>

                  <div className="grid gap-7 px-5 py-6 md:grid-cols-[1.2fr_0.8fr] md:px-7">
                    <div>
                      <h3 className="mb-4 font-serif text-xl">
                        Requested Items
                      </h3>

                      <div className="space-y-3">
                        {request.items.map((item, index) => (
                          <div
                            key={`${item.foodId}-${index}`}
                            className="flex items-center justify-between gap-3 rounded-lg bg-[#faf9f5] p-3"
                          >
                            <div>
                              <p className="font-medium">{item.foodName}</p>
                              <p className="mt-1 text-xs text-[#77756d]">
                                Quantity: {item.quantity}
                              </p>
                            </div>

                            <p className="text-sm text-[#77756d]">{item.priceType === "quotation" ? "Price to be confirmed" : `INR ${item.unitPriceAtRequest} each`}</p>
                          </div>
                        ))}
                      </div>

                      {request.notes && (
                        <div className="mt-5">
                          <p className="text-xs font-semibold uppercase tracking-wider text-[#999184]">
                            Your instructions
                          </p>
                          <p className="mt-2 text-sm leading-6 text-[#66645d]">
                            {request.notes}
                          </p>
                        </div>
                      )}

                      {request.adminResponse && (
                        <div className="mt-5 rounded-xl bg-[#edf1e9] p-4">
                          <div className="flex items-center gap-2 text-sm font-semibold text-[#43583c]">
                            <MessageCircle size={17} />
                            Shop's response
                          </div>
                          <p className="mt-2 text-sm leading-6 text-[#56634e]">
                            {request.adminResponse}
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="space-y-5">
                      <div>
                        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#999184]">
                          Preferred date
                        </p>
                        <div className="flex items-center gap-2 text-sm">
                          <CalendarDays size={17} className="text-[#718064]" />
                          {formatDate(request.preferredDate)}
                        </div>
                      </div>

                      <div>
                        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#999184]">
                          Delivery location
                        </p>
                        <div className="flex items-start gap-2 text-sm leading-6">
                          <MapPin
                            size={17}
                            className="mt-1 shrink-0 text-[#718064]"
                          />
                          <span>
                            {request.deliveryAddress}, {request.city}
                          </span>
                        </div>
                      </div>

                      <div>
                        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#999184]">
                          Estimated fixed-price items
                        </p>
                        <div className="flex items-center gap-1 text-sm font-semibold">
                          <IndianRupee size={16} />
                          {request.items.reduce(
                            (total, item) =>
                              total +
                              (item.priceType === "quotation" ? 0 : item.unitPriceAtRequest) * item.quantity,
                            0
                          )}
                        </div>
                        <p className="mt-1 text-xs text-[#999184]">
                          Quotation-based items are excluded. The shop confirms final pricing after review.
                        </p>
                      </div>

                      {request.status === "approved" &&
                        request.confirmedTotalPrice !== undefined && (
                          <div className="rounded-xl bg-green-50 p-4">
                            <p className="text-xs font-semibold uppercase tracking-wider text-green-800">
                              Shop-confirmed total
                            </p>
                            <p className="mt-2 font-serif text-2xl text-green-900">
                              ₹{request.confirmedTotalPrice}
                            </p>
                          </div>
                        )}

                      <div className="border-t border-[#eeeae1] pt-4">
                        <p className="flex items-center gap-2 text-xs leading-5 text-[#77756d]">
                          <Clock size={15} />
                          {status.description}
                        </p>
                      </div>

                      {request.status === "pending" && (
                        <button
                          type="button"
                          onClick={() => cancelRequest(request._id)}
                          disabled={cancellingId === request._id}
                          className="flex w-full items-center justify-center gap-2 rounded-lg border border-red-200 px-4 py-3 text-sm font-medium text-red-700 transition hover:bg-red-50 disabled:opacity-60"
                        >
                          {cancellingId === request._id ? (
                            <Loader2 className="animate-spin" size={16} />
                          ) : (
                            <XCircle size={16} />
                          )}
                          Cancel Request
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
