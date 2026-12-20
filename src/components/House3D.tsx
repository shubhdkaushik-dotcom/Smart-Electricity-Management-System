import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomData } from '../types';
import { RotateCcw, Eye, Zap, Flame } from 'lucide-react';

interface House3DProps {
  rooms: RoomData[];
  selectedRoomId: string | null;
  onSelectRoom: (roomId: string | null) => void;
}

// 3D Anchor positions for Room A, Room B, Room C, Room D
const ROOM_ANCHORS = {
  'room-a': {
    // Top Left Room A (Blue Theme)
    bulbPos: new THREE.Vector3(-4.2, 8.2, 1.8),
    cameraPos: new THREE.Vector3(-3.5, 9.5, 9.0),
    cameraTarget: new THREE.Vector3(-4.2, 7.8, 1.8),
  },
  'room-b': {
    // Ground Right Room B (Red Theme)
    bulbPos: new THREE.Vector3(4.5, 3.8, 2.2),
    cameraPos: new THREE.Vector3(5.5, 5.0, 9.5),
    cameraTarget: new THREE.Vector3(4.5, 3.2, 2.0),
  },
  'room-c': {
    // Ground Left Room C (Yellow Theme)
    bulbPos: new THREE.Vector3(-4.5, 3.5, 3.0),
    cameraPos: new THREE.Vector3(-5.2, 4.8, 10.0),
    cameraTarget: new THREE.Vector3(-4.5, 3.0, 2.8),
  },
  'room-d': {
    // Top Right Room D (Green Theme)
    bulbPos: new THREE.Vector3(3.8, 8.5, -2.5),
    cameraPos: new THREE.Vector3(4.5, 9.8, 5.2),
    cameraTarget: new THREE.Vector3(3.8, 8.0, -2.5),
  },
};

const DEFAULT_CAMERA_POS = new THREE.Vector3(20, 22, 26);
const DEFAULT_CAMERA_TARGET = new THREE.Vector3(0, 4.5, 0);

export const House3D: React.FC<House3DProps> = ({
  rooms,
  selectedRoomId,
  onSelectRoom,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);

  // References for interactive meshes
  const interactiveMeshesRef = useRef<THREE.Object3D[]>([]);
  const pointLightsRef = useRef<{ [key: string]: THREE.PointLight }>({});
  const bulbMeshesRef = useRef<{ [key: string]: THREE.Mesh }>({});
  const windowEmissiveMeshesRef = useRef<{ [key: string]: THREE.Mesh[] }>({});

  // 2D screen positions for compact pinned badges
  const [pinPositions, setPinPositions] = useState<{
    [key: string]: { x: number; y: number; visible: boolean };
  }>({});

  // Camera animation interpolation state
  const targetCamPosRef = useRef<THREE.Vector3>(DEFAULT_CAMERA_POS.clone());
  const targetLookAtRef = useRef<THREE.Vector3>(DEFAULT_CAMERA_TARGET.clone());
  const isTransitioningRef = useRef<boolean>(false);

  // Raycaster for clicking directly on 3D rooms
  const raycasterRef = useRef<THREE.Raycaster>(new THREE.Raycaster());
  const mouseRef = useRef<THREE.Vector2>(new THREE.Vector2());
  const pointerDownPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  // Initialize Three.js Scene
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth;
    const height = container.clientHeight;

    // 1. Scene
    const scene = new THREE.Scene();
    sceneRef.current = scene;
    scene.background = new THREE.Color(0x080811);
    scene.fog = new THREE.FogExp2(0x080811, 0.015);

    // 2. Camera
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 1000);
    camera.position.copy(DEFAULT_CAMERA_POS);
    cameraRef.current = camera;

    // 3. Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // 4. Orbit Controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.maxPolarAngle = Math.PI / 2 - 0.05;
    controls.minDistance = 6;
    controls.maxDistance = 65;
    controls.target.copy(DEFAULT_CAMERA_TARGET);
    controlsRef.current = controls;

    // 5. Environmental Lighting (GTA VI Nighttime Vice Vibe)
    const ambientLight = new THREE.AmbientLight(0x1a153a, 1.2);
    scene.add(ambientLight);

    const hemiLight = new THREE.HemisphereLight(0x35286e, 0x080814, 0.9);
    hemiLight.position.set(0, 30, 0);
    scene.add(hemiLight);

    const moonLight = new THREE.DirectionalLight(0x7ac9ff, 1.4);
    moonLight.position.set(25, 40, 20);
    moonLight.castShadow = true;
    moonLight.shadow.mapSize.width = 2048;
    moonLight.shadow.mapSize.height = 2048;
    moonLight.shadow.camera.near = 10;
    moonLight.shadow.camera.far = 80;
    const shadowD = 22;
    moonLight.shadow.camera.left = -shadowD;
    moonLight.shadow.camera.right = shadowD;
    moonLight.shadow.camera.top = shadowD;
    moonLight.shadow.camera.bottom = -shadowD;
    moonLight.shadow.bias = -0.0005;
    scene.add(moonLight);

    const rimLight = new THREE.DirectionalLight(0xff1381, 1.8);
    rimLight.position.set(-30, 20, -25);
    scene.add(rimLight);

    const cyanFill = new THREE.DirectionalLight(0x00f0ff, 1.2);
    cyanFill.position.set(25, 10, -25);
    scene.add(cyanFill);

    // 6. Build House Model
    interactiveMeshesRef.current = [];
    buildHouseModel(scene);

    // 7. Ground Grid
    const groundGeo = new THREE.PlaneGeometry(160, 160);
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0x0b0a17,
      roughness: 0.85,
      metalness: 0.2,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.05;
    ground.receiveShadow = true;
    scene.add(ground);

    const gridHelper = new THREE.GridHelper(90, 45, 0xff1381, 0x1f1a3a);
    gridHelper.position.y = 0.01;
    scene.add(gridHelper);

    // 8. Pointer & Click Handlers for Clicking Directly on 3D Rooms
    const handlePointerDown = (e: MouseEvent) => {
      pointerDownPosRef.current = { x: e.clientX, y: e.clientY };
    };

    const handlePointerUp = (e: MouseEvent) => {
      const dx = Math.abs(e.clientX - pointerDownPosRef.current.x);
      const dy = Math.abs(e.clientY - pointerDownPosRef.current.y);

      // Only treat as click if user didn't drag the camera
      if (dx < 6 && dy < 6) {
        const rect = renderer.domElement.getBoundingClientRect();
        mouseRef.current.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        mouseRef.current.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

        raycasterRef.current.setFromCamera(mouseRef.current, camera);
        const intersects = raycasterRef.current.intersectObjects(interactiveMeshesRef.current, true);

        if (intersects.length > 0) {
          // Find tagged room ID
          let hitObj: THREE.Object3D | null = intersects[0].object;
          let clickedRoomId: string | null = null;
          while (hitObj && !clickedRoomId) {
            if (hitObj.userData && hitObj.userData.roomId) {
              clickedRoomId = hitObj.userData.roomId;
            }
            hitObj = hitObj.parent;
          }

          if (clickedRoomId) {
            onSelectRoom(clickedRoomId);
          }
        }
      }
    };

    const domElement = renderer.domElement;
    domElement.addEventListener('pointerdown', handlePointerDown);
    domElement.addEventListener('pointerup', handlePointerUp);

    // 9. Animation & Render Loop
    let animationFrameId: number;

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);

      // Smooth Camera Transitions
      if (isTransitioningRef.current && cameraRef.current && controlsRef.current) {
        cameraRef.current.position.lerp(targetCamPosRef.current, 0.06);
        controlsRef.current.target.lerp(targetLookAtRef.current, 0.06);

        const posDist = cameraRef.current.position.distanceTo(targetCamPosRef.current);
        const targetDist = controlsRef.current.target.distanceTo(targetLookAtRef.current);

        if (posDist < 0.1 && targetDist < 0.1) {
          cameraRef.current.position.copy(targetCamPosRef.current);
          controlsRef.current.target.copy(targetLookAtRef.current);
          isTransitioningRef.current = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      // Project 3D Anchor coordinates to 2D screen positions for floating pinned cards
      updatePinpointPositions(camera, width, height);
    };

    animate();

    // 10. Resize Handling
    const handleResize = () => {
      if (!container || !rendererRef.current || !cameraRef.current) return;
      const newW = container.clientWidth;
      const newH = container.clientHeight;
      cameraRef.current.aspect = newW / newH;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(newW, newH);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      domElement.removeEventListener('pointerdown', handlePointerDown);
      domElement.removeEventListener('pointerup', handlePointerUp);
      cancelAnimationFrame(animationFrameId);
      if (rendererRef.current && rendererRef.current.domElement) {
        container.removeChild(rendererRef.current.domElement);
      }
      renderer.dispose();
    };
  }, []);

  // Updates screen coordinates for floating cards
  const updatePinpointPositions = (camera: THREE.PerspectiveCamera, width: number, height: number) => {
    const coords: { [key: string]: { x: number; y: number; visible: boolean } } = {};

    Object.entries(ROOM_ANCHORS).forEach(([roomId, anchor]) => {
      const v = anchor.bulbPos.clone();
      v.project(camera);

      const isVisible = v.z < 1;
      const x = ((v.x + 1) * width) / 2;
      const y = ((-v.y + 1) * height) / 2;

      coords[roomId] = { x, y, visible: isVisible };
    });

    setPinPositions(coords);
  };

  // Helper to tag meshes with room ID for direct 3D clicking
  const tagRoomMesh = (mesh: THREE.Object3D, roomId: string) => {
    mesh.userData = { ...mesh.userData, roomId };
    interactiveMeshesRef.current.push(mesh);
  };

  // Build the Procedural Modern Villa matching user's photo
  const buildHouseModel = (scene: THREE.Scene) => {
    const wallMaterial = new THREE.MeshStandardMaterial({
      color: 0xe6e7eb,
      roughness: 0.45,
      metalness: 0.1,
    });

    const darkWallMaterial = new THREE.MeshStandardMaterial({
      color: 0x181822,
      roughness: 0.55,
      metalness: 0.25,
    });

    const glassMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transmission: 0.85,
      opacity: 0.9,
      transparent: true,
      roughness: 0.1,
      ior: 1.5,
    });

    const woodFloorMaterial = new THREE.MeshStandardMaterial({
      color: 0x3d2b1f,
      roughness: 0.6,
    });

    const darkTrimMaterial = new THREE.MeshStandardMaterial({
      color: 0x111116,
      roughness: 0.3,
    });

    // Main House Group
    const houseGroup = new THREE.Group();

    // 1. Foundation Podium & Patio
    const podiumGeo = new THREE.BoxGeometry(22, 0.8, 18);
    const podium = new THREE.Mesh(podiumGeo, wallMaterial);
    podium.position.set(0, 0.4, 0);
    podium.receiveShadow = true;
    podium.castShadow = true;
    houseGroup.add(podium);

    // Patio paving tiles
    const patioGeo = new THREE.BoxGeometry(10, 0.2, 8);
    const patio = new THREE.Mesh(patioGeo, darkTrimMaterial);
    patio.position.set(-5, 0.85, 4);
    patio.receiveShadow = true;
    houseGroup.add(patio);

    // Patio Stools and Table
    const tableGeo = new THREE.CylinderGeometry(0.8, 0.8, 1.2, 16);
    const table = new THREE.Mesh(tableGeo, darkTrimMaterial);
    table.position.set(-6, 1.4, 6);
    table.castShadow = true;
    houseGroup.add(table);

    const stool1 = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.9, 12), darkTrimMaterial);
    stool1.position.set(-4.5, 1.25, 6.2);
    stool1.castShadow = true;
    houseGroup.add(stool1);

    const stool2 = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.9, 12), darkTrimMaterial);
    stool2.position.set(-7.2, 1.25, 5.8);
    stool2.castShadow = true;
    houseGroup.add(stool2);

    // 2. GROUND FLOOR - Room C (Yellow Theme - Ground Left)
    const rCGroup = new THREE.Group();
    const rCFloor = new THREE.Mesh(new THREE.BoxGeometry(9, 0.2, 12), woodFloorMaterial);
    rCFloor.position.set(-5, 0.85, 0);
    rCFloor.receiveShadow = true;
    rCGroup.add(rCFloor);
    tagRoomMesh(rCFloor, 'room-c');

    const rCBackWall = new THREE.Mesh(new THREE.BoxGeometry(9, 4.8, 0.6), wallMaterial);
    rCBackWall.position.set(-5, 3.2, -6);
    rCBackWall.castShadow = true;
    rCBackWall.receiveShadow = true;
    rCGroup.add(rCBackWall);
    tagRoomMesh(rCBackWall, 'room-c');

    const rCSideWall = new THREE.Mesh(new THREE.BoxGeometry(0.6, 4.8, 12), wallMaterial);
    rCSideWall.position.set(-9.2, 3.2, 0);
    rCSideWall.castShadow = true;
    rCSideWall.receiveShadow = true;
    rCGroup.add(rCSideWall);
    tagRoomMesh(rCSideWall, 'room-c');

    const counterGeo = new THREE.BoxGeometry(4.5, 1.4, 1.8);
    const counter = new THREE.Mesh(counterGeo, darkTrimMaterial);
    counter.position.set(-6.5, 1.5, -1.5);
    counter.castShadow = true;
    rCGroup.add(counter);
    tagRoomMesh(counter, 'room-c');

    houseGroup.add(rCGroup);

    // 3. GROUND FLOOR - Room B (Red Theme - Ground Right)
    const rBGroup = new THREE.Group();
    const rBFloor = new THREE.Mesh(new THREE.BoxGeometry(9, 0.2, 12), woodFloorMaterial);
    rBFloor.position.set(4.5, 0.85, 0);
    rBFloor.receiveShadow = true;
    rBGroup.add(rBFloor);
    tagRoomMesh(rBFloor, 'room-b');

    const rBBackWall = new THREE.Mesh(new THREE.BoxGeometry(9, 4.8, 0.6), wallMaterial);
    rBBackWall.position.set(4.5, 3.2, -6);
    rBBackWall.castShadow = true;
    rBBackWall.receiveShadow = true;
    rBGroup.add(rBBackWall);
    tagRoomMesh(rBBackWall, 'room-b');

    const dividerWall = new THREE.Mesh(new THREE.BoxGeometry(0.6, 4.8, 12), wallMaterial);
    dividerWall.position.set(0, 3.2, 0);
    dividerWall.castShadow = true;
    houseGroup.add(dividerWall);

    const rBRightWall = new THREE.Mesh(new THREE.BoxGeometry(0.6, 4.8, 12), wallMaterial);
    rBRightWall.position.set(9.2, 3.2, 0);
    rBRightWall.castShadow = true;
    rBGroup.add(rBRightWall);
    tagRoomMesh(rBRightWall, 'room-b');

    const rBGlassGeo = new THREE.BoxGeometry(8.5, 3.8, 0.1);
    const rBGlass = new THREE.Mesh(rBGlassGeo, glassMaterial);
    rBGlass.position.set(4.5, 2.7, 5.8);
    rBGroup.add(rBGlass);
    tagRoomMesh(rBGlass, 'room-b');

    const awningGeo = new THREE.CylinderGeometry(1.6, 1.6, 6, 16, 1, false, 0, Math.PI);
    const awningMat = new THREE.MeshStandardMaterial({ color: 0x111116, roughness: 0.35 });
    const awning = new THREE.Mesh(awningGeo, awningMat);
    awning.rotation.z = Math.PI / 2;
    awning.rotation.x = -Math.PI / 8;
    awning.position.set(4.5, 4.3, 6.2);
    awning.castShadow = true;
    houseGroup.add(awning);
    tagRoomMesh(awning, 'room-b');

    const sofaBase = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.7, 1.8), darkWallMaterial);
    sofaBase.position.set(4.5, 1.25, 0);
    sofaBase.castShadow = true;
    rBGroup.add(sofaBase);
    tagRoomMesh(sofaBase, 'room-b');

    houseGroup.add(rBGroup);

    // 4. FIRST FLOOR SLAB / BALCONY
    const firstFloorSlab = new THREE.Mesh(new THREE.BoxGeometry(20, 0.6, 15), wallMaterial);
    firstFloorSlab.position.set(0, 5.7, -0.5);
    firstFloorSlab.castShadow = true;
    firstFloorSlab.receiveShadow = true;
    houseGroup.add(firstFloorSlab);

    // 5. UPPER FLOOR - Room A (Blue Theme - Upper Left)
    const rAGroup = new THREE.Group();
    const rAFloor = new THREE.Mesh(new THREE.BoxGeometry(8, 0.2, 9), woodFloorMaterial);
    rAFloor.position.set(-4.5, 6.1, 0.5);
    rAGroup.add(rAFloor);
    tagRoomMesh(rAFloor, 'room-a');

    const rABackWall = new THREE.Mesh(new THREE.BoxGeometry(8, 4.5, 0.6), wallMaterial);
    rABackWall.position.set(-4.5, 8.25, -4);
    rABackWall.castShadow = true;
    rABackWall.receiveShadow = true;
    rAGroup.add(rABackWall);
    tagRoomMesh(rABackWall, 'room-a');

    const rASideWall = new THREE.Mesh(new THREE.BoxGeometry(0.6, 4.5, 9), wallMaterial);
    rASideWall.position.set(-8.5, 8.25, 0.5);
    rASideWall.castShadow = true;
    rASideWall.receiveShadow = true;
    rAGroup.add(rASideWall);
    tagRoomMesh(rASideWall, 'room-a');

    const rARoof = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.5, 9.6), wallMaterial);
    rARoof.position.set(-4.5, 10.6, 0.5);
    rARoof.castShadow = true;
    rAGroup.add(rARoof);
    tagRoomMesh(rARoof, 'room-a');

    // Glowing Illuminated Window on Room A
    const rAWindowGeo = new THREE.BoxGeometry(3.2, 3.8, 0.2);
    const rAWindowMat = new THREE.MeshStandardMaterial({
      color: 0x48cae4,
      emissive: 0x00b4d8,
      emissiveIntensity: 1.5,
      roughness: 0.1,
    });
    const rAWindow = new THREE.Mesh(rAWindowGeo, rAWindowMat);
    rAWindow.position.set(-5, 8.2, 4.8);
    rAGroup.add(rAWindow);
    tagRoomMesh(rAWindow, 'room-a');
    windowEmissiveMeshesRef.current['room-a'] = [rAWindow];

    const bedGeo = new THREE.BoxGeometry(3, 0.8, 3.6);
    const bed = new THREE.Mesh(bedGeo, darkWallMaterial);
    bed.position.set(-5, 6.5, -0.5);
    bed.castShadow = true;
    rAGroup.add(bed);
    tagRoomMesh(bed, 'room-a');

    houseGroup.add(rAGroup);

    // 6. UPPER FLOOR - Room D (Green Theme - Upper Right)
    const rDGroup = new THREE.Group();
    const rDFloor = new THREE.Mesh(new THREE.BoxGeometry(8, 0.2, 9), woodFloorMaterial);
    rDFloor.position.set(4.5, 6.1, -1);
    rDGroup.add(rDFloor);
    tagRoomMesh(rDFloor, 'room-d');

    const rDBackWall = new THREE.Mesh(new THREE.BoxGeometry(8, 4.5, 0.6), wallMaterial);
    rDBackWall.position.set(4.5, 8.25, -5.5);
    rDBackWall.castShadow = true;
    rDGroup.add(rDBackWall);
    tagRoomMesh(rDBackWall, 'room-d');

    const rDRightWall = new THREE.Mesh(new THREE.BoxGeometry(0.6, 4.5, 9), wallMaterial);
    rDRightWall.position.set(8.5, 8.25, -1);
    rDRightWall.castShadow = true;
    rDGroup.add(rDRightWall);
    tagRoomMesh(rDRightWall, 'room-d');

    const rDRoof = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.5, 9.6), wallMaterial);
    rDRoof.position.set(4.5, 10.6, -1);
    rDRoof.castShadow = true;
    rDGroup.add(rDRoof);
    tagRoomMesh(rDRoof, 'room-d');

    const ductGeo = new THREE.BoxGeometry(2, 2.2, 2);
    const duct = new THREE.Mesh(ductGeo, darkTrimMaterial);
    duct.position.set(6, 11.8, -2);
    duct.castShadow = true;
    houseGroup.add(duct);

    // Window with Framed Rim on Room D
    const rDWindowGeo = new THREE.BoxGeometry(2.4, 3.2, 0.2);
    const rDWindowMat = new THREE.MeshStandardMaterial({
      color: 0x52e5ba,
      emissive: 0x06d6a0,
      emissiveIntensity: 1.2,
      roughness: 0.1,
    });
    const rDWindow = new THREE.Mesh(rDWindowGeo, rDWindowMat);
    rDWindow.position.set(4.5, 8.2, 3.4);
    rDGroup.add(rDWindow);
    tagRoomMesh(rDWindow, 'room-d');
    windowEmissiveMeshesRef.current['room-d'] = [rDWindow];

    const frameGeo = new THREE.BoxGeometry(2.8, 3.6, 0.35);
    const frameMat = new THREE.MeshStandardMaterial({ color: 0xd4d8e2, roughness: 0.4 });
    const frame = new THREE.Mesh(frameGeo, frameMat);
    frame.position.set(4.5, 8.2, 3.35);
    rDGroup.add(frame);
    tagRoomMesh(frame, 'room-d');

    const deskGeo = new THREE.BoxGeometry(3.2, 0.15, 1.4);
    const desk = new THREE.Mesh(deskGeo, darkTrimMaterial);
    desk.position.set(4.5, 6.9, 0);
    desk.castShadow = true;
    rDGroup.add(desk);
    tagRoomMesh(desk, 'room-d');

    houseGroup.add(rDGroup);

    // 7. Sconce Lamp from Reference Photo
    const sconceMountGeo = new THREE.CylinderGeometry(1.2, 1.2, 0.3, 32);
    sconceMountGeo.rotateX(Math.PI / 2);
    const sconceMount = new THREE.Mesh(sconceMountGeo, darkTrimMaterial);
    sconceMount.position.set(0.6, 7.8, 4.3);
    houseGroup.add(sconceMount);

    const sconceFaceGeo = new THREE.CylinderGeometry(1.0, 1.0, 0.35, 32);
    sconceFaceGeo.rotateX(Math.PI / 2);
    const sconceFaceMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0x48cae4,
      emissiveIntensity: 2.2,
    });
    const sconceFace = new THREE.Mesh(sconceFaceGeo, sconceFaceMat);
    sconceFace.position.set(0.6, 7.8, 4.35);
    houseGroup.add(sconceFace);

    // 8. THE 4 BULBS WITH EXACT COLOR THEMES (A: Blue, B: Red, C: Yellow, D: Green)
    createRoomBulb('room-a', ROOM_ANCHORS['room-a'].bulbPos, 0x00b4d8, houseGroup);
    createRoomBulb('room-b', ROOM_ANCHORS['room-b'].bulbPos, 0xff1e56, houseGroup);
    createRoomBulb('room-c', ROOM_ANCHORS['room-c'].bulbPos, 0xffd166, houseGroup);
    createRoomBulb('room-d', ROOM_ANCHORS['room-d'].bulbPos, 0x06d6a0, houseGroup);

    scene.add(houseGroup);
  };

  const createRoomBulb = (
    roomId: string,
    position: THREE.Vector3,
    baseColor: number,
    parent: THREE.Group
  ) => {
    // 3D Bulb Mesh
    const bulbGeo = new THREE.SphereGeometry(0.45, 24, 24);
    const bulbMat = new THREE.MeshStandardMaterial({
      color: baseColor,
      emissive: baseColor,
      emissiveIntensity: 2.8,
      roughness: 0.1,
    });
    const bulbMesh = new THREE.Mesh(bulbGeo, bulbMat);
    bulbMesh.position.copy(position);
    parent.add(bulbMesh);
    tagRoomMesh(bulbMesh, roomId);
    bulbMeshesRef.current[roomId] = bulbMesh;

    // Fixture cord
    const cordGeo = new THREE.CylinderGeometry(0.04, 0.04, 1.8);
    const cordMat = new THREE.MeshBasicMaterial({ color: 0x111116 });
    const cord = new THREE.Mesh(cordGeo, cordMat);
    cord.position.set(position.x, position.y + 0.9, position.z);
    parent.add(cord);
    tagRoomMesh(cord, roomId);

    // Three.js PointLight
    const pointLight = new THREE.PointLight(baseColor, 3.2, 14, 1.5);
    pointLight.position.copy(position);
    pointLight.castShadow = true;
    pointLight.shadow.bias = -0.002;
    parent.add(pointLight);
    pointLightsRef.current[roomId] = pointLight;
  };

  // Sync Three.js Bulb & Light intensities whenever telemetry updates
  useEffect(() => {
    rooms.forEach((room) => {
      const pLight = pointLightsRef.current[room.id];
      const bMesh = bulbMeshesRef.current[room.id];
      const winMeshes = windowEmissiveMeshesRef.current[room.id] || [];

      if (pLight && bMesh) {
        if (room.isBulbOn && room.voltage > 50) {
          const powerRatio = Math.min(1.5, Math.max(0.4, room.power / 60));
          pLight.intensity = 2.8 * powerRatio;
          pLight.color.set(room.color);

          const mat = bMesh.material as THREE.MeshStandardMaterial;
          mat.emissive.set(room.glowColor);
          mat.emissiveIntensity = 2.5 * powerRatio;

          winMeshes.forEach((wMesh) => {
            const wMat = wMesh.material as THREE.MeshStandardMaterial;
            wMat.emissiveIntensity = 1.4 * powerRatio;
          });
        } else {
          pLight.intensity = 0.1;
          const mat = bMesh.material as THREE.MeshStandardMaterial;
          mat.emissiveIntensity = 0.15;

          winMeshes.forEach((wMesh) => {
            const wMat = wMesh.material as THREE.MeshStandardMaterial;
            wMat.emissiveIntensity = 0.1;
          });
        }
      }
    });
  }, [rooms]);

  // Handle Camera Movement on Room Selection / Reset
  useEffect(() => {
    if (selectedRoomId && ROOM_ANCHORS[selectedRoomId as keyof typeof ROOM_ANCHORS]) {
      const anchor = ROOM_ANCHORS[selectedRoomId as keyof typeof ROOM_ANCHORS];
      targetCamPosRef.current.copy(anchor.cameraPos);
      targetLookAtRef.current.copy(anchor.cameraTarget);
      isTransitioningRef.current = true;
    } else {
      targetCamPosRef.current.copy(DEFAULT_CAMERA_POS);
      targetLookAtRef.current.copy(DEFAULT_CAMERA_TARGET);
      isTransitioningRef.current = true;
    }
  }, [selectedRoomId]);

  return (
    <div className="relative w-full h-full overflow-hidden select-none bg-[#080811]">
      {/* 3D WebGL Canvas Mount */}
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Camera View Controls Overlay */}
      <div className="absolute top-22 left-6 z-20 flex flex-col gap-2">
        <button
          onClick={() => onSelectRoom(null)}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-mono font-bold tracking-wider uppercase transition-all backdrop-blur-md border ${
            !selectedRoomId
              ? 'bg-vice-pink/20 text-vice-pink border-vice-pink shadow-neon-pink'
              : 'bg-[#100D22]/80 text-gray-300 border-[#27223D] hover:bg-[#1A153A] hover:text-white'
          }`}
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Full House View</span>
        </button>

        {selectedRoomId && (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-vice-cyan/15 text-vice-cyan border border-vice-cyan/40 text-xs font-mono font-bold uppercase tracking-wider backdrop-blur-md">
            <Eye className="w-3.5 h-3.5" />
            <span>Room Mode: {rooms.find((r) => r.id === selectedRoomId)?.name}</span>
          </div>
        )}
      </div>

      {/* COMPACT FLOATING PINPOINTS (Showing ONLY Voltage & Current per user requirement) */}
      {!selectedRoomId &&
        rooms.map((room) => {
          const pin = pinPositions[room.id];
          if (!pin || !pin.visible) return null;

          const accentColor = room.color;

          return (
            <div
              key={room.id}
              style={{
                left: `${pin.x}px`,
                top: `${pin.y}px`,
                transform: 'translate(-50%, -100%)',
              }}
              className="absolute pointer-events-auto z-30 transition-transform duration-150 hover:scale-110"
            >
              {/* Compact Mini Pin Card (Doesn't hide the house!) */}
              <div
                onClick={() => onSelectRoom(room.id)}
                className="group relative cursor-pointer bg-[#0e0c1f]/95 backdrop-blur-md px-2.5 py-1.5 rounded-xl border transition-all duration-200"
                style={{
                  borderColor: `${accentColor}88`,
                  boxShadow: `0 4px 18px -2px rgba(0,0,0,0.8), 0 0 10px ${accentColor}33`,
                }}
              >
                {/* Header Tag with Room Name */}
                <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-1 mb-1">
                  <span
                    className="text-[10px] font-mono font-extrabold uppercase tracking-wider px-1.5 py-0.2 rounded"
                    style={{
                      backgroundColor: `${accentColor}25`,
                      color: accentColor,
                    }}
                  >
                    {room.name}
                  </span>
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      room.isBulbOn ? 'animate-pulse' : 'opacity-40'
                    }`}
                    style={{ backgroundColor: accentColor }}
                  />
                </div>

                {/* EXACT TWO INFOS: Live Voltage & Live Current */}
                <div className="flex items-center gap-2 text-[10px] font-mono leading-tight whitespace-nowrap">
                  <div className="flex items-center gap-1">
                    <Zap className="w-3 h-3 text-cyan-400 shrink-0" />
                    <span className="font-bold text-white">{room.voltage.toFixed(0)}V</span>
                  </div>
                  <span className="text-gray-600">|</span>
                  <div className="flex items-center gap-1">
                    <Flame className="w-3 h-3 text-amber-400 shrink-0" />
                    <span className="font-bold text-white">{room.current.toFixed(2)}A</span>
                  </div>
                </div>

                {/* Needle Guide Pointing down to 3D Bulb */}
                <div className="absolute left-1/2 -bottom-2.5 -translate-x-1/2 flex flex-col items-center pointer-events-none">
                  <div
                    className="w-[1.5px] h-2.5"
                    style={{ backgroundColor: accentColor }}
                  />
                  <div
                    className="w-1.5 h-1.5 rounded-full shadow-sm"
                    style={{ backgroundColor: accentColor }}
                  />
                </div>
              </div>
            </div>
          );
        })}

      {/* Bottom Interactive Hint */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 pointer-events-none">
        <div className="px-4 py-1.5 rounded-full bg-[#0E0D1B]/85 backdrop-blur-md border border-[#27223D] text-[11px] font-mono text-gray-400 flex items-center gap-2 shadow-lg">
          <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
          <span>Click directly on any room or pin badge to enter room & start animation</span>
        </div>
      </div>
    </div>
  );
};
