(() => {
    'use strict';

    document.querySelectorAll('.project-card:has(.project-preview)').forEach(card => {
        const uniqueImages = new Map();
        card.querySelectorAll('.project-preview-image').forEach(image => {
            if (uniqueImages.has(image.src)) image.remove();
            else uniqueImages.set(image.src, image);
        });
        const images = [...uniqueImages.values()];
        const isGroundwork = card.classList.contains('project-card--groundworkai');
        const singleRow = card.dataset.previewRows === '1';
        const entranceDuration = isGroundwork ? 1.6 : 0.9;
        const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
        if (card.dataset.previewOrder === 'fixed') {
            setupFixedRows(card, images, entranceDuration, preference);
            return;
        }

        let available = [];
        let active = [];
        let frame = null;
        let started = null;
        let previousDistance = 0;
        let nextDirection = 1;
        let seeded = false;
        const lastSource = new Map();

        function shuffle(items) {
            for (let index = items.length - 1; index > 0; index--) {
                const other = Math.floor(Math.random() * (index + 1));
                [items[index], items[other]] = [items[other], items[index]];
            }
            return items;
        }

        function stop() {
            window.cancelAnimationFrame(frame);
            frame = null;
            started = null;
            previousDistance = 0;
            seeded = false;
            active = [];
            available = shuffle([...images]);
            lastSource.clear();
            images.forEach(image => {
                image.style.visibility = 'hidden';
                image.style.removeProperty('transform');
            });
        }

        function spawn(direction, width, initialProgress = null) {
            const tail = active.findLast(item => item.direction === direction);
            if (tail && initialProgress === null) {
                const clearance = direction === 1
                    ? tail.x
                    : width - tail.x - tail.image.offsetWidth;
                if (clearance < tail.gap * width) return;
            }

            // A source only returns to this shared pool after fully exiting.
            const index = available.findIndex(image => image.src !== lastSource.get(direction));
            if (index === -1) return;
            const [image] = available.splice(index, 1);
            image.dataset.direction = String(direction);
            image.style.height = `${Math.random() < 0.5
                ? 36 + Math.random() * 3
                : 31 + Math.random() * 4}%`;
            const item = {
                image,
                direction,
                x: direction === 1 ? -image.offsetWidth : width,
                gap: 0.012 + Math.random() * 0.023,
            };
            if (initialProgress !== null) {
                item.x += direction * initialProgress * (width + image.offsetWidth);
            }
            image.style.transform = `translateX(${item.x}px)`;
            image.style.visibility = 'visible';
            active.push(item);
            lastSource.set(direction, image.src);
        }

        function tick(now) {
            started ??= now;
            const seconds = (now - started) / 1000;
            const width = card.clientWidth;
            // Bring the staggered layout in from opposite edges, then keep drifting.
            const entranceOffset = Math.pow(1 - Math.min(seconds / entranceDuration, 1), 3);
            if (!seeded) {
                if (singleRow) {
                    // Pack one row by actual widths; keep the remaining photos queued.
                    let edge = width * 0.95;
                    while (available.length && edge > 0) {
                        spawn(1, width, 0);
                        const item = active.at(-1);
                        item.x = edge - item.image.offsetWidth;
                        edge = item.x - item.gap * width;
                    }
                } else {
                // Spread unique photos across both rows rather than launching a batch.
                const counts = [Math.ceil(images.length / 2), Math.floor(images.length / 2)];
                [1, -1].forEach((direction, lane) => {
                    for (let index = counts[lane] - 1; index >= 0; index--) {
                        spawn(direction, width, (index + 0.5) / counts[lane]);
                    }
                });
                }
                seeded = true;
            }
            // A short lead-in keeps the staggered rows from bunching into a batch.
            const distance = 0.055 * seconds + 0.12 * 0.35 * (1 - Math.exp(-seconds / 0.35));
            const step = (distance - previousDistance) * width;
            previousDistance = distance;

            active = active.filter(item => {
                item.x += step * item.direction;
                const exited = item.direction === 1
                    ? item.x >= width
                    : item.x + item.image.offsetWidth <= 0;
                if (exited) {
                    item.image.style.visibility = 'hidden';
                    // Random insertion keeps reuse varied without starving an image.
                    available.splice(Math.floor(Math.random() * (available.length + 1)), 0, item.image);
                    return false;
                }
                const entranceX = item.x - item.direction *
                    (width + item.image.offsetWidth) * entranceOffset;
                item.image.style.transform = `translateX(${entranceX}px)`;
                return true;
            });

            // Alternate which row gets first choice when images become available.
            if (singleRow) {
                spawn(1, width);
            } else {
                spawn(nextDirection, width);
                spawn(-nextDirection, width);
                nextDirection *= -1;
            }
            frame = window.requestAnimationFrame(tick);
        }

        function update() {
            const enabled = card.matches(':hover, :focus-within') && !preference.matches && !document.hidden;
            if (!enabled) stop();
            else if (frame === null) frame = window.requestAnimationFrame(tick);
        }

        card.addEventListener('pointerenter', update);
        card.addEventListener('pointerleave', update);
        card.addEventListener('focusin', update);
        card.addEventListener('focusout', () => queueMicrotask(update));
        preference.addEventListener('change', update);
        document.addEventListener('visibilitychange', update);
        stop();
        update();
    });

    function setupFixedRows(card, images, entranceDuration, preference) {
        const bottomOrder = [images.at(-1), ...images.slice(0, -1)];
        const bottom = bottomOrder.map(image => {
            const copy = image.cloneNode(true);
            image.parentElement.append(copy);
            return copy;
        });
        const rows = [images, bottom];
        const gaps = new WeakMap();
        rows.forEach((row, lane) => row.forEach((image, index) => {
            image.dataset.direction = lane === 0 ? '1' : '-1';
            image.style.height = `${index % 2 === 0 ? 28 + Math.random() * 3 : 24 + Math.random() * 3}%`;
            gaps.set(image, 0.012 + Math.random() * 0.023);
        }));
        let frame = null;
        let started = null;
        function tick(now) {
            started ??= now;
            const seconds = (now - started) / 1000;
            const width = card.clientWidth;
            const distance = width * (0.055 * seconds + 0.95 * (1 - Math.exp(-seconds / 0.55)));
            const entrance = Math.pow(1 - Math.min(seconds / entranceDuration, 1), 3);
            rows.forEach((row, lane) => {
                const contentLength = row.reduce((sum, image) => sum + image.offsetWidth + gaps.get(image) * width, 0);
                const largestWidth = Math.max(...row.map(image => image.offsetWidth));
                // Reset only after even the widest image is fully outside the card.
                const loop = Math.max(contentLength, width + largestWidth + width * 0.035);
                let offset = 0;
                row.forEach(image => {
                    const progress = distance - offset;
                    const travel = progress < 0 ? progress : progress % loop;
                    const x = lane === 0
                        ? travel - image.offsetWidth - entrance * width
                        : width - travel + entrance * width;
                    image.style.transform = `translateX(${x}px)`;
                    offset += image.offsetWidth + gaps.get(image) * width;
                });
            });
            frame = requestAnimationFrame(tick);
        }
        function update() {
            const enabled = card.matches(':hover, :focus-within') && !preference.matches && !document.hidden;
            if (!enabled) {
                cancelAnimationFrame(frame);
                frame = null;
                started = null;
            } else if (frame === null) {
                frame = requestAnimationFrame(tick);
            }
        }
        card.addEventListener('pointerenter', update);
        card.addEventListener('pointerleave', update);
        card.addEventListener('focusin', update);
        card.addEventListener('focusout', () => queueMicrotask(update));
        preference.addEventListener('change', update);
        document.addEventListener('visibilitychange', update);
        update();
    }
})();
