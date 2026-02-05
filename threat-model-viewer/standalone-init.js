/**
 * Standalone Viewer Initialization
 *
 * Adapts the MedicalArrow UI for standalone viewer mode by:
 * - REMOVING (not hiding) LLM and server-dependent elements
 * - Preventing all server fetch calls
 * - Adding file upload for loading threat models
 * - Fixing theme to Bright
 */

(function() {
    'use strict';

    // === OVERRIDE FETCH IMMEDIATELY (before any other code runs) ===
    const originalFetch = window.fetch;
    window.fetch = function(url, options) {
        if (typeof url === 'string') {
            // Block all server API calls
            if (url.startsWith('/') || url.includes('/api/') || url.includes('/projects') ||
                url.includes('/dashboard') || url.includes('/analyze') || url.includes('/llm')) {
                console.log('[Standalone] Blocked server call:', url);
                // Return empty success response to prevent errors
                return Promise.resolve(new Response(JSON.stringify({
                    projects: [],
                    stats: {},
                    threats: [],
                    success: true,
                    standalone: true
                }), {
                    status: 200,
                    headers: { 'Content-Type': 'application/json' }
                }));
            }
        }
        return originalFetch.apply(this, arguments);
    };

    // Mark standalone mode globally
    window.STANDALONE_VIEWER = true;

    // === CREATE STUB ELEMENTS IMMEDIATELY (before main.bundle.js runs) ===
    // This must happen before DOMContentLoaded because deferred scripts run first
    createStubElementsEarly();

    // Wait for DOM for the rest of initialization
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initStandalone);
    } else {
        initStandalone();
    }

    function createStubElementsEarly() {
        // Create stubs SYNCHRONOUSLY - append to documentElement if body not ready
        const stubIds = [
            // Guided mode elements
            'guidedHelp', 'guidedModeSwitch', 'copyPromptBtn', 'sendClipboardBtn',
            'clipboardInstructions', 'guidedPromptOutput', 'guidedResponseInput', 'parseResponseBtn',
            // LLM panel elements
            'llmProviderSelect', 'llmModelSelect', 'apiKeyInput', 'llmPanel', 'llmPanelToggle',
            'promptLibraryContainer',
            // Compliance elements
            'complianceExpertCard', 'guidedModeSwitchCompliance', 'copyPromptBtnCompliance',
            'sendClipboardBtnCompliance',
            // Analysis/LLM buttons
            'analyzeBtn', 'analyzeDescBtn', 'generateArchitectureBtn', 'analyzeStrideBtn',
            'attackTreeGenerateBtn', 'llmAttackTreeGenerateBtn', 'llmKillChainGenerateBtn',
            'killChainGenerateBtn', 'generateRiskEvaluationBtn', 'riskEvaluationGenerateBtn',
            'modifyArchitectureBtn', 'enhancedKillChainBtn', 'killChainEnhanceBtn',
            'complianceExpertRunBtn', 'complianceMappingRunBtn', 'validateModelBtn',
            'generateReportBtn',
            // Input fields
            'systemDescription', 'architectureDescription',
        ];

        // Use body if available, otherwise documentElement (html tag)
        const parent = document.body || document.documentElement;

        stubIds.forEach(id => {
            if (!document.getElementById(id)) {
                const stub = document.createElement('div');
                stub.id = id;
                stub.style.display = 'none';
                stub.classList.add('standalone-stub');
                stub.disabled = false;
                stub.value = '';
                stub.checked = false;
                parent.appendChild(stub);
            }
        });
        console.log('[Standalone] Created', stubIds.length, 'stub elements (sync)');
    }

    function initStandalone() {
        console.log('[Standalone] Initializing viewer mode...');

        // 1. Remove unwanted elements from DOM
        removeUnwantedElements();

        // 2. Add standalone banner
        addStandaloneBanner();

        // 3. Fix theme to Bright
        setThemeToBright();

        // 4. Setup file upload
        setupFileUpload();

        // 5. Update branding
        updateBranding();

        // 6. Simplify Projects view
        simplifyProjectsView();

        console.log('[Standalone] Viewer mode ready');
    }

    function removeUnwantedElements() {
        // === MENU ITEMS TO REMOVE ===
        const menuItemsToRemove = [
            '[data-view-target="catalog"]',
            '[data-view-target="compliance"]',
            '[data-view-target="settings"]',
            '[data-view-target="sample-gallery"]',
            '[data-view-target="iec-tool"]',
            '#sidebarCatalogViewBtn',
            '#sidebarComplianceViewBtn',
        ];

        menuItemsToRemove.forEach(selector => {
            document.querySelectorAll(selector).forEach(el => el.remove());
        });

        // === VIEWS TO REMOVE ===
        const viewsToRemove = [
            '#complianceView',
            '#catalogView',
            '#settingsView',
            '#sampleGalleryView',
            '#iecFunctionalToolView',
        ];

        viewsToRemove.forEach(selector => {
            const el = document.querySelector(selector);
            if (el) el.remove();
        });

        // === MENU SECTIONS TO REMOVE (LLM Analysis, Model Building with LLM) ===
        // Remove entire menu sections that are LLM-dependent
        document.querySelectorAll('.menu-section').forEach(section => {
            const title = section.querySelector('.menu-section-title');
            if (title) {
                const text = title.textContent.toLowerCase();
                if (text.includes('llm') || text.includes('analysis') || text.includes('generation')) {
                    section.remove();
                }
            }
        });

        // === SPECIFIC BUTTONS TO REMOVE ===
        const buttonsToRemove = [
            // LLM buttons
            '#analyzeBtn',
            '#generateArchitectureBtn',
            '#analyzeStrideBtn',
            '#attackTreeGenerateBtn',
            '#llmAttackTreeGenerateBtn',
            '#llmKillChainGenerateBtn',
            '#killChainGenerateBtn',
            '#generateRiskEvaluationBtn',
            '#complianceExpertRunBtn',
            '#complianceMappingRunBtn',
            '#riskEvaluationGenerateBtn',
            '#modifyArchitectureBtn',
            '#enhancedKillChainBtn',
            '#killChainEnhanceBtn',
            // Guided mode
            '#guidedModeSwitchCompliance',
            '#copyPromptBtnCompliance',
            '#sendClipboardBtnCompliance',
            // Save buttons (need server)
            '#saveProjectBtn',
            '#quickSaveCurrentBtn',
            '#newEmptyProjectBtn',
            // Theme manager
            '#themeMenuBtn',
            // Model validation (needs server)
            '#validateModelBtn',
            // Reports that need server
            '#generateReportBtn',
        ];

        buttonsToRemove.forEach(selector => {
            const el = document.querySelector(selector);
            if (el) el.remove();
        });

        // === REMOVE ALL ELEMENTS WITH LLM-RELATED CLASSES ===
        document.querySelectorAll('.llm-action-btn, .ask-ai-btn, .llm-panel, .llm-result-panel').forEach(el => {
            el.remove();
        });

        // === REMOVE GUIDED MODE SWITCHES ===
        document.querySelectorAll('[id*="guidedModeSwitch"], [id*="GuidedMode"]').forEach(el => {
            // Find parent form-check and remove it
            const parent = el.closest('.form-check');
            if (parent) parent.remove();
            else el.remove();
        });

        // === REMOVE REVIEWER CONTROLS ===
        document.querySelectorAll('.reviewer-controls').forEach(el => el.remove());

        // === REMOVE LLM PANEL AND TOGGLE ===
        const llmPanel = document.getElementById('llmPanel');
        if (llmPanel) llmPanel.remove();
        const llmToggle = document.getElementById('llmPanelToggle');
        if (llmToggle) llmToggle.remove();

        // === REMOVE COMPLIANCE EXPERT CARD ===
        const complianceCard = document.getElementById('complianceExpertCard');
        if (complianceCard) complianceCard.remove();

        // === REMOVE THEME MANAGER MODAL ===
        const themeModal = document.getElementById('themeManagerModal');
        if (themeModal) themeModal.remove();

        // === REMOVE REFRESH BUTTONS (need server) ===
        document.querySelectorAll('#dashboardRefreshBtn, #projectsRefreshBtn, #complianceRefreshBtn').forEach(el => {
            el.remove();
        });

        // === CLEAN UP MODEL BUILDING SECTION ===
        // Remove edit mode and add elements (need to save to server)
        const editControls = document.getElementById('editControlsGroup');
        if (editControls) editControls.remove();
        const toggleEditBtn = document.getElementById('toggleEditBtn');
        if (toggleEditBtn) {
            const parent = toggleEditBtn.closest('.menu-section');
            if (parent) parent.remove();
        }

        // === REMOVE EXPORT SECTION (needs server for PDF/LaTeX) ===
        document.querySelectorAll('.menu-section').forEach(section => {
            const title = section.querySelector('.menu-section-title');
            if (title && title.textContent.toLowerCase().includes('export')) {
                // Keep only JSON export, remove section if no JSON
                const hasJsonExport = section.querySelector('[id*="json"], [id*="Json"]');
                if (!hasJsonExport) {
                    section.remove();
                }
            }
        });

        console.log('[Standalone] Removed server-dependent elements');
    }

    function addStandaloneBanner() {
        const header = document.querySelector('header');
        if (!header) return;

        const banner = document.createElement('div');
        banner.className = 'alert alert-secondary alert-dismissible mb-0 py-2 text-center';
        banner.style.borderRadius = '0';
        banner.style.fontSize = '0.9rem';
        banner.innerHTML = `
            <strong>Thesis Archive - Viewer Only</strong>
            <span class="d-none d-md-inline"> | This is a read-only viewer extracted from the full MedicalArrow application.
            LLM-based generation, server features, and report export are not included.
            Load a pre-generated threat model JSON to explore the visualization.</span>
            <button type="button" class="btn-close btn-sm" data-bs-dismiss="alert"></button>
        `;
        header.parentNode.insertBefore(banner, header);
    }

    function setThemeToBright() {
        // Force bright theme
        localStorage.setItem('theme', 'bright');
        document.body.classList.remove('theme-dark');
        document.body.classList.add('theme-bright');

        // Apply CSS variables
        const root = document.documentElement;
        const vars = {
            '--dark-bg': '#ffffff',
            '--darker-bg': '#f8f9fa',
            '--card-bg': '#ffffff',
            '--border-color': '#dee2e6',
            '--text-primary': '#212529',
            '--text-secondary': '#6c757d',
            '--accent-color': '#1F6FEB',
            '--accent-hover': '#1A5AC7',
            '--heading-color': '#1D4ED8',
            '--list-item-bg': '#ffffff',
            '--modal-bg': '#ffffff',
        };
        Object.entries(vars).forEach(([k, v]) => root.style.setProperty(k, v));
    }

    function setupFileUpload() {
        // Create hidden file input
        const fileInput = document.createElement('input');
        fileInput.type = 'file';
        fileInput.id = 'standaloneFileInput';
        fileInput.accept = '.json';
        fileInput.style.display = 'none';
        document.body.appendChild(fileInput);

        // Add load button to header
        const headerActions = document.querySelector('header .d-flex.align-items-center.gap-2');
        if (headerActions) {
            const loadBtn = document.createElement('button');
            loadBtn.type = 'button';
            loadBtn.className = 'btn btn-primary btn-sm';
            loadBtn.innerHTML = '<i class="bi bi-upload me-1"></i>Load Model';
            loadBtn.onclick = () => fileInput.click();
            headerActions.insertBefore(loadBtn, headerActions.firstChild);
        }

        // Handle file selection
        fileInput.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (!file) return;

            const reader = new FileReader();
            reader.onload = (evt) => {
                try {
                    const data = JSON.parse(evt.target.result);
                    loadModel(data, file.name);
                } catch (err) {
                    alert('Error parsing JSON: ' + err.message);
                }
            };
            reader.readAsText(file);
            e.target.value = '';
        });
    }

    function loadModel(data, filename) {
        console.log('[Standalone] Loading model:', filename);

        // Store globally
        window.currentStandaloneModel = data;
        window.currentThreatModel = data;
        window.standaloneProjectName = data.projectName || data.name || filename.replace('.json', '');
        window.currentProjectName = window.standaloneProjectName;

        // Update badge
        const badge = document.getElementById('currentProjectHeaderBadge');
        if (badge) {
            badge.textContent = window.standaloneProjectName;
            badge.classList.remove('d-none');
        }

        // Dispatch the architecture:modified event that graph.js listens to
        // This is the correct way to load a model into the visualization
        window.dispatchEvent(new CustomEvent('architecture:modified', {
            detail: { model: data }
        }));

        // Switch to threat model view
        const btn = document.querySelector('[data-view-target="threat-model"]');
        if (btn) btn.click();

        showNotification('Loaded: ' + window.standaloneProjectName);
    }

    function updateBranding() {
        const logo = document.querySelector('.brand-logo');
        if (logo) {
            logo.innerHTML = '<i class="bi bi-shield-check"></i> Threat Model Viewer <span class="badge bg-warning text-dark ms-2">Prototype</span>';
        }
    }

    function simplifyProjectsView() {
        const container = document.getElementById('projectsListContainer');
        if (container) {
            container.innerHTML = `
                <div class="col-12">
                    <div class="card">
                        <div class="card-body text-center py-5">
                            <i class="bi bi-upload display-4 text-muted mb-3"></i>
                            <h5>Load a Threat Model</h5>
                            <p class="text-muted mb-3">Use the "Load Model" button in the header to import a JSON file.</p>
                            <button class="btn btn-primary" onclick="document.getElementById('standaloneFileInput').click()">
                                <i class="bi bi-upload me-2"></i>Select JSON File
                            </button>
                        </div>
                    </div>
                </div>
            `;
        }

        // Remove project action buttons
        const actionCard = document.querySelector('#projectsView .card-body.d-flex');
        if (actionCard) {
            actionCard.innerHTML = `
                <button class="btn btn-primary" onclick="document.getElementById('standaloneFileInput').click()">
                    <i class="bi bi-upload me-2"></i>Load Threat Model JSON
                </button>
            `;
        }
    }

    function showNotification(message) {
        let container = document.getElementById('standaloneNotif');
        if (!container) {
            container = document.createElement('div');
            container.id = 'standaloneNotif';
            container.style.cssText = 'position:fixed;top:70px;right:20px;z-index:9999;';
            document.body.appendChild(container);
        }

        const alert = document.createElement('div');
        alert.className = 'alert alert-success alert-dismissible fade show';
        alert.innerHTML = `${message}<button type="button" class="btn-close" data-bs-dismiss="alert"></button>`;
        container.appendChild(alert);

        setTimeout(() => {
            alert.classList.remove('show');
            setTimeout(() => alert.remove(), 200);
        }, 4000);
    }

})();
