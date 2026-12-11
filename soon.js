/* Placeholders — resume.pdf and the email address don't exist yet.
   Rather than 404 or open a mail client addressed to nothing, anything
   marked [data-soon] answers in the statusline, the way vim reports a
   command it can't run. Remove the attribute and restore the href once
   the real thing exists; nothing else here needs changing.

   The statusline is narrow, so a message that doesn't fit scrolls past
   as a ticker instead of shoving the other segments around. A message
   that does fit just sits there — nothing moves without needing to. */
(function () {
    var items = document.querySelectorAll('[data-soon]');
    if (!items.length) return;

    var BASE_HOLD = 2800;   // ms a message that fits stays up
    var SPEED = 55;         // ticker speed in px per second
    var TAIL = 700;         // ms to linger after a full loop

    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

    var bar = document.getElementById('status');
    var slot = null, track = null, copies = [], gapPx = 0, timer = null;

    if (bar) {
        slot = document.createElement('span');
        slot.className = 'seg msg';

        track = document.createElement('i');
        for (var n = 0; n < 2; n++) {
            copies.push(track.appendChild(document.createElement('b')));
        }
        slot.appendChild(track);
        bar.insertBefore(slot, bar.querySelector('.gap'));

        /* The 3ch gap between copies is part of each copy's width, so it has
           to come back out again to measure the text on its own. Resolved
           once, against the statusline's own font. */
        var probe = document.createElement('span');
        probe.style.cssText = 'position:absolute;visibility:hidden;width:3ch';
        slot.appendChild(probe);
        gapPx = probe.offsetWidth;
        slot.removeChild(probe);
    }

    /* #status is aria-hidden decoration, so the message would never reach a
       screen reader through it. This mirrors it somewhere that does. */
    var live = document.createElement('div');
    live.className = 'sr-only';
    live.setAttribute('role', 'status');
    live.setAttribute('aria-live', 'polite');
    document.body.appendChild(live);

    function show(msg) {
        copies[0].textContent = msg;
        copies[1].textContent = msg;

        // restart cleanly, so a second click re-runs the animation
        slot.classList.remove('scroll');
        track.style.animationDuration = '';
        void track.offsetWidth;

        slot.classList.add('on');
        bar.classList.add('busy');

        var pad = parseFloat(getComputedStyle(slot).paddingLeft) || 0;
        var room = slot.clientWidth - pad * 2;
        var text = copies[0].offsetWidth - gapPx;
        var hold = BASE_HOLD;

        if (!reduce && text > room) {
            // one loop travels a whole copy, gap included
            var secs = (text + gapPx) / SPEED;
            track.style.animationDuration = secs.toFixed(2) + 's';
            slot.classList.add('scroll');
            hold = secs * 1000 + TAIL;
        }

        clearTimeout(timer);
        timer = setTimeout(function () {
            slot.classList.remove('on', 'scroll');
            bar.classList.remove('busy');

            /* emptied after the fade, not during it: an invisible segment
               still holding its text would still be holding its width */
            timer = setTimeout(function () {
                copies[0].textContent = '';
                copies[1].textContent = '';
                track.style.animationDuration = '';
            }, 260);
        }, hold);
    }

    function say(msg) {
        if (slot) show(msg);

        // cleared first so an identical message is announced again
        live.textContent = '';
        setTimeout(function () { live.textContent = msg; }, 50);
    }

    Array.prototype.forEach.call(items, function (el) {
        el.addEventListener('click', function () {
            say(el.getAttribute('data-soon'));
        });
    });
})();
