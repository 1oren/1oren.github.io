/* Boot sequence — replaces the purple orb loader.
   Types an init log, fills a progress bar, then hands over to the page by
   setting body.show (name.js watches for exactly that class). Any key or
   click skips straight to the end. */
(function () {
    var STEP = 190;   // ms between log lines
    var TAIL = 300;   // pause after the last line before handing over

    var LINES = [
        ['$', 'mounting /dev/portfolio'],
        ['$', 'loading typeface · jetbrains-mono'],
        ['$', 'fetching github activity'],
        ['$', 'ready']
    ];

    var boot = document.getElementById('boot');
    var inner = document.getElementById('boot-inner');
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

    var handed = false, timers = [];

    function hand() {
        if (handed) return;
        handed = true;
        timers.forEach(clearTimeout);
        timers = [];

        document.body.classList.add('show');
        window.removeEventListener('keydown', hand);
        window.removeEventListener('pointerdown', hand);

        if (!boot) return;
        boot.classList.add('done');
        // just past the .42s CSS transition
        setTimeout(function () { boot.style.display = 'none'; }, 460);
    }

    /* No boot container, or the visitor asked for less motion: show the page now. */
    if (!boot || !inner || reduce) { hand(); return; }

    /* ---- build the log ---- */
    var cmd = document.createElement('div');
    cmd.className = 'l cmd';
    cmd.innerHTML = '<b>loren@portfolio : ~ $</b><span>./init <i class="cur"></i></span>';
    inner.appendChild(cmd);

    var rows = LINES.map(function (pair) {
        var el = document.createElement('div');
        el.className = 'l';
        el.innerHTML = '<b>[ ok ]</b><u></u>';
        el.querySelector('u').textContent = pair[1];
        inner.appendChild(el);
        return el;
    });

    var bar = document.createElement('div');
    bar.className = 'bar';
    bar.innerHTML = '<i></i>';
    inner.appendChild(bar);
    var fill = bar.querySelector('i');

    /* ---- run it ---- */
    timers.push(setTimeout(function () { cmd.classList.add('in'); }, 60));

    rows.forEach(function (el, i) {
        timers.push(setTimeout(function () {
            el.classList.add('in');
            fill.style.width = Math.round((i + 1) / rows.length * 100) + '%';
        }, 240 + i * STEP));
    });

    timers.push(setTimeout(hand, 240 + rows.length * STEP + TAIL));

    /* skip */
    window.addEventListener('keydown', hand);
    window.addEventListener('pointerdown', hand);

    /* Failsafe. #nav and every .rev block sit at opacity 0 until body.show
       lands, so a throw in here would leave a blank page. */
    setTimeout(hand, 6000);
})();
