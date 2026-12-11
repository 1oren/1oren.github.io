/* contact form

   This page is static — GitHub Pages serves files and nothing else — so
   there is no server here to receive a message. The form posts to whatever
   #contact-form carries in data-endpoint: a Formspree or Web3Forms form
   URL, a worker, any address that takes a JSON POST and answers 2xx.

   To go live, fill that one attribute in index.html. Example, after making
   a free form at formspree.io:

       data-endpoint="https://formspree.io/f/xxxxxxxx"

   Left empty, the form still validates and then says the mailbox isn't set
   up yet, the same way soon.js answers resume.pdf — the one thing it must
   not do is take a message and quietly drop it.

   Errors appear only after a send is attempted, never while someone is
   still typing, and clear per field as each one is fixed. */
(function () {
    var form = document.getElementById('contact-form');
    if (!form) return;

    var note = form.querySelector('.form-note');
    var button = form.querySelector('.send');
    var hp = form.querySelector('.hp input');
    var sent = false;

    /* Deliberately loose. Anything stricter starts rejecting addresses that
       are perfectly real; the endpoint does the authoritative check. */
    var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

    var fields = [
        { el: form.querySelector('#f-name'), ok: function (v) { return v.length > 0 } },
        { el: form.querySelector('#f-email'), ok: function (v) { return EMAIL.test(v) } },
        { el: form.querySelector('#f-message'), ok: function (v) { return v.length > 0 } }
    ];

    function box(f) {
        return f.el.closest('.field');
    }

    function say(msg, ok) {
        note.textContent = msg;
        note.classList.toggle('ok', !!ok);
    }

    /* Once a field has been marked, it rechecks itself as it is typed in, so
       the error goes away at the moment it stops being true. */
    fields.forEach(function (f) {
        f.el.addEventListener('input', function () {
            var b = box(f);
            if (b.classList.contains('bad') && f.ok(f.el.value.trim())) {
                b.classList.remove('bad');
            }
        });
    });

    form.addEventListener('submit', function (e) {
        e.preventDefault();
        if (sent) return;

        // a filled honeypot is a bot: answer as if it went through
        if (hp && hp.value) { say('message sent.', true); return; }

        var bad = null;
        fields.forEach(function (f) {
            var good = f.ok(f.el.value.trim());
            box(f).classList.toggle('bad', !good);
            if (!good && !bad) bad = f.el;
        });

        if (bad) {
            say('not sent — check the fields marked above.');
            bad.focus();
            return;
        }

        var endpoint = form.getAttribute('data-endpoint');
        if (!endpoint) {
            say('mail: not wired up yet — reach me on github or linkedin for now.');
            return;
        }

        var body = {
            name: form.querySelector('#f-name').value.trim(),
            email: form.querySelector('#f-email').value.trim(),
            company: form.querySelector('#f-company').value.trim(),
            message: form.querySelector('#f-message').value.trim()
        };

        button.disabled = true;
        say('sending...');

        fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
            body: JSON.stringify(body)
        }).then(function (res) {
            if (!res.ok) throw new Error(res.status);

            /* Locked rather than reset: a form that empties itself and sits
               there ready again reads as though nothing happened. */
            sent = true;
            button.textContent = 'sent';
            say('message sent — I\'ll get back to you.', true);
            fields.forEach(function (f) { f.el.disabled = true });
            form.querySelector('#f-company').disabled = true;
        }).catch(function () {
            button.disabled = false;
            say('send failed — email me on linkedin instead, or try again.');
        });
    });
})();
