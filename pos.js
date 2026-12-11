/* The line:column readout in the statusline.

   It used to be the route's index with ":1" glued on, which looked like a
   cursor position without being one. Now it counts how far down the page
   you have scrolled, in lines of body text — the same thing vim's ruler
   reports when you scroll a file.

   The column stays 1. There is nothing to move along a line here, and vim
   leaves the column where it was when you scroll rather than typing. */
(function () {
    var pos = document.querySelector('#status .pos');
    if (!pos) return;

    var FALLBACK = 22;   // px, if the probe cannot measure
    var unit = FALLBACK;
    var queued = false;
    var last = '';

    /* Measured rather than assumed: body line-height is unset in the
       stylesheet, so it resolves to 'normal' and depends on the font that
       actually loaded. A real paragraph is the only honest ruler. */
    function measure() {
        var host = document.getElementById('page') || document.body;
        var probe = document.createElement('p');
        probe.textContent = 'x';
        probe.style.cssText =
            'position:absolute;visibility:hidden;margin:0;padding:0;max-width:none';
        host.appendChild(probe);
        var h = probe.offsetHeight;
        host.removeChild(probe);
        unit = h > 4 ? h : FALLBACK;
    }

    function update() {
        queued = false;

        var y = window.pageYOffset || document.documentElement.scrollTop || 0;
        var doc = document.documentElement.scrollHeight;

        // the top visible line, which is where vim would leave the cursor
        var line = Math.floor(y / unit) + 1;
        var total = Math.max(1, Math.ceil(doc / unit));
        if (line > total) line = total;

        var next = line + ':1';
        if (next !== last) {
            pos.textContent = next;
            last = next;
        }
    }

    function queue() {
        if (queued) return;
        queued = true;
        requestAnimationFrame(update);
    }

    measure();
    update();

    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', function () { measure(); queue(); });

    /* The router scrolls to the top on a route change, but if the page is
       already at the top no scroll event fires and the count would stay
       where the last view left it. */
    window.addEventListener('hashchange', queue);

    /* The fallback font is a different size to JetBrains Mono, so the first
       measurement can be taken against the wrong one. */
    if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(function () { measure(); update(); });
    }
})();
