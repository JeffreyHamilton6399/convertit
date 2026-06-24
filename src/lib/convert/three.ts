// 3D model conversion via three.js loaders + exporters.
// Loads any supported input into a three.js Object3D, then re-exports to the
// target mesh format. Runs entirely client-side.

import * as THREE from "three";
import { OBJLoader } from "three/examples/jsm/loaders/OBJLoader.js";
import { STLLoader } from "three/examples/jsm/loaders/STLLoader.js";
import { PLYLoader } from "three/examples/jsm/loaders/PLYLoader.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { ColladaLoader } from "three/examples/jsm/loaders/ColladaLoader.js";
import { FBXLoader } from "three/examples/jsm/loaders/FBXLoader.js";
import { ThreeMFLoader } from "three/examples/jsm/loaders/3MFLoader.js";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import { OBJExporter } from "three/examples/jsm/exporters/OBJExporter.js";
import { STLExporter } from "three/examples/jsm/exporters/STLExporter.js";
import { PLYExporter } from "three/examples/jsm/exporters/PLYExporter.js";

import type { ConvertResult, FormatId, ProgressCb } from "../types";
import { buildOutputName, getExtension } from "../routes";

const DEFAULT_MATERIAL = new THREE.MeshStandardMaterial({
  color: 0xb0b0b0,
  metalness: 0.1,
  roughness: 0.8,
});

const OUT_MIME: Record<string, string> = {
  glb: "model/gltf-binary",
  obj: "text/plain",
  stl: "application/sla",
  ply: "application/octet-stream",
};

// ---------------------------------------------------------------------------
// Loading — input file -> three.js Object3D
// ---------------------------------------------------------------------------

/** Load any supported 3D input into a three.js Object3D (a Group or Mesh). */
async function loadObject(file: File, from: FormatId): Promise<THREE.Object3D> {
  switch (from) {
    case "obj": {
      const loader = new OBJLoader();
      return loader.parse(await file.text());
    }
    case "stl": {
      const loader = new STLLoader();
      const geo = loader.parse(await file.arrayBuffer());
      geo.computeVertexNormals();
      return new THREE.Mesh(geo, DEFAULT_MATERIAL);
    }
    case "ply": {
      const loader = new PLYLoader();
      const geo = loader.parse(await file.arrayBuffer());
      geo.computeVertexNormals();
      return new THREE.Mesh(geo, DEFAULT_MATERIAL);
    }
    case "gltf": {
      const loader = new GLTFLoader();
      const text = await file.text();
      const gltf = await loader.parseAsync(text, "");
      return gltf.scene;
    }
    case "glb": {
      const loader = new GLTFLoader();
      const buf = await file.arrayBuffer();
      const gltf = await loader.parseAsync(buf, "");
      return gltf.scene;
    }
    case "dae": {
      const loader = new ColladaLoader();
      const text = await file.text();
      const doc = new DOMParser().parseFromString(text, "application/xml");
      const collada = loader.parse(doc, "");
      return collada.scene;
    }
    case "fbx": {
      const loader = new FBXLoader();
      const obj = loader.parse(await file.arrayBuffer(), "");
      return obj;
    }
    case "3mf": {
      const loader = new ThreeMFLoader();
      return loader.parse(await file.arrayBuffer());
    }
    default:
      throw new Error(`Unsupported 3D input: ${from}`);
  }
}

// ---------------------------------------------------------------------------
// Exporting — three.js Object3D -> Blob
// ---------------------------------------------------------------------------

function exportGLB(object: THREE.Object3D): Promise<ArrayBuffer> {
  const exporter = new GLTFExporter();
  return new Promise((resolve, reject) => {
    exporter.parse(
      object,
      (result) => {
        if (result instanceof ArrayBuffer) resolve(result);
        else reject(new Error("GLTFExporter did not return binary data"));
      },
      (err) => reject(err instanceof Error ? err : new Error("GLB export failed")),
      { binary: true }
    );
  });
}

function exportOBJ(object: THREE.Object3D): string {
  const exporter = new OBJExporter();
  return exporter.parse(object);
}

function exportSTL(object: THREE.Object3D): DataView {
  const exporter = new STLExporter();
  // binary: true returns a DataView; ASCII returns a string.
  return exporter.parse(object, { binary: true }) as unknown as DataView;
}

function exportPLY(object: THREE.Object3D): Promise<string> {
  const exporter = new PLYExporter();
  return new Promise((resolve, reject) => {
    exporter.parse(
      object,
      (result: unknown) => {
        if (typeof result === "string") resolve(result);
        else reject(new Error("PLY export returned non-string"));
      },
      (err: unknown) => reject(err instanceof Error ? err : new Error("PLY export failed")),
      { binary: false }
    );
  });
}

async function exportObject(
  object: THREE.Object3D,
  to: FormatId
): Promise<Blob> {
  switch (to) {
    case "glb": {
      const buf = await exportGLB(object);
      return new Blob([buf], { type: OUT_MIME.glb });
    }
    case "obj": {
      const str = exportOBJ(object);
      return new Blob([str], { type: OUT_MIME.obj });
    }
    case "stl": {
      const dv = exportSTL(object);
      return new Blob([dv], { type: OUT_MIME.stl });
    }
    case "ply": {
      const str = await exportPLY(object);
      return new Blob([str], { type: OUT_MIME.ply });
    }
    default:
      throw new Error(`Unsupported 3D output: ${to}`);
  }
}

// ---------------------------------------------------------------------------
// Public entry point
// ---------------------------------------------------------------------------

export async function convert3D(
  file: File,
  from: FormatId,
  to: FormatId,
  onProgress?: ProgressCb
): Promise<ConvertResult> {
  onProgress?.(0.1);
  const object = await loadObject(file, from);

  // Normalise: three.js exporters expect world matrices applied.
  object.updateMatrixWorld(true);

  onProgress?.(0.5);
  const blob = await exportObject(object, to);
  onProgress?.(1);

  // Free GPU resources held by geometries/materials.
  object.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    const mat = mesh.material;
    if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
    else if (mat) (mat as THREE.Material).dispose();
  });

  return {
    blob,
    filename: buildOutputName(file.name, getExtension(to)),
    mime: OUT_MIME[to],
  };
}
