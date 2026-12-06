import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export class Viewport {
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  readonly renderer: THREE.WebGLRenderer;
  readonly controls: OrbitControls;
  private mesh: THREE.Mesh | null = null;
  private raf = 0;

  constructor(private container: HTMLElement) {
    this.scene.background = new THREE.Color(0x0d1117);

    this.camera = new THREE.PerspectiveCamera(
      45,
      container.clientWidth / container.clientHeight,
      0.1,
      5000,
    );
    this.camera.position.set(180, 140, 180);

    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;

    const amb = new THREE.AmbientLight(0xffffff, 0.55);
    const dir = new THREE.DirectionalLight(0xffffff, 1.1);
    dir.position.set(120, 200, 80);
    const fill = new THREE.DirectionalLight(0x88aaff, 0.35);
    fill.position.set(-100, 40, -120);
    this.scene.add(amb, dir, fill);

    const grid = new THREE.GridHelper(400, 40, 0x2a3340, 0x1a2230);
    grid.position.y = 0;
    this.scene.add(grid);

    window.addEventListener('resize', this.onResize);
    this.animate();
  }

  setGeometry(geometry: THREE.BufferGeometry | null): void {
    if (this.mesh) {
      this.scene.remove(this.mesh);
      this.mesh.geometry.dispose();
      (this.mesh.material as THREE.Material).dispose();
      this.mesh = null;
    }
    if (!geometry) return;

    geometry.computeBoundingBox();
    const bb = geometry.boundingBox!;
    const size = new THREE.Vector3();
    bb.getSize(size);
    const center = new THREE.Vector3();
    bb.getCenter(center);
    // Model thickness is +Z, which is up in an STL. Lay it on the Three.js Y-up grid.
    geometry.translate(-center.x, -center.y, -bb.min.z);

    const mat = new THREE.MeshStandardMaterial({
      color: 0x4fd1c5,
      metalness: 0.15,
      roughness: 0.45,
      side: THREE.DoubleSide,
    });
    this.mesh = new THREE.Mesh(geometry, mat);
    this.mesh.rotation.x = -Math.PI / 2;
    this.scene.add(this.mesh);

    const dist = Math.max(size.x, size.y, size.z) * 1.6;
    this.camera.position.set(dist * 0.9, dist * 0.72, dist * 0.9);
    this.controls.target.set(0, Math.max(size.z, 1) / 2, 0);
    this.controls.update();
  }

  private onResize = (): void => {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private animate = (): void => {
    this.raf = requestAnimationFrame(this.animate);
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  };

  dispose(): void {
    cancelAnimationFrame(this.raf);
    window.removeEventListener('resize', this.onResize);
    this.controls.dispose();
    this.renderer.dispose();
  }
}