import { useRef, useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import {
  ChevronLeft,
  ChevronRight,
  MapPin,
  ShieldCheck,
  CheckCircle,
  ArrowRight,
  Heart,
  BedDouble,
  Bath,
  Maximize2,
  Images,
  Star,
} from "lucide-react";
import { resolveImageUrl } from "../api/client";
import "./PropertyCarousel.css";

function PropertyCarousel({
  properties = [],
  loading = false,
  favorites = [],
  onToggleFavorite,
  onEnquireProject,
}) {
  const trackRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollButtons = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 8);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 8);
  }, []);

  useEffect(() => {
    updateScrollButtons();
    const el = trackRef.current;
    if (!el) return;
    el.addEventListener("scroll", updateScrollButtons, { passive: true });
    window.addEventListener("resize", updateScrollButtons);
    return () => {
      el.removeEventListener("scroll", updateScrollButtons);
      window.removeEventListener("resize", updateScrollButtons);
    };
  }, [properties, updateScrollButtons]);

  const scrollByCard = (direction) => {
    const el = trackRef.current;
    if (!el) return;
    const firstCard = el.querySelector(".carousel-property-card");
    const step = firstCard
      ? firstCard.getBoundingClientRect().width + 20
      : Math.max(el.clientWidth * 0.75, 300);
    el.scrollBy({ left: direction * step, behavior: "smooth" });
  };

  if (loading) {
    return (
      <div className="carousel-track-skeleton">
        {[1, 2, 3, 4].map((idx) => (
          <div className="property-skeleton-card" key={idx}>
            <div className="skeleton-img skeleton-shimmer" />
            <div className="skeleton-body">
              <div className="skeleton-line short skeleton-shimmer" />
              <div className="skeleton-line title skeleton-shimmer" />
              <div className="skeleton-line skeleton-shimmer" />
              <div className="skeleton-line skeleton-shimmer" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="property-carousel-wrapper">
      {/* NAVIGATION ARROWS */}
      {properties.length > 1 && (
        <div className="carousel-controls-bar">
          <span className="carousel-count-label">
            Showing <strong>{properties.length}</strong>{" "}
            {properties.length === 1 ? "property" : "properties"} · Swipe or use arrows
          </span>
          <div className="carousel-arrow-group">
            <button
              type="button"
              className="carousel-arrow-btn"
              onClick={() => scrollByCard(-1)}
              disabled={!canScrollLeft}
              aria-label="Previous properties"
            >
              <ChevronLeft size={20} />
            </button>
            <button
              type="button"
              className="carousel-arrow-btn"
              onClick={() => scrollByCard(1)}
              disabled={!canScrollRight}
              aria-label="Next properties"
            >
              <ChevronRight size={20} />
            </button>
          </div>
        </div>
      )}

      {/* SIDE FLOATING ARROWS FOR DESKTOP */}
      {properties.length > 1 && canScrollLeft && (
        <button
          type="button"
          className="carousel-side-arrow left"
          onClick={() => scrollByCard(-1)}
          aria-label="Scroll properties left"
        >
          <ChevronLeft size={22} />
        </button>
      )}
      {properties.length > 1 && canScrollRight && (
        <button
          type="button"
          className="carousel-side-arrow right"
          onClick={() => scrollByCard(1)}
          aria-label="Scroll properties right"
        >
          <ChevronRight size={22} />
        </button>
      )}

      {/* HORIZONTAL TRACK */}
      <div className="property-carousel-track" ref={trackRef}>
        {properties.map((property) => {
          const isFav = favorites.includes(property.id);
          const visibleAmenities = (property.highlights || []).slice(0, 4);
          const extraCount = Math.max(
            0,
            (property.highlights || []).length - visibleAmenities.length
          );
          const imageCount = (property.images || []).length || 1;

          return (
            <article className="property-card carousel-property-card" key={property.id}>
              {/* PROPERTY IMAGE */}
              <div className="property-image">
                <Link to={`/properties/${property.id}`} className="property-image-link">
                  <img
                    src={resolveImageUrl(property.image)}
                    alt={property.name}
                    loading="lazy"
                  />
                </Link>

                <div className="property-top-badges">
                  <span className="property-listing-badge">
                    {property.listingType || "Buy"}
                  </span>
                  {property.featured && (
                    <span className="property-featured-badge">
                      <Star size={10} fill="currentColor" />
                      Featured
                    </span>
                  )}
                  <span className="property-status">{property.status}</span>
                </div>

                {onToggleFavorite && (
                  <button
                    type="button"
                    className={`property-fav-btn ${isFav ? "is-favorite" : ""}`}
                    onClick={() => onToggleFavorite(property.id)}
                    aria-label={isFav ? "Remove from favourites" : "Save to favourites"}
                    title={isFav ? "Saved to favourites" : "Save property"}
                  >
                    <Heart size={16} fill={isFav ? "currentColor" : "none"} />
                  </button>
                )}

                <span className="property-city-badge">{property.city}</span>

                {imageCount > 1 && (
                  <span className="property-photo-count">
                    <Images size={12} />
                    {imageCount}
                  </span>
                )}

                <div className="property-price-bar">
                  <span className="property-type-tag">{property.category}</span>
                  <div className="property-price">{property.price}</div>
                </div>
              </div>

              {/* PROPERTY DETAILS */}
              <div className="property-details">
                <div className="property-developer">
                  DEVELOPED BY {(property.developer || "TRINETRA REALTY").toUpperCase()}
                </div>

                <Link to={`/properties/${property.id}`} className="property-title-link">
                  <h3>{property.name}</h3>
                </Link>
                <p className="property-subtitle">{property.subtitle}</p>

                <div className="property-location">
                  <MapPin size={14} />
                  <span>{property.location}</span>
                </div>

                {/* KEY SPECS PILLS */}
                <div className="property-meta">
                  <div>
                    <span>
                      <Maximize2 size={11} />
                      AREA / SIZE
                    </span>
                    <strong>{property.area || property.projectArea || "On Request"}</strong>
                  </div>

                  <div>
                    <span>
                      <BedDouble size={11} />
                      {property.bedrooms ? "BEDROOMS" : property.totalUnitsLabel?.toUpperCase() || "CONFIG"}
                    </span>
                    <strong>{property.bedrooms || property.totalUnitsValue || property.category}</strong>
                  </div>

                  {property.bathrooms && (
                    <div>
                      <span>
                        <Bath size={11} />
                        BATHROOMS
                      </span>
                      <strong>{property.bathrooms}</strong>
                    </div>
                  )}

                  {property.projectArea && (
                    <div>
                      <span>PROJECT AREA</span>
                      <strong>{property.projectArea}</strong>
                    </div>
                  )}
                </div>

                <p className="property-description">{property.shortDescription}</p>

                {/* AMENITIES */}
                {visibleAmenities.length > 0 && (
                  <div className="property-amenities">
                    {visibleAmenities.map((item) => (
                      <span key={item}>
                        <CheckCircle size={12} />
                        {item}
                      </span>
                    ))}
                    {extraCount > 0 && (
                      <span className="amenity-more">+{extraCount} more</span>
                    )}
                  </div>
                )}

                {/* RERA */}
                {property.rera && (
                  <div className="property-rera">
                    <ShieldCheck size={14} />
                    <span>RERA: {property.rera}</span>
                  </div>
                )}

                {/* ACTION BUTTONS */}
                <div className="property-card-actions">
                  <Link
                    to={`/properties/${property.id}`}
                    className="property-brief-btn"
                  >
                    View Details
                  </Link>

                  <button
                    type="button"
                    className="property-details-btn"
                    onClick={() => onEnquireProject(property.name)}
                  >
                    Enquire Now
                    <ArrowRight size={15} />
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

export default PropertyCarousel;
