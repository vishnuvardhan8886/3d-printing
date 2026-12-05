import fs from "fs";
import path from "path";
import { Category } from "@/types/database";
import { CATEGORIES as DEFAULT_CATEGORIES } from "@/data/categories";
import { createAdminClient } from "@/lib/supabase/admin";

const DATA_DIR = path.join(process.cwd(), "src", "data");
const STORE_FILE = path.join(DATA_DIR, "custom_categories.json");

function isSupabaseLive(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      !process.env.NEXT_PUBLIC_SUPABASE_URL.includes("placeholder") &&
      process.env.SUPABASE_SERVICE_ROLE_KEY &&
      !process.env.SUPABASE_SERVICE_ROLE_KEY.includes("placeholder")
  );
}

function getInitialCategories(): any[] {
  return DEFAULT_CATEGORIES.map((c, idx) => ({
    id: c.id,
    name: c.title,
    slug: c.id,
    description: `${c.title} 3D printed objects and accessories.`,
    image_url: c.image,
    display_order: idx + 1,
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }));
}

function readLocalCategories(): any[] {
  try {
    if (!fs.existsSync(STORE_FILE)) {
      const initial = getInitialCategories();
      fs.writeFileSync(STORE_FILE, JSON.stringify(initial, null, 2), "utf-8");
      return initial;
    }
    const raw = fs.readFileSync(STORE_FILE, "utf-8");
    return JSON.parse(raw);
  } catch (err) {
    return getInitialCategories();
  }
}

function writeLocalCategories(cats: any[]) {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(STORE_FILE, JSON.stringify(cats, null, 2), "utf-8");
  } catch (err) {
    console.error("Error writing categories store:", err);
  }
}

export async function getCategories(includeInactive = false): Promise<any[]> {
  if (isSupabaseLive()) {
    try {
      const supabase = createAdminClient();
      let query = supabase
        .from("categories")
        .select("*")
        .order("display_order", { ascending: true });

      if (!includeInactive) {
        query = query.eq("is_active", true);
      }

      const { data, error } = await query;
      if (!error && data && data.length > 0) {
        return data;
      }
    } catch (e) {
      console.warn("Supabase categories query error, using local store:", e);
    }
  }

  const list = readLocalCategories();
  if (includeInactive) return list;
  return list.filter((c) => c.is_active);
}

export async function createCategory(body: any): Promise<any> {
  const items = readLocalCategories();
  const slug = body.slug.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-");

  const newCat = {
    id: `cat-${Date.now()}`,
    name: body.name.trim(),
    slug,
    description: body.description?.trim() || "",
    image_url:
      body.image_url ||
      "https://images.unsplash.com/photo-1579783902614-a3fb3927b675?auto=format&fit=crop&w=800&q=80",
    display_order: Number(body.display_order || items.length + 1),
    is_active: body.is_active ?? true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  if (isSupabaseLive()) {
    try {
      const supabase = createAdminClient();
      const { data, error } = await supabase
        .from("categories")
        .insert({
          name: newCat.name,
          slug: newCat.slug,
          description: newCat.description,
          image_url: newCat.image_url,
          display_order: newCat.display_order,
          is_active: newCat.is_active,
        })
        .select()
        .single();
      if (!error && data) {
        newCat.id = data.id;
      }
    } catch (e) {
      console.warn("Supabase create category error:", e);
    }
  }

  items.push(newCat);
  writeLocalCategories(items);
  return newCat;
}

export async function updateCategory(id: string, body: any): Promise<any | null> {
  const items = readLocalCategories();
  const index = items.findIndex((c) => c.id === id || c.slug === id);
  if (index === -1) return null;

  const updated = {
    ...items[index],
    ...body,
    updated_at: new Date().toISOString(),
  };

  if (isSupabaseLive()) {
    try {
      const supabase = createAdminClient();
      await supabase.from("categories").update(body).eq("id", items[index].id);
    } catch (e) {
      console.warn("Supabase update category error:", e);
    }
  }

  items[index] = updated;
  writeLocalCategories(items);
  return updated;
}

export async function deleteCategory(id: string): Promise<boolean> {
  const items = readLocalCategories();
  const index = items.findIndex((c) => c.id === id || c.slug === id);
  if (index === -1) return false;

  if (isSupabaseLive()) {
    try {
      const supabase = createAdminClient();
      await supabase.from("categories").delete().eq("id", items[index].id);
    } catch (e) {
      console.warn("Supabase delete category error:", e);
    }
  }

  items.splice(index, 1);
  writeLocalCategories(items);
  return true;
}

