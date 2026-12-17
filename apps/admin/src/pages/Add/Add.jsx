import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { IMAGE_MAX_BYTES, IMAGE_MIME_TYPES } from "@haritha/shared/constants";
import "./Add.css";
import api from "../../lib/api";
import { errorMessage } from "../../lib/format";
import Icon from "../../components/Icon/Icon";

const EMPTY = { name: "", description: "", price: "", category: "", stock: "" };

const Add = () => {
  const navigate = useNavigate();
  const [categories, setCategories] = useState(null);
  const [data, setData] = useState(EMPTY);
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api
      .get("/category/admin/list")
      .then((res) => {
        const active = res.data.data.filter((c) => c.isActive);
        setCategories(active);
        setData((d) => ({ ...d, category: d.category || active[0]?.name || "" }));
      })
      .catch((err) => setError(errorMessage(err, "Could not load the categories.")));
  }, []);

  // Free the preview's memory when the image changes or the page closes
  useEffect(() => {
    if (!image) return setPreview("");
    const objectUrl = URL.createObjectURL(image);
    setPreview(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [image]);

  const onChange = (e) => {
    const { name, value } = e.target;
    setData((d) => ({ ...d, [name]: value }));
  };

  const onImage = (e) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // choosing the same file again still fires onChange
    if (!file) return;
    if (!IMAGE_MIME_TYPES.includes(file.type)) {
      setError("Please choose a JPEG, PNG or WebP image.");
      return;
    }
    if (file.size > IMAGE_MAX_BYTES) {
      setError(`The image must be ${IMAGE_MAX_BYTES / 1024 / 1024} MB or smaller.`);
      return;
    }
    setError("");
    setImage(file);
  };

  const onSubmit = async (e, addAnother) => {
    e.preventDefault();
    if (!image) {
      setError("Please choose a photo of the plant.");
      return;
    }
    setError("");
    setSaving(true);
    const form = new FormData();
    form.append("name", data.name);
    form.append("description", data.description);
    form.append("price", data.price);
    form.append("category", data.category);
    form.append("stock", data.stock);
    form.append("image", image);
    try {
      await api.post("/plant/add", form);
      toast.success(`"${data.name}" added`);
      if (addAnother) {
        setData((d) => ({ ...EMPTY, category: d.category }));
        setImage(null);
      } else {
        navigate("/plants");
      }
    } catch (err) {
      setError(errorMessage(err, "Could not add the plant."));
    }
    setSaving(false);
  };

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Add plant</h1>
          <p>New plants are shown in the shop straight away.</p>
        </div>
        <Link to="/plants" className="btn btn-outline">
          Back to plants
        </Link>
      </div>

      <form className="add-form" onSubmit={(e) => onSubmit(e, false)}>
        <div className="card add-photo">
          <h2>Photo</h2>
          <label className={`dropzone${preview ? " has-image" : ""}`}>
            {preview ? (
              <img src={preview} alt="Preview of the chosen photo" />
            ) : (
              <span className="dropzone-hint">
                <Icon name="upload" size={28} />
                <strong>Choose a photo</strong>
                <small>JPEG, PNG or WebP, up to {IMAGE_MAX_BYTES / 1024 / 1024} MB</small>
              </span>
            )}
            <input type="file" accept={IMAGE_MIME_TYPES.join(",")} onChange={onImage} />
          </label>
          {preview && <p className="muted small">Click the photo to choose another.</p>}
        </div>

        <div className="card add-details">
          <h2>Details</h2>
          <label className="field">
            <span>Name</span>
            <input name="name" value={data.name} onChange={onChange} required maxLength={100} />
          </label>
          <label className="field">
            <span>Description</span>
            <textarea
              name="description"
              value={data.description}
              onChange={onChange}
              rows={5}
              required
              maxLength={1000}
            />
            <small>{data.description.length}/1000</small>
          </label>
          <div className="grid-2">
            <label className="field">
              <span>Category</span>
              <select name="category" value={data.category} onChange={onChange} required>
                {categories === null && <option value="">Loading…</option>}
                {categories?.map((c) => (
                  <option key={c._id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Price (Rs)</span>
              <input
                name="price"
                type="number"
                min="1"
                step="any"
                value={data.price}
                onChange={onChange}
                required
              />
            </label>
            <label className="field">
              <span>Stock</span>
              <input
                name="stock"
                type="number"
                min="0"
                step="1"
                value={data.stock}
                onChange={onChange}
                placeholder="Not tracked"
              />
              <small>
                Optional. Goes down by itself when an order is paid; leave empty to sell without
                counting stock.
              </small>
            </label>
          </div>

          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}

          <div className="add-actions">
            <button
              type="button"
              className="btn btn-outline"
              disabled={saving}
              onClick={(e) => e.currentTarget.form.reportValidity() && onSubmit(e, true)}
            >
              Save and add another
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Saving…" : "Add plant"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};

export default Add;
