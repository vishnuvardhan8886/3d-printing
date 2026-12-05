"use client";

import React, { useEffect, useState } from "react";
import { CustomRequest, CustomRequestStatus, RequestFile } from "@/types/database";
import { ThreeModelViewer } from "@/components/ThreeModelViewer";
import {
  FileQuestion,
  Search,
  Filter,
  RefreshCw,
  Eye,
  Download,
  Clock,
  CheckCircle2,
  AlertCircle,
  X,
  MessageSquare,
  Truck,
  Box,
  Calendar,
  Phone,
  Mail,
  User,
  Layers,
  Save,
  HelpCircle,
  ChevronRight,
  ExternalLink,
  Sparkles,
} from "lucide-react";

export default function AdminRequestsPage() {
  const [requests, setRequests] = useState<CustomRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  // Selected request for inspection drawer
  const [selectedRequest, setSelectedRequest] = useState<CustomRequest | null>(null);
  const [active3DFile, setActive3DFile] = useState<RequestFile | null>(null);

  // Status update state inside drawer
  const [newStatus, setNewStatus] = useState<CustomRequestStatus>("under_review");
  const [adminNote, setAdminNote] = useState("");
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [updateSuccess, setUpdateSuccess] = useState(false);

  const fetchRequests = async () => {
    setLoading(true);
    try {
      let url = "/api/requests?admin=true";
      const params = new URLSearchParams();
      if (statusFilter !== "all") params.append("status", statusFilter);
      if (search.trim()) params.append("search", search.trim());
      if (params.toString()) url += `&${params.toString()}`;

      const res = await fetch(url);
      const json = await res.json();
      if (json.requests) {
        setRequests(json.requests);
      }
    } catch (err) {
      console.error("Failed to fetch custom requests:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, [statusFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchRequests();
  };

  const openDrawer = (req: CustomRequest) => {
    setSelectedRequest(req);
    setNewStatus(req.status);
    setAdminNote(req.admin_notes || "");
    setUpdateSuccess(false);

    // Pick first 3D model file for 3D inspection
    const firstModel = req.files?.find((f) => f.is_model);
    setActive3DFile(firstModel || null);
  };

  const handleStatusUpdate = async (overrideStatus?: CustomRequestStatus, overrideNote?: string) => {
    if (!selectedRequest) return;
    setUpdatingStatus(true);
    setUpdateSuccess(false);

    const targetStatus = overrideStatus || newStatus;
    const targetNote = overrideNote !== undefined ? overrideNote : adminNote;

    try {
      const res = await fetch(`/api/requests/${selectedRequest.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: targetStatus,
          note: targetNote,
        }),
      });

      const json = await res.json();
      if (res.ok && json.request) {
        setSelectedRequest(json.request);
        setRequests((prev) =>
          prev.map((r) => (r.id === json.request.id ? json.request : r))
        );
        setUpdateSuccess(true);
        setTimeout(() => setUpdateSuccess(false), 3000);
      }
    } catch (err) {
      console.error("Failed to update request:", err);
    } finally {
      setUpdatingStatus(false);
    }
  };

  // Status configuration badges
  const getStatusBadge = (status: CustomRequestStatus) => {
    switch (status) {
      case "submitted":
        return <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200">New / Submitted</span>;
      case "under_review":
        return <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">Under Review</span>;
      case "need_more_info":
        return <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-purple-50 text-purple-700 border border-purple-200">Needs Customer Info</span>;
      case "ready_for_quotation":
        return <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">Ready for Quote</span>;
      case "quoted":
        return <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">Quotation Sent</span>;
      case "accepted":
        return <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-teal-50 text-teal-800 border border-teal-200">Accepted by Client</span>;
      case "rejected":
        return <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">Rejected</span>;
      case "cancelled":
        return <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-100 text-slate-600 border border-slate-200">Cancelled</span>;
      default:
        return <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700">{status}</span>;
    }
  };

  // KPI calculations
  const totalCount = requests.length;
  const newCount = requests.filter((r) => r.status === "submitted").length;
  const underReviewCount = requests.filter((r) => r.status === "under_review").length;
  const needInfoCount = requests.filter((r) => r.status === "need_more_info").length;
  const readyQuoteCount = requests.filter((r) => r.status === "ready_for_quotation").length;

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-content-primary tracking-tight">
            Custom 3D Printing Requests
          </h1>
          <p className="text-xs text-content-secondary mt-1">
            Review incoming customer CAD geometries, verify tolerances, and prepare quotations.
          </p>
        </div>

        <button
          onClick={fetchRequests}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-surface text-xs font-semibold text-content-primary hover:bg-slate-50 transition-colors shadow-xs"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          <span>Refresh Queue</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="p-4 rounded-2xl bg-surface border border-border shadow-soft">
          <span className="text-[10px] text-content-secondary font-semibold uppercase block">Total Requests</span>
          <span className="text-xl font-extrabold text-content-primary">{totalCount}</span>
        </div>

        <div className="p-4 rounded-2xl bg-blue-50/60 border border-blue-200/60 shadow-soft">
          <span className="text-[10px] text-blue-700 font-semibold uppercase block">New Submissions</span>
          <span className="text-xl font-extrabold text-blue-900">{newCount}</span>
        </div>

        <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200/60 shadow-soft">
          <span className="text-[10px] text-amber-700 font-semibold uppercase block">In Engineering Review</span>
          <span className="text-xl font-extrabold text-amber-900">{underReviewCount}</span>
        </div>

        <div className="p-4 rounded-2xl bg-purple-50/60 border border-purple-200/60 shadow-soft">
          <span className="text-[10px] text-purple-700 font-semibold uppercase block">Needs Client Info</span>
          <span className="text-xl font-extrabold text-purple-900">{needInfoCount}</span>
        </div>

        <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200/60 shadow-soft">
          <span className="text-[10px] text-emerald-700 font-semibold uppercase block">Ready for Quotation</span>
          <span className="text-xl font-extrabold text-emerald-900">{readyQuoteCount}</span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 rounded-2xl bg-surface border border-border shadow-soft flex flex-col md:flex-row items-center justify-between gap-3">
        {/* Search */}
        <form onSubmit={handleSearchSubmit} className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-content-secondary absolute left-3.5 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by ref #, customer or email..."
            className="w-full pl-9 pr-3.5 py-1.5 rounded-xl border border-border text-xs text-content-primary bg-background focus:outline-none focus:border-primary"
          />
        </form>

        {/* Status Filters */}
        <div className="flex flex-wrap items-center gap-1.5 w-full md:w-auto">
          {[
            { id: "all", label: "All" },
            { id: "submitted", label: "New" },
            { id: "under_review", label: "Under Review" },
            { id: "need_more_info", label: "Needs Info" },
            { id: "ready_for_quotation", label: "Ready to Quote" },
            { id: "quoted", label: "Quoted" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                statusFilter === tab.id
                  ? "bg-primary text-white shadow-soft"
                  : "bg-slate-50 text-content-secondary hover:text-content-primary hover:bg-slate-100"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Requests Table */}
      <div className="bg-surface rounded-2xl border border-border shadow-soft overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-xs font-semibold text-content-secondary flex flex-col items-center justify-center space-y-2">
            <RefreshCw className="w-5 h-5 animate-spin text-primary" />
            <span>Loading incoming requests...</span>
          </div>
        ) : requests.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 text-content-secondary flex items-center justify-center mx-auto">
              <FileQuestion className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-bold text-content-primary">No Requests Found</h3>
            <p className="text-xs text-content-secondary max-w-sm mx-auto">
              No custom printing requests match the selected status filter or search query.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-border text-content-secondary uppercase text-[10px] font-bold tracking-wider">
                <tr>
                  <th className="py-3 px-4">Ref Number</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Model Description</th>
                  <th className="py-3 px-4">Specifications</th>
                  <th className="py-3 px-4">CAD Files</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border font-medium">
                {requests.map((req) => {
                  const modelsCount = req.files?.filter((f) => f.is_model).length || 0;
                  const imagesCount = req.files?.filter((f) => !f.is_model).length || 0;

                  return (
                    <tr
                      key={req.id}
                      className="hover:bg-slate-50/70 transition-colors cursor-pointer"
                      onClick={() => openDrawer(req)}
                    >
                      <td className="py-3 px-4 font-mono font-bold text-content-primary whitespace-nowrap">
                        {req.request_number}
                        <span className="block text-[10px] text-content-secondary font-normal font-sans">
                          {new Date(req.created_at).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-bold text-content-primary">{req.customer_name}</div>
                        <div className="text-[11px] text-content-secondary">{req.customer_email}</div>
                        <div className="text-[10px] text-content-secondary">{req.customer_phone}</div>
                      </td>

                      <td className="py-3 px-4 max-w-xs">
                        <p className="text-content-primary line-clamp-2">{req.model_description}</p>
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap space-y-0.5">
                        <div className="text-content-primary font-semibold">
                          Qty: <strong>{req.quantity}</strong> • {req.preferred_material}
                        </div>
                        {req.dimensions && (
                          <div className="text-[11px] text-content-secondary">{req.dimensions}</div>
                        )}
                        <div className="text-[10px] text-content-secondary flex items-center gap-1">
                          <Truck className="w-3 h-3" />
                          <span>{req.delivery_preference === "courier" ? "Courier" : "Studio Pickup"}</span>
                        </div>
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          {modelsCount > 0 ? (
                            <span className="px-2 py-0.5 rounded-md bg-accent-blue text-primary font-bold text-[10px]">
                              {modelsCount} CAD {modelsCount === 1 ? "mesh" : "meshes"}
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-md bg-slate-100 text-content-secondary text-[10px]">
                              No 3D file
                            </span>
                          )}
                          {imagesCount > 0 && (
                            <span className="px-1.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-[10px] font-semibold">
                              +{imagesCount} img
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap">
                        {getStatusBadge(req.status)}
                      </td>

                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openDrawer(req);
                          }}
                          className="px-3 py-1.5 rounded-xl bg-primary/10 text-primary hover:bg-primary/20 font-semibold text-xs transition-colors"
                        >
                          Review & Inspect
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* INSPECTION MODAL / DRAWER */}
      {selectedRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs overflow-y-auto">
          <div className="relative w-full max-w-4xl bg-surface rounded-3xl shadow-2xl border border-border p-6 space-y-6 max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95">
            {/* Header */}
            <div className="flex items-center justify-between pb-4 border-b border-border">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-accent-blue text-primary flex items-center justify-center shadow-xs">
                  <Box className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-bold text-content-primary">
                      {selectedRequest.request_number}
                    </h2>
                    {getStatusBadge(selectedRequest.status)}
                  </div>
                  <p className="text-xs text-content-secondary">
                    Submitted on{" "}
                    {new Date(selectedRequest.created_at).toLocaleString("en-IN", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedRequest(null)}
                className="p-2 rounded-xl text-content-secondary hover:text-content-primary hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Grid Layout: Left Spec + 3D View, Right Status + Notes */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Details (7 cols) */}
              <div className="lg:col-span-7 space-y-4">
                {/* 3D Model Interactive Preview */}
                {active3DFile ? (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-content-primary flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-primary" />
                        <span>Interactive CAD Inspection: {active3DFile.file_name}</span>
                      </span>
                      <a
                        href={`/api/requests/${selectedRequest.id}/files/${active3DFile.id}/download?admin=true`}
                        className="text-primary hover:underline font-semibold flex items-center gap-1"
                        download
                      >
                        <Download className="w-3 h-3" />
                        <span>Download Mesh</span>
                      </a>
                    </div>

                    <ThreeModelViewer
                      fileUrl={`/api/requests/${selectedRequest.id}/files/${active3DFile.id}/download?admin=true`}
                      fileName={active3DFile.file_name}
                      className="h-[320px]"
                    />
                  </div>
                ) : (
                  <div className="p-8 rounded-2xl bg-slate-50 border border-dashed border-border text-center space-y-2">
                    <FileQuestion className="w-8 h-8 text-content-secondary mx-auto" />
                    <span className="text-xs font-bold text-content-primary block">
                      No 3D Model Attached
                    </span>
                    <p className="text-[11px] text-content-secondary">
                      Customer requested custom CAD design or provided verbal project description.
                    </p>
                  </div>
                )}

                {/* Attached Files List & Downloads */}
                {selectedRequest.files && selectedRequest.files.length > 0 && (
                  <div className="p-4 rounded-2xl bg-slate-50 border border-border space-y-2.5">
                    <span className="text-xs font-bold text-content-primary block">
                      Customer Uploaded Files ({selectedRequest.files.length})
                    </span>

                    <div className="space-y-1.5">
                      {selectedRequest.files.map((file) => (
                        <div
                          key={file.id}
                          className="p-2.5 rounded-xl bg-white border border-border flex items-center justify-between text-xs"
                        >
                          <div className="flex items-center gap-2 truncate pr-2">
                            <span
                              className={`px-1.5 py-0.5 rounded text-[9px] font-bold font-mono ${
                                file.is_model
                                  ? "bg-primary text-white"
                                  : "bg-emerald-600 text-white"
                              }`}
                            >
                              {file.is_model ? "3D" : "IMG"}
                            </span>
                            <span className="font-semibold text-content-primary truncate">
                              {file.file_name}
                            </span>
                            <span className="text-[10px] text-content-secondary">
                              ({(file.file_size_bytes / (1024 * 1024)).toFixed(2)} MB)
                            </span>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {file.is_model && (
                              <button
                                type="button"
                                onClick={() => setActive3DFile(file)}
                                className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-content-primary text-[10px] font-semibold"
                              >
                                View in 3D
                              </button>
                            )}

                            <a
                              href={`/api/requests/${selectedRequest.id}/files/${file.id}/download?admin=true`}
                              download
                              className="p-1.5 rounded-lg bg-primary/10 text-primary hover:bg-primary/20 text-xs transition-colors"
                              title="Download private file securely"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </a>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Customer Project Specifications */}
                <div className="p-4 rounded-2xl bg-surface border border-border space-y-3 text-xs">
                  <h4 className="font-bold text-content-primary">Project Requirements</h4>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-content-primary whitespace-pre-wrap leading-relaxed">
                    {selectedRequest.model_description}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-content-secondary">
                    <div>
                      <span className="text-[10px] uppercase font-semibold block">Quantity</span>
                      <strong className="text-content-primary">{selectedRequest.quantity} units</strong>
                    </div>

                    <div>
                      <span className="text-[10px] uppercase font-semibold block">Material</span>
                      <strong className="text-content-primary">{selectedRequest.preferred_material}</strong>
                    </div>

                    <div>
                      <span className="text-[10px] uppercase font-semibold block">Colour</span>
                      <strong className="text-content-primary">{selectedRequest.preferred_color || "Not specified"}</strong>
                    </div>

                    <div>
                      <span className="text-[10px] uppercase font-semibold block">Dimensions</span>
                      <strong className="text-content-primary">{selectedRequest.dimensions || "Not specified"}</strong>
                    </div>

                    <div>
                      <span className="text-[10px] uppercase font-semibold block">Deadline</span>
                      <strong className="text-content-primary">{selectedRequest.deadline || "Flexible"}</strong>
                    </div>

                    <div>
                      <span className="text-[10px] uppercase font-semibold block">Fulfillment</span>
                      <strong className="text-content-primary capitalize">{selectedRequest.delivery_preference}</strong>
                    </div>
                  </div>

                  {selectedRequest.additional_instructions && (
                    <div className="pt-2 border-t border-border">
                      <span className="text-[10px] uppercase font-semibold text-content-secondary block mb-1">
                        Additional Instructions / Tolerances
                      </span>
                      <p className="text-content-primary">{selectedRequest.additional_instructions}</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Right Management (5 cols) */}
              <div className="lg:col-span-5 space-y-4">
                {/* Customer Contact Card */}
                <div className="p-4 rounded-2xl bg-surface border border-border space-y-2 text-xs">
                  <h4 className="font-bold text-content-primary flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-primary" />
                    <span>Customer Details</span>
                  </h4>
                  <div className="space-y-1">
                    <div className="font-bold text-content-primary">{selectedRequest.customer_name}</div>
                    <div className="text-content-secondary flex items-center gap-1.5">
                      <Mail className="w-3 h-3 text-slate-400" />
                      <a href={`mailto:${selectedRequest.customer_email}`} className="hover:underline text-primary">
                        {selectedRequest.customer_email}
                      </a>
                    </div>
                    <div className="text-content-secondary flex items-center gap-1.5">
                      <Phone className="w-3 h-3 text-slate-400" />
                      <a
                        href={`https://wa.me/${selectedRequest.customer_phone.replace(/[^0-9]/g, "")}`}
                        target="_blank"
                        rel="noreferrer"
                        className="hover:underline text-emerald-600 font-semibold"
                      >
                        {selectedRequest.customer_phone} (WhatsApp)
                      </a>
                    </div>
                  </div>
                </div>

                {/* Status Updater */}
                <div className="p-4 rounded-2xl bg-surface border border-border space-y-3 text-xs">
                  <h4 className="font-bold text-content-primary">Update Status</h4>

                  <div>
                    <label className="text-[11px] font-semibold text-content-secondary block mb-1">
                      Fabrication Pipeline Stage
                    </label>
                    <select
                      value={newStatus}
                      onChange={(e) => setNewStatus(e.target.value as CustomRequestStatus)}
                      className="w-full px-3 py-2 rounded-xl border border-border font-bold text-content-primary bg-background focus:outline-none focus:border-primary"
                    >
                      <option value="submitted">New / Submitted</option>
                      <option value="under_review">Under Review (CAD Check)</option>
                      <option value="need_more_info">Needs Customer Info</option>
                      <option value="ready_for_quotation">Ready for Quotation</option>
                      <option value="quoted">Quotation Sent</option>
                      <option value="accepted">Accepted</option>
                      <option value="rejected">Rejected</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-content-secondary block mb-1">
                      Internal Admin / Staff Note
                    </label>
                    <textarea
                      rows={2}
                      value={adminNote}
                      onChange={(e) => setAdminNote(e.target.value)}
                      placeholder="Add notes for technicians or quoting staff..."
                      className="w-full px-3 py-2 rounded-xl border border-border text-content-primary bg-background focus:outline-none focus:border-primary"
                    />
                  </div>

                  {updateSuccess && (
                    <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Request status successfully updated!</span>
                    </div>
                  )}

                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={updatingStatus}
                      onClick={() => handleStatusUpdate()}
                      className="flex-1 py-2 rounded-xl bg-primary text-white font-bold hover:bg-primary-hover shadow-soft transition-all flex items-center justify-center gap-1.5 disabled:opacity-60"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>{updatingStatus ? "Saving..." : "Save Status"}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        handleStatusUpdate(
                          "need_more_info",
                          "Engineer requested clarification on wall thickness & infill."
                        )
                      }
                      className="px-3 py-2 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-700 font-bold border border-purple-200"
                      title="Quick Request Info"
                    >
                      Request Info
                    </button>
                  </div>
                </div>

                {/* Status Timeline History */}
                {selectedRequest.status_history && selectedRequest.status_history.length > 0 && (
                  <div className="p-4 rounded-2xl bg-surface border border-border space-y-2 text-xs">
                    <h4 className="font-bold text-content-primary">Status History</h4>
                    <div className="space-y-2 pt-1 border-l-2 border-border ml-2 pl-3">
                      {selectedRequest.status_history.map((entry, i) => (
                        <div key={i} className="relative space-y-0.5">
                          <div className="w-2 h-2 rounded-full bg-primary absolute -left-[17px] top-1" />
                          <div className="font-bold text-content-primary capitalize">
                            {entry.status.replace(/_/g, " ")}
                          </div>
                          {entry.note && (
                            <p className="text-[11px] text-content-secondary leading-snug">
                              {entry.note}
                            </p>
                          )}
                          <span className="text-[9px] text-slate-400 block font-mono">
                            {new Date(entry.updated_at).toLocaleString("en-IN", {
                              dateStyle: "short",
                              timeStyle: "short",
                            })}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
