import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { createCustomRequest, getCustomRequests, UploadedFileItem } from "@/lib/requestsStore";
import { validateUploadedFile } from "@/lib/fileValidator";
import { checkIsAdmin, getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

// 1. GET ALL REQUESTS (Admin or Logged-in Customer)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status") || undefined;
    const search = searchParams.get("search") || undefined;

    const isAdmin = await checkIsAdmin(request);
    const currentUser = await getCurrentUser();

    // Admin mode strictly requires verified administrator authorization
    const adminMode = isAdmin;

    const requests = await getCustomRequests({
      admin: adminMode,
      userId: currentUser?.id,
      status,
      search,
    });

    return NextResponse.json({ requests });
  } catch (err: any) {
    return apiError(err);
  }
}

// 2. CREATE NEW CUSTOM 3D PRINT REQUEST
export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();

    // Required fields check
    const customer_name = (formData.get("customer_name") as string)?.trim();
    const customer_email = (formData.get("customer_email") as string)?.trim().toLowerCase();
    const customer_phone = (formData.get("customer_phone") as string)?.trim();
    const model_description = (formData.get("model_description") as string)?.trim();

    if (!customer_name || !customer_email || !customer_phone) {
      return NextResponse.json(
        { error: "Customer name, email address, and phone number are required." },
        { status: 400 }
      );
    }

    if (!model_description) {
      return NextResponse.json(
        { error: "A description of the model or project requirements is required." },
        { status: 400 }
      );
    }

    // Optional fields
    const quantity = parseInt(formData.get("quantity") as string, 10) || 1;
    const length_mm = parseFloat(formData.get("length_mm") as string) || null;
    const width_mm = parseFloat(formData.get("width_mm") as string) || null;
    const height_mm = parseFloat(formData.get("height_mm") as string) || null;
    const preferred_material = (formData.get("preferred_material") as string)?.trim() || "VIFORGE Standard PLA";
    const preferred_color = (formData.get("preferred_color") as string)?.trim() || "Polar White";
    const deadline = (formData.get("deadline") as string)?.trim() || null;
    const delivery_preference = ((formData.get("delivery_preference") as string) || "courier") as "courier" | "pickup";
    const additional_instructions = (formData.get("additional_instructions") as string)?.trim() || null;

    // Process files from formData
    const files: UploadedFileItem[] = [];
    const allEntries = Array.from(formData.entries());

    for (const [key, value] of allEntries) {
      if (value instanceof File && value.size > 0) {
        const file = value as File;
        const arrayBuf = await file.arrayBuffer();
        const buffer = Buffer.from(arrayBuf);

        const isModelField = key.includes("model") || key === "files" || file.name.match(/\.(stl|obj|3mf)$/i);
        const expectedCat = isModelField ? "model" : "reference_image";

        // Server-side content validation
        const valResult = validateUploadedFile(
          buffer,
          file.name,
          file.type,
          expectedCat
        );

        if (!valResult.valid) {
          return NextResponse.json(
            { error: `Validation error for '${file.name}': ${valResult.error}` },
            { status: 400 }
          );
        }

        files.push({
          buffer,
          fileName: file.name,
          fileSize: file.size,
          mimeType: valResult.mimeType,
          detectedFormat: valResult.detectedFormat,
          isModel: valResult.isModel,
          fileCategory: valResult.fileCategory,
        });
      }
    }

    // Customer can submit with or without file if sufficiently described
    const currentUser = await getCurrentUser();

    const created = await createCustomRequest(
      {
        customer_name,
        customer_email,
        customer_phone,
        model_description,
        quantity,
        length_mm,
        width_mm,
        height_mm,
        preferred_material,
        preferred_color,
        deadline,
        delivery_preference,
        additional_instructions,
        user_id: currentUser?.id || null,
      },
      files
    );

    return NextResponse.json(
      {
        success: true,
        message: "Custom 3D printing request submitted successfully.",
        request: created,
        request_number: created.request_number,
        customer_token: created.customer_token,
      },
      { status: 201 }
    );
  } catch (err: any) {
    console.error("Custom request creation failed:", err);
    return apiError(err);
  }
}
