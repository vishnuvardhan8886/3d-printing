"use client";

import React, { useState, useEffect } from "react";
import {
  LifeBuoy,
  MessageCircle,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  AlertCircle,
  Send,
  Eye,
  Shield,
  Phone,
  Mail,
  X,
  User,
  Paperclip,
} from "lucide-react";

export default function AdminSupportPage() {
  const [tickets, setTickets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  // Active drawer state
  const [selectedTicket, setSelectedTicket] = useState<any | null>(null);
  const [replyMessage, setReplyMessage] = useState("");
  const [isInternalNote, setIsInternalNote] = useState(false);
  const [sendingReply, setSendingReply] = useState(false);

  const fetchTickets = async () => {
    try {
      setLoading(true);
      const url = statusFilter
        ? `/api/admin/support/tickets?status=${encodeURIComponent(statusFilter)}`
        : "/api/admin/support/tickets";

      const res = await fetch(url);
      const data = await res.json();
      if (data.success) {
        setTickets(data.tickets || []);
      }
    } catch (err) {
      console.error("Failed to load support tickets:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets();
  }, [statusFilter]);

  const handleOpenTicket = async (ticketId: string) => {
    try {
      const res = await fetch(`/api/admin/support/tickets/${ticketId}`);
      const data = await res.json();
      if (data.success) {
        setSelectedTicket(data.ticket);
      }
    } catch (err) {
      console.error("Failed to fetch ticket details:", err);
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyMessage.trim() || !selectedTicket) return;

    try {
      setSendingReply(true);
      const res = await fetch(`/api/admin/support/tickets/${selectedTicket.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: replyMessage.trim(),
          senderName: "VIFORGE Support (Staff)",
          isInternalNote,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to post message");
      }

      setSelectedTicket((prev: any) => ({
        ...prev,
        messages: [...(prev.messages || []), data.message],
      }));
      setReplyMessage("");
      fetchTickets(); // Refresh overview counts
    } catch (err: any) {
      alert(err.message || "Failed to post reply");
    } finally {
      setSendingReply(false);
    }
  };

  const handleStatusChange = async (newStatus: string) => {
    if (!selectedTicket) return;
    try {
      const res = await fetch(`/api/admin/support/tickets/${selectedTicket.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();
      if (data.success) {
        setSelectedTicket(data.ticket);
        fetchTickets();
      }
    } catch (err) {
      console.error("Failed to update status:", err);
    }
  };

  const filteredTickets = tickets.filter((t) => {
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        t.id.toLowerCase().includes(q) ||
        t.customer_name.toLowerCase().includes(q) ||
        t.customer_email.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q) ||
        (t.order_number && t.order_number.toLowerCase().includes(q))
      );
    }
    return true;
  });

  return (
    <div className="space-y-8 max-w-7xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-primary uppercase tracking-wider bg-primary/10 px-2.5 py-0.5 rounded-md">
              Helpdesk & Care
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-content-primary tracking-tight mt-1">
            Customer Support Tickets
          </h1>
          <p className="text-xs text-content-secondary mt-1">
            Resolve delivery tracking inquiries, print tolerance questions, customer refunds, and internal operator notes.
          </p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-content-secondary absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Search by ticket #, customer name, email, or order number..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 rounded-2xl bg-surface border border-border text-xs focus:outline-none focus:border-primary shadow-soft"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-2.5 rounded-2xl bg-surface border border-border text-xs focus:outline-none focus:border-primary shadow-soft"
        >
          <option value="">All Ticket Statuses</option>
          <option value="open">Open</option>
          <option value="in_progress">In Progress</option>
          <option value="waiting_for_customer">Waiting for Customer</option>
          <option value="resolved">Resolved</option>
          <option value="closed">Closed</option>
        </select>
      </div>

      {/* Tickets Table */}
      {loading ? (
        <div className="py-24 text-center space-y-3">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs text-content-secondary">Loading support tickets...</p>
        </div>
      ) : filteredTickets.length === 0 ? (
        <div className="p-12 text-center bg-surface border border-border rounded-3xl space-y-2">
          <LifeBuoy className="w-10 h-10 text-primary mx-auto opacity-50" />
          <h3 className="text-sm font-bold text-content-primary">No support tickets found</h3>
          <p className="text-xs text-content-secondary">All customer inquiries are fully resolved.</p>
        </div>
      ) : (
        <div className="rounded-3xl bg-surface border border-border overflow-hidden shadow-soft">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FAFBFD] border-b border-border text-[#788397] font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3.5 px-4">Ticket Ref</th>
                  <th className="py-3.5 px-4">Customer</th>
                  <th className="py-3.5 px-4">Subject</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4 text-center">Priority</th>
                  <th className="py-3.5 px-4 text-center">Status</th>
                  <th className="py-3.5 px-4 text-right">Updated</th>
                  <th className="py-3.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredTickets.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3.5 px-4">
                      <span className="font-mono font-bold text-primary">{t.id}</span>
                      {t.order_number && (
                        <span className="block text-[10px] font-mono text-content-secondary">
                          {t.order_number}
                        </span>
                      )}
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="font-bold text-content-primary block">{t.customer_name}</span>
                      <span className="text-[11px] text-content-secondary">{t.customer_email}</span>
                    </td>

                    <td className="py-3.5 px-4 font-medium text-content-primary max-w-xs truncate">
                      {t.subject}
                    </td>

                    <td className="py-3.5 px-4 text-content-secondary capitalize">
                      {t.category.replace("_", " ")}
                    </td>

                    <td className="py-3.5 px-4 text-center">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${t.priority === "urgent"
                          ? "bg-rose-50 text-rose-700"
                          : t.priority === "high"
                            ? "bg-amber-50 text-amber-700"
                            : "bg-slate-100 text-[#788397]"
                          }`}
                      >
                        {t.priority}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-center">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${t.status === "open"
                          ? "bg-rose-50 text-rose-700 border border-rose-200"
                          : t.status === "in_progress"
                            ? "bg-amber-50 text-amber-700 border border-amber-200"
                            : t.status === "resolved"
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : "bg-slate-100 text-[#788397]"
                          }`}
                      >
                        {t.status.replace("_", " ")}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-right text-[11px] text-content-secondary">
                      {new Date(t.updated_at).toLocaleDateString()}
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleOpenTicket(t.id)}
                        className="px-3 py-1.5 rounded-lg bg-surface border border-border hover:bg-slate-100 text-xs font-bold text-content-primary shadow-soft"
                      >
                        View Thread
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Ticket Details Drawer */}
      {selectedTicket && (
        <div className="fixed inset-0 z-50 flex items-center justify-end bg-black/40 backdrop-blur-xs">
          <div className="w-full max-w-xl h-full bg-surface border-l border-border p-6 shadow-soft-xl flex flex-col justify-between overflow-y-auto space-y-6 animate-in slide-in-from-right duration-200">
            {/* Drawer Header */}
            <div className="space-y-4 border-b border-border pb-4">
              <div className="flex justify-between items-start">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-primary text-base">{selectedTicket.id}</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-slate-100 text-[#253047]">
                      {selectedTicket.status.replace("_", " ")}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-content-primary mt-1">{selectedTicket.subject}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedTicket(null)}
                  className="p-1 rounded-lg text-content-secondary hover:text-content-primary"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Customer info */}
              <div className="grid grid-cols-2 gap-3 p-3 rounded-2xl bg-background border border-border text-xs">
                <div>
                  <span className="text-content-secondary font-medium block">Customer</span>
                  <span className="font-bold text-content-primary block">{selectedTicket.customer_name}</span>
                  <span className="text-[11px] text-content-secondary">{selectedTicket.customer_email}</span>
                </div>
                <div>
                  <span className="text-content-secondary font-medium block">Related Order</span>
                  <span className="font-mono font-bold text-content-primary block">
                    {selectedTicket.order_number || "None"}
                  </span>
                  <span className="text-[11px] text-content-secondary capitalize">
                    {selectedTicket.category.replace("_", " ")}
                  </span>
                </div>
              </div>

              {/* Status Update Dropdown */}
              <div className="flex items-center justify-between text-xs pt-1">
                <span className="font-semibold text-content-secondary">Update Ticket Status:</span>
                <select
                  value={selectedTicket.status}
                  onChange={(e) => handleStatusChange(e.target.value)}
                  className="px-3 py-1.5 rounded-xl bg-background border border-border text-xs font-bold text-content-primary"
                >
                  <option value="open">Open</option>
                  <option value="in_progress">In Progress</option>
                  <option value="waiting_for_customer">Waiting for Customer</option>
                  <option value="resolved">Resolved</option>
                  <option value="closed">Closed</option>
                </select>
              </div>
            </div>

            {/* Message Thread */}
            <div className="flex-1 space-y-3 overflow-y-auto pr-1">
              <span className="text-xs font-bold text-content-primary block">Ticket Thread & Internal Notes</span>
              <div className="space-y-3">
                {selectedTicket.messages?.map((m: any) => (
                  <div
                    key={m.id}
                    className={`p-4 rounded-2xl text-xs space-y-1.5 ${m.is_internal_note
                      ? "bg-amber-50 border border-amber-200 text-amber-950"
                      : m.sender === "admin"
                        ? "bg-[#E5EEFA] text-content-primary ml-6"
                        : "bg-slate-50 text-content-primary mr-6 border border-border"
                      }`}
                  >
                    <div className="flex justify-between items-center text-[10px]">
                      <div className="flex items-center gap-1.5">
                        {m.is_internal_note && (
                          <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-200 text-amber-900 uppercase">
                            Staff Note
                          </span>
                        )}
                        <span className="font-bold text-content-primary">{m.sender_name}</span>
                      </div>
                      <span className="text-content-secondary">
                        {new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </div>
                    <p className="whitespace-pre-line leading-relaxed">{m.message}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Reply Composer */}
            <form onSubmit={handleSendReply} className="border-t border-border pt-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isInternalNote}
                    onChange={(e) => setIsInternalNote(e.target.checked)}
                    className="w-4 h-4 rounded text-amber-600 focus:ring-amber-500"
                  />
                  <span className={`font-semibold ${isInternalNote ? "text-amber-800" : "text-content-secondary"}`}>
                    Internal Staff Note (Never visible to customer)
                  </span>
                </label>
              </div>

              <textarea
                rows={3}
                placeholder={
                  isInternalNote
                    ? "Add internal operator notes regarding slicing, printer allocation, or courier updates..."
                    : "Type response to customer..."
                }
                value={replyMessage}
                onChange={(e) => setReplyMessage(e.target.value)}
                className={`w-full px-3.5 py-2.5 rounded-xl border text-xs focus:outline-none ${isInternalNote
                  ? "bg-amber-50/50 border-amber-200 focus:border-amber-400"
                  : "bg-background border-border focus:border-primary"
                  }`}
              />

              <div className="flex justify-end gap-3">
                <button
                  type="submit"
                  disabled={sendingReply || !replyMessage.trim()}
                  className={`px-5 py-2.5 rounded-xl text-white font-bold text-xs shadow-soft transition-all disabled:opacity-50 flex items-center gap-1.5 ${isInternalNote ? "bg-amber-600 hover:bg-amber-700" : "bg-primary hover:bg-primary-hover"
                    }`}
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{sendingReply ? "Posting..." : isInternalNote ? "Save Staff Note" : "Send Response"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

