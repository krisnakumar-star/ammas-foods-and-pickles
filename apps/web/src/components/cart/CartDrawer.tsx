
import { AnimatePresence, motion } from "framer-motion";
import { useNavigate } from "react-router-dom";

import {
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from "lucide-react";

import {
  useCartStore,
} from "../../store/cartStore";


import "../../styles/cart.css";
const formatPrice = (amount: number) => `${String.fromCharCode(8377)}${amount.toLocaleString("en-IN")}`;

export default function CartDrawer() {
  const navigate = useNavigate();

  // CART STATE
  const items = useCartStore((state) => state.items);
  const isOpen = useCartStore((state) => state.isOpen);

  const closeCart = useCartStore((state) => state.closeCart);

  const updateQuantity = useCartStore(
    (state) => state.updateQuantity
  );

  const removeItem = useCartStore(
    (state) => state.removeItem
  );

  // Open the cart for guest and signed-in customers alike.
  const handleCartClick = () => {
    useCartStore.getState().openCart();
  };

  // FILTER INVALID OR OLD CART DATA
  const validItems = (
    Array.isArray(items) ? items : []
  ).filter((item) => {
    return (
      item &&
      item.product &&
      typeof item.product.id === "string" &&
      typeof item.product.name === "string" &&
      typeof item.product.price === "number" &&
      Number.isFinite(item.product.price) &&
      item.product.price >= 0 &&
      typeof item.quantity === "number" &&
      Number.isFinite(item.quantity) &&
      item.quantity > 0
    );
  });

  // CART ITEM COUNT
  const itemCount = validItems.reduce(
    (total, item) => total + item.quantity,
    0
  );

  // CART SUBTOTAL
  const subtotal = validItems.reduce(
    (total, item) =>
      total + item.product.price * item.quantity,
    0
  );

  // Continue to the official customer checkout.
  const handleCheckout = () => {
    closeCart();
    navigate("/cart");
  };

  return (
    <>
      {/* CART BUTTON */}
      <button
        type="button"
        className="cart-trigger"
        onClick={handleCartClick}
        aria-label={`Open shopping cart, ${itemCount} items`}
      >
        <ShoppingBag size={19} />

        <span>Bag</span>

        {itemCount > 0 && (
          <span className="cart-trigger-count">
            {itemCount}
          </span>
        )}
      </button>

      {/* CART DRAWER */}
      <AnimatePresence>
        {isOpen && (
          <>
            {/* BACKDROP */}
            <motion.button
              type="button"
              className="cart-backdrop"
              aria-label="Close cart"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closeCart}
            />

            {/* DRAWER PANEL */}
            <motion.aside
              className="cart-drawer"
              role="dialog"
              aria-modal="true"
              aria-label="Your shopping bag"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{
                type: "tween",
                duration: 0.3,
              }}
            >
              {/* HEADER */}
              <div className="cart-header">
                <div>
                  <span className="cart-eyebrow">
                    YOUR SELECTION
                  </span>

                  <h2>Your Shopping Bag</h2>

                  <p>
                    {itemCount}{" "}
                    {itemCount === 1 ? "item" : "items"}
                  </p>
                </div>

                <button
                  type="button"
                  className="cart-close"
                  onClick={closeCart}
                  aria-label="Close shopping bag"
                >
                  <X size={21} />
                </button>
              </div>

              {/* EMPTY CART */}
              {validItems.length === 0 ? (
                <div className="cart-empty">
                  <ShoppingBag
                    size={38}
                    strokeWidth={1.2}
                  />

                  <h3>Your bag is waiting</h3>

                  <p>
                    Add your favourite homemade pickles
                    to get started.
                  </p>

                  <button
                    type="button"
                    className="cart-continue-button"
                    onClick={closeCart}
                  >
                    Explore Pickles
                  </button>
                </div>
              ) : (
                <>
                  {/* CART PRODUCTS */}
                  <div className="cart-items">
                    {validItems.map(
                      ({ product, quantity }) => (
                        <div
                          className="cart-item"
                          key={product.id}
                        >
                          <img
                            src={product.image}
                            alt={product.name}
                            className="cart-item-image"
                          />

                          <div className="cart-item-details">
                            <h3>{product.name}</h3>

                            <p>
                              {product.weight || ""}
                              {" · "}
                              {formatPrice(product.price)}
                            </p>

                            {/* QUANTITY CONTROLS */}
                            <div className="cart-item-actions">
                              <div className="quantity-control">
                                <button
                                  type="button"
                                  aria-label={`Decrease ${product.name} quantity`}
                                  onClick={() =>
                                    updateQuantity(
                                      product.id,
                                      quantity - 1
                                    )
                                  }
                                >
                                  <Minus size={14} />
                                </button>

                                <span>{quantity}</span>

                                <button
                                  type="button"
                                  aria-label={`Increase ${product.name} quantity`}
                                  onClick={() =>
                                    updateQuantity(
                                      product.id,
                                      quantity + 1
                                    )
                                  }
                                >
                                  <Plus size={14} />
                                </button>
                              </div>

                              {/* REMOVE PRODUCT */}
                              <button
                                type="button"
                                className="cart-remove"
                                onClick={() =>
                                  removeItem(product.id)
                                }
                                aria-label={`Remove ${product.name}`}
                              >
                                <Trash2 size={15} />
                                Remove
                              </button>
                            </div>
                          </div>

                          {/* ITEM TOTAL */}
                          <strong className="cart-item-total">
                            {formatPrice(
                              product.price * quantity
                            )}
                          </strong>
                        </div>
                      )
                    )}
                  </div>

                  {/* CART FOOTER */}
                  <div className="cart-footer">
                    <div className="cart-subtotal">
                      <span>Subtotal</span>

                      <strong>
                        {formatPrice(subtotal)}
                      </strong>
                    </div>

                    <button
                      type="button"
                      className="cart-order-button"
                      onClick={handleCheckout}
                    >
                      Proceed to checkout
                    </button>

                    <p className="cart-delivery-note">
                      Review your order and enter delivery information on the checkout page.
                    </p>
                  </div>
                </>
              )}
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
