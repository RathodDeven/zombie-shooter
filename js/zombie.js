class Zombie {
    constructor(position, scene, world) {
        this.scene = scene;
        this.world = world;
        this.health = 100;
        this.maxHealth = 100;
        this.speed = 2;
        this.damage = 10;
        this.attackCooldown = 0;
        this.isDead = false;
        this.attackRange = 2;

        this.createMesh(position);
        this.createPhysicsBody(position);
    }
    
    createMesh(position) {
        const geometry = new THREE.BoxGeometry(0.8, 1.8, 0.4);
        const material = new THREE.MeshStandardMaterial({ 
            color: 0x4a6d4a,
            roughness: 0.8,
            metalness: 0.1,
            emissive: 0x1a2d1a,
            emissiveIntensity: 0.1
        });
        this.mesh = new THREE.Mesh(geometry, material);
        this.mesh.position.copy(position);
        this.mesh.castShadow = true;
        this.mesh.receiveShadow = true;
        this.scene.add(this.mesh);

        const headGeometry = new THREE.BoxGeometry(0.6, 0.6, 0.6);
        const headMaterial = new THREE.MeshStandardMaterial({ 
            color: 0x5a7d5a,
            roughness: 0.8,
            metalness: 0.1,
            emissive: 0x2a3d2a,
            emissiveIntensity: 0.1
        });
        this.head = new THREE.Mesh(headGeometry, headMaterial);
        this.head.position.y = 1.5;
        this.mesh.add(this.head);

        const armGeometry = new THREE.BoxGeometry(0.2, 1, 0.2);
        const armMaterial = new THREE.MeshStandardMaterial({ 
            color: 0x4a6d4a,
            roughness: 0.8,
            metalness: 0.1
        });
        
        this.leftArm = new THREE.Mesh(armGeometry, armMaterial);
        this.leftArm.position.set(-0.5, 0.5, 0);
        this.mesh.add(this.leftArm);

        this.rightArm = new THREE.Mesh(armGeometry, armMaterial);
        this.rightArm.position.set(0.5, 0.5, 0);
        this.mesh.add(this.rightArm);
    }
    
    createPhysicsBody(position) {
        const shape = new CANNON.Box(new CANNON.Vec3(0.4, 0.9, 0.2));
        this.body = new CANNON.Body({
            mass: 50,
            shape: shape
        });
        this.body.position.copy(position);
        this.world.addBody(this.body);
    }

    update(delta, playerPosition) {
        if (this.isDead) return;

        const zombiePos = this.body.position;
        const distance = zombiePos.distanceTo(playerPosition);

        if (distance > this.attackRange) {
            const direction = new CANNON.Vec3(
                playerPosition.x - zombiePos.x,
                0,
                playerPosition.z - zombiePos.z
            );
            direction.normalize();
            
            this.body.position.x += direction.x * this.speed * delta;
            this.body.position.z += direction.z * this.speed * delta;

            const angle = Math.atan2(direction.x, direction.z);
            this.mesh.rotation.y = angle;

            const armSwing = Math.sin(Date.now() * 0.01) * 0.3;
            this.leftArm.rotation.x = armSwing;
            this.rightArm.rotation.x = -armSwing;
        } else {
            this.attackCooldown -= delta;
            if (this.attackCooldown <= 0) {
                this.attackCooldown = 1;
                return this.damage;
            }
        }

        this.mesh.position.copy(this.body.position);
        return 0;
    }

    takeDamage(damage) {
        this.health -= damage;
        this.health = Math.max(0, this.health);
        
        if (this.health <= 0 && !this.isDead) {
            this.isDead = true;
            return true;
        }
        return false;
    }

    die() {
        this.scene.remove(this.mesh);
        this.world.removeBody(this.body);
    }
    
    getPosition() {
        return this.mesh.position.clone();
    }
}

class ZombieManager {
    constructor(scene, world) {
        this.scene = scene;
        this.world = world;
        this.zombies = [];
        this.wave = 1;
        this.zombiesPerWave = 5;
        this.zombiesRemaining = 0;
        this.kills = 0;
    }
    
    spawnWave() {
        this.zombiesRemaining = this.zombiesPerWave;
        
        for (let i = 0; i < this.zombiesPerWave; i++) {
            const angle = (i / this.zombiesPerWave) * Math.PI * 2;
            const radius = 15 + Math.random() * 10;
            const position = new THREE.Vector3(
                Math.cos(angle) * radius,
                0,
                Math.sin(angle) * radius
            );
            
            setTimeout(() => {
                const zombie = new Zombie(position, this.scene, this.world);
                this.zombies.push(zombie);
            }, i * 200);
        }
    }
    
    update(delta, playerPosition) {
        let totalDamage = 0;
        
        for (let i = this.zombies.length - 1; i >= 0; i--) {
            const zombie = this.zombies[i];
            const damage = zombie.update(delta, playerPosition);
            totalDamage += damage;
            
            if (zombie.isDead) {
                zombie.die();
                this.zombies.splice(i, 1);
                this.zombiesRemaining--;
                this.kills++;
            }
        }
        
        return totalDamage;
    }
    
    nextWave() {
        this.wave++;
        this.zombiesPerWave = Math.floor(this.zombiesPerWave * 1.3);
    }
    
    checkWaveComplete() {
        return this.zombiesRemaining === 0;
    }
    
    reset() {
        for (let zombie of this.zombies) {
            zombie.die();
        }
        this.zombies = [];
        this.wave = 1;
        this.zombiesPerWave = 5;
        this.zombiesRemaining = 0;
        this.kills = 0;
    }
}