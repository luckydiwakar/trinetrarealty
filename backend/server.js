import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { db, initDatabase, serializeProperty } from "./db.js";
import {
  SESSION_COOKIE_NAME,
  extractTokenFromRequest,
  hashPassword,
  signToken,
  verifyPassword,
  verifyToken,
} from "./auth.js";
import { parseMultipartUploads } from "./multipart.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UPLOADS_DIR = path.join(__dirname, "uploads");
const PORT = Number(process.env.PORT || 5000);

fs.mkdirSync(UPLOADS_DIR, { recursive: true });
initDatabase();

const MIME_TYPES = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
};

function sendJson(res, status, data, extraHeaders = {}) {
  const payload = JSON.stringify(data);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    ...extraHeaders,
  });
  res.end(payload);
}

function setCorsHeaders(req, res) {
  const origin = req.headers.origin;
  if (origin) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
  } else {
    res.setHeader("Access-Control-Allow-Origin", "*");
  }
  res.setHeader("Access-Control-Allow-Credentials", "true");
  res.setHeader(
    "Access-Control-Allow-Methods",
    "GET, POST, PUT, PATCH, DELETE, OPTIONS"
  );
  res.setHeader(
    "Access-Control-Allow-Headers",
    "Content-Type, Authorization"
  );
}

function readJsonBody(req, maxBytes = 2 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on("data", (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        req.destroy();
        reject(new Error("Request payload too large"));
        return;
      }
      chunks.push(chunk);
    });
    req.on("error", reject);
    req.on("end", () => {
      if (chunks.length === 0) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8")));
      } catch {
        reject(new Error("Invalid JSON body"));
      }
    });
  });
}

function getAuthenticatedAdmin(req) {
  const token = extractTokenFromRequest(req);
  const decoded = verifyToken(token);
  if (!decoded || !decoded.id) return null;
  const admin = db
    .prepare(
      "SELECT id, username, email, full_name, phone, role, created_at, updated_at FROM admins WHERE id = ?"
    )
    .get(decoded.id);
  return admin || null;
}

function slugify(value) {
  return String(value || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function inferSearchTypes(category, explicitSearchTypes) {
  if (Array.isArray(explicitSearchTypes) && explicitSearchTypes.length > 0) {
    return explicitSearchTypes;
  }
  const cat = String(category || "").toLowerCase();
  const types = [];
  if (cat.includes("plot")) types.push("Plot");
  if (cat.includes("villa")) types.push("Villa");
  if (cat.includes("apartment") || cat.includes("flat") || cat.includes("bhk")) {
    types.push("Apartment");
  }
  if (cat.includes("township")) types.push("Township");
  if (cat.includes("commercial")) types.push("Commercial");
  if (types.length === 0 && category) types.push(category);
  return types;
}

function parsePriceNumberCr(priceStr, fallback = 0) {
  if (typeof priceStr === "number" && !Number.isNaN(priceStr)) return priceStr;
  const text = String(priceStr || "");
  const crMatch = text.match(/([\d.]+)\s*cr/i);
  if (crMatch) return Number(crMatch[1]);
  const lakhMatch = text.match(/([\d.]+)\s*lakh/i);
  if (lakhMatch) return Number((Number(lakhMatch[1]) / 100).toFixed(2));
  return Number(fallback) || 0;
}

function normalizePropertyPayload(body, existing = null) {
  const name = String(body.name ?? existing?.name ?? "").trim();
  const city = String(body.city ?? existing?.city ?? "").trim();
  const locality = String(body.locality ?? existing?.locality ?? "").trim();
  const fullAddress = String(body.fullAddress ?? existing?.fullAddress ?? "").trim();
  const location =
    String(body.location ?? "").trim() ||
    [locality, city].filter(Boolean).join(", ") ||
    existing?.location ||
    "";

  const category = String(body.category ?? existing?.category ?? "Residential Plots").trim();
  const listingType = String(body.listingType ?? existing?.listingType ?? "Buy").trim();
  const price = String(body.price ?? existing?.price ?? "").trim();
  const developer = String(body.developer ?? existing?.developer ?? "Trinetra Realty").trim();
  const subtitle = String(
    body.subtitle ?? existing?.subtitle ?? `${category} in ${location || city}`
  ).trim();

  const images = Array.isArray(body.images)
    ? body.images.map((u) => String(u).trim()).filter(Boolean)
    : existing?.images || [];
  const mainImage = String(body.image ?? "").trim() || images[0] || existing?.image || "";
  const finalImages = images.length > 0 ? images : mainImage ? [mainImage] : [];
  if (mainImage && !finalImages.includes(mainImage)) {
    finalImages.unshift(mainImage);
  }

  const highlights = Array.isArray(body.highlights)
    ? body.highlights.map((x) => String(x).trim()).filter(Boolean)
    : typeof body.highlights === "string"
      ? body.highlights
          .split(",")
          .map((x) => x.trim())
          .filter(Boolean)
      : existing?.highlights || [];

  const locationAdvantages = Array.isArray(body.locationAdvantages)
    ? body.locationAdvantages.map((x) => String(x).trim()).filter(Boolean)
    : typeof body.locationAdvantages === "string"
      ? body.locationAdvantages
          .split("\n")
          .map((x) => x.trim())
          .filter(Boolean)
      : existing?.locationAdvantages || [];

  const area = String(body.area ?? existing?.area ?? "").trim();
  const projectArea = String(body.projectArea ?? existing?.projectArea ?? "").trim();
  const bedrooms = String(body.bedrooms ?? existing?.bedrooms ?? "").trim();
  const bathrooms = String(body.bathrooms ?? existing?.bathrooms ?? "").trim();
  const furnishingStatus = String(
    body.furnishingStatus ?? existing?.furnishingStatus ?? ""
  ).trim();
  const rera = String(body.rera ?? existing?.rera ?? "RERA Verification Available on Request").trim();

  const specs = Array.isArray(body.specs) && body.specs.length > 0
    ? body.specs
    : existing?.specs?.length
      ? existing.specs
      : [
          developer ? { label: "Developer", value: developer } : null,
          location ? { label: "Location", value: location } : null,
          area ? { label: "Area / Size", value: area } : null,
          bedrooms ? { label: "Bedrooms", value: bedrooms } : null,
          furnishingStatus ? { label: "Furnishing", value: furnishingStatus } : null,
          rera ? { label: "RERA", value: rera } : null,
        ].filter(Boolean);

  const priceNumericCr =
    body.priceNumericCr !== undefined && body.priceNumericCr !== ""
      ? Number(body.priceNumericCr)
      : parsePriceNumberCr(price, existing?.priceNumericCr || 0);

  const priceMaxCr =
    body.priceMaxCr !== undefined && body.priceMaxCr !== ""
      ? Number(body.priceMaxCr)
      : Math.max(priceNumericCr, Number(existing?.priceMaxCr || priceNumericCr));

  const availabilityStatus = String(
    body.availabilityStatus ?? existing?.availabilityStatus ?? "Active"
  ).trim();

  const isAvailable =
    body.isAvailable !== undefined
      ? Boolean(body.isAvailable)
      : availabilityStatus === "Active";

  const statusLabel = String(
    body.status ?? existing?.status ?? (listingType === "Rent" ? `For Rent · ${category}` : category)
  ).trim();

  const shortDescription = String(
    body.shortDescription ?? existing?.shortDescription ?? ""
  ).trim();
  const fullDescription = String(
    body.fullDescription ?? existing?.fullDescription ?? shortDescription
  ).trim();

  return {
    name,
    subtitle,
    developer,
    city,
    locality,
    location,
    fullAddress: fullAddress || location,
    category,
    listingType,
    searchTypes: inferSearchTypes(category, body.searchTypes),
    status: statusLabel,
    availabilityStatus,
    isAvailable,
    featured:
      body.featured !== undefined ? Boolean(body.featured) : Boolean(existing?.featured),
    price,
    priceNumericCr,
    priceMaxCr,
    priceNote: String(
      body.priceNote ??
        existing?.priceNote ??
        "Indicative listing; contact Trinetra Realty for latest inventory & pricing."
    ).trim(),
    area,
    projectArea,
    bedrooms,
    bathrooms,
    furnishingStatus,
    totalUnitsLabel: String(
      body.totalUnitsLabel ?? existing?.totalUnitsLabel ?? "Availability"
    ).trim(),
    totalUnitsValue: String(
      body.totalUnitsValue ?? existing?.totalUnitsValue ?? (bedrooms || category)
    ).trim(),
    rera,
    image: mainImage,
    images: finalImages,
    shortDescription: shortDescription || fullDescription.slice(0, 180),
    fullDescription: fullDescription || shortDescription,
    highlights,
    locationAdvantages,
    specs,
  };
}

function buildCookieHeader(token, maxAgeSeconds) {
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${maxAgeSeconds}`,
  ];
  return parts.join("; ");
}

const server = http.createServer(async (req, res) => {
  setCorsHeaders(req, res);

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  const parsedUrl = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
  const pathname = parsedUrl.pathname;

  try {
    // Serve uploaded files
    if (req.method === "GET" && pathname.startsWith("/uploads/")) {
      const requestedFile = path.basename(decodeURIComponent(pathname.slice("/uploads/".length)));
      const filePath = path.join(UPLOADS_DIR, requestedFile);
      if (!filePath.startsWith(UPLOADS_DIR) || !fs.existsSync(filePath)) {
        sendJson(res, 404, { error: "Image not found" });
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, {
        "Content-Type": MIME_TYPES[ext] || "application/octet-stream",
        "Cache-Control": "public, max-age=31536000",
      });
      fs.createReadStream(filePath).pipe(res);
      return;
    }

    // Health check
    if (req.method === "GET" && pathname === "/api/health") {
      sendJson(res, 200, { status: "ok", timestamp: new Date().toISOString() });
      return;
    }

    // =============================
    // PUBLIC AUTHENTICATION ROUTES
    // =============================
    if (req.method === "POST" && pathname === "/api/auth/login") {
      const body = await readJsonBody(req);
      const identifier = String(body.identifier || body.email || body.username || "").trim().toLowerCase();
      const password = String(body.password || "");

      if (!identifier || !password) {
        sendJson(res, 400, { error: "Email/username and password are required." });
        return;
      }

      const admin = db
        .prepare("SELECT * FROM admins WHERE lower(email) = ? OR lower(username) = ?")
        .get(identifier, identifier);

      if (!admin || !verifyPassword(password, admin.password_hash, admin.password_salt)) {
        sendJson(res, 401, { error: "Invalid credentials. Please check your email/username and password." });
        return;
      }

      const token = signToken({ id: admin.id, username: admin.username, email: admin.email });
      const safeAdmin = {
        id: admin.id,
        username: admin.username,
        email: admin.email,
        fullName: admin.full_name,
        phone: admin.phone,
        role: admin.role,
      };

      sendJson(
        res,
        200,
        { token, admin: safeAdmin },
        { "Set-Cookie": buildCookieHeader(token, 60 * 60 * 24 * 7) }
      );
      return;
    }

    if (req.method === "POST" && pathname === "/api/auth/logout") {
      sendJson(
        res,
        200,
        { message: "Logged out successfully" },
        { "Set-Cookie": buildCookieHeader("", 0) }
      );
      return;
    }

    if (req.method === "GET" && pathname === "/api/auth/me") {
      const admin = getAuthenticatedAdmin(req);
      if (!admin) {
        sendJson(res, 401, { error: "Authentication required" });
        return;
      }
      sendJson(res, 200, {
        admin: {
          id: admin.id,
          username: admin.username,
          email: admin.email,
          fullName: admin.full_name,
          phone: admin.phone,
          role: admin.role,
          createdAt: admin.created_at,
        },
      });
      return;
    }

    if (req.method === "PUT" && pathname === "/api/auth/profile") {
      const admin = getAuthenticatedAdmin(req);
      if (!admin) {
        sendJson(res, 401, { error: "Authentication required" });
        return;
      }
      const body = await readJsonBody(req);
      const fullName = String(body.fullName || admin.full_name).trim();
      const email = String(body.email || admin.email).trim().toLowerCase();
      const username = String(body.username || admin.username).trim().toLowerCase();
      const phone = String(body.phone ?? admin.phone ?? "").trim();

      if (!fullName || !email || !username) {
        sendJson(res, 400, { error: "Full name, username, and email are required." });
        return;
      }

      const duplicate = db
        .prepare("SELECT id FROM admins WHERE (lower(email) = ? OR lower(username) = ?) AND id != ?")
        .get(email, username, admin.id);
      if (duplicate) {
        sendJson(res, 409, { error: "Another admin account already uses that email or username." });
        return;
      }

      db.prepare(
        "UPDATE admins SET full_name = ?, email = ?, username = ?, phone = ?, updated_at = datetime('now') WHERE id = ?"
      ).run(fullName, email, username, phone, admin.id);

      const updated = db
        .prepare("SELECT id, username, email, full_name, phone, role FROM admins WHERE id = ?")
        .get(admin.id);

      sendJson(res, 200, {
        message: "Profile updated successfully",
        admin: {
          id: updated.id,
          username: updated.username,
          email: updated.email,
          fullName: updated.full_name,
          phone: updated.phone,
          role: updated.role,
        },
      });
      return;
    }

    if (req.method === "PUT" && pathname === "/api/auth/password") {
      const admin = getAuthenticatedAdmin(req);
      if (!admin) {
        sendJson(res, 401, { error: "Authentication required" });
        return;
      }
      const body = await readJsonBody(req);
      const currentPassword = String(body.currentPassword || "");
      const newPassword = String(body.newPassword || "");

      if (!currentPassword || newPassword.length < 6) {
        sendJson(res, 400, {
          error: "Current password and a new password (at least 6 characters) are required.",
        });
        return;
      }

      const fullAdmin = db.prepare("SELECT * FROM admins WHERE id = ?").get(admin.id);
      if (!verifyPassword(currentPassword, fullAdmin.password_hash, fullAdmin.password_salt)) {
        sendJson(res, 400, { error: "Current password is incorrect." });
        return;
      }

      const { hash, salt } = hashPassword(newPassword);
      db.prepare(
        "UPDATE admins SET password_hash = ?, password_salt = ?, updated_at = datetime('now') WHERE id = ?"
      ).run(hash, salt, admin.id);

      sendJson(res, 200, { message: "Password changed successfully." });
      return;
    }

    // =============================
    // PUBLIC & ADMIN PROPERTIES ROUTES
    // =============================
    if (req.method === "GET" && pathname === "/api/properties/locations") {
      const q = (parsedUrl.searchParams.get("q") || "").trim().toLowerCase();
      const rows = db
        .prepare(
          "SELECT id, name, developer, city, locality, location, category FROM properties WHERE is_available = 1 AND availability_status = 'Active'"
        )
        .all();

      const suggestionMap = new Map();

      const addSuggestion = (label, type, subtitle, filterValue) => {
        if (!label) return;
        const key = `${type}:${label.toLowerCase()}`;
        if (!suggestionMap.has(key)) {
          suggestionMap.set(key, { label, type, subtitle, filterValue, count: 1 });
        } else {
          suggestionMap.get(key).count += 1;
        }
      };

      for (const row of rows) {
        addSuggestion(row.city, "City", "Explore properties in city", row.city);
        if (row.locality) {
          addSuggestion(
            row.locality,
            "Locality",
            `${row.city} · Micro-market`,
            row.locality
          );
        }
        addSuggestion(row.name, "Project", `${row.location} · ${row.developer}`, row.name);
      }

      let suggestions = Array.from(suggestionMap.values());
      if (q) {
        suggestions = suggestions.filter(
          (s) =>
            s.label.toLowerCase().includes(q) ||
            s.subtitle.toLowerCase().includes(q) ||
            s.filterValue.toLowerCase().includes(q)
        );
      }

      // Sort cities first, then localities, then projects
      const order = { City: 0, Locality: 1, Project: 2 };
      suggestions.sort((a, b) => order[a.type] - order[b.type] || b.count - a.count);

      sendJson(res, 200, { suggestions: suggestions.slice(0, 12) });
      return;
    }

    if (req.method === "GET" && pathname === "/api/properties") {
      const includeAll = parsedUrl.searchParams.get("includeAll") === "true";
      const admin = includeAll ? getAuthenticatedAdmin(req) : null;

      let rows = db
        .prepare("SELECT * FROM properties ORDER BY featured DESC, created_at DESC")
        .all();

      if (!admin) {
        rows = rows.filter(
          (r) => Number(r.is_available) === 1 && r.availability_status === "Active"
        );
      }

      let items = rows.map(serializeProperty);

      const q = (parsedUrl.searchParams.get("q") || parsedUrl.searchParams.get("location") || "")
        .trim()
        .toLowerCase();
      const city = (parsedUrl.searchParams.get("city") || "").trim().toLowerCase();
      const listingType = (parsedUrl.searchParams.get("listingType") || "").trim().toLowerCase();
      const type = (parsedUrl.searchParams.get("type") || "").trim().toLowerCase();
      const budget = (parsedUrl.searchParams.get("budget") || "").trim();
      const availabilityStatus = (
        parsedUrl.searchParams.get("availabilityStatus") || ""
      ).trim();
      const featured = parsedUrl.searchParams.get("featured");

      if (q) {
        items = items.filter((p) => {
          const hay =
            `${p.name} ${p.developer} ${p.city} ${p.locality} ${p.location} ${p.fullAddress} ${p.category} ${p.rera}`.toLowerCase();
          return hay.includes(q);
        });
      }

      if (city && city !== "all") {
        items = items.filter((p) => p.city.toLowerCase() === city);
      }

      if (listingType && listingType !== "all") {
        items = items.filter((p) => p.listingType.toLowerCase() === listingType);
      }

      if (type && type !== "all") {
        items = items.filter(
          (p) =>
            p.searchTypes.some((t) => t.toLowerCase() === type) ||
            p.category.toLowerCase().includes(type)
        );
      }

      if (budget === "under-1.2") {
        items = items.filter((p) => p.priceNumericCr <= 1.25);
      } else if (budget === "1.2-2.5") {
        items = items.filter((p) => p.priceMaxCr >= 1.2 && p.priceNumericCr <= 2.55);
      } else if (budget === "above-2.5") {
        items = items.filter((p) => p.priceMaxCr >= 2.5);
      }

      if (availabilityStatus && availabilityStatus !== "All") {
        items = items.filter((p) => p.availabilityStatus === availabilityStatus);
      }

      if (featured === "true") {
        items = items.filter((p) => p.featured);
      }

      sendJson(res, 200, { properties: items, total: items.length });
      return;
    }

    if (
      req.method === "GET" &&
      pathname.startsWith("/api/properties/") &&
      pathname.split("/").length === 4
    ) {
      const idOrSlug = decodeURIComponent(pathname.split("/")[3]);
      const row = db
        .prepare("SELECT * FROM properties WHERE id = ? OR slug = ?")
        .get(idOrSlug, idOrSlug);

      if (!row) {
        sendJson(res, 404, { error: "Property not found" });
        return;
      }

      const property = serializeProperty(row);
      const relatedRows = db
        .prepare(
          "SELECT * FROM properties WHERE id != ? AND is_available = 1 AND availability_status = 'Active' ORDER BY CASE WHEN city = ? THEN 0 ELSE 1 END, featured DESC LIMIT 6"
        )
        .all(property.id, property.city);

      sendJson(res, 200, {
        property,
        related: relatedRows.map(serializeProperty),
      });
      return;
    }

    if (req.method === "POST" && pathname === "/api/properties") {
      const admin = getAuthenticatedAdmin(req);
      if (!admin) {
        sendJson(res, 401, { error: "Authentication required" });
        return;
      }

      const body = await readJsonBody(req);
      const data = normalizePropertyPayload(body);

      if (!data.name || !data.city || !data.price || !data.category || !data.shortDescription) {
        sendJson(res, 400, {
          error: "Property title, city, category, price, and description are required.",
        });
        return;
      }

      const baseSlug = slugify(data.name) || `property-${Date.now()}`;
      let uniqueSlug = baseSlug;
      let counter = 1;
      while (
        db.prepare("SELECT id FROM properties WHERE id = ? OR slug = ?").get(uniqueSlug, uniqueSlug)
      ) {
        uniqueSlug = `${baseSlug}-${counter++}`;
      }

      db.prepare(`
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
      `).run(
        uniqueSlug,
        uniqueSlug,
        data.name,
        data.subtitle,
        data.developer,
        data.city,
        data.locality,
        data.location,
        data.fullAddress,
        data.category,
        data.listingType,
        JSON.stringify(data.searchTypes),
        data.status,
        data.availabilityStatus,
        data.isAvailable ? 1 : 0,
        data.featured ? 1 : 0,
        data.price,
        data.priceNumericCr,
        data.priceMaxCr,
        data.priceNote,
        data.area,
        data.projectArea,
        data.bedrooms,
        data.bathrooms,
        data.furnishingStatus,
        data.totalUnitsLabel,
        data.totalUnitsValue,
        data.rera,
        data.image,
        JSON.stringify(data.images),
        data.shortDescription,
        data.fullDescription,
        JSON.stringify(data.highlights),
        JSON.stringify(data.locationAdvantages),
        JSON.stringify(data.specs)
      );

      const created = serializeProperty(
        db.prepare("SELECT * FROM properties WHERE id = ?").get(uniqueSlug)
      );
      sendJson(res, 201, { property: created, message: "Property created successfully." });
      return;
    }

    if (
      req.method === "PUT" &&
      pathname.startsWith("/api/properties/") &&
      pathname.split("/").length === 4
    ) {
      const admin = getAuthenticatedAdmin(req);
      if (!admin) {
        sendJson(res, 401, { error: "Authentication required" });
        return;
      }

      const id = decodeURIComponent(pathname.split("/")[3]);
      const existingRow = db.prepare("SELECT * FROM properties WHERE id = ?").get(id);
      if (!existingRow) {
        sendJson(res, 404, { error: "Property not found" });
        return;
      }

      const existing = serializeProperty(existingRow);
      const body = await readJsonBody(req);
      const data = normalizePropertyPayload(body, existing);

      if (!data.name || !data.city || !data.price || !data.category) {
        sendJson(res, 400, {
          error: "Property title, city, category, and price are required.",
        });
        return;
      }

      db.prepare(`
        UPDATE properties SET
          name = ?, subtitle = ?, developer = ?, city = ?, locality = ?, location = ?,
          full_address = ?, category = ?, listing_type = ?, search_types_json = ?,
          status = ?, availability_status = ?, is_available = ?, featured = ?,
          price = ?, price_numeric_cr = ?, price_max_cr = ?, price_note = ?,
          area = ?, project_area = ?, bedrooms = ?, bathrooms = ?, furnishing_status = ?,
          total_units_label = ?, total_units_value = ?, rera = ?, image = ?, images_json = ?,
          short_description = ?, full_description = ?, highlights_json = ?,
          location_advantages_json = ?, specs_json = ?, updated_at = datetime('now')
        WHERE id = ?
      `).run(
        data.name,
        data.subtitle,
        data.developer,
        data.city,
        data.locality,
        data.location,
        data.fullAddress,
        data.category,
        data.listingType,
        JSON.stringify(data.searchTypes),
        data.status,
        data.availabilityStatus,
        data.isAvailable ? 1 : 0,
        data.featured ? 1 : 0,
        data.price,
        data.priceNumericCr,
        data.priceMaxCr,
        data.priceNote,
        data.area,
        data.projectArea,
        data.bedrooms,
        data.bathrooms,
        data.furnishingStatus,
        data.totalUnitsLabel,
        data.totalUnitsValue,
        data.rera,
        data.image,
        JSON.stringify(data.images),
        data.shortDescription,
        data.fullDescription,
        JSON.stringify(data.highlights),
        JSON.stringify(data.locationAdvantages),
        JSON.stringify(data.specs),
        id
      );

      const updated = serializeProperty(
        db.prepare("SELECT * FROM properties WHERE id = ?").get(id)
      );
      sendJson(res, 200, { property: updated, message: "Property updated successfully." });
      return;
    }

    if (
      req.method === "PATCH" &&
      pathname.startsWith("/api/properties/") &&
      pathname.endsWith("/status")
    ) {
      const admin = getAuthenticatedAdmin(req);
      if (!admin) {
        sendJson(res, 401, { error: "Authentication required" });
        return;
      }

      const id = decodeURIComponent(pathname.split("/")[3]);
      const existing = db.prepare("SELECT * FROM properties WHERE id = ?").get(id);
      if (!existing) {
        sendJson(res, 404, { error: "Property not found" });
        return;
      }

      const body = await readJsonBody(req);
      const nextAvailabilityStatus = body.availabilityStatus ?? existing.availability_status;
      const nextIsAvailable =
        body.isAvailable !== undefined
          ? body.isAvailable
            ? 1
            : 0
          : body.availabilityStatus !== undefined
            ? body.availabilityStatus === "Active"
              ? 1
              : 0
            : existing.is_available;
      const nextFeatured =
        body.featured !== undefined ? (body.featured ? 1 : 0) : existing.featured;

      db.prepare(
        "UPDATE properties SET availability_status = ?, is_available = ?, featured = ?, updated_at = datetime('now') WHERE id = ?"
      ).run(nextAvailabilityStatus, nextIsAvailable, nextFeatured, id);

      const updated = serializeProperty(
        db.prepare("SELECT * FROM properties WHERE id = ?").get(id)
      );
      sendJson(res, 200, { property: updated, message: "Property status updated." });
      return;
    }

    if (
      req.method === "DELETE" &&
      pathname.startsWith("/api/properties/") &&
      pathname.split("/").length === 4
    ) {
      const admin = getAuthenticatedAdmin(req);
      if (!admin) {
        sendJson(res, 401, { error: "Authentication required" });
        return;
      }

      const id = decodeURIComponent(pathname.split("/")[3]);
      const existing = db.prepare("SELECT id FROM properties WHERE id = ?").get(id);
      if (!existing) {
        sendJson(res, 404, { error: "Property not found" });
        return;
      }

      db.prepare("DELETE FROM properties WHERE id = ?").run(id);
      sendJson(res, 200, { message: "Property deleted successfully." });
      return;
    }

    // =============================
    // IMAGE UPLOAD ROUTE
    // =============================
    if (req.method === "POST" && pathname === "/api/upload") {
      const admin = getAuthenticatedAdmin(req);
      if (!admin) {
        sendJson(res, 401, { error: "Authentication required" });
        return;
      }

      const files = await parseMultipartUploads(req, UPLOADS_DIR);
      if (files.length === 0) {
        sendJson(res, 400, { error: "No image files were uploaded." });
        return;
      }
      sendJson(res, 201, {
        files,
        urls: files.map((f) => f.url),
      });
      return;
    }

    // =============================
    // TESTIMONIALS ROUTE
    // =============================
    if (req.method === "GET" && pathname === "/api/testimonials") {
      const rows = db.prepare("SELECT * FROM testimonials ORDER BY id ASC").all();
      sendJson(res, 200, { testimonials: rows });
      return;
    }

    // =============================
    // ENQUIRIES ROUTES
    // =============================
    if (req.method === "POST" && pathname === "/api/enquiries") {
      const body = await readJsonBody(req);
      const name = String(body.name || "").trim();
      const phone = String(body.phone || "").trim();
      const email = String(body.email || "").trim();
      const propertyId = String(body.propertyId || "").trim();
      const propertyName = String(body.propertyName || "General Enquiry").trim();
      const message = String(body.message || "").trim();
      const source = String(body.source || "Website Contact Form").trim();

      if (!name || !phone) {
        sendJson(res, 400, { error: "Name and phone number are required." });
        return;
      }

      const result = db
        .prepare(`
          INSERT INTO enquiries (name, phone, email, property_id, property_name, message, source)
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `)
        .run(name, phone, email, propertyId, propertyName, message, source);

      const created = db
        .prepare("SELECT * FROM enquiries WHERE id = ?")
        .get(result.lastInsertRowid);

      sendJson(res, 201, {
        enquiry: created,
        message: "Enquiry submitted successfully.",
      });
      return;
    }

    if (req.method === "GET" && pathname === "/api/enquiries") {
      const admin = getAuthenticatedAdmin(req);
      if (!admin) {
        sendJson(res, 401, { error: "Authentication required" });
        return;
      }

      const status = (parsedUrl.searchParams.get("status") || "").trim();
      const q = (parsedUrl.searchParams.get("q") || "").trim().toLowerCase();

      let rows = db.prepare("SELECT * FROM enquiries ORDER BY created_at DESC, id DESC").all();

      if (status && status !== "All") {
        rows = rows.filter((r) => r.status === status);
      }

      if (q) {
        rows = rows.filter((r) =>
          `${r.name} ${r.phone} ${r.email} ${r.property_name} ${r.message}`
            .toLowerCase()
            .includes(q)
        );
      }

      sendJson(res, 200, { enquiries: rows, total: rows.length });
      return;
    }

    if (
      req.method === "PATCH" &&
      pathname.startsWith("/api/enquiries/") &&
      pathname.split("/").length === 4
    ) {
      const admin = getAuthenticatedAdmin(req);
      if (!admin) {
        sendJson(res, 401, { error: "Authentication required" });
        return;
      }

      const id = Number(pathname.split("/")[3]);
      const existing = db.prepare("SELECT * FROM enquiries WHERE id = ?").get(id);
      if (!existing) {
        sendJson(res, 404, { error: "Enquiry not found" });
        return;
      }

      const body = await readJsonBody(req);
      const nextStatus = String(body.status ?? existing.status).trim();
      const nextNotes = String(body.adminNotes ?? body.admin_notes ?? existing.admin_notes ?? "").trim();

      db.prepare(
        "UPDATE enquiries SET status = ?, admin_notes = ?, updated_at = datetime('now') WHERE id = ?"
      ).run(nextStatus, nextNotes, id);

      const updated = db.prepare("SELECT * FROM enquiries WHERE id = ?").get(id);
      sendJson(res, 200, { enquiry: updated, message: "Enquiry updated." });
      return;
    }

    if (
      req.method === "DELETE" &&
      pathname.startsWith("/api/enquiries/") &&
      pathname.split("/").length === 4
    ) {
      const admin = getAuthenticatedAdmin(req);
      if (!admin) {
        sendJson(res, 401, { error: "Authentication required" });
        return;
      }

      const id = Number(pathname.split("/")[3]);
      const existing = db.prepare("SELECT id FROM enquiries WHERE id = ?").get(id);
      if (!existing) {
        sendJson(res, 404, { error: "Enquiry not found" });
        return;
      }

      db.prepare("DELETE FROM enquiries WHERE id = ?").run(id);
      sendJson(res, 200, { message: "Enquiry deleted successfully." });
      return;
    }

    // =============================
    // NEWSLETTER ROUTE
    // =============================
    if (req.method === "POST" && pathname === "/api/newsletter") {
      const body = await readJsonBody(req);
      const email = String(body.email || "").trim().toLowerCase();
      if (!email || !email.includes("@")) {
        sendJson(res, 400, { error: "Valid email is required." });
        return;
      }
      db.prepare(
        "INSERT OR IGNORE INTO newsletter_subscribers (email) VALUES (?)"
      ).run(email);
      sendJson(res, 201, { message: "Subscribed to Trinetra Realty updates!" });
      return;
    }

    // =============================
    // ADMIN DASHBOARD STATS ROUTE
    // =============================
    if (req.method === "GET" && pathname === "/api/admin/dashboard") {
      const admin = getAuthenticatedAdmin(req);
      if (!admin) {
        sendJson(res, 401, { error: "Authentication required" });
        return;
      }

      const totalProperties = db.prepare("SELECT COUNT(*) AS cnt FROM properties").get().cnt;
      const activeProperties = db
        .prepare("SELECT COUNT(*) AS cnt FROM properties WHERE availability_status = 'Active'")
        .get().cnt;
      const soldProperties = db
        .prepare("SELECT COUNT(*) AS cnt FROM properties WHERE availability_status = 'Sold'")
        .get().cnt;
      const rentedProperties = db
        .prepare("SELECT COUNT(*) AS cnt FROM properties WHERE availability_status = 'Rented'")
        .get().cnt;
      const featuredProperties = db
        .prepare("SELECT COUNT(*) AS cnt FROM properties WHERE featured = 1")
        .get().cnt;
      const totalEnquiries = db.prepare("SELECT COUNT(*) AS cnt FROM enquiries").get().cnt;
      const newEnquiries = db
        .prepare("SELECT COUNT(*) AS cnt FROM enquiries WHERE status = 'New'")
        .get().cnt;

      const recentProperties = db
        .prepare("SELECT * FROM properties ORDER BY updated_at DESC, created_at DESC LIMIT 5")
        .all()
        .map(serializeProperty);

      const recentEnquiries = db
        .prepare("SELECT * FROM enquiries ORDER BY created_at DESC, id DESC LIMIT 5")
        .all();

      sendJson(res, 200, {
        stats: {
          totalProperties,
          activeProperties,
          soldProperties,
          rentedProperties,
          featuredProperties,
          totalEnquiries,
          newEnquiries,
        },
        recentProperties,
        recentEnquiries,
      });
      return;
    }

    sendJson(res, 404, { error: "API endpoint not found" });
  } catch (err) {
    console.error("[API Error]", err);
    sendJson(res, 500, { error: err.message || "Internal server error" });
  }
});

server.listen(PORT, () => {
  console.log(`Trinetra Realty API server running on http://localhost:${PORT}`);
});
