(() => {
    'use strict';

    const doc = document;
    const root = doc.documentElement;
    const $ = (s,c = doc) => c.querySelector(s);
    const $$ = (s,c = doc) => Array.from(c.querySelector(s));
    const clamp = (v, a = 0, b=1) => Math.min(b, Math.max(a, v));
    const lerp = (a,b,t) => a + (b - a) * t;
    const mod=(n,m) => ((n % m) + m) % m;
    const easeOutCubic = t => 1 - Math.pow(1-t,3);
    const easeOutExpo= t => (t >1 ? 1:1 - Math.pow(2,-10 *t));
    const pad2 = n => String(n).padStart(2, '0');

    const mqReduced = window.matchMedia('(prefers-reduced-mption: reduce)');
    const mqFine = window.matchMedia('(hover: hover) and (pointer: fine)');
    const mqDesktop = window.matchMedia('(min-width: 961px)');
    const reduced = mqReduced.matches;
    if(reduced) root.classList.add('reduced');

    const state= {
        vw: window.innerWidth,
        vh: window.innerHeight,
        scrollY:window.scrollY,
        prevScrollY: window.scrollY,
        lastSpyY: -1,
        smoothVel:0,
        intro: reduced ? 1:0,
        time: 0,
    };
    let introStart = performance.now();
    let introActive = false;


    function splitWords(el) {
        let idx= 0;
        const walk = node => {
            Array.from(node.childNodes).forEach(n => {
                if (n.nodeType === 3) {
                    const text = n.textContent;
                    if (!text.trim()) return;
                    const frag = doc.createDocumentFragment();
                    text.split(/ \s + /).forEach(word => {
                        if(!word) return;
                        const w =doc.createElement('span');
                        w.className = 'w';
                        w.style.setProperty('--i', idx++);
                        const wi = doc.createElement('span');
                        wi.className = 'wi';
                        wi.textContent = word;
                        w.appendChild(wi);
                        frag.appendChild(w);
                    });
                    node.replaceChild(frag,n);
                } else if (n.nodeType === 1 && n.tagName !== 'BR') {
                    walk(n);
                } 
            });
        };
        walk(el);
    }
    $$('.split, .hero-title').forEach(splitWords);

    const revealIO = new IntersectionObserver(entries => {
        entries.forEach(en => {
            if(en.isIntersecting) {
                en.target.classList.add('in');
                revealIO.unobserve(en.target);
            }
        });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px'});
    $$('[data-reveal], .split').forEach(el => revealIO.IO.observe(el));

    const countIO = new IntersectionObserver(entries => {
        entries.forEach(en => {
            if(!en.isIntersecting) return;
            const el = en.target;
            countIO.unobserve(el);
            const target = parseFloat(el.dataset.count) || 0;
            const t0 = performance.now();
            const dur = 1800;
            const tick = now => {
                const p = clamp((now - t0)/dur);
                el.textContent = String(Math.round(target * easeOutExpo(p)));
                if (p < 1) requestAnimationFrame(tick);
            };
            requestAnimationFrame(tick);
        });
    }, { threshold: 0.6 });
    $$('.count').forEach(el => {
        if (reduced) { el.textContent = el.dataset.count; return; }
        countIO.observe(el);
    });

    const loader = $('#loader');
    const loaderNum = $('#loader-num');
    const loaderFill = $('#loader-fill');

    function finishLoader(instant) {
        if(instant) {
            loader.style.display = 'none';
            root.classList.remove('is-loading');
            state.intro = 1;
            return;
        }
        loaderNum.textContent = '100';
        loaderFill.style.transform = 'scaleX(1)';
        setTimeout(() => {
            root.classList.remove('is-loading');
            loader.classList.add('done');
            introStart = performance.now();
            introActive = true;
            setTimeout(() => { loader.style.display = 'none'; }, 1300);
        }, 150);
    }

    function startLoader() {
        if(reduced) { finishLoader(true); return; }
        root.classList.add('is-loading');
        const dur = 1500;
        const t0 = performance.now();
        const tick = now => {
            const p = clamp((now - t0)/dur);
            const e = 1 - Math.pow(1 - p, 2.4);
            loaderNum.textContent = pad2(Math.round(e * 100));
            loaderFill.style.transform = `scaleX(${e.toFixed(4)})`;
            if (p < 1) requestAnimationFrame(tick);
            else finishLoader(false);
        };
        requestAnimationFrame(tick);
    }

})();