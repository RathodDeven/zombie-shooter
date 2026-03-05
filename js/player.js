class Player {
    constructor(world) {
        this.health = 100;
        this.maxHealth = 100;
        this.speed = 10;
        this.runSpeed = 15;
        this.jumpVelocity = 10;
        this.isJumping = false;
        this.canJump = true;
        
        // Create player material
        const playerMaterial = new CANNON.Material('player');
        
        const shape = new CANNON.Box(new CANNON.Vec3(0.5, 1, 0.5));
        this.body = new CANNON.Body({
            mass: 80,
            shape: shape,
            material: playerMaterial,
            fixedRotation: true
        });
        this.body.position.set(0, 1, 10);
        
        // Create contact material if world has a default material
        if (world.defaultMaterial) {
            const contactMaterial = new CANNON.ContactMaterial(
                playerMaterial,
                world.defaultMaterial,
                {
                    friction: 0.4,
                    restitution: 0.0
                }
            );
            world.addContactMaterial(contactMaterial);
        }
        
        world.addBody(this.body);
        
        // Simple ground detection without relying on contact events initially
        this.body.addEventListener('collide', (e) => {
            if (e.contact && e.contact.ni) {
                const normalY = e.contact.ni.y;
                if (normalY > 0.5 && this.body.velocity.y < 1) {
                    this.isJumping = false;
                    this.canJump = true;
                }
            }
        });
    }
    
    jump() {
        if (this.canJump && !this.isJumping) {
            this.body.velocity.y = this.jumpVelocity;
            this.isJumping = true;
            this.canJump = false;
        }
    }
    
    takeDamage(damage) {
        this.health -= damage;
        this.health = Math.max(0, this.health);
        return this.health <= 0;
    }
    
    heal(amount) {
        this.health = Math.min(this.health + amount, this.maxHealth);
    }
    
    update(delta) {
        if (this.isJumping && Math.abs(this.body.velocity.y) < 0.1) {
            this.isJumping = false;
            this.canJump = true;
        }
    }
}

class FirstPersonControls {
    constructor(camera, player) {
        this.camera = camera;
        this.player = player;
        this.movementSpeed = player.speed;
        this.lookSpeed = 0.002;
        this.phi = 0;
        this.theta = 0;
        this.isLocked = false;
        
        this.moveForward = false;
        this.moveBackward = false;
        this.moveLeft = false;
        this.moveRight = false;
        this.isRunning = false;

        this.onMouseMove = this.onMouseMove.bind(this);
        this.onPointerlockChange = this.onPointerlockChange.bind(this);
    }

    lock() {
        document.body.requestPointerLock();
    }

    unlock() {
        document.exitPointerLock();
    }

    onMouseMove(event) {
        if (!this.isLocked) return;

        const movementX = event.movementX || event.mozMovementX || event.webkitMovementX || 0;
        const movementY = event.movementY || event.mozMovementY || event.webkitMovementY || 0;

        this.theta -= movementX * this.lookSpeed;
        this.phi -= movementY * this.lookSpeed;
        this.phi = Math.max(-Math.PI / 2 + 0.01, Math.min(Math.PI / 2 - 0.01, this.phi));

        const qx = new THREE.Quaternion();
        const qy = new THREE.Quaternion();
        const q = new THREE.Quaternion();

        qx.setFromAxisAngle(new THREE.Vector3(1, 0, 0), this.phi);
        qy.setFromAxisAngle(new THREE.Vector3(0, 1, 0), this.theta);
        q.multiplyQuaternions(qy, qx);

        this.camera.quaternion.copy(q);
    }

    onPointerlockChange() {
        this.isLocked = document.pointerLockElement === document.body;
    }

    connect() {
        document.addEventListener('mousemove', this.onMouseMove);
        document.addEventListener('pointerlockchange', this.onPointerlockChange);
    }

    disconnect() {
        document.removeEventListener('mousemove', this.onMouseMove);
        document.removeEventListener('pointerlockchange', this.onPointerlockChange);
    }

    update(delta) {
        const speed = (this.isRunning ? this.player.runSpeed : this.player.speed) * delta;
        const direction = new THREE.Vector3();
        const right = new THREE.Vector3();
        
        this.camera.getWorldDirection(direction);
        direction.y = 0;
        direction.normalize();
        
        right.crossVectors(direction, new THREE.Vector3(0, 1, 0));

        if (this.moveForward) {
            this.player.body.position.x += direction.x * speed;
            this.player.body.position.z += direction.z * speed;
        }
        if (this.moveBackward) {
            this.player.body.position.x -= direction.x * speed;
            this.player.body.position.z -= direction.z * speed;
        }
        if (this.moveLeft) {
            this.player.body.position.x -= right.x * speed;
            this.player.body.position.z -= right.z * speed;
        }
        if (this.moveRight) {
            this.player.body.position.x += right.x * speed;
            this.player.body.position.z += right.z * speed;
        }

        this.camera.position.copy(this.player.body.position);
        this.camera.position.y = this.player.body.position.y + 0.6;
        
        this.player.update(delta);
    }
}