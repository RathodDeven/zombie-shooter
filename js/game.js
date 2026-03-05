class Game {
    constructor() {
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.world = null;
        this.clock = null;
        
        this.player = null;
        this.controls = null;
        this.weapon = null;
        this.zombieManager = null;
        this.effectsManager = null;
        
        this.gameState = 'menu';
        this.initialized = false;
    }
    
    init() {
        if (this.initialized) return;
        
        try {
            this.scene = new THREE.Scene();
            this.scene.fog = new THREE.Fog(0x404060, 10, 100);
            this.scene.background = new THREE.Color(0x202040);
            
            this.setupCamera();
            this.setupRenderer();
            this.setupPhysics();
            this.setupLighting();
            this.setupEnvironment();
            
            this.player = new Player(this.world);
            this.controls = new FirstPersonControls(this.camera, this.player);
            this.controls.connect();
            
            this.weapon = new Weapon(this.scene, this.camera);
            this.zombieManager = new ZombieManager(this.scene, this.world);
            this.effectsManager = new EffectsManager(this.scene, this.world, this.camera);
            
            this.clock = new THREE.Clock();
            this.setupEventListeners();
            this.initialized = true;
            
            console.log('Game initialized successfully');
            console.log('Scene children:', this.scene.children.length);
        } catch (error) {
            console.error('Error initializing game:', error);
        }
    }
    
    setupSkybox() {
        // Removed - using scene.background instead
    }
    
    setupCamera() {
        this.camera = new THREE.PerspectiveCamera(
            75,
            window.innerWidth / window.innerHeight,
            0.1,
            1000
        );
    }
    
    setupRenderer() {
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        const gameCanvas = document.getElementById('gameCanvas');
        if (gameCanvas) {
            gameCanvas.appendChild(this.renderer.domElement);
        } else {
            console.error('Game canvas element not found');
        }
    }
    
    setupPhysics() {
        this.world = new CANNON.World();
        this.world.gravity.set(0, -9.82, 0);
        this.world.broadphase = new CANNON.NaiveBroadphase();
        this.world.solver.iterations = 10;
        this.world.defaultMaterial = new CANNON.Material('default');
    }
    
    setupLighting() {
        // Strong ambient light to ensure visibility
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
        this.scene.add(ambientLight);
        
        // Main directional light (sun/moon)
        const directionalLight = new THREE.DirectionalLight(0xffffff, 1.0);
        directionalLight.position.set(10, 20, 10);
        directionalLight.castShadow = true;
        directionalLight.shadow.camera.left = -30;
        directionalLight.shadow.camera.right = 30;
        directionalLight.shadow.camera.top = 30;
        directionalLight.shadow.camera.bottom = -30;
        directionalLight.shadow.mapSize.width = 2048;
        directionalLight.shadow.mapSize.height = 2048;
        this.scene.add(directionalLight);
        
        // Add helper to see light position (remove in production)
        // const helper = new THREE.DirectionalLightHelper(directionalLight, 5);
        // this.scene.add(helper);
        
        // Warm point light
        const pointLight = new THREE.PointLight(0xff6600, 0.5, 50);
        pointLight.position.set(0, 10, 0);
        this.scene.add(pointLight);
        
        // Cool fill light
        const moonLight = new THREE.DirectionalLight(0x4040ff, 0.2);
        moonLight.position.set(-10, 30, -10);
        this.scene.add(moonLight);
        
        // Hemisphere light for better ambient
        const hemiLight = new THREE.HemisphereLight(0x8080ff, 0x404040, 0.5);
        this.scene.add(hemiLight);
    }
    
    setupEnvironment() {
        // Create ground with better material
        const groundGeometry = new THREE.PlaneGeometry(100, 100, 10, 10);
        const groundMaterial = new THREE.MeshLambertMaterial({ 
            color: 0x808080,
            side: THREE.DoubleSide
        });
        const ground = new THREE.Mesh(groundGeometry, groundMaterial);
        ground.rotation.x = -Math.PI / 2;
        ground.position.y = 0;
        ground.receiveShadow = true;
        this.scene.add(ground);
        
        const groundShape = new CANNON.Plane();
        const groundBody = new CANNON.Body({ 
            mass: 0,
            material: this.world.defaultMaterial
        });
        groundBody.addShape(groundShape);
        groundBody.quaternion.setFromAxisAngle(new CANNON.Vec3(1, 0, 0), -Math.PI / 2);
        this.world.addBody(groundBody);
        
        // Create obstacles with simpler materials
        for (let i = 0; i < 20; i++) {
            const boxGeometry = new THREE.BoxGeometry(
                Math.random() * 3 + 1,
                Math.random() * 3 + 1,
                Math.random() * 3 + 1
            );
            const boxMaterial = new THREE.MeshLambertMaterial({ 
                color: new THREE.Color().setHSL(Math.random(), 0.1, 0.5)
            });
            const box = new THREE.Mesh(boxGeometry, boxMaterial);
            box.position.set(
                (Math.random() - 0.5) * 50,
                boxGeometry.parameters.height / 2,
                (Math.random() - 0.5) * 50
            );
            box.castShadow = true;
            box.receiveShadow = true;
            this.scene.add(box);
            
            const boxShape = new CANNON.Box(new CANNON.Vec3(
                boxGeometry.parameters.width / 2,
                boxGeometry.parameters.height / 2,
                boxGeometry.parameters.depth / 2
            ));
            const boxBody = new CANNON.Body({
                mass: 0,
                shape: boxShape
            });
            boxBody.position.copy(box.position);
            this.world.addBody(boxBody);
        }
    }
    
    setupEventListeners() {
        window.addEventListener('resize', () => this.onWindowResize());
        document.addEventListener('keydown', (e) => this.onKeyDown(e));
        document.addEventListener('keyup', (e) => this.onKeyUp(e));
        document.addEventListener('mousedown', (e) => this.onMouseDown(e));
    }
    
    onWindowResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }
    
    onKeyDown(event) {
        switch (event.code) {
            case 'KeyW':
                this.controls.moveForward = true;
                break;
            case 'KeyS':
                this.controls.moveBackward = true;
                break;
            case 'KeyA':
                this.controls.moveLeft = true;
                break;
            case 'KeyD':
                this.controls.moveRight = true;
                break;
            case 'ShiftLeft':
                this.controls.isRunning = true;
                break;
            case 'Space':
                event.preventDefault();
                this.player.jump();
                break;
            case 'KeyR':
                if (this.gameState === 'playing') {
                    this.weapon.reload();
                } else if (this.gameState === 'gameover') {
                    location.reload();
                }
                break;
        }
    }
    
    onKeyUp(event) {
        switch (event.code) {
            case 'KeyW':
                this.controls.moveForward = false;
                break;
            case 'KeyS':
                this.controls.moveBackward = false;
                break;
            case 'KeyA':
                this.controls.moveLeft = false;
                break;
            case 'KeyD':
                this.controls.moveRight = false;
                break;
            case 'ShiftLeft':
                this.controls.isRunning = false;
                break;
        }
    }
    
    onMouseDown(event) {
        if (event.button === 0 && this.gameState === 'playing') {
            const bullet = this.weapon.shoot();
            if (bullet) {
                this.checkBulletHits(bullet);
            }
        }
    }
    
    checkBulletHits(bullet) {
        const raycaster = new THREE.Raycaster();
        const direction = bullet.velocity.clone().normalize();
        
        for (let zombie of this.zombieManager.zombies) {
            if (zombie.isDead) continue;
            
            raycaster.set(bullet.mesh.position, direction);
            const intersects = raycaster.intersectObject(zombie.mesh, true);
            
            if (intersects.length > 0 && intersects[0].distance < 2) {
                const hitPoint = intersects[0].point;
                const isDead = zombie.takeDamage(this.weapon.damage);
                
                this.effectsManager.createBloodSplatter(hitPoint);
                this.effectsManager.createHitIndicator(hitPoint, this.weapon.damage);
                
                if (isDead) {
                    this.effectsManager.createRagdoll(zombie.getPosition(), hitPoint);
                }
                
                bullet.destroy();
                return true;
            }
        }
        return false;
    }
    
    startGame() {
        if (!this.initialized) {
            this.init();
        }
        
        if (!this.controls) {
            console.error('Controls not initialized');
            return;
        }
        
        const gameMenu = document.getElementById('gameMenu');
        if (gameMenu) {
            gameMenu.style.display = 'none';
        }
        
        this.gameState = 'playing';
        
        // Only lock controls if they exist
        if (this.controls && this.controls.lock) {
            this.controls.lock();
        }
        
        if (this.player) {
            this.player.health = 100;
        }
        
        if (this.weapon) {
            this.weapon.ammo = 30;
            this.weapon.totalAmmo = 90;
        }
        
        if (this.zombieManager) {
            this.zombieManager.reset();
        }
        
        if (this.effectsManager) {
            this.effectsManager.reset();
        }
        
        this.updateUI();
        
        if (this.zombieManager) {
            this.zombieManager.spawnWave();
        }
        
        this.animate();
    }
    
    gameOver() {
        this.gameState = 'gameover';
        document.getElementById('gameOver').style.display = 'block';
        this.controls.unlock();
        
        setTimeout(() => {
            if (this.gameState === 'gameover') {
                location.reload();
            }
        }, 5000);
    }
    
    updateUI() {
        if (!this.player || !this.weapon || !this.zombieManager) return;
        
        const healthFill = document.getElementById('healthFill');
        if (healthFill) {
            healthFill.style.width = this.player.health + '%';
            if (this.player.health <= 30) {
                healthFill.style.background = 'linear-gradient(90deg, #ff0000, #ff6666)';
            }
        }
        
        const currentAmmo = document.getElementById('currentAmmo');
        const totalAmmo = document.getElementById('totalAmmo');
        if (currentAmmo) currentAmmo.textContent = this.weapon.ammo;
        if (totalAmmo) totalAmmo.textContent = this.weapon.totalAmmo;
        
        const waveInfo = document.getElementById('waveInfo');
        const killCount = document.getElementById('killCount');
        if (waveInfo) waveInfo.textContent = `Wave ${this.zombieManager.wave}`;
        if (killCount) killCount.textContent = `Kills: ${this.zombieManager.kills}`;
    }
    
    animate() {
        if (this.gameState !== 'playing') return;
        
        requestAnimationFrame(() => this.animate());
        
        const delta = this.clock.getDelta();
        
        this.world.step(1/60, delta, 3);
        
        this.controls.update(delta);
        
        const playerDamage = this.zombieManager.update(delta, this.player.body.position);
        if (playerDamage > 0) {
            if (this.player.takeDamage(playerDamage)) {
                this.gameOver();
            }
        }
        
        this.weapon.update(delta);
        
        for (let bullet of this.weapon.bullets) {
            this.checkBulletHits(bullet);
        }
        
        this.effectsManager.update(delta);
        
        if (this.zombieManager.checkWaveComplete()) {
            this.zombieManager.nextWave();
            this.weapon.addAmmo(60);
            this.player.heal(20);
            setTimeout(() => this.zombieManager.spawnWave(), 3000);
        }
        
        this.updateUI();
        
        this.renderer.render(this.scene, this.camera);
    }
}

let game = null;

function startGame() {
    console.log('Start game button clicked');
    if (!game) {
        console.log('Creating new game instance');
        game = new Game();
        window.game = game;
    }
    game.startGame();
}

window.startGame = startGame;

window.addEventListener('DOMContentLoaded', () => {
    console.log('DOM Content Loaded');
    // Don't initialize the game until start button is clicked
});