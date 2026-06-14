import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { MetroLine, Train, Station } from './types';
import { STATION_SPACING, getCrowdLevel } from './data';

export class MetroScene3D {
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private controls: OrbitControls;
  private container: HTMLElement;
  private lineMeshes: Map<string, THREE.Group>;
  private stationMeshes: Map<string, THREE.Group>;
  private trainMeshes: Map<string, THREE.Group>;
  private tunnelMeshes: Map<string, THREE.Mesh>;
  private animationId: number | null;
  private clock: THREE.Clock;
  private onUpdateCallback: ((delta: number) => void) | null;
  private isInitialized: boolean;

  constructor(container: HTMLElement) {
    this.container = container;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(60, 1, 0.1, 10000);
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.lineMeshes = new Map();
    this.stationMeshes = new Map();
    this.trainMeshes = new Map();
    this.tunnelMeshes = new Map();
    this.animationId = null;
    this.clock = new THREE.Clock();
    this.onUpdateCallback = null;
    this.isInitialized = false;
  }

  init(): void {
    if (this.isInitialized) return;

    this.scene.background = new THREE.Color(0x0a0a1a);
    this.scene.fog = new THREE.Fog(0x0a0a1a, 1000, 5000);

    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.2;

    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    this.renderer.setSize(width, height);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();

    this.container.appendChild(this.renderer.domElement);

    this.camera.position.set(400, 500, 900);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.05;
    this.controls.maxPolarAngle = Math.PI / 2.1;
    this.controls.minDistance = 100;
    this.controls.maxDistance = 5000;
    this.controls.target.set(1100, 0, 200);

    this.setupLights();
    this.addGround();

    window.addEventListener('resize', this.handleResize);
    this.isInitialized = true;
  }

  private setupLights(): void {
    const ambientLight = new THREE.AmbientLight(0x404060, 0.4);
    this.scene.add(ambientLight);

    const hemiLight = new THREE.HemisphereLight(0x87ceeb, 0x1a1a2e, 0.3);
    this.scene.add(hemiLight);

    const mainLight = new THREE.DirectionalLight(0xffffff, 0.8);
    mainLight.position.set(500, 1000, 500);
    mainLight.castShadow = true;
    mainLight.shadow.mapSize.width = 2048;
    mainLight.shadow.mapSize.height = 2048;
    mainLight.shadow.camera.near = 0.5;
    mainLight.shadow.camera.far = 3000;
    mainLight.shadow.camera.left = -1500;
    mainLight.shadow.camera.right = 2500;
    mainLight.shadow.camera.top = 1500;
    mainLight.shadow.camera.bottom = -1500;
    this.scene.add(mainLight);

    const fillLight = new THREE.DirectionalLight(0x6080ff, 0.3);
    fillLight.position.set(-500, 500, -500);
    this.scene.add(fillLight);
  }

  private addGround(): void {
    const groundGeometry = new THREE.PlaneGeometry(5000, 4000);
    const groundMaterial = new THREE.MeshStandardMaterial({
      color: 0x0d1117,
      roughness: 0.9,
      metalness: 0.1,
    });
    const ground = new THREE.Mesh(groundGeometry, groundMaterial);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -5;
    ground.receiveShadow = true;
    this.scene.add(ground);

    const gridHelper = new THREE.GridHelper(5000, 100, 0x1a2332, 0x0f1620);
    gridHelper.position.y = -4.9;
    this.scene.add(gridHelper);
  }

  loadLines(lines: MetroLine[]): void {
    for (const line of lines) {
      this.createLine(line);
      for (const station of line.stations) {
        this.createStation(station, line.color);
      }
      this.createTunnels(line);
    }
  }

  private createLine(line: MetroLine): void {
    const group = new THREE.Group();
    group.name = line.id;

    const points = line.stations.map(
      (s) => new THREE.Vector3(s.position.x, s.position.y, s.position.z)
    );

    const curve = new THREE.CatmullRomCurve3(points);
    curve.curveType = 'catmullrom';
    curve.tension = 0.1;

    const tubeGeometry = new THREE.TubeGeometry(curve, 200, 4, 8, false);
    const tubeMaterial = new THREE.MeshStandardMaterial({
      color: line.color,
      roughness: 0.4,
      metalness: 0.6,
      emissive: line.color,
      emissiveIntensity: 0.4,
    });
    const tube = new THREE.Mesh(tubeGeometry, tubeMaterial);
    tube.castShadow = true;
    tube.receiveShadow = true;
    group.add(tube);

    const railGeometry = new THREE.TubeGeometry(curve, 200, 0.5, 6, false);
    const railMaterial = new THREE.MeshStandardMaterial({
      color: 0x333333,
      roughness: 0.3,
      metalness: 0.8,
    });
    
    const leftRail = new THREE.Mesh(railGeometry, railMaterial);
    leftRail.position.y = 1.5;
    group.add(leftRail);

    const rightRail = new THREE.Mesh(railGeometry.clone(), railMaterial);
    rightRail.position.y = -1.5;
    group.add(rightRail);

    this.scene.add(group);
    this.lineMeshes.set(line.id, group);
  }

  private createStation(station: Station, lineColor: string): void {
    if (this.stationMeshes.has(station.id)) {
      const existingGroup = this.stationMeshes.get(station.id)!;
      const indicator = this.createTransferIndicator(station, lineColor);
      existingGroup.add(indicator);
      return;
    }

    const group = new THREE.Group();
    group.name = station.id;
    group.position.set(station.position.x, station.position.y, station.position.z);

    const platformGeometry = new THREE.BoxGeometry(60, 2, 30);
    const platformMaterial = new THREE.MeshStandardMaterial({
      color: station.isTransfer ? 0xd4af37 : 0x4a5568,
      roughness: 0.7,
      metalness: 0.2,
    });
    const platform = new THREE.Mesh(platformGeometry, platformMaterial);
    platform.position.y = 2;
    platform.castShadow = true;
    platform.receiveShadow = true;
    group.add(platform);

    const stationBuildingGeometry = new THREE.BoxGeometry(40, 30, 25);
    const stationBuildingMaterial = new THREE.MeshStandardMaterial({
      color: 0x2d3748,
      roughness: 0.6,
      metalness: 0.3,
      transparent: true,
      opacity: 0.8,
    });
    const stationBuilding = new THREE.Mesh(stationBuildingGeometry, stationBuildingMaterial);
    stationBuilding.position.y = 18;
    stationBuilding.castShadow = true;
    group.add(stationBuilding);

    const roofGeometry = new THREE.BoxGeometry(50, 3, 35);
    const roofMaterial = new THREE.MeshStandardMaterial({
      color: lineColor,
      roughness: 0.4,
      metalness: 0.5,
      emissive: lineColor,
      emissiveIntensity: 0.15,
    });
    const roof = new THREE.Mesh(roofGeometry, roofMaterial);
    roof.position.y = 35;
    roof.castShadow = true;
    group.add(roof);

    const signGeometry = new THREE.BoxGeometry(25, 8, 0.5);
    const signMaterial = new THREE.MeshStandardMaterial({
      color: lineColor,
      emissive: lineColor,
      emissiveIntensity: 0.5,
    });
    const sign = new THREE.Mesh(signGeometry, signMaterial);
    sign.position.set(0, 25, 13);
    group.add(sign);

    const pillarGeometry = new THREE.CylinderGeometry(1.5, 2, 30, 8);
    const pillarMaterial = new THREE.MeshStandardMaterial({
      color: 0x718096,
      roughness: 0.5,
      metalness: 0.4,
    });
    
    const pillarPositions = [
      [-20, 15, 10], [20, 15, 10],
      [-20, 15, -10], [20, 15, -10],
    ];
    
    for (const pos of pillarPositions) {
      const pillar = new THREE.Mesh(pillarGeometry, pillarMaterial);
      pillar.position.set(pos[0], pos[1], pos[2]);
      pillar.castShadow = true;
      group.add(pillar);
    }

    if (station.isTransfer) {
      const transferRing = this.createTransferIndicator(station, lineColor);
      group.add(transferRing);
    }

    const stationLight = new THREE.PointLight(0xffffff, 0.5, 150);
    stationLight.position.y = 40;
    group.add(stationLight);

    this.scene.add(group);
    this.stationMeshes.set(station.id, group);
  }

  private createTransferIndicator(station: Station, lineColor: string): THREE.Group {
    const group = new THREE.Group();
    
    const ringGeometry = new THREE.TorusGeometry(15, 1.5, 8, 32);
    const ringMaterial = new THREE.MeshStandardMaterial({
      color: 0xffd700,
      emissive: 0xffd700,
      emissiveIntensity: 0.3,
      metalness: 0.8,
      roughness: 0.2,
    });
    const ring = new THREE.Mesh(ringGeometry, ringMaterial);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 45;
    group.add(ring);

    return group;
  }

  private createTunnels(line: MetroLine): void {
    for (let i = 0; i < line.stations.length - 1; i++) {
      const station1 = line.stations[i];
      const station2 = line.stations[i + 1];
      
      const start = new THREE.Vector3(station1.position.x, station1.position.y, station1.position.z);
      const end = new THREE.Vector3(station2.position.x, station2.position.y, station2.position.z);
      
      const distance = start.distanceTo(end);
      const midPoint = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
      
      const tunnelGeometry = new THREE.CylinderGeometry(8, 8, distance - 60, 16, 1, true);
      const tunnelMaterial = new THREE.MeshStandardMaterial({
        color: 0x1a1a2e,
        side: THREE.BackSide,
        roughness: 0.9,
        metalness: 0.1,
      });
      
      const tunnel = new THREE.Mesh(tunnelGeometry, tunnelMaterial);
      tunnel.position.copy(midPoint);
      tunnel.position.y = 0;
      
      const direction = new THREE.Vector3().subVectors(end, start);
      const axis = new THREE.Vector3(0, 1, 0);
      tunnel.quaternion.setFromUnitVectors(axis, direction.clone().normalize());
      
      const tunnelId = `${line.id}-tunnel-${i}`;
      this.tunnelMeshes.set(tunnelId, tunnel);
      this.scene.add(tunnel);
    }
  }

  createTrain(train: Train, line: MetroLine): void {
    const group = new THREE.Group();
    group.name = train.id;

    const carLength = 20;
    const totalLength = carLength * train.carsCount;

    for (let i = 0; i < train.carsCount; i++) {
      const carGroup = this.createTrainCar(line.color, carLength, i, train.carsCount);
      carGroup.position.x = (i - (train.carsCount - 1) / 2) * carLength;
      group.add(carGroup);
    }

    const trainPos = this.getPositionOnLine(line, train.position);
    group.position.copy(trainPos.position);
    group.rotation.y = trainPos.rotation;

    this.updateTrainColor(group, train);

    this.scene.add(group);
    this.trainMeshes.set(train.id, group);
  }

  private createTrainCar(color: string, length: number, index: number, total: number): THREE.Group {
    const group = new THREE.Group();

    const isEnd = index === 0 || index === total - 1;
    const bodyLength = isEnd ? length - 4 : length - 2;

    const bodyGeometry = new THREE.BoxGeometry(bodyLength, 4, 3.5);
    const bodyMaterial = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.3,
      metalness: 0.6,
    });
    const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
    body.position.y = 2;
    body.castShadow = true;
    group.add(body);

    const stripeGeometry = new THREE.BoxGeometry(bodyLength + 0.1, 1.5, 3.51);
    const stripeMaterial = new THREE.MeshStandardMaterial({
      color: color,
      roughness: 0.4,
      metalness: 0.5,
      emissive: color,
      emissiveIntensity: 0.2,
    });
    const stripe = new THREE.Mesh(stripeGeometry, stripeMaterial);
    stripe.position.y = 2.5;
    group.add(stripe);

    const windowRows = 3;
    const windowCols = isEnd ? 2 : 4;
    for (let row = 0; row < windowRows; row++) {
      for (let col = 0; col < windowCols; col++) {
        const windowGeometry = new THREE.BoxGeometry(2, 1.2, 0.1);
        const windowMaterial = new THREE.MeshStandardMaterial({
          color: 0x87ceeb,
          transparent: true,
          opacity: 0.6,
          emissive: 0x87ceeb,
          emissiveIntensity: 0.1,
        });
        const window1 = new THREE.Mesh(windowGeometry, windowMaterial);
        window1.position.set(
          (col - (windowCols - 1) / 2) * 4,
          3 + row * 0,
          1.8
        );
        group.add(window1);

        const window2 = window1.clone();
        window2.position.z = -1.8;
        group.add(window2);
      }
    }

    const roofGeometry = new THREE.BoxGeometry(bodyLength - 1, 0.5, 3);
    const roofMaterial = new THREE.MeshStandardMaterial({
      color: 0xcccccc,
      roughness: 0.5,
      metalness: 0.5,
    });
    const roof = new THREE.Mesh(roofGeometry, roofMaterial);
    roof.position.y = 4.25;
    group.add(roof);

    const wheelGeometry = new THREE.CylinderGeometry(0.6, 0.6, 0.8, 16);
    const wheelMaterial = new THREE.MeshStandardMaterial({
      color: 0x333333,
      roughness: 0.7,
      metalness: 0.3,
    });
    
    const wheelPositions = isEnd
      ? [[-bodyLength / 2 + 3, -bodyLength / 2 + 3], [bodyLength / 2 - 3, bodyLength / 2 - 3]]
      : [[-bodyLength / 2 + 2, -bodyLength / 2 + 2], [bodyLength / 2 - 2, bodyLength / 2 - 2]];
    
    for (const xPos of wheelPositions) {
      for (const x of xPos) {
        const wheel1 = new THREE.Mesh(wheelGeometry, wheelMaterial);
        wheel1.rotation.x = Math.PI / 2;
        wheel1.position.set(x, 0.6, 1.5);
        group.add(wheel1);

        const wheel2 = wheel1.clone();
        wheel2.position.z = -1.5;
        group.add(wheel2);
      }
    }

    if (isEnd) {
      const noseLength = 3;
      const noseGeometry = new THREE.ConeGeometry(2, noseLength, 8);
      const noseMaterial = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.3,
        metalness: 0.6,
      });
      
      const frontNose = new THREE.Mesh(noseGeometry, noseMaterial);
      frontNose.rotation.z = -Math.PI / 2;
      frontNose.position.set(bodyLength / 2 + noseLength / 2, 2, 0);
      group.add(frontNose);

      const backNose = new THREE.Mesh(noseGeometry, noseMaterial);
      backNose.rotation.z = Math.PI / 2;
      backNose.position.set(-bodyLength / 2 - noseLength / 2, 2, 0);
      group.add(backNose);

      const lightGeometry = new THREE.CircleGeometry(0.5, 16);
      const lightMaterial = new THREE.MeshBasicMaterial({
        color: 0xffffcc,
      });
      const headlight = new THREE.Mesh(lightGeometry, lightMaterial);
      headlight.position.set(bodyLength / 2 + noseLength - 0.1, 2.5, 0);
      headlight.rotation.y = Math.PI / 2;
      group.add(headlight);
    }

    return group;
  }

  private getPositionOnLine(line: MetroLine, position: number): { position: THREE.Vector3; rotation: number } {
    const stations = line.stations;
    
    const segmentIndex = Math.floor(position / STATION_SPACING);
    const segmentProgress = (position % STATION_SPACING) / STATION_SPACING;
    
    const idx1 = Math.min(Math.max(0, segmentIndex), stations.length - 1);
    const idx2 = Math.min(Math.max(0, segmentIndex + 1), stations.length - 1);
    
    const station1 = stations[idx1];
    const station2 = stations[idx2];
    
    const pos = new THREE.Vector3(
      station1.position.x + (station2.position.x - station1.position.x) * segmentProgress,
      station1.position.y + (station2.position.y - station1.position.y) * segmentProgress,
      station1.position.z + (station2.position.z - station1.position.z) * segmentProgress
    );
    
    const dx = station2.position.x - station1.position.x;
    const dz = station2.position.z - station1.position.z;
    const rotation = Math.atan2(dx, dz);
    
    return { position: pos, rotation };
  }

  updateTrains(trains: Train[], lines: MetroLine[]): void {
    for (const train of trains) {
      const mesh = this.trainMeshes.get(train.id);
      if (!mesh) continue;

      const line = lines.find((l) => l.id === train.lineId);
      if (!line) continue;

      const posData = this.getPositionOnLine(line, train.position);
      mesh.position.copy(posData.position);
      mesh.position.y += 5;
      
      mesh.rotation.y = posData.rotation;
      if (train.direction === -1) {
        mesh.rotation.y += Math.PI;
      }

      this.updateTrainColor(mesh, train);
    }
  }

  private updateTrainColor(group: THREE.Group, train: Train): void {
    const loadRatio = train.passengerCount / train.capacity;
    const crowd = getCrowdLevel(loadRatio);
    
    group.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        if (child.material instanceof THREE.MeshStandardMaterial) {
          const mat = child.material;
          if (mat.color.getHexString() === 'ffffff' || mat.emissive?.getHexString()) {
          }
        }
      }
    });

    const indicator = group.getObjectByName('crowd-indicator');
    if (indicator) {
      (indicator as THREE.Mesh).material = new THREE.MeshBasicMaterial({
        color: crowd.color,
      });
    } else {
      const indicatorGeometry = new THREE.BoxGeometry(2, 0.5, 0.3);
      const indicatorMaterial = new THREE.MeshBasicMaterial({
        color: crowd.color,
      });
      const ind = new THREE.Mesh(indicatorGeometry, indicatorMaterial);
      ind.name = 'crowd-indicator';
      ind.position.set(0, 5.5, 2);
      group.add(ind);
    }
  }

  setOnUpdateCallback(callback: (delta: number) => void): void {
    this.onUpdateCallback = callback;
  }

  startAnimation(): void {
    if (this.animationId !== null) return;
    
    const animate = () => {
      this.animationId = requestAnimationFrame(animate);
      
      const delta = this.clock.getDelta();
      
      this.controls.update();
      
      if (this.onUpdateCallback) {
        this.onUpdateCallback(delta);
      }

      this.updateStationGlow();
      
      this.renderer.render(this.scene, this.camera);
    };
    
    animate();
  }

  stopAnimation(): void {
    if (this.animationId !== null) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }
  }

  private updateStationGlow(): void {
    const time = this.clock.getElapsedTime();
    
    for (const [, group] of this.stationMeshes) {
      group.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          if (child.material instanceof THREE.MeshStandardMaterial) {
            if (child.material.emissive && child.geometry instanceof THREE.TorusGeometry) {
              child.material.emissiveIntensity = 0.3 + Math.sin(time * 2) * 0.2;
            }
          }
        }
      });
    }
  }

  focusStation(stationId: string): void {
    const station = this.stationMeshes.get(stationId);
    if (station) {
      this.controls.target.copy(station.position);
      this.camera.position.set(
        station.position.x + 100,
        station.position.y + 100,
        station.position.z + 100
      );
    }
  }

  resetView(): void {
    this.camera.position.set(1100, 600, 800);
    this.controls.target.set(1100, 0, 200);
  }

  private handleResize = (): void => {
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  dispose(): void {
    this.stopAnimation();
    window.removeEventListener('resize', this.handleResize);
    
    this.lineMeshes.forEach((group) => {
      group.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          child.geometry.dispose();
          if (Array.isArray(child.material)) {
            child.material.forEach((m) => m.dispose());
          } else {
            child.material.dispose();
          }
        }
      });
      this.scene.remove(group);
    });
    
    this.stationMeshes.forEach((group) => {
      group.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          child.geometry.dispose();
          if (Array.isArray(child.material)) {
            child.material.forEach((m) => m.dispose());
          } else {
            child.material.dispose();
          }
        }
      });
      this.scene.remove(group);
    });
    
    this.trainMeshes.forEach((group) => {
      group.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          child.geometry.dispose();
          if (Array.isArray(child.material)) {
            child.material.forEach((m) => m.dispose());
          } else {
            child.material.dispose();
          }
        }
      });
      this.scene.remove(group);
    });

    this.tunnelMeshes.forEach((mesh) => {
      mesh.geometry.dispose();
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach((m) => m.dispose());
      } else {
        mesh.material.dispose();
      }
      this.scene.remove(mesh);
    });

    this.renderer.dispose();
    if (this.renderer.domElement.parentNode) {
      this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
    }

    this.isInitialized = false;
  }

  getScene(): THREE.Scene {
    return this.scene;
  }

  getCamera(): THREE.PerspectiveCamera {
    return this.camera;
  }

  getRenderer(): THREE.WebGLRenderer {
    return this.renderer;
  }
}
