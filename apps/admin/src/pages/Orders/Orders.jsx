import React, { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import { ORDER_STATUSES } from "@haritha/shared/constants";
import "./Orders.css";
import api from "../../lib/api";
import { errorMessage, formatDateTime, formatLKR } from "../../lib/format";
import Icon from "../../components/Icon/Icon";
import { PaymentBadge, StatusBadge } from "../../components/StatusBadge/StatusBadge";

const FILTERS = [
  { id: "open", label: "To deliver", test: (o) => o.payment && o.status !== "Delivered" },
  { id: "delivered", label: "Delivered", test: (o) => o.payment && o.status === "Delivered" },
  { id: "unpaid", label: "Unpaid", test: (o) => !o.payment },
  { id: "all", label: "All", test: () => true },
];

const matches = (order, query) => {
  if (!query) return true;
  const a = order.address ?? {};
  return [order.orderNumber, a.firstName, a.lastName, a.email, a.phone, a.city]
    .filter(Boolean)
    .some((v) => String(v).toLowerCase().includes(query));
};

const OrderCard = ({ order, onStatus, saving }) => {
  const a = order.address ?? {};
  return (
    <article className="order card">
      <header className="order-head">
        <div>
          <h2>{order.orderNumber ?? `Order ${order._id.slice(-6).toUpperCase()}`}</h2>
          <p className="muted">{formatDateTime(order.date)}</p>
        </div>
        <div className="badges">
          <StatusBadge status={order.status} />
          <PaymentBadge paid={order.payment} />
        </div>
      </header>

      <div className="order-body">
        <ul className="order-items">
          {order.items.map((item, i) => (
            <li key={item._id ?? i}>
              <span>
                {item.name} <span className="muted">× {item.quantity}</span>
              </span>
              {item.price !== undefined && <span>{formatLKR(item.price * item.quantity)}</span>}
            </li>
          ))}
          <li className="order-total">
            <span>Total</span>
            <strong>{formatLKR(order.amount)}</strong>
          </li>
        </ul>

        <address className="order-address">
          <strong>
            {a.firstName} {a.lastName}
          </strong>
          <span>{a.street}</span>
          <span>
            {a.city}, {a.state} {a.zipcode}
          </span>
          <span>{a.country}</span>
          {a.phone && <a href={`tel:${a.phone}`}>{a.phone}</a>}
          {a.email && <a href={`mailto:${a.email}`}>{a.email}</a>}
        </address>
      </div>

      <footer className="order-foot">
        <label className="field order-status">
          <span>Delivery status</span>
          <select
            value={order.status}
            onChange={(e) => onStatus(order, e.target.value)}
            disabled={saving}
          >
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
        {!order.payment && (
          <p className="muted small">
            Payment was not completed, so this order should not be sent.
          </p>
        )}
      </footer>
    </article>
  );
};

const Orders = () => {
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("open");
  const [query, setQuery] = useState("");
  const [saving, setSaving] = useState(null);

  const load = useCallback(async () => {
    setError("");
    try {
      const res = await api.get("/order/list");
      setOrders(res.data.data);
    } catch (err) {
      setError(errorMessage(err, "Could not load the orders."));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const updateStatus = async (order, status) => {
    setSaving(order._id);
    try {
      await api.post("/order/status", { orderId: order._id, status });
      setOrders((list) => list.map((o) => (o._id === order._id ? { ...o, status } : o)));
      toast.success(`${order.orderNumber ?? "Order"} is now "${status}"`);
    } catch (err) {
      toast.error(errorMessage(err, "Could not update the status"));
    }
    setSaving(null);
  };

  const counts = useMemo(
    () => Object.fromEntries(FILTERS.map((f) => [f.id, (orders ?? []).filter(f.test).length])),
    [orders],
  );
  const q = query.trim().toLowerCase();
  const shown = (orders ?? [])
    .filter(FILTERS.find((f) => f.id === filter).test)
    .filter((o) => matches(o, q));

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Orders</h1>
          <p>Newest first. Change the delivery status as orders move along.</p>
        </div>
        <button type="button" className="btn btn-outline" onClick={load}>
          <Icon name="refresh" size={16} /> Refresh
        </button>
      </div>

      <div className="toolbar">
        <div className="tabs" role="group" aria-label="Show orders">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              className={`tab${filter === f.id ? " active" : ""}`}
              aria-pressed={filter === f.id}
              onClick={() => setFilter(f.id)}
            >
              {f.label}
              {orders && <span className="tab-count">{counts[f.id]}</span>}
            </button>
          ))}
        </div>
        <label className="search">
          <Icon name="search" size={18} />
          <span className="sr-only">Search orders</span>
          <input
            className="input"
            type="search"
            placeholder="Order number, name, phone…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
      </div>

      {error ? (
        <div className="empty card" role="alert">
          <p>{error}</p>
          <button type="button" className="btn btn-outline" onClick={load}>
            Try again
          </button>
        </div>
      ) : !orders ? (
        <div className="order-list" aria-busy="true">
          <div className="skeleton" style={{ height: 220 }} />
          <div className="skeleton" style={{ height: 220 }} />
        </div>
      ) : shown.length === 0 ? (
        <p className="empty card">{q ? "No orders match your search." : "No orders here."}</p>
      ) : (
        <div className="order-list">
          {shown.map((o) => (
            <OrderCard key={o._id} order={o} onStatus={updateStatus} saving={saving === o._id} />
          ))}
        </div>
      )}
    </div>
  );
};

export default Orders;
