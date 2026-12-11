/* Boot sequence.

   The log used to run on fixed timers while claiming to load a typeface
   and fetch github activity. Both of those are real things that really do
   load, so each line now waits on the thing it names: the page is as slow
   as the connection actually is, and quick when everything is cached.

   Every wait is capped. A portfolio that holds a visitor behind a loader
   because an API is having a bad day is worse than one that gets on with
   it — past the cap the line ticks over and the page comes up regardless.
   Any key or click skips the whole thing. */
(function () {
    var MIN_STEP = 240;    // floor per line, so the log is readable when cached
    var TAIL = 420;        // pause after the last line before handing over
    var FONT_CAP = 2600;   // longest the typeface line will wait
    var GH_CAP = 1500;     // longest the github line will wait
    var FAILSAFE = 5600;   // nothing gets to hold the page past this

    var LINES = [
        'mounting /dev/portfolio',
        'loading typeface · jetbrains-mono',
        'fetching github activity',
        'ready'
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

    /* ---- what each line is actually waiting for ---- */

    function after(ms) {
        return new Promise(function (resolve) { setTimeout(resolve, ms); });
    }

    function capped(p, ms) {
        return Promise.race([p, after(ms)]);
    }

    function fontsReady() {
        if (document.fonts && document.fonts.ready) {
            return capped(document.fonts.ready, FONT_CAP);
        }
        return Promise.resolve();
    }

    /* github.js fires this once its fetches settle, successfully or not.
       Registered here, before that file has even run, so the event cannot
       be missed. */
    function ghSettled() {
        return capped(new Promise(function (resolve) {
            document.addEventListener('gh:settled', resolve, { once: true });
        }), GH_CAP);
    }

    var waits = [
        Promise.resolve(),   // mounting: nothing to wait for
        fontsReady(),
        ghSettled(),
        Promise.resolve()    // ready
    ];

    /* ---- build the log ---- */
    var cmd = document.createElement('div');
    cmd.className = 'l cmd';
    cmd.innerHTML = '<b>loren@portfolio : ~ $</b><span>./init <i class="cur"></i></span>';
    inner.appendChild(cmd);

    var rows = LINES.map(function (text) {
        var el = document.createElement('div');
        el.className = 'l';
        el.innerHTML = '<b>[ ok ]</b><u></u>';
        el.querySelector('u').textContent = text;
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

    function step(i) {
        if (handed) return;

        if (i >= rows.length) {
            timers.push(setTimeout(hand, TAIL));
            return;
        }

        // the line is marked done when its work is done, never before
        Promise.all([after(MIN_STEP), waits[i]]).then(function () {
            if (handed) return;
            rows[i].classList.add('in');
            fill.style.width = Math.round((i + 1) / rows.length * 100) + '%';
            step(i + 1);
        });
    }

    step(0);

    /* skip */
    window.addEventListener('keydown', hand);
    window.addEventListener('pointerdown', hand);

    /* Failsafe. #nav and every .rev block sit at opacity 0 until body.show
       lands, so a throw in here would leave a blank page. */
    timers.push(setTimeout(hand, FAILSAFE));
})();
