// Petar Živković — portfolio v3 (Nov 2026). One script for every page.
// Everything on the page is plain HTML and works without this file. The script adds:
// 1. the theme toggle (remembers the visitor's choice),
// 2. the lane filter (chips, plus ?lane=graphic|ui|ai|motion for role-specific links),
// 3. the PhotoSwipe lightbox, loaded only when someone opens an image,
// 4. autoplay for the muted loops while they are on screen,
// 6. the STMNT system board, played in as it scrolls into view,
// 7. Escape for the tool-name labels after each case title (the labels themselves are CSS),
// 8. "What I work with": each category name opens into the icons of its tools,
// 9. a tile's loop, played while the pointer is on it,
// 10. on file://, folder links open their index.html,
// 11. the identity column follows the picture you point at (logo, gradient and text; the motion is CSS),
// 12. the square spiral behind the contact icons and filter chips (the script draws the path, CSS runs it),
// 13. a project opens in place on the home page's two columns, and closes back into its picture.

(function () {
    'use strict';

    // ── 1. Theme ────────────────────────────────────────────────
    // The inline script in <head> sets data-theme before first paint; this keeps it in sync.
    const root = document.documentElement;
    const toggle = document.querySelector('[data-theme-toggle]');

    function storedTheme() {
        try { return localStorage.getItem('theme'); } catch (e) { return null; }
    }

    function applyTheme(theme) {
        // Only touch the root when the theme really changes: it restyles the whole page. A switch runs the sky
        // (css/style.css): .theme-dawn going light, .theme-dusk going dark; a new switch restarts it.
        const was = root.getAttribute('data-theme');
        if (was !== theme) {
            root.classList.remove('theme-dawn', 'theme-dusk');
            if (was === 'dark' || was === 'light') { void root.offsetWidth; root.classList.add(theme === 'light' ? 'theme-dawn' : 'theme-dusk'); }
            root.setAttribute('data-theme', theme);
        }
        if (toggle) {
            // A toggle button: the label stays "Dark theme", aria-pressed says whether it's on.
            toggle.setAttribute('aria-pressed', String(theme === 'dark'));
        }
    }

    applyTheme(root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');
    root.addEventListener('animationend', function (e) {
        if (e.target === root && e.animationName === 'theme-dawn') root.classList.remove('theme-dawn', 'theme-dusk');
    });

    if (toggle) {
        toggle.addEventListener('click', function (e) {
            // A double click lands at once: the first click has already switched the theme and started the sky,
            // so the second (e.detail 2) skips the rest instead of switching back.
            if (e.detail > 1) {
                root.classList.remove('theme-dawn', 'theme-dusk');
                root.classList.add('theme-instant');   // also cuts the ink's transition short
                requestAnimationFrame(function () { requestAnimationFrame(function () { root.classList.remove('theme-instant'); }); });
                return;
            }
            const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
            applyTheme(next);
            try { localStorage.setItem('theme', next); } catch (e) { /* private mode: fine */ }
        });
    }

    // Follow the OS setting until the visitor picks a theme themselves.
    if (window.matchMedia) {
        window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function (e) {
            if (!storedTheme()) applyTheme(e.matches ? 'dark' : 'light');
        });
    }

    // ── 2. Lane filter ──────────────────────────────────────────
    const chips = Array.from(document.querySelectorAll('[data-lane-chip]'));
    const filterables = Array.from(document.querySelectorAll('[data-lanes]'));
    const status = document.querySelector('[data-filter-status]');
    const lanes = chips.map(function (c) { return c.getAttribute('data-lane-chip'); });

    function setLane(lane, updateUrl) {
        if (lanes.indexOf(lane) === -1) lane = 'all';
        chips.forEach(function (c) {
            c.setAttribute('aria-pressed', String(c.getAttribute('data-lane-chip') === lane));
        });
        let shown = 0;
        filterables.forEach(function (el) {
            const match = lane === 'all' || el.getAttribute('data-lanes').split(' ').indexOf(lane) !== -1;
            el.hidden = !match;
            if (match && (el.classList.contains('work_row') || el.classList.contains('tile'))) shown++;
        });
        if (status) {
            const chip = chips.filter(function (c) { return c.getAttribute('data-lane-chip') === lane; })[0];
            status.textContent = lane === 'all'
                ? 'Showing all projects.'
                : 'Showing ' + shown + ' projects: ' + (chip ? chip.textContent.trim() : lane) + '.';
        }
        if (updateUrl && window.history && history.replaceState) {
            const url = new URL(window.location.href);
            if (lane === 'all') url.searchParams.delete('lane'); else url.searchParams.set('lane', lane);
            history.replaceState(null, '', url.pathname + url.search + url.hash);
        }
    }

    if (chips.length) {
        chips.forEach(function (c) {
            c.addEventListener('click', function () { setLane(c.getAttribute('data-lane-chip'), true); });
        });
        const fromUrl = new URLSearchParams(window.location.search).get('lane');
        if (fromUrl) setLane(fromUrl, false);
    }

    // ── 3. Lightbox ─────────────────────────────────────────────
    // PhotoSwipe 5 from jsDelivr, fetched on first use so it never delays the first paint.
    const PSWP = 'https://cdn.jsdelivr.net/npm/photoswipe@5.4.4/dist/';
    let lightboxPromise = null;

    function loadLightbox() {
        if (lightboxPromise) return lightboxPromise;
        const css = document.createElement('link');
        css.rel = 'stylesheet';
        css.href = PSWP + 'photoswipe.css';
        document.head.appendChild(css);

        lightboxPromise = import(PSWP + 'photoswipe-lightbox.esm.min.js').then(function (mod) {
            const lightbox = new mod.default({
                gallery: '.case_gallery',
                children: 'a.shot_link',
                pswpModule: function () { return import(PSWP + 'photoswipe.esm.min.js'); },
                bgOpacity: 1,
                showHideAnimationType: 'fade',
                imageClickAction: 'zoom',
                tapAction: 'toggle-controls',
                bgClickAction: 'close',
                secondaryZoomLevel: 1,
                maxZoomLevel: 2,
                paddingFn: function (viewport) {
                    return viewport.x < 700
                        ? { top: 56, bottom: 96, left: 0, right: 0 }
                        : { top: 48, bottom: 104, left: 64, right: 64 };
                },
                closeTitle: 'Close (Esc)',
                zoomTitle: 'Zoom',
                arrowPrevTitle: 'Previous image',
                arrowNextTitle: 'Next image'
            });

            // Device renders carry a 4:5 phone crop (data-portrait); on phones the lightbox opens that, like the gallery's
            // <picture> does, so a tap doesn't shrink the phone.
            lightbox.addFilter('itemData', function (itemData) {
                const a = itemData.element;
                if (a && a.dataset.portrait && window.matchMedia('(max-width: 700px)').matches) {
                    itemData.src = a.dataset.portrait;
                    itemData.width = 1200;
                    itemData.height = 1500;
                }
                return itemData;
            });

            // Show each figure's caption under the image.
            lightbox.on('uiRegister', function () {
                lightbox.pswp.ui.registerElement({
                    name: 'caption',
                    order: 9,
                    isButton: false,
                    appendTo: 'root',
                    onInit: function (el, pswp) {
                        el.setAttribute('aria-live', 'polite');
                        pswp.on('change', function () {
                            const a = pswp.currSlide && pswp.currSlide.data.element;
                            const cap = a && a.closest('figure') && a.closest('figure').querySelector('figcaption');
                            el.innerHTML = cap ? cap.innerHTML : '';
                        });
                    }
                });
            });

            return lightbox;   // no init(): every click goes through loadAndOpen below, so galleries added later work too
        });
        return lightboxPromise;
    }

    document.addEventListener('click', function (e) {
        const link = e.target.closest && e.target.closest('a.shot_link');
        if (!link || e.metaKey || e.ctrlKey || e.shiftKey || e.button > 0) return;
        e.preventDefault();
        const gallery = link.closest('.case_gallery');
        const items = Array.from(gallery.querySelectorAll('a.shot_link'));
        loadLightbox().then(function (lightbox) {
            lightbox.loadAndOpen(items.indexOf(link), { gallery: gallery });
        }).catch(function () {
            window.location.href = link.href; // CDN blocked: just show the full image
        });
    });

    // Warm the module up when a pointer comes near an image.
    document.addEventListener('pointerover', function (e) {
        if (e.target.closest && e.target.closest('a.shot_link')) loadLightbox();
    }, { passive: true });

    // ── 4. Motion pieces ────────────────────────────────────────
    // Muted loops play while on screen and pause off screen. Controls stay visible, so
    // anyone can stop them; with reduced motion they never start on their own.
    const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Set up after the page has loaded and gone idle, so it never competes with the first paint.
    function whenIdle(fn) {
        const run = function () { ('requestIdleCallback' in window) ? requestIdleCallback(fn, { timeout: 2000 }) : setTimeout(fn, 200); };
        if (document.readyState === 'complete') run(); else window.addEventListener('load', run, { once: true });
    }

    // Posters come in as their video gets near (data-poster), not with the page: browsers fetch every poster at
    // once otherwise, and eight of them would compete with the first paint on a phone.
    // Each runs on a root: the page at load, and an opened project's gallery when §13 adds it.
    let posterIO = null;
    function setupPosters(root) {
        const posters = Array.from(root.querySelectorAll('video[data-poster]'));
        if (!posters.length) return;
        const show = function (v) { v.poster = v.getAttribute('data-poster'); };
        if (!('IntersectionObserver' in window)) { posters.forEach(show); return; }
        posterIO = posterIO || new IntersectionObserver(function (entries) {
            entries.forEach(function (e) { if (e.isIntersecting) { show(e.target); posterIO.unobserve(e.target); } });
        }, { rootMargin: '150% 0px' });
        posters.forEach(function (v) { posterIO.observe(v); });
    }

    const stoppedByVisitor = new WeakSet();
    let playIO = null;
    function setupVideos(root) {
        const videos = Array.from(root.querySelectorAll('video[data-autoplay]'));
        if (!videos.length || reduceMotion || !('IntersectionObserver' in window)) return;
        videos.forEach(function (v) {
            // The pause event arrives after pause() returns, so the flag is cleared here, not there.
            v.addEventListener('pause', function () {
                if (v.dataset.autoPausing === '1') { v.dataset.autoPausing = ''; return; }
                stoppedByVisitor.add(v);
            });
            v.addEventListener('play', function () { stoppedByVisitor.delete(v); });
        });
        playIO = playIO || new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                const v = entry.target;
                if (entry.isIntersecting && entry.intersectionRatio >= 0.5) {
                    if (!stoppedByVisitor.has(v) && v.paused) {
                        v.preload = 'auto';
                        const p = v.play();
                        if (p && p.catch) p.catch(function () { /* autoplay blocked: controls remain */ });
                    }
                } else if (!v.paused) {
                    v.dataset.autoPausing = '1';
                    v.pause();
                }
            });
        }, { threshold: [0, 0.5] });
        videos.forEach(function (v) { playIO.observe(v); });
    }
    whenIdle(function () { setupPosters(document); setupVideos(document); });

    // ── 6. The STMNT system board ───────────────────────────────
    // The board is plain HTML built from the live site's variables. Each part (primitives, roles, spacing, radius,
    // type) plays in once as it scrolls into view. Parts already on screen when this runs are left alone. STMNT's
    // two typefaces come from Google Fonts a screen ahead of the board, cut down to the letters it shows.
    function setupBoard(board) {
        let fonts = null;
        function loadFonts() {
            if (fonts) return fonts;
            const shown = Array.from(board.querySelectorAll('.ds_aa, .ds_face')).map(function (el) { return el.textContent; }).join('');
            const glyphs = Array.from(new Set(shown.split(''))).join('');
            const link = document.createElement('link');
            link.rel = 'stylesheet';
            link.href = 'https://fonts.googleapis.com/css2?family=League+Spartan&family=Raleway:wght@900&display=swap&text=' + encodeURIComponent(glyphs);
            fonts = new Promise(function (resolve) {
                link.onload = function () {
                    Promise.all([document.fonts.load('900 48px Raleway', glyphs), document.fonts.load('22px "League Spartan"', glyphs)]).then(resolve, resolve);
                };
                link.onerror = resolve;
                setTimeout(resolve, 1500);   // never hold the type back longer than this
            });
            document.head.appendChild(link);
            return fonts;
        }
        if (!('IntersectionObserver' in window)) { loadFonts(); return; }

        const near = new IntersectionObserver(function (entries) {
            if (entries[0].isIntersecting) { loadFonts(); near.disconnect(); }
        }, { rootMargin: '100% 0px' });
        near.observe(board);
        if (reduceMotion) return;

        const parts = Array.from(board.querySelectorAll('[data-ds-group]')).filter(function (g) {
            return g.getBoundingClientRect().top > window.innerHeight;
        });
        const io = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (!entry.isIntersecting) return;
                const part = entry.target;
                io.unobserve(part);
                const play = function () { part.classList.add('is-in'); };
                if (part.classList.contains('ds_type')) loadFonts().then(play); else play();
            });
        }, { rootMargin: '0px 0px -12% 0px' });
        parts.forEach(function (g) { g.classList.add('is-armed'); io.observe(g); });
    }
    const pageBoard = document.querySelector('[data-ds]');
    if (pageBoard) whenIdle(function () { setupBoard(pageBoard); });

    // ── 7. Tool names ───────────────────────────────────────────
    // A tool mark shows its name on hover. Escape hides the name showing until the pointer leaves that mark, so
    // nobody has to move the pointer to see what the label covers.
    document.addEventListener('keydown', function (e) {
        if (e.key !== 'Escape') return;
        const tool = document.querySelector('.case_tool:hover');
        if (!tool) return;
        tool.classList.add('is-dismissed');
        tool.addEventListener('mouseleave', function () { tool.classList.remove('is-dismissed'); }, { once: true });
    });
    // ── 8. What I work with ─────────────────────────────────────
    // Each category name becomes a button. Hovered, its letters tilt a little on their x, y and z axes and go bold
    // (CSS). Clicked, the letters snap back, the text beside it is clipped away from right to left and the tools'
    // icons are uncovered from left to right in its place; clicked again, everything goes back. The tools come from the
    // row's data-tools ("icon|Name, …", icons from the sprite). Without JS the rows stay plain text.
    // setupTools(root): also run on Experience opened in place (§16).
    let toolRows = 0;
    function setupTools(root) { root.querySelectorAll('.cv_list li[data-tools]').forEach(function (li) { const n = toolRows++;
        const when = li.querySelector('.cv_when');
        const what = li.querySelector('.cv_what');
        const name = when.textContent.trim();
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'cv_toggle';
        button.setAttribute('aria-expanded', 'false');
        button.setAttribute('aria-controls', 'cv-tools-' + n);
        button.setAttribute('aria-label', name + ', tools');
        // A fixed, uneven tilt per letter (no randomness, so it is the same on every visit).
        Array.from(name).forEach(function (ch, i) {
            const letter = document.createElement('span');
            letter.className = 'cv_letter';
            letter.setAttribute('aria-hidden', 'true');
            letter.textContent = ch;
            const k = (i * 7 + n * 3) % 5 - 2, j = (i * 3 + n * 5 + 1) % 5 - 2;
            letter.style.setProperty('--rx', (k * 9) + 'deg');
            letter.style.setProperty('--ry', (j * 10) + 'deg');
            letter.style.setProperty('--rz', ((k + j) * 2.5) + 'deg');
            letter.style.setProperty('--ty', (j * 0.7).toFixed(1) + 'px');
            letter.style.setProperty('--li', i);
            button.appendChild(letter);
        });
        when.textContent = '';
        when.appendChild(button);

        const text = document.createElement('span');
        text.className = 'cv_text';
        while (what.firstChild) text.appendChild(what.firstChild);
        what.appendChild(text);

        const list = document.createElement('span');
        list.className = 'cv_tools';
        list.id = 'cv-tools-' + n;
        list.setAttribute('role', 'list');
        list.setAttribute('aria-label', name + ' tools');
        list.setAttribute('aria-hidden', 'true');
        const tools = li.getAttribute('data-tools').split(',').map(function (t) { return t.trim().split('|'); });
        tools.forEach(function (t, i) {
            const tool = document.createElement('span');
            tool.className = 'case_tool cv_tool';
            tool.setAttribute('role', 'listitem');
            tool.setAttribute('data-tool', t[1]);
            tool.style.setProperty('--i', i);
            tool.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-' + t[0] + '"/></svg><span class="visually-hidden"></span>';
            tool.lastChild.textContent = t[1];
            list.appendChild(tool);
        });
        what.appendChild(list);

        button.addEventListener('click', function () {
            const open = !li.classList.contains('is-open');
            li.classList.toggle('is-open', open);
            button.setAttribute('aria-expanded', String(open));
            list.setAttribute('aria-hidden', String(!open));
            text.setAttribute('aria-hidden', String(open));
        });
    }); }
    setupTools(document);

    // ── 9. Tile loops ───────────────────────────────────────────
    // A tile's loop plays while the pointer is on it, from the start; touch and reduced motion keep the still.
    if (!reduceMotion && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
        document.querySelectorAll('video[data-hover-play]').forEach(function (v) {
            const link = v.closest('a');
            link.addEventListener('pointerenter', function () {
                if (v.preload !== 'auto') v.preload = 'auto';
                const p = v.play();
                if (p && p.then) p.then(function () { v.classList.add('is-playing'); }, function () {});
                else v.classList.add('is-playing');
            });
            link.addEventListener('pointerleave', function () { v.pause(); v.classList.remove('is-playing'); v.currentTime = 0; });
        });
    }

    // ── 10. Opened from disk ────────────────────────────────────
    // GitHub Pages serves kvant/ as kvant/index.html; a file:// page doesn't, so the links say it themselves.
    if (location.protocol === 'file:') {
        document.querySelectorAll('a[href]').forEach(function (a) {
            const h = a.getAttribute('href');
            const m = h.match(/^([^?#]*\/)([?#].*)?$/);
            if (m && !/^[a-z]+:|^\/\//i.test(h)) a.setAttribute('href', m[1] + 'index.html' + (m[2] || ''));
        });
    }

    // ── 11. The identity column follows the wall ────────────────
    // Pointing at a picture (or tabbing to it) puts its brand on the column: data-brand picks the logo, text and
    // gradient colours, .is-project runs the swap. Leaving waits a moment, so moving from one picture to the next
    // switches projects instead of flashing back to Petar (Petar, 24 Nov). While a project is open (§13) the column
    // stays on it.
    const side = document.querySelector('.a_side');
    const wallTiles = Array.from(document.querySelectorAll('#work > .a_grid .tile'));
    const hasProjects = !!(side && wallTiles.length && side.querySelector('.a_proj'));
    const sideParts = hasProjects ? Array.from(side.querySelectorAll('[data-for]')) : [];
    let leaveTimer = 0;
    function sideShow(id) {
        clearTimeout(leaveTimer);
        side.setAttribute('data-brand', id);
        sideParts.forEach(function (el) { el.classList.toggle('is-current', el.getAttribute('data-for') === id); });
        side.classList.add('is-project');
    }
    function sideHide(now) {
        clearTimeout(leaveTimer);
        if (side.classList.contains('is-open')) return;
        if (now) { side.classList.remove('is-project'); return; }
        leaveTimer = setTimeout(function () { if (!side.classList.contains('is-open')) side.classList.remove('is-project'); }, 120);
    }
    if (hasProjects) {
        wallTiles.forEach(function (tile) {
            const link = tile.querySelector('.tile_link');
            if (!link) return;
            link.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse' && !side.classList.contains('is-open')) sideShow(tile.id); });
            link.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') sideHide(); });
            link.addEventListener('focus', function () { if (link.matches(':focus-visible') && !side.classList.contains('is-open')) sideShow(tile.id); });
            link.addEventListener('blur', function () { sideHide(); });
        });
    }

    // ── 12. Square spiral fill ──────────────────────────────────
    // A small square travels from the top-left corner round the edge, corner to corner, then ring by ring inward,
    // leaving a solid trail until the shape is filled (Petar, 24 Nov; replaces the circle). The trail is one stroked
    // path, as wide as the square; CSS draws it with stroke-dashoffset (pathLength 1), forward on hover or select
    // and back the same way off. The square is about 8 px on the icons and fits the chip's height in five rows.
    const SVGNS = 'http://www.w3.org/2000/svg';
    function spiralPath(w, h, s) {
        let l = s / 2, t = s / 2, r = w - s / 2, b = h - s / 2;
        const p = [[0, t]];
        for (let n = 0; n < 200; n++) {
            p.push([r, t]); t += s; if (t > b + 0.01) break;
            p.push([r, b]); r -= s; if (l > r + 0.01) break;
            p.push([l, b]); b -= s; if (t > b + 0.01) break;
            p.push([l, t]); l += s; if (l > r + 0.01) break;
        }
        // The trail ends square at the last point, half a square short of the edge it runs to: carry it on to close.
        const z = p[p.length - 1], y = p[p.length - 2];
        z[0] += Math.sign(z[0] - y[0]) * s / 2; z[1] += Math.sign(z[1] - y[1]) * s / 2;
        return 'M' + p.map(function (q) { return q[0].toFixed(2) + ' ' + q[1].toFixed(2); }).join('L');
    }
    function drawSpiral(el) {
        const w = el.offsetWidth, h = el.offsetHeight;
        if (!w || !h) return;
        const rows = el.classList.contains('work_chip') ? 5 : Math.max(3, Math.round(h / 8));
        const s = h / rows;
        let svg = el.querySelector(':scope > .spiral');
        if (!svg) {
            svg = document.createElementNS(SVGNS, 'svg');
            svg.setAttribute('class', 'spiral'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false');
            const path = document.createElementNS(SVGNS, 'path');
            path.setAttribute('pathLength', '1');
            svg.appendChild(path);
            el.insertBefore(svg, el.firstChild);
        }
        svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
        const path = svg.firstChild;
        path.setAttribute('d', spiralPath(w, h, s));
        path.setAttribute('stroke-width', s.toFixed(2));
    }
    const spiralHosts = Array.from(document.querySelectorAll('.hero_stack-item, .work_chip'));
    spiralHosts.forEach(drawSpiral);
    // A project opened in place brings its bar's chips later: they are watched as they come (watchSpirals).
    let spiralRO = null;
    function watchSpirals(root) { if (spiralRO) root.querySelectorAll('.work_chip').forEach(function (el) { spiralRO.observe(el); }); }
    if ('ResizeObserver' in window) {
        const ro = spiralRO = new ResizeObserver(function (entries) { entries.forEach(function (e) { drawSpiral(e.target); }); });
        spiralHosts.forEach(function (el) { ro.observe(el); });
    }

    // ── 13. A project opens in place ────────────────────────────
    // Clicking a picture opens its project on the same two columns (Petar, 25 Nov; brief intent/project-open.md).
    // The picture grows evenly to the wall's width, then its frame opens down over the wall with the project's gallery
    // in it, and the gallery settles into the page. The address becomes the case page's (kvant/), whose HTML is this
    // same page in its open state (built by _staging/project-open/build.py), so the gallery is fetched from there,
    // and Back, a reload or a shared link all land on the same thing. Close, Esc or Back runs it in reverse, into the
    // picture, at the wall's old scroll position. Every page links from the site root (<base>), so the address can
    // change without breaking a link. Phones and reduced motion swap at once; without the script every link is a page.
    const projMain = document.getElementById('work');
    const wallGrid = projMain && projMain.querySelector(':scope > .a_grid');
    if (hasProjects && wallGrid && window.fetch && window.DOMParser && history.pushState && location.protocol !== 'file:') {
        const html = document.documentElement;
        // The claude.ai preview serves files, not folders, and can't take a new address: there a project opens in place
        // without one (_staging/redesign/artifact_v3.py sets this).
        const PREVIEW = false;
        const HOME_TITLE = 'Petar Živković · Brand & Digital Designer, Zagreb';
        const OUT = 'cubic-bezier(.22, 1, .36, 1)';
        const ACROSS = 420, DOWN = 600, GLIDE = 520;
        const home = new URL('./', document.baseURI).href;   // the site root, on every page
        const wide = window.matchMedia('(min-width: 861px)');
        const skip = document.querySelector('.skip');
        const whoMe = side.querySelector('.a_who-me'), proj = side.querySelector('.a_proj');
        const slugs = sideParts.filter(function (el) { return el.classList.contains('a_proj-item'); }).map(function (el) { return el.getAttribute('data-for'); });
        const cache = {}, covers = {};
        let view = projMain.querySelector(':scope > .p_view');
        let busy = false, pending = null;   // pending: a Back, Forward, close or project choice that came during a move
        let opening = false, leaving = false;   // leaving: a close has sent history back and waits for its popstate
        // The script places the scroll itself where projects open in place; phones load pages, so the browser keeps it.
        const restore = function () { history.scrollRestoration = wide.matches ? 'manual' : 'auto'; };
        restore();
        if (wide.addEventListener) wide.addEventListener('change', restore);

        const wait = function (ms) { return new Promise(function (res) { setTimeout(res, ms); }); };
        function load(slug) {
            if (!cache[slug]) {
                cache[slug] = fetch(home + slug + '/' + (PREVIEW ? 'index.html' : '')).then(function (r) {
                    if (!r.ok) throw new Error(r.status);
                    return r.text();
                }).then(function (t) {
                    const doc = new DOMParser().parseFromString(t, 'text/html');
                    // Warm the cover too, so it is there when the project is revealed.
                    const ci = doc.querySelector('.p_grid > .shot img');
                    if (ci) { const im = new Image(); im.sizes = ci.getAttribute('sizes') || ''; im.srcset = ci.getAttribute('srcset') || ''; im.src = ci.getAttribute('src'); covers[slug] = im; }
                    return doc;
                });
                cache[slug].catch(function () { delete cache[slug]; });
            }
            return cache[slug];
        }
        function tileOf(slug) { return wallGrid.querySelector('.tile[id="' + slug + '"]'); }
        // The right column's box, and the gallery's: edge to edge on wide screens, from the divider's left edge.
        function column() {
            const m = projMain.getBoundingClientRect(), cs = getComputedStyle(projMain);
            const edge = wide.matches ? 1 : 0;
            return { m: m, cs: cs, left: m.left - edge, width: m.width + edge };
        }
        function asPanel(v, col) {
            v.classList.add('is-flying');
            v.style.left = col.m.left + 'px';
            v.style.width = col.m.width + 'px';
            // Its top padding comes from the CSS: the column's own is 0 while a project is open (Petar, 25 Nov: a nav
            // switch jumped 40px).
        }
        // The flying picture: a frame the size of the open cover band (box b), holding the picture at the band's size
        // and crop. It moves by clip and transform only, so it never counts as a layout shift. Across: the frame's clip
        // widens from the tile to the band while the picture zooms from the tile's crop to the band's, so the height
        // holds and nothing distorts (Petar, 25 Nov: "expand only on the x-axis").
        function focusOf(img) {
            const p = getComputedStyle(img).objectPosition.split(' ').map(function (v) { return /%$/.test(v) ? parseFloat(v) / 100 : 0.5; });
            return [p[0], p[1] === undefined ? 0.5 : p[1]];
        }
        function coverH(w) { return ((w - 11) / 12 * 7 + 6) * 10 / 16; }   // a 7-of-12 tile at 16:10, as in the CSS
        // Edges on whole device pixels, where the page draws them, so nothing nudges at a hand-off (Petar, 25 Nov).
        const snap = function (v) { const d = window.devicePixelRatio || 1; return Math.round(v * d) / d; };
        function snapRect(r) {
            const left = snap(r.left), top = snap(r.top), right = snap(r.right), bottom = snap(r.bottom);
            return { left: left, top: top, right: right, bottom: bottom, width: right - left, height: bottom - top };
        }
        // file: the open cover's own loaded image, so the flying copy is the same file the page shows (the tile's
        // smaller file stretched read as a nudge when the cover took over).
        function fly(img, b, file) {
            const f = document.createElement('div');
            f.className = 'p_fly';
            f.setAttribute('aria-hidden', 'true');
            f.style.clipPath = 'inset(0px)';   // clipped to its frame from the start (a close showed the whole picture for a frame)
            place(f, b);
            const i = img.cloneNode(false);
            ['loading', 'fetchpriority', 'id', 'style', 'class', 'decoding'].forEach(function (a) { i.removeAttribute(a); });
            if (file && file.complete && file.naturalWidth) { i.removeAttribute('srcset'); i.removeAttribute('sizes'); i.src = file.currentSrc || file.src; }
            i.alt = '';
            const nw = +img.getAttribute('width') || img.naturalWidth, nh = +img.getAttribute('height') || img.naturalHeight;
            const fo = focusOf(img);
            const s = Math.max(b.width / nw, b.height / nh);
            const g = { el: f, img: i, b: b, nw: nw, nh: nh, fo: fo, w: nw * s, h: nh * s };
            g.x = -(g.w - b.width) * fo[0]; g.y = -(g.h - b.height) * fo[1];   // the exact fraction: the page doesn't round object-position (measured)
            i.style.width = g.w + 'px'; i.style.height = g.h + 'px'; i.style.left = g.x + 'px'; i.style.top = g.y + 'px';
            f.appendChild(i);
            document.body.appendChild(f);
            // Painted only once decoded: until then the picture it stands in for has to stay (Petar, 25 Nov: a black
            // box, the tile's empty board, showed for a frame as a close began to narrow).
            g.ready = i.decode().catch(function () {});
            return g;
        }
        function place(el, b) { el.style.left = b.left + 'px'; el.style.top = b.top + 'px'; el.style.width = b.width + 'px'; el.style.height = b.height + 'px'; }
        // The frame's clip and the picture's transform that show it as the tile at rect r shows it.
        function asTile(g, r, cut) {
            r = snapRect(r);
            cut = cut || 0;   // how much of the tile's top the hover caption has uncovered
            const b = g.b, k = Math.max(r.width / g.nw, r.height / g.nh) / (g.w / g.nw);
            const x0 = r.left - (g.w * k - r.width) * g.fo[0] - b.left, y0 = r.top - (g.h * k - r.height) * g.fo[1] - b.top;
            return {
                clip: 'inset(' + (r.top - b.top + cut) + 'px ' + (b.left + b.width - r.right) + 'px ' + (b.top + b.height - r.bottom) + 'px ' + (r.left - b.left) + 'px)',
                transform: 'translate(' + (x0 - g.x) + 'px, ' + (y0 - g.y) + 'px) scale(' + k + ')'
            };
        }
        function across(g, r, out, cut) {
            const t = asTile(g, r, cut), full = { clip: 'inset(0px 0px 0px 0px)', transform: 'translate(0px, 0px) scale(1)' };
            const a = out ? full : t, z = out ? t : full;
            g.el.style.clipPath = a.clip; g.img.style.transform = a.transform;
            return Promise.all([
                run(g.el, [{ clipPath: a.clip }, { clipPath: z.clip }], ACROSS).finished,
                run(g.img, [{ transform: a.transform }, { transform: z.transform }], ACROSS).finished
            ]);
        }
        // Everything on the project's first screen, loaded before the wipe shows it (Petar, 25 Nov: "revealed fully
        // top-to-bottom"): its pictures decoded, its clips' posters in. Never waits longer than 0.7 s.
        function firstScreen(v, shift) {
            const vh = window.innerHeight, waits = [];
            v.querySelectorAll('.p_grid img, .p_grid video[data-poster]').forEach(function (el) {
                const t = el.getBoundingClientRect().top;
                if (Math.min(t, t - (shift || 0)) > vh) return;   // on screen during the reveal, or once the page has glided up
                if (el.tagName === 'IMG') {
                    el.loading = 'eager';
                    waits.push(el.decode().catch(function () {}));
                } else if (!el.poster) {
                    const src = el.getAttribute('data-poster'), im = new Image();
                    waits.push(new Promise(function (res) { im.onload = im.onerror = res; im.src = src; }).then(function () { el.poster = src; }));
                }
            });
            return Promise.race([Promise.all(waits), wait(700)]);
        }
        // Phones: the nav is one row that scrolls sideways; bring the open project's chip to the middle.
        function centreNav(v) {
            const nav = v.querySelector('.p_nav'), cur = nav && nav.querySelector('[aria-current="page"]');
            if (!cur || nav.scrollWidth <= nav.clientWidth) return;
            const a = nav.getBoundingClientRect(), c = cur.getBoundingClientRect();
            nav.scrollLeft += (c.left - a.left) - (a.width - c.width) / 2;
        }
        // Closed from the keyboard (Esc, or Enter on "Go back"), focus goes back to the project's tile, so the next Tab
        // carries on from there. Closed with the mouse, it stays put: moved by script after a click, Chrome drew the
        // focus ring and the caption on the tile as if Tab had been pressed (Petar, 25 Nov).
        let viaKeys = false;
        document.addEventListener('keydown', function () { viaKeys = true; }, true);
        document.addEventListener('pointerdown', function () { viaKeys = false; }, true);
        function backTo(tile) {
            if (!viaKeys) { if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); return; }
            tile.querySelector('.tile_link').focus({ preventScroll: true });
        }
        // How far the hover caption has pushed the tile's picture down (its clip's top inset), mid-transition included.
        function captionCut(img) {
            const m = /^inset\(([\d.]+)px/.exec(getComputedStyle(img).clipPath);
            return m ? parseFloat(m[1]) : 0;
        }
        function still(g) {
            g.el.getAnimations().concat(g.img.getAnimations()).forEach(function (a) { a.cancel(); });
            // Still clipped to its frame: the picture is cover-cropped and overflows it (Petar, 25 Nov: with no clip, the
            // whole picture showed over the bar's place for two frames before the bar opened).
            g.el.style.clipPath = 'inset(0px)'; g.img.style.transform = 'none';
        }
        const INOUT = 'cubic-bezier(.65, 0, .35, 1)';   // the glide: a whole page moving reads smoother eased both ways
        function run(el, frames, ms, ease) { return el.animate(frames, { duration: ms, easing: ease || OUT, fill: 'forwards' }); }

        function sideOpen(slug) {
            sideShow(slug);
            side.classList.add('is-open');
            whoMe.setAttribute('aria-hidden', 'true');
            proj.removeAttribute('aria-hidden');
        }
        function sideClose() {
            side.classList.remove('is-open');
            whoMe.removeAttribute('aria-hidden');
            proj.setAttribute('aria-hidden', 'true');
            const over = document.querySelector('#work > .a_grid .tile_link:hover');
            if (over) sideShow(over.closest('.tile').id); else sideHide(true);
        }
        // The footer is on both the wall and the project page; when one replaces the other it jumps (on a short, filtered
        // wall it was on screen behind the panel: 0.26 of layout shift). Re-entering, it isn't scored.
        function refoot() { const ft = projMain.querySelector(':scope > .footer'); if (ft) { ft.remove(); projMain.appendChild(ft); } }
        const frame = function () { return new Promise(function (res) { requestAnimationFrame(function () { requestAnimationFrame(res); }); }); };
        async function settle(next, slug, title, at) {
            const was = view, y = Math.max(0, at || 0);
            // To its scroll position a frame before the panel joins the page, while it still covers the screen: done
            // together, Chrome scores the panel's switch from fixed to the page as a layout shift.
            if (Math.round(window.scrollY) !== Math.round(y) && next.classList.contains('is-flying')) { window.scrollTo(0, y); await frame(); }
            html.classList.add('is-open');
            if (was && was !== next) was.remove();
            // The moving panel joins the page as a fresh insert: it doesn't move on screen, but Chrome scores an element
            // that turns from fixed to the page as a shift (0.009 an open). A new element isn't scored.
            if (next.isConnected) next.remove();
            projMain.insertBefore(next, projMain.firstChild);
            refoot();
            next.classList.remove('is-flying');
            next.removeAttribute('style');
            const inn = next.querySelector('.p_inner');
            if (inn) inn.removeAttribute('style');
            next.getAnimations({ subtree: true }).forEach(function (a) { a.cancel(); });
            window.scrollTo(0, y);
            view = next;
            document.title = title;
            if (skip) skip.setAttribute('href', slug + '/#project');
            setupPosters(next); setupVideos(next);
            const board = next.querySelector('[data-ds]');
            if (board) setupBoard(board);
            next.querySelectorAll('.p_next .tile_link, .p_nav-item').forEach(prefetchOn);
            if (keepNav != null) { next.querySelector('.p_nav').scrollLeft = keepNav; keepNav = null; } else centreNav(next);
            pressing = null;
            next.querySelector('.p_title').focus({ preventScroll: true });
        }

        // ── 14. The wall's bar becomes the project's ────────────────
        // Petar, 25 Nov (brief intent/nav-morph.md; his frames in pen.dev "Untitled"): the letters shrink from top to
        // bottom; the white block goes to All's place; the chips merge into one outlined track; it slides and stretches
        // to the project chips' width, the block onto the open project, an empty "Go back" outline at the right; then it
        // splits into the chips and their letters come back from the bottom up. Close is the same, backwards, back to
        // the filter that was on. A stand-in draws the steps between (1px lines and the block, moved by transform only):
        // over the page where the wall's bar is on screen, else inside the project's bar, so it glides with the page.
        const LBL_OUT = 160, LBL_IN = 260, SLIDE = 220, MERGE = 180, TRAVEL = 440;
        const SHOWN = 'inset(0% 0px 0px 0px)', GONE = 'inset(100% 0px 0px 0px)';
        // Each chip's label in a box of its own, so it can be clipped without its border.
        function wrapLabels(root) {
            root.querySelectorAll('.work_chip').forEach(function (c) {
                Array.from(c.childNodes).forEach(function (n) {
                    if (n.nodeType !== 3 || !n.nodeValue.trim()) return;
                    const s = document.createElement('span');
                    s.className = 'chip_t';
                    c.replaceChild(s, n); s.appendChild(n);
                });
            });
        }
        wrapLabels(projMain);
        function labelsOf(bar) { return Array.from(bar.querySelectorAll('.work_title, .chip_t, .p_close > svg:not(.spiral)')); }
        function clipLabels(els, from, to, ms) {
            return Promise.all(els.map(function (el) {
                el.style.clipPath = from;
                return run(el, [{ clipPath: from }, { clipPath: to }], ms).finished.then(function () {
                    el.style.clipPath = to === SHOWN ? '' : to;
                    el.getAnimations().forEach(function (a) { a.cancel(); });
                });
            }));
        }
        function box(r) { return { x: r.left, w: r.width }; }
        // The wall's bar: its chips' boxes, the one that is on, and All's.
        function wallInfo() {
            const bar = projMain.querySelector(':scope > .a_bar');
            if (!bar || !chips.length) return null;
            const rs = chips.map(function (c) { return c.getBoundingClientRect(); }), br = bar.getBoundingClientRect();
            let on = 0, all = 0;
            chips.forEach(function (c, i) {
                if (c.getAttribute('aria-pressed') === 'true') on = i;
                if (c.getAttribute('data-lane-chip') === 'all') all = i;
            });
            return {
                bar: bar, filters: bar.querySelector('.work_filters'), boxes: rs.map(box), on: on, all: all,
                y: rs[0].top, h: rs[0].height,
                L: Math.min.apply(null, rs.map(function (r) { return r.left; })),
                R: Math.max.apply(null, rs.map(function (r) { return r.right; })),
                oneRow: rs.every(function (r) { return Math.abs(r.top - rs[0].top) < 1; }),
                seen: br.height > 0 && br.top >= 0 && br.bottom <= window.innerHeight
            };
        }
        // A project's bar: its chips (only the nav's visible part counts where it scrolls), the open one, "Go back".
        function barInfo(v) {
            const bar = v.querySelector('.p_bar'), nav = bar.querySelector('.p_nav'), back = bar.querySelector('.p_close');
            const items = Array.from(nav.querySelectorAll('.p_nav-item'));
            const cur = nav.querySelector('[aria-current="page"]') || items[0];
            const nr = nav.getBoundingClientRect(), ir = items.map(function (i) { return i.getBoundingClientRect(); });
            const clip = nav.scrollWidth > nav.clientWidth + 1 ? box(nr) : null;
            const last = ir[ir.length - 1];
            return {
                bar: bar, nav: nav, back: back, boxes: ir.map(box), white: box(cur.getBoundingClientRect()),
                backBox: box(back.getBoundingClientRect()), clip: clip, y: ir[0].top, h: ir[0].height,
                L: clip ? Math.max(ir[0].left, nr.left) : ir[0].left, R: clip ? Math.min(last.right, nr.right) : last.right
            };
        }
        // The same, moved into another frame (the project bar's own box, which glides with the page).
        function moved(s, ox, oy) {
            const m = function (b) { return b && { x: b.x - ox, w: b.w }; };
            const k = s.backBox && { x: s.backBox.x - ox, w: s.backBox.w, hot: s.backBox.hot, on: s.backBox.on };
            return { boxes: s.boxes.map(m), white: m(s.white), backBox: k, clip: m(s.clip), y: s.y - oy, h: s.h, L: s.L - ox, R: s.R - ox };
        }
        function hideBar(v) {
            const bar = v.querySelector('.p_bar');
            bar.querySelector('.p_nav').style.visibility = 'hidden';
            bar.querySelector('.p_close').style.visibility = 'hidden';
            labelsOf(bar).forEach(function (el) { el.style.clipPath = GONE; });
        }
        function showBar(bar) { bar.querySelector('.p_nav').style.visibility = ''; bar.querySelector('.p_close').style.visibility = ''; }
        function resetWall(w) {
            w.filters.style.visibility = '';
            labelsOf(w.bar).forEach(function (el) { el.getAnimations().forEach(function (a) { a.cancel(); }); el.style.clipPath = ''; });
        }

        // The stand-in. st: { y, h, boxes: [{x, w}], merged, white: {x, w}, back: {x, w} | null, clip: {x, w} | null }.
        // Boxes are outlines side by side; merged, the gaps between them are closed and the walls inside them gone, so
        // one box and several merged boxes draw the same track.
        function Morph(host, fixed, st) {
            this.el = document.createElement('div');
            this.el.className = 'p_morph' + (fixed ? ' is-fixed' : '');
            this.el.setAttribute('aria-hidden', 'true');
            host.appendChild(this.el);
            this.st = st;
            this.draw();
        }
        Morph.prototype.line = function (par, ox, oy, x, y, w, h, cls) {
            const d = document.createElement('i');
            if (cls) d.className = cls;
            d.style.cssText = 'left:' + (x - ox) + 'px;top:' + (y - oy) + 'px;width:' + w + 'px;height:' + h + 'px';
            par.appendChild(d);
            return d;
        };
        Morph.prototype.draw = function () {
            const s = this.st, self = this, b = s.boxes, n = b.length, y = s.y, h = s.h;
            this.el.textContent = '';
            let par = this.el, ox = 0, oy = 0;
            if (s.clip) {   // the nav's visible part, with its soft right edge
                par = document.createElement('div');
                par.className = 'p_morph-nav';
                par.style.cssText = 'left:' + s.clip.x + 'px;top:' + y + 'px;width:' + s.clip.w + 'px;height:' + h + 'px';
                this.el.appendChild(par);
                ox = s.clip.x; oy = y;
            }
            const r = { gaps: [], inner: [], top: [], bot: [], left: null, right: null, white: null, back: null };
            b.forEach(function (q, i) {
                r.top.push(self.line(par, ox, oy, q.x, y, q.w, 1));
                r.bot.push(self.line(par, ox, oy, q.x, y + h - 1, q.w, 1));
                const lv = self.line(par, ox, oy, q.x, y, 1, h), rv = self.line(par, ox, oy, q.x + q.w - 1, y, 1, h);
                if (i === 0) r.left = lv; else r.inner.push(lv);
                if (i === n - 1) r.right = rv; else r.inner.push(rv);
                if (i < n - 1) {
                    const gx = q.x + q.w, gw = b[i + 1].x - gx;
                    if (gw > 0) r.gaps.push(self.line(par, ox, oy, gx, y, gw, 1), self.line(par, ox, oy, gx, y + h - 1, gw, 1));
                }
            });
            r.gaps.forEach(function (g) { g.style.transform = s.merged ? 'none' : 'scaleX(0)'; });
            r.inner.forEach(function (v) { v.style.transform = s.merged ? 'scaleY(0)' : 'none'; });
            if (s.white) r.white = this.line(par, ox, oy, s.white.x, y, s.white.w, h, 'is-on');
            if (s.back) r.back = this.line(this.el, 0, 0, s.back.x, y, s.back.w, h, s.back.on ? 'is-on' : 'is-back' + (s.back.hot ? ' is-hot' : ''));
            this.r = r;
        };
        // Close the gaps and take the inner walls away: one track, from the first box to the last.
        Morph.prototype.merge = function (ms) {
            const s = this.st, self = this;
            return Promise.all(this.r.gaps.map(function (g) { return run(g, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], ms).finished; })
                .concat(this.r.inner.map(function (v) { return run(v, [{ transform: 'scaleY(1)' }, { transform: 'scaleY(0)' }], ms).finished; })))
                .then(function () {
                    const f = s.boxes[0], l = s.boxes[s.boxes.length - 1];
                    let L = f.x, R = l.x + l.w;
                    if (s.clip) { L = Math.max(L, s.clip.x); R = Math.min(R, s.clip.x + s.clip.w); }
                    self.st = { y: s.y, h: s.h, boxes: [{ x: L, w: R - L }], merged: true, white: s.white, back: s.back, clip: null };
                    self.draw();
                });
        };
        // The reverse: the track opens into these boxes.
        Morph.prototype.split = function (boxes, clip, ms) {
            const s = this.st, self = this;
            this.st = { y: s.y, h: s.h, boxes: boxes, merged: true, white: s.white, back: s.back, clip: clip };
            this.draw();
            return Promise.all(this.r.gaps.map(function (g) { return run(g, [{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], ms).finished; })
                .concat(this.r.inner.map(function (v) { return run(v, [{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], ms).finished; })))
                .then(function () { self.st.merged = false; self.draw(); });
        };
        // The white block to another box.
        Morph.prototype.slide = function (to, ms) {
            const w = this.r.white, s = this.st, self = this;
            w.style.transformOrigin = '0 0';
            return run(w, [{ transform: 'none' }, { transform: 'translateX(' + (to.x - s.white.x) + 'px) scaleX(' + (to.w / s.white.w) + ')' }], ms, INOUT).finished
                .then(function () { self.st.white = to; self.draw(); });
        };
        // The track to a new place and width (to: { y, L, R, white, back }); "Go back" opens from its right edge, or
        // closes into it.
        Morph.prototype.travel = function (to, ms) {
            const s = this.st, r = this.r, b = s.boxes[0], self = this, dy = to.y - s.y;
            const mv = function (el, dx, k) {
                el.style.transformOrigin = '0 0';
                return run(el, [{ transform: 'none' }, { transform: 'translate(' + dx + 'px, ' + dy + 'px)' + (k ? ' scaleX(' + k + ')' : '') }], ms, INOUT).finished;
            };
            const k = (to.R - to.L) / b.w;
            const a = [mv(r.top[0], to.L - b.x, k), mv(r.bot[0], to.L - b.x, k), mv(r.left, to.L - b.x), mv(r.right, to.R - b.x - b.w)];
            if (r.white && to.white) a.push(mv(r.white, to.white.x - s.white.x, to.white.w / s.white.w));
            if (to.back && !s.back) {
                const e = this.line(this.el, 0, 0, to.back.x, to.y, to.back.w, s.h, 'is-back');
                a.push(e.animate([{ clipPath: 'inset(0px 0px 0px 100%)' }, { clipPath: 'inset(0px 0px 0px 0%)' }], { duration: ms * 0.6, delay: ms * 0.4, easing: OUT, fill: 'both' }).finished);
            } else if (s.back && !to.back) {
                a.push(run(r.back, [{ clipPath: 'inset(0px 0px 0px 0%)' }, { clipPath: 'inset(0px 0px 0px 100%)' }], ms * 0.6).finished);
            }
            return Promise.all(a).then(function () {
                self.st = { y: to.y, h: s.h, boxes: [{ x: to.L, w: to.R - to.L }], merged: true, white: to.white, back: to.back, clip: null };
                self.draw();
            });
        };

        // Open. ready: the project, once it is in the page (its bar measured); gliding: its page starts its glide (or
        // has nothing to glide); landed: its page is in place.
        function deferred() { let res; const p = new Promise(function (r) { res = r; }); p.resolve = res; return p; }
        async function morphOpen(w, ready, gliding, landed) {
            const wl = labelsOf(w.bar), fixed = w.seen && w.oneRow;
            const out = clipLabels(wl, SHOWN, GONE, LBL_OUT);
            let m = null;
            if (fixed) {
                await out;
                m = new Morph(document.body, true, { y: w.y, h: w.h, boxes: w.boxes, merged: false, white: w.boxes[w.on], back: null, clip: null });
                w.filters.style.visibility = 'hidden';
                if (w.on !== w.all) await m.slide(w.boxes[w.all], SLIDE);
                await m.merge(MERGE);
            }
            const t = await ready;   // { bar, p (its bar, measured where it will end), q (the same, in the bar's own frame) }
            if (!fixed) {
                // The wall's bar is off screen: the project's comes as the collapsed track, at the filters' place.
                const a = w.boxes[w.all];
                m = new Morph(t.bar, false, { y: t.q.y, h: t.q.h, boxes: [{ x: w.L - t.ox, w: w.R - w.L }], merged: true, white: { x: a.x - t.ox, w: a.w }, back: null, clip: null });
                await gliding;   // it stretches while the page glides up, and splits once it is there
            }
            const p = fixed ? t.p : t.q;
            await m.travel({ y: p.y, L: p.L, R: p.R, white: p.white, back: p.backBox }, TRAVEL);
            await m.split(p.boxes, p.clip, MERGE);
            await landed;
            showBar(t.bar);
            m.el.remove();
            await clipLabels(labelsOf(t.bar), GONE, SHOWN, LBL_IN);
            resetWall(w);
        }
        // Close. glided: the page has glided to the tile's row (by dy). Returns pre (the page may start its glide), gate
        // (the band may close over the bar) and finish. Over the page from the start where the project's bar is on
        // screen; else in the bar, riding the glide, and over the page once it lies on the wall's bar; else (a lower
        // row) the band closes over it and the wall's letters grow back.
        function morphClose(v, w, glided, dy) {
            const pb = v.querySelector('.p_bar'), o = pb.getBoundingClientRect(), vh = window.innerHeight;
            const p = barInfo(v), seen = w.seen && w.oneRow;
            const fixed = seen && o.top >= 0 && o.bottom <= vh;
            const toWall = fixed || (seen && Math.abs(p.y + dy - w.y) < 1);
            const wl = labelsOf(w.bar);
            // "Go back" under the pointer keeps its traced outline in the stand-in.
            p.backBox.on = p.back.classList.contains('is-pressing');   // clicked: filled with the spiral
            p.backBox.hot = !p.backBox.on && window.matchMedia('(hover: hover) and (pointer: fine)').matches && p.back.matches(':hover');
            if (toWall) w.filters.style.visibility = 'hidden';   // else the band uncovers its chips, empty
            wl.forEach(function (el) { el.style.clipPath = GONE; });
            const gate = deferred(), pre = deferred();
            if (!fixed) pre.resolve();   // the letters go as the page glides (over the page, they go first)
            // Not onto the wall's bar: the glide uncovers its chips, and their letters grow back then.
            const regrow = toWall ? null : glided.then(function () { return clipLabels(wl, GONE, SHOWN, LBL_IN); });
            const done = (async function () {
                await clipLabels(labelsOf(pb), SHOWN, GONE, LBL_OUT);
                const a = w.boxes[w.all];
                let m;
                if (fixed) {
                    gate.resolve();
                    m = new Morph(document.body, true, { y: p.y, h: p.h, boxes: p.boxes, merged: false, white: p.white, back: p.backBox, clip: p.clip });
                    pb.querySelector('.p_nav').style.visibility = pb.querySelector('.p_close').style.visibility = 'hidden';
                    pre.resolve();
                    await m.merge(MERGE);
                    await m.travel({ y: w.y, L: w.L, R: w.R, white: a, back: null }, TRAVEL);
                } else {
                    const q = moved(p, o.left, o.top);
                    m = new Morph(pb, false, { y: q.y, h: q.h, boxes: q.boxes, merged: false, white: q.white, back: q.backBox, clip: q.clip });
                    pb.querySelector('.p_nav').style.visibility = pb.querySelector('.p_close').style.visibility = 'hidden';
                    if (!toWall) gate.resolve();   // the band closes over it, wherever it has got to
                    await m.merge(MERGE);
                    await m.travel({ y: q.y, L: w.L - o.left, R: w.R - o.left, white: { x: a.x - o.left, w: a.w }, back: null }, TRAVEL);
                    if (!toWall) return;
                    // The page has brought it to the wall's bar: the same track, now over the page, takes over.
                    await glided;
                    const at = pb.getBoundingClientRect(), s = m.st;
                    const f = new Morph(document.body, true, { y: s.y + at.top, h: s.h, boxes: [{ x: s.boxes[0].x + at.left, w: s.boxes[0].w }], merged: true, white: { x: s.white.x + at.left, w: s.white.w }, back: null, clip: null });
                    m.el.remove(); m = f;
                    gate.resolve();
                }
                await m.split(w.boxes, null, MERGE);
                if (w.on !== w.all) await m.slide(w.boxes[w.on], SLIDE);
                w.filters.style.visibility = '';
                m.el.remove();
                await clipLabels(wl, GONE, SHOWN, LBL_IN);
            })();
            return { pre: pre, gate: gate, done: done, finish: function () {
                return done.then(function () { return regrow; });
            } };
        }

        // A click on a chip in the project's bar fills it with the spiral, as a filter is selected (Petar, 25 Nov);
        // resolves once it is full. pressing: that fill, for the project switch it starts.
        let pressing = null, keepNav = null;
        function press(a) {
            if (a.classList.contains('is-pressing')) return null;
            a.classList.add('is-pressing');
            return reduceMotion ? Promise.resolve() : wait(740).then(frame);
        }

        // Open: across, then down.
        async function open(slug, from, push) {
            if (busy) return;
            busy = true;
            // Petar, 25 Nov: the caption leaves while the picture widens; then the picture stays where it is while the
            // project's bar opens upward above it and its page wipes in below it; then, if the tile wasn't in the first
            // row, the finished page glides up as one piece until its bar is at the top. Nothing resizes, nothing jumps.
            const fromImg = from && from.querySelector('.tile_media img');
            const cut = fromImg ? captionCut(fromImg) : 0;
            const wasOpen = html.classList.contains('is-open');
            const media = fromImg && fromImg.closest('.tile_media');
            const r = media && media.getBoundingClientRect();
            const animate = !reduceMotion && wide.matches && r && r.width && r.bottom > 0 && r.top < window.innerHeight;
            // The address changes at the click, so a Back pressed mid-move is queued against the right entry
            // (adversarial test, 25 Nov: pushed at the end, a mid-move Back left the site or left page and address apart).
            // d: how many project steps since the wall; w: the wall is the entry under them (not so after a direct visit).
            if (push && !PREVIEW) {
                if (!wasOpen) history.replaceState({ p: null, y: window.scrollY }, '');
                const st = history.state || {};
                history.pushState({ p: slug, d: (st.d || 0) + 1, w: wasOpen ? !!st.w : true }, '', home + slug + '/');
            }
            opening = true;
            sideOpen(slug);
            // The wall's bar turns into the project's (§14), from the wall only.
            const ready = deferred(), gliding = deferred(), landed = deferred();
            const w = animate && !wasOpen ? wallInfo() : null;
            const mo = w ? morphOpen(w, ready, gliding, landed) : null;
            // 1. Across, from the click (it needs nothing from the project, which loads meanwhile), with the caption
            //    going at the same time: the copy's top edge starts where the caption has pushed the picture to.
            let f = null, at = 0, g = null, going = null, col, H, top;
            if (animate) {
                col = column(); H = coverH(col.width); top = snap(r.top);
                g = fly(fromImg, { left: col.left, top: top, width: col.width, height: H }, covers[slug]);
                f = g.el;
                // The copy starts moving, and the tile's picture under it goes, only once the copy is drawn.
                g.el.style.visibility = 'hidden';
                going = g.ready.then(function () {
                    g.el.style.visibility = '';
                    requestAnimationFrame(function () { requestAnimationFrame(function () { if (g.el.isConnected) fromImg.style.visibility = 'hidden'; }); });
                    return across(g, r, false, cut);
                });
            }
            let doc;
            try { doc = await load(slug); } catch (e) { location.href = home + slug + '/' + (PREVIEW ? 'index.html' : ''); return; }
            const next = document.importNode(doc.querySelector('.p_view'), true);
            wrapLabels(next);
            watchSpirals(next);   // drawn once it is laid out
            if (animate) {
                const vh = window.innerHeight;
                // The project goes in at once, hidden, so its layout is done before anything moves; its inner page is
                // shifted so its cover lies exactly on the tile's row.
                asPanel(next, col);
                next.style.clipPath = 'inset(0px 0px 100% 0px)';
                projMain.insertBefore(next, projMain.firstChild);
                const inner = next.querySelector('.p_inner');
                const cover = next.querySelector('.p_grid > .shot');
                let shift = top - cover.getBoundingClientRect().top;
                if (Math.abs(shift) < 1) shift = 0;   // under a pixel: no move at all
                inner.style.transform = 'translateY(' + shift + 'px)';
                if (mo) {
                    hideBar(next); centreNav(next);
                    const pb = next.querySelector('.p_bar'), o = pb.getBoundingClientRect(), p = barInfo(next);
                    ready.resolve({ bar: pb, p: moved(p, 0, shift), q: moved(p, o.left, o.top), ox: o.left });
                }
                const loaded = firstScreen(next, shift);
                const ci0 = cover.querySelector('img');
                const coverDone = ci0 ? ci0.decode().catch(function () {}) : null;
                await going;
                still(g);
                await loaded;
                // If the copy flew with the tile's smaller file, it changes to the cover's own before the hand-off: a
                // fresh, decoded picture swapped in whole (a src change on the one on screen can draw empty a frame).
                if (coverDone) {
                    await Promise.race([coverDone, wait(300)]);
                    if (ci0.currentSrc && ci0.complete && g.img.currentSrc !== ci0.currentSrc) {
                        const i2 = g.img.cloneNode(false);
                        i2.removeAttribute('srcset'); i2.removeAttribute('sizes'); i2.src = ci0.currentSrc;
                        try { await Promise.race([i2.decode(), wait(300).then(function () { throw 0; })]); g.el.replaceChild(i2, g.img); g.img = i2; } catch (e) {}
                    }
                }
                // The page's own cover takes over from the copy, on the same spot, and the copy goes.
                const band = 'inset(' + top + 'px 0px ' + Math.max(0, vh - top - H) + 'px -1px)';
                next.style.clipPath = band;
                await frame();
                f.remove(); f = null;
                // 2. Around the picture: the bar opens upward above it, the page wipes in below it.
                const edge = Math.max(0, shift);
                await run(next, [{ clipPath: band }, { clipPath: 'inset(' + edge + 'px 0px 0px -1px)' }], DOWN).finished;
                gliding.resolve();
                // 3. The glide: the whole page until its bar is at the top (up from a lower row; down from a tile that
                //    was partly above the screen). The clip's top edge stays on the page's own top edge.
                if (shift) {
                    await Promise.all([
                        run(inner, [{ transform: 'translateY(' + shift + 'px)' }, { transform: 'translateY(0px)' }], GLIDE, INOUT).finished,
                        run(next, [{ clipPath: 'inset(' + edge + 'px 0px 0px -1px)' }, { clipPath: 'inset(0px 0px 0px -1px)' }], GLIDE, INOUT).finished
                    ]);
                }
                landed.resolve();
                if (mo) await mo;
                fromImg.style.visibility = '';
            } else if (wasOpen && !reduceMotion && wide.matches) {
                // From one project to another by the top nav (or Back): no picture to grow, so just the wipe, top down.
                // Picked in the bar with the bar in its place, the bar stays while its chip fills and the page wipes in
                // under it; the new bar, the same but for the open chip, takes over at the end.
                asPanel(next, column());
                const pr = pressing, ob = view && view.querySelector('.p_bar');
                pressing = null;
                const under = pr && ob && window.scrollY < 1;
                const t0 = under ? Math.round(ob.getBoundingClientRect().bottom) : 0;
                next.style.clipPath = 'inset(' + t0 + 'px 0px 100% 0px)';
                projMain.insertBefore(next, projMain.firstChild);
                if (under) { keepNav = ob.querySelector('.p_nav').scrollLeft; next.querySelector('.p_nav').scrollLeft = keepNav; }
                await firstScreen(next);
                if (pr && !under) await pr;   // scrolled down: it fills before the wipe covers it
                await run(next, [{ clipPath: 'inset(' + t0 + 'px 0px 100% -1px)' }, { clipPath: 'inset(' + t0 + 'px 0px 0% -1px)' }], DOWN).finished;
                if (under) await pr;
            }
            await settle(next, slug, doc.title, at);
            if (f) f.remove();
            opening = false;
            busy = false; drain();
        }

        // Close: up onto the cover, then back across into the picture.
        async function close(y) {
            if (busy || !view) return;
            busy = true;
            const v = view, slug = v.getAttribute('data-case');
            const tile = tileOf(slug);
            const sy = window.scrollY;
            const col = column();
            const animate = !reduceMotion && wide.matches && tile && !tile.hidden;
            if (animate) asPanel(v, col);
            const inner = v.querySelector('.p_inner');
            if (animate) inner.style.transform = 'translateY(' + (-sy) + 'px)';
            // The panel's bar keeps its height while the wall's is measured again (a direct visit at 861-918 px had it
            // grow 37 px mid-close).
            const pb = v.querySelector('.p_bar');
            if (animate && pb) pb.style.minHeight = pb.getBoundingClientRect().height + 'px';
            html.classList.remove('is-open');
            refoot();
            sideClose();
            if (skip) skip.setAttribute('href', '#work');
            document.title = HOME_TITLE;
            const vh = window.innerHeight;
            const media = tile && tile.querySelector('.tile_media');
            // Back where the wall was; from a direct visit, with the picture a little below the top.
            if (y == null && media) y = media.getBoundingClientRect().top + window.scrollY - 120;
            window.scrollTo(0, Math.max(0, y || 0));
            if (media) {
                const t = media.getBoundingClientRect();
                if (t.bottom < 80 || t.top > vh - 80) window.scrollTo(0, Math.max(0, t.top + window.scrollY - 120));
            }
            if (!animate) {
                v.remove(); view = null;
                if (tile) backTo(tile);
                busy = false; drain();
                return;
            }
            // The reverse (Petar, 25 Nov): the page glides as one piece until its cover lies on the tile's row; the bar
            // closes down onto the picture while the page wipes away up to it; then the picture narrows into the tile.
            const r = media.getBoundingClientRect();
            const img = media.querySelector('img');
            const top = snap(r.top), H = coverH(col.width);
            v.style.clipPath = 'inset(0px 0px 0px -1px)';
            let shift = top - (v.querySelector('.p_grid > .shot').getBoundingClientRect().top + sy);
            if (Math.abs(shift) < 1) shift = 0;
            const edge = Math.max(0, shift), from = -sy;
            const w = wallInfo(), glided = deferred();
            const mc = w ? morphClose(v, w, glided, shift - from) : null;
            if (mc) await mc.pre;
            if (Math.abs(shift - from) > 0.5) {
                // The clip's top edge is the page's own top edge, max(0, translate): it holds at 0 until the page's top
                // comes on screen (adversarial test: it used to cut down through the gallery from a deep scroll).
                const dist = Math.abs(shift - from), ms = Math.min(900, Math.max(GLIDE, GLIDE + (dist - 400) * 0.2));
                const clipFrames = [{ offset: 0, clipPath: 'inset(0px 0px 0px -1px)' }];
                if (shift > 0 && from < 0) clipFrames.push({ offset: -from / (shift - from), clipPath: 'inset(0px 0px 0px -1px)' });
                clipFrames.push({ offset: 1, clipPath: 'inset(' + edge + 'px 0px 0px -1px)' });
                await Promise.all([
                    run(inner, [{ transform: 'translateY(' + from + 'px)' }, { transform: 'translateY(' + shift + 'px)' }], ms, INOUT).finished,
                    run(v, clipFrames, ms, INOUT).finished
                ]);
            }
            glided.resolve();
            if (mc) await mc.gate;
            const band = 'inset(' + top + 'px 0px ' + Math.max(0, vh - top - H) + 'px -1px)';
            await run(v, [{ clipPath: 'inset(' + edge + 'px 0px 0px -1px)' }, { clipPath: band }], DOWN).finished;
            // Each picture goes only once the one taking its place is decoded and drawn (Petar, 25 Nov: "a black
            // rectangle when the cover image zooms back"; both the copy and the tile decode off the main thread).
            const g = fly(img, { left: col.left, top: top, width: col.width, height: H }, v.querySelector('.p_grid > .shot img'));
            const tileReady = img.decode().catch(function () {});
            await g.ready;
            await frame();
            img.style.visibility = 'hidden';
            v.remove(); view = null;
            await across(g, r, true);
            await tileReady;
            img.style.visibility = '';
            await frame();
            g.el.remove();
            backTo(tile);
            if (mc) await mc.finish();
            busy = false; drain();
        }

        // ── 16. Experience opens in place ───────────────────────────
        // Petar, 25 Nov (brief intent/experience-in-place.md): Experience is part of this page (no about/), at
        // #experience. The left column and the theme button stay; the right column's content (the wall, or an open
        // project) is covered by it, uncovered from the bottom up. "All work" fills with the spiral, then Experience
        // wipes away from the top down, uncovering what was under it where it was. Phones swap at once. A link or a
        // reload with #experience opens it straight away.
        const xLink = side.querySelector('.a_links a[href="#experience"]');
        const xView = projMain.querySelector(':scope > .x_view');
        const X_TITLE = 'Experience · Petar Živković';
        let xOpen = false, xFrom = null;
        function xPlace() { if (xView.parentNode !== projMain || xView !== projMain.firstElementChild) projMain.insertBefore(xView, projMain.firstChild); }
        async function openX(push, now) {
            if (busy || xOpen) return;
            busy = true;
            const animate = !now && !reduceMotion && wide.matches;
            const st = history.state || {};
            if (push && !PREVIEW) {
                history.replaceState(Object.assign({}, st, { y: window.scrollY }), '');
                history.pushState({ x: true, xd: 1, p: st.p || null, d: st.d, w: st.w }, '', location.pathname + location.search + '#experience');
            }
            xFrom = { y: window.scrollY, title: document.title };
            xLink.setAttribute('aria-current', 'page');
            if (html.classList.contains('is-open')) sideClose();   // the column shows you, not the project, meanwhile
            if (animate) {
                const col = column();
                xView.classList.add('is-on', 'is-flying');
                xView.style.left = col.m.left + 'px'; xView.style.width = col.m.width + 'px';
                xView.style.clipPath = 'inset(100% 0px 0px 0px)';
                xPlace();
                await frame();
                await run(xView, [{ clipPath: 'inset(100% 0px 0px 0px)' }, { clipPath: 'inset(0% 0px 0px 0px)' }], DOWN).finished;
                window.scrollTo(0, 0);   // to the top while it still covers the column, a frame before it joins the page
                await frame();
                xView.remove();   // joins the page as a fresh insert (not scored as a shift, as the project)
            }
            html.classList.add('is-exp');
            xView.classList.add('is-on');
            xView.classList.remove('is-flying');
            xView.removeAttribute('style');
            xView.getAnimations().forEach(function (a) { a.cancel(); });
            xPlace();
            refoot();
            // Wide: the column starts at the top. Phones: the identity stays above it, so to its start.
            window.scrollTo(0, wide.matches ? 0 : Math.max(0, xView.getBoundingClientRect().top + window.scrollY));
            xOpen = true;
            document.title = X_TITLE;
            xView.querySelector('.about_title').focus({ preventScroll: true });
            busy = false; drain();
        }
        async function closeX() {
            if (busy || !xOpen) return;
            busy = true;
            const sy = window.scrollY, animate = !reduceMotion && wide.matches;
            if (animate) {
                const col = column();
                xView.classList.add('is-flying');
                xView.style.left = col.m.left + 'px'; xView.style.width = col.m.width + 'px';
                xView.style.clipPath = 'inset(0% 0px 0px 0px)';
                xView.querySelector('.x_inner').style.transform = 'translateY(' + (-sy) + 'px)';
            }
            html.classList.remove('is-exp');
            refoot();
            xLink.removeAttribute('aria-current');
            if (html.classList.contains('is-open') && view) sideOpen(view.getAttribute('data-case'));
            document.title = xFrom ? xFrom.title : (view ? document.title : HOME_TITLE);
            window.scrollTo(0, xFrom ? xFrom.y : 0);
            if (animate) await run(xView, [{ clipPath: 'inset(0% 0px 0px 0px)' }, { clipPath: 'inset(100% 0px 0px 0px)' }], DOWN).finished;
            xView.classList.remove('is-on', 'is-flying');
            xView.removeAttribute('style');
            xView.querySelector('.x_inner').removeAttribute('style');
            xView.getAnimations().forEach(function (a) { a.cancel(); });
            xView.querySelectorAll('.is-pressing').forEach(function (c) { c.classList.remove('is-pressing'); });
            xOpen = false;
            if (viaKeys) xLink.focus({ preventScroll: true });
            busy = false; drain();
        }
        function requestXClose() {
            if (busy) { pending = 'xclose'; return; }
            const st = history.state || {};
            if (PREVIEW) { closeX(); return; }
            if (st.x && st.xd) { history.back(); return; }   // to the entry under it; popstate closes it there
            // Arrived with #experience (a link or a reload): close, and the address loses the hash.
            closeX().then(function () { history.replaceState(Object.assign({}, st, { x: false }), '', location.pathname + location.search); });
        }

        function requestClose() {
            if (busy) { pending = 'close'; return; }   // pressed mid-move: closes when the move ends
            if (leaving) return;   // a double click on "Go back" went back twice and left the site (adversarial test)
            const st = history.state || {};
            if (PREVIEW) { close(null); return; }
            if (st.w && st.d) { leaving = true; history.go(-st.d); return; }
            close(null).then(function () { history.pushState({ p: null, y: window.scrollY }, '', home); });
        }

        // Fetch a project's page as the pointer or focus reaches its picture, so the click doesn't wait.
        function prefetchOn(link) {
            const tile = link.closest('.tile');
            const slug = link.getAttribute('data-slug') || tile.getAttribute('data-slug') || tile.id;
            const go = function () { load(slug).catch(function () {}); };
            link.addEventListener('pointerenter', go);
            link.addEventListener('focus', go);
        }
        wallTiles.forEach(function (t) { const l = t.querySelector('.tile_link'); if (l) prefetchOn(l); });
        if (view) view.querySelectorAll('.p_next .tile_link, .p_nav-item').forEach(prefetchOn);

        document.addEventListener('click', function (e) {
            if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            const a = e.target.closest && e.target.closest('a');
            if (!a) return;
            // Experience opens in place on every screen (it is part of this page).
            if (a === xLink) {
                e.preventDefault();
                if (xOpen) return;
                if (busy) { pending = 'xopen'; return; }
                openX(true);
                return;
            }
            if (a.hasAttribute('data-x-close')) {
                e.preventDefault();
                if (busy) { requestXClose(); return; }
                const pr = press(a);
                if (pr) pr.then(requestXClose);
                return;
            }
            if (!wide.matches) return;   // phones: the project links load their pages (no motion there, and no reflowed page on Back)
            if (a.hasAttribute('data-close')) {
                e.preventDefault();
                if (busy) { requestClose(); return; }
                const pr = press(a);
                if (pr) pr.then(requestClose);   // filled first, then the close (a second click does nothing)
                return;
            }
            if (a.classList.contains('p_nav-item')) {
                e.preventDefault();
                if (a.getAttribute('aria-current') === 'page' || a.classList.contains('is-pressing')) return;
                if (busy) { pending = { go: a.getAttribute('data-slug') }; return; }   // the last choice wins, after the move
                const was = a.closest('.p_nav').querySelector('[aria-current="page"]');
                pressing = press(a);
                if (was) was.removeAttribute('aria-current');   // the open one lets go at once, as a filter does
                open(a.getAttribute('data-slug'), null, true);
                return;
            }
            if (!a.classList.contains('tile_link') || !a.closest('#work > .a_grid, .p_next')) return;
            const tile = a.closest('.tile');
            const slug = tile.getAttribute('data-slug') || tile.id;
            if (slugs.indexOf(slug) === -1) return;
            e.preventDefault();
            if (busy) { pending = { go: slug }; return; }
            open(slug, tile, true);
        });
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && xOpen && !document.querySelector('.pswp--open, dialog[open]')) { requestXClose(); return; }
            if (e.key !== 'Escape' || !(html.classList.contains('is-open') || opening)) return;   // mid-open: queued
            if (document.querySelector('.pswp--open, dialog[open]')) return;
            requestClose();
        });
        // Back or Forward during a move waits for it, then runs (it was dropped, and the page and address disagreed).
        function drain() {
            if (!pending) return;
            const st = pending; pending = null;
            if (st === 'close') requestClose();
            else if (st === 'xclose') requestXClose();
            else if (st === 'xopen') { if (!xOpen) openX(true); }
            else if (st.go) { if (!view || view.getAttribute('data-case') !== st.go) open(st.go, html.classList.contains('is-open') ? null : tileOf(st.go), true); }
            else follow(st);
        }
        window.addEventListener('popstate', function (e) {
            const st = e.state || {};
            leaving = false;
            if (busy) { pending = st; return; }
            follow(st);
        });
        function follow(st) {
            // Experience first: to its entry, it opens; away from it, it closes, then the rest follows.
            if (st.x || location.hash === '#experience') { if (!xOpen) openX(false); return; }
            if (xOpen) { closeX().then(function () { follow(st); }); return; }
            if (st.p) {
                if (!view || view.getAttribute('data-case') !== st.p) open(st.p, view ? null : tileOf(st.p), false);
            } else if (html.classList.contains('is-open')) {
                close(st.y);
            }
        }

        // The project's bar is as tall as the wall's, so a first-row tile opens without moving even where the wall's
        // filters wrap to two lines (861-918 px; adversarial test). Measured while the wall shows; kept while it hides.
        const wallBar = projMain.querySelector(':scope > .a_bar');
        if (wallBar && 'ResizeObserver' in window) {
            new ResizeObserver(function () {
                const hgt = wallBar.getBoundingClientRect().height;
                if (hgt > 0) html.style.setProperty('--wall-bar', hgt + 'px');
            }).observe(wallBar);
        }

        // Where this page starts.
        if (view && html.classList.contains('is-open')) {
            centreNav(view);
            history.replaceState({ p: view.getAttribute('data-case'), d: 0 }, '');
        } else if (!history.state) {
            history.replaceState({ p: null, y: 0 }, '');
        }
        if (xView && location.hash === '#experience') openX(false, true);
    } else {
        // No in-place opening here (a file:// copy): Experience shows under the wall, as without the script.
        document.documentElement.classList.add('x-inline');
    }

})();
