"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { STLLoader } from "three/examples/jsm/loaders/STLLoader.js";
import { OBJLoader } from "three/examples/jsm/loaders/OBJLoader.js";
import { ThreeMFLoader } from "three/examples/jsm/loaders/3MFLoader.js";
import {
  RotateCcw,
  Maximize2,
  Eye,
  Box,
  Layers,
  AlertCircle,
  Loader2,
  Sparkles,
} from "lucide-react";

export interface ModelDimensions {
  lengthMm: number;
  widthMm: number;
  heightMm: number;
}

interface ThreeModelViewerProps {
  file?: File | Blob | null;
  fileUrl?: string | null;
  fileName?: string;
  onDimensionsComputed?: (dims: ModelDimensions) => void;
  className?: string;
}

export const ThreeModelViewer: React.FC<ThreeModelViewerProps> = ({
  file,
  fileUrl,
  fileName = "",
  onDimensionsComputed,
  className = "",
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const currentModelRef = useRef<THREE.Object3D | null>(null);
  const animFrameIdRef = useRef<number | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dimensions, setDimensions] = useState<ModelDimensions | null>(null);
  const [autoRotate, setAutoRotate] = useState(false);
  const [wireframe, setWireframe] = useState(false);
  const [initialCameraDistance, setInitialCameraDistance] = useState<number>(100);

  // Helper to determine format
  const detectFormat = useCallback((name: string): "stl" | "obj" | "3mf" | "unknown" => {
    const ext = name.split(".").pop()?.toLowerCase();
    if (ext === "stl") return "stl";
    if (ext === "obj") return "obj";
    if (ext === "3mf") return "3mf";
    return "unknown";
  }, []);

  // Reset Camera View
  const handleResetCamera = useCallback(() => {
    if (!cameraRef.current || !controlsRef.current) return;
    const dist = initialCameraDistance || 100;
    cameraRef.current.position.set(dist * 1.2, dist * 1.2, dist * 1.4);
    cameraRef.current.lookAt(0, 0, 0);
    controlsRef.current.target.set(0, 0, 0);
    controlsRef.current.update();
  }, [initialCameraDistance]);

  // Toggle wireframe mode
  const handleToggleWireframe = useCallback(() => {
    if (!currentModelRef.current) return;
    const nextState = !wireframe;
    setWireframe(nextState);

    currentModelRef.current.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => {
            if ("wireframe" in m) (m as any).wireframe = nextState;
          });
        } else if (mesh.material && "wireframe" in mesh.material) {
          (mesh.material as any).wireframe = nextState;
        }
      }
    });
  }, [wireframe]);

  // Main Setup and Model Loading
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Clean previous scene
    while (container.firstChild) {
      container.removeChild(container.firstChild);
    }

    const width = container.clientWidth || 400;
    const height = container.clientHeight || 340;

    // 1. Scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xfafbfd);
    sceneRef.current = scene;

    // 2. Camera
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 2000);
    camera.position.set(100, 100, 150);
    cameraRef.current = camera;

    // 3. Renderer with antialiasing
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    rendererRef.current = renderer;
    container.appendChild(renderer.domElement);

    // 4. Orbit Controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.maxDistance = 1500;
    controls.minDistance = 2;
    controlsRef.current = controls;

    // 5. Studio Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.85);
    scene.add(ambientLight);

    const dirLight1 = new THREE.DirectionalLight(0xffffff, 0.9);
    dirLight1.position.set(80, 150, 100);
    scene.add(dirLight1);

    const dirLight2 = new THREE.DirectionalLight(0x8bb8e8, 0.4);
    dirLight2.position.set(-80, -50, -100);
    scene.add(dirLight2);

    // 6. Animation Loop
    let isCancelled = false;
    const animate = () => {
      if (isCancelled) return;
      animFrameIdRef.current = requestAnimationFrame(animate);

      if (autoRotate && currentModelRef.current) {
        currentModelRef.current.rotation.y += 0.008;
      }

      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    // 7. Responsive Resize
    const handleResize = () => {
      if (!container || !rendererRef.current || !cameraRef.current) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      cameraRef.current.aspect = w / h;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(w, h);
    };
    window.addEventListener("resize", handleResize);

    // 8. Load & Parse Model Locally
    const targetName =
      file && "name" in file
        ? (file as File).name
        : fileName || (fileUrl ? fileUrl.split("/").pop() || "" : "");
    const format = detectFormat(targetName);

    if (!file && !fileUrl) {
      setLoading(false);
      return;
    }

    if (format === "unknown") {
      setError("Unsupported 3D file format. Supported: .STL, .OBJ, .3MF");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    const parseBuffer = (arrayBuffer: ArrayBuffer) => {
      try {
        let loadedObject: THREE.Object3D | null = null;
        const brandMaterial = new THREE.MeshStandardMaterial({
          color: 0x8bb8e8,
          roughness: 0.35,
          metalness: 0.1,
          wireframe,
        });

        if (format === "stl") {
          const loader = new STLLoader();
          const geometry = loader.parse(arrayBuffer);
          geometry.computeVertexNormals();
          loadedObject = new THREE.Mesh(geometry, brandMaterial);
        } else if (format === "obj") {
          const text = new TextDecoder().decode(arrayBuffer);
          const loader = new OBJLoader();
          const obj = loader.parse(text);
          obj.traverse((child) => {
            if ((child as THREE.Mesh).isMesh) {
              (child as THREE.Mesh).material = brandMaterial;
            }
          });
          loadedObject = obj;
        } else if (format === "3mf") {
          const loader = new ThreeMFLoader();
          const group = loader.parse(arrayBuffer);
          group.traverse((child) => {
            if ((child as THREE.Mesh).isMesh) {
              const mesh = child as THREE.Mesh;
              if (!mesh.material) {
                mesh.material = brandMaterial;
              }
            }
          });
          loadedObject = group;
        }

        if (!loadedObject) {
          throw new Error("Failed to parse 3D mesh geometry.");
        }

        // Compute Bounding Box & Dimensions in mm
        const box = new THREE.Box3().setFromObject(loadedObject);
        const size = new THREE.Vector3();
        box.getSize(size);

        // Center Model
        const center = new THREE.Vector3();
        box.getCenter(center);
        loadedObject.position.x = -center.x;
        loadedObject.position.y = -center.y;
        loadedObject.position.z = -center.z;

        // Add Grid aligned underneath model
        const maxDim = Math.max(size.x, size.y, size.z, 20);
        const gridHelper = new THREE.GridHelper(maxDim * 2.2, 20, 0x8bb8e8, 0xe2e8f0);
        gridHelper.position.y = -size.y / 2;
        scene.add(gridHelper);

        scene.add(loadedObject);
        currentModelRef.current = loadedObject;

        // Fit camera to object radius
        const radius = Math.max(maxDim, 10);
        setInitialCameraDistance(radius);
        camera.position.set(radius * 1.3, radius * 1.1, radius * 1.5);
        camera.lookAt(0, 0, 0);
        controls.target.set(0, 0, 0);
        controls.update();

        const computedDims: ModelDimensions = {
          lengthMm: Math.round(size.x * 10) / 10,
          widthMm: Math.round(size.y * 10) / 10,
          heightMm: Math.round(size.z * 10) / 10,
        };
        setDimensions(computedDims);
        if (onDimensionsComputed) {
          onDimensionsComputed(computedDims);
        }

        setLoading(false);
      } catch (err: any) {
        console.error("3D model parsing error:", err);
        setError(err.message || "Failed to render 3D model geometry.");
        setLoading(false);
      }
    };

    if (file) {
      file
        .arrayBuffer()
        .then(parseBuffer)
        .catch((err) => {
          setError("Failed to read file locally: " + err.message);
          setLoading(false);
        });
    } else if (fileUrl) {
      fetch(fileUrl)
        .then((res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}: Failed to download file`);
          return res.arrayBuffer();
        })
        .then(parseBuffer)
        .catch((err) => {
          setError(err.message);
          setLoading(false);
        });
    }

    return () => {
      isCancelled = true;
      if (animFrameIdRef.current) cancelAnimationFrame(animFrameIdRef.current);
      window.removeEventListener("resize", handleResize);
      renderer.dispose();
      while (container.firstChild) {
        container.removeChild(container.firstChild);
      }
    };
  }, [file, fileUrl, fileName, detectFormat, onDimensionsComputed]);

  return (
    <div
      className={`relative w-full rounded-2xl overflow-hidden bg-[#FAFBFD] border border-border shadow-xs flex flex-col justify-between ${className}`}
      style={{ minHeight: "360px" }}
    >
      {/* 3D Canvas Mount Point */}
      <div ref={containerRef} className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Top Floating Control Bar */}
      <div className="relative z-10 p-3 flex items-center justify-between pointer-events-none">
        <div className="flex items-center gap-2 pointer-events-auto">
          <div className="px-2.5 py-1 rounded-xl bg-white/90 backdrop-blur-md border border-border shadow-soft text-[11px] font-bold text-content-primary flex items-center gap-1.5">
            <Box className="w-3.5 h-3.5 text-primary" />
            <span>3D Interactive Inspection</span>
          </div>

          {dimensions && (
            <div className="hidden sm:flex px-2.5 py-1 rounded-xl bg-white/90 backdrop-blur-md border border-border shadow-soft text-[11px] font-mono font-bold text-content-primary">
              {dimensions.lengthMm} × {dimensions.widthMm} × {dimensions.heightMm} mm
            </div>
          )}
        </div>

        {/* View Controls */}
        <div className="flex items-center gap-1.5 pointer-events-auto">
          <button
            type="button"
            onClick={handleResetCamera}
            title="Reset Camera View"
            className="p-1.5 rounded-xl bg-white/90 backdrop-blur-md border border-border text-content-secondary hover:text-content-primary hover:bg-white shadow-soft transition-all"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setAutoRotate(!autoRotate)}
            title={autoRotate ? "Pause Turntable Rotation" : "Auto-Rotate Turntable"}
            className={`p-1.5 rounded-xl border shadow-soft transition-all ${
              autoRotate
                ? "bg-primary text-white border-primary"
                : "bg-white/90 backdrop-blur-md border-border text-content-secondary hover:text-content-primary"
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={handleToggleWireframe}
            title="Toggle Wireframe Mesh"
            className={`p-1.5 rounded-xl border shadow-soft transition-all ${
              wireframe
                ? "bg-primary text-white border-primary"
                : "bg-white/90 backdrop-blur-md border-border text-content-secondary hover:text-content-primary"
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Loading Overlay */}
      {loading && (
        <div className="absolute inset-0 z-20 bg-white/80 backdrop-blur-xs flex flex-col items-center justify-center space-y-2 p-4 text-center">
          <Loader2 className="w-7 h-7 text-primary animate-spin" />
          <span className="text-xs font-bold text-content-primary">Parsing 3D CAD mesh...</span>
          <span className="text-[10px] text-content-secondary">
            Inspected locally in your browser with zero external transmission.
          </span>
        </div>
      )}

      {/* Error Overlay */}
      {error && (
        <div className="absolute inset-0 z-20 bg-white/90 p-6 flex flex-col items-center justify-center text-center space-y-2">
          <div className="w-10 h-10 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center">
            <AlertCircle className="w-5 h-5" />
          </div>
          <span className="text-xs font-bold text-rose-800">Preview Unavailable</span>
          <p className="text-[11px] text-content-secondary max-w-xs">{error}</p>
        </div>
      )}

      {/* Bottom Technical Disclaimer & Dimension Pill */}
      <div className="relative z-10 p-3 pointer-events-none">
        <div className="p-2 rounded-xl bg-white/85 backdrop-blur-md border border-border shadow-soft text-[10px] text-content-secondary leading-tight flex items-center justify-between">
          <span className="truncate pr-2">
            Rotate: <strong>Left Click</strong> • Pan: <strong>Right Click</strong> • Zoom: <strong>Scroll</strong>
          </span>
          <span className="shrink-0 font-medium text-slate-500 hidden sm:inline">
            Estimated bounding box (STL / OBJ / 3MF)
          </span>
        </div>
      </div>
    </div>
  );
};
