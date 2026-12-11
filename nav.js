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

    function setOpen(open) {
        nav.classList.toggle('open', open);
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');

        /* The panel hangs off a fixed bar, so the page flow knows nothing
           about it and would sit underneath. Measured once it is visible —
           the class is already applied above, so offsetHeight is real — and
           handed to the stylesheet, which pads main down by exactly that. */
        document.documentElement.style.setProperty(
            '--menu-h', open ? list.offsetHeight + 'px' : '0px'
        );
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
