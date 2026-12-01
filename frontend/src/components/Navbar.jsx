import { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Menu, X, Search, ArrowUpRight, Phone, Shield } from "lucide-react";
import { BRAND_INFO } from "../data/propertiesData";
import "./Navbar.css";

function Navbar({ onOpenSearch }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const navLinks = [
    { name: "Home", hash: "#home" },
    { name: "Properties", hash: "#properties" },
    { name: "Locations", hash: "#locations" },
    { name: "Why Trinetra", hash: "#about" },
    { name: "Testimonials", hash: "#testimonials" },
    { name: "Contact", hash: "#contact" },
  ];

  const handleNavClick = (e, hash) => {
    e.preventDefault();
    setMenuOpen(false);
    if (location.pathname !== "/") {
      navigate(`/${hash}`);
      setTimeout(() => {
        const target = document.getElementById(hash.replace("#", ""));
        target?.scrollIntoView({ behavior: "smooth" });
      }, 120);
      return;
    }
    const target = document.getElementById(hash.replace("#", ""));
    if (target) {
      target.scrollIntoView({ behavior: "smooth" });
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <header className={`navbar ${scrolled ? "navbar-scrolled" : ""}`}>
      <div className="navbar-container">
        {/* BRAND LOGO */}
        <Link
          to="/"
          className="navbar-logo"
          aria-label={BRAND_INFO.name}
          onClick={() => setMenuOpen(false)}
        >
          <div className="navbar-logo-badge">
            <img src="/logo.png" alt="Trinetra Realty Logo" />
          </div>
          <div className="navbar-brand-text">
            <strong>TRINETRA REALTY</strong>
            <span>{BRAND_INFO.tagline}</span>
          </div>
        </Link>

        {/* NAVIGATION LINKS */}
        <nav className={`navbar-links ${menuOpen ? "active" : ""}`}>
          {navLinks.map((link) => (
            <a
              key={link.name}
              href={link.hash}
              onClick={(e) => handleNavClick(e, link.hash)}
            >
              {link.name}
            </a>
          ))}

          {/* Mobile-only quick contact CTA */}
          <div className="mobile-nav-actions">
            {onOpenSearch && (
              <button
                type="button"
                className="mobile-search-btn"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenSearch();
                }}
              >
                <Search size={15} />
                Quick Search Projects
              </button>
            )}
            <a
              href="#contact"
              className="mobile-enquire-btn"
              onClick={(e) => handleNavClick(e, "#contact")}
            >
              Schedule Site Visit
              <ArrowUpRight size={16} />
            </a>
            <Link
              to="/admin/login"
              className="mobile-admin-btn"
              onClick={() => setMenuOpen(false)}
            >
              <Shield size={14} />
              Admin Portal
            </Link>
          </div>
        </nav>

        {/* RIGHT SIDE ACTIONS */}
        <div className="navbar-actions">
          {onOpenSearch && (
            <button
              type="button"
              className="search-button"
              aria-label="Search Properties"
              onClick={onOpenSearch}
              title="Quick Search Projects"
            >
              <Search size={17} />
            </button>
          )}


          <Link to="/admin/login" className="navbar-admin-link" title="Admin Portal">
            <Shield size={14} />
            <span>Admin</span>
          </Link>
        </div>

        {/* MOBILE MENU BUTTON */}
        <button
          type="button"
          className="mobile-menu"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle navigation"
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>
    </header>
  );
}

export default Navbar;
