// ============================================================
// Lava.js — Animated lava river with custom shader + particles
// ============================================================

import * as THREE from 'three';
import { WORLD } from '../constants.js';

const lavaVertexShader = `
  uniform float uTime;
  varying vec2 vUv;
  varying float vDisplacement;

  void main() {
    vUv = uv;
    vec3 pos = position;
    float wave1 = sin(pos.x * 1.5 + uTime * 0.8) * 0.3;
    float wave2 = sin(pos.y * 2.0 + uTime * 1.2) * 0.2;
    float wave3 = sin((pos.x + pos.y) * 1.0 + uTime * 0.5) * 0.15;
    pos.z += wave1 + wave2 + wave3;
    vDisplacement = wave1 + wave2 + wave3;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const lavaFragmentShader = `
  uniform float uTime;
  varying vec2 vUv;
  varying float vDisplacement;

  // Simple noise
  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  void main() {
    vec2 uv = vUv * 3.0;
    float n = noise(uv + uTime * 0.15);
    float n2 = noise(uv * 2.0 - uTime * 0.1);
    float pattern = n * 0.6 + n2 * 0.4;

    // Lava colors
    vec3 hot = vec3(1.0, 0.8, 0.1);     // Bright yellow
    vec3 warm = vec3(1.0, 0.3, 0.0);    // Orange
    vec3 cool = vec3(0.5, 0.05, 0.0);   // Dark red
    vec3 crust = vec3(0.15, 0.05, 0.02); // Dark crust

    vec3 color;
    if (pattern > 0.65) {
      color = mix(warm, hot, (pattern - 0.65) / 0.35);
    } else if (pattern > 0.4) {
      color = mix(cool, warm, (pattern - 0.4) / 0.25);
    } else {
      color = mix(crust, cool, pattern / 0.4);
    }

    // Emissive glow on bright areas
    float emissive = smoothstep(0.5, 0.8, pattern) * 2.0;
    color += color * emissive;

    // Displacement highlight
    color += vec3(0.2, 0.05, 0.0) * max(vDisplacement, 0.0);

    gl_FragColor = vec4(color, 0.95);
  }
`;

export class Lava {
  constructor(scene) {
    this.scene = scene;
    this.bubbles = [];
    this.time = 0;

    this._createLavaSurface();
    this._createBubbles();
    this._createGlowLights();
  }

  _createLavaSurface() {
    const geo = new THREE.PlaneGeometry(24, 120, 32, 64);
    this.lavaMaterial = new THREE.ShaderMaterial({
      vertexShader: lavaVertexShader,
      fragmentShader: lavaFragmentShader,
      uniforms: {
        uTime: { value: 0 }
      },
      transparent: true,
      side: THREE.DoubleSide
    });

    this.lavaMesh = new THREE.Mesh(geo, this.lavaMaterial);
    this.lavaMesh.rotation.x = -Math.PI / 2;
    this.lavaMesh.position.y = WORLD.LAVA_Y;
    this.lavaMesh.position.z = -30;
    this.scene.add(this.lavaMesh);
  }

  _createBubbles() {
    const bubbleGeo = new THREE.SphereGeometry(0.15, 8, 8);
    const bubbleMat = new THREE.MeshStandardMaterial({
      color: 0xff6600,
      emissive: 0xff3300,
      emissiveIntensity: 2,
      transparent: true,
      opacity: 0.8
    });

    for (let i = 0; i < 30; i++) {
      const bubble = new THREE.Mesh(bubbleGeo, bubbleMat.clone());
      this._resetBubble(bubble);
      this.scene.add(bubble);
      this.bubbles.push(bubble);
    }
  }

  _resetBubble(bubble) {
    bubble.position.set(
      (Math.random() - 0.5) * 16,
      WORLD.LAVA_Y + Math.random() * 0.5,
      -Math.random() * 60
    );
    bubble.userData.speed = 0.5 + Math.random() * 1.5;
    bubble.userData.maxY = WORLD.LAVA_Y + 1 + Math.random() * 2;
    bubble.scale.setScalar(0.3 + Math.random() * 0.7);
  }

  _createGlowLights() {
    this.lavaLights = [];
    const colors = [0xff4400, 0xff6600, 0xff2200];
    for (let i = 0; i < 5; i++) {
      const light = new THREE.PointLight(colors[i % colors.length], 2, 15);
      light.position.set(
        (Math.random() - 0.5) * 12,
        WORLD.LAVA_Y + 1,
        -i * 12
      );
      this.scene.add(light);
      this.lavaLights.push(light);
    }
  }

  update(dt) {
    this.time += dt;
    this.lavaMaterial.uniforms.uTime.value = this.time;

    // Animate bubbles
    for (const bubble of this.bubbles) {
      bubble.position.y += bubble.userData.speed * dt;
      bubble.material.opacity = 1 - (bubble.position.y - WORLD.LAVA_Y) /
        (bubble.userData.maxY - WORLD.LAVA_Y);

      if (bubble.position.y > bubble.userData.maxY) {
        this._resetBubble(bubble);
      }

      // Scroll with world
      bubble.position.z += WORLD.SCROLL_SPEED * dt;
      if (bubble.position.z > 10) {
        this._resetBubble(bubble);
      }
    }

    // Animate lava lights
    for (let i = 0; i < this.lavaLights.length; i++) {
      const light = this.lavaLights[i];
      light.intensity = 1.5 + Math.sin(this.time * 2 + i) * 0.8;
      light.position.z += WORLD.SCROLL_SPEED * dt;
      if (light.position.z > 10) {
        light.position.z -= 60;
        light.position.x = (Math.random() - 0.5) * 12;
      }
    }
  }

  dispose() {
    this.scene.remove(this.lavaMesh);
    this.lavaMesh.geometry.dispose();
    this.lavaMaterial.dispose();
    for (const b of this.bubbles) {
      this.scene.remove(b);
      b.geometry.dispose();
      b.material.dispose();
    }
    for (const l of this.lavaLights) {
      this.scene.remove(l);
    }
  }
}
