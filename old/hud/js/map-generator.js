/**
 * Real Topographic Map Generator - Kuala Lumpur Basin & Klang Valley
 * Data Source: NASA Shuttle Radar Topography Mission (SRTM) Global DEM
 * Hosted on AWS Open Data (elevation-tiles-prod)
 *
 * Extracts authentic topographic elevation contours (25m to 1400m)
 * directly from raw satellite radar elevation pixels via Marching Squares.
 * ZERO city streets, ZERO road meshes, ZERO urban clutter.
 */

async function initTopographicMap(gridLayer, contourLayer) {
    if (!gridLayer || !contourLayer) return;

    const svgNS = 'http://www.w3.org/2000/svg';

    // -----------------------------------------------------------------
    // 1. TACTICAL GEODETIC GRATICULES (COORDINATE GRID & LABELS)
    // -----------------------------------------------------------------
    const latGraticules = [
        { y: 320, label: "03°15'N // NORTH SECTOR - GENTING RIDGE" },
        { y: 650, label: "03°09'N // KLCC - BUKIT NANAS URBAN BASIN" },
        { y: 1020, label: "03°00'N // PETALING - SHAH ALAM VALLEY" },
        { y: 1360, label: "02°55'N // CYBERJAYA - PUTRAJAYA CORRIDOR" },
        { y: 1720, label: "02°44'N // SEPANG - KLIA INGRESS BASELINE" },
        { y: 2060, label: "02°35'N // SOUTH MARITIME BORDER" }
    ];

    const lonGraticules = [
        { x: 380, label: "101°22'E // STRAITS OF MALACCA" },
        { x: 880, label: "101°32'E // KLANG DELTA BASIN" },
        { x: 1380, label: "101°40'E // WEST METRO SECTOR" },
        { x: 1880, label: "101°48'E // CENTRAL METRO SECTOR" },
        { x: 2380, label: "101°55'E // TITIWANGSA HIGHLAND RIDGE" },
        { x: 2880, label: "102°02'E // HULU LANGAT MAIN SPINE" }
    ];

    // Background hairline coordinate grid
    for (let x = 0; x <= 3200; x += 160) {
        const line = document.createElementNS(svgNS, 'line');
        line.setAttribute('x1', x); line.setAttribute('y1', 0);
        line.setAttribute('x2', x); line.setAttribute('y2', 2200);
        line.setAttribute('class', 'grid-hairline');
        gridLayer.appendChild(line);
    }
    for (let y = 0; y <= 2200; y += 160) {
        const line = document.createElementNS(svgNS, 'line');
        line.setAttribute('x1', 0); line.setAttribute('y1', y);
        line.setAttribute('x2', 3200); line.setAttribute('y2', y);
        line.setAttribute('class', 'grid-hairline');
        gridLayer.appendChild(line);
    }

    // Latitude graticules
    latGraticules.forEach(item => {
        const line = document.createElementNS(svgNS, 'line');
        line.setAttribute('x1', 0); line.setAttribute('y1', item.y);
        line.setAttribute('x2', 3200); line.setAttribute('y2', item.y);
        line.setAttribute('stroke', 'rgba(0, 229, 255, 0.16)');
        line.setAttribute('stroke-width', '1');
        line.setAttribute('stroke-dasharray', '8 8');
        gridLayer.appendChild(line);

        const txt = document.createElementNS(svgNS, 'text');
        txt.setAttribute('x', '24');
        txt.setAttribute('y', item.y - 6);
        txt.setAttribute('fill', 'rgba(0, 229, 255, 0.45)');
        txt.setAttribute('font-family', 'var(--font-mono)');
        txt.setAttribute('font-size', '10px');
        txt.setAttribute('letter-spacing', '0.12em');
        txt.textContent = item.label;
        gridLayer.appendChild(txt);
    });

    // Longitude graticules
    lonGraticules.forEach(item => {
        const line = document.createElementNS(svgNS, 'line');
        line.setAttribute('x1', item.x); line.setAttribute('y1', 0);
        line.setAttribute('x2', item.x); line.setAttribute('y2', 2200);
        line.setAttribute('stroke', 'rgba(0, 229, 255, 0.16)');
        line.setAttribute('stroke-width', '1');
        line.setAttribute('stroke-dasharray', '8 8');
        gridLayer.appendChild(line);

        const txt = document.createElementNS(svgNS, 'text');
        txt.setAttribute('x', item.x + 8);
        txt.setAttribute('y', '28');
        txt.setAttribute('fill', 'rgba(0, 229, 255, 0.45)');
        txt.setAttribute('font-family', 'var(--font-mono)');
        txt.setAttribute('font-size', '10px');
        txt.setAttribute('letter-spacing', '0.12em');
        txt.textContent = item.label;
        gridLayer.appendChild(txt);
    });

    // -----------------------------------------------------------------
    // 2. GEOGRAPHICAL REFERENCE FEATURES (COASTLINE, RIVER, RUNWAYS)
    // -----------------------------------------------------------------
    // Straits of Malacca Marine Boundary
    const coast = document.createElementNS(svgNS, 'path');
    coast.setAttribute('d', 'M 340,0 Q 380,350 350,680 T 420,1050 T 320,1350 T 440,1750 T 560,2200');
    coast.setAttribute('fill', 'none');
    coast.setAttribute('stroke', 'rgba(56, 242, 148, 0.45)');
    coast.setAttribute('stroke-width', '2');
    contourLayer.appendChild(coast);

    const oceanLabel = document.createElementNS(svgNS, 'text');
    oceanLabel.setAttribute('x', '40');
    oceanLabel.setAttribute('y', '980');
    oceanLabel.setAttribute('fill', 'rgba(56, 242, 148, 0.28)');
    oceanLabel.setAttribute('font-family', 'var(--font-mono)');
    oceanLabel.setAttribute('font-size', '12px');
    oceanLabel.setAttribute('letter-spacing', '0.22em');
    oceanLabel.textContent = 'STRAITS OF MALACCA // MARITIME APPROACH';
    contourLayer.appendChild(oceanLabel);

    // Sungai Klang Drainage Axis
    const river = document.createElementNS(svgNS, 'path');
    river.setAttribute('d', 'M 2350,340 Q 2150,460 1980,540 T 1860,620 T 1660,680 T 1480,760 T 1300,880 T 1050,1040 T 800,1200 T 520,1360 T 320,1380');
    river.setAttribute('fill', 'none');
    river.setAttribute('stroke', 'rgba(0, 229, 255, 0.55)');
    river.setAttribute('stroke-width', '2.2');
    contourLayer.appendChild(river);

    // Klang Gates Quartz Ridge Geological Marker
    const quartz = document.createElementNS(svgNS, 'path');
    quartz.setAttribute('d', 'M 1820,420 L 1920,395 L 2020,375 L 2120,350 L 2220,335');
    quartz.setAttribute('fill', 'none');
    quartz.setAttribute('stroke', 'rgba(255, 184, 0, 0.7)');
    quartz.setAttribute('stroke-width', '2.2');
    quartz.setAttribute('stroke-dasharray', '8 4');
    contourLayer.appendChild(quartz);

    const quartzTxt = document.createElementNS(svgNS, 'text');
    quartzTxt.setAttribute('x', '1860');
    quartzTxt.setAttribute('y', '375');
    quartzTxt.setAttribute('fill', 'rgba(255, 184, 0, 0.75)');
    quartzTxt.setAttribute('font-family', 'var(--font-mono)');
    quartzTxt.setAttribute('font-size', '9px');
    quartzTxt.setAttribute('letter-spacing', '0.14em');
    quartzTxt.textContent = '^ KLANG GATES QUARTZ RIDGE [ELEV 396M]';
    contourLayer.appendChild(quartzTxt);

    // Sepang Aerodrome Runways (KLIA)
    const runwayGroup = document.createElementNS(svgNS, 'g');
    runwayGroup.setAttribute('stroke', 'rgba(56, 242, 148, 0.65)');
    runwayGroup.setAttribute('stroke-width', '2');
    runwayGroup.setAttribute('fill', 'none');

    const rw1 = document.createElementNS(svgNS, 'line');
    rw1.setAttribute('x1', '1260'); rw1.setAttribute('y1', '1580'); rw1.setAttribute('x2', '1400'); rw1.setAttribute('y2', '1860');
    const rw2 = document.createElementNS(svgNS, 'line');
    rw2.setAttribute('x1', '1340'); rw2.setAttribute('y1', '1550'); rw2.setAttribute('x2', '1480'); rw2.setAttribute('y2', '1830');
    const rw3 = document.createElementNS(svgNS, 'line');
    rw3.setAttribute('x1', '1420'); rw3.setAttribute('y1', '1620'); rw3.setAttribute('x2', '1560'); rw3.setAttribute('y2', '1900');
    runwayGroup.appendChild(rw1); runwayGroup.appendChild(rw2); runwayGroup.appendChild(rw3);

    const rwyText = document.createElementNS(svgNS, 'text');
    rwyText.setAttribute('x', '1250');
    rwyText.setAttribute('y', '1940');
    rwyText.setAttribute('fill', 'rgba(56, 242, 148, 0.55)');
    rwyText.setAttribute('font-family', 'var(--font-mono)');
    rwyText.setAttribute('font-size', '9px');
    rwyText.setAttribute('letter-spacing', '0.15em');
    rwyText.textContent = 'RWY 14L/32R - 14R/32L // AERODROME SEPANG';
    runwayGroup.appendChild(rwyText);

    contourLayer.appendChild(runwayGroup);

    // -----------------------------------------------------------------
    // 3. REAL NASA SRTM ELEVATION DATA EXTRACTION (MARCHING SQUARES)
    // -----------------------------------------------------------------
    try {
        const tiles = [
            { x: 801, y: 503, col: 0, row: 0 },
            { x: 802, y: 503, col: 1, row: 0 },
            { x: 801, y: 504, col: 0, row: 1 },
            { x: 802, y: 504, col: 1, row: 1 }
        ];

        const canvas = document.createElement('canvas');
        canvas.width = 512;
        canvas.height = 512;
        const ctx = canvas.getContext('2d');

        const tilePromises = tiles.map(t => new Promise(resolve => {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.onload = () => {
                ctx.drawImage(img, t.col * 256, t.row * 256);
                resolve(true);
            };
            img.onerror = () => resolve(false);
            img.src = `https://elevation-tiles-prod.s3.amazonaws.com/terrarium/10/${t.x}/${t.y}.png`;
        }));

        await Promise.all(tilePromises);

        const imgData = ctx.getImageData(0, 0, 512, 512).data;
        const width = 512;
        const height = 512;
        const grid = new Float32Array(width * height);

        for (let i = 0; i < grid.length; i++) {
            const r = imgData[i * 4];
            const g = imgData[i * 4 + 1];
            const b = imgData[i * 4 + 2];
            grid[i] = (r * 256 + g + b / 256) - 32768;
        }

        const scaleX = 3200 / (width - 1);
        const scaleY = 2200 / (height - 1);

        // 8 balanced strategic elevation strata from coastal plain to Titiwangsa summits
        const levels = [
            50, 150, 300, 500, 750, 1000, 1250, 1450
        ];

        const step = 5; // Balanced 5px grid stride for smooth 60-120fps vector panning

        levels.forEach(level => {
            let d = '';
            const isMajor = level === 300 || level === 750 || level === 1250;

            // Marching squares algorithm
            for (let y = step; y < height - step * 2; y += step) {
                for (let x = step; x < width - step * 2; x += step) {
                    const tl = grid[y * width + x];
                    const tr = grid[y * width + (x + step)];
                    const br = grid[(y + step) * width + (x + step)];
                    const bl = grid[(y + step) * width + x];

                    let cellIndex = 0;
                    if (tl >= level) cellIndex |= 8;
                    if (tr >= level) cellIndex |= 4;
                    if (br >= level) cellIndex |= 2;
                    if (bl >= level) cellIndex |= 1;

                    if (cellIndex === 0 || cellIndex === 15) continue;

                    const topX = x + step * ((level - tl) / (tr - tl || 1));
                    const rightY = y + step * ((level - tr) / (br - tr || 1));
                    const bottomX = x + step * ((level - bl) / (br - bl || 1));
                    const leftY = y + step * ((level - tl) / (bl - tl || 1));

                    const pT = [Math.round(topX * scaleX), Math.round(y * scaleY)];
                    const pR = [Math.round((x + step) * scaleX), Math.round(rightY * scaleY)];
                    const pB = [Math.round(bottomX * scaleX), Math.round((y + step) * scaleY)];
                    const pL = [Math.round(x * scaleX), Math.round(leftY * scaleY)];

                    switch (cellIndex) {
                        case 1: case 14: d += `M${pL[0]},${pL[1]}L${pB[0]},${pB[1]}`; break;
                        case 2: case 13: d += `M${pB[0]},${pB[1]}L${pR[0]},${pR[1]}`; break;
                        case 3: case 12: d += `M${pL[0]},${pL[1]}L${pR[0]},${pR[1]}`; break;
                        case 4: case 11: d += `M${pT[0]},${pT[1]}L${pR[0]},${pR[1]}`; break;
                        case 5: d += `M${pL[0]},${pL[1]}L${pT[0]},${pT[1]}M${pB[0]},${pB[1]}L${pR[0]},${pR[1]}`; break;
                        case 6: case 9: d += `M${pT[0]},${pT[1]}L${pB[0]},${pB[1]}`; break;
                        case 7: case 8: d += `M${pL[0]},${pL[1]}L${pT[0]},${pT[1]}`; break;
                        case 10: d += `M${pL[0]},${pL[1]}L${pB[0]},${pB[1]}M${pT[0]},${pT[1]}L${pR[0]},${pR[1]}`; break;
                    }
                }
            }

            if (d.length > 0) {
                const path = document.createElementNS(svgNS, 'path');
                path.setAttribute('d', d);
                path.setAttribute('class', isMajor ? 'contour-major' : 'contour-line');
                contourLayer.appendChild(path);
            }
        });
    } catch (err) {
        console.warn('NASA SRTM DEM extraction note:', err);
    }

    // -----------------------------------------------------------------
    // 4. SPOT HEIGHT SUMMITS & REGIONAL IDENTITY
    // -----------------------------------------------------------------
    const summits = [
        { x: 2780, y: 840, name: "G. NUANG", elev: "1493M" },
        { x: 2420, y: 230, name: "G. ULU KALI", elev: "1070M" },
        { x: 2820, y: 430, name: "BKT TINGGI", elev: "980M" },
        { x: 2620, y: 1530, name: "HULU LANGAT", elev: "620M" },
        { x: 1380, y: 750, name: "BKT NANAS", elev: "94M" }
    ];

    summits.forEach(s => {
        const marker = document.createElementNS(svgNS, 'text');
        marker.setAttribute('x', s.x - 20);
        marker.setAttribute('y', s.y);
        marker.setAttribute('fill', 'rgba(255, 184, 0, 0.75)');
        marker.setAttribute('font-family', 'var(--font-mono)');
        marker.setAttribute('font-size', '10px');
        marker.setAttribute('letter-spacing', '0.1em');
        marker.textContent = `▲ ${s.name} [${s.elev}]`;
        contourLayer.appendChild(marker);
    });

    const title = document.createElementNS(svgNS, 'text');
    title.setAttribute('x', '2250');
    title.setAttribute('y', '120');
    title.setAttribute('fill', 'rgba(56, 242, 148, 0.55)');
    title.setAttribute('font-family', 'var(--font-mono)');
    title.setAttribute('font-size', '12px');
    title.setAttribute('letter-spacing', '0.22em');
    title.textContent = 'BANJARAN TITIWANGSA // MAIN MOUNTAIN SPINE';
    contourLayer.appendChild(title);
}
