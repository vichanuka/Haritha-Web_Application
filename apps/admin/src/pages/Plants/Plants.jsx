import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import "./Plants.css";
import api, { API_URL } from "../../lib/api";
import { errorMessage, formatLKR } from "../../lib/format";
import Icon from "../../components/Icon/Icon";
import EditPlantDialog from "./EditPlantDialog";

const StockBadge = ({ stock }) => {
  if (stock === null || stock === undefined) return <span className="muted">Not tracked</span>;
  if (stock === 0) return <span className="badge badge-red">Out of stock</span>;
  if (stock <= 5) return <span className="badge badge-amber">{stock} left</span>;
  return <span>{stock}</span>;
};

const Plants = () => {
  const [plants, setPlants] = useState(null);
  const [categories, setCategories] = useState([]);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(null);

  const load = useCallback(async () => {
    setError("");
    try {
      const [p, c] = await Promise.all([
        api.get("/plant/admin/list"),
        api.get("/category/admin/list"),
      ]);
      setPlants(p.data.data);
      setCategories(c.data.data);
    } catch (err) {
      setError(errorMessage(err, "Could not load the plants."));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const replace = (updated) =>
    setPlants((list) => list.map((p) => (p._id === updated._id ? updated : p)));

  const toggleVisible = async (plant) => {
    setBusy(plant._id);
    try {
      const res = await api.patch(`/plant/${plant._id}`, { isActive: plant.isActive === false });
      replace(res.data.data);
    } catch (err) {
      toast.error(errorMessage(err, "Could not change the visibility"));
    }
    setBusy(null);
  };

  const remove = async (plant) => {
    if (!window.confirm(`Delete "${plant.name}" and its photo? This cannot be undone.`)) return;
    setBusy(plant._id);
    try {
      await api.post("/plant/remove", { id: plant._id });
      setPlants((list) => list.filter((p) => p._id !== plant._id));
      toast.success(`"${plant.name}" deleted`);
    } catch (err) {
      toast.error(errorMessage(err, "Could not delete the plant"));
    }
    setBusy(null);
  };

  const q = query.trim().toLowerCase();
  const shown = (plants ?? []).filter(
    (p) => (!category || p.category === category) && (!q || p.name.toLowerCase().includes(q)),
  );

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Plants</h1>
          <p>
            {plants ? `${plants.length} plants. ` : ""}Hidden plants stay here but are not shown or
            sold in the shop.
          </p>
        </div>
        <Link to="/add" className="btn btn-primary">
          <Icon name="plus" size={16} /> Add plant
        </Link>
      </div>

      <div className="toolbar">
        <label className="search">
          <Icon name="search" size={18} />
          <span className="sr-only">Search plants</span>
          <input
            className="input"
            type="search"
            placeholder="Search by name…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <label>
          <span className="sr-only">Category</span>
          <select className="input" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c._id} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      {error ? (
        <div className="empty card" role="alert">
          <p>{error}</p>
          <button type="button" className="btn btn-outline" onClick={load}>
            Try again
          </button>
        </div>
      ) : !plants ? (
        <div className="skeleton" style={{ height: 420 }} aria-busy="true" />
      ) : shown.length === 0 ? (
        <p className="empty card">
          {plants.length === 0 ? "No plants yet." : "No plants match your filters."}
        </p>
      ) : (
        <div className="table-wrap">
          <table className="table plants-table">
            <thead>
              <tr>
                <th>Plant</th>
                <th>Category</th>
                <th className="num">Price</th>
                <th>Stock</th>
                <th>Shown</th>
                <th>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {shown.map((p) => (
                <tr key={p._id} className={p.isActive === false ? "is-hidden" : ""}>
                  <td>
                    <div className="plant-cell">
                      <img className="thumb" src={`${API_URL}/images/${p.image}`} alt="" />
                      <span>
                        <strong>{p.name}</strong>
                        {p.isActive === false && <span className="badge">Hidden</span>}
                      </span>
                    </div>
                  </td>
                  <td className="muted">{p.category}</td>
                  <td className="num">{formatLKR(p.price)}</td>
                  <td>
                    <StockBadge stock={p.stock} />
                  </td>
                  <td>
                    <label className="switch">
                      <input
                        type="checkbox"
                        checked={p.isActive !== false}
                        disabled={busy === p._id}
                        onChange={() => toggleVisible(p)}
                      />
                      <span className="sr-only">Show {p.name} in the shop</span>
                    </label>
                  </td>
                  <td>
                    <div className="row-actions">
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => setEditing(p)}
                      >
                        <Icon name="edit" size={14} /> Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm btn-icon"
                        disabled={busy === p._id}
                        onClick={() => remove(p)}
                      >
                        <Icon name="trash" size={16} label={`Delete ${p.name}`} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <EditPlantDialog
          plant={editing}
          categories={categories.filter((c) => c.isActive)}
          onClose={() => setEditing(null)}
          onSaved={(updated) => {
            replace(updated);
            setEditing(null);
            toast.success(`"${updated.name}" saved`);
          }}
        />
      )}
    </div>
  );
};

export default Plants;
