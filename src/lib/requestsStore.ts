import fs from "fs";
import path from "path";
import crypto from "crypto";
import { CustomRequest, CustomRequestStatus, RequestFile, RequestStatusHistoryEntry } from "@/types/database";
import { createAdminClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { safeEqual } from "@/lib/safeEqual";

const DATA_DIR = path.join(process.cwd(), "src", "data");
const STORE_FILE = path.join(DATA_DIR, "custom_requests.json");
const PRIVATE_FILES_DIR = path.join(process.cwd(), "private_storage", "customer_files");

function isSupabaseLive(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      !process.env.NEXT_PUBLIC_SUPABASE_URL.includes("placeholder") &&
      process.env.SUPABASE_SERVICE_ROLE_KEY &&
      !process.env.SUPABASE_SERVICE_ROLE_KEY.includes("placeholder")
  );
}

function readLocalStore(): CustomRequest[] {
  try {
    if (!fs.existsSync(STORE_FILE)) {
      if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
      fs.writeFileSync(STORE_FILE, JSON.stringify([], null, 2), "utf-8");
      return [];
    }
    const raw = fs.readFileSync(STORE_FILE, "utf-8");
    return JSON.parse(raw);
  } catch (err) {
    console.error("Error reading custom_requests store file:", err);
    return [];
  }
}

function writeLocalStore(requests: CustomRequest[]) {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(STORE_FILE, JSON.stringify(requests, null, 2), "utf-8");
  } catch (err) {
    console.error("Error writing custom_requests store file:", err);
  }
}

// Generate unique sequential request number FR-REQ-XXXXX
function generateNextRequestNumber(existing: CustomRequest[]): string {
  let highest = 100;
  for (const r of existing) {
    const match = r.request_number?.match(/FR-REQ-(\d+)/);
    if (match) {
      const num = parseInt(match[1], 10);
      if (num > highest) highest = num;
    }
  }
  const next = highest + 1;
  return `FR-REQ-${String(next).padStart(5, "0")}`;
}

export interface UploadedFileItem {
  buffer: Buffer;
  fileName: string;
  fileSize: number;
  mimeType: string;
  detectedFormat: string;
  isModel: boolean;
  fileCategory: "model" | "reference_image" | "document";
}

export interface CreateRequestInput {
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  model_description: string;
  quantity?: number;
  length_mm?: number | null;
  width_mm?: number | null;
  height_mm?: number | null;
  preferred_material?: string | null;
  preferred_color?: string | null;
  deadline?: string | null;
  delivery_preference?: "courier" | "pickup";
  additional_instructions?: string | null;
  user_id?: string | null;
}

export interface RequestQueryOptions {
  admin?: boolean;
  userId?: string;
  status?: string;
  search?: string;
}

// 1. CREATE CUSTOM REQUEST
export async function createCustomRequest(
  input: CreateRequestInput,
  files: UploadedFileItem[] = []
): Promise<CustomRequest> {
  const existing = readLocalStore();
  const requestNumber = generateNextRequestNumber(existing);
  const now = new Date().toISOString();
  const requestId = `req-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`;
  const customerToken = `tok_${crypto.randomBytes(16).toString("hex")}`;

  let formattedDimensions = "";
  if (input.length_mm && input.width_mm && input.height_mm) {
    formattedDimensions = `${input.length_mm} × ${input.width_mm} × ${input.height_mm} mm`;
  }

  const initialHistory: RequestStatusHistoryEntry[] = [
    {
      status: "submitted",
      note: "Customer inquiry submitted and queued for engineer review.",
      updated_at: now,
      updated_by: "system",
    },
  ];

  // Save files to private customer storage
  const savedFiles: RequestFile[] = [];

  for (let idx = 0; idx < files.length; idx++) {
    const f = files[idx];
    const fileId = `file-${Date.now()}-${idx}-${crypto.randomBytes(2).toString("hex")}`;
    const cleanFileName = f.fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
    const storagePath = `requests/${requestNumber}/${fileId}_${cleanFileName}`;

    let fileUrl: string | null = null;

    if (isSupabaseLive()) {
      try {
        const supabase = createAdminClient();
        const { error: uploadError } = await supabase.storage
          .from("private-customer-files")
          .upload(storagePath, f.buffer, {
            contentType: f.mimeType,
            upsert: true,
          });

        if (!uploadError) {
          // Generate a short-lived signed URL (1 hour); download route mints fresh URLs on demand
          const { data: signedData } = await supabase.storage
            .from("private-customer-files")
            .createSignedUrl(storagePath, 3600);
          fileUrl = signedData?.signedUrl || null;
        }
      } catch (sbErr) {
        console.warn("Supabase private storage upload error:", sbErr);
      }
    }

    // Always keep a local copy in secure private_storage directory
    const reqDir = path.join(PRIVATE_FILES_DIR, requestNumber);
    if (!fs.existsSync(reqDir)) {
      fs.mkdirSync(reqDir, { recursive: true });
    }
    const localFilePath = path.join(reqDir, `${fileId}_${cleanFileName}`);
    fs.writeFileSync(localFilePath, f.buffer);

    savedFiles.push({
      id: fileId,
      request_id: requestId,
      file_name: f.fileName,
      file_size_bytes: f.fileSize,
      file_type: f.mimeType,
      file_category: f.fileCategory,
      mime_type: f.mimeType,
      file_extension: f.fileName.split(".").pop()?.toLowerCase() || "",
      storage_path: storagePath,
      file_url: fileUrl,
      is_model: f.isModel,
      created_at: now,
    });
  }

  const newRequest: CustomRequest = {
    id: requestId,
    request_number: requestNumber,
    user_id: input.user_id || null,
    customer_name: input.customer_name.trim(),
    customer_email: input.customer_email.trim().toLowerCase(),
    customer_phone: input.customer_phone.trim(),
    model_description: input.model_description.trim(),
    quantity: Math.max(1, Number(input.quantity) || 1),
    dimensions: formattedDimensions || null,
    length_mm: input.length_mm ? Number(input.length_mm) : null,
    width_mm: input.width_mm ? Number(input.width_mm) : null,
    height_mm: input.height_mm ? Number(input.height_mm) : null,
    preferred_material: input.preferred_material || "VIFORGE Standard PLA",
    preferred_color: input.preferred_color || "Polar White",
    deadline: input.deadline || null,
    delivery_preference: input.delivery_preference || "courier",
    additional_instructions: input.additional_instructions?.trim() || null,
    status: "submitted",
    admin_notes: null,
    customer_token: customerToken,
    status_history: initialHistory,
    files: savedFiles,
    created_at: now,
    updated_at: now,
  };

  // Supabase PostgreSQL insert if live
  if (isSupabaseLive()) {
    try {
      const supabase = createAdminClient();
      const { data, error } = await supabase
        .from("custom_requests")
        .insert({
          request_number: newRequest.request_number,
          user_id: newRequest.user_id,
          customer_name: newRequest.customer_name,
          customer_email: newRequest.customer_email,
          customer_phone: newRequest.customer_phone,
          model_description: newRequest.model_description,
          quantity: newRequest.quantity,
          dimensions: newRequest.dimensions,
          preferred_material: newRequest.preferred_material,
          preferred_color: newRequest.preferred_color,
          deadline: newRequest.deadline,
          delivery_preference: newRequest.delivery_preference,
          additional_instructions: newRequest.additional_instructions,
          status: newRequest.status,
          admin_notes: newRequest.admin_notes,
          customer_token: newRequest.customer_token,
          length_mm: newRequest.length_mm,
          width_mm: newRequest.width_mm,
          height_mm: newRequest.height_mm,
          status_history: newRequest.status_history,
        })
        .select()
        .single();

      if (!error && data) {
        newRequest.id = data.id;

        // Insert request_files
        if (savedFiles.length > 0) {
          const fileRecords = savedFiles.map((sf) => ({
            request_id: data.id,
            file_name: sf.file_name,
            file_size_bytes: sf.file_size_bytes,
            file_type: sf.file_type,
            storage_path: sf.storage_path,
            is_model: sf.is_model,
            file_category: sf.file_category,
            mime_type: sf.mime_type,
            file_extension: sf.file_extension,
          }));
          await supabase.from("request_files").insert(fileRecords);
        }
      }
    } catch (sbErr) {
      console.warn("Supabase custom_requests insert error:", sbErr);
    }
  }

  // Always record locally
  existing.unshift(newRequest);
  writeLocalStore(existing);

  return newRequest;
}

// 2. GET ALL REQUESTS (With filters & search)
export async function getCustomRequests(options: RequestQueryOptions = {}): Promise<CustomRequest[]> {
  if (!options.admin && !options.userId) {
    return [];
  }

  if (isSupabaseLive()) {
    try {
      const supabase = options.admin ? createAdminClient() : createServerSupabaseClient();
      let query = supabase
        .from("custom_requests")
        .select("*, files:request_files(*)")
        .order("created_at", { ascending: false });

      if (options.admin) {
        // admin: no filter, return all
      } else if (options.userId) {
        query = query.eq("user_id", options.userId);
      } else {
        return [];
      }
      if (options.status && options.status !== "all") {
        query = query.eq("status", options.status);
      }
      if (options.search) {
        query = query.or(
          `request_number.ilike.%${options.search}%,customer_name.ilike.%${options.search}%,customer_email.ilike.%${options.search}%`
        );
      }

      const { data, error } = await query;
      if (!error && data) {
        return data;
      }
    } catch (sbErr) {
      console.warn("Supabase getCustomRequests error, falling back to local:", sbErr);
    }
  }

  let items = readLocalStore();

  // If not admin, restrict to user ID
  if (!options.admin) {
    if (!options.userId) return [];
    items = items.filter((r) => r.user_id === options.userId);
  }

  // Filter by status
  if (options.status && options.status !== "all") {
    items = items.filter((r) => r.status === options.status);
  }

  // Filter by search
  if (options.search) {
    const q = options.search.toLowerCase();
    items = items.filter(
      (r) =>
        r.request_number?.toLowerCase().includes(q) ||
        r.customer_name?.toLowerCase().includes(q) ||
        r.customer_email?.toLowerCase().includes(q) ||
        r.model_description?.toLowerCase().includes(q)
    );
  }

  return items;
}

// 3. GET SINGLE REQUEST BY ID OR NUMBER
export async function getCustomRequestByIdOrNumber(
  idOrNumber: string,
  options: { admin?: boolean; userId?: string; token?: string } = {}
): Promise<CustomRequest | null> {
  const items = readLocalStore();
  const match = items.find(
    (r) =>
      r.id === idOrNumber ||
      r.request_number === idOrNumber ||
      r.request_number?.toLowerCase() === idOrNumber?.toLowerCase()
  );

  if (!match) return null;

  // Authorization check
  const isAuthorized =
    options.admin ||
    (options.userId && match.user_id === options.userId) ||
    (options.token && match.customer_token && safeEqual(options.token, match.customer_token));

  if (!isAuthorized) {
    return null;
  }

  return match;
}

// 4. UPDATE REQUEST STATUS & ADMIN NOTES
export async function updateCustomRequestStatus(
  id: string,
  newStatus: CustomRequestStatus,
  adminNote?: string,
  updatedBy: string = "admin"
): Promise<CustomRequest | null> {
  const items = readLocalStore();
  const index = items.findIndex((r) => r.id === id || r.request_number === id);
  if (index === -1) return null;

  const current = items[index];
  const now = new Date().toISOString();

  const historyEntry: RequestStatusHistoryEntry = {
    status: newStatus,
    note: adminNote || `Status changed from ${current.status} to ${newStatus}`,
    updated_at: now,
    updated_by: updatedBy,
  };

  const updatedHistory = [...(current.status_history || []), historyEntry];

  const updated: CustomRequest = {
    ...current,
    status: newStatus,
    admin_notes: adminNote !== undefined ? adminNote : current.admin_notes,
    status_history: updatedHistory,
    updated_at: now,
  };

  if (isSupabaseLive()) {
    try {
      const supabase = createAdminClient();
      await supabase
        .from("custom_requests")
        .update({
          status: newStatus,
          admin_notes: updated.admin_notes,
          status_history: updatedHistory,
          updated_at: now,
        })
        .eq("id", current.id);
    } catch (sbErr) {
      console.warn("Supabase updateCustomRequestStatus error:", sbErr);
    }
  }

  items[index] = updated;
  writeLocalStore(items);

  return updated;
}

// 5. GET SECURE FILE DOWNLOAD STREAM OR BUFFER
export async function getSecureRequestFile(
  requestIdOrNumber: string,
  fileId: string,
  options: { admin?: boolean; userId?: string; token?: string } = {}
): Promise<{ buffer: Buffer; fileName: string; mimeType: string } | null> {
  const req = await getCustomRequestByIdOrNumber(requestIdOrNumber, options);
  if (!req) return null;

  const fileMeta = req.files?.find((f) => f.id === fileId || f.file_name === fileId);
  if (!fileMeta) return null;

  // Try reading from local private storage
  const cleanFileName = fileMeta.file_name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const localFilePath = path.join(
    PRIVATE_FILES_DIR,
    req.request_number,
    `${fileMeta.id}_${cleanFileName}`
  );

  if (fs.existsSync(localFilePath)) {
    const buffer = fs.readFileSync(localFilePath);
    return {
      buffer,
      fileName: fileMeta.file_name,
      mimeType: fileMeta.mime_type || fileMeta.file_type || "application/octet-stream",
    };
  }

  // If Supabase is live, download from bucket
  if (isSupabaseLive()) {
    try {
      const supabase = createAdminClient();
      const { data, error } = await supabase.storage
        .from("private-customer-files")
        .download(fileMeta.storage_path);

      if (!error && data) {
        const arrayBuf = await data.arrayBuffer();
        return {
          buffer: Buffer.from(arrayBuf),
          fileName: fileMeta.file_name,
          mimeType: fileMeta.mime_type || fileMeta.file_type || "application/octet-stream",
        };
      }
    } catch (sbErr) {
      console.warn("Supabase file download error:", sbErr);
    }
  }

  return null;
}

