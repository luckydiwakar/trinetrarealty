import { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  MapPin,
  ShieldCheck,
  CheckCircle,
  Phone,
  MessageCircle,
  Compass,
  ChevronLeft,
  ChevronRight,
  Building2,
  Maximize2,
  BedDouble,
  Bath,
  Sofa,
  Share2,
  Heart,
} from "lucide-react";
import Navbar from "../components/Navbar";
import PropertyCarousel from "../components/PropertyCarousel";
import { Footer, FloatingWhatsApp } from "../components/HomeSections";
import { BRAND_INFO, propertiesData } from "../data/propertiesData";
import { api, resolveImageUrl } from "../api/client";
import { useToast } from "../context/ToastContext";
import "./PropertyDetails.css";

function PropertyDetailsView({ id }) {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [property, setProperty] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [favorites, setFavorites] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("trinetra_favorites") || "[]");
    } catch {
      return [];
    }
  });

  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    email: "",
    message: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    let active = true;
    api
      .get(`/api/properties/${encodeURIComponent(id)}`)
      .then((res) => {
        if (active) {
          setProperty(res.data.property);
          setRelated(res.data.related || []);
        }
      })
      .catch(() => {
        const fallback = propertiesData.find((p) => p.id === id);
        if (active) {
          setProperty(fallback || null);
          setRelated(propertiesData.filter((p) => p.id !== id));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const toggleFavorite = (propId) => {
    setFavorites((prev) => {
      const next = prev.includes(propId)
        ? prev.filter((item) => item !== propId)
        : [...prev, propId];
      localStorage.setItem("trinetra_favorites", JSON.stringify(next));
      return next;
    });
  };

  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: property?.name,
          text: `${property?.name} — ${property?.location}`,
          url: window.location.href,
        });
      } else {
        await navigator.clipboard.writeText(window.location.href);
        showToast("Property link copied to clipboard!", "success");
      }
    } catch {
      // User cancelled share
    }
  };

  const handleEnquirySubmit = async (e) => {
    e.preventDefault();
    if (!property) return;
    setSubmitting(true);
    try {
      await api.post("/api/enquiries", {
        ...formData,
        propertyId: property.id,
        propertyName: property.name,
        source: "Property Details Page",
      });
      setSubmitted(true);
      showToast("Enquiry submitted! Our advisory team will contact you shortly.", "success");
    } catch (err) {
      showToast(err.response?.data?.error || "Could not submit enquiry.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <>
        <Navbar />
        <main className="property-details-page">
          <div className="pd-container">
            <div className="pd-skeleton-hero skeleton-shimmer" />
            <div className="pd-skeleton-grid">
              <div className="pd-skeleton-block skeleton-shimmer" />
              <div className="pd-skeleton-block skeleton-shimmer" />
            </div>
          </div>
        </main>
      </>
    );
  }

  if (!property) {
    return (
      <>
        <Navbar />
        <main className="property-details-page">
          <div className="pd-container pd-not-found">
            <Building2 size={44} />
            <h1>Property Not Found</h1>
            <p>This property listing may have been removed or moved.</p>
            <Link to="/" className="gold-btn">
              <ArrowLeft size={16} />
              Back to All Properties
            </Link>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  const gallery =
    property.images && property.images.length > 0
      ? property.images
      : property.image
        ? [property.image]
        : [];
  const currentImg = gallery[activeImageIdx] || gallery[0] || "";
  const isFav = favorites.includes(property.id);

  const whatsappMessage = encodeURIComponent(
    `Hello Trinetra Realty team, I would like the latest price list, floor/plot availability, and site visit details for ${property.name} (${property.location}).`
  );

  return (
    <>
      <Navbar />
      <main className="property-details-page">
        <div className="pd-container">
          {/* BREADCRUMB */}
          <div className="pd-breadcrumb">
            <Link to="/">Home</Link>
            <span>/</span>
            <Link to="/#properties">Properties</Link>
            <span>/</span>
            <strong>{property.name}</strong>
          </div>

          {/* HEADER BAR */}
          <div className="pd-header-card">
            <div className="pd-header-left">
              <div className="pd-badges-row">
                <span className="pd-badge-listing">{property.listingType || "Buy"}</span>
                <span className="pd-badge-status">{property.status}</span>
                {property.availabilityStatus && (
                  <span className={`pd-badge-avail status-${property.availabilityStatus.toLowerCase()}`}>
                    {property.availabilityStatus}
                  </span>
                )}
              </div>
              <p className="pd-developer">
                DEVELOPED BY {(property.developer || "TRINETRA REALTY").toUpperCase()}
              </p>
              <h1>{property.name}</h1>
              <p className="pd-subtitle">{property.subtitle}</p>
              <div className="pd-location-row">
                <MapPin size={16} />
                <span>{property.fullAddress || property.location}</span>
              </div>
            </div>

            <div className="pd-header-right">
              <div className="pd-price-box">
                <span>Indicative Pricing</span>
                <strong>{property.price}</strong>
                {property.priceNote && <small>* {property.priceNote}</small>}
              </div>
              <div className="pd-header-actions">
                <button
                  type="button"
                  className={`pd-icon-btn ${isFav ? "active" : ""}`}
                  onClick={() => toggleFavorite(property.id)}
                  aria-label="Save property"
                >
                  <Heart size={18} fill={isFav ? "currentColor" : "none"} />
                  <span>{isFav ? "Saved" : "Save"}</span>
                </button>
                <button
                  type="button"
                  className="pd-icon-btn"
                  onClick={handleShare}
                  aria-label="Share property"
                >
                  <Share2 size={18} />
                  <span>Share</span>
                </button>
              </div>
            </div>
          </div>

          {/* MAIN CONTENT GRID */}
          <div className="pd-main-grid">
            {/* LEFT COLUMN: GALLERY + SPECS + OVERVIEW + AMENITIES */}
            <div className="pd-left-col">
              {/* GALLERY */}
              <div className="pd-gallery-card">
                <div className="pd-main-image">
                  <img src={resolveImageUrl(currentImg)} alt={property.name} />
                  {gallery.length > 1 && (
                    <>
                      <button
                        type="button"
                        className="pd-gallery-nav prev"
                        onClick={() =>
                          setActiveImageIdx(
                            (prev) => (prev - 1 + gallery.length) % gallery.length
                          )
                        }
                        aria-label="Previous image"
                      >
                        <ChevronLeft size={20} />
                      </button>
                      <button
                        type="button"
                        className="pd-gallery-nav next"
                        onClick={() =>
                          setActiveImageIdx((prev) => (prev + 1) % gallery.length)
                        }
                        aria-label="Next image"
                      >
                        <ChevronRight size={20} />
                      </button>
                      <span className="pd-gallery-counter">
                        {activeImageIdx + 1} / {gallery.length}
                      </span>
                    </>
                  )}
                </div>

                {gallery.length > 1 && (
                  <div className="pd-thumbnails">
                    {gallery.map((imgUrl, idx) => (
                      <button
                        type="button"
                        key={`${imgUrl}-${idx}`}
                        className={`pd-thumb-btn ${idx === activeImageIdx ? "active" : ""}`}
                        onClick={() => setActiveImageIdx(idx)}
                      >
                        <img
                          src={resolveImageUrl(imgUrl)}
                          alt={`${property.name} view ${idx + 1}`}
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* QUICK KEY METRICS */}
              <div className="pd-highlights-strip">
                <div className="pd-metric-box">
                  <Maximize2 size={18} />
                  <div>
                    <span>Area / Sq. Ft.</span>
                    <strong>{property.area || property.projectArea || "On Request"}</strong>
                  </div>
                </div>
                <div className="pd-metric-box">
                  <BedDouble size={18} />
                  <div>
                    <span>Bedrooms / Config</span>
                    <strong>{property.bedrooms || property.totalUnitsValue || property.category}</strong>
                  </div>
                </div>
                <div className="pd-metric-box">
                  <Bath size={18} />
                  <div>
                    <span>Bathrooms</span>
                    <strong>{property.bathrooms || "As per plan"}</strong>
                  </div>
                </div>
                <div className="pd-metric-box">
                  <Sofa size={18} />
                  <div>
                    <span>Furnishing</span>
                    <strong>{property.furnishingStatus || property.category}</strong>
                  </div>
                </div>
              </div>

              {/* PROPERTY SPECIFICATIONS */}
              {property.specs && property.specs.length > 0 && (
                <section className="pd-section-card">
                  <h2>Property Specifications</h2>
                  <div className="pd-specs-grid">
                    {property.specs.map((spec) => (
                      <div className="pd-spec-item" key={spec.label}>
                        <span>{spec.label}</span>
                        <strong>{spec.value}</strong>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* OVERVIEW */}
              <section className="pd-section-card">
                <h2>Project Overview</h2>
                <p className="pd-overview-text">{property.fullDescription || property.shortDescription}</p>
                {property.rera && (
                  <div className="pd-rera-bar">
                    <ShieldCheck size={18} />
                    <span>
                      <strong>RERA Registration:</strong> {property.rera}
                    </span>
                  </div>
                )}
              </section>

              {/* AMENITIES */}
              {property.highlights && property.highlights.length > 0 && (
                <section className="pd-section-card">
                  <h2>Lifestyle & Amenities</h2>
                  <div className="pd-amenities-grid">
                    {property.highlights.map((amenity) => (
                      <span className="pd-amenity-chip" key={amenity}>
                        <CheckCircle size={14} />
                        {amenity}
                      </span>
                    ))}
                  </div>
                </section>
              )}

              {/* NEARBY LOCATIONS */}
              {property.locationAdvantages && property.locationAdvantages.length > 0 && (
                <section className="pd-section-card">
                  <h2>
                    <Compass size={20} />
                    Location Advantages & Nearby Landmarks
                  </h2>
                  <ul className="pd-location-list">
                    {property.locationAdvantages.map((item) => (
                      <li key={item}>
                        <MapPin size={15} />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>

            {/* RIGHT COLUMN: STICKY ENQUIRY FORM */}
            <aside className="pd-right-col">
              <div className="pd-enquiry-card">
                <span className="pd-enquiry-eyebrow">DIRECT DEVELOPER ADVISORY</span>
                <h3>Enquire About {property.name}</h3>
                <p>
                  Get verified floor plans, latest unit availability, payment
                  schedules, and a private chauffeured site visit.
                </p>

                {submitted ? (
                  <div className="pd-enquiry-success">
                    <CheckCircle size={36} />
                    <h4>Enquiry Received!</h4>
                    <p>
                      Thank you, <strong>{formData.name}</strong>. Rahul Khatri
                      & Rohit Joon have received your request for{" "}
                      <strong>{property.name}</strong>.
                    </p>
                    <button
                      type="button"
                      className="pd-reset-btn"
                      onClick={() => {
                        setSubmitted(false);
                        setFormData({ name: "", phone: "", email: "", message: "" });
                      }}
                    >
                      Send another enquiry
                    </button>
                  </div>
                ) : (
                  <form className="pd-enquiry-form" onSubmit={handleEnquirySubmit}>
                    <div className="form-group">
                      <label htmlFor="pd-name">FULL NAME *</label>
                      <input
                        id="pd-name"
                        type="text"
                        required
                        value={formData.name}
                        onChange={(e) =>
                          setFormData({ ...formData, name: e.target.value })
                        }
                        placeholder="Enter your name"
                      />
                    </div>

                    <div className="form-group">
                      <label htmlFor="pd-phone">PHONE / WHATSAPP *</label>
                      <input
                        id="pd-phone"
                        type="tel"
                        required
                        value={formData.phone}
                        onChange={(e) =>
                          setFormData({ ...formData, phone: e.target.value })
                        }
                        placeholder="+91 98XXX XXXXX"
                      />
                    </div>

                    <div className="form-group">
                      <label htmlFor="pd-email">EMAIL ADDRESS</label>
                      <input
                        id="pd-email"
                        type="email"
                        value={formData.email}
                        onChange={(e) =>
                          setFormData({ ...formData, email: e.target.value })
                        }
                        placeholder="you@example.com"
                      />
                    </div>

                    <div className="form-group">
                      <label htmlFor="pd-message">MESSAGE</label>
                      <textarea
                        id="pd-message"
                        rows={3}
                        value={formData.message}
                        onChange={(e) =>
                          setFormData({ ...formData, message: e.target.value })
                        }
                        placeholder={`Interested in ${property.name}. Please share price list & visit slots.`}
                      />
                    </div>

                    <button
                      type="submit"
                      className="pd-submit-btn"
                      disabled={submitting}
                    >
                      {submitting ? "Submitting..." : "Request Price List & Site Visit"}
                      <ArrowRight size={16} />
                    </button>
                  </form>
                )}

                <div className="pd-advisor-divider">
                  <span>OR CONNECT INSTANTLY</span>
                </div>

                <div className="pd-advisor-btns">
                  {BRAND_INFO.team.map((advisor) => (
                    <a
                      key={advisor.name}
                      href={`https://wa.me/${advisor.whatsappNumber}?text=${whatsappMessage}`}
                      target="_blank"
                      rel="noreferrer"
                      className="pd-wa-btn"
                    >
                      <MessageCircle size={15} />
                      WhatsApp {advisor.name}
                    </a>
                  ))}
                  <a href={BRAND_INFO.team[0].phoneHref} className="pd-call-btn">
                    <Phone size={15} />
                    Call {BRAND_INFO.team[0].phoneDisplay}
                  </a>
                </div>
              </div>
            </aside>
          </div>

          {/* RELATED PROPERTIES */}
          {related.length > 0 && (
            <section className="pd-related-section">
              <div className="pd-related-header">
                <div>
                  <span className="section-eyebrow">
                    <span></span>
                    SIMILAR OPPORTUNITIES
                  </span>
                  <h2>Related Signature Properties</h2>
                </div>
                <button
                  type="button"
                  className="outline-btn"
                  onClick={() => navigate("/#properties")}
                >
                  View All Projects
                  <ArrowRight size={16} />
                </button>
              </div>

              <PropertyCarousel
                properties={related}
                favorites={favorites}
                onToggleFavorite={toggleFavorite}
                onEnquireProject={(name) => {
                  navigate("/#contact", { state: { preselectedProject: name } });
                }}
              />
            </section>
          )}
        </div>
      </main>
      <Footer />
      <FloatingWhatsApp />
    </>
  );
}

export default function PropertyDetails() {
  const { id } = useParams();
  return <PropertyDetailsView key={id} id={id} />;
}
