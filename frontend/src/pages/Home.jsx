import { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import Navbar from "../components/Navbar";
import Hero from "../components/Hero";
import HomeSections from "../components/HomeSections";
import ProjectModal from "../components/ProjectModal";
import QuickSearchModal from "../components/QuickSearchModal";
import { propertiesData, testimonialsData } from "../data/propertiesData";
import { api } from "../api/client";

function Home() {
  const location = useLocation();
  const [properties, setProperties] = useState(propertiesData);
  const [testimonials, setTestimonials] = useState(testimonialsData);
  const [loading, setLoading] = useState(true);

  const [activeTab, setActiveTab] = useState("ALL");
  const [searchFilter, setSearchFilter] = useState(null);
  const [selectedProject, setSelectedProject] = useState(null);
  const [quickSearchOpen, setQuickSearchOpen] = useState(false);
  const [preselectedProject, setPreselectedProject] = useState(
    () => location.state?.preselectedProject || "Eldeco Amaya"
  );
  const [favorites, setFavorites] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("trinetra_favorites") || "[]");
    } catch {
      return [];
    }
  });

  useEffect(() => {
    let active = true;
    const loadData = async () => {
      setLoading(true);
      try {
        const [propsRes, testRes] = await Promise.all([
          api.get("/api/properties"),
          api.get("/api/testimonials"),
        ]);
        if (active) {
          if (Array.isArray(propsRes.data.properties)) {
            setProperties(propsRes.data.properties);
            if (propsRes.data.properties.length > 0) {
              setPreselectedProject((prev) =>
                propsRes.data.properties.some((p) => p.name === prev)
                  ? prev
                  : propsRes.data.properties[0].name
              );
            }
          }
          if (Array.isArray(testRes.data.testimonials) && testRes.data.testimonials.length > 0) {
            setTestimonials(testRes.data.testimonials);
          }
        }
      } catch {
        // Graceful fallback to static propertiesData if backend isn't running
      } finally {
        if (active) setLoading(false);
      }
    };
    loadData();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (location.state?.preselectedProject) {
      const t = setTimeout(() => {
        setPreselectedProject(location.state.preselectedProject);
        document.getElementById("contact")?.scrollIntoView({ behavior: "smooth" });
      }, 80);
      return () => clearTimeout(t);
    }
    if (location.hash) {
      const targetId = location.hash.replace("#", "");
      const t = setTimeout(() => {
        document.getElementById(targetId)?.scrollIntoView({ behavior: "smooth" });
      }, 100);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [location]);

  const handleHeroSearch = (filter) => {
    setActiveTab("ALL");
    setSearchFilter(filter);
  };

  const handleClearSearch = () => {
    setSearchFilter(null);
  };

  const handleSelectLocation = (cityFilter) => {
    setSearchFilter(null);
    setActiveTab(cityFilter);
    const el = document.getElementById("properties");
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  const handleEnquireProject = (projectName) => {
    setPreselectedProject(projectName);
    const el = document.getElementById("contact");
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  const handleToggleFavorite = (propId) => {
    setFavorites((prev) => {
      const next = prev.includes(propId)
        ? prev.filter((item) => item !== propId)
        : [...prev, propId];
      localStorage.setItem("trinetra_favorites", JSON.stringify(next));
      return next;
    });
  };

  return (
    <>
      <Navbar onOpenSearch={() => setQuickSearchOpen(true)} />

      <Hero onSearch={handleHeroSearch} properties={properties} />

      <HomeSections
        properties={properties}
        loading={loading}
        testimonials={testimonials}
        favorites={favorites}
        onToggleFavorite={handleToggleFavorite}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        searchFilter={searchFilter}
        onClearSearch={handleClearSearch}
        onOpenProject={setSelectedProject}
        onSelectLocation={handleSelectLocation}
        preselectedProject={preselectedProject}
        onProjectChange={setPreselectedProject}
        onEnquireProject={handleEnquireProject}
      />

      <ProjectModal
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
        onEnquire={handleEnquireProject}
      />

      <QuickSearchModal
        isOpen={quickSearchOpen}
        onClose={() => setQuickSearchOpen(false)}
        properties={properties}
      />
    </>
  );
}

export default Home;
