/* Single-key navigation, so the NORMAL badge in the statusline describes
   something the page can actually do.

     1 2 3   switch view
     j k     scroll
     :       flash the badge, the way a command line would open

   Nothing fires while a modifier is held, while the boot screen is still
   up, or while something is focused that wants the key for itself. */
(function () {
    var VIEWS = ['home', 'work', 'contact'];
    var body = document.body;
    var mode = document.querySelector('#status .mode');
    var REST = mode ? mode.textContent : 'Normal';
    var STEP = 72;              /* about three lines */
    var HOLD = 1400;
    var timer;

    var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');

    function busy(el) {
        if (!el || el === body) return false;
        if (el.isContentEditable) return true;
        return /^(input|textarea|select)$/i.test(el.tagName || '');
    }

    document.addEventListener('keydown', function (e) {
        /* boot.js adds .show when it hands over */
        if (!body.classList.contains('show')) return;
        if (e.metaKey || e.ctrlKey || e.altKey) return;
        if (busy(e.target)) return;

        var n = '123'.indexOf(e.key);
        if (n >= 0) {
            location.hash = '#' + VIEWS[n];
            return;
        }

        if (e.key === 'j' || e.key === 'k') {
            window.scrollBy({
                top: e.key === 'j' ? STEP : -STEP,
                behavior: still && still.matches ? 'auto' : 'smooth'
            });
            /* j and k are not scroll keys to the browser, but claiming them
               stops anything else from acting on the same press */
            e.preventDefault();
            return;
        }

        if (e.key === ':' && mode) {
            body.classList.add('cmd');
            mode.textContent = 'COMMAND';
            clearTimeout(timer);
            timer = setTimeout(function () {
                body.classList.remove('cmd');
                mode.textContent = REST;
            }, HOLD);
        }
    });
})();
