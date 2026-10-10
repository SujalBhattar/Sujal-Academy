/* Sujal Academy: one continuous 3D world. Scroll = flying through it. */
(function () {
    if (!window.THREE) return;
    const T = THREE, calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const small = innerWidth < 800, lite = small || (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4, GOLD = 0xd8bd68, CHALK = 0xb7c9bd;

    const canvas = document.createElement("canvas"); canvas.id = "world"; canvas.setAttribute("aria-hidden", "true");
    document.body.prepend(canvas);
    const bar = document.createElement("div"); bar.id = "worldProgress"; document.body.prepend(bar);

    let renderer; try { renderer = new T.WebGLRenderer({ canvas, antialias: !lite, alpha: true }); } catch (err) { canvas.remove(); bar.remove(); return; }   // no WebGL: page still works
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    const scene = new T.Scene(); scene.fog = new T.FogExp2(0x0c0b09, 0.022);
    const camera = new T.PerspectiveCamera(60, 1, 0.1, 300);
    const wire = (c, o = 0.5) => new T.MeshBasicMaterial({ color: c, wireframe: true, transparent: true, opacity: o });
    const solid = (c, o = 1) => new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o });

    /* flight path: hero -> maths -> science -> code lab -> finale */
    const path = new T.CatmullRomCurve3([
        [0, 0, 10], [-2, 1, -8], [3, 0, -30], [-3, 1, -55], [3, -0.5, -82], [0, 0, -108], [0, 0, -122]
    ].map(p => new T.Vector3(...p)));

    /* drifting chalk dust that twinkles */
    const N = lite ? 600 : 1800, pos = new Float32Array(N * 3), ph = new Float32Array(N);
    for (let i = 0; i < N; i++) {
        pos.set([(Math.random() - .5) * 60, (Math.random() - .5) * 34, 14 - Math.random() * 145], i * 3);
        ph[i] = Math.random() * 6.28;
    }
    const dustGeo = new T.BufferGeometry(); dustGeo.setAttribute("position", new T.BufferAttribute(pos, 3));
    const dust = new T.Points(dustGeo, new T.PointsMaterial({ color: GOLD, size: .09, transparent: true, opacity: .7, depthWrite: false }));
    scene.add(dust);

    /* zone 0, hero: breathing wire knot */
    const knot = new T.Mesh(new T.TorusKnotGeometry(2.2, .5, 140, 14), wire(GOLD, .28));
    knot.position.set(6, 0, -4); scene.add(knot);

    /* zone 1, signal: living wave surface + floating bits */
    const GW = lite ? 18 : 34, GD = lite ? 12 : 22, sg = new T.PlaneGeometry(26, 16, GW, GD); sg.rotateX(-Math.PI / 2);
    const surf = new T.Mesh(sg, wire(CHALK, .3)); surf.position.set(0, -5, -30); scene.add(surf);
    const base = Float32Array.from(sg.attributes.position.array);
    const polys = [];
    for (let i = 0; i < 5; i++) {
        const g = [new T.BoxGeometry(1.4, 1.4, 1.4), new T.BoxGeometry(1, 1, 1), new T.OctahedronGeometry(1)][i % 3];
        const m = new T.Mesh(g, wire(GOLD, .45)); m.scale.setScalar(.6 + Math.random() * .8);
        m.position.set(-9 + i * 4.5, 2 + Math.random() * 4, -30 - Math.random() * 10); m.userData.s = Math.random() * 6; m.userData.y0 = m.position.y; scene.add(m); polys.push(m);
    }

    /* zone 2, networks: nodes, links and data packets travelling along them */
    const atom = new T.Group(); atom.position.set(6, 0, -55);
    const nodes = [];
    for (let i = 0; i < 14; i++) {
        const v = new T.Vector3().setFromSphericalCoords(3.6, Math.acos(1 - 2 * (i + .5) / 14), Math.PI * (1 + Math.sqrt(5)) * i);
        nodes.push(v);
        const m = new T.Mesh(new T.SphereGeometry(.17, 10, 8), solid(i % 3 ? CHALK : GOLD)); m.position.copy(v); atom.add(m);
    }
    const links = [], lp = [];
    nodes.forEach((p, i) => nodes.forEach((q, j) => { if (j > i && p.distanceTo(q) < 4.2) { links.push([p, q]); lp.push(p.x, p.y, p.z, q.x, q.y, q.z); } }));
    const lg = new T.BufferGeometry(); lg.setAttribute("position", new T.Float32BufferAttribute(lp, 3));
    atom.add(new T.LineSegments(lg, new T.LineBasicMaterial({ color: CHALK, transparent: true, opacity: .35 })));
    const electrons = links.slice(0, 10).map((l, i) => { const e = new T.Mesh(new T.SphereGeometry(.1, 8, 6), solid(0xffffff)); e.userData = { l, o: i * .37 }; atom.add(e); return e; });
    scene.add(atom);

    /* zone 3, code lab: grid of cubes bobbing like a data city */
    const cubes = new T.InstancedMesh(new T.BoxGeometry(.7, 1, .7), wire(CHALK, .4), 120);
    const cm = new T.Object3D(), cdata = [];
    for (let i = 0; i < 120; i++) cdata.push({ x: -10 + (i % 12) * 1.8, z: -84 - Math.floor(i / 12) * 1.8, p: Math.random() * 6, h: .6 + Math.random() * 2.6 });
    cubes.position.set(0, -4.5, 0); cubes.frustumCulled = false; scene.add(cubes);   // instances sit far from the mesh origin: without this the code-lab city gets culled

    /* finale: portal rings */
    const portal = new T.Group(); portal.position.set(0, 0, -116);
    for (let i = 0; i < 5; i++) portal.add(new T.Mesh(new T.TorusGeometry(2 + i * 1.1, .03, 8, 100), solid(i % 2 ? CHALK : GOLD, .75 - i * .1)));
    scene.add(portal);

    /* input + scroll */
    let fr = 0, baseFov = 60, lastW = 0, lastH = 0, target = 0, prog = 0, mx = 0, my = 0, sx = 0, sy = 0;
    const readScroll = () => {
        const m = document.documentElement.scrollHeight - innerHeight;
        target = m > 0 ? scrollY / m : 0; bar.style.transform = `scaleX(${target})`;
    };
    addEventListener("scroll", readScroll, { passive: true });
    addEventListener("pointermove", e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; }, { passive: true });
    const resize = () => {
        const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
        if (w === lastW && Math.abs(h - lastH) < 140) return;      // ignore mobile URL-bar jitter
        lastW = w; lastH = h;
        renderer.setPixelRatio(Math.min(devicePixelRatio, lite ? 1.25 : 2));
        renderer.setSize(w, h, false); camera.aspect = w / h;
        baseFov = camera.aspect < 1 ? Math.min(92, 60 / Math.pow(camera.aspect, .55)) : 60;   // keep width of view on portrait
        const spread = Math.min(1, Math.max(.4, camera.aspect / 1.5));                         // pull side objects inward on narrow screens
        knot.position.x = 6 * spread; atom.position.x = 6 * spread;
        camera.updateProjectionMatrix();
    };
    addEventListener("resize", resize); resize(); readScroll();

    const p1 = new T.Vector3(), p2 = new T.Vector3(), clock = new T.Clock();
    function frame() {
        const t = calm ? 0 : clock.getElapsedTime();
        prog += (target - prog) * (calm ? 1 : .06);            // smooth, inertial flight
        sx += (mx - sx) * .05; sy += (my - sy) * .05;

        path.getPoint(Math.min(prog, .999), p1); path.getPoint(Math.min(prog + .03, 1), p2);
        camera.position.set(p1.x + sx * 1.6 + Math.sin(t * .4) * .25, p1.y - sy * 1 + Math.cos(t * .5) * .2, p1.z);
        camera.lookAt(p2.x + sx * 2, p2.y - sy * 1.2, p2.z);
        camera.fov = baseFov + Math.sin(t * .35) * 1.2 + Math.abs(target - prog) * 140; camera.updateProjectionMatrix(); // speed "stretch"

        knot.rotation.x = t * .15; knot.rotation.y = t * .22; knot.scale.setScalar(1 + Math.sin(t * .9) * .06);
        fr++;
        if (!lite || fr % 2 === 0) {                 // low-end phones: update the wave every other frame
            const a = sg.attributes.position;
            for (let i = 0; i < a.count; i++) {
                const x = base[i * 3], z = base[i * 3 + 2];
                a.array[i * 3 + 1] = Math.sin(x * .5 + t * .9) * .8 + Math.cos(z * .6 + t * .7) * .6;
            }
            a.needsUpdate = true;
        }
        polys.forEach(m => { m.rotation.x = t * .3 + m.userData.s; m.rotation.y = t * .4; m.position.y = m.userData.y0 + Math.sin(t * .6 + m.userData.s) * .5; });
        atom.rotation.y = t * .25;
        electrons.forEach(e => { const u = e.userData; e.position.lerpVectors(u.l[0], u.l[1], (t * .5 + u.o) % 1); });
        cdata.forEach((c, i) => { const h = c.h + Math.sin(t * 1.2 + c.p) * .5; cm.position.set(c.x, h / 2, c.z); cm.scale.set(1, h, 1); cm.updateMatrix(); cubes.setMatrixAt(i, cm.matrix); });
        cubes.instanceMatrix.needsUpdate = true;
        portal.children.forEach((r, i) => { r.rotation.z = t * (.2 + i * .07) * (i % 2 ? -1 : 1); r.scale.setScalar(1 + Math.sin(t * 1.1 + i) * .04); });
        dust.rotation.y = Math.sin(t * .05) * .05; dust.material.opacity = .55 + Math.sin(t * .8) * .15;  // the whole space breathes

        renderer.render(scene, camera);
        if (!calm) requestAnimationFrame(frame);
    }
    calm ? (addEventListener("scroll", () => requestAnimationFrame(frame), { passive: true }), frame()) : frame();
})();
