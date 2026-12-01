import { useState, useEffect, useRef } from "react";
import {
  Search,
  MapPin,
  Home,
  ChevronDown,
  ArrowRight,
  ShieldCheck,
  Award,
  Building2,
  X,
  IndianRupee,
} from "lucide-react";
import { api } from "../api/client";
import "./Hero.css";

function Hero({ onSearch, properties = [] }) {
  const [listingType, setListingType] = useState("ALL");
  const [locationQuery, setLocationQuery] = useState("");
  const [propertyType, setPropertyType] = useState("");
  const [budgetRange, setBudgetRange] = useState("");

  const [suggestions, setSuggestions] = useState([]);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);

  const autocompleteRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (autocompleteRef.current && !autocompleteRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      setLoadingSuggestions(true);
      try {
        const res = await api.get("/api/properties/locations", {
          params: { q: locationQuery.trim() },
        });
        if (active) {
          setSuggestions(res.data.suggestions || []);
        }
      } catch {
        // Fallback to local properties prop if API is temporarily unavailable
        if (active && properties.length > 0) {
          const q = locationQuery.trim().toLowerCase();
          const map = new Map();
          properties.forEach((p) => {
            [
              { label: p.city, type: "City", subtitle: "Explore properties in city", filterValue: p.city },
              p.locality
                ? { label: p.locality, type: "Locality", subtitle: `${p.city} · Micro-market`, filterValue: p.locality }
                : null,
              { label: p.name, type: "Project", subtitle: p.location, filterValue: p.name },
            ]
              .filter(Boolean)
              .forEach((item) => {
                const key = `${item.type}:${item.label.toLowerCase()}`;
                if (!map.has(key)) map.set(key, { ...item, count: 1 });
                else map.get(key).count += 1;
              });
          });
          const all = Array.from(map.values()).filter(
            (s) =>
              !q ||
              s.label.toLowerCase().includes(q) ||
              s.subtitle.toLowerCase().includes(q)
          );
          setSuggestions(all.slice(0, 10));
        }
      } finally {
        if (active) setLoadingSuggestions(false);
      }
    }, 150);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [locationQuery, properties]);

  const triggerSearch = (overrides = {}) => {
    const payload = {
      listingType: overrides.listingType ?? listingType,
      location: overrides.location ?? locationQuery,
      type: overrides.type ?? propertyType,
      budget: overrides.budget ?? budgetRange,
    };
    onSearch(payload);
    const el = document.getElementById("properties");
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setDropdownOpen(false);
    triggerSearch();
  };

  const handleSelectSuggestion = (item) => {
    setLocationQuery(item.filterValue);
    setDropdownOpen(false);
    triggerSearch({ location: item.filterValue });
  };

  const handleClearLocation = () => {
    setLocationQuery("");
    onSearch({
      listingType,
      location: "",
      type: propertyType,
      budget: budgetRange,
    });
  };

  return (
    <section className="hero" id="home">
      {/* BACKGROUND OVERLAY */}
      <div className="hero-overlay"></div>

      <div className="hero-container">
        {/* HERO CONTENT */}
        <div className="hero-content">
          <div className="hero-tagline">
            <span></span>
            TRINETRA REALTY · YOUR FUTURE, OUR FOCUS.
            <span></span>
          </div>

          <h1>
            Curated Luxury
            <br />
            Across <span>NCR & Haryana.</span>
          </h1>

          <p className="hero-description">

          </p>

          {/* HERO BUTTONS */}


          {/* TRUST STRIP */}
          <div className="hero-trust-row">
            <div className="hero-trust">
              <ShieldCheck size={18} />
              <span>RERA Verified Projects</span>
            </div>
            <div className="hero-trust">
              <Building2 size={18} />
              <span>Eldeco · Godrej · Origen · M3M</span>
            </div>
            <div className="hero-trust">
              <Award size={18} />
              <span>Direct Developer Advisory</span>
            </div>
          </div>
        </div>

        {/* PROPERTY SEARCH BOX - PropertyPistol Inspired Smart Search */}
        <form className="hero-search" onSubmit={handleSubmit}>
          <div className="search-top-bar">
            <div className="search-heading">
              <span className="search-small-title">FIND YOUR INVESTMENT</span>
              <h3>Search Plots, Villas & High-Rise Residences</h3>
            </div>

            {/* BUY / RENT TABS */}
            <div className="listing-type-tabs" role="tablist" aria-label="Listing Type">
              {[
                { id: "ALL", label: "All Listings" },
                { id: "Buy", label: "Buy" },
                { id: "Rent", label: "Rent" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={listingType === tab.id}
                  className={`listing-tab-btn ${listingType === tab.id ? "active" : ""}`}
                  onClick={() => setListingType(tab.id)}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="search-fields">
            {/* LOCATION WITH AUTOCOMPLETE */}
            <div className="search-field search-field-location" ref={autocompleteRef}>
              <label htmlFor="hero-location">LOCATION OR PROJECT</label>
              <div className="field-input">
                <MapPin size={18} />
                <input
                  id="hero-location"
                  type="text"
                  autoComplete="off"
                  value={locationQuery}
                  onFocus={() => setDropdownOpen(true)}
                  onChange={(e) => {
                    setLocationQuery(e.target.value);
                    setDropdownOpen(true);
                  }}
                  placeholder="Sonipat, Sector 33, Gurugram, Eldeco, Godrej..."
                />
                {locationQuery && (
                  <button
                    type="button"
                    className="clear-input-btn"
                    onClick={handleClearLocation}
                    aria-label="Clear location"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>

              {dropdownOpen && (
                <div className="location-autocomplete-dropdown" role="listbox">
                  <div className="autocomplete-header">
                    <span>
                      {locationQuery.trim()
                        ? "Matching Locations & Projects"
                        : "Popular Locations & Projects"}
                    </span>
                    {loadingSuggestions && <small>Searching...</small>}
                  </div>

                  {suggestions.length === 0 ? (
                    <div className="autocomplete-empty">
                      No matching locations for "{locationQuery}"
                    </div>
                  ) : (
                    <div className="autocomplete-list">
                      {suggestions.map((item) => (
                        <button
                          key={`${item.type}-${item.label}`}
                          type="button"
                          className="autocomplete-item"
                          onClick={() => handleSelectSuggestion(item)}
                        >
                          <div className="autocomplete-item-icon">
                            <MapPin size={15} />
                          </div>
                          <div className="autocomplete-item-text">
                            <strong>{item.label}</strong>
                            <span>{item.subtitle}</span>
                          </div>
                          <span className={`autocomplete-type-badge type-${item.type.toLowerCase()}`}>
                            {item.type}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* PROPERTY TYPE */}
            <div className="search-field">
              <label htmlFor="hero-type">PROPERTY TYPE</label>
              <div className="field-input">
                <Home size={18} />
                <select
                  id="hero-type"
                  value={propertyType}
                  onChange={(e) => setPropertyType(e.target.value)}
                >
                  <option value="">All Property Types</option>
                  <option value="Plot">Residential Plots</option>
                  <option value="Villa">Plots & Villas</option>
                  <option value="Apartment">Luxury Apartments</option>
                  <option value="Township">Plotted Township</option>
                  <option value="Commercial">Commercial</option>
                </select>
                <ChevronDown size={15} />
              </div>
            </div>

            {/* PRICE RANGE */}
            <div className="search-field">
              <label htmlFor="hero-budget">BUDGET RANGE</label>
              <div className="field-input">
                <IndianRupee size={16} />
                <select
                  id="hero-budget"
                  value={budgetRange}
                  onChange={(e) => setBudgetRange(e.target.value)}
                >
                  <option value="">Any Budget</option>
                  <option value="under-1.2">₹85 Lakh – ₹1.20 Cr</option>
                  <option value="1.2-2.5">₹1.20 Cr – ₹2.50 Cr</option>
                  <option value="above-2.5">₹2.50 Cr & Above</option>
                </select>
                <ChevronDown size={15} />
              </div>
            </div>

            {/* SEARCH BUTTON */}
            <button className="hero-search-btn" type="submit">
              <Search size={18} />
              Search Projects
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}

export default Hero;
