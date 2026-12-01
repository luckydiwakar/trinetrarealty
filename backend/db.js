import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";
import { hashPassword } from "./auth.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, "data");
const DB_PATH = path.join(DATA_DIR, "trinetra.sqlite");

fs.mkdirSync(DATA_DIR, { recursive: true });

export const db = new DatabaseSync(DB_PATH);
db.exec("PRAGMA journal_mode = WAL;");
db.exec("PRAGMA foreign_keys = ON;");

function createTables() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS admins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      email TEXT NOT NULL UNIQUE,
      full_name TEXT NOT NULL,
      phone TEXT DEFAULT '',
      role TEXT DEFAULT 'Administrator',
      password_hash TEXT NOT NULL,
      password_salt TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS properties (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      subtitle TEXT DEFAULT '',
      developer TEXT DEFAULT '',
      city TEXT NOT NULL,
      locality TEXT DEFAULT '',
      location TEXT NOT NULL,
      full_address TEXT DEFAULT '',
      category TEXT NOT NULL,
      listing_type TEXT NOT NULL DEFAULT 'Buy',
      search_types_json TEXT NOT NULL DEFAULT '[]',
      status TEXT DEFAULT 'Available',
      availability_status TEXT NOT NULL DEFAULT 'Active',
      is_available INTEGER NOT NULL DEFAULT 1,
      featured INTEGER NOT NULL DEFAULT 0,
      price TEXT NOT NULL,
      price_numeric_cr REAL DEFAULT 0,
      price_max_cr REAL DEFAULT 0,
      price_note TEXT DEFAULT '',
      area TEXT DEFAULT '',
      project_area TEXT DEFAULT '',
      bedrooms TEXT DEFAULT '',
      bathrooms TEXT DEFAULT '',
      furnishing_status TEXT DEFAULT '',
      total_units_label TEXT DEFAULT 'Configuration',
      total_units_value TEXT DEFAULT '',
      rera TEXT DEFAULT '',
      image TEXT DEFAULT '',
      images_json TEXT NOT NULL DEFAULT '[]',
      short_description TEXT DEFAULT '',
      full_description TEXT DEFAULT '',
      highlights_json TEXT NOT NULL DEFAULT '[]',
      location_advantages_json TEXT NOT NULL DEFAULT '[]',
      specs_json TEXT NOT NULL DEFAULT '[]',
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS enquiries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT DEFAULT '',
      property_id TEXT DEFAULT '',
      property_name TEXT NOT NULL,
      message TEXT DEFAULT '',
      source TEXT DEFAULT 'Website Contact Form',
      status TEXT NOT NULL DEFAULT 'New',
      admin_notes TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS testimonials (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      role TEXT NOT NULL,
      initials TEXT NOT NULL,
      photo TEXT DEFAULT '',
      rating INTEGER NOT NULL DEFAULT 5,
      review TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS newsletter_subscribers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      created_at TEXT DEFAULT (datetime('now'))
    );
  `);
}

const INITIAL_PROPERTIES = [
  {
    id: "eldeco-amaya",
    slug: "eldeco-amaya",
    name: "Eldeco Amaya",
    subtitle: "Tuscan-Inspired Plotted & Villa Enclave",
    developer: "Eldeco Group",
    city: "Sonipat",
    locality: "Sector 33",
    location: "Sector 33, Sonipat, Haryana",
    fullAddress: "Sector 33, Sonipat, Haryana 131001",
    category: "Plots & Villas",
    listingType: "Buy",
    searchTypes: ["Plot", "Villa"],
    status: "Premium Plots & Villas",
    availabilityStatus: "Active",
    isAvailable: true,
    featured: true,
    price: "₹1.02 Cr – ₹2.50 Cr*",
    priceNumericCr: 1.02,
    priceMaxCr: 2.5,
    priceNote: "Indicative market listing; subject to plot size, location & inventory.",
    area: "738 – 1,599 Sq. Ft.",
    projectArea: "Approx. 14 Acres",
    bedrooms: "3 & 4 BHK (Villas)",
    bathrooms: "3 & 4 Baths",
    furnishingStatus: "Unfurnished / Bespoke Villa",
    totalUnitsLabel: "Development Type",
    totalUnitsValue: "Gated Plots & Villas",
    rera: "Plots: HRERA-PKL-SNP-496-2023 | Villas: HRERA-PKL-SNP-629-2024",
    image:
      "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=85",
    images: [
      "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=85",
      "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=85",
      "https://images.unsplash.com/photo-1600585154526-990dced4db0d?auto=format&fit=crop&w=1200&q=85",
    ],
    shortDescription:
      "Inspired by the timeless charm of Tuscan living, offering spacious residential plots and villas surrounded by lush landscaped greens and modern amenities.",
    fullDescription:
      "Eldeco Amaya is a thoughtfully planned premium residential plotted and villa development by Eldeco Group in Sector 33, Sonipat. Combining Tuscan-inspired architectural character, tranquil landscaped green spaces, and a full suite of contemporary lifestyle amenities, it offers an elevated gated community close to Delhi Border and major educational hubs.",
    highlights: [
      "Clubhouse",
      "Swimming Pool",
      "Gymnasium",
      "Badminton Court",
      "Basketball Court",
      "Amphitheatre",
      "Kids' Play Area",
      "Landscape Greens",
      "Yoga & Meditation Zone",
      "24×7 Security",
    ],
    locationAdvantages: [
      "IIT Delhi Sonipat Campus – approx. 5 km",
      "Delhi Border – approx. 10 km",
      "Schools, hospitals & shopping centres – 1–6 km",
      "Rajiv Gandhi Education City & Rai Sports Complex – approx. 5–8 km",
      "Kundli – approx. 18 km",
      "IGI Airport – approx. 60 km",
    ],
    specs: [
      { label: "Developer", value: "Eldeco Group" },
      { label: "Location", value: "Sector 33, Sonipat, Haryana" },
      { label: "Project Area", value: "Approx. 14 Acres" },
      { label: "Plot Sizes", value: "Approx. 738 – 1,599 Sq. Ft." },
      { label: "RERA (Plots)", value: "HRERA-PKL-SNP-496-2023" },
      { label: "RERA (Villas)", value: "HRERA-PKL-SNP-629-2024" },
    ],
  },
  {
    id: "godrej-green-estate",
    slug: "godrej-green-estate",
    name: "Godrej Green Estate",
    subtitle: "Independent Plotted Township on NH Corridor",
    developer: "Godrej Properties",
    city: "Sonipat",
    locality: "Sector 34",
    location: "Sector 34, Sonipat (Narela Road / NH Corridor)",
    fullAddress: "Sector 34, Narela Road / NH Corridor, Sonipat, Haryana",
    category: "Residential Plots",
    listingType: "Buy",
    searchTypes: ["Plot"],
    status: "Flagship Plotted Township",
    availabilityStatus: "Active",
    isAvailable: true,
    featured: true,
    price: "₹1.20 Cr Onwards*",
    priceNumericCr: 1.2,
    priceMaxCr: 2.4,
    priceNote: "Starting price on official project page; varies by plot size & availability.",
    area: "981 – 1,611 Sq. Ft. (110–180+ Sq. Yd.)",
    projectArea: "Approx. 48 Acres",
    bedrooms: "Custom Plot",
    bathrooms: "Custom Build",
    furnishingStatus: "Freehold Residential Plot",
    totalUnitsLabel: "Total Plots",
    totalUnitsValue: "Approx. 722 Plots",
    rera: "RERA Registered Plotted Development (Confirm latest phase details)",
    image:
      "https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=1200&q=85",
    images: [
      "https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=1200&q=85",
      "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1200&q=85",
    ],
    shortDescription:
      "A sprawling 48-acre Godrej Properties plotted development with ~722 residential plots where buyers can design bespoke independent homes.",
    fullDescription:
      "Godrej Green Estate in Sector 34, Sonipat is a landmark ~48-acre residential plotted community situated right along the Narela Road / NH corridor. Featuring approximately 722 well-demarcated plots ranging commonly from 110 to 180+ sq. yd. (approx. 981–1,611 sq. ft.), it empowers families to build custom independent homes backed by Godrej's trusted infrastructure and lush community parks.",
    highlights: [
      "48-Acre Gated Township",
      "Grand Clubhouse",
      "Landscaped Central Greens",
      "Jogging & Cycling Tracks",
      "Kids' Play Zones",
      "Outdoor Sports Courts",
      "Underground Utilities",
      "24×7 Multi-Tier Security",
    ],
    locationAdvantages: [
      "Direct access via Narela Road / NH-44 Corridor",
      "Seamless connectivity to Delhi Border & Kundli",
      "Close to Rajiv Gandhi Education City, Sonipat",
      "Proximity to leading schools, universities & hospitals",
      "Strong appreciation potential along North NCR growth belt",
    ],
    specs: [
      { label: "Developer", value: "Godrej Properties" },
      { label: "Location", value: "Sector 34, Sonipat, Haryana" },
      { label: "Project Size", value: "Approx. 48 Acres" },
      { label: "Total Plots", value: "Approx. 722 Residential Plots" },
      { label: "Plot Sizes", value: "981–1,611 Sq. Ft. (110–180+ Sq. Yd.)" },
      { label: "Starting Price", value: "₹1.20 Cr Onwards*" },
    ],
  },
  {
    id: "eldeco-amor",
    slug: "eldeco-amor",
    name: "Eldeco Amor",
    subtitle: "Spacious Green Gated Plotted Community",
    developer: "Eldeco Group",
    city: "Sonipat",
    locality: "Sector 33",
    location: "Sector 33, Sonipat, Haryana",
    fullAddress: "Sector 33, NH-44 Corridor, Sonipat, Haryana",
    category: "Residential Plots",
    listingType: "Buy",
    searchTypes: ["Plot"],
    status: "Premium Residential Plots",
    availabilityStatus: "Active",
    isAvailable: true,
    featured: true,
    price: "₹85 Lakh – ₹1.50 Cr*",
    priceNumericCr: 0.85,
    priceMaxCr: 1.5,
    priceNote: "Avg. quoted listings ~₹9,440/sq.ft.; subject to plot location & inventory.",
    area: "904 – 1,590 Sq. Ft.",
    projectArea: "Approx. 16.32 Acres",
    bedrooms: "Custom Plot",
    bathrooms: "Custom Build",
    furnishingStatus: "Gated Residential Plot",
    totalUnitsLabel: "Total Plots",
    totalUnitsValue: "Approx. 291 Plots",
    rera: "HRERA-PKL-SNP-527-2023",
    image:
      "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=85",
    images: [
      "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=85",
      "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=85",
    ],
    shortDescription:
      "A 16.32-acre gated plotted enclave with 291 residential plots crafted around open greenery, modern club life, and strong NH-44 connectivity.",
    fullDescription:
      "Eldeco Amor by Eldeco Group / Eldeco Infracon Realtors Limited is a thoughtfully planned 16.32-acre plotted development in Sector 33, Sonipat featuring ~291 spacious residential plots. Designed for buyers seeking serene green spaces alongside effortless access to NH-44, Sonipat Railway Station, and regional educational and commercial hubs.",
    highlights: [
      "Clubhouse",
      "Swimming Pool",
      "Gymnasium",
      "Badminton Court",
      "Basketball Court",
      "Amphitheatre",
      "Kids' Play Area",
      "Landscape Greens",
      "Yoga & Meditation Zone",
      "24×7 Security",
    ],
    locationAdvantages: [
      "NH-44 / National Highway Bypass – 5–10 km",
      "Sonipat Railway Station – 5–6 km",
      "Local schools & retail facilities – 3–7 km",
      "Major healthcare facilities – 5–8 km",
      "Sonipat SEZ – 6–8 km",
      "Rajiv Gandhi Education City & Rai Sports Complex – 10–12 km",
    ],
    specs: [
      { label: "Developer", value: "Eldeco Infracon Realtors Ltd." },
      { label: "Location", value: "Sector 33, Sonipat, Haryana" },
      { label: "Project Area", value: "Approx. 16.32 Acres" },
      { label: "Total Plots", value: "Approx. 291 Residential Plots" },
      { label: "Plot Sizes", value: "Approx. 904 – 1,590 Sq. Ft." },
      { label: "RERA", value: "HRERA-PKL-SNP-527-2023" },
    ],
  },
  {
    id: "the-oryza",
    slug: "the-oryza",
    name: "The Oryza by Origen Realty",
    subtitle: "45-Storey Ultra-Luxury Residences on Dwarka Expressway",
    developer: "Origen Realty (Aura Builders)",
    city: "Gurugram",
    locality: "Sector 88A, Dwarka Expressway",
    location: "Sector 88A, Dwarka Expressway, Gurugram",
    fullAddress: "Sector 88A, Dwarka Expressway, Gurugram, Haryana 122006",
    category: "Luxury Apartments",
    listingType: "Buy",
    searchTypes: ["Apartment"],
    status: "Ultra-Luxury High-Rise",
    availabilityStatus: "Active",
    isAvailable: true,
    featured: true,
    price: "₹3.65 Cr Onwards*",
    priceNumericCr: 3.65,
    priceMaxCr: 6.5,
    priceNote: "Indicative starting price; varies by floor, PLC, view & configuration.",
    area: "1,675 Sq. Ft.+ (3 BHK / Utility / Staff)",
    projectArea: "4.65 Acres (Phase 1) / 8.26 Acres Total",
    bedrooms: "3 BHK + Utility + Staff",
    bathrooms: "3 & 4 Baths",
    furnishingStatus: "Semi-Furnished Luxury",
    totalUnitsLabel: "Elevation & Density",
    totalUnitsValue: "45 Storeys · 4 Units/Floor",
    rera: "RC/REP/HARERA/GGM/1043/775/2026/15",
    image:
      "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85",
    images: [
      "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85",
      "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1200&q=85",
      "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1200&q=85",
    ],
    shortDescription:
      "Flagship twin 45-storey towers by Hafeez Contractor featuring 4 apartments per floor, 1 lakh sq. ft. Club Oryza, and 80+ curated amenities.",
    fullDescription:
      "The Oryza by Origen Realty (promoted by Aura Builders & Developers Pvt. Ltd.) is an iconic luxury residential landmark in Sector 88A, Gurugram along the Dwarka Expressway. Concept-designed by Hafeez Contractor with environmental intelligence for solar orientation, cross-ventilation, and privacy, Phase 1 spans 4.65 acres within an 8.26-acre mixed-use license—anchored by twin 45-storey towers, 8 elevators per tower, and the grand G+3 Club Oryza.",
    highlights: [
      "~1 Lakh Sq. Ft. Club Oryza (G+3)",
      "80+ Lifestyle Amenities",
      "Infinity & Kids' Pool",
      "Private Bowling Alley",
      "Mini Theatre & Gaming Zone",
      "Sky Lounge & Coffee Restaurant",
      "On-Site Health Clinic",
      "EV Charging & Podium Greens",
    ],
    locationAdvantages: [
      "Direct Dwarka Expressway frontage (Sector 88A)",
      "Rapid connectivity to IGI Airport & Delhi Border",
      "Quick access to NH-8, Cyber City & Udyog Vihar",
      "Connected to Golf Course Road & Golf Course Ext. Road",
      "Surrounded by premier Gurugram social & business hubs",
    ],
    specs: [
      { label: "Brand / Promoter", value: "Origen Realty / Aura Builders" },
      { label: "Concept Architect", value: "Hafeez Contractor" },
      { label: "Configuration", value: "3 BHK, +Utility, +Staff Provision" },
      { label: "Towers & Density", value: "2 Towers · 45 Storeys · 4/Floor" },
      { label: "Elevators", value: "8 per Tower (6 Passenger + 2 Service)" },
      { label: "RERA", value: "RC/REP/HARERA/GGM/1043/775/2026/15" },
    ],
  },
  {
    id: "m3m-city-of-dreams",
    slug: "m3m-city-of-dreams",
    name: "M3M City of Dreams",
    subtitle: "337-Acre Mega Plotted Township on NH-44",
    developer: "M3M India",
    city: "Panipat",
    locality: "Sector 36–38, NH-44",
    location: "Sector 36–38, Panipat, Haryana",
    fullAddress: "Sector 36–38, NH-44 (GT Karnal Road), Panipat, Haryana",
    category: "Residential Township",
    listingType: "Buy",
    searchTypes: ["Plot", "Township"],
    status: "Mega Plotted Township",
    availabilityStatus: "Active",
    isAvailable: true,
    featured: false,
    price: "₹1.10 Lakh / Sq. Yd. Onwards*",
    priceNumericCr: 1.38,
    priceMaxCr: 5.5,
    priceNote: "Starting rate per sq. yd.; confirm exact phase inventory & pricing.",
    area: "125 – 1,000 Sq. Yd.",
    projectArea: "Approx. 337 Acres",
    bedrooms: "Custom Township Plot",
    bathrooms: "Custom Build",
    furnishingStatus: "Integrated Township Plot",
    totalUnitsLabel: "Inventory",
    totalUnitsValue: "Phase-wise Plotted Blocks",
    rera: "Phase-wise RERA Registered",
    image:
      "https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde?auto=format&fit=crop&w=1200&q=85",
    images: [
      "https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde?auto=format&fit=crop&w=1200&q=85",
      "https://images.unsplash.com/photo-1511818966892-d7d671e672a2?auto=format&fit=crop&w=1200&q=85",
    ],
    shortDescription:
      "A landmark 337-acre luxury plotted township along NH-44 featuring expansive central greens, clubhouses, and world-class sports infrastructure.",
    fullDescription:
      "M3M City of Dreams in Sector 36–38, Panipat brings integrated luxury township living to the rapidly expanding NH-44 corridor. Spread over 337 acres with plot options ranging from 125 to 1,000 sq. yd., the development integrates themed landscapes, grand club zones, and secure gated living.",
    highlights: [
      "Luxury Clubhouse",
      "Central Greens",
      "Landscaped Gardens",
      "Sports Facilities",
      "Gated Community",
      "Wide Internal Roads",
      "Retail & Convenience",
      "24×7 Security",
    ],
    locationAdvantages: [
      "Prime frontage along NH-44 (GT Karnal Road) corridor",
      "Seamless connectivity to Panipat City, Sonipat & Delhi NCR",
      "Close to educational institutions & healthcare hubs",
      "Integrated township infrastructure with commercial zones",
    ],
    specs: [
      { label: "Developer", value: "M3M India" },
      { label: "Location", value: "Sector 36–38, Panipat, Haryana" },
      { label: "Project Area", value: "Approx. 337 Acres" },
      { label: "Plot Sizes", value: "125 – 1,000 Sq. Yd." },
      { label: "Inventory", value: "Phase-wise Residential Plots" },
      { label: "Indicative Price", value: "Starting ₹1.10 Lakh / Sq. Yd." },
    ],
  },
];

const INITIAL_TESTIMONIALS = [
  {
    name: "Vikram Malhotra",
    role: "Plot Investor · Sector 33, Sonipat",
    initials: "VM",
    photo: "",
    rating: 5,
    review:
      "Rahul and Rohit gave us crystal-clear comparisons between Eldeco Amor and Eldeco Amaya, including RERA verification and exact plot orientation. Seamless site visit and zero hidden surprises.",
  },
  {
    name: "Neha & Ankur Gupta",
    role: "Homebuyers · Dwarka Expressway",
    initials: "NG",
    photo: "",
    rating: 5,
    review:
      "Trinetra Realty helped us shortlist The Oryza in Sector 88A with detailed floor-plan walkthroughs and transparent pricing breakdowns. Their advisory feels personal and trustworthy.",
  },
  {
    name: "Sandeep Chaudhary",
    role: "Independent Plot Buyer · Godrej Green Estate",
    initials: "SC",
    photo: "",
    rating: 5,
    review:
      "From initial enquiry on WhatsApp to visiting Sector 34 Sonipat and reviewing allotment terms, the Trinetra Realty team handled every step professionally.",
  },
  {
    name: "Meenakshi Sharma",
    role: "NRI Investor · NCR Belt",
    initials: "MS",
    photo: "",
    rating: 5,
    review:
      "Clear documentation, honest market insights, and prompt updates on inventory availability. Truly lives up to 'Your Future, Our Focus.'",
  },
];

function seedDatabase() {
  const adminCount = db.prepare("SELECT COUNT(*) AS cnt FROM admins").get().cnt;
  if (adminCount === 0) {
    const email = process.env.ADMIN_EMAIL || "admin@trinetrarealty.com";
    const username = process.env.ADMIN_USERNAME || "admin";
    const password = process.env.ADMIN_PASSWORD || "Trinetra@2026";
    const { hash, salt } = hashPassword(password);

    db.prepare(`
      INSERT INTO admins (username, email, full_name, phone, role, password_hash, password_salt)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(username, email, "Trinetra Admin", "+91 91862 21008", "Principal Administrator", hash, salt);
  }

  const propCount = db.prepare("SELECT COUNT(*) AS cnt FROM properties").get().cnt;
  if (propCount === 0) {
    const insertProp = db.prepare(`
      INSERT INTO properties (
        id, slug, name, subtitle, developer, city, locality, location, full_address,
        category, listing_type, search_types_json, status, availability_status, is_available,
        featured, price, price_numeric_cr, price_max_cr, price_note, area, project_area,
        bedrooms, bathrooms, furnishing_status, total_units_label, total_units_value, rera,
        image, images_json, short_description, full_description,
        highlights_json, location_advantages_json, specs_json
      ) VALUES (
        ?, ?, ?, ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?,
        ?, ?, ?
      )
    `);

    for (const p of INITIAL_PROPERTIES) {
      insertProp.run(
        p.id,
        p.slug,
        p.name,
        p.subtitle,
        p.developer,
        p.city,
        p.locality,
        p.location,
        p.fullAddress,
        p.category,
        p.listingType,
        JSON.stringify(p.searchTypes),
        p.status,
        p.availabilityStatus,
        p.isAvailable ? 1 : 0,
        p.featured ? 1 : 0,
        p.price,
        p.priceNumericCr,
        p.priceMaxCr,
        p.priceNote,
        p.area,
        p.projectArea,
        p.bedrooms,
        p.bathrooms,
        p.furnishingStatus,
        p.totalUnitsLabel,
        p.totalUnitsValue,
        p.rera,
        p.image,
        JSON.stringify(p.images),
        p.shortDescription,
        p.fullDescription,
        JSON.stringify(p.highlights),
        JSON.stringify(p.locationAdvantages),
        JSON.stringify(p.specs)
      );
    }
  }

  const testCount = db.prepare("SELECT COUNT(*) AS cnt FROM testimonials").get().cnt;
  if (testCount === 0) {
    const insertTest = db.prepare(`
      INSERT INTO testimonials (name, role, initials, photo, rating, review)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    for (const t of INITIAL_TESTIMONIALS) {
      insertTest.run(t.name, t.role, t.initials, t.photo, t.rating, t.review);
    }
  }
}

export function initDatabase() {
  createTables();
  seedDatabase();
}

export function serializeProperty(row) {
  if (!row) return null;
  const safeParse = (str, fallback) => {
    try {
      return JSON.parse(str);
    } catch {
      return fallback;
    }
  };
  const images = safeParse(row.images_json, []);
  const mainImage = row.image || images[0] || "";
  const normalizedImages = images.length > 0 ? images : mainImage ? [mainImage] : [];

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    subtitle: row.subtitle,
    developer: row.developer,
    city: row.city,
    locality: row.locality,
    location: row.location,
    fullAddress: row.full_address || row.location,
    category: row.category,
    listingType: row.listing_type || "Buy",
    searchTypes: safeParse(row.search_types_json, []),
    status: row.status,
    availabilityStatus: row.availability_status || "Active",
    isAvailable: Boolean(row.is_available),
    featured: Boolean(row.featured),
    price: row.price,
    priceNumericCr: Number(row.price_numeric_cr || 0),
    priceMaxCr: Number(row.price_max_cr || 0),
    priceNote: row.price_note,
    area: row.area,
    projectArea: row.project_area,
    bedrooms: row.bedrooms,
    bathrooms: row.bathrooms,
    furnishingStatus: row.furnishing_status,
    totalUnitsLabel: row.total_units_label,
    totalUnitsValue: row.total_units_value,
    rera: row.rera,
    image: mainImage,
    images: normalizedImages,
    shortDescription: row.short_description,
    fullDescription: row.full_description,
    highlights: safeParse(row.highlights_json, []),
    locationAdvantages: safeParse(row.location_advantages_json, []),
    specs: safeParse(row.specs_json, []),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
