import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { getSecureRequestFile } from "@/lib/requestsStore";
import { checkIsAdmin, getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string; fileId: string } }
) {
  try {
    const { searchParams } = new URL(request.url);
    const token = searchParams.get("token") || undefined;

    const isAdmin = await checkIsAdmin(request);
    const currentUser = await getCurrentUser();
    const adminMode = isAdmin;

    const fileData = await getSecureRequestFile(params.id, params.fileId, {
      admin: adminMode,
      userId: currentUser?.id,
      token,
    });

    if (!fileData) {
      return NextResponse.json(
        { error: "File not found or access unauthorized." },
        { status: 404 }
      );
    }

    const encodedFilename = encodeURIComponent(fileData.fileName);

    return new NextResponse(new Uint8Array(fileData.buffer), {
      status: 200,
      headers: {
        "Content-Type": fileData.mimeType || "application/octet-stream",
        "Content-Length": String(fileData.buffer.length),
        "Content-Disposition": `attachment; filename="${fileData.fileName}"; filename*=UTF-8''${encodedFilename}`,
        "Cache-Control": "private, no-cache, no-store, must-revalidate",
      },
    });
  } catch (err: any) {
    return apiError(err);
  }
}
