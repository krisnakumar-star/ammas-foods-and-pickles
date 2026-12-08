
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
} from "react-router-dom";
import { lazy, Suspense } from "react";
import { useAuthStore } from "./store/authStore";
import type { ReactNode } from "react";

// Customer pages
const LoginPage = lazy(() => import("./pages/LoginPage"));
const RegisterPage = lazy(() => import("./pages/RegisterPage"));
const ForgotPasswordPage = lazy(() => import("./pages/ForgotPasswordPage"));
const ResetPasswordPage = lazy(() => import("./pages/ResetPasswordPage"));
const AccountPage = lazy(() => import("./pages/AccountPage"));
const HomePage = lazy(() => import("./pages/HomePage"));
const CartPage = lazy(() => import("./pages/CartPage"));
const MySpecialFoodRequestsPage = lazy(() => import("./pages/MySpecialFoodRequestsPage"));
const SpecialFoodsPage = lazy(() => import("./pages/SpecialFoodsPage"));
const OrderForm = lazy(() => import("./components/order/OrderForm"));
import Seo from "./components/Seo";
const ProductsPage = lazy(() => import("./pages/ProductsPage"));
const ProductPage = lazy(() => import("./pages/ProductPage"));
const AboutPage = lazy(() => import("./pages/AboutPage"));

// Admin components and pages
const AdminLayout = lazy(() => import("./admin/components/AdminLayout"));
const AdminDashboard = lazy(() => import("./admin/pages/AdminDashboard"));
const AdminOrdersPage = lazy(() => import("./admin/pages/AdminOrdersPage"));
const AdminProductsPage = lazy(() => import("./admin/pages/AdminProductsPage"));
const AdminFoodsPage = lazy(() => import("./admin/pages/AdminFoodsPage"));
const AdminCustomersPage = lazy(() => import("./admin/pages/AdminCustomersPage"));
const AdminSettingsPage = lazy(() => import("./admin/pages/AdminSettingsPage"));
const AdminSpecialFoodRequestsPage = lazy(() => import("./admin/pages/AdminSpecialFoodRequestsPage"));

import "./admin/styles/admin.css";

// Customer route protection
function CustomerRoute({ children }: { children: ReactNode }) {
  const location = useLocation();
  const { isAuthenticated, role } = useAuthStore();

  if (!isAuthenticated || !role) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location }}
      />
    );
  }

  if (role !== "customer") {
    return <Navigate to="/" replace />;
  }

  return children;
}

// Admin route protection
function AdminRoute({ children }: { children: ReactNode }) {
  const location = useLocation();
  const { isAuthenticated, role } = useAuthStore();

  if (!isAuthenticated || !role) {
    return (
      <Navigate
        to="/management"
        replace
        state={{ from: location }}
      />
    );
  }

  if (role !== "admin") {
    return <Navigate to="/" replace />;
  }

  return children;
}

export default function App() {
  return (
    <BrowserRouter>
      <Seo />
      <Suspense fallback={<div role="status" className="min-h-screen p-8 text-center">Loading page…</div>}>
      <Routes>
        {/* CUSTOMER ROUTES */}

        <Route path="/" element={<HomePage />} />

        <Route path="/products" element={<ProductsPage />} />
        <Route path="/products/:productId" element={<ProductPage />} />
        <Route path="/about" element={<AboutPage />} />

        <Route path="/login" element={<LoginPage />} />

        <Route path="/register" element={<RegisterPage />} />

        <Route
          path="/forgot-password"
          element={<ForgotPasswordPage />}
        />

        <Route
          path="/reset-password"
          element={<ResetPasswordPage />}
        />

        <Route
          path="/special-foods"
          element={<SpecialFoodsPage />}
        />

        <Route path="/enquiry" element={<OrderForm />} />

        <Route
          path="/account"
          element={
            <CustomerRoute>
              <AccountPage />
            </CustomerRoute>
          }
        />

        <Route
          path="/cart"
          element={<CartPage />}
        />

        <Route
          path="/my-special-food-requests"
          element={
            <CustomerRoute>
              <MySpecialFoodRequestsPage />
            </CustomerRoute>
          }
        />



        {/* ADMIN LOGIN */}

        <Route
          path="/management"
          element={<LoginPage />}
        />

        {/* OLD ADMIN LOGIN URL REDIRECT */}

        <Route
          path="/admin/login"
          element={<Navigate to="/management" replace />}
        />

        {/* ADMIN DASHBOARD ROUTES */}

        <Route
          path="/admin"
          element={
            <AdminRoute>
              <AdminLayout />
            </AdminRoute>
          }
        >
          <Route index element={<AdminDashboard />} />

          <Route
            path="products"
            element={<AdminProductsPage />}
          />

          <Route
            path="foods"
            element={<AdminFoodsPage />}
          />

          <Route
            path="orders"
            element={<AdminOrdersPage />}
          />

          <Route
            path="special-food-requests"
            element={<AdminSpecialFoodRequestsPage />}
          />

          <Route
            path="customers"
            element={<AdminCustomersPage />}
          />

          <Route
            path="settings"
            element={<AdminSettingsPage />}
          />
        </Route>

        {/* FALLBACK ROUTE */}

        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />
      </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
