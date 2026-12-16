import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js';
import * as maplibregl from 'https://unpkg.com/maplibre-gl@6.22.0/dist/maplibre-gl.mjs';

export function createCarLayer(getVehicleState) {
  let renderer;
  let map;
  let scene;
  let camera;
  let car;
  let resources = [];

  return {
    id: 'player-car',
    type: 'custom',
    renderingMode: '3d',

    onAdd(mapInstance, gl) {
      map = mapInstance;
      renderer = new THREE.WebGLRenderer({
        canvas: map.getCanvas(),
        context: gl,
        antialias: false,
        alpha: true
      });
      renderer.autoClear = false;
      renderer.setPixelRatio(1);

      scene = new THREE.Scene();
      camera = new THREE.Camera();
      camera.matrixAutoUpdate = false;
      scene.add(new THREE.AmbientLight(0xffffff, 1.35));
      const sun = new THREE.DirectionalLight(0xffffff, 1.1);
      sun.position.set(-30, -40, 70);
      scene.add(sun);

      car = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(1.85, 4.05, 0.72),
        new THREE.MeshStandardMaterial({ color: 0x16a6a0, roughness: 0.62, metalness: 0.08 })
      );
      body.position.z = 0.62;
      car.add(body);
      resources.push(body.geometry, body.material);

      const cabin = new THREE.Mesh(
        new THREE.BoxGeometry(1.42, 2.05, 0.72),
        new THREE.MeshStandardMaterial({ color: 0x18313b, roughness: 0.38, metalness: 0.12 })
      );
      cabin.position.set(0, -0.1, 1.28);
      car.add(cabin);
      resources.push(cabin.geometry, cabin.material);

      const headlightGeometry = new THREE.BoxGeometry(0.42, 0.12, 0.14);
      const headlightMaterial = new THREE.MeshBasicMaterial({ color: 0xfff0bf });
      const tailLightMaterial = new THREE.MeshBasicMaterial({ color: 0xf04c4c });
      for (const x of [-0.58, 0.58]) {
        const headlight = new THREE.Mesh(headlightGeometry, headlightMaterial);
        headlight.position.set(x, 2.04, 0.58);
        car.add(headlight);
        const tailLight = new THREE.Mesh(headlightGeometry, tailLightMaterial);
        tailLight.position.set(x, -2.04, 0.58);
        car.add(tailLight);
      }
      resources.push(headlightGeometry, headlightMaterial, tailLightMaterial);

      const wheelGeometry = new THREE.CylinderGeometry(0.38, 0.38, 0.24, 10);
      const wheelMaterial = new THREE.MeshStandardMaterial({ color: 0x172026, roughness: 0.9 });
      for (const x of [-0.98, 0.98]) {
        for (const y of [-1.25, 1.25]) {
          const wheel = new THREE.Mesh(wheelGeometry, wheelMaterial);
          wheel.rotation.x = Math.PI / 2;
          wheel.position.set(x, y, 0.38);
          car.add(wheel);
        }
      }
      resources.push(wheelGeometry, wheelMaterial);
      scene.add(car);
    },

    render(gl, args) {
      if (!renderer || !car || !map) return;
      const state = getVehicleState();
      const mercator = maplibregl.MercatorCoordinate.fromLngLat(state.lngLat, 0);
      const metresToMercator = mercator.meterInMercatorCoordinateUnits();
      car.position.set(mercator.x, mercator.y, mercator.z);
      car.scale.set(metresToMercator, -metresToMercator, metresToMercator);
      car.rotation.z = -state.headingRadians;

      camera.projectionMatrix.fromArray(args.modelViewProjectionMatrix);
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      renderer.resetState();
      renderer.setViewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      renderer.render(scene, camera);
    },

    onRemove() {
      for (const resource of resources) resource.dispose();
      resources = [];
      renderer?.dispose();
      renderer = null;
      map = null;
      car = null;
      scene = null;
      camera = null;
    }
  };
}
