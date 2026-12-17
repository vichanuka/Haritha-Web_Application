import React, { useContext } from "react";
import { StoreContext } from "../../context/StoreContext";
import "./OrderSummary.css";
import { formatLKR } from "../../lib/format";

/** Subtotal, delivery and total. The server recalculates all of these when the order is placed. */
const OrderSummary = ({ subtotal, itemCount, children }) => {
  const { deliveryFee } = useContext(StoreContext);
  const delivery = subtotal > 0 ? deliveryFee : 0;
  return (
    <aside className="order-summary" aria-labelledby="order-summary-title">
      <h2 id="order-summary-title">Order summary</h2>
      <dl>
        <div>
          <dt>
            Subtotal ({itemCount} item{itemCount === 1 ? "" : "s"})
          </dt>
          <dd>{formatLKR(subtotal)}</dd>
        </div>
        <div>
          <dt>Delivery</dt>
          <dd>{delivery === 0 && subtotal > 0 ? "Free" : formatLKR(delivery)}</dd>
        </div>
        <div className="order-summary-total">
          <dt>Total</dt>
          <dd>{formatLKR(subtotal + delivery)}</dd>
        </div>
      </dl>
      {children}
      <p className="order-summary-note">
        Secure payment with Stripe. You are charged in US dollars at the current exchange rate.
      </p>
    </aside>
  );
};

export default OrderSummary;
