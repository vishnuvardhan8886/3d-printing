"use client";

import React, { useState, useRef } from "react";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { ThreeModelViewer, ModelDimensions } from "@/components/ThreeModelViewer";
import {
  UploadCloud,
  FileCheck,
  FileText,
  X,
  Layers,
  Sparkles,
  CheckCircle2,
  Clock,
  Truck,
  ShieldCheck,
  ArrowRight,
  MessageCircle,
  AlertCircle,
  HelpCircle,
  Info,
  Calendar,
  Phone,
  Mail,
  User,
  Box,
} from "lucide-react";

interface UploadedFileState {
  id: string;
  file: File;
  name: string;
  size: number;
  isModel: boolean;
  format: string;
}

export default function CustomPrintPage() {
  // File Upload State
  const [modelFiles, setModelFiles] = useState<UploadedFileState[]>([]);
  const [imageFiles, setImageFiles] = useState<UploadedFileState[]>([]);
  const [selectedPreviewModelIndex, setSelectedPreviewModelIndex] = useState<number>(0);
  const [noModelCheckbox, setNoModelCheckbox] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  // Form Fields
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [modelDescription, setModelDescription] = useState("");
  const [quantity, setQuantity] = useState<number>(1);
  const [lengthMm, setLengthMm] = useState<string>("");
  const [widthMm, setWidthMm] = useState<string>("");
  const [heightMm, setHeightMm] = useState<string>("");
  const [preferredMaterial, setPreferredMaterial] = useState("VIFORGE Standard PLA");
  const [preferredColor, setPreferredColor] = useState("Polar White");
  const [deadline, setDeadline] = useState("");
  const [deliveryPreference, setDeliveryPreference] = useState<"courier" | "pickup">("courier");
  const [additionalInstructions, setAdditionalInstructions] = useState("");

  // Submission State
  const [submitting, setSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [submittedRequest, setSubmittedRequest] = useState<any | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  // Process selected files
  const handleProcessFiles = (incomingFiles: FileList | File[]) => {
    setError(null);
    const newModels: UploadedFileState[] = [];
    const newImages: UploadedFileState[] = [];

    Array.from(incomingFiles).forEach((f) => {
      const ext = f.name.split(".").pop()?.toLowerCase() || "";

      if (["stl", "obj", "3mf"].includes(ext)) {
        if (f.size > 100 * 1024 * 1024) {
          setError(`File '${f.name}' exceeds the 100MB limit.`);
          return;
        }
        newModels.push({
          id: `mod-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          file: f,
          name: f.name,
          size: f.size,
          isModel: true,
          format: ext.toUpperCase(),
        });
      } else if (["jpg", "jpeg", "png", "webp"].includes(ext)) {
        if (f.size > 10 * 1024 * 1024) {
          setError(`Reference image '${f.name}' exceeds the 10MB limit.`);
          return;
        }
        newImages.push({
          id: `img-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          file: f,
          name: f.name,
          size: f.size,
          isModel: false,
          format: ext.toUpperCase(),
        });
      } else {
        setError(`File '${f.name}' is not supported. Supported: .STL, .OBJ, .3MF, .JPG, .PNG, .WEBP.`);
      }
    });

    if (newModels.length > 0) {
      setModelFiles((prev) => [...prev, ...newModels]);
      setNoModelCheckbox(false);
    }
    if (newImages.length > 0) {
      setImageFiles((prev) => [...prev, ...newImages]);
    }
  };

  const handleDimensionsComputed = (dims: ModelDimensions) => {
    // Only prefill if fields are currently empty
    if (!lengthMm) setLengthMm(String(dims.lengthMm));
    if (!widthMm) setWidthMm(String(dims.widthMm));
    if (!heightMm) setHeightMm(String(dims.heightMm));
  };

  const handleRemoveModel = (id: string) => {
    setModelFiles((prev) => prev.filter((m) => m.id !== id));
    if (selectedPreviewModelIndex >= modelFiles.length - 1) {
      setSelectedPreviewModelIndex(0);
    }
  };

  const handleRemoveImage = (id: string) => {
    setImageFiles((prev) => prev.filter((i) => i.id !== id));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!customerName.trim()) {
      setError("Please provide your full name.");
      return;
    }
    if (!customerEmail.trim()) {
      setError("Please provide your email address for quotations.");
      return;
    }
    if (!customerPhone.trim()) {
      setError("Please provide a WhatsApp or mobile phone number.");
      return;
    }
    if (!modelDescription.trim()) {
      setError("Please describe your project or 3D model requirements.");
      return;
    }

    if (modelFiles.length === 0 && !noModelCheckbox) {
      setError("Please upload at least one 3D file (.STL, .OBJ, .3MF) or check 'I don't have a 3D model file yet'.");
      return;
    }

    setSubmitting(true);
    setUploadProgress(15);

    try {
      const formData = new FormData();
      formData.append("customer_name", customerName.trim());
      formData.append("customer_email", customerEmail.trim().toLowerCase());
      formData.append("customer_phone", customerPhone.trim());
      formData.append("model_description", modelDescription.trim());
      formData.append("quantity", String(quantity));
      if (lengthMm) formData.append("length_mm", lengthMm);
      if (widthMm) formData.append("width_mm", widthMm);
      if (heightMm) formData.append("height_mm", heightMm);
      formData.append("preferred_material", preferredMaterial);
      formData.append("preferred_color", preferredColor);
      if (deadline) formData.append("deadline", deadline);
      formData.append("delivery_preference", deliveryPreference);
      if (additionalInstructions) formData.append("additional_instructions", additionalInstructions.trim());

      // Append 3D models
      modelFiles.forEach((m) => {
        formData.append("model_files", m.file);
      });

      // Append reference images
      imageFiles.forEach((img) => {
        formData.append("image_files", img.file);
      });

      setUploadProgress(45);

      const res = await fetch("/api/requests", {
        method: "POST",
        body: formData,
      });

      setUploadProgress(85);

      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Failed to submit request.");
      } else {
        setUploadProgress(100);
        setSubmittedRequest(json.request);
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    } catch (err: any) {
      setError(err.message || "Network failure during upload.");
    } finally {
      setSubmitting(false);
    }
  };

  const activePreviewModel = modelFiles[selectedPreviewModelIndex]?.file || null;

  return (
    <div className="min-h-screen flex flex-col bg-background text-content-primary">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {/* SUCCESS CONFIRMATION VIEW */}
        {submittedRequest ? (
          <div className="max-w-3xl mx-auto py-8 space-y-8 animate-in fade-in duration-500">
            <div className="p-8 sm:p-10 rounded-3xl bg-surface border border-border shadow-soft text-center space-y-4">
              <div className="w-16 h-16 rounded-3xl bg-accent-mint text-emerald-700 flex items-center justify-center mx-auto shadow-soft">
                <CheckCircle2 className="w-9 h-9" />
              </div>

              <div>
                <span className="text-[11px] font-bold tracking-widest text-primary uppercase block mb-1">
                  Request Confirmed
                </span>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-content-primary tracking-tight">
                  We've Received Your 3D Print Request!
                </h1>
                <p className="text-sm text-content-secondary mt-1 max-w-md mx-auto">
                  Our additive manufacturing team is reviewing your geometry and preparing your quotation.
                </p>
              </div>

              {/* Reference Badge */}
              <div className="inline-block p-4 rounded-2xl bg-[#E5EEFA]/50 border border-border/80">
                <span className="text-xs text-content-secondary block uppercase font-medium">
                  Tracking Reference Number
                </span>
                <span className="text-2xl font-black text-content-primary font-mono tracking-wider">
                  {submittedRequest.request_number}
                </span>
              </div>

              {/* What Happens Next Steps */}
              <div className="pt-6 border-t border-border grid grid-cols-1 sm:grid-cols-3 gap-4 text-left">
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
                  <div className="w-7 h-7 rounded-lg bg-primary/10 text-primary font-bold text-xs flex items-center justify-center">
                    1
                  </div>
                  <h4 className="text-xs font-bold text-content-primary">Mesh Slicing & QC</h4>
                  <p className="text-[11px] text-content-secondary leading-relaxed">
                    We inspect layer orientations, overhang angles, support requirements, and wall thickness.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
                  <div className="w-7 h-7 rounded-lg bg-primary/10 text-primary font-bold text-xs flex items-center justify-center">
                    2
                  </div>
                  <h4 className="text-xs font-bold text-content-primary">Quotation via Email</h4>
                  <p className="text-[11px] text-content-secondary leading-relaxed">
                    You'll receive a detailed quotation within 2 to 4 business hours sent to{" "}
                    <strong>{submittedRequest.customer_email}</strong>.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
                  <div className="w-7 h-7 rounded-lg bg-primary/10 text-primary font-bold text-xs flex items-center justify-center">
                    3
                  </div>
                  <h4 className="text-xs font-bold text-content-primary">50% Advance & Print</h4>
                  <p className="text-[11px] text-content-secondary leading-relaxed">
                    Approve the quotation, pay the 50% advance deposit via Razorpay, and production begins immediately.
                  </p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
                <a
                  href={`https://wa.me/918041234567?text=Hello%20VIFORGE%203D%20team,%20I%20just%20submitted%20request%20${submittedRequest.request_number}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-[#25D366] hover:bg-[#20bd5a] text-white text-xs font-bold flex items-center justify-center gap-2 shadow-soft transition-all"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Chat with Engineer on WhatsApp</span>
                </a>

                <button
                  type="button"
                  onClick={() => {
                    setSubmittedRequest(null);
                    setModelFiles([]);
                    setImageFiles([]);
                    setModelDescription("");
                  }}
                  className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-content-primary text-xs font-semibold transition-colors"
                >
                  Submit Another Project
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* FORM & 3D VIEWER CONTAINER */
          <div className="space-y-8">
            {/* Header / Intro */}
            <div className="max-w-3xl space-y-3">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent-blue/50 text-primary text-xs font-semibold border border-border">
                <Sparkles className="w-3.5 h-3.5" />
                <span>On-Demand Rapid Prototyping & Custom Production</span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-content-primary tracking-tight">
                Upload Your 3D Model & Get an Instant Quote
              </h1>
              <p className="text-sm text-content-secondary leading-relaxed">
                Upload your CAD model files (.STL, .OBJ, .3MF, .STEP) for instant local browser geometry inspection, or request design assistance. We manufacture in high-performance polymers with engineering tolerances.
              </p>

              {/* 4-Step Process Guide Card */}
              <div className="p-4 sm:p-5 rounded-2xl bg-surface border border-border/80 shadow-xs grid grid-cols-2 sm:grid-cols-4 gap-3 text-left pt-3">
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-primary uppercase tracking-wider block">Step 1</span>
                  <strong className="text-xs text-content-primary block">Upload 3D CAD</strong>
                  <span className="text-[11px] text-content-secondary leading-tight block">STL, OBJ, 3MF up to 100MB</span>
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-primary uppercase tracking-wider block">Step 2</span>
                  <strong className="text-xs text-content-primary block">3D Inspection</strong>
                  <span className="text-[11px] text-content-secondary leading-tight block">Interactive 3D preview</span>
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-primary uppercase tracking-wider block">Step 3</span>
                  <strong className="text-xs text-content-primary block">Quote & 50% Advance</strong>
                  <span className="text-[11px] text-content-secondary leading-tight block">Locks material & machine</span>
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-primary uppercase tracking-wider block">Step 4</span>
                  <strong className="text-xs text-content-primary block">8-Pt QC & Dispatch</strong>
                  <span className="text-[11px] text-content-secondary leading-tight block">Pay balance before delivery</span>
                </div>
              </div>
            </div>

            {error && (
              <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-800 flex items-start justify-between">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                  <span>{error}</span>
                </div>
                <button type="button" onClick={() => setError(null)} className="font-bold ml-2">×</button>
              </div>
            )}

            <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* LEFT COLUMN: 3D Model Upload, Interactive Viewer, & Images (7 cols) */}
              <div className="lg:col-span-7 space-y-6">
                {/* 1. Drag & Drop Upload Card */}
                <div className="p-6 rounded-3xl bg-surface border border-border shadow-soft space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-bold text-content-primary flex items-center gap-2">
                      <Box className="w-4 h-4 text-primary" />
                      <span>1. Upload 3D CAD Files & References</span>
                    </h3>
                    <span className="text-[11px] text-content-secondary">Max 100MB per model</span>
                  </div>

                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragOver(true);
                    }}
                    onDragLeave={() => setDragOver(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragOver(false);
                      if (e.dataTransfer.files) handleProcessFiles(e.dataTransfer.files);
                    }}
                    onClick={() => fileInputRef.current?.click()}
                    className={`p-8 border-2 border-dashed rounded-2xl flex flex-col items-center justify-center text-center cursor-pointer transition-all ${
                      dragOver
                        ? "border-primary bg-accent-blue/30 scale-[1.01]"
                        : "border-border hover:border-primary/50 hover:bg-slate-50/60"
                    }`}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      multiple
                      accept=".stl,.obj,.3mf,.png,.jpg,.jpeg,.webp"
                      className="hidden"
                      onChange={(e) => {
                        if (e.target.files) handleProcessFiles(e.target.files);
                      }}
                    />

                    <div className="w-12 h-12 rounded-2xl bg-accent-blue/60 text-primary flex items-center justify-center mb-3 shadow-xs">
                      <UploadCloud className="w-6 h-6" />
                    </div>

                    <h4 className="text-sm font-bold text-content-primary">
                      Drag & Drop your 3D files here
                    </h4>
                    <p className="text-xs text-content-secondary mt-1">
                      or <span className="text-primary font-semibold underline">browse from your device</span>
                    </p>

                    <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5 text-[10px] text-content-secondary font-medium">
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 font-mono">.STL</span>
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 font-mono">.OBJ</span>
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 font-mono">.3MF</span>
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 font-mono">.PNG / .JPG</span>
                    </div>
                  </div>

                  {/* No 3D File Checkbox */}
                  <div className="pt-1">
                    <label className="flex items-center gap-2.5 cursor-pointer text-xs text-content-primary">
                      <input
                        type="checkbox"
                        checked={noModelCheckbox}
                        onChange={(e) => setNoModelCheckbox(e.target.checked)}
                        className="w-4 h-4 rounded border-border accent-primary cursor-pointer"
                      />
                      <span className="font-medium">
                        I don't have a 3D model file yet (request custom 3D CAD modeling or quote from sketch/description)
                      </span>
                    </label>
                  </div>

                  {/* Attached Files List */}
                  {(modelFiles.length > 0 || imageFiles.length > 0) && (
                    <div className="space-y-2 pt-2 border-t border-border">
                      <span className="text-xs font-bold text-content-primary block mb-1">
                        Attached Files ({modelFiles.length + imageFiles.length}):
                      </span>

                      {/* Models List */}
                      {modelFiles.map((m, idx) => (
                        <div
                          key={m.id}
                          className={`p-2.5 rounded-xl border text-xs flex items-center justify-between transition-all ${
                            selectedPreviewModelIndex === idx
                              ? "bg-accent-blue/30 border-primary shadow-xs"
                              : "bg-slate-50 border-border"
                          }`}
                        >
                          <div
                            onClick={() => setSelectedPreviewModelIndex(idx)}
                            className="flex items-center gap-2 cursor-pointer flex-1 min-w-0 pr-2"
                          >
                            <span className="px-1.5 py-0.5 rounded bg-primary text-white font-mono text-[9px] font-bold">
                              {m.format}
                            </span>
                            <span className="font-semibold text-content-primary truncate">{m.name}</span>
                            <span className="text-[10px] text-content-secondary shrink-0">
                              ({(m.size / (1024 * 1024)).toFixed(2)} MB)
                            </span>
                            {selectedPreviewModelIndex === idx && (
                              <span className="text-[10px] text-primary font-bold ml-1">● Active Preview</span>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => handleRemoveModel(m.id)}
                            className="p-1 text-content-secondary hover:text-rose-600 rounded-md hover:bg-rose-50"
                            title="Remove file"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}

                      {/* Images List */}
                      {imageFiles.map((img) => (
                        <div
                          key={img.id}
                          className="p-2.5 rounded-xl bg-slate-50 border border-border text-xs flex items-center justify-between"
                        >
                          <div className="flex items-center gap-2 truncate pr-2">
                            <span className="px-1.5 py-0.5 rounded bg-emerald-600 text-white font-mono text-[9px] font-bold">
                              IMG
                            </span>
                            <span className="font-semibold text-content-primary truncate">{img.name}</span>
                            <span className="text-[10px] text-content-secondary shrink-0">
                              ({(img.size / 1024).toFixed(0)} KB)
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleRemoveImage(img.id)}
                            className="p-1 text-content-secondary hover:text-rose-600 rounded-md hover:bg-rose-50"
                            title="Remove image"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* 2. Three.js Interactive 3D Model Viewer */}
                {activePreviewModel && (
                  <div className="space-y-2 animate-in fade-in duration-300">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-content-primary flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-primary" />
                        <span>Mesh Geometry & Orientation Inspector</span>
                      </span>
                      <span className="text-[11px] text-content-secondary">
                        Showing: {modelFiles[selectedPreviewModelIndex]?.name}
                      </span>
                    </div>

                    <ThreeModelViewer
                      file={activePreviewModel}
                      onDimensionsComputed={handleDimensionsComputed}
                      className="h-[380px]"
                    />
                  </div>
                )}
              </div>

              {/* RIGHT COLUMN: Specifications & Customer Details (5 cols) */}
              <div className="lg:col-span-5 space-y-6">
                {/* 3. Specifications Card */}
                <div className="p-6 rounded-3xl bg-surface border border-border shadow-soft space-y-4">
                  <h3 className="text-base font-bold text-content-primary flex items-center gap-2">
                    <Layers className="w-4 h-4 text-primary" />
                    <span>2. Printing Specifications</span>
                  </h3>

                  <div>
                    <label className="text-xs font-semibold text-content-primary block mb-1">
                      Project / Part Description *
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={modelDescription}
                      onChange={(e) => setModelDescription(e.target.value)}
                      placeholder="e.g. Mechanical gear bracket with snap fit. Needs high structural rigidity and heat resistance..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-border text-xs text-content-primary bg-background focus:outline-none focus:border-primary"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-semibold text-content-primary block mb-1">
                        Quantity Needed *
                      </label>
                      <input
                        type="number"
                        min="1"
                        required
                        value={quantity}
                        onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value, 10) || 1))}
                        className="w-full px-3.5 py-2 rounded-xl border border-border text-xs font-bold text-content-primary bg-background focus:outline-none focus:border-primary"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-content-primary block mb-1">
                        Required Deadline
                      </label>
                      <input
                        type="date"
                        value={deadline}
                        onChange={(e) => setDeadline(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-border text-xs text-content-primary bg-background focus:outline-none focus:border-primary"
                      />
                    </div>
                  </div>

                  {/* Dimensions */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-semibold text-content-primary">
                        Dimensions in mm (L × W × H)
                      </label>
                      {activePreviewModel && (
                        <span className="text-[10px] text-primary font-medium">Auto-derived from CAD</span>
                      )}
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <input
                        type="number"
                        step="0.1"
                        placeholder="Length"
                        value={lengthMm}
                        onChange={(e) => setLengthMm(e.target.value)}
                        className="w-full px-2.5 py-2 rounded-xl border border-border text-xs text-content-primary bg-background focus:outline-none focus:border-primary"
                      />
                      <input
                        type="number"
                        step="0.1"
                        placeholder="Width"
                        value={widthMm}
                        onChange={(e) => setWidthMm(e.target.value)}
                        className="w-full px-2.5 py-2 rounded-xl border border-border text-xs text-content-primary bg-background focus:outline-none focus:border-primary"
                      />
                      <input
                        type="number"
                        step="0.1"
                        placeholder="Height"
                        value={heightMm}
                        onChange={(e) => setHeightMm(e.target.value)}
                        className="w-full px-2.5 py-2 rounded-xl border border-border text-xs text-content-primary bg-background focus:outline-none focus:border-primary"
                      />
                    </div>
                    <p className="text-[10px] text-content-secondary mt-1.5 leading-relaxed">
                      * Bounding-box estimate: Final wall thickness, shrinkage compensation, and standard engineering tolerances (±0.2mm FDM) are verified upon engineer slicing review.
                    </p>
                  </div>

                  {/* Material & Color */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-semibold text-content-primary block mb-1">
                        Preferred Material
                      </label>
                      <select
                        value={preferredMaterial}
                        onChange={(e) => setPreferredMaterial(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-border text-xs font-semibold text-content-primary bg-background focus:outline-none focus:border-primary"
                      >
                        <option value="VIFORGE Standard PLA">Standard PLA (Prototyping)</option>
                        <option value="VIFORGE Tough PLA+">Tough PLA+ (High Impact)</option>
                        <option value="VIFORGE High-Impact PETG">PETG (UV & Weather)</option>
                        <option value="VIFORGE Engineering ABS">ABS (Heat Resistant)</option>
                        <option value="VIFORGE Flex TPU 95A">TPU 95A (Flexible Rubber)</option>
                        <option value="VIFORGE 8K Precision UV Resin">8K UV Resin (Ultra-Detail)</option>
                        <option value="Recommend Best Material">Let Engineer Recommend</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-content-primary block mb-1">
                        Preferred Colour
                      </label>
                      <input
                        type="text"
                        value={preferredColor}
                        onChange={(e) => setPreferredColor(e.target.value)}
                        placeholder="e.g. Polar White, Matte Black"
                        className="w-full px-3 py-2 rounded-xl border border-border text-xs text-content-primary bg-background focus:outline-none focus:border-primary"
                      />
                    </div>
                  </div>

                  {/* Delivery Preference */}
                  <div>
                    <label className="text-xs font-semibold text-content-primary block mb-1.5">
                      Fulfillment Mode
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setDeliveryPreference("courier")}
                        className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
                          deliveryPreference === "courier"
                            ? "bg-accent-blue/50 border-primary text-primary font-bold shadow-xs"
                            : "bg-surface border-border text-content-secondary"
                        }`}
                      >
                        <Truck className="w-3.5 h-3.5" />
                        <span>Courier Delivery (All-India)</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setDeliveryPreference("pickup")}
                        className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
                          deliveryPreference === "pickup"
                            ? "bg-accent-lavender border-primary text-purple-900 font-bold shadow-xs"
                            : "bg-surface border-border text-content-secondary"
                        }`}
                      >
                        <Box className="w-3.5 h-3.5" />
                        <span>Local Studio Pickup</span>
                      </button>
                    </div>
                    <p className="text-[10px] text-content-secondary mt-1.5 leading-relaxed">
                      {deliveryPreference === "courier"
                        ? "Dispatched via insured express courier (BlueDart / Delhivery / DTDC) with AWB tracking."
                        : "Complimentary collection at our Indiranagar studio in Bengaluru once marked ready; secure 6-digit PIN verification required."}
                    </p>
                  </div>

                  {/* Additional Instructions */}
                  <div>
                    <label className="text-xs font-semibold text-content-primary block mb-1">
                      Additional Notes / Tolerances
                    </label>
                    <textarea
                      rows={2}
                      value={additionalInstructions}
                      onChange={(e) => setAdditionalInstructions(e.target.value)}
                      placeholder="e.g. Infill 30% gyroid, watertight wall requirements, assembly tolerances..."
                      className="w-full px-3 py-2 rounded-xl border border-border text-xs text-content-primary bg-background focus:outline-none focus:border-primary"
                    />
                  </div>
                </div>

                {/* 4. Customer Contact Details Card */}
                <div className="p-6 rounded-3xl bg-surface border border-border shadow-soft space-y-4">
                  <h3 className="text-base font-bold text-content-primary flex items-center gap-2">
                    <User className="w-4 h-4 text-primary" />
                    <span>3. Your Contact Details</span>
                  </h3>

                  <div>
                    <label className="text-xs font-semibold text-content-primary block mb-1">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="e.g. Aarav Sharma"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-border text-xs text-content-primary bg-background focus:outline-none focus:border-primary font-medium"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-content-primary block mb-1">
                      Email Address * (For Quote PDF)
                    </label>
                    <input
                      type="email"
                      required
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      placeholder="aarav@company.com"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-border text-xs text-content-primary bg-background focus:outline-none focus:border-primary font-medium"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-content-primary block mb-1">
                      Mobile Number / WhatsApp *
                    </label>
                    <input
                      type="tel"
                      required
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-border text-xs text-content-primary bg-background focus:outline-none focus:border-primary font-medium"
                    />
                  </div>

                  {/* Submission Progress bar */}
                  {submitting && (
                    <div className="space-y-1.5 pt-2">
                      <div className="flex justify-between text-[11px] font-semibold text-primary">
                        <span>Uploading CAD geometries securely...</span>
                        <span>{uploadProgress}%</span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full bg-primary transition-all duration-300 rounded-full"
                          style={{ width: `${uploadProgress}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {/* Milestone Payment Terms */}
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-border text-[11px] text-content-secondary leading-relaxed space-y-1">
                    <div className="flex items-center gap-1.5 font-bold text-content-primary">
                      <Sparkles className="w-3.5 h-3.5 text-primary" />
                      <span>Two-Stage Milestone Payment Terms</span>
                    </div>
                    <p>
                      Following engineer slicer review and quotation approval, custom manufacturing begins upon receipt of a <strong>50% advance deposit</strong>. The remaining 50% balance is settled upon photo QC verification before courier dispatch or studio collection.
                    </p>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3.5 rounded-2xl bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-soft transition-all flex items-center justify-center gap-2 disabled:opacity-60"
                  >
                    <span>{submitting ? "Submitting Custom Request..." : "Submit 3D Print Request"}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <div className="flex items-center justify-center gap-2 text-[10px] text-content-secondary pt-1 text-center">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>Your CAD files are stored privately in encrypted storage.</span>
                  </div>
                </div>
              </div>
            </form>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}

