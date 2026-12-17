import React, { useContext } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./Cart.css";
import { StoreContext } from "../../context/StoreContext";
import OrderSummary from "../../components/OrderSummary/OrderSummary";
import Icon from "../../components/Icon/Icon";
import { formatLKR } from "../../lib/format";
import { stockInfo } from "../../lib/stock";

const Cart = () => {
  const { cartItems, plant_list, plantsLoading, addToCart, removeFromCart, setCartQuantity, url } =
    useContext(StoreContext);
  const navigate = useNavigate();

  // Lines for plants that still exist in the shop
  const lines = plant_list
    .filter((p) => cartItems[p._id] > 0)
    .map((p) => ({ ...p, quantity: cartItems[p._id], stockInfo: stockInfo(p.stock) }));
  // Lines asking for more than is left; checkout would refuse them
  const shortOfStock = lines.some((l) => l.quantity > l.stockInfo.max);
  const itemCount = lines.reduce((n, l) => n + l.quantity, 0);
  const subtotal = lines.reduce((sum, l) => sum + l.price * l.quantity, 0);

  if (plantsLoading) return <div className="cart-loading" aria-busy="true" />;

  if (lines.length === 0) {
    return (
      <div className="cart-empty">
        <Icon name="cart" size={44} />
        <h1>Your cart is empty</h1>
        <p>Find something green to bring home.</p>
        <Link to="/#plant-display" className="btn btn-primary">
          Browse plants
        </Link>
      </div>
    );
  }

  return (
    <div className="cart">
      <div className="cart-main">
        <h1>Your cart</h1>
        <ul className="cart-lines">
          {lines.map((line) => (
            <li key={line._id} className="cart-line">
              <Link to={`/plant/${line.slug || line._id}`} className="cart-line-image">
                <img src={`${url}/images/${line.image}`} alt={line.name} loading="lazy" />
              </Link>
              <div className="cart-line-info">
                <Link to={`/plant/${line.slug || line._id}`} className="cart-line-name">
                  {line.name}
                </Link>
                <p className="cart-line-price">{formatLKR(line.price)} each</p>
                {line.quantity > line.stockInfo.max ? (
                  <p className="stock-note sold-out" role="alert">
                    {line.stockInfo.soldOut
                      ? "Out of stock. Please remove it."
                      : `Only ${line.stockInfo.max} left. Please lower the quantity.`}
                  </p>
                ) : (
                  line.stockInfo.note && <p className="stock-note">{line.stockInfo.note}</p>
                )}
                <button
                  type="button"
                  className="cart-line-remove"
                  onClick={() => setCartQuantity(line._id, 0)}
                >
                  <Icon name="trash" size={16} /> Remove
                </button>
              </div>
              <div className="qty-stepper" role="group" aria-label={`${line.name} quantity`}>
                <button
                  type="button"
                  onClick={() => removeFromCart(line._id)}
                  aria-label={`Remove one ${line.name}`}
                >
                  <Icon name="minus" size={18} />
                </button>
                <span aria-live="polite">{line.quantity}</span>
                <button
                  type="button"
                  onClick={() => addToCart(line._id)}
                  aria-label={`Add one more ${line.name}`}
                  disabled={line.quantity >= line.stockInfo.max}
                >
                  <Icon name="plus" size={18} />
                </button>
              </div>
              <p className="cart-line-total">{formatLKR(line.price * line.quantity)}</p>
            </li>
          ))}
        </ul>
        <Link to="/#plant-display" className="cart-continue">
          <Icon name="chevronLeft" size={18} /> Continue shopping
        </Link>
      </div>

      <OrderSummary subtotal={subtotal} itemCount={itemCount}>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => navigate("/order")}
          disabled={shortOfStock}
        >
          Proceed to checkout
        </button>
        {shortOfStock && (
          <p className="stock-note sold-out">Some items are short of stock. See above.</p>
        )}
      </OrderSummary>
    </div>
  );
};

export default Cart;
