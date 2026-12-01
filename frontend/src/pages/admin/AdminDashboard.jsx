import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Building2,
  CheckCircle2,
  BadgeDollarSign,
  KeyRound,
  MessageSquareText,
  PlusCircle,
  ArrowRight,
  Phone,
} from "lucide-react";
import { api, resolveImageUrl } from "../../api/client";
import { useToast } from "../../context/ToastContext";
import "./Admin.css";

function AdminDashboard() {
  const { showToast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const loadDashboard = async () => {
      setLoading(true);
      try {
        const res = await api.get("/api/admin/dashboard");
        if (active) setData(res.data);
      } catch (err) {
        if (active) {
          showToast(
            err.response?.data?.error || "Failed to load dashboard statistics.",
            "error"
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    loadDashboard();
    return () => {
      active = false;
    };
  }, [showToast]);

  const stats = data?.stats || {
    totalProperties: 0,
    activeProperties: 0,
    soldProperties: 0,
    rentedProperties: 0,
    totalEnquiries: 0,
    newEnquiries: 0,
  };

  return (
    <div>
      <div className="admin-page-head">
        <div>
          <h1>Dashboard Overview</h1>
          <p>Live real estate inventory and customer enquiry metrics from your database.</p>
        </div>
        <Link to="/admin/properties/add" className="admin-primary-btn">
          <PlusCircle size={17} />
          Add New Property
        </Link>
      </div>

      {/* STATS GRID */}
      <div className="admin-stats-grid">
        <div className="admin-stat-card">
          <div>
            <span>Total Properties</span>
            <strong>{loading ? "–" : stats.totalProperties}</strong>
            <small>{stats.featuredProperties || 0} featured</small>
          </div>
          <div className="admin-stat-icon gold">
            <Building2 size={22} />
          </div>
        </div>

        <div className="admin-stat-card">
          <div>
            <span>Active Properties</span>
            <strong>{loading ? "–" : stats.activeProperties}</strong>
            <small>Live on website</small>
          </div>
          <div className="admin-stat-icon green">
            <CheckCircle2 size={22} />
          </div>
        </div>

        <div className="admin-stat-card">
          <div>
            <span>Sold Properties</span>
            <strong>{loading ? "–" : stats.soldProperties}</strong>
          </div>
          <div className="admin-stat-icon red">
            <BadgeDollarSign size={22} />
          </div>
        </div>

        <div className="admin-stat-card">
          <div>
            <span>Rented Properties</span>
            <strong>{loading ? "–" : stats.rentedProperties}</strong>
          </div>
          <div className="admin-stat-icon blue">
            <KeyRound size={22} />
          </div>
        </div>

        <div className="admin-stat-card">
          <div>
            <span>Total Enquiries</span>
            <strong>{loading ? "–" : stats.totalEnquiries}</strong>
            <small>{stats.newEnquiries || 0} new enquiries</small>
          </div>
          <div className="admin-stat-icon purple">
            <MessageSquareText size={22} />
          </div>
        </div>
      </div>

      {/* RECENT LISTS */}
      <div className="admin-two-col">
        <div className="admin-card">
          <div className="admin-card-header">
            <h2>Recent Properties</h2>
            <Link to="/admin/properties">
              Manage All <ArrowRight size={13} style={{ verticalAlign: "middle" }} />
            </Link>
          </div>

          {loading ? (
            <p>Loading recent properties...</p>
          ) : (data?.recentProperties || []).length === 0 ? (
            <div className="admin-empty">No properties added yet.</div>
          ) : (
            <div className="admin-recent-list">
              {data.recentProperties.map((prop) => (
                <div className="admin-recent-item" key={prop.id}>
                  <img src={resolveImageUrl(prop.image)} alt={prop.name} />
                  <div className="admin-recent-meta">
                    <strong>{prop.name}</strong>
                    <span>
                      {prop.city} · {prop.price}
                    </span>
                  </div>
                  <span
                    className={`status-pill ${(prop.availabilityStatus || "Active").toLowerCase()}`}
                  >
                    {prop.availabilityStatus}
                  </span>
                  <Link
                    to={`/admin/properties/edit/${prop.id}`}
                    className="admin-secondary-btn"
                    style={{ padding: "6px 10px", fontSize: "12px" }}
                  >
                    Edit
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="admin-card">
          <div className="admin-card-header">
            <h2>Recent Enquiries</h2>
            <Link to="/admin/enquiries">
              View All <ArrowRight size={13} style={{ verticalAlign: "middle" }} />
            </Link>
          </div>

          {loading ? (
            <p>Loading recent enquiries...</p>
          ) : (data?.recentEnquiries || []).length === 0 ? (
            <div className="admin-empty">
              No customer enquiries yet. Enquiries submitted on the site appear here.
            </div>
          ) : (
            <div className="admin-recent-list">
              {data.recentEnquiries.map((enq) => (
                <div className="admin-recent-item" key={enq.id}>
                  <div className="admin-recent-meta">
                    <strong>{enq.name}</strong>
                    <span>
                      {enq.property_name} ·{" "}
                      <Phone size={11} style={{ verticalAlign: "middle" }} /> {enq.phone}
                    </span>
                  </div>
                  <span
                    className={`status-pill ${(enq.status || "New")
                      .toLowerCase()
                      .replace(/\s+/g, "-")}`}
                  >
                    {enq.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default AdminDashboard;
