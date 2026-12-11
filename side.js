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

    /* ---------- when the site itself last changed ----------
       A real figure, so the page dates itself honestly instead of looking
       maintained. If the call fails, both halves of the row come out. */

    function dropPushed() {
        ['[data-pushed-k]', '[data-pushed]'].forEach(function (sel) {
            var el = side.querySelector(sel);
            if (el && el.parentNode) el.parentNode.removeChild(el);
        });
    }

    fetch('https://api.github.com/repos/1oren/1oren.github.io')
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) {
            if (!j || !j.pushed_at) { dropPushed(); return; }
            var mins = Math.floor((Date.now() - new Date(j.pushed_at)) / 60000);
            set('pushed',
                mins < 1 ? 'just now' :
                    mins < 60 ? mins + 'm ago' :
                        mins < 1440 ? Math.floor(mins / 60) + 'h ago' :
                            Math.floor(mins / 1440) + 'd ago');
        })
        .catch(dropPushed);
})();
