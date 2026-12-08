
import { useCallback, useEffect, useState } from "react";
import {
  Search,
  Users,
  UserRound,
  ShoppingBag,
  IndianRupee,
  Eye,
  ShieldCheck,
  X,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { useAuthStore } from "../../store/authStore";
import { apiRequest } from "../../services/api";
import "../styles/admin-customers.css";

interface Customer {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  isActive: boolean;
  createdAt: string;
}

interface CustomerOrder {
  _id: string;
  orderNumber: string;
  orderType: string;
  totalAmount: number;
  status: string;
  paymentStatus: string;
  createdAt: string;
}

interface CustomerDetails {
  customer: Customer;
  statistics: {
    totalOrders: number;
    totalSpent: number;
  };
  orders: CustomerOrder[];
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}


export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  });

  const [selectedCustomer, setSelectedCustomer] =
    useState<CustomerDetails | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  const token = useAuthStore((state) => state.accessToken);

  const fetchCustomers = useCallback(async () => {
    if (!token) {
      setError("Please log in with an administrator account.");
      setCustomers([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "10",
        search,
      });

      const data = await apiRequest<{ customers: Customer[]; pagination?: Pagination }>(`/admin/customers?${params.toString()}`);

      setCustomers(data.customers || []);
      setPagination(
        data.pagination || {
          page,
          limit: 10,
          total: 0,
          totalPages: 0,
        }
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load customers"
      );
    } finally {
      setLoading(false);
    }
  }, [token, page, search]);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      void fetchCustomers();
    }, 300);

    return () => window.clearTimeout(timeout);
  }, [fetchCustomers]);

  const openCustomerDetails = async (customerId: string) => {
    if (!token) return;

    setDetailsLoading(true);
    setSelectedCustomer(null);

    try {
      const data = await apiRequest<Omit<CustomerDetails, "customer"> & { customer: Customer }>(`/admin/customers/${customerId}`);

      setSelectedCustomer({
        customer: data.customer,
        statistics: data.statistics,
        orders: data.orders || [],
      });
    } catch (err) {
      alert(err instanceof Error ? err.message : "Unable to load details");
    } finally {
      setDetailsLoading(false);
    }
  };

  const toggleCustomerStatus = async (customer: Customer) => {
    if (!token) return;

    const nextStatus = !customer.isActive;

    const confirmed = window.confirm(
      `${nextStatus ? "Activate" : "Deactivate"} ${customer.name}'s account?`
    );

    if (!confirmed) return;

    try {
      await apiRequest(
        `/admin/customers/${customer._id}/status`,
        {
          method: "PATCH",
          body: { isActive: nextStatus },
        }
      );

      await fetchCustomers();

      if (selectedCustomer?.customer._id === customer._id) {
        setSelectedCustomer({
          ...selectedCustomer,
          customer: {
            ...selectedCustomer.customer,
            isActive: nextStatus,
          },
        });
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : "Update failed");
    }
  };

  const activeCustomers = customers.filter((customer) => customer.isActive);
  const inactiveCustomers = customers.filter(
    (customer) => !customer.isActive
  );

  return (
    <div className="admin-content admin-customers-page">
      <div className="admin-customers-heading">
        <div>
          <span className="admin-eyebrow">CUSTOMER MANAGEMENT</span>
          <h1>Customers</h1>
          <p>Manage customer accounts and view their purchase history.</p>
        </div>
      </div>

      <div className="admin-customers-summary">
        <div className="admin-customer-summary-card">
          <Users size={22} />
          <div>
            <span>Total Customers</span>
            <strong>{pagination.total}</strong>
          </div>
        </div>

        <div className="admin-customer-summary-card">
          <ShieldCheck size={22} />
          <div>
            <span>Active on This Page</span>
            <strong>{activeCustomers.length}</strong>
          </div>
        </div>

        <div className="admin-customer-summary-card">
          <UserRound size={22} />
          <div>
            <span>Inactive on This Page</span>
            <strong>{inactiveCustomers.length}</strong>
          </div>
        </div>
      </div>

      <div className="admin-customers-toolbar">
        <div className="admin-customers-search">
          <Search size={18} />
          <input
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Search by name, email or phone..."
          />
        </div>

        <span>{pagination.total} registered customers</span>
      </div>

      {error && <div className="admin-customers-error">{error}</div>}

      <div className="admin-customers-table-wrapper">
        <table className="admin-customers-table">
          <thead>
            <tr>
              <th>Customer</th>
              <th>Phone</th>
              <th>Registered</th>
              <th>Account Status</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5} className="admin-customers-empty">
                  Loading customers...
                </td>
              </tr>
            ) : customers.length === 0 ? (
              <tr>
                <td colSpan={5} className="admin-customers-empty">
                  No customers found.
                </td>
              </tr>
            ) : (
              customers.map((customer) => (
                <tr key={customer._id}>
                  <td>
                    <div className="admin-customer-identity">
                      <div className="admin-customer-avatar">
                        {customer.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <strong>{customer.name}</strong>
                        <span>{customer.email}</span>
                      </div>
                    </div>
                  </td>

                  <td>{customer.phone || "Not provided"}</td>

                  <td>
                    {new Date(customer.createdAt).toLocaleDateString("en-IN", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })}
                  </td>

                  <td>
                    <span
                      className={
                        customer.isActive
                          ? "admin-customer-status active"
                          : "admin-customer-status inactive"
                      }
                    >
                      {customer.isActive ? "Active" : "Inactive"}
                    </span>
                  </td>

                  <td>
                    <div className="admin-customer-row-actions">
                      <button
                        onClick={() => openCustomerDetails(customer._id)}
                        title="View customer details"
                      >
                        <Eye size={16} />
                      </button>

                      <button
                        onClick={() => toggleCustomerStatus(customer)}
                        title={
                          customer.isActive
                            ? "Deactivate account"
                            : "Activate account"
                        }
                      >
                        <ShieldCheck size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="admin-customers-pagination">
        <span>
          Page {pagination.page} of {Math.max(1, pagination.totalPages)}
        </span>

        <div>
          <button
            disabled={page <= 1 || loading}
            onClick={() => setPage((current) => current - 1)}
            aria-label="Previous page"
          >
            <ChevronLeft size={17} />
          </button>

          <button
            disabled={
              loading ||
              pagination.totalPages === 0 ||
              page >= pagination.totalPages
            }
            onClick={() => setPage((current) => current + 1)}
            aria-label="Next page"
          >
            <ChevronRight size={17} />
          </button>
        </div>
      </div>

      {detailsLoading && (
        <div className="admin-customer-modal-overlay">
          <div className="admin-customer-loading">Loading customer details...</div>
        </div>
      )}

      {selectedCustomer && (
        <div
          className="admin-customer-modal-overlay"
          onClick={() => setSelectedCustomer(null)}
        >
          <div
            className="admin-customer-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="admin-customer-modal-header">
              <div>
                <span className="admin-eyebrow">CUSTOMER PROFILE</span>
                <h2>{selectedCustomer.customer.name}</h2>
              </div>

              <button
                onClick={() => setSelectedCustomer(null)}
                aria-label="Close customer details"
              >
                <X />
              </button>
            </div>

            <div className="admin-customer-contact">
              <p>{selectedCustomer.customer.email}</p>
              <p>{selectedCustomer.customer.phone || "No phone provided"}</p>
              <span
                className={
                  selectedCustomer.customer.isActive
                    ? "admin-customer-status active"
                    : "admin-customer-status inactive"
                }
              >
                {selectedCustomer.customer.isActive ? "Active" : "Inactive"}
              </span>
            </div>

            <div className="admin-customer-detail-stats">
              <div>
                <ShoppingBag size={19} />
                <span>Total Orders</span>
                <strong>{selectedCustomer.statistics.totalOrders}</strong>
              </div>

              <div>
                <IndianRupee size={19} />
                <span>Total Spent</span>
                <strong>
                  ₹{selectedCustomer.statistics.totalSpent.toLocaleString("en-IN")}
                </strong>
              </div>
            </div>

            <div className="admin-customer-history">
              <h3>Recent Order History</h3>

              {selectedCustomer.orders.length === 0 ? (
                <p className="admin-customer-no-orders">
                  This customer has not placed any orders yet.
                </p>
              ) : (
                selectedCustomer.orders.map((order) => (
                  <div className="admin-customer-order" key={order._id}>
                    <div>
                      <strong>{order.orderNumber}</strong>
                      <span>
                        {new Date(order.createdAt).toLocaleDateString("en-IN")}
                      </span>
                      <span>
                        {order.orderType === "special_food"
                          ? "Special Food"
                          : "Pickle Order"}
                      </span>
                    </div>

                    <div>
                      <strong>
                        ₹{order.totalAmount.toLocaleString("en-IN")}
                      </strong>
                      <span className={`order-status ${order.status}`}>
                        {order.status.replaceAll("_", " ")}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="admin-customer-modal-actions">
              <button
                className="admin-primary-button"
                onClick={() =>
                  toggleCustomerStatus(selectedCustomer.customer)
                }
              >
                {selectedCustomer.customer.isActive
                  ? "Deactivate Account"
                  : "Activate Account"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
