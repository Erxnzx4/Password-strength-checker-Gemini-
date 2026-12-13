/* ==========================================================================
   ERXNZ SHADOW GUARD — Local Client-Side Password Strength Analyzer
   Privacy Rule: Never log passwords, never persist to storage, never transmit.
   ========================================================================== */

(function () {
  "use strict";

  const COMMON_PASSWORDS = new Set([
    "123456", "1234567", "12345678", "123456789", "1234567890",
    "password", "password1", "password123", "passw0rd", "qwerty",
    "qwerty123", "abc123", "letmein", "welcome", "monkey",
    "dragon", "baseball", "football", "iloveyou", "trustno1",
    "sunshine", "master", "shadow", "ashley", "michael",
    "football1", "admin", "root", "login", "changeme"
  ]);

  const DICTIONARY_WORDS = [
    "password", "admin", "welcome", "dragon", "shadow", "master",
    "monkey", "sunshine", "football", "baseball", "letmein", "secret",
    "qwerty", "hunter", "freedom", "starwars", "ninja", "cyber",
    "guardian", "legend", "angel", "princess", "dragonball", "anime"
  ];

  const KEYBOARD_ROWS = [
    "qwertyuiop",
    "asdfghjkl",
    "zxcvbnm",
    "1234567890"
  ];

  const el = {
    loaderScreen: document.getElementById("loaderScreen"),
    cyberCanvas: document.getElementById("cyberCanvas"),
    passwordInput: document.getElementById("passwordInput"),
    toggleVisibilityBtn: document.getElementById("toggleVisibilityBtn"),
    clearBtn: document.getElementById("clearBtn"),
    resetBtn: document.getElementById("resetBtn"),
    strengthLabel: document.getElementById("strengthLabel"),
    scoreValue: document.getElementById("scoreValue"),
    strengthProgressBar: document.getElementById("strengthProgressBar"),
    meterFill: document.getElementById("meterFill"),
    tierTag: document.getElementById("tierTag"),
    lengthMetric: document.getElementById("lengthMetric"),
    entropyMetric: document.getElementById("entropyMetric"),
    crackTimeMetric: document.getElementById("crackTimeMetric"),
    patternRiskMetric: document.getElementById("patternRiskMetric"),
    warningsBox: document.getElementById("warningsBox"),
    suggestionsList: document.getElementById("suggestionsList"),
    checklist: document.getElementById("checklist"),
    animeCharacter: document.getElementById("animeCharacter"),
    characterStage: document.getElementById("characterStage"),
    characterDialogue: document.getElementById("characterDialogue"),
    moodBadge: document.getElementById("moodBadge"),
    charMouth: document.getElementById("charMouth"),
    browLeft: document.getElementById("browLeft"),
    browRight: document.getElementById("browRight"),
    pupilLeft: document.getElementById("pupilLeft"),
    pupilRight: document.getElementById("pupilRight")
  };

  let typingTimer = null;

  function dismissLoader() {
    if (!el.loaderScreen) return;
    el.loaderScreen.classList.add("is-hidden");
    el.loaderScreen.setAttribute("aria-hidden", "true");
  }

  function initParticles() {
    const canvas = el.cyberCanvas;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let width = 0;
    let height = 0;
    let particles = [];

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = prefersReducedMotion ? 12 : Math.min(42, Math.max(18, Math.floor(width / 32)));
      particles = Array.from({ length: count }, (_, i) => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 1.2 + Math.random() * 2.1,
        vx: (Math.random() - 0.5) * 0.45,
        vy: -0.2 - Math.random() * 0.55,
        color: i % 2 === 0 ? "rgba(0, 240, 255, 0.55)" : "rgba(168, 85, 247, 0.52)"
      }));
    }

    function tick() {
      ctx.clearRect(0, 0, width, height);
      for (const p of particles) {
        if (!prefersReducedMotion) {
          p.x += p.vx;
          p.y += p.vy;
          if (p.y < -8) p.y = height + 8;
          if (p.x < -8) p.x = width + 8;
          if (p.x > width + 8) p.x = -8;
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();
      }
      requestAnimationFrame(tick);
    }

    resize();
    window.addEventListener("resize", resize, { passive: true });
    requestAnimationFrame(tick);
  }

  function startBlinkingLoop() {
    if (!el.animeCharacter) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    function scheduleBlink() {
      const delay = 2600 + Math.random() * 2800;
      setTimeout(() => {
        el.animeCharacter.classList.add("is-blinking");
        setTimeout(() => {
          el.animeCharacter.classList.remove("is-blinking");
          scheduleBlink();
        }, 140);
      }, delay);
    }

    scheduleBlink();
  }

  function findRepeatedRuns(pw) {
    const matches = [];
    const regex = /(.)\1{2,}/g;
    let match;
    while ((match = regex.exec(pw)) !== null) {
      matches.push(match[0]);
    }
    return matches;
  }

  function hasSequentialRun(pw, minRun = 3) {
    const lower = pw.toLowerCase();
    let run = 1;
    for (let i = 1; i < lower.length; i++) {
      const prev = lower.charCodeAt(i - 1);
      const curr = lower.charCodeAt(i);
      const isAlphaNumStep =
        (/[a-z]/.test(lower[i - 1]) && /[a-z]/.test(lower[i]) && curr - prev === 1) ||
        (/[0-9]/.test(lower[i - 1]) && /[0-9]/.test(lower[i]) && curr - prev === 1);

      if (isAlphaNumStep) {
        run += 1;
        if (run >= minRun) return true;
      } else {
        run = 1;
      }
    }
    return false;
  }

  function hasSequentialNumbers(pw, minRun = 3) {
    let run = 1;
    for (let i = 1; i < pw.length; i++) {
      if (/[0-9]/.test(pw[i - 1]) && /[0-9]/.test(pw[i])) {
        const diff = Number(pw[i]) - Number(pw[i - 1]);
        if (diff === 1 || diff === -1) {
          run += 1;
          if (run >= minRun) return true;
        } else {
          run = 1;
        }
      } else {
        run = 1;
      }
    }
    return false;
  }

  function hasKeyboardPattern(pw, minRun = 4) {
    const lower = pw.toLowerCase();
    for (const row of KEYBOARD_ROWS) {
      const rev = row.split("").reverse().join("");
      for (let i = 0; i <= row.length - minRun; i++) {
        const chunkForward = row.slice(i, i + minRun);
        const chunkReverse = rev.slice(i, i + minRun);
        if (lower.includes(chunkForward) || lower.includes(chunkReverse)) {
          return true;
        }
      }
    }
    return false;
  }

  function findDictionaryMatches(pw) {
    const lower = pw.toLowerCase();
    const normalized = lower
      .replace(/0/g, "o")
      .replace(/1/g, "i")
      .replace(/3/g, "e")
      .replace(/4/g, "a")
      .replace(/@/g, "a")
      .replace(/\$/g, "s")
      .replace(/7/g, "t");

    return DICTIONARY_WORDS.filter(
      (word) => lower.includes(word) || (normalized.includes(word) && word.length >= 4)
    );
  }

  function estimatePoolSize(pw) {
    let pool = 0;
    if (/[a-z]/.test(pw)) pool += 26;
    if (/[A-Z]/.test(pw)) pool += 26;
    if (/[0-9]/.test(pw)) pool += 10;
    if (/[^A-Za-z0-9]/.test(pw)) pool += 32;
    return pool;
  }

  function formatCrackTime(entropyBits) {
    if (entropyBits <= 0) return "—";
    const guessesPerSec = 1e10;
    const log10Combinations = entropyBits * Math.log10(2);
    const log10Seconds = log10Combinations - Math.log10(guessesPerSec);

    if (log10Seconds < 0) return "Instant (< 1 sec)";
    if (log10Seconds < 1.78) return `${Math.max(1, Math.round(Math.pow(10, log10Seconds)))} seconds`;
    if (log10Seconds < 3.56) return `${Math.max(1, Math.round(Math.pow(10, log10Seconds) / 60))} minutes`;
    if (log10Seconds < 4.93) return `${Math.max(1, Math.round(Math.pow(10, log10Seconds) / 3600))} hours`;
    if (log10Seconds < 6.49) return `${Math.max(1, Math.round(Math.pow(10, log10Seconds) / 86400))} days`;
    if (log10Seconds < 8.0) return `${Math.max(1, Math.round(Math.pow(10, log10Seconds) / 31536000))} years`;
    if (log10Seconds < 11) return "Thousands of years";
    if (log10Seconds < 14) return "Millions of years";
    return "Billions+ of years";
  }

  function analyzePassword(pw) {
    if (!pw) {
      return {
        isEmpty: true,
        score: 0,
        tier: "empty",
        tierLabel: "Awaiting Input",
        tag: "NO INPUT",
        length: 0,
        entropy: 0,
        crackTime: "—",
        patternRisk: "None",
        checks: {
          length: false,
          upper: false,
          lower: false,
          number: false,
          special: false,
          noRepeats: false,
          noCommon: false,
          noSeq: false
        },
        warnings: [],
        suggestions: [
          "Use a long, unique passphrase or high-randomness password (12–16+ characters) paired with multi-factor authentication (MFA)."
        ]
      };
    }

    const length = pw.length;
    const hasUpper = /[A-Z]/.test(pw);
    const hasLower = /[a-z]/.test(pw);
    const hasNumber = /[0-9]/.test(pw);
    const hasSpecial = /[^A-Za-z0-9]/.test(pw);

    const repeatedRuns = findRepeatedRuns(pw);
    const seqNumbers = hasSequentialNumbers(pw);
    const seqAlphaOrNum = hasSequentialRun(pw);
    const keyboardWalk = hasKeyboardPattern(pw);
    const isCommonExact = COMMON_PASSWORDS.has(pw.toLowerCase());
    const dictMatches = findDictionaryMatches(pw);

    const pool = estimatePoolSize(pw);
    const rawEntropy = pool > 0 ? length * Math.log2(pool) : 0;

    let penaltyBits = 0;
    if (isCommonExact) penaltyBits += 28;
    if (dictMatches.length > 0) penaltyBits += Math.min(24, dictMatches.length * 10);
    if (repeatedRuns.length > 0) penaltyBits += Math.min(18, repeatedRuns.length * 7);
    if (seqNumbers || seqAlphaOrNum) penaltyBits += 12;
    if (keyboardWalk) penaltyBits += 14;

    const entropy = Math.max(0, Number((rawEntropy - penaltyBits).toFixed(1)));

    let score = 0;
    score += Math.min(36, length * 2.4);
    if (hasUpper) score += 10;
    if (hasLower) score += 10;
    if (hasNumber) score += 10;
    if (hasSpecial) score += 12;
    if (length >= 16) score += 10;
    else if (length >= 12) score += 6;

    const uniqueRatio = new Set(pw).size / length;
    score += Math.round(uniqueRatio * 8);

    if (isCommonExact) score -= 45;
    if (dictMatches.length > 0) score -= Math.min(25, dictMatches.length * 12);
    if (repeatedRuns.length > 0) score -= Math.min(20, repeatedRuns.length * 8);
    if (seqNumbers) score -= 12;
    if (seqAlphaOrNum) score -= 10;
    if (keyboardWalk) score -= 14;
    if (length < 8) score = Math.min(score, 22);

    score = Math.max(0, Math.min(100, Math.round(score)));

    const warnings = [];
    if (isCommonExact) {
      warnings.push("Exact match found on a common password blocklist.");
    }
    if (dictMatches.length > 0) {
      warnings.push(`Dictionary/common word pattern detected (${dictMatches.slice(0, 2).join(", ")}).`);
    }
    if (repeatedRuns.length > 0) {
      warnings.push(`Repeated characters detected (${repeatedRuns.join(", ")}).`);
    }
    if (seqNumbers) {
      warnings.push("Sequential numbers detected (e.g., 123 or 987).");
    } else if (seqAlphaOrNum) {
      warnings.push("Sequential characters detected (e.g., abc or 123).");
    }
    if (keyboardWalk) {
      warnings.push("Predictable keyboard pattern detected (e.g., qwerty or asdf).");
    }

    const suggestions = [];
    if (length < 12) suggestions.push("Increase length to at least 12–16 characters for stronger brute-force resistance.");
    if (!hasUpper || !hasLower) suggestions.push("Mix both uppercase and lowercase letters if not using a long multi-word passphrase.");
    if (!hasNumber) suggestions.push("Add numbers or use a longer passphrase for extra variety.");
    if (!hasSpecial) suggestions.push("Include special characters or symbols to expand the character set.");
    if (warnings.length > 0) suggestions.push("Replace common words, repeated runs, sequential digits, and keyboard walks with unpredictable choices.");
    if (suggestions.length === 0) {
      suggestions.push("Strong structure detected—still keep it unique to one account and enable multi-factor authentication (MFA).");
    }

    let tier = "very-weak";
    let tierLabel = "Very Weak";
    let tag = "HIGH RISK";
    if (score >= 85 && warnings.length === 0) {
      tier = "very-strong";
      tierLabel = "Very Strong";
      tag = "SHIELD MAX";
    } else if (score >= 65 && !isCommonExact) {
      tier = "strong";
      tierLabel = "Strong";
      tag = "GUARDED";
    } else if (score >= 42 && !isCommonExact) {
      tier = "medium";
      tierLabel = "Medium";
      tag = "MODERATE";
    } else if (score >= 20) {
      tier = "weak";
      tierLabel = "Weak";
      tag = "VULNERABLE";
    }

    const patternRisk =
      warnings.length >= 2 ? "High" : warnings.length === 1 ? "Moderate" : "Low";

    return {
      isEmpty: false,
      score,
      tier,
      tierLabel,
      tag,
      length,
      entropy,
      crackTime: formatCrackTime(entropy),
      patternRisk,
      checks: {
        length: length >= 12,
        upper: hasUpper,
        lower: hasLower,
        number: hasNumber,
        special: hasSpecial,
        noRepeats: repeatedRuns.length === 0,
        noCommon: !isCommonExact && dictMatches.length === 0,
        noSeq: !seqNumbers && !seqAlphaOrNum && !keyboardWalk
      },
      warnings,
      suggestions
    };
  }

  function updateCharacterExpression(result, isTyping) {
    if (!el.animeCharacter || !el.characterStage) return;

    el.animeCharacter.classList.remove(
      "state-idle",
      "state-very-weak",
      "state-weak",
      "state-medium",
      "state-strong",
      "state-very-strong"
    );
    el.characterStage.classList.remove("aura-very-strong", "aura-strong", "aura-weak");

    if (isTyping) {
      el.animeCharacter.classList.add("is-typing");
    } else {
      el.animeCharacter.classList.remove("is-typing");
    }

    if (result.isEmpty) {
      el.animeCharacter.classList.add("state-idle");
      el.moodBadge.textContent = "STANDBY";
      el.characterDialogue.textContent =
        ""Enter a passphrase to run a local threat scan. Nothing leaves your device."";
      el.charMouth.setAttribute("d", "M148 176 Q160 181 172 176");
      el.browLeft.setAttribute("d", "M122 126 Q136 120 148 125");
      el.browRight.setAttribute("d", "M172 125 Q184 120 198 126");
      el.pupilLeft.setAttribute("cx", "136");
      el.pupilRight.setAttribute("cx", "184");
      return;
    }

    el.animeCharacter.classList.add(`state-${result.tier}`);

    if (result.tier === "very-weak" || result.tier === "weak") {
      el.characterStage.classList.add("aura-weak");
      el.moodBadge.textContent = "WORRIED";
      el.characterDialogue.textContent =
        result.warnings[0]
          ? `"Watch out! ${result.warnings[0]} Try a longer, less predictable secret."`
          : ""Hmm... this looks too short or predictable. Let's harden it!"";
      el.charMouth.setAttribute("d", "M148 182 Q160 173 172 182");
      el.browLeft.setAttribute("d", "M122 128 Q135 121 148 123");
      el.browRight.setAttribute("d", "M172 123 Q185 121 198 128");
      el.pupilLeft.setAttribute("cx", "134");
      el.pupilRight.setAttribute("cx", "182");
    } else if (result.tier === "medium") {
      el.moodBadge.textContent = "FOCUSED";
      el.characterDialogue.textContent =
        ""Scanning telemetry... Decent start. Adding length or removing predictable patterns will boost resilience."";
      el.charMouth.setAttribute("d", "M150 178 L170 178");
      el.browLeft.setAttribute("d", "M122 123 Q136 125 148 127");
      el.browRight.setAttribute("d", "M172 127 Q184 125 198 123");
      el.pupilLeft.setAttribute("cx", "137");
      el.pupilRight.setAttribute("cx", "185");
    } else if (result.tier === "strong") {
      el.characterStage.classList.add("aura-strong");
      el.moodBadge.textContent = "CONFIDENT";
      el.characterDialogue.textContent =
        ""Solid defense posture! Remember to keep it unique per account and pair it with MFA."";
      el.charMouth.setAttribute("d", "M148 176 Q160 185 172 176");
      el.browLeft.setAttribute("d", "M122 124 Q136 119 148 125");
      el.browRight.setAttribute("d", "M172 125 Q184 119 198 124");
      el.pupilLeft.setAttribute("cx", "136");
      el.pupilRight.setAttribute("cx", "184");
    } else {
      el.characterStage.classList.add("aura-very-strong");
      el.moodBadge.textContent = "AURA OVERDRIVE";
      el.characterDialogue.textContent =
        ""Shadow barrier online at peak output! Even high-scoring secrets still benefit from MFA and zero reuse."";
      el.charMouth.setAttribute("d", "M147 175 Q160 187 173 175");
      el.browLeft.setAttribute("d", "M122 123 Q136 118 148 125");
      el.browRight.setAttribute("d", "M172 125 Q184 118 198 123");
      el.pupilLeft.setAttribute("cx", "136");
      el.pupilRight.setAttribute("cx", "184");
    }
  }

  function renderAnalysis(result, isTyping) {
    el.scoreValue.textContent = String(result.score);
    el.strengthProgressBar.setAttribute("aria-valuenow", String(result.score));
    el.meterFill.style.width = `${result.score}%`;
    el.meterFill.style.backgroundPosition = `${100 - result.score}% 0`;

    el.strengthProgressBar.classList.toggle("is-peak", result.tier === "very-strong");

    el.strengthLabel.textContent = result.tierLabel;
    el.strengthLabel.className = `strength-label tier-${result.tier}`;
    el.tierTag.textContent = result.tag;

    el.lengthMetric.textContent = `${result.length} ${result.length === 1 ? "char" : "chars"}`;
    el.entropyMetric.textContent = `${result.entropy.toFixed(1)} bits`;
    el.crackTimeMetric.textContent = result.crackTime;
    el.patternRiskMetric.textContent = result.patternRisk;

    if (result.isEmpty) {
      el.warningsBox.innerHTML =
        `<p class="muted-note">Pattern checks monitor common passwords, repeated characters, dictionary-style words, sequential digits/letters, and keyboard walks.</p>`;
    } else if (result.warnings.length === 0) {
      el.warningsBox.innerHTML =
        `<p class="safe-pattern-note">✓ No blocklisted password, obvious dictionary word, repeat run, or sequential/keyboard pattern detected.</p>`;
    } else {
      el.warningsBox.innerHTML = result.warnings
        .map((w) => `<p class="warning-item">${escapeHtml(w)}</p>`)
        .join("");
    }

    el.suggestionsList.innerHTML = result.suggestions
      .map((s) => `<li>${escapeHtml(s)}</li>`)
      .join("");

    const items = el.checklist.querySelectorAll(".check-item");
    items.forEach((item) => {
      const key = item.getAttribute("data-check");
      const icon = item.querySelector(".check-icon");
      const met = !result.isEmpty && Boolean(result.checks[key]);
      const isPatternCheck = key === "noRepeats" || key === "noCommon" || key === "noSeq";

      item.classList.toggle("is-met", met);
      item.classList.toggle("is-warn", !result.isEmpty && !met && isPatternCheck);
      if (icon) {
        icon.textContent = met ? "✓" : (!result.isEmpty && !met && isPatternCheck ? "!" : "○");
      }
    });

    updateCharacterExpression(result, isTyping);
  }

  function escapeHtml(str) {
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function handleInput() {
    const pw = el.passwordInput.value;
    const result = analyzePassword(pw);

    clearTimeout(typingTimer);
    renderAnalysis(result, Boolean(pw));

    if (pw) {
      typingTimer = setTimeout(() => {
        renderAnalysis(analyzePassword(el.passwordInput.value), false);
      }, 420);
    }
  }

  function setPasswordVisibility(show) {
    el.passwordInput.type = show ? "text" : "password";
    el.toggleVisibilityBtn.textContent = show ? "Hide" : "Show";
    el.toggleVisibilityBtn.setAttribute("aria-pressed", String(show));
  }

  function clearPasswordField() {
    el.passwordInput.value = "";
    setPasswordVisibility(false);
    renderAnalysis(analyzePassword(""), false);
    el.passwordInput.focus();
  }

  function resetAllState() {
    el.passwordInput.value = "";
    setPasswordVisibility(false);
    renderAnalysis(analyzePassword(""), false);
  }

  function bindEvents() {
    el.passwordInput.addEventListener("input", handleInput);

    el.toggleVisibilityBtn.addEventListener("click", () => {
      const currentlyShown = el.passwordInput.type === "text";
      setPasswordVisibility(!currentlyShown);
    });

    el.clearBtn.addEventListener("click", clearPasswordField);
    el.resetBtn.addEventListener("click", resetAllState);

    document.addEventListener("visibilitychange", () => {
      if (document.hidden && el.passwordInput.value) {
        el.passwordInput.value = "";
        setPasswordVisibility(false);
        renderAnalysis(analyzePassword(""), false);
      }
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    initParticles();
    startBlinkingLoop();
    bindEvents();
    renderAnalysis(analyzePassword(""), false);
    setTimeout(dismissLoader, 500);
  });
})();
