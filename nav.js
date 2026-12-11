/* Mobile nav. Four entries don't fit one row on a phone, so below 680px
   the bar collapses to a prompt and the entries print underneath like the
   output of ls. Above that width the stylesheet gives #navlist
   display:contents and this file has nothing to do — the row is unchanged.

   Everything here is state the CSS can't hold on its own: what's open,
   and the ways out of it. */
(function () {
    var nav = document.getElementById('nav');
    var toggle = document.getElementById('navtoggle');
    var list = document.getElementById('navlist');
    if (!nav || !toggle || !list) return;

    var root = document.documentElement;

    function setOpen(open) {
        /* The panel hangs off a fixed bar, so the page flow knows nothing
           about it and would sit underneath. scrollHeight, not offsetHeight:
           the panel is collapsed to max-height 0 when shut, so its laid-out
           height is zero while its content height is the number we want.

           Set before the class, so both the panel's max-height and main's
           padding have a definite value to animate toward rather than
           snapping to it a frame later. */
        if (open) root.style.setProperty('--menu-h', list.scrollHeight + 'px');

        nav.classList.toggle('open', open);
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');

        if (!open) root.style.setProperty('--menu-h', '0px');
    }

    function isOpen() { return nav.classList.contains('open'); }

    toggle.addEventListener('click', function (e) {
        // or the document listener below would close it again immediately
        e.stopPropagation();
        setOpen(!isOpen());
    });

    /* Picking an entry closes it. Routing is the href's job; this only
       clears the panel out of the way so the view is actually visible. */
    list.addEventListener('click', function () { setOpen(false); });

    document.addEventListener('click', function (e) {
        if (isOpen() && !nav.contains(e.target)) setOpen(false);
    });

    window.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && isOpen()) {
            setOpen(false);
            toggle.focus();
        }
    });

    /* Rotating to landscape or resizing past the breakpoint would otherwise
       leave .open set on a nav that is a plain row again. Harmless to look
       at, but aria-expanded would be lying. */
    if (window.matchMedia) {
        var wide = matchMedia('(min-width: 681px)');
        var reset = function () { if (wide.matches) setOpen(false); };
        if (wide.addEventListener) wide.addEventListener('change', reset);
        else if (wide.addListener) wide.addListener(reset);
    }
})();
