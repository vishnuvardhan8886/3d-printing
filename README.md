# FORMORA 3D — Complete 3D Printing Business Platform

A clean, minimal, premium, and responsive full-stack platform for **FORMORA 3D**, a creative 3D printing studio based in India. Focused on turning digital CAD/3D designs into useful and durable physical products.

---

## 🎨 Design Theme & Palette (Light Theme Only)

- **Background**: `#FAFBFD`
- **Surface**: `#FFFFFF`
- **Primary Accent**: `#8BB8E8` / `#3B82F6`
- **Pastel Blue**: `#E5EEFA`
- **Lavender**: `#EEEAF8`
- **Mint**: `#E7F1EA`
- **Primary Text**: `#253047`
- **Secondary Text**: `#788397`
- **Borders**: `#E8ECF2`

Minimalist, elegant typography, rounded product cards (`rounded-2xl`), soft shadows (`shadow-soft`), subtle hover states, plenty of whitespace, and high-quality photography.

---

## 🧮 Material Management & Automatic Pricing Calculator

Built-in production economics engine calculating exact fabrication costs and suggested selling prices derived from real spool purchase rates:

### Costing Formulas
- **Cost per gram**: `Purchase Price / Spool Weight in Grams` (e.g. ₹799 / 1000g = ₹0.799/g)
- **Effective Material Usage**: `Material Usage (g) × (1 + Wastage % / 100)`
- **Material Cost**: `Effective Usage × Material Cost per Gram`
- **Total Production Cost**: `Material Cost + Electricity + Machine Wear + Labour + Finishing + Packaging + Other Expenses`
- **Profit Amount**: `Total Production Cost × (Profit Markup % / 100)`
- **Suggested Selling Price**: `Total Production Cost + Profit Amount`
- **Profit Margin %**: `(Profit Amount / Suggested Selling Price) × 100`

### Administrative Modules
1. **Material Management (`/admin/materials`)**:
   - Manage spools, resins, and polymers (PLA, PLA+, PETG, ABS, Resin, Silk).
   - Log spool purchases with weight, cost, and vendor (`/api/materials/purchases`).
   - Live inventory tracking in grams with low-stock alerts.
2. **Product Form Pricing Calculator (`/admin/products/new`, `/admin/products/[id]/edit`)**:
   - Live material selection with active rate badge.
   - Dynamic overhead input (electricity, machine depreciation, operator labour, post-processing finishing, eco-packaging).
   - Real-time margin vs markup distinction display.
   - One-click "Apply Suggested Price" button with full manual override capability.

---

## 🛍️ Public Product Catalog & Dynamic Details (Stage 3)

1. **Full Catalog (`/products`)**:
   - Live search by keyword, utility, or material.
   - Category filtering (Desk Accessories, Home Decor, Everyday Products, Miniatures & Gifts).
   - Material filter (PLA, PETG, ABS, Resin, Silk PLA).
   - Sort options: Featured First, Price Low-to-High, Price High-to-Low, Name A-Z.
   - Stock filter toggle: "Ready to Ship Only".
   - 4-column desktop / 2-column mobile responsive grid.

2. **Dynamic Details Page (`/products/[slug]`)**:
   - Multi-image gallery with zoom preview and thumbnail switching.
   - Interactive Color Selector with active swatch pills.
   - 3D Printing Technical Specifications (Material, Dimensions X×Y×Z mm, Weight, Layer Height, Infill Density).
   - Stock Status badges (`In Stock` vs `Made to Order`).
   - Quantity selector (`-` `[ qty ]` `+`).
   - Action buttons: "Add to Cart", "Buy Now", and direct WhatsApp Custom Inquiry.
   - Related Products recommendation grid.

3. **Persistent Shopping Cart & Slide-Over Drawer**:
   - LocalStorage backed Cart Context (`src/context/CartContext.tsx`).
   - Slide-over Drawer (`src/components/CartDrawer.tsx`) with free shipping progress bar (Free shipping across India above ₹999).
   - Quantity adjustments and instant checkout gateway link.

---

## 🗄️ Database Architecture (Supabase PostgreSQL)

Located in `supabase/migrations/`:
1. `001_initial_schema.sql`: 15 tables with `NUMERIC(12,2)` money fields and sequence prefixes (`FR-REQ-`, `FR-QUO-`, `FR-ORD-`, `FR-PAY-`).
2. `002_security_rls.sql`: Row-Level Security policies and `is_admin()` checks.
3. `003_storage_buckets.sql`: `public-product-images` and `private-customer-files`.
4. `004_seed_data.sql`: Starter categories and products.
5. `005_materials_pricing.sql`: `materials` (with stored generated column `cost_per_gram`), `material_purchases`, `material_stock`, `pricing_settings`, `product_cost_profiles`, `quote_cost_breakdowns`.

---

## 🚀 Running the Project

```bash
# Install dependencies
npm install

# Run development server on port 3005
npm run dev -- -p 3005

# Build for production
npm run build
```

Available URLs:
- Storefront Home: `http://localhost:3005/`
- Products Catalog: `http://localhost:3005/products`
- Product Details: `http://localhost:3005/products/phone-stand`
- Admin Materials & Spools: `http://localhost:3005/admin/materials`
- Admin Product Creator with Pricing Calculator: `http://localhost:3005/admin/products/new`
- Excel Reports Center: `http://localhost:3005/admin/reports`
