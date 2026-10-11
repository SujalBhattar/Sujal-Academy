/* Sujal Academy student portal: login, notes, progress, teacher tools (Supabase) */
(function () {
    "use strict";

    /* ====== 1. PASTE YOUR SUPABASE DETAILS HERE (Supabase -> Project Settings -> API) ====== */
    const SUPABASE_URL = "https://qmyciaswdybhulorjvig.supabase.co";
    const SUPABASE_KEY = "sb_publishable_r710Qkei8T6XyazYeGuqiQ_8ufOkWQJ";   // publishable key (safe in browser code)
    /* ======================================================================================= */

    const COURSES = ["Python", "C", "C++", "Java", "JavaScript", "HTML & CSS"];   // languages shown in the dropdowns: add or remove freely
    const BUCKET = "notes";
    const NEXT = (function () { const n = new URLSearchParams(location.search).get("next"); return n && /^[a-z0-9._-]+\.html(#[\w\/-]*)?$/i.test(n) ? n : null; })();   // page to return to after login (own pages only)

    const $ = id => document.getElementById(id);
    const show = (el, on) => { if (el) el.hidden = !on; };
    const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

    const nice = m => /invalid login/i.test(m) ? "Wrong email or password." : /not confirmed/i.test(m) ? "Please confirm your email first. Check your inbox." : /rate limit/i.test(m) ? "Too many tries. Wait a minute and try again." : m;
    const msgEl = $("msg");
    let msgTimer;
    function say(text, err) {
        if (!msgEl) return;
        clearTimeout(msgTimer);
        msgEl.textContent = text; msgEl.classList.toggle("err", !!err); msgEl.hidden = !text;
        if (text && !err) msgTimer = setTimeout(() => { msgEl.hidden = true; }, 5000);
    }

    /* never leave the page blank: if config or the library is missing, show the "Opening soon" card */
    if (!SUPABASE_URL || !SUPABASE_KEY || !window.supabase) {
        show($("setup"), true);
        if (SUPABASE_URL || SUPABASE_KEY) say("Could not load the login service. Please refresh.", true);
        else console.warn("[portal] Add SUPABASE_URL and SUPABASE_KEY at the top of portal.js");
        return;
    }

    const sb = window.saClient || window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);   // reuse the shared client
    let opening = false, recovering = false, filter = "All", user = null, isAdmin = false, profile = null, notes = [], done = new Set();

    /* ---------- landing: typing terminal ---------- */
    (function typeTerminal() {
        const el = $("termBody"); if (!el) return;
        const lines = [
            ["# your first program\n", ""], ['name = "student"\n', ""], ['print("Hello,", name)\n', ""], ["Hello, student\n", "t-out"]
        ];
        if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
            el.innerHTML = lines.map(l => `<span class="${l[1]}">${esc(l[0])}</span>`).join(""); return;
        }
        let li = 0, ci = 0, html = "";
        (function tick() {
            if (li >= lines.length) { setTimeout(() => { li = 0; ci = 0; html = ""; tick(); }, 3500); return; }
            const [txt, cls] = lines[li];
            if (cls) { html += `<span class="${cls}">${esc(txt)}</span>`; li++; el.innerHTML = html; return setTimeout(tick, 500); }
            ci++; el.innerHTML = html + esc(txt.slice(0, ci)) + '<span class="t-cur"></span>';
            if (ci >= txt.length) { html += esc(txt); li++; ci = 0; setTimeout(tick, 350); } else setTimeout(tick, 55);
        })();
    })();

    /* ---------- tabs ---------- */
    function tab(login) {
        $("tabLogin").classList.toggle("is-on", login); $("tabSignup").classList.toggle("is-on", !login);
        show($("loginForm"), login); show($("signupForm"), !login);
    }
    $("tabLogin").onclick = () => tab(true);
    $("tabSignup").onclick = () => tab(false);

    /* ---------- auth ---------- */
    $("loginForm").addEventListener("submit", async e => {
        e.preventDefault();
        const btn = e.target.querySelector("button[type=submit]"); btn.disabled = true;
        const { error } = await sb.auth.signInWithPassword({ email: $("loginEmail").value.trim(), password: $("loginPass").value });
        btn.disabled = false;
        say(error ? nice(error.message) : "", !!error);
    });

    $("signupForm").addEventListener("submit", async e => {
        e.preventDefault();
        const btn = e.target.querySelector("button[type=submit]"); btn.disabled = true;
        const name = $("signName").value.trim();
        const { data, error } = await sb.auth.signUp({
            email: $("signEmail").value.trim(), password: $("signPass").value, options: { data: { name, full_name: name } }
        });
        btn.disabled = false;
        if (error) return say(error.message, true);
        if (data.user && data.user.identities && !data.user.identities.length) return say("This email already has an account. Try logging in.", true);
        if (!data.session) { say("Account created! Check your email to confirm, then log in."); tab(true); $("loginEmail").value = $("signEmail").value; }
    });

    $("forgotBtn").onclick = async () => {
        const email = $("loginEmail").value.trim();
        if (!email) return say("Type your email above first, then tap “Forgot password?”.", true);
        const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
        say(error ? error.message : "Password reset link sent. Check your email.", !!error);
    };

    $("logoutBtn").onclick = async () => { await sb.auth.signOut(); };

    /* ---------- screens ---------- */
    function showLanding() {
        user = null; show($("recover"), false); show($("app"), false); show($("landing"), true); show($("logoutBtn"), false);
    }

    async function showApp(u) {
        if (recovering) return;
        user = u; show($("landing"), false); show($("app"), true); show($("logoutBtn"), true);
        fillCourseSelects();

        const md = u.user_metadata || {}, meta = md.full_name || md.name || "";
        let { data: p } = await sb.from("profiles").select("*").eq("id", u.id).maybeSingle();
        if (!p) {
            const row = { id: u.id, full_name: meta || (u.email || "").split("@")[0] };
            const r = await sb.from("profiles").upsert(row).select().maybeSingle();
            if (r.error) say("Could not create your profile: " + r.error.message, true);
            p = r.data || row;
        }
        if (!p.full_name) {                              // profile exists but has no name yet: fill it in
            p.full_name = meta || (u.email || "").split("@")[0];
            sb.from("profiles").update({ full_name: p.full_name }).eq("id", u.id).then(() => { });
        }
        profile = p; updateStreak();
        sb.from("profiles").update({ last_opened: new Date().toISOString() }).eq("id", u.id).then(() => { }, () => { });   // optional column

        const adm = await sb.rpc("is_admin");
        isAdmin = adm.data === true;
        show($("adminPanel"), isAdmin); show($("studentsPanel"), isAdmin);

        $("hello").textContent = "Hi, " + (profile.full_name || "student") + "!";
        $("studyCourse").value = COURSES.includes(profile.course) ? profile.course : COURSES[0];
        $("studyTopic").value = profile.topic || "";
        setTopics($("studyCourse").value);
        await loadNotes();
        renderResume();
        if (isAdmin) loadStudents();
    }

    function fillCourseSelects() {
        ["studyCourse", "upCourse"].forEach(id => {
            const s = $(id); if (s && !s.options.length) s.innerHTML = COURSES.map(c => `<option>${esc(c)}</option>`).join("");
        });
    }

    /* ---------- weekly streak, next up, last seen ---------- */
    let nextNote = null;
    const weekKey = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0"); };
    function updateStreak() {
        if (!("streak" in profile)) { $("streakText").textContent = ""; return; }   // columns not added yet (see portal-setup.sql)
        const now = weekKey(new Date()), prev = weekKey(Date.now() - 7 * 864e5);
        if (profile.streak_week !== now) {
            profile.streak = profile.streak_week === prev ? (profile.streak || 0) + 1 : 1;
            profile.streak_week = now;
            sb.from("profiles").update({ streak: profile.streak, streak_week: now }).eq("id", user.id).then(() => { }, () => { });
        }
        const n = profile.streak || 1;
        $("streakText").textContent = n > 1 ? `🔥 ${n} weeks in a row` : "🔥 Week 1. Come back next week to keep it going.";
    }
    function renderNextUp() {
        const left = notes.filter(n => !done.has(n.id));
        nextNote = left.find(n => profile && n.course === profile.course) || left[0] || null;
        show($("nextUp"), notes.length > 0);
        $("nextText").textContent = nextNote ? `${nextNote.title} (${nextNote.course})` : "All caught up. Great work!";
        show($("nextBtn"), !!nextNote);
    }
    $("nextBtn").onclick = async () => {
        if (!nextNote) return;
        const w = window.open("", "_blank");
        const { data, error } = await sb.storage.from(BUCKET).createSignedUrl(nextNote.file_path, 300);
        if (error) { if (w) w.close(); return say("Could not open file: " + error.message, true); }
        if (w) w.location = data.signedUrl; else location.href = data.signedUrl;
    };
    const ago = iso => { const m = (Date.now() - new Date(iso)) / 60000; if (m < 2) return "just now"; if (m < 60) return Math.round(m) + "m ago"; const h = m / 60; if (h < 48) return Math.round(h) + "h ago"; return Math.round(h / 24) + "d ago"; };

    /* ---------- topic suggestions ---------- */
    const TOPICS = {
        "Python": ["Variables", "Loops", "Functions", "Lists", "Strings", "Projects"],
        "C": ["Variables & types", "Loops", "Arrays", "Functions", "Pointers"],
        "C++": ["Basics", "Loops", "Functions", "Classes & objects", "Arrays"],
        "Java": ["Basics", "Loops", "Arrays", "Methods", "OOP"],
        "JavaScript": ["Variables", "Functions", "DOM", "Events", "Projects"],
        "HTML & CSS": ["Tags", "Links", "Images", "Forms", "Flexbox"]
    };
    function setTopics(c) { $("topicList").innerHTML = (TOPICS[c] || []).map(t => `<option value="${esc(t)}">`).join(""); }
    $("studyCourse").addEventListener("change", e => setTopics(e.target.value));

    /* ---------- notes filter ---------- */
    function renderFilter(order) {
        const have = order.filter(c => notes.some(n => n.course === c)), box = $("courseFilter");
        if (filter !== "All" && !have.includes(filter)) filter = "All";
        box.innerHTML = have.length < 2 ? "" : ["All", ...have].map(c =>
            `<button type="button" class="p-chip${c === filter ? " is-on" : ""}" data-f="${esc(c)}" aria-pressed="${c === filter}">${esc(c)}</button>`).join("");
    }
    $("courseFilter").addEventListener("click", e => {
        const b = e.target.closest("[data-f]"); if (!b) return;
        filter = b.dataset.f; $("notesList").classList.remove("p-anim"); renderNotes();
        const again = document.querySelector(`#courseFilter [data-f="${CSS.escape(filter)}"]`); if (again) again.focus();
    });

    /* ---------- study + resume ---------- */
    $("studyForm").addEventListener("submit", async e => {
        e.preventDefault();
        const patch = { course: $("studyCourse").value, topic: $("studyTopic").value.trim() };
        const { error } = await sb.from("profiles").update(patch).eq("id", user.id);
        if (error) return say(error.message, true);
        Object.assign(profile, patch); renderResume(); say("Saved ✓");
    });

    function renderResume() {
        const t = profile && profile.topic;
        $("resumeText").textContent = t ? `${profile.course}: ${t}` : "Nothing saved yet. Pick a language and topic below.";
        show($("resumeBtn"), !!t);
        $("lastOpened").textContent = profile && profile.last_opened ? "Last opened: " + new Date(profile.last_opened).toLocaleString() : "";
    }
    $("resumeBtn").onclick = () => {
        if (filter !== "All" && filter !== profile.course) { filter = "All"; renderNotes(); }
        const h = [...document.querySelectorAll(".p-course")].find(c => c.dataset.course === profile.course); let el = h || $("notesList");
        for (let s = h && h.nextElementSibling; s && !s.classList.contains("p-course"); s = s.nextElementSibling) if (!s.classList.contains("is-done")) { el = s; break; }   // jump to the first unfinished note
        el.scrollIntoView({ behavior: "smooth", block: "start" });
    };

    /* ---------- notes + progress ---------- */
    async function loadNotes() {
        const [n, pr] = await Promise.all([
            sb.from("notes").select("*").order("created_at", { ascending: true }),
            sb.from("progress").select("note_id,done").eq("user_id", user.id)
        ]);
        if (n.error) say("Could not load notes: " + n.error.message, true);
        notes = n.data || [];
        done = new Set((pr.data || []).filter(r => r.done).map(r => r.note_id));
        $("notesList").classList.add("p-anim");
        renderNotes();
    }

    function renderNotes() {
        const list = $("notesList");
        if (!notes.length) { $("courseFilter").innerHTML = ""; list.innerHTML = '<div class="p-empty">No notes yet. Your teacher will add them soon.</div>'; }
        else {
            let num = 0; const order = [...COURSES, ...new Set(notes.map(n => n.course).filter(c => !COURSES.includes(c)))];
            renderFilter(order);
            list.innerHTML = order.filter(c => filter === "All" || c === filter).map((course, i) => {
                const items = notes.filter(n => n.course === course); if (!items.length) return ""; num++;
                return `<div class="p-course" data-course="${esc(course)}"><b>${String(num).padStart(2, "0")}</b>${esc(course.toUpperCase())}</div>` +
                    items.map(n => `
                    <div class="p-note${done.has(n.id) ? " is-done" : ""}" data-id="${esc(n.id)}" style="--i:${items.indexOf(n)}">
                        <input class="p-check" type="checkbox" aria-label="Mark done" ${done.has(n.id) ? "checked" : ""}>
                        <div><h3>${esc(n.title)}</h3>${n.description ? `<p>${esc(n.description)}</p>` : ""}</div>
                        ${done.has(n.id) ? '<span class="p-stamp">DONE</span>' : ""}
                        <div class="p-actions">
                            <button class="p-btn p-ghost" data-act="open" type="button">Open</button>
                            ${isAdmin ? '<button class="p-btn p-ghost p-danger" data-act="del" type="button">Delete</button>' : ""}
                        </div>
                    </div>`).join("");
            }).join("");
        }
        const total = notes.length, d = notes.filter(n => done.has(n.id)).length, pct = total ? Math.round(d / total * 100) : 0;
        $("barFill").style.width = pct + "%";
        $("progressText").textContent = total ? `${d} of ${total} notes done (${pct}%)` : "No notes yet";
        renderNextUp();
    }

    $("notesList").addEventListener("change", async e => {
        if (!e.target.classList.contains("p-check")) return;
        const nn = notes.find(n => String(n.id) === e.target.closest(".p-note").dataset.id); if (!nn) return;   // ids are numbers in the database, dataset values are text
        const id = nn.id, on = e.target.checked;
        $("notesList").classList.remove("p-anim");   // no replay of the entrance animation on every tick
        on ? done.add(id) : done.delete(id); renderNotes();
        const cb = document.querySelector('.p-note[data-id="' + CSS.escape(id) + '"] .p-check'); if (cb) cb.focus();   // keep keyboard focus
        const { error } = await sb.from("progress").upsert({ user_id: user.id, note_id: id, done: on }, { onConflict: "user_id,note_id" });
        if (error) { say("Could not save progress: " + error.message, true); on ? done.delete(id) : done.add(id); renderNotes(); }
    });

    $("notesList").addEventListener("click", async e => {
        const btn = e.target.closest("button[data-act]"); if (!btn) return;
        const note = notes.find(n => String(n.id) === btn.closest(".p-note").dataset.id); if (!note) return;
        if (btn.dataset.act === "open") {
            const w = window.open("", "_blank");                           // open first so popup blockers allow it
            const { data, error } = await sb.storage.from(BUCKET).createSignedUrl(note.file_path, 300);
            if (error) { if (w) w.close(); return say("Could not open file: " + error.message, true); }
            if (w) w.location = data.signedUrl; else location.href = data.signedUrl;
        } else if (btn.dataset.act === "del") {
            if (!confirm(`Delete “${note.title}” for everyone?`)) return;
            const { error } = await sb.from("notes").delete().eq("id", note.id);
            if (error) return say(error.message, true);
            await sb.storage.from(BUCKET).remove([note.file_path]);   // row first, file second: a failure never leaves a broken note
            say("Deleted"); loadNotes(); loadStudents();
        }
    });

    /* ---------- teacher: upload ---------- */
    $("uploadForm").addEventListener("submit", async e => {
        e.preventDefault();
        const file = $("upFile").files[0]; if (!file) return;
        if (file.size > 25 * 1024 * 1024) return say("File is over 25 MB.", true);
        const btn = $("upBtn"); btn.disabled = true; btn.textContent = "Uploading…";
        const course = $("upCourse").value;
        const path = `${course.toLowerCase().replace(/[^a-z0-9]+/g, "-")}/${Date.now()}-${file.name.replace(/[^\w.\-]+/g, "_")}`;
        const up = await sb.storage.from(BUCKET).upload(path, file, { contentType: file.type || undefined });
        if (up.error) { btn.disabled = false; btn.textContent = "Upload"; return say("Upload failed: " + up.error.message, true); }
        const ins = await sb.from("notes").insert({ title: $("upTitle").value.trim(), course, description: $("upDesc").value.trim() || null, file_path: path });
        btn.disabled = false; btn.textContent = "Upload";
        if (ins.error) { await sb.storage.from(BUCKET).remove([path]); return say("Could not save note: " + ins.error.message, true); }
        e.target.reset(); fillCourseSelects(); say("Uploaded ✓"); loadNotes(); loadStudents();
    });

    /* ---------- teacher: students overview ---------- */
    async function loadStudents() {
        if (!isAdmin) return;
        const [p, pr] = await Promise.all([
            sb.from("profiles").select("*").order("full_name"),
            sb.from("progress").select("user_id,note_id,done")
        ]);
        const box = $("studentsList");
        if (p.error) { box.textContent = "Could not load students: " + p.error.message; return; }
        const counts = {}, ids = new Set(notes.map(n => n.id));
        (pr.data || []).forEach(r => { if (r.done && ids.has(r.note_id)) counts[r.user_id] = (counts[r.user_id] || 0) + 1; });
        const total = notes.length;
        const rows = (p.data || []).filter(s => s.id !== user.id);
        $("studentsPanel").querySelector("h2").textContent = "MY STUDENTS (" + rows.length + ")";
        box.innerHTML = rows.length ? rows.map(s => {
            const d = counts[s.id] || 0, pct = total ? Math.min(100, Math.round(d / total * 100)) : 0;
            return `<div class="p-stu"><strong>${esc(s.full_name || "Student")}${s.last_opened ? `<small class="p-seen">seen ${ago(s.last_opened)}</small>` : ""}</strong>
                <span>${s.topic ? esc((s.course || "") + ": " + s.topic) : "—"}</span>
                <div><span>${d}/${total} done</span><div class="p-mini"><i style="width:${pct}%"></i></div></div></div>`;
        }).join("") : '<p class="p-muted">No students have signed up yet.</p>';
    }

    /* ---------- password reset (opened from the email link) ---------- */
    function showRecover() {
        show($("landing"), false); show($("app"), false); show($("logoutBtn"), false); show($("recover"), true);
        $("newPass").focus();
    }
    $("recoverForm").addEventListener("submit", async e => {
        e.preventDefault();
        const a = $("newPass").value, b = $("newPass2").value;
        if (a !== b) return say("The two passwords don't match.", true);
        const btn = e.target.querySelector("button[type=submit]"); btn.disabled = true;
        const r = await sb.auth.updateUser({ password: a });
        btn.disabled = false;
        if (r.error) return say(r.error.message, true);
        e.target.reset(); recovering = false; show($("recover"), false); say("Password updated ✓");
        const { data } = await sb.auth.getSession();
        if (data.session) showApp(data.session.user); else showLanding();
    });
    $("recoverCancel").onclick = async () => { recovering = false; await sb.auth.signOut(); };

    /* ---------- session handling ---------- */
    sb.auth.onAuthStateChange((event, session) => {
        if (event === "PASSWORD_RECOVERY") { recovering = true; showRecover(); return; }
        if (event === "SIGNED_OUT" || !session) { recovering = false; return showLanding(); }
        if (recovering) return;
        if (user && session.user.id === user.id && event !== "INITIAL_SESSION") return;   // ignore tab-refocus / token refresh re-fires
        if (event === "SIGNED_IN" && NEXT) { location.href = NEXT; return; }
        if (opening) return; opening = true;
        setTimeout(() => showApp(session.user).finally(() => { opening = false; }), 0);       // avoid awaiting supabase calls inside the auth callback
    });

    sb.auth.getSession().then(({ data }) => { if (!data.session) showLanding(); });
})();
