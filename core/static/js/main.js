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
