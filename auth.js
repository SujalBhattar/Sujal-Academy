/* Sujal Academy: shared sign-in state for every page.
   ONE Supabase client (the session itself is stored and refreshed by Supabase), and the nav shows who is signed in.
   Nothing here stores passwords or tokens by hand. */
(function () {
    "use strict";
    var SUPABASE_URL = "https://qmyciaswdybhulorjvig.supabase.co";
    var SUPABASE_KEY = "sb_publishable_r710Qkei8T6XyazYeGuqiQ_8ufOkWQJ";   // publishable key, safe in browser code
    if (!window.supabase || window.saClient) return;

    var client = window.saClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    });

    var accounts = [].slice.call(document.querySelectorAll("[data-account]"));
    var logouts = [].slice.call(document.querySelectorAll("[data-logout]"));
    var here = (location.pathname.split("/").pop() || "index.html") + location.hash;
    accounts.forEach(function (a) { a.style.visibility = "hidden"; });          // no flash of the wrong state

    function paint(session) {
        accounts.forEach(function (a) {
            if (!a.dataset.label) a.dataset.label = a.textContent;
            if (session) {
                var md = session.user.user_metadata || {}, first = String(md.full_name || md.name || "").trim().split(" ")[0];
                a.textContent = first ? "Hi, " + first : "My portal";
                a.href = "portal.html";
            } else {
                a.textContent = a.dataset.label;
                a.href = "portal.html?next=" + encodeURIComponent(here);        // come back to this page after login
            }
            a.style.visibility = "visible";
        });
        logouts.forEach(function (l) { l.hidden = !session; });
    }

    logouts.forEach(function (l) {
        l.addEventListener("click", function (e) {
            e.preventDefault();
            client.auth.signOut().then(function () { paint(null); }, function () { paint(null); });
        });
    });

    client.auth.getSession().then(function (r) { paint(r && r.data ? r.data.session : null); }, function () { paint(null); });
    client.auth.onAuthStateChange(function (event, session) { paint(session); });   // the only listener on public pages
})();
