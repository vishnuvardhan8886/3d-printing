import fs from "fs";
import path from "path";
import { Quote, QuoteStatus } from "@/types/database";

const DATA_DIR = path.join(process.cwd(), "src", "data");
const QUOTES_FILE = path.join(DATA_DIR, "quotes.json");

function readLocalQuotes(): Quote[] {
  try {
    if (!fs.existsSync(QUOTES_FILE)) {
      if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
      fs.writeFileSync(QUOTES_FILE, JSON.stringify([], null, 2), "utf-8");
      return [];
    }
    const raw = fs.readFileSync(QUOTES_FILE, "utf-8");
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

function writeLocalQuotes(items: Quote[]) {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(QUOTES_FILE, JSON.stringify(items, null, 2), "utf-8");
  } catch (err) {
    console.error("Error writing quotes file:", err);
  }
}

export async function getQuoteById(id: string): Promise<Quote | null> {
  const list = readLocalQuotes();
  return list.find((q) => q.id === id || q.quote_number === id) || null;
}

export async function saveQuote(quote: Quote): Promise<Quote> {
  const list = readLocalQuotes();
  const index = list.findIndex((q) => q.id === quote.id);
  if (index !== -1) {
    list[index] = quote;
  } else {
    list.unshift(quote);
  }
  writeLocalQuotes(list);
  return quote;
}

export async function updateQuoteStatus(
  id: string,
  status: QuoteStatus,
  notes?: string
): Promise<Quote | null> {
  const list = readLocalQuotes();
  const quote = list.find((q) => q.id === id || q.quote_number === id);
  if (!quote) return null;

  quote.status = status;
  if (notes) {
    quote.change_request_notes = notes;
  }
  quote.updated_at = new Date().toISOString();
  writeLocalQuotes(list);
  return quote;
}

