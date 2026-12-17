import React, { useEffect, useRef, useState } from "react";
import api from "../../lib/api";
import { errorMessage } from "../../lib/format";
import Icon from "../../components/Icon/Icon";

/** Edit a plant's details, stock and visibility. The image stays as it is. */
const EditPlantDialog = ({ plant, categories, onClose, onSaved }) => {
  const dialogRef = useRef(null);
  const [form, setForm] = useState(() => ({
    name: plant.name,
    description: plant.description,
    price: String(plant.price),
    category: plant.category,
    stock: plant.stock === null || plant.stock === undefined ? "" : String(plant.stock),
    isActive: plant.isActive !== false,
  }));
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  const onChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((f) => ({ ...f, [name]: type === "checkbox" ? checked : value }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const res = await api.patch(`/plant/${plant._id}`, {
        name: form.name,
        description: form.description,
        price: Number(form.price),
        category: form.category,
        stock: form.stock === "" ? null : Number(form.stock),
        isActive: form.isActive,
      });
      onSaved(res.data.data);
    } catch (err) {
      setError(errorMessage(err, "Could not save the plant."));
      setSaving(false);
    }
  };

  // Keep the plant's own category selectable even if it is hidden or gone
  const names = categories.map((c) => c.name);
  if (!names.includes(plant.category)) names.unshift(plant.category);

  return (
    <dialog
      ref={dialogRef}
      className="dialog"
      aria-labelledby="edit-plant-title"
      onClose={onClose}
      onClick={(e) => e.target === dialogRef.current && onClose()}
    >
      <form onSubmit={onSubmit}>
        <div className="dialog-head">
          <h2 id="edit-plant-title">Edit plant</h2>
          <button type="button" className="btn btn-outline btn-icon" onClick={onClose}>
            <Icon name="close" size={18} label="Close" />
          </button>
        </div>

        <label className="field">
          <span>Name</span>
          <input name="name" value={form.name} onChange={onChange} required maxLength={100} />
        </label>
        <label className="field">
          <span>Description</span>
          <textarea
            name="description"
            value={form.description}
            onChange={onChange}
            rows={4}
            required
            maxLength={1000}
          />
        </label>
        <div className="grid-2">
          <label className="field">
            <span>Price (Rs)</span>
            <input
              name="price"
              type="number"
              min="1"
              step="any"
              value={form.price}
              onChange={onChange}
              required
            />
          </label>
          <label className="field">
            <span>Category</span>
            <select name="category" value={form.category} onChange={onChange}>
              {names.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Stock</span>
            <input
              name="stock"
              type="number"
              min="0"
              step="1"
              value={form.stock}
              onChange={onChange}
              placeholder="Not tracked"
            />
            <small>
              Goes down by itself when an order is paid. Leave empty to sell without counting stock.
            </small>
          </label>
          <div className="field">
            <span>Visibility</span>
            <label className="switch">
              <input type="checkbox" name="isActive" checked={form.isActive} onChange={onChange} />
              {form.isActive ? "Shown in the shop" : "Hidden from the shop"}
            </label>
          </div>
        </div>

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

        <div className="dialog-actions">
          <button type="button" className="btn btn-outline" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? "Saving…" : "Save changes"}
          </button>
        </div>
      </form>
    </dialog>
  );
};

export default EditPlantDialog;
