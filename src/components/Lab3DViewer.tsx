import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export function Lab3DViewer() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setLoadError(true);
      return;
    }

    const width = container.clientWidth || 260;
    const height = container.clientHeight || 200;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 50);
    camera.position.set(2.4, 2.0, 3.0);

    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xcbd5e1, 1.4);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
    keyLight.position.set(4, 6, 4);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.4);
    rimLight.position.set(-4, 3, -3);
    scene.add(rimLight);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.enableZoom = false;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 1.6;
    controls.target.set(0, 0.85, 0);

    const loader = new GLTFLoader();
    loader.load(
      './models/lab-flask.glb',
      (gltf) => {
        const model = gltf.scene;
        model.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            const mat = child.material;
            if (mat instanceof THREE.MeshStandardMaterial && mat.name === 'LabGlass') {
              mat.transparent = true;
              mat.opacity = 0.42;
              mat.roughness = 0.08;
              mat.metalness = 0.1;
            }
          }
        });
        scene.add(model);
      },
      undefined,
      () => {
        setLoadError(true);
      }
    );

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w > 0 && h > 0) {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(container);

    let frameId = 0;
    const animate = () => {
      frameId = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (loadError) {
    return null;
  }

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        maxWidth: '280px',
        height: '200px',
        borderRadius: 'var(--radius-lg)',
        background: 'linear-gradient(145deg, #ffffff 0%, #e0f2fe 100%)',
        border: '1px solid #bae6fd',
        overflow: 'hidden',
        flexShrink: 0,
      }}
    >
      <div
        ref={containerRef}
        style={{ width: '100%', height: '100%', cursor: 'grab' }}
        aria-label="Blender 3D 實驗室模型（可拖曳旋轉）"
      />
      <span
        style={{
          position: 'absolute',
          left: '0.6rem',
          bottom: '0.5rem',
          fontSize: '0.72rem',
          fontWeight: 600,
          color: '#0369a1',
          background: 'rgba(255, 255, 255, 0.85)',
          padding: '0.15rem 0.5rem',
          borderRadius: '999px',
          pointerEvents: 'none',
        }}
      >
        Blender 3D · 可拖曳旋轉
      </span>
    </div>
  );
}
