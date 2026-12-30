import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  ArrowLeft,
  Save,
  Upload,
  X,
  Plus,
  Star,
  ImagePlus,
  FolderOpen,
} from "lucide-react";
import { api, resolveImageUrl } from "../../api/client";
import { useToast } from "../../context/ToastContext";
import "./Admin.css";

const PRESET_AMENITIES = [
  "Clubhouse",
  "Swimming Pool",
  "Gymnasium",
  "24×7 Security",
  "Landscape Greens",
  "Kids' Play Area",
  "EV Charging",
  "Power Backup",
  "Parking",
  "Gated Community",
];

const EMPTY_FORM = {
  name: "",
  subtitle: "",
  developer: "",
  category: "Residential Plots",
  listingType: "Buy",
  price: "",
  priceNumericCr: "",
  priceMaxCr: "",
  priceNote: "",
  city: "",
  locality: "",
  fullAddress: "",
  bedrooms: "",
  bathrooms: "",
  area: "",
  projectArea: "",
  furnishingStatus: "Unfurnished",
  rera: "",
  shortDescription: "",
  fullDescription: "",
  highlights: [],
  locationAdvantagesText: "",
  images: [],
  image: "",
  featured: false,
  availabilityStatus: "Active",
  isAvailable: true,
};

function AdminPropertyForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { showToast } = useToast();

  const fileInputRef = useRef(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [amenityInput, setAmenityInput] = useState("");
  const [imageUrlInput, setImageUrlInput] = useState("");

  useEffect(() => {
    if (!isEdit) return;
    let active = true;
    const loadProperty = async () => {
      setLoading(true);
      try {
        const res = await api.get(`/api/properties/${encodeURIComponent(id)}`);
        const p = res.data.property;
        if (active && p) {
          setForm({
            name: p.name || "",
            subtitle: p.subtitle || "",
            developer: p.developer || "",
            category: p.category || "Residential Plots",
            listingType: p.listingType || "Buy",
            price: p.price || "",
            priceNumericCr: p.priceNumericCr ?? "",
            priceMaxCr: p.priceMaxCr ?? "",
            priceNote: p.priceNote || "",
            city: p.city || "",
            locality: p.locality || "",
            fullAddress: p.fullAddress || p.location || "",
            bedrooms: p.bedrooms || "",
            bathrooms: p.bathrooms || "",
            area: p.area || "",
            projectArea: p.projectArea || "",
            furnishingStatus: p.furnishingStatus || "",
            rera: p.rera || "",
            shortDescription: p.shortDescription || "",
            fullDescription: p.fullDescription || "",
            highlights: p.highlights || [],
            locationAdvantagesText: (p.locationAdvantages || []).join("\n"),
            images: p.images || (p.image ? [p.image] : []),
            image: p.image || (p.images && p.images[0]) || "",
            featured: Boolean(p.featured),
            availabilityStatus: p.availabilityStatus || "Active",
            isAvailable: p.isAvailable !== undefined ? Boolean(p.isAvailable) : true,
          });
        }
      } catch (err) {
        showToast(err.response?.data?.error || "Property not found.", "error");
        navigate("/admin/properties");
      } finally {
        if (active) setLoading(false);
      }
    };
    loadProperty();
    return () => {
      active = false;
    };
  }, [id, isEdit, navigate, showToast]);

  const validate = () => {
    const nextErrors = {};
    if (!form.name.trim()) nextErrors.name = "Property title is required.";
    if (!form.shortDescription.trim())
      nextErrors.shortDescription = "Property description is required.";
    if (!form.category.trim()) nextErrors.category = "Property type is required.";
    if (!form.price.trim()) nextErrors.price = "Property price is required.";
    if (!form.city.trim()) nextErrors.city = "City is required.";
    if (!form.locality.trim()) nextErrors.locality = "Locality / Sector is required.";
    if (!form.area.trim()) nextErrors.area = "Area / Square Feet is required.";
    if (form.images.length === 0 && !form.image.trim()) {
      nextErrors.images = "Please upload or add at least one property image.";
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const compressImageIfNeeded = async (file) => {
    // Keep small files (< 1.2 MB) and animated GIFs untouched
    if (!file || file.type === "image/gif" || file.size <= 1.2 * 1024 * 1024) {
      return file;
    }

    return new Promise((resolve) => {
      const img = new Image();
      const objectUrl = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(objectUrl);
        const maxDim = 1800;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(file);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const targetType = file.type === "image/png" ? "image/png" : "image/jpeg";
        canvas.toBlob(
          (blob) => {
            if (!blob || blob.size >= file.size) {
              resolve(file);
              return;
            }
            const ext = targetType === "image/png" ? ".png" : ".jpg";
            const base = file.name.replace(/\.[^.]+$/, "");
            resolve(new File([blob], `${base}${ext}`, { type: targetType }));
          },
          targetType,
          0.84
        );
      };
      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        resolve(file);
      };
      img.src = objectUrl;
    });
  };

  const uploadSelectedFiles = async (rawFiles) => {
    const files = Array.from(rawFiles || []).filter((f) =>
      f.type.startsWith("image/")
    );
    if (files.length === 0) {
      showToast("Please select valid image files (JPG, PNG, WEBP, or GIF).", "error");
      return;
    }

    setUploading(true);
    let uploadedCount = 0;

    try {
      for (const originalFile of files) {
        const prepared = await compressImageIfNeeded(originalFile);
        const fd = new FormData();
        fd.append("images", prepared);

        const res = await api.post("/api/upload", fd);
        const newUrls = res.data.urls || [];
        if (newUrls.length > 0) {
          uploadedCount += newUrls.length;
          setForm((prev) => {
            const merged = [...prev.images, ...newUrls];
            return {
              ...prev,
              images: merged,
              image: prev.image || merged[0] || "",
            };
          });
          setErrors((prev) => ({ ...prev, images: undefined }));
        }
      }

      if (uploadedCount > 0) {
        showToast(`Uploaded ${uploadedCount} image(s) from your device.`, "success");
      }
    } catch (err) {
      showToast(err.response?.data?.error || "Image upload failed.", "error");
    } finally {
      setUploading(false);
    }
  };

  const handleImageUpload = async (e) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      await uploadSelectedFiles(files);
    }
    e.target.value = "";
  };

  const handleDropFiles = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (uploading) return;
    if (e.dataTransfer?.files?.length) {
      await uploadSelectedFiles(e.dataTransfer.files);
    }
  };

  const handleAddImageUrl = () => {
    const url = imageUrlInput.trim();
    if (!url) return;
    setForm((prev) => {
      const merged = prev.images.includes(url) ? prev.images : [...prev.images, url];
      return {
        ...prev,
        images: merged,
        image: prev.image || merged[0] || "",
      };
    });
    setImageUrlInput("");
    setErrors((prev) => ({ ...prev, images: undefined }));
  };

  const handleRemoveImage = (url) => {
    setForm((prev) => {
      const remaining = prev.images.filter((item) => item !== url);
      const nextMain = prev.image === url ? remaining[0] || "" : prev.image;
      return {
        ...prev,
        images: remaining,
        image: nextMain,
      };
    });
  };

  const handleSetMainImage = (url) => {
    setForm((prev) => ({
      ...prev,
      image: url,
      images: [url, ...prev.images.filter((item) => item !== url)],
    }));
  };

  const addAmenity = (label) => {
    const cleaned = label.trim();
    if (!cleaned) return;
    setForm((prev) => {
      if (prev.highlights.includes(cleaned)) return prev;
      return { ...prev, highlights: [...prev.highlights, cleaned] };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) {
      showToast("Please fix the highlighted required fields.", "error");
      return;
    }

    const locationStr = `${form.locality.trim()}, ${form.city.trim()}`;
    const payload = {
      name: form.name.trim(),
      subtitle:
        form.subtitle.trim() || `${form.category.trim()} in ${locationStr}`,
      developer: form.developer.trim() || "Trinetra Realty",
      category: form.category,
      listingType: form.listingType,
      price: form.price.trim(),
      priceNumericCr: form.priceNumericCr !== "" ? Number(form.priceNumericCr) : undefined,
      priceMaxCr: form.priceMaxCr !== "" ? Number(form.priceMaxCr) : undefined,
      priceNote: form.priceNote.trim(),
      city: form.city.trim(),
      locality: form.locality.trim(),
      location: locationStr,
      fullAddress: form.fullAddress.trim() || locationStr,
      bedrooms: form.bedrooms.trim(),
      bathrooms: form.bathrooms.trim(),
      area: form.area.trim(),
      projectArea: form.projectArea.trim(),
      furnishingStatus: form.furnishingStatus,
      rera: form.rera.trim(),
      shortDescription: form.shortDescription.trim(),
      fullDescription:
        form.fullDescription.trim() || form.shortDescription.trim(),
      highlights: form.highlights,
      locationAdvantages: form.locationAdvantagesText
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
      images: form.images,
      image: form.image || form.images[0] || "",
      featured: form.featured,
      availabilityStatus: form.availabilityStatus,
      isAvailable: form.isAvailable,
    };

    setSaving(true);
    try {
      if (isEdit) {
        await api.put(`/api/properties/${encodeURIComponent(id)}`, payload);
        showToast("Property updated and saved to database!", "success");
      } else {
        await api.post("/api/properties", payload);
        showToast("New property published to database!", "success");
      }
      navigate("/admin/properties");
    } catch (err) {
      showToast(err.response?.data?.error || "Failed to save property.", "error");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="admin-empty">Loading property details...</div>;
  }

  return (
    <div>
      <div className="admin-page-head">
        <div>
          <Link
            to="/admin/properties"
            className="admin-back-link"
            style={{ marginBottom: "8px" }}
          >
            <ArrowLeft size={15} />
            Back to Properties
          </Link>
          <h1>{isEdit ? `Edit: ${form.name}` : "Add New Property"}</h1>
          <p>All changes persist directly in the SQLite database and sync with the website.</p>
        </div>
      </div>

      <form className="admin-form-layout" onSubmit={handleSubmit}>
        {/* LEFT COLUMN */}
        <div>
          <div className="admin-form-section">
            <h2>Basic Property Information</h2>

            <div className="admin-form-group">
              <label htmlFor="prop-name">Property Title *</label>
              <input
                id="prop-name"
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g., Eldeco Amaya"
              />
              {errors.name && <span className="admin-field-error">{errors.name}</span>}
            </div>

            <div className="admin-grid-2">
              <div className="admin-form-group">
                <label htmlFor="prop-subtitle">Subtitle / Tagline</label>
                <input
                  id="prop-subtitle"
                  type="text"
                  value={form.subtitle}
                  onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                  placeholder="e.g., Tuscan-Inspired Plotted & Villa Enclave"
                />
              </div>

              <div className="admin-form-group">
                <label htmlFor="prop-developer">Developer / Builder</label>
                <input
                  id="prop-developer"
                  type="text"
                  value={form.developer}
                  onChange={(e) => setForm({ ...form, developer: e.target.value })}
                  placeholder="e.g., Eldeco Group, Godrej Properties"
                />
              </div>
            </div>

            <div className="admin-grid-3">
              <div className="admin-form-group">
                <label htmlFor="prop-type">Property Type *</label>
                <select
                  id="prop-type"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                >
                  <option value="Residential Plots">Residential Plots</option>
                  <option value="Plots & Villas">Plots & Villas</option>
                  <option value="Luxury Apartments">Luxury Apartments</option>
                  <option value="Residential Township">Residential Township</option>
                  <option value="Villa">Villa</option>
                  <option value="Commercial">Commercial</option>
                </select>
                {errors.category && (
                  <span className="admin-field-error">{errors.category}</span>
                )}
              </div>

              <div className="admin-form-group">
                <label htmlFor="prop-listing">Listing Type (Buy / Rent) *</label>
                <select
                  id="prop-listing"
                  value={form.listingType}
                  onChange={(e) => setForm({ ...form, listingType: e.target.value })}
                >
                  <option value="Buy">Buy</option>
                  <option value="Rent">Rent</option>
                </select>
              </div>

              <div className="admin-form-group">
                <label htmlFor="prop-price">Property Price *</label>
                <input
                  id="prop-price"
                  type="text"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  placeholder="e.g., ₹1.20 Cr Onwards* or ₹45,000/mo"
                />
                {errors.price && (
                  <span className="admin-field-error">{errors.price}</span>
                )}
              </div>
            </div>

            <div className="admin-grid-2">
              <div className="admin-form-group">
                <label htmlFor="prop-price-min">Min Price in Cr (for Budget Filter)</label>
                <input
                  id="prop-price-min"
                  type="number"
                  step="0.01"
                  value={form.priceNumericCr}
                  onChange={(e) =>
                    setForm({ ...form, priceNumericCr: e.target.value })
                  }
                  placeholder="e.g., 1.2"
                />
              </div>

              <div className="admin-form-group">
                <label htmlFor="prop-price-max">Max Price in Cr</label>
                <input
                  id="prop-price-max"
                  type="number"
                  step="0.01"
                  value={form.priceMaxCr}
                  onChange={(e) =>
                    setForm({ ...form, priceMaxCr: e.target.value })
                  }
                  placeholder="e.g., 2.5"
                />
              </div>
            </div>

            <div className="admin-form-group">
              <label htmlFor="prop-short-desc">Property Description (Summary) *</label>
              <textarea
                id="prop-short-desc"
                rows={3}
                value={form.shortDescription}
                onChange={(e) =>
                  setForm({ ...form, shortDescription: e.target.value })
                }
                placeholder="Brief summary displayed on property cards..."
              />
              {errors.shortDescription && (
                <span className="admin-field-error">{errors.shortDescription}</span>
              )}
            </div>

            <div className="admin-form-group">
              <label htmlFor="prop-full-desc">Full Detailed Description</label>
              <textarea
                id="prop-full-desc"
                rows={4}
                value={form.fullDescription}
                onChange={(e) =>
                  setForm({ ...form, fullDescription: e.target.value })
                }
                placeholder="Complete project overview displayed on the Property Details page..."
              />
            </div>
          </div>

          <div className="admin-form-section">
            <h2>Location & Specifications</h2>

            <div className="admin-grid-2">
              <div className="admin-form-group">
                <label htmlFor="prop-city">City *</label>
                <input
                  id="prop-city"
                  type="text"
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  placeholder="e.g., Sonipat, Gurugram, Panipat, Hyderabad"
                />
                {errors.city && <span className="admin-field-error">{errors.city}</span>}
              </div>

              <div className="admin-form-group">
                <label htmlFor="prop-locality">Locality / Sector *</label>
                <input
                  id="prop-locality"
                  type="text"
                  value={form.locality}
                  onChange={(e) => setForm({ ...form, locality: e.target.value })}
                  placeholder="e.g., Sector 33, Sector 88A, Gachibowli"
                />
                {errors.locality && (
                  <span className="admin-field-error">{errors.locality}</span>
                )}
              </div>
            </div>

            <div className="admin-form-group">
              <label htmlFor="prop-address">Full Address</label>
              <input
                id="prop-address"
                type="text"
                value={form.fullAddress}
                onChange={(e) => setForm({ ...form, fullAddress: e.target.value })}
                placeholder="Complete street, sector, highway corridor, and state"
              />
            </div>

            <div className="admin-grid-3">
              <div className="admin-form-group">
                <label htmlFor="prop-area">Area / Square Feet *</label>
                <input
                  id="prop-area"
                  type="text"
                  value={form.area}
                  onChange={(e) => setForm({ ...form, area: e.target.value })}
                  placeholder="e.g., 1,675 Sq. Ft."
                />
                {errors.area && <span className="admin-field-error">{errors.area}</span>}
              </div>

              <div className="admin-form-group">
                <label htmlFor="prop-bedrooms">Bedrooms</label>
                <input
                  id="prop-bedrooms"
                  type="text"
                  value={form.bedrooms}
                  onChange={(e) => setForm({ ...form, bedrooms: e.target.value })}
                  placeholder="e.g., 3 BHK / Custom Plot"
                />
              </div>

              <div className="admin-form-group">
                <label htmlFor="prop-bathrooms">Bathrooms</label>
                <input
                  id="prop-bathrooms"
                  type="text"
                  value={form.bathrooms}
                  onChange={(e) => setForm({ ...form, bathrooms: e.target.value })}
                  placeholder="e.g., 3 Baths"
                />
              </div>
            </div>

            <div className="admin-grid-3">
              <div className="admin-form-group">
                <label htmlFor="prop-furnishing">Furnishing Status</label>
                <select
                  id="prop-furnishing"
                  value={form.furnishingStatus}
                  onChange={(e) =>
                    setForm({ ...form, furnishingStatus: e.target.value })
                  }
                >
                  <option value="Unfurnished">Unfurnished</option>
                  <option value="Semi-Furnished">Semi-Furnished</option>
                  <option value="Fully Furnished">Fully Furnished</option>
                  <option value="Freehold Residential Plot">Freehold Residential Plot</option>
                </select>
              </div>

              <div className="admin-form-group">
                <label htmlFor="prop-proj-area">Project Area</label>
                <input
                  id="prop-proj-area"
                  type="text"
                  value={form.projectArea}
                  onChange={(e) =>
                    setForm({ ...form, projectArea: e.target.value })
                  }
                  placeholder="e.g., Approx. 14 Acres"
                />
              </div>

              <div className="admin-form-group">
                <label htmlFor="prop-rera">RERA Registration</label>
                <input
                  id="prop-rera"
                  type="text"
                  value={form.rera}
                  onChange={(e) => setForm({ ...form, rera: e.target.value })}
                  placeholder="e.g., HRERA-PKL-..."
                />
              </div>
            </div>

            {/* AMENITIES */}
            <div className="admin-form-group">
              <label>Amenities</label>
              <div className="amenity-input-row">
                <input
                  type="text"
                  value={amenityInput}
                  onChange={(e) => setAmenityInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addAmenity(amenityInput);
                      setAmenityInput("");
                    }
                  }}
                  placeholder="Type amenity and press Add"
                />
                <button
                  type="button"
                  className="admin-secondary-btn"
                  onClick={() => {
                    addAmenity(amenityInput);
                    setAmenityInput("");
                  }}
                >
                  <Plus size={15} />
                  Add
                </button>
              </div>

              {form.highlights.length > 0 && (
                <div className="amenity-chips-wrap">
                  {form.highlights.map((item) => (
                    <span className="amenity-chip-edit" key={item}>
                      {item}
                      <button
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            highlights: prev.highlights.filter((x) => x !== item),
                          }))
                        }
                        aria-label={`Remove ${item}`}
                      >
                        <X size={13} />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              <div className="amenity-presets">
                {PRESET_AMENITIES.filter((p) => !form.highlights.includes(p)).map(
                  (preset) => (
                    <button
                      type="button"
                      key={preset}
                      className="amenity-preset-btn"
                      onClick={() => addAmenity(preset)}
                    >
                      + {preset}
                    </button>
                  )
                )}
              </div>
            </div>

            <div className="admin-form-group">
              <label htmlFor="prop-nearby">
                Nearby Locations / Advantages (One per line)
              </label>
              <textarea
                id="prop-nearby"
                rows={4}
                value={form.locationAdvantagesText}
                onChange={(e) =>
                  setForm({ ...form, locationAdvantagesText: e.target.value })
                }
                placeholder={"NH-44 Highway – 5 mins\nDelhi Border – 10 km"}
              />
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: IMAGES & PUBLISHING */}
        <div>
          <div className="admin-form-section">
            <h2>Property Images *</h2>

            <div
              className={`image-upload-dropzone ${isDragging ? "is-dragging" : ""}`}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDropFiles}
              onClick={() => !uploading && fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if ((e.key === "Enter" || e.key === " ") && !uploading) {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
            >
              <input
                ref={fileInputRef}
                id="prop-file-upload"
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp,image/gif,image/*"
                onChange={handleImageUpload}
                className="sr-only-file-input"
              />
              <Upload size={26} />
              <strong>
                {uploading
                  ? "Uploading images to database..."
                  : "Upload images from your computer"}
              </strong>
              <span>Drag & drop here or choose JPG, PNG, WEBP, GIF files</span>
              <button
                type="button"
                className="admin-secondary-btn upload-browse-btn"
                disabled={uploading}
                onClick={(e) => {
                  e.stopPropagation();
                  fileInputRef.current?.click();
                }}
              >
                <FolderOpen size={15} />
                {uploading ? "Uploading..." : "Choose Files from System"}
              </button>
            </div>

            <div className="admin-form-group">
              <label htmlFor="prop-img-url">Or Add Image URL</label>
              <div className="amenity-input-row">
                <input
                  id="prop-img-url"
                  type="url"
                  value={imageUrlInput}
                  onChange={(e) => setImageUrlInput(e.target.value)}
                  placeholder="https://images.unsplash.com/..."
                />
                <button
                  type="button"
                  className="admin-secondary-btn"
                  onClick={handleAddImageUrl}
                >
                  <ImagePlus size={15} />
                  Add
                </button>
              </div>
            </div>

            {errors.images && (
              <span className="admin-field-error">{errors.images}</span>
            )}

            {form.images.length > 0 && (
              <div className="uploaded-images-grid">
                {form.images.map((url, idx) => {
                  const isMain = (form.image || form.images[0]) === url;
                  return (
                    <div
                      key={`${url}-${idx}`}
                      className={`uploaded-image-card ${isMain ? "is-main" : ""}`}
                    >
                      <img src={resolveImageUrl(url)} alt={`Preview ${idx + 1}`} />
                      <div className="uploaded-image-actions">
                        {isMain ? (
                          <span className="main-img-badge">Main Image</span>
                        ) : (
                          <button
                            type="button"
                            className="set-main-btn"
                            onClick={() => handleSetMainImage(url)}
                          >
                            Set Main
                          </button>
                        )}

                        <button
                          type="button"
                          className="remove-img-btn"
                          onClick={() => handleRemoveImage(url)}
                          aria-label="Remove image"
                        >
                          <X size={13} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="admin-form-section">
            <h2>Status & Visibility</h2>

            <div className="admin-form-group">
              <label htmlFor="prop-status">Property Status</label>
              <select
                id="prop-status"
                value={form.availabilityStatus}
                onChange={(e) =>
                  setForm({
                    ...form,
                    availabilityStatus: e.target.value,
                    isAvailable: e.target.value === "Active",
                  })
                }
              >
                <option value="Active">Active (Available)</option>
                <option value="Sold">Sold</option>
                <option value="Rented">Rented</option>
                <option value="Inactive">Inactive (Draft / Hidden)</option>
              </select>
            </div>

            <div className="admin-form-group">
              <label className="admin-checkbox">
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(e) =>
                    setForm({ ...form, featured: e.target.checked })
                  }
                />
                <Star size={15} style={{ color: "#c9a24d" }} />
                <span>Mark as Featured Property</span>
              </label>
            </div>

            <div className="admin-form-group">
              <label className="admin-checkbox">
                <input
                  type="checkbox"
                  checked={form.isAvailable}
                  onChange={(e) =>
                    setForm({ ...form, isAvailable: e.target.checked })
                  }
                />
                <span>Visible on Public Website</span>
              </label>
            </div>

            <div style={{ display: "flex", gap: "10px", marginTop: "18px" }}>
              <Link
                to="/admin/properties"
                className="admin-secondary-btn"
                style={{ flex: 1 }}
              >
                Cancel
              </Link>
              <button
                type="submit"
                className="admin-primary-btn"
                style={{ flex: 1.4 }}
                disabled={saving || uploading}
              >
                <Save size={16} />
                {saving
                  ? "Saving..."
                  : isEdit
                    ? "Save Changes"
                    : "Publish Property"}
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}

export default AdminPropertyForm;
