/* Placeholders — resume.pdf and the email address don't exist yet.
   Rather than 404 or open a mail client addressed to nothing, anything
   marked [data-soon] answers in the statusline, the way vim reports a
   command it can't run. Remove the attribute and restore the href once
   the real thing exists; nothing else here needs changing. */
(function () {
    var items = document.querySelectorAll('[data-soon]');
    if (!items.length) return;

    var HOLD = 2800;   // ms the message stays up before fading

    var bar = document.getElementById('status');
    var slot = null, timer = null;

    if (bar) {
        slot = document.createElement('span');
        slot.className = 'seg msg';
        // before .gap so it sits next to the path, where vim prints messages
        bar.insertBefore(slot, bar.querySelector('.gap'));
    }

    /* #status is aria-hidden decoration, so the message would never reach a
       screen reader through it. This mirrors it somewhere that does. */
    var live = document.createElement('div');
    live.className = 'sr-only';
    live.setAttribute('role', 'status');
    live.setAttribute('aria-live', 'polite');
    document.body.appendChild(live);

    function say(msg) {
        if (slot) {
            slot.textContent = msg;
            slot.classList.add('on');
            // narrow screens cannot fit the path and the message at once;
            // the stylesheet drops the path while .busy is set
            bar.classList.add('busy');
            clearTimeout(timer);
            timer = setTimeout(function () {
                slot.classList.remove('on');
                bar.classList.remove('busy');
            }, HOLD);
        }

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
