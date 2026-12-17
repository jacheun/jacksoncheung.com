(() => {
    'use strict';

    const key = 'groundwork-truck-entry';
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const isProject = location.pathname.endsWith('/projects/groundworkai.html');
    let play = false;
    try {
        if (isProject) {
            const requested = Number(sessionStorage.getItem(key));
            sessionStorage.removeItem(key);
            play = requested > 0 && Date.now() - requested < 10000 && !motion.matches && !location.hash;
        }
    } catch { /* Navigation still works when session storage is unavailable. */ }

    if (play) document.documentElement.classList.add('truck-entry');

    function ready() {
        if (!isProject) {
            document.querySelectorAll('a[href="projects/groundworkai.html"]').forEach(link => {
                link.addEventListener('click', event => {
                    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || motion.matches) return;
                    try { sessionStorage.setItem(key, String(Date.now())); } catch { /* Optional animation. */ }
                });
            });
            return;
        }
        if (!play) return;

        const hero = document.querySelector('.project-hero');
        const cargo = [...hero.querySelectorAll('h1, .hero-desc, .project-summary, .project-demo')];
        const truck = document.querySelector('.delivery-truck');
        const gate = truck.querySelector('.delivery-truck-gate');
        const potholes = [...document.querySelectorAll('.truck-pothole')];
        const animations = [];
        let finished = false;
        const cleanup = () => {
            if (finished) return;
            finished = true;
            animations.forEach(animation => animation.cancel());
            document.documentElement.classList.remove('truck-entry', 'truck-stranded', 'truck-smoking');
            clearTimeout(watchdog);
            hero.inert = false;
            window.removeEventListener('resize', cleanup);
            window.removeEventListener('keydown', onKey);
            window.removeEventListener('pagehide', cleanup);
            motion.removeEventListener('change', cleanup);
        };
        const onKey = event => { if (event.key === 'Escape') cleanup(); };
        window.addEventListener('resize', cleanup, {once: true});
        window.addEventListener('keydown', onKey);
        window.addEventListener('pagehide', cleanup, {once: true});
        motion.addEventListener('change', cleanup, {once: true});
        hero.inert = true;
        const watchdog = setTimeout(cleanup, 11000);

        const run = async () => {
            try {
                await document.fonts.ready;
                if (finished) return;
                const heading = cargo[0].getBoundingClientRect();
                const titleText = cargo[0].firstChild;
                const letterIndex = titleText.textContent.lastIndexOf('I');
                const letterRange = document.createRange();
                letterRange.setStart(titleText, letterIndex);
                letterRange.setEnd(titleText, letterIndex + 1);
                const letter = letterRange.getBoundingClientRect();
                const truckWidth = truck.getBoundingClientRect().width;
                const dropX = Math.max(truckWidth * 0.25 + 16, Math.min(innerWidth - truckWidth - 16, heading.left + heading.width / 2 - 20));
                const top = Math.max(90, heading.top + window.scrollY - truckWidth * 0.5);
                truck.style.top = `${top}px`;
                const approach = truck.animate([
                    {transform: `translateX(${-truckWidth - 30}px)`},
                    {transform: `translateX(${dropX}px)`},
                ], {duration: 1000, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'forwards'});
                animations.push(approach);
                await approach.finished;
                if (finished) return;
                const opening = gate.animate([{transform: 'rotate(0deg)'}, {transform: 'rotate(-95deg)'}],
                    {duration: 300, easing: 'ease-out', fill: 'forwards'});
                animations.push(opening);
                await opening.finished;
                if (finished) return;
                const originX = dropX + truckWidth * 0.075;
                const originY = top + truckWidth * 0.32;
                const drops = cargo.map((element, index) => {
                    const rect = element.getBoundingClientRect();
                    const dx = originX - (rect.left + rect.width / 2);
                    const dy = originY - (rect.top + window.scrollY + rect.height / 2);
                    const animation = element.animate([
                        {visibility: 'visible', opacity: 0, transform: `translate(${dx}px, ${dy}px) scale(.18) rotate(-10deg)`, offset: 0},
                        {visibility: 'visible', opacity: 1, transform: `translate(${dx * 0.65}px, ${dy - 22}px) scale(.45) rotate(5deg)`, offset: 0.22},
                        {visibility: 'visible', opacity: 1, transform: 'translate(0, 10px) scale(1.02, .94)', offset: 0.65},
                        {visibility: 'visible', opacity: 1, transform: 'translate(0, -9px) scale(.99, 1.02)', offset: 0.82},
                        {visibility: 'visible', opacity: 1, transform: 'translate(0, 0) scale(1)', offset: 1},
                    ], {duration: 700, delay: index * 120, easing: 'ease-in-out', fill: 'both'});
                    animations.push(animation);
                    return animation.finished;
                });
                await Promise.all(drops);
                if (finished) return;
                const closing = gate.animate([{transform: 'rotate(-95deg)'}, {transform: 'rotate(0deg)'}],
                    {duration: 250, easing: 'ease-in-out', fill: 'forwards'});
                animations.push(closing);
                await closing.finished;
                if (finished) return;

                // Unloading is complete; the page is usable during the breakdown.
                document.documentElement.classList.add('truck-stranded');
                document.documentElement.classList.remove('truck-entry');
                hero.inert = false;
                // Account for the truck's final five-degree tilt around its rear axle.
                const tilt = 5 * Math.PI / 180;
                const centerOffset = truckWidth * (0.22 + 0.28 * Math.cos(tilt) + 0.15 * Math.sin(tilt));
                const stuckX = letter.left + letter.width / 2 - centerOffset;
                potholes.forEach(pothole => {
                    pothole.style.left = `${stuckX + truckWidth * 0.77}px`;
                    pothole.style.top = `${top + truckWidth * 0.425}px`;
                    pothole.style.width = `${truckWidth * 0.24}px`;
                });
                const breakdown = truck.animate([
                    {transform: `translate(${dropX}px, 0) rotate(0deg)`, offset: 0},
                    {transform: `translate(${stuckX}px, 0) rotate(0deg)`, offset: 0.65},
                    {transform: `translate(${stuckX}px, 7px) rotate(7deg)`, offset: 0.8},
                    {transform: `translate(${stuckX}px, 2px) rotate(3deg)`, offset: 0.9},
                    {transform: `translate(${stuckX}px, 5px) rotate(5deg)`, offset: 1},
                ], {duration: 900, easing: 'ease-in-out', fill: 'forwards'});
                animations.push(breakdown);
                await breakdown.finished;
                if (finished) return;
                document.documentElement.classList.add('truck-smoking');
                clearTimeout(watchdog);
            } catch { cleanup(); }
        };
        run();
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready, {once: true});
    else ready();
})();
