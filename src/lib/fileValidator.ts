/**
 * VIFORGE 3D - Secure 3D Model & Image File Content Validator
 * Validates file sizes, extensions, MIME types, and binary magic bytes/signatures.
 * Does NOT trust browser-provided MIME types alone.
 */

export const MAX_MODEL_FILE_SIZE_BYTES = 100 * 1024 * 1024; // 100MB
export const MAX_IMAGE_FILE_SIZE_BYTES = 10 * 1024 * 1024;  // 10MB

export interface ValidationResult {
  valid: boolean;
  error?: string;
  detectedFormat: "stl" | "obj" | "3mf" | "jpeg" | "png" | "webp" | "unknown";
  fileCategory: "model" | "reference_image" | "document";
  isModel: boolean;
  mimeType: string;
}

const BLOCKED_EXTENSIONS = new Set([
  "exe", "dll", "bat", "cmd", "sh", "bin", "php", "phtml", "jsp", "asp", "aspx",
  "cgi", "pl", "py", "rb", "js", "mjs", "cjs", "ts", "html", "htm", "vbs", "ps1",
  "jar", "war", "reg", "msi", "scr", "com",
]);

export function validateUploadedFile(
  buffer: Buffer,
  originalFilename: string,
  declaredMimeType?: string,
  expectedCategory?: "model" | "reference_image"
): ValidationResult {
  if (!buffer || buffer.length === 0) {
    return {
      valid: false,
      error: "Uploaded file is empty (0 bytes).",
      detectedFormat: "unknown",
      fileCategory: "document",
      isModel: false,
      mimeType: "application/octet-stream",
    };
  }

  // 1. Sanitize & check extension
  const cleanName = originalFilename.trim();
  const extMatch = cleanName.match(/\.([a-zA-Z0-9]+)$/);
  const ext = extMatch ? extMatch[1].toLowerCase() : "";

  if (!ext) {
    return {
      valid: false,
      error: "File must have an explicit file extension (e.g. .stl, .obj, .3mf, .jpg, .png).",
      detectedFormat: "unknown",
      fileCategory: "document",
      isModel: false,
      mimeType: "application/octet-stream",
    };
  }

  if (BLOCKED_EXTENSIONS.has(ext)) {
    return {
      valid: false,
      error: `Security violation: File extension '.${ext}' is an executable or script type and is strictly forbidden.`,
      detectedFormat: "unknown",
      fileCategory: "document",
      isModel: false,
      mimeType: "application/octet-stream",
    };
  }

  // 2. Check 3D Model Formats (.stl, .obj, .3mf)
  if (["stl", "obj", "3mf"].includes(ext)) {
    if (expectedCategory === "reference_image") {
      return {
        valid: false,
        error: `Uploaded file '${cleanName}' is a 3D model, but an image file was expected.`,
        detectedFormat: "unknown",
        fileCategory: "model",
        isModel: true,
        mimeType: "model/stl",
      };
    }

    if (buffer.length > MAX_MODEL_FILE_SIZE_BYTES) {
      return {
        valid: false,
        error: `3D model file '${cleanName}' exceeds the 100MB maximum limit (${(buffer.length / (1024 * 1024)).toFixed(1)}MB).`,
        detectedFormat: "unknown",
        fileCategory: "model",
        isModel: true,
        mimeType: "application/octet-stream",
      };
    }

    // A. STL Validation (Binary or ASCII)
    if (ext === "stl") {
      const isStlValid = checkStlContent(buffer);
      if (!isStlValid) {
        return {
          valid: false,
          error: `File '${cleanName}' does not appear to be a valid ASCII or Binary STL 3D geometry file.`,
          detectedFormat: "unknown",
          fileCategory: "model",
          isModel: true,
          mimeType: "model/stl",
        };
      }
      return {
        valid: true,
        detectedFormat: "stl",
        fileCategory: "model",
        isModel: true,
        mimeType: "model/stl",
      };
    }

    // B. OBJ Validation (ASCII vertices, normals, faces)
    if (ext === "obj") {
      const isObjValid = checkObjContent(buffer);
      if (!isObjValid) {
        return {
          valid: false,
          error: `File '${cleanName}' is not a valid Wavefront OBJ 3D model (missing vertex 'v' definitions).`,
          detectedFormat: "unknown",
          fileCategory: "model",
          isModel: true,
          mimeType: "model/obj",
        };
      }
      return {
        valid: true,
        detectedFormat: "obj",
        fileCategory: "model",
        isModel: true,
        mimeType: "model/obj",
      };
    }

    // C. 3MF Validation (ZIP OPC package with PK header)
    if (ext === "3mf") {
      const is3mfValid = check3mfContent(buffer);
      if (!is3mfValid) {
        return {
          valid: false,
          error: `File '${cleanName}' is not a valid 3MF 3D Manufacturing Format package (invalid ZIP container signature).`,
          detectedFormat: "unknown",
          fileCategory: "model",
          isModel: true,
          mimeType: "model/3mf",
        };
      }
      return {
        valid: true,
        detectedFormat: "3mf",
        fileCategory: "model",
        isModel: true,
        mimeType: "model/3mf",
      };
    }
  }

  // 3. Check Reference Image Formats (.jpg, .jpeg, .png, .webp)
  if (["jpg", "jpeg", "png", "webp"].includes(ext)) {
    if (expectedCategory === "model") {
      return {
        valid: false,
        error: `Uploaded file '${cleanName}' is an image, but a 3D CAD model (.stl, .obj, .3mf) was expected.`,
        detectedFormat: "unknown",
        fileCategory: "reference_image",
        isModel: false,
        mimeType: "image/jpeg",
      };
    }

    if (buffer.length > MAX_IMAGE_FILE_SIZE_BYTES) {
      return {
        valid: false,
        error: `Reference image '${cleanName}' exceeds 10MB limit (${(buffer.length / (1024 * 1024)).toFixed(1)}MB).`,
        detectedFormat: "unknown",
        fileCategory: "reference_image",
        isModel: false,
        mimeType: "image/jpeg",
      };
    }

    // Check PNG signature
    if (
      ext === "png" &&
      buffer.length >= 8 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    ) {
      return {
        valid: true,
        detectedFormat: "png",
        fileCategory: "reference_image",
        isModel: false,
        mimeType: "image/png",
      };
    }

    // Check JPEG signature
    if (
      (ext === "jpg" || ext === "jpeg") &&
      buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff
    ) {
      return {
        valid: true,
        detectedFormat: "jpeg",
        fileCategory: "reference_image",
        isModel: false,
        mimeType: "image/jpeg",
      };
    }

    // Check WEBP signature: RIFF....WEBP
    if (
      ext === "webp" &&
      buffer.length >= 12 &&
      buffer.toString("ascii", 0, 4) === "RIFF" &&
      buffer.toString("ascii", 8, 12) === "WEBP"
    ) {
      return {
        valid: true,
        detectedFormat: "webp",
        fileCategory: "reference_image",
        isModel: false,
        mimeType: "image/webp",
      };
    }

    return {
      valid: false,
      error: `File '${cleanName}' has a .${ext} extension but its internal file header is corrupted or mismatched.`,
      detectedFormat: "unknown",
      fileCategory: "reference_image",
      isModel: false,
      mimeType: "application/octet-stream",
    };
  }

  // Any other extension
  return {
    valid: false,
    error: `Unsupported file type '.${ext}'. Allowed 3D models: .stl, .obj, .3mf. Allowed images: .png, .jpg, .webp.`,
    detectedFormat: "unknown",
    fileCategory: "document",
    isModel: false,
    mimeType: "application/octet-stream",
  };
}

/**
 * Checks if buffer matches valid ASCII or Binary STL structure.
 */
function checkStlContent(buf: Buffer): boolean {
  if (buf.length < 84) return false;

  // 1. Check Binary STL: Header (80 bytes) + uint32 triangle count (4 bytes)
  const triangleCount = buf.readUInt32LE(80);
  const expectedBinarySize = 84 + triangleCount * 50;

  // Exact binary match or valid triangle count ratio
  if (expectedBinarySize === buf.length) {
    return true;
  }

  // 2. Check ASCII STL: Starts with "solid" within first 80 characters
  const headerSample = buf.toString("utf-8", 0, Math.min(buf.length, 512)).toLowerCase().trim();
  if (headerSample.startsWith("solid") || headerSample.includes("facet normal")) {
    return true;
  }

  // If binary with extra metadata or non-standard padding, check if triangle count makes mathematical sense
  if (triangleCount > 0 && triangleCount < 100_000_000) {
    const minPossible = 84 + triangleCount * 50;
    if (buf.length >= minPossible) return true;
  }

  return false;
}

/**
 * Checks if buffer contains valid Wavefront OBJ plain text geometry.
 */
function checkObjContent(buf: Buffer): boolean {
  const sample = buf.toString("utf-8", 0, Math.min(buf.length, 4096));
  // Must contain vertex coordinate definitions "v x y z"
  const hasVertices = /(?:^|\n)\s*v\s+[-0-9.eE]+/m.test(sample);
  const hasCommentsOrFaces = /(?:^|\n)\s*(?:#|vn|vt|f|o|g|s)\s+/m.test(sample);

  return hasVertices || (sample.includes("# Wavefront") && hasCommentsOrFaces);
}

/**
 * Checks if buffer is a valid 3MF ZIP archive container (PK\x03\x04).
 */
function check3mfContent(buf: Buffer): boolean {
  if (buf.length < 30) return false;
  // Standard ZIP file signature: 0x50 0x4B 0x03 0x04
  return buf[0] === 0x50 && buf[1] === 0x4b && buf[2] === 0x03 && buf[3] === 0x04;
}

