class Weapon {
    constructor(scene, camera) {
        this.scene = scene;
        this.camera = camera;
        this.ammo = 30;
        this.maxAmmo = 30;
        this.totalAmmo = 90;
        this.damage = 50;
        this.fireRate = 100;
        this.range = 100;
        this.isReloading = false;
        this.canShoot = true;
        this.bullets = [];
        
        this.createGunModel();
    }
    
    createGunModel() {
        this.gunGroup = new THREE.Group();
        
        const barrelGeometry = new THREE.CylinderGeometry(0.02, 0.03, 0.5, 8);
        const barrelMaterial = new THREE.MeshStandardMaterial({ 
            color: 0x222222, 
            metalness: 0.8, 
            roughness: 0.2 
        });
        const barrel = new THREE.Mesh(barrelGeometry, barrelMaterial);
        barrel.rotation.z = Math.PI / 2;
        barrel.position.set(0.25, 0, 0);
        
        const bodyGeometry = new THREE.BoxGeometry(0.15, 0.15, 0.4);
        const bodyMaterial = new THREE.MeshStandardMaterial({ 
            color: 0x333333, 
            metalness: 0.6, 
            roughness: 0.3 
        });
        const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
        body.position.set(0, 0, 0);
        
        const gripGeometry = new THREE.BoxGeometry(0.08, 0.2, 0.1);
        const gripMaterial = new THREE.MeshStandardMaterial({ 
            color: 0x444444, 
            roughness: 0.8 
        });
        const grip = new THREE.Mesh(gripGeometry, gripMaterial);
        grip.position.set(-0.03, -0.15, 0);
        
        const triggerGeometry = new THREE.BoxGeometry(0.02, 0.05, 0.02);
        const trigger = new THREE.Mesh(triggerGeometry, bodyMaterial);
        trigger.position.set(0.03, -0.08, 0);
        
        const sightGeometry = new THREE.BoxGeometry(0.01, 0.03, 0.01);
        const sightMaterial = new THREE.MeshStandardMaterial({ 
            color: 0x111111,
            metalness: 0.9,
            roughness: 0.1
        });
        const frontSight = new THREE.Mesh(sightGeometry, sightMaterial);
        frontSight.position.set(0.45, 0.05, 0);
        
        const rearSight = new THREE.Mesh(sightGeometry, sightMaterial);
        rearSight.position.set(-0.15, 0.05, 0);
        
        this.gunGroup.add(barrel);
        this.gunGroup.add(body);
        this.gunGroup.add(grip);
        this.gunGroup.add(trigger);
        this.gunGroup.add(frontSight);
        this.gunGroup.add(rearSight);
        
        this.gunGroup.position.set(0.3, -0.25, -0.4);
        this.gunGroup.rotation.y = -0.1;
        this.gunGroup.scale.set(0.8, 0.8, 0.8);
        
        this.scene.add(this.gunGroup);
    }
    
    updateGunPosition() {
        if (!this.gunGroup) return;
        
        const cameraWorldPosition = new THREE.Vector3();
        const cameraWorldQuaternion = new THREE.Quaternion();
        this.camera.getWorldPosition(cameraWorldPosition);
        this.camera.getWorldQuaternion(cameraWorldQuaternion);
        
        this.gunGroup.position.copy(cameraWorldPosition);
        this.gunGroup.quaternion.copy(cameraWorldQuaternion);
        
        const offset = new THREE.Vector3(0.3, -0.25, -0.4);
        offset.applyQuaternion(cameraWorldQuaternion);
        this.gunGroup.position.add(offset);
        
        const additionalRotation = new THREE.Euler(0, -0.1, 0);
        this.gunGroup.rotation.setFromQuaternion(cameraWorldQuaternion);
        this.gunGroup.rotation.y += additionalRotation.y;
    }
    
    shoot() {
        if (!this.canShoot || this.isReloading || this.ammo <= 0) return null;
        
        this.canShoot = false;
        this.ammo--;
        
        this.animateRecoil();
        
        const direction = new THREE.Vector3();
        this.camera.getWorldDirection(direction);
        
        const gunWorldPos = new THREE.Vector3();
        if (this.gunGroup) {
            this.gunGroup.children[0].getWorldPosition(gunWorldPos);
            gunWorldPos.add(direction.clone().multiplyScalar(0.3));
        } else {
            gunWorldPos.copy(this.camera.position);
            gunWorldPos.add(direction.clone().multiplyScalar(0.5));
        }
        
        const bullet = new Bullet(gunWorldPos, direction, this.damage, this.scene);
        this.bullets.push(bullet);
        
        this.createMuzzleFlash(gunWorldPos);
        
        setTimeout(() => {
            this.canShoot = true;
        }, this.fireRate);
        
        if (this.ammo === 0 && this.totalAmmo > 0) {
            setTimeout(() => this.reload(), 500);
        }
        
        return bullet;
    }
    
    animateRecoil() {
        if (!this.gunGroup) return;
        
        const originalZ = this.gunGroup.position.z;
        const originalRotX = this.gunGroup.rotation.x;
        
        this.gunGroup.position.z += 0.05;
        this.gunGroup.rotation.x -= 0.1;
        
        setTimeout(() => {
            this.gunGroup.position.z = originalZ;
            this.gunGroup.rotation.x = originalRotX;
        }, 50);
    }
    
    createMuzzleFlash(position) {
        const muzzleFlash = new THREE.PointLight(0xffff00, 3, 5);
        muzzleFlash.position.copy(position);
        this.scene.add(muzzleFlash);
        setTimeout(() => this.scene.remove(muzzleFlash), 50);
    }
    
    reload() {
        if (this.isReloading || this.totalAmmo === 0) return;
        
        this.isReloading = true;
        
        if (this.gunGroup) {
            this.gunGroup.rotation.z = Math.PI / 4;
            this.gunGroup.position.y -= 0.1;
        }
        
        setTimeout(() => {
            const ammoNeeded = this.maxAmmo - this.ammo;
            const ammoToReload = Math.min(ammoNeeded, this.totalAmmo);
            this.ammo += ammoToReload;
            this.totalAmmo -= ammoToReload;
            this.isReloading = false;
            
            if (this.gunGroup) {
                this.gunGroup.rotation.z = 0;
                this.gunGroup.position.y += 0.1;
            }
        }, 2000);
    }
    
    update(delta) {
        this.updateGunPosition();
        
        for (let i = this.bullets.length - 1; i >= 0; i--) {
            const bullet = this.bullets[i];
            if (bullet.update(delta)) {
                this.bullets.splice(i, 1);
            }
        }
    }
    
    addAmmo(amount) {
        this.totalAmmo += amount;
    }
}

class Bullet {
    constructor(origin, direction, damage, scene) {
        this.scene = scene;
        this.speed = 50;
        this.damage = damage;
        this.lifeTime = 2;
        this.velocity = direction.clone().multiplyScalar(this.speed);

        const geometry = new THREE.SphereGeometry(0.05, 4, 4);
        const material = new THREE.MeshBasicMaterial({ 
            color: 0xffff00,
            emissive: 0xffff00,
            emissiveIntensity: 1
        });
        this.mesh = new THREE.Mesh(geometry, material);
        this.mesh.position.copy(origin);
        this.scene.add(this.mesh);
    }

    update(delta) {
        this.lifeTime -= delta;
        
        this.mesh.position.add(this.velocity.clone().multiplyScalar(delta));
        
        if (this.lifeTime <= 0 || this.mesh.position.y < -10) {
            this.destroy();
            return true;
        }
        
        return false;
    }
    
    checkHit(target) {
        const distance = this.mesh.position.distanceTo(target);
        return distance < 1;
    }

    destroy() {
        this.scene.remove(this.mesh);
    }
}