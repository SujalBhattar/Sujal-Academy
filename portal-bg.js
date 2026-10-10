/* Portal background: a rain of code glyphs with floating code windows (different from the main site's world) */
(function () {
    if (!window.THREE) return;
    const T = THREE, calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const lite = innerWidth < 800 || (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
    const GOLD = 0xd8bd68, CHALK = 0xb7c9bd;

    const canvas = document.createElement("canvas"); canvas.id = "world"; canvas.setAttribute("aria-hidden", "true");
    document.body.prepend(canvas);
    let renderer; try { renderer = new T.WebGLRenderer({ canvas, antialias: false, alpha: true }); } catch (err) { canvas.remove(); return; }   // no WebGL: just skip the background
    renderer.setPixelRatio(Math.min(devicePixelRatio, lite ? 1.25 : 2));
    const scene = new T.Scene(); scene.fog = new T.FogExp2(0x0c0b09, 0.03);
    const camera = new T.PerspectiveCamera(60, 1, 0.1, 200); camera.position.set(0, 0, 12);

    /* glyph textures (one per symbol) */
    const GLYPHS = ["0", "1", "{", "}", "<", ">", "/", "=", ";", "#", "(", ")"];
    const glyphTex = g => {
        const c = document.createElement("canvas"); c.width = c.height = 64;
        const x = c.getContext("2d"); x.fillStyle = "#fff"; x.font = '500 46px "DM Mono", monospace';
        x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(g, 32, 35);
        return new T.CanvasTexture(c);
    };

    /* columns of falling glyphs: a bright head with a fading trail of symbols above it */
    const COLS = lite ? 20 : 46, K = 14, GAP = 1.25, TOP = 20, BOTTOM = -22;
    const cols = [];
    for (let c = 0; c < COLS; c++) cols.push({ x: Math.round((Math.random() - .5) * 56 / 1.6) * 1.6, z: -36 + Math.random() * 40, y: BOTTOM + Math.random() * (TOP - BOTTOM), v: 0 });
    cols.forEach(c => { c.v = 1.2 + (c.z + 36) / 40 * 2.2; });                 // nearer columns fall faster

    const groups = GLYPHS.map((g, gi) => ({ pts: [], mat: new T.PointsMaterial({ map: glyphTex(g), color: gi % 3 === 2 ? GOLD : CHALK, size: 1.1, transparent: true, opacity: .6, depthWrite: false, alphaTest: .05 }), gi }));
    cols.forEach((c, ci) => { for (let k = 1; k <= K; k++) groups[Math.floor(Math.random() * GLYPHS.length)].pts.push({ ci, k }); });
    groups.forEach(g => {
        g.pos = new Float32Array(g.pts.length * 3);
        g.geo = new T.BufferGeometry(); g.geo.setAttribute("position", new T.BufferAttribute(g.pos, 3));
        const pts = new T.Points(g.geo, g.mat); pts.frustumCulled = false; scene.add(pts);   // positions change every frame
    });
    const headPos = new Float32Array(COLS * 3), headGeo = new T.BufferGeometry();
    headGeo.setAttribute("position", new T.BufferAttribute(headPos, 3));
    scene.add(Object.assign(new T.Points(headGeo, new T.PointsMaterial({ map: glyphTex("1"), color: 0xfff1c2, size: 1.5, transparent: true, opacity: .95, depthWrite: false, alphaTest: .05 })), { frustumCulled: false }));

    /* floating code windows */
    const wins = [];
    const seg = (arr, x1, y1, x2, y2) => arr.push(x1, y1, 0, x2, y2, 0);
    for (let i = 0; i < (lite ? 3 : 5); i++) {
        const w = new T.Group();
        w.add(new T.LineSegments(new T.EdgesGeometry(new T.PlaneGeometry(4.4, 2.8)), new T.LineBasicMaterial({ color: GOLD, transparent: true, opacity: .45 })));
        const L = []; seg(L, -2.2, .9, 2.2, .9);                                  // title bar
        [[-1.8, .4, .6], [-1.5, 0, 1.1], [-1.5, -.4, .5], [-1.8, -.8, 1.4]].forEach(([x, y, len]) => seg(L, x, y, x + len, y));
        const lg = new T.BufferGeometry(); lg.setAttribute("position", new T.Float32BufferAttribute(L, 3));
        w.add(new T.LineSegments(lg, new T.LineBasicMaterial({ color: CHALK, transparent: true, opacity: .35 })));
        const side = i % 2 ? 1 : -1;
        w.position.set(side * (8 + Math.random() * 7), (Math.random() - .5) * 11, -4 - Math.random() * 14);
        w.userData = { s: Math.random() * 6, y0: w.position.y, r: (Math.random() - .5) * .5 };
        scene.add(w); wins.push(w);
    }

    let mx = 0, my = 0, sx = 0, sy = 0, lastW = 0, lastH = 0;
    addEventListener("pointermove", e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; }, { passive: true });
    const resize = () => {
        const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
        if (w === lastW && Math.abs(h - lastH) < 140) return;
        lastW = w; lastH = h;
        renderer.setSize(w, h, false); camera.aspect = w / h;
        camera.fov = camera.aspect < 1 ? Math.min(90, 60 / Math.pow(camera.aspect, .5)) : 60;
        camera.updateProjectionMatrix();
        if (calm) frame(0, 0);
    };

    function frame(t, dt) {
        sx += (mx - sx) * .04; sy += (my - sy) * .04;
        cols.forEach(c => { c.y -= c.v * dt; if (c.y < BOTTOM) { c.y = TOP + Math.random() * 8; c.x = Math.round((Math.random() - .5) * 56 / 1.6) * 1.6; } });
        groups.forEach(g => {
            g.pts.forEach((p, i) => { const c = cols[p.ci]; g.pos[i * 3] = c.x; g.pos[i * 3 + 1] = c.y + p.k * GAP; g.pos[i * 3 + 2] = c.z; });
            g.geo.attributes.position.needsUpdate = true;
            g.mat.opacity = .5 + Math.sin(t * .7 + g.gi) * .12;
        });
        cols.forEach((c, i) => { headPos[i * 3] = c.x; headPos[i * 3 + 1] = c.y; headPos[i * 3 + 2] = c.z; });
        headGeo.attributes.position.needsUpdate = true;
        wins.forEach(w => { const u = w.userData; w.position.y = u.y0 + Math.sin(t * .35 + u.s) * .7; w.rotation.y = Math.sin(t * .25 + u.s) * .35 + u.r; w.rotation.x = Math.sin(t * .2 + u.s) * .08; });
        camera.position.set(sx * 2.5, -sy * 1.4, 12);   // fixed view: scrolling no longer moves the camera
        camera.lookAt(sx * 1.2, 0, 0);
        renderer.render(scene, camera);
    }
    addEventListener("resize", resize); resize();
    if (calm) { addEventListener("scroll", () => requestAnimationFrame(() => frame(0, 0)), { passive: true }); frame(0, 0); return; }
    const clock = new T.Clock();
    (function loop() { const dt = Math.min(clock.getDelta(), .05); frame(clock.elapsedTime, dt); requestAnimationFrame(loop); })();
})();
