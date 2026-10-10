/* Sujal Academy — Living & Breathing Classroom */

/* =========================================================
   NATURAL ACOUSTIC SFX ENGINE (ORGANIC FRICTION & TRANSIENTS)
   ========================================================= */
let audioCtx = null;
let soundEnabled = false;

function initAudio() {
    if (!audioCtx) {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (AudioContextClass) audioCtx = new AudioContextClass();
    }
    if (audioCtx && audioCtx.state === "suspended") {
        audioCtx.resume();
    }
}

// 1. Organic Paper Page Rustle / Swish
function playPaperFlipSound() {
    if (!soundEnabled || !audioCtx) return;
    try {
        const now = audioCtx.currentTime;
        const duration = 0.22;
        const bufferSize = Math.floor(audioCtx.sampleRate * duration);
        const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
        const data = buffer.getChannelData(0);

        let lastOut = 0.0;
        for (let i = 0; i < bufferSize; i++) {
            const white = Math.random() * 2 - 1;
            lastOut = (lastOut + 0.04 * white) / 1.04;
            const env = Math.sin((i / bufferSize) * Math.PI);
            data[i] = lastOut * env * 3.5;
        }

        const source = audioCtx.createBufferSource();
        source.buffer = buffer;

        const filter = audioCtx.createBiquadFilter();
        filter.type = "bandpass";
        filter.frequency.setValueAtTime(1100, now);
        filter.frequency.exponentialRampToValueAtTime(750, now + duration);
        filter.Q.value = 1.2;

        const gain = audioCtx.createGain();
        gain.gain.setValueAtTime(0.045, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

        source.connect(filter);
        filter.connect(gain);
        gain.connect(audioCtx.destination);

        source.start(now);
    } catch (e) { }
}

// 2. Porous Calcium Chalk Scratch on Slate
let lastChalkTime = 0;
function playChalkSound() {
    if (!soundEnabled || !audioCtx) return;
    const now = audioCtx.currentTime;
    if (now - lastChalkTime < 0.06) return;
    lastChalkTime = now;

    try {
        const duration = 0.035;
        const bufferSize = Math.floor(audioCtx.sampleRate * duration);
        const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
        const data = buffer.getChannelData(0);

        for (let i = 0; i < bufferSize; i++) {
            const rawNoise = (Math.random() * 2 - 1);
            const burst = Math.random() > 0.88 ? 2.5 : 0.6;
            data[i] = rawNoise * burst * (1 - i / bufferSize);
        }

        const source = audioCtx.createBufferSource();
        source.buffer = buffer;

        const filter = audioCtx.createBiquadFilter();
        filter.type = "bandpass";
        filter.frequency.setValueAtTime(2200 + Math.random() * 500, now);
        filter.Q.value = 3.5;

        const gain = audioCtx.createGain();
        gain.gain.setValueAtTime(0.025, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

        source.connect(filter);
        filter.connect(gain);
        gain.connect(audioCtx.destination);

        source.start(now);
    } catch (e) { }
}

// 3. Tactile Mechanical Snap / Switch Click
function playKeyClickSound() {
    if (!soundEnabled || !audioCtx) return;
    try {
        const now = audioCtx.currentTime;

        const clickLen = Math.floor(audioCtx.sampleRate * 0.006);
        const clickBuf = audioCtx.createBuffer(1, clickLen, audioCtx.sampleRate);
        const clickData = clickBuf.getChannelData(0);
        for (let i = 0; i < clickLen; i++) {
            clickData[i] = (Math.random() * 2 - 1) * Math.exp(-i / (clickLen * 0.2));
        }

        const clickSource = audioCtx.createBufferSource();
        clickSource.buffer = clickBuf;

        const clickFilter = audioCtx.createBiquadFilter();
        clickFilter.type = "highpass";
        clickFilter.frequency.value = 2600;

        const bodyOsc = audioCtx.createOscillator();
        bodyOsc.type = "sine";
        bodyOsc.frequency.setValueAtTime(210, now);
        bodyOsc.frequency.exponentialRampToValueAtTime(70, now + 0.025);

        const bodyGain = audioCtx.createGain();
        bodyGain.gain.setValueAtTime(0.03, now);
        bodyGain.gain.exponentialRampToValueAtTime(0.001, now + 0.025);

        const masterGain = audioCtx.createGain();
        masterGain.gain.setValueAtTime(0.07, now);

        clickSource.connect(clickFilter);
        clickFilter.connect(masterGain);

        bodyOsc.connect(bodyGain);
        bodyGain.connect(masterGain);

        masterGain.connect(audioCtx.destination);

        clickSource.start(now);
        bodyOsc.start(now);
        bodyOsc.stop(now + 0.025);
    } catch (e) { }
}

// Sound toggle control
const soundToggle = document.getElementById("soundToggle");
if (soundToggle) {
    soundToggle.addEventListener("click", () => {
        initAudio();
        soundEnabled = !soundEnabled;
        soundToggle.classList.toggle("active", soundEnabled);
        const icon = soundToggle.querySelector(".sound-icon");
        const label = soundToggle.querySelector(".sound-label");
        if (soundEnabled) {
            if (icon) icon.textContent = "🔊";
            if (label) label.textContent = "SFX ON";
            playKeyClickSound();
        } else {
            if (icon) icon.textContent = "🔈";
            if (label) label.textContent = "SFX OFF";
        }
    });
}


/* =========================================================
   PHYSICS DUAL CURSOR (SPRING + SQUASH/STRETCH)
   ========================================================= */
const cursorDot = document.getElementById("cursor-dot");
const cursorHalo = document.getElementById("cursor-halo");
const hasFinePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

if (hasFinePointer && cursorDot && cursorHalo) {
    let mouseX = window.innerWidth / 2;
    let mouseY = window.innerHeight / 2;
    let haloX = mouseX;
    let haloY = mouseY;
    let velX = 0;
    let velY = 0;
    let isVisible = false;

    // Organic spring physics parameters
    const SPRING_TENSION = 0.088;
    const DAMPING = 0.72;

    window.addEventListener("mousemove", (e) => {
        mouseX = e.clientX;
        mouseY = e.clientY;

        // Instant dot lock
        cursorDot.style.left = `${mouseX}px`;
        cursorDot.style.top = `${mouseY}px`;

        if (!isVisible) {
            cursorDot.style.opacity = "1";
            cursorHalo.style.opacity = "1";
            haloX = mouseX;
            haloY = mouseY;
            isVisible = true;
        }

        const speed = Math.hypot(e.movementX, e.movementY);

        if (speed > 30 && Math.random() < 0.12) {
            playChalkSound();
        }
    });

    document.addEventListener("mouseleave", () => {
        cursorDot.style.opacity = "0";
        cursorHalo.style.opacity = "0";
        isVisible = false;
        velX = 0;
        velY = 0;
    });

    // Single unified 60/120fps engine
    function updateLivingEngine() {
        // 2. Halo Spring Physics, Squash, Stretch & Inertia Direction
        if (isVisible) {
            const ax = (mouseX - haloX) * SPRING_TENSION;
            const ay = (mouseY - haloY) * SPRING_TENSION;

            velX = (velX + ax) * DAMPING;
            velY = (velY + ay) * DAMPING;

            haloX += velX;
            haloY += velY;

            const speed = Math.hypot(velX, velY);
            const stretch = Math.min(speed * 0.022, 0.65);
            const angle = Math.atan2(velY, velX);

            cursorHalo.style.transform = `
                translate(${haloX}px, ${haloY}px)
                translate(-50%, -50%)
                rotate(${angle}rad)
                scale(${1 + stretch}, ${1 - stretch * 0.5})
            `;
        }

        requestAnimationFrame(updateLivingEngine);
    }
    requestAnimationFrame(updateLivingEngine);

    // Dynamic Hover state listeners
    const interactiveQuery = "a, button, input, textarea, select, [role='button'], .learning-card, .subject-card, .resource-card, .code-editor, .notebook, .chalkboard-canvas";
    document.querySelectorAll(interactiveQuery).forEach((el) => {
        el.addEventListener("mouseenter", () => {
            cursorDot.classList.add("hovering");
            cursorHalo.classList.add("hovering");
        });
        el.addEventListener("mouseleave", () => {
            cursorDot.classList.remove("hovering");
            cursorHalo.classList.remove("hovering");
        });
    });
}


/* =========================================================
   INTERACTIVE CHALKBOARD CANVAS (CHALK DRAWING ENGINE)
   ========================================================= */
const chalkCanvas = document.getElementById("chalkCanvas");
const clearChalkBtn = document.getElementById("clearChalkBtn");
const chalkboardContainer = document.getElementById("chalkboardContainer");

if (chalkCanvas && chalkboardContainer) {
    const ctx = chalkCanvas.getContext("2d");
    let isDrawing = false;
    let lastX = 0;
    let lastY = 0;

    function resizeCanvas() {
        const rect = chalkboardContainer.getBoundingClientRect();
        chalkCanvas.width = rect.width;
        chalkCanvas.height = rect.height;
    }
    window.addEventListener("resize", resizeCanvas);
    resizeCanvas();

    function drawChalkStroke(x1, y1, x2, y2) {
        ctx.strokeStyle = "rgba(238, 233, 216, 0.65)";
        ctx.fillStyle = "rgba(238, 233, 216, 0.65)";
        ctx.lineWidth = 2.5;
        ctx.lineCap = "round";

        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();

        for (let i = 0; i < 4; i++) {
            const rx = (Math.random() - 0.5) * 6;
            const ry = (Math.random() - 0.5) * 6;
            ctx.fillStyle = `rgba(238, 233, 216, ${Math.random() * 0.4})`;
            ctx.fillRect(x2 + rx, y2 + ry, 1.5, 1.5);
        }
    }

    function getCanvasCoords(e) {
        const r = chalkCanvas.getBoundingClientRect();
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;
        return { x: clientX - r.left, y: clientY - r.top };
    }

    function startDraw(e) {
        if (e.target.closest("button, input, a")) return;
        initAudio();
        isDrawing = true;
        const pt = getCanvasCoords(e);
        lastX = pt.x;
        lastY = pt.y;
    }

    function moveDraw(e) {
        if (!isDrawing) return;
        const pt = getCanvasCoords(e);
        drawChalkStroke(lastX, lastY, pt.x, pt.y);
        lastX = pt.x;
        lastY = pt.y;
        if (Math.random() < 0.25) playChalkSound();
    }

    function stopDraw() {
        isDrawing = false;
    }

    chalkCanvas.addEventListener("mousedown", startDraw);
    chalkCanvas.addEventListener("mousemove", moveDraw);
    window.addEventListener("mouseup", stopDraw);

    chalkCanvas.addEventListener("touchstart", startDraw, { passive: true });
    chalkCanvas.addEventListener("touchmove", moveDraw, { passive: true });
    window.addEventListener("touchend", stopDraw);

    if (clearChalkBtn) {
        clearChalkBtn.addEventListener("click", () => {
            playPaperFlipSound();
            ctx.clearRect(0, 0, chalkCanvas.width, chalkCanvas.height);
        });
    }
}


/* =========================================================
   LIVE CODE LAB EXECUTOR & OUTPUT TERMINAL
   ========================================================= */
const escHtml = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const runCodeBtn = document.getElementById("runCodeBtn");
const studentNameInput = document.getElementById("studentNameInput");
const codeVarDisplay = document.getElementById("codeVarDisplay");
const terminalOutput = document.getElementById("terminalOutput");
const execStatus = document.getElementById("execStatus");

if (studentNameInput && codeVarDisplay) {
    studentNameInput.addEventListener("input", (e) => {
        const val = e.target.value.trim() || "Student";
        codeVarDisplay.textContent = `"${val}"`;
    });
}

if (runCodeBtn && terminalOutput && execStatus) {
    runCodeBtn.addEventListener("click", () => {
        initAudio();
        playKeyClickSound();

        const student = (studentNameInput && studentNameInput.value.trim()) || "Student";
        execStatus.textContent = "RUNNING...";
        execStatus.className = "output-status running";
        terminalOutput.innerHTML = `<span style="color:#a09d92">&gt; python3 first_program.py ...</span>`;

        setTimeout(() => {
            playPaperFlipSound();
            terminalOutput.innerHTML = `
                <span style="color:#6ee7b7">✓ Execution complete (0.04s)</span><br>
                Hello, <strong>${escHtml(student)}</strong><br>
                0<br>1<br>2<br>3<br>4
            `;
            execStatus.textContent = "EXIT 0";
            execStatus.className = "output-status done";
        }, 320);
    });
}


/* =========================================================
   MOBILE NAVIGATION
   ========================================================= */
const menuButton = document.querySelector(".menu-button");
const navbar = document.querySelector(".navbar");
const navLinks = document.querySelectorAll(".nav-links a");

function setMenu(open) {
    if (!navbar || !menuButton) return;
    navbar.classList.toggle("nav-open", open);
    menuButton.setAttribute("aria-expanded", String(open));
    menuButton.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    menuButton.textContent = open ? "✕" : "☰";
}

if (menuButton && navbar) {
    menuButton.addEventListener("click", () => {
        initAudio();
        playKeyClickSound();
        setMenu(!navbar.classList.contains("nav-open"));
    });
    navLinks.forEach(link => link.addEventListener("click", () => setMenu(false)));
    document.addEventListener("keydown", e => {
        if (e.key === "Escape" && navbar.classList.contains("nav-open")) {
            setMenu(false);
            menuButton.focus();
        }
    });
    window.matchMedia("(min-width: 901px)").addEventListener("change", e => e.matches && setMenu(false));
}


/* =========================================================
   SCROLL REVEAL (UNFOLDING PROGRESSION)
   ========================================================= */
const revealTargets = document.querySelectorAll(
    ".section-heading, .learning-card, .subject-card, .chalkboard-wrapper, " +
    ".code-lab-layout, .resource-card, .teacher-notebook, .about-content, .contact-paper"
);

if ("IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add("revealed");
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.12, rootMargin: "0px 0px -30px 0px" });

    revealTargets.forEach(el => {
        el.classList.add("reveal");
        revealObserver.observe(el);
    });
}


/* =========================================================
   ACTIVE NAVBAR LINK TRACKER
   ========================================================= */
const sections = document.querySelectorAll("main section[id]");
if ("IntersectionObserver" in window) {
    const navObserver = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (!entry.isIntersecting) return;
            navLinks.forEach(link =>
                link.classList.toggle("active", link.getAttribute("href") === `#${entry.target.id}`));
        });
    }, { rootMargin: "-45% 0px -50% 0px" });
    sections.forEach(s => navObserver.observe(s));
}


/* =========================================================
   3D ELEMENT TILT INTERACTIONS
   ========================================================= */
const canHover = matchMedia("(hover: hover) and (pointer: fine)").matches;
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

document.querySelectorAll(
    ".learning-card, .subject-card, .resource-card, " +
    ".chalkboard-wrapper, .code-editor, .teacher-notebook, .contact-paper"
).forEach(el => {
    el.classList.add("tilt");
    if (el.matches(".subject-card")) return;   // course cards stay still so the links are easy to click
    if (!canHover || calm) return;

    let max = 6;
    if (el.matches(".notebook")) {
        max = 2.5;
    } else if (el.matches(".chalkboard-wrapper, .contact-paper, .code-editor")) {
        max = 3;
    }

    el.addEventListener("pointermove", e => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        el.style.setProperty("--ry", (x * max * 2).toFixed(2) + "deg");
        el.style.setProperty("--rx", (-y * max * 2).toFixed(2) + "deg");
    });
    el.addEventListener("pointerleave", () => {
        el.style.setProperty("--rx", "0deg");
        el.style.setProperty("--ry", "0deg");
    });
});


/* =========================================================
   HERO FLOATING SYMBOLS
   ========================================================= */
const hero = document.querySelector(".hero");
if (hero) {
    const layer = document.createElement("div");
    layer.className = "float-layer";
    layer.setAttribute("aria-hidden", "true");
    ["{ }", "</>", "( )", "#", "=", "==", "01", "10", "if", "for", "def", "++"].forEach((s, i) => {
        const el = document.createElement("span");
        el.className = "float-symbol";
        el.textContent = s;
        el.style.cssText =
            `left:${(i * 83 + 7) % 94}%;top:${(i * 47 + 11) % 88}%;` +
            `--d:${8 + (i % 4) * 7};--t:${7 + (i % 5) * 2}s;--s:${1.4 + (i % 3) * 0.7}rem;` +
            `animation-delay:${-i * 1.3}s`;
        layer.appendChild(el);
    });
    hero.prepend(layer);
    if (canHover && !calm) {
        hero.addEventListener("pointermove", e => {
            const r = hero.getBoundingClientRect();
            hero.style.setProperty("--px", ((e.clientX - r.left) / r.width - 0.5) * 2);
            hero.style.setProperty("--py", ((e.clientY - r.top) / r.height - 0.5) * 2);
        });
    }
}


/* =========================================================
   MAGNETIC BUTTONS & CLICK SPARKLES
   ========================================================= */
if (canHover && !calm) {
    document.querySelectorAll(".btn, .contact-button").forEach(b => {
        b.addEventListener("pointermove", e => {
            const r = b.getBoundingClientRect();
            b.style.translate =
                `${(e.clientX - r.left - r.width / 2) * 0.15}px ${(e.clientY - r.top - r.height / 2) * 0.25}px`;
        });
        b.addEventListener("pointerleave", () => { b.style.translate = ""; });
    });
}

const sparkLayer = document.getElementById("spark-layer");
if (!calm && sparkLayer) {
    document.addEventListener("click", e => {
        if (e.target.closest(".corner-book-station, .notebook-modal-backdrop, a, button, canvas, input")) return;
        const frag = document.createDocumentFragment();
        for (let i = 0; i < 7; i++) {
            const s = document.createElement("span");
            s.className = "spark";
            s.textContent = ["✦", "✧", "·", "+"][i % 4];
            const a = (Math.PI * 2 * i) / 7 + Math.random();
            const d = 30 + Math.random() * 30;
            s.style.cssText =
                `left:${e.clientX}px;top:${e.clientY}px;` +
                `--dx:${(Math.cos(a) * d).toFixed(1)}px;--dy:${(Math.sin(a) * d).toFixed(1)}px`;
            s.addEventListener("animationend", () => s.remove());
            frag.appendChild(s);
        }
        sparkLayer.appendChild(frag);
    });
}


/* =========================================================
   SCROLL-DRIVEN 3D CORNER NOTEBOOK
   ========================================================= */
const cbStation = document.getElementById("cornerBookStation");
const cbCoverFront = document.getElementById("cbCoverFront");
const cbLeaf1 = document.getElementById("cbLeaf1");
const cbLeaf2 = document.getElementById("cbLeaf2");
const cbLeaf3 = document.getElementById("cbLeaf3");
const cbIndicator = document.getElementById("cornerBookIndicator");

let lastPage = 0;

function clamp(val, min, max) {
    return Math.min(Math.max(val, min), max);
}

function updateCornerBook() {
    const scrollMax = document.documentElement.scrollHeight - window.innerHeight;
    const progress = scrollMax > 0 ? window.scrollY / scrollMax : 0;
    const coverProgress = clamp((progress - 0.02) / 0.16, 0, 1);
    if (cbCoverFront) cbCoverFront.style.transform = `translateZ(10px) rotateY(${-coverProgress * 165}deg)`;
    const leaf1Progress = clamp((progress - 0.18) / 0.24, 0, 1);
    if (cbLeaf1) cbLeaf1.style.transform = `translateZ(8px) rotateY(${-leaf1Progress * 160}deg)`;
    const leaf2Progress = clamp((progress - 0.42) / 0.24, 0, 1);
    if (cbLeaf2) cbLeaf2.style.transform = `translateZ(6px) rotateY(${-leaf2Progress * 155}deg)`;
    const leaf3Progress = clamp((progress - 0.66) / 0.24, 0, 1);
    if (cbLeaf3) cbLeaf3.style.transform = `translateZ(4px) rotateY(${-leaf3Progress * 150}deg)`;

    if (cbIndicator) {
        cbIndicator.classList.remove("finished");
        let currentPage = 0;
        if (progress < 0.05) { cbIndicator.textContent = "Notebook Closed 📖"; currentPage = 0; }
        else if (progress < 0.25) { cbIndicator.textContent = "Opening Notes... ✎"; currentPage = 1; }
        else if (progress < 0.48) { cbIndicator.textContent = "Page 1: Python { }"; currentPage = 2; }
        else if (progress < 0.72) { cbIndicator.textContent = "Page 2: Web </>"; currentPage = 3; }
        else if (progress < 0.92) { cbIndicator.textContent = "Page 3: C & Java #"; currentPage = 4; }
        else {
            cbIndicator.textContent = "✓ Notes Completed!";
            cbIndicator.classList.add("finished");
            currentPage = 5;
        }

        if (currentPage !== lastPage) {
            playPaperFlipSound();
            lastPage = currentPage;
        }
    }
}
window.addEventListener("scroll", updateCornerBook, { passive: true });
updateCornerBook();


/* =========================================================
   NOTEBOOK SPREAD INSPECTION MODAL
   ========================================================= */
const notebookModal = document.getElementById("notebookModal");
const modalCloseBtn = document.getElementById("modalCloseBtn");

function setModal(open) {
    if (!notebookModal) return;
    initAudio();
    playPaperFlipSound();
    notebookModal.classList.toggle("open", open);
    notebookModal.setAttribute("aria-hidden", String(!open));
    document.body.style.overflow = open ? "hidden" : "";

    if (open) {
        if (modalCloseBtn) modalCloseBtn.focus();
    } else {
        if (cbStation) cbStation.focus();
    }
}

if (cbStation && notebookModal) {
    cbStation.addEventListener("click", () => setModal(true));
    cbStation.addEventListener("keydown", e => {
        if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setModal(true);
        }
    });
    if (modalCloseBtn) modalCloseBtn.addEventListener("click", () => setModal(false));
    notebookModal.addEventListener("click", e => {
        if (e.target === notebookModal) setModal(false);
    });
    notebookModal.addEventListener("keydown", e => {
        if (!notebookModal.classList.contains("open")) return;
        if (e.key === "Escape") {
            setModal(false);
            return;
        }
        if (e.key === "Tab") {
            const focusables = notebookModal.querySelectorAll("button, [href], [tabindex]:not([tabindex='-1'])");
            if (focusables.length === 0) return;
            const first = focusables[0];
            const last = focusables[focusables.length - 1];

            if (e.shiftKey && document.activeElement === first) {
                e.preventDefault();
                last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
                e.preventDefault();
                first.focus();
            }
        }
    });
}


/* =========================================================
   WHATSAPP BUTTON
   Put your number between the quotes, digits only with country
   code (India = 91), e.g. "919876543210". Empty = button stays hidden.
   ========================================================= */
const WHATSAPP_NUMBER = "918249454089";

(function () {
    const a = document.getElementById("waLink");
    const n = String(WHATSAPP_NUMBER).replace(/\D/g, "");
    if (!a || n.length < 10) return;
    a.href = "https://wa.me/" + n + "?text=" + encodeURIComponent("Hi Sujal, I'd like to know more about your classes.");
    a.hidden = false;
})();