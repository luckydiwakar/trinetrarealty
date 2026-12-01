import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Search,
  PlusCircle,
  Pencil,
  Trash2,
  Eye,
  Star,
  CheckCircle2,
  EyeOff,
} from "lucide-react";
import { api, resolveImageUrl } from "../../api/client";
import { useToast } from "../../context/ToastContext";
import "./Admin.css";

function AdminProperties() {
  const { showToast } = useToast();
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [listingFilter, setListingFilter] = useState("All");
  const [featuredFilter, setFeaturedFilter] = useState("All");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    api
      .get("/api/properties", { params: { includeAll: "true" } })
      .then((res) => {
        if (active) setProperties(res.data.properties || []);
      })
      .catch((err) => {
        if (active) {
          showToast(err.response?.data?.error || "Failed to load properties.", "error");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [showToast]);

  const handleQuickPatch = async (prop, patch) => {
    try {
      const res = await api.patch(`/api/properties/${prop.id}/status`, patch);
      setProperties((prev) =>
        prev.map((item) => (item.id === prop.id ? res.data.property : item))
      );
      showToast(`Updated "${prop.name}".`, "success");
    } catch (err) {
      showToast(err.response?.data?.error || "Failed to update property.", "error");
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/api/properties/${deleteTarget.id}`);
      setProperties((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      showToast(`Deleted "${deleteTarget.name}" from database.`, "success");
      setDeleteTarget(null);
    } catch (err) {
      showToast(err.response?.data?.error || "Failed to delete property.", "error");
    } finally {
      setDeleting(false);
    }
  };

  const filtered = properties.filter((p) => {
    if (statusFilter !== "All" && p.availabilityStatus !== statusFilter) return false;
    if (listingFilter !== "All" && p.listingType !== listingFilter) return false;
    if (featuredFilter === "Featured" && !p.featured) return false;
    if (featuredFilter === "Standard" && p.featured) return false;

    const q = searchQuery.trim().toLowerCase();
    if (q) {
      const hay =
        `${p.name} ${p.developer} ${p.city} ${p.locality} ${p.location} ${p.category} ${p.rera}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return (
    <div>
      <div className="admin-page-head">
        <div>
          <h1>Property Management</h1>
          <p>Add, edit, feature, toggle availability, or delete property listings.</p>
        </div>
        <Link to="/admin/properties/add" className="admin-primary-btn">
          <PlusCircle size={17} />
          Add New Property
        </Link>
      </div>

      {/* TOOLBAR */}
      <div className="admin-toolbar">
        <div className="admin-search-box">
          <Search size={16} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by title, developer, city, locality, RERA..."
          />
        </div>

        <div className="admin-filter-group">
          <select
            className="admin-filter-select"
            value={listingFilter}
            onChange={(e) => setListingFilter(e.target.value)}
          >
            <option value="All">All Listing Types</option>
            <option value="Buy">Buy</option>
            <option value="Rent">Rent</option>
          </select>

          <select
            className="admin-filter-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Sold">Sold</option>
            <option value="Rented">Rented</option>
            <option value="Inactive">Inactive</option>
          </select>

          <select
            className="admin-filter-select"
            value={featuredFilter}
            onChange={(e) => setFeaturedFilter(e.target.value)}
          >
            <option value="All">Featured & Standard</option>
            <option value="Featured">Featured Only</option>
            <option value="Standard">Non-Featured</option>
          </select>
        </div>
      </div>

      {/* TABLE */}
      <div className="admin-table-wrap">
        {loading ? (
          <div className="admin-empty">Loading properties...</div>
        ) : filtered.length === 0 ? (
          <div className="admin-empty">No properties match your filters.</div>
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Property</th>
                <th>Type & Listing</th>
                <th>Price</th>
                <th>Status</th>
                <th>Featured</th>
                <th>Availability</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((prop) => (
                <tr key={prop.id}>
                  <td>
                    <div className="admin-prop-cell">
                      <img src={resolveImageUrl(prop.image)} alt={prop.name} />
                      <div>
                        <strong>{prop.name}</strong>
                        <span>
                          {prop.locality ? `${prop.locality}, ` : ""}
                          {prop.city} · {prop.developer}
                        </span>
                      </div>
                    </div>
                  </td>

                  <td>
                    <strong>{prop.category}</strong>
                    <div style={{ fontSize: "11.5px", color: "#647082" }}>
                      {prop.listingType} · {prop.area || prop.projectArea}
                    </div>
                  </td>

                  <td>
                    <strong>{prop.price}</strong>
                  </td>

                  <td>
                    <select
                      className="admin-inline-select"
                      value={prop.availabilityStatus}
                      onChange={(e) =>
                        handleQuickPatch(prop, { availabilityStatus: e.target.value })
                      }
                      aria-label={`Change status for ${prop.name}`}
                    >
                      <option value="Active">Active</option>
                      <option value="Sold">Sold</option>
                      <option value="Rented">Rented</option>
                      <option value="Inactive">Inactive</option>
                    </select>
                  </td>

                  <td>
                    <button
                      type="button"
                      className={`admin-toggle-btn ${prop.featured ? "is-on" : ""}`}
                      onClick={() => handleQuickPatch(prop, { featured: !prop.featured })}
                    >
                      <Star
                        size={13}
                        fill={prop.featured ? "currentColor" : "none"}
                      />
                      {prop.featured ? "Featured" : "Standard"}
                    </button>
                  </td>

                  <td>
                    <button
                      type="button"
                      className={`admin-toggle-btn ${prop.isAvailable ? "is-avail" : ""}`}
                      onClick={() =>
                        handleQuickPatch(prop, { isAvailable: !prop.isAvailable })
                      }
                    >
                      {prop.isAvailable ? (
                        <>
                          <CheckCircle2 size={13} />
                          Visible
                        </>
                      ) : (
                        <>
                          <EyeOff size={13} />
                          Hidden
                        </>
                      )}
                    </button>
                  </td>

                  <td>
                    <div className="admin-action-btns">
                      <Link
                        to={`/properties/${prop.id}`}
                        className="admin-icon-btn"
                        title="View Public Page"
                        target="_blank"
                      >
                        <Eye size={15} />
                      </Link>
                      <Link
                        to={`/admin/properties/edit/${prop.id}`}
                        className="admin-icon-btn"
                        title="Edit Property"
                      >
                        <Pencil size={15} />
                      </Link>
                      <button
                        type="button"
                        className="admin-icon-btn danger"
                        title="Delete Property"
                        onClick={() => setDeleteTarget(prop)}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* DELETE CONFIRMATION MODAL */}
      {deleteTarget && (
        <div
          className="admin-modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            className="admin-confirm-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <h3>Delete Property?</h3>
            <p>
              Are you sure you want to permanently delete{" "}
              <strong>{deleteTarget.name}</strong> from the database? This action
              cannot be undone.
            </p>
            <div className="admin-confirm-actions">
              <button
                type="button"
                className="admin-secondary-btn"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
              >
                Cancel
              </button>
              <button
                type="button"
                className="admin-danger-btn"
                onClick={handleConfirmDelete}
                disabled={deleting}
              >
                {deleting ? "Deleting..." : "Yes, Delete Property"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminProperties;
