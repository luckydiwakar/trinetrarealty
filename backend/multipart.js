import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const ALLOWED_IMAGE_EXT = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif"]);
const MIME_TO_EXT = {
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

export function parseMultipartUploads(req, uploadDir, maxBytes = 40 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const contentType = req.headers["content-type"] || "";
    const boundaryMatch = contentType.match(/boundary=(?:"([^"]+)"|([^;]+))/i);
    if (!boundaryMatch) {
      reject(new Error("Missing multipart boundary"));
      return;
    }

    const boundary = boundaryMatch[1] || boundaryMatch[2];
    const chunks = [];
    let totalBytes = 0;

    req.on("data", (chunk) => {
      totalBytes += chunk.length;
      if (totalBytes > maxBytes) {
        req.destroy();
        reject(new Error("Upload exceeds maximum allowed size (40MB)"));
        return;
      }
      chunks.push(chunk);
    });

    req.on("error", (err) => reject(err));

    req.on("end", () => {
      try {
        fs.mkdirSync(uploadDir, { recursive: true });
        const raw = Buffer.concat(chunks);
        const delimiter = Buffer.from(`--${boundary}`);
        const savedFiles = [];

        let offset = raw.indexOf(delimiter);
        while (offset !== -1) {
          const nextOffset = raw.indexOf(delimiter, offset + delimiter.length);
          if (nextOffset === -1) break;

          let part = raw.subarray(offset + delimiter.length, nextOffset);
          // Trim leading CRLF and trailing CRLF
          if (part.subarray(0, 2).equals(Buffer.from("\r\n"))) {
            part = part.subarray(2);
          }
          if (part.subarray(part.length - 2).equals(Buffer.from("\r\n"))) {
            part = part.subarray(0, part.length - 2);
          }

          const headerEnd = part.indexOf(Buffer.from("\r\n\r\n"));
          if (headerEnd !== -1) {
            const headersStr = part.subarray(0, headerEnd).toString("utf8");
            const body = part.subarray(headerEnd + 4);

            const filenameMatch = headersStr.match(/filename="([^"]*)"/i);
            const mimeMatch = headersStr.match(/Content-Type:\s*([^\r\n;]+)/i);

            if (filenameMatch && filenameMatch[1] && body.length > 0) {
              const originalName = path.basename(filenameMatch[1]);
              const mime = (mimeMatch ? mimeMatch[1] : "").trim().toLowerCase();
              let ext = path.extname(originalName).toLowerCase();
              if (!ALLOWED_IMAGE_EXT.has(ext) && MIME_TO_EXT[mime]) {
                ext = MIME_TO_EXT[mime];
              }

              if (!ALLOWED_IMAGE_EXT.has(ext)) {
                reject(new Error(`Unsupported file type for "${originalName}". Only JPG, PNG, WEBP, and GIF are allowed.`));
                return;
              }

              if (body.length > 10 * 1024 * 1024) {
                reject(new Error(`Image "${originalName}" exceeds 10MB limit.`));
                return;
              }

              const safeBase = originalName
                .replace(path.extname(originalName), "")
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, "-")
                .replace(/^-+|-+$/g, "")
                .slice(0, 40) || "property";

              const uniqueName = `${Date.now()}-${crypto.randomBytes(4).toString("hex")}-${safeBase}${ext}`;
              const destPath = path.join(uploadDir, uniqueName);
              fs.writeFileSync(destPath, body);

              savedFiles.push({
                filename: uniqueName,
                originalName,
                url: `/uploads/${uniqueName}`,
                size: body.length,
              });
            }
          }
          offset = nextOffset;
        }

        resolve(savedFiles);
      } catch (err) {
        reject(err);
      }
    });
  });
}
