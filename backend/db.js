import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { MongoClient } from "mongodb";
import { hashPassword } from "./auth.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function loadDotEnvFiles() {
  const candidates = [
    path.join(__dirname, ".env"),
    path.join(__dirname, "..", ".env"),
  ];
  for (const envPath of candidates) {
    if (!fs.existsSync(envPath)) continue;
    try {
      const content = fs.readFileSync(envPath, "utf8");
      for (const line of content.split(/\r?\n/)) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith("#")) continue;
        const eqIdx = trimmed.indexOf("=");
        if (eqIdx === -1) continue;
        const key = trimmed.slice(0, eqIdx).trim();
        let val = trimmed.slice(eqIdx + 1).trim();
        if (
          (val.startsWith('"') && val.endsWith('"')) ||
          (val.startsWith("'") && val.endsWith("'"))
        ) {
          val = val.slice(1, -1);
        }
        if (key && process.env[key] === undefined) {
          process.env[key] = val;
        }
      }
    } catch {
      // Ignore unreadable local .env files
    }
  }
}

loadDotEnvFiles();

export const DB_NAME = (process.env.MONGODB_DB_NAME || "trinetra").trim() || "trinetra";

export function normalizeMongoUri(rawUri) {
  const uri = String(rawUri || "").trim().replace(/^["']|["']$/g, "");
  if (!uri) return "";
  const schemeIdx = uri.indexOf("://");
  if (schemeIdx === -1) return uri;

  const scheme = uri.slice(0, schemeIdx + 3);
  const rest = uri.slice(schemeIdx + 3);
  const hostMatch = rest.match(
    /@([a-zA-Z0-9.-]+(?::\d+)?)(\/[^?]*)?(\?.*)?$/
  );
  if (!hostMatch) return uri;

  const userInfo = rest.slice(0, hostMatch.index);
  const hostAndRest = rest.slice(hostMatch.index + 1);
  const colonIdx = userInfo.indexOf(":");
  if (colonIdx === -1) return uri;

  const username = userInfo.slice(0, colonIdx);
  const rawPassword = userInfo.slice(colonIdx + 1);

  let decodedPassword = rawPassword;
  try {
    decodedPassword = decodeURIComponent(rawPassword);
  } catch {
    decodedPassword = rawPassword;
  }

  const safeUsername = encodeURIComponent(
    (() => {
      try {
        return decodeURIComponent(username);
      } catch {
        return username;
      }
    })()
  );
  const safePassword = encodeURIComponent(decodedPassword);

  return `${scheme}${safeUsername}:${safePassword}@${hostAndRest}`;
}

export function getMongoUri() {
  return normalizeMongoUri(process.env.MONGODB_URI || process.env.MONGO_URI || "");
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

// Cache MongoDB client/db across warm serverless invocations
const globalState = globalThis.__trinetraMongoState || {
  client: null,
  db: null,
  initPromise: null,
};
globalThis.__trinetraMongoState = globalState;

export async function getNextSequence(db, name) {
  const result = await db.collection("counters").findOneAndUpdate(
    { _id: name },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: "after" }
  );
  return result?.seq || result?.value?.seq || 1;
}

async function ensureIndexes(db) {
  await Promise.all([
    db.collection("admins").createIndex({ id: 1 }, { unique: true }),
    db.collection("admins").createIndex({ email: 1 }, { unique: true }),
    db.collection("admins").createIndex({ username: 1 }, { unique: true }),
    db.collection("properties").createIndex({ id: 1 }, { unique: true }),
    db.collection("properties").createIndex({ slug: 1 }, { unique: true }),
    db.collection("properties").createIndex({ featured: -1, createdAt: -1 }),
    db.collection("enquiries").createIndex({ id: 1 }, { unique: true }),
    db.collection("enquiries").createIndex({ created_at: -1 }),
    db.collection("testimonials").createIndex({ id: 1 }, { unique: true }),
    db.collection("newsletter_subscribers").createIndex({ email: 1 }, { unique: true }),
    db.collection("uploads").createIndex({ filename: 1 }, { unique: true }),
  ]);
}

async function seedDatabase(db) {
  const now = new Date().toISOString();

  const adminCount = await db.collection("admins").countDocuments();
  if (adminCount === 0) {
    const email = (process.env.ADMIN_EMAIL || "admin@trinetrarealty.com").trim().toLowerCase();
    const username = (process.env.ADMIN_USERNAME || "admin").trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD || "Trinetra@2026";
    const { hash, salt } = hashPassword(password);
    const id = await getNextSequence(db, "admins");

    await db.collection("admins").insertOne({
      id,
      username,
      email,
      full_name: "Trinetra Admin",
      phone: "+91 91862 21008",
      role: "Principal Administrator",
      password_hash: hash,
      password_salt: salt,
      created_at: now,
      updated_at: now,
    });
  }

  const propCount = await db.collection("properties").countDocuments();
  if (propCount === 0) {
    await db.collection("properties").insertMany(
      INITIAL_PROPERTIES.map((p) => ({
        ...p,
        createdAt: now,
        updatedAt: now,
      }))
    );
  }

  const testCount = await db.collection("testimonials").countDocuments();
  if (testCount === 0) {
    const docs = [];
    for (const t of INITIAL_TESTIMONIALS) {
      const id = await getNextSequence(db, "testimonials");
      docs.push({
        id,
        ...t,
        created_at: now,
      });
    }
    await db.collection("testimonials").insertMany(docs);
  }
}

export async function getDb() {
  if (globalState.db) {
    return globalState.db;
  }

  const uri = getMongoUri();
  if (!uri) {
    const err = new Error(
      "MONGODB_URI is not configured. Please set MONGODB_URI to connect to the 'trinetra' MongoDB database."
    );
    err.statusCode = 503;
    throw err;
  }

  if (!globalState.initPromise) {
    globalState.initPromise = (async () => {
      const client = new MongoClient(uri, {
        maxPoolSize: 10,
        minPoolSize: 0,
        maxIdleTimeMS: 30000,
        connectTimeoutMS: 10000,
        serverSelectionTimeoutMS: 10000,
      });
      await client.connect();
      const db = client.db(DB_NAME);
      await ensureIndexes(db);
      await seedDatabase(db);
      globalState.client = client;
      globalState.db = db;
      return db;
    })().catch((err) => {
      globalState.initPromise = null;
      globalState.client = null;
      globalState.db = null;
      throw err;
    });
  }

  return globalState.initPromise;
}

export async function initDatabase() {
  return getDb();
}

export function serializeProperty(doc) {
  if (!doc) return null;
  const images = Array.isArray(doc.images) ? doc.images : [];
  const mainImage = doc.image || images[0] || "";
  const normalizedImages = images.length > 0 ? images : mainImage ? [mainImage] : [];

  return {
    id: doc.id,
    slug: doc.slug,
    name: doc.name,
    subtitle: doc.subtitle || "",
    developer: doc.developer || "",
    city: doc.city || "",
    locality: doc.locality || "",
    location: doc.location || "",
    fullAddress: doc.fullAddress || doc.location || "",
    category: doc.category || "",
    listingType: doc.listingType || "Buy",
    searchTypes: Array.isArray(doc.searchTypes) ? doc.searchTypes : [],
    status: doc.status || "",
    availabilityStatus: doc.availabilityStatus || "Active",
    isAvailable: doc.isAvailable !== undefined ? Boolean(doc.isAvailable) : true,
    featured: Boolean(doc.featured),
    price: doc.price || "",
    priceNumericCr: Number(doc.priceNumericCr || 0),
    priceMaxCr: Number(doc.priceMaxCr || 0),
    priceNote: doc.priceNote || "",
    area: doc.area || "",
    projectArea: doc.projectArea || "",
    bedrooms: doc.bedrooms || "",
    bathrooms: doc.bathrooms || "",
    furnishingStatus: doc.furnishingStatus || "",
    totalUnitsLabel: doc.totalUnitsLabel || "Configuration",
    totalUnitsValue: doc.totalUnitsValue || "",
    rera: doc.rera || "",
    image: mainImage,
    images: normalizedImages,
    shortDescription: doc.shortDescription || "",
    fullDescription: doc.fullDescription || "",
    highlights: Array.isArray(doc.highlights) ? doc.highlights : [],
    locationAdvantages: Array.isArray(doc.locationAdvantages) ? doc.locationAdvantages : [],
    specs: Array.isArray(doc.specs) ? doc.specs : [],
    createdAt: doc.createdAt || null,
    updatedAt: doc.updatedAt || null,
  };
}
