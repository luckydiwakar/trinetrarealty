import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Binary } from "mongodb";
import {
  DB_NAME,
  getDb,
  getMongoUri,
  getNextSequence,
  serializeProperty,
} from "./db.js";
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
  const allowedList = (process.env.CORS_ORIGIN || process.env.FRONTEND_URL || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  if (origin) {
    if (allowedList.length === 0 || allowedList.includes("*") || allowedList.includes(origin)) {
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Vary", "Origin");
    }
  } else {
    res.setHeader("Access-Control-Allow-Origin", "*");
  }

  res.setHeader("Access-Control-Allow-Credentials", "true");
  res.setHeader(
    "Access-Control-Allow-Methods",
    "GET, POST, PUT, PATCH, DELETE, OPTIONS"
  );
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
}

function readJsonBody(req, maxBytes = 2 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    if (req.body && typeof req.body === "object" && !Buffer.isBuffer(req.body)) {
      resolve(req.body);
      return;
    }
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

async function getAuthenticatedAdmin(req, db) {
  const token = extractTokenFromRequest(req);
  const decoded = verifyToken(token);
  if (!decoded || !decoded.id) return null;

  const admin = await db.collection("admins").findOne(
    { id: Number(decoded.id) },
    {
      projection: {
        _id: 0,
        password_hash: 0,
        password_salt: 0,
      },
    }
  );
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

  const category = String(
    body.category ?? existing?.category ?? "Residential Plots"
  ).trim();
  const listingType = String(
    body.listingType ?? existing?.listingType ?? "Buy"
  ).trim();
  const price = String(body.price ?? existing?.price ?? "").trim();
  const developer = String(
    body.developer ?? existing?.developer ?? "Trinetra Realty"
  ).trim();
  const subtitle = String(
    body.subtitle ?? existing?.subtitle ?? `${category} in ${location || city}`
  ).trim();

  const images = Array.isArray(body.images)
    ? body.images.map((u) => String(u).trim()).filter(Boolean)
    : existing?.images || [];
  const mainImage =
    String(body.image ?? "").trim() || images[0] || existing?.image || "";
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
  const projectArea = String(
    body.projectArea ?? existing?.projectArea ?? ""
  ).trim();
  const bedrooms = String(body.bedrooms ?? existing?.bedrooms ?? "").trim();
  const bathrooms = String(body.bathrooms ?? existing?.bathrooms ?? "").trim();
  const furnishingStatus = String(
    body.furnishingStatus ?? existing?.furnishingStatus ?? ""
  ).trim();
  const rera = String(
    body.rera ?? existing?.rera ?? "RERA Verification Available on Request"
  ).trim();

  const specs =
    Array.isArray(body.specs) && body.specs.length > 0
      ? body.specs
      : existing?.specs?.length
        ? existing.specs
        : [
            developer ? { label: "Developer", value: developer } : null,
            location ? { label: "Location", value: location } : null,
            area ? { label: "Area / Size", value: area } : null,
            bedrooms ? { label: "Bedrooms", value: bedrooms } : null,
            furnishingStatus
              ? { label: "Furnishing", value: furnishingStatus }
              : null,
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
    body.status ??
      existing?.status ??
      (listingType === "Rent" ? `For Rent · ${category}` : category)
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
      body.featured !== undefined
        ? Boolean(body.featured)
        : Boolean(existing?.featured),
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

function buildCookieHeader(req, token, maxAgeSeconds) {
  const isHttps =
    req.headers["x-forwarded-proto"] === "https" ||
    Boolean(process.env.VERCEL) ||
    Boolean(process.env.RENDER);
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    "Path=/",
    "HttpOnly",
    isHttps ? "SameSite=None" : "SameSite=Lax",
    ...(isHttps ? ["Secure"] : []),
    `Max-Age=${maxAgeSeconds}`,
  ];
  return parts.join("; ");
}

export default async function handleRequest(req, res) {
  setCorsHeaders(req, res);

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  const parsedUrl = new URL(
    req.url || "/",
    `http://${req.headers.host || "localhost"}`
  );
  const pathname = parsedUrl.pathname;

  try {
    // Root & Health check
    if (req.method === "GET" && (pathname === "/" || pathname === "/api/health")) {
      const uriConfigured = Boolean(getMongoUri());
      let dbStatus = "not_configured";
      if (uriConfigured) {
        try {
          const db = await getDb();
          await db.command({ ping: 1 });
          dbStatus = "connected";
        } catch (err) {
          dbStatus = `error: ${err.message}`;
        }
      }
      sendJson(res, 200, {
        service: "Trinetra Realty API",
        status: dbStatus === "connected" ? "ok" : "degraded",
        database: dbStatus,
        dbName: DB_NAME,
        timestamp: new Date().toISOString(),
      });
      return;
    }

    const db = await getDb();

    // Serve uploaded images from MongoDB (with optional local disk fallback)
    if (req.method === "GET" && pathname.startsWith("/uploads/")) {
      const requestedFile = path.basename(
        decodeURIComponent(pathname.slice("/uploads/".length))
      );

      const uploadDoc = await db
        .collection("uploads")
        .findOne({ filename: requestedFile });

      if (uploadDoc?.data) {
        const buffer = Buffer.isBuffer(uploadDoc.data)
          ? uploadDoc.data
          : Buffer.from(uploadDoc.data.buffer || uploadDoc.data);
        res.writeHead(200, {
          "Content-Type": uploadDoc.contentType || "application/octet-stream",
          "Cache-Control": "public, max-age=31536000, immutable",
        });
        res.end(buffer);
        return;
      }

      const filePath = path.join(UPLOADS_DIR, requestedFile);
      if (filePath.startsWith(UPLOADS_DIR) && fs.existsSync(filePath)) {
        const ext = path.extname(filePath).toLowerCase();
        res.writeHead(200, {
          "Content-Type": MIME_TYPES[ext] || "application/octet-stream",
          "Cache-Control": "public, max-age=31536000",
        });
        fs.createReadStream(filePath).pipe(res);
        return;
      }

      sendJson(res, 404, { error: "Image not found" });
      return;
    }

    // =============================
    // AUTHENTICATION ROUTES
    // =============================
    if (req.method === "POST" && pathname === "/api/auth/login") {
      const body = await readJsonBody(req);
      const identifier = String(
        body.identifier || body.email || body.username || ""
      )
        .trim()
        .toLowerCase();
      const password = String(body.password || "");

      if (!identifier || !password) {
        sendJson(res, 400, {
          error: "Email/username and password are required.",
        });
        return;
      }

      const admin = await db.collection("admins").findOne({
        $or: [{ email: identifier }, { username: identifier }],
      });

      if (
        !admin ||
        !verifyPassword(password, admin.password_hash, admin.password_salt)
      ) {
        sendJson(res, 401, {
          error:
            "Invalid credentials. Please check your email/username and password.",
        });
        return;
      }

      const token = signToken({
        id: admin.id,
        username: admin.username,
        email: admin.email,
      });

      sendJson(
        res,
        200,
        {
          token,
          admin: {
            id: admin.id,
            username: admin.username,
            email: admin.email,
            fullName: admin.full_name,
            phone: admin.phone,
            role: admin.role,
          },
        },
        { "Set-Cookie": buildCookieHeader(req, token, 60 * 60 * 24 * 7) }
      );
      return;
    }

    if (req.method === "POST" && pathname === "/api/auth/logout") {
      sendJson(
        res,
        200,
        { message: "Logged out successfully" },
        { "Set-Cookie": buildCookieHeader(req, "", 0) }
      );
      return;
    }

    if (req.method === "GET" && pathname === "/api/auth/me") {
      const admin = await getAuthenticatedAdmin(req, db);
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
      const admin = await getAuthenticatedAdmin(req, db);
      if (!admin) {
        sendJson(res, 401, { error: "Authentication required" });
        return;
      }

      const body = await readJsonBody(req);
      const fullName = String(body.fullName || admin.full_name).trim();
      const email = String(body.email || admin.email).trim().toLowerCase();
      const username = String(body.username || admin.username)
        .trim()
        .toLowerCase();
      const phone = String(body.phone ?? admin.phone ?? "").trim();

      if (!fullName || !email || !username) {
        sendJson(res, 400, {
          error: "Full name, username, and email are required.",
        });
        return;
      }

      const duplicate = await db.collection("admins").findOne({
        id: { $ne: admin.id },
        $or: [{ email }, { username }],
      });

      if (duplicate) {
        sendJson(res, 409, {
          error: "Another admin account already uses that email or username.",
        });
        return;
      }

      const now = new Date().toISOString();
      await db.collection("admins").updateOne(
        { id: admin.id },
        {
          $set: {
            full_name: fullName,
            email,
            username,
            phone,
            updated_at: now,
          },
        }
      );

      sendJson(res, 200, {
        message: "Profile updated successfully",
        admin: {
          id: admin.id,
          username,
          email,
          fullName,
          phone,
          role: admin.role,
        },
      });
      return;
    }

    if (req.method === "PUT" && pathname === "/api/auth/password") {
      const admin = await getAuthenticatedAdmin(req, db);
      if (!admin) {
        sendJson(res, 401, { error: "Authentication required" });
        return;
      }

      const body = await readJsonBody(req);
      const currentPassword = String(body.currentPassword || "");
      const newPassword = String(body.newPassword || "");

      if (!currentPassword || newPassword.length < 6) {
        sendJson(res, 400, {
          error:
            "Current password and a new password (at least 6 characters) are required.",
        });
        return;
      }

      const fullAdmin = await db
        .collection("admins")
        .findOne({ id: admin.id });

      if (
        !fullAdmin ||
        !verifyPassword(
          currentPassword,
          fullAdmin.password_hash,
          fullAdmin.password_salt
        )
      ) {
        sendJson(res, 400, { error: "Current password is incorrect." });
        return;
      }

      const { hash, salt } = hashPassword(newPassword);
      await db.collection("admins").updateOne(
        { id: admin.id },
        {
          $set: {
            password_hash: hash,
            password_salt: salt,
            updated_at: new Date().toISOString(),
          },
        }
      );

      sendJson(res, 200, { message: "Password changed successfully." });
      return;
    }

    // =============================
    // PROPERTIES ROUTES
    // =============================
    if (req.method === "GET" && pathname === "/api/properties/locations") {
      const q = (parsedUrl.searchParams.get("q") || "").trim().toLowerCase();
      const rows = await db
        .collection("properties")
        .find(
          { isAvailable: true, availabilityStatus: "Active" },
          {
            projection: {
              _id: 0,
              id: 1,
              name: 1,
              developer: 1,
              city: 1,
              locality: 1,
              location: 1,
              category: 1,
            },
          }
        )
        .toArray();

      const suggestionMap = new Map();
      const addSuggestion = (label, type, subtitle, filterValue) => {
        if (!label) return;
        const key = `${type}:${label.toLowerCase()}`;
        if (!suggestionMap.has(key)) {
          suggestionMap.set(key, {
            label,
            type,
            subtitle,
            filterValue,
            count: 1,
          });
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
        addSuggestion(
          row.name,
          "Project",
          `${row.location} · ${row.developer}`,
          row.name
        );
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

      const order = { City: 0, Locality: 1, Project: 2 };
      suggestions.sort(
        (a, b) => order[a.type] - order[b.type] || b.count - a.count
      );

      sendJson(res, 200, { suggestions: suggestions.slice(0, 12) });
      return;
    }

    if (req.method === "GET" && pathname === "/api/properties") {
      const includeAll = parsedUrl.searchParams.get("includeAll") === "true";
      const admin = includeAll ? await getAuthenticatedAdmin(req, db) : null;

      const filter = admin
        ? {}
        : { isAvailable: true, availabilityStatus: "Active" };

      const rows = await db
        .collection("properties")
        .find(filter, { projection: { _id: 0 } })
        .sort({ featured: -1, createdAt: -1 })
        .toArray();

      let items = rows.map(serializeProperty);

      const q = (
        parsedUrl.searchParams.get("q") ||
        parsedUrl.searchParams.get("location") ||
        ""
      )
        .trim()
        .toLowerCase();
      const city = (parsedUrl.searchParams.get("city") || "")
        .trim()
        .toLowerCase();
      const listingType = (parsedUrl.searchParams.get("listingType") || "")
        .trim()
        .toLowerCase();
      const type = (parsedUrl.searchParams.get("type") || "")
        .trim()
        .toLowerCase();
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
        items = items.filter(
          (p) => p.listingType.toLowerCase() === listingType
        );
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
        items = items.filter(
          (p) => p.priceMaxCr >= 1.2 && p.priceNumericCr <= 2.55
        );
      } else if (budget === "above-2.5") {
        items = items.filter((p) => p.priceMaxCr >= 2.5);
      }

      if (availabilityStatus && availabilityStatus !== "All") {
        items = items.filter(
          (p) => p.availabilityStatus === availabilityStatus
        );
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
      const row = await db
        .collection("properties")
        .findOne(
          { $or: [{ id: idOrSlug }, { slug: idOrSlug }] },
          { projection: { _id: 0 } }
        );

      if (!row) {
        sendJson(res, 404, { error: "Property not found" });
        return;
      }

      const property = serializeProperty(row);
      const activeOthers = await db
        .collection("properties")
        .find(
          {
            id: { $ne: property.id },
            isAvailable: true,
            availabilityStatus: "Active",
          },
          { projection: { _id: 0 } }
        )
        .sort({ featured: -1, createdAt: -1 })
        .toArray();

      activeOthers.sort((a, b) => {
        const aMatch = a.city === property.city ? 0 : 1;
        const bMatch = b.city === property.city ? 0 : 1;
        if (aMatch !== bMatch) return aMatch - bMatch;
        return Number(Boolean(b.featured)) - Number(Boolean(a.featured));
      });

      sendJson(res, 200, {
        property,
        related: activeOthers.slice(0, 6).map(serializeProperty),
      });
      return;
    }

    if (req.method === "POST" && pathname === "/api/properties") {
      const admin = await getAuthenticatedAdmin(req, db);
      if (!admin) {
        sendJson(res, 401, { error: "Authentication required" });
        return;
      }

      const body = await readJsonBody(req);
      const data = normalizePropertyPayload(body);

      if (
        !data.name ||
        !data.city ||
        !data.price ||
        !data.category ||
        !data.shortDescription
      ) {
        sendJson(res, 400, {
          error:
            "Property title, city, category, price, and description are required.",
        });
        return;
      }

      const baseSlug = slugify(data.name) || `property-${Date.now()}`;
      let uniqueSlug = baseSlug;
      let counter = 1;
      while (
        await db
          .collection("properties")
          .findOne({ $or: [{ id: uniqueSlug }, { slug: uniqueSlug }] })
      ) {
        uniqueSlug = `${baseSlug}-${counter++}`;
      }

      const now = new Date().toISOString();
      const doc = {
        id: uniqueSlug,
        slug: uniqueSlug,
        ...data,
        createdAt: now,
        updatedAt: now,
      };

      await db.collection("properties").insertOne(doc);
      sendJson(res, 201, {
        property: serializeProperty(doc),
        message: "Property created successfully.",
      });
      return;
    }

    if (
      req.method === "PUT" &&
      pathname.startsWith("/api/properties/") &&
      pathname.split("/").length === 4
    ) {
      const admin = await getAuthenticatedAdmin(req, db);
      if (!admin) {
        sendJson(res, 401, { error: "Authentication required" });
        return;
      }

      const id = decodeURIComponent(pathname.split("/")[3]);
      const existingRow = await db
        .collection("properties")
        .findOne({ id }, { projection: { _id: 0 } });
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

      const now = new Date().toISOString();
      await db.collection("properties").updateOne(
        { id },
        {
          $set: {
            ...data,
            updatedAt: now,
          },
        }
      );

      const updatedDoc = await db
        .collection("properties")
        .findOne({ id }, { projection: { _id: 0 } });
      sendJson(res, 200, {
        property: serializeProperty(updatedDoc),
        message: "Property updated successfully.",
      });
      return;
    }

    if (
      req.method === "PATCH" &&
      pathname.startsWith("/api/properties/") &&
      pathname.endsWith("/status")
    ) {
      const admin = await getAuthenticatedAdmin(req, db);
      if (!admin) {
        sendJson(res, 401, { error: "Authentication required" });
        return;
      }

      const id = decodeURIComponent(pathname.split("/")[3]);
      const existing = await db
        .collection("properties")
        .findOne({ id }, { projection: { _id: 0 } });
      if (!existing) {
        sendJson(res, 404, { error: "Property not found" });
        return;
      }

      const body = await readJsonBody(req);
      const nextAvailabilityStatus =
        body.availabilityStatus ?? existing.availabilityStatus;
      const nextIsAvailable =
        body.isAvailable !== undefined
          ? Boolean(body.isAvailable)
          : body.availabilityStatus !== undefined
            ? body.availabilityStatus === "Active"
            : Boolean(existing.isAvailable);
      const nextFeatured =
        body.featured !== undefined
          ? Boolean(body.featured)
          : Boolean(existing.featured);

      await db.collection("properties").updateOne(
        { id },
        {
          $set: {
            availabilityStatus: nextAvailabilityStatus,
            isAvailable: nextIsAvailable,
            featured: nextFeatured,
            updatedAt: new Date().toISOString(),
          },
        }
      );

      const updatedDoc = await db
        .collection("properties")
        .findOne({ id }, { projection: { _id: 0 } });
      sendJson(res, 200, {
        property: serializeProperty(updatedDoc),
        message: "Property status updated.",
      });
      return;
    }

    if (
      req.method === "DELETE" &&
      pathname.startsWith("/api/properties/") &&
      pathname.split("/").length === 4
    ) {
      const admin = await getAuthenticatedAdmin(req, db);
      if (!admin) {
        sendJson(res, 401, { error: "Authentication required" });
        return;
      }

      const id = decodeURIComponent(pathname.split("/")[3]);
      const result = await db.collection("properties").deleteOne({ id });
      if (result.deletedCount === 0) {
        sendJson(res, 404, { error: "Property not found" });
        return;
      }

      sendJson(res, 200, { message: "Property deleted successfully." });
      return;
    }

    // =============================
    // IMAGE UPLOAD ROUTE (Stored in MongoDB trinetra.uploads)
    // =============================
    if (req.method === "POST" && pathname === "/api/upload") {
      const admin = await getAuthenticatedAdmin(req, db);
      if (!admin) {
        sendJson(res, 401, { error: "Authentication required" });
        return;
      }

      const files = await parseMultipartUploads(req);
      if (files.length === 0) {
        sendJson(res, 400, { error: "No image files were uploaded." });
        return;
      }

      const now = new Date().toISOString();
      await db.collection("uploads").insertMany(
        files.map((f) => ({
          filename: f.filename,
          originalName: f.originalName,
          contentType: f.contentType,
          size: f.size,
          data: new Binary(f.buffer),
          created_at: now,
        }))
      );

      const publicFiles = files.map((f) => ({
        filename: f.filename,
        originalName: f.originalName,
        url: f.url,
        size: f.size,
      }));

      sendJson(res, 201, {
        files: publicFiles,
        urls: publicFiles.map((f) => f.url),
      });
      return;
    }

    // =============================
    // TESTIMONIALS ROUTE
    // =============================
    if (req.method === "GET" && pathname === "/api/testimonials") {
      const rows = await db
        .collection("testimonials")
        .find({}, { projection: { _id: 0 } })
        .sort({ id: 1 })
        .toArray();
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

      const id = await getNextSequence(db, "enquiries");
      const now = new Date().toISOString();
      const doc = {
        id,
        name,
        phone,
        email,
        property_id: propertyId,
        property_name: propertyName,
        message,
        source,
        status: "New",
        admin_notes: "",
        created_at: now,
        updated_at: now,
      };

      await db.collection("enquiries").insertOne({ ...doc });
      sendJson(res, 201, {
        enquiry: doc,
        message: "Enquiry submitted successfully.",
      });
      return;
    }

    if (req.method === "GET" && pathname === "/api/enquiries") {
      const admin = await getAuthenticatedAdmin(req, db);
      if (!admin) {
        sendJson(res, 401, { error: "Authentication required" });
        return;
      }

      const status = (parsedUrl.searchParams.get("status") || "").trim();
      const q = (parsedUrl.searchParams.get("q") || "").trim().toLowerCase();

      let rows = await db
        .collection("enquiries")
        .find({}, { projection: { _id: 0 } })
        .sort({ created_at: -1, id: -1 })
        .toArray();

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
      const admin = await getAuthenticatedAdmin(req, db);
      if (!admin) {
        sendJson(res, 401, { error: "Authentication required" });
        return;
      }

      const id = Number(pathname.split("/")[3]);
      const existing = await db
        .collection("enquiries")
        .findOne({ id }, { projection: { _id: 0 } });
      if (!existing) {
        sendJson(res, 404, { error: "Enquiry not found" });
        return;
      }

      const body = await readJsonBody(req);
      const nextStatus = String(body.status ?? existing.status).trim();
      const nextNotes = String(
        body.adminNotes ?? body.admin_notes ?? existing.admin_notes ?? ""
      ).trim();

      await db.collection("enquiries").updateOne(
        { id },
        {
          $set: {
            status: nextStatus,
            admin_notes: nextNotes,
            updated_at: new Date().toISOString(),
          },
        }
      );

      const updated = await db
        .collection("enquiries")
        .findOne({ id }, { projection: { _id: 0 } });
      sendJson(res, 200, { enquiry: updated, message: "Enquiry updated." });
      return;
    }

    if (
      req.method === "DELETE" &&
      pathname.startsWith("/api/enquiries/") &&
      pathname.split("/").length === 4
    ) {
      const admin = await getAuthenticatedAdmin(req, db);
      if (!admin) {
        sendJson(res, 401, { error: "Authentication required" });
        return;
      }

      const id = Number(pathname.split("/")[3]);
      const result = await db.collection("enquiries").deleteOne({ id });
      if (result.deletedCount === 0) {
        sendJson(res, 404, { error: "Enquiry not found" });
        return;
      }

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
      await db.collection("newsletter_subscribers").updateOne(
        { email },
        { $setOnInsert: { email, created_at: new Date().toISOString() } },
        { upsert: true }
      );
      sendJson(res, 201, { message: "Subscribed to Trinetra Realty updates!" });
      return;
    }

    // =============================
    // ADMIN DASHBOARD STATS ROUTE
    // =============================
    if (req.method === "GET" && pathname === "/api/admin/dashboard") {
      const admin = await getAuthenticatedAdmin(req, db);
      if (!admin) {
        sendJson(res, 401, { error: "Authentication required" });
        return;
      }

      const [
        totalProperties,
        activeProperties,
        soldProperties,
        rentedProperties,
        featuredProperties,
        totalEnquiries,
        newEnquiries,
        recentPropDocs,
        recentEnquiries,
      ] = await Promise.all([
        db.collection("properties").countDocuments(),
        db
          .collection("properties")
          .countDocuments({ availabilityStatus: "Active" }),
        db
          .collection("properties")
          .countDocuments({ availabilityStatus: "Sold" }),
        db
          .collection("properties")
          .countDocuments({ availabilityStatus: "Rented" }),
        db.collection("properties").countDocuments({ featured: true }),
        db.collection("enquiries").countDocuments(),
        db.collection("enquiries").countDocuments({ status: "New" }),
        db
          .collection("properties")
          .find({}, { projection: { _id: 0 } })
          .sort({ updatedAt: -1, createdAt: -1 })
          .limit(5)
          .toArray(),
        db
          .collection("enquiries")
          .find({}, { projection: { _id: 0 } })
          .sort({ created_at: -1, id: -1 })
          .limit(5)
          .toArray(),
      ]);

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
        recentProperties: recentPropDocs.map(serializeProperty),
        recentEnquiries,
      });
      return;
    }

    sendJson(res, 404, { error: "API endpoint not found" });
  } catch (err) {
    console.error("[API Error]", err);
    sendJson(res, err.statusCode || 500, {
      error: err.message || "Internal server error",
    });
  }
}
