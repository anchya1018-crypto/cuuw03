import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

interface Assistant3DAvatarProps {
  size?: number;
}

export function Assistant3DAvatar({ size = 48 }: Assistant3DAvatarProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setFailed(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(size, size);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 30);
    camera.position.set(0.35, 1.55, 3.6);
    camera.lookAt(0, 1.25, 0);

    scene.add(new THREE.HemisphereLight(0xffffff, 0xcbd5e1, 1.6));
    const dir = new THREE.DirectionalLight(0xffffff, 2.0);
    dir.position.set(2.5, 4, 3);
    scene.add(dir);

    let model: THREE.Group | null = null;
    let cancelled = false;

    const loader = new GLTFLoader();
    loader.load(
      './models/cute-assistant.glb',
      (gltf) => {
        if (cancelled) return;
        model = gltf.scene;
        scene.add(model);
      },
      undefined,
      () => {
        if (!cancelled) setFailed(true);
      }
    );

    let frameId = 0;
    const clock = new THREE.Clock();
    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      if (model) {
        model.rotation.y = Math.sin(t * 1.1) * 0.35;
        model.position.y = Math.sin(t * 2.2) * 0.06;
      }
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelled = true;
      cancelAnimationFrame(frameId);
      renderer.dispose();
      if (renderer.domElement.parentNode === el) {
        el.removeChild(renderer.domElement);
      }
    };
  }, [size]);

  if (failed) return null;

  return (
    <div
      ref={ref}
      style={{
        width: `${size}px`,
        height: `${size}px`,
        flexShrink: 0,
        display: 'grid',
        placeItems: 'center',
      }}
      aria-hidden="true"
    />
  );
}
