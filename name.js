/* Typewriter — the name types itself out a character at a time, the way a
   command does, and leaves a blinking CMD-style underscore at the end.
   Replaces the scramble-decode effect. No hover trigger. */
(function () {
    var el = document.querySelector('#v-home h1');
    if (!el) return;

    var TEXT = el.textContent.trim();
    if (!TEXT) return;

    var CHAR = 165;    // ms per character
    var JITTER = 75;   // random extra per keystroke, so the cadence is not metronomic
    var LEAD = 260;    // let the heading finish rising before the first letter

    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* the typing is decoration; the name stays whole for screen readers */
    el.setAttribute('aria-label', TEXT);

    /* Build once: a span for the typed text and the caret beside it. The caret
       exists from the start so the line box never collapses and the role line
       below it cannot jump. */
    el.textContent = '';
    var out = document.createElement('span');
    var caret = document.createElement('i');
    caret.className = 'caret';
    el.appendChild(out);
    el.appendChild(caret);

    var timer = null;

    function run(lead) {
        clearTimeout(timer);
        out.textContent = '';
        caret.classList.remove('blink');   // solid while typing

        if (reduce) {
            out.textContent = TEXT;
            caret.classList.add('blink');
            return;
        }

        var i = 0;
        function step() {
            out.textContent = TEXT.slice(0, ++i);
            if (i < TEXT.length) {
                timer = setTimeout(step, CHAR + Math.random() * JITTER);
            } else {
                caret.classList.add('blink');  // idle cursor starts blinking
            }
        }
        timer = setTimeout(step, lead || 0);
    }

    /* replay only when home is navigated back to — never on hover */
    window.addEventListener('hashchange', function () {
        var h = (location.hash || '#home').slice(1);
        if (h === 'home' || !h) run(140);
    });

    /* first run waits for boot.js to hand over, like the rest of the page */
    if (document.body.classList.contains('show')) {
        run(LEAD);
    } else {
        var watcher = new MutationObserver(function () {
            if (!document.body.classList.contains('show')) return;
            watcher.disconnect();
            run(LEAD);
        });
        watcher.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    }
})();
