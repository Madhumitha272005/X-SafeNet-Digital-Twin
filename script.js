
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from
    "three/addons/loaders/GLTFLoader.js";
// XSafeNet Digital Twin - browser simulation.
// Hazards and traffic are simulated until connected to the Python YOLO API.

const container = document.getElementById("three-container");
if (!container) throw new Error('XSafeNet: #three-container was not found in index.html');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9bb3bd);
scene.fog = new THREE.Fog(0x9bb3bd, 65, 210);

const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 500);
camera.position.set(0, 6.2, 12);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.2;
container.appendChild(renderer.domElement);

const orbit = new OrbitControls(camera, renderer.domElement);
orbit.enableDamping = true;
orbit.enablePan = false;
orbit.minDistance = 4;
orbit.maxDistance = 28;
orbit.maxPolarAngle = Math.PI * 0.49;
orbit.target.set(0, 1, -4);

// ========================================
// XSAFENET SUV VIEWER LIGHTING
// Matched to test-car.html
// ========================================
// ========================================
// SAME LIGHTING AS test-car.html
// ========================================

// ========================================
// XSAFENET PREMIUM SUV EXTERIOR LIGHTING
// ========================================

// Soft sky and ground illumination.
const suvHemisphereLight = new THREE.HemisphereLight(
    0xffffff,
    0x777b80,
    1.8
);
scene.add(suvHemisphereLight);

// Main neutral-white sunlight.
const sun = new THREE.DirectionalLight(
    0xffffff,
    3.0
);
sun.position.set(6, 10, 8);
scene.add(sun);

// Front-side fill light.
const fillLight = new THREE.DirectionalLight(
    0xffffff,
    1.2
);
fillLight.position.set(-7, 5, 6);
scene.add(fillLight);

// Rear rim light for body contours.
const suvRimLight = new THREE.DirectionalLight(
    0xffffff,
    1.5
);
suvRimLight.position.set(-5, 6, -8);
scene.add(suvRimLight);

// Soft upper reflection light.
const suvTopLight = new THREE.DirectionalLight(
    0xfff8eb,
    0.8
);
suvTopLight.position.set(0, 10, 0);
scene.add(suvTopLight);


// MATERIALS
const mats = {
    asphalt: new THREE.MeshStandardMaterial({ color: 0x242b31, roughness: 0.96 }),
    sidewalk: new THREE.MeshStandardMaterial({ color: 0x8b9290, roughness: 1 }),
    line: new THREE.MeshStandardMaterial({ color: 0xe9e8dc, roughness: 0.8 }),
    grass: new THREE.MeshStandardMaterial({ color: 0x4f7547, roughness: 1 }),
    trunk: new THREE.MeshStandardMaterial({ color: 0x65452e }),
    leaves: new THREE.MeshStandardMaterial({ color: 0x287343, flatShading: true }),
    yellow: new THREE.MeshStandardMaterial({ color: 0xe4c84a }),
    glass: new THREE.MeshStandardMaterial({ color: 0x426d7c, metalness: 0.25, roughness: 0.25 }),
    carBlue: new THREE.MeshStandardMaterial({ color: 0x1478bd, metalness: 0.35, roughness: 0.3 }),
    tire: new THREE.MeshStandardMaterial({ color: 0x15191b, roughness: 1 }),
    white: new THREE.MeshStandardMaterial({ color: 0xe8e7dc, roughness: 0.7 })
};

// WORLD GROUPS
const world = new THREE.Group();
scene.add(world);

const roadGroup = new THREE.Group();
world.add(roadGroup);

const environmentGroup = new THREE.Group();
world.add(environmentGroup);

const hazardGroup = new THREE.Group();
world.add(hazardGroup);

const trafficGroup = new THREE.Group();
world.add(trafficGroup);

const traffic = [];
const hazardRecords = [];
const roadTiles = [];
let environmentRepeat = null;

function meshBox(parent, w, h, d, material, x, y, z) {
    const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d),
        material
    );

    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);

    return mesh;
}

function clearGroup(group) {
    while (group.children.length) {
        const child = group.children.pop();

        child.traverse?.(object => {
            if (object.geometry) object.geometry.dispose();
        });
    }
}

// ENVIRONMENT OBJECTS

function addTree(x, z, scale = 1) {
    meshBox(
        environmentGroup,
        0.35 * scale,
        2 * scale,
        0.35 * scale,
        mats.trunk,
        x,
        scale,
        z
    );

    const crown = new THREE.Mesh(
        new THREE.IcosahedronGeometry(1.35 * scale, 1),
        mats.leaves
    );

    crown.position.set(x, 2.5 * scale, z);
    crown.castShadow = true;
    environmentGroup.add(crown);
}

function addBuilding(x, z, width, height, depth, color) {
    const bodyMat = new THREE.MeshStandardMaterial({
        color,
        roughness: 0.9
    });

    meshBox(
        environmentGroup,
        width,
        height,
        depth,
        bodyMat,
        x,
        height / 2,
        z
    );

    const frontZ = z + depth / 2 + 0.035;
    const rows = Math.max(2, Math.floor(height / 3.1));
    const cols = Math.max(2, Math.floor(width / 2.2));

    const windowMat = new THREE.MeshStandardMaterial({
        color: 0x29434a,
        emissive: 0x15252a,
        roughness: 0.4
    });

    for (let r = 1; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            const wx = x - width / 2 + 1.05 +
                c * (width - 2.1) / Math.max(1, cols - 1);

            meshBox(
                environmentGroup,
                0.72,
                1.05,
                0.07,
                windowMat,
                wx,
                r * 2.6,
                frontZ
            );
        }
    }

    meshBox(
        environmentGroup,
        width * 0.92,
        0.65,
        0.12,
        new THREE.MeshStandardMaterial({
            color: [0xa43d2e, 0x1c6580, 0xd5a42c][
                Math.floor(Math.random() * 3)
            ]
        }),
        x,
        0.9,
        frontZ + 0.05
    );
}

function addStreetLight(x, z) {
    const metal = new THREE.MeshStandardMaterial({
        color: 0x343e40,
        metalness: 0.65,
        roughness: 0.45
    });

    const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.07, 0.11, 6.2, 8),
        metal
    );

    pole.position.set(x, 3.1, z);
    environmentGroup.add(pole);

    meshBox(
        environmentGroup,
        1.2,
        0.12,
        0.12,
        metal,
        x - Math.sign(x) * 0.5,
        6.05,
        z
    );

    meshBox(
        environmentGroup,
        0.48,
        0.18,
        0.38,
        new THREE.MeshStandardMaterial({
            color: 0xffedb3,
            emissive: 0x8b6320
        }),
        x - Math.sign(x) * 1,
        5.95,
        z
    );
}

// CONTINUOUS ROAD SEGMENTS

function createRoadSurface() {
    // Two road tiles are recycled continuously.
    for (const startZ of [0, -260]) {
        const tile = new THREE.Group();
        tile.position.z = startZ;

        roadGroup.add(tile);
        roadTiles.push(tile);

        meshBox(tile, 12, 0.22, 260, mats.asphalt, 0, -0.12, -80);

        meshBox(
            tile, 2.2, 0.22, 260,
            mats.sidewalk, -7.1, -0.02, -80
        );

        meshBox(
            tile, 2.2, 0.22, 260,
            mats.sidewalk, 7.1, -0.02, -80
        );

        for (let z = 45; z > -205; z -= 11) {
            meshBox(tile, 0.13, 0.035, 4.5, mats.line, 0, 0.015, z);
        }

        for (const x of [-5.8, 5.8]) {
            meshBox(tile, 0.12, 0.04, 260, mats.line, x, 0.015, -80);
        }
    }
}

// POTHOLES AND ROAD CRACKS

function addRoadDamage(type, x, z) {
    const hazard = new THREE.Group();
    hazard.position.set(x, 0, z);
    hazardGroup.add(hazard);

    if (type === "pothole") {
        // Irregular broken asphalt rim.
        const segments = 30;
        const positions = [];
        const indices = [];

        for (let i = 0; i < segments; i++) {
            const a = (i / segments) * Math.PI * 2;
            const b = ((i + 1) / segments) * Math.PI * 2;

            const outerA = 0.96 + Math.sin(i * 2.3) * 0.10 +
                Math.random() * 0.045;

            const outerB = 0.96 + Math.sin((i + 1) * 2.3) * 0.10 +
                Math.random() * 0.045;

            const innerA = 0.61 + Math.sin(i * 1.7) * 0.06;
            const innerB = 0.61 + Math.sin((i + 1) * 1.7) * 0.06;

            positions.push(
                Math.cos(a) * innerA, 0.045, Math.sin(a) * innerA * 0.76,
                Math.cos(a) * outerA, 0.035, Math.sin(a) * outerA * 0.76,
                Math.cos(b) * innerB, 0.045, Math.sin(b) * innerB * 0.76,
                Math.cos(b) * outerB, 0.035, Math.sin(b) * outerB * 0.76
            );

            const n = i * 4;
            indices.push(n, n + 1, n + 2, n + 1, n + 3, n + 2);
        }

        const rimGeometry = new THREE.BufferGeometry();

        rimGeometry.setAttribute(
            "position",
            new THREE.Float32BufferAttribute(positions, 3)
        );

        rimGeometry.setIndex(indices);
        rimGeometry.computeVertexNormals();

        const rim = new THREE.Mesh(
            rimGeometry,
            new THREE.MeshStandardMaterial({
                color: 0x51483e,
                roughness: 1,
                side: THREE.DoubleSide
            })
        );

        rim.receiveShadow = true;
        hazard.add(rim);

        // Dark crater.
        const crater = new THREE.Mesh(
            new THREE.CircleGeometry(0.64, 30),
            new THREE.MeshStandardMaterial({
                color: 0x211b18,
                roughness: 1,
                side: THREE.DoubleSide
            })
        );

        crater.rotation.x = -Math.PI / 2;
        crater.scale.set(1, 0.76, 1);
        crater.position.y = 0.025;
        hazard.add(crater);

        // Exposed soil inside the pothole.
        const exposedSoil = new THREE.Mesh(
            new THREE.CircleGeometry(0.40, 24),
            new THREE.MeshStandardMaterial({
                color: 0x62452e,
                roughness: 1,
                side: THREE.DoubleSide
            })
        );

        exposedSoil.rotation.x = -Math.PI / 2;
        exposedSoil.scale.set(1, 0.72, 1);
        exposedSoil.position.set(-0.04, 0.03, 0.025);
        hazard.add(exposedSoil);

        // Loose gravel around the pothole.
        const gravelMaterial = new THREE.MeshStandardMaterial({
            color: 0x77736a,
            roughness: 1
        });

        for (let i = 0; i < 18; i++) {
            const angle = Math.random() * Math.PI * 2;
            const radius = 0.64 + Math.random() * 0.34;

            const gravel = new THREE.Mesh(
                new THREE.DodecahedronGeometry(
                    0.035 + Math.random() * 0.045,
                    0
                ),
                gravelMaterial
            );

            gravel.position.set(
                Math.cos(angle) * radius,
                0.055,
                Math.sin(angle) * radius * 0.76
            );

            gravel.rotation.set(
                Math.random(),
                Math.random(),
                Math.random()
            );

            hazard.add(gravel);
        }

        // Fractures extending from the broken rim.
        const fractureMaterial = new THREE.MeshStandardMaterial({
            color: 0x171a1a,
            roughness: 1
        });

        for (let i = 0; i < 8; i++) {
            const angle = i / 8 * Math.PI * 2 + Math.random() * 0.2;

            const fracture = meshBox(
                hazard,
                0.035,
                0.018,
                0.34 + Math.random() * 0.22,
                fractureMaterial,
                Math.cos(angle) * 1.02,
                0.035,
                Math.sin(angle) * 0.76
            );

            fracture.rotation.y = -angle;
        }
    } else {
        // Branching irregular road cracks.
        const crackMaterial = new THREE.MeshStandardMaterial({
            color: 0x111516,
            roughness: 1
        });

        let xLocal = (Math.random() - 0.5) * 0.7;
        let zLocal = -0.85;

        for (let i = 0; i < 7; i++) {
            const length = 0.35 + Math.random() * 0.42;
            const angle = (Math.random() - 0.5) * 1.15;

            const segment = meshBox(
                hazard,
                0.045,
                0.018,
                length,
                crackMaterial,
                xLocal,
                0.03,
                zLocal
            );

            segment.rotation.y = angle;
            xLocal += Math.sin(angle) * length * 0.55;
            zLocal += length * 0.55;
        }

        for (let i = 0; i < 3; i++) {
            const branch = meshBox(
                hazard,
                0.035,
                0.018,
                0.5,
                crackMaterial,
                xLocal + (Math.random() - 0.5) * 0.4,
                0.032,
                zLocal - 0.2
            );

            branch.rotation.y = (Math.random() - 0.5) * 1.8;
        }
    }

    hazardRecords.push({
        group: hazard,
        type,
        counted: false,
        initialX: x,
        initialZ: z
    });

    return hazard;
}

// OTHER TRAFFIC CARS

function addTrafficCar(x, z, color = 0xffffff) {
    const trafficCar = new THREE.Group();

    const bodyMaterial = new THREE.MeshStandardMaterial({
        color,
        metalness: 0.55,
        roughness: 0.3
    });

    const glassMaterial = new THREE.MeshStandardMaterial({
        color: 0x172b3b,
        metalness: 0.35,
        roughness: 0.18
    });

    const tyreMaterial = new THREE.MeshStandardMaterial({
        color: 0x101114,
        roughness: 0.85
    });

    const rimMaterial = new THREE.MeshStandardMaterial({
        color: 0xbfc8d0,
        metalness: 0.85,
        roughness: 0.22
    });

    const lightMaterial = new THREE.MeshStandardMaterial({
        color: 0xfff1c2,
        emissive: 0xffd477,
        emissiveIntensity: 1.2
    });

    const rearLightMaterial = new THREE.MeshStandardMaterial({
        color: 0xff1717,
        emissive: 0xff0000,
        emissiveIntensity: 0.8
    });

    function part(w, h, d, material, px, py, pz) {
        const mesh = new THREE.Mesh(
            new THREE.BoxGeometry(w, h, d),
            material
        );

        mesh.position.set(px, py, pz);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        trafficCar.add(mesh);

        return mesh;
    }

    // Lower body.
    part(1.75, 0.48, 3.65, bodyMaterial, 0, 0.65, 0);

    // Front bonnet.
    part(1.68, 0.25, 0.95, bodyMaterial, 0, 0.91, -1.25);

    // Rear boot.
    part(1.68, 0.27, 0.72, bodyMaterial, 0, 0.91, 1.42);

    // Cabin.
    const cabin = new THREE.Mesh(
        new THREE.BoxGeometry(1.42, 0.72, 1.85),
        glassMaterial
    );

    cabin.position.set(0, 1.22, 0.05);
    cabin.castShadow = true;
    trafficCar.add(cabin);

    // Roof.
    part(1.35, 0.12, 1.55, bodyMaterial, 0, 1.62, 0.05);

    // Front and rear glass.
    part(1.25, 0.48, 0.06, glassMaterial, 0, 1.23, -0.89);
    part(1.25, 0.45, 0.06, glassMaterial, 0, 1.23, 0.99);

    for (const side of [-1, 1]) {
        part(0.055, 0.55, 1.45, bodyMaterial, side * 0.73, 1.25, 0.05);

        // Mirrors.
        part(0.22, 0.12, 0.2, bodyMaterial, side * 0.91, 1.05, -0.72);
    }

    // Four wheels and alloy rims.
    for (const side of [-1, 1]) {
        for (const wheelZ of [-1.15, 1.15]) {
            const wheel = new THREE.Mesh(
                new THREE.CylinderGeometry(0.37, 0.37, 0.18, 24),
                tyreMaterial
            );

            wheel.rotation.z = Math.PI / 2;
            wheel.position.set(side * 0.88, 0.4, wheelZ);
            wheel.castShadow = true;
            trafficCar.add(wheel);

            const rim = new THREE.Mesh(
                new THREE.CylinderGeometry(0.21, 0.21, 0.195, 20),
                rimMaterial
            );

            rim.rotation.z = Math.PI / 2;
            rim.position.set(side * 0.99, 0.4, wheelZ);
            trafficCar.add(rim);
        }
    }

    // Headlights and rear lights.
    for (const side of [-1, 1]) {
        part(0.38, 0.14, 0.06, lightMaterial, side * 0.57, 0.78, -1.85);
        part(0.38, 0.15, 0.06, rearLightMaterial, side * 0.57, 0.78, 1.85);
    }

    // Bumpers.
    part(1.72, 0.18, 0.12, tyreMaterial, 0, 0.47, -1.88);
    part(1.72, 0.18, 0.12, tyreMaterial, 0, 0.47, 1.88);

    trafficCar.position.set(x, 0, z);

    trafficGroup.add(trafficCar);

    trafficCar.userData.startX = x;
    trafficCar.userData.startZ = z;
    trafficCar.userData.counted = false;

    traffic.push(trafficCar);

    return trafficCar;
}

// BUILD ENVIRONMENTS

function buildEnvironment(kind) {
    clearGroup(environmentGroup);
    clearGroup(roadGroup);
    clearGroup(hazardGroup);
    clearGroup(trafficGroup);

    traffic.length = 0;
    hazardRecords.length = 0;
    roadTiles.length = 0;

    if (environmentRepeat) {
        world.remove(environmentRepeat);
        environmentRepeat = null;
    }

    environmentGroup.position.z = 0;

    createRoadSurface();

    const groundMat = new THREE.MeshStandardMaterial({
        color: kind === "mountain" || kind === "hill"
            ? 0x526d43
            : 0x58794b,
        roughness: 1
    });

    const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(260, 280),
        groundMat
    );

    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, -0.25, -80);
    environmentGroup.add(ground);

    if (kind === "city") {
        const colors = [
            0xb5b49b,
            0x8c9eaa,
            0xc7b69d,
            0x9ba994,
            0xb2a0a1
        ];

        for (let z = 48; z > -190; z -= 19) {
            addBuilding(
                -13, z, 8, 12 + Math.random() * 13,
                12, colors[Math.floor(Math.random() * colors.length)]
            );

            addBuilding(
                13, z - 6, 8, 13 + Math.random() * 14,
                12, colors[Math.floor(Math.random() * colors.length)]
            );

            addStreetLight(-6.7, z);
            addStreetLight(6.7, z - 9);
        }

        for (let z = 42; z > -180; z -= 31) {
            addTree(-9.3, z, 1.1);
            addTree(9.3, z - 12, 1.1);
        }
    } else if (kind === "village") {
        for (let z = 48; z > -190; z -= 22) {
            for (const side of [-1, 1]) {
                const x = side * (12 + Math.random() * 2);

                const houseMat = new THREE.MeshStandardMaterial({
                    color: [
                        0xd6b98c,
                        0xc98f72,
                        0xb9c5a2,
                        0xd8d0b7
                    ][Math.floor(Math.random() * 4)]
                });

                meshBox(
                    environmentGroup,
                    8, 4.5, 9,
                    houseMat,
                    x, 2.25, z
                );

                const roof = new THREE.Mesh(
                    new THREE.ConeGeometry(5.8, 2.7, 4),
                    new THREE.MeshStandardMaterial({ color: 0x914d36 })
                );

                roof.position.set(x, 5.8, z);
                roof.rotation.y = Math.PI / 4;
                environmentGroup.add(roof);

                addTree(side * 9, z - 8, 0.9);
            }
        }
    } else {
        // Mountain and hill station scenery.
        for (let z = 55; z > -200; z -= 15) {
            for (const side of [-1, 1]) {
                const h = 15 + Math.random() * 27;

                const mountain = new THREE.Mesh(
                    new THREE.ConeGeometry(11 + Math.random() * 5, h, 5),
                    new THREE.MeshStandardMaterial({
                        color: kind === "hill" ? 0x577c59 : 0x59666a,
                        flatShading: true
                    })
                );

                mountain.position.set(
                    side * (18 + Math.random() * 7),
                    h / 2 - 1,
                    z
                );

                mountain.rotation.y = Math.random();
                environmentGroup.add(mountain);

                if (kind === "hill") {
                    addTree(
                        side * (10 + Math.random() * 2),
                        z - 5,
                        0.7 + Math.random() * 0.4
                    );

                    if (Math.random() > 0.55) {
                        const cabinMat = new THREE.MeshStandardMaterial({
                            color: 0xc68b55
                        });

                        meshBox(
                            environmentGroup,
                            5, 3.5, 5,
                            cabinMat,
                            side * 14, 1.75, z + 4
                        );

                        const roof = new THREE.Mesh(
                            new THREE.ConeGeometry(4, 2, 4),
                            new THREE.MeshStandardMaterial({ color: 0x673f35 })
                        );

                        roof.position.set(side * 14, 4.5, z + 4);
                        roof.rotation.y = Math.PI / 4;
                        environmentGroup.add(roof);
                    }
                }
            }
        }

        // Road edge reflectors.
        for (let z = 40; z > -190; z -= 12) {
            for (const x of [-6.3, 6.3]) {
                meshBox(
                    environmentGroup,
                    0.12, 0.65, 0.12,
                    mats.white,
                    x, 0.35, z
                );

                meshBox(
                    environmentGroup,
                    0.18, 0.16, 0.14,
                    mats.yellow,
                    x, 0.62, z
                );
            }
        }
    }

    // Initial road hazards.
    addRoadDamage("pothole", -2.1, -12);
    addRoadDamage("crack", 2.5, -26);
    addRoadDamage("pothole", 1.9, -48);
    addRoadDamage("crack", -2.7, -66);
    addRoadDamage("crack", 0.9, -89);
    addRoadDamage("pothole", -1.4, -112);
    addRoadDamage("crack", 2.8, -136);
    addRoadDamage("pothole", 2.0, -160);

    // Traffic cars. Each is registered only once.
    addTrafficCar(-3.8, -35, 0xe7e8e2);
    addTrafficCar(3.7, -57, 0x176eb4);
    addTrafficCar(-3.8, -82, 0xc9d1d0);

    // Repeat roadside scenery.
    environmentRepeat = environmentGroup.clone(true);
    environmentRepeat.position.z = -260;
    world.add(environmentRepeat);
}

// ================================================
// XSAFENET - MAIN VEHICLE GROUP
// Actual vehicle: luxury-suv.glb
// ================================================

const car = new THREE.Group();
scene.add(car);

// Keep this empty group because existing camera
// controls refer to the cockpit variable.
const cockpit = new THREE.Group();
car.add(cockpit);
cockpit.visible = false;

// Initial vehicle position on the road.
car.position.set(0, 0, 8);

console.log("XSafeNet vehicle group initialized.");


/* ==========================================
   X-SAFENET - LUXURY SUV INSPECTION SYSTEM
   Exterior + Interior Cutaway
========================================== */

const suvLoader = new GLTFLoader();

let suvModel = null;
let driverCameraLocalPosition = null;
let driverCameraLocalTarget = null;

const SUV_ROTATION_Y = Math.PI;


// ========================================
// MATERIAL NAME NORMALIZATION
// ========================================

function normalizeSUVName(name) {
    return (name || "")
        .trim()
        .toLowerCase()
        .replace(/[\s.-]+/g, "_");
}

// ========================================
// SUV INTERIOR INSPECTION
// Based on the working test-car.html
// ========================================

const inspectionInteriorNames = new Set([
    "skin",
    "carpet",
    "headliner",
    "seat_cream",
    "seat_insert_cream",
    "wood",
    "screens",
    "screen_edge",
    "speaker",
    "belt",
    "belt_red",
    "pedal"
]);

function isSUVInteriorMaterial(material) {
    const name = (material.name || "")
        .trim()
        .toLowerCase()
        .replace(/[\s.-]+/g, "_");

    return inspectionInteriorNames.has(name);
}


function isSUVSteeringPart(object) {

    let current = object;

    while (current && current !== suvModel) {

        if (/steering[_\s-]?wheel/i.test(current.name || "")) {
            return true;
        }

        current = current.parent;
    }

    return false;
}
function restoreSUVMaterials() {
    if (!suvModel) return;

    suvModel.traverse(object => {
        if (!object.isMesh) return;

        object.visible = true;

        const materials = Array.isArray(object.material)
            ? object.material
            : [object.material];

        materials.forEach(material => {
            if (!material) return;

            const original = material.userData;

            if (original.xsafenetOriginalColor) {
                material.color.copy(original.xsafenetOriginalColor);
            }

            if (original.xsafenetOriginalTransparent !== undefined) {
                material.transparent = original.xsafenetOriginalTransparent;
            }

            if (original.xsafenetOriginalOpacity !== undefined) {
                material.opacity = original.xsafenetOriginalOpacity;
            }

            if (original.xsafenetOriginalDepthWrite !== undefined) {
                material.depthWrite = original.xsafenetOriginalDepthWrite;
            }

            if (original.xsafenetOriginalMap !== undefined) {
                material.map = original.xsafenetOriginalMap;
            }

            if (original.xsafenetOriginalRoughness !== undefined) {
                material.roughness = original.xsafenetOriginalRoughness;
            }

            if (original.xsafenetOriginalMetalness !== undefined) {
                material.metalness = original.xsafenetOriginalMetalness;
            }

            if (original.xsafenetOriginalEmissive) {
                material.emissive.copy(original.xsafenetOriginalEmissive);
            }

            if (original.xsafenetOriginalSide !== undefined) {
                material.side = original.xsafenetOriginalSide;
            }

            material.needsUpdate = true;
        });
    });

    console.log("Complete original SUV exterior materials restored.");
}


function addFallbackSUVWheels() {
    if (!suvModel) return;

    if (suvModel.getObjectByName("XSAFENET_FALLBACK_WHEELS")) {
        return;
    }

    suvModel.updateMatrixWorld(true);

    const inverseMatrix = suvModel.matrixWorld.clone().invert();
    const bounds = new THREE.Box3();
    let foundMesh = false;

    suvModel.traverse(object => {
        if (!object.isMesh || !object.geometry) return;

        if (!object.geometry.boundingBox) {
            object.geometry.computeBoundingBox();
        }

        const meshBox = object.geometry.boundingBox.clone();

        meshBox.applyMatrix4(
            inverseMatrix.clone().multiply(object.matrixWorld)
        );

        if (!foundMesh) {
            bounds.copy(meshBox);
            foundMesh = true;
        } else {
            bounds.union(meshBox);
        }
    });

    if (!foundMesh || bounds.isEmpty()) {
        console.error("SUV bounds unavailable for wheel placement.");
        return;
    }

    const width = bounds.max.x - bounds.min.x;
    const length = bounds.max.z - bounds.min.z;
    const height = bounds.max.y - bounds.min.y;

    const centerX = (bounds.min.x + bounds.max.x) / 2;
    const centerZ = (bounds.min.z + bounds.max.z) / 2;

    const radius = Math.min(height * 0.17, length * 0.075);
    const thickness = width * 0.075;

    const xOffset = width * 0.43;
    const zOffset = length * 0.31;
    const yPosition = bounds.min.y + radius * 0.85;

    const wheels = new THREE.Group();
    wheels.name = "XSAFENET_FALLBACK_WHEELS";

    const tyreMaterial = new THREE.MeshStandardMaterial({
        color: 0x151515,
        roughness: 0.95
    });

    const rimMaterial = new THREE.MeshStandardMaterial({
        color: 0xbfc4ca,
        metalness: 0.85,
        roughness: 0.3
    });

    function makeWheel(x, z) {
        const wheel = new THREE.Group();

        wheel.position.set(
            centerX + x,
            yPosition,
            centerZ + z
        );

        const tyre = new THREE.Mesh(
            new THREE.CylinderGeometry(
                radius, radius, thickness, 40
            ),
            tyreMaterial
        );

        tyre.rotation.z = Math.PI / 2;
        tyre.castShadow = true;
        tyre.receiveShadow = true;
        tyre.userData.xsafenetFallbackWheel = true;

        wheel.add(tyre);

        const rim = new THREE.Mesh(
            new THREE.CylinderGeometry(
                radius * 0.58,
                radius * 0.58,
                thickness * 1.04,
                32
            ),
            rimMaterial
        );

        rim.rotation.z = Math.PI / 2;
        rim.position.x = Math.sign(x) * thickness * 0.03;
        rim.userData.xsafenetFallbackWheel = true;

        wheel.add(rim);
        wheels.add(wheel);
    }

    // Four wheels.
    makeWheel(-xOffset, zOffset);
    makeWheel(xOffset, zOffset);
    makeWheel(-xOffset, -zOffset);
    makeWheel(xOffset, -zOffset);

    suvModel.add(wheels);
    suvModel.updateMatrixWorld(true);

    console.log("Four fallback SUV wheels created.");
}


function updateSUVView(mode) {

    if (!suvModel) return;

    // Restore the complete SUV when switching to exterior view.
    if (mode === "outside" || mode === "all") {
        restoreSUVMaterials();
        return;
    }

    const isDriverMode = cameraMode === "driver";

    suvModel.traverse((object) => {

        if (!object.isMesh) return;

        object.visible = true;

        // Preserve the actual four wheels from the GLB model.
        const isWheel = /^wheel_/i.test(object.name);

        // Detect the real steering wheel meshes.
        const steeringPart = isSUVSteeringPart(object);

        const materials = Array.isArray(object.material)
            ? object.material
            : [object.material];

        materials.forEach((material) => {

            if (!material) return;

            const materialName = (material.name || "")
                .trim()
                .toLowerCase()
                .replace(/[\s.-]+/g, "_");

            const isGlass = [
                "glass",
                "glass_dark",
                "frit"
            ].includes(materialName);

            // Keep wheels and steering components visible.
            const showInterior =
                isWheel ||
                isSUVInteriorMaterial(material) ||
                steeringPart;

            if (isWheel || showInterior) {

                material.transparent = false;
                material.opacity = 1;
                material.depthWrite = true;

            } else if (isGlass) {

                // Keep windows visible but transparent.
                material.transparent = true;
                material.opacity = isDriverMode ? 0.08 : 0.12;
                material.depthWrite = false;

            } else {

                // Hide the exterior body, mirrors and other
                // non-interior parts during inspection.
                material.transparent = true;
                material.opacity = 0;
                material.depthWrite = false;

            }

            material.needsUpdate = true;

        });

    });

}

// ========================================
// RESET EXTERIOR INSPECTION CAMERA
// ========================================


function resetSUVInspectionCamera() {

    if (!suvModel) return;

    suvModel.updateWorldMatrix(true, true);

    const box = new THREE.Box3().setFromObject(suvModel);

    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());

    // The SUV is rotated by Math.PI for forward driving.
    // Therefore, reverse BOTH X and Z inspection offsets
    // from the standalone test-car.html camera.

    camera.position.set(
        center.x - size.x * 1.5,
        center.y + size.y * 0.7,
        center.z - size.z * 1.8
    );

    orbit.target.copy(center);

    orbit.enabled = true;
    orbit.enableDamping = true;
    orbit.dampingFactor = 0.06;
    orbit.enablePan = false;

    orbit.minDistance = 1;
    orbit.maxDistance = 30;

    orbit.maxPolarAngle = Math.PI * 0.49;

    camera.fov = 50;
    camera.updateProjectionMatrix()

    orbit.update();

    console.log("SUV inspection camera reset.");
}


// ========================================
// DRIVER COCKPIT CAMERA
// ========================================


function configureSUVDriverCamera() {

    if (!suvModel) return;

    suvModel.updateWorldMatrix(true, true);

    const box = new THREE.Box3().setFromObject(suvModel);

    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());

    let steeringWheel = null;

    suvModel.traverse(object => {

        if (
            !steeringWheel &&
            /steering[_\s-]?wheel/i.test(object.name || "")
        ) {
            steeringWheel = object;
        }
    });

    let cameraPosition;
    let cameraTarget;

    if (steeringWheel) {

        const wheelBox = new THREE.Box3()
            .setFromObject(steeringWheel);

        const wheelCenter = wheelBox.getCenter(
            new THREE.Vector3()
        );

        // Camera above the central front-seat area,
        // slightly behind the steering wheel.
        cameraPosition = new THREE.Vector3(
            center.x,
            wheelCenter.y + size.y * 0.30,
            wheelCenter.z + size.z * 0.18
        );

        // Driver eye-level view:
// Keep steering wheel and dashboard visible,
// while looking further ahead through the windshield.
cameraTarget = new THREE.Vector3(
    center.x,
    wheelCenter.y + size.y * 0.12,
    wheelCenter.z - size.z * 1.8
);

    } else {

        // Fallback if the GLB steering wheel has
        // a different name.
        cameraPosition = new THREE.Vector3(
            center.x,
            box.min.y + size.y * 0.80,
            center.z + size.z * 0.12
        );

        cameraTarget = new THREE.Vector3(
            center.x,
            box.min.y + size.y * 0.65,
            center.z - size.z * 0.85
        );
    }

    // Store positions relative to the SUV so the
    // camera follows the vehicle when it changes lanes.
    driverCameraLocalPosition =
        suvModel.worldToLocal(cameraPosition.clone());

    driverCameraLocalTarget =
        suvModel.worldToLocal(cameraTarget.clone());

    console.log("Central SUV driver cockpit camera configured.");
}


// ========================================
// LOAD THE ACTUAL LUXURY SUV MODEL
// ========================================

suvLoader.load(

    "./models/luxury-suv.glb",

    function (gltf) {

        suvModel = gltf.scene;
        suvModel.traverse(object => {
    if (object.isMesh) {
        console.log(
            "SUV MESH:",
            object.name,
            "MATERIAL:",
            Array.isArray(object.material)
                ? object.material.map(m => m.name)
                : object.material?.name
        );
    }
});

        // 1. Calculate original model dimensions.
        const originalBox = new THREE.Box3()
            .setFromObject(suvModel);

        const originalSize = originalBox.getSize(
            new THREE.Vector3()
        );

        const maxDimension = Math.max(
            originalSize.x,
            originalSize.y,
            originalSize.z
        );

        if (!maxDimension || !Number.isFinite(maxDimension)) {
            console.error("Invalid SUV model dimensions.");
            suvModel = null;
            return;
        }

        // 2. Match the standalone test-car.html model scale.
const targetDimension = 5;

suvModel.scale.setScalar(
    targetDimension / maxDimension
);

        // 3. Set vehicle orientation.
        suvModel.rotation.y = SUV_ROTATION_Y;

        suvModel.updateMatrixWorld(true);

        // 4. Center the SUV and place it on the road.
        const scaledBox = new THREE.Box3()
            .setFromObject(suvModel);

        const scaledCenter = scaledBox.getCenter(
            new THREE.Vector3()
        );

        suvModel.position.set(
            -scaledCenter.x,
            -scaledBox.min.y,
            -scaledCenter.z
        );

// 5. Clone materials to protect original GLB materials.
const materialNames = new Set();
const objectNames = [];

suvModel.traverse(object => {

    if (object.name) {
        objectNames.push(object.name);
    }

    if (!object.isMesh) return;

    object.castShadow = true;
    object.receiveShadow = true;

    const originalMaterials = Array.isArray(object.material)
        ? object.material
        : [object.material];

    const clonedMaterials = originalMaterials.map(material => {

        const copy = material.clone();

        // Save original GLB material properties.
        copy.userData.xsafenetOriginalOpacity = copy.opacity;
        copy.userData.xsafenetOriginalColor = copy.color.clone();
        copy.userData.xsafenetOriginalMap = copy.map;
        copy.userData.xsafenetOriginalTransparent = copy.transparent;
        copy.userData.xsafenetOriginalDepthWrite = copy.depthWrite;

        // Save original surface properties.
        copy.userData.xsafenetOriginalRoughness = copy.roughness;
        copy.userData.xsafenetOriginalMetalness = copy.metalness;
        copy.userData.xsafenetOriginalSide = copy.side;

        if (copy.emissive) {
            copy.userData.xsafenetOriginalEmissive =
                copy.emissive.clone();
        }

        materialNames.add(copy.name || "Unnamed");

        return copy;
    });

    object.material = Array.isArray(object.material)
        ? clonedMaterials
        : clonedMaterials[0];

});

        // 6. Attach the actual SUV to the moving vehicle group.
        car.add(suvModel);
        

        car.visible = true;
        suvModel.visible = true;

        // 7. Configure driver camera after attaching the SUV.
        configureSUVDriverCamera();

        // 8. Show complete exterior initially.
        updateSUVView("outside");

        // 9. Set initial exterior camera.
        resetSUVInspectionCamera();

        // 10. Print names for material verification.
        console.log("SUV LOADED SUCCESSFULLY.");
        suvModel.traverse(obj => {
    if (!obj.isMesh) return;

    const materials = Array.isArray(obj.material)
        ? obj.material
        : [obj.material];

    materials.forEach(m => {
        if (m.name === "Paint_Pearl") {
            console.log("SUV PAINT MATERIAL:", {
                mesh: obj.name,
                color: m.color ? "#" + m.color.getHexString() : "No color",
                map: !!m.map,
                roughness: m.roughness,
                metalness: m.metalness,
                opacity: m.opacity,
                transparent: m.transparent,
                visible: obj.visible
            });
        }
    });
});
console.log("SUV OBJECT NAMES:", objectNames);
console.log("SUV MATERIAL NAMES:", [...materialNames]);
console.log("SUV DIMENSIONS:",
    new THREE.Box3().setFromObject(suvModel).getSize(
        new THREE.Vector3()
    )
);

        console.log(
            "SUV DIMENSIONS:",
            new THREE.Box3().setFromObject(suvModel).getSize(
                new THREE.Vector3()
            )
        );

    },

    function (progress) {

        if (progress.total > 0) {
            console.log(
                "SUV loading:",
                Math.round(progress.loaded / progress.total * 100) + "%"
            );
        }
    },

    function (error) {

        console.error("SUV MODEL LOADING ERROR:", error);
    }
);


// SIMULATION STATE

let environment = "city";
let weather = "clear";
let running = false;
let speed = 42;
let cameraMode = "outside";

let distanceTravelled = 0;
let potholesDetected = 0;
let cracksDetected = 0;
let vehiclesEncountered = 0;

let simClock = 0;
let hasStarted = false;

const weatherRiskMap = {
    clear: 10,
    rain: 58,
    fog: 72,
    night: 38
};

const roadRiskByEnv = {
    city: 55,
    village: 62,
    mountain: 76,
    hill: 68
};

const envLabels = {
    city: ["CITY ROAD", "Urban traffic corridor"],
    village: ["VILLAGE ROAD", "Rural settlement route"],
    mountain: ["MOUNTAIN ROAD", "Steep terrain and winding road"],
    hill: ["HILL STATION", "Tourist route · sharp bends"]
};

const $ = id => document.getElementById(id);

function setText(id, value) {
    if ($(id)) $(id).textContent = value;
}

// RISK CALCULATION

function calculateRisk() {
    const roadRisk = Math.min(
        100,
        roadRiskByEnv[environment] +
        (weather === "rain" ? 8 : 0) +
        (environment === "mountain" && speed > 55 ? 8 : 0)
    );

    const weatherRisk = weatherRiskMap[weather];

    const vehicleRisk = Math.min(
        100,
        Math.max(0, (speed - 30) * 1.15 + (speed > 70 ? 20 : 0))
    );

    const total = Math.round(
        0.55 * roadRisk +
        0.20 * weatherRisk +
        0.25 * vehicleRisk
    );

    const level = total >= 70
        ? "HIGH"
        : total >= 40
            ? "MODERATE"
            : "LOW";

    setText("riskValue", total);
    setText("roadRiskValue", Math.round(roadRisk));
    setText("weatherRiskValue", weatherRisk);
    setText("vehicleRiskValue", Math.round(vehicleRisk));

    setText("riskLevel", level);

    if ($("riskLevel")) {
        $("riskLevel").className =
            "risk-badge " +
            (level === "HIGH" ? "high" : level === "LOW" ? "low" : "");
    }

    if ($("riskMeter")) {
        $("riskMeter").style.width = total + "%";

        $("riskMeter").style.background =
            total >= 70 ? "#ff5264" :
            total >= 40 ? "#ffca58" :
            "#28f28b";
    }

    setText(
        "riskAction",
        total >= 70
            ? "HIGH RISK: slow down and avoid the hazard zone"
            : total >= 40
                ? "Reduce speed and monitor road surface"
                : "Conditions appear relatively safe; remain attentive"
    );

    setText(
        "roadStatus",
        roadRisk >= 70 ? "POOR" :
        roadRisk >= 45 ? "MODERATE" :
        "GOOD"
    );

    if ($("roadStatus")) {
        $("roadStatus").className =
            "status-pill " +
            (roadRisk >= 70 ? "danger" : roadRisk >= 45 ? "warning" : "safe");
    }
}

// COUNTERS

function updateTravelCounters() {
    setText("potholeCount", String(potholesDetected).padStart(2, "0"));
    setText("crackCount", String(cracksDetected).padStart(2, "0"));
    setText("vehicleCount", String(vehiclesEncountered).padStart(2, "0"));

    if ($("distanceValue")) {
        setText("distanceValue", distanceTravelled.toFixed(2) + " km");
    }
}

function resetSimulationCounters() {
    distanceTravelled = 0;
    potholesDetected = 0;
    cracksDetected = 0;
    vehiclesEncountered = 0;

    updateTravelCounters();
}

// ========================================
// LIVE UPCOMING ROAD HAZARD DETECTION
// ========================================

function updateHazardDistance() {

    const frontPosition = car.position.z - 2.5;

    const upcomingHazards = hazardRecords
        .filter(item => !item.counted)
        .map(item => ({
            type: item.type,
            distance: frontPosition - item.group.position.z
        }))
        .filter(item => item.distance >= 0)
        .sort((a, b) => a.distance - b.distance);

    const nearest = upcomingHazards[0];

    if (!nearest) {
        setText("hazardDistance", "Scanning");
        setText("hazardTitle", "SCANNING ROAD AHEAD");
        setText(
            "hazardDescription",
            "No upcoming simulated pothole or crack detected."
        );
        return;
    }

    const distance = Math.max(0, Math.round(nearest.distance));

    setText("hazardDistance", distance + " m");

    if (nearest.type === "pothole") {
        setText("hazardTitle", "POTHOLE DETECTED AHEAD");
        setText(
            "hazardDescription",
            "Pothole detected in the upcoming vehicle path."
        );
    } else {
        setText("hazardTitle", "ROAD CRACK DETECTED AHEAD");
        setText(
            "hazardDescription",
            "Road crack detected in the upcoming vehicle path."
        );
    }
}

// DASHBOARD UPDATE

function updateHUD() {
    setText("speedValue", Math.round(speed) + " ");
    setText("speedSliderValue", Math.round(speed));

    if ($("speedSlider")) $("speedSlider").value = speed;

    setText("weatherValue", weather.toUpperCase());

    setText(
        "visibilityValue",
        weather === "fog" ? "Visibility 300 m" :
        weather === "rain" ? "Visibility 2 km" :
        weather === "night" ? "Night visibility" :
        "Visibility 10 km"
    );

    setText(
        "surfaceValue",
        environment === "mountain" ? "MOUNTAIN" :
        environment === "hill" ? "HILL ASPHALT" :
        environment === "village" ? "MIXED ROAD" :
        "ASPHALT"
    );

    setText(
        "surfaceSub",
        weather === "rain" ? "Wet · reduced grip" :
        weather === "fog" ? "Damp · low visibility" :
        envLabels[environment][1]
    );

    updateTravelCounters();
    // SHARE LIVE DIGITAL TWIN DATA WITH THE VOICE ALERT SYSTEM
const hazardsAhead = hazardRecords.filter(item =>
    !item.counted && item.group.position.z < car.position.z
);

const potholesAhead = hazardsAhead.filter(
    item => item.type === "pothole"
);

const cracksAhead = hazardsAhead.filter(
    item => item.type === "crack"
);

const nearestPothole = potholesAhead
    .map(item => car.position.z - item.group.position.z)
    .filter(distance => distance >= 0)
    .sort((a, b) => a - b)[0];

const nearestHazard = hazardsAhead
    .map(item => ({
        type: item.type,
        distance: car.position.z - item.group.position.z
    }))
    .filter(item => item.distance >= 0)
    .sort((a, b) => a.distance - b.distance)[0];

window.XSafeNetDrivingState = {
    running: running,
    speed: Math.round(speed),
    weather: weather,
    environment: environment,
    potholesAhead: potholesAhead.length,
    cracksAhead: cracksAhead.length,
    nearestPotholeDistance: nearestPothole ?? null,
    nearestHazardType: nearestHazard?.type ?? null,
    nearestHazardDistance: nearestHazard?.distance ?? null
};

    if ($("speedMeter")) {
        $("speedMeter").style.width = Math.min(100, speed) + "%";
    }

    setText("environmentName", envLabels[environment][0]);
    setText("environmentSub", envLabels[environment][1]);

    setText(
        "hazardTitle",
        environment === "mountain"
            ? "POTHOLE / ROAD EDGE HAZARD AHEAD"
            : "POTHOLE DETECTED AHEAD"
    );

    setText(
        "hazardDescription",
        weather === "rain"
            ? "Wet road surface · reduced visibility · simulated detection"
            : "Hazard in vehicle path · simulated detection"
    );

    const nextHazard = hazardRecords
        .filter(item => !item.counted)
        .sort((a, b) =>
            Math.abs(a.group.position.z - car.position.z) -
            Math.abs(b.group.position.z - car.position.z)
        )[0];

    setText(
        "hazardDistance",
        nextHazard
            ? Math.max(
                0,
                Math.round(Math.abs(car.position.z - nextHazard.group.position.z))
            ) + " m"
            : "Scanning"
    );

    calculateRisk();
}

// WEATHER

function setWeather(value) {
    weather = value;

    if ($("weatherSelect")) $("weatherSelect").value = value;

    if (value === "rain") {
        scene.fog = new THREE.Fog(0x71838a, 25, 105);
        scene.background.set(0x71838a);
        sun.intensity = 1.0;
    } else if (value === "fog") {
        scene.fog = new THREE.Fog(0xb8c4c5, 8, 55);
        scene.background.set(0xb8c4c5);
        sun.intensity = 1.25;
    } else if (value === "night") {
        scene.fog = new THREE.Fog(0x111c2b, 45, 150);
        scene.background.set(0x111c2b);
        sun.intensity = 0.25;
    } else {
        scene.fog = new THREE.Fog(0x9bb3bd, 65, 210);
        scene.background.set(0x9bb3bd);
        sun.intensity = 2.3;
    }

    updateHUD();
}

// ENVIRONMENT SELECTION

function setEnvironment(value) {
    environment = value;

    buildEnvironment(value);

    resetSimulationCounters();
    simClock = 0;
    hasStarted = false;
    running = false;

    document.querySelectorAll(".env-btn").forEach(button => {
        button.classList.toggle("active", button.dataset.env === value);
    });

    updateHUD();
}

// STARTING ENVIRONMENT
buildEnvironment("city");

// UI EVENT LISTENERS

document.querySelectorAll(".env-btn").forEach(button => {
    button.addEventListener("click", () => {
        setEnvironment(button.dataset.env);
    });
});

if ($("weatherSelect")) {
    $("weatherSelect").addEventListener("change", event => {
        setWeather(event.target.value);
    });
}

if ($("speedSlider")) {
    $("speedSlider").addEventListener("input", event => {
        speed = Number(event.target.value);
        updateHUD();
    });
}

if ($("startBtn")) {
    $("startBtn").addEventListener("click", () => {
        if (!hasStarted) {
            resetSimulationCounters();
            hasStarted = true;
        }

        running = true;
    });
}

if ($("pauseBtn")) {
    $("pauseBtn").addEventListener("click", () => {
        running = false;
    });
}

function resetSimulation() {
    running = false;
    hasStarted = false;
    simClock = 0;
    speed = 42;

    car.position.set(0, 0, 8);
    car.rotation.set(0, 0, 0);

    roadTiles.forEach((tile, index) => {
        tile.position.z = index === 0 ? 0 : -260;
    });

    environmentGroup.position.z = 0;

    if (environmentRepeat) {
        environmentRepeat.position.z = -260;
    }

    hazardRecords.forEach(item => {
        item.group.position.set(
            item.initialX,
            0,
            item.initialZ
        );

        item.counted = false;
    });

    traffic.forEach(vehicle => {
        vehicle.position.set(
            vehicle.userData.startX,
            0,
            vehicle.userData.startZ
        );

        vehicle.userData.counted = false;
    });

    resetSimulationCounters();
    updateHUD();
}

if ($("resetBtn")) {
    $("resetBtn").addEventListener("click", resetSimulation);
}

if ($("scanBtn")) {
    $("scanBtn").addEventListener("click", () => {
        $("hazardTitle").textContent = "ROAD RESCAN COMPLETE";
        $("hazardDescription").textContent =
            "Road surface scan refreshed · simulated hazards";

        updateHUD();
    });
}

// ========================================
// XSAFENET - SUV CAMERA SELECTION
// ========================================

document.querySelectorAll(".camera-btn").forEach(button => {

    button.addEventListener("click", () => {

        if (!suvModel) {
            console.warn("Please wait for the SUV to load.");
            return;
        }

        cameraMode = button.dataset.camera;

        if (cameraMode === "outside") {

            updateSUVView("outside");

            orbit.enabled = true;

            camera.fov = 58;
            camera.updateProjectionMatrix();

            resetSUVInspectionCamera();
        }

        else if (cameraMode === "inside") {

            updateSUVView("inside");

            orbit.enabled = true;

            resetSUVInspectionCamera();

            camera.fov = 50;
            camera.updateProjectionMatrix();
        }

        else if (cameraMode === "driver") {

            updateSUVView("inside");

            orbit.enabled = false;

            camera.fov = 75;
            camera.updateProjectionMatrix();
        }

        document.querySelectorAll(".camera-btn").forEach(item => {

            item.classList.toggle(
                "active",
                item === button
            );
        });

    });

});


// RESIZE

function resize() {
    const w = container.clientWidth;
    const h = container.clientHeight;

    if (w === 0 || h === 0) return;

    camera.aspect = w / h;
    camera.updateProjectionMatrix();

    renderer.setSize(w, h);
}

new ResizeObserver(resize).observe(container);
resize();

// KEYBOARD STEERING

const keys = {};

window.addEventListener("keydown", event => {
    keys[event.key.toLowerCase()] = true;
});

window.addEventListener("keyup", event => {
    keys[event.key.toLowerCase()] = false;
});

// ================================================
// CONTINUOUS DRIVING ANIMATION
// ================================================

const clock = new THREE.Clock();

function animate() {
    requestAnimationFrame(animate);

    const dt = Math.min(clock.getDelta(), 0.05);

    if (running) {
        simClock += dt;

        const travelMeters = (speed / 3.6) * dt;

        if (speed > 0) {
            // Distance travelled in kilometres.
            distanceTravelled += (speed * dt) / 3600;

            // Move road tiles continuously.
            roadTiles.forEach(tile => {
                tile.position.z += travelMeters;

                if (tile.position.z > 260) {
                    tile.position.z -= 520;
                }
            });

            // Move roadside scenery.
            environmentGroup.position.z += travelMeters;
            environmentRepeat.position.z += travelMeters;

            if (environmentGroup.position.z > 260) {
                environmentGroup.position.z -= 520;
            }

            if (environmentRepeat.position.z > 260) {
                environmentRepeat.position.z -= 520;
            }

            // Move potholes and cracks towards the car.
            hazardRecords.forEach(item => {
                item.group.position.z += travelMeters;

                // Count once when the hazard reaches the vehicle.
                if (
                    !item.counted &&
                    item.group.position.z >= car.position.z - 2.5
                ) {
                    item.counted = true;

                    if (item.type === "pothole") {
                        potholesDetected++;
                    } else {
                        cracksDetected++;
                    }
                }

                // Recycle the hazard ahead for endless driving.
                if (item.group.position.z > car.position.z + 20) {
                    item.group.position.z -= 220;
                    item.group.position.x =
                        (Math.random() - 0.5) * 5.2;

                    item.counted = false;
                }
            });

            // Move traffic and count each encounter once.
            traffic.forEach(vehicle => {
                vehicle.position.z += travelMeters * 0.92;

                if (
                    !vehicle.userData.counted &&
                    vehicle.position.z >= car.position.z + 2.5
                ) {
                    vehicle.userData.counted = true;
                    vehiclesEncountered++;
                }

                // Recycle traffic vehicles ahead.
                if (vehicle.position.z > car.position.z + 24) {
                    vehicle.position.z -= 230;

                    vehicle.position.x =
                        (Math.random() < 0.5 ? -1 : 1) *
                        (2.8 + Math.random() * 1.1);

                    vehicle.userData.counted = false;
                }
            });
        }

        // Steering changes the lane, not the forward position.
        if (keys["a"] || keys["arrowleft"]) {
            car.position.x -= 5 * dt;
        }

        if (keys["d"] || keys["arrowright"]) {
            car.position.x += 5 * dt;
        }

        car.position.x = THREE.MathUtils.clamp(
            car.position.x,
            -4.5,
            4.5
        );

        updateTravelCounters();
        updateHazardDistance();
    }

    // ----------------------------------------
    // CAMERA FOLLOW
    // ----------------------------------------

    // 1. EXTERIOR CAMERA
    if (cameraMode === "outside") {

        const desired = new THREE.Vector3(
            car.position.x,
            5.2,
            car.position.z + 10.5
        );

        camera.position.lerp(desired, 0.055);

        orbit.target.lerp(
            new THREE.Vector3(
                car.position.x,
                1.0,
                car.position.z - 5
            ),
            0.07
        );

    }

    
// 2. INTERIOR INSPECTION CAMERA
else if (cameraMode === "inside" && suvModel) {

    // Keep the inspection camera centred on the SUV
    // while preserving the user's orbit and zoom.

    suvModel.updateWorldMatrix(true, false);

    const inspectionBox =
        new THREE.Box3().setFromObject(suvModel);

    const inspectionCenter =
        inspectionBox.getCenter(new THREE.Vector3());

    const movement = inspectionCenter.clone()
        .sub(orbit.target);

    camera.position.add(movement);

    orbit.target.copy(inspectionCenter);
}


    
// 3. DRIVER COCKPIT CAMERA

else if (
    cameraMode === "driver" &&
    suvModel &&
    driverCameraLocalPosition &&
    driverCameraLocalTarget
) {

    suvModel.updateWorldMatrix(true, false);

    const driverWorldPosition = suvModel.localToWorld(
        driverCameraLocalPosition.clone()
    );

    const driverWorldTarget = suvModel.localToWorld(
        driverCameraLocalTarget.clone()
    );

    camera.position.copy(driverWorldPosition);

    camera.lookAt(driverWorldTarget);

    orbit.target.copy(driverWorldTarget);
}


    // Update controls and render scene.
    if (cameraMode !== "driver") {
        orbit.update();
    }

    renderer.render(scene, camera);

} // END OF animate() FUNCTION

// INITIALIZE

setWeather("clear");
resetSimulationCounters();
updateHUD();
updateHazardDistance();

animate();

// DIGITAL TWIN CLOCK

setInterval(() => {
    setText(
        "clock",
        new Date().toLocaleTimeString("en-IN", {
            hour12: false
        })
    );
}, 1000);

/* ==========================================
   XSAFENET - CORRECT PAGE NAVIGATION
========================================== */

const navDrive = document.getElementById("navDrive");
const navDashboard = document.getElementById("navDashboard");
const navSystem = document.getElementById("navSystem");

const riskMonitorView = document.getElementById("riskMonitorView");
const systemView = document.getElementById("systemView");
const mainStage = document.querySelector(".stage");

function showDashboardView(view) {

    // Remove previous page states
    mainStage.classList.remove("risk-mode", "system-mode");

    // Remove active navigation styling
    document.querySelectorAll(".nav-item").forEach(button => {
        button.classList.remove("active");
    });

    // DRIVE PAGE
    if (view === "drive") {

        if (riskMonitorView) {
            riskMonitorView.hidden = true;
        }

        if (systemView) {
            systemView.hidden = true;
        }

        navDrive.classList.add("active");

        window.dispatchEvent(new Event("resize"));
    }

    // RISK MONITOR PAGE
    else if (view === "risk") {

        if (!riskMonitorView) {
            console.error(
                "Risk Monitor section missing. Check index.html for id='riskMonitorView'."
            );
            return;
        }

        riskMonitorView.hidden = false;
        mainStage.classList.add("risk-mode");

        navDashboard.classList.add("active");

        // Refresh the monitor with current simulation values
        updateHUD();

        window.dispatchEvent(new Event("resize"));
    }

    // SYSTEM PAGE
    else if (view === "system") {

        if (riskMonitorView) {
            riskMonitorView.hidden = true;
        }

        if (systemView) {
            systemView.hidden = false;
            mainStage.classList.add("system-mode");
        } else {
            console.warn(
                "System page has not been added to index.html yet."
            );
        }

        navSystem.classList.add("active");

        window.dispatchEvent(new Event("resize"));
    }
}

// Connect navigation buttons safely
if (navDrive) {
    navDrive.addEventListener("click", () => {
        showDashboardView("drive");
    });
}

if (navDashboard) {
    navDashboard.addEventListener("click", () => {
        showDashboardView("risk");
    });
}

if (navSystem) {
    navSystem.addEventListener("click", () => {
        showDashboardView("system");
    });
}

// Open DRIVE page when the website starts
showDashboardView("drive");

console.log("XSafeNet navigation connected successfully.");


/* ==========================================
   XSAFENET - RISK MONITOR INTEGRATION
   Isolated from Three.js Digital Twin
========================================== */

(() => {

    const monitor = {
        active: false,
        history: [],
        lastScore: null
    };

    const element = (id) => document.getElementById(id);

    function readValue(id) {
        const el = element(id);
        if (!el) return 0;

        const value = parseFloat(el.textContent);
        return Number.isFinite(value) ? value : 0;
    }

    function writeValue(id, value) {
        const el = element(id);
        if (el) el.textContent = value;
    }

    function updateBar(id, value) {
        const el = element(id);

        if (el) {
            el.style.width =
                Math.max(0, Math.min(100, value)) + "%";
        }
    }

    function riskLevel(score) {
        if (score >= 75) return "CRITICAL";
        if (score >= 50) return "HIGH";
        if (score >= 25) return "MODERATE";
        return "LOW";
    }

    function updateRecommendation(score) {

        let title;
        let message;

        if (score >= 75) {
            title = "Critical Risk Detected";
            message = "Reduce speed immediately. Exercise extreme caution around road hazards.";
        }
        else if (score >= 50) {
            title = "High Risk Conditions";
            message = "Reduce speed and maintain a safe distance from other vehicles.";
        }
        else if (score >= 25) {
            title = "Moderate Risk Conditions";
            message = "Drive carefully and monitor changing road conditions.";
        }
        else {
            title = "Low Risk Conditions";
            message = "Current monitored conditions indicate relatively low risk. Continue safe driving.";
        }

        writeValue("monitorRecommendationTitle", title);
        writeValue("monitorRecommendation", message);
        writeValue("monitorRiskMessage", message);
    }

    function updateHistory(score) {

        if (
            monitor.lastScore !== null &&
            Math.abs(score - monitor.lastScore) < 1
        ) {
            return;
        }

        monitor.lastScore = score;
        monitor.history.push(score);

        if (monitor.history.length > 25) {
            monitor.history.shift();
        }

        const chart = element("riskChart");
        if (!chart) return;

        chart.innerHTML = "";

        monitor.history.forEach((value) => {

            const bar = document.createElement("div");

            bar.style.cssText = `
                flex: 1;
                min-width: 5px;
                height: ${Math.max(3, value)}%;
                background: ${
                    value >= 75 ? "#ff4545" :
                    value >= 50 ? "#ff963d" :
                    value >= 25 ? "#e9c84a" :
                    "#31e6a0"
                };
                border-radius: 4px 4px 0 0;
                transition: height 0.3s ease;
            `;

            bar.title = `Risk Score: ${value}`;
            chart.appendChild(bar);
        });

        chart.style.display = "flex";
        chart.style.alignItems = "flex-end";
        chart.style.gap = "5px";
        chart.style.height = "150px";
    }

    function refreshMonitor() {

        // Read existing Digital Twin values
        const score = Math.max(
            0, Math.min(100, readValue("riskValue"))
        );

        const road = readValue("roadRiskValue");
        const weather = readValue("weatherRiskValue");
        const vehicle = readValue("vehicleRiskValue");

        // Overall score
        writeValue("monitorRiskScore", Math.round(score));
        writeValue("monitorRiskLevel", riskLevel(score));
        updateBar("monitorRiskBar", score);

        // Risk factors
        writeValue("monitorRoadRisk", Math.round(road));
        writeValue("monitorWeatherRisk", Math.round(weather));
        writeValue("monitorVehicleRisk", Math.round(vehicle));

        updateBar("monitorRoadBar", road);
        updateBar("monitorWeatherBar", weather);
        updateBar("monitorVehicleBar", vehicle);

        // Journey statistics
        writeValue(
            "monitorDistance",
            element("distanceValue")?.textContent || "0.00 km"
        );

        writeValue("monitorPotholes", readValue("potholeCount"));
        writeValue("monitorCracks", readValue("crackCount"));
        writeValue("monitorVehicles", readValue("vehicleCount"));

        // Safety recommendation
        updateRecommendation(score);

        // Risk history
        updateHistory(score);

        writeValue("monitorStatus", "LIVE RISK MONITORING");
        writeValue("historyStatus", "LIVE MONITORING");
    }

    // START: Attach to existing simulation button
    element("startBtn")?.addEventListener("click", () => {

        monitor.active = true;

        writeValue("monitorStatus", "LIVE RISK MONITORING");
        writeValue("historyStatus", "LIVE MONITORING");

        refreshMonitor();
    });

    // PAUSE: Stop monitoring updates
    element("pauseBtn")?.addEventListener("click", () => {

        monitor.active = false;

        writeValue("monitorStatus", "JOURNEY PAUSED");
        writeValue("historyStatus", "MONITORING PAUSED");
    });

    // END TRIP
    element("endTripBtn")?.addEventListener("click", () => {

        refreshMonitor();
        monitor.active = false;

        const score = readValue("riskValue");

        writeValue("monitorStatus", "JOURNEY COMPLETED");
        writeValue("historyStatus", "FINAL JOURNEY REPORT");

        writeValue("tripReportTitle", "Journey Completed");

        writeValue(
            "tripReportMessage",
            `Final Risk Score: ${Math.round(score)}/100 | Risk Level: ${riskLevel(score)}`
        );
    });

    // RESET
    element("resetBtn")?.addEventListener("click", () => {

        monitor.active = false;
        monitor.history = [];
        monitor.lastScore = null;

        const chart = element("riskChart");

        if (chart) {
            chart.innerHTML = `
                <div class="chart-empty">
                    Risk history will appear when driving begins.
                </div>
            `;
        }

        writeValue("monitorRiskScore", "0");
        writeValue("monitorRiskLevel", "NO DATA");

        writeValue("monitorRiskMessage",
            "Start driving to begin predictive risk assessment.");

        writeValue("monitorRecommendationTitle",
            "Waiting for road analysis");

        writeValue("monitorRecommendation",
            "Start the driving simulation to receive safety recommendations.");

        writeValue("monitorStatus", "WAITING FOR JOURNEY");
        writeValue("historyStatus", "WAITING FOR DATA");

        writeValue("tripReportTitle", "Journey in progress");
        writeValue("tripReportMessage",
            "Complete your journey to generate the final risk report.");
    });

    // Update only while driving
    window.setInterval(refreshMonitor, 500);

    console.log("XSafeNet Risk Monitor connected successfully.");

})();
