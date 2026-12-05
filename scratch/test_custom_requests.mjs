// Comprehensive Test Suite: Phase 1 Custom 3D Print Request System
import fs from "fs";
import path from "path";

const BASE_URL = process.env.BASE_URL || "http://localhost:3005";

// Helper: build binary STL (134 bytes)
function createBinaryStlBuffer() {
  const buf = Buffer.alloc(134);
  buf.write("FORMORA 3D Binary STL Test Geometry", 0, "utf-8");
  buf.writeUInt32LE(1, 80); // 1 triangle
  // Normal (0,0,1)
  buf.writeFloatLE(0.0, 84);
  buf.writeFloatLE(0.0, 88);
  buf.writeFloatLE(1.0, 92);
  // Vertex 1 (0,0,0)
  buf.writeFloatLE(0.0, 96);
  buf.writeFloatLE(0.0, 100);
  buf.writeFloatLE(0.0, 104);
  // Vertex 2 (10,0,0)
  buf.writeFloatLE(10.0, 108);
  buf.writeFloatLE(0.0, 112);
  buf.writeFloatLE(0.0, 116);
  // Vertex 3 (0,10,0)
  buf.writeFloatLE(0.0, 120);
  buf.writeFloatLE(10.0, 124);
  buf.writeFloatLE(0.0, 128);
  // Attribute byte count = 0
  buf.writeUInt16LE(0, 132);
  return buf;
}

// Helper: build ASCII STL
function createAsciiStlBuffer() {
  const content = `solid formora_ascii_test
  facet normal 0.0 0.0 1.0
    outer loop
      vertex 0.0 0.0 25.0
      vertex 35.0 0.0 25.0
      vertex 35.0 45.0 25.0
    endloop
  endfacet
endsolid formora_ascii_test`;
  return Buffer.from(content, "utf-8");
}

// Helper: build Wavefront OBJ
function createObjBuffer() {
  const content = `# FORMORA 3D Wavefront OBJ Test Model
v 0.0 0.0 0.0
v 25.0 0.0 0.0
v 25.0 25.0 0.0
v 0.0 25.0 0.0
v 0.0 0.0 40.0
v 25.0 0.0 40.0
v 25.0 25.0 40.0
v 0.0 25.0 40.0
f 1 2 3 4
f 5 6 7 8
`;
  return Buffer.from(content, "utf-8");
}

// Helper: build 3MF (ZIP package signature PK\x03\x04)
function create3mfBuffer() {
  const buf = Buffer.alloc(100);
  buf[0] = 0x50; // P
  buf[1] = 0x4b; // K
  buf[2] = 0x03; // \x03
  buf[3] = 0x04; // \x04
  buf.write("[Content_Types].xml 3D/3dmodel.model", 30, "utf-8");
  return buf;
}

// Helper: build valid PNG image
function createPngBuffer() {
  const buf = Buffer.alloc(64);
  const pngSig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  for (let i = 0; i < pngSig.length; i++) {
    buf[i] = pngSig[i];
  }
  return buf;
}

async function runTests() {
  console.log("=== FORMORA 3D: PHASE 1 CUSTOM 3D PRINT REQUEST TEST SUITE ===\n");
  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`  ✓ PASS: ${message}`);
      passed++;
    } else {
      console.error(`  ✗ FAIL: ${message}`);
      failed++;
    }
  }

  try {
    // ----------------------------------------------------
    // TEST 1: Valid STL Upload & Request Creation
    // ----------------------------------------------------
    console.log("Test 1: Submit Request with Valid Binary & ASCII STL Files");
    const stlBin = createBinaryStlBuffer();
    const stlAscii = createAsciiStlBuffer();
    const pngRef = createPngBuffer();

    const fd1 = new FormData();
    fd1.append("customer_name", "Arjun Patel");
    fd1.append("customer_email", "arjun.patel@designstudio.in");
    fd1.append("customer_phone", "+91 98200 12345");
    fd1.append("model_description", "High precision enclosure bracket with M3 screw standoffs.");
    fd1.append("quantity", "4");
    fd1.append("length_mm", "75");
    fd1.append("width_mm", "45");
    fd1.append("height_mm", "25");
    fd1.append("preferred_material", "FORMORA Tough PLA+");
    fd1.append("preferred_color", "Matte Slate Grey");
    fd1.append("delivery_preference", "courier");
    fd1.append("deadline", "2026-11-25");
    fd1.append("additional_instructions", "100% infill around screw mounts, 0.16mm layer height.");

    fd1.append("model_files", new Blob([stlBin], { type: "application/octet-stream" }), "bracket_mount.stl");
    fd1.append("model_files", new Blob([stlAscii], { type: "text/plain" }), "baseplate.stl");
    fd1.append("image_files", new Blob([pngRef], { type: "image/png" }), "reference_diagram.png");

    const res1 = await fetch(`${BASE_URL}/api/requests`, {
      method: "POST",
      body: fd1,
    });
    const data1 = await res1.json();

    assert(res1.status === 201, "API returned status 201 for valid request");
    assert(Boolean(data1.request?.request_number), `Generated request number: ${data1.request?.request_number}`);
    assert(data1.request?.files?.length === 3, "All 3 files saved to private customer storage");
    assert(
      data1.request?.files?.filter((f) => f.is_model).length === 2,
      "2 models marked as 3D geometry"
    );
    assert(
      data1.request?.files?.filter((f) => !f.is_model).length === 1,
      "1 reference image saved"
    );
    assert(Boolean(data1.customer_token), "Guest customer access token generated");

    const req1Id = data1.request?.id;
    const req1Number = data1.request?.request_number;
    const req1Token = data1.customer_token;

    // ----------------------------------------------------
    // TEST 2: Valid OBJ Upload
    // ----------------------------------------------------
    console.log("\nTest 2: Submit Request with Valid Wavefront OBJ Geometry");
    const objBuf = createObjBuffer();
    const fd2 = new FormData();
    fd2.append("customer_name", "Pooja Reddy");
    fd2.append("customer_email", "pooja.reddy@techwear.com");
    fd2.append("customer_phone", "+91 98450 67890");
    fd2.append("model_description", "Ergonomic wearable watch housing with curvature.");
    fd2.append("quantity", "2");
    fd2.append("preferred_material", "FORMORA Flex TPU 95A");
    fd2.append("model_files", new Blob([objBuf], { type: "text/plain" }), "smartwatch_casing.obj");

    const res2 = await fetch(`${BASE_URL}/api/requests`, { method: "POST", body: fd2 });
    const data2 = await res2.json();
    assert(res2.status === 201, "OBJ model request created with status 201");
    assert(data2.request?.files?.[0]?.file_extension === "obj", "OBJ file extension preserved");

    // ----------------------------------------------------
    // TEST 3: Valid 3MF Upload
    // ----------------------------------------------------
    console.log("\nTest 3: Submit Request with 3MF Manufacturing Package");
    const mf3Buf = create3mfBuffer();
    const fd3 = new FormData();
    fd3.append("customer_name", "Devendra Sen");
    fd3.append("customer_email", "devendra@senmotors.in");
    fd3.append("customer_phone", "+91 97110 54321");
    fd3.append("model_description", "Dual-color drone motor arm assembly.");
    fd3.append("quantity", "1");
    fd3.append("preferred_material", "FORMORA Engineering ABS");
    fd3.append("model_files", new Blob([mf3Buf], { type: "application/octet-stream" }), "drone_arm_dual.3mf");

    const res3 = await fetch(`${BASE_URL}/api/requests`, { method: "POST", body: fd3 });
    const data3 = await res3.json();
    assert(res3.status === 201, "3MF model request created with status 201");
    assert(data3.request?.files?.[0]?.file_extension === "3mf", "3MF file extension preserved");

    // ----------------------------------------------------
    // TEST 4: Request Without Model (Design Assistance Request)
    // ----------------------------------------------------
    console.log("\nTest 4: Submit Request without 3D File (Verbal Specification)");
    const fd4 = new FormData();
    fd4.append("customer_name", "Ravi Verma");
    fd4.append("customer_email", "ravi.verma@startup.co");
    fd4.append("customer_phone", "+91 98199 88776");
    fd4.append(
      "model_description",
      "I need a custom cylindrical battery holder for 4x 18650 cells. Please provide CAD design service."
    );
    fd4.append("quantity", "10");
    fd4.append("preferred_material", "FORMORA High-Impact PETG");

    const res4 = await fetch(`${BASE_URL}/api/requests`, { method: "POST", body: fd4 });
    const data4 = await res4.json();
    assert(res4.status === 201, "No-model design request created successfully (status 201)");
    assert(data4.request?.files?.length === 0, "Request saved with empty files array");

    // ----------------------------------------------------
    // TEST 5: Security - Invalid File Content & Executable Rejection
    // ----------------------------------------------------
    console.log("\nTest 5: Security Rejection - Executables & Fake Extensions");
    // Executable rejection
    const fakeExe = Buffer.from("MZ\\x90\\x00\\x03ThisIsExecutableCode", "utf-8");
    const fdFail1 = new FormData();
    fdFail1.append("customer_name", "Hacker");
    fdFail1.append("customer_email", "bad@actor.com");
    fdFail1.append("customer_phone", "0000000000");
    fdFail1.append("model_description", "Infiltration attempt");
    fdFail1.append("model_files", new Blob([fakeExe]), "payload.exe");

    const resFail1 = await fetch(`${BASE_URL}/api/requests`, { method: "POST", body: fdFail1 });
    const dataFail1 = await resFail1.json();
    assert(resFail1.status === 400, "Executable '.exe' rejected with 400 Bad Request");
    assert(dataFail1.error?.includes("forbidden") || dataFail1.error?.includes("Validation error"), "Clear security violation error message returned");

    // Corrupted file (claims .stl but is random HTML/garbage)
    const fakeStl = Buffer.from("<!DOCTYPE html><html><body>Not An STL Model</body></html>", "utf-8");
    const fdFail2 = new FormData();
    fdFail2.append("customer_name", "Corrupt File Tester");
    fdFail2.append("customer_email", "tester@test.com");
    fdFail2.append("customer_phone", "9999999999");
    fdFail2.append("model_description", "Corrupt file test");
    fdFail2.append("model_files", new Blob([fakeStl]), "corrupted_fake.stl");

    const resFail2 = await fetch(`${BASE_URL}/api/requests`, { method: "POST", body: fdFail2 });
    assert(resFail2.status === 400, "Mismatched/corrupted STL header rejected with 400 Bad Request");

    // ----------------------------------------------------
    // TEST 6: Admin Request Visibility & Querying
    // ----------------------------------------------------
    console.log("\nTest 6: Admin Dashboard Request Visibility & Status Filtering");
    const adminListRes = await fetch(`${BASE_URL}/api/requests?admin=true`);
    const adminListData = await adminListRes.json();
    assert(adminListRes.status === 200, "Admin API lists requests with 200 OK");
    const foundReq1 = adminListData.requests?.find((r) => r.request_number === req1Number);
    assert(Boolean(foundReq1), `Request ${req1Number} visible in admin queue`);

    // Filter by status
    const filterRes = await fetch(`${BASE_URL}/api/requests?status=submitted&admin=true`);
    const filterData = await filterRes.json();
    assert(
      filterData.requests?.every((r) => r.status === "submitted"),
      "Status filter accurately isolates submitted requests"
    );

    // ----------------------------------------------------
    // TEST 7: Customer Access Isolation & Token Protection
    // ----------------------------------------------------
    console.log("\nTest 7: Customer Access Isolation & Secure Guest Token");
    // Unauthorized access (no token, not admin)
    const unauthRes = await fetch(`${BASE_URL}/api/requests/${req1Number}?token=wrong_token`);
    assert(
      unauthRes.status === 404,
      "Unauthorized lookup without valid token returns 404 (zero data leakage)"
    );

    // Authorized guest access with valid token
    const authRes = await fetch(`${BASE_URL}/api/requests/${req1Number}?token=${req1Token}`);
    const authData = await authRes.json();
    assert(authRes.status === 200, "Guest customer can retrieve own request with valid token");
    assert(authData.request?.customer_email === "arjun.patel@designstudio.in", "Request details verified");

    // ----------------------------------------------------
    // TEST 8: Private File Download Permissions
    // ----------------------------------------------------
    console.log("\nTest 8: Private Customer File Download Endpoint");
    const firstFileId = foundReq1?.files?.[0]?.id;
    assert(Boolean(firstFileId), `Target file ID identified: ${firstFileId}`);

    // Download with valid token
    const downloadRes = await fetch(
      `${BASE_URL}/api/requests/${req1Number}/files/${firstFileId}/download?token=${req1Token}`
    );
    assert(downloadRes.status === 200, "Secure file download streams with status 200 OK");
    const contentDisposition = downloadRes.headers.get("content-disposition");
    assert(
      contentDisposition?.includes("attachment") && contentDisposition?.includes("bracket_mount.stl"),
      `Content-Disposition header sets attachment: ${contentDisposition}`
    );
    const downloadedBuf = await downloadRes.arrayBuffer();
    assert(
      downloadedBuf.byteLength === stlBin.byteLength,
      `Downloaded file byte length matches original exactly (${downloadedBuf.byteLength} bytes)`
    );

    // Download with invalid token
    const badDownloadRes = await fetch(
      `${BASE_URL}/api/requests/${req1Number}/files/${firstFileId}/download?token=fake_tok`
    );
    assert(badDownloadRes.status === 404, "Download rejected without valid credentials (404)");

    // ----------------------------------------------------
    // TEST 9: Status Progression & History Audit Log
    // ----------------------------------------------------
    console.log("\nTest 9: Status Transitions & Audit History Timeline");
    // Transition 1: under_review
    const updateRes1 = await fetch(`${BASE_URL}/api/requests/${req1Number}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: "under_review",
        note: "CAD engineer assigned. Slicing in progress.",
      }),
    });
    const updateData1 = await updateRes1.json();
    assert(updateRes1.status === 200, "Updated to 'under_review' with status 200");
    assert(updateData1.request?.status === "under_review", "Status updated successfully");

    // Transition 2: need_more_info
    const updateRes2 = await fetch(`${BASE_URL}/api/requests/${req1Number}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: "need_more_info",
        note: "Customer inquiry: Please confirm whether bracket will experience dynamic load.",
      }),
    });
    const updateData2 = await updateRes2.json();
    assert(updateData2.request?.status === "need_more_info", "Updated to 'need_more_info'");

    // Transition 3: ready_for_quotation
    const updateRes3 = await fetch(`${BASE_URL}/api/requests/${req1Number}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: "ready_for_quotation",
        note: "Load confirmed. Sliced at 45g Tough PLA+, 2.5 hours print time.",
      }),
    });
    const updateData3 = await updateRes3.json();
    assert(updateData3.request?.status === "ready_for_quotation", "Updated to 'ready_for_quotation'");
    assert(
      updateData3.request?.status_history?.length === 4,
      `Full audit history preserved: ${updateData3.request?.status_history?.length} timestamped status events`
    );

    console.log(`\n========================================`);
    console.log(`CUSTOM REQUEST TESTS COMPLETED: ${passed} PASSED, ${failed} FAILED`);
    console.log(`========================================\n`);

    if (failed > 0) process.exit(1);
  } catch (err) {
    console.error("Test execution exception:", err);
    process.exit(1);
  }
}

runTests();
