import { useState, useEffect } from "react";
import { Search, Trash2, Phone, Mail, Calendar } from "lucide-react";
import { api } from "../../api/client";
import { useToast } from "../../context/ToastContext";
import "./Admin.css";

function AdminEnquiries() {
  const { showToast } = useToast();
  const [enquiries, setEnquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    api
      .get("/api/enquiries")
      .then((res) => {
        if (active) setEnquiries(res.data.enquiries || []);
      })
      .catch((err) => {
        if (active) {
          showToast(err.response?.data?.error || "Failed to load enquiries.", "error");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [showToast]);

  const handleStatusChange = async (enq, nextStatus) => {
    try {
      const res = await api.patch(`/api/enquiries/${enq.id}`, {
        status: nextStatus,
      });
      setEnquiries((prev) =>
        prev.map((item) => (item.id === enq.id ? res.data.enquiry : item))
      );
      showToast(`Enquiry marked as "${nextStatus}".`, "success");
    } catch (err) {
      showToast(err.response?.data?.error || "Could not update enquiry.", "error");
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/api/enquiries/${deleteTarget.id}`);
      setEnquiries((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      showToast("Enquiry deleted.", "success");
      setDeleteTarget(null);
    } catch (err) {
      showToast(err.response?.data?.error || "Failed to delete enquiry.", "error");
    } finally {
      setDeleting(false);
    }
  };

  const filtered = enquiries.filter((enq) => {
    if (statusFilter !== "All" && enq.status !== statusFilter) return false;
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      const hay =
        `${enq.name} ${enq.phone} ${enq.email} ${enq.property_name} ${enq.message}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return (
    <div>
      <div className="admin-page-head">
        <div>
          <h1>Enquiry Management</h1>
          <p>Track, update, and follow up on customer enquiries from the website.</p>
        </div>
      </div>

      <div className="admin-toolbar">
        <div className="admin-search-box">
          <Search size={16} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by customer name, phone, email, or property..."
          />
        </div>

        <div className="admin-filter-group">
          <select
            className="admin-filter-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">All Statuses</option>
            <option value="New">New</option>
            <option value="Contacted">Contacted</option>
            <option value="Site Visit Scheduled">Site Visit Scheduled</option>
            <option value="Closed">Closed</option>
          </select>
        </div>
      </div>

      <div className="admin-table-wrap">
        {loading ? (
          <div className="admin-empty">Loading enquiries...</div>
        ) : filtered.length === 0 ? (
          <div className="admin-empty">
            No enquiries found. Customer submissions from the Contact and Property
            Details forms will appear here.
          </div>
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Contact Details</th>
                <th>Related Property</th>
                <th>Message</th>
                <th>Date</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((enq) => (
                <tr key={enq.id}>
                  <td>
                    <strong>{enq.name}</strong>
                    <div style={{ fontSize: "11px", color: "#647082" }}>
                      {enq.source}
                    </div>
                  </td>

                  <td>
                    <div style={{ display: "flex", flexDirection: "column", gap: "3px" }}>
                      <a
                        href={`tel:${enq.phone}`}
                        style={{
                          color: "#132922",
                          textDecoration: "none",
                          fontWeight: 600,
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "5px",
                        }}
                      >
                        <Phone size={12} />
                        {enq.phone}
                      </a>
                      {enq.email && (
                        <a
                          href={`mailto:${enq.email}`}
                          style={{
                            color: "#647082",
                            textDecoration: "none",
                            fontSize: "12px",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "5px",
                          }}
                        >
                          <Mail size={12} />
                          {enq.email}
                        </a>
                      )}
                    </div>
                  </td>

                  <td>
                    <strong>{enq.property_name}</strong>
                  </td>

                  <td style={{ maxWidth: "260px" }}>
                    <span style={{ color: "#4b5563", fontSize: "12.5px" }}>
                      {enq.message || "—"}
                    </span>
                  </td>

                  <td style={{ whiteSpace: "nowrap" }}>
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "5px",
                        fontSize: "12px",
                        color: "#647082",
                      }}
                    >
                      <Calendar size={12} />
                      {enq.created_at
                        ? new Date(
                            enq.created_at.includes("T") || enq.created_at.endsWith("Z")
                              ? enq.created_at
                              : `${enq.created_at}Z`
                          ).toLocaleDateString("en-IN", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          })
                        : "—"}
                    </span>
                  </td>

                  <td>
                    <select
                      className="admin-inline-select"
                      value={enq.status}
                      onChange={(e) => handleStatusChange(enq, e.target.value)}
                    >
                      <option value="New">New</option>
                      <option value="Contacted">Contacted</option>
                      <option value="Site Visit Scheduled">Site Visit Scheduled</option>
                      <option value="Closed">Closed</option>
                    </select>
                  </td>

                  <td>
                    <button
                      type="button"
                      className="admin-icon-btn danger"
                      title="Delete Enquiry"
                      onClick={() => setDeleteTarget(enq)}
                    >
                      <Trash2 size={15} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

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
            <h3>Delete Enquiry?</h3>
            <p>
              Remove the enquiry from <strong>{deleteTarget.name}</strong> for{" "}
              <strong>{deleteTarget.property_name}</strong>?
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
                {deleting ? "Deleting..." : "Delete Enquiry"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminEnquiries;
