(function () {
    var names = ['home', 'work', 'contact'];

    /* What the statusline shows as the open buffer. Not just '~/' + name:
       home prints a file, so it gets the filename the prompt cats. */
    var buffers = { home: '~/about.md', work: '~/work', contact: '~/contact' };

    var path = document.querySelector('#status .path');
    var pos = document.querySelector('#status .pos');

    function route() {
        var h = (location.hash || '#home').slice(1);
        if (names.indexOf(h) < 0) h = 'home';

        names.forEach(function (n) {
            document.getElementById('v-' + n).classList.toggle('active', n === h);
            document.querySelector('#nav [data-v="' + n + '"]').classList.toggle('on', n === h);
        });

        /* statusline follows the view, the way it would in an editor */
        if (path) path.textContent = buffers[h] || ('~/' + h);
        if (pos) pos.textContent = (names.indexOf(h) + 1) + ':1';

        window.scrollTo(0, 0);
    }

    window.addEventListener('hashchange', route);
    route();
})();
