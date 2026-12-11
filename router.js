(function () {
    var names = ['home', 'work', 'contact', 'privacy'];

    /* What the statusline shows as the open buffer. Not just '~/' + name:
       home prints a file, so it gets the filename the prompt cats. */
    var buffers = {
        home: '~/about.md', work: '~/work', contact: '~/contact',
        privacy: '~/privacy.md'
    };

    /* .pos is pos.js's now — it follows the scroll, not the route */
    var path = document.querySelector('#status .path');

    function route() {
        var h = (location.hash || '#home').slice(1);
        if (names.indexOf(h) < 0) h = 'home';

        names.forEach(function (n) {
            document.getElementById('v-' + n).classList.toggle('active', n === h);

            /* privacy is routable but has no nav entry, so there is nothing to
               mark for it — and on that view no entry is lit, which is right */
            var link = document.querySelector('#nav [data-v="' + n + '"]');
            if (link) link.classList.toggle('on', n === h);
        });

        /* statusline follows the view, the way it would in an editor */
        if (path) path.textContent = buffers[h] || ('~/' + h);

        window.scrollTo(0, 0);
    }

    window.addEventListener('hashchange', route);
    route();
})();
