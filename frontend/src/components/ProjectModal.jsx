import { useEffect } from "react";
import {
  X,
  MapPin,
  ShieldCheck,
  CheckCircle,
  Phone,
  MessageCircle,
  ArrowRight,
  Compass,
} from "lucide-react";
import { BRAND_INFO } from "../data/propertiesData";
import { resolveImageUrl } from "../api/client";
import "./ProjectModal.css";

function ProjectModal({ project, onClose, onEnquire }) {
  useEffect(() => {
    if (!project) return;
    const handleKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKey);
    };
  }, [project, onClose]);

  if (!project) return null;

  const whatsappMessage = encodeURIComponent(
    `Hello Trinetra Realty team, I would like the latest price list, floor/plot availability, and site visit details for ${project.name} (${project.location}).`
  );

  return (
    <div
      className="project-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-modal-title"
      onClick={onClose}
    >
      <div
        className="project-modal-card"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className="project-modal-close"
          onClick={onClose}
          aria-label="Close project details"
        >
          <X size={20} />
        </button>

        {/* HERO IMAGE HEADER */}
        <div className="project-modal-hero">
          <img src={resolveImageUrl(project.image)} alt={project.name} />
          <div className="project-modal-hero-overlay">
            <span className="modal-badge">{project.status}</span>
            <p className="modal-developer">
              DEVELOPED BY {project.developer.toUpperCase()}
            </p>
            <h2 id="project-modal-title">{project.name}</h2>
            <div className="modal-location-row">
              <MapPin size={15} />
              <span>{project.location}</span>
            </div>
          </div>
          <div className="modal-price-pill">
            <span>Indicative Pricing</span>
            <strong>{project.price}</strong>
          </div>
        </div>

        {/* BODY */}
        <div className="project-modal-body">
          {/* SPECS GRID */}
          <div className="modal-specs-grid">
            {project.specs.map((spec) => (
              <div className="modal-spec-item" key={spec.label}>
                <span>{spec.label}</span>
                <strong>{spec.value}</strong>
              </div>
            ))}
          </div>

          {/* OVERVIEW */}
          <div className="modal-section">
            <h3>Project Overview</h3>
            <p>{project.fullDescription}</p>
            {project.priceNote && (
              <p className="modal-price-note">* {project.priceNote}</p>
            )}
          </div>

          {/* TWO COLUMN HIGHLIGHTS & LOCATION ADVANTAGE */}
          <div className="modal-two-col">
            <div className="modal-section">
              <h3>
                <Compass size={17} />
                Location Advantages
              </h3>
              <ul className="modal-location-list">
                {project.locationAdvantages.map((item) => (
                  <li key={item}>
                    <MapPin size={14} />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="modal-section">
              <h3>
                <CheckCircle size={17} />
                Lifestyle & Amenities
              </h3>
              <div className="modal-amenities-grid">
                {project.highlights.map((amenity) => (
                  <span className="modal-amenity-chip" key={amenity}>
                    <CheckCircle size={13} />
                    {amenity}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* RERA & FOOTER CTA */}
          <div className="modal-rera-bar">
            <ShieldCheck size={18} />
            <span>
              <strong>RERA Registration:</strong> {project.rera}
            </span>
          </div>

          <div className="modal-cta-bar">
            <div className="modal-advisor-actions">
              {BRAND_INFO.team.map((advisor) => (
                <a
                  key={advisor.name}
                  href={`https://wa.me/${advisor.whatsappNumber}?text=${whatsappMessage}`}
                  target="_blank"
                  rel="noreferrer"
                  className="modal-wa-btn"
                >
                  <MessageCircle size={16} />
                  WhatsApp {advisor.name.split(" ")[0]}
                </a>
              ))}
              <a
                href={BRAND_INFO.team[0].phoneHref}
                className="modal-call-btn"
              >
                <Phone size={15} />
                {BRAND_INFO.team[0].phoneDisplay}
              </a>
            </div>

            <button
              type="button"
              className="modal-enquire-btn"
              onClick={() => {
                onClose();
                onEnquire(project.name);
              }}
            >
              Schedule Site Visit
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ProjectModal;
