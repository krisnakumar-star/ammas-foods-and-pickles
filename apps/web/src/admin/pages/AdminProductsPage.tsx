
import { useEffect, useState } from "react";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Package,
  Eye,
  EyeOff,
  X,
} from "lucide-react";
import { useAuthStore } from "../../store/authStore";
import { apiRequest } from "../../services/api";
import "../styles/admin-products.css";

interface Product {
  _id: string;
  productId: string;
  name: string;
  description: string;
  weight: string;
  price: number;
  image: string;
  isAvailable: boolean;
  isFeatured: boolean;
}


export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [success, setSuccess] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  const [form, setForm] = useState({
    productId: "",
    name: "",
    description: "",
    weight: "250g",
    price: "",
    image: "",
    isAvailable: true,
    isFeatured: false,
  });

  const token = useAuthStore((state) => state.accessToken);

  const fetchProducts = async () => {
    setLoadError("");
    try {
      const data = await apiRequest<{ products: Product[] }>("/admin/products");
      setProducts(data.products || []);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Unable to load products.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchProducts();
  }, [token]);

  const resetForm = () => {
    setForm({
      productId: "",
      name: "",
      description: "",
      weight: "250g",
      price: "",
      image: "",
      isAvailable: true,
      isFeatured: false,
    });
    setEditingProduct(null);
    setShowForm(false);
  };

  const openEditForm = (product: Product) => {
    setEditingProduct(product);
    setForm({
      productId: product.productId,
      name: product.name,
      description: product.description || "",
      weight: product.weight,
      price: String(product.price),
      image: product.image,
      isAvailable: product.isAvailable,
      isFeatured: product.isFeatured,
    });
    setShowForm(true);
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const payload = {
      ...form,
      price: Number(form.price),
    };

    try {
      const url = editingProduct
        ? `/admin/products/${editingProduct.productId}`
        : "/admin/products";

      await apiRequest(url, {
        method: editingProduct ? "PUT" : "POST",
        body: payload,
      });

      await fetchProducts();
      resetForm();
      setSuccess(editingProduct ? "Product updated successfully." : "Product created successfully.");
    } catch (error) {
      alert(error instanceof Error ? error.message : "Something went wrong");
    }
  };

  const toggleAvailability = async (product: Product) => {
    try {
      await apiRequest(
        `/admin/products/${product.productId}/availability`,
        {
          method: "PATCH",
          body: {
            isAvailable: !product.isAvailable,
          },
        }
      );

      await fetchProducts();
      setSuccess("Product availability updated.");
    } catch (error) {
      alert(error instanceof Error ? error.message : "Update failed");
    }
  };

  const deleteProduct = async (product: Product) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${product.name}?`
    );

    if (!confirmed) return;

    try {
      await apiRequest(
        `/admin/products/${product.productId}`,
        {
          method: "DELETE",
        }
      );

      await fetchProducts();
      setSuccess("Product deleted successfully.");
    } catch (error) {
      alert(error instanceof Error ? error.message : "Delete failed");
    }
  };

  const filteredProducts = products.filter((product) =>
    product.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="admin-content admin-products-page">
      <div className="admin-products-heading">
        <div>
          <span className="admin-eyebrow">INVENTORY MANAGEMENT</span>
          <h1>Products</h1>
          <p>Manage your pickle collection, prices and availability.</p>
        </div>

        <button
          className="admin-primary-button"
          onClick={() => {
            setEditingProduct(null);
            setForm({
              productId: "",
              name: "",
              description: "",
              weight: "250g",
              price: "",
              image: "",
              isAvailable: true,
              isFeatured: false,
            });
            setShowForm(true);
          }}
        >
          <Plus size={18} />
          Add Product
        </button>
      </div>

      {success && <p role="status">{success}</p>}

      <div className="admin-products-summary">
        <div className="admin-product-summary-card">
          <Package size={22} />
          <div>
            <span>Total Products</span>
            <strong>{products.length}</strong>
          </div>
        </div>

        <div className="admin-product-summary-card">
          <Eye size={22} />
          <div>
            <span>Available</span>
            <strong>{products.filter((p) => p.isAvailable).length}</strong>
          </div>
        </div>

        <div className="admin-product-summary-card">
          <EyeOff size={22} />
          <div>
            <span>Unavailable</span>
            <strong>{products.filter((p) => !p.isAvailable).length}</strong>
          </div>
        </div>
      </div>

      <div className="admin-products-toolbar">
        <div className="admin-products-search">
          <Search size={18} />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search products..."
          />
        </div>
        <span>{filteredProducts.length} products shown</span>
      </div>

      {loading ? (
        <div className="admin-products-empty">Loading products...</div>
      ) : loadError ? (
        <div className="admin-products-empty" role="alert">{loadError}</div>
      ) : filteredProducts.length === 0 ? (
        <div className="admin-products-empty">No products found.</div>
      ) : (
        <div className="admin-products-grid">
          {filteredProducts.map((product) => (
            <article className="admin-product-card" key={product._id}>
              <div className="admin-product-image">
                <img src={product.image} alt={product.name} />
                <span
                  className={
                    product.isAvailable
                      ? "admin-product-status available"
                      : "admin-product-status unavailable"
                  }
                >
                  {product.isAvailable ? "Available" : "Unavailable"}
                </span>
              </div>

              <div className="admin-product-information">
                <div className="admin-product-name-row">
                  <h3>{product.name}</h3>
                  {product.isFeatured && (
                    <span className="admin-featured-label">Featured</span>
                  )}
                </div>

                <p>{product.description || "No description added."}</p>

                <div className="admin-product-meta">
                  <span>{product.weight}</span>
                  <strong>₹{product.price}</strong>
                </div>

                <div className="admin-product-actions">
                  <button onClick={() => openEditForm(product)}>
                    <Pencil size={15} />
                    Edit
                  </button>

                  <button onClick={() => toggleAvailability(product)}>
                    {product.isAvailable ? (
                      <EyeOff size={15} />
                    ) : (
                      <Eye size={15} />
                    )}
                    {product.isAvailable ? "Hide" : "Show"}
                  </button>

                  <button
                    className="delete-action"
                    onClick={() => deleteProduct(product)}
                    aria-label={`Delete ${product.name}`}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {showForm && (
        <div className="admin-product-modal-overlay">
          <div className="admin-product-modal">
            <div className="admin-product-modal-heading">
              <div>
                <span className="admin-eyebrow">PRODUCT MANAGEMENT</span>
                <h2>{editingProduct ? "Edit Product" : "Add Product"}</h2>
              </div>
              <button onClick={resetForm} aria-label="Close form">
                <X />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <label>
                Product ID
                <input
                  required
                  disabled={!!editingProduct}
                  value={form.productId}
                  onChange={(e) =>
                    setForm({ ...form, productId: e.target.value })
                  }
                  placeholder="e.g. mango-pickle"
                />
              </label>

              <label>
                Product Name
                <input
                  required
                  value={form.name}
                  onChange={(e) =>
                    setForm({ ...form, name: e.target.value })
                  }
                  placeholder="Mango Pickle"
                />
              </label>

              <label>
                Description
                <textarea
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  placeholder="Enter product description"
                />
              </label>

              <div className="admin-product-form-row">
                <label>
                  Weight
                  <input
                    required
                    value={form.weight}
                    onChange={(e) =>
                      setForm({ ...form, weight: e.target.value })
                    }
                  />
                </label>

                <label>
                  Price (₹)
                  <input
                    required
                    type="number"
                    min="0"
                    step="1"
                    value={form.price}
                    onChange={(e) =>
                      setForm({ ...form, price: e.target.value })
                    }
                  />
                </label>
              </div>

              <label>
                Image path or URL
                <input
                  required
                  value={form.image}
                  onChange={(e) =>
                    setForm({ ...form, image: e.target.value })
                  }
                  placeholder="/images/pickle-product-01.jpeg"
                />
              </label>

              <label className="admin-product-checkbox">
                <input
                  type="checkbox"
                  checked={form.isAvailable}
                  onChange={(e) =>
                    setForm({ ...form, isAvailable: e.target.checked })
                  }
                />
                Product is available
              </label>

              <label className="admin-product-checkbox">
                <input
                  type="checkbox"
                  checked={form.isFeatured}
                  onChange={(e) =>
                    setForm({ ...form, isFeatured: e.target.checked })
                  }
                />
                Mark as featured
              </label>

              <div className="admin-product-form-actions">
                <button type="button" onClick={resetForm}>
                  Cancel
                </button>
                <button type="submit" className="admin-primary-button">
                  {editingProduct ? "Save Changes" : "Create Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
