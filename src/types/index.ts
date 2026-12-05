export type CategoryId =
  | "home-decor"
  | "desk-accessories"
  | "everyday-products"
  | "miniatures-gifts";

export interface Category {
  id: CategoryId;
  title: string;
  image: string;
}

export interface Product {
  id: string;
  name: string;
  shortDescription: string;
  fullDescription: string;
  price: number; // in INR (₹)
  category: CategoryId;
  categoryName: string;
  image: string;
  dimensions: string;
  material: string;
  finish: string;
}
