import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import "./Dashboard.css";
import api, { API_URL } from "../../lib/api";
import { errorMessage, formatDate, formatLKR } from "../../lib/format";
import Icon from "../../components/Icon/Icon";
import { PaymentBadge, StatusBadge } from "../../components/StatusBadge/StatusBadge";

const StatCard = ({ icon, label, value, note }) => (
  <div className="stat card">
    <span className="stat-icon">
      <Icon name={icon} size={20} />
    </span>
    <span className="stat-label">{label}</span>
    <strong className="stat-value">{value}</strong>
    {note && <span className="stat-note">{note}</span>}
  </div>
);

const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const res = await api.get("/admin/stats");
      setStats(res.data.data);
    } catch (err) {
      setError(errorMessage(err, "Could not load the dashboard."));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (error) {
    return (
      <div className="page">
        <div className="empty card" role="alert">
          <p>{error}</p>
          <button type="button" className="btn btn-outline" onClick={load}>
            Try again
          </button>
        </div>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="page" aria-busy="true">
        <div className="stats">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="skeleton" style={{ height: 132 }} />
          ))}
        </div>
        <div className="skeleton" style={{ height: 320 }} />
      </div>
    );
  }

  const toDeliver =
    stats.orders.byStatus["Order Processing"] + stats.orders.byStatus["Out for Delivery"];

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Dashboard</h1>
          <p>How the shop is doing. Revenue counts paid orders only.</p>
        </div>
        <button type="button" className="btn btn-outline" onClick={load}>
          <Icon name="refresh" size={16} /> Refresh
        </button>
      </div>

      <div className="stats">
        <StatCard
          icon="money"
          label="Revenue (30 days)"
          value={formatLKR(stats.revenue.last30Days)}
          note={`${formatLKR(stats.revenue.total)} all time`}
        />
        <StatCard
          icon="box"
          label="Paid orders (30 days)"
          value={stats.orders.last30Days}
          note={`${stats.orders.paid} all time`}
        />
        <StatCard
          icon="truck"
          label="To deliver"
          value={toDeliver}
          note={`${stats.orders.byStatus["Out for Delivery"]} out for delivery`}
        />
        <StatCard
          icon="users"
          label="Customers"
          value={stats.customers}
          note={`${stats.orders.unpaid} unpaid checkout${stats.orders.unpaid === 1 ? "" : "s"}`}
        />
      </div>

      <div className="dashboard-grid">
        <section className="card">
          <div className="card-head">
            <h2>Recent orders</h2>
            <Link to="/orders" className="link">
              All orders
            </Link>
          </div>
          {stats.recentOrders.length === 0 ? (
            <p className="empty">No orders yet.</p>
          ) : (
            <div className="table-wrap flat">
              <table className="table">
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Customer</th>
                    <th>Status</th>
                    <th className="num">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.recentOrders.map((o) => (
                    <tr key={o._id}>
                      <td>
                        <strong>{o.orderNumber ?? o._id.slice(-6).toUpperCase()}</strong>
                        <div className="muted">{formatDate(o.date)}</div>
                      </td>
                      <td>
                        {o.address?.firstName} {o.address?.lastName}
                      </td>
                      <td>
                        <div className="badges">
                          <StatusBadge status={o.status} />
                          <PaymentBadge paid={o.payment} />
                        </div>
                      </td>
                      <td className="num">{formatLKR(o.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <div className="dashboard-side">
          <section className="card">
            <h2>Paid orders by status</h2>
            <ul className="status-bars">
              {Object.entries(stats.orders.byStatus).map(([status, count]) => (
                <li key={status}>
                  <span className="status-bars-label">
                    <StatusBadge status={status} />
                    <strong>{count}</strong>
                  </span>
                  <span className="status-bars-track">
                    <span
                      style={{
                        width: `${stats.orders.paid ? (count / stats.orders.paid) * 100 : 0}%`,
                      }}
                    />
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <section className="card">
            <div className="card-head">
              <h2>Low stock</h2>
              <Link to="/plants" className="link">
                Plants
              </Link>
            </div>
            <p className="muted small">
              {stats.plants.total} plants · {stats.plants.hidden} hidden · {stats.plants.outOfStock}{" "}
              out of stock
            </p>
            {stats.plants.lowStock.length === 0 ? (
              <p className="muted small low-stock-ok">
                <Icon name="check" size={16} /> Nothing is running low.
              </p>
            ) : (
              <ul className="low-stock">
                {stats.plants.lowStock.map((p) => (
                  <li key={p._id}>
                    <img className="thumb" src={`${API_URL}/images/${p.image}`} alt="" />
                    <span>{p.name}</span>
                    <span className={`badge ${p.stock === 0 ? "badge-red" : "badge-amber"}`}>
                      {p.stock === 0 ? "Out of stock" : `${p.stock} left`}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
