import React, { useCallback, useContext, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ORDER_STATUSES } from "@haritha/shared/constants";
import "./MyOrders.css";
import { StoreContext } from "../../context/StoreContext";
import Icon from "../../components/Icon/Icon";
import api from "../../lib/api";
import { formatDate, formatLKR } from "../../lib/format";

const STEP_LABELS = {
  "Order Processing": "Preparing",
  "Out for Delivery": "Out for delivery",
  Delivered: "Delivered",
};

/** Progress through the three order statuses, with the date each was reached */
const StatusTimeline = ({ order }) => {
  const current = ORDER_STATUSES.indexOf(order.status);
  const reachedAt = Object.fromEntries((order.statusHistory ?? []).map((c) => [c.status, c.at]));
  return (
    <ol className="timeline" aria-label="Delivery progress">
      {ORDER_STATUSES.map((status, i) => {
        const done = i <= current;
        return (
          <li
            key={status}
            className={done ? "done" : ""}
            aria-current={i === current ? "step" : undefined}
          >
            <span className="timeline-dot">{done && <Icon name="check" size={12} />}</span>
            <span className="timeline-label">{STEP_LABELS[status] ?? status}</span>
            {done && reachedAt[status] && (
              <span className="timeline-date">{formatDate(reachedAt[status])}</span>
            )}
          </li>
        );
      })}
    </ol>
  );
};

const OrderCard = ({ order }) => (
  <article className="order-card">
    <header className="order-card-head">
      <div>
        <h2>{order.orderNumber ?? `Order ${order._id.slice(-6).toUpperCase()}`}</h2>
        <p>Placed {formatDate(order.createdAt ?? order.date)}</p>
      </div>
      <div className="order-card-badges">
        <span className={`status-badge status-${order.status.split(" ")[0].toLowerCase()}`}>
          {order.status}
        </span>
        <span className={`status-badge ${order.payment ? "status-paid" : "status-unpaid"}`}>
          {order.payment ? "Paid" : "Payment pending"}
        </span>
      </div>
    </header>

    {order.payment && <StatusTimeline order={order} />}

    <ul className="order-card-items">
      {order.items.map((item, i) => (
        <li key={item._id ?? i}>
          <span>
            {item.name} <small>× {item.quantity}</small>
          </span>
          <span>{formatLKR(item.price * item.quantity)}</span>
        </li>
      ))}
    </ul>

    <footer className="order-card-foot">
      <span>
        Delivering to {order.address?.city}
        {order.address?.country ? `, ${order.address.country}` : ""}
      </span>
      <strong>Total {formatLKR(order.amount)}</strong>
    </footer>
  </article>
);

const MyOrders = () => {
  const { token, authReady, setShowLogin } = useContext(StoreContext);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const response = await api.post("/order/userorders");
      if (response.data.success) setOrders(response.data.data);
      else setError(true);
    } catch {
      setError(true);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (token) fetchOrders();
  }, [token, fetchOrders]);

  let body;
  if (!authReady || (token && loading)) {
    body = (
      <div className="orders-skeleton" aria-busy="true">
        <div />
        <div />
      </div>
    );
  } else if (!token) {
    body = (
      <div className="orders-empty">
        <p>Sign in to see your orders.</p>
        <button type="button" className="btn btn-primary" onClick={() => setShowLogin(true)}>
          Sign in
        </button>
      </div>
    );
  } else if (error) {
    body = (
      <div className="orders-empty" role="alert">
        <p>We couldn't load your orders.</p>
        <button type="button" className="btn btn-outline" onClick={fetchOrders}>
          Try again
        </button>
      </div>
    );
  } else if (orders.length === 0) {
    body = (
      <div className="orders-empty">
        <Icon name="bag" size={40} />
        <p>You haven't placed any orders yet.</p>
        <Link to="/#plant-display" className="btn btn-primary">
          Start shopping
        </Link>
      </div>
    );
  } else {
    body = (
      <div className="orders-list">
        {orders.map((order) => (
          <OrderCard key={order._id} order={order} />
        ))}
      </div>
    );
  }

  return (
    <div className="my-orders">
      <div className="my-orders-head">
        <h1>My orders</h1>
        {token && orders.length > 0 && (
          <button type="button" className="btn btn-outline btn-sm" onClick={fetchOrders}>
            Refresh
          </button>
        )}
      </div>
      {body}
    </div>
  );
};

export default MyOrders;
