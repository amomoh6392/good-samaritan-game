
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
// =====================================
// GAME SETUP
// =====================================

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9bc9df);
scene.fog = new THREE.Fog(0x9bc9df, 25, 100);

const camera = new THREE.PerspectiveCamera(
    65,
    window.innerWidth / window.innerHeight,
    0.1,
    150
);

camera.position.set(0, 5, 9);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.outputColorSpace = THREE.SRGBColorSpace;

document.getElementById('game').prepend(renderer.domElement);

// =====================================
// LIGHTING
// =====================================

scene.add(new THREE.HemisphereLight(0xffffff, 0x65734a, 2));

const sunlight = new THREE.DirectionalLight(0xffe2b5, 2.5);
sunlight.position.set(-8, 15, 8);
sunlight.castShadow = true;
scene.add(sunlight);

// =====================================
// MATERIALS
// =====================================

const materials = {
    ground: new THREE.MeshStandardMaterial({ color: 0x9b8059 }),
    road: new THREE.MeshStandardMaterial({ color: 0x806342 }),
    lane: new THREE.MeshStandardMaterial({ color: 0xe8d4a7 }),
    tree: new THREE.MeshStandardMaterial({ color: 0x356b38 }),
    trunk: new THREE.MeshStandardMaterial({ color: 0x70452a }),
    player: new THREE.MeshStandardMaterial({ color: 0x245c3a }),
    skin: new THREE.MeshStandardMaterial({ color: 0x9b6849 }),
    obstacle: new THREE.MeshStandardMaterial({ color: 0x70462f }),
    token: new THREE.MeshStandardMaterial({
        color: 0xffc928,
        emissive: 0x9c6200,
        emissiveIntensity: 0.5
    })
};

// =====================================
// ROAD
// =====================================

const road = new THREE.Mesh(
    new THREE.BoxGeometry(10, 0.2, 150),
    materials.road
);

road.position.set(0, -0.15, -45);
road.receiveShadow = true;
scene.add(road);

const ground = new THREE.Mesh(
    new THREE.BoxGeometry(100, 0.2, 150),
    materials.ground
);

ground.position.set(0, -0.3, -45);
ground.receiveShadow = true;
scene.add(ground);

// Lane markings
for (const x of [-1.7, 1.7]) {
    const line = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.02, 150),
        materials.lane
    );

    line.position.set(x, -0.035, -45);
    scene.add(line);
}

// =====================================
// ENVIRONMENT
// =====================================

const scenery = [];

function createTree(x, z) {
    const tree = new THREE.Group();

    const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.2, 0.35, 2.5, 8),
        materials.trunk
    );

    trunk.position.y = 1.25;
    trunk.castShadow = true;
    tree.add(trunk);

    const leaves = new THREE.Mesh(
        new THREE.SphereGeometry(1.5, 12, 10),
        materials.tree
    );

    leaves.position.y = 3.1;
    leaves.castShadow = true;
    tree.add(leaves);

    tree.position.set(x, 0, z);
    scene.add(tree);
    scenery.push(tree);
}

for (let i = 0; i < 35; i++) {
    createTree(-8 - Math.random() * 5, -i * 5);
    createTree(8 + Math.random() * 5, -i * 5);
}

// =====================================
// PLAYER - ANIMATED 3D CHARACTER
// =====================================

const player = new THREE.Group();
scene.add(player);

const characterHolder = new THREE.Group();
player.add(characterHolder);

// Animation mixer accessible to the game loop
let mixer = null;
let characterModel = null;
let runAction = null;

const gltfLoader = new GLTFLoader();
gltfLoader.load(
    '/models/player/Running_Character.glb',

    function (gltf) {
        const model = gltf.scene;
        characterModel = model;
        model.traverse(function (child) {
            if (child.isSkinnedMesh) {
                console.log('Skinned mesh:', child.name);
                console.log('Skeleton bones:', child.skeleton.bones.length);
                console.log(
                    'Actual bone names:',
                    child.skeleton.bones.map(bone => bone.name).slice(0, 15)
                );
                            }
        });
        console.log('Animation count:', gltf.animations.length);
        console.log('Animation details:', gltf.animations.map(a => ({
            name: a.name,
            duration: a.duration,
            tracks: a.tracks.length
        })));
        // Set up running animation
        mixer = new THREE.AnimationMixer(model);

        if (gltf.animations.length > 0) {
            console.log('Available animations:', gltf.animations.map(a => a.name));

            runAction = mixer.clipAction(gltf.animations[0]);
            runAction.reset();
            runAction.setLoop(THREE.LoopRepeat);
            runAction.play();

            console.log('Animation is running:', runAction.isRunning());
            const legTrack = gltf.animations[0].tracks.find(
                track => track.name === 'mixamorig9LeftUpLeg.quaternion'
            );

            if (legTrack) {
                console.log('Left leg animation values:', Array.from(legTrack.values).slice(0, 12));
                console.log('Left leg keyframes:', legTrack.times.length);

                console.log(
                    'Left leg movement range:',
                    [0, 1, 2, 3].map(i => {
                        const values = [];
                        for (let j = i; j < legTrack.values.length; j += 4) {
                            values.push(legTrack.values[j]);
                        }
                        return Math.max(...values) - Math.min(...values);
                    })
                );
            }
            console.log(
                'Animation tracks:',
                gltf.animations[0].tracks.map(track => track.name).slice(0, 15).join('\n')
            );
        } else {
            console.log('No animation found in Character_Run.glb');
        }
        
        // Resize character
        const box = new THREE.Box3().setFromObject(model);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();

        box.getSize(size);
        box.getCenter(center);

        const targetHeight = 2.3;
        const scale = targetHeight / size.y;

        model.scale.setScalar(scale);

        model.position.x = -center.x * scale;
        model.position.y = -box.min.y * scale;
        model.position.z = -center.z * scale;

        model.rotation.y = Math.PI;

        model.traverse(function (child) {
            if (child.isMesh) {
                child.castShadow = true;
                child.receiveShadow = true;
            }
        });

        characterHolder.add(model);

        console.log('Animated character loaded successfully!');
    },

    undefined,

    function (error) {
        console.error('Character loading failed:', error);
    }
);
// =====================================
// GAME STATE
// =====================================

let gameStarted = false;
let gameOver = false;

let lane = 1;
const lanePositions = [-3.3, 0, 3.3];

let speed = 13;
let distance = 0;
let compassion = 0;

let verticalVelocity = 0;
let jumping = false;
let sliding = false;
let slideTime = 0;

const obstacles = [];
const tokens = [];
const magnets = [];

let magnetActive = false;
let magnetTime = 0;

const clock = new THREE.Clock();

// =====================================
// OBSTACLES
// =====================================

function createObstacle(x, z) {
    const obstacle = new THREE.Group();

    const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 1.4, 1),
        materials.obstacle
    );

    mesh.position.y = 0.7;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    obstacle.add(mesh);

    obstacle.position.set(x, 0, z);
    scene.add(obstacle);
    obstacles.push(obstacle);
}

function createToken(x, z) {
    const token = new THREE.Mesh(
        new THREE.TorusGeometry(0.38, 0.12, 10, 20),
        materials.token
    );

    token.position.set(x, 1.2, z);
    token.castShadow = true;
    scene.add(token);
    tokens.push(token);
}
function createMagnet(x, z) {
    const magnet = new THREE.Group();

    const magnetBody = new THREE.Mesh(
        new THREE.TorusGeometry(0.45, 0.16, 12, 24, Math.PI),
        new THREE.MeshStandardMaterial({
            color: 0xff3333,
            emissive: 0x660000,
            emissiveIntensity: 0.5
        })
    );

    magnet.add(magnetBody);

    const poleMaterial = new THREE.MeshStandardMaterial({
        color: 0x3388ff,
        emissive: 0x113366
    });

    for (const side of [-1, 1]) {
        const pole = new THREE.Mesh(
            new THREE.BoxGeometry(0.32, 0.25, 0.3),
            poleMaterial
        );

        pole.position.set(side * 0.4, 0, 0);
        magnet.add(pole);
    }

    magnet.position.set(x, 1.5, z);
    magnet.scale.set(1.3, 1.3, 1.3);

    scene.add(magnet);
    magnets.push(magnet);
}
function spawnObjects() {
    if (!gameStarted || gameOver) return;

    const chance = Math.random();

    if (chance < 0.65) {
        const patterns = [
            [0, 1, 2, 1, 0],
            [2, 1, 0, 1, 2],
            [0, 0, 1, 1, 2],
            [2, 2, 1, 1, 0],
            [1, 1, 1, 1, 1]
        ];

        const pattern = patterns[
            Math.floor(Math.random() * patterns.length)
        ];

        pattern.forEach((laneIndex, i) => {
            createToken(lanePositions[laneIndex], -65 - (i * 3));
        });
    } else {
        const selectedLane = Math.floor(Math.random() * 3);
        createObstacle(lanePositions[selectedLane], -65);
    }
}
// =====================================
// PLAYER CONTROLS
// =====================================

function moveLeft() {
    if (!gameStarted || gameOver) return;
    lane = Math.max(0, lane - 1);
}

function moveRight() {
    if (!gameStarted || gameOver) return;
    lane = Math.min(2, lane + 1);
}

function jump() {
    if (!gameStarted || gameOver || jumping || sliding) return;

    jumping = true;
    verticalVelocity = 9;
}

function slide() {
    if (!gameStarted || gameOver || jumping || sliding) return;

    sliding = true;
    slideTime = 0.7;
}


// SWIPE CONTROLS

let swipeStartX = 0;
let swipeStartY = 0;

const swipeArea = renderer.domElement;

swipeArea.addEventListener('pointerdown', event => {
    if (!gameStarted || gameOver) return;

    swipeStartX = event.clientX;
    swipeStartY = event.clientY;
});

swipeArea.addEventListener('pointerup', event => {
    if (!gameStarted || gameOver) return;

    const differenceX = event.clientX - swipeStartX;
    const differenceY = event.clientY - swipeStartY;

    const minimumSwipe = 35;

    if (Math.max(Math.abs(differenceX), Math.abs(differenceY)) < minimumSwipe) {
        return;
    }

    if (Math.abs(differenceX) > Math.abs(differenceY)) {
        if (differenceX < 0) {
            moveLeft();
        } else {
            moveRight();
        }
    } else {
        if (differenceY < 0) {
            jump();
        } else {
            slide();
        }
    }
});


window.addEventListener('keydown', event => {
    if (event.repeat) return;

    if (event.key === 'ArrowLeft' || event.key.toLowerCase() === 'a') moveLeft();
    if (event.key === 'ArrowRight' || event.key.toLowerCase() === 'd') moveRight();
    if (event.key === 'ArrowUp' || event.key === ' ') jump();
    if (event.key === 'ArrowDown' || event.key.toLowerCase() === 's') slide();
});

// =====================================
// HUD
// =====================================

const distanceDisplay = document.getElementById('distance');
const scoreDisplay = document.getElementById('compassion-score');
const message = document.getElementById('message');

function updateHUD() {
    distanceDisplay.textContent = Math.floor(distance) + ' m';
    scoreDisplay.textContent = compassion;
}

// =====================================
// GAME START
// =====================================

function startGame() {
    gameStarted = true;
    gameOver = false;

    distance = 0;
    compassion = 0;
    speed = 13;
    lane = 1;
    magnetActive = false;
    magnetTime = 0;
    jumping = false;
    sliding = false;
    verticalVelocity = 0;
    nextMagnetDistance = 200;

    player.position.set(0, 0, 2);
    player.rotation.set(0, 0, 0);
    

    for (const object of [...obstacles, ...tokens, ...magnets]) {
        scene.remove(object);
    }

    obstacles.length = 0;
    tokens.length = 0;
    magnets.length = 0;

    document.getElementById('title-screen').classList.add('hidden');
    document.getElementById('instruction-screen').classList.add('hidden');
    document.getElementById('game-over').classList.add('hidden');
    document.getElementById('game-ui').classList.remove('hidden');

    message.textContent = 'Run forward and collect compassion tokens!';

    updateHUD();
}

function showInstructions() {
    gameStarted = false;
    gameOver = false;

    document.getElementById('title-screen').classList.add('hidden');
    document.getElementById('game-ui').classList.add('hidden');
    document.getElementById('game-over').classList.add('hidden');

    document.getElementById('instruction-screen').classList.remove('hidden');
}

document.getElementById('start-button').addEventListener('click', showInstructions);

document.getElementById('play-button').addEventListener('click', startGame);

document.getElementById('restart-button').addEventListener('click', showInstructions);

// =====================================
// GAME OVER
// =====================================

function endGame() {
    gameOver = true;

    document.getElementById('final-score').textContent =
        'Distance: ' + Math.floor(distance) + ' m';

    document.getElementById('final-compassion').textContent =
        'Compassion: ' + compassion;

    document.getElementById('game-over').classList.remove('hidden');

    message.textContent = 'Your run has ended. Keep serving!';
}

// =====================================
// MAIN GAME LOOP
// =====================================

let spawnTimer = 0;
let nextMagnetDistance = 100;

function animate() {
    requestAnimationFrame(animate);

    const delta = Math.min(clock.getDelta(), 0.05);
        if (mixer) {
            mixer.update(delta);
        }

        if (runAction) {
            runAction.timeScale = speed / 13;
        }
    if (gameStarted && !gameOver) {
        distance += speed * delta;
        // Spawn one magnet every 100 metres
        if (distance >= nextMagnetDistance) {
            const selectedLane = Math.floor(Math.random() * 3);

            createMagnet(lanePositions[selectedLane], -65);

            nextMagnetDistance += 100;
        }
        // Increase speed by 2 every 100 metres
        const speedLevel = Math.floor(distance / 100);
        speed = 13 + (speedLevel * 2);

        spawnTimer += delta;

        if (spawnTimer > Math.max(0.65, 1.5 - speed * 0.025)) {
            spawnObjects();
            spawnTimer = 0;
        }

        // Move player between lanes
        player.position.x = THREE.MathUtils.lerp(
            player.position.x,
            lanePositions[lane],
            0.18
        );
       
        // Running, jumping, sliding and lane-change posture
        if (characterModel) {
            let targetLean = -0.08;
            let targetHeight = 0;
            let targetSideLean = 0;

            if (jumping) {
                targetLean = 0;
            }

            if (sliding) {
                targetLean = -0.45;
                targetHeight = -0.25;
            }

            if (player.position.x < lanePositions[lane] - 0.15) {
                targetSideLean = -0.2;
            } else if (player.position.x > lanePositions[lane] + 0.15) {
                targetSideLean = 0.2;
            }

            characterModel.rotation.x = THREE.MathUtils.lerp(
                characterModel.rotation.x,
                targetLean,
                delta * 5
            );

            characterModel.rotation.z = THREE.MathUtils.lerp(
                characterModel.rotation.z,
                targetSideLean,
                delta * 5
            );

            characterHolder.position.y = THREE.MathUtils.lerp(
                characterHolder.position.y,
                targetHeight,
                delta * 5
            );
        }
        // Jump physics
        if (jumping) {
            player.position.y += verticalVelocity * delta;
            verticalVelocity -= 22 * delta;

            if (player.position.y <= 0) {
                player.position.y = 0;
                jumping = false;
                verticalVelocity = 0;
            }
        }

        // Slide
        if (sliding) {
            slideTime -= delta;

            if (slideTime <= 0) {
                sliding = false;
                
            }
        }

        // Move obstacles
        for (let i = obstacles.length - 1; i >= 0; i--) {
            const object = obstacles[i];

            object.position.z += speed * delta;

            const dx = Math.abs(object.position.x - player.position.x);
            const dz = Math.abs(object.position.z - player.position.z);

            if (
                dx < 1.05 &&
                dz < 1.1 &&
                !jumping
            ) {
                endGame();
            }
            if (object.position.z > 12) {
                scene.remove(object);
                obstacles.splice(i, 1);
            }
        }
        // Move and collect magnet power-ups
        for (let i = magnets.length - 1; i >= 0; i--) {
            const magnet = magnets[i];

            magnet.position.z += speed * delta;
            magnet.rotation.y += delta * 2;

            const dx = Math.abs(magnet.position.x - player.position.x);
            const dz = Math.abs(magnet.position.z - player.position.z);

            if (dx < 1.2 && dz < 1.4) {
                magnetActive = true;
                magnetTime = 5;

                scene.remove(magnet);
                magnets.splice(i, 1);

                message.textContent = 'MAGNET ACTIVATED!';

                continue;
            }

            if (magnet.position.z > 12) {
                scene.remove(magnet);
                magnets.splice(i, 1);
            }
        }

        // Magnet countdown
        if (magnetActive) {
            magnetTime -= delta;

            if (magnetTime <= 0) {
                magnetActive = false;
                magnetTime = 0;
                message.textContent = 'Keep collecting compassion tokens!';
            } else {
                message.textContent =
                    'MAGNET ACTIVE: ' + Math.ceil(magnetTime) + ' seconds';
            }
        }
        // Move compassion tokens
        for (let i = tokens.length - 1; i >= 0; i--) {
            const token = tokens[i];

            token.position.z += speed * delta;
            token.rotation.y += delta * 3;
            // Magnet attracts nearby coins
            if (magnetActive) {
                const dx = player.position.x - token.position.x;
                const dz = player.position.z - token.position.z;

                const distanceToPlayer = Math.sqrt(dx * dx + dz * dz);

                if (distanceToPlayer < 9) {
                    token.position.x += dx * delta * 5;
                    token.position.z += dz * delta * 5;
                }
            }
            const dx = Math.abs(token.position.x - player.position.x);
            const dz = Math.abs(token.position.z - player.position.z);

            if (dx < 1 && dz < 1.2 && Math.abs(token.position.y - (1.2 + player.position.y)) < 1.5) {
                compassion += 10;
                scene.remove(token);
                tokens.splice(i, 1);
                updateHUD();
                continue;
            }

            if (token.position.z > 12) {
                scene.remove(token);
                tokens.splice(i, 1);
            }
        }

        // Move scenery backwards
        for (const tree of scenery) {
            tree.position.z += speed * delta;

            if (tree.position.z > 12) {
                tree.position.z -= 170;
            }
        }

        updateHUD();

        // Camera follows player
        camera.position.x = THREE.MathUtils.lerp(
            camera.position.x,
            player.position.x * 0.35,
            0.08
        );

        camera.lookAt(player.position.x * 0.35, 1.2, -5);
    }

    renderer.render(scene, camera);
}

animate();

// =====================================
// RESIZE
// =====================================

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});
