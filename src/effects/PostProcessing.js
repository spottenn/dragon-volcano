// ============================================================
// PostProcessing.js — Bloom, vignette, warm color grading, screen shake
// ============================================================

import * as THREE from 'three';

// Simple post-processing using a full-screen quad approach
// (avoiding import issues with Three.js addons in some Vite configs)

export class PostProcessing {
  constructor(renderer, scene, camera) {
    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;

    this.shakeIntensity = 0;
    this.shakeTimer = 0;
    this.originalCameraPos = new THREE.Vector3();

    // Create render targets
    const size = renderer.getSize(new THREE.Vector2());
    this.renderTarget = new THREE.WebGLRenderTarget(size.x, size.y, {
      format: THREE.RGBAFormat,
      type: THREE.HalfFloatType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter
    });

    // Bloom render target (lower res)
    this.bloomTarget = new THREE.WebGLRenderTarget(size.x / 2, size.y / 2, {
      format: THREE.RGBAFormat,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter
    });

    // Full-screen quad scene for compositing
    this.quadScene = new THREE.Scene();
    this.quadCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    this.compositeMaterial = new THREE.ShaderMaterial({
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D tDiffuse;
        uniform float uVignetteStrength;
        uniform float uWarmth;
        varying vec2 vUv;

        void main() {
          vec4 color = texture2D(tDiffuse, vUv);

          // Warm color grading
          color.r *= 1.0 + uWarmth * 0.15;
          color.g *= 1.0 + uWarmth * 0.05;
          color.b *= 1.0 - uWarmth * 0.1;

          // Simple bloom approximation - brighten bright areas
          float luminance = dot(color.rgb, vec3(0.299, 0.587, 0.114));
          float bloom = smoothstep(0.6, 1.0, luminance) * 0.3;
          color.rgb += bloom * color.rgb;

          // Vignette
          vec2 center = vUv - 0.5;
          float dist = length(center);
          float vignette = 1.0 - smoothstep(0.4, 0.9, dist) * uVignetteStrength;
          color.rgb *= vignette;

          // Slight saturation boost
          float gray = dot(color.rgb, vec3(0.299, 0.587, 0.114));
          color.rgb = mix(vec3(gray), color.rgb, 1.15);

          gl_FragColor = color;
        }
      `,
      uniforms: {
        tDiffuse: { value: null },
        uVignetteStrength: { value: 0.5 },
        uWarmth: { value: 0.6 }
      }
    });

    const quadGeo = new THREE.PlaneGeometry(2, 2);
    this.quad = new THREE.Mesh(quadGeo, this.compositeMaterial);
    this.quadScene.add(this.quad);
  }

  shake(intensity = 0.3, duration = 0.2) {
    this.shakeIntensity = intensity;
    this.shakeTimer = duration;
    this.originalCameraPos.copy(this.camera.position);
  }

  resize(width, height) {
    this.renderTarget.setSize(width, height);
    this.bloomTarget.setSize(width / 2, height / 2);
  }

  render(dt) {
    // Screen shake
    if (this.shakeTimer > 0) {
      this.shakeTimer -= dt;
      const shake = this.shakeIntensity * (this.shakeTimer / 0.2);
      this.camera.position.x = this.originalCameraPos.x + (Math.random() - 0.5) * shake;
      this.camera.position.y = this.originalCameraPos.y + (Math.random() - 0.5) * shake;
      if (this.shakeTimer <= 0) {
        this.camera.position.copy(this.originalCameraPos);
      }
    }

    // Render scene to texture
    this.renderer.setRenderTarget(this.renderTarget);
    this.renderer.render(this.scene, this.camera);
    this.renderer.setRenderTarget(null);

    // Composite with post-processing
    this.compositeMaterial.uniforms.tDiffuse.value = this.renderTarget.texture;
    this.renderer.render(this.quadScene, this.quadCamera);
  }

  dispose() {
    this.renderTarget.dispose();
    this.bloomTarget.dispose();
    this.compositeMaterial.dispose();
    this.quad.geometry.dispose();
  }
}
