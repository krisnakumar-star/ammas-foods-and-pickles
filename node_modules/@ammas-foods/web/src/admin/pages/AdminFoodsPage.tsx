
import { useEffect, useState } from "react";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  UtensilsCrossed,
  CalendarDays,
  X,
} from "lucide-react";
import { useAuthStore } from "../../store/authStore";
import { apiRequest } from "../../services/api";
import "../styles/admin-foods.css";

interface Food {
  _id: string;
  foodId: string;
  name: string;
  category: "Main dishes" | "Sweets";
  description: string;
  preparationInfo: string;
  price: number;
  priceType: "fixed" | "quotation";
  image: string;
  availability: "available" | "weekends_only" | "unavailable";
  isActive: boolean;
  isCustomerVisible: boolean;
  requiresAdvanceOrder: boolean;
  advanceOrderDays: number;
  minimumQuantity: number;
  isFeatured: boolean;
}


const emptyForm = {
  foodId: "",
  name: "",
  category: "Main dishes" as Food["category"],
  description: "",
  preparationInfo: "",
  price: "0",
  priceType: "quotation" as Food["priceType"],
  image: "/images/special-food-placeholder.svg",
  availability: "weekends_only" as Food["availability"],
  isActive: true,
  isCustomerVisible: true,
  requiresAdvanceOrder: true,
  advanceOrderDays: "2",
  minimumQuantity: "1",
  isFeatured: false,
};

export default function AdminFoodsPage() {
  const [foods, setFoods] = useState<Food[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [success, setSuccess] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingFood, setEditingFood] = useState<Food | null>(null);
  const [form, setForm] = useState(emptyForm);

  const token = useAuthStore((state) => state.accessToken);

  const fetchFoods = async () => {
    setLoadError("");
    try {
      const data = await apiRequest<{ foods: Food[] }>("/admin/foods");
      setFoods(data.foods || []);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Unable to load food items.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchFoods();
  }, [token]);

  const resetForm = () => {
    setForm({ ...emptyForm });
    setEditingFood(null);
    setShowForm(false);
  };

  const openEditForm = (food: Food) => {
    setEditingFood(food);
    setForm({
      foodId: food.foodId,
      name: food.name,
      category: food.category || "Main dishes",
      description: food.description || "",
      preparationInfo: food.preparationInfo || "",
      price: String(food.price),
      priceType: food.priceType || "fixed",
      image: food.image,
      availability: food.availability,
      isActive: food.isActive,
      isCustomerVisible: food.isCustomerVisible !== false,
      requiresAdvanceOrder: food.requiresAdvanceOrder,
      advanceOrderDays: String(food.advanceOrderDays),
      minimumQuantity: String(food.minimumQuantity),
      isFeatured: food.isFeatured,
    });
    setShowForm(true);
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const payload = {
      ...form,
      price: form.priceType === "quotation" ? 0 : Number(form.price),
      advanceOrderDays: Number(form.advanceOrderDays),
      minimumQuantity: Number(form.minimumQuantity),
    };

    try {
      const url = editingFood
        ? `/admin/foods/${editingFood.foodId}`
        : "/admin/foods";

      await apiRequest(url, {
        method: editingFood ? "PUT" : "POST",
        body: payload,
      });

      await fetchFoods();
      resetForm();
      setSuccess(editingFood ? "Food item updated successfully." : "Food item created successfully.");
    } catch (error) {
      alert(error instanceof Error ? error.message : "Something went wrong");
    }
  };

  const toggleFood = async (food: Food) => {
    try {
      await apiRequest(
        `/admin/foods/${food.foodId}/availability`,
        {
          method: "PATCH",
          body: { isActive: !food.isActive },
        }
      );

      await fetchFoods();
      setSuccess("Food availability updated.");
    } catch (error) {
      alert(error instanceof Error ? error.message : "Update failed");
    }
  };

  const deleteFood = async (food: Food) => {
    if (!window.confirm(`Delete ${food.name}?`)) return;

    try {
      await apiRequest(
        `/admin/foods/${food.foodId}`,
        {
          method: "DELETE",
        }
      );

      await fetchFoods();
      setSuccess("Food item deleted successfully.");
    } catch (error) {
      alert(error instanceof Error ? error.message : "Delete failed");
    }
  };

  const filteredFoods = foods.filter((food) =>
    food.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="admin-content admin-foods-page">
      <div className="admin-foods-heading">
        <div>
          <span className="admin-eyebrow">SPECIAL FOOD MANAGEMENT</span>
          <h1>Foods & Specials</h1>
          <p>Manage weekend dishes, pricing and advance orders.</p>
        </div>

        <button
          className="admin-primary-button"
          onClick={() => {
            setEditingFood(null);
            setForm({ ...emptyForm });
            setShowForm(true);
          }}
        >
          <Plus size={18} />
          Add Food
        </button>
      </div>

      {success && <p role="status">{success}</p>}

      <div className="admin-foods-summary">
        <div className="admin-food-summary-card">
          <UtensilsCrossed size={22} />
          <div>
            <span>Total Food Items</span>
            <strong>{foods.length}</strong>
          </div>
        </div>

        <div className="admin-food-summary-card">
          <CalendarDays size={22} />
          <div>
            <span>Weekend Specials</span>
            <strong>
              {foods.filter((food) => food.availability === "weekends_only").length}
            </strong>
          </div>
        </div>

        <div className="admin-food-summary-card">
          <UtensilsCrossed size={22} />
          <div>
            <span>Active Items</span>
            <strong>{foods.filter((food) => food.isActive).length}</strong>
          </div>
        </div>
      </div>

      <div className="admin-foods-toolbar">
        <div className="admin-foods-search">
          <Search size={18} />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search food items..."
          />
        </div>
        <span>{filteredFoods.length} items shown</span>
      </div>

      {loading ? (
        <div className="admin-foods-empty">Loading food items...</div>
      ) : loadError ? (
        <div className="admin-foods-empty" role="alert">{loadError}</div>
      ) : filteredFoods.length === 0 ? (
        <div className="admin-foods-empty">No food items found.</div>
      ) : (
        <div className="admin-foods-grid">
          {filteredFoods.map((food) => (
            <article className="admin-food-card" key={food._id}>
              <div className="admin-food-image">
                <img src={food.image} alt={food.name} />
                <span className={food.isActive && food.isCustomerVisible ? "active" : "inactive"}>
                  {!food.isActive ? "Inactive" : !food.isCustomerVisible ? "Hidden" : "Visible"}
                </span>
              </div>

              <div className="admin-food-information">
                <div className="admin-food-title-row">
                  <h3>{food.name}</h3>
                  {food.isFeatured && (
                    <span className="admin-food-featured">Featured</span>
                  )}
                </div>

                <p>{food.description || "No description added."}</p>

                <div className="admin-food-extra">
                  <span>{food.category || "Main dishes"}</span>
                  {food.preparationInfo && <span>{food.preparationInfo}</span>}
                </div>

                <div className="admin-food-details">
                  <span>
                    {food.availability === "weekends_only"
                      ? "Weekends only"
                      : food.availability === "available"
                        ? "Available"
                        : "Unavailable"}
                  </span>
                  <strong>{food.priceType === "quotation" ? "Price on request" : `INR ${food.price}`}</strong>
                </div>

                <div className="admin-food-extra">
                  <span>
                    Advance order:{" "}
                    {food.requiresAdvanceOrder
                      ? `${food.advanceOrderDays} days`
                      : "Not required"}
                  </span>
                  <span>Minimum quantity: {food.minimumQuantity}</span>
                </div>

                <div className="admin-food-actions">
                  <button onClick={() => openEditForm(food)}>
                    <Pencil size={15} />
                    Edit
                  </button>

                  <button onClick={() => toggleFood(food)}>
                    {food.isActive ? "Deactivate" : "Activate"}
                  </button>

                  <button
                    className="delete-action"
                    onClick={() => deleteFood(food)}
                    aria-label={`Delete ${food.name}`}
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
        <div className="admin-food-modal-overlay">
          <div className="admin-food-modal">
            <div className="admin-food-modal-heading">
              <div>
                <span className="admin-eyebrow">FOOD MANAGEMENT</span>
                <h2>{editingFood ? "Edit Food" : "Add Food Item"}</h2>
              </div>
              <button onClick={resetForm} aria-label="Close form">
                <X />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <label>
                Food ID
                <input
                  required
                  disabled={!!editingFood}
                  value={form.foodId}
                  onChange={(e) =>
                    setForm({ ...form, foodId: e.target.value })
                  }
                  placeholder="e.g. veg-dum-biryani"
                />
              </label>

              <label>
                Food Name
                <input
                  required
                  value={form.name}
                  onChange={(e) =>
                    setForm({ ...form, name: e.target.value })
                  }
                  placeholder="Veg Dum Biryani"
                />
              </label>

              <label>
                Category
                <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as Food["category"] })}>
                  <option value="Main dishes">Main Dishes</option>
                  <option value="Sweets">Sweets</option>
                </select>
              </label>

              <label>
                Description
                <textarea
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  placeholder="Describe the food item"
                />
              </label>

              <label>
                Preparation information
                <textarea maxLength={500} value={form.preparationInfo} onChange={(e) => setForm({ ...form, preparationInfo: e.target.value })} placeholder="Preparation and serving information" />
              </label>

              <label>
                Image path or URL
                <input
                  value={form.image}
                  onChange={(e) =>
                    setForm({ ...form, image: e.target.value })
                  }
                  placeholder="/images/veg-dum-biryani.jpeg"
                />
              </label>

              <label>
                Upload or change image (JPEG, PNG or WebP; max 2 MB)
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (!file) return;
                  if (file.size > 2 * 1024 * 1024 || !["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
                    alert("Choose a JPEG, PNG or WebP image up to 2 MB.");
                    event.target.value = "";
                    return;
                  }
                  const reader = new FileReader();
                  reader.onload = () => setForm((current) => ({ ...current, image: String(reader.result || current.image) }));
                  reader.onerror = () => alert("Unable to read this image file.");
                  reader.readAsDataURL(file);
                }} />
              </label>

              <div className="admin-food-form-row">
                <label>
                  {form.priceType === "quotation" ? "Reference price (optional)" : "Price (INR)"}
                  <input
                    required={form.priceType === "fixed"}
                    type="number"
                    min="0"
                    step="1"
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                  />
                </label>

                <label>
                  Minimum quantity
                  <input
                    required
                    type="number"
                    min="1"
                    value={form.minimumQuantity}
                    onChange={(e) => setForm({ ...form, minimumQuantity: e.target.value })}
                  />
                </label>
              </div>

              <label>
                Pricing
                <select value={form.priceType} onChange={(e) => setForm({ ...form, priceType: e.target.value as Food["priceType"] })}>
                  <option value="fixed">Fixed price</option>
                  <option value="quotation">Confirm price after request</option>
                </select>
              </label>

              <label>
                Availability
                <select
                  value={form.availability}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      availability: e.target.value as Food["availability"],
                    })
                  }
                >
                  <option value="weekends_only">Weekends only</option>
                  <option value="available">Available</option>
                  <option value="unavailable">Unavailable</option>
                </select>
              </label>

              <label className="admin-food-checkbox">
                <input
                  type="checkbox"
                  checked={form.requiresAdvanceOrder}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      requiresAdvanceOrder: e.target.checked,
                    })
                  }
                />
                Requires advance order
              </label>

              {form.requiresAdvanceOrder && (
                <label>
                  Advance order days
                  <input
                    type="number"
                    min="0"
                    value={form.advanceOrderDays}
                    onChange={(e) =>
                      setForm({ ...form, advanceOrderDays: e.target.value })
                    }
                  />
                </label>
              )}

              <label className="admin-food-checkbox">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) =>
                    setForm({ ...form, isActive: e.target.checked })
                  }
                />
                Food item is active
              </label>

              <label className="admin-food-checkbox">
                <input
                  type="checkbox"
                  checked={form.isCustomerVisible}
                  onChange={(e) => setForm({ ...form, isCustomerVisible: e.target.checked })}
                />
                Show in customer catalogue
              </label>

              <label className="admin-food-checkbox">
                <input
                  type="checkbox"
                  checked={form.isFeatured}
                  onChange={(e) =>
                    setForm({ ...form, isFeatured: e.target.checked })
                  }
                />
                Mark as featured
              </label>

              <div className="admin-food-form-actions">
                <button type="button" onClick={resetForm}>
                  Cancel
                </button>
                <button type="submit" className="admin-primary-button">
                  {editingFood ? "Save Changes" : "Create Food"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
