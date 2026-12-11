/* block cursor — desktop pointers only

   Replaces the arrow with the same block the boot screen types with. The
   stylesheet does not hide the native cursor on its own: this script adds
   .cursor-on to the body once it has confirmed there is a real pointer to
   replace it for. So a touchscreen, a browser with JS off, or a failure in
   here all leave the ordinary arrow in place rather than no cursor at all.

   Three states, matching what a terminal does: hollow at rest, filled over
   anything clickable, a thin caret over the form's inputs. It blinks only
   after a second of stillness, the way a caret waiting on input does. */
(function () {
    var fine = window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)');
    if (!fine || !fine.matches) return;

    var HOT = 'a, button, [tabindex], label';
    var TEXT = 'input, textarea, select';
    var IDLE = 1000;   // ms of stillness before it starts blinking

    var el = document.createElement('div');
    el.id = 'cursor';
    el.setAttribute('aria-hidden', 'true');
    document.body.appendChild(el);
    document.body.classList.add('cursor-on');

    var x = 0, y = 0, queued = false, idle;

    function draw() {
        queued = false;
        el.style.transform = 'translate(' + x + 'px, ' + y + 'px)';
    }

    function move(e) {
        x = e.clientX;
        y = e.clientY;

        /* One write per frame. mousemove can fire faster than the screen
           refreshes, and every extra transform would be thrown away. */
        if (!queued) {
            queued = true;
            requestAnimationFrame(draw);
        }

        el.classList.add('on');
        el.classList.remove('idle');
        clearTimeout(idle);
        idle = setTimeout(function () { el.classList.add('idle'); }, IDLE);

        var t = e.target;
        var hot = t && t.closest && t.closest(HOT);
        var text = t && t.closest && t.closest(TEXT);
        el.classList.toggle('text', !!text);
        el.classList.toggle('hot', !!hot && !text);
    }

    function hide() {
        el.classList.remove('on', 'idle');
        clearTimeout(idle);
    }

    document.addEventListener('mousemove', move);

    /* relatedTarget null means it left the window, not just crossed into a
       child element */
    document.addEventListener('mouseout', function (e) {
        if (!e.relatedTarget) hide();
    });
    window.addEventListener('blur', hide);

    /* A mouse plugged in or unplugged mid-visit, or a hybrid laptop folding
       into a tablet: hand the arrow back rather than leave a stale block. */
    var onChange = function () {
        if (fine.matches) {
            document.body.classList.add('cursor-on');
        } else {
            document.body.classList.remove('cursor-on');
            hide();
        }
    };
    if (fine.addEventListener) fine.addEventListener('change', onChange);
    else if (fine.addListener) fine.addListener(onChange);
})();
