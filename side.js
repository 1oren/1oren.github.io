/* The sidebar's live values.
   The clock is pinned to Athens on purpose: it says what time it is where
   Loren is, not where the visitor is, which is the only reason to put a
   clock on a personal site at all. */
(function () {
    var side = document.getElementById('side');
    if (!side) return;

    function set(name, text) {
        var el = side.querySelector('[data-' + name + ']');
        if (el) el.textContent = text;
    }

    /* ---------- the skills block, repeated under work on narrow screens ----
       #side is not rendered below 1100px, so the skills were simply absent
       there. Keeping a second copy in the markup would mean two lists to
       edit and one of them eventually being wrong, so the block is cloned
       from the sidebar instead: one source, and the stylesheet decides which
       copy is on screen. They cannot disagree. */

    var skills = side.querySelector('[data-skills]');
    var work = document.getElementById('v-work');

    if (skills && work) {
        var copy = skills.cloneNode(true);
        /* so a second run could never pick the clone up as the original */
        copy.removeAttribute('data-skills');
        /* .rev puts it in the view's reveal sequence like everything else */
        copy.className = 'rev m-skills';
        work.appendChild(copy);
    }

    /* ---------- local time in Epirus ---------- */

    var athens = null;
    try {
        athens = new Intl.DateTimeFormat('en-GB', {
            timeZone: 'Europe/Athens',
            hour: '2-digit',
            minute: '2-digit',
            hour12: false
        });
    } catch (e) {
        /* no tz data: the row keeps its placeholder rather than lying */
    }

    /* ---------- how long this tab has been open ---------- */

    var start = Date.now();

    function uptime() {
        var s = Math.floor((Date.now() - start) / 1000);
        if (s < 60) return s + 's';
        if (s < 3600) return Math.floor(s / 60) + 'm ' + (s % 60) + 's';
        return Math.floor(s / 3600) + 'h ' + Math.floor((s % 3600) / 60) + 'm';
    }

    function tick() {
        if (athens) set('clock', athens.format(new Date()) + ' EET');
        set('uptime', uptime());
    }

    tick();
    setInterval(tick, 1000);

    /* ---------- when Loren last pushed to github ----------
       Two sources, newest wins. The repos call gives an exact time but only
       sees public repos. The contribution graph also counts private work, but
       only by the day, so when it is the newer one the row says today,
       yesterday or Nd ago. The graph counts issues and pull requests too, not
       only pushes. If neither answers, both halves of the row come out. */

    var gh = document.getElementById('gh');
    var pushedAt = null;
    var waiting = 2;

    function dropPushed() {
        ['[data-pushed-k]', '[data-pushed]'].forEach(function (sel) {
            var el = side.querySelector(sel);
            if (el && el.parentNode) el.parentNode.removeChild(el);
        });
    }

    /* the calendar day in Athens, as a count of days, so two subtract cleanly */
    function athensDay(date) {
        var p = {};
        new Intl.DateTimeFormat('en-US', {
            timeZone: 'Europe/Athens', year: 'numeric', month: 'numeric', day: 'numeric'
        }).formatToParts(date).forEach(function (x) { p[x.type] = Number(x.value); });
        return Date.UTC(p.year, p.month - 1, p.day) / 86400000;
    }

    function ago(date) {
        var mins = Math.floor((Date.now() - date) / 60000);
        return mins < 1 ? 'just now' :
            mins < 60 ? mins + 'm ago' :
                mins < 1440 ? Math.floor(mins / 60) + 'h ago' :
                    Math.floor(mins / 1440) + 'd ago';
    }

    function showPushed() {
        if (--waiting > 0) return;

        var last = gh && gh.getAttribute('data-last');
        var lastDay = last ? Date.parse(last + 'T00:00:00Z') / 86400000 : null;

        if (lastDay !== null && (!pushedAt || lastDay > athensDay(pushedAt))) {
            var days = Math.max(0, athensDay(new Date()) - lastDay);
            set('pushed', days === 0 ? 'today' : days === 1 ? 'yesterday' : days + 'd ago');
        } else if (pushedAt) {
            set('pushed', ago(pushedAt));
        } else {
            dropPushed();
        }
    }

    /* github.js sets data-last just before this fires. It can already have
       fired if the graph loaded first, hence the flag. */
    if (!gh || gh.hasAttribute('data-settled')) showPushed();
    else document.addEventListener('gh:settled', showPushed, { once: true });

    fetch('https://api.github.com/users/1oren/repos?sort=pushed&per_page=1')
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (repos) {
            if (repos && repos[0] && repos[0].pushed_at) pushedAt = new Date(repos[0].pushed_at);
        })
        .catch(function () { /* the graph may still answer */ })
        .then(showPushed);
})();
