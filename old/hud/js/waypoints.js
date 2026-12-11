/**
 * Portfolio Data & Waypoint Dossiers - Tactical Geolocation Layer
 * Real-world coordinates:
 * - 01: Sepang Ingress [02°44'N, 101°42'E]
 * - 02: Sector Apex / Dual Spire [03°09'N, 101°42'E]
 * - 03: Silicon Tech Corridor [02°55'N, 101°39'E]
 * - 04: Broadcast Beacon Tower [03°09'N, 101°42'E]
 */

const WAYPOINTS = [
    {
        code: 'FILE // POI-01-OPERATOR',
        x: 1350,
        y: 1720,
        zoom: 1.45,
        coords: "02°44'N 101°42'E // ELEV 021M",
        tag: "01 // POI: INGRESS // 02°44'N 101°42'E",
        html: `
            <div class="poi-header">
                <div class="poi-avatar">
                    <div class="scan-bar"></div>
                    <svg width="68" height="78" viewBox="0 0 68 78" fill="none" stroke="#38f294" stroke-width="1.5">
                        <circle cx="34" cy="24" r="14" />
                        <path d="M10 72 C10 50, 58 50, 58 72" />
                        <line x1="20" y1="10" x2="8" y2="10" />
                        <line x1="8" y1="10" x2="8" y2="22" />
                        <line x1="48" y1="10" x2="60" y2="10" />
                        <line x1="60" y1="10" x2="60" y2="22" />
                    </svg>
                </div>
                <div class="poi-meta-table">
                    <div class="meta-row"><span class="meta-key">SUBJECT:</span><span class="meta-val">CHENG YU TONG</span></div>
                    <div class="meta-row"><span class="meta-key">CALLSIGN:</span><span class="meta-val highlight">TOBY.CYT</span></div>
                    <div class="meta-row"><span class="meta-key">THEATER:</span><span class="meta-val">KLANG BASIN AO</span></div>
                    <div class="meta-row"><span class="meta-key">STATUS:</span><span class="meta-val" style="color:var(--hud-green);">ACTIVE // CLEARANCE L4</span></div>
                </div>
            </div>
            <div class="intel-section-title">// RECON ASSESSMENT // INGRESS VECTOR</div>
            <div class="intel-card">
                <div class="intel-card-code">PRIMARY SPECIALIZATION</div>
                <h3>Software Engineer &amp; Multimodal AI Researcher</h3>
                <p>Architecting high-speed interactive video retrieval systems, computer vision pipelines, and automated Linux/cloud infrastructure.</p>
            </div>
            <div class="intel-card">
                <div class="intel-card-code">OPERATIONAL CAPABILITIES</div>
                <h3>Full-Stack Systems &amp; High-Throughput Search</h3>
                <p>Experienced in Python, C++, Linux cluster orchestration (Slurm/OCI), and modern interactive web frontends.</p>
            </div>
        `
    },
    {
        code: 'FILE // INT-02-RESEARCH',
        x: 1860,
        y: 620,
        zoom: 1.55,
        coords: "03°09'N 101°42'E // ELEV 452M",
        tag: "02 // INTEL: APEX // 03°09'N 101°42'E",
        html: `
            <div class="intel-section-title">// SECTOR APEX // PUBLISHED BENCHMARKS</div>
            <div class="intel-card">
                <div class="intel-card-code">CONFERENCE TRACK // MULTIMEDIA MODELING</div>
                <h3>Interactive Video Retrieval &amp; Candidate Pruning</h3>
                <p>Designed rapid search architectures evaluated across large-scale video collections (V3C, MVK), minimizing operator search latency.</p>
            </div>
            <div class="intel-card">
                <div class="intel-card-code">VISION-LANGUAGE ARCHITECTURE</div>
                <h3>Open-Vocabulary Concept Indexing</h3>
                <p>Combining zero-shot visual detection with interactive filtering to locate complex events in unannotated video streams.</p>
            </div>
        `
    },
    {
        code: 'FILE // OPS-03-SYSTEMS',
        x: 2100,
        y: 1340,
        zoom: 1.5,
        coords: "02°55'N 101°39'E // ELEV 035M",
        tag: "03 // OPS: CORRIDOR // 02°55'N 101°39'E",
        html: `
            <div class="intel-section-title">// SILICON CORRIDOR // FIELD INFRASTRUCTURE</div>
            <div class="intel-card">
                <div class="intel-card-code">CLOUD AUTOMATION // OCI AMPERE</div>
                <h3>Autonomous Server Lifecycle Controller</h3>
                <p>Event-driven Discord &amp; cloud API daemon that monitors active telemetry, manages VM power states, and executes zero-downtime provisioning.</p>
            </div>
            <div class="intel-card">
                <div class="intel-card-code">HPC &amp; INFERENCE BENCHMARKING</div>
                <h3>Distributed Vision-Language Evaluation Suite</h3>
                <p>Custom benchmarking scripts for high-throughput batch inference across multi-GPU Linux environments.</p>
            </div>
        `
    },
    {
        code: 'FILE // COM-04-UPLINK',
        x: 1380,
        y: 760,
        zoom: 1.5,
        coords: "03°09'N 101°42'E // ELEV 421M",
        tag: "04 // UPLINK: ARRAY // 03°09'N 101°42'E",
        html: `
            <div class="intel-section-title">// BROADCAST TOWER // DIRECT TRANSMISSION</div>
            <div class="intel-card">
                <div class="intel-card-code">ENCRYPTED UPLINK READY</div>
                <h3>Establish Contact</h3>
                <p style="margin-bottom:14px;">Open to research collaborations, systems engineering opportunities, and technical discussions.</p>
                <div style="display:flex; gap:10px; flex-wrap:wrap;">
                    <a href="https://github.com/tobycyt" target="_blank" class="btn-hud" style="text-decoration:none;">GITHUB // TOBYCYT</a>
                    <a href="mailto:contact@example.com" class="btn-hud" style="text-decoration:none;">TRANSMIT MESSAGE</a>
                </div>
            </div>
        `
    }
];
