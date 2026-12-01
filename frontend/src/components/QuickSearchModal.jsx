import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Search, X, MapPin, ArrowRight } from "lucide-react";
import { propertiesData } from "../data/propertiesData";
import { resolveImageUrl } from "../api/client";
import "./QuickSearchModal.css";

function QuickSearchModal({ isOpen, onClose, properties, onSelectProject }) {
  const [query, setQuery] = useState("");
  const navigate = useNavigate();

  const sourceList = properties && properties.length > 0 ? properties : propertiesData;

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const q = query.trim().toLowerCase();
  const matches = sourceList.filter((item) => {
    if (!q) return true;
    return (
      (item.name || "").toLowerCase().includes(q) ||
      (item.developer || "").toLowerCase().includes(q) ||
      (item.location || "").toLowerCase().includes(q) ||
      (item.locality || "").toLowerCase().includes(q) ||
      (item.city || "").toLowerCase().includes(q) ||
      (item.category || "").toLowerCase().includes(q) ||
      (item.rera || "").toLowerCase().includes(q)
    );
  });

  const handleSelect = (project) => {
    onClose();
    if (onSelectProject) {
      onSelectProject(project);
    } else {
      navigate(`/properties/${project.id}`);
    }
  };

  return (
    <div
      className="quick-search-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Search Projects"
      onClick={onClose}
    >
      <div
        className="quick-search-box"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="quick-search-input-row">
          <Search size={19} />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by project (Eldeco, Godrej, Oryza, M3M), city, locality, or RERA..."
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
          >
            <X size={18} />
          </button>
        </div>

        <div className="quick-search-results">
          {matches.length === 0 ? (
            <p className="quick-search-empty">
              No matching projects found for "{query}".
            </p>
          ) : (
            matches.map((project) => (
              <button
                type="button"
                className="quick-search-item"
                key={project.id}
                onClick={() => handleSelect(project)}
              >
                <img src={resolveImageUrl(project.image)} alt={project.name} />
                <div className="quick-search-meta">
                  <strong>{project.name}</strong>
                  <span>
                    <MapPin size={12} />
                    {project.location}
                  </span>
                </div>
                <div className="quick-search-price">
                  <span>{project.price}</span>
                  <ArrowRight size={15} />
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export default QuickSearchModal;
