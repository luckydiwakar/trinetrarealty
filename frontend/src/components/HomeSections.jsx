import { useState, useRef, useEffect, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  MapPin,
  ShieldCheck,
  Headset,
  Handshake,
  House,
  Star,
  ChevronLeft,
  ChevronRight,
  Phone,
  Mail,
  Send,
  CheckCircle,
  MessageCircle,
  SlidersHorizontal,
  X,
  Building2,
} from "lucide-react";
import {
  BRAND_INFO,
  propertiesData,
  popularLocations,
  testimonialsData,
} from "../data/propertiesData";
import { api, resolveImageUrl } from "../api/client";
import { useToast } from "../context/ToastContext";
import PropertyCarousel from "./PropertyCarousel";
import "./HomeSections.css";

/* =====================================
   REUSABLE SECTION TITLE
===================================== */

function SectionTitle({ eyebrow, title, description, light = false }) {
  return (
    <div className={`section-title ${light ? "section-title-light" : ""}`}>
      <span className="section-eyebrow">
        <span></span>
        {eyebrow}
      </span>
      <h2>{title}</h2>
      {description && <p>{description}</p>}
    </div>
  );
}

/* =====================================
   1. FEATURED PROPERTIES (HORIZONTAL CAROUSEL)
===================================== */

function FeaturedProperties({
  properties = propertiesData,
  loading = false,
  favorites = [],
  onToggleFavorite,
  activeTab,
  onTabChange,
  searchFilter,
  onClearSearch,
  onEnquireProject,
}) {
  const filterTabs = [
    { id: "ALL", label: `All Projects (${properties.length})` },
    { id: "Sonipat", label: "Sonipat" },
    { id: "Gurugram", label: "Gurugram" },
    { id: "Panipat", label: "Panipat" },
    { id: "Plot", label: "Residential Plots" },
    { id: "Apartment", label: "Luxury Apartments" },
  ];

  const filteredProperties = properties.filter((project) => {
    if (activeTab !== "ALL") {
      if (["Sonipat", "Gurugram", "Panipat"].includes(activeTab)) {
        if ((project.city || "").toLowerCase() !== activeTab.toLowerCase()) return false;
      } else if (!(project.searchTypes || []).includes(activeTab)) {
        return false;
      }
    }

    if (searchFilter) {
      if (
        searchFilter.listingType &&
        searchFilter.listingType !== "ALL" &&
        (project.listingType || "Buy").toLowerCase() !==
        searchFilter.listingType.toLowerCase()
      ) {
        return false;
      }

      const q = (searchFilter.location || "").trim().toLowerCase();
      if (q) {
        const haystack =
          `${project.name} ${project.developer} ${project.location} ${project.locality || ""} ${project.fullAddress || ""} ${project.city} ${project.category} ${project.rera || ""}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      if (searchFilter.type) {
        const matchesType =
          (project.searchTypes || []).includes(searchFilter.type) ||
          (project.category || "").toLowerCase().includes(searchFilter.type.toLowerCase());
        if (!matchesType) return false;
      }

      if (searchFilter.budget === "under-1.2") {
        if (project.priceNumericCr > 1.25) return false;
      } else if (searchFilter.budget === "1.2-2.5") {
        if (project.priceMaxCr < 1.2 || project.priceNumericCr > 2.55) return false;
      } else if (searchFilter.budget === "above-2.5") {
        if (project.priceMaxCr < 2.5) return false;
      }
    }

    return true;
  });

  const hasHeroSearch =
    searchFilter &&
    (searchFilter.location ||
      searchFilter.type ||
      searchFilter.budget ||
      (searchFilter.listingType && searchFilter.listingType !== "ALL"));

  return (
    <section className="featured-section" id="properties">
      <div className="featured-container">
        <div className="featured-intro">
          <SectionTitle
            eyebrow="CURATED PORTFOLIO"
            title="Signature Real Estate Projects"
            description="Handpicked RERA-registered residential plots, luxury villas, and flagship high-rise towers across Sonipat, Gurugram, and Panipat."
          />

          <a href="#contact" className="outline-btn">
            Request Price List
            <ArrowRight size={16} />
          </a>
        </div>

        {/* FILTER BAR */}
        <div className="property-filter-bar">
          <div className="filter-pills" role="tablist" aria-label="Filter projects">
            {filterTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                className={`filter-pill ${activeTab === tab.id ? "active" : ""}`}
                onClick={() => onTabChange(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {hasHeroSearch && (
            <button
              type="button"
              className="clear-filter-btn"
              onClick={onClearSearch}
            >
              <SlidersHorizontal size={14} />
              <span>
                Clear Search
                {searchFilter.location ? `: "${searchFilter.location}"` : ""}
              </span>
              <X size={14} />
            </button>
          )}
        </div>

        {/* HORIZONTAL CAROUSEL OR EMPTY STATE */}
        {!loading && filteredProperties.length === 0 ? (
          <div className="property-empty-state">
            <Building2 size={36} />
            <h3>No projects matched your exact criteria</h3>
            <p>
              Try resetting your filters or contact Rahul Khatri & Rohit Joon
              for off-market inventory options.
            </p>
            <button
              type="button"
              className="gold-btn"
              onClick={() => {
                onTabChange("ALL");
                onClearSearch();
              }}
            >
              View All {properties.length} Signature Projects
            </button>
          </div>
        ) : (
          <PropertyCarousel
            properties={filteredProperties}
            loading={loading}
            favorites={favorites}
            onToggleFavorite={onToggleFavorite}
            onEnquireProject={onEnquireProject}
          />
        )}

        <p className="property-disclaimer">
          *All prices, areas, and specifications are indicative as per latest
          public project briefs and are subject to unit availability, PLC,
          taxes, and developer revisions. Contact Trinetra Realty for the latest
          inventory & official price list.
        </p>
      </div>
    </section>
  );
}

/* =====================================
   2. POPULAR LOCATIONS
===================================== */

function PopularLocations({ onSelectLocation }) {
  const trackRef = useRef(null);

  const scrollLocations = (dir) => {
    const el = trackRef.current;
    if (!el) return;
    const card = el.querySelector(".location-card");
    const step = card ? card.getBoundingClientRect().width + 16 : 300;
    el.scrollBy({ left: dir * step, behavior: "smooth" });
  };

  return (
    <section className="locations-section" id="locations">
      <div className="locations-container">
        <div className="locations-intro">
          <SectionTitle
            eyebrow="HIGH-GROWTH CORRIDORS"
            title="Prime Real Estate Destinations"
            description="Strategic locations across Sonipat, Dwarka Expressway Gurugram, and the NH-44 Panipat corridor."
          />

          <div className="locations-intro-actions">
            <div className="mobile-carousel-arrows">
              <button
                type="button"
                onClick={() => scrollLocations(-1)}
                aria-label="Previous location"
              >
                <ChevronLeft size={18} />
              </button>
              <button
                type="button"
                onClick={() => scrollLocations(1)}
                aria-label="Next location"
              >
                <ChevronRight size={18} />
              </button>
            </div>

            <a href="#properties" className="gold-btn">
              Explore All Projects
              <ArrowRight size={16} />
            </a>
          </div>
        </div>

        <div className="locations-grid" ref={trackRef}>
          {popularLocations.map((location) => (
            <button
              type="button"
              className="location-card"
              key={location.name}
              onClick={() => onSelectLocation(location.filterKey)}
            >
              <img src={location.image} alt={location.name} loading="lazy" />

              <div className="location-overlay">
                <span className="location-count-tag">{location.count}</span>
                <h3>{location.name}</h3>
                <span className="location-sub">
                  <MapPin size={14} />
                  {location.subtitle}
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

/* =====================================
   3. WHY CHOOSE TRINETRA REALTY
===================================== */

const features = [
  {
    icon: ShieldCheck,
    title: "RERA-Verified Advisory",
    description:
      "Every recommended project is backed by transparent RERA details, clear documentation, and verified developer track records.",
  },
  {
    icon: House,
    title: "Curated Tier-1 Developers",
    description:
      "Direct access to flagship developments by Eldeco Group, Godrej Properties, Origen Realty, and M3M India.",
  },
  {
    icon: Headset,
    title: "Dedicated Founder Desk",
    description:
      "Personalised guidance directly from Rahul Khatri and Rohit Joon—from shortlisting to site visits and allotment.",
  },
  {
    icon: Handshake,
    title: "End-to-End Transparency",
    description:
      "Honest price comparisons, location-advantage insights, and zero hidden charges at every step of your investment.",
  },
];

function WhyChooseUs({ totalProjects = 5 }) {
  const trackRef = useRef(null);

  const scrollFeatures = (dir) => {
    const el = trackRef.current;
    if (!el) return;
    const card = el.querySelector(".feature-card");
    const step = card ? card.getBoundingClientRect().width + 14 : 300;
    el.scrollBy({ left: dir * step, behavior: "smooth" });
  };

  return (
    <section className="why-section" id="about">
      <div className="why-container">
        <div className="why-intro">
          <SectionTitle
            eyebrow="ABOUT TRINETRA REALTY"
            title="Your Future, Our Focus."
            description="We combine deep micro-market knowledge across Sonipat, Gurugram, and Panipat with transparent developer partnerships so you invest with confidence."
            light
          />

          <div className="why-intro-actions">
            <div className="mobile-carousel-arrows mobile-carousel-arrows-dark">
              <button
                type="button"
                onClick={() => scrollFeatures(-1)}
                aria-label="Previous highlight"
              >
                <ChevronLeft size={18} />
              </button>
              <button
                type="button"
                onClick={() => scrollFeatures(1)}
                aria-label="Next highlight"
              >
                <ChevronRight size={18} />
              </button>
            </div>

            <a href="#contact" className="gold-btn">
              Speak With Our Team
              <ArrowRight size={16} />
            </a>
          </div>
        </div>

        <div className="why-layout">
          <div className="features-grid" ref={trackRef}>
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <div className="feature-card" key={feature.title}>
                  <div className="feature-icon">
                    <Icon size={25} />
                  </div>
                  <h3>{feature.title}</h3>
                  <p>{feature.description}</p>
                </div>
              );
            })}
          </div>

          <div className="why-showcase">
            <div className="why-image">
              <img
                src="https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1000&q=85"
                alt="Luxury residential interior"
                loading="lazy"
              />
            </div>

            <div className="why-stats-bar">
              <div>
                <strong>{totalProjects}+</strong>
                <span>Flagship Projects</span>
              </div>
              <div>
                <strong>3</strong>
                <span>Prime NCR Cities</span>
              </div>
              <div>
                <strong>100%</strong>
                <span>RERA Clarity</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* =====================================
   4. TESTIMONIALS (HORIZONTAL CAROUSEL)
===================================== */

function Testimonials({ testimonials = testimonialsData }) {
  const trackRef = useRef(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(true);

  const items = testimonials && testimonials.length > 0 ? testimonials : testimonialsData;

  const updateButtons = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 8);
    setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 8);
  }, []);

  useEffect(() => {
    updateButtons();
    const el = trackRef.current;
    if (!el) return;
    el.addEventListener("scroll", updateButtons, { passive: true });
    window.addEventListener("resize", updateButtons);
    return () => {
      el.removeEventListener("scroll", updateButtons);
      window.removeEventListener("resize", updateButtons);
    };
  }, [items, updateButtons]);

  const scrollTestimonials = (dir) => {
    const el = trackRef.current;
    if (!el) return;
    const card = el.querySelector(".testimonial-card");
    const step = card ? card.getBoundingClientRect().width + 20 : 340;
    el.scrollBy({ left: dir * step, behavior: "smooth" });
  };

  return (
    <section className="testimonial-section" id="testimonials">
      <div className="testimonial-container">
        <div className="testimonial-intro">
          <SectionTitle
            eyebrow="CLIENT EXPERIENCES"
            title="Trusted by Buyers & Investors"
            description="How Trinetra Realty helps families and investors secure the right plots and luxury residences."
          />

          <div className="testimonial-arrows">
            <button
              type="button"
              onClick={() => scrollTestimonials(-1)}
              disabled={!canPrev}
              aria-label="Previous review"
            >
              <ChevronLeft size={18} />
            </button>

            <button
              type="button"
              onClick={() => scrollTestimonials(1)}
              disabled={!canNext}
              aria-label="Next review"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>

        <div className="testimonial-carousel-track" ref={trackRef}>
          {items.map((item) => {
            const starsCount = Math.min(5, Math.max(1, Number(item.rating || 5)));
            return (
              <div className="testimonial-card" key={item.id || item.name}>
                <div className="testimonial-header">
                  {item.photo ? (
                    <img
                      src={resolveImageUrl(item.photo)}
                      alt={item.name}
                      className="testimonial-photo"
                    />
                  ) : (
                    <div className="testimonial-avatar">{item.initials}</div>
                  )}
                  <div>
                    <h4>{item.name}</h4>
                    <span>{item.role}</span>
                  </div>
                </div>

                <div className="testimonial-stars" aria-label={`${starsCount} out of 5 stars`}>
                  {Array.from({ length: starsCount }).map((_, idx) => (
                    <Star key={idx} size={14} fill="currentColor" />
                  ))}
                </div>

                <p>"{item.review}"</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* =====================================
   5. CONTACT OUR TEAM & SITE VISIT FORM
===================================== */

function ContactSection({
  properties = propertiesData,
  preselectedProject,
  onProjectChange,
}) {
  const { showToast } = useToast();
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    email: "",
    message: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const selectedProjectName = preselectedProject || properties[0]?.name || "Eldeco Amaya";
  const matchedProperty = properties.find((p) => p.name === selectedProjectName);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post("/api/enquiries", {
        name: formData.name,
        phone: formData.phone,
        email: formData.email,
        propertyId: matchedProperty?.id || "",
        propertyName: selectedProjectName,
        message: formData.message,
        source: "Homepage Contact Form",
      });
      setSubmitted(true);
      showToast("Enquiry saved! Our advisory team will reach out shortly.", "success");
    } catch (err) {
      showToast(err.response?.data?.error || "Could not submit enquiry.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const buildWhatsAppLink = (whatsappNumber) => {
    const text = encodeURIComponent(
      `Hello Trinetra Realty! My name is ${formData.name || "a prospective buyer"} (${formData.phone || "N/A"}). I am interested in ${selectedProjectName}. ${formData.message || "Please share the latest brochure, price list, and site visit slots."}`
    );
    return `https://wa.me/${whatsappNumber}?text=${text}`;
  };

  const mailtoHref = `mailto:${BRAND_INFO.email}?subject=${encodeURIComponent(
    `Property Enquiry: ${selectedProjectName}`
  )}&body=${encodeURIComponent(
    `Name: ${formData.name}\nPhone: ${formData.phone}\nEmail: ${formData.email}\nProject: ${selectedProjectName}\nMessage: ${formData.message}`
  )}`;

  return (
    <section className="contact-section" id="contact">
      <div className="contact-container">
        <div className="contact-left">
          <SectionTitle
            eyebrow="CONTACT OUR TEAM"
            title="Connect With Trinetra Realty"
            description="Reach out directly to our advisory team for floor plans, latest inventory, payment plans, and chauffeured site visits."
          />

          <div className="team-cards">
            {BRAND_INFO.team.map((member) => (
              <div className="team-card" key={member.name}>
                <div className="team-card-top">
                  <div className="team-avatar">
                    {member.name
                      .split(" ")
                      .map((n) => n[0])
                      .join("")}
                  </div>
                  <div>
                    <h3>{member.name}</h3>
                    <span>{member.role}</span>
                  </div>
                </div>

                <div className="team-phone-text">
                  <Phone size={15} />
                  <strong>{member.phoneDisplay}</strong>
                </div>

                <div className="team-card-actions">
                  <a href={member.phoneHref} className="team-call-btn">
                    <Phone size={14} />
                    Call Now
                  </a>
                  <a
                    href={`https://wa.me/${member.whatsappNumber}?text=${encodeURIComponent(
                      `Hello ${member.name}, I would like information about Trinetra Realty projects.`
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="team-wa-btn"
                  >
                    <MessageCircle size={14} />
                    WhatsApp
                  </a>
                </div>
              </div>
            ))}
          </div>

          <a href={`mailto:${BRAND_INFO.email}`} className="contact-email-card">
            <div className="email-icon-box">
              <Mail size={20} />
            </div>
            <div>
              <span>OFFICIAL EMAIL</span>
              <strong>{BRAND_INFO.email}</strong>
            </div>
            <ArrowRight size={18} />
          </a>
        </div>

        {/* ENQUIRY FORM */}
        <div className="contact-form-card">
          <div className="form-card-head">
            <span>PRIORITY ADVISORY DESK</span>
            <h3>Schedule a Site Visit / Request Price List</h3>
          </div>

          {submitted ? (
            <div className="form-success-box">
              <CheckCircle size={40} />
              <h4>Thank You, {formData.name}!</h4>
              <p>
                Your enquiry for <strong>{selectedProjectName}</strong> has been
                submitted to our team. For instant priority support, connect via
                WhatsApp or email below:
              </p>

              <div className="form-success-actions">
                <a
                  href={buildWhatsAppLink(BRAND_INFO.team[0].whatsappNumber)}
                  target="_blank"
                  rel="noreferrer"
                  className="team-wa-btn"
                >
                  <MessageCircle size={15} />
                  Send to {BRAND_INFO.team[0].name} on WhatsApp
                </a>
                <a
                  href={buildWhatsAppLink(BRAND_INFO.team[1].whatsappNumber)}
                  target="_blank"
                  rel="noreferrer"
                  className="team-wa-btn"
                >
                  <MessageCircle size={15} />
                  Send to {BRAND_INFO.team[1].name} on WhatsApp
                </a>
                <a href={mailtoHref} className="team-call-btn">
                  <Mail size={15} />
                  Send via Email
                </a>
              </div>

              <button
                type="button"
                className="reset-form-link"
                onClick={() => {
                  setSubmitted(false);
                  setFormData({ name: "", phone: "", email: "", message: "" });
                }}
              >
                Submit another enquiry
              </button>
            </div>
          ) : (
            <form className="enquiry-form" onSubmit={handleSubmit}>
              <div className="form-row-two">
                <div className="form-group">
                  <label htmlFor="enq-name">FULL NAME *</label>
                  <input
                    id="enq-name"
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    placeholder="Enter your full name"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="enq-phone">PHONE / WHATSAPP *</label>
                  <input
                    id="enq-phone"
                    type="tel"
                    required
                    value={formData.phone}
                    onChange={(e) =>
                      setFormData({ ...formData, phone: e.target.value })
                    }
                    placeholder="+91 98XXX XXXXX"
                  />
                </div>
              </div>

              <div className="form-row-two">
                <div className="form-group">
                  <label htmlFor="enq-email">EMAIL ADDRESS</label>
                  <input
                    id="enq-email"
                    type="email"
                    value={formData.email}
                    onChange={(e) =>
                      setFormData({ ...formData, email: e.target.value })
                    }
                    placeholder="you@example.com"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="enq-project">PREFERRED PROJECT *</label>
                  <select
                    id="enq-project"
                    value={selectedProjectName}
                    onChange={(e) => {
                      onProjectChange(e.target.value);
                      setSubmitted(false);
                    }}
                  >
                    {properties.map((p) => (
                      <option key={p.id} value={p.name}>
                        {p.name} ({p.city})
                      </option>
                    ))}
                    <option value="Multiple Projects / General Advisory">
                      Multiple Projects / General Advisory
                    </option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="enq-message">REQUIREMENT / MESSAGE</label>
                <textarea
                  id="enq-message"
                  rows={3}
                  value={formData.message}
                  onChange={(e) =>
                    setFormData({ ...formData, message: e.target.value })
                  }
                  placeholder="Preferred plot size, 3 BHK configuration, or site visit date..."
                />
              </div>

              <button
                type="submit"
                className="enquiry-submit-btn"
                disabled={submitting}
              >
                {submitting ? "Submitting Enquiry..." : "Request Callback & Latest Price List"}
                <ArrowRight size={17} />
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}

/* =====================================
   6. FOOTER
===================================== */

export function Footer({ properties = propertiesData, onOpenProject }) {
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);
  const navigate = useNavigate();

  const handleSubscribe = async (e) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    try {
      await api.post("/api/newsletter", { email: newsletterEmail.trim() });
    } catch {
      // Fall back gracefully
    }
    setSubscribed(true);
    setNewsletterEmail("");
  };

  return (
    <footer className="footer">
      <div className="footer-container">
        {/* BRAND */}
        <div className="footer-brand">
          <Link to="/" className="footer-logo">
            <img src="/logo.png" alt="Trinetra Realty Logo" />
            <div>
              <h2>{BRAND_INFO.name}</h2>
              <span>{BRAND_INFO.tagline}</span>
            </div>
          </Link>

          <p>
            Trusted real estate advisory for RERA-verified residential plots,
            luxury villas, and flagship high-rise apartments across Sonipat,
            Gurugram, and Panipat.
          </p>
        </div>

        {/* QUICK LINKS */}
        <div className="footer-column">
          <h3>Navigation</h3>
          <a href="/#home">Home</a>
          <a href="/#properties">Featured Projects</a>
          <a href="/#locations">Prime Locations</a>
          <a href="/#about">Why Trinetra Realty</a>
          <a href="/#contact">Contact Our Team</a>
        </div>

        {/* SIGNATURE PROJECTS */}
        <div className="footer-column">
          <h3>Signature Projects</h3>
          {properties.slice(0, 6).map((project) => (
            <button
              key={project.id}
              type="button"
              className="footer-project-link"
              onClick={() => {
                if (onOpenProject) {
                  onOpenProject(project);
                } else {
                  navigate(`/properties/${project.id}`);
                }
              }}
            >
              {project.name}
            </button>
          ))}
        </div>

        {/* CONTACT INFO */}
        <div className="footer-column footer-contact">
          <h3>Contact Our Team</h3>

          {BRAND_INFO.team.map((member) => (
            <a key={member.name} href={member.phoneHref}>
              <Phone size={14} />
              <span>
                {member.name}: {member.phoneDisplay}
              </span>
            </a>
          ))}

          <a href={`mailto:${BRAND_INFO.email}`}>
            <Mail size={14} />
            <span>{BRAND_INFO.email}</span>
          </a>

          <span className="footer-address">
            <MapPin size={14} />
            <span>{BRAND_INFO.address}</span>
          </span>
        </div>

        {/* NEWSLETTER */}
        <div className="footer-column newsletter">
          <h3>Project Alerts</h3>
          <p>
            Receive new launch updates, RERA approvals, and price revisions.
          </p>

          {subscribed ? (
            <div className="newsletter-success">
              <CheckCircle size={16} />
              <span>Subscribed to Trinetra Realty updates!</span>
            </div>
          ) : (
            <form className="newsletter-form" onSubmit={handleSubscribe}>
              <input
                type="email"
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="Enter your email"
                required
              />
              <button type="submit" aria-label="Subscribe">
                <Send size={16} />
              </button>
            </form>
          )}
        </div>
      </div>

      {/* COPYRIGHT */}
      <div className="footer-bottom">
        <p>
          © {new Date().getFullYear()} {BRAND_INFO.name}. {BRAND_INFO.tagline} All
          rights reserved.
        </p>

        <div className="footer-bottom-links">
          <a href="/#properties">Projects</a>
          <span>|</span>
          <a href="/#about">About</a>
          <span>|</span>
          <a href="/#contact">Enquire</a>
          <span>|</span>
          <Link to="/admin/login">Admin Portal</Link>
        </div>
      </div>
    </footer>
  );
}

/* =====================================
   7. FLOATING WHATSAPP WIDGET
===================================== */

export function FloatingWhatsApp() {
  const [open, setOpen] = useState(false);

  return (
    <div className="floating-wa-wrapper">
      {open && (
        <div className="floating-wa-menu">
          <div className="floating-wa-header">
            <strong>Chat on WhatsApp</strong>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close WhatsApp menu"
            >
              <X size={15} />
            </button>
          </div>
          {BRAND_INFO.team.map((member) => (
            <a
              key={member.name}
              href={`https://wa.me/${member.whatsappNumber}?text=${encodeURIComponent(
                `Hello ${member.name}, I found your contact on Trinetra Realty website and would like to enquire about a property.`
              )}`}
              target="_blank"
              rel="noreferrer"
              className="floating-wa-item"
            >
              <MessageCircle size={17} />
              <div>
                <strong>{member.name}</strong>
                <span>{member.phoneDisplay}</span>
              </div>
            </a>
          ))}
        </div>
      )}

      <button
        type="button"
        className="floating-wa-fab"
        onClick={() => setOpen(!open)}
        aria-label="WhatsApp Trinetra Realty Team"
      >
        <MessageCircle size={22} />
        <span>WhatsApp Team</span>
      </button>
    </div>
  );
}

/* =====================================
   MAIN HOME SECTIONS COMPONENT
===================================== */

function HomeSections({
  properties,
  loading,
  testimonials,
  favorites,
  onToggleFavorite,
  activeTab,
  onTabChange,
  searchFilter,
  onClearSearch,
  onOpenProject,
  onSelectLocation,
  preselectedProject,
  onProjectChange,
  onEnquireProject,
}) {
  return (
    <>
      <FeaturedProperties
        properties={properties}
        loading={loading}
        favorites={favorites}
        onToggleFavorite={onToggleFavorite}
        activeTab={activeTab}
        onTabChange={onTabChange}
        searchFilter={searchFilter}
        onClearSearch={onClearSearch}
        onEnquireProject={onEnquireProject}
      />

      <PopularLocations onSelectLocation={onSelectLocation} />

      <WhyChooseUs totalProjects={properties?.length || 5} />

      <Testimonials testimonials={testimonials} />

      <ContactSection
        properties={properties}
        preselectedProject={preselectedProject}
        onProjectChange={onProjectChange}
      />

      <Footer properties={properties} onOpenProject={onOpenProject} />

      <FloatingWhatsApp />
    </>
  );
}

export default HomeSections;
