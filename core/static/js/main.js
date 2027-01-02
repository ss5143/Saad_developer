/* SAAD.DEV — small interactions: mobile menu, 3D tilt cards, scroll reveal. */
(function () {
    'use strict';

    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    /* Mobile menu */
    var header = document.querySelector('.navbar');
    var toggle = document.querySelector('.nav-toggle');
    if (header && toggle) {
        toggle.addEventListener('click', function () {
            var open = header.classList.toggle('nav-open');
            toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
            toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
        });
        header.querySelectorAll('.nav-links a').forEach(function (link) {
            link.addEventListener('click', function () {
                header.classList.remove('nav-open');
                toggle.setAttribute('aria-expanded', 'false');
                toggle.setAttribute('aria-label', 'Open menu');
            });
        });
    }

    /* Scroll reveal */
    var revealItems = document.querySelectorAll('.reveal');
    if (reduceMotion || !('IntersectionObserver' in window)) {
        revealItems.forEach(function (el) { el.classList.add('is-visible'); });
    } else {
        var observer = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-visible');
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
        revealItems.forEach(function (el, i) {
            el.style.transitionDelay = Math.min(i % 4, 3) * 80 + 'ms';
            observer.observe(el);
        });
    }

    /* 3D tilt on hover (desktop mouse only, never with reduced motion) */
    if (reduceMotion || !finePointer) {
        return;
    }

    document.querySelectorAll('[data-tilt]').forEach(function (card) {
        var max = parseFloat(card.getAttribute('data-tilt-max')) || 10;
        var frame = null;

        function onMove(event) {
            var rect = card.getBoundingClientRect();
            var x = (event.clientX - rect.left) / rect.width;
            var y = (event.clientY - rect.top) / rect.height;
            if (frame) { cancelAnimationFrame(frame); }
            frame = requestAnimationFrame(function () {
                card.style.setProperty('--ry', ((x - 0.5) * 2 * max).toFixed(2) + 'deg');
                card.style.setProperty('--rx', ((0.5 - y) * 2 * max).toFixed(2) + 'deg');
                card.style.setProperty('--gx', (x * 100).toFixed(1) + '%');
                card.style.setProperty('--gy', (y * 100).toFixed(1) + '%');
            });
        }

        card.addEventListener('pointerenter', function () {
            card.style.transitionDelay = '0ms';
            card.classList.add('is-tilting');
        });
        card.addEventListener('pointermove', onMove);
        card.addEventListener('pointerleave', function () {
            if (frame) { cancelAnimationFrame(frame); }
            card.classList.remove('is-tilting');
            card.style.setProperty('--rx', '0deg');
            card.style.setProperty('--ry', '0deg');
        });
    });
})();

/* SAAD.DEV — 3D scroll scenes.
   Every section on the page becomes a glass "page". While you scroll,
   the next page turns in with a 3D move (a different one for each page)
   and the page under it sinks back and darkens. No libraries. */
(function () {
    'use strict';

    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    var sections = Array.prototype.slice.call(document.querySelectorAll('main > section'));
    if (sections.length < 2 || reduceMotion.matches) { return; }

    document.documentElement.classList.add('scroll3d');

    /* progress bar */
    var bar = document.createElement('div');
    bar.className = 'scroll-bar';
    bar.setAttribute('aria-hidden', 'true');
    bar.innerHTML = '<i></i>';
    document.body.appendChild(bar);
    var barFill = bar.firstChild;

    /* side dots, one per section that has an id */
    var dots = document.createElement('nav');
    dots.className = 'scene-dots';
    dots.setAttribute('aria-label', 'Sections');
    sections.forEach(function (s) {
        if (!s.id) { return; }
        var a = document.createElement('a');
        a.href = '#' + s.id;
        var h = s.querySelector('h1, h2');
        a.setAttribute('aria-label', h ? h.textContent.replace(/\s+/g, ' ').trim() : s.id);
        a.dataset.target = s.id;
        dots.appendChild(a);
    });
    document.body.appendChild(dots);
    var dotLinks = Array.prototype.slice.call(dots.querySelectorAll('a'));

    /* the moves: e = how far the page has turned in (0..1),
       x = how far the next page covers it (0..1). */
    var small = window.matchMedia('(max-width: 700px)');
    var MOVES = [
        // page lifts up off a table, bottom edge first
        { origin: '50% 0%', enter: function (E, k) { return 'translateY(' + (E * 12) + 'vh) rotateX(' + (E * 38 * k) + 'deg)'; } },
        // page swings in from the left like a door
        { origin: '0% 50%', enter: function (E, k) { return 'translateX(' + (E * 8) + 'vw) rotateY(' + (E * 42 * k) + 'deg) rotateX(' + (E * 10 * k) + 'deg)'; } },
        // page flies up from deep inside the screen
        { origin: '50% 30%', enter: function (E, k) { return 'translateZ(' + (-E * 900 * k) + 'px) rotateX(' + (E * 24 * k) + 'deg)'; } },
        // page swings in from the right
        { origin: '100% 50%', enter: function (E, k) { return 'translateX(' + (-E * 8) + 'vw) rotateY(' + (-E * 42 * k) + 'deg) rotateX(' + (E * 10 * k) + 'deg)'; } },
        // page spins up and in
        { origin: '50% 0%', enter: function (E, k) { return 'translateY(' + (E * 10) + 'vh) rotateX(' + (E * 30 * k) + 'deg) rotateZ(' + (-E * 7 * k) + 'deg) translateZ(' + (-E * 300 * k) + 'px)'; } }
    ];

    /* a plain marker before each page, so menu links can find where a page
       really starts even while it is stuck on screen */
    var marks = sections.map(function (s) {
        var m = document.createElement('div');
        m.className = 'scene-mark';
        m.setAttribute('aria-hidden', 'true');
        s.parentNode.insertBefore(m, s);
        return m;
    });
    var navbar = document.querySelector('.navbar');
    var navH = 0;

    function goTo(id, smooth) {
        for (var i = 0; i < sections.length; i++) {
            if (sections[i].id === id) {
                var gap = parseFloat(window.getComputedStyle(sections[i]).marginTop) || 0;
                var top = marks[i].getBoundingClientRect().top + window.scrollY + gap - navH;
                window.scrollTo({ top: Math.max(0, top), behavior: smooth ? 'smooth' : 'auto' });
                return true;
            }
        }
        return false;
    }
    document.addEventListener('click', function (ev) {
        var a = ev.target.closest && ev.target.closest('a[href*="#"]');
        if (!a || a.origin !== window.location.origin || a.pathname !== window.location.pathname) { return; }
        var id = decodeURIComponent(a.hash.slice(1));
        if (id && goTo(id, true)) {
            ev.preventDefault();
            if (history.replaceState) { history.replaceState(null, '', '#' + id); }
        }
    });

    var vh = window.innerHeight;
    var clamp = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
    var ease = function (t) { return 1 - Math.pow(1 - t, 3); };

    function measure() {
        vh = window.innerHeight;
        navH = navbar ? navbar.offsetHeight : 0;
        sections.forEach(function (s) {
            /* short pages stick just under the menu bar, tall ones stick by their bottom edge */
            var stick = Math.min(navH, vh - s.offsetHeight);
            s.style.setProperty('--stick', stick + 'px');
        });
    }

    var lastActive = -1;
    function frame() {
        var k = small.matches ? 0.6 : 1;
        var active = 0;
        for (var i = 0; i < sections.length; i++) {
            var s = sections[i];
            var r = s.getBoundingClientRect();
            var e = i === 0 ? 1 : ease(clamp((vh - r.top) / (vh * 0.85)));
            var next = sections[i + 1];
            var x = next ? clamp((vh - next.getBoundingClientRect().top) / vh) : 0;
            var move = MOVES[(i - 1 + MOVES.length) % MOVES.length];
            var tf = 'perspective(1300px)';
            if (e < 1) { tf += ' ' + move.enter(1 - e, k); }
            if (x > 0) { tf += ' translateZ(' + (-x * 320 * k) + 'px) rotateX(' + (-x * 14 * k) + 'deg)'; }
            s.style.transform = (e >= 1 && x <= 0) ? '' : tf;
            s.style.setProperty('--origin', x > 0 && e >= 1 ? '50% 100%' : move.origin);
            s.style.setProperty('--e', e.toFixed(3));
            s.style.setProperty('--shade', (x * 0.65 + (1 - e) * 0.35).toFixed(3));
            if (r.top < vh * 0.5) { active = i; }
        }

        var max = document.documentElement.scrollHeight - vh;
        barFill.style.width = (max > 0 ? window.scrollY / max * 100 : 0) + '%';

        if (active !== lastActive) {
            lastActive = active;
            var id = sections[active].id;
            dotLinks.forEach(function (a) { a.classList.toggle('on', a.dataset.target === id); });
        }
    }

    var ticking = false;
    function onScroll() {
        if (ticking) { return; }
        ticking = true;
        requestAnimationFrame(function () { ticking = false; frame(); });
    }

    measure();
    frame();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', function () { measure(); frame(); });
    window.addEventListener('load', function () {
        measure(); frame();
        if (window.location.hash) { goTo(decodeURIComponent(window.location.hash.slice(1)), false); }
    });
    /* images in the marketplace can change a page's height after load */
    if ('ResizeObserver' in window) {
        var sizeWatch = new ResizeObserver(function () { measure(); frame(); });
        sections.forEach(function (s) { sizeWatch.observe(s); });
    }
    reduceMotion.addEventListener && reduceMotion.addEventListener('change', function () { window.location.reload(); });
})();
