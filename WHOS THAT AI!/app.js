/**
 * AI TOOLDEX - APPLICATION CORE LOGIC (100 UNIQUE RECORDS LIGHT retro EDITION)
 */

class TooldexApp {
  constructor() {
    this.rawTools = [];
    this.tools = [];
    this.currentToolIndex = 0;
    this.selectedTool = null;
    this.searchQuery = "";
    this.activeCategory = "all";
    
    // UI elements
    this.searchInput = document.getElementById("search-input");
    this.clearSearchBtn = document.getElementById("clear-search-btn");
    this.scannerText = document.getElementById("scanner-text");
    this.progressText = document.getElementById("progress-text");
    this.progressBarFill = document.getElementById("progress-bar-fill");
    this.matchStrength = document.getElementById("match-strength");
    this.categoryFiltersContainer = document.getElementById("category-filters-container");
    this.currentIndexDisplay = document.getElementById("current-index-display");
    this.totalCountDisplay = document.getElementById("total-count-display");
    
    // Right panel details
    this.noSelectionView = document.getElementById("no-selection-view");
    this.profileDetailsView = document.getElementById("profile-details-view");
    this.profileNum = document.getElementById("profile-num");
    this.profileName = document.getElementById("profile-name");
    this.profileCategory = document.getElementById("profile-category");
    this.profilePricing = document.getElementById("profile-pricing");
    this.profileCompany = document.getElementById("profile-company");
    this.profileLink = document.getElementById("profile-link");
    this.promptTemplateText = document.getElementById("prompt-template-text");
    this.copyPromptBtn = document.getElementById("copy-prompt-btn");
    this.profileTips = document.getElementById("profile-tips");
    this.profileAlternatives = document.getElementById("profile-alternatives");
    
    this.activePromptTab = "template"; // template, beg, adv
    
    this.init();
  }

  async init() {
    try {
      this.updateScanner("LOADING SYSTEM DATABASE...", true);
      
      const response = await fetch("ai_tools_data.json");
      if (!response.ok) throw new Error("Failed to load tools database");
      this.rawTools = await response.json();
      
      this.processDataset();
      this.setupEventListeners();
      this.renderCategoryFilters();
      
      const checkThreeReady = () => {
        if (window.ThreeCardsManager) {
          this.performSearch();
          this.updateScanner("RADAR: SYSTEM ONLINE", false);
        } else {
          setTimeout(checkThreeReady, 50);
        }
      };
      checkThreeReady();
      
    } catch (err) {
      console.error(err);
      this.updateScanner("ERROR LOADING DATABASE", false);
    }
  }

  processDataset() {
    // Category mapping colors
    const categoryColors = {
      "Writing": "var(--color-writing)",
      "Coding": "var(--color-coding)",
      "Drawing": "var(--color-image)",
      "Image Generation": "var(--color-image)",
      "Video Generation": "var(--color-video)",
      "Research": "var(--color-research)",
      "Automation": "var(--color-automation)",
      "Presentation": "var(--color-productivity)",
      "Voice": "var(--color-productivity)",
      "Music": "var(--color-productivity)",
      "Design": "var(--color-image)",
      "Meeting Notes": "var(--color-productivity)",
      "Transcription": "var(--color-productivity)",
      "Search": "var(--color-research)",
      
      // New categories
      "Writing & Text Generation": "var(--color-writing-text)",
      "Coding & Development": "var(--color-coding-dev)",
      "Image Generation & Art": "var(--color-image-art)",
      "Video Generation & Editing": "var(--color-video-editing)",
      "Audio & Voice Synthesis": "var(--color-audio-voice)",
      "Music & Audio Production": "var(--color-music-audio)",
      "Research & Search": "var(--color-research-search)",
      "Data & Analytics": "var(--color-data-analytics)",
      "Productivity & Presentations": "var(--color-productivity-pres)",
      "Design, UI/UX & 3D": "var(--color-design-ui)"
    };

    // Deterministic stats generator using record index and tool name
    const generateStats = (name, index) => {
      let hash = index;
      for (let i = 0; i < name.length; i++) {
        hash = name.charCodeAt(i) + ((hash << 5) - hash);
      }
      const getStatVal = (offset, min = 70, max = 98) => {
        const val = Math.abs((hash + offset) % (max - min + 1)) + min;
        return val;
      };

      return {
        easeOfUse: getStatVal(10, 75, 96),
        power: getStatVal(20, 80, 98),
        creativity: getStatVal(30, 60, 99),
        speed: getStatVal(40, 72, 98),
        affordability: getStatVal(50, 65, 95),
        beginnerFriendly: getStatVal(60, 70, 97),
        flexibility: getStatVal(70, 75, 98),
        accuracy: getStatVal(80, 80, 97)
      };
    };

    const trainerTips = {
      "ChatGPT": [
        "Best Practices: Use clear, step-by-step reasoning prompts ('think step-by-step') for logic tasks.",
        "Common Mistakes: Believing factual assertions blindly without verifying sources.",
        "Hidden Features: Custom Instructions let you set persistent identity constraints."
      ],
      "Claude": [
        "Best Practices: Excellent at code refactoring and long-document analysis. Paste entire documents directly.",
        "Common Mistakes: Setting too short a context for highly detailed coding tasks.",
        "Hidden Features: Projects feature lets you create custom collections of documents and prompts."
      ],
      "Perplexity": [
        "Best Practices: Use the 'Focus' switch to narrow search spaces (e.g. Academic, Writing, YouTube).",
        "Common Mistakes: Not checking the actual citation links for deep research projects.",
        "Hidden Features: Pro Search mode solves problems iteratively using reasoning chains."
      ],
      "GitHub Copilot": [
        "Best Practices: Write meaningful function signatures and comments to guide the model suggestions.",
        "Common Mistakes: Accepting auto-completes too quickly without reviewing lines of code.",
        "Hidden Features: Use Copilot Chat inside terminal to fix command line issues instantly."
      ],
      "Cursor": [
        "Best Practices: Use Cmd+K for in-place generation and Cmd+L to chat with your codebase.",
        "Common Mistakes: Forgetting to reference files specifically using the '@' symbol.",
        "Hidden Features: Composer mode (Cmd+I) edits multiple files simultaneously."
      ],
      "Midjourney": [
        "Best Practices: Use the '--v 6' flag for photorealism and include lighting directions (e.g. 'cinematic lighting').",
        "Common Mistakes: Overloading prompts with hundreds of chaotic adjectives.",
        "Hidden Features: Use the '/blend' command to merge two visual style references instantly."
      ],
      "DALL·E": [
        "Best Practices: Combine multiple style keywords like 'isometric 3D' or 'claymation style'.",
        "Common Mistakes: Requesting text rendering with complex paragraphs.",
        "Hidden Features: Built-in editor allows editing specific regions of the canvas."
      ],
      "Ideogram": [
        "Best Practices: Perfect for posters and text integration. Specify font styles in quotes.",
        "Common Mistakes: Using short prompts without setting aspect ratios explicitly.",
        "Hidden Features: 'Magic Prompt' automatically enriches basic input descriptions."
      ],
      "Runway": [
        "Best Practices: Use motion brush to animate only specific objects inside static images.",
        "Common Mistakes: Requesting extreme human movements or action sequences.",
        "Hidden Features: Director Mode provides 3D camera pan, tilt, zoom controls."
      ],
      "Pika": [
        "Best Practices: Type simple text prompts with explicit camera direction actions (e.g. '-camera zoom in').",
        "Common Mistakes: Generating videos from scratch rather than starting with a base image.",
        "Hidden Features: Sound effects generator adds realistic audio matching the video."
      ],
      "Gamma": [
        "Best Practices: Let AI build the outline first, edit card counts before generation.",
        "Common Mistakes: Accepting standard templates without adjusting theme fonts.",
        "Hidden Features: One-click export directly to PPTX format."
      ],
      "Beautiful.ai": [
        "Best Practices: Rely on the smart layouts instead of placing text blocks manually.",
        "Common Mistakes: Fighting the template layout system by stacking custom elements.",
        "Hidden Features: 'Design AI' will adjust color balances dynamically."
      ],
      "ElevenLabs": [
        "Best Practices: Adjust stability and clarity sliders for optimal human-like breaths.",
        "Common Mistakes: Uploading noisy voice models for voice cloning.",
        "Hidden Features: Sound effects generator creates foley audio from text descriptions."
      ],
      "Suno": [
        "Best Practices: Use 'Custom Mode' to input structured lyrics with brackets for song parts like [Chorus].",
        "Common Mistakes: Creating overly long tracks directly instead of extending shorter builds.",
        "Hidden Features: Remix feature allows changing genres while preserving vocals."
      ],
      "Udio": [
        "Best Practices: Write custom descriptor tags in standard music format (e.g. '80s synth-pop, female vocals').",
        "Common Mistakes: Extending tracks with incompatible audio settings.",
        "Hidden Features: Audio inpainting tool updates precise segments of track audio."
      ],
      "Canva AI": [
        "Best Practices: Use Magic Design for instantly formatted marketing graphics.",
        "Common Mistakes: Applying layouts onto low-resolution image canvases.",
        "Hidden Features: Magic Eraser deletes unwanted background subjects in seconds."
      ],
      "Zapier AI": [
        "Best Practices: Describe integrations in plain language: 'Send emails when sheets update'.",
        "Common Mistakes: Setting up multi-step loops without test-running individual components.",
        "Hidden Features: Built-in AI steps translate, summarize, or score variables dynamically."
      ],
      "Otter": [
        "Best Practices: Sync calendar for automatic meeting joining and summarization.",
        "Common Mistakes: Muting microphone before Otter has calibrated ambient sounds.",
        "Hidden Features: 'Otter Chat' queries transcripts across multiple meetings."
      ],
      "Whisper": [
        "Best Practices: Use Whisper-large model for multilingual audio transcriptions.",
        "Common Mistakes: Expecting transcription accuracy from extremely fast audio overlays.",
        "Hidden Features: Temperature configuration changes creativity in phrasing."
      ],
      "Gemini": [
        "Best Practices: Use the 'Google It' double-check button to verify statements with web searches.",
        "Common Mistakes: Forgetting that Google workspace extensions read docs/drive.",
        "Hidden Features: Direct integration with Google Maps, Flights, and YouTube."
      ]
    };

    // Load all 100 records directly as distinct Pokédex entries!
    this.tools = this.rawTools.map((item, idx) => {
      const name = item["AI Tool"] ? item["AI Tool"].trim() : "Unknown Tool";
      const task = item["Task"] ? item["Task"].trim() : "General";
      const company = item["Founding Company"] ? item["Founding Company"].trim() : "Unknown";
      const pricing = item["Free or Not"] ? item["Free or Not"].trim() : "Freemium";
      const link = item["Link"] ? item["Link"].trim() : "#";
      const template = item["Prompt Template"] ? item["Prompt Template"].trim() : "";
      
      const numStr = String(idx + 1).padStart(3, '0');
      const stats = generateStats(name, idx);
      
      const tips = trainerTips[name] || [
        "Best Practices: Be specific, clear, and provide context inside your query.",
        "Common Mistakes: Writing too short prompts with missing details.",
        "Hidden Features: Multi-turn chat enables refining outcomes."
      ];

      return {
        id: `${name.toLowerCase().replace(/\s+/g, '-')}-${idx + 1}`,
        number: `#${numStr}`,
        name: name,
        task: task,
        company: company,
        pricing: pricing,
        link: link,
        template: template,
        color: categoryColors[task] || "var(--color-productivity)",
        stats: stats,
        tips: tips
      };
    });

    this.totalCountDisplay.textContent = String(this.tools.length).padStart(2, '0');
  }

  setupEventListeners() {
    this.searchInput.addEventListener("input", (e) => {
      this.searchQuery = e.target.value;
      if (this.searchQuery) {
        this.clearSearchBtn.style.display = "block";
        // Reset category filter to "all" to allow global query matching
        this.activeCategory = "all";
        document.querySelectorAll(".filter-btn").forEach(btn => {
          if (btn.dataset.category === "all") btn.classList.add("active");
          else btn.classList.remove("active");
        });
      } else {
        this.clearSearchBtn.style.display = "none";
      }
      this.performSearch();
    });

    this.clearSearchBtn.addEventListener("click", () => {
      this.searchInput.value = "";
      this.searchQuery = "";
      this.clearSearchBtn.style.display = "none";
      this.performSearch();
    });

    // Arrow Nav Overlay
    document.getElementById("prev-card-btn").addEventListener("click", () => {
      this.navigateCards(-1);
    });

    document.getElementById("next-card-btn").addEventListener("click", () => {
      this.navigateCards(1);
    });

    // Prompt Tab buttons
    const tabButtons = document.querySelectorAll(".tab-btn");
    tabButtons.forEach(btn => {
      btn.addEventListener("click", (e) => {
        tabButtons.forEach(b => b.classList.remove("active"));
        e.target.classList.add("active");
        this.activePromptTab = e.target.dataset.level;
        this.updatePromptDisplay();
      });
    });

    // Copy Prompt Button
    this.copyPromptBtn.addEventListener("click", () => {
      const text = this.promptTemplateText.textContent;
      navigator.clipboard.writeText(text).then(() => {
        const originalText = this.copyPromptBtn.textContent;
        this.copyPromptBtn.textContent = "Copied!";
        this.copyPromptBtn.style.backgroundColor = "var(--pokedex-green)";
        setTimeout(() => {
          this.copyPromptBtn.textContent = originalText;
          this.copyPromptBtn.style.backgroundColor = "";
        }, 1500);
      });
    });
  }

  renderCategoryFilters() {
    const categories = ["all", ...new Set(this.tools.map(t => t.task))];
    
    this.categoryFiltersContainer.innerHTML = "";
    
    categories.forEach(cat => {
      const btn = document.createElement("button");
      btn.className = `filter-btn ${cat === this.activeCategory ? 'active' : ''}`;
      btn.dataset.category = cat;
      
      const label = cat === "all" ? "ALL REGIONS" : cat.toUpperCase();
      const count = cat === "all" ? this.tools.length : this.tools.filter(t => t.task === cat).length;
      
      let indicatorColor = "var(--pokedex-blue)";
      if (cat !== "all") {
        const dummyTool = this.tools.find(t => t.task === cat);
        if (dummyTool) indicatorColor = dummyTool.color;
      }

      btn.innerHTML = `
        <div class="cat-label-wrap">
          <span class="cat-indicator" style="background-color: ${indicatorColor}"></span>
          <span>${label}</span>
        </div>
        <span class="cat-count">${count}</span>
      `;
      
      btn.addEventListener("click", () => {
        // Clear search query on category button click to prevent empty list
        this.searchInput.value = "";
        this.searchQuery = "";
        this.clearSearchBtn.style.display = "none";
        
        document.querySelectorAll(".filter-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        this.activeCategory = cat;
        this.performSearch();
      });

      this.categoryFiltersContainer.appendChild(btn);
    });
  }

  updateScanner(text, isScanning = false) {
    this.scannerText.textContent = text;
    const dot = document.querySelector(".status-dot");
    if (dot) {
      if (isScanning) {
        dot.classList.add("pulsing");
        dot.style.backgroundColor = "var(--pokedex-yellow)";
      } else {
        dot.classList.remove("pulsing");
        dot.style.backgroundColor = "var(--pokedex-green)";
      }
    }
  }

  performSearch() {
    this.updateScanner("SCANNING RADAR...", true);
    
    let matched = this.tools;

    // Apply category filter
    if (this.activeCategory !== "all") {
      matched = matched.filter(t => t.task === this.activeCategory);
    }

    // Apply text search
    if (this.searchQuery.trim() !== "") {
      const query = this.searchQuery.toLowerCase();
      
      matched = matched.map(tool => {
        let score = 0;
        
        if (tool.name.toLowerCase() === query) score += 100;
        else if (tool.name.toLowerCase().includes(query)) score += 60;
        
        if (tool.company.toLowerCase().includes(query)) score += 30;
        
        if (tool.task.toLowerCase().includes(query)) score += 40;
        
        if (tool.template.toLowerCase().includes(query)) score += 20;

        return { ...tool, matchScore: score };
      });

      matched = matched.filter(t => t.matchScore > 0);
      matched.sort((a, b) => b.matchScore - a.matchScore);
    } else {
      matched = matched.map(t => ({ ...t, matchScore: 100 }));
    }

    const matchedCount = matched.length;
    
    if (matchedCount > 0) {
      this.updateScanner(`FOUND ${matchedCount} MATCHES`, false);
      this.matchStrength.textContent = matched[0] ? `${Math.round(matched[0].matchScore)}%` : "--%";
    } else {
      this.updateScanner("NO ENTRIES MATCHED", false);
      this.matchStrength.textContent = "0%";
    }

    // Update Progress Bar
    const totalDiscovered = matchedCount;
    this.progressText.textContent = `${totalDiscovered} / ${this.tools.length}`;
    const percentDiscovered = (totalDiscovered / this.tools.length) * 100;
    this.progressBarFill.style.width = `${percentDiscovered}%`;

    // Signal to Three.js to render these matched cards
    if (window.ThreeCardsManager) {
      window.ThreeCardsManager.setCardsData(matched);
    }

    this.currentToolIndex = 0;
    this.updateIndexOverlay(matchedCount);
    
    if (matchedCount > 0) {
      this.selectTool(matched[0]);
    } else {
      this.clearSelection();
    }
  }

  navigateCards(direction) {
    if (!window.ThreeCardsManager) return;
    const count = window.ThreeCardsManager.cardsData.length;
    if (count === 0) return;
    
    let nextIdx = this.currentToolIndex + direction;
    if (nextIdx < 0) nextIdx = count - 1;
    if (nextIdx >= count) nextIdx = 0;

    this.currentToolIndex = nextIdx;
    window.ThreeCardsManager.goToIndex(nextIdx);
    
    const activeTool = window.ThreeCardsManager.cardsData[nextIdx];
    if (activeTool) {
      this.selectTool(activeTool);
    }

    this.updateIndexOverlay(count);
  }

  updateIndexOverlay(count) {
    if (count === 0) {
      this.currentIndexDisplay.textContent = "00";
      this.totalCountDisplay.textContent = "00";
    } else {
      this.currentIndexDisplay.textContent = String(this.currentToolIndex + 1).padStart(2, '0');
      this.totalCountDisplay.textContent = String(count).padStart(2, '0');
    }
  }

  selectTool(tool) {
    this.selectedTool = tool;
    this.noSelectionView.style.display = "none";
    this.profileDetailsView.style.display = "flex";
    
    this.profileNum.textContent = tool.number;
    this.profileName.textContent = tool.name;
    this.profileCategory.textContent = tool.task;
    this.profileCategory.style.backgroundColor = tool.color;
    this.profilePricing.textContent = tool.pricing;
    this.profileCompany.textContent = tool.company;
    const hasValidLink = tool.link && tool.link !== "#" && tool.link.toLowerCase() !== "none" && tool.link.trim() !== "";
    if (hasValidLink) {
      this.profileLink.href = tool.link;
      this.profileLink.textContent = "Visit Website ↗";
    } else {
      this.profileLink.href = `https://www.google.com/search?q=${encodeURIComponent(tool.name + ' AI tool')}`;
      this.profileLink.textContent = "Search Google ↗";
    }
    
    this.updatePromptDisplay();
    this.drawStatsRadar(tool.stats);
    
    // Tips
    this.profileTips.innerHTML = tool.tips.map(tip => `<li>${tip}</li>`).join("");
    
    // Alternatives: find other tools of same category (max 4) excluding itself
    const alts = this.tools.filter(t => t.task === tool.task && t.name !== tool.name).slice(0, 4);
    if (alts.length > 0) {
      this.profileAlternatives.parentElement.style.display = "block";
      this.profileAlternatives.innerHTML = alts.map(alt => {
        return `<div class="alt-card" data-id="${alt.id}">${alt.name}</div>`;
      }).join("");
      
      this.profileAlternatives.querySelectorAll(".alt-card").forEach(el => {
        el.addEventListener("click", () => {
          const matchedIndex = window.ThreeCardsManager.cardsData.findIndex(t => t.id === el.dataset.id || t.name === el.textContent);
          if (matchedIndex !== -1) {
            this.currentToolIndex = matchedIndex;
            window.ThreeCardsManager.goToIndex(matchedIndex);
            this.selectTool(window.ThreeCardsManager.cardsData[matchedIndex]);
            this.updateIndexOverlay(window.ThreeCardsManager.cardsData.length);
          }
        });
      });
    } else {
      this.profileAlternatives.parentElement.style.display = "none";
    }
  }

  clearSelection() {
    this.selectedTool = null;
    this.noSelectionView.style.display = "flex";
    this.profileDetailsView.style.display = "none";
  }

  updatePromptDisplay() {
    if (!this.selectedTool) return;
    const name = this.selectedTool.name;
    const original = this.selectedTool.template;
    
    if (this.activePromptTab === "template") {
      this.promptTemplateText.textContent = original;
    } else if (this.activePromptTab === "beg") {
      this.promptTemplateText.textContent = `[Beginner Mode: Guide step-by-step] ${original}`;
    } else if (this.activePromptTab === "adv") {
      this.promptTemplateText.textContent = `[Expert Mode: Concise, high-fidelity, optimal tokens] ${original}`;
    }
  }

  drawStatsRadar(stats) {
    const canvas = document.getElementById("stat-radar-chart");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    
    const width = canvas.width;
    const height = canvas.height;
    const cx = width / 2;
    const cy = height / 2;
    const maxRadius = 70;
    
    ctx.clearRect(0, 0, width, height);
    
    const labels = [
      { key: "easeOfUse", label: "EASE" },
      { key: "power", label: "PWR" },
      { key: "creativity", label: "CRT" },
      { key: "speed", label: "SPD" },
      { key: "affordability", label: "AFF" },
      { key: "beginnerFriendly", label: "BEG" },
      { key: "flexibility", label: "FLX" },
      { key: "accuracy", label: "ACC" }
    ];
    
    const numPoints = 8;
    const pointsData = [
      stats.easeOfUse,
      stats.power,
      stats.creativity,
      stats.speed,
      stats.affordability,
      stats.beginnerFriendly,
      stats.flexibility,
      stats.accuracy
    ];

    // Draw grid rings
    ctx.strokeStyle = "rgba(0, 0, 0, 0.05)";
    ctx.lineWidth = 1;
    for (let r = 1; r <= 4; r++) {
      const radius = (maxRadius / 4) * r;
      ctx.beginPath();
      for (let i = 0; i < numPoints; i++) {
        const angle = (i * Math.PI * 2) / numPoints - Math.PI / 2;
        const x = cx + Math.cos(angle) * radius;
        const y = cy + Math.sin(angle) * radius;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.stroke();
    }
    
    // Draw spoke lines & labels
    ctx.strokeStyle = "rgba(0, 0, 0, 0.06)";
    ctx.fillStyle = "#4b5563";
    ctx.font = "bold 8px 'Space Grotesk'";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    
    for (let i = 0; i < numPoints; i++) {
      const angle = (i * Math.PI * 2) / numPoints - Math.PI / 2;
      const xEnd = cx + Math.cos(angle) * maxRadius;
      const yEnd = cy + Math.sin(angle) * maxRadius;
      
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(xEnd, yEnd);
      ctx.stroke();
      
      const labelRadius = maxRadius + 14;
      const xLabel = cx + Math.cos(angle) * labelRadius;
      const yLabel = cy + Math.sin(angle) * labelRadius;
      
      const labelText = labels[i].label;
      const valText = pointsData[i];
      ctx.fillText(`${labelText} (${valText})`, xLabel, yLabel);
    }
    
    // Draw Stats Shape
    const accentColor = this.selectedTool ? this.selectedTool.color : "rgba(220, 10, 45, 0.85)";
    
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 2.5;
    
    ctx.fillStyle = "rgba(220, 10, 45, 0.15)";
    if (accentColor.includes("writing")) ctx.fillStyle = "rgba(16, 185, 129, 0.15)";
    if (accentColor.includes("coding")) ctx.fillStyle = "rgba(59, 130, 246, 0.15)";
    if (accentColor.includes("image")) ctx.fillStyle = "rgba(249, 115, 22, 0.15)";
    if (accentColor.includes("video")) ctx.fillStyle = "rgba(139, 92, 246, 0.15)";
    if (accentColor.includes("research")) ctx.fillStyle = "rgba(6, 182, 212, 0.15)";
    if (accentColor.includes("automation")) ctx.fillStyle = "rgba(220, 38, 38, 0.15)";
    if (accentColor.includes("productivity")) ctx.fillStyle = "rgba(234, 179, 8, 0.15)";
    if (accentColor.includes("audio")) ctx.fillStyle = "rgba(236, 72, 153, 0.15)";
    if (accentColor.includes("music")) ctx.fillStyle = "rgba(168, 85, 247, 0.15)";
    if (accentColor.includes("data")) ctx.fillStyle = "rgba(99, 102, 241, 0.15)";
    if (accentColor.includes("design")) ctx.fillStyle = "rgba(20, 184, 166, 0.15)";

    ctx.beginPath();
    for (let i = 0; i < numPoints; i++) {
      const angle = (i * Math.PI * 2) / numPoints - Math.PI / 2;
      const radius = (pointsData[i] / 100) * maxRadius;
      const x = cx + Math.cos(angle) * radius;
      const y = cy + Math.sin(angle) * radius;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}

// Instantiate App
window.addEventListener("DOMContentLoaded", () => {
  window.App = new TooldexApp();
});
