/**
 * POI DOSSIER // Tactical Map & Camera Interaction Controller
 * Powered by Procedural Vector Topography of the Klang Valley
 */

document.addEventListener('DOMContentLoaded', () => {
    // 1. Initialize Clean Topographic Map SVG layers (Kuala Lumpur & Klang Valley)
    const gridLayer = document.getElementById('grid-layer');
    const contourLayer = document.getElementById('contour-layer');
    if (typeof initTopographicMap === 'function') {
        initTopographicMap(gridLayer, contourLayer);
    }

    // 2. DOM Elements
    const viewport = document.getElementById('viewport');
    const topoWorld = document.getElementById('topo-world');
    const opticalReticle = document.getElementById('optical-reticle');
    const telCoords = document.getElementById('tel-coords');
    const telZoom = document.getElementById('tel-zoom');
    const reticleReadout = document.getElementById('reticle-readout');
    const dossierContent = document.getElementById('dossier-content');
    const dossierSectorCode = document.getElementById('dossier-sector-code');
    const dossierLockBadge = document.getElementById('dossier-lock-badge');
    const navButtons = Array.from(document.querySelectorAll('.sector-buttons [data-node]'));
    const mapPins = Array.from(document.querySelectorAll('.map-pin'));

    // 3. Camera State (Starts at Waypoint 0: Sepang / KLIA)
    const camera = { x: 1350, y: 1720, zoom: 1.45 };
    let activeIndex = 0;

    function getFocalScreenPoint() {
        return {
            x: window.innerWidth > 900 ? window.innerWidth * 0.28 : window.innerWidth * 0.5,
            y: window.innerWidth > 900 ? window.innerHeight * 0.50 : window.innerHeight * 0.26
        };
    }

    function clampCamera() {
        camera.x = Math.max(300, Math.min(2900, camera.x));
        camera.y = Math.max(250, Math.min(1950, camera.y));
        camera.zoom = Math.max(0.45, Math.min(2.6, camera.zoom));
    }

    // Convert canvas X/Y into real geodetic latitude/longitude readout
    function formatGeodetic(cx, cy) {
        // Map bounds: Y=320 is ~03°15'N, Y=1720 is ~02°44'N
        const lat = 3.25 - ((cy - 320) / (1720 - 320)) * (3.25 - 2.73);
        // Map bounds: X=380 is ~101°22'E, X=2880 is ~102°02'E
        const lng = 101.36 + ((cx - 380) / (2880 - 380)) * (102.03 - 101.36);

        const latDeg = Math.floor(Math.abs(lat));
        const latMin = Math.floor((Math.abs(lat) - latDeg) * 60);
        const lngDeg = Math.floor(Math.abs(lng));
        const lngMin = Math.floor((Math.abs(lng) - lngDeg) * 60);

        return `${String(latDeg).padStart(2, '0')}°${String(latMin).padStart(2, '0')}'N ${String(lngDeg).padStart(3, '0')}°${String(lngMin).padStart(2, '0')}'E`;
    }

    function applyCameraTransform() {
        clampCamera();
        const focal = getFocalScreenPoint();
        const tx = focal.x - camera.x * camera.zoom;
        const ty = focal.y - camera.y * camera.zoom;

        topoWorld.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${camera.zoom.toFixed(4)})`;
        telCoords.textContent = formatGeodetic(camera.x, camera.y);
        telZoom.textContent = `${camera.zoom.toFixed(2)}x`;
    }

    function renderDossier(index, animate = true) {
        const target = WAYPOINTS[index];
        dossierSectorCode.textContent = target.code;
        dossierContent.innerHTML = target.html;
        if (animate && typeof anime !== 'undefined') {
            anime.remove(dossierContent);
            anime({
                targets: dossierContent,
                opacity: [0, 1],
                translateY: [8, 0],
                duration: 320,
                easing: 'easeOutQuad'
            });
        }
    }

    function setActivePinHighlight(index) {
        navButtons.forEach((btn, i) => btn.classList.toggle('active', i === index));
        mapPins.forEach((pin, i) => pin.classList.toggle('is-locked', i === index));
    }

    function flyToWaypoint(index, customZoom = null) {
        activeIndex = (index + WAYPOINTS.length) % WAYPOINTS.length;
        const target = WAYPOINTS[activeIndex];

        opticalReticle.classList.remove('free-roam');
        dossierLockBadge.textContent = 'LOCK: ACTIVE';
        dossierLockBadge.style.color = 'var(--hud-green)';
        setActivePinHighlight(activeIndex);

        if (typeof anime !== 'undefined') {
            anime.remove(camera);
            anime({
                targets: camera,
                x: target.x,
                y: target.y,
                zoom: customZoom !== null ? customZoom : target.zoom,
                duration: 850,
                easing: 'easeOutExpo',
                update: applyCameraTransform
            });

            anime.remove('.ret-corner');
            anime({
                targets: '.ret-corner',
                scale: [1.35, 1],
                duration: 380,
                easing: 'easeOutBack'
            });
        } else {
            camera.x = target.x;
            camera.y = target.y;
            camera.zoom = customZoom !== null ? customZoom : target.zoom;
            applyCameraTransform();
        }

        reticleReadout.textContent = `LOCKED // ${target.coords}`;
        renderDossier(activeIndex, true);
    }

    function endDrag() {
        if (!isDragging) return;
        isDragging = false;
        viewport.classList.remove('is-dragging');

        // Snap to nearest waypoint on release if within proximity
        let nearestIdx = -1;
        let nearestDist = Infinity;
        WAYPOINTS.forEach((wp, idx) => {
            const dist = Math.hypot(camera.x - wp.x, camera.y - wp.y);
            if (dist < nearestDist) {
                nearestDist = dist;
                nearestIdx = idx;
            }
        });

        if (nearestDist < 180) {
            flyToWaypoint(nearestIdx);
        }
    }

    function evaluateProximityLock() {
        let nearestIdx = -1;
        let nearestDist = Infinity;

        WAYPOINTS.forEach((wp, idx) => {
            const dist = Math.hypot(camera.x - wp.x, camera.y - wp.y);
            if (dist < nearestDist) {
                nearestDist = dist;
                nearestIdx = idx;
            }
        });

        if (nearestDist < 180) {
            opticalReticle.classList.remove('free-roam');
            reticleReadout.textContent = `PROXIMITY LOCK // ${WAYPOINTS[nearestIdx].coords}`;
            dossierLockBadge.textContent = 'LOCK: ACQUIRED';
            dossierLockBadge.style.color = 'var(--hud-green)';
            if (activeIndex !== nearestIdx) {
                activeIndex = nearestIdx;
                setActivePinHighlight(activeIndex);
                renderDossier(activeIndex, false); // Don't trigger heavy JS animation mid-drag
            }
        } else {
            opticalReticle.classList.add('free-roam');
            reticleReadout.textContent = `FREE ROAM // ${formatGeodetic(camera.x, camera.y)}`;
            dossierLockBadge.textContent = 'ROAMING AO';
            dossierLockBadge.style.color = 'var(--hud-amber)';
        }
    }

    // 4. Pointer Drag Panning & Smooth Wheel Zoom (rAF-throttled for 60-120fps fluid interaction)
    let isDragging = false;
    let dragStart = { x: 0, y: 0, camX: 0, camY: 0 };
    let rafPending = false;

    function queueCameraUpdate() {
        if (rafPending) return;
        rafPending = true;
        requestAnimationFrame(() => {
            rafPending = false;
            applyCameraTransform();
            evaluateProximityLock();
        });
    }

    viewport.addEventListener('pointerdown', (e) => {
        if (e.target.closest('.map-pin')) return;
        isDragging = true;
        if (typeof anime !== 'undefined') anime.remove(camera);
        viewport.classList.add('is-dragging');
        dragStart = { x: e.clientX, y: e.clientY, camX: camera.x, camY: camera.y };
        viewport.setPointerCapture(e.pointerId);
    });

    viewport.addEventListener('pointermove', (e) => {
        if (!isDragging) return;
        const dx = (e.clientX - dragStart.x) / camera.zoom;
        const dy = (e.clientY - dragStart.y) / camera.zoom;
        camera.x = dragStart.camX - dx;
        camera.y = dragStart.camY - dy;
        queueCameraUpdate();
    });

    viewport.addEventListener('pointerup', endDrag);
    viewport.addEventListener('pointercancel', endDrag);

    viewport.addEventListener('wheel', (e) => {
        e.preventDefault();
        if (typeof anime !== 'undefined') anime.remove(camera);
        const zoomFactor = e.deltaY < 0 ? 1.10 : 0.90;
        camera.zoom = Math.max(0.45, Math.min(2.6, camera.zoom * zoomFactor));
        queueCameraUpdate();
    }, { passive: false });

    // 5. HUD Controls
    document.getElementById('btn-zoom-in').addEventListener('click', () => {
        if (typeof anime !== 'undefined') {
            anime({
                targets: camera,
                zoom: Math.min(2.6, camera.zoom + 0.3),
                duration: 350,
                easing: 'easeOutQuad',
                update: applyCameraTransform
            });
        }
    });

    document.getElementById('btn-zoom-out').addEventListener('click', () => {
        if (typeof anime !== 'undefined') {
            anime({
                targets: camera,
                zoom: Math.max(0.45, camera.zoom - 0.3),
                duration: 350,
                easing: 'easeOutQuad',
                update: applyCameraTransform
            });
        }
    });

    document.getElementById('btn-recenter').addEventListener('click', () => {
        flyToWaypoint(activeIndex);
    });

    document.getElementById('btn-overview').addEventListener('click', () => {
        opticalReticle.classList.add('free-roam');
        reticleReadout.textContent = 'ORBITAL OVERVIEW // KLANG VALLEY AO';
        if (typeof anime !== 'undefined') {
            anime.remove(camera);
            anime({
                targets: camera,
                x: 1750,
                y: 1100,
                zoom: 0.52,
                duration: 900,
                easing: 'easeOutExpo',
                update: applyCameraTransform
            });
        }
    });

    document.querySelectorAll('[data-node]').forEach(el => {
        el.addEventListener('click', () => {
            const idx = parseInt(el.getAttribute('data-node'), 10);
            flyToWaypoint(idx);
        });
    });

    // 6. Fail-Safe Boot Dismissal & Initialization
    applyCameraTransform();
    renderDossier(0);

    window.__dismissBoot = function () {
        const overlay = document.getElementById('boot-overlay');
        if (!overlay || overlay.dataset.launched) return;
        overlay.dataset.launched = 'true';
        overlay.classList.add('is-hidden');
        setTimeout(() => { overlay.style.display = 'none'; }, 420);
        flyToWaypoint(0);
    };

    // Auto-launch after 1.6 seconds or when pressing Enter / Space
    setTimeout(window.__dismissBoot, 1600);
    window.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') window.__dismissBoot();
    });
    window.addEventListener('resize', applyCameraTransform);
});
