import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const CUTE_MODELS = [
  {
    id: 'flask',
    label: '🧪 萌萌燒瓶',
    path: './models/cute-flask.glb',
    bg: 'linear-gradient(145deg, #ffffff 0%, #e0f2fe 100%)',
    border: '#bae6fd',
  },
  {
    id: 'pipette',
    label: '💧 可愛滴管',
    path: './models/cute-pipette.glb',
    bg: 'linear-gradient(145deg, #ffffff 0%, #d1fae5 100%)',
    border: '#a7f3d0',
  },
  {
    id: 'microscope',
    label: '🔬 迷你顯微鏡',
    path: './models/cute-microscope.glb',
    bg: 'linear-gradient(145deg, #ffffff 0%, #ede9fe 100%)',
    border: '#ddd6fe',
  },
];

export function Lab3DViewer() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [activeIdx, setActiveIdx] = useState(0);
  const [loadError, setLoadError] = useState(false);

  const currentModel = CUTE_MODELS[activeIdx];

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

    const width = container.clientWidth || 280;
    const height = container.clientHeight || 200;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 50);
    camera.position.set(1.2, 1.85, 3.2);

    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xe2e8f0, 1.6);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.0);
    keyLight.position.set(3, 5, 4);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xfbcfe8, 1.1);
    rimLight.position.set(-4, 3, -2);
    scene.add(rimLight);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.enableZoom = false;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 1.4;
    controls.target.set(0, 0.95, 0);

    let cancelled = false;
    const loader = new GLTFLoader();
    loader.load(
      currentModel.path,
      (gltf) => {
        if (cancelled) return;
        scene.add(gltf.scene);
      },
      undefined,
      () => {
        if (!cancelled) setLoadError(true);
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
      cancelled = true;
      cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [currentModel.path]);

  if (loadError) {
    return null;
  }

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '0.45rem',
        width: '100%',
        maxWidth: '290px',
        flexShrink: 0,
      }}
    >
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: '205px',
          borderRadius: 'var(--radius-lg)',
          background: currentModel.bg,
          border: `1px solid ${currentModel.border}`,
          overflow: 'hidden',
          transition: 'background 0.25s ease',
        }}
      >
        <div
          ref={containerRef}
          style={{ width: '100%', height: '100%', cursor: 'grab' }}
          aria-label={`${currentModel.label} 3D 模型（可拖曳旋轉）`}
        />
        <span
          style={{
            position: 'absolute',
            left: '0.6rem',
            bottom: '0.5rem',
            fontSize: '0.72rem',
            fontWeight: 600,
            color: '#0369a1',
            background: 'rgba(255, 255, 255, 0.88)',
            padding: '0.15rem 0.5rem',
            borderRadius: '999px',
            pointerEvents: 'none',
          }}
        >
          Blender 3D · 可拖曳旋轉
        </span>
      </div>

      <div
        style={{
          display: 'flex',
          gap: '0.35rem',
          justifyContent: 'center',
          flexWrap: 'wrap',
        }}
      >
        {CUTE_MODELS.map((m, idx) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setActiveIdx(idx)}
            style={{
              padding: '0.22rem 0.55rem',
              borderRadius: '999px',
              border:
                idx === activeIdx
                  ? '1px solid var(--primary)'
                  : '1px solid var(--border-strong)',
              background: idx === activeIdx ? 'var(--primary)' : '#ffffff',
              color: idx === activeIdx ? '#ffffff' : 'var(--text-secondary)',
              fontSize: '0.76rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            {m.label}
          </button>
        ))}
      </div>
    </div>
  );
}
