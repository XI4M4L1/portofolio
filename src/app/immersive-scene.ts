import {
  AfterViewInit,
  Component,
  ElementRef,
  inject,
  NgZone,
  OnDestroy,
  ViewChild,
} from '@angular/core';
import type {
  BufferGeometry,
  Group,
  Material,
  Mesh,
  PerspectiveCamera,
  Points,
  Scene,
  WebGLRenderer,
} from 'three';

@Component({
  selector: 'app-immersive-scene',
  standalone: true,
  template: '<canvas #canvas aria-hidden="true"></canvas>',
  styleUrl: './immersive-scene.sass',
})
export class ImmersiveScene implements AfterViewInit, OnDestroy {
  @ViewChild('canvas', { static: true }) private canvas!: ElementRef<HTMLCanvasElement>;

  private readonly zone = inject(NgZone);
  private renderer?: WebGLRenderer;
  private scene?: Scene;
  private camera?: PerspectiveCamera;
  private world?: Group;
  private rings?: Group;
  private particles?: Points;
  private shard?: Mesh;
  private resizeObserver?: ResizeObserver;
  private isVisible = true;
  private reducedMotion = false;
  private mobile = false;
  private destroyed = false;
  private lastFrame = 0;
  private scrollProgress = 0;
  private readonly pointer = { x: 0, y: 0 };
  private readonly targetPointer = { x: 0, y: 0 };

  private readonly onPointerMove = (event: PointerEvent): void => {
    if (event.pointerType === 'touch') {
      return;
    }

    this.targetPointer.x = (event.clientX / window.innerWidth - 0.5) * 2;
    this.targetPointer.y = (event.clientY / window.innerHeight - 0.5) * 2;
  };

  private readonly onScroll = (): void => {
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    this.scrollProgress = scrollable > 0 ? window.scrollY / scrollable : 0;
  };

  private readonly onVisibilityChange = (): void => {
    this.isVisible = !document.hidden;
    if (this.isVisible && this.renderer) {
      this.lastFrame = 0;
      if (this.reducedMotion && this.scene && this.camera) {
        this.renderer.render(this.scene, this.camera);
      } else {
        this.renderer.setAnimationLoop(this.renderFrame);
      }
    } else {
      this.renderer?.setAnimationLoop(null);
    }
  };

  ngAfterViewInit(): void {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }

    this.mobile = window.matchMedia('(max-width: 680px), (pointer: coarse)').matches;
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    void this.zone.runOutsideAngular(() => this.initializeScene());
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.resizeObserver?.disconnect();
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('scroll', this.onScroll);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    this.disposeScene();
  }

  private readonly resize = (): void => {
    const renderer = this.renderer;
    const camera = this.camera;
    if (!renderer || !camera) {
      return;
    }

    const { clientWidth, clientHeight } = this.canvas.nativeElement;
    if (!clientWidth || !clientHeight) {
      return;
    }

    camera.aspect = clientWidth / clientHeight;
    camera.position.z = this.mobile ? 11 : 9;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.mobile ? 1 : 1.5));
    renderer.setSize(clientWidth, clientHeight, false);
    if (this.reducedMotion && this.scene) {
      renderer.render(this.scene, camera);
    }
  };

  private async initializeScene(): Promise<void> {
    try {
      await this.createScene();
    } catch (error) {
      console.warn('WebGL scene could not be initialized; using the CSS background fallback.', error);
      this.disposeScene();
      return;
    }
    if (this.destroyed || !this.renderer) {
      this.disposeScene();
      return;
    }

    this.resizeObserver = new ResizeObserver(this.resize);
    this.resizeObserver.observe(this.canvas.nativeElement);
    window.addEventListener('pointermove', this.onPointerMove, { passive: true });
    window.addEventListener('scroll', this.onScroll, { passive: true });
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    this.onScroll();
    if (this.reducedMotion) {
      this.renderFrame(performance.now());
    } else {
      this.renderer?.setAnimationLoop(this.renderFrame);
    }
  }

  private async createScene(): Promise<void> {
    const THREE = await import('three');
    if (this.destroyed) {
      return;
    }

    const scene = new THREE.Scene();
    scene.background = null;
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 80);
    camera.position.z = 9;

    const renderer = new THREE.WebGLRenderer({
      canvas: this.canvas.nativeElement,
      alpha: true,
      antialias: !this.mobile,
      powerPreference: 'low-power',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.mobile ? 1 : 1.5));
    renderer.setClearColor(new THREE.Color('#07080b'), 0);
    this.scene = scene;
    this.camera = camera;
    this.renderer = renderer;

    const world = new THREE.Group();
    scene.add(world);
    scene.add(new THREE.AmbientLight(0xffead8, 1.1));

    const rings = new THREE.Group();
    world.add(rings);
    const orangeRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.55, 0.012, 8, 160),
      new THREE.MeshBasicMaterial({ color: '#ff8d21', transparent: true, opacity: 0.5 }),
    );
    orangeRing.rotation.set(0.9, 0.15, -0.3);
    rings.add(orangeRing);

    const paleRing = new THREE.Mesh(
      new THREE.TorusGeometry(3.35, 0.008, 6, 160),
      new THREE.MeshBasicMaterial({ color: '#d8dce8', transparent: true, opacity: 0.2 }),
    );
    paleRing.rotation.set(0.25, 1.05, 0.1);
    rings.add(paleRing);

    const shard = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.72, 0),
      new THREE.MeshBasicMaterial({
        color: '#ff8d21',
        wireframe: true,
        transparent: true,
        opacity: 0.34,
      }),
    );
    shard.position.set(3.25, 1.35, -0.8);
    world.add(shard);

    const pointCount = this.mobile ? 70 : 180;
    const positions = new Float32Array(pointCount * 3);
    let seed = 12017;
    const random = (): number => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let index = 0; index < pointCount; index += 1) {
      positions[index * 3] = (random() - 0.5) * 15;
      positions[index * 3 + 1] = (random() - 0.5) * 10;
      positions[index * 3 + 2] = (random() - 0.5) * 7 - 1.5;
    }
    const particleGeometry = new THREE.BufferGeometry();
    particleGeometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    const particles = new THREE.Points(
      particleGeometry,
      new THREE.PointsMaterial({
        color: '#ffb064',
        size: this.mobile ? 0.018 : 0.024,
        transparent: true,
        opacity: 0.55,
        sizeAttenuation: true,
        depthWrite: false,
      }),
    );
    world.add(particles);

    const lineGeometry = new THREE.BufferGeometry();
    lineGeometry.setFromPoints([
      new THREE.Vector3(-7, -2.6, -2),
      new THREE.Vector3(7, -2.6, -2),
    ]);
    const horizon = new THREE.LineSegments(
      lineGeometry,
      new THREE.LineBasicMaterial({ color: '#ff8d21', transparent: true, opacity: 0.09 }),
    );
    world.add(horizon);

    this.world = world;
    this.rings = rings;
    this.particles = particles;
    this.shard = shard;
    this.resize();
  }

  private readonly renderFrame = (time: number): void => {
    if (!this.renderer || !this.scene || !this.camera || !this.world || !this.rings) {
      return;
    }
    if (!this.isVisible) {
      return;
    }

    const frameInterval = this.mobile ? 1000 / 30 : 1000 / 60;
    if (time - this.lastFrame < frameInterval) {
      return;
    }
    const elapsed = this.lastFrame ? Math.min((time - this.lastFrame) / 1000, 0.05) : 0;
    this.lastFrame = time;

    if (!this.reducedMotion) {
      this.pointer.x += (this.targetPointer.x - this.pointer.x) * 0.035;
      this.pointer.y += (this.targetPointer.y - this.pointer.y) * 0.035;
      this.world.rotation.y = this.pointer.x * 0.055;
      this.world.rotation.x = -this.pointer.y * 0.035 + this.scrollProgress * 0.16;
      this.world.position.y = -this.scrollProgress * 0.55;
      this.rings.rotation.z += elapsed * 0.035;
      if (this.shard) {
        this.shard.rotation.x += elapsed * 0.12;
        this.shard.rotation.y += elapsed * 0.16;
      }
      if (this.particles) {
        this.particles.rotation.y += elapsed * 0.008;
      }
    }

    this.renderer.render(this.scene, this.camera);
  };

  private disposeScene(): void {
    this.renderer?.setAnimationLoop(null);
    this.scene?.traverse((object) => {
      const renderable = object as typeof object & {
        geometry?: BufferGeometry;
        material?: Material | Material[];
      };
      if (!renderable.geometry || !renderable.material) {
        return;
      }
      renderable.geometry.dispose();
      const materials = Array.isArray(renderable.material)
        ? renderable.material
        : [renderable.material];
      materials.forEach((material) => material.dispose());
    });
    this.renderer?.dispose();
    this.renderer = undefined;
    this.scene = undefined;
  }
}
