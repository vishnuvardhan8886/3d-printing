import fs from "fs";
import path from "path";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import { Profile, UserRole } from "@/types/database";
import { createServerSupabaseClient } from "./supabase/server";
import { createAdminClient } from "./supabase/admin";

const DATA_DIR = path.join(process.cwd(), "src", "data");
const CUSTOMERS_FILE = path.join(DATA_DIR, "customer_profiles.json");
const SESSIONS_FILE = path.join(DATA_DIR, "customer_sessions.json");
const RESETS_FILE = path.join(DATA_DIR, "password_resets.json");

function isSupabaseLive(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      !process.env.NEXT_PUBLIC_SUPABASE_URL.includes("placeholder") &&
      process.env.SUPABASE_SERVICE_ROLE_KEY &&
      !process.env.SUPABASE_SERVICE_ROLE_KEY.includes("placeholder")
  );
}

export interface CustomerUser {
  id: string;
  email: string;
  password_hash: string;
  full_name: string;
  phone?: string | null;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export interface CustomerSession {
  token: string;
  userId: string;
  expiresAt: number;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  if (!password || !storedHash) return false;

  // Support legacy SHA-256 hashes (length 64 hex) for backward compatibility
  if (storedHash.length === 64 && /^[0-9a-f]{64}$/i.test(storedHash)) {
    const legacyHash = crypto.createHash("sha256").update(password + "FORMORA_SALT_2026").digest("hex");
    const legacyBuf = Buffer.from(legacyHash, "utf-8");
    const storedBuf = Buffer.from(storedHash, "utf-8");
    if (legacyBuf.length === storedBuf.length && crypto.timingSafeEqual(legacyBuf, storedBuf)) {
      // TODO: Re-hash with bcrypt on next login
      return true;
    }
  }

  try {
    return await bcrypt.compare(password, storedHash);
  } catch {
    return false;
  }
}

function readLocalCustomers(): CustomerUser[] {
  try {
    if (!fs.existsSync(CUSTOMERS_FILE)) {
      if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
      fs.writeFileSync(CUSTOMERS_FILE, JSON.stringify([], null, 2), "utf-8");
      return [];
    }
    const raw = fs.readFileSync(CUSTOMERS_FILE, "utf-8");
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

function writeLocalCustomers(items: CustomerUser[]) {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(CUSTOMERS_FILE, JSON.stringify(items, null, 2), "utf-8");
  } catch (err) {
    console.error("Error writing customers file:", err);
  }
}

function readLocalSessions(): CustomerSession[] {
  try {
    if (!fs.existsSync(SESSIONS_FILE)) {
      if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
      fs.writeFileSync(SESSIONS_FILE, JSON.stringify([], null, 2), "utf-8");
      return [];
    }
    const raw = fs.readFileSync(SESSIONS_FILE, "utf-8");
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

function writeLocalSessions(items: CustomerSession[]) {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(SESSIONS_FILE, JSON.stringify(items, null, 2), "utf-8");
  } catch (err) {
    console.error("Error writing sessions file:", err);
  }
}

// 1. REGISTER CUSTOMER
export async function registerCustomer(params: {
  email: string;
  password: string;
  full_name: string;
  phone?: string;
}): Promise<{ user: Profile; token: string }> {
  const email = params.email.trim().toLowerCase();
  const now = new Date().toISOString();

  if (isSupabaseLive()) {
    try {
      const supabase = createAdminClient();
      const { data: authUser, error: authError } = await supabase.auth.admin.createUser({
        email,
        password: params.password,
        email_confirm: true,
        user_metadata: { full_name: params.full_name, phone: params.phone },
      });

      if (authError || !authUser.user) {
        throw new Error(authError?.message || "Registration failed");
      }

      const profile: Profile = {
        id: authUser.user.id,
        email,
        full_name: params.full_name,
        phone: params.phone || null,
        role: "customer",
        created_at: now,
        updated_at: now,
      };

      await supabase.from("profiles").upsert(profile);
      const token = `sess_${crypto.randomBytes(24).toString("hex")}`;
      return { user: profile, token };
    } catch (e: any) {
      if (!e.message?.includes("fetch failed")) throw e;
    }
  }

  // Local fallback mode
  const customers = readLocalCustomers();
  const existing = customers.find((c) => c.email === email);
  if (existing) {
    throw new Error("An account with this email already exists.");
  }

  const userId = `usr-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
  const hashedPassword = await hashPassword(params.password);
  const newUser: CustomerUser = {
    id: userId,
    email,
    password_hash: hashedPassword,
    full_name: params.full_name.trim(),
    phone: params.phone?.trim() || null,
    role: "customer",
    created_at: now,
    updated_at: now,
  };

  customers.push(newUser);
  writeLocalCustomers(customers);

  const token = `sess_${crypto.randomBytes(24).toString("hex")}`;
  const sessions = readLocalSessions();
  sessions.push({
    token,
    userId,
    expiresAt: Date.now() + 30 * 24 * 3600 * 1000, // 30 days
  });
  writeLocalSessions(sessions);

  const profile: Profile = {
    id: userId,
    email,
    full_name: newUser.full_name,
    phone: newUser.phone,
    role: "customer",
    created_at: now,
    updated_at: now,
  };

  return { user: profile, token };
}

// 2. LOGIN CUSTOMER
export async function loginCustomer(params: {
  email: string;
  password: string;
}): Promise<{ user: Profile; token: string }> {
  const email = params.email.trim().toLowerCase();

  if (isSupabaseLive()) {
    try {
      const supabase = createServerSupabaseClient();
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password: params.password,
      });

      if (!error && data.user) {
        const adminSupabase = createAdminClient();
        const { data: profile } = await adminSupabase.from("profiles").select("*").eq("id", data.user.id).single();
        const token = data.session?.access_token || `sess_${crypto.randomBytes(24).toString("hex")}`;
        return {
          user: profile || {
            id: data.user.id,
            email,
            full_name: data.user.user_metadata?.full_name || email.split("@")[0],
            role: "customer",
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
          token,
        };
      }
    } catch {
      // Fallback
    }
  }

  // Local fallback
  const customers = readLocalCustomers();
  const user = customers.find((c) => c.email === email);
  const isValid = user ? await verifyPassword(params.password, user.password_hash) : false;
  if (!user || !isValid) {
    throw new Error("Invalid email or password.");
  }

  const token = `sess_${crypto.randomBytes(24).toString("hex")}`;
  const sessions = readLocalSessions();
  sessions.push({
    token,
    userId: user.id,
    expiresAt: Date.now() + 30 * 24 * 3600 * 1000,
  });
  writeLocalSessions(sessions);

  const profile: Profile = {
    id: user.id,
    email: user.email,
    full_name: user.full_name,
    phone: user.phone,
    role: user.role,
    created_at: user.created_at,
    updated_at: user.updated_at,
  };

  return { user: profile, token };
}

// 3. GET CURRENT CUSTOMER BY TOKEN
export async function getCustomerByToken(token: string): Promise<Profile | null> {
  if (!token) return null;

  const sessions = readLocalSessions();
  const session = sessions.find((s) => s.token === token && s.expiresAt > Date.now());
  if (!session) return null;

  const customers = readLocalCustomers();
  const user = customers.find((c) => c.id === session.userId);
  if (!user) return null;

  return {
    id: user.id,
    email: user.email,
    full_name: user.full_name,
    phone: user.phone,
    role: user.role,
    created_at: user.created_at,
    updated_at: user.updated_at,
  };
}

/**
 * Extracts and verifies the authenticated customer from a NextRequest
 * (via Authorization: Bearer <token>, customer_token cookie, or Supabase session).
 */
export async function getCustomerFromRequest(req: {
  headers?: { get?: (name: string) => string | null };
  cookies?: { get?: (name: string) => { value: string } | undefined };
}): Promise<Profile | null> {
  try {
    const authHeader = req.headers?.get?.("authorization");
    const bearerToken = authHeader?.startsWith("Bearer ")
      ? authHeader.substring(7).trim()
      : undefined;
    const cookieToken = req.cookies?.get?.("customer_token")?.value;
    const token = bearerToken || cookieToken;

    if (token) {
      const localCustomer = await getCustomerByToken(token);
      if (localCustomer) return localCustomer;
    }

    if (isSupabaseLive()) {
      const supabase = createServerSupabaseClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const adminSupabase = createAdminClient();
        const { data: profile } = await adminSupabase
          .from("profiles")
          .select("*")
          .eq("id", user.id)
          .single();
        if (profile) return profile as Profile;
      }
    }

    return null;
  } catch {
    return null;
  }
}

// -----------------------------------------------------------------------------
// 4. PASSWORD RESET WORKFLOW
// -----------------------------------------------------------------------------
export interface PasswordResetRecord {
  token: string;
  email: string;
  expiresAt: number;
}

function readLocalResets(): PasswordResetRecord[] {
  try {
    if (!fs.existsSync(RESETS_FILE)) return [];
    return JSON.parse(fs.readFileSync(RESETS_FILE, "utf-8"));
  } catch {
    return [];
  }
}

function writeLocalResets(items: PasswordResetRecord[]) {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(RESETS_FILE, JSON.stringify(items, null, 2), "utf-8");
  } catch (err) {
    console.error("Error writing password resets file:", err);
  }
}

export async function requestPasswordReset(email: string): Promise<{ success: boolean; resetToken?: string; message: string }> {
  const cleanEmail = email.trim().toLowerCase();

  if (isSupabaseLive()) {
    try {
      const supabase = createServerSupabaseClient();
      await supabase.auth.resetPasswordForEmail(cleanEmail);
      return {
        success: true,
        message: "If an account with that email exists, a password reset link has been dispatched.",
      };
    } catch {
      // Fallback
    }
  }

  // Local fallback
  const customers = readLocalCustomers();
  const user = customers.find((c) => c.email === cleanEmail);
  if (!user) {
    // Generic response to prevent user enumeration
    return {
      success: true,
      message: "If an account with that email exists, a password reset link has been dispatched.",
    };
  }

  const resetToken = `rst_${crypto.randomBytes(24).toString("hex")}`;
  const resets = readLocalResets();
  resets.push({
    token: resetToken,
    email: cleanEmail,
    expiresAt: Date.now() + 3600000, // 1 hour
  });
  writeLocalResets(resets);

  return {
    success: true,
    resetToken,
    message: "Password reset link generated successfully.",
  };
}

export async function resetPassword(token: string, newPassword: string): Promise<{ success: boolean; message: string }> {
  if (!token || !newPassword || newPassword.length < 6) {
    throw new Error("Invalid password reset token or new password is too short (min 6 chars).");
  }

  if (isSupabaseLive()) {
    try {
      const supabase = createAdminClient();
      // In production Supabase admin updates password
      // or user updates with user session
    } catch {
      // Fallback
    }
  }

  const resets = readLocalResets();
  const validResetIndex = resets.findIndex((r) => r.token === token && r.expiresAt > Date.now());
  if (validResetIndex === -1) {
    throw new Error("Password reset token is invalid or has expired.");
  }

  const resetRecord = resets[validResetIndex];
  const customers = readLocalCustomers();
  const userIndex = customers.findIndex((c) => c.email === resetRecord.email);
  if (userIndex === -1) {
    throw new Error("Account associated with reset token no longer exists.");
  }

  // Update password hash with bcrypt
  customers[userIndex].password_hash = await hashPassword(newPassword);
  customers[userIndex].updated_at = new Date().toISOString();
  writeLocalCustomers(customers);

  // Invalidate consumed reset token
  resets.splice(validResetIndex, 1);
  writeLocalResets(resets);

  // Invalidate any old customer sessions for security
  const sessions = readLocalSessions().filter((s) => s.userId !== customers[userIndex].id);
  writeLocalSessions(sessions);

  return {
    success: true,
    message: "Password has been updated successfully. Please log in with your new credentials.",
  };
}


