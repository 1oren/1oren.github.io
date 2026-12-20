/* GitHubActivity — plain-JS port of the React component */
        (function () {
            /* boot.js holds its "fetching github activity" line until this
               fires, so every exit from this file has to announce itself or
               the boot sits waiting out its cap for nothing. */
            function settled() {
                if (host) host.setAttribute('data-settled', '');
                document.dispatchEvent(new Event('gh:settled'));
            }

            var host = document.getElementById('gh');
            if (!host) { settled(); return; }

            var LOGIN = (host.getAttribute('data-user') || '').trim();
            // nothing to show without a handle, and a broken card is worse than none
            if (!LOGIN || LOGIN.charAt(0) === '<') { host.hidden = true; settled(); return; }

            var CELL = 9;
            var MONTHS = 12;
            var SHOW_MONTHS = true;
            var LABEL = 'Top contributions in:';
            var STACK_LIMIT = 3;
            var MIN_LABEL_WEEKS = 3;
            var WEEKS_PER_MONTH = 365.25 / 12 / 7;
            var TOOLTIP_EDGE = 8;
            var MONTH_NAMES =['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

            var GAP = Math.max(2, Math.round(CELL / 4));

            var CALENDAR_API = 'https://github-contributions-api.jogruber.de/v4';
            var EVENTS_API = 'https://api.github.com/users';
            var DATE_FORMAT = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

            function el(tag, cls, parent) {
                var n = document.createElement(tag);
                if (cls) n.className = cls;
                if (parent) parent.appendChild(n);
                return n;
            }

            // never zero: slice(-0) would hand back the whole history instead of nothing
            function weeksFor(months) { return Math.max(1, Math.ceil(months * WEEKS_PER_MONTH)); }

            // local, not toISOString: that shifts the date for anyone behind utc in the evening
            function dayKey(d) {
                return d.getFullYear() + '-' +
                    ('0' + (d.getMonth() + 1)).slice(-2) + '-' +
                    ('0' + d.getDate()).slice(-2);
            }

            function emptyDays(weeks) {
                var out = [], total = weeks * 7, today = new Date();
                for (var i = 0; i < total; i++) {
                    var d = new Date(today);
                    d.setDate(d.getDate() - (total - 1 - i));
                    out.push({ date: dayKey(d), count: 0, level: 0 });
                }
                return out;
            }

            function toWeeks(days) {
                var weeks = [];
                for (var i = 0; i < days.length; i += 7) weeks.push(days.slice(i, i + 7));
                return weeks;
            }

            function toMonthLabels(weeks) {
                var labels = weeks.map(function () { return null; });
                function monthAt(i) { return weeks[i] && weeks[i][0] ? weeks[i][0].date.slice(5, 7) : null; }

                var start = 0;
                for (var i = 1; i <= weeks.length; i++) {
                    if (i < weeks.length && monthAt(i) === monthAt(start)) continue;
                    // a shorter run is narrower than the label itself, so it would sit under the next month
                    if (i - start >= MIN_LABEL_WEEKS) labels[start] = MONTH_NAMES[Number(monthAt(start)) - 1] || null;
                    start = i;
                }
                return labels;
            }

            function describeDay(day) {
                var noun = day.count === 1 ? 'GitHub contribution' : 'GitHub contributions';
                return day.count + ' ' + noun + ' on ' + DATE_FORMAT.format(new Date(day.date + 'T00:00:00'));
            }

            /* ---------- data ---------- */

            function fetchCalendar(login) {
                // ?y=last answers 365 zeroes for some accounts, so ask for two calendar years
                // by name and cut the rolling window here instead
                var year = new Date().getFullYear();
                var url = CALENDAR_API + '/' + encodeURIComponent(login) + '?y=' + (year - 1) + '&y=' + year;

                return fetch(url).then(function (res) {
                    return res.ok ? res.json() : null;
                }).then(function (json) {
                    var days = (json && json.contributions) || [];
                    if (!days.length) return null;

                    // a calendar year runs past today, and those cells are empty by definition
                    var today = dayKey(new Date());
                    var end = days.length;
                    while (end > 0 && days[end - 1].date > today) end--;
                    days = days.slice(0, end);

                    var want = weeksFor(MONTHS) * 7;
                    days = days.slice(Math.max(0, days.length - want));

                    // columns are weeks, so the first day has to be a sunday or every column shears
                    var start = -1;
                    for (var i = 0; i < days.length; i++) {
                        if (new Date(days[i].date + 'T00:00:00Z').getUTCDay() === 0) { start = i; break; }
                    }
                    return days.slice(start < 0 ? 0 : start).map(function (d) {
                        return { date: d.date, count: d.count, level: Math.min(4, Math.max(0, d.level | 0)) };
                    });
                });
            }

            function fetchRepos(login) {
                return fetch(EVENTS_API + '/' + encodeURIComponent(login) + '/events/public?per_page=100').then(function (res) {
                    return res.ok ? res.json() : [];
                }).then(function (events) {
                    if (!events || !events.length) return [];

                    var counts = {};
                    events.forEach(function (ev) {
                        if (ev.type !== 'PushEvent' || !ev.repo) return;
                        var commits = (ev.payload && ev.payload.commits && ev.payload.commits.length) || 1;
                        counts[ev.repo.name] = (counts[ev.repo.name] || 0) + commits;
                    });

                    return Object.keys(counts).map(function (full) {
                        return { full: full, count: counts[full] };
                    }).sort(function (a, b) {
                        return b.count - a.count;
                    }).slice(0, STACK_LIMIT).map(function (r) {
                        var parts = r.full.split('/'), owner = parts[0];
                        return {
                            name: parts[1] || r.full,
                            count: r.count,
                            href: 'https://github.com/' + r.full,
                            // github has no repo logo, only an owner avatar, so own repos use the initial
                            avatar: owner.toLowerCase() === login.toLowerCase() ? null : 'https://github.com/' + owner + '.png?size=64'
                        };
                    });
                });
            }

            /* ---------- shell ---------- */

            var contributions = emptyDays(weeksFor(MONTHS));
            var repos = [];
            var columns = null;
            var open = false;
            var panel = null, stack = null, list = null;

            host.classList.add('gh-activity');

            var heading = el('p', 'gh-heading', host);

            var grid = el('div', 'gh-grid', host);
            grid.setAttribute('role', 'img');

            var monthsRow = el('div', 'gh-months', grid);
            monthsRow.style.gap = GAP + 'px';
            monthsRow.style.marginBottom = GAP + 'px';
            if (!SHOW_MONTHS) monthsRow.style.display = 'none';

            var weeksRow = el('div', 'gh-weeks', grid);
            weeksRow.style.gap = GAP + 'px';

            /* ---------- tooltip ---------- */

            var tip = null;

            function showTip(day, cell) {
                if (!tip) {
                    tip = el('div', 'gh-tip');
                    tip.setAttribute('aria-hidden', 'true');
                    document.body.appendChild(tip);
                }
                tip.textContent = describeDay(day);
                tip.classList.add('on');

                var r = cell.getBoundingClientRect();
                var edge = TOOLTIP_EDGE + tip.offsetWidth / 2;
                tip.style.left = Math.min(Math.max(r.left + r.width / 2, edge), window.innerWidth - edge) + 'px';
                tip.style.top = r.top + 'px';
            }

            function hideTip() { if (tip) tip.classList.remove('on'); }

            weeksRow.addEventListener('pointerleave', hideTip);
            window.addEventListener('scroll', hideTip, { passive: true });

            /* ---------- grid ---------- */

            function renderGrid() {
                var weeks = toWeeks(contributions);
                var cap = Math.min(weeks.length, weeksFor(MONTHS));
                var visible = weeks.slice(-Math.min(cap, columns == null ? cap : columns));

                grid.setAttribute('aria-label', heading.textContent);

                weeksRow.textContent = '';
                monthsRow.textContent = '';

                visible.forEach(function (week) {
                    var col = el('div', 'gh-week', weeksRow);
                    col.style.gap = GAP + 'px';

                    week.forEach(function (day) {
                        var cell = el('div', 'gh-cell', col);
                        /* no inline size: the stylesheet lets the columns share
                           the width, and CELL is only the minimum measure()
                           counts with */

                        // colour lives in the stylesheet, keyed off this attribute
                        el('i', null, cell).setAttribute('data-level', day.level);

                        cell.addEventListener('pointerenter', function () { showTip(day, cell); });
                    });
                });

                if (!SHOW_MONTHS) return;

                toMonthLabels(visible).forEach(function (month) {
                    var slot = el('div', 'gh-month', monthsRow);
                    if (month) el('span', null, slot).textContent = month;
                });
            }

            function renderHeading() {
                var total = contributions.reduce(function (sum, day) { return sum + day.count; }, 0);
                var last = contributions[contributions.length - 1];
                var year = last ? Number(last.date.slice(0, 4)) : NaN;
                heading.textContent = total + ' GitHub contribution' + (total === 1 ? '' : 's') +
                    (isFinite(year) ? ' in ' + year : '');
            }

            /* ---------- repo panel ---------- */

            function avatar(repo, cls) {
                var a = el('span', 'gh-avatar' + (cls ? ' ' + cls : ''));
                if (repo.avatar) {
                    var img = el('img', null, a);
                    img.src = repo.avatar;
                    img.alt = '';
                    img.loading = 'lazy';
                    img.addEventListener('error', function () {
                        a.textContent = repo.name.charAt(0);
                    });
                } else {
                    a.textContent = repo.name.charAt(0);
                }
                return a;
            }

            function syncPanel() {
                if (!list) return;
                list.style.height = (open ? list.scrollHeight : 0) + 'px';
            }

            function renderPanel() {
                if (!repos.length) return;

                panel = el('div', 'gh-repos', host);

                var summary = el('button', 'gh-summary', panel);
                summary.type = 'button';
                summary.setAttribute('aria-controls', 'gh-repo-list');
                el('span', null, summary).textContent = LABEL;

                // spans, not divs: a button may only hold phrasing content
                var right = el('span', 'gh-summary-right', summary);
                stack = el('span', 'gh-stack', right);
                repos.slice(0, STACK_LIMIT).forEach(function (repo) {
                    stack.appendChild(avatar(repo));
                });

                right.insertAdjacentHTML('beforeend',
                    '<svg class="gh-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
                    'stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
                    '<circle cx="12" cy="12" r="10"></circle><path d="m16 10-4 4-4-4"></path></svg>');

                list = el('ul', 'gh-list', panel);
                list.id = 'gh-repo-list';
                repos.forEach(function (repo) {
                    var li = el('li', null, list);
                    var row = el(repo.href ? 'a' : 'div', 'gh-row', li);
                    if (repo.href) {
                        row.href = repo.href;
                        row.target = '_blank';
                        row.rel = 'noreferrer';
                    }
                    row.appendChild(avatar(repo));
                    el('span', 'gh-row-name', row).textContent = repo.name;
                    el('span', 'gh-row-count', row).textContent = repo.count;
                });

                function setOpen(next) {
                    open = next;
                    panel.classList.toggle('open', open);
                    summary.setAttribute('aria-expanded', open ? 'true' : 'false');
                    summary.setAttribute('aria-label', open ? 'Hide top repositories' : 'Show top repositories');
                    syncPanel();
                }

                summary.addEventListener('click', function () { setOpen(!open); });
                setOpen(false);
            }

            /* ---------- fit, observe, go ---------- */

            function measure() {
                var next = Math.max(1, Math.floor((grid.clientWidth + GAP) / (CELL + GAP)));
                if (next === columns) return false;
                columns = next;
                return true;
            }

            measure();
            renderHeading();
            renderGrid();

            new ResizeObserver(function () {
                if (measure()) { renderGrid(); }
                syncPanel();
            }).observe(grid);

            new ResizeObserver(syncPanel).observe(host);

            /* The grid has no entrance of its own. #gh carries .rev, so the whole
               block already rises in with the rest of the page; the old column
               sweep was a second, slower entrance stacked on top of that one.
               Cells now simply render, and swap in real data when the fetch lands. */
            Promise.all([fetchCalendar(LOGIN), fetchRepos(LOGIN)]).then(function (res) {
                if (res[0]) {
                    contributions = res[0];
                    // side.js reads this for its pushed row once gh:settled fires
                    for (var i = contributions.length - 1; i >= 0; i--) {
                        if (contributions[i].count > 0) {
                            host.setAttribute('data-last', contributions[i].date);
                            break;
                        }
                    }
                    renderHeading();
                    renderGrid();
                }
                if (res[1] && res[1].length) {
                    repos = res[1];
                    renderPanel();
                }
            }).catch(function () {
                /* offline or the api is down: the placeholder grid just stays put */
            }).then(settled);   // after the catch, so it runs either way
        })();
