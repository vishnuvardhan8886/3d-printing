import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { checkIsAdmin } from "@/lib/auth";
import fs from "fs";
import path from "path";
import crypto from "crypto";

interface FileSignatureResult {
  valid: boolean;
  mime: string;
  ext: string;
  error?: string;
}

/**
 * Validates file binary header (magic numbers) and sanitizes SVGs to prevent
 * executable uploads, file disguise attacks, and Stored XSS.
 */
function detectAndValidateImageSignature(buffer: Buffer): FileSignatureResult {
  if (!buffer || buffer.length < 8) {
    return { valid: false, mime: "", ext: "", error: "File payload is empty or too small." };
  }

  // 1. JPEG: FF D8 FF
  if (buffer[0] === 0xFF && buffer[1] === 0xD8 && buffer[2] === 0xFF) {
    return { valid: true, mime: "image/jpeg", ext: "jpg" };
  }

  // 2. PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4E &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0D &&
    buffer[5] === 0x0A &&
    buffer[6] === 0x1A &&
    buffer[7] === 0x0A
  ) {
    return { valid: true, mime: "image/png", ext: "png" };
  }

  // 3. GIF: GIF87a or GIF89a
  if (
    buffer[0] === 0x47 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x38 &&
    (buffer[4] === 0x37 || buffer[4] === 0x39) &&
    buffer[5] === 0x61
  ) {
    return { valid: true, mime: "image/gif", ext: "gif" };
  }

  // 4. WEBP: "RIFF" at 0..3 and "WEBP" at 8..11
  if (
    buffer.length >= 12 &&
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50
  ) {
    return { valid: true, mime: "image/webp", ext: "webp" };
  }

  // 5. SVG: XML text validation with strict anti-XSS filtering
  const textHead = buffer.slice(0, Math.min(buffer.length, 1024)).toString("utf-8").trim().toLowerCase();
  if (textHead.includes("<svg") || textHead.startsWith("<?xml")) {
    const fullText = buffer.toString("utf-8").toLowerCase();
    
    // Disallow dangerous script tags, event handlers, and executable XML entities
    const dangerousPatterns = [
      /<script[\s>]/i,
      /<\/script>/i,
      /javascript:/i,
      /vbscript:/i,
      /data:text\/html/i,
      /on[a-z]+\s*=/i, // onload=, onerror=, onclick=, etc.
      /<!entity/i,     // XXE attacks
      /<!doctype/i,    // external DTD attacks
      /<iframe[\s>]/i,
      /<object[\s>]/i,
      /<embed[\s>]/i,
      /<foreignobject[\s>]/i,
    ];

    for (const pattern of dangerousPatterns) {
      if (pattern.test(fullText)) {
        return {
          valid: false,
          mime: "",
          ext: "",
          error: "Malicious or unsafe active content detected in SVG file.",
        };
      }
    }

    if (fullText.includes("<svg")) {
      return { valid: true, mime: "image/svg+xml", ext: "svg" };
    }
  }

  return {
    valid: false,
    mime: "",
    ext: "",
    error: "File content does not match any permitted image signature (JPEG, PNG, WEBP, GIF, SVG).",
  };
}

export async function POST(request: NextRequest) {
  try {
    // 1. Strict Server-Side Authorization
    const isAdmin = await checkIsAdmin(request);
    if (!isAdmin) {
      return NextResponse.json(
        { error: "Unauthorized: Administrator privileges are required to upload product images." },
        { status: 403 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file") as File;

    if (!file) {
      return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
    }

    // 2. Strict File Size Limit (Max 10MB)
    const MAX_FILE_SIZE = 10 * 1024 * 1024;
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "File exceeds 10MB limit." },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // 3. Binary Magic Number & Anti-Malware Validation
    const signature = detectAndValidateImageSignature(buffer);
    if (!signature.valid) {
      return NextResponse.json(
        { error: signature.error || "Invalid file content." },
        { status: 400 }
      );
    }

    // 4. Cryptographic Safe Filename (Prevents path traversal, overwrites & naming attacks)
    const randomHex = crypto.randomBytes(12).toString("hex");
    const safeFilename = `prod_${Date.now()}_${randomHex}.${signature.ext}`;
    const storagePath = `products/${safeFilename}`;

    // 5. Cloud Storage (Supabase) vs Local Sandbox Handling
    const isSupabaseConfigured = Boolean(
      process.env.NEXT_PUBLIC_SUPABASE_URL &&
      !process.env.NEXT_PUBLIC_SUPABASE_URL.includes("placeholder") &&
      process.env.SUPABASE_SERVICE_ROLE_KEY &&
      !process.env.SUPABASE_SERVICE_ROLE_KEY.includes("placeholder")
    );

    const isProduction =
      process.env.NODE_ENV === "production" || process.env.REQUIRE_SUPABASE === "true";

    // In production, prevent silent data loss on ephemeral serverless containers
    if (isProduction && !isSupabaseConfigured) {
      return NextResponse.json(
        {
          error:
            "Production Image Storage Unconfigured: Supabase Storage bucket 'public-product-images' is required for persistent production hosting.",
        },
        { status: 503 }
      );
    }

    if (isSupabaseConfigured) {
      try {
        const supabase = createAdminClient();
        const { error: uploadError } = await supabase.storage
          .from("public-product-images")
          .upload(storagePath, buffer, {
            contentType: signature.mime,
            upsert: false, // Prevent accidental overwriting
          });

        if (!uploadError) {
          const { data: urlData } = supabase.storage
            .from("public-product-images")
            .getPublicUrl(storagePath);

          return NextResponse.json({
            url: urlData.publicUrl,
            path: storagePath,
            storageType: "supabase_storage",
          });
        }

        console.error("Supabase Storage error:", uploadError.message);
        if (isProduction) {
          return NextResponse.json(
            { error: `Cloud storage error: ${uploadError.message}` },
            { status: 502 }
          );
        }
      } catch (sbErr) {
        console.warn("Supabase Storage upload failure, evaluating local fallback:", sbErr);
        if (isProduction) {
          return NextResponse.json(
            { error: "Cloud storage upload failed." },
            { status: 502 }
          );
        }
      }
    }

    // 6. Local Development Fallback (Saves to public/uploads directory)
    const uploadsDir = path.join(process.cwd(), "public", "uploads");
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    const filePath = path.join(uploadsDir, safeFilename);
    fs.writeFileSync(filePath, buffer);

    return NextResponse.json({
      url: `/uploads/${safeFilename}`,
      path: `uploads/${safeFilename}`,
      storageType: "local_filesystem",
    });
  } catch (err: any) {
    console.error("Admin upload API error:", err);
    return NextResponse.json(
      { error: "Image upload processing failed. Please verify the file and try again." },
      { status: 500 }
    );
  }
}
