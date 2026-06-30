/**
 * AI TOOLDEX - VIRTUALIZED THREE.JS 3D CARD VISUALIZER
 */

class ThreeCardsManager {
  constructor() {
    this.container = document.getElementById("canvas-container");
    this.cardsData = [];
    this.cardMeshes = {}; // Map of index -> Card Group
    this.activeIndex = 0;
    
    // Mouse interaction states
    this.mouse = new THREE.Vector2();
    this.targetMouse = new THREE.Vector2();
    this.isDragging = false;
    this.startX = 0;
    this.scrollOffset = 0;
    this.targetScrollOffset = 0;
    
    this.spacing = 3.5;
    
    this.initThree();
    this.initLights();
    this.initParticles();
    this.animate();
    
    window.ThreeCardsManager = this;
    this.setupEvents();
  }

  initThree() {
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0xeef2f7, 0.015);
    
    this.camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    this.camera.position.z = 8;
    
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.container.appendChild(this.renderer.domElement);
  }

  initLights() {
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
    this.scene.add(ambientLight);
    
    this.dirLight = new THREE.DirectionalLight(0xffffff, 0.95);
    this.dirLight.position.set(5, 8, 5);
    this.dirLight.castShadow = true;
    this.scene.add(this.dirLight);
    
    this.pointLight = new THREE.PointLight(0x00a2f9, 3.5, 12);
    this.pointLight.position.set(0, 0, 3.5);
    this.scene.add(this.pointLight);
  }

  initParticles() {
    const particleCount = 120;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    
    for (let i = 0; i < particleCount * 3; i += 3) {
      positions[i] = (Math.random() - 0.5) * 16;
      positions[i + 1] = (Math.random() - 0.5) * 12;
      positions[i + 2] = (Math.random() - 0.5) * 8;
    }
    
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    
    const canvas = document.createElement('canvas');
    canvas.width = 16;
    canvas.height = 16;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(8, 8, 0, 8, 8, 8);
    grad.addColorStop(0, 'rgba(0, 162, 249, 0.8)');
    grad.addColorStop(1, 'rgba(0, 162, 249, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 16, 16);
    
    const texture = new THREE.CanvasTexture(canvas);
    
    const material = new THREE.PointsMaterial({
      size: 0.12,
      map: texture,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.5
    });
    
    this.particles = new THREE.Points(geometry, material);
    this.scene.add(this.particles);
  }

  setCardsData(data) {
    this.cardsData = data;
    this.clearAllMeshes();
    this.activeIndex = 0;
    this.scrollOffset = 0;
    this.targetScrollOffset = 0;
    this.updateVirtualizedWindow(0);
  }

  clearAllMeshes() {
    Object.keys(this.cardMeshes).forEach(idx => {
      this.disposeCardMesh(idx);
    });
    this.cardMeshes = {};
  }

  disposeCardMesh(index) {
    const group = this.cardMeshes[index];
    if (!group) return;
    
    this.scene.remove(group);
    
    group.traverse(child => {
      if (child.isMesh) {
        child.geometry.dispose();
        if (child.material) {
          if (Array.isArray(child.material)) {
            child.material.forEach(m => {
              if (m.map) m.map.dispose();
              m.dispose();
            });
          } else {
            if (child.material.map) child.material.map.dispose();
            child.material.dispose();
          }
        }
      }
    });
    
    delete this.cardMeshes[index];
  }

  updateVirtualizedWindow(centerIndex) {
    if (this.cardsData.length === 0) return;
    
    // We maintain a sliding window of centerIndex +/- 2 cards (total 5 cards loaded in memory)
    const windowSize = 2;
    const start = Math.max(0, centerIndex - windowSize);
    const end = Math.min(this.cardsData.length - 1, centerIndex + windowSize);
    
    const visibleIndices = new Set();
    for (let i = start; i <= end; i++) {
      visibleIndices.add(i);
    }
    
    // 1. Dispose of meshes that fell out of the window
    Object.keys(this.cardMeshes).forEach(idxStr => {
      const idx = parseInt(idxStr, 10);
      if (!visibleIndices.has(idx)) {
        this.disposeCardMesh(idx);
      }
    });
    
    // 2. Build meshes that just entered the window
    visibleIndices.forEach(idx => {
      if (!this.cardMeshes[idx]) {
        this.buildCardMesh(idx);
      }
    });
  }

  buildCardMesh(idx) {
    const tool = this.cardsData[idx];
    const frontTexture = this.generateCardFrontTexture(tool);
    const backTexture = this.generateCardBackTexture(tool);
    
    const frontMat = new THREE.MeshStandardMaterial({
      map: frontTexture,
      roughness: 0.15,
      metalness: 0.05,
      side: THREE.FrontSide
    });
    
    const backMat = new THREE.MeshStandardMaterial({
      map: backTexture,
      roughness: 0.3,
      metalness: 0.1,
      side: THREE.FrontSide
    });
    
    const geom = new THREE.PlaneGeometry(2.2, 3.1);
    const cardGroup = new THREE.Group();
    
    const frontMesh = new THREE.Mesh(geom, frontMat);
    frontMesh.castShadow = true;
    frontMesh.receiveShadow = true;
    cardGroup.add(frontMesh);
    
    const backMesh = new THREE.Mesh(geom, backMat);
    backMesh.rotation.y = Math.PI;
    backMesh.position.z = -0.005;
    cardGroup.add(backMesh);
    
    cardGroup.position.x = idx * this.spacing;
    cardGroup.position.y = 0;
    cardGroup.position.z = 0;
    
    cardGroup.userData = {
      index: idx,
      toolId: tool.id,
      initialX: idx * this.spacing
    };
    
    this.scene.add(cardGroup);
    this.cardMeshes[idx] = cardGroup;
  }

  generateCardFrontTexture(tool) {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 720;
    const ctx = canvas.getContext("2d");
    
    const w = canvas.width;
    const h = canvas.height;
    
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);
    
    const catCol = tool.color || "#dc0a2d";
    ctx.strokeStyle = catCol;
    ctx.lineWidth = 14;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    
    ctx.strokeStyle = "rgba(0, 0, 0, 0.05)";
    ctx.lineWidth = 2;
    ctx.strokeRect(22, 22, w - 44, h - 44);
    
    ctx.fillStyle = "rgba(0, 0, 0, 0.02)";
    for (let x = 40; x < w - 40; x += 24) {
      for (let y = 40; y < 180; y += 24) {
        ctx.beginPath();
        ctx.arc(x, y, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    
    ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
    ctx.font = "bold 24px 'Space Grotesk'";
    ctx.fillText(tool.number, 44, 64);
    
    ctx.fillStyle = "#111827";
    ctx.font = "bold 38px 'Space Grotesk'";
    ctx.fillText(tool.name, 44, 114);
    
    ctx.fillStyle = catCol;
    const badgeText = tool.task.toUpperCase();
    ctx.font = "bold 15px 'Space Grotesk'";
    const textWidth = ctx.measureText(badgeText).width;
    
    ctx.beginPath();
    ctx.roundRect(44, 136, textWidth + 24, 30, 6);
    ctx.fill();
    
    ctx.fillStyle = "#ffffff";
    ctx.fillText(badgeText, 56, 156);
    
    // Illustration Panel
    const drawIllustration = (x, y, cw, ch) => {
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(x, y, cw, ch, 12);
      ctx.clip();
      
      const grad = ctx.createLinearGradient(x, y, x + cw, y + ch);
      grad.addColorStop(0, "#1f2937");
      grad.addColorStop(1, "#111827");
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, cw, ch);
      
      ctx.strokeStyle = "rgba(255, 255, 255, 0.05)";
      ctx.lineWidth = 1;
      for (let i = x; i < x + cw; i += 30) {
        ctx.beginPath(); ctx.moveTo(i, y); ctx.lineTo(i, y + ch); ctx.stroke();
      }
      
      ctx.strokeStyle = catCol;
      ctx.lineWidth = 3.5;
      ctx.shadowBlur = 12;
      ctx.shadowColor = catCol;
      
      const cx = x + cw/2;
      const cy = y + ch/2;
      
      if (tool.task.includes("Writing")) {
        ctx.beginPath();
        ctx.arc(cx - 20, cy, 35, 0, Math.PI * 1.6);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx + 20, cy, 35, Math.PI * 0.6, Math.PI * 2.2);
        ctx.stroke();
      } else if (tool.task.includes("Coding")) {
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const angle = (i * Math.PI) / 3;
          ctx.lineTo(cx + Math.cos(angle) * 45, cy + Math.sin(angle) * 45);
        }
        ctx.closePath();
        ctx.stroke();
        
        ctx.fillStyle = catCol;
        ctx.shadowBlur = 0;
        ctx.font = "bold 26px 'Space Grotesk'";
        ctx.fillText("</>", cx - 18, cy + 9);
      } else if (tool.task.includes("Image") || tool.task.includes("Drawing") || tool.task.includes("Design")) {
        ctx.beginPath();
        ctx.arc(cx, cy, 40, 0, Math.PI*2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx, cy, 20, 0, Math.PI*2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx + 15, cy - 15, 8, 0, Math.PI*2);
        ctx.fillStyle = catCol;
        ctx.fill();
      } else if (tool.task.includes("Video")) {
        ctx.beginPath();
        ctx.moveTo(cx - 30, cy - 20);
        ctx.lineTo(cx + 30, cy);
        ctx.lineTo(cx - 30, cy + 20);
        ctx.closePath();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx, cy, 50, 0, Math.PI * 2);
        ctx.stroke();
      } else if (tool.task.includes("Research") || tool.task.includes("Search")) {
        ctx.beginPath();
        ctx.arc(cx, cy, 45, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx, cy, 25, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx - 50, cy); ctx.lineTo(cx + 50, cy);
        ctx.moveTo(cx, cy - 50); ctx.lineTo(cx, cy + 50);
        ctx.stroke();
      } else if (tool.task.includes("Audio") || tool.task.includes("Voice") || tool.task.includes("Music")) {
        ctx.beginPath();
        ctx.arc(cx - 15, cy + 10, 15, 0, Math.PI * 2);
        ctx.fillStyle = catCol;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(cx + 15, cy + 5, 12, 0, Math.PI * 2);
        ctx.fillStyle = catCol;
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(cx - 15, cy + 10);
        ctx.lineTo(cx - 15, cy - 35);
        ctx.lineTo(cx + 15, cy - 40);
        ctx.lineTo(cx + 15, cy + 5);
        ctx.strokeStyle = catCol;
        ctx.lineWidth = 6;
        ctx.stroke();
      } else if (tool.task.includes("Data")) {
        ctx.beginPath();
        ctx.moveTo(cx - 40, cy + 30);
        ctx.lineTo(cx + 40, cy + 30);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx - 30, cy + 30); ctx.lineTo(cx - 30, cy - 10);
        ctx.moveTo(cx - 10, cy + 30); ctx.lineTo(cx - 10, cy - 30);
        ctx.moveTo(cx + 10, cy + 30); ctx.lineTo(cx + 10, cy + 5);
        ctx.moveTo(cx + 30, cy + 30); ctx.lineTo(cx + 30, cy - 20);
        ctx.stroke();
      } else if (tool.task.includes("Productivity") || tool.task.includes("Presentation") || tool.task.includes("Meeting") || tool.task.includes("Automation")) {
        ctx.beginPath();
        ctx.arc(cx, cy, 40, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx - 15, cy + 5);
        ctx.lineTo(cx - 5, cy + 15);
        ctx.lineTo(cx + 20, cy - 15);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(cx, cy, 40, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx, cy, 20, 0, Math.PI * 2);
        ctx.stroke();
      }
      
      ctx.restore();
    };
    
    drawIllustration(44, 200, w - 88, 360);
    
    ctx.fillStyle = "rgba(0, 0, 0, 0.4)";
    ctx.font = "bold 13px 'Space Grotesk'";
    ctx.fillText("FOUNDING COMPANY", 44, 595);
    ctx.fillText("PRICING SYSTEM", 284, 595);
    
    ctx.fillStyle = "#111827";
    ctx.font = "bold 18px 'Space Grotesk'";
    ctx.fillText(tool.company.toUpperCase(), 44, 625);
    ctx.fillText(tool.pricing.toUpperCase(), 284, 625);
    
    ctx.fillStyle = "rgba(0, 0, 0, 0.25)";
    ctx.font = "12px 'Inter'";
    ctx.fillText("TDX OFFICIAL COLLECTIBLE CARD", 44, 675);
    
    return new THREE.CanvasTexture(canvas);
  }

  generateCardBackTexture(tool) {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 720;
    const ctx = canvas.getContext("2d");
    
    const w = canvas.width;
    const h = canvas.height;
    
    ctx.fillStyle = "#dc0a2d";
    ctx.fillRect(0, 0, w, h);
    
    ctx.strokeStyle = "#111827";
    ctx.lineWidth = 14;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    
    ctx.fillStyle = "#111827";
    ctx.fillRect(10, h / 2 - 20, w - 20, 40);
    
    const cx = w / 2;
    const cy = h / 2;
    
    ctx.beginPath();
    ctx.arc(cx, cy, 75, 0, Math.PI * 2);
    ctx.fillStyle = "#111827";
    ctx.fill();
    
    ctx.beginPath();
    ctx.arc(cx, cy, 55, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    
    ctx.beginPath();
    ctx.arc(cx, cy, 25, 0, Math.PI * 2);
    ctx.fillStyle = "#dc0a2d";
    ctx.fill();
    
    ctx.beginPath();
    ctx.arc(cx - 10, cy - 10, 6, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    
    ctx.fillStyle = "rgba(255, 255, 255, 0.4)";
    ctx.font = "bold 15px 'Space Grotesk'";
    ctx.textAlign = "center";
    ctx.fillText("AI TOOLDEX SYSTEM", cx, h - 80);
    
    return new THREE.CanvasTexture(canvas);
  }

  setupEvents() {
    window.addEventListener("resize", () => this.onResize());
    
    this.container.addEventListener("mousedown", (e) => {
      this.isDragging = true;
      this.startX = e.clientX;
    });
    
    window.addEventListener("mouseup", () => {
      if (this.isDragging) {
        this.isDragging = false;
        const snapIndex = Math.round(this.targetScrollOffset / this.spacing);
        this.goToIndex(snapIndex);
        
        if (window.App && this.cardsData[this.activeIndex]) {
          window.App.currentToolIndex = this.activeIndex;
          window.App.selectTool(this.cardsData[this.activeIndex]);
          window.App.updateIndexOverlay(this.cardsData.length);
        }
      }
    });
    
    this.container.addEventListener("mousemove", (e) => {
      const rect = this.container.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      
      this.targetMouse.set(x, y);
      
      if (this.isDragging) {
        const deltaX = e.clientX - this.startX;
        this.startX = e.clientX;
        
        this.targetScrollOffset -= (deltaX * 0.008);
        const maxOffset = (this.cardsData.length - 1) * this.spacing;
        this.targetScrollOffset = Math.max(0, Math.min(maxOffset, this.targetScrollOffset));
      }
    });

    this.container.addEventListener("touchstart", (e) => {
      this.isDragging = true;
      this.startX = e.touches[0].clientX;
    });

    window.addEventListener("touchend", () => {
      if (this.isDragging) {
        this.isDragging = false;
        const snapIndex = Math.round(this.targetScrollOffset / this.spacing);
        this.goToIndex(snapIndex);
        
        if (window.App && this.cardsData[this.activeIndex]) {
          window.App.currentToolIndex = this.activeIndex;
          window.App.selectTool(this.cardsData[this.activeIndex]);
          window.App.updateIndexOverlay(this.cardsData.length);
        }
      }
    });

    this.container.addEventListener("touchmove", (e) => {
      if (this.isDragging) {
        const deltaX = e.touches[0].clientX - this.startX;
        this.startX = e.touches[0].clientX;
        this.targetScrollOffset -= (deltaX * 0.015);
        const maxOffset = (this.cardsData.length - 1) * this.spacing;
        this.targetScrollOffset = Math.max(0, Math.min(maxOffset, this.targetScrollOffset));
      }
    });
  }

  goToIndex(index) {
    if (this.cardsData.length === 0) return;
    this.activeIndex = Math.max(0, Math.min(this.cardsData.length - 1, index));
    this.targetScrollOffset = this.activeIndex * this.spacing;
    
    // Ensure the virtualized window is updated immediately on explicit jumps
    this.updateVirtualizedWindow(this.activeIndex);
  }

  onResize() {
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  animate() {
    requestAnimationFrame(() => this.animate());
    
    this.scrollOffset += (this.targetScrollOffset - this.scrollOffset) * 0.1;
    
    // Check if scroll index changed during animations to load new virtual cards
    const currentVirtualIdx = Math.round(this.scrollOffset / this.spacing);
    this.updateVirtualizedWindow(currentVirtualIdx);
    
    this.mouse.x += (this.targetMouse.x - this.mouse.x) * 0.05;
    this.mouse.y += (this.targetMouse.y - this.mouse.y) * 0.05;
    
    this.pointLight.position.x = this.mouse.x * 4;
    this.pointLight.position.y = this.mouse.y * 3;
    
    // Update active meshes in our virtual dictionary
    Object.keys(this.cardMeshes).forEach(idxStr => {
      const idx = parseInt(idxStr, 10);
      const card = this.cardMeshes[idx];
      if (!card) return;
      
      const posX = card.userData.initialX - this.scrollOffset;
      card.position.x = posX;
      
      const distFromCenter = Math.abs(posX);
      card.position.z = -distFromCenter * 0.25;
      
      if (idx === this.activeIndex) {
        card.rotation.y = (this.mouse.x * 0.25);
        card.rotation.x = -(this.mouse.y * 0.25);
        card.position.z += 0.2;
      } else {
        card.rotation.y = (posX > 0 ? -0.25 : 0.25);
        card.rotation.x = 0;
      }
      
      card.position.y = Math.sin(Date.now() * 0.0015 + idx) * 0.05;
    });
    
    if (this.particles) {
      this.particles.rotation.y = Date.now() * 0.00005;
      this.particles.rotation.x = Date.now() * 0.00002;
    }
    
    this.renderer.render(this.scene, this.camera);
  }
}

window.addEventListener("DOMContentLoaded", () => {
  new ThreeCardsManager();
});
