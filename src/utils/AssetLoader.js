// ============================================================
// AssetLoader.js — Preloader with progress tracking
// ============================================================

export class AssetLoader {
  constructor() {
    this.totalItems = 0;
    this.loadedItems = 0;
    this.onProgress = null;
  }

  setProgressCallback(cb) {
    this.onProgress = cb;
  }

  reportProgress() {
    if (this.onProgress && this.totalItems > 0) {
      this.onProgress(this.loadedItems / this.totalItems);
    }
  }

  async loadAll() {
    // We use procedural assets, so simulate loading
    this.totalItems = 10;
    for (let i = 0; i < this.totalItems; i++) {
      await new Promise(r => setTimeout(r, 80));
      this.loadedItems++;
      this.reportProgress();
    }
  }
}
