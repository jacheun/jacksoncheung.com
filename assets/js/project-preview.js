(() => {
    'use strict';

    document.querySelectorAll('.project-card:has(.project-preview)').forEach(card => {

        const images = [...card.querySelectorAll('.project-preview-image')];
        const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
        let frame = null;
        let started = null;

        function stop() {
            window.cancelAnimationFrame(frame);
            frame = null;
            started = null;
            images.forEach(image => image.style.removeProperty('transform'));
        }

        function tick(now) {
            started ??= now;
            const seconds = (now - started) / 1000;
            const width = card.clientWidth;
            const imageWidth = images[0].offsetWidth;
            const spacing = width * 0.48;
            const loop = Math.max(width + imageWidth, spacing * 3);
            // Integrate a speed that falls smoothly from 1.8 to 0.055 card widths/s.
            const distance = width * (0.055 * seconds + 1.745 * 0.55 * (1 - Math.exp(-seconds / 0.55)));

            images.forEach((image, index) => {
                const progress = distance - (index % 3) * spacing;
                const wrapped = progress < 0 ? progress : progress % loop;
                const x = image.dataset.direction === '1'
                    ? wrapped - imageWidth
                    : width - wrapped;
                image.style.transform = `translateX(${x}px)`;
            });
            frame = window.requestAnimationFrame(tick);
        }

        function update() {
            const active = card.matches(':hover, :focus-within') && !preference.matches && !document.hidden;
            if (!active) {
                stop();
            } else if (frame === null) {
                frame = window.requestAnimationFrame(tick);
            }
        }

        card.addEventListener('pointerenter', update);
        card.addEventListener('pointerleave', update);
        card.addEventListener('focusin', update);
        card.addEventListener('focusout', () => queueMicrotask(update));
        preference.addEventListener('change', update);
        document.addEventListener('visibilitychange', update);
        update();
    });
})();
