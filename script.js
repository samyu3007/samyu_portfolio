const nameEffect = document.querySelector("[data-name-effect]");
const customCursor = document.querySelector("[data-custom-cursor]");
const themeToggle = document.querySelector("[data-theme-toggle]");
const themeLabel = document.querySelector("[data-theme-label]");
const themeColor = document.querySelector('meta[name="theme-color"]');
const signaturePad = document.querySelector("[data-signature-pad]");
const clearSignatureButton = document.querySelector("[data-clear-signature]");
const signatureStatus = document.querySelector("[data-signature-status]");
const signatureForm = document.querySelector("[data-signature-form]");
const typedSignatureInput = document.querySelector("[data-typed-signature]");
const signaturePreview = document.querySelector("[data-signature-preview]");
const signatureReceipt = document.querySelector("[data-signature-receipt]");
const receiptSignature = document.querySelector("[data-receipt-signature]");
const signatureToken = document.querySelector("[data-signature-token]");
const emailDraftLink = document.querySelector("[data-email-draft]");
const downloadSignatureLink = document.querySelector("[data-download-drawn-signature]");
const portfolioLikeButton = document.querySelector("[data-portfolio-like]");

const originalName = nameEffect.textContent;
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const supportsCustomCursor = window.matchMedia("(hover: hover) and (pointer: fine)").matches && !reduceMotion;

const applyTheme = (theme) => {
  const isLight = theme === "light";
  document.documentElement.dataset.theme = isLight ? "light" : "dark";
  themeToggle.setAttribute("aria-pressed", String(isLight));
  themeToggle.setAttribute("aria-label", `Switch to ${isLight ? "night" : "day"} mode`);
  themeLabel.textContent = isLight ? "Night mode" : "Day mode";
  themeToggle.querySelector("[aria-hidden]").textContent = isLight ? "☾" : "☼";
  themeColor.setAttribute("content", isLight ? "#f4f8f8" : "#070a0f");
};

const savedTheme = window.localStorage.getItem("portfolio-theme");
const initialTheme = savedTheme === "light" ? "light" : "dark";
applyTheme(initialTheme);
themeToggle.addEventListener("click", () => {
  const nextTheme = document.documentElement.dataset.theme === "light" ? "dark" : "light";
  applyTheme(nextTheme);
  window.localStorage.setItem("portfolio-theme", nextTheme);
});

if (signaturePad && clearSignatureButton && signatureStatus && signatureForm) {
  const signatureContext = signaturePad.getContext("2d");
  let hasDrawnSignature = false;
  let isDrawing = false;

  const resetReceipt = () => {
    signatureReceipt.hidden = true;
    emailDraftLink.hidden = true;
    downloadSignatureLink.hidden = true;
  };

  if (!signatureContext) {
    signatureStatus.textContent = "Cursor drawing is unavailable in this browser; you can still type a signature.";
  } else {
    const getSignaturePoint = (event) => {
      const bounds = signaturePad.getBoundingClientRect();
      return {
        x: (event.clientX - bounds.left) * (signaturePad.width / bounds.width),
        y: (event.clientY - bounds.top) * (signaturePad.height / bounds.height),
      };
    };

    signaturePad.addEventListener("pointerdown", (event) => {
      if (!event.isPrimary || (event.pointerType === "mouse" && event.button !== 0)) {
        return;
      }

      resetReceipt();
      hasDrawnSignature = true;
      isDrawing = true;
      signaturePad.setPointerCapture(event.pointerId);
      const point = getSignaturePoint(event);
      signatureContext.beginPath();
      signatureContext.moveTo(point.x, point.y);
      signatureContext.lineWidth = 4;
      signatureContext.lineCap = "round";
      signatureContext.lineJoin = "round";
      signatureContext.strokeStyle = getComputedStyle(document.documentElement)
        .getPropertyValue("--teal")
        .trim();
      signatureContext.lineTo(point.x + 0.1, point.y + 0.1);
      signatureContext.stroke();
      signatureStatus.textContent = "Drawing signature...";
      event.preventDefault();
    });

    signaturePad.addEventListener("pointermove", (event) => {
      if (!isDrawing) {
        return;
      }

      const point = getSignaturePoint(event);
      signatureContext.lineTo(point.x, point.y);
      signatureContext.stroke();
    });

    const finishSignature = () => {
      if (!isDrawing) {
        return;
      }

      isDrawing = false;
      signatureContext.closePath();
      signatureStatus.textContent = "Drawn signature ready. Submit to prepare an email draft.";
    };

    signaturePad.addEventListener("pointerup", finishSignature);
    signaturePad.addEventListener("pointercancel", finishSignature);
  }

  typedSignatureInput.addEventListener("input", () => {
    const typedSignature = typedSignatureInput.value.trim();
    signaturePreview.textContent = typedSignature || "Signature preview";
    resetReceipt();
    signatureStatus.textContent = typedSignature
      ? "Typed signature ready. Submit to prepare an email draft."
      : hasDrawnSignature
        ? "Drawn signature ready. Submit to prepare an email draft."
        : "Choose a typed or drawn signature, then submit to prepare an email draft.";
  });

  clearSignatureButton.addEventListener("click", () => {
    if (signatureContext) {
      signatureContext.clearRect(0, 0, signaturePad.width, signaturePad.height);
    }
    typedSignatureInput.value = "";
    signaturePreview.textContent = "Signature preview";
    hasDrawnSignature = false;
    resetReceipt();
    signatureStatus.textContent = "Signature cleared.";
  });

  signatureForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const typedSignature = typedSignatureInput.value.trim();

    if (!typedSignature && !hasDrawnSignature) {
      signatureStatus.textContent = "Type or draw a signature before submitting.";
      typedSignatureInput.focus();
      return;
    }

    if (!window.crypto || typeof window.crypto.getRandomValues !== "function") {
      signatureStatus.textContent = "A reference token could not be created in this browser. Please try a current browser.";
      return;
    }

    const randomBytes = new Uint8Array(8);
    window.crypto.getRandomValues(randomBytes);
    const tokenSuffix = Array.from(randomBytes, (byte) => byte.toString(16).padStart(2, "0"))
      .join("")
      .toUpperCase();
    const token = `KS-SIG-${new Date().getFullYear()}-${tokenSuffix}`;
    const signatureText = typedSignature || "Cursor-drawn signature (download the PNG and attach it)";
    const message = [
      "Hello Samyuktha,",
      "",
      "Thank you for sharing your portfolio. I enjoyed learning about your work and would like to leave this signature as a note of appreciation. ✨",
      signatureText,
      "",
      `🔐 Reference ID: ${token}`,
      hasDrawnSignature
        ? "I also drew a signature. I will download portfolio-signature.png and attach it to this email."
        : "",
      "",
      "With appreciation,",
      "A visitor to your portfolio",
    ].filter(Boolean).join("\n");

    receiptSignature.textContent = signatureText;
    signatureToken.textContent = token;
    emailDraftLink.href = `mailto:samyuktha72007@gmail.com?subject=${encodeURIComponent(`Portfolio signature ${token}`)}&body=${encodeURIComponent(message)}`;
    emailDraftLink.hidden = false;

    if (hasDrawnSignature && signatureContext) {
      const exportCanvas = document.createElement("canvas");
      exportCanvas.width = signaturePad.width;
      exportCanvas.height = signaturePad.height;
      const exportContext = exportCanvas.getContext("2d");

      if (!exportContext) {
        signatureStatus.textContent = "The signature email draft is ready, but the drawn signature image could not be prepared.";
      } else {
        exportContext.drawImage(signaturePad, 0, 0);
        exportContext.globalCompositeOperation = "source-in";
        exportContext.fillStyle = "#143247";
        exportContext.fillRect(0, 0, exportCanvas.width, exportCanvas.height);
        exportContext.globalCompositeOperation = "destination-over";
        exportContext.fillStyle = "#ffffff";
        exportContext.fillRect(0, 0, exportCanvas.width, exportCanvas.height);
        downloadSignatureLink.href = exportCanvas.toDataURL("image/png");
        downloadSignatureLink.hidden = false;
        signatureStatus.textContent = "Email draft ready. Review it, attach the downloaded signature if needed, then press Send.";
      }
    } else {
      signatureStatus.textContent = "Email draft ready. Review it, then press Send to send your typed signature to Samyuktha.";
    }

    signatureReceipt.hidden = false;
  });
}

if (portfolioLikeButton) {
  const likeLabel = document.querySelector("[data-like-label]");
  const likeHeart = document.querySelector("[data-like-heart]");
  const likeStatus = document.querySelector("[data-like-status]");

  const updateLike = (liked) => {
    portfolioLikeButton.setAttribute("aria-pressed", String(liked));
    likeLabel.textContent = liked ? "Liked — thank you!" : "Like this portfolio";
    likeHeart.textContent = liked ? "♥" : "♡";
    likeStatus.textContent = liked
      ? "💙 Thank you for taking the time to explore my portfolio. Your kind support is sincerely appreciated. Wishing you continued success and secure, rewarding opportunities ahead. ✨ — Samyuktha"
      : "SYSTEM READY // Your appreciation signal is saved only in this browser.";
  };

  updateLike(window.localStorage.getItem("portfolio-liked") === "true");
  portfolioLikeButton.addEventListener("click", () => {
    const nextLikedState = portfolioLikeButton.getAttribute("aria-pressed") !== "true";
    updateLike(nextLikedState);
    window.localStorage.setItem("portfolio-liked", String(nextLikedState));
  });
}

document.querySelector("#current-year").textContent = new Date().getFullYear();

const skillPages = Array.from(document.querySelectorAll("[data-skill-page]"));
const skillCurrent = document.querySelector("[data-skill-current]");
const previousSkillButton = document.querySelector("[data-skill-prev]");
const nextSkillButton = document.querySelector("[data-skill-next]");
const skillToggleButton = document.querySelector("[data-skill-toggle]");
const skillToggleLabel = document.querySelector("[data-skill-toggle-label]");

if (skillPages.length > 0) {
  let currentSkillIndex = 0;
  let autoplayEnabled = !reduceMotion;
  let autoplayTimer;

  const updateSkillPage = (index, animate, direction = 1) => {
    currentSkillIndex = (index + skillPages.length) % skillPages.length;
    skillPages.forEach((page, pageIndex) => {
      const active = pageIndex === currentSkillIndex;
      page.hidden = !active;
      page.classList.toggle("is-active", active);
      page.classList.remove("is-turning-next", "is-turning-prev");
      page.setAttribute(
        "aria-label",
        `Skill ${pageIndex + 1} of ${skillPages.length}: ${page.querySelector("h3").textContent}`,
      );
    });

    const activePage = skillPages[currentSkillIndex];
    if (animate && !reduceMotion) {
      const animationClass = direction > 0 ? "is-turning-next" : "is-turning-prev";
      activePage.classList.add(animationClass);
      activePage.addEventListener("animationend", () => {
        activePage.classList.remove(animationClass);
      }, { once: true });
    }

    skillCurrent.textContent = `PAGE ${String(currentSkillIndex + 1).padStart(2, "0")} / ${String(skillPages.length).padStart(2, "0")}`;
  };

  const updateAutoplayControl = () => {
    const isPaused = !autoplayEnabled;
    skillToggleButton.setAttribute("aria-pressed", String(isPaused));
    skillToggleButton.setAttribute(
      "aria-label",
      isPaused ? "Start automatic page flips" : "Pause automatic page flips",
    );
    skillToggleLabel.textContent = isPaused ? "PLAY" : "PAUSE";
  };

  const clearAutoplay = () => {
    window.clearInterval(autoplayTimer);
    autoplayTimer = undefined;
  };

  const startAutoplay = () => {
    clearAutoplay();
    if (autoplayEnabled && !reduceMotion) {
      autoplayTimer = window.setInterval(() => {
        updateSkillPage(currentSkillIndex + 1, true);
      }, 2200);
    }
  };

  updateSkillPage(0, false);
  updateAutoplayControl();
  startAutoplay();

  previousSkillButton.addEventListener("click", () => {
    updateSkillPage(currentSkillIndex - 1, true, -1);
    startAutoplay();
  });
  nextSkillButton.addEventListener("click", () => {
    updateSkillPage(currentSkillIndex + 1, true);
    startAutoplay();
  });
  skillToggleButton.addEventListener("click", () => {
    autoplayEnabled = !autoplayEnabled;
    updateAutoplayControl();
    startAutoplay();
  });
}

if (!reduceMotion) {
  let nameAnimation;
  const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

  nameEffect.addEventListener("pointerenter", () => {
    cancelAnimationFrame(nameAnimation);
    const startedAt = performance.now();
    const scrambleDuration = 150;
    const totalDuration = 680;

    const animateName = (now) => {
      const elapsed = now - startedAt;
      const progress = Math.min(Math.max((elapsed - scrambleDuration) / (totalDuration - scrambleDuration), 0), 1);
      const revealed = Math.floor(progress * originalName.length);
      nameEffect.textContent = Array.from(originalName, (character, index) => {
        if (character === " " || index < revealed) {
          return character;
        }
        return letters[Math.floor(Math.random() * letters.length)];
      }).join("");

      if (progress < 1) {
        nameAnimation = requestAnimationFrame(animateName);
      } else {
        nameEffect.textContent = originalName;
      }
    };

    nameAnimation = requestAnimationFrame(animateName);
  });

  nameEffect.addEventListener("pointerleave", () => {
    cancelAnimationFrame(nameAnimation);
    nameEffect.textContent = originalName;
  });
}

if (supportsCustomCursor) {
  document.documentElement.classList.add("has-custom-cursor");

  const sectionColors = {
    home: "#18e5f4",
    project: "#5aa8ff",
    about: "#54e2c3",
    internship: "#ffb84d",
    skills: "#bb91ff",
    education: "#20e1cf",
    contact: "#ff71b2",
  };
  const trailColors = ["#18e5f4", "#74f3c1", "#f6df68", "#ff9b67", "#ff71b2", "#b795ff", "#5daaff"];
  let trailColorIndex = 0;
  let lastTrailX = 0;
  let lastTrailY = 0;
  let hasTrailPoint = false;

  const addTrailDot = (x, y) => {
    const dot = document.createElement("span");
    dot.className = "cursor-trail";
    dot.style.left = `${x}px`;
    dot.style.top = `${y}px`;
    dot.style.setProperty("--trail-color", trailColors[trailColorIndex % trailColors.length]);
    trailColorIndex += 1;
    document.body.append(dot);
    dot.addEventListener("animationend", () => dot.remove(), { once: true });
  };

  document.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse" && event.pointerType !== "pen") {
      return;
    }

    const section = event.target.closest("[data-cursor-shape]");
    const sectionId = section?.id || "home";
    const color = sectionColors[sectionId] || sectionColors.home;
    const viewportWidth = document.documentElement.clientWidth;
    const cursorX = Math.min(Math.max(event.clientX, 12), viewportWidth - 12);
    const cursorY = Math.min(Math.max(event.clientY, 12), window.innerHeight - 12);

    customCursor.dataset.shape = section?.dataset.cursorShape || "circle";
    customCursor.style.setProperty("--cursor-color", color);
    customCursor.style.transform = `translate(${cursorX}px, ${cursorY}px) translate(-50%, -50%)`;
    customCursor.classList.add("is-visible");

    const distance = Math.hypot(cursorX - lastTrailX, cursorY - lastTrailY);
    if (!hasTrailPoint || distance >= 20) {
      addTrailDot(cursorX, cursorY);
      lastTrailX = cursorX;
      lastTrailY = cursorY;
      hasTrailPoint = true;
    }
  });

  document.addEventListener("pointerleave", (event) => {
    if (event.target === document.documentElement) {
      customCursor.classList.remove("is-visible");
      hasTrailPoint = false;
    }
  });
}
