class EffectsManager {
    constructor(scene, world, camera) {
        this.scene = scene;
        this.world = world;
        this.camera = camera;
        this.bloodParticles = [];
        this.ragdolls = [];
    }
    
    createHitIndicator(position, damage) {
        const vector = position.clone();
        vector.project(this.camera);
        
        const x = (vector.x * 0.5 + 0.5) * window.innerWidth;
        const y = (-vector.y * 0.5 + 0.5) * window.innerHeight;
        
        const indicator = document.createElement('div');
        indicator.className = 'hitIndicator';
        indicator.textContent = `-${damage}`;
        indicator.style.left = x + 'px';
        indicator.style.top = y + 'px';
        
        if (damage >= 100) {
            indicator.style.color = '#ff0000';
            indicator.style.fontSize = '32px';
        }
        
        document.body.appendChild(indicator);
        
        setTimeout(() => indicator.remove(), 1000);
    }
    
    createBloodSplatter(position) {
        const numParticles = 15;
        
        for (let i = 0; i < numParticles; i++) {
            const geometry = new THREE.SphereGeometry(Math.random() * 0.1 + 0.05, 4, 4);
            const material = new THREE.MeshBasicMaterial({ 
                color: 0x8b0000,
                transparent: true,
                opacity: 0.8
            });
            const particle = new THREE.Mesh(geometry, material);
            particle.position.copy(position);
            
            particle.velocity = new THREE.Vector3(
                (Math.random() - 0.5) * 5,
                Math.random() * 3 + 2,
                (Math.random() - 0.5) * 5
            );
            
            particle.lifeTime = 1;
            this.scene.add(particle);
            this.bloodParticles.push(particle);
        }
        
        this.createBloodDecal();
    }
    
    createBloodDecal() {
        const bloodMark = document.createElement('div');
        bloodMark.className = 'bloodSplatter';
        bloodMark.style.width = '20px';
        bloodMark.style.height = '20px';
        bloodMark.style.background = 'radial-gradient(circle, rgba(139,0,0,0.8) 0%, rgba(139,0,0,0) 70%)';
        bloodMark.style.left = Math.random() * window.innerWidth + 'px';
        bloodMark.style.top = Math.random() * window.innerHeight + 'px';
        document.body.appendChild(bloodMark);
        
        setTimeout(() => {
            bloodMark.style.transition = 'opacity 2s';
            bloodMark.style.opacity = '0';
            setTimeout(() => bloodMark.remove(), 2000);
        }, 3000);
    }
    
    createRagdoll(position, impactPoint) {
        const bodyParts = [];
        
        const torsoShape = new CANNON.Box(new CANNON.Vec3(0.4, 0.6, 0.2));
        const torso = new CANNON.Body({
            mass: 20,
            shape: torsoShape
        });
        torso.position.set(position.x, position.y + 0.5, position.z);
        
        const impactDirection = new CANNON.Vec3(
            position.x - impactPoint.x,
            0.5,
            position.z - impactPoint.z
        );
        impactDirection.normalize();
        impactDirection.scale(500, impactDirection);
        torso.applyImpulse(impactDirection, torso.position);
        
        this.world.addBody(torso);
        
        const torsoMesh = new THREE.Mesh(
            new THREE.BoxGeometry(0.8, 1.2, 0.4),
            new THREE.MeshStandardMaterial({ 
                color: 0x4a6d4a,
                roughness: 0.8,
                metalness: 0.1
            })
        );
        this.scene.add(torsoMesh);
        
        const headShape = new CANNON.Sphere(0.3);
        const head = new CANNON.Body({
            mass: 5,
            shape: headShape
        });
        head.position.set(position.x, position.y + 1.5, position.z);
        this.world.addBody(head);
        
        const headMesh = new THREE.Mesh(
            new THREE.SphereGeometry(0.3, 8, 8),
            new THREE.MeshStandardMaterial({ 
                color: 0x5a7d5a,
                roughness: 0.8,
                metalness: 0.1
            })
        );
        this.scene.add(headMesh);
        
        const leftArmShape = new CANNON.Box(new CANNON.Vec3(0.1, 0.5, 0.1));
        const leftArm = new CANNON.Body({
            mass: 3,
            shape: leftArmShape
        });
        leftArm.position.set(position.x - 0.5, position.y + 0.5, position.z);
        this.world.addBody(leftArm);
        
        const leftArmMesh = new THREE.Mesh(
            new THREE.BoxGeometry(0.2, 1, 0.2),
            new THREE.MeshStandardMaterial({ 
                color: 0x4a6d4a,
                roughness: 0.8,
                metalness: 0.1
            })
        );
        this.scene.add(leftArmMesh);
        
        const rightArmShape = new CANNON.Box(new CANNON.Vec3(0.1, 0.5, 0.1));
        const rightArm = new CANNON.Body({
            mass: 3,
            shape: rightArmShape
        });
        rightArm.position.set(position.x + 0.5, position.y + 0.5, position.z);
        this.world.addBody(rightArm);
        
        const rightArmMesh = new THREE.Mesh(
            new THREE.BoxGeometry(0.2, 1, 0.2),
            new THREE.MeshStandardMaterial({ 
                color: 0x4a6d4a,
                roughness: 0.8,
                metalness: 0.1
            })
        );
        this.scene.add(rightArmMesh);
        
        const neckConstraint = new CANNON.PointToPointConstraint(
            torso, new CANNON.Vec3(0, 0.6, 0),
            head, new CANNON.Vec3(0, -0.3, 0)
        );
        this.world.addConstraint(neckConstraint);
        
        const leftShoulderConstraint = new CANNON.PointToPointConstraint(
            torso, new CANNON.Vec3(-0.4, 0.5, 0),
            leftArm, new CANNON.Vec3(0, 0.5, 0)
        );
        this.world.addConstraint(leftShoulderConstraint);
        
        const rightShoulderConstraint = new CANNON.PointToPointConstraint(
            torso, new CANNON.Vec3(0.4, 0.5, 0),
            rightArm, new CANNON.Vec3(0, 0.5, 0)
        );
        this.world.addConstraint(rightShoulderConstraint);
        
        this.ragdolls.push({
            bodies: [torso, head, leftArm, rightArm],
            meshes: [torsoMesh, headMesh, leftArmMesh, rightArmMesh],
            constraints: [neckConstraint, leftShoulderConstraint, rightShoulderConstraint],
            lifeTime: 5
        });
    }
    
    updateBloodParticles(delta) {
        for (let i = this.bloodParticles.length - 1; i >= 0; i--) {
            const particle = this.bloodParticles[i];
            particle.lifeTime -= delta;
            
            particle.velocity.y -= 9.8 * delta;
            particle.position.add(particle.velocity.clone().multiplyScalar(delta));
            particle.material.opacity = particle.lifeTime;
            
            if (particle.lifeTime <= 0 || particle.position.y < -1) {
                this.scene.remove(particle);
                this.bloodParticles.splice(i, 1);
            }
        }
    }
    
    updateRagdolls(delta) {
        for (let i = this.ragdolls.length - 1; i >= 0; i--) {
            const ragdoll = this.ragdolls[i];
            ragdoll.lifeTime -= delta;
            
            for (let j = 0; j < ragdoll.bodies.length; j++) {
                ragdoll.meshes[j].position.copy(ragdoll.bodies[j].position);
                ragdoll.meshes[j].quaternion.copy(ragdoll.bodies[j].quaternion);
            }
            
            if (ragdoll.lifeTime <= 0) {
                for (let body of ragdoll.bodies) {
                    this.world.removeBody(body);
                }
                for (let mesh of ragdoll.meshes) {
                    this.scene.remove(mesh);
                }
                for (let constraint of ragdoll.constraints) {
                    this.world.removeConstraint(constraint);
                }
                this.ragdolls.splice(i, 1);
            }
        }
    }
    
    update(delta) {
        this.updateBloodParticles(delta);
        this.updateRagdolls(delta);
    }
    
    reset() {
        for (let particle of this.bloodParticles) {
            this.scene.remove(particle);
        }
        this.bloodParticles = [];
        
        for (let ragdoll of this.ragdolls) {
            for (let body of ragdoll.bodies) {
                this.world.removeBody(body);
            }
            for (let mesh of ragdoll.meshes) {
                this.scene.remove(mesh);
            }
            for (let constraint of ragdoll.constraints) {
                this.world.removeConstraint(constraint);
            }
        }
        this.ragdolls = [];
        
        const bloodSplatters = document.querySelectorAll('.bloodSplatter');
        bloodSplatters.forEach(splatter => splatter.remove());
    }
}