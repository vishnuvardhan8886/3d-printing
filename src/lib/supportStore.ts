import fs from "fs";
import path from "path";
import {
  SupportTicket,
  TicketMessage,
  TicketCategory,
  TicketPriority,
  TicketStatus,
} from "@/types/database";
import { getBusinessSettings } from "./settingsStore";
import { createAdminClient } from "@/lib/supabase/admin";

const DATA_DIR = path.join(process.cwd(), "src", "data");
const TICKETS_FILE = path.join(DATA_DIR, "support_tickets.json");
const MESSAGES_FILE = path.join(DATA_DIR, "ticket_messages.json");

function isSupabaseLive(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    !process.env.NEXT_PUBLIC_SUPABASE_URL.includes("placeholder") &&
    process.env.SUPABASE_SERVICE_ROLE_KEY &&
    !process.env.SUPABASE_SERVICE_ROLE_KEY.includes("placeholder")
  );
}

const DEFAULT_TICKETS: SupportTicket[] = [
  {
    id: "FR-TCK-00101",
    customer_id: "cust-sample-1",
    customer_name: "Rahul Verma",
    customer_email: "rahul.verma@example.com",
    customer_phone: "+91 98451 23456",
    order_number: "FR-ORD-00010",
    category: "shipping_delivery",
    priority: "medium",
    subject: "Courier tracking inquiry for Studio planter order",
    description: "Hi team, I see my order was dispatched yesterday via Blue Dart. Could you confirm the expected delivery time for Indiranagar?",
    status: "in_progress",
    internal_notes: ["Dispatched via Blue Dart AWB 8492019482. Out for delivery today."],
    created_at: new Date(Date.now() - 24 * 3600 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 4 * 3600 * 1000).toISOString(),
  },
];

const DEFAULT_MESSAGES: TicketMessage[] = [
  {
    id: "msg-101-1",
    ticket_id: "FR-TCK-00101",
    sender: "customer",
    sender_name: "Rahul Verma",
    message: "Hi team, I see my order was dispatched yesterday via Blue Dart. Could you confirm the expected delivery time for Indiranagar?",
    attachments: [],
    is_internal_note: false,
    created_at: new Date(Date.now() - 24 * 3600 * 1000).toISOString(),
  },
  {
    id: "msg-101-2",
    ticket_id: "FR-TCK-00101",
    sender: "admin",
    sender_name: "VIFORGE Support (Priya)",
    message: "Hello Rahul! Your parcel is on the local delivery van today and should reach you by 4:00 PM. AWB is active on the Blue Dart tracking portal.",
    attachments: [],
    is_internal_note: false,
    created_at: new Date(Date.now() - 18 * 3600 * 1000).toISOString(),
  },
  {
    id: "msg-101-3",
    ticket_id: "FR-TCK-00101",
    sender: "admin",
    sender_name: "Staff",
    message: "Verified with logistics dispatcher. Delivery window confirmed.",
    attachments: [],
    is_internal_note: true,
    created_at: new Date(Date.now() - 17 * 3600 * 1000).toISOString(),
  },
];

function readLocalFile<T>(filePath: string, fallback: T): T {
  try {
    if (!fs.existsSync(filePath)) {
      writeLocalFile(filePath, fallback);
      return fallback;
    }
    const raw = fs.readFileSync(filePath, "utf-8");
    return JSON.parse(raw) as T;
  } catch (err) {
    console.error(`Error reading ${filePath}:`, err);
    return fallback;
  }
}

function writeLocalFile<T>(filePath: string, data: T): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf-8");
  } catch (err) {
    console.error(`Error writing ${filePath}:`, err);
  }
}

function generateNextTicketId(tickets: SupportTicket[]): string {
  let highest = 100;
  for (const t of tickets) {
    const match = t.id.match(/^FR-TCK-(\d+)$/i);
    if (match) {
      const num = parseInt(match[1], 10);
      if (num > highest) highest = num;
    }
  }
  return `FR-TCK-${String(highest + 1).padStart(5, "0")}`;
}

export async function getTickets(filter?: {
  customerId?: string;
  customerEmail?: string;
  orderNumber?: string;
  status?: TicketStatus;
  priority?: TicketPriority;
  category?: TicketCategory;
  search?: string;
  isAdmin?: boolean;
}): Promise<SupportTicket[]> {
  const tickets = readLocalFile<SupportTicket[]>(TICKETS_FILE, DEFAULT_TICKETS);
  const messages = readLocalFile<TicketMessage[]>(MESSAGES_FILE, DEFAULT_MESSAGES);

  let list = tickets;

  if (filter?.customerId) {
    list = list.filter((t) => t.customer_id === filter.customerId);
  }
  if (filter?.customerEmail) {
    list = list.filter((t) => t.customer_email.toLowerCase() === filter.customerEmail!.toLowerCase());
  }
  if (filter?.orderNumber) {
    list = list.filter((t) => t.order_number && t.order_number.toLowerCase().includes(filter.orderNumber!.toLowerCase()));
  }
  if (filter?.status) {
    list = list.filter((t) => t.status === filter.status);
  }
  if (filter?.priority) {
    list = list.filter((t) => t.priority === filter.priority);
  }
  if (filter?.category) {
    list = list.filter((t) => t.category === filter.category);
  }
  if (filter?.search) {
    const q = filter.search.toLowerCase();
    list = list.filter(
      (t) =>
        t.id.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q) ||
        t.customer_name.toLowerCase().includes(q) ||
        t.customer_email.toLowerCase().includes(q)
    );
  }

  // Attach messages & sanitize for customers (Zero Leakage of internal staff notes)
  return list.map((t) => {
    let tMessages = messages.filter((m) => m.ticket_id === t.id);
    if (!filter?.isAdmin) {
      // Strip internal notes
      tMessages = tMessages.filter((m) => !m.is_internal_note);
      const { internal_notes, ...safeTicket } = t;
      return {
        ...safeTicket,
        messages: tMessages,
      };
    }
    return {
      ...t,
      messages: tMessages,
    };
  });
}

export async function getTicketById(
  id: string,
  userContext?: { customerEmail?: string; customerId?: string; isAdmin?: boolean }
): Promise<SupportTicket | null> {
  const tickets = await getTickets({ isAdmin: true });
  const ticket = tickets.find((t) => t.id.toLowerCase() === id.toLowerCase());
  if (!ticket) return null;

  // Enforce customer ownership check if not admin
  if (!userContext?.isAdmin) {
    const ownsTicket =
      (userContext?.customerId && ticket.customer_id === userContext.customerId) ||
      (userContext?.customerEmail && ticket.customer_email.toLowerCase() === userContext.customerEmail.toLowerCase());

    if (!ownsTicket) {
      throw new Error("Access denied: You are not authorized to view this support ticket.");
    }

    // Strip internal notes
    const { internal_notes, ...safeTicket } = ticket;
    const safeMessages = (ticket.messages || []).filter((m) => !m.is_internal_note);
    return {
      ...safeTicket,
      messages: safeMessages,
    };
  }

  return ticket;
}

export interface CreateTicketInput {
  customerId?: string | null;
  customerName: string;
  customerEmail: string;
  customerPhone?: string | null;
  orderNumber?: string | null;
  category: TicketCategory;
  priority?: TicketPriority;
  subject: string;
  description: string;
  attachments?: string[];
}

export async function createTicket(input: CreateTicketInput): Promise<SupportTicket> {
  if (!input.customerName || !input.customerEmail) {
    throw new Error("Customer name and email are required to create a ticket.");
  }
  if (!input.subject || !input.subject.trim()) {
    throw new Error("Ticket subject is required.");
  }
  if (!input.description || !input.description.trim()) {
    throw new Error("Ticket description is required.");
  }

  const tickets = readLocalFile<SupportTicket[]>(TICKETS_FILE, DEFAULT_TICKETS);
  const ticketId = generateNextTicketId(tickets);
  const now = new Date().toISOString();

  const newTicket: SupportTicket = {
    id: ticketId,
    customer_id: input.customerId || null,
    customer_name: input.customerName.trim(),
    customer_email: input.customerEmail.trim(),
    customer_phone: input.customerPhone || null,
    order_number: input.orderNumber ? input.orderNumber.trim() : null,
    category: input.category || "order_issue",
    priority: input.priority || "medium",
    subject: input.subject.trim(),
    description: input.description.trim(),
    status: "open",
    internal_notes: [],
    created_at: now,
    updated_at: now,
  };

  tickets.unshift(newTicket);
  writeLocalFile(TICKETS_FILE, tickets);

  // Initial message
  const messages = readLocalFile<TicketMessage[]>(MESSAGES_FILE, DEFAULT_MESSAGES);
  const initialMessage: TicketMessage = {
    id: `msg-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    ticket_id: ticketId,
    sender: "customer",
    sender_name: input.customerName.trim(),
    message: input.description.trim(),
    attachments: input.attachments || [],
    is_internal_note: false,
    created_at: now,
  };

  messages.push(initialMessage);
  writeLocalFile(MESSAGES_FILE, messages);

  if (isSupabaseLive()) {
    try {
      const supabase = createAdminClient();
      await supabase.from("support_tickets").insert(newTicket);
      await supabase.from("ticket_messages").insert(initialMessage);
    } catch (err) {
      console.warn("Failed to sync ticket to Supabase:", err);
    }
  }

  return {
    ...newTicket,
    messages: [initialMessage],
  };
}

export interface AddTicketMessageInput {
  ticketId: string;
  sender: "customer" | "admin" | "system";
  senderName: string;
  message: string;
  attachments?: string[];
  isInternalNote?: boolean;
}

export async function addTicketMessage(input: AddTicketMessageInput): Promise<TicketMessage> {
  const { ticketId, sender, senderName, message, attachments = [], isInternalNote = false } = input;

  if (!message || !message.trim()) {
    throw new Error("Message body is required.");
  }

  const tickets = readLocalFile<SupportTicket[]>(TICKETS_FILE, DEFAULT_TICKETS);
  const tIndex = tickets.findIndex((t) => t.id.toLowerCase() === ticketId.toLowerCase());
  if (tIndex === -1) {
    throw new Error(`Ticket not found: ${ticketId}`);
  }

  const now = new Date().toISOString();
  const messages = readLocalFile<TicketMessage[]>(MESSAGES_FILE, DEFAULT_MESSAGES);

  const newMessage: TicketMessage = {
    id: `msg-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    ticket_id: tickets[tIndex].id,
    sender,
    sender_name: senderName,
    message: message.trim(),
    attachments,
    is_internal_note: isInternalNote,
    created_at: now,
  };

  messages.push(newMessage);
  writeLocalFile(MESSAGES_FILE, messages);

  // Update ticket status & timestamp
  tickets[tIndex].updated_at = now;
  if (sender === "admin" && !isInternalNote) {
    tickets[tIndex].status = "waiting_for_customer";
  } else if (sender === "customer") {
    tickets[tIndex].status = "in_progress";
  }

  if (isInternalNote) {
    tickets[tIndex].internal_notes = tickets[tIndex].internal_notes || [];
    tickets[tIndex].internal_notes!.push(`[${senderName}]: ${message.trim()}`);
  }

  writeLocalFile(TICKETS_FILE, tickets);

  if (isSupabaseLive()) {
    try {
      const supabase = createAdminClient();
      await supabase.from("ticket_messages").insert(newMessage);
      await supabase
        .from("support_tickets")
        .update({ status: tickets[tIndex].status, updated_at: now })
        .eq("id", tickets[tIndex].id);
    } catch (err) {
      console.warn("Failed to sync message to Supabase:", err);
    }
  }

  return newMessage;
}

export async function updateTicketStatus(
  ticketId: string,
  status: TicketStatus
): Promise<SupportTicket> {
  const tickets = readLocalFile<SupportTicket[]>(TICKETS_FILE, DEFAULT_TICKETS);
  const tIndex = tickets.findIndex((t) => t.id.toLowerCase() === ticketId.toLowerCase());
  if (tIndex === -1) {
    throw new Error(`Ticket not found: ${ticketId}`);
  }

  tickets[tIndex].status = status;
  tickets[tIndex].updated_at = new Date().toISOString();
  writeLocalFile(TICKETS_FILE, tickets);

  if (isSupabaseLive()) {
    try {
      const supabase = createAdminClient();
      await supabase
        .from("support_tickets")
        .update({ status, updated_at: tickets[tIndex].updated_at })
        .eq("id", tickets[tIndex].id);
    } catch (err) {
      console.warn("Failed to update ticket status in Supabase:", err);
    }
  }

  return tickets[tIndex];
}

export async function getWhatsAppSupportUrl(params?: { ticketId?: string; orderNumber?: string }): Promise<string> {
  const settings = await getBusinessSettings();
  const phone = settings.whatsapp_number.replace(/[^\d+]/g, "").replace(/^\+/, "");
  let text = "Hello VIFORGE 3D Support! I have an inquiry about my 3D printing order.";

  if (params?.ticketId) {
    text = `Hello VIFORGE 3D Support! Inquiring regarding Ticket ${params.ticketId}.`;
  } else if (params?.orderNumber) {
    text = `Hello VIFORGE 3D Support! Inquiring regarding Order ${params.orderNumber}.`;
  }

  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}

