import React, { useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";
import "./Categories.css";
import api from "../../lib/api";
import { errorMessage } from "../../lib/format";
import Icon from "../../components/Icon/Icon";

/** One row: rename in place, change the menu order, show or hide, delete */
const CategoryRow = ({ category, onChanged, onDeleted }) => {
  const [name, setName] = useState(category.name);
  const [order, setOrder] = useState(String(category.sortOrder));
  const [busy, setBusy] = useState(false);
  const dirty = name.trim() !== category.name || Number(order) !== category.sortOrder;

  const save = async (changes) => {
    setBusy(true);
    try {
      const res = await api.patch(`/category/${category._id}`, changes);
      onChanged({ ...category, ...res.data.data, plantCount: category.plantCount });
      return true;
    } catch (err) {
      toast.error(errorMessage(err, "Could not save the category"));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!dirty) return;
    const renamed = name.trim() !== category.name;
    if (
      renamed &&
      category.plantCount > 0 &&
      !window.confirm(
        `Rename "${category.name}" to "${name.trim()}"? Its ${category.plantCount} plant(s) move with it.`,
      )
    )
      return;
    if (await save({ name: name.trim(), sortOrder: Number(order) })) toast.success("Saved");
  };

  const remove = async () => {
    if (!window.confirm(`Delete the category "${category.name}"?`)) return;
    setBusy(true);
    try {
      await api.delete(`/category/${category._id}`);
      onDeleted(category._id);
      toast.success(`"${category.name}" deleted`);
    } catch (err) {
      toast.error(errorMessage(err, "Could not delete the category"));
      setBusy(false);
    }
  };

  const formId = `category-${category._id}`;
  return (
    <tr className={category.isActive ? "" : "is-hidden"}>
      <td>
        <form id={formId} onSubmit={onSubmit} />
        <label>
          <span className="sr-only">Name</span>
          <input
            form={formId}
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            maxLength={60}
          />
        </label>
      </td>
      <td>
        <label>
          <span className="sr-only">Menu position</span>
          <input
            form={formId}
            className="input order-input"
            type="number"
            min="0"
            max="1000"
            value={order}
            onChange={(e) => setOrder(e.target.value)}
            required
          />
        </label>
      </td>
      <td className="num">{category.plantCount}</td>
      <td>
        <label className="switch">
          <input
            type="checkbox"
            checked={category.isActive}
            disabled={busy}
            onChange={() => save({ isActive: !category.isActive })}
          />
          <span className="sr-only">Show {category.name} in the shop</span>
        </label>
      </td>
      <td>
        <div className="row-actions">
          <button
            type="submit"
            form={formId}
            className={`btn btn-sm ${dirty ? "btn-primary" : "btn-outline"}`}
            disabled={!dirty || busy}
          >
            Save
          </button>
          <button
            type="button"
            className="btn btn-danger btn-sm btn-icon"
            onClick={remove}
            disabled={busy || category.plantCount > 0}
            title={
              category.plantCount > 0 ? "Move or delete its plants first" : "Delete this category"
            }
          >
            <Icon name="trash" size={16} label={`Delete ${category.name}`} />
          </button>
        </div>
      </td>
    </tr>
  );
};

const Categories = () => {
  const [categories, setCategories] = useState(null);
  const [error, setError] = useState("");
  const [newName, setNewName] = useState("");
  const [adding, setAdding] = useState(false);

  const load = useCallback(async () => {
    setError("");
    try {
      const res = await api.get("/category/admin/list");
      setCategories(res.data.data);
    } catch (err) {
      setError(errorMessage(err, "Could not load the categories."));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const add = async (e) => {
    e.preventDefault();
    setAdding(true);
    try {
      const res = await api.post("/category", { name: newName.trim() });
      setCategories((list) => [...list, { ...res.data.data, plantCount: 0 }]);
      setNewName("");
      toast.success(`"${res.data.data.name}" added`);
    } catch (err) {
      toast.error(errorMessage(err, "Could not add the category"));
    }
    setAdding(false);
  };

  const sorted = [...(categories ?? [])].sort(
    (a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name),
  );

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Categories</h1>
          <p>
            Lower numbers come first in the shop's menu. Hidden categories are left out of the menu;
            their plants stay on sale.
          </p>
        </div>
      </div>

      <form className="card add-category" onSubmit={add}>
        <label className="field">
          <span>New category</span>
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="e.g. Bonsai"
            required
            maxLength={60}
          />
        </label>
        <button type="submit" className="btn btn-primary" disabled={adding}>
          <Icon name="plus" size={16} /> Add
        </button>
      </form>

      {error ? (
        <div className="empty card" role="alert">
          <p>{error}</p>
          <button type="button" className="btn btn-outline" onClick={load}>
            Try again
          </button>
        </div>
      ) : !categories ? (
        <div className="skeleton" style={{ height: 360 }} aria-busy="true" />
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Position</th>
                <th className="num">Plants</th>
                <th>Shown</th>
                <th>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((c) => (
                <CategoryRow
                  key={c._id}
                  category={c}
                  onChanged={(updated) =>
                    setCategories((list) => list.map((x) => (x._id === updated._id ? updated : x)))
                  }
                  onDeleted={(id) => setCategories((list) => list.filter((x) => x._id !== id))}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default Categories;
