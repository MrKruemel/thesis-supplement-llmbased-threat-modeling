const riskHistoryModuleSpecifier = (() => {
    if (typeof document !== 'undefined') {
        const current = document.currentScript;
        if (current && current.src) {
            try { return new URL('./risk-history.mjs', current.src).href; } catch (_) { /* ignore */ }
        }
        const scripts = document.getElementsByTagName('script');
        for (let i = scripts.length - 1; i >= 0; i -= 1) {
            const candidate = scripts[i];
            if (candidate && candidate.src && candidate.src.includes('/static/js/graph.js')) {
                try { return new URL('./risk-history.mjs', candidate.src).href; } catch (_) { /* ignore */ }
            }
        }
    }
    if (typeof window !== 'undefined' && window.location) {
        try { return new URL('/static/js/risk-history.mjs', window.location.href).href; } catch (_) { /* ignore */ }
    }
    return '/static/js/risk-history.mjs';
})();

document.addEventListener('DOMContentLoaded', async () => {
    // Elements
    const networkContainer = document.getElementById('network-container');
    const threatsList = document.getElementById('threatsList');
    const threatCount = document.getElementById('threatCount');
    const threatSummaryModal = getModal('threatSummaryModal');
    const threatSummaryModalEl = document.getElementById('threatSummaryModal');
    const threatSummaryModalList = document.getElementById('threatSummaryModalList');
    const threatSummaryModalCount = document.getElementById('threatSummaryModalCount');
    const elementDetails = document.getElementById('elementDetails');
    const attackTreeElementDetails = document.getElementById('attackTreeElementDetails');
    const defaultElementDetailsHtml = elementDetails ? elementDetails.innerHTML : '';
    const defaultAttackTreeDetailsHtml = attackTreeElementDetails ? attackTreeElementDetails.innerHTML : '';

    function resetElementDetailsPanel() {
        if (!elementDetails) return;
        if (defaultElementDetailsHtml) {
            elementDetails.innerHTML = defaultElementDetailsHtml;
        } else {
            elementDetails.innerHTML = '<p class="text-muted text-center"><i class="bi bi-hand-index me-2"></i>Click on an element in the graph to view details</p>';
        }
    }

    function getCvssSeverityBadgeClass(severity) {
        if (!severity) return '';
        const normalized = String(severity).trim().toLowerCase();
        if (normalized === 'critical') return 'badge bg-danger';
        if (normalized === 'high') return 'badge bg-warning text-dark';
        if (normalized === 'medium' || normalized === 'moderate') return 'badge bg-info text-dark';
        if (normalized === 'low') return 'badge bg-success';
        if (normalized === 'none' || normalized === 'informational') return 'badge bg-secondary';
        return 'badge bg-secondary';
    }

    function resolveThreatSeverity(threat) {
        if (!threat || typeof threat !== 'object') return '';
        const sources = [
            threat?.cvss?.severity,
            threat?.severity,
            threat?.riskRating,
            threat?.riskLevel,
            threat?.risk
        ];
        for (const value of sources) {
            if (typeof value === 'string' && value.trim()) {
                return value.trim();
            }
        }
        return '';
    }

    function resolveThreatSummary(threat) {
        if (!threat || typeof threat !== 'object') return '';
        const parts = [];
        const pushText = (label, value) => {
            if (typeof value === 'string') {
                const trimmed = value.trim();
                if (trimmed) {
                    parts.push(label ? `${label}: ${trimmed}` : trimmed);
                }
            }
        };
        pushText('', threat.description);
        pushText('Patient Safety Impact', threat.patientSafetyImpact);
        pushText('Risk Considerations', threat.riskConsiderations);
        return parts.join(' ');
    }

    function resetAttackTreeDetailsPanel() {
        if (!attackTreeElementDetails) return;
        if (defaultAttackTreeDetailsHtml) {
            attackTreeElementDetails.innerHTML = defaultAttackTreeDetailsHtml;
        } else {
            attackTreeElementDetails.innerHTML = '<p class="text-muted text-center"><i class="bi bi-hand-index me-2"></i>Click a node in the attack tree to view details</p>';
        }
    }
    function getModal(id) {
        const el = document.getElementById(id);
        return (el && window.bootstrap && window.bootstrap.Modal) ? new window.bootstrap.Modal(el) : null;
    }
    const detailsModal = getModal('detailsModal');
    const detailsModalEl = document.getElementById('detailsModal');
    const detailsModalContent = document.getElementById('detailsModalContent');
    const detailsModalLabel = document.getElementById('detailsModalLabel');
    const attackTreeModal = getModal('attackTreeModal');
    const attackTreeViewerContainer = document.getElementById('attackTreeViewerContainer');
    const attackTreeModalLabel = document.getElementById('attackTreeModalLabel');
    // Attack Trees tab elements
    const attackTreeSelect = document.getElementById('attackTreeSelect');
    const attackTreeToggleViewBtn = document.getElementById('attackTreeToggleViewBtn');
    const attackTreeEditMetaBtn = document.getElementById('attackTreeEditMetaBtn');
    const attackTreeGenerateBtn = document.getElementById('attackTreeGenerateBtn');
    // Removed standalone Open Viewer button; the diagram renders inline in the tab
    const attackTreeTabViewer = document.getElementById('attackTreeTabViewer');
    let attackTreeNetwork = null; // isolated vis network for the Attack Trees tab/modal
    let attackTreeViewMode = 'diagram'; // 'diagram' | 'text'
    let attackTreeAbortController = null;
    let killChainAbortController = null;
    let killChainPlayPauseHandler = null;
    const attackTreeNodeIndex = new Map(); // visId -> { treeId, node }
    const attackTreeHighlightContext = {
        treeId: null,
        treePrefix: null,
        highlightedNodes: new Map(),
        lastTargetSignature: null,
        lastTargetTreeId: null,
        lastTargetPosition: null,
        lastTargetScale: null,
    };
    let attackTreeLastFocus = null;
    // LLM panel attack tree controls
    const llmAttackTreeThreatSelect = document.getElementById('llmAttackTreeThreatSelect');
    const llmAttackTreeGenerateBtn = document.getElementById('llmAttackTreeGenerateBtn');
    const llmAttackTreeCancelBtn = document.getElementById('llmAttackTreeCancelBtn');
    const attackTreeStatus = document.getElementById('attackTreeStatus');
    // LLM panel kill chain controls
    const llmKillChainThreatSelect = document.getElementById('llmKillChainThreatSelect');
    const llmKillChainGenerateBtn = document.getElementById('llmKillChainGenerateBtn');
    const llmKillChainCancelBtn = document.getElementById('llmKillChainCancelBtn');
    const killChainStatus = document.getElementById('killChainStatus');
    const killChainThreatOptionMap = new Map();
    let attackTreeThreatSelectionId = '';
    let killChainThreatSelectionKey = '';
    // Kill Chain tab elements
    const killChainSelect = document.getElementById('killChainSelect');
    const killChainTabViewer = document.getElementById('killChainTabViewer');
    const killChainPlayPauseBtn = document.getElementById('killChainPlayPauseBtn');
    const killChainPlaybackStatus = document.getElementById('killChainPlaybackStatus');
    const killChainPrevBtn = document.getElementById('killChainPrevBtn');
    const killChainNextBtn = document.getElementById('killChainNextBtn');
    const killChainProgressBar = document.getElementById('killChainPlaybackProgress');
    const killChainProgressLabel = document.getElementById('killChainPlaybackProgressLabel');
    const killChainEditBtn = document.getElementById('killChainEditBtn');
    const killChainDeleteBtn = document.getElementById('killChainDeleteBtn');
    const sharedNetworkWrapper = document.getElementById('sharedNetworkWrapper');
    const diagramStack = document.getElementById('diagramStack');
    const diagramHostPrimary = document.getElementById('diagramHostPrimary');
    const diagramHostKillChain = document.getElementById('diagramHostKillChain');
    const diagramCardDataFlow = document.getElementById('diagramCardDataFlow');
    const diagramCardAttackTree = document.getElementById('diagramCardAttackTree');
    const detailsSidebarContent = document.getElementById('detailsSidebarContent');

    const toggleLlmPanelBtn = document.getElementById('toggleLlmPanelBtn');
    const toggleViewPanelBtn = document.getElementById('toggleViewPanelBtn');
    const toggleDetailsPanelBtn = document.getElementById('toggleDetailsPanelBtn');
    const llmPanel = document.getElementById('llmPanel');
    const visualizationPanel = document.getElementById('visualizationPanel');
    const detailsPanel = document.getElementById('detailsPanel');
    const toggleRiskOverlayBtn = document.getElementById('toggleRiskOverlayBtn');
    const riskOverlayLegend = document.getElementById('riskOverlayLegend');

    const RISK_LEVEL_VARIANTS = {
        critical: 'danger',
        high: 'danger',
        medium: 'warning',
        low: 'success',
    };

    function createRiskBadge(label) {
        if (!label) return null;
        const text = String(label).trim();
        if (!text) return null;
        const variant = RISK_LEVEL_VARIANTS[text.toLowerCase()] || 'secondary';
        const badge = document.createElement('span');
        badge.className = `badge bg-${variant} rounded-pill`;
        badge.textContent = text;
        return badge;
    }

    function formatRiskHistoryDate(value) {
        if (!value) return '\u2014';
        const parsed = new Date(value);
        if (Number.isNaN(parsed.getTime())) return String(value);
        return parsed.toLocaleString(undefined, {
            year: 'numeric',
            month: 'short',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
        });
    }

    function truncateText(text, limit = 140) {
        if (!text) return '';
        const value = String(text).trim();
        if (value.length <= limit) return value;
        return `${value.slice(0, limit).replace(/[\s.,;:]+$/, '')}...`;
    }

    function formatPlural(value, singular, plural) {
        const count = Number(value);
        if (!Number.isFinite(count)) return '';
        const absValue = Math.abs(count);
        const label = absValue === 1 ? singular : (plural || `${singular}s`);
        return `${count.toLocaleString()} ${label}`;
    }

    function formatBytes(bytes) {
        const size = Number(bytes);
        if (!Number.isFinite(size) || size <= 0) return '';
        const units = ['B', 'KB', 'MB', 'GB'];
        let unitIndex = 0;
        let value = size;
        while (value >= 1024 && unitIndex < units.length - 1) {
            value /= 1024;
            unitIndex += 1;
        }
        const precision = value >= 10 || unitIndex === 0 ? 0 : 1;
        return `${value.toFixed(precision)} ${units[unitIndex]}`;
    }

    function initPanelToggleHighlight(button, panel) {
        if (!button || !panel || !window.bootstrap || !window.bootstrap.Collapse) return;
        window.bootstrap.Collapse.getOrCreateInstance(panel, { toggle: false });
        const updateState = () => {
            const isShown = panel.classList.contains('show');
            button.classList.toggle('collapse-toggle-active', isShown);
            button.setAttribute('aria-pressed', isShown ? 'true' : 'false');
        };
        panel.addEventListener('shown.bs.collapse', updateState);
        panel.addEventListener('hidden.bs.collapse', updateState);
        updateState();
    }

    initPanelToggleHighlight(toggleLlmPanelBtn, llmPanel);
    initPanelToggleHighlight(toggleViewPanelBtn, visualizationPanel);
    initPanelToggleHighlight(toggleDetailsPanelBtn, detailsPanel);

    // Workspace views (Threat Modeling, Dashboard, Projects, Catalog)
    const appViewContainer = document.getElementById('appViewContainer');
    const viewElements = new Map([
        ['threat-model', document.getElementById('threatModelView')],
        ['dashboard', document.getElementById('dashboardView')],
        ['projects', document.getElementById('projectsView')],
        ['compliance', document.getElementById('complianceView')],
        ['catalog', document.getElementById('catalogView')],
    ]);
    const viewTriggers = document.querySelectorAll('[data-view-target]');
    const headerDashboardBtn = document.getElementById('headerDashboardBtn');
    const headerComplianceBtn = document.getElementById('headerComplianceBtn');
    const sidebarThreatViewBtn = document.getElementById('sidebarThreatViewBtn');
    const sidebarCatalogViewBtn = document.getElementById('sidebarCatalogViewBtn');
    const sidebarComplianceViewBtn = document.getElementById('sidebarComplianceViewBtn');

    // Catalog view elements
    const catalogStatusEl = document.getElementById('catalogStatus');
    const catalogSearchInput = document.getElementById('catalogSearchInput');
    const catalogCategorySelect = document.getElementById('catalogCategorySelect');
    const catalogLabelSelect = document.getElementById('catalogLabelSelect');
    const catalogSortSelect = document.getElementById('catalogSortSelect');
    const catalogResetFiltersBtn = document.getElementById('catalogResetFiltersBtn');
    const catalogResultsCount = document.getElementById('catalogResultsCount');
    const catalogThreatTableBody = document.getElementById('catalogThreatTableBody');
    const catalogDetailBody = document.getElementById('catalogDetailBody');
    const catalogTypeToggle = document.getElementById('catalogTypeToggle');
    const catalogThreatsTabBtn = document.getElementById('catalogThreatsTabBtn');
    const catalogMitigationsTabBtn = document.getElementById('catalogMitigationsTabBtn');
    const catalogVulnerabilitiesTabBtn = document.getElementById('catalogVulnerabilitiesTabBtn');
    const catalogDetailHeading = document.getElementById('catalogDetailHeading');
    const catalogIncludeMitreAttackToggle = document.getElementById('catalogIncludeMitreAttackToggle');
    const catalogIncludeMitreD3fendToggle = document.getElementById('catalogIncludeMitreD3fendToggle');
    const catalogSourceSummary = document.getElementById('catalogSourceSummary');
    const catalogSourceSummaryBadges = document.getElementById('catalogSourceSummaryBadges');
    const catalogSourceSummaryNote = document.getElementById('catalogSourceSummaryNote');

    // Dashboard view elements
    const dashboardRefreshBtn = document.getElementById('dashboardRefreshBtn');
    const dashboardStatusEl = document.getElementById('dashboardStatus');
    const dashboardTotals = {
        totalProjects: document.getElementById('dashboardTotalProjects'),
        totalThreats: document.getElementById('dashboardTotalThreats'),
        averageThreats: document.getElementById('dashboardAverageThreats'),
        projectsWithThreats: document.getElementById('dashboardProjectsWithThreats'),
        uniqueCategories: document.getElementById('dashboardUniqueCategories'),
        latestUpdate: document.getElementById('dashboardLatestUpdate'),
        latestUpdateHint: document.getElementById('dashboardLatestUpdateHint'),
    };
    const dashboardCategoriesList = document.getElementById('dashboardCategories');
    const dashboardCategoriesEmpty = document.getElementById('dashboardCategoriesEmpty');
    const dashboardSeveritiesList = document.getElementById('dashboardSeverities');
    const dashboardSeveritiesEmpty = document.getElementById('dashboardSeveritiesEmpty');
    const dashboardProjectsBody = document.getElementById('dashboardProjectsBody');
    const dashboardRiskTrendFigure = document.getElementById('dashboardRiskTrendFigure');
    const dashboardRiskTrendCanvas = document.getElementById('dashboardRiskTrendChart');
    const dashboardRiskTrendLegend = document.getElementById('dashboardRiskTrendLegend');
    const dashboardRiskTrendEmpty = document.getElementById('dashboardRiskTrendEmpty');
    const dashboardRiskTrendSummary = document.getElementById('dashboardRiskTrendSummary');
    const dashboardRiskTrendCaption = document.getElementById('dashboardRiskTrendCaption');

    // Projects view elements
    const projectsRefreshBtn = document.getElementById('projectsRefreshBtn');
    const projectsStatusEl = document.getElementById('projectsStatus');
    const projectsListContainer = document.getElementById('projectsListContainer');
    const projectsStorageLabel = document.getElementById('projectsStorageLabel');
    const projectVersionsModal = getModal('projectVersionsModal');
    const projectVersionsModalEl = document.getElementById('projectVersionsModal');
    const projectVersionsTitle = document.getElementById('projectVersionsTitle');
    const projectVersionsTableBody = document.getElementById('projectVersionsTableBody');
    const projectVersionsEmpty = document.getElementById('projectVersionsEmpty');
    const projectReportsModal = getModal('projectReportsModal');
    const projectReportsModalEl = document.getElementById('projectReportsModal');
    const projectReportsTitle = document.getElementById('projectReportsTitle');
    const projectReportsList = document.getElementById('projectReportsList');
    const projectReportsEmpty = document.getElementById('projectReportsEmpty');
    const projectComparisonList = document.getElementById('projectComparisonList');
    const projectComparisonEmpty = document.getElementById('projectComparisonEmpty');

    // Compliance view elements
    const complianceStatusEl = document.getElementById('complianceStatus');
    const complianceHeatmap = document.getElementById('complianceHeatmap');
    const complianceTableBody = document.getElementById('complianceTableBody');
    const complianceRegulationSelect = document.getElementById('complianceRegulationSelect');
    const complianceMaturitySelect = document.getElementById('complianceMaturitySelect');
    const complianceTagSelect = document.getElementById('complianceTagSelect');
    const complianceTypeSelect = document.getElementById('complianceTypeSelect');
    const complianceRefreshBtn = document.getElementById('complianceRefreshBtn');
    const complianceSaveBtn = document.getElementById('complianceSaveBtn');
    const complianceSaveBtnText = document.getElementById('complianceSaveBtnText');
    const complianceExportCsvBtn = document.getElementById('complianceExportCsvBtn');
    const complianceResetFiltersBtn = document.getElementById('complianceResetFiltersBtn');
    const complianceProjectSummary = document.getElementById('complianceProjectSummary');
    const complianceCoverageSummary = document.getElementById('complianceCoverageSummary');
    const complianceResultsCount = document.getElementById('complianceResultsCount');
    const complianceMappingRunBtn = document.getElementById('complianceMappingRunBtn');
    const complianceMappingBtnText = document.getElementById('complianceMappingBtnText');
    const complianceMappingStatus = document.getElementById('complianceMappingStatus');
    const complianceMappingResult = document.getElementById('complianceMappingResult');
    const complianceMappingGeneratedAt = document.getElementById('complianceMappingGeneratedAt');
    const complianceMappingSummary = document.getElementById('complianceMappingSummary');
    const complianceMappingSuggestions = document.getElementById('complianceMappingSuggestions');
    const complianceMappingUnresolved = document.getElementById('complianceMappingUnresolved');
    const complianceManualMappingBtn = document.getElementById('complianceManualMappingBtn');
    const complianceManualMappingModal = getModal('complianceManualMappingModal');
    const complianceManualMappingModalEl = document.getElementById('complianceManualMappingModal');
    const complianceManualMappingForm = document.getElementById('complianceManualMappingForm');
    const complianceManualMappingAlert = document.getElementById('complianceManualMappingAlert');
    const complianceManualMappingDeleteBtn = document.getElementById('complianceManualMappingDeleteBtn');
    let manualMappingDeleteContext = null;
    const manualMappingRegulationIdInput = document.getElementById('manualMappingRegulationId');
    const manualMappingSectionIdInput = document.getElementById('manualMappingSectionId');
    const manualMappingRequirementIdInput = document.getElementById('manualMappingRequirementId');
    const manualMappingRequirementLabelInput = document.getElementById('manualMappingRequirementLabel');
    const manualMappingRequirementTypeInput = document.getElementById('manualMappingRequirementType');
    const manualMappingConfidenceInput = document.getElementById('manualMappingConfidence');
    const manualMappingReferenceNameInput = document.getElementById('manualMappingReferenceName');
    const manualMappingReferenceIdInput = document.getElementById('manualMappingReferenceId');
    const manualMappingReferenceTypeInput = document.getElementById('manualMappingReferenceType');
    const manualMappingReferenceStatusInput = document.getElementById('manualMappingReferenceStatus');
    const manualMappingMitigationRequirementIdInput = document.getElementById('manualMappingMitigationRequirementId');
    const manualMappingEvidenceInput = document.getElementById('manualMappingReferenceEvidence');
    const manualMappingNotesInput = document.getElementById('manualMappingReferenceNotes');
    const manualMappingSummaryInput = document.getElementById('manualMappingSummary');
    const manualMappingOverallStatusInput = document.getElementById('manualMappingOverallStatus');
    const manualMappingEntryKeyInput = document.getElementById('manualMappingEntryKey');
    const manualMappingEntryManualInput = document.getElementById('manualMappingEntryManual');
    const complianceManualMappingModalLabel = document.getElementById('complianceManualMappingModalLabel');
    const manualMappingRegulationOptionsList = document.getElementById('manualMappingRegulationOptions');
    const manualMappingSectionOptionsList = document.getElementById('manualMappingSectionOptions');
    const manualMappingRequirementOptionsList = document.getElementById('manualMappingRequirementOptions');
    const manualMappingRequirementLabelOptionsList = document.getElementById('manualMappingRequirementLabelOptions');
    const manualMappingReferenceNameOptionsList = document.getElementById('manualMappingReferenceNameOptions');
    const manualMappingReferenceIdOptionsList = document.getElementById('manualMappingReferenceIdOptions');
    const manualMappingMitigationRequirementOptionsList = document.getElementById('manualMappingMitigationRequirementOptions');
    const complianceExpertRunBtn = document.getElementById('complianceExpertRunBtn');
    const complianceExpertBtnText = document.getElementById('complianceExpertBtnText');
    const complianceExpertStatus = document.getElementById('complianceExpertStatus');
    const complianceExpertResult = document.getElementById('complianceExpertResult');
    const complianceExpertGeneratedAt = document.getElementById('complianceExpertGeneratedAt');
    const complianceExpertSummary = document.getElementById('complianceExpertSummary');
    const complianceExpertOverall = document.getElementById('complianceExpertOverall');
    const complianceExpertCoverage = document.getElementById('complianceExpertCoverage');
    const complianceExpertStrengths = document.getElementById('complianceExpertStrengths');
    const complianceExpertGaps = document.getElementById('complianceExpertGaps');
    const complianceExpertRecommendations = document.getElementById('complianceExpertRecommendations');
    const complianceExpertNextSteps = document.getElementById('complianceExpertNextSteps');
    const copyPromptBtnCompliance = document.getElementById('copyPromptBtnCompliance');
    const sendClipboardBtnCompliance = document.getElementById('sendClipboardBtnCompliance');
    const guidedHelpCompliance = document.getElementById('guidedHelpCompliance');
    const complianceIecTypeFilterGroup = document.getElementById('complianceIecTypeFilterGroup');
    const complianceIecTypeCheckboxes = complianceIecTypeFilterGroup
        ? Array.from(
            complianceIecTypeFilterGroup.querySelectorAll('input[type="checkbox"][data-iec-type]'),
        )
        : [];

    const complianceUtils = (window.medicalarrow && window.medicalarrow.complianceUtils) || null;
    const normaliseComplianceText = (value) => {
        if (value == null) return '';
        if (typeof value === 'string') return value.trim();
        return String(value).trim();
    };
    const normaliseComplianceKey = (value) => normaliseComplianceText(value).toLowerCase();
    const complianceProjectKey = (project) => {
        if (!project) return '';
        if (typeof project === 'string') return normaliseComplianceKey(project);
        if (typeof project === 'object') {
            const identifier = project.project || project.name || project.id || '';
            return normaliseComplianceKey(identifier);
        }
        return normaliseComplianceKey(project);
    };
    const cloneJson = (value) => {
        if (value == null) return value;
        try {
            if (typeof window !== 'undefined' && typeof window.structuredClone === 'function') {
                return window.structuredClone(value);
            }
        } catch (_) { /* ignore */ }
        try {
            return JSON.parse(JSON.stringify(value));
        } catch (_) {
            return value;
        }
    };
    const stableJsonStringify = (value) => {
        const seen = new WeakSet();
        const serialise = (input) => {
            if (input === null || typeof input !== 'object') {
                if (typeof input === 'string') return JSON.stringify(input);
                if (typeof input === 'number' || typeof input === 'boolean') {
                    return JSON.stringify(input);
                }
                if (input === undefined) return 'null';
                return JSON.stringify(input);
            }
            if (seen.has(input)) return 'null';
            seen.add(input);
            if (Array.isArray(input)) {
                return `[${input.map(item => serialise(item)).join(',')}]`;
            }
            const keys = Object.keys(input).sort();
            const entries = keys.map(key => `${JSON.stringify(key)}:${serialise(input[key])}`);
            return `{${entries.join(',')}}`;
        };
        try {
            return serialise(value);
        } catch (_) {
            return '';
        }
    };
    const complianceMappingEntryKey = (entry) => {
        if (!entry || typeof entry !== 'object') return '';
        return stableJsonStringify(entry) || '';
    };
    const complianceState = {
        viewModel: null,
        filteredEntries: [],
        counts: { total: 0, matched: 0, implemented: 0 },
        filters: { regulation: '', maturity: '', tag: '', type: 'all', iecExcludedTypes: [] },
        fetchedAt: 0,
        project: null,
        rawPayload: null,
        guidedPrompt: null,
        mappingResult: null,
        mappingDirty: false,
        rawBaseline: null,
    };
    const manualMappingCaches = {
        regulations: new Map(),
        sectionsByReg: new Map(),
        requirementsByReg: new Map(),
        requirementsByRegSection: new Map(),
        requirementIndex: new Map(),
        referenceNames: [],
        referenceIds: [],
        mitigationRequirementIds: [],
    };
    let complianceLoading = false;
    let complianceMappingSaving = false;
    const COMPLIANCE_CACHE_MS = 60000;
    const projectReportsHistoryChartContainer = document.getElementById('projectReportsHistoryChartContainer');
    const projectReportsHistoryChartCanvas = document.getElementById('projectReportsHistoryChart');
    const projectReportsHistoryLegend = document.getElementById('projectReportsHistoryLegend');
    const projectTemplateModal = getModal('projectTemplateModal');
    const projectTemplateModalEl = document.getElementById('projectTemplateModal');
    const projectTemplateTitle = document.getElementById('projectTemplateTitle');
    const projectTemplateInfo = document.getElementById('projectTemplateInfo');
    const projectTemplateDownloads = document.getElementById('projectTemplateDownloads');
    const projectTemplateForm = document.getElementById('projectTemplateForm');
    const projectTemplateInput = document.getElementById('projectTemplateInput');
    const projectTemplateSaveBtn = document.getElementById('projectTemplateSaveBtn');
    const projectTemplateError = document.getElementById('projectTemplateError');
    const projectArchiveModal = getModal('projectArchiveModal');
    const projectModelModal = getModal('projectModelModal');
    const projectArchiveForm = document.getElementById('projectArchiveForm');
    const projectArchiveInput = document.getElementById('projectArchiveInput');
    const projectModelForm = document.getElementById('projectModelForm');
    const projectModelInput = document.getElementById('projectModelInput');
    const projectRenameModal = getModal('projectRenameModal');
    const projectRenameModalEl = document.getElementById('projectRenameModal');
    const projectRenameForm = document.getElementById('projectRenameForm');
    const projectRenameDisplayInput = document.getElementById('projectRenameDisplay');
    const projectRenameNameInput = document.getElementById('projectRenameName');
    const projectRenameStatus = document.getElementById('projectRenameStatus');
    const projectRenameSaveBtn = document.getElementById('projectRenameSaveBtn');
    const sampleGalleryBtn = document.getElementById('sampleGalleryBtn');
    const sampleGalleryModal = getModal('sampleGalleryModal');
    const sampleGalleryModalEl = document.getElementById('sampleGalleryModal');
    const sampleGalleryRefreshBtn = document.getElementById('sampleGalleryRefreshBtn');
    const sampleGalleryStatus = document.getElementById('sampleGalleryStatus');
    const sampleGalleryError = document.getElementById('sampleGalleryError');
    const sampleGalleryEmpty = document.getElementById('sampleGalleryEmpty');
    const sampleGalleryList = document.getElementById('sampleGalleryList');

    const viewState = {
        current: 'threat-model',
        dashboardLoaded: false,
        projectsLoaded: false,
        catalogLoaded: false,
        complianceLoaded: false,
        dashboardBusy: false,
        projectsBusy: false,
        catalogBusy: false,
        complianceBusy: false,
        activeCatalogTab: 'threats',
    };
    const catalogSourcePreferences = {
        mitreAttack: false,
        mitreD3fend: false,
    };
    const catalogCaches = {
        threats: {
            items: [],
            filtered: [],
            categories: [],
            labels: [],
            detailCache: new Map(),
            selectedId: '',
            loaded: false,
        },
        mitigations: {
            items: [],
            filtered: [],
            categories: [],
            labels: [],
            detailCache: new Map(),
            selectedId: '',
            loaded: false,
        },
        vulnerabilities: {
            items: [],
            filtered: [],
            categories: [],
            labels: [],
            detailCache: new Map(),
            selectedId: '',
            loaded: false,
        },
    };
    let catalogFilterTimer = null;
    let activeVersionsProject = '';
    let activeReportsProject = '';
    let projectReportsChartController = null;
    let dashboardRiskTrendController = null;
    let riskHistoryHelpersPromise = null;
    let activeTemplateProject = '';
    let activeRenameProject = { name: '', identifier: '', display: '' };
    let sampleGalleryCache = { items: [], fetchedAt: 0 };
    let sampleGalleryLoading = false;

    function getActiveCatalogTab() {
        const tab = viewState.activeCatalogTab;
        return tab === 'mitigations' || tab === 'vulnerabilities' ? tab : 'threats';
    }

    function getCatalogState(tab) {
        const key = tab === 'mitigations'
            ? 'mitigations'
            : tab === 'vulnerabilities'
                ? 'vulnerabilities'
                : tab === 'threats'
                    ? 'threats'
                    : getActiveCatalogTab();
        return catalogCaches[key];
    }

    function getCatalogLabels(tab) {
        const key = tab === 'mitigations'
            ? 'mitigations'
            : tab === 'vulnerabilities'
                ? 'vulnerabilities'
                : tab === 'threats'
                    ? 'threats'
                    : getActiveCatalogTab();
        if (key === 'mitigations') {
            return { singular: 'mitigation', plural: 'mitigations' };
        }
        if (key === 'vulnerabilities') {
            return { singular: 'vulnerability', plural: 'vulnerabilities' };
        }
        return { singular: 'threat', plural: 'threats' };
    }

    function isCatalogDatasetEnabled(dataset) {
        const value = (dataset == null ? '' : String(dataset)).trim().toLowerCase();
        if (!catalogSourcePreferences.mitreAttack && value === 'mitre-attack') {
            return false;
        }
        if (!catalogSourcePreferences.mitreD3fend && value === 'mitre-d3fend') {
            return false;
        }
        return true;
    }

    function renderCatalogSourceSummary() {
        if (!catalogSourceSummaryBadges) return;
        catalogSourceSummaryBadges.textContent = '';

        const createBadge = (label, className) => {
            const badge = document.createElement('span');
            badge.className = `catalog-source-badge ${className}`;
            badge.textContent = label;
            catalogSourceSummaryBadges.appendChild(badge);
        };

        createBadge('EMB3D', 'catalog-source-badge-emb3d');
        if (catalogSourcePreferences.mitreAttack) {
            createBadge('MITRE ATT&CK', 'catalog-source-badge-attack');
        }
        if (catalogSourcePreferences.mitreD3fend) {
            createBadge('MITRE D3FEND', 'catalog-source-badge-d3fend');
        }

        if (catalogSourceSummaryNote) {
            const mitreDatasets = [];
            if (catalogSourcePreferences.mitreAttack) mitreDatasets.push('MITRE ATT&CK');
            if (catalogSourcePreferences.mitreD3fend) mitreDatasets.push('MITRE D3FEND');

            let noteText = 'Enable MITRE datasets when you need broader coverage.';
            if (mitreDatasets.length === 1) {
                noteText = `${mitreDatasets[0]} entries are enabled for broader coverage.`;
            } else if (mitreDatasets.length === 2) {
                noteText = `${mitreDatasets[0]} and ${mitreDatasets[1]} entries are enabled for broader coverage.`;
            }

            catalogSourceSummaryNote.textContent = noteText;
            catalogSourceSummaryNote.classList.toggle('visually-hidden', noteText.trim().length === 0);
        }
    }

    function updateCatalogToggleButtons() {
        const active = getActiveCatalogTab();
        if (catalogThreatsTabBtn) {
            catalogThreatsTabBtn.classList.toggle('btn-primary', active === 'threats');
            catalogThreatsTabBtn.classList.toggle('btn-outline-secondary', active !== 'threats');
            catalogThreatsTabBtn.setAttribute('aria-pressed', active === 'threats' ? 'true' : 'false');
        }
        if (catalogMitigationsTabBtn) {
            catalogMitigationsTabBtn.classList.toggle('btn-primary', active === 'mitigations');
            catalogMitigationsTabBtn.classList.toggle('btn-outline-secondary', active !== 'mitigations');
            catalogMitigationsTabBtn.setAttribute('aria-pressed', active === 'mitigations' ? 'true' : 'false');
        }
        if (catalogVulnerabilitiesTabBtn) {
            catalogVulnerabilitiesTabBtn.classList.toggle('btn-primary', active === 'vulnerabilities');
            catalogVulnerabilitiesTabBtn.classList.toggle('btn-outline-secondary', active !== 'vulnerabilities');
            catalogVulnerabilitiesTabBtn.setAttribute('aria-pressed', active === 'vulnerabilities' ? 'true' : 'false');
        }
    }

    function updateCatalogDetailHeading(kind) {
        if (!catalogDetailHeading) return;
        const tab = kind === 'mitigation'
            ? 'mitigations'
            : kind === 'vulnerability'
                ? 'vulnerabilities'
                : kind === 'threat'
                    ? 'threats'
                    : getActiveCatalogTab();
        if (tab === 'mitigations') {
            catalogDetailHeading.textContent = 'Mitigation Details';
        } else if (tab === 'vulnerabilities') {
            catalogDetailHeading.textContent = 'Vulnerability Details';
        } else {
            catalogDetailHeading.textContent = 'Threat Details';
        }
    }

    function updateViewTriggers(activeView) {
        if (!viewTriggers) return;
        viewTriggers.forEach(trigger => {
            if (!trigger) return;
            const target = trigger.getAttribute('data-view-target');
            if (!target) return;
            const isActive = target === activeView;
            trigger.classList.toggle('active', isActive);
            trigger.setAttribute('aria-pressed', isActive ? 'true' : 'false');
        });
        if (sidebarThreatViewBtn) {
            sidebarThreatViewBtn.classList.toggle('btn-primary', activeView === 'threat-model');
            sidebarThreatViewBtn.classList.toggle('btn-outline-secondary', activeView !== 'threat-model');
        }
        if (sidebarCatalogViewBtn) {
            sidebarCatalogViewBtn.classList.toggle('btn-primary', activeView === 'catalog');
            sidebarCatalogViewBtn.classList.toggle('btn-outline-secondary', activeView !== 'catalog');
        }
        if (sidebarComplianceViewBtn) {
            sidebarComplianceViewBtn.classList.toggle('btn-primary', activeView === 'compliance');
            sidebarComplianceViewBtn.classList.toggle('btn-outline-secondary', activeView !== 'compliance');
        }
        if (headerDashboardBtn) {
            headerDashboardBtn.classList.toggle('btn-primary', activeView === 'dashboard');
            headerDashboardBtn.classList.toggle('btn-outline-primary', activeView !== 'dashboard');
        }
        if (headerComplianceBtn) {
            headerComplianceBtn.classList.toggle('btn-primary', activeView === 'compliance');
            headerComplianceBtn.classList.toggle('btn-outline-primary', activeView !== 'compliance');
        }
        if (activeView === 'catalog') {
            updateCatalogToggleButtons();
            updateCatalogDetailHeading();
        }
    }

    function setDashboardStatus(message, tone = 'info') {
        if (!dashboardStatusEl) return;
        const classes = ['alert-info', 'alert-success', 'alert-warning', 'alert-danger'];
        dashboardStatusEl.classList.add('alert');
        classes.forEach(cls => dashboardStatusEl.classList.remove(cls));
        if (!message) {
            dashboardStatusEl.classList.add('d-none');
            dashboardStatusEl.textContent = '';
            return;
        }
        const toneClass = tone === 'success' ? 'alert-success'
            : tone === 'danger' ? 'alert-danger'
                : tone === 'warning' ? 'alert-warning' : 'alert-info';
        dashboardStatusEl.classList.remove('d-none');
        dashboardStatusEl.classList.add(toneClass);
        dashboardStatusEl.textContent = message;
    }

    function updateDashboardRiskTrendSummary(projectCount, reportCount) {
        if (!dashboardRiskTrendSummary) return;
        const projectValue = Number(projectCount);
        const reportValue = Number(reportCount);
        const hasProjects = Number.isFinite(projectValue) && projectValue > 0;
        const hasReports = Number.isFinite(reportValue) && reportValue > 0;
        if (!hasProjects && !hasReports) {
            dashboardRiskTrendSummary.textContent = 'No risk evaluations recorded yet.';
            return;
        }
        const parts = [];
        if (hasProjects) parts.push(formatPlural(projectValue, 'project'));
        if (hasReports) parts.push(formatPlural(reportValue, 'evaluation'));
        dashboardRiskTrendSummary.textContent = parts.join(' \u2022 ') || 'No risk evaluations recorded yet.';
    }

    function updateDashboardRiskTrendCaption(projectCount, reportCount) {
        if (!dashboardRiskTrendCaption) return;
        const projectValue = Number(projectCount);
        const reportValue = Number(reportCount);
        if (!Number.isFinite(reportValue) || reportValue <= 0) {
            dashboardRiskTrendCaption.textContent = 'Risk evaluations will appear here after running assessments.';
            return;
        }
        const projectsLabel = formatPlural(Number.isFinite(projectValue) && projectValue > 0 ? projectValue : 0, 'project');
        const reportsLabel = formatPlural(reportValue, 'evaluation');
        dashboardRiskTrendCaption.textContent = `Line chart showing ${reportsLabel} across ${projectsLabel}.`;
    }

    function resetDashboardTrendChart() {
        if (dashboardRiskTrendController && typeof dashboardRiskTrendController.destroy === 'function') {
            dashboardRiskTrendController.destroy();
        }
        dashboardRiskTrendController = null;
        if (dashboardRiskTrendLegend) dashboardRiskTrendLegend.innerHTML = '';
        if (dashboardRiskTrendFigure) dashboardRiskTrendFigure.classList.add('d-none');
        if (dashboardRiskTrendEmpty) dashboardRiskTrendEmpty.classList.remove('d-none');
        updateDashboardRiskTrendSummary(0, 0);
        updateDashboardRiskTrendCaption(0, 0);
    }

    async function refreshDashboardTrendChart(entries, meta = {}) {
        const list = Array.isArray(entries) ? entries.filter(item => item) : [];
        const projectsFromMeta = Number(meta && meta.projectCount);
        const reportsFromMeta = Number(meta && meta.totalReports);
        const uniqueProjects = new Set();
        list.forEach((item) => {
            if (!item) return;
            const label = item.projectDisplayName || item.projectName;
            if (label) uniqueProjects.add(label);
        });
        const resolvedProjectCount = Number.isFinite(projectsFromMeta) && projectsFromMeta >= 0
            ? projectsFromMeta
            : uniqueProjects.size;
        const resolvedReportCount = Number.isFinite(reportsFromMeta) && reportsFromMeta >= 0
            ? reportsFromMeta
            : list.length;

        updateDashboardRiskTrendSummary(resolvedProjectCount, resolvedReportCount);
        updateDashboardRiskTrendCaption(resolvedProjectCount, resolvedReportCount);

        if (!dashboardRiskTrendCanvas || !dashboardRiskTrendFigure) {
            return;
        }
        if (!list.length) {
            resetDashboardTrendChart();
            updateDashboardRiskTrendSummary(resolvedProjectCount, resolvedReportCount);
            updateDashboardRiskTrendCaption(resolvedProjectCount, resolvedReportCount);
            return;
        }
        try {
            const helpers = await loadRiskHistoryHelpers();
            if (!helpers || typeof helpers.createRiskHistoryChart !== 'function') {
                resetDashboardTrendChart();
                updateDashboardRiskTrendSummary(resolvedProjectCount, resolvedReportCount);
                updateDashboardRiskTrendCaption(resolvedProjectCount, resolvedReportCount);
                return;
            }
            const decorated = list.map((entry) => {
                const clone = Object.assign({}, entry || {});
                const projectLabel = clone.projectDisplayName || clone.projectName;
                if (projectLabel) {
                    const baseLabel = clone.reportName || clone.reportId || 'Risk evaluation';
                    clone.reportName = `${projectLabel} \u2022 ${baseLabel}`;
                }
                return clone;
            });
            if (!dashboardRiskTrendController) {
                dashboardRiskTrendController = helpers.createRiskHistoryChart(dashboardRiskTrendCanvas, {
                    legendEl: dashboardRiskTrendLegend,
                });
            }
            dashboardRiskTrendController.update(decorated);
            if (dashboardRiskTrendFigure) dashboardRiskTrendFigure.classList.remove('d-none');
            if (dashboardRiskTrendEmpty) dashboardRiskTrendEmpty.classList.add('d-none');
        } catch (err) {
            resetDashboardTrendChart();
            updateDashboardRiskTrendSummary(resolvedProjectCount, resolvedReportCount);
            updateDashboardRiskTrendCaption(resolvedProjectCount, resolvedReportCount);
        }
    }

    function setProjectsStatus(message, tone = 'info') {
        if (!projectsStatusEl) return;
        const classes = ['alert-info', 'alert-success', 'alert-warning', 'alert-danger'];
        projectsStatusEl.classList.add('alert');
        classes.forEach(cls => projectsStatusEl.classList.remove(cls));
        if (!message) {
            projectsStatusEl.classList.add('d-none');
            projectsStatusEl.textContent = '';
            return;
        }
        const toneClass = tone === 'success' ? 'alert-success'
            : tone === 'danger' ? 'alert-danger'
                : tone === 'warning' ? 'alert-warning' : 'alert-info';
        projectsStatusEl.classList.remove('d-none');
        projectsStatusEl.classList.add(toneClass);
        projectsStatusEl.textContent = message;
    }

    function setCatalogStatus(message, tone = 'info') {
        if (!catalogStatusEl) return;
        const classes = ['alert-info', 'alert-success', 'alert-warning', 'alert-danger'];
        catalogStatusEl.classList.add('alert');
        classes.forEach(cls => catalogStatusEl.classList.remove(cls));
        if (!message) {
            catalogStatusEl.classList.add('d-none');
            catalogStatusEl.textContent = '';
            return;
        }
        const toneClass = tone === 'success' ? 'alert-success'
            : tone === 'danger' ? 'alert-danger'
                : tone === 'warning' ? 'alert-warning' : 'alert-info';
        catalogStatusEl.classList.remove('d-none');
        catalogStatusEl.classList.add(toneClass);
        catalogStatusEl.textContent = message;
    }

    function setComplianceStatus(message, tone = 'info') {
        if (!complianceStatusEl) return;
        const classes = ['alert-info', 'alert-success', 'alert-warning', 'alert-danger'];
        complianceStatusEl.classList.add('alert');
        classes.forEach(cls => complianceStatusEl.classList.remove(cls));
        if (!message) {
            complianceStatusEl.classList.add('d-none');
            complianceStatusEl.textContent = '';
            return;
        }
        const toneClass = tone === 'success' ? 'alert-success'
            : tone === 'danger' ? 'alert-danger'
                : tone === 'warning' ? 'alert-warning' : 'alert-info';
        complianceStatusEl.classList.remove('d-none');
        complianceStatusEl.classList.add(toneClass);
        complianceStatusEl.textContent = message;
    }

    function setComplianceExpertStatus(message, tone = 'info') {
        if (!complianceExpertStatus) return;
        const classes = ['alert-info', 'alert-success', 'alert-warning', 'alert-danger'];
        complianceExpertStatus.classList.add('alert');
        classes.forEach(cls => complianceExpertStatus.classList.remove(cls));
        if (!message) {
            complianceExpertStatus.classList.add('d-none');
            complianceExpertStatus.textContent = '';
            return;
        }
        const toneClass = tone === 'success' ? 'alert-success'
            : tone === 'danger' ? 'alert-danger'
                : tone === 'warning' ? 'alert-warning' : 'alert-info';
        complianceExpertStatus.classList.remove('d-none');
        complianceExpertStatus.classList.add(toneClass);
        complianceExpertStatus.textContent = message;
    }

    function resolveComplianceProjectName() {
        try {
            if (typeof window !== 'undefined' && window.currentProjectName) {
                const value = String(window.currentProjectName || '').trim();
                if (value) return value;
            }
        } catch (_) { /* ignore */ }
        try {
            const stored = sessionStorage.getItem('activeProjectContext') || '';
            if (stored) return stored.trim();
        } catch (_) { /* ignore */ }
        return '';
    }

    function formatPercent(value) {
        if (!Number.isFinite(value)) return '0%';
        return Math.abs(value % 1) < 0.05 ? `${Math.round(value)}%` : `${value.toFixed(1)}%`;
    }

    function complianceLevelBadgeClass(value) {
        if (!value) return 'bg-secondary';
        const text = String(value).trim().toLowerCase();
        if (text === 'high' || text === 'strong' || text === 'good') return 'bg-success';
        if (text === 'moderate' || text === 'medium' || text === 'partial') return 'bg-warning text-dark';
        if (text === 'low' || text === 'poor' || text === 'critical') return 'bg-danger';
        if (text === 'unknown') return 'bg-secondary';
        return 'bg-primary';
    }

    function priorityBadgeClass(value) {
        if (!value) return 'bg-secondary';
        const text = String(value).trim().toLowerCase();
        if (text === 'high' || text === 'urgent' || text === 'critical') return 'bg-danger';
        if (text === 'medium' || text === 'moderate') return 'bg-warning text-dark';
        if (text === 'low' || text === 'minor') return 'bg-success';
        return 'bg-secondary';
    }

    function complianceCoveragePercent(matched, total) {
        const totalNum = Number(total);
        const matchedNum = Number(matched);
        if (!Number.isFinite(totalNum) || totalNum <= 0) return 0;
        if (!Number.isFinite(matchedNum) || matchedNum < 0) return 0;
        return Math.round(((matchedNum / totalNum) * 100) * 10) / 10;
    }

    function summariseCoverageBucket(bucket) {
        const source = bucket && typeof bucket === 'object' ? bucket : {};
        return {
            total: Number(source.total) || 0,
            matched: Number(source.matched) || 0,
            implemented: Number(source.implemented) || 0,
        };
    }

    function summariseRegulationsCoverage(regulations) {
        const summary = [];
        const overall = {
            total: 0,
            matched: 0,
            implemented: 0,
            matchedPercent: 0,
            implementedPercent: 0,
        };
        (Array.isArray(regulations) ? regulations : []).forEach((reg) => {
            if (!reg || typeof reg !== 'object') return;
            const metrics = reg.metrics && typeof reg.metrics === 'object' ? reg.metrics : {};
            const threatCounts = summariseCoverageBucket(metrics.threats);
            const mitigationCounts = summariseCoverageBucket(metrics.mitigations);
            const processCounts = summariseCoverageBucket(metrics.processes);
            const categoryText = (reg.category || reg.domain || '').toString().trim().toLowerCase();
            const domain = categoryText === 'technical' ? 'technical' : 'regulatory';
            const total = domain === 'technical'
                ? mitigationCounts.total
                : threatCounts.total + mitigationCounts.total + processCounts.total;
            const matched = domain === 'technical'
                ? mitigationCounts.matched
                : threatCounts.matched + mitigationCounts.matched + processCounts.matched;
            const implemented = domain === 'technical'
                ? mitigationCounts.implemented
                : threatCounts.implemented + mitigationCounts.implemented + processCounts.implemented;
            overall.total += total;
            overall.matched += matched;
            overall.implemented += implemented;
            summary.push({
                id: reg.id || null,
                name: reg.name || null,
                shortName: reg.shortName || null,
                total,
                matched,
                implemented,
                matchedPercent: complianceCoveragePercent(matched, total),
                implementedPercent: complianceCoveragePercent(implemented, total),
                threats: threatCounts,
                mitigations: mitigationCounts,
                processes: processCounts,
                domain,
                category: reg.category || reg.domain || null,
            });
        });
        overall.matchedPercent = complianceCoveragePercent(overall.matched, overall.total);
        overall.implementedPercent = complianceCoveragePercent(overall.implemented, overall.total);
        return { summary, overall };
    }

    function serialiseComplianceMappingList(items) {
        const result = [];
        (Array.isArray(items) ? items : []).forEach((item) => {
            if (!item || typeof item !== 'object') return;
            const entry = {
                id: Object.prototype.hasOwnProperty.call(item, 'id') ? item.id : undefined,
                label: Object.prototype.hasOwnProperty.call(item, 'label') ? item.label : undefined,
                description: Object.prototype.hasOwnProperty.call(item, 'description') ? item.description : undefined,
                matched: Boolean(item.matched),
                implemented: Boolean(item.implemented),
            };
            if (Array.isArray(item.maturity) && item.maturity.length) entry.maturity = item.maturity;
            if (Array.isArray(item.tags) && item.tags.length) entry.tags = item.tags;
            if (item.notes) entry.notes = item.notes;
            const matches = [];
            if (Array.isArray(item.matches)) {
                item.matches.forEach((match) => {
                    if (!match || typeof match !== 'object') return;
                    matches.push({
                        projectThreatId: match.projectThreatId,
                        projectThreatName: match.projectThreatName,
                        implemented: Boolean(match.implemented),
                    });
                });
            }
            if (matches.length) entry.matches = matches;
            result.push(entry);
        });
        return result;
    }

    function serialiseRegulationsForGuided(regulations) {
        const serialised = [];
        (Array.isArray(regulations) ? regulations : []).forEach((reg) => {
            if (!reg || typeof reg !== 'object') return;
            const sections = [];
            if (Array.isArray(reg.sections)) {
                reg.sections.forEach((section) => {
                    if (!section || typeof section !== 'object') return;
                    const threatMappings = serialiseComplianceMappingList(section.threatMappings || section.threats);
                    const mitigationMappings = serialiseComplianceMappingList(section.mitigationMappings || section.mitigations);
                    const processMappings = serialiseComplianceMappingList(section.processMappings || section.processes);
                    sections.push({
                        id: section.id,
                        title: section.title,
                        citation: section.citation,
                        summary: section.summary,
                        metrics: section.metrics,
                        threatMappings,
                        mitigationMappings,
                        processMappings,
                    });
                });
            }
            serialised.push({
                id: reg.id,
                name: reg.name,
                shortName: reg.shortName,
                description: reg.description,
                metrics: reg.metrics,
                sections,
            });
        });
        return serialised;
    }

    function buildComplianceGuidedPayload(rawPayload, filters = {}) {
        const payload = rawPayload && typeof rawPayload === 'object' ? rawPayload : {};
        const regulations = Array.isArray(payload.regulations) ? payload.regulations : [];
        const serialisedRegulations = serialiseRegulationsForGuided(regulations);
        const coverage = summariseRegulationsCoverage(regulations);
        const result = {
            project: payload.project || null,
            coverage: {
                overall: coverage.overall,
                regulations: coverage.summary,
            },
            regulations: serialisedRegulations,
        };
        const filterId = filters && typeof filters.regulation === 'string' ? filters.regulation.trim() : '';
        if (filterId) {
            result.requestedRegulations = [filterId];
        }
        return result;
    }

    const COMPLIANCE_GUIDED_PROMPT_FALLBACK = `You are a senior regulatory compliance specialist focused on medical device cybersecurity. Evaluate the provided JSON summarising project coverage across the FDA Cybersecurity Design Recommendations (Appendix 1) and IEC/TR 60601-4-5 foundational requirements. Fields labelled 'matched' or 'implemented' indicate whether the project currently maps to that regulatory expectation.\n\nRespond ONLY with a JSON object using this schema:\n{\n  "summary": "2-3 sentence narrative of the current compliance posture",\n  "overallCompliance": "High|Moderate|Low|Unknown",\n  "strengths": [\n    {\n      "regulationId": "fda_appendix1 or iec_tr_60601_4_5",\n      "details": "Short phrase highlighting a covered area (reference requirement IDs)"\n    }\n  ],\n  "gaps": [\n    {\n      "regulationId": "...",\n      "requirementId": "Use IDs exactly as provided (e.g., A-4, 1.1 RE(1))",\n      "description": "Explain the deficiency and associated risk",\n      "priority": "High|Medium|Low"\n    }\n  ],\n  "recommendations": [\n    {\n      "title": "Action title",\n      "description": "Concrete remediation guidance referencing the regulations",\n      "priority": "High|Medium|Low"\n    }\n  ],\n  "nextSteps": ["Optional sequenced steps for the team"],\n  "confidence": "High|Medium|Low"\n}\n\nIf a section has no applicable information, use an empty array []. Reference regulation and requirement IDs exactly as they appear in the input. Do not include Markdown fences or additional commentary.`;

    function renderComplianceMappingResult(result, options = {}) {
        if (!complianceMappingResult) return;
        const { suppressDisplay = false, refreshOnly = false } = options;
        const wasHidden = complianceMappingResult.classList.contains('d-none');
        const mapping = result && typeof result === 'object' ? (result.mapping || {}) : {};
        const summaries = mapping && typeof mapping === 'object' && mapping.regulationSummaries
            && typeof mapping.regulationSummaries === 'object'
            ? mapping.regulationSummaries
            : null;
        const summaryEntries = new Map();
        if (summaries) {
            Object.entries(summaries).forEach(([key, value]) => {
                const normalisedKey = normaliseComplianceKey(key || '');
                if (!normalisedKey) return;
                const entry = typeof value === 'object' && value ? value : { summary: value };
                summaryEntries.set(normalisedKey, entry);
            });
        }
        const activeRegKey = normaliseComplianceKey(complianceState.filters.regulation || '');
        let chosenSummaryKey = '';
        if (activeRegKey && summaryEntries.has(activeRegKey)) {
            chosenSummaryKey = activeRegKey;
        } else if (!activeRegKey && summaryEntries.size === 1) {
            chosenSummaryKey = summaryEntries.keys().next().value;
        } else if (summaryEntries.has('__all__')) {
            chosenSummaryKey = '__all__';
        } else if (!chosenSummaryKey && summaryEntries.size > 0) {
            chosenSummaryKey = summaryEntries.keys().next().value;
        }
        const summaryEntry = chosenSummaryKey ? summaryEntries.get(chosenSummaryKey) : null;

        const summaryText = summaryEntry && typeof summaryEntry.summary === 'string'
            ? summaryEntry.summary.trim()
            : (typeof mapping.summary === 'string' ? mapping.summary.trim() : '');
        const overallStatus = summaryEntry && summaryEntry.overallStatus
            ? String(summaryEntry.overallStatus).trim()
            : (typeof mapping.overallStatus === 'string' ? mapping.overallStatus.trim() : '');
        const summaryRegulationLabel = summaryEntry && typeof summaryEntry.regulationName === 'string'
            ? summaryEntry.regulationName.trim()
            : '';
        const summaryRegulationId = summaryEntry && typeof summaryEntry.regulationId === 'string'
            ? summaryEntry.regulationId
            : '';
        const summaryGeneratedAt = summaryEntry && summaryEntry.generatedAt
            ? String(summaryEntry.generatedAt).trim()
            : '';
        const fallbackGeneratedAt = (result && result.generatedAt) || mapping.generatedAt || '';
        const displayGeneratedAt = summaryGeneratedAt || fallbackGeneratedAt;

        if (complianceMappingGeneratedAt) {
            const generatedParts = [];
            if (displayGeneratedAt) generatedParts.push(`Generated ${displayGeneratedAt}`);
            if (summaryRegulationLabel) generatedParts.push(summaryRegulationLabel);
            complianceMappingGeneratedAt.textContent = generatedParts.join(' \u2022 ');
        }

        if (complianceMappingSummary) {
            complianceMappingSummary.innerHTML = '';
            if (!summaryText && !overallStatus && !summaryRegulationLabel) {
                complianceMappingSummary.innerHTML = '<p class="text-muted mb-0">No compliance mapping summary available yet.</p>';
            } else {
                if (summaryRegulationLabel) {
                    const regulationNote = document.createElement('p');
                    regulationNote.className = 'text-muted small mb-2';
                    regulationNote.textContent = `Regulation: ${summaryRegulationLabel}`;
                    complianceMappingSummary.appendChild(regulationNote);
                }
                if (summaryText) {
                    const p = document.createElement('p');
                    p.className = 'mb-1';
                    p.textContent = summaryText;
                    complianceMappingSummary.appendChild(p);
                }
                if (overallStatus) {
                    const badge = document.createElement('span');
                    badge.className = 'badge bg-primary-subtle text-primary-emphasis';
                    badge.textContent = overallStatus;
                    complianceMappingSummary.appendChild(badge);
                }
            }
        }

        const requirementRegKey = (entry) => {
            if (!entry || typeof entry !== 'object') return '';
            const requirement = entry.requirement && typeof entry.requirement === 'object'
                ? entry.requirement
                : {};
            const candidateId = requirement.regulationId
                || requirement.regulation
                || entry.regulationId
                || '';
            return normaliseComplianceKey(candidateId || '');
        };

        const suggestions = Array.isArray(mapping.mappings) ? mapping.mappings.filter(Boolean) : [];
        const filterKey = activeRegKey
            || (chosenSummaryKey && chosenSummaryKey !== '__all__' ? chosenSummaryKey : '');
        const filteredSuggestions = filterKey
            ? suggestions.filter(item => requirementRegKey(item) === filterKey)
            : suggestions;

        if (complianceMappingSuggestions) {
            complianceMappingSuggestions.innerHTML = '';
            if (!filteredSuggestions.length) {
                const message = filterKey
                    ? 'No mapping suggestions generated for the selected regulation yet.'
                    : 'No mapping suggestions generated.';
                complianceMappingSuggestions.innerHTML = `<p class="text-muted mb-0">${message}</p>`;
            } else {
                filteredSuggestions.forEach(item => {
                    const suggestion = typeof item === 'object' && item ? item : {};
                    const requirement = typeof suggestion.requirement === 'object' && suggestion.requirement ? suggestion.requirement : {};
                    const entryKey = complianceMappingEntryKey(suggestion);
                    const wrapper = document.createElement('div');
                    wrapper.className = 'border rounded-3 p-3 mb-3';
                    const references = Array.isArray(suggestion.projectReferences)
                        ? suggestion.projectReferences.filter(Boolean)
                        : [];

                    const header = document.createElement('div');
                    header.className = 'd-flex flex-wrap align-items-baseline gap-2 mb-2';
                    const title = document.createElement('h4');
                    title.className = 'h6 mb-0';
                    title.textContent = requirement.label || requirement.requirementId || 'Requirement';
                    header.appendChild(title);
                    const badgeGroup = document.createElement('div');
                    badgeGroup.className = 'd-flex flex-wrap align-items-center gap-2';
                    if (requirement.requirementType) {
                        const typeBadge = document.createElement('span');
                        typeBadge.className = 'badge bg-secondary-subtle text-secondary-emphasis';
                        typeBadge.textContent = requirement.requirementType;
                        badgeGroup.appendChild(typeBadge);
                    }
                    if (suggestion.manual) {
                        const manualBadge = document.createElement('span');
                        manualBadge.className = 'badge bg-warning-subtle text-warning-emphasis';
                        manualBadge.textContent = 'Manual';
                        badgeGroup.appendChild(manualBadge);
                    } else {
                        const aiBadge = document.createElement('span');
                        aiBadge.className = 'badge bg-primary-subtle text-primary-emphasis';
                        aiBadge.textContent = 'AI';
                        badgeGroup.appendChild(aiBadge);
                    }
                    if (suggestion.confidence) {
                        const confidenceBadge = document.createElement('span');
                        confidenceBadge.className = 'badge bg-info-subtle text-info-emphasis';
                        confidenceBadge.textContent = `Confidence: ${suggestion.confidence}`;
                        badgeGroup.appendChild(confidenceBadge);
                    }
                    if (badgeGroup.childElementCount > 0) {
                        header.appendChild(badgeGroup);
                    }
                    wrapper.appendChild(header);

                    const metaLineParts = [];
                    const regulationMeta = requirement.regulationId || summaryRegulationId;
                    if (regulationMeta) metaLineParts.push(`Regulation: ${regulationMeta}`);
                    if (requirement.sectionId) metaLineParts.push(`Section: ${requirement.sectionId}`);
                    if (requirement.requirementId && requirement.requirementId !== requirement.label) {
                        metaLineParts.push(`ID: ${requirement.requirementId}`);
                    }
                    if (metaLineParts.length) {
                        const meta = document.createElement('div');
                        meta.className = 'text-muted small mb-2';
                        meta.textContent = metaLineParts.join(' \u2022 ');
                        wrapper.appendChild(meta);
                    }

                    if (suggestion.justification) {
                        const justification = document.createElement('p');
                        justification.className = 'mb-2';
                        justification.textContent = suggestion.justification;
                        wrapper.appendChild(justification);
                    }

                    const actionBar = document.createElement('div');
                    actionBar.className = 'd-flex flex-wrap gap-2 mb-2';
                    const editBtn = document.createElement('button');
                    editBtn.type = 'button';
                    editBtn.className = 'btn btn-link btn-sm px-0';
                    editBtn.innerHTML = '<i class="bi bi-pencil-square me-1"></i>Edit mapping';
                    editBtn.addEventListener('click', () => {
                        const primaryReference = references.length && typeof references[0] === 'object' ? references[0] : {};
                        openManualMappingModal({
                            regulationId: requirement.regulationId || summaryRegulationId,
                            sectionId: requirement.sectionId,
                            requirementId: requirement.requirementId || requirement.label || requirement.id,
                            requirementLabel: requirement.label || requirement.requirementId || requirement.id,
                            requirementType: requirement.requirementType || suggestion.requirementType || '',
                            confidence: suggestion.confidence || '',
                            referenceName: primaryReference.name || primaryReference.projectThreatName || '',
                            referenceId: primaryReference.id || primaryReference.projectThreatId || '',
                            referenceType: primaryReference.type || '',
                            referenceStatus: primaryReference.status || '',
                            mitigationRequirementId: primaryReference.mitigationRequirementId || '',
                            notes: suggestion.notes || '',
                            justification: suggestion.justification || '',
                            evidence: suggestion.justification || '',
                            summary: summaryText,
                            overallStatus,
                            entryKey,
                            manual: suggestion.manual !== false,
                        });
                    });
                    actionBar.appendChild(editBtn);

                    const deleteBtn = document.createElement('button');
                    deleteBtn.type = 'button';
                    deleteBtn.className = 'btn btn-link btn-sm text-danger px-0';
                    deleteBtn.innerHTML = '<i class="bi bi-trash me-1"></i>Delete mapping';
                    deleteBtn.addEventListener('click', () => {
                        confirmDeleteComplianceMappingEntry(entryKey);
                    });
                    actionBar.appendChild(deleteBtn);

                    if (Array.isArray(references) && references.length) {
                        const list = document.createElement('ul');
                        list.className = 'mb-0';
                        references.forEach(reference => {
                            if (!reference) return;
                            const li = document.createElement('li');
                            const pieces = [];
                            if (reference.projectThreatName || reference.name) {
                                pieces.push(reference.projectThreatName || reference.name);
                            }
                            if (reference.projectThreatId && reference.projectThreatId !== reference.projectThreatName) {
                                pieces.push(`#${reference.projectThreatId}`);
                            }
                            if (reference.status) {
                                pieces.push(reference.status);
                            }
                            if (reference.source) {
                                pieces.push(reference.source);
                            }
                            const base = pieces.join(' \u00b7 ');
                            const evidence = reference.evidence || reference.justification || reference.description;
                            li.textContent = evidence ? `${base}${base ? ' \u2014 ' : ''}${evidence}` : base || evidence || 'Reference';
                            list.appendChild(li);
                        });
                        wrapper.appendChild(list);
                    }

                    complianceMappingSuggestions.appendChild(wrapper);
                });
            }
        }

        if (complianceMappingUnresolved) {
            complianceMappingUnresolved.innerHTML = '';
            const unresolved = Array.isArray(mapping.unresolved) ? mapping.unresolved.filter(Boolean) : [];
            const filteredUnresolved = filterKey
                ? unresolved.filter(item => requirementRegKey(item) === filterKey)
                : unresolved;
            if (!filteredUnresolved.length) {
                const message = filterKey
                    ? 'No unresolved requirements for the selected regulation.'
                    : 'No unresolved requirements reported.';
                complianceMappingUnresolved.innerHTML = `<p class="text-muted mb-0">${message}</p>`;
            } else {
                const title = document.createElement('div');
                title.className = 'fw-semibold small mb-2';
                title.textContent = 'Unresolved requirements';
                complianceMappingUnresolved.appendChild(title);
                const list = document.createElement('ul');
                list.className = 'mb-0';
                filteredUnresolved.forEach(item => {
                    const unresolvedEntry = typeof item === 'object' && item ? item : {};
                    const requirement = typeof unresolvedEntry.requirement === 'object' && unresolvedEntry.requirement
                        ? unresolvedEntry.requirement
                        : {};
                    const li = document.createElement('li');
                    const nameParts = [];
                    if (requirement.label) nameParts.push(requirement.label);
                    if (requirement.requirementId && requirement.requirementId !== requirement.label) {
                        nameParts.push(`(${requirement.requirementId})`);
                    }
                    const regulationMeta = requirement.regulationId || summaryRegulationId;
                    if (regulationMeta) nameParts.push(`Regulation: ${regulationMeta}`);
                    const reason = unresolvedEntry.reason || unresolvedEntry.description || '';
                    li.textContent = `${nameParts.join(' ')}${reason ? ` \u2014 ${reason}` : ''}`.trim();
                    list.appendChild(li);
                });
                complianceMappingUnresolved.appendChild(list);
            }
        }

        if (!summaryEntry && !summaryText && !overallStatus && !suggestions.length && !Array.isArray(mapping.unresolved)) {
            complianceMappingResult.classList.add('d-none');
            return;
        }

        if (suppressDisplay) {
            complianceMappingResult.classList.add('d-none');
            return;
        }

        if (refreshOnly && wasHidden) {
            return;
        }

        complianceMappingResult.classList.remove('d-none');
    }

    function renderComplianceExpertEvaluation(result) {
        if (!complianceExpertResult) return;
        const reviewerApi = (typeof window !== 'undefined' && window.__reviewer) ? window.__reviewer : null;
        if (reviewerApi && typeof reviewerApi.applySummary === 'function') {
            reviewerApi.applySummary('compliance', result && result.review, {
                successMessage: 'Reviewer insights for this compliance review are ready below.',
                emptyMessage: 'No reviewer feedback was captured for this compliance review.',
            });
        }
        const evaluation = result && typeof result === 'object' && result.evaluation ? result.evaluation : {};
        const coverage = result && typeof result === 'object' && result.coverage ? result.coverage : {};
        const regsCoverage = Array.isArray(coverage.regulations) ? coverage.regulations : [];
        const regulationLabels = new Map();
        regsCoverage.forEach(entry => {
            if (!entry || !entry.id) return;
            regulationLabels.set(entry.id, entry.shortName || entry.name || entry.id);
        });
        if (Array.isArray(result && result.regulationIds)) {
            result.regulationIds.forEach(id => {
                if (id && !regulationLabels.has(id)) {
                    regulationLabels.set(id, id);
                }
            });
        }

        if (complianceExpertGeneratedAt) {
            const generatedAt = result && result.generatedAt ? formatRiskHistoryDate(result.generatedAt) : '';
            complianceExpertGeneratedAt.textContent = generatedAt ? `Generated ${generatedAt}` : '';
        }

        if (complianceExpertSummary) {
            complianceExpertSummary.innerHTML = '';
            const summaryText = evaluation && typeof evaluation.summary === 'string' ? evaluation.summary.trim() : '';
            if (summaryText) {
                const p = document.createElement('p');
                p.className = 'mb-0';
                p.textContent = summaryText;
                complianceExpertSummary.appendChild(p);
            } else {
                complianceExpertSummary.innerHTML = '<p class="text-muted mb-0">No summary available yet.</p>';
            }
        }

        if (complianceExpertOverall) {
            complianceExpertOverall.innerHTML = '';
            const wrapper = document.createElement('div');
            wrapper.className = 'd-flex flex-wrap align-items-center gap-2';
            const overallLabel = evaluation && evaluation.overallCompliance ? String(evaluation.overallCompliance).trim() : '';
            if (overallLabel) {
                const badge = document.createElement('span');
                badge.className = `badge ${complianceLevelBadgeClass(overallLabel)}`;
                badge.textContent = overallLabel;
                wrapper.appendChild(badge);
            }
            const coverageOverall = coverage && coverage.overall ? coverage.overall : {};
            const totalOverall = Number(coverageOverall.total) || 0;
            const matchedOverall = Number(coverageOverall.matched) || 0;
            const implementedOverall = Number(coverageOverall.implemented) || 0;
            const coverageInfo = document.createElement('div');
            coverageInfo.className = 'small text-muted';
            if (totalOverall > 0) {
                const matchedPercent = formatPercent(Number(coverageOverall.matchedPercent));
                const implementedPercent = formatPercent(Number(coverageOverall.implementedPercent));
                coverageInfo.textContent = `Overall coverage: ${matchedOverall}/${totalOverall} mapped (${matchedPercent}) \u2022 ${implementedOverall}/${totalOverall} implemented (${implementedPercent})`;
            } else {
                coverageInfo.textContent = 'No regulatory mappings captured yet.';
            }
            wrapper.appendChild(coverageInfo);
            const confidenceLabel = evaluation && evaluation.confidence ? String(evaluation.confidence).trim() : '';
            if (confidenceLabel) {
                const confidenceBadge = document.createElement('span');
                confidenceBadge.className = 'badge bg-secondary';
                confidenceBadge.textContent = `Confidence: ${confidenceLabel}`;
                wrapper.appendChild(confidenceBadge);
            }
            complianceExpertOverall.appendChild(wrapper);
        }

        if (complianceExpertCoverage) {
            complianceExpertCoverage.innerHTML = '';
            if (regsCoverage.length) {
                const table = document.createElement('table');
                table.className = 'table table-sm table-borderless mb-0';
                const thead = document.createElement('thead');
                const headRow = document.createElement('tr');
                ['Regulation', 'Mapped', 'Implemented'].forEach(label => {
                    const th = document.createElement('th');
                    th.scope = 'col';
                    th.textContent = label;
                    headRow.appendChild(th);
                });
                thead.appendChild(headRow);
                table.appendChild(thead);
                const tbody = document.createElement('tbody');
                regsCoverage.forEach(entry => {
                    if (!entry) return;
                    const row = document.createElement('tr');
                    const nameCell = document.createElement('td');
                    nameCell.textContent = entry.shortName || entry.name || entry.id || 'Regulation';
                    row.appendChild(nameCell);
                    const mappedCell = document.createElement('td');
                    const total = Number(entry.total) || 0;
                    const mapped = Number(entry.matched) || 0;
                    mappedCell.textContent = total > 0
                        ? `${mapped}/${total} (${formatPercent(Number(entry.matchedPercent))})`
                        : '\u2014';
                    row.appendChild(mappedCell);
                    const implementedCell = document.createElement('td');
                    const implemented = Number(entry.implemented) || 0;
                    implementedCell.textContent = total > 0
                        ? `${implemented}/${total} (${formatPercent(Number(entry.implementedPercent))})`
                        : '\u2014';
                    row.appendChild(implementedCell);
                    tbody.appendChild(row);
                });
                table.appendChild(tbody);
                complianceExpertCoverage.appendChild(table);
            } else {
                complianceExpertCoverage.innerHTML = '<p class="text-muted mb-0">No detailed coverage metrics available yet.</p>';
            }
        }

        function appendRegulationBadge(container, regulationId) {
            if (!regulationId) return;
            const badge = document.createElement('span');
            badge.className = 'badge bg-secondary me-2';
            badge.textContent = regulationLabels.get(regulationId) || regulationId;
            container.appendChild(badge);
        }

        if (complianceExpertStrengths) {
            complianceExpertStrengths.innerHTML = '';
            const strengths = Array.isArray(evaluation.strengths) ? evaluation.strengths : [];
            if (strengths.length) {
                const list = document.createElement('ul');
                list.className = 'mb-0';
                strengths.forEach(entry => {
                    const li = document.createElement('li');
                    if (entry && typeof entry === 'object') {
                        appendRegulationBadge(li, entry.regulationId);
                        const detail = entry.details || entry.description || '';
                        li.appendChild(document.createTextNode(detail || 'Strength noted.'));
                    } else if (entry) {
                        li.appendChild(document.createTextNode(String(entry)));
                    }
                    list.appendChild(li);
                });
                complianceExpertStrengths.appendChild(list);
            } else {
                complianceExpertStrengths.innerHTML = '<p class="text-muted mb-0">No strengths recorded yet.</p>';
            }
        }

        if (complianceExpertGaps) {
            complianceExpertGaps.innerHTML = '';
            const gaps = Array.isArray(evaluation.gaps) ? evaluation.gaps : [];
            if (gaps.length) {
                const list = document.createElement('ul');
                list.className = 'mb-0';
                gaps.forEach(gap => {
                    if (!gap) return;
                    const li = document.createElement('li');
                    const header = document.createElement('div');
                    header.className = 'd-flex flex-wrap align-items-center gap-2';
                    appendRegulationBadge(header, gap.regulationId);
                    if (gap.requirementId) {
                        const reqBadge = document.createElement('span');
                        reqBadge.className = 'badge bg-light text-dark border';
                        reqBadge.textContent = gap.requirementId;
                        header.appendChild(reqBadge);
                    }
                    if (gap.priority) {
                        const priorityBadge = document.createElement('span');
                        priorityBadge.className = `badge ${priorityBadgeClass(gap.priority)}`;
                        priorityBadge.textContent = gap.priority;
                        header.appendChild(priorityBadge);
                    }
                    li.appendChild(header);
                    if (gap.description) {
                        const desc = document.createElement('div');
                        desc.className = 'small text-muted mt-1';
                        desc.textContent = gap.description;
                        li.appendChild(desc);
                    }
                    list.appendChild(li);
                });
                complianceExpertGaps.appendChild(list);
            } else {
                complianceExpertGaps.innerHTML = '<p class="text-muted mb-0">No compliance gaps documented yet.</p>';
            }
        }

        if (complianceExpertRecommendations) {
            complianceExpertRecommendations.innerHTML = '';
            const recommendations = Array.isArray(evaluation.recommendations) ? evaluation.recommendations : [];
            if (recommendations.length) {
                const list = document.createElement('ul');
                list.className = 'mb-0';
                recommendations.forEach(rec => {
                    if (!rec) return;
                    const li = document.createElement('li');
                    const header = document.createElement('div');
                    header.className = 'd-flex flex-wrap align-items-center gap-2';
                    const title = rec.title || rec.name;
                    if (title) {
                        const strong = document.createElement('strong');
                        strong.textContent = title;
                        header.appendChild(strong);
                    }
                    if (rec.priority) {
                        const badge = document.createElement('span');
                        badge.className = `badge ${priorityBadgeClass(rec.priority)}`;
                        badge.textContent = rec.priority;
                        header.appendChild(badge);
                    }
                    if (header.childNodes.length) {
                        li.appendChild(header);
                    }
                    if (rec.description) {
                        const desc = document.createElement('div');
                        desc.className = 'small text-muted mt-1';
                        desc.textContent = rec.description;
                        li.appendChild(desc);
                    }
                    if (!title && !rec.description) {
                        li.textContent = String(rec);
                    }
                    list.appendChild(li);
                });
                complianceExpertRecommendations.appendChild(list);
            } else {
                complianceExpertRecommendations.innerHTML = '<p class="text-muted mb-0">No remediation recommendations generated.</p>';
            }
        }

        if (complianceExpertNextSteps) {
            complianceExpertNextSteps.innerHTML = '';
            const steps = Array.isArray(evaluation.nextSteps) ? evaluation.nextSteps : [];
            if (steps.length) {
                const list = document.createElement('ol');
                list.className = 'mb-0';
                steps.forEach(step => {
                    const li = document.createElement('li');
                    li.textContent = typeof step === 'string' ? step : String(step);
                    list.appendChild(li);
                });
                complianceExpertNextSteps.appendChild(list);
            } else {
                complianceExpertNextSteps.innerHTML = '<p class="text-muted mb-0">No next steps recommended yet.</p>';
            }
        }

        complianceExpertResult.classList.remove('d-none');
    }

    function populateSelect(selectEl, items, options = {}) {
        if (!selectEl) return;
        const { placeholder = '', placeholderValue = '' } = options;
        const previous = selectEl.value;
        selectEl.innerHTML = '';
        if (placeholder !== null) {
            const placeholderOption = document.createElement('option');
            placeholderOption.value = placeholderValue;
            placeholderOption.textContent = placeholder;
            selectEl.appendChild(placeholderOption);
        }
        if (Array.isArray(items)) {
            items.forEach(item => {
                if (item == null) return;
                const option = document.createElement('option');
                if (typeof item === 'string') {
                    option.value = item;
                    option.textContent = item;
                } else {
                    const value = item.id != null ? String(item.id) : item.value != null ? String(item.value) : '';
                    option.value = value;
                    option.textContent = item.name || item.label || value;
                }
                selectEl.appendChild(option);
            });
        }
        if (previous) {
            const restored = Array.from(selectEl.options || []).some(option => option.value === previous);
            if (restored) {
                selectEl.value = previous;
                return;
            }
        }
        selectEl.value = placeholderValue;
    }

    function setSelectValue(selectEl, value, fallback = '') {
        if (!selectEl) return;
        const stringValue = value || '';
        const hasOption = Array.from(selectEl.options || []).some(option => option.value === stringValue);
        selectEl.value = hasOption ? stringValue : fallback;
    }

    function updateComplianceFacets() {
        if (!complianceState.viewModel) return;
        const facets = complianceState.viewModel.facets || {};
        populateSelect(complianceRegulationSelect, facets.regulations || [], {
            placeholder: 'All regulations',
            placeholderValue: '',
        });
        setSelectValue(complianceRegulationSelect, complianceState.filters.regulation, '');
        populateSelect(complianceMaturitySelect, facets.maturity || [], {
            placeholder: 'All maturity levels',
            placeholderValue: '',
        });
        setSelectValue(complianceMaturitySelect, complianceState.filters.maturity, '');
        populateSelect(complianceTagSelect, facets.tags || [], {
            placeholder: 'All tags',
            placeholderValue: '',
        });
        setSelectValue(complianceTagSelect, complianceState.filters.tag, '');
        if (complianceTypeSelect) {
            complianceTypeSelect.value = complianceState.filters.type || 'all';
        }
    }

    function updateComplianceProjectSummary() {
        if (!complianceProjectSummary) return;
        const project = complianceState.project;
        if (!project || !project.project) {
            complianceProjectSummary.textContent = 'No active project selected. Showing reference mappings only.';
            return;
        }
        const parts = [`Project: ${project.project}`];
        if (project.version !== undefined && project.version !== null && project.version !== '') {
            parts.push(`Version ${project.version}`);
        }
        const threatCount = Number(project.threatCount);
        if (Number.isFinite(threatCount) && threatCount >= 0) {
            parts.push(`${threatCount} threats`);
        }
        const mitigationCount = Number(project.mitigationCount);
        if (Number.isFinite(mitigationCount) && mitigationCount >= 0) {
            parts.push(`${mitigationCount} mitigations`);
        }
        complianceProjectSummary.textContent = parts.join(' \u2022 ');
    }

    function updateComplianceSummary() {
        if (!complianceCoverageSummary) return;
        const counts = complianceState.counts || { total: 0, matched: 0, implemented: 0 };
        if (!counts.total) {
            complianceCoverageSummary.textContent = 'No regulatory mappings match the selected filters yet.';
            return;
        }
        const matchedPercent = complianceUtils
            ? complianceUtils.coveragePercent(counts.matched, counts.total)
            : null;
        let summary = `Coverage: ${counts.matched} of ${counts.total}`;
        if (matchedPercent != null) {
            summary += ` (${formatPercent(matchedPercent)})`;
        }
        if (Number.isFinite(counts.implemented) && counts.implemented > 0) {
            summary += ` \u2022 Implemented: ${counts.implemented}`;
        }
        complianceCoverageSummary.textContent = summary;
    }

    function updateComplianceIecFilterVisibility() {
        if (!complianceIecTypeFilterGroup) return false;
        const excluded = Array.isArray(complianceState.filters.iecExcludedTypes)
            ? complianceState.filters.iecExcludedTypes.map(value => String(value).toLowerCase())
            : [];
        const excludedSet = new Set(excluded);
        const regulationKey = (complianceState.filters.regulation || '').toLowerCase();
        const isIec = regulationKey === 'iec_tr_60601_4_5';
        complianceIecTypeFilterGroup.classList.toggle('d-none', !isIec);
        if (!isIec) {
            let changed = false;
            if (excludedSet.size) {
                complianceState.filters.iecExcludedTypes = [];
                changed = true;
            }
            complianceIecTypeCheckboxes.forEach(checkbox => {
                if (checkbox.checked) {
                    checkbox.checked = false;
                    changed = true;
                }
            });
            return changed;
        }
        complianceIecTypeCheckboxes.forEach(checkbox => {
            const typeKey = (checkbox.getAttribute('data-iec-type') || '').toLowerCase();
            checkbox.checked = excludedSet.has(typeKey);
        });
        return false;
    }

    function createCoverageBar(label, metrics) {
        const wrapper = document.createElement('div');
        wrapper.className = 'mb-3';
        const heading = document.createElement('div');
        heading.className = 'd-flex justify-content-between align-items-center';
        const title = document.createElement('span');
        title.className = 'small text-uppercase text-muted';
        title.textContent = label;
        heading.appendChild(title);
        const countLabel = document.createElement('span');
        const percent = complianceUtils ? complianceUtils.coveragePercent(metrics.matched, metrics.total) : null;
        const percentLabel = metrics.total ? (percent != null ? formatPercent(percent) : '0%') : '\u2014';
        countLabel.className = 'fw-semibold';
        countLabel.textContent = `${metrics.matched}/${metrics.total} ${metrics.total ? `(${percentLabel})` : ''}`.trim();
        heading.appendChild(countLabel);
        wrapper.appendChild(heading);
        const progress = document.createElement('div');
        progress.className = 'progress';
        const bar = document.createElement('div');
        const pctValue = Number.isFinite(percent) ? Math.max(0, Math.min(100, percent)) : 0;
        const tone = pctValue >= 80 ? 'bg-success' : pctValue >= 40 ? 'bg-warning' : 'bg-danger';
        bar.className = `progress-bar ${metrics.total ? tone : 'bg-secondary'}`;
        bar.style.width = `${metrics.total ? pctValue : 0}%`;
        bar.setAttribute('aria-valuemin', '0');
        bar.setAttribute('aria-valuemax', '100');
        bar.setAttribute('aria-valuenow', String(Math.round(pctValue)));
        bar.textContent = metrics.total ? percentLabel : 'No mappings';
        progress.appendChild(bar);
        wrapper.appendChild(progress);
        return wrapper;
    }

    function buildComplianceCard(regulation, selectedId) {
        const card = document.createElement('div');
        const isSelected = selectedId && regulation && regulation.id
            ? selectedId.toLowerCase() === String(regulation.id).toLowerCase()
            : false;
        card.className = `card shadow-sm h-100${isSelected ? ' border-primary border-2' : ''}`;

        const header = document.createElement('div');
        header.className = 'card-header d-flex flex-wrap justify-content-between align-items-start gap-2';
        const titleWrap = document.createElement('div');
        const heading = document.createElement('h3');
        heading.className = 'h6 mb-0';
        heading.textContent = regulation.shortName || regulation.name || regulation.id || 'Regulation';
        titleWrap.appendChild(heading);
        if (regulation.name && regulation.shortName && regulation.shortName !== regulation.name) {
            const subtitle = document.createElement('div');
            subtitle.className = 'small text-muted';
            subtitle.textContent = regulation.name;
            titleWrap.appendChild(subtitle);
        } else if (regulation.description) {
            const subtitle = document.createElement('div');
            subtitle.className = 'small text-muted';
            subtitle.textContent = regulation.description;
            titleWrap.appendChild(subtitle);
        }
        header.appendChild(titleWrap);
        const coverage = regulation.coverage && typeof regulation.coverage === 'object'
            ? regulation.coverage
            : {};
        const domain = (coverage.domain || regulation.domain || regulation.category || '').toString().toLowerCase() === 'technical'
            ? 'technical'
            : 'regulatory';
        const badgeGroup = document.createElement('div');
        badgeGroup.className = 'd-flex flex-column align-items-end gap-1 text-end';
        const domainBadge = document.createElement('span');
        domainBadge.className = domain === 'technical'
            ? 'badge bg-info-subtle text-info-emphasis'
            : 'badge bg-secondary';
        domainBadge.textContent = domain === 'technical' ? 'Technical compliance' : 'Regulatory compliance';
        badgeGroup.appendChild(domainBadge);
        const generalMetrics = coverage.general && typeof coverage.general === 'object'
            ? coverage.general
            : { total: 0, matched: 0, implemented: 0 };
        const generalTotal = Number(generalMetrics.total) || 0;
        const generalMatched = Number(generalMetrics.matched) || 0;
        const generalPercent = generalTotal
            ? (generalMetrics.percent != null
                ? Number(generalMetrics.percent)
                : (complianceUtils ? complianceUtils.coveragePercent(generalMatched, generalTotal) : null))
            : null;
        const coverageBadge = document.createElement('span');
        coverageBadge.className = 'badge bg-primary-subtle text-primary-emphasis';
        if (generalTotal) {
            coverageBadge.textContent = `Mapped ${generalMatched}/${generalTotal}${generalPercent != null ? ` (${formatPercent(generalPercent)})` : ''}`;
        } else {
            coverageBadge.textContent = 'No mappings yet';
        }
        badgeGroup.appendChild(coverageBadge);
        header.appendChild(badgeGroup);
        card.appendChild(header);

        const body = document.createElement('div');
        body.className = 'card-body';
        const generalBarMetrics = {
            total: generalTotal,
            matched: generalMatched,
            implemented: Number(generalMetrics.implemented) || 0,
        };
        body.appendChild(createCoverageBar('Coverage', generalBarMetrics));
        const breakdownItems = [];
        const mitigationMetrics = coverage.mitigations || { total: 0, matched: 0, implemented: 0 };
        const threatMetrics = coverage.threats || { total: 0, matched: 0, implemented: 0 };
        const processMetrics = coverage.processes || { total: 0, matched: 0, implemented: 0 };
        if (mitigationMetrics.total) {
            breakdownItems.push(`Mitigations ${mitigationMetrics.matched}/${mitigationMetrics.total}`);
        }
        if (domain !== 'technical' && threatMetrics.total) {
            breakdownItems.push(`Threats ${threatMetrics.matched}/${threatMetrics.total}`);
        }
        if (domain !== 'technical' && processMetrics.total) {
            breakdownItems.push(`Process evidence ${processMetrics.matched}/${processMetrics.total}`);
        }
        if (Number.isFinite(Number(generalMetrics.implemented)) && Number(generalMetrics.implemented) > 0) {
            breakdownItems.push(`Implemented ${Number(generalMetrics.implemented)}`);
        }
        if (breakdownItems.length) {
            const breakdown = document.createElement('div');
            breakdown.className = 'small text-muted';
            breakdown.textContent = breakdownItems.join(' \u2022 ');
            body.appendChild(breakdown);
        }
        card.appendChild(body);
        return card;
    }

    function renderComplianceHeatmap() {
        if (!complianceHeatmap) return;
        complianceHeatmap.innerHTML = '';
        const regulations = complianceState.viewModel && Array.isArray(complianceState.viewModel.regulations)
            ? complianceState.viewModel.regulations
            : [];
        if (!regulations.length) {
            complianceHeatmap.classList.add('d-none');
            return;
        }
        complianceHeatmap.classList.remove('d-none');
        const selected = (complianceState.filters.regulation || '').toLowerCase();
        const groups = {
            regulatory: [],
            technical: [],
            other: [],
        };
        regulations.forEach((regulation) => {
            const domain = (regulation.coverage && regulation.coverage.domain)
                || regulation.domain
                || regulation.category
                || '';
            const domainKey = String(domain).toLowerCase();
            if (domainKey === 'technical') {
                groups.technical.push(regulation);
            } else if (domainKey === 'regulatory') {
                groups.regulatory.push(regulation);
            } else {
                groups.other.push(regulation);
            }
        });
        const fragment = document.createDocumentFragment();
        [
            { key: 'regulatory', title: 'Regulatory Compliance' },
            { key: 'technical', title: 'Technical Compliance' },
            { key: 'other', title: 'Other Standards' },
        ].forEach((group) => {
            const regs = groups[group.key];
            if (!regs.length) return;
            const headingCol = document.createElement('div');
            headingCol.className = 'col-12';
            const headingLabel = document.createElement('h4');
            headingLabel.className = 'h6 text-uppercase text-muted mb-2';
            headingLabel.textContent = group.title;
            headingCol.appendChild(headingLabel);
            fragment.appendChild(headingCol);
            regs.forEach((regulation) => {
                const col = document.createElement('div');
                col.className = 'col-12 col-lg-6 col-xl-4';
                col.appendChild(buildComplianceCard(regulation, selected));
                fragment.appendChild(col);
            });
        });
        complianceHeatmap.appendChild(fragment);
    }

    function renderRequirementCell(entry) {
        const cell = document.createElement('td');
        const header = document.createElement('div');
        header.className = 'd-flex align-items-center gap-2 mb-1';
        const typeBadge = document.createElement('span');
        const entryType = (entry.type || '').toLowerCase();
        if (entryType === 'process') {
            typeBadge.className = 'badge bg-info text-dark';
            typeBadge.textContent = 'Process';
        } else if (entryType === 'mitigation') {
            typeBadge.className = 'badge bg-success';
            typeBadge.textContent = 'Mitigation';
        } else {
            typeBadge.className = 'badge bg-primary';
            typeBadge.textContent = 'Threat';
        }
        header.appendChild(typeBadge);
        const idBadge = document.createElement('code');
        idBadge.textContent = entry.id || '\u2014';
        header.appendChild(idBadge);
        cell.appendChild(header);

        if (entry.label && entry.label !== entry.id) {
            const label = document.createElement('div');
            label.className = 'small text-muted';
            label.textContent = entry.label;
            cell.appendChild(label);
        }

        if (Array.isArray(entry.maturity) && entry.maturity.length) {
            const maturityWrap = document.createElement('div');
            maturityWrap.className = 'mt-2 d-flex flex-wrap gap-1';
            entry.maturity.forEach(level => {
                const badge = document.createElement('span');
                badge.className = 'badge bg-secondary';
                badge.textContent = level;
                maturityWrap.appendChild(badge);
            });
            cell.appendChild(maturityWrap);
        }

        if (Array.isArray(entry.tags) && entry.tags.length) {
            const tagWrap = document.createElement('div');
            tagWrap.className = 'mt-2 d-flex flex-wrap gap-1';
            entry.tags.forEach(tag => {
                const badge = document.createElement('span');
                badge.className = 'badge bg-light text-dark border';
                badge.textContent = tag;
                tagWrap.appendChild(badge);
            });
            cell.appendChild(tagWrap);
        }
        return cell;
    }

    function renderSectionCell(entry) {
        const cell = document.createElement('td');
        const title = document.createElement('div');
        title.className = 'fw-semibold';
        const regulationLabel = entry.regulationShortName || entry.regulationName || entry.regulationId || '';
        const sectionTitle = entry.sectionTitle || '';
        title.textContent = regulationLabel && sectionTitle ? `${regulationLabel} \u2022 ${sectionTitle}`
            : regulationLabel || sectionTitle || 'Regulation section';
        cell.appendChild(title);
        if (entry.sectionCitation) {
            const citation = document.createElement('div');
            citation.className = 'small text-muted';
            citation.textContent = entry.sectionCitation;
            cell.appendChild(citation);
        }
        if (entry.sectionSummary) {
            const summary = document.createElement('div');
            summary.className = 'small text-muted';
            summary.textContent = entry.sectionSummary;
            cell.appendChild(summary);
        }
        return cell;
    }

    function renderCoverageCell(entry) {
        const cell = document.createElement('td');
        const wrap = document.createElement('div');
        wrap.className = 'd-flex flex-wrap gap-2';
        const mappedBadge = document.createElement('span');
        mappedBadge.className = `badge ${entry.matched ? 'bg-success' : 'bg-secondary'}`;
        mappedBadge.textContent = entry.matched ? 'Mapped' : 'Not mapped';
        wrap.appendChild(mappedBadge);
        if (entry.type === 'mitigation') {
            const implementationBadge = document.createElement('span');
            implementationBadge.className = `badge ${entry.implemented ? 'bg-success' : entry.matched ? 'bg-warning text-dark' : 'bg-secondary'}`;
            implementationBadge.textContent = entry.implemented ? 'Implemented' : entry.matched ? 'Planned' : 'Not implemented';
            wrap.appendChild(implementationBadge);
        } else if (entry.type === 'threat') {
            const mitigationBadge = document.createElement('span');
            mitigationBadge.className = `badge ${entry.implemented ? 'bg-success' : entry.matched ? 'bg-warning text-dark' : 'bg-secondary'}`;
            mitigationBadge.textContent = entry.implemented ? 'Mitigated' : entry.matched ? 'Pending' : 'Unmitigated';
            wrap.appendChild(mitigationBadge);
        }
        cell.appendChild(wrap);
        return cell;
    }

    function resolveComplianceMappingSummaryForRegulation(regulationId) {
        const mappingResult = complianceState.mappingResult;
        if (!mappingResult || typeof mappingResult !== 'object') {
            return { summaryText: '', overallStatus: '' };
        }
        const mappingBlock = mappingResult.mapping && typeof mappingResult.mapping === 'object'
            ? mappingResult.mapping
            : {};
        const summaries = mappingBlock.regulationSummaries && typeof mappingBlock.regulationSummaries === 'object'
            ? mappingBlock.regulationSummaries
            : null;
        let summaryEntry = null;
        if (summaries) {
            const entries = Object.entries(summaries);
            const regKey = normaliseComplianceKey(regulationId || '');
            summaryEntry = entries.find(([key]) => normaliseComplianceKey(key) === regKey)?.[1] || null;
            if (!summaryEntry && entries.length === 1) {
                summaryEntry = entries[0][1];
            }
            if (!summaryEntry) {
                summaryEntry = entries.find(([key]) => normaliseComplianceKey(key) === '__all__')?.[1] || null;
            }
        }
        const summaryText = summaryEntry && typeof summaryEntry.summary === 'string' && summaryEntry.summary.trim()
            ? summaryEntry.summary.trim()
            : (typeof mappingBlock.summary === 'string' ? String(mappingBlock.summary).trim() : '');
        const overallStatus = summaryEntry && summaryEntry.overallStatus
            ? String(summaryEntry.overallStatus).trim()
            : (typeof mappingBlock.overallStatus === 'string' ? String(mappingBlock.overallStatus).trim() : '');
        return { summaryText, overallStatus };
    }

    function getComplianceMappingSuggestion(entryKey) {
        if (!entryKey || !complianceState.mappingResult || typeof complianceState.mappingResult !== 'object') {
            return null;
        }
        const mappingBlock = complianceState.mappingResult.mapping && typeof complianceState.mappingResult.mapping === 'object'
            ? complianceState.mappingResult.mapping
            : null;
        if (!mappingBlock) return null;
        const suggestions = Array.isArray(mappingBlock.mappings) ? mappingBlock.mappings : [];
        return suggestions.find(item => complianceMappingEntryKey(item) === entryKey) || null;
    }

    function resolveMatchMappingEntryKey(entry, match) {
        if (!match || typeof match !== 'object') return '';
        if (match.mappingEntryKey) return match.mappingEntryKey;
        if (!complianceState || !complianceState.mappingResult || typeof complianceState.mappingResult !== 'object') {
            return '';
        }
        const mappingBlock = complianceState.mappingResult.mapping && typeof complianceState.mappingResult.mapping === 'object'
            ? complianceState.mappingResult.mapping
            : null;
        if (!mappingBlock) return '';
        const suggestions = Array.isArray(mappingBlock.mappings) ? mappingBlock.mappings.filter(Boolean) : [];
        if (!suggestions.length) return '';
        const entryRegulationKey = normaliseComplianceKey(
            entry && (entry.regulationId || entry.regulation)
                ? (entry.regulationId || entry.regulation)
                : ''
        );
        const entrySectionKey = normaliseComplianceKey(entry && entry.sectionId ? entry.sectionId : '');
        const entryRequirementKey = normaliseComplianceKey(
            entry && (entry.requirementId || entry.id || entry.label)
                ? (entry.requirementId || entry.id || entry.label)
                : ''
        );
        const matchIdKey = normaliseComplianceKey(match.projectThreatId || match.projectThreatName || '');
        const matchMitigationReqKey = normaliseComplianceKey(match.mitigationRequirementId || '');
        for (let i = 0; i < suggestions.length; i += 1) {
            const suggestion = suggestions[i];
            if (!suggestion || typeof suggestion !== 'object') continue;
            const requirement = suggestion.requirement && typeof suggestion.requirement === 'object'
                ? suggestion.requirement
                : {};
            const suggestionRegKey = normaliseComplianceKey(
                requirement.regulationId || suggestion.regulationId || ''
            );
            if (entryRegulationKey && suggestionRegKey && suggestionRegKey !== entryRegulationKey) continue;
            const suggestionSectionKey = normaliseComplianceKey(
                requirement.sectionId || suggestion.sectionId || ''
            );
            if (entrySectionKey && suggestionSectionKey && suggestionSectionKey !== entrySectionKey) continue;
            const suggestionRequirementKey = normaliseComplianceKey(
                requirement.requirementId
                    || requirement.label
                    || suggestion.requirementId
                    || suggestion.label
                    || ''
            );
            if (entryRequirementKey && suggestionRequirementKey && suggestionRequirementKey !== entryRequirementKey) {
                continue;
            }
            const references = Array.isArray(suggestion.projectReferences) ? suggestion.projectReferences : [];
            if (!references.length) continue;
            const referenceMatch = references.find((reference) => {
                if (!reference || typeof reference !== 'object') return false;
                const refIdKey = normaliseComplianceKey(
                    reference.id || reference.projectThreatId || reference.mitigationId || reference.name || ''
                );
                const refMitigationReqKey = normaliseComplianceKey(reference.mitigationRequirementId || '');
                if (matchIdKey && refIdKey && refIdKey === matchIdKey) return true;
                if (matchMitigationReqKey && refMitigationReqKey && refMitigationReqKey === matchMitigationReqKey) {
                    return true;
                }
                return false;
            });
            if (referenceMatch) {
                return complianceMappingEntryKey(suggestion);
            }
        }
        return '';
    }

    function complianceMatchSignatureParts(projectThreatId, mitigationId, mitigationRequirementId, source) {
        return [
            normaliseComplianceKey(projectThreatId),
            normaliseComplianceKey(mitigationId),
            normaliseComplianceKey(mitigationRequirementId),
            normaliseComplianceKey(source),
        ].join('::');
    }

    function complianceMatchSignature(match) {
        if (!match || typeof match !== 'object') return '';
        const projectId = match.projectThreatId || match.id || '';
        const mitigationId = match.mitigationId || '';
        const mitigationRequirementId = match.mitigationRequirementId || '';
        const source = match.source || '';
        return complianceMatchSignatureParts(projectId, mitigationId, mitigationRequirementId, source);
    }

    function complianceReferenceSignature(reference) {
        if (!reference || typeof reference !== 'object') return '';
        const projectId = reference.projectThreatId || reference.id || reference.mitigationId || reference.name || '';
        const mitigationId = reference.mitigationId || '';
        const mitigationRequirementId = reference.mitigationRequirementId || '';
        const source = reference.source || reference.type || '';
        return complianceMatchSignatureParts(projectId, mitigationId, mitigationRequirementId, source);
    }

    function locateRequirementEntry(matrix, requirement) {
        if (!matrix || typeof matrix !== 'object' || !requirement || typeof requirement !== 'object') {
            return { entry: null, collectionKey: '' };
        }
        const regulations = Array.isArray(matrix.regulations) ? matrix.regulations : [];
        if (!regulations.length) {
            return { entry: null, collectionKey: '' };
        }
        const regulationId = normaliseComplianceText(
            requirement.regulationId || requirement.regulation || ''
        );
        const sectionId = normaliseComplianceText(requirement.sectionId || '');
        const requirementId = normaliseComplianceText(
            requirement.requirementId
                || requirement.id
                || requirement.label
                || ''
        );
        const requirementLabel = normaliseComplianceText(requirement.label || '');
        const targetRegKey = normaliseComplianceKey(regulationId);
        let regulation = null;
        if (targetRegKey) {
            regulation = regulations.find((reg) => normaliseComplianceKey(reg && reg.id) === targetRegKey);
        }
        if (!regulation && regulationId) {
            regulation = regulations.find((reg) => normaliseComplianceText(reg && reg.id) === regulationId);
        }
        if (!regulation && regulations.length === 1) {
            regulation = regulations[0];
        }
        if (!regulation || typeof regulation !== 'object') {
            return { entry: null, collectionKey: '' };
        }
        const sections = Array.isArray(regulation.sections) ? regulation.sections : [];
        const targetSectionKey = normaliseComplianceKey(sectionId);
        let section = null;
        if (targetSectionKey) {
            section = sections.find((sec) => normaliseComplianceKey(sec && sec.id) === targetSectionKey);
        }
        if (!section && sectionId) {
            section = sections.find((sec) => normaliseComplianceText(sec && sec.id) === sectionId);
        }
        if (!section && sections.length === 1) {
            section = sections[0];
        }
        if (!section || typeof section !== 'object') {
            return { entry: null, collectionKey: '' };
        }
        const reqType = normaliseComplianceKey(
            requirement.requirementType
                || requirement.type
                || regulation.requirementType
                || ''
        );
        let collectionKey = 'threats';
        if (reqType === 'mitigation') {
            collectionKey = 'mitigations';
        } else if (reqType === 'process') {
            collectionKey = 'processes';
        }
        const collection = Array.isArray(section[collectionKey]) ? section[collectionKey] : null;
        if (!collection) {
            return { entry: null, collectionKey: '' };
        }
        const requirementKey = normaliseComplianceKey(requirementId);
        let entry = null;
        if (requirementKey) {
            entry = collection.find((item) => normaliseComplianceKey(item && item.id) === requirementKey);
        }
        if (!entry && requirementLabel) {
            const labelKey = normaliseComplianceKey(requirementLabel);
            entry = collection.find((item) => {
                if (!item || typeof item !== 'object') return false;
                return normaliseComplianceKey(item.id) === labelKey || normaliseComplianceKey(item.label) === labelKey;
            });
        }
        if (!entry && collection.length === 1) {
            entry = collection[0];
        }
        return { entry: entry || null, collectionKey };
    }

    function removeSuggestionFromMatrix(matrix, suggestion, entryKey = '') {
        if (!matrix || typeof matrix !== 'object' || !suggestion || typeof suggestion !== 'object') {
            return false;
        }
        const requirement = suggestion.requirement && typeof suggestion.requirement === 'object'
            ? suggestion.requirement
            : suggestion;
        if (!requirement || typeof requirement !== 'object') {
            return false;
        }
        const references = Array.isArray(suggestion.projectReferences)
            ? suggestion.projectReferences.filter(Boolean)
            : [];
        const referenceSignatures = new Set();
        references.forEach(reference => {
            const signature = complianceReferenceSignature(reference);
            if (signature) {
                referenceSignatures.add(signature);
            }
        });
        const { entry, collectionKey } = locateRequirementEntry(matrix, requirement);
        if (!entry || typeof entry !== 'object' || !collectionKey) {
            return false;
        }
        if (!Array.isArray(entry.matches) || !entry.matches.length) {
            return false;
        }
        const originalLength = entry.matches.length;
        entry.matches = entry.matches.filter(match => {
            if (!match || typeof match !== 'object') return false;
            const hasEntryKey = entryKey && match.mappingEntryKey && match.mappingEntryKey === entryKey;
            if (hasEntryKey) {
                return false;
            }
            if (referenceSignatures.size) {
                const matchSignature = complianceMatchSignature(match);
                if (referenceSignatures.has(matchSignature)) {
                    return false;
                }
            }
            return true;
        });
        const changed = entry.matches.length !== originalLength;
        if (changed) {
            entry.matched = entry.matches.length > 0;
            const implementedFlag = entry.matches.some((match) => match && match.implemented);
            entry.implemented = implementedFlag;
        }
        return changed;
    }

    function pruneComplianceSuggestionSources(suggestion, entryKey = '', context = null) {
        if (!suggestion || typeof suggestion !== 'object') return false;
        let removed = false;
        if (complianceState.rawBaseline) {
            removed = removeSuggestionFromMatrix(complianceState.rawBaseline, suggestion, entryKey) || removed;
        }
        if (complianceState.rawPayload) {
            removed = removeSuggestionFromMatrix(complianceState.rawPayload, suggestion, entryKey) || removed;
        }
        if (!removed && context && context.entry && context.match) {
            const fallbackSuggestion = buildSuggestionFromContext(context);
            if (fallbackSuggestion) {
                if (complianceState.rawBaseline) {
                    removed = removeSuggestionFromMatrix(complianceState.rawBaseline, fallbackSuggestion, entryKey) || removed;
                }
                if (complianceState.rawPayload) {
                    removed = removeSuggestionFromMatrix(complianceState.rawPayload, fallbackSuggestion, entryKey) || removed;
                }
            }
        }
        return removed;
    }

    function buildSuggestionFromContext(context) {
        if (!context || typeof context !== 'object') return null;
        if (context.suggestion && typeof context.suggestion === 'object') {
            return cloneJson(context.suggestion) || context.suggestion;
        }
        const entry = context.entry && typeof context.entry === 'object' ? context.entry : {};
        const match = context.match && typeof context.match === 'object' ? context.match : {};
        const regulationId = normaliseComplianceText(
            context.regulationId
                || entry.regulationId
                || entry.regulation
                || context.regId
                || ''
        );
        const sectionId = normaliseComplianceText(context.sectionId || entry.sectionId || '');
        const requirementId = normaliseComplianceText(
            context.requirementId
                || entry.requirementId
                || entry.id
                || entry.label
                || ''
        );
        if (!regulationId || (!requirementId && !entry.label)) {
            return null;
        }
        const requirementType = normaliseComplianceText(
            context.requirementType
                || entry.requirementType
                || entry.type
                || ''
        );
        const requirement = {
            regulationId,
            requirementId: requirementId || entry.label || '',
        };
        if (sectionId) requirement.sectionId = sectionId;
        const requirementLabel = normaliseComplianceText(context.requirementLabel || entry.label || '');
        if (requirementLabel) requirement.label = requirementLabel;
        if (requirementType) requirement.requirementType = requirementType;
        const referenceName = normaliseComplianceText(
            context.referenceName
                || match.projectThreatName
                || match.projectThreatId
                || ''
        );
        const referenceId = normaliseComplianceText(
            context.referenceId
                || match.projectThreatId
                || ''
        );
        const mitigationRequirementId = normaliseComplianceText(
            context.mitigationRequirementId
                || match.mitigationRequirementId
                || ''
        );
        const mitigationId = normaliseComplianceText(
            context.mitigationId
                || match.mitigationId
                || ''
        );
        if (!referenceId && !referenceName) {
            return null;
        }
        const referenceSource = normaliseComplianceText(
            context.source
                || context.referenceSource
                || context.referenceType
                || match.source
                || ''
        ) || 'Manual';
        const reference = {
            id: referenceId || referenceName,
            projectThreatId: referenceId || referenceName,
            projectThreatName: referenceName || referenceId,
            mitigationId,
            mitigationRequirementId,
            source: referenceSource,
        };
        const status = context.referenceStatus || (match.implemented ? 'implemented' : '');
        if (status) reference.status = status;
        if (context.evidence) reference.evidence = context.evidence;
        if (context.notes) reference.notes = context.notes;
        const suggestion = {
            requirement,
            projectReferences: [reference],
        };
        if (context.manual != null) {
            suggestion.manual = Boolean(context.manual);
        } else if (match.manual != null) {
            suggestion.manual = Boolean(match.manual);
        } else {
            suggestion.manual = true;
        }
        if (context.confidence) suggestion.confidence = context.confidence;
        if (context.notes) suggestion.notes = context.notes;
        if (context.justification) suggestion.justification = context.justification;
        return suggestion;
    }


    function openComplianceManualEditor(entry, match = null) {
        if (typeof openManualMappingModal !== 'function') return;
        const entryData = entry && typeof entry === 'object' ? entry : {};
        let entryKey = match && match.mappingEntryKey ? match.mappingEntryKey : '';
        if (!entryKey && entry && match) {
            entryKey = resolveMatchMappingEntryKey(entry, match);
            if (entryKey) {
                match.mappingEntryKey = entryKey;
            }
        }
        const suggestion = entryKey ? getComplianceMappingSuggestion(entryKey) : null;
        const requirement = suggestion && typeof suggestion.requirement === 'object' ? suggestion.requirement : {};
        const regulationId = requirement.regulationId || entryData.regulationId || '';
        const sectionId = requirement.sectionId || entryData.sectionId || '';
        const requirementId = requirement.requirementId
            || requirement.label
            || entryData.id
            || entryData.requirementId
            || entryData.label
            || '';
        const requirementLabel = requirement.label
            || entryData.label
            || requirementId;
        const requirementType = requirement.requirementType
            || suggestion?.requirementType
            || entryData.requirementType
            || entryData.type
            || '';
        const references = suggestion && Array.isArray(suggestion.projectReferences)
            ? suggestion.projectReferences.filter(Boolean)
            : [];
        let primaryReference = references.length ? references[0] : {};
        if (match && references.length) {
            const matchId = normaliseComplianceKey(match.projectThreatId || '');
            const matchMitigationReq = normaliseComplianceKey(match.mitigationRequirementId || '');
            const foundReference = references.find(reference => {
                const refId = normaliseComplianceKey(reference.id || reference.projectThreatId || reference.mitigationId || '');
                if (matchId && refId && refId === matchId) return true;
                if (matchMitigationReq) {
                    const refMitigation = normaliseComplianceKey(reference.mitigationRequirementId || '');
                    if (refMitigation && refMitigation === matchMitigationReq) return true;
                }
                return false;
            });
            if (foundReference) primaryReference = foundReference;
        }
        const summaryContext = resolveComplianceMappingSummaryForRegulation(regulationId);
        openManualMappingModal({
            regulationId: normaliseComplianceText(regulationId),
            sectionId: normaliseComplianceText(sectionId),
            requirementId: normaliseComplianceText(requirementId),
            requirementLabel: requirementLabel || '',
            requirementType: normaliseComplianceText(requirementType),
            confidence: suggestion && suggestion.confidence ? suggestion.confidence : '',
            referenceName: primaryReference.name
                || primaryReference.projectThreatName
                || match?.projectThreatName
                || '',
            referenceId: primaryReference.id
                || primaryReference.projectThreatId
                || primaryReference.mitigationId
                || match?.projectThreatId
                || '',
            referenceType: primaryReference.type || '',
            referenceStatus: primaryReference.status
                || (match && match.implemented ? 'implemented' : ''),
            mitigationRequirementId: primaryReference.mitigationRequirementId
                || match?.mitigationRequirementId
                || '',
            evidence: primaryReference.evidence
                || primaryReference.justification
                || suggestion?.justification
                || '',
            notes: suggestion && suggestion.notes ? suggestion.notes : (primaryReference.notes || ''),
            summary: summaryContext.summaryText,
            overallStatus: summaryContext.overallStatus,
            entryKey,
            manual: suggestion ? suggestion.manual !== false : true,
        });
        manualMappingDeleteContext = {
            entry: cloneJson(entryData) || entryData || {},
            match: match ? cloneJson(match) || match : null,
            suggestion: suggestion ? cloneJson(suggestion) || suggestion : null,
            entryKey,
        };
    }

    function confirmDeleteComplianceMappingEntry(entryKey, options = {}) {
        if (!entryKey) {
            setComplianceMappingStatus('Unable to delete this mapping entry.', 'danger');
            return false;
        }
        const onConfirm = options && typeof options.onConfirm === 'function' ? options.onConfirm : null;
        const context = options && typeof options.context === 'object' ? options.context : null;
        const proceed = typeof window !== 'undefined' && typeof window.confirm === 'function'
            ? window.confirm('Delete this compliance mapping entry?')
            : true;
        if (!proceed) return false;
        if (onConfirm) {
            try {
                onConfirm();
            } catch (error) {
                console.warn('Error running delete confirmation callback', error);
            }
        }
        deleteComplianceMappingEntry(entryKey, context);
        return true;
    }

    function mergeComplianceMappingResults(existingResult, newResult) {
        if (!newResult || typeof newResult !== 'object') return existingResult || null;
        if (!existingResult || typeof existingResult !== 'object') return newResult;
        const merged = cloneJson(newResult) || {};
        const existingMapping = existingResult.mapping && typeof existingResult.mapping === 'object'
            ? existingResult.mapping
            : {};
        const mergedMapping = merged.mapping && typeof merged.mapping === 'object'
            ? merged.mapping
            : {};
        const newSuggestions = Array.isArray(mergedMapping.mappings)
            ? mergedMapping.mappings.filter(Boolean)
            : [];
        const existingSuggestions = Array.isArray(existingMapping.mappings)
            ? existingMapping.mappings.filter(Boolean)
            : [];
        const suggestionMap = new Map();
        const dedupedSuggestions = newSuggestions.map(entry => {
            const clone = cloneJson(entry) || entry;
            const key = complianceMappingEntryKey(clone);
            if (key) suggestionMap.set(key, clone);
            return clone;
        });
        existingSuggestions.forEach(entry => {
            if (!entry || typeof entry !== 'object') return;
            const key = complianceMappingEntryKey(entry);
            if (key && suggestionMap.has(key)) {
                const candidate = suggestionMap.get(key);
                if (candidate && entry.manual && (!candidate.manual || candidate.manual === false)) {
                    candidate.manual = true;
                }
                return;
            }
            const clone = cloneJson(entry) || entry;
            const cloneKey = complianceMappingEntryKey(clone);
            if (cloneKey && !suggestionMap.has(cloneKey)) {
                suggestionMap.set(cloneKey, clone);
                dedupedSuggestions.push(clone);
            }
        });
        mergedMapping.mappings = dedupedSuggestions;

        const newUnresolved = Array.isArray(mergedMapping.unresolved)
            ? mergedMapping.unresolved.filter(Boolean)
            : [];
        const existingUnresolved = Array.isArray(existingMapping.unresolved)
            ? existingMapping.unresolved.filter(Boolean)
            : [];
        const unresolvedMap = new Map();
        const dedupedUnresolved = newUnresolved.map(entry => {
            const clone = cloneJson(entry) || entry;
            const key = complianceMappingEntryKey(clone);
            if (key) unresolvedMap.set(key, clone);
            return clone;
        });
        existingUnresolved.forEach(entry => {
            if (!entry || typeof entry !== 'object') return;
            const key = complianceMappingEntryKey(entry);
            if (key && unresolvedMap.has(key)) return;
            const clone = cloneJson(entry) || entry;
            const cloneKey = complianceMappingEntryKey(clone);
            if (cloneKey && !unresolvedMap.has(cloneKey)) {
                unresolvedMap.set(cloneKey, clone);
                dedupedUnresolved.push(clone);
            }
        });
        mergedMapping.unresolved = dedupedUnresolved;

        if (!mergedMapping.summary && existingMapping.summary) {
            mergedMapping.summary = existingMapping.summary;
        }
        if (!mergedMapping.overallStatus && existingMapping.overallStatus) {
            mergedMapping.overallStatus = existingMapping.overallStatus;
        }
        if (!mergedMapping.regulationSummaries && existingMapping.regulationSummaries) {
            mergedMapping.regulationSummaries = cloneJson(existingMapping.regulationSummaries);
        }

        const existingRegulationIds = Array.isArray(existingResult.regulationIds)
            ? existingResult.regulationIds.filter(Boolean)
            : [];
        const mergedRegulationIdSet = new Set(
            Array.isArray(merged.regulationIds) ? merged.regulationIds.filter(Boolean) : [],
        );
        existingRegulationIds.forEach(id => mergedRegulationIdSet.add(id));
        merged.regulationIds = Array.from(mergedRegulationIdSet);

        const existingRequestedIds = Array.isArray(existingResult.requestedRegulations)
            ? existingResult.requestedRegulations.filter(Boolean)
            : [];
        const mergedRequestedSet = new Set(
            Array.isArray(merged.requestedRegulations)
                ? merged.requestedRegulations.filter(Boolean)
                : [],
        );
        existingRequestedIds.forEach(id => mergedRequestedSet.add(id));
        if (mergedRequestedSet.size) {
            merged.requestedRegulations = Array.from(mergedRequestedSet);
        }

        if (!merged.project && existingResult.project) {
            merged.project = cloneJson(existingResult.project);
        }

        merged.mapping = mergedMapping;
        return merged;
    }

    function renderMatchesCell(entry) {
        const cell = document.createElement('td');
        cell.classList.add('align-top');
        const actionBar = document.createElement('div');
        actionBar.className = 'd-flex justify-content-end mb-2';
        const manageBtn = document.createElement('button');
        manageBtn.type = 'button';
        manageBtn.className = 'btn btn-outline-secondary btn-sm';
        manageBtn.innerHTML = '<i class="bi bi-plus-lg"></i>';
        manageBtn.title = 'Add mapping';
        manageBtn.setAttribute('aria-label', 'Add mapping');
        manageBtn.addEventListener('click', () => {
            openComplianceManualEditor(entry);
        });
        actionBar.appendChild(manageBtn);
        cell.appendChild(actionBar);

        const matches = Array.isArray(entry.matches) ? entry.matches : [];
        if (!matches.length) {
            const empty = document.createElement('span');
            empty.className = 'text-muted small';
            empty.textContent = 'No linked project items';
            cell.appendChild(empty);
            return cell;
        }

        matches.forEach(match => {
            if (!match) return;
            const resolvedEntryKey = resolveMatchMappingEntryKey(entry, match);
            if (resolvedEntryKey && !match.mappingEntryKey) {
                match.mappingEntryKey = resolvedEntryKey;
            }
            const row = document.createElement('div');
            row.className = 'compliance-match d-flex flex-wrap align-items-center gap-2 mb-2';
            if (match.projectThreatId) {
                const idCode = document.createElement('code');
                idCode.textContent = match.projectThreatId;
                row.appendChild(idCode);
            }
            if (match.projectThreatName && match.projectThreatName !== match.projectThreatId) {
                const nameSpan = document.createElement('span');
                nameSpan.textContent = match.projectThreatName;
                row.appendChild(nameSpan);
            }
            if (match.mitigationRequirementId) {
                const reqBadge = document.createElement('span');
                reqBadge.className = 'badge bg-light text-dark border';
                reqBadge.textContent = match.mitigationRequirementId;
                row.appendChild(reqBadge);
            }
            if (entry.type === 'mitigation' && match.mitigationId) {
                const midBadge = document.createElement('span');
                midBadge.className = 'badge bg-secondary';
                midBadge.textContent = match.mitigationId;
                row.appendChild(midBadge);
            }
            if (match.source) {
                const sourceBadge = document.createElement('span');
                sourceBadge.className = 'badge bg-info text-dark';
                sourceBadge.textContent = match.source;
                row.appendChild(sourceBadge);
            }
            const statusBadge = document.createElement('span');
            const isImplemented = !!match.implemented;
            if ((entry.type || '').toLowerCase() === 'process') {
                statusBadge.className = `badge ${isImplemented ? 'bg-success' : 'bg-warning text-dark'}`;
                statusBadge.textContent = isImplemented ? 'Complete' : 'In progress';
            } else if ((entry.type || '').toLowerCase() === 'mitigation') {
                statusBadge.className = `badge ${isImplemented ? 'bg-success' : 'bg-warning text-dark'}`;
                statusBadge.textContent = isImplemented ? 'Implemented' : 'Planned';
            } else {
                statusBadge.className = `badge ${isImplemented ? 'bg-success' : 'bg-warning text-dark'}`;
                statusBadge.textContent = isImplemented ? 'Mitigated' : 'Pending';
            }
            row.appendChild(statusBadge);

            const controlsWrap = document.createElement('div');
            controlsWrap.className = 'ms-auto d-flex flex-wrap align-items-center gap-1';
            const editBtn = document.createElement('button');
            editBtn.type = 'button';
            editBtn.className = 'btn btn-link btn-sm px-0 text-decoration-none';
            editBtn.innerHTML = '<i class="bi bi-pencil-square me-1"></i>Edit';
            editBtn.addEventListener('click', () => {
                if (!match.mappingEntryKey && resolvedEntryKey) {
                    match.mappingEntryKey = resolvedEntryKey;
                }
                openComplianceManualEditor(entry, match);
            });
            controlsWrap.appendChild(editBtn);
            if (match.mappingEntryKey) {
                const deleteBtn = document.createElement('button');
                deleteBtn.type = 'button';
                deleteBtn.className = 'btn btn-link btn-sm text-danger px-0';
                deleteBtn.innerHTML = '<i class="bi bi-trash me-1"></i>Delete';
                deleteBtn.addEventListener('click', () => {
                    confirmDeleteComplianceMappingEntry(match.mappingEntryKey, {
                        context: { entry, match },
                    });
                });
                controlsWrap.appendChild(deleteBtn);
            }
            if (controlsWrap.childElementCount > 0) {
                row.appendChild(controlsWrap);
            }
            cell.appendChild(row);
        });
        return cell;
    }

    function renderComplianceTable() {
        if (!complianceTableBody) return;
        const entries = Array.isArray(complianceState.filteredEntries)
            ? complianceState.filteredEntries
            : [];
        complianceTableBody.innerHTML = '';
        if (!entries.length) {
            const emptyRow = document.createElement('tr');
            const cell = document.createElement('td');
            cell.colSpan = 4;
            cell.className = 'text-center text-muted py-4';
            cell.textContent = 'No regulatory mappings match the selected filters yet.';
            emptyRow.appendChild(cell);
            complianceTableBody.appendChild(emptyRow);
        } else {
            entries.forEach(entry => {
                const row = document.createElement('tr');
                row.appendChild(renderRequirementCell(entry));
                row.appendChild(renderSectionCell(entry));
                row.appendChild(renderCoverageCell(entry));
                row.appendChild(renderMatchesCell(entry));
                complianceTableBody.appendChild(row);
            });
        }
        if (complianceResultsCount) {
            complianceResultsCount.textContent = String(entries.length);
        }
    }

    function recomputeComplianceView() {
        updateComplianceIecFilterVisibility();
        if (!complianceUtils || !complianceState.viewModel) {
            complianceState.filteredEntries = [];
            complianceState.counts = { total: 0, matched: 0, implemented: 0 };
            renderComplianceHeatmap();
            renderComplianceTable();
            updateComplianceSummary();
            updateComplianceProjectSummary();
            return;
        }
        const { entries, counts } = complianceUtils.applyComplianceFilters(
            complianceState.viewModel,
            complianceState.filters,
        );
        complianceState.filteredEntries = entries;
        complianceState.counts = counts;
        renderComplianceHeatmap();
        renderComplianceTable();
        updateComplianceSummary();
        updateComplianceProjectSummary();
        if (complianceState.mappingResult) {
            renderComplianceMappingResult(complianceState.mappingResult, { refreshOnly: true });
        }
    }

    async function loadPersistedComplianceMapping(projectName) {
        const trimmedName = normaliseComplianceText(projectName);
        if (!trimmedName || complianceState.mappingResult) return false;
        try {
            const cacheBuster = Date.now();
            const response = await fetch(
                `/compliance-mapping/latest?project=${encodeURIComponent(trimmedName)}&_=${cacheBuster}`,
                {
                    cache: 'no-store',
                    headers: { 'Cache-Control': 'no-cache' },
                },
            );
            if (response.status === 404) {
                return false;
            }
            if (!response.ok) {
                console.warn(`[Compliance] Failed to load persisted mapping (${response.status})`);
                return false;
            }
            const payload = await response.json();
            if (!payload || typeof payload !== 'object') return false;
            complianceState.mappingResult = payload;
            refreshComplianceMappingProjection();
            renderComplianceMappingResult(payload, { suppressDisplay: true });
            markComplianceMappingDirty(false);
            updateComplianceSaveButtonState();
            return true;
        } catch (error) {
            console.warn('[Compliance] Unable to load persisted mapping', error);
            return false;
        }
    }

    function clearComplianceMappingResultView() {
        if (complianceMappingGeneratedAt) complianceMappingGeneratedAt.textContent = '';
        if (complianceMappingSummary) complianceMappingSummary.innerHTML = '';
        if (complianceMappingSuggestions) complianceMappingSuggestions.innerHTML = '';
        if (complianceMappingUnresolved) complianceMappingUnresolved.innerHTML = '';
        if (complianceMappingResult) complianceMappingResult.classList.add('d-none');
    }

    function updateComplianceSaveButtonState() {
        if (!complianceSaveBtn) return;
        const hasMapping = !!complianceState.mappingResult;
        const emphasise = hasMapping && complianceState.mappingDirty && !complianceMappingSaving;
        complianceSaveBtn.disabled = !hasMapping || complianceMappingSaving;
        complianceSaveBtn.classList.toggle('btn-outline-success', emphasise);
        complianceSaveBtn.classList.toggle('btn-outline-secondary', !emphasise);
        if (complianceSaveBtnText) {
            complianceSaveBtnText.textContent = complianceMappingSaving ? 'Saving...' : 'Save';
        }
    }

    function markComplianceMappingDirty(isDirty = true) {
        complianceState.mappingDirty = !!isDirty;
        updateComplianceSaveButtonState();
    }

    function prepareComplianceMappingSavePayload() {
        if (!complianceState.mappingResult || typeof complianceState.mappingResult !== 'object') {
            return null;
        }
        const snapshot = cloneJson(complianceState.mappingResult) || {};
        const projectInfo = snapshot.project && typeof snapshot.project === 'object' ? snapshot.project : {};
        snapshot.project = projectInfo;
        const resolvedName = normaliseComplianceText(resolveComplianceProjectName());
        const fallbackName = normaliseComplianceText(projectInfo.project || projectInfo.name || projectInfo.id || '');
        const projectIdentifier = resolvedName || fallbackName;
        if (!projectIdentifier) return null;
        if (!projectInfo.project) {
            projectInfo.project = resolvedName || projectInfo.project || projectIdentifier;
        }
        const mappingBlock = snapshot.mapping && typeof snapshot.mapping === 'object' ? snapshot.mapping : {};
        snapshot.mapping = mappingBlock;
        const suggestions = Array.isArray(mappingBlock.mappings) ? mappingBlock.mappings.filter(Boolean) : [];
        mappingBlock.mappings = suggestions.map(entry => {
            if (!entry || typeof entry !== 'object') return entry;
            const normalisedEntry = { ...entry };
            normalisedEntry.manual = Boolean(entry.manual);
            if (Array.isArray(entry.projectReferences)) {
                normalisedEntry.projectReferences = entry.projectReferences.map(reference => {
                    if (!reference || typeof reference !== 'object') return reference;
                    const normalisedRef = { ...reference };
                    if (!normalisedRef.source) {
                        normalisedRef.source = normalisedEntry.manual ? 'Manual' : 'AI';
                    }
                    return normalisedRef;
                });
            }
            return normalisedEntry;
        });
        if (!Array.isArray(mappingBlock.unresolved)) {
            mappingBlock.unresolved = [];
        }
        snapshot.generatedAt = new Date().toISOString();
        return {
            project: projectIdentifier,
            payload: {
                project: projectIdentifier,
                result: snapshot,
            },
            result: snapshot,
        };
    }

    async function persistComplianceMappingSnapshot(options = {}) {
        if (complianceMappingSaving) return false;
        const { silent = false } = options;
        const prepared = prepareComplianceMappingSavePayload();
        if (!prepared) {
            setComplianceMappingStatus('Select an active project before saving the compliance mapping.', 'warning');
            return false;
        }
        complianceMappingSaving = true;
        updateComplianceSaveButtonState();
        if (!silent) {
            setComplianceMappingStatus('Saving compliance mapping...', 'info');
        }
        try {
            const response = await fetch('/compliance-mapping/manual', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(prepared.payload),
            });
            let data = {};
            try {
                data = await response.json();
            } catch (_) { /* ignore */ }
            if (!response.ok) {
                const message = (data && data.error) || `Failed to save compliance mapping (${response.status})`;
                setComplianceMappingStatus(message, 'danger');
                return false;
            }
            const savedResult = data && typeof data.result === 'object' ? data.result : prepared.result;
            complianceState.mappingResult = savedResult;
            refreshComplianceMappingProjection();
            renderComplianceMappingResult(savedResult);
            markComplianceMappingDirty(false);
            if (!silent) {
                setComplianceMappingStatus('Compliance mapping saved.', 'success');
            }
            return true;
        } catch (error) {
            setComplianceMappingStatus(`Unable to save compliance mapping: ${error && error.message ? error.message : error}`, 'danger');
            return false;
        } finally {
            complianceMappingSaving = false;
            updateComplianceSaveButtonState();
        }
    }

    async function ensureComplianceMappingSaved(options = {}) {
        if (!complianceState.mappingDirty || !complianceState.mappingResult) return true;
        return persistComplianceMappingSnapshot(options);
    }

    function sendComplianceMappingBeacon() {
        if (typeof navigator === 'undefined' || typeof navigator.sendBeacon !== 'function') return false;
        const prepared = prepareComplianceMappingSavePayload();
        if (!prepared) return false;
        try {
            const blob = new Blob([JSON.stringify(prepared.payload)], { type: 'application/json' });
            return navigator.sendBeacon('/compliance-mapping/manual', blob);
        } catch (error) {
            console.warn('[Compliance] sendBeacon failed', error);
            return false;
        }
    }

    updateComplianceSaveButtonState();

    function applyComplianceMappingToMatrix(result) {
        if (
            !result
            || typeof result !== 'object'
            || !complianceState.rawPayload
            || !complianceUtils
            || typeof complianceUtils.mapComplianceData !== 'function'
        ) {
            return false;
        }

        const mapping = result.mapping && typeof result.mapping === 'object' ? result.mapping : {};
        const suggestions = Array.isArray(mapping.mappings) ? mapping.mappings : [];
        if (!suggestions.length) {
            return false;
        }

        const regulations = Array.isArray(complianceState.rawPayload.regulations)
            ? complianceState.rawPayload.regulations
            : [];
        if (!regulations.length) {
            return false;
        }

        const normaliseText = (value) => {
            if (value == null) return '';
            if (typeof value === 'string') return value.trim();
            return String(value).trim();
        };
        const normaliseKey = (value) => normaliseText(value).toLowerCase();

        const regulationIndex = new Map();
        regulations.forEach((regulation) => {
            if (!regulation || typeof regulation !== 'object') return;
            const regKey = normaliseKey(regulation.id);
            if (!regKey) return;
            regulationIndex.set(regKey, regulation);
        });

        let updated = false;

        suggestions.forEach((suggestion) => {
            if (!suggestion || typeof suggestion !== 'object') return;
            const requirement = suggestion.requirement && typeof suggestion.requirement === 'object'
                ? suggestion.requirement
                : null;
            if (!requirement) return;

            const regulation = regulationIndex.get(normaliseKey(requirement.regulationId));
            if (!regulation) return;

            const sections = Array.isArray(regulation.sections) ? regulation.sections : [];
            if (!sections.length) return;

            const section = sections.find((entry) => normaliseKey(entry && entry.id) === normaliseKey(requirement.sectionId));
            if (!section || typeof section !== 'object') return;

            const requirementTypeKey = normaliseKey(requirement.requirementType || requirement.type);
            let collectionKey = 'threats';
            if (requirementTypeKey === 'mitigation') {
                collectionKey = 'mitigations';
            } else if (requirementTypeKey === 'process') {
                collectionKey = 'processes';
            }

            const collection = Array.isArray(section[collectionKey]) ? section[collectionKey] : null;
            if (!collection) return;

            const requirementIdKey = normaliseKey(requirement.requirementId);
            let entry = collection.find((item) => normaliseKey(item && item.id) === requirementIdKey);
            if (!entry && requirement.label) {
                const labelKey = normaliseKey(requirement.label);
                entry = collection.find((item) => {
                    if (!item || typeof item !== 'object') return false;
                    return normaliseKey(item.id) === labelKey || normaliseKey(item.label) === labelKey;
                });
            }
            if (!entry || typeof entry !== 'object') return;

            if (!Array.isArray(entry.matches)) {
                entry.matches = [];
            }

            const existingSignatures = new Set();
            entry.matches.forEach((match) => {
                if (!match || typeof match !== 'object') return;
                const signature = [
                    normaliseKey(match.projectThreatId || match.id),
                    normaliseKey(match.mitigationId || ''),
                    normaliseKey(match.mitigationRequirementId || ''),
                    normaliseKey(match.source || ''),
                ].join('::');
                existingSignatures.add(signature);
            });

            const references = Array.isArray(suggestion.projectReferences) ? suggestion.projectReferences : [];
            if (!references.length) return;

            let addedMatch = false;
            references.forEach((reference) => {
                if (!reference || typeof reference !== 'object') return;
                const referenceId = normaliseText(reference.id || reference.projectThreatId || reference.mitigationId);
                const referenceName = normaliseText(reference.name || reference.projectThreatName || referenceId);
                if (!referenceId && !referenceName) return;
                const statusKey = normaliseKey(reference.status);
                const implemented = ['implemented', 'complete', 'done'].includes(statusKey);
                let referenceSource = normaliseText(reference.source) || (suggestion.manual ? 'Manual' : 'AI');
                if (referenceSource.toLowerCase() === 'llm') {
                    referenceSource = 'AI';
                }
                const match = {
                    projectThreatId: referenceId || referenceName,
                    projectThreatName: referenceName || referenceId || '',
                    implemented,
                    source: referenceSource,
                };
                match.mappingEntryKey = complianceMappingEntryKey(suggestion);
                if (collectionKey === 'mitigations' && referenceId) {
                    match.mitigationId = referenceId;
                }
                const mitigationRequirementId = normaliseText(reference.mitigationRequirementId);
                if (mitigationRequirementId) {
                    match.mitigationRequirementId = mitigationRequirementId;
                }
                const matchSignature = [
                    normaliseKey(match.projectThreatId),
                    normaliseKey(match.mitigationId || ''),
                    normaliseKey(match.mitigationRequirementId || ''),
                    normaliseKey(match.source || ''),
                ].join('::');
                if (existingSignatures.has(matchSignature)) return;
                existingSignatures.add(matchSignature);
                entry.matches.push(match);
                addedMatch = true;
            });

            if (addedMatch) {
                entry.matched = true;
                if (collectionKey === 'mitigations') {
                    entry.implemented = entry.matches.some((match) => match && match.implemented);
                }
                updated = true;
            }
        });

        if (!updated) {
            return false;
        }

        complianceState.viewModel = complianceUtils.mapComplianceData(complianceState.rawPayload || {});
        rebuildManualMappingCaches();
        updateManualMappingSuggestionLists();
        updateComplianceFacets();
        recomputeComplianceView();
        return true;
    }

    function refreshComplianceMappingProjection() {
        if (!complianceUtils) return;
        if (complianceState.rawBaseline) {
            complianceState.rawPayload = cloneJson(complianceState.rawBaseline) || complianceState.rawPayload;
        }
        if (complianceState.mappingResult) {
            const applied = applyComplianceMappingToMatrix(complianceState.mappingResult);
            if (!applied) {
                updateComplianceFacets();
                recomputeComplianceView();
            }
        } else if (complianceState.rawPayload) {
            complianceState.viewModel = complianceUtils.mapComplianceData(complianceState.rawPayload || {});
            rebuildManualMappingCaches();
            updateManualMappingSuggestionLists();
            updateComplianceFacets();
            recomputeComplianceView();
        } else {
            rebuildManualMappingCaches();
            updateManualMappingSuggestionLists();
            updateComplianceFacets();
            recomputeComplianceView();
        }
    }

    async function loadComplianceMatrix(force = false) {
        if (!complianceUtils) {
            setComplianceStatus('Compliance utilities are unavailable in this build.', 'danger');
            return;
        }
        if (complianceLoading) return;
        setComplianceMappingStatus('');
        if (force) {
            complianceState.fetchedAt = 0;
            viewState.complianceLoaded = false;
        }
        const now = Date.now();
        if (!force && complianceState.viewModel && now - complianceState.fetchedAt < COMPLIANCE_CACHE_MS) {
            recomputeComplianceView();
            updateComplianceProjectSummary();
            return;
        }
        const projectName = resolveComplianceProjectName();
        let url = '/compliance-matrix';
        if (projectName) {
            url += `?project=${encodeURIComponent(projectName)}`;
        }
        complianceLoading = true;
        viewState.complianceBusy = true;
        setComplianceStatus('Loading compliance matrix...', 'info');
        try {
            const response = await fetch(url);
            if (!response.ok) {
                let message = `Failed to load compliance data (${response.status})`;
                try {
                    const errorPayload = await response.json();
                    if (errorPayload && errorPayload.error) message = errorPayload.error;
                } catch (_) { /* ignore */ }
                setComplianceStatus(message, 'danger');
                complianceState.rawPayload = null;
                complianceState.viewModel = null;
                complianceState.project = null;
                complianceState.filteredEntries = [];
                complianceState.counts = { total: 0, matched: 0, implemented: 0 };
                renderComplianceHeatmap();
                renderComplianceTable();
                updateComplianceSummary();
                updateComplianceProjectSummary();
                return;
            }
            const payload = await response.json();
            complianceState.rawPayload = payload || null;
            complianceState.rawBaseline = cloneJson(payload || {});
            complianceState.viewModel = complianceUtils.mapComplianceData(payload || {});
            rebuildManualMappingCaches();
            updateManualMappingSuggestionLists();
            const payloadProject = payload && payload.project ? payload.project : null;
            complianceState.project = payloadProject;
            complianceState.fetchedAt = Date.now();
            viewState.complianceLoaded = true;
            const existingMapping = complianceState.mappingResult;
            const currentProjectKey = complianceProjectKey(payloadProject);
            const mappingProjectKey = existingMapping ? complianceProjectKey(existingMapping.project) : '';
            const mappingApplicable = !!existingMapping
                && (!currentProjectKey || !mappingProjectKey || currentProjectKey === mappingProjectKey);
            let mappingApplied = false;
            if (mappingApplicable) {
                refreshComplianceMappingProjection();
                mappingApplied = true;
            } else if (existingMapping) {
                complianceState.mappingResult = null;
                markComplianceMappingDirty(false);
                updateComplianceSaveButtonState();
            }
            if (!mappingApplied) {
                updateComplianceFacets();
                recomputeComplianceView();
            }
            if (mappingApplicable) {
                renderComplianceMappingResult(existingMapping, { suppressDisplay: true });
            } else if (!complianceState.mappingResult && complianceMappingResult) {
                complianceMappingResult.classList.add('d-none');
            }
            if (!complianceState.mappingResult) {
                const persistedProjectName = payloadProject && payloadProject.project
                    ? payloadProject.project
                    : projectName;
                await loadPersistedComplianceMapping(persistedProjectName);
            }
            const hasProject = payload && payload.project && payload.project.project;
            if (!hasProject) {
                setComplianceStatus('No active project selected. Showing reference mappings only.', 'warning');
            } else {
                setComplianceStatus('', 'info');
            }
        } catch (error) {
            setComplianceStatus(`Failed to load compliance data: ${error && error.message ? error.message : error}`, 'danger');
            console.error('Failed to load compliance matrix', error);
            complianceState.rawPayload = null;
        } finally {
            complianceLoading = false;
            viewState.complianceBusy = false;
            updateComplianceProjectSummary();
        }
    }

    function exportComplianceCsv() {
        const entries = Array.isArray(complianceState.filteredEntries)
            ? complianceState.filteredEntries
            : [];
        if (!entries.length) {
            setComplianceStatus('No rows available to export for the selected filters.', 'warning');
            return;
        }
        const header = [
            'Regulation',
            'Section',
            'Citation',
            'Type',
            'Requirement ID',
            'Requirement Label',
            'Maturity',
            'Tags',
            'Mapped',
            'Implemented',
            'Matches',
        ];
        const rows = entries.map(entry => {
            const maturityText = Array.isArray(entry.maturity) ? entry.maturity.join('; ') : '';
            const tagsText = Array.isArray(entry.tags) ? entry.tags.join('; ') : '';
            const matchesText = Array.isArray(entry.matches)
                ? entry.matches
                    .map(match => {
                        if (!match) return '';
                        const parts = [];
                        if (match.projectThreatId) parts.push(match.projectThreatId);
                        if (match.projectThreatName && match.projectThreatName !== match.projectThreatId) {
                            parts.push(match.projectThreatName);
                        }
                        parts.push(match.implemented ? '[implemented]' : '[planned]');
                        return parts.join(' ');
                    })
                    .filter(Boolean)
                    .join('; ')
                : '';
            return [
                entry.regulationShortName || entry.regulationName || entry.regulationId || '',
                entry.sectionTitle || '',
                entry.sectionCitation || '',
                entry.type || '',
                entry.id || '',
                entry.label || '',
                maturityText,
                tagsText,
                entry.matched ? 'Yes' : 'No',
                entry.implemented ? 'Yes' : 'No',
                matchesText,
            ];
        });
        const csvLines = [header, ...rows].map(row => row
            .map(value => {
                const text = value == null ? '' : String(value);
                return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
            })
            .join(','));
        const csvContent = csvLines.join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const baseName = complianceState.filters.regulation ? `compliance_${complianceState.filters.regulation}` : 'compliance_matrix';
        link.href = URL.createObjectURL(blob);
        link.download = `${baseName}.csv`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
        setComplianceStatus(`Exported ${entries.length} entr${entries.length === 1 ? 'y' : 'ies'} to CSV.`, 'success');
    }

    function setComplianceMappingStatus(message, tone = 'info') {
        if (!complianceMappingStatus) return;
        complianceMappingStatus.classList.add('alert');
        const classes = ['alert-info', 'alert-success', 'alert-warning', 'alert-danger'];
        classes.forEach(cls => complianceMappingStatus.classList.remove(cls));
        if (!message) {
            complianceMappingStatus.classList.add('d-none');
            complianceMappingStatus.textContent = '';
            return;
        }
        let toneClass = 'alert-info';
        if (tone === 'success') toneClass = 'alert-success';
        else if (tone === 'warning') toneClass = 'alert-warning';
        else if (tone === 'danger') toneClass = 'alert-danger';
        complianceMappingStatus.classList.remove('d-none');
        complianceMappingStatus.classList.add(toneClass);
        complianceMappingStatus.textContent = message;
    }

    function clearComplianceManualAlert() {
        if (!complianceManualMappingAlert) return;
        complianceManualMappingAlert.classList.add('d-none');
        complianceManualMappingAlert.textContent = '';
    }

    function showComplianceManualError(message) {
        if (!complianceManualMappingAlert) return;
        complianceManualMappingAlert.classList.remove('d-none');
        complianceManualMappingAlert.textContent = message || 'Unable to save the manual mapping entry.';
    }

    function rebuildManualMappingCaches() {
        manualMappingCaches.regulations.clear();
        manualMappingCaches.sectionsByReg.clear();
        manualMappingCaches.requirementsByReg.clear();
        manualMappingCaches.requirementsByRegSection.clear();
        manualMappingCaches.requirementIndex.clear();
        manualMappingCaches.referenceNames = [];
        manualMappingCaches.referenceIds = [];
        manualMappingCaches.mitigationRequirementIds = [];

        if (complianceState.viewModel && Array.isArray(complianceState.viewModel.regulations)) {
            complianceState.viewModel.regulations.forEach((regulation) => {
                if (!regulation || !regulation.id) return;
                const regId = normaliseComplianceText(regulation.id);
                const regKey = normaliseComplianceKey(regId);
                if (!regId || !regKey) return;

                manualMappingCaches.regulations.set(regKey, {
                    id: regId,
                    label: normaliseComplianceText(regulation.shortName || regulation.name || regId) || regId,
                });

                const sections = Array.isArray(regulation.sections) ? regulation.sections : [];
                const sectionMap = new Map();
                const requirementMap = new Map();

                sections.forEach((section) => {
                    if (!section) return;
                    const sectionId = normaliseComplianceText(section.id);
                    const sectionKey = normaliseComplianceKey(sectionId);
                    const sectionLabel = normaliseComplianceText(
                        section.title || section.summary || section.citation || sectionId,
                    );
                    if (sectionId && !sectionMap.has(sectionKey)) {
                        sectionMap.set(sectionKey, { id: sectionId, label: sectionLabel || sectionId });
                    }

                    const pushRequirement = (item, typeHint) => {
                        if (!item) return;
                        const requirementId = normaliseComplianceText(item.id);
                        if (!requirementId) return;
                        const requirementKey = normaliseComplianceKey(requirementId);
                        const label = normaliseComplianceText(item.label || item.name || requirementId);
                        let reqType = normaliseComplianceText(item.requirementType || item.type || '');
                        if (!reqType) {
                            if (typeHint === 'process') reqType = 'process';
                            else if (typeHint === 'mitigation') reqType = 'mitigation';
                            else reqType = 'threat';
                        }
                        const requirement = {
                            id: item.id || requirementId,
                            label: label || requirementId,
                            type: reqType || 'threat',
                            sectionId: sectionId || '',
                        };
                        if (!requirementMap.has(requirementKey)) {
                            requirementMap.set(requirementKey, requirement);
                        }
                        const sectionListKey = `${regKey}::${sectionKey}`;
                        if (!manualMappingCaches.requirementsByRegSection.has(sectionListKey)) {
                            manualMappingCaches.requirementsByRegSection.set(sectionListKey, []);
                        }
                        const sectionList = manualMappingCaches.requirementsByRegSection.get(sectionListKey);
                        if (sectionList && !sectionList.some(entry => normaliseComplianceKey(entry.id) === requirementKey)) {
                            sectionList.push(requirement);
                        }
                        manualMappingCaches.requirementIndex.set(`${regKey}::${requirementKey}`, requirement);
                    };

                    const threatItems = Array.isArray(section.threats) ? section.threats : [];
                    threatItems.forEach(item => pushRequirement(item, 'threat'));

                    const mitigationItems = Array.isArray(section.mitigations) ? section.mitigations : [];
                    mitigationItems.forEach(item => pushRequirement(item, 'mitigation'));

                    const processItems = Array.isArray(section.processes) ? section.processes : [];
                    processItems.forEach(item => pushRequirement(item, 'process'));
                });

                manualMappingCaches.sectionsByReg.set(regKey, Array.from(sectionMap.values()));
                manualMappingCaches.requirementsByReg.set(regKey, Array.from(requirementMap.values()));
            });
        }

        const projectInfo = complianceState.rawPayload && complianceState.rawPayload.project
            ? complianceState.rawPayload.project
            : null;
        const threats = projectInfo && Array.isArray(projectInfo.threats) ? projectInfo.threats : [];
        const nameSet = new Set();
        const idSet = new Set();
        const mitigationSet = new Set();
        threats.forEach((threat) => {
            if (!threat || typeof threat !== 'object') return;
            const threatName = normaliseComplianceText(threat.name || threat.title || threat.id);
            const threatId = normaliseComplianceText(threat.id || threat.threatId);
            const mitigationRequirementId = normaliseComplianceText(threat.mitigationRequirementId);
            if (threatName) nameSet.add(threatName);
            if (threatId) idSet.add(threatId);
            if (mitigationRequirementId) mitigationSet.add(mitigationRequirementId);
        });
        manualMappingCaches.referenceNames = Array.from(nameSet);
        manualMappingCaches.referenceIds = Array.from(idSet);
        manualMappingCaches.mitigationRequirementIds = Array.from(mitigationSet);
    }

    function populateManualMappingSectionOptions(regulationId) {
        if (!manualMappingSectionOptionsList) return;
        manualMappingSectionOptionsList.innerHTML = '';
        const regKey = normaliseComplianceKey(regulationId);
        const sectionsSource = regKey
            ? manualMappingCaches.sectionsByReg.get(regKey) || []
            : Array.from(manualMappingCaches.sectionsByReg.values()).reduce((acc, list) => {
                if (Array.isArray(list) && list.length) {
                    acc.push(...list);
                }
                return acc;
            }, []);
        const fragment = document.createDocumentFragment();
        const seen = new Set();
        sectionsSource.forEach((section) => {
            if (!section || !section.id) return;
            const key = normaliseComplianceKey(section.id);
            if (seen.has(key)) return;
            seen.add(key);
            const option = document.createElement('option');
            option.value = section.id;
            if (section.label && section.label !== section.id) {
                option.textContent = `${section.label} (${section.id})`;
            } else {
                option.textContent = section.id;
            }
            fragment.appendChild(option);
        });
        manualMappingSectionOptionsList.appendChild(fragment);
    }

    function populateManualMappingRequirementOptions(regulationId, sectionId) {
        if (!manualMappingRequirementOptionsList) return;
        manualMappingRequirementOptionsList.innerHTML = '';
        if (manualMappingRequirementLabelOptionsList) {
            manualMappingRequirementLabelOptionsList.innerHTML = '';
        }
        const regKey = normaliseComplianceKey(regulationId);
        const sectionKey = normaliseComplianceKey(sectionId);
        const allRequirements = regKey
            ? manualMappingCaches.requirementsByReg.get(regKey) || []
            : Array.from(manualMappingCaches.requirementsByReg.values()).reduce((acc, list) => {
                if (Array.isArray(list) && list.length) {
                    acc.push(...list);
                }
                return acc;
            }, []);
        const sectionSpecific = regKey && sectionKey
            ? manualMappingCaches.requirementsByRegSection.get(`${regKey}::${sectionKey}`) || []
            : [];
        const source = sectionKey && sectionSpecific.length ? sectionSpecific : allRequirements;
        const fragment = document.createDocumentFragment();
        const labelFragment = document.createDocumentFragment();
        const seenRequirements = new Set();
        const seenLabels = new Set();
        source.forEach((requirement) => {
            if (!requirement || !requirement.id) return;
            const requirementKey = normaliseComplianceKey(requirement.id);
            if (!seenRequirements.has(requirementKey)) {
                seenRequirements.add(requirementKey);
                const option = document.createElement('option');
                option.value = requirement.id;
                if (requirement.label && requirement.label !== requirement.id) {
                    option.textContent = `${requirement.label} (${requirement.id})`;
                } else {
                    option.textContent = requirement.id;
                }
                fragment.appendChild(option);
            }
            const labelValue = requirement.label || requirement.id;
            const labelKey = normaliseComplianceKey(labelValue);
            if (manualMappingRequirementLabelOptionsList && labelValue && !seenLabels.has(labelKey)) {
                seenLabels.add(labelKey);
                const labelOption = document.createElement('option');
                labelOption.value = labelValue;
                labelOption.textContent = labelValue;
                labelFragment.appendChild(labelOption);
            }
        });
        manualMappingRequirementOptionsList.appendChild(fragment);
        if (manualMappingRequirementLabelOptionsList) {
            manualMappingRequirementLabelOptionsList.appendChild(labelFragment);
        }
    }

    function updateManualMappingSuggestionLists() {
        if (manualMappingRegulationOptionsList) {
            manualMappingRegulationOptionsList.innerHTML = '';
            const fragment = document.createDocumentFragment();
            manualMappingCaches.regulations.forEach((info) => {
                if (!info || !info.id) return;
                const option = document.createElement('option');
                option.value = info.id;
                if (info.label && info.label !== info.id) {
                    option.textContent = `${info.label} (${info.id})`;
                } else {
                    option.textContent = info.id;
                }
                fragment.appendChild(option);
            });
            manualMappingRegulationOptionsList.appendChild(fragment);
        }
        if (manualMappingReferenceNameOptionsList) {
            manualMappingReferenceNameOptionsList.innerHTML = '';
            const fragment = document.createDocumentFragment();
            manualMappingCaches.referenceNames.forEach((name) => {
                if (!name) return;
                const option = document.createElement('option');
                option.value = name;
                option.textContent = name;
                fragment.appendChild(option);
            });
            manualMappingReferenceNameOptionsList.appendChild(fragment);
        }
        if (manualMappingReferenceIdOptionsList) {
            manualMappingReferenceIdOptionsList.innerHTML = '';
            const fragment = document.createDocumentFragment();
            manualMappingCaches.referenceIds.forEach((identifier) => {
                if (!identifier) return;
                const option = document.createElement('option');
                option.value = identifier;
                option.textContent = identifier;
                fragment.appendChild(option);
            });
            manualMappingReferenceIdOptionsList.appendChild(fragment);
        }
        if (manualMappingMitigationRequirementOptionsList) {
            manualMappingMitigationRequirementOptionsList.innerHTML = '';
            const fragment = document.createDocumentFragment();
            manualMappingCaches.mitigationRequirementIds.forEach((identifier) => {
                if (!identifier) return;
                const option = document.createElement('option');
                option.value = identifier;
                option.textContent = identifier;
                fragment.appendChild(option);
            });
            manualMappingMitigationRequirementOptionsList.appendChild(fragment);
        }
        const currentReg = manualMappingRegulationIdInput ? manualMappingRegulationIdInput.value : '';
        populateManualMappingSectionOptions(currentReg);
        const currentSection = manualMappingSectionIdInput ? manualMappingSectionIdInput.value : '';
        populateManualMappingRequirementOptions(currentReg, currentSection);
    }

    function applyManualMappingRequirementAutoFill() {
        if (!manualMappingRegulationIdInput || !manualMappingRequirementIdInput) return;
        const regKey = normaliseComplianceKey(manualMappingRegulationIdInput.value);
        const reqKey = normaliseComplianceKey(manualMappingRequirementIdInput.value);
        if (!regKey || !reqKey) return;
        const requirement = manualMappingCaches.requirementIndex.get(`${regKey}::${reqKey}`);
        if (!requirement) return;
        if (manualMappingSectionIdInput && requirement.sectionId && !normaliseComplianceText(manualMappingSectionIdInput.value)) {
            manualMappingSectionIdInput.value = requirement.sectionId;
        }
        if (manualMappingRequirementLabelInput) {
            const existingLabel = normaliseComplianceText(manualMappingRequirementLabelInput.value);
            if (!existingLabel || existingLabel === normaliseComplianceText(manualMappingRequirementIdInput.value)) {
                manualMappingRequirementLabelInput.value = requirement.label || requirement.id;
            }
        }
        if (manualMappingRequirementTypeInput && requirement.type) {
            manualMappingRequirementTypeInput.value = requirement.type;
        }
        populateManualMappingRequirementOptions(
            manualMappingRegulationIdInput.value,
            manualMappingSectionIdInput ? manualMappingSectionIdInput.value : '',
        );
    }

    function updateManualMappingDeleteVisibility(entryKey = '') {
        if (!complianceManualMappingDeleteBtn) return;
        const hasKey = !!entryKey;
        complianceManualMappingDeleteBtn.classList.toggle('d-none', !hasKey);
        complianceManualMappingDeleteBtn.disabled = !hasKey;
    }

    function openManualMappingModal(prefill = null) {
        const projectName = resolveComplianceProjectName();
        if (!projectName) {
            setComplianceMappingStatus('Select an active project before adding manual mappings.', 'warning');
            return;
        }
        resetComplianceManualForm();
        clearComplianceManualAlert();
        updateManualMappingSuggestionLists();
        if (manualMappingEntryKeyInput) manualMappingEntryKeyInput.value = '';
        if (manualMappingEntryManualInput) manualMappingEntryManualInput.value = 'true';
        if (complianceManualMappingModalLabel) {
            complianceManualMappingModalLabel.innerHTML = '<i class="bi bi-pencil-square me-2"></i>Manual Compliance Mapping';
        }
        updateManualMappingDeleteVisibility('');
        if (prefill && typeof prefill === 'object') {
            if (manualMappingEntryKeyInput && prefill.entryKey) {
                manualMappingEntryKeyInput.value = prefill.entryKey;
            }
            if (manualMappingEntryManualInput) {
                manualMappingEntryManualInput.value = prefill.manual === false ? 'false' : 'true';
            }
            if (complianceManualMappingModalLabel) {
                complianceManualMappingModalLabel.innerHTML = '<i class="bi bi-pencil-square me-2"></i>Edit Compliance Mapping';
            }
            updateManualMappingDeleteVisibility(prefill.entryKey || '');
            if (manualMappingRegulationIdInput && prefill.regulationId) {
                manualMappingRegulationIdInput.value = prefill.regulationId;
            }
            populateManualMappingSectionOptions(manualMappingRegulationIdInput ? manualMappingRegulationIdInput.value : '');
            if (manualMappingSectionIdInput && prefill.sectionId) {
                manualMappingSectionIdInput.value = prefill.sectionId;
            }
            populateManualMappingRequirementOptions(
                manualMappingRegulationIdInput ? manualMappingRegulationIdInput.value : '',
                manualMappingSectionIdInput ? manualMappingSectionIdInput.value : '',
            );
            if (manualMappingRequirementIdInput && prefill.requirementId) {
                manualMappingRequirementIdInput.value = prefill.requirementId;
                applyManualMappingRequirementAutoFill();
            }
            if (manualMappingRequirementLabelInput && prefill.requirementLabel) {
                manualMappingRequirementLabelInput.value = prefill.requirementLabel;
            }
            if (manualMappingRequirementTypeInput && prefill.requirementType) {
                manualMappingRequirementTypeInput.value = prefill.requirementType;
            }
            if (manualMappingConfidenceInput && prefill.confidence) {
                manualMappingConfidenceInput.value = prefill.confidence;
            }
            if (manualMappingReferenceNameInput && prefill.referenceName) {
                manualMappingReferenceNameInput.value = prefill.referenceName;
            }
            if (manualMappingReferenceIdInput && prefill.referenceId) {
                manualMappingReferenceIdInput.value = prefill.referenceId;
            }
            if (manualMappingReferenceTypeInput && prefill.referenceType) {
                manualMappingReferenceTypeInput.value = prefill.referenceType;
            }
            if (manualMappingReferenceStatusInput && prefill.referenceStatus) {
                manualMappingReferenceStatusInput.value = prefill.referenceStatus;
            }
            if (manualMappingMitigationRequirementIdInput && prefill.mitigationRequirementId) {
                manualMappingMitigationRequirementIdInput.value = prefill.mitigationRequirementId;
            }
            if (manualMappingEvidenceInput && prefill.evidence) {
                manualMappingEvidenceInput.value = prefill.evidence;
            }
            if (manualMappingNotesInput && prefill.notes) {
                manualMappingNotesInput.value = prefill.notes;
            }
            if (manualMappingSummaryInput && prefill.summary) {
                manualMappingSummaryInput.value = prefill.summary;
            }
            if (manualMappingOverallStatusInput && prefill.overallStatus) {
                manualMappingOverallStatusInput.value = prefill.overallStatus;
            }
        } else {
            populateManualMappingSectionOptions(manualMappingRegulationIdInput ? manualMappingRegulationIdInput.value : '');
            populateManualMappingRequirementOptions(
                manualMappingRegulationIdInput ? manualMappingRegulationIdInput.value : '',
                manualMappingSectionIdInput ? manualMappingSectionIdInput.value : '',
            );
        }
        if (complianceManualMappingModal && typeof complianceManualMappingModal.show === 'function') {
            complianceManualMappingModal.show();
        } else if (complianceManualMappingModalEl && window.bootstrap && typeof window.bootstrap.Modal === 'function') {
            window.bootstrap.Modal.getOrCreateInstance(complianceManualMappingModalEl).show();
        }
    }

    function resetComplianceManualForm() {
        if (complianceManualMappingForm && typeof complianceManualMappingForm.reset === 'function') {
            complianceManualMappingForm.reset();
        }
        clearComplianceManualAlert();
        if (manualMappingRequirementTypeInput) manualMappingRequirementTypeInput.value = 'threat';
        if (manualMappingReferenceTypeInput) manualMappingReferenceTypeInput.value = 'threat';
        if (manualMappingReferenceStatusInput) manualMappingReferenceStatusInput.value = 'implemented';
        if (manualMappingConfidenceInput) manualMappingConfidenceInput.value = '';
        if (manualMappingOverallStatusInput) manualMappingOverallStatusInput.value = '';
        if (manualMappingEntryKeyInput) manualMappingEntryKeyInput.value = '';
        if (manualMappingEntryManualInput) manualMappingEntryManualInput.value = 'true';
        updateManualMappingDeleteVisibility('');
        manualMappingDeleteContext = null;
    }

    function buildManualMappingPayloadFromForm() {
        if (!manualMappingRegulationIdInput || !manualMappingRequirementIdInput || !manualMappingReferenceNameInput || !manualMappingEvidenceInput) {
            showComplianceManualError('Manual mapping form is not available in this build.');
            return null;
        }
        const errors = [];
        const regulationId = normaliseComplianceText(manualMappingRegulationIdInput.value);
        const sectionId = normaliseComplianceText(manualMappingSectionIdInput ? manualMappingSectionIdInput.value : '');
        const requirementId = normaliseComplianceText(manualMappingRequirementIdInput.value);
        const requirementLabel = normaliseComplianceText(manualMappingRequirementLabelInput ? manualMappingRequirementLabelInput.value : '');
        const requirementType = normaliseComplianceText(manualMappingRequirementTypeInput ? manualMappingRequirementTypeInput.value : '');
        const confidence = normaliseComplianceText(manualMappingConfidenceInput ? manualMappingConfidenceInput.value : '');
        const referenceName = normaliseComplianceText(manualMappingReferenceNameInput.value);
        const referenceId = normaliseComplianceText(manualMappingReferenceIdInput ? manualMappingReferenceIdInput.value : '');
        const referenceType = normaliseComplianceText(manualMappingReferenceTypeInput ? manualMappingReferenceTypeInput.value : '');
        const referenceStatus = normaliseComplianceText(manualMappingReferenceStatusInput ? manualMappingReferenceStatusInput.value : '') || 'implemented';
        const mitigationRequirementId = normaliseComplianceText(manualMappingMitigationRequirementIdInput ? manualMappingMitigationRequirementIdInput.value : '');
        const evidence = manualMappingEvidenceInput ? manualMappingEvidenceInput.value.trim() : '';
        const notes = manualMappingNotesInput ? manualMappingNotesInput.value.trim() : '';
        const summaryText = manualMappingSummaryInput ? manualMappingSummaryInput.value.trim() : '';
        const overallStatus = manualMappingOverallStatusInput ? manualMappingOverallStatusInput.value.trim() : '';
        const entryKey = manualMappingEntryKeyInput ? manualMappingEntryKeyInput.value.trim() : '';
        const entryManual = !(manualMappingEntryManualInput && manualMappingEntryManualInput.value === 'false');

        if (!regulationId) errors.push('Regulation ID is required.');
        if (!requirementId) errors.push('Requirement ID is required.');
        if (!referenceName) errors.push('Project reference is required.');
        if (!evidence) errors.push('Provide evidence or justification for the mapping.');

        if (errors.length) {
            showComplianceManualError(errors.join(' '));
            return null;
        }

        const requirement = {
            regulationId,
            requirementId,
        };
        if (sectionId) requirement.sectionId = sectionId;
        if (requirementLabel) requirement.label = requirementLabel;
        if (requirementType) requirement.requirementType = requirementType;

        const reference = {
            type: referenceType || 'manual',
            name: referenceName,
            status: referenceStatus || 'implemented',
            evidence,
            source: 'Manual',
        };
        if (referenceId) reference.id = referenceId;
        if (mitigationRequirementId) reference.mitigationRequirementId = mitigationRequirementId;
        if (notes) reference.notes = notes;

        const entry = {
            requirement,
            projectReferences: [reference],
            manual: entryManual,
        };
        if (confidence) entry.confidence = confidence;
        if (evidence) entry.justification = evidence;
        if (notes) entry.notes = notes;

        clearComplianceManualAlert();
        return { entry, summaryText, overallStatus, regulationId, entryKey, entryManual };
    }

    function collectManualMappingContextFromInputs() {
        const context = {
            regulationId: manualMappingRegulationIdInput ? manualMappingRegulationIdInput.value : '',
            sectionId: manualMappingSectionIdInput ? manualMappingSectionIdInput.value : '',
            requirementId: manualMappingRequirementIdInput ? manualMappingRequirementIdInput.value : '',
            requirementLabel: manualMappingRequirementLabelInput ? manualMappingRequirementLabelInput.value : '',
            requirementType: manualMappingRequirementTypeInput ? manualMappingRequirementTypeInput.value : '',
            referenceName: manualMappingReferenceNameInput ? manualMappingReferenceNameInput.value : '',
            referenceId: manualMappingReferenceIdInput ? manualMappingReferenceIdInput.value : '',
            referenceType: manualMappingReferenceTypeInput ? manualMappingReferenceTypeInput.value : '',
            referenceStatus: manualMappingReferenceStatusInput ? manualMappingReferenceStatusInput.value : '',
            mitigationRequirementId: manualMappingMitigationRequirementIdInput ? manualMappingMitigationRequirementIdInput.value : '',
            evidence: manualMappingEvidenceInput ? manualMappingEvidenceInput.value : '',
            notes: manualMappingNotesInput ? manualMappingNotesInput.value : '',
            summary: manualMappingSummaryInput ? manualMappingSummaryInput.value : '',
            overallStatus: manualMappingOverallStatusInput ? manualMappingOverallStatusInput.value : '',
            confidence: manualMappingConfidenceInput ? manualMappingConfidenceInput.value : '',
            manual: manualMappingEntryManualInput ? manualMappingEntryManualInput.value !== 'false' : true,
        };
        return context;
    }

    async function saveManualComplianceMapping(event) {
        if (event && typeof event.preventDefault === 'function') event.preventDefault();
        const projectName = resolveComplianceProjectName();
        if (!projectName) {
            showComplianceManualError('Select an active project before saving a manual mapping.');
            return;
        }
        const payload = buildManualMappingPayloadFromForm();
        if (!payload) return;

        const { entry, summaryText, overallStatus, regulationId, entryKey, entryManual } = payload;
        let resultPayload = complianceState.mappingResult && typeof complianceState.mappingResult === 'object'
            ? cloneJson(complianceState.mappingResult)
            : {};
        if (!resultPayload || typeof resultPayload !== 'object') resultPayload = {};
        let mappingBlock = resultPayload.mapping && typeof resultPayload.mapping === 'object'
            ? cloneJson(resultPayload.mapping)
            : {};
        resultPayload.mapping = mappingBlock;
        const existingSuggestions = Array.isArray(mappingBlock.mappings) ? mappingBlock.mappings.filter(Boolean) : [];
        const nextSuggestions = [];
        let replaced = false;
        const targetKey = entryKey ? entryKey : '';
        if (targetKey) {
            existingSuggestions.forEach(existing => {
                if (!existing) return;
                const key = complianceMappingEntryKey(existing);
                if (!replaced && key === targetKey) {
                    const updatedEntry = { ...entry, manual: entryManual };
                    nextSuggestions.push(updatedEntry);
                    replaced = true;
                } else {
                    nextSuggestions.push(existing);
                }
            });
            if (!replaced) {
                nextSuggestions.push(entry);
                replaced = true;
            }
        } else {
            nextSuggestions.push(...existingSuggestions, entry);
        }
        mappingBlock.mappings = nextSuggestions;

        if (summaryText && summaryText.trim()) {
            mappingBlock.summary = summaryText.trim();
        }
        if (overallStatus) {
            mappingBlock.overallStatus = overallStatus;
        }
        if (!Array.isArray(mappingBlock.unresolved)) {
            mappingBlock.unresolved = Array.isArray(mappingBlock.unresolved)
                ? mappingBlock.unresolved.filter(Boolean)
                : [];
        }

        const regulationSet = new Set(Array.isArray(resultPayload.regulationIds) ? resultPayload.regulationIds.filter(Boolean) : []);
        if (regulationId) regulationSet.add(regulationId);
        resultPayload.regulationIds = Array.from(regulationSet);

        if (complianceState.filters && complianceState.filters.regulation) {
            const requested = new Set(Array.isArray(resultPayload.requestedRegulations)
                ? resultPayload.requestedRegulations.filter(Boolean)
                : []);
            requested.add(complianceState.filters.regulation);
            resultPayload.requestedRegulations = Array.from(requested);
        }

        if (complianceState.project && typeof complianceState.project === 'object') {
            resultPayload.project = cloneJson(complianceState.project);
        } else if (!resultPayload.project || typeof resultPayload.project !== 'object') {
            resultPayload.project = { project: projectName };
        }
        if (!resultPayload.project.project) {
            resultPayload.project.project = projectName;
        }

        resultPayload.generatedAt = new Date().toISOString();

        complianceState.mappingResult = resultPayload;
        refreshComplianceMappingProjection();
        renderComplianceMappingResult(resultPayload);
        markComplianceMappingDirty(true);
        setComplianceMappingStatus('Saving compliance mapping entry...', 'info');
        if (complianceManualMappingModal && typeof complianceManualMappingModal.hide === 'function') {
            complianceManualMappingModal.hide();
        } else if (complianceManualMappingModalEl && window.bootstrap && typeof window.bootstrap.Modal === 'function') {
            const instance = window.bootstrap.Modal.getInstance
                ? window.bootstrap.Modal.getInstance(complianceManualMappingModalEl)
                : window.bootstrap.Modal.getOrCreateInstance(complianceManualMappingModalEl);
            if (instance && typeof instance.hide === 'function') instance.hide();
        }

        let autoSaved = false;
        try {
            autoSaved = await persistComplianceMappingSnapshot({ silent: true });
        } catch (error) {
            console.warn('[Compliance] Failed to auto-save manual mapping entry', error);
            autoSaved = false;
        }

        if (autoSaved) {
            setComplianceMappingStatus(
                targetKey
                    ? 'Compliance mapping updated and saved.'
                    : 'Compliance mapping entry saved.',
                'success',
            );
        } else {
            setComplianceMappingStatus(
                targetKey
                    ? 'Compliance mapping updated. Click Save to persist changes.'
                    : 'Compliance mapping entry staged. Click Save to persist changes.',
                'warning',
            );
        }
    }

    async function deleteComplianceMappingEntry(entryKey, context = null) {
        if (!entryKey) {
            setComplianceMappingStatus('Unable to delete this mapping entry.', 'danger');
            return;
        }
        if (!complianceState.mappingResult || typeof complianceState.mappingResult !== 'object') {
            setComplianceMappingStatus('No compliance mapping is available to update.', 'warning');
            return;
        }
        let resultPayload = cloneJson(complianceState.mappingResult) || {};
        if (!resultPayload || typeof resultPayload !== 'object') resultPayload = {};
        const mappingBlock = resultPayload.mapping && typeof resultPayload.mapping === 'object'
            ? cloneJson(resultPayload.mapping)
            : {};
        const suggestions = Array.isArray(mappingBlock.mappings) ? mappingBlock.mappings.filter(Boolean) : [];
        const targetIndex = suggestions.findIndex(item => complianceMappingEntryKey(item) === entryKey);
        const targetSuggestion = targetIndex >= 0 ? suggestions[targetIndex] : null;
        const nextSuggestions = targetIndex >= 0
            ? suggestions.filter((_, index) => index !== targetIndex)
            : suggestions;
        const removalCandidate = targetSuggestion
            ? (cloneJson(targetSuggestion) || targetSuggestion)
            : buildSuggestionFromContext(context);
        if (targetSuggestion != null) {
            mappingBlock.mappings = nextSuggestions;
        } else {
            mappingBlock.mappings = suggestions;
        }
        resultPayload.mapping = mappingBlock;
        if (!removalCandidate) {
            setComplianceMappingStatus('Could not locate the selected mapping entry to delete.', 'danger');
            return;
        }
        const pruned = pruneComplianceSuggestionSources(removalCandidate, entryKey, context);
        resultPayload.generatedAt = new Date().toISOString();
        complianceState.mappingResult = resultPayload;
        refreshComplianceMappingProjection();
        renderComplianceMappingResult(resultPayload);
        if (targetSuggestion != null || pruned) {
            markComplianceMappingDirty(true);
        }
        setComplianceMappingStatus('Saving compliance mapping entry...', 'info');

        let autoSaved = false;
        try {
            autoSaved = await persistComplianceMappingSnapshot({ silent: true });
        } catch (error) {
            console.warn('[Compliance] Failed to auto-save after deleting mapping entry', error);
            autoSaved = false;
        }

        if (autoSaved) {
            setComplianceMappingStatus('Compliance mapping entry removed.', 'success');
        } else {
            setComplianceMappingStatus(
                'Compliance mapping entry removed. Click Save to persist changes.',
                'warning',
            );
        }
    }    async function runComplianceMapping() {
        if (!complianceMappingRunBtn) return;
        const readiness = await ensureComplianceLlmReady();
        if (readiness && readiness.ok === false) {
            setComplianceMappingStatus(
                readiness.message || 'Configure an LLM provider before generating the compliance mapping.',
                readiness.tone || 'warning',
            );
            return;
        }
        const originalText = complianceMappingBtnText ? complianceMappingBtnText.textContent : complianceMappingRunBtn.textContent;
        complianceMappingRunBtn.disabled = true;
        if (complianceMappingBtnText) complianceMappingBtnText.textContent = 'Generating...';
        setComplianceMappingStatus('Generating compliance mapping...', 'info');
        try {
            const payload = {};
            if (complianceState.filters.regulation) {
                payload.regulationIds = [complianceState.filters.regulation];
            }
            const projectName = resolveComplianceProjectName();
            if (projectName) {
                payload.project = projectName;
                if (complianceState.project && complianceState.project.version != null) {
                    payload.version = complianceState.project.version;
                }
            }
            if (typeof sanitizeModelForLlm === 'function' && threatModel) {
                payload.model = sanitizeModelForLlm(threatModel);
            }
            const response = await fetch('/compliance-mapping', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });
            const responseText = await response.text();
            let result;
            if (responseText) {
                try {
                    result = JSON.parse(responseText);
                } catch (parseError) {
                    console.warn('Unable to parse compliance mapping response as JSON', parseError);
                }
            }
            if (!response.ok) {
                const message = (result && result.error)
                    || (responseText && responseText.trim())
                    || `Compliance mapping failed (${response.status})`;
                setComplianceMappingStatus(message, 'danger');
                if (window.setWorkflowStage) window.setWorkflowStage('compliance-mapping', 'start');
                return;
            }
            if (!result || typeof result !== 'object') {
                throw new Error('Server returned an invalid response');
            }
            const previousResult = complianceState.mappingResult && typeof complianceState.mappingResult === 'object'
                ? complianceState.mappingResult
                : null;
            const incomingProjectKey = complianceProjectKey(result.project || payload.project || projectName || '');
            const existingProjectKey = previousResult ? complianceProjectKey(previousResult.project) : '';
            const shouldMerge = !existingProjectKey || !incomingProjectKey || existingProjectKey === incomingProjectKey;
            const mergedResult = shouldMerge
                ? mergeComplianceMappingResults(previousResult, result) || result
                : result;
            complianceState.mappingResult = mergedResult;
            refreshComplianceMappingProjection();
            renderComplianceMappingResult(mergedResult);
            const mappingPayload = mergedResult && mergedResult.mapping;
            if (mappingPayload && Array.isArray(mappingPayload.mappings) && mappingPayload.mappings.length) {
                setComplianceMappingStatus('Compliance mapping generated.', 'success');
            } else {
                setComplianceMappingStatus('Compliance mapping completed. No new suggestions were identified.', 'warning');
            }
            markComplianceMappingDirty(true);
            if (window.setWorkflowStage) window.setWorkflowStage('compliance-mapping', 'idle');
        } catch (error) {
            console.error('Failed to generate compliance mapping', error);
            setComplianceMappingStatus(
                `Failed to generate compliance mapping: ${error && error.message ? error.message : error}`,
                'danger',
            );
            if (window.setWorkflowStage) window.setWorkflowStage('compliance-mapping', 'start');
        } finally {
            complianceMappingRunBtn.disabled = false;
            if (complianceMappingBtnText) {
                complianceMappingBtnText.textContent = originalText || 'Generate Compliance Mapping';
            }
        }
    }

    function resetComplianceFilters() {
        complianceState.filters = { regulation: '', maturity: '', tag: '', type: 'all', iecExcludedTypes: [] };
        if (complianceRegulationSelect) complianceRegulationSelect.value = '';
        if (complianceMaturitySelect) complianceMaturitySelect.value = '';
        if (complianceTagSelect) complianceTagSelect.value = '';
        if (complianceTypeSelect) complianceTypeSelect.value = 'all';
        complianceIecTypeCheckboxes.forEach(checkbox => {
            checkbox.checked = false;
        });
        recomputeComplianceView();
    }

    async function runComplianceExpertReview() {
        if (!complianceExpertRunBtn) return;
        const readiness = await ensureComplianceLlmReady();
        if (readiness && readiness.ok === false) {
            setComplianceExpertStatus(
                readiness.message || 'Configure an LLM provider before running the compliance expert.',
                readiness.tone || 'warning',
            );
            return;
        }
        complianceState.guidedPrompt = null;
        const originalText = complianceExpertBtnText ? complianceExpertBtnText.textContent : complianceExpertRunBtn.textContent;
        complianceExpertRunBtn.disabled = true;
        if (complianceExpertBtnText) complianceExpertBtnText.textContent = 'Running...';
        setComplianceExpertStatus('Generating compliance review...', 'info');
        const reviewerApi = (typeof window !== 'undefined' && window.__reviewer) ? window.__reviewer : null;
        let reviewRequest = null;
        try {
            const payload = {};
            if (complianceState.filters.regulation) {
                payload.regulationIds = [complianceState.filters.regulation];
            }
            const projectName = resolveComplianceProjectName();
            if (projectName) {
                payload.project = projectName;
                if (complianceState.project && complianceState.project.version != null) {
                    payload.version = complianceState.project.version;
                }
            }
            if (typeof sanitizeModelForLlm === 'function' && threatModel) {
                payload.model = sanitizeModelForLlm(threatModel);
            }
            if (reviewerApi && typeof reviewerApi.preparePayload === 'function') {
                reviewRequest = reviewerApi.preparePayload('compliance', {
                    pendingMessage: 'Reviewer will evaluate this compliance report after generation completes.',
                });
            }
            if (reviewRequest) {
                payload.review = reviewRequest;
            }
            const response = await fetch('/compliance-expert', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });
            const responseText = await response.text();
            let result;
            if (responseText) {
                try {
                    result = JSON.parse(responseText);
                } catch (parseError) {
                    console.warn('Unable to parse compliance expert response as JSON', parseError);
                }
            }
            if (!response.ok) {
                const message = (result && result.error)
                    || (responseText && responseText.trim())
                    || `Compliance review failed (${response.status})`;
                setComplianceExpertStatus(message, 'danger');
                return;
            }
            if (!result || typeof result !== 'object') {
                throw new Error('Server returned an invalid response');
            }
            setComplianceExpertStatus('Compliance review completed.', 'success');
            renderComplianceExpertEvaluation(result);
            if (window.setWorkflowStage) window.setWorkflowStage('compliance', 'idle');
            if (reviewerApi && typeof reviewerApi.applySummary === 'function') {
                reviewerApi.applySummary('compliance', result.review, {
                    successMessage: 'Reviewer insights for this compliance review are ready below.',
                    emptyMessage: 'Reviewer completed without additional compliance notes.',
                });
            }
        } catch (error) {
            console.error('Failed to run compliance review', error);
            setComplianceExpertStatus(
                `Failed to run compliance review: ${error && error.message ? error.message : error}`,
                'danger',
            );
            if (window.setWorkflowStage) window.setWorkflowStage('compliance', 'start');
            if (reviewerApi && typeof reviewerApi.setStatus === 'function' && reviewRequest && reviewRequest.enabled) {
                reviewerApi.setStatus('compliance', 'Reviewer improvements unavailable due to an error.', 'danger');
            }
        } finally {
            complianceExpertRunBtn.disabled = false;
            if (complianceExpertBtnText) {
                complianceExpertBtnText.textContent = originalText || 'Run Compliance Review';
            }
        }
    }

    if (copyPromptBtnCompliance) {
        copyPromptBtnCompliance.addEventListener('click', async () => {
            try {
                if (!(document.body && document.body.classList.contains('guided-on'))) return;
                if (!complianceState.rawPayload) {
                    await loadComplianceMatrix();
                }
                if (!complianceState.rawPayload || !Array.isArray((complianceState.rawPayload || {}).regulations)) {
                    setComplianceExpertStatus('Compliance data is unavailable. Load the Compliance Matrix first.', 'danger');
                    if (window.setWorkflowStage) window.setWorkflowStage('compliance', 'start');
                    return;
                }
                let systemPrompt = COMPLIANCE_GUIDED_PROMPT_FALLBACK;
                if (window.ensureGuidedPrompts) {
                    try {
                        const prompts = await window.ensureGuidedPrompts();
                        if (prompts && prompts.compliance) systemPrompt = prompts.compliance;
                    } catch (err) {
                        console.warn('Failed to load managed compliance prompt:', err);
                    }
                }
                const payload = buildComplianceGuidedPayload(complianceState.rawPayload, complianceState.filters || {});
                const formatNote = 'Return ONLY the JSON object (must be valid JSON, no Markdown fences or commentary).';
                const userMessage = 'Compliance data follows as JSON. Analyse it and respond with the mandated schema.\n\n'
                    + JSON.stringify(payload, null, 2)
                    + '\n\nReturn only the JSON object.';
                const basePrompt = `SYSTEM INSTRUCTIONS:\n${systemPrompt}\n\n${formatNote}\n\nUSER MESSAGE:\n${userMessage}`;
                const minify = (typeof window !== 'undefined' && typeof window.minifyPrompt === 'function')
                    ? window.minifyPrompt
                    : (text) => text;
                await navigator.clipboard.writeText(minify(basePrompt));
                complianceState.guidedPrompt = {
                    prompt: basePrompt,
                    systemPrompt,
                    payload,
                };
                setComplianceExpertStatus('Prompt copied. Paste into your assistant, then use "Send Clipboard".', 'info');
                if (guidedHelpCompliance) guidedHelpCompliance.classList.remove('d-none');
                if (window.setWorkflowStage) window.setWorkflowStage('compliance', 'paste');
            } catch (error) {
                console.error('Failed to build compliance prompt', error);
                setComplianceExpertStatus(
                    `Failed to build compliance prompt: ${error && error.message ? error.message : error}`,
                    'danger',
                );
                if (window.setWorkflowStage) window.setWorkflowStage('compliance', 'start');
            }
        });
    }

    if (sendClipboardBtnCompliance) {
        sendClipboardBtnCompliance.addEventListener('click', async () => {
            try {
                const txt = await navigator.clipboard.readText();
                if (!txt || !String(txt).trim()) {
                    setComplianceExpertStatus('Clipboard is empty.', 'danger');
                    return;
                }
                let parsed;
                try {
                    if (window.parseJsonFromText) {
                        parsed = window.parseJsonFromText(txt);
                    } else {
                        parsed = JSON.parse(txt);
                    }
                } catch (err) {
                    setComplianceExpertStatus(
                        `Clipboard content is not valid JSON: ${err && err.message ? err.message : err}`,
                        'danger',
                    );
                    return;
                }
                if (!complianceState.rawPayload) {
                    await loadComplianceMatrix();
                }
                const payload = buildComplianceGuidedPayload(complianceState.rawPayload || {}, complianceState.filters || {});
                const evaluation = parsed && typeof parsed === 'object' && parsed.evaluation && typeof parsed.evaluation === 'object'
                    ? parsed.evaluation
                    : parsed;
                if (!evaluation || typeof evaluation !== 'object') {
                    setComplianceExpertStatus('Expected a JSON object describing the compliance evaluation.', 'danger');
                    return;
                }
                const regulationIds = Array.isArray(payload.requestedRegulations) && payload.requestedRegulations.length
                    ? payload.requestedRegulations.slice()
                    : (Array.isArray(payload.coverage && payload.coverage.regulations)
                        ? payload.coverage.regulations.map((entry) => entry && entry.id).filter(Boolean)
                        : []);
                const result = {
                    generatedAt: new Date().toISOString(),
                    project: payload.project || complianceState.project || null,
                    regulationIds,
                    coverage: payload.coverage,
                    evaluation,
                };
                renderComplianceExpertEvaluation(result);
                if (complianceExpertResult) complianceExpertResult.classList.remove('d-none');
                setComplianceExpertStatus('Compliance review applied from clipboard. Save externally if required.', 'warning');
                if (guidedHelpCompliance) guidedHelpCompliance.classList.add('d-none');
                if (window.setWorkflowStage) window.setWorkflowStage('compliance', 'idle');
                logComplianceClipboardExchange({
                    result,
                    evaluation,
                    regulationIds,
                    payload,
                });
            } catch (error) {
                console.error('Failed to apply compliance response from clipboard', error);
                setComplianceExpertStatus(
                    `Clipboard read failed: ${error && error.message ? error.message : error}`,
                    'danger',
                );
                if (window.setWorkflowStage) window.setWorkflowStage('compliance', 'start');
            }
        });
    }

    async function logComplianceClipboardExchange(details) {
        const guidedMeta = complianceState.guidedPrompt || {};
        const promptText = guidedMeta && guidedMeta.prompt ? guidedMeta.prompt : '';
        if (!promptText) return;
        const systemPrompt = guidedMeta && guidedMeta.systemPrompt ? guidedMeta.systemPrompt : '';
        const contextPayload = guidedMeta && typeof guidedMeta.payload === 'object' ? guidedMeta.payload : null;
        const { result, evaluation, regulationIds, payload } = details || {};
        if (!evaluation || typeof evaluation !== 'object') return;
        try {
            const body = {
                prompt: promptText,
                systemPrompt,
                evaluation,
                coverage: (result && result.coverage) || (payload && payload.coverage) || null,
                regulationIds: Array.isArray(regulationIds) ? regulationIds : [],
                requestedRegulations: Array.isArray(payload && payload.requestedRegulations)
                    ? payload.requestedRegulations
                    : [],
                project: (result && result.project) || complianceState.project || null,
                manual: true,
            };
            if (contextPayload) {
                body.context = contextPayload;
            }
            const response = await fetch('/compliance-expert/log', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body),
            });
            if (!response.ok) {
                let info = null;
                try {
                    info = await response.json();
                } catch (_) {
                    info = null;
                }
                console.warn('[Compliance] Failed to log manual compliance exchange', response.status, info);
            }
        } catch (err) {
            console.warn('[Compliance] Unable to log manual compliance exchange', err);
        }
    }

    function populateCatalogCategories(categories) {
        if (!catalogCategorySelect) return;
        const unique = Array.isArray(categories) ? categories.filter(Boolean) : [];
        const previous = catalogCategorySelect.value;
        const fragment = document.createDocumentFragment();
        const placeholder = document.createElement('option');
        placeholder.value = '';
        placeholder.textContent = 'All categories';
        fragment.appendChild(placeholder);
        unique.forEach(category => {
            const option = document.createElement('option');
            option.value = category;
            option.textContent = category;
            fragment.appendChild(option);
        });
        catalogCategorySelect.innerHTML = '';
        catalogCategorySelect.appendChild(fragment);
        if (unique.includes(previous)) {
            catalogCategorySelect.value = previous;
        } else {
            catalogCategorySelect.value = '';
        }
    }

    function populateCatalogLabels(labels) {
        if (!catalogLabelSelect) return;
        const unique = Array.isArray(labels) ? labels.filter(Boolean) : [];
        const previous = catalogLabelSelect.value;
        const fragment = document.createDocumentFragment();
        const placeholder = document.createElement('option');
        placeholder.value = '';
        placeholder.textContent = 'All labels';
        fragment.appendChild(placeholder);
        unique.forEach(label => {
            const option = document.createElement('option');
            option.value = label;
            option.textContent = label;
            fragment.appendChild(option);
        });
        catalogLabelSelect.innerHTML = '';
        catalogLabelSelect.appendChild(fragment);
        if (unique.includes(previous)) {
            catalogLabelSelect.value = previous;
        } else {
            catalogLabelSelect.value = '';
        }
    }

    function renderCatalogList() {
        if (!catalogThreatTableBody) return;
        catalogThreatTableBody.innerHTML = '';
        const state = getCatalogState();
        const items = Array.isArray(state.filtered) ? state.filtered : [];
        const labels = getCatalogLabels();
        if (!items.length) {
            const row = document.createElement('tr');
            row.className = 'catalog-empty-row';
            const cell = document.createElement('td');
            cell.colSpan = 3;
            cell.className = 'text-center text-muted py-4';
            cell.textContent = state.items.length
                ? `No ${labels.plural} match your filters.`
                : `No ${labels.plural} available yet.`;
            row.appendChild(cell);
            catalogThreatTableBody.appendChild(row);
            return;
        }
        const fragment = document.createDocumentFragment();
        items.forEach(item => {
            if (!item) return;
            const id = item.id || '';
            const row = document.createElement('tr');
            row.dataset.catalogId = id;
            if (item.kind) row.dataset.catalogKind = item.kind;
            row.className = 'catalog-table-row align-middle';
            row.tabIndex = 0;
            row.setAttribute('role', 'button');
            const isActive = (state.selectedId || '') === id;
            if (isActive) row.classList.add('catalog-row-active');
            row.setAttribute('aria-selected', isActive ? 'true' : 'false');

            const idCell = document.createElement('td');
            idCell.className = 'text-nowrap fw-semibold';
            idCell.textContent = id || '\u2014';
            const textCell = document.createElement('td');
            textCell.className = 'catalog-threat-name';
            const titleLine = document.createElement('div');
            titleLine.className = 'fw-semibold';
            titleLine.textContent = item.text || '\u2014';
            textCell.appendChild(titleLine);
            const metaBits = [];
            if (item.source) metaBits.push(item.source);
            if (Array.isArray(item.labels) && item.labels.length) {
                const labelText = item.labels.join(' \u2022 ');
                if (labelText) metaBits.push(labelText);
            }
            if (metaBits.length) {
                const metaLine = document.createElement('div');
                metaLine.className = 'small text-muted';
                metaLine.textContent = metaBits.join(' \u2022 ');
                textCell.appendChild(metaLine);
            }
            const categoryCell = document.createElement('td');
            categoryCell.className = 'text-nowrap';
            categoryCell.textContent = item.category || '\u2014';

            row.appendChild(idCell);
            row.appendChild(textCell);
            row.appendChild(categoryCell);

            row.addEventListener('click', () => {
                selectCatalogItem(id, item.kind);
            });
            row.addEventListener('keydown', event => {
                if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    selectCatalogItem(id, item.kind);
                }
            });

            fragment.appendChild(row);
        });
        catalogThreatTableBody.appendChild(fragment);
    }

    function renderCatalogDetail(detail, options = {}) {
        if (!catalogDetailBody) return;
        const { loading = false, message = '', kind: overrideKind } = options;
        const activeTab = getActiveCatalogTab();
        const detailKind = detail && detail.kind
            ? detail.kind
            : (overrideKind === 'mitigation' || overrideKind === 'mitigations'
                ? 'mitigation'
                : overrideKind === 'vulnerability' || overrideKind === 'vulnerabilities'
                    ? 'vulnerability'
                    : (overrideKind === 'threat' || overrideKind === 'threats'
                        ? 'threat'
                        : (activeTab === 'mitigations'
                            ? 'mitigation'
                            : activeTab === 'vulnerabilities'
                                ? 'vulnerability'
                                : 'threat')));
        updateCatalogDetailHeading(detailKind);
        catalogDetailBody.innerHTML = '';
        const labels = getCatalogLabels(detailKind === 'mitigation'
            ? 'mitigations'
            : detailKind === 'vulnerability'
                ? 'vulnerabilities'
                : 'threats');
        if (loading) {
            const loader = document.createElement('div');
            loader.className = 'd-flex align-items-center justify-content-center gap-2 text-muted py-4';
            const spinner = document.createElement('div');
            spinner.className = 'spinner-border spinner-border-sm text-primary';
            spinner.setAttribute('role', 'status');
            spinner.setAttribute('aria-hidden', 'true');
            loader.appendChild(spinner);
            const label = document.createElement('span');
            label.textContent = `Loading ${labels.singular} details...`;
            loader.appendChild(label);
            catalogDetailBody.appendChild(loader);
            return;
        }
        if (!detail) {
            const empty = document.createElement('p');
            empty.className = 'text-muted text-center mb-0 catalog-empty-state';
            empty.textContent = message || `Select a ${labels.singular} to view detailed information.`;
            catalogDetailBody.appendChild(empty);
            return;
        }

        const fragment = document.createDocumentFragment();
        const detailId = detail.id ? String(detail.id) : '';
        const header = document.createElement('div');
        header.className = 'mb-3';
        const title = document.createElement('h3');
        title.className = 'h5 mb-1';
        const titleText = detail.text || detail.name || detailId || `Catalog ${labels.singular} detail`;
        title.textContent = titleText;
        header.appendChild(title);

        const meta = document.createElement('div');
        meta.className = 'catalog-detail-meta';
        if (detail.source) {
            const sourceBadge = document.createElement('span');
            sourceBadge.className = 'catalog-badge';
            sourceBadge.textContent = detail.source;
            meta.appendChild(sourceBadge);
        }
        if (detailId) {
            const idBadge = document.createElement('span');
            idBadge.className = 'catalog-badge fw-semibold';
            idBadge.textContent = detailId;
            meta.appendChild(idBadge);
        }
        const state = getCatalogState(detailKind === 'mitigation'
            ? 'mitigations'
            : detailKind === 'vulnerability'
                ? 'vulnerabilities'
                : 'threats');
        const baseEntry = state.items.find(entry => entry && entry.id === detailId);
        const category = detail.category
            || detail.emb3d_category
            || (baseEntry ? baseEntry.category : '');
        if (category) {
            const catBadge = document.createElement('span');
            catBadge.className = 'catalog-badge';
            catBadge.textContent = category;
            meta.appendChild(catBadge);
        }
        const labelSet = new Set();
        const detailLabels = Array.isArray(detail.labels)
            ? detail.labels.map(value => String(value)).filter(Boolean)
            : [];
        detailLabels.forEach(label => {
            if (!label || labelSet.has(label)) return;
            labelSet.add(label);
            const badge = document.createElement('span');
            badge.className = 'catalog-badge';
            badge.textContent = label;
            meta.appendChild(badge);
        });
        if (detailKind === 'mitigation' && detail.level) {
            const levelLabel = String(detail.level);
            if (levelLabel && !labelSet.has(levelLabel)) {
                const levelBadge = document.createElement('span');
                levelBadge.className = 'catalog-badge';
                levelBadge.textContent = levelLabel;
                meta.appendChild(levelBadge);
            }
        }
        if (meta.childElementCount > 0) {
            header.appendChild(meta);
        }

        fragment.appendChild(header);

        const description = detail.description ? String(detail.description).trim() : '';
        if (description) {
            const descriptionEl = document.createElement('p');
            descriptionEl.className = 'small';
            descriptionEl.textContent = description;
            fragment.appendChild(descriptionEl);
        }

        if (detail.evidence) {
            const evidenceSection = document.createElement('div');
            evidenceSection.className = 'mb-3';
            const evidenceLabel = document.createElement('div');
            evidenceLabel.className = 'catalog-subtitle';
            evidenceLabel.textContent = 'Evidence';
            const evidenceBody = document.createElement('p');
            evidenceBody.className = 'small mb-0';
            evidenceBody.textContent = detail.evidence;
            evidenceSection.appendChild(evidenceLabel);
            evidenceSection.appendChild(evidenceBody);
            fragment.appendChild(evidenceSection);
        }

        const additionalSections = Array.isArray(detail.sections)
            ? detail.sections
                .map(section => {
                    if (!section) return null;
                    if (typeof section === 'string') {
                        return { title: 'Details', text: section, items: [] };
                    }
                    const title = section.title ? String(section.title) : 'Details';
                    const items = Array.isArray(section.items) ? section.items.filter(Boolean) : [];
                    const text = section.text ? String(section.text) : '';
                    return { title, items, text };
                })
                .filter(section => section && (section.items.length || (section.text && section.text.trim())))
            : [];
        additionalSections.forEach(section => {
            if (!section) return;
            const sectionEl = document.createElement('div');
            sectionEl.className = 'mb-3';
            const sectionLabel = document.createElement('div');
            sectionLabel.className = 'catalog-subtitle';
            sectionLabel.textContent = section.title || 'Details';
            sectionEl.appendChild(sectionLabel);
            const sectionText = section.text ? section.text.trim() : '';
            if (sectionText) {
                const paragraphs = sectionText.split(/\r?\n{2,}/).map(part => part.trim()).filter(Boolean);
                paragraphs.forEach((para, index) => {
                    const paragraph = document.createElement('p');
                    paragraph.className = index === paragraphs.length - 1 ? 'small mb-0' : 'small mb-2';
                    paragraph.textContent = para;
                    sectionEl.appendChild(paragraph);
                });
            }
            if (Array.isArray(section.items) && section.items.length) {
                const list = document.createElement('ul');
                list.className = 'catalog-reference-list';
                section.items.forEach(entry => {
                    if (!entry) return;
                    const item = document.createElement('li');
                    if (typeof entry === 'string') {
                        const textNode = document.createElement('span');
                        textNode.textContent = entry;
                        item.appendChild(textNode);
                    } else if (typeof entry === 'object') {
                        const row = document.createElement('div');
                        row.className = 'd-flex flex-wrap align-items-center gap-2';
                        if (entry.badge) {
                            const badge = document.createElement('span');
                            badge.className = 'badge text-bg-secondary';
                            badge.textContent = entry.badge;
                            row.appendChild(badge);
                        }
                        let labelEl;
                        if (entry.catalogId) {
                            labelEl = document.createElement('button');
                            labelEl.type = 'button';
                            labelEl.className = 'btn btn-link p-0 align-baseline';
                            labelEl.textContent = entry.label || entry.text || entry.id || 'Detail';
                            labelEl.addEventListener('click', () => {
                                handleCatalogLink(entry.catalogId, entry.catalogKind || entry.kind);
                            });
                        } else if (entry.url) {
                            labelEl = document.createElement('a');
                            labelEl.textContent = entry.label || entry.text || entry.id || 'Detail';
                            labelEl.href = entry.url;
                            labelEl.target = '_blank';
                            labelEl.rel = 'noopener';
                        } else {
                            labelEl = document.createElement('span');
                            labelEl.textContent = entry.label || entry.text || entry.id || 'Detail';
                        }
                        row.appendChild(labelEl);
                        item.appendChild(row);
                        if (entry.description) {
                            const desc = document.createElement('div');
                            desc.className = 'small text-muted mt-1';
                            desc.textContent = entry.description;
                            item.appendChild(desc);
                        }
                    }
                    list.appendChild(item);
                });
                sectionEl.appendChild(list);
            }
            fragment.appendChild(sectionEl);
        });

        const cwes = Array.isArray(detail.cwes) ? detail.cwes.filter(Boolean) : [];
        if (cwes.length) {
            const cweSection = document.createElement('div');
            cweSection.className = 'mb-3';
            const cweLabel = document.createElement('div');
            cweLabel.className = 'catalog-subtitle';
            cweLabel.textContent = 'CWE References';
            const cweList = document.createElement('ul');
            cweList.className = 'catalog-reference-list';
            cwes.forEach(cwe => {
                const item = document.createElement('li');
                const headerRow = document.createElement('div');
                headerRow.className = 'd-flex flex-wrap align-items-center gap-2';
                const badge = cwe && cwe.url ? document.createElement('a') : document.createElement('span');
                badge.className = 'badge rounded-pill text-bg-secondary';
                const badgeLabel = cwe && cwe.id ? cwe.id : (cwe && cwe.title ? cwe.title : 'CWE');
                badge.textContent = badgeLabel;
                if (cwe && cwe.url) {
                    badge.href = cwe.url;
                    badge.target = '_blank';
                    badge.rel = 'noopener';
                }
                if (cwe && cwe.title) {
                    badge.title = cwe.title;
                }
                headerRow.appendChild(badge);
                const labelText = cwe && cwe.title ? cwe.title : '';
                if (labelText) {
                    if (cwe && cwe.catalogId) {
                        const linkBtn = document.createElement('button');
                        linkBtn.type = 'button';
                        linkBtn.className = 'btn btn-link p-0 align-baseline fw-semibold';
                        linkBtn.textContent = labelText;
                        linkBtn.addEventListener('click', () => {
                            handleCatalogLink(cwe.catalogId, cwe.catalogKind || 'vulnerability');
                        });
                        headerRow.appendChild(linkBtn);
                    } else {
                        const titleEl = document.createElement('span');
                        titleEl.className = 'fw-semibold';
                        titleEl.textContent = labelText;
                        headerRow.appendChild(titleEl);
                    }
                }
                item.appendChild(headerRow);
                if (cwe && cwe.description) {
                    const desc = document.createElement('div');
                    desc.className = 'small text-muted mt-1';
                    desc.textContent = cwe.description;
                    item.appendChild(desc);
                }
                cweList.appendChild(item);
            });
            cweSection.appendChild(cweLabel);
            cweSection.appendChild(cweList);
            fragment.appendChild(cweSection);
        }

        const mitigations = Array.isArray(detail.mitigations) ? detail.mitigations.filter(Boolean) : [];
        if (mitigations.length) {
            const mitigationSection = document.createElement('div');
            mitigationSection.className = 'mb-3';
            const mitigationLabel = document.createElement('div');
            mitigationLabel.className = 'catalog-subtitle';
            mitigationLabel.textContent = 'Mapped Mitigations';
            const mitigationList = document.createElement('ul');
            mitigationList.className = 'catalog-mitigation-list';
            mitigations.forEach(mitigation => {
                const item = document.createElement('li');
                const row = document.createElement('div');
                row.className = 'd-flex flex-wrap align-items-center gap-2';
                const labelText = mitigation.text || mitigation.name || mitigation.id || 'Mitigation';
                let titleEl;
                if (mitigation.catalogId) {
                    titleEl = document.createElement('button');
                    titleEl.type = 'button';
                    titleEl.className = 'btn btn-link p-0 align-baseline fw-semibold';
                    titleEl.textContent = labelText;
                    titleEl.addEventListener('click', () => {
                        handleCatalogLink(mitigation.catalogId, mitigation.catalogKind || 'mitigation');
                    });
                } else {
                    titleEl = document.createElement('span');
                    titleEl.className = 'fw-semibold';
                    titleEl.textContent = labelText;
                }
                row.appendChild(titleEl);
                if (mitigation.id) {
                    const idBadge = document.createElement('span');
                    idBadge.className = 'badge text-bg-secondary';
                    idBadge.textContent = mitigation.id;
                    row.appendChild(idBadge);
                }
                if (mitigation.level) {
                    const levelBadge = document.createElement('span');
                    levelBadge.className = 'badge text-bg-info';
                    levelBadge.textContent = mitigation.level;
                    row.appendChild(levelBadge);
                }
                item.appendChild(row);
                if (mitigation.description) {
                    const desc = document.createElement('div');
                    desc.className = 'small text-muted mt-1';
                    desc.textContent = mitigation.description;
                    item.appendChild(desc);
                }
                mitigationList.appendChild(item);
            });
            mitigationSection.appendChild(mitigationLabel);
            mitigationSection.appendChild(mitigationList);
            fragment.appendChild(mitigationSection);
        }

        const references = Array.isArray(detail.references)
            ? detail.references.filter(ref => ref && (ref.label || ref.url || ref.description))
            : [];
        if (references.length) {
            const referenceSection = document.createElement('div');
            referenceSection.className = 'mb-3';
            const referenceLabel = document.createElement('div');
            referenceLabel.className = 'catalog-subtitle';
            referenceLabel.textContent = 'References';
            const referenceList = document.createElement('ul');
            referenceList.className = 'catalog-reference-list';
            references.forEach(ref => {
                if (!ref) return;
                const item = document.createElement('li');
                const row = document.createElement('div');
                row.className = 'd-flex flex-wrap align-items-center gap-2';
                const label = ref.url ? document.createElement('a') : document.createElement('span');
                label.textContent = ref.label || ref.text || ref.url || 'Reference';
                if (ref.url) {
                    label.href = ref.url;
                    label.target = '_blank';
                    label.rel = 'noopener';
                }
                row.appendChild(label);
                item.appendChild(row);
                if (ref.description) {
                    const desc = document.createElement('div');
                    desc.className = 'small text-muted mt-1';
                    desc.textContent = ref.description;
                    item.appendChild(desc);
                }
                referenceList.appendChild(item);
            });
            referenceSection.appendChild(referenceLabel);
            referenceSection.appendChild(referenceList);
            fragment.appendChild(referenceSection);
        }

        if (!fragment.childElementCount) {
            const fallback = document.createElement('p');
            fallback.className = 'text-muted text-center mb-0';
            fallback.textContent = `No additional catalog mappings are available for this ${labels.singular} yet.`;
            fragment.appendChild(fallback);
        }

        catalogDetailBody.appendChild(fragment);
    }

    function scheduleCatalogFilter() {
        if (catalogFilterTimer) {
            window.clearTimeout(catalogFilterTimer);
        }
        catalogFilterTimer = window.setTimeout(() => {
            catalogFilterTimer = null;
            applyCatalogFilters();
        }, 120);
    }

    function applyCatalogFilters(options = {}) {
        const preserveSelection = options && Object.prototype.hasOwnProperty.call(options, 'preserveSelection')
            ? options.preserveSelection : true;
        const state = getCatalogState();
        const labels = getCatalogLabels();
        const items = Array.isArray(state.items) ? state.items : [];
        const query = (catalogSearchInput && catalogSearchInput.value ? catalogSearchInput.value.trim().toLowerCase() : '');
        const datasetFilteredItems = items.filter(item => {
            if (!item) return false;
            return isCatalogDatasetEnabled(item.dataset);
        });
        const datasetCategories = Array.from(new Set(datasetFilteredItems
            .map(item => (item && item.category ? String(item.category).trim() : ''))
            .filter(Boolean)))
            .sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }));
        const datasetLabels = Array.from(new Set(datasetFilteredItems
            .flatMap(item => (Array.isArray(item && item.labels) ? item.labels : []))
            .map(label => String(label).trim())
            .filter(Boolean)))
            .sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }));
        populateCatalogCategories(datasetCategories);
        populateCatalogLabels(datasetLabels);
        const categoryFilter = (catalogCategorySelect && catalogCategorySelect.value ? catalogCategorySelect.value.trim().toLowerCase() : '');
        const labelFilter = (catalogLabelSelect && catalogLabelSelect.value ? catalogLabelSelect.value.trim().toLowerCase() : '');
        const sortKey = (catalogSortSelect && catalogSortSelect.value) || 'text';
        let filtered = datasetFilteredItems.filter(item => {
            if (!item) return false;
            const searchIndex = (item.search || `${item.id || ''} ${item.text || ''} ${item.category || ''}`)
                .toLowerCase();
            const categoryValue = (item.category || '').toLowerCase();
            const labelValues = Array.isArray(item.labels) ? item.labels.map(label => String(label).toLowerCase()) : [];
            const matchesQuery = !query || searchIndex.includes(query);
            const matchesCategory = !categoryFilter || categoryValue === categoryFilter;
            const matchesLabel = !labelFilter || labelValues.includes(labelFilter);
            return matchesQuery && matchesCategory && matchesLabel;
        });
        const collator = typeof Intl !== 'undefined' && Intl.Collator
            ? new Intl.Collator(undefined, { sensitivity: 'base', numeric: true })
            : null;
        const compare = (a, b) => {
            const comparator = collator ? (x, y) => collator.compare(x, y)
                : (x, y) => (x > y ? 1 : (x < y ? -1 : 0));
            if (sortKey === 'id') {
                return comparator(a.id || '', b.id || '')
                    || comparator(a.text || '', b.text || '');
            }
            if (sortKey === 'category') {
                return comparator(a.category || '', b.category || '')
                    || comparator(a.text || '', b.text || '');
            }
            return comparator(a.text || '', b.text || '')
                || comparator(a.id || '', b.id || '');
        };
        filtered = filtered.sort(compare);
        state.filtered = filtered;

        if (catalogResultsCount) {
            const total = datasetFilteredItems.length;
            if (!total) {
                catalogResultsCount.textContent = `No ${labels.plural}`;
            } else {
                catalogResultsCount.textContent = `${filtered.length.toLocaleString()} of ${total.toLocaleString()} ${labels.plural}`;
            }
        }

        const previousSelection = state.selectedId;
        const selectionPreserved = preserveSelection
            && previousSelection
            && filtered.some(item => (item.id || '') === previousSelection);
        state.selectedId = selectionPreserved ? previousSelection : '';
        renderCatalogList();
        if (!selectionPreserved && previousSelection) {
            if (getActiveCatalogTab() === 'threats') {
                selectedThreatCatalogDetail = null;
            }
            renderCatalogDetail(null);
        } else if (selectionPreserved) {
            const cached = state.detailCache.get(previousSelection);
            if (cached) {
                renderCatalogDetail(cached);
            }
        }
    }

    async function loadCatalogDetail(id, kind) {
        const desiredTab = kind === 'mitigation' || kind === 'mitigations'
            ? 'mitigations'
            : kind === 'vulnerability' || kind === 'vulnerabilities'
                ? 'vulnerabilities'
                : (kind === 'threat' || kind === 'threats' ? 'threats' : getActiveCatalogTab());
        const state = getCatalogState(desiredTab);
        const isThreatTab = desiredTab === 'threats';
        if (!id) {
            if (isThreatTab) selectedThreatCatalogDetail = null;
            renderCatalogDetail(null, { kind: desiredTab });
            return;
        }
        if (state.detailCache.has(id)) {
            const cached = state.detailCache.get(id);
            if (isThreatTab) selectedThreatCatalogDetail = cached || null;
            renderCatalogDetail(cached || null);
            return;
        }
        renderCatalogDetail(null, { loading: true, kind: desiredTab });
        try {
            const endpoint = desiredTab === 'mitigations'
                ? `/mitigations_catalog/detail/${encodeURIComponent(id)}`
                : desiredTab === 'vulnerabilities'
                    ? `/vulnerabilities_catalog/detail/${encodeURIComponent(id)}`
                    : `/threat_catalog/detail/${encodeURIComponent(id)}`;
            const response = await fetch(endpoint);
            if (!response.ok) {
                let message = `Failed to load catalog entry (${response.status})`;
                try {
                    const payload = await response.json();
                    if (payload && payload.error) message = payload.error;
                } catch (_) { /* ignore */ }
                throw new Error(message);
            }
            const detail = await response.json();
            state.detailCache.set(id, detail);
            if (isThreatTab) selectedThreatCatalogDetail = detail || null;
            setCatalogStatus('', 'info');
            renderCatalogDetail(detail);
        } catch (err) {
            if (isThreatTab) selectedThreatCatalogDetail = null;
            const label = desiredTab === 'mitigations'
                ? 'mitigation'
                : desiredTab === 'vulnerabilities'
                    ? 'vulnerability'
                    : 'threat';
            setCatalogStatus(err && err.message ? err.message : `Failed to load ${label} details.`, 'danger');
            renderCatalogDetail(null, { message: `Unable to load details for this ${label}.`, kind: desiredTab });
        }
    }

    function selectCatalogItem(id, kind) {
        const desiredTab = kind === 'mitigation' || kind === 'mitigations'
            ? 'mitigations'
            : kind === 'vulnerability' || kind === 'vulnerabilities'
                ? 'vulnerabilities'
                : (kind === 'threat' || kind === 'threats' ? 'threats' : getActiveCatalogTab());
        if (desiredTab !== getActiveCatalogTab()) {
            navigateToCatalogEntry(id, desiredTab);
            return;
        }
        const state = getCatalogState(desiredTab);
        const normalizedId = id || '';
        setCatalogStatus('', 'info');
        const catalogItem = Array.isArray(state.items)
            ? state.items.find(entry => entry && (entry.id || '') === normalizedId)
            : null;
        if (catalogItem && !isCatalogDatasetEnabled(catalogItem.dataset)) {
            const datasetSource = (catalogItem.source && String(catalogItem.source).trim()) || 'This dataset';
            setCatalogStatus(`${datasetSource} entries are hidden. Enable the data source toggle to view this item.`, 'warning');
            return;
        }
        if (!normalizedId) {
            state.selectedId = '';
            if (desiredTab === 'threats') selectedThreatCatalogDetail = null;
            if (catalogThreatTableBody) {
                catalogThreatTableBody.querySelectorAll('tr[data-catalog-id]').forEach(row => {
                    row.classList.remove('catalog-row-active');
                    row.setAttribute('aria-selected', 'false');
                });
            }
            renderCatalogDetail(null);
            return;
        }
        if (state.selectedId === normalizedId && state.detailCache.has(normalizedId)) {
            const cached = state.detailCache.get(normalizedId);
            renderCatalogDetail(cached || null);
            return;
        }
        state.selectedId = normalizedId;
        if (catalogThreatTableBody) {
            catalogThreatTableBody.querySelectorAll('tr[data-catalog-id]').forEach(row => {
                const isActive = row.dataset.catalogId === normalizedId;
                row.classList.toggle('catalog-row-active', isActive);
                row.setAttribute('aria-selected', isActive ? 'true' : 'false');
            });
        }
        if (window.matchMedia && window.matchMedia('(max-width: 991.98px)').matches && catalogDetailBody) {
            catalogDetailBody.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        loadCatalogDetail(normalizedId, desiredTab);
    }

    async function setActiveCatalogTab(tab, options = {}) {
        const normalized = tab === 'mitigations'
            ? 'mitigations'
            : tab === 'vulnerabilities'
                ? 'vulnerabilities'
                : 'threats';
        const force = !!options.force;
        if (viewState.activeCatalogTab !== normalized) {
            viewState.activeCatalogTab = normalized;
            updateCatalogToggleButtons();
        }
        updateCatalogDetailHeading();
        await loadCatalogData(force);
    }

    async function navigateToCatalogEntry(id, tab) {
        const normalized = tab === 'mitigations'
            ? 'mitigations'
            : tab === 'vulnerabilities'
                ? 'vulnerabilities'
                : 'threats';
        await setActiveCatalogTab(normalized);
        const state = getCatalogState(normalized);
        const exists = state.items.some(item => (item.id || '') === id);
        if (!exists) {
            await loadCatalogData(true);
        }
        selectCatalogItem(id, normalized);
    }

    function handleCatalogLink(id, kind) {
        if (!id) return;
        const desiredTab = kind === 'mitigation' || kind === 'mitigations'
            ? 'mitigations'
            : kind === 'vulnerability' || kind === 'vulnerabilities'
                ? 'vulnerabilities'
                : 'threats';
        navigateToCatalogEntry(id, desiredTab);
    }

    async function loadCatalogData(force = false) {
        const tab = getActiveCatalogTab();
        const state = getCatalogState(tab);
        if (viewState.catalogBusy) return;
        if (state.loaded && !force) {
            populateCatalogCategories(state.categories);
            populateCatalogLabels(state.labels);
            applyCatalogFilters({ preserveSelection: true });
            return;
        }
        viewState.catalogBusy = true;
        const labels = getCatalogLabels(tab);
        setCatalogStatus(`Loading ${labels.singular} catalog...`, 'info');
        try {
            if (tab === 'mitigations' && force) mitigationCatalog = null;
            if (tab === 'threats' && force) threatCatalog = null;
            if (tab === 'vulnerabilities' && force) vulnerabilityCatalog = null;
            const items = await (tab === 'mitigations'
                ? loadMitigationCatalogOnce(force)
                : tab === 'vulnerabilities'
                    ? loadVulnerabilityCatalogOnce(force)
                    : loadThreatCatalogOnce(force));
            const collator = typeof Intl !== 'undefined' && Intl.Collator
                ? new Intl.Collator(undefined, { sensitivity: 'base', numeric: true })
                : null;
            const normalize = (entry) => {
                const id = entry && entry.id ? String(entry.id) : '';
                const text = entry && entry.text ? String(entry.text) : '';
                const category = entry && entry.category ? String(entry.category) : '';
                const source = entry && entry.source ? String(entry.source) : '';
                const labelsList = Array.isArray(entry && entry.labels)
                    ? entry.labels.map(label => String(label)).filter(Boolean)
                    : [];
                const searchTokens = [id, text, category, source, ...labelsList]
                    .map(token => token.trim().toLowerCase())
                    .filter(Boolean);
                const kind = entry && entry.kind
                    ? String(entry.kind)
                    : (tab === 'mitigations'
                        ? 'mitigation'
                        : tab === 'vulnerabilities'
                            ? 'vulnerability'
                            : 'threat');
                return {
                    id,
                    text,
                    category,
                    source,
                    labels: labelsList,
                    search: searchTokens.join(' '),
                    kind,
                    level: entry && entry.level ? String(entry.level) : '',
                    dataset: entry && entry.dataset ? entry.dataset : '',
                };
            };
            state.items = Array.isArray(items) ? items.map(normalize) : [];
            if (state.items.length) {
                state.items.sort((a, b) => {
                    const comparator = collator ? (x, y) => collator.compare(x, y)
                        : (x, y) => (x > y ? 1 : (x < y ? -1 : 0));
                    return comparator(a.text || '', b.text || '')
                        || comparator(a.id || '', b.id || '');
                });
            }
            const availableCategories = Array.from(new Set(state.items
                .map(item => item.category)
                .filter(Boolean)));
            if (collator && availableCategories.length) {
                availableCategories.sort((a, b) => collator.compare(a, b));
            } else {
                availableCategories.sort();
            }
            state.categories = availableCategories;
            populateCatalogCategories(availableCategories);
            const availableLabels = Array.from(new Set(state.items
                .flatMap(item => Array.isArray(item.labels) ? item.labels : [])
                .filter(Boolean)));
            if (collator && availableLabels.length) {
                availableLabels.sort((a, b) => collator.compare(a, b));
            } else {
                availableLabels.sort();
            }
            state.labels = availableLabels;
            populateCatalogLabels(availableLabels);
            if (force && state.detailCache && typeof state.detailCache.clear === 'function') {
                state.detailCache.clear();
                if (tab === 'threats') selectedThreatCatalogDetail = null;
            } else if (state.detailCache && state.detailCache.size) {
                const validIds = new Set(state.items.map(item => item.id || ''));
                Array.from(state.detailCache.keys()).forEach(key => {
                    if (!validIds.has(key)) state.detailCache.delete(key);
                });
            }
            state.loaded = true;
            setCatalogStatus(state.items.length ? '' : `No ${labels.plural} available yet.`, state.items.length ? 'info' : 'warning');
            applyCatalogFilters({ preserveSelection: !force });
            if (!state.selectedId) {
                renderCatalogDetail(null, { kind: tab });
            }
        } catch (err) {
            state.items = [];
            state.filtered = [];
            state.categories = [];
            state.labels = [];
            state.loaded = false;
            const errorMessage = err && err.message ? err.message : `Failed to load ${labels.singular} catalog.`;
            setCatalogStatus(errorMessage, 'danger');
            renderCatalogList();
            const labelTitle = labels.singular.charAt(0).toUpperCase() + labels.singular.slice(1);
            renderCatalogDetail(null, { message: `${labelTitle} catalog data is unavailable.`, kind: tab });
            populateCatalogCategories([]);
            populateCatalogLabels([]);
        } finally {
            viewState.catalogBusy = false;
        }
    }

    function clearSampleGalleryMessages() {
        if (sampleGalleryStatus) {
            sampleGalleryStatus.classList.add('d-none');
            sampleGalleryStatus.textContent = '';
            sampleGalleryStatus.classList.remove('alert-info', 'alert-success', 'alert-warning', 'alert-danger');
        }
        if (sampleGalleryError) {
            sampleGalleryError.classList.add('d-none');
            sampleGalleryError.textContent = '';
        }
    }

    function updateSampleGalleryStatus(message, tone = 'info') {
        if (!sampleGalleryStatus) return;
        const classes = ['alert-info', 'alert-success', 'alert-warning', 'alert-danger'];
        sampleGalleryStatus.classList.add('alert');
        classes.forEach(cls => sampleGalleryStatus.classList.remove(cls));
        if (!message) {
            sampleGalleryStatus.classList.add('d-none');
            sampleGalleryStatus.textContent = '';
            return;
        }
        const toneClass = tone === 'success' ? 'alert-success'
            : tone === 'danger' ? 'alert-danger'
                : tone === 'warning' ? 'alert-warning' : 'alert-info';
        sampleGalleryStatus.classList.remove('d-none');
        sampleGalleryStatus.classList.add(toneClass);
        sampleGalleryStatus.textContent = message;
    }

    function showSampleGalleryError(message) {
        if (!sampleGalleryError) return;
        sampleGalleryError.classList.remove('d-none');
        sampleGalleryError.textContent = message || 'Something went wrong while loading the sample gallery.';
    }

    function hideProjectRenameStatus() {
        if (!projectRenameStatus) return;
        projectRenameStatus.classList.add('d-none');
        projectRenameStatus.textContent = '';
        projectRenameStatus.classList.remove('alert-success', 'alert-warning', 'alert-info');
        projectRenameStatus.classList.add('alert-danger');
    }

    function showProjectRenameStatus(message, tone = 'danger') {
        if (!projectRenameStatus) return;
        const toneClass = tone === 'success' ? 'alert-success'
            : tone === 'warning' ? 'alert-warning'
                : tone === 'info' ? 'alert-info' : 'alert-danger';
        projectRenameStatus.classList.add('alert');
        projectRenameStatus.classList.remove('d-none', 'alert-danger', 'alert-success', 'alert-warning', 'alert-info');
        projectRenameStatus.classList.add(toneClass);
        projectRenameStatus.textContent = message;
    }

    function renderSampleGallery(items) {
        if (!sampleGalleryList) return;
        sampleGalleryList.innerHTML = '';
        const samples = Array.isArray(items) ? items : [];
        if (sampleGalleryEmpty) {
            sampleGalleryEmpty.classList.toggle('d-none', samples.length > 0);
        }
        samples.forEach(sample => {
            if (!sample) return;
            const listItem = document.createElement('div');
            listItem.className = 'list-group-item list-group-item-action d-flex flex-column flex-lg-row gap-3 align-items-lg-center';
            listItem.tabIndex = 0;
            listItem.setAttribute('role', 'button');
            listItem.setAttribute('data-sample-id', sample.id || '');

            const info = document.createElement('div');
            info.className = 'flex-grow-1';

            const titleLine = document.createElement('div');
            titleLine.className = 'd-flex flex-wrap align-items-center gap-2';
            const badge = document.createElement('span');
            const variant = (sample.variant || '').toLowerCase();
            const badgeVariant = variant === 'project' ? 'primary'
                : variant === 'model' ? 'success'
                    : 'info';
            badge.className = `badge bg-${badgeVariant} text-uppercase`;
            badge.textContent = variant === 'project' ? 'Project'
                : variant === 'model' ? 'Model JSON'
                    : 'Document';
            const title = document.createElement('span');
            title.className = 'fw-semibold';
            title.textContent = sample.displayName || sample.id || 'Sample';
            titleLine.appendChild(badge);
            titleLine.appendChild(title);
            info.appendChild(titleLine);

            const metaLine = document.createElement('div');
            metaLine.className = 'text-muted small mt-1';
            const metaParts = [];
            if (typeof sample.threatCount === 'number' && sample.threatCount >= 0) {
                metaParts.push(formatPlural(sample.threatCount, 'threat'));
            }
            if (typeof sample.killChainCount === 'number' && sample.killChainCount >= 0) {
                metaParts.push(formatPlural(sample.killChainCount, 'kill chain'));
            }
            if (typeof sample.componentCount === 'number' && sample.componentCount >= 0) {
                metaParts.push(formatPlural(sample.componentCount, 'component'));
            }
            if (typeof sample.assetCount === 'number' && sample.assetCount >= 0) {
                metaParts.push(formatPlural(sample.assetCount, 'asset'));
            }
            if (typeof sample.dataFlowCount === 'number' && sample.dataFlowCount >= 0) {
                metaParts.push(formatPlural(sample.dataFlowCount, 'data flow'));
            }
            if (typeof sample.trustBoundaryCount === 'number' && sample.trustBoundaryCount >= 0) {
                metaParts.push(formatPlural(sample.trustBoundaryCount, 'trust boundary'));
            }
            if (variant === 'document') {
                if (typeof sample.wordCount === 'number' && sample.wordCount >= 0) {
                    metaParts.push(formatPlural(sample.wordCount, 'word'));
                } else if (typeof sample.descriptionLength === 'number' && sample.descriptionLength >= 0) {
                    metaParts.push(`${sample.descriptionLength.toLocaleString()} chars`);
                }
            } else if (typeof sample.descriptionLength === 'number' && sample.descriptionLength >= 0) {
                metaParts.push(`${sample.descriptionLength.toLocaleString()} chars`);
            }
            if (typeof sample.size === 'number' && sample.size > 0) {
                const sizeLabel = formatBytes(sample.size);
                if (sizeLabel) metaParts.push(sizeLabel);
            }
            metaLine.textContent = metaParts.length ? metaParts.join(' \u00b7 ') : '\u2014';
            info.appendChild(metaLine);

            if (sample.preview) {
                const preview = document.createElement('div');
                preview.className = 'small text-body-secondary mt-2';
                preview.textContent = sample.preview;
                info.appendChild(preview);
            }

            const actions = document.createElement('div');
            actions.className = 'sample-gallery-actions d-flex flex-wrap gap-2 justify-content-end';

            if (variant === 'document') {
                const viewLink = document.createElement('a');
                viewLink.className = 'btn btn-outline-secondary btn-sm';
                if (sample.path) {
                    viewLink.href = `/examples/download?path=${encodeURIComponent(sample.path)}`;
                } else {
                    viewLink.href = '#';
                }
                viewLink.target = '_blank';
                viewLink.rel = 'noopener';
                viewLink.innerHTML = '<i class="bi bi-box-arrow-up-right me-1"></i>Open';
                viewLink.addEventListener('click', event => event.stopPropagation());
                actions.appendChild(viewLink);
            } else {
                const loadBtn = document.createElement('button');
                loadBtn.type = 'button';
                loadBtn.className = 'btn btn-primary btn-sm';
                loadBtn.innerHTML = '<i class="bi bi-box-arrow-in-right me-1"></i>Load Sample';
                loadBtn.addEventListener('click', event => {
                    event.stopPropagation();
                    handleSampleSelection(sample, loadBtn);
                });
                actions.appendChild(loadBtn);

                const downloadLink = document.createElement('a');
                downloadLink.className = 'btn btn-outline-secondary btn-sm';
                const resourcePath = sample.modelPath || sample.path;
                if (resourcePath) {
                    downloadLink.href = `/examples/download?path=${encodeURIComponent(resourcePath)}`;
                } else {
                    downloadLink.href = '#';
                }
                downloadLink.innerHTML = '<i class="bi bi-download me-1"></i>Download';
                downloadLink.addEventListener('click', event => event.stopPropagation());
                actions.appendChild(downloadLink);
            }

            listItem.appendChild(info);
            listItem.appendChild(actions);
            listItem.addEventListener('click', () => {
                if (variant === 'document') {
                    if (sample.path) {
                        window.open(`/examples/download?path=${encodeURIComponent(sample.path)}`, '_blank', 'noopener');
                    }
                } else {
                    handleSampleSelection(sample);
                }
            });
            listItem.addEventListener('keydown', event => {
                if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    listItem.click();
                }
            });
            sampleGalleryList.appendChild(listItem);
        });
    }

    async function ensureUniqueProjectName(baseName) {
        let candidate = normaliseProjectIdentifier(baseName || '');
        if (!candidate) {
            candidate = 'sample_project';
        }
        try {
            const response = await fetch('/projects');
            const payload = await response.json().catch(() => ({}));
            if (!response.ok || (payload && payload.error)) {
                throw new Error((payload && payload.error) || `Failed to load projects (${response.status})`);
            }
            const existing = new Set();
            (payload.projects || []).forEach(project => {
                if (project && project.name) {
                    existing.add(String(project.name).toLowerCase());
                }
            });
            let unique = candidate;
            let suffix = 2;
            while (existing.has(unique.toLowerCase())) {
                unique = `${candidate}-${suffix}`;
                suffix += 1;
            }
            return unique;
        } catch (_) {
            return candidate;
        }
    }

    async function loadSampleGallery(force = false) {
        if (!sampleGalleryList) return [];
        if (sampleGalleryLoading) return sampleGalleryCache.items;
        if (!force && sampleGalleryCache.items.length) {
            renderSampleGallery(sampleGalleryCache.items);
            if (sampleGalleryCache.items.length) {
                updateSampleGalleryStatus(formatPlural(sampleGalleryCache.items.length, 'sample'), 'info');
            }
            return sampleGalleryCache.items;
        }
        sampleGalleryLoading = true;
        if (sampleGalleryRefreshBtn) sampleGalleryRefreshBtn.disabled = true;
        if (sampleGalleryEmpty) sampleGalleryEmpty.classList.add('d-none');
        updateSampleGalleryStatus('Loading samples...', 'info');
        if (sampleGalleryError) {
            sampleGalleryError.classList.add('d-none');
            sampleGalleryError.textContent = '';
        }
        try {
            const response = await fetch('/examples');
            const payload = await response.json().catch(() => ({}));
            if (!response.ok || (payload && payload.error)) {
                const message = (payload && payload.error)
                    ? payload.error
                    : `Failed to load samples (${response.status})`;
                throw new Error(message);
            }
            const items = Array.isArray(payload.examples) ? payload.examples : [];
            sampleGalleryCache = { items, fetchedAt: Date.now() };
            renderSampleGallery(items);
            if (items.length) {
                updateSampleGalleryStatus(formatPlural(items.length, 'sample'), 'info');
            } else {
                updateSampleGalleryStatus('No samples found.', 'warning');
            }
            return items;
        } catch (err) {
            renderSampleGallery([]);
            showSampleGalleryError(err && err.message ? err.message : 'Unable to load samples.');
            updateSampleGalleryStatus('', 'info');
            throw err;
        } finally {
            sampleGalleryLoading = false;
            if (sampleGalleryRefreshBtn) sampleGalleryRefreshBtn.disabled = false;
        }
    }

    async function handleSampleSelection(sample, triggerButton) {
        if (!sample) return;
        const variant = (sample.variant || '').toLowerCase();
        if (variant === 'document') {
            if (sample.path) {
                window.open(`/examples/download?path=${encodeURIComponent(sample.path)}`, '_blank', 'noopener');
            }
            return;
        }

        if (typeof isDirty !== 'undefined' && isDirty) {
            const confirmMsg = 'You have unsaved changes. Discard them and load this sample?';
            const proceed = window.confirm(confirmMsg);
            if (!proceed) {
                return;
            }
        }

        if (triggerButton) triggerButton.disabled = true;
        if (sampleGalleryError) {
            sampleGalleryError.classList.add('d-none');
            sampleGalleryError.textContent = '';
        }

        const label = sample.displayName || sample.id || 'sample';
        updateSampleGalleryStatus(`Preparing "${label}"...`, 'info');

        try {
            const resourcePath = sample.modelPath || sample.path;
            if (!resourcePath) {
                throw new Error('Sample is missing a model file.');
            }
            const response = await fetch(`/examples/download?path=${encodeURIComponent(resourcePath)}`);
            const textPayload = await response.text();
            if (!response.ok) {
                let message = `Failed to download sample (${response.status})`;
                try {
                    const errPayload = JSON.parse(textPayload);
                    if (errPayload && errPayload.error) message = errPayload.error;
                } catch (_) {}
                throw new Error(message);
            }
            let modelData;
            try {
                modelData = JSON.parse(textPayload);
            } catch (_) {
                throw new Error('Sample model is not valid JSON.');
            }
            if (typeof modelData !== 'object' || modelData === null) {
                throw new Error('Sample model is not valid JSON.');
            }

            const projectName = await ensureUniqueProjectName(sample.id || sample.displayName || 'sample');
            const saveResponse = await fetch('/save_project', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ project_name: projectName, model: modelData, overwrite: false }),
                credentials: 'same-origin',
            });
            const savePayload = await saveResponse.json().catch(() => ({}));
            if (!saveResponse.ok || (savePayload && savePayload.error)) {
                const message = (savePayload && savePayload.error)
                    ? savePayload.error
                    : `Failed to save project (${saveResponse.status})`;
                throw new Error(message);
            }

            if (sample.displayName && sample.displayName !== projectName) {
                try {
                    await fetch(`/projects/${encodeURIComponent(projectName)}`, {
                        method: 'PATCH',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ displayName: sample.displayName }),
                        credentials: 'same-origin',
                    });
                } catch (_) { /* ignore */ }
            }

            if (typeof isDirty !== 'undefined') {
                isDirty = false;
            }

            updateSampleGalleryStatus(`Opening "${sample.displayName || projectName}"...`, 'success');
            if (sampleGalleryModal && typeof sampleGalleryModal.hide === 'function') {
                sampleGalleryModal.hide();
            }
            try {
                await loadProjectsData(true, { silent: true });
            } catch (_) { /* ignore */ }
            window.location.href = `/visualize/project/${encodeURIComponent(projectName)}`;
        } catch (err) {
            showSampleGalleryError(err && err.message ? err.message : 'Failed to load sample.');
            updateSampleGalleryStatus('', 'info');
        } finally {
            if (triggerButton) triggerButton.disabled = false;
        }
    }

    function normaliseProjectIdentifier(value) {
        if (typeof value !== 'string') return '';
        const cleaned = value.replace(/[^A-Za-z0-9_.\- ]+/g, '_');
        const collapsed = cleaned.replace(/\s+/g, '_');
        const trimmed = collapsed.trim();
        return trimmed.replace(/^[._-]+|[._-]+$/g, '');
    }

    function ensureViewVisibility(activeView) {
        viewElements.forEach((element, key) => {
            if (!element) return;
            const isActive = key === activeView;
            element.classList.toggle('active', isActive);
            element.classList.toggle('d-none', !isActive);
        });
        updateViewTriggers(activeView);
    }

    async function downloadFile(url, fallbackName) {
        const response = await fetch(url);
        if (!response.ok) {
            let message = `Download failed (${response.status})`;
            try {
                const errorData = await response.json();
                if (errorData && errorData.error) message = errorData.error;
            } catch (_) {
                try {
                    const text = await response.text();
                    if (text) message = text;
                } catch (_) {}
            }
            throw new Error(message);
        }
        const blob = await response.blob();
        const disposition = response.headers.get('Content-Disposition') || '';
        let filename = fallbackName || 'download';
        const match = disposition.match(/filename\*?=(?:UTF-8'')?"?([^";]+)/i);
        if (match && match[1]) {
            try {
                filename = decodeURIComponent(match[1].replace(/"/g, '')).trim() || filename;
            } catch (_) {
                filename = match[1].replace(/"/g, '').trim() || filename;
            }
        }
        const blobUrl = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = blobUrl;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        setTimeout(() => {
            document.body.removeChild(link);
            window.URL.revokeObjectURL(blobUrl);
        }, 100);
    }

    function renderDashboardData(data) {
        const summary = data && typeof data === 'object' ? data.summary || {} : {};
        const trendPayload = data && typeof data === 'object' ? data.riskHistoryTrend || {} : {};
        const trendEntries = Array.isArray(trendPayload.entries) ? trendPayload.entries : [];
        refreshDashboardTrendChart(trendEntries, trendPayload).catch(() => {});
        if (dashboardTotals.totalProjects) {
            dashboardTotals.totalProjects.textContent = typeof summary.totalProjects === 'number'
                ? summary.totalProjects : (summary.totalProjects || 0);
        }
        if (dashboardTotals.projectsWithThreats) {
            const count = typeof summary.projectsWithThreats === 'number' ? summary.projectsWithThreats : 0;
            dashboardTotals.projectsWithThreats.textContent = `${count} with stored threats`;
        }
        if (dashboardTotals.totalThreats) {
            dashboardTotals.totalThreats.textContent = typeof summary.totalThreats === 'number'
                ? summary.totalThreats : (summary.totalThreats || 0);
        }
        if (dashboardTotals.averageThreats) {
            const value = typeof summary.averageThreats === 'number' ? summary.averageThreats : 0;
            dashboardTotals.averageThreats.textContent = `Average ${value.toFixed(1)} per project`;
        }
        if (dashboardTotals.uniqueCategories) {
            dashboardTotals.uniqueCategories.textContent = typeof summary.uniqueCategories === 'number'
                ? summary.uniqueCategories : (summary.uniqueCategories || 0);
        }
        if (dashboardTotals.latestUpdate) {
            const latest = summary.latestUpdate ? String(summary.latestUpdate) : '\u2014';
            dashboardTotals.latestUpdate.textContent = latest || '\u2014';
            if (dashboardTotals.latestUpdateHint) {
                dashboardTotals.latestUpdateHint.textContent = summary.latestUpdate
                    ? 'Most recent project activity'
                    : 'No project activity recorded.';
            }
        }

        if (dashboardCategoriesList) {
            dashboardCategoriesList.innerHTML = '';
            const categories = Array.isArray(data && data.categorySummary) ? data.categorySummary : [];
            if (!categories.length) {
                if (dashboardCategoriesEmpty) dashboardCategoriesEmpty.classList.remove('d-none');
            } else {
                if (dashboardCategoriesEmpty) dashboardCategoriesEmpty.classList.add('d-none');
                categories.forEach(item => {
                    if (!item) return;
                    const li = document.createElement('li');
                    li.className = 'list-group-item d-flex justify-content-between align-items-center';
                    const label = document.createElement('span');
                    label.textContent = String(item.label || 'Unknown');
                    const badge = document.createElement('span');
                    badge.className = 'badge bg-primary rounded-pill';
                    badge.textContent = String(item.count || 0);
                    li.appendChild(label);
                    li.appendChild(badge);
                    dashboardCategoriesList.appendChild(li);
                });
            }
        }

        if (dashboardSeveritiesList) {
            dashboardSeveritiesList.innerHTML = '';
            const severities = Array.isArray(data && data.severitySummary) ? data.severitySummary : [];
            if (!severities.length) {
                if (dashboardSeveritiesEmpty) dashboardSeveritiesEmpty.classList.remove('d-none');
            } else {
                if (dashboardSeveritiesEmpty) dashboardSeveritiesEmpty.classList.add('d-none');
                severities.forEach(item => {
                    if (!item) return;
                    const li = document.createElement('li');
                    li.className = 'list-group-item d-flex justify-content-between align-items-center';
                    const label = document.createElement('span');
                    label.textContent = String(item.label || 'Unrated');
                    const badge = document.createElement('span');
                    badge.className = 'badge bg-warning text-dark rounded-pill';
                    badge.textContent = String(item.count || 0);
                    li.appendChild(label);
                    li.appendChild(badge);
                    dashboardSeveritiesList.appendChild(li);
                });
            }
        }

        if (dashboardProjectsBody) {
            dashboardProjectsBody.innerHTML = '';
            const projects = Array.isArray(data && data.projects) ? data.projects : [];
            if (!projects.length) {
                const row = document.createElement('tr');
                const cell = document.createElement('td');
                cell.colSpan = 7;
                cell.className = 'text-center text-muted py-4';
                cell.textContent = 'No projects available yet.';
                row.appendChild(cell);
                dashboardProjectsBody.appendChild(row);
            } else {
                projects.forEach(project => {
                    if (!project) return;
                    const row = document.createElement('tr');

                    const nameCell = document.createElement('td');
                    const nameTitle = document.createElement('div');
                    nameTitle.className = 'fw-semibold';
                    nameTitle.textContent = project.displayName || project.name || '\u2014';
                    const nameMeta = document.createElement('div');
                    nameMeta.className = 'text-muted small';
                    nameMeta.textContent = project.name || '';
                    nameCell.appendChild(nameTitle);
                    if (project.name) nameCell.appendChild(nameMeta);
                    row.appendChild(nameCell);

                    const threatCell = document.createElement('td');
                    threatCell.className = 'text-center fw-semibold';
                    threatCell.textContent = typeof project.threatCount === 'number'
                        ? project.threatCount : (project.threatCount || 0);
                    row.appendChild(threatCell);

                    const categoryCell = document.createElement('td');
                    const categories = Array.isArray(project.categories) ? project.categories : [];
                    if (!categories.length) {
                        const muted = document.createElement('span');
                        muted.className = 'text-muted';
                        muted.textContent = '\u2014';
                        categoryCell.appendChild(muted);
                    } else {
                        const wrap = document.createElement('div');
                        wrap.className = 'd-flex flex-wrap gap-2';
                        categories.forEach(item => {
                            if (!item) return;
                            const badge = document.createElement('span');
                            badge.className = 'badge bg-secondary';
                            badge.textContent = `${item.label || 'Unknown'} (${item.count || 0})`;
                            wrap.appendChild(badge);
                        });
                        categoryCell.appendChild(wrap);
                    }
                    row.appendChild(categoryCell);

                    const severityCell = document.createElement('td');
                    const severities = Array.isArray(project.severities) ? project.severities : [];
                    if (!severities.length) {
                        const muted = document.createElement('span');
                        muted.className = 'text-muted';
                        muted.textContent = '\u2014';
                        severityCell.appendChild(muted);
                    } else {
                        const wrap = document.createElement('div');
                        wrap.className = 'd-flex flex-wrap gap-2';
                        severities.forEach(item => {
                            if (!item) return;
                            const badge = document.createElement('span');
                            badge.className = 'badge bg-light text-dark border';
                            badge.textContent = `${item.label || 'Unrated'} (${item.count || 0})`;
                            wrap.appendChild(badge);
                        });
                        severityCell.appendChild(wrap);
                    }
                    row.appendChild(severityCell);

                    const riskCell = document.createElement('td');
                    const history = Array.isArray(project.riskHistory) ? project.riskHistory : [];
                    if (history.length) {
                        const latest = history[history.length - 1] || history[0] || {};
                        const wrap = document.createElement('div');
                        wrap.className = 'd-flex flex-column gap-1';
                        const badges = document.createElement('div');
                        badges.className = 'd-flex align-items-center gap-2 flex-wrap';
                        const overallBadge = createRiskBadge(latest.overallRisk);
                        if (overallBadge) badges.appendChild(overallBadge);
                        const impactBadge = createRiskBadge(latest.patientImpact);
                        if (impactBadge) {
                            impactBadge.classList.add('bg-info', 'text-dark');
                            badges.appendChild(impactBadge);
                        }
                        if (!badges.children.length) {
                            const muted = document.createElement('span');
                            muted.className = 'text-muted';
                            muted.textContent = '\u2014';
                            badges.appendChild(muted);
                        }
                        wrap.appendChild(badges);
                        const meta = document.createElement('div');
                        meta.className = 'text-muted small';
                        meta.textContent = formatRiskHistoryDate(latest.generatedAt || latest.updatedAt || latest.createdAt);
                        wrap.appendChild(meta);
                        if (latest.summary) {
                            const summary = document.createElement('div');
                            summary.className = 'small';
                            summary.textContent = truncateText(latest.summary, 120);
                            wrap.appendChild(summary);
                        } else if (typeof latest.pendingCount === 'number' && latest.pendingCount > 0) {
                            const pending = document.createElement('div');
                            pending.className = 'small text-muted';
                            pending.textContent = `${latest.pendingCount} mitigation gap${latest.pendingCount === 1 ? '' : 's'} noted.`;
                            wrap.appendChild(pending);
                        }
                        riskCell.appendChild(wrap);
                    } else {
                        riskCell.textContent = '\u2014';
                    }
                    row.appendChild(riskCell);

                    const createdCell = document.createElement('td');
                    createdCell.textContent = project.created || '\u2014';
                    row.appendChild(createdCell);

                    const updatedCell = document.createElement('td');
                    updatedCell.textContent = project.updated || '\u2014';
                    row.appendChild(updatedCell);

                    dashboardProjectsBody.appendChild(row);
                });
            }
        }

        viewState.dashboardLoaded = true;
    }

    async function loadDashboardData(force = false) {
        if (viewState.dashboardBusy) return;
        if (viewState.dashboardLoaded && !force) return;
        viewState.dashboardBusy = true;
        setDashboardStatus('Loading dashboard metrics...', 'info');
        try {
            const response = await fetch('/api/dashboard');
            if (!response.ok) {
                let message = `Failed to load dashboard (${response.status})`;
                try {
                    const payload = await response.json();
                    if (payload && payload.error) message = payload.error;
                } catch (_) {}
                throw new Error(message);
            }
            const data = await response.json();
            renderDashboardData(data);
            setDashboardStatus('', 'info');
        } catch (err) {
            resetDashboardTrendChart();
            setDashboardStatus(err && err.message ? err.message : 'Failed to load dashboard data.', 'danger');
        } finally {
            viewState.dashboardBusy = false;
        }
    }

    function renderProjectsWorkspace(projects) {
        if (projectsStorageLabel) {
            projectsStorageLabel.classList.remove('d-none');
        }

        if (projectsListContainer) {
            projectsListContainer.innerHTML = '';
            if (!projects.length) {
                const emptyCol = document.createElement('div');
                emptyCol.className = 'col-12';
                emptyCol.innerHTML = '<div class="text-muted text-center py-4">No projects found.</div>';
                projectsListContainer.appendChild(emptyCol);
            } else {
                projects.forEach(project => {
                    if (!project || !project.name) return;
                    const col = document.createElement('div');
                    col.className = 'col-12 col-md-6 col-xl-4';
                    const card = document.createElement('div');
                    card.className = 'card h-100 shadow-sm projects-card';
                    const body = document.createElement('div');
                    body.className = 'card-body d-flex flex-column gap-3';

                    const title = document.createElement('div');
                    title.className = 'd-flex flex-column';
                    const nameLabel = document.createElement('h5');
                    nameLabel.className = 'h6 mb-1';
                    nameLabel.textContent = project.displayName || project.name;
                    const nameMeta = document.createElement('span');
                    nameMeta.className = 'text-muted small';
                    nameMeta.textContent = project.name;
                    title.appendChild(nameLabel);
                    title.appendChild(nameMeta);

                    const metaList = document.createElement('dl');
                    metaList.className = 'row g-2 small mb-0';
                    const fields = [
                        { label: 'Created', value: project.createdAt || project.created || '\u2014' },
                        { label: 'Updated', value: project.updatedAt || project.updated || '\u2014' },
                        { label: 'Version', value: typeof project.latestVersion === 'number' ? project.latestVersion : (project.latestVersion || '\u2014') },
                        { label: 'Source', value: project.source || 'user' },
                    ];
                    fields.forEach(field => {
                        const dt = document.createElement('dt');
                        dt.className = 'col-4 text-muted';
                        dt.textContent = field.label;
                        const dd = document.createElement('dd');
                        dd.className = 'col-8';
                        dd.textContent = field.value || '\u2014';
                        metaList.appendChild(dt);
                        metaList.appendChild(dd);
                    });

                    const actions = document.createElement('div');
                    actions.className = 'd-flex flex-wrap gap-2';

                    const openBtn = document.createElement('button');
                    openBtn.type = 'button';
                    openBtn.className = 'btn btn-sm btn-primary';
                    openBtn.dataset.action = 'open-project';
                    openBtn.dataset.project = project.name;
                    openBtn.innerHTML = '<i class="bi bi-diagram-3 me-1"></i>Open';

                    const versionsBtn = document.createElement('button');
                    versionsBtn.type = 'button';
                    versionsBtn.className = 'btn btn-sm btn-outline-secondary';
                    versionsBtn.dataset.action = 'project-versions';
                    versionsBtn.dataset.project = project.name;
                    versionsBtn.innerHTML = '<i class="bi bi-clock-history me-1"></i>Revisions';

                    const reportsBtn = document.createElement('button');
                    reportsBtn.type = 'button';
                    reportsBtn.className = 'btn btn-sm btn-outline-secondary';
                    reportsBtn.dataset.action = 'project-reports';
                    reportsBtn.dataset.project = project.name;
                    reportsBtn.innerHTML = '<i class="bi bi-clipboard-data me-1"></i>Reports';

                    const templateBtn = document.createElement('button');
                    templateBtn.type = 'button';
                    templateBtn.className = 'btn btn-sm btn-outline-secondary';
                    templateBtn.dataset.action = 'project-template';
                    templateBtn.dataset.project = project.name;
                    templateBtn.innerHTML = '<i class="bi bi-file-earmark-word me-1"></i>Template';

                    const renameBtn = document.createElement('button');
                    renameBtn.type = 'button';
                    renameBtn.className = 'btn btn-sm btn-outline-secondary';
                    renameBtn.dataset.action = 'project-rename';
                    renameBtn.dataset.project = project.name;
                    renameBtn.dataset.display = project.displayName || project.name;
                    renameBtn.dataset.identifier = project.name;
                    renameBtn.innerHTML = '<i class="bi bi-pencil-square me-1"></i>Rename';

                    const exportGroup = document.createElement('div');
                    exportGroup.className = 'btn-group';
                    const exportToggle = document.createElement('button');
                    exportToggle.type = 'button';
                    exportToggle.className = 'btn btn-sm btn-outline-primary dropdown-toggle';
                    exportToggle.setAttribute('data-bs-toggle', 'dropdown');
                    exportToggle.setAttribute('aria-expanded', 'false');
                    exportToggle.innerHTML = '<i class="bi bi-box-arrow-down me-1"></i>Export';
                    const exportMenu = document.createElement('ul');
                    exportMenu.className = 'dropdown-menu';

                    const archiveItem = document.createElement('li');
                    const archiveBtn = document.createElement('button');
                    archiveBtn.type = 'button';
                    archiveBtn.className = 'dropdown-item';
                    archiveBtn.dataset.action = 'export-project';
                    archiveBtn.dataset.project = project.name;
                    archiveBtn.innerHTML = '<i class="bi bi-archive me-1"></i>Project Archive';
                    archiveItem.appendChild(archiveBtn);

                    const modelItem = document.createElement('li');
                    const modelBtn = document.createElement('button');
                    modelBtn.type = 'button';
                    modelBtn.className = 'dropdown-item';
                    modelBtn.dataset.action = 'export-model';
                    modelBtn.dataset.project = project.name;
                    modelBtn.innerHTML = '<i class="bi bi-filetype-json me-1"></i>Model JSON';
                    modelItem.appendChild(modelBtn);

                    exportMenu.appendChild(archiveItem);
                    exportMenu.appendChild(modelItem);

                    const reportDivider = document.createElement('li');
                    reportDivider.innerHTML = '<hr class="dropdown-divider">';
                    exportMenu.appendChild(reportDivider);

                    const docxItem = document.createElement('li');
                    const docxBtn = document.createElement('button');
                    docxBtn.type = 'button';
                    docxBtn.className = 'dropdown-item';
                    docxBtn.dataset.action = 'export-docx';
                    docxBtn.dataset.project = project.name;
                    docxBtn.innerHTML = '<i class="bi bi-file-earmark-word me-1"></i>Threat Report (Word)';
                    docxItem.appendChild(docxBtn);

                    const latexItem = document.createElement('li');
                    const latexBtn = document.createElement('button');
                    latexBtn.type = 'button';
                    latexBtn.className = 'dropdown-item';
                    latexBtn.dataset.action = 'export-latex';
                    latexBtn.dataset.project = project.name;
                    latexBtn.innerHTML = '<i class="bi bi-filetype-tex me-1"></i>Threat Report (LaTeX)';
                    latexItem.appendChild(latexBtn);

                    const evalItem = document.createElement('li');
                    const evalBtn = document.createElement('button');
                    evalBtn.type = 'button';
                    evalBtn.className = 'dropdown-item';
                    evalBtn.dataset.action = 'export-evaluation';
                    evalBtn.dataset.project = project.name;
                    evalBtn.innerHTML = '<i class="bi bi-graph-up me-1"></i>Evaluation Report (LaTeX, 2 Seiten)';
                    evalItem.appendChild(evalBtn);

                    const regulatoryItem = document.createElement('li');
                    const regulatoryBtn = document.createElement('button');
                    regulatoryBtn.type = 'button';
                    regulatoryBtn.className = 'dropdown-item';
                    regulatoryBtn.dataset.action = 'export-regulatory';
                    regulatoryBtn.dataset.project = project.name;
                    regulatoryBtn.innerHTML = '<i class="bi bi-shield-check me-1"></i>Regulatory Report (LaTeX, Thesis-Anhang)';
                    regulatoryItem.appendChild(regulatoryBtn);

                    const regulatoryPdfItem = document.createElement('li');
                    const regulatoryPdfBtn = document.createElement('button');
                    regulatoryPdfBtn.type = 'button';
                    regulatoryPdfBtn.className = 'dropdown-item';
                    regulatoryPdfBtn.dataset.action = 'export-regulatory-pdf';
                    regulatoryPdfBtn.dataset.project = project.name;
                    regulatoryPdfBtn.innerHTML = '<i class="bi bi-filetype-pdf me-1"></i>Regulatory Report (PDF)';
                    regulatoryPdfItem.appendChild(regulatoryPdfBtn);

                    const markdownItem = document.createElement('li');
                    const markdownBtn = document.createElement('button');
                    markdownBtn.type = 'button';
                    markdownBtn.className = 'dropdown-item';
                    markdownBtn.dataset.action = 'export-md';
                    markdownBtn.dataset.project = project.name;
                    markdownBtn.innerHTML = '<i class="bi bi-markdown me-1"></i>Threat Report (Markdown)';
                    markdownItem.appendChild(markdownBtn);

                    const pdfItem = document.createElement('li');
                    const pdfBtn = document.createElement('button');
                    pdfBtn.type = 'button';
                    pdfBtn.className = 'dropdown-item';
                    pdfBtn.dataset.action = 'export-pdf';
                    pdfBtn.dataset.project = project.name;
                    pdfBtn.innerHTML = '<i class="bi bi-filetype-pdf me-1"></i>Threat Report (PDF)';
                    pdfItem.appendChild(pdfBtn);

                    exportMenu.appendChild(docxItem);
                    exportMenu.appendChild(latexItem);
                    exportMenu.appendChild(evalItem);
                    exportMenu.appendChild(regulatoryItem);
                    exportMenu.appendChild(regulatoryPdfItem);
                    exportMenu.appendChild(markdownItem);
                    exportMenu.appendChild(pdfItem);
                    exportGroup.appendChild(exportToggle);
                    exportGroup.appendChild(exportMenu);

                    actions.appendChild(openBtn);
                    actions.appendChild(versionsBtn);
                    actions.appendChild(reportsBtn);
                    actions.appendChild(templateBtn);
                    actions.appendChild(renameBtn);
                    actions.appendChild(exportGroup);

                    body.appendChild(title);
                    body.appendChild(metaList);
                    body.appendChild(actions);
                    card.appendChild(body);
                    col.appendChild(card);
                    projectsListContainer.appendChild(col);
                });
            }
        }

        viewState.projectsLoaded = true;
    }

    async function fetchProjectVersions(projectName) {
        const name = (projectName || '').trim();
        if (!name) return [];
        const response = await fetch(`/projects/${encodeURIComponent(name)}/versions`);
        if (response.status === 404) {
            return [];
        }
        if (!response.ok) {
            throw new Error(`Failed to load revisions (${response.status})`);
        }
        let payload;
        try {
            payload = await response.json();
        } catch (_) {
            payload = {};
        }
        const versions = Array.isArray(payload && payload.versions) ? payload.versions : [];
        return versions;
    }

    async function showProjectVersions(projectName) {
        if (!projectName || !projectVersionsModal || !projectVersionsTableBody) return;
        activeVersionsProject = projectName;
        if (projectVersionsTitle) projectVersionsTitle.textContent = projectName;
        projectVersionsTableBody.innerHTML = '<tr><td colspan="4" class="text-muted">Loading...</td></tr>';
        if (projectVersionsEmpty) projectVersionsEmpty.hidden = true;
        try {
            const versions = await fetchProjectVersions(projectName);
            projectVersionsTableBody.innerHTML = '';
            if (!versions.length) {
                if (projectVersionsEmpty) projectVersionsEmpty.hidden = false;
            } else {
                versions.forEach(entry => {
                    const rawVersion = entry && Object.prototype.hasOwnProperty.call(entry, 'version') ? entry.version : null;
                    const version = typeof rawVersion === 'number' ? rawVersion : Number.parseInt(rawVersion, 10);
                    if (!Number.isFinite(version)) return;
                    const row = document.createElement('tr');
                    const versionCell = document.createElement('td');
                    versionCell.textContent = version;
                    row.appendChild(versionCell);
                    const createdCell = document.createElement('td');
                    createdCell.textContent = entry && entry.createdAt ? entry.createdAt : '\u2014';
                    row.appendChild(createdCell);
                    const metaCell = document.createElement('td');
                    metaCell.textContent = entry && entry.metadata ? JSON.stringify(entry.metadata) : '\u2014';
                    metaCell.className = 'small text-muted';
                    row.appendChild(metaCell);
                    const actionsCell = document.createElement('td');
                    actionsCell.className = 'text-end';
                    const loadBtn = document.createElement('button');
                    loadBtn.type = 'button';
                    loadBtn.className = 'btn btn-sm btn-primary me-2';
                    loadBtn.dataset.action = 'load-version';
                    loadBtn.dataset.version = version;
                    loadBtn.innerHTML = '<i class="bi bi-diagram-3 me-1"></i>Open';
                    const downloadBtn = document.createElement('button');
                    downloadBtn.type = 'button';
                    downloadBtn.className = 'btn btn-sm btn-outline-primary';
                    downloadBtn.dataset.action = 'download-version';
                    downloadBtn.dataset.version = version;
                    downloadBtn.innerHTML = '<i class="bi bi-download me-1"></i>Download';
                    actionsCell.appendChild(loadBtn);
                    actionsCell.appendChild(downloadBtn);
                    row.appendChild(actionsCell);
                    projectVersionsTableBody.appendChild(row);
                });
            }
        } catch (err) {
            projectVersionsTableBody.innerHTML = '<tr><td colspan="4" class="text-danger">Failed to load revisions.</td></tr>';
            setProjectsStatus(err && err.message ? err.message : 'Failed to load revisions.', 'danger');
        }
        if (projectVersionsModal) projectVersionsModal.show();
    }

    function resetCompareTargetVersionSelector() {
        if (!compareTargetVersionGroup || !compareTargetVersionSelect) return;
        compareTargetVersionGroup.classList.add('d-none');
        compareTargetVersionSelect.innerHTML = '';
        compareTargetVersionSelect.value = '';
        compareTargetVersionSelect.disabled = true;
        delete compareTargetVersionSelect.dataset.project;
    }

    async function updateCompareTargetVersionSelector(projectName, options = {}) {
        if (!compareTargetVersionGroup || !compareTargetVersionSelect) return [];
        const activeProjectName = resolveActiveProjectName();
        const target = (projectName || '').trim();
        if (!target || !activeProjectName || target !== activeProjectName) {
            resetCompareTargetVersionSelector();
            return [];
        }

        compareTargetVersionGroup.classList.remove('d-none');
        compareTargetVersionSelect.disabled = true;
        compareTargetVersionSelect.dataset.project = target;
        compareTargetVersionSelect.innerHTML = '';
        const loadingOption = document.createElement('option');
        loadingOption.value = '';
        loadingOption.textContent = 'Loading revisions...';
        compareTargetVersionSelect.appendChild(loadingOption);

        try {
            const versions = await fetchProjectVersions(target);
            compareTargetVersionSelect.innerHTML = '';
            if (!versions.length) {
                const emptyOption = document.createElement('option');
                emptyOption.value = '';
                emptyOption.textContent = 'No revisions available';
                compareTargetVersionSelect.appendChild(emptyOption);
                compareTargetVersionSelect.disabled = true;
                return versions;
            }

            const placeholder = document.createElement('option');
            placeholder.value = '';
            placeholder.textContent = 'Select a revision...';
            compareTargetVersionSelect.appendChild(placeholder);

            versions.forEach(entry => {
                const rawVersion = entry && Object.prototype.hasOwnProperty.call(entry, 'version') ? entry.version : null;
                const version = typeof rawVersion === 'number' ? rawVersion : Number.parseInt(rawVersion, 10);
                if (!Number.isFinite(version)) return;
                const option = document.createElement('option');
                option.value = String(version);
                const createdAt = entry && entry.createdAt ? String(entry.createdAt) : '';
                option.dataset.createdAt = createdAt;
                const labelParts = [`v${version}`];
                if (createdAt) labelParts.push(createdAt);
                option.textContent = labelParts.join(' \u2014 ');
                compareTargetVersionSelect.appendChild(option);
            });

            const selectedVersion = Object.prototype.hasOwnProperty.call(options, 'selectedVersion')
                ? options.selectedVersion
                : undefined;
            if (selectedVersion !== undefined && selectedVersion !== null) {
                const selectedValue = String(selectedVersion);
                const match = Array.from(compareTargetVersionSelect.options).some(opt => opt.value === selectedValue);
                if (match) {
                    compareTargetVersionSelect.value = selectedValue;
                }
            }

            compareTargetVersionSelect.disabled = false;
            return versions;
        } catch (err) {
            compareTargetVersionSelect.innerHTML = '';
            const errorOption = document.createElement('option');
            errorOption.value = '';
            errorOption.textContent = 'Failed to load revisions';
            compareTargetVersionSelect.appendChild(errorOption);
            compareTargetVersionSelect.disabled = true;
            console.error('Failed to load revisions for comparison target selector:', err);
            return [];
        }
    }

    function assignRiskHistoryHelpers(source) {
        const helpers = Object.assign({}, window.RiskHistoryUtils || {}, source || {});
        if (typeof window !== 'undefined') {
            window.RiskHistoryUtils = helpers;
        }
        return helpers;
    }

    function loadRiskHistoryModuleViaScript() {
        if (typeof document === 'undefined') {
            return Promise.resolve(window.RiskHistoryUtils || {});
        }
        if (window.RiskHistoryUtils && typeof window.RiskHistoryUtils.createRiskHistoryChart === 'function') {
            return Promise.resolve(window.RiskHistoryUtils);
        }
        return new Promise((resolve) => {
            const resolveWithGlobals = () => resolve(window.RiskHistoryUtils || {});
            const existing = document.querySelector('script[data-risk-history-module]');
            if (existing) {
                if (existing.dataset && existing.dataset.loaded === '1') {
                    resolveWithGlobals();
                    return;
                }
                existing.addEventListener('load', resolveWithGlobals, { once: true });
                existing.addEventListener('error', resolveWithGlobals, { once: true });
                return;
            }
            const script = document.createElement('script');
            script.type = 'module';
            script.src = riskHistoryModuleSpecifier || '/static/js/risk-history.mjs';
            script.setAttribute('data-risk-history-module', '1');
            script.addEventListener('load', () => {
                if (script.dataset) script.dataset.loaded = '1';
                resolveWithGlobals();
            }, { once: true });
            script.addEventListener('error', resolveWithGlobals, { once: true });
            (document.head || document.body || document.documentElement || document).appendChild(script);
        });
    }

    function loadRiskHistoryHelpers() {
        if (window.RiskHistoryUtils && typeof window.RiskHistoryUtils.createRiskHistoryChart === 'function') {
            return Promise.resolve(assignRiskHistoryHelpers(window.RiskHistoryUtils));
        }
        if (riskHistoryHelpersPromise) return riskHistoryHelpersPromise;
        try {
            const specifier = riskHistoryModuleSpecifier || './risk-history.mjs';
            riskHistoryHelpersPromise = import(specifier)
                .catch(() => loadRiskHistoryModuleViaScript());
        } catch (_) {
            riskHistoryHelpersPromise = loadRiskHistoryModuleViaScript();
        }
        riskHistoryHelpersPromise = riskHistoryHelpersPromise.then(assignRiskHistoryHelpers);
        return riskHistoryHelpersPromise;
    }

    async function refreshProjectReportsChart(entries) {
        if (!projectReportsHistoryChartContainer || !projectReportsHistoryChartCanvas) return;
        const hasEntries = Array.isArray(entries) && entries.length > 0;
        try {
            const helpers = await loadRiskHistoryHelpers();
            if (!helpers || typeof helpers.createRiskHistoryChart !== 'function') {
                projectReportsHistoryChartContainer.classList.add('d-none');
                return;
            }
            if (!projectReportsChartController) {
                projectReportsChartController = helpers.createRiskHistoryChart(projectReportsHistoryChartCanvas, {
                    legendEl: projectReportsHistoryLegend,
                });
            }
            projectReportsChartController.update(entries || []);
            projectReportsHistoryChartContainer.classList.toggle('d-none', !hasEntries);
        } catch (_) {
            projectReportsHistoryChartContainer.classList.add('d-none');
        }
    }

    function resetProjectReportsChart() {
        if (projectReportsChartController && typeof projectReportsChartController.destroy === 'function') {
            projectReportsChartController.destroy();
        }
        projectReportsChartController = null;
        if (projectReportsHistoryChartContainer) {
            projectReportsHistoryChartContainer.classList.add('d-none');
        }
    }

    async function showProjectReports(projectName) {
        if (!projectName || !projectReportsModal || (!projectReportsList && !projectComparisonList)) return;
        activeReportsProject = projectName;
        if (projectReportsTitle) projectReportsTitle.textContent = projectName;
        if (projectReportsList) {
            projectReportsList.innerHTML = '<div class="list-group-item text-muted">Loading...</div>';
        }
        if (projectComparisonList) {
            projectComparisonList.innerHTML = '<div class="list-group-item text-muted">Loading...</div>';
        }
        if (projectReportsEmpty) projectReportsEmpty.hidden = true;
        if (projectComparisonEmpty) projectComparisonEmpty.hidden = true;
        resetProjectReportsChart();
        try {
            const response = await fetch(`/projects/${encodeURIComponent(projectName)}/reports`);
            if (!response.ok) {
                throw new Error(`Failed to load reports (${response.status})`);
            }
            const payload = await response.json();
            const reports = Array.isArray(payload && payload.reports) ? payload.reports : [];
            const comparisonReports = Array.isArray(payload && payload.comparisonReports) ? payload.comparisonReports : [];
            const riskHistoryEntries = Array.isArray(payload && payload.project && payload.project.riskHistory)
                ? payload.project.riskHistory
                : reports;

            await refreshProjectReportsChart(riskHistoryEntries);

            if (projectReportsList) {
                projectReportsList.innerHTML = '';
                if (!reports.length) {
                    if (projectReportsEmpty) projectReportsEmpty.hidden = false;
                } else {
                    reports.forEach(report => {
                        if (!report || !report.reportId) return;
                        const item = document.createElement('div');
                        item.className = 'list-group-item d-flex flex-column flex-lg-row align-items-lg-center justify-content-between gap-3';
                        const metaWrap = document.createElement('div');
                        const nameEl = document.createElement('div');
                        nameEl.className = 'fw-semibold';
                        nameEl.textContent = report.reportName || report.reportId;
                        const metaEl = document.createElement('div');
                        metaEl.className = 'text-muted small';
                        metaEl.textContent = report.generatedAt || report.updatedAt || '\u2014';
                        metaWrap.appendChild(nameEl);
                        metaWrap.appendChild(metaEl);
                        const highlightWrap = document.createElement('div');
                        highlightWrap.className = 'd-flex flex-wrap align-items-center gap-2 mt-1';
                        const reportOverall = createRiskBadge(report.overallRisk);
                        if (reportOverall) highlightWrap.appendChild(reportOverall);
                        const reportImpact = createRiskBadge(report.patientImpact);
                        if (reportImpact) {
                            reportImpact.classList.add('bg-info', 'text-dark');
                            highlightWrap.appendChild(reportImpact);
                        }
                        if (typeof report.pendingCount === 'number' && report.pendingCount > 0) {
                            const pending = document.createElement('span');
                            pending.className = 'badge bg-warning text-dark';
                            pending.textContent = `${report.pendingCount} pending`;
                            highlightWrap.appendChild(pending);
                        }
                        if (highlightWrap.children.length) {
                            metaWrap.appendChild(highlightWrap);
                        }
                        if (report.summary) {
                            const summary = document.createElement('div');
                            summary.className = 'text-muted small';
                            summary.textContent = truncateText(report.summary, 160);
                            metaWrap.appendChild(summary);
                        }
                        const btnGroup = document.createElement('div');
                        btnGroup.className = 'btn-group btn-group-sm';
                        const openBtn = document.createElement('button');
                        openBtn.type = 'button';
                        openBtn.className = 'btn btn-outline-primary';
                        openBtn.dataset.action = 'open-report';
                        openBtn.dataset.reportId = report.reportId;
                        openBtn.innerHTML = '<i class="bi bi-box-arrow-up-right me-1"></i>Open';
                        const downloadBtn = document.createElement('button');
                        downloadBtn.type = 'button';
                        downloadBtn.className = 'btn btn-outline-secondary';
                        downloadBtn.dataset.action = 'download-report';
                        downloadBtn.dataset.reportId = report.reportId;
                        downloadBtn.innerHTML = '<i class="bi bi-download me-1"></i>Download JSON';
                        btnGroup.appendChild(openBtn);
                        btnGroup.appendChild(downloadBtn);
                        item.appendChild(metaWrap);
                        item.appendChild(btnGroup);
                        projectReportsList.appendChild(item);
                    });
                }
            }

            if (projectComparisonList) {
                projectComparisonList.innerHTML = '';
                if (!comparisonReports.length) {
                    if (projectComparisonEmpty) projectComparisonEmpty.hidden = false;
                } else {
                    comparisonReports.forEach(report => {
                        if (!report) return;
                        const reportId = report.reportId || report.name || report.reportName || '';
                        if (!reportId && !report.downloadUrl && !report.viewUrl) return;
                        const item = document.createElement('div');
                        item.className = 'list-group-item d-flex flex-column flex-lg-row align-items-lg-center justify-content-between gap-3';
                        const metaWrap = document.createElement('div');
                        const nameEl = document.createElement('div');
                        nameEl.className = 'fw-semibold';
                        nameEl.textContent = report.reportName || reportId || 'Comparison report';
                        metaWrap.appendChild(nameEl);
                        const metaEl = document.createElement('div');
                        metaEl.className = 'text-muted small';
                        const metaBits = [];
                        const rawVersion = report && Object.prototype.hasOwnProperty.call(report, 'targetVersion')
                            ? report.targetVersion
                            : null;
                        const hasVersion = rawVersion !== null && rawVersion !== undefined && String(rawVersion).trim() !== '';
                        if (report.createdAt) metaBits.push(report.createdAt);
                        if (report.targetProject) {
                            if (hasVersion) {
                                metaBits.push(`vs ${report.targetProject} (v${rawVersion})`);
                            } else {
                                metaBits.push(`vs ${report.targetProject}`);
                            }
                        } else if (hasVersion) {
                            metaBits.push(`Target v${rawVersion}`);
                        }
                        metaEl.textContent = metaBits.length ? metaBits.join(' \u00b7 ') : '\u2014';
                        metaWrap.appendChild(metaEl);
                        const highlightWrap = document.createElement('div');
                        highlightWrap.className = 'd-flex flex-wrap align-items-center gap-2 mt-1';
                        if (report.betterModel) {
                            const betterBadge = document.createElement('span');
                            betterBadge.className = 'badge bg-primary';
                            betterBadge.textContent = `Better: ${report.betterModel}`;
                            highlightWrap.appendChild(betterBadge);
                        }
                        if (report.confidence) {
                            const confidenceBadge = document.createElement('span');
                            confidenceBadge.className = 'badge bg-secondary';
                            confidenceBadge.textContent = `Confidence: ${report.confidence}`;
                            highlightWrap.appendChild(confidenceBadge);
                        }
                        if (highlightWrap.children.length) {
                            metaWrap.appendChild(highlightWrap);
                        }
                        if (report.summary) {
                            const summaryEl = document.createElement('div');
                            summaryEl.className = 'text-muted small';
                            summaryEl.textContent = truncateText(report.summary, 160);
                            metaWrap.appendChild(summaryEl);
                        }
                        const btnGroup = document.createElement('div');
                        btnGroup.className = 'btn-group btn-group-sm';
                        const openBtn = document.createElement('button');
                        openBtn.type = 'button';
                        openBtn.className = 'btn btn-outline-primary';
                        openBtn.dataset.action = 'open-comparison';
                        openBtn.dataset.reportId = reportId;
                        if (report.viewUrl) openBtn.dataset.viewUrl = report.viewUrl;
                        openBtn.innerHTML = '<i class="bi bi-box-arrow-up-right me-1"></i>Open';
                        const downloadBtn = document.createElement('button');
                        downloadBtn.type = 'button';
                        downloadBtn.className = 'btn btn-outline-secondary';
                        downloadBtn.dataset.action = 'download-comparison';
                        downloadBtn.dataset.reportId = reportId;
                        const downloadHref = report.downloadUrl || report.url;
                        if (downloadHref) downloadBtn.dataset.downloadUrl = downloadHref;
                        downloadBtn.innerHTML = '<i class="bi bi-download me-1"></i>Download JSON';
                        btnGroup.appendChild(openBtn);
                        btnGroup.appendChild(downloadBtn);
                        item.appendChild(metaWrap);
                        item.appendChild(btnGroup);
                        projectComparisonList.appendChild(item);
                    });
                }
            }
        } catch (err) {
            if (projectReportsList) {
                projectReportsList.innerHTML = '<div class="list-group-item text-danger">Failed to load reports.</div>';
            }
            if (projectComparisonList) {
                projectComparisonList.innerHTML = '<div class="list-group-item text-danger">Failed to load reports.</div>';
            }
            setProjectsStatus(err && err.message ? err.message : 'Failed to load reports.', 'danger');
        }
        if (projectReportsModal) projectReportsModal.show();
    }

    if (projectReportsModalEl) {
        projectReportsModalEl.addEventListener('hidden.bs.modal', () => {
            resetProjectReportsChart();
        });
    }

    async function loadProjectTemplateMetadata(projectName) {
        if (!projectName || !projectTemplateInfo) return;
        projectTemplateInfo.textContent = 'Loading...';
        if (projectTemplateDownloads) projectTemplateDownloads.innerHTML = '';
        if (projectTemplateError) {
            projectTemplateError.classList.add('d-none');
            projectTemplateError.textContent = '';
        }
        if (projectTemplateForm) projectTemplateForm.reset();
        if (projectTemplateSaveBtn) projectTemplateSaveBtn.disabled = true;
        try {
            const response = await fetch(`/projects/${encodeURIComponent(projectName)}/template`);
            if (!response.ok) {
                throw new Error(`Failed to load template metadata (${response.status})`);
            }
            const payload = await response.json();
            const formats = (payload && payload.formats) || {};
            const availableEntries = Object.entries(formats).filter(([, meta]) => meta && meta.available);

            if (!availableEntries.length) {
                projectTemplateInfo.textContent = 'Using packaged default templates.';
                if (projectTemplateDownloads) {
                    const notice = document.createElement('div');
                    notice.className = 'text-muted small';
                    notice.textContent = 'Packaged defaults will be used for exports.';
                    projectTemplateDownloads.appendChild(notice);
                }
                return;
            }

            const summaries = [];
            availableEntries.forEach(([formatKey, meta]) => {
                const label = TEMPLATE_FORMAT_LABELS[formatKey] || formatKey.toUpperCase();
                const infoBits = [];
                if (meta.filename) infoBits.push(meta.filename);
                if (meta.custom) {
                    infoBits.push('custom');
                } else if (meta.source === 'packaged') {
                    infoBits.push('packaged');
                }
                if (meta.updatedAt) infoBits.push(`Updated ${meta.updatedAt}`);
                if (meta.size) {
                    const kb = Math.max(1, Math.round(meta.size / 1024));
                    infoBits.push(`${kb} KB`);
                }
                summaries.push(`${label}: ${infoBits.join(' \u00b7 ') || 'Available'}`);

                if (projectTemplateDownloads) {
                    const button = document.createElement('button');
                    button.type = 'button';
                    button.className = 'btn btn-outline-primary btn-sm';
                    button.dataset.action = 'download-template';
                    button.dataset.format = formatKey;
                    button.dataset.downloadUrl = meta.downloadUrl || '';
                    button.dataset.downloadName = meta.downloadName || meta.filename || '';
                    button.dataset.filename = meta.filename || '';
                    button.disabled = !meta.downloadUrl;
                    button.innerHTML = `<i class="bi bi-download me-1"></i>Download ${label} template`;
                    projectTemplateDownloads.appendChild(button);
                }
            });
            projectTemplateInfo.textContent = summaries.join(' \u00b7 ');
        } catch (err) {
            projectTemplateInfo.textContent = 'Failed to load template metadata.';
            if (projectTemplateDownloads) projectTemplateDownloads.innerHTML = '';
            if (projectTemplateError) {
                projectTemplateError.classList.remove('d-none');
                projectTemplateError.textContent = err && err.message ? err.message : 'Failed to load template metadata.';
            }
            setProjectsStatus(err && err.message ? err.message : 'Failed to load template metadata.', 'danger');
        }
    }

    async function showProjectTemplateManager(projectName) {
        if (!projectName || !projectTemplateModal) return;
        activeTemplateProject = projectName;
        if (projectTemplateTitle) projectTemplateTitle.textContent = projectName;
        await loadProjectTemplateMetadata(projectName);
        if (projectTemplateModal) projectTemplateModal.show();
    }

    async function loadProjectsData(force = false, options = {}) {
        const opts = options || {};
        if (viewState.projectsBusy) return;
        if (viewState.projectsLoaded && !force) return;
        viewState.projectsBusy = true;
        if (!opts.silent) setProjectsStatus('Loading projects...', 'info');
        try {
            const projectsResponse = await fetch('/projects');
            if (!projectsResponse.ok) {
                let message = `Failed to load projects (${projectsResponse.status})`;
                try {
                    const payload = await projectsResponse.json();
                    if (payload && payload.error) message = payload.error;
                } catch (_) {}
                throw new Error(message);
            }
            const projectsData = await projectsResponse.json();
            const projects = Array.isArray(projectsData && projectsData.projects)
                ? projectsData.projects : [];
            renderProjectsWorkspace(projects);
            if (!opts.silent) setProjectsStatus('', 'info');
        } catch (err) {
            setProjectsStatus(err && err.message ? err.message : 'Failed to load projects.', 'danger');
        } finally {
            viewState.projectsBusy = false;
        }
    }

    async function handleProjectExport(projectName) {
        if (!projectName) return;
        setProjectsStatus(`Preparing archive for "${projectName}"...`, 'info');
        try {
            await downloadFile(`/projects/${encodeURIComponent(projectName)}/export`, `${projectName}.zip`);
            setProjectsStatus(`Archive downloaded for "${projectName}".`, 'success');
        } catch (err) {
            setProjectsStatus(err && err.message ? err.message : 'Failed to export project.', 'danger');
            throw err;
        }
    }

    async function handleModelExport(projectName) {
        if (!projectName) return;
        setProjectsStatus(`Preparing model export for "${projectName}"...`, 'info');
        try {
            await downloadFile(`/projects/${encodeURIComponent(projectName)}/export_model`, `${projectName}_model.json`);
            setProjectsStatus(`Model JSON downloaded for "${projectName}".`, 'success');
        } catch (err) {
            setProjectsStatus(err && err.message ? err.message : 'Failed to export model.', 'danger');
            throw err;
        }
    }

    async function handleProjectDocxExport(projectName) {
        if (!projectName) return;
        setProjectsStatus(`Generating Word report for "${projectName}"...`, 'info');
        try {
            await downloadFile(
                `/export_project_docx/${encodeURIComponent(projectName)}`,
                `${projectName}_threat_model.docx`
            );
            setProjectsStatus(`Word report downloaded for "${projectName}".`, 'success');
        } catch (err) {
            setProjectsStatus(err && err.message ? err.message : 'Failed to export Word report.', 'danger');
            throw err;
        }
    }

    async function handleProjectLatexExport(projectName) {
        if (!projectName) return;
        setProjectsStatus(`Generating LaTeX report for "${projectName}"...`, 'info');
        try {
            await downloadFile(
                `/export_project_latex/${encodeURIComponent(projectName)}`,
                `${projectName}_threat_model.tex`
            );
            setProjectsStatus(`LaTeX artefacts downloaded for "${projectName}".`, 'success');
        } catch (err) {
            setProjectsStatus(err && err.message ? err.message : 'Failed to export LaTeX report.', 'danger');
            throw err;
        }
    }

    async function handleProjectEvaluationExport(projectName) {
        if (!projectName) return;
        setProjectsStatus(`Generating evaluation report for "${projectName}"...`, 'info');
        try {
            await downloadFile(
                `/export_project_evaluation/${encodeURIComponent(projectName)}?format=zip`,
                `${projectName}_evaluation.zip`
            );
            setProjectsStatus(`Evaluation report downloaded for "${projectName}".`, 'success');
        } catch (err) {
            setProjectsStatus(err && err.message ? err.message : 'Failed to export evaluation report.', 'danger');
            throw err;
        }
    }

    async function handleProjectRegulatoryExport(projectName) {
        if (!projectName) return;
        setProjectsStatus(`Generating regulatory threat model report for "${projectName}"...`, 'info');
        try {
            await downloadFile(
                `/export_project_regulatory/${encodeURIComponent(projectName)}?format=zip`,
                `${projectName}_regulatory_report.zip`
            );
            setProjectsStatus(`Regulatory report downloaded for "${projectName}".`, 'success');
        } catch (err) {
            setProjectsStatus(err && err.message ? err.message : 'Failed to export regulatory report.', 'danger');
            throw err;
        }
    }

    async function handleProjectRegulatoryPdfExport(projectName) {
        if (!projectName) return;
        setProjectsStatus(`Generating regulatory report PDF for "${projectName}"...`, 'info');
        try {
            await downloadFile(
                `/export_project_regulatory/${encodeURIComponent(projectName)}?format=pdf`,
                `${projectName}_regulatory_report.pdf`
            );
            setProjectsStatus(`Regulatory report downloaded for "${projectName}".`, 'success');
        } catch (err) {
            setProjectsStatus(err && err.message ? err.message : 'Failed to export regulatory report PDF.', 'danger');
            throw err;
        }
    }

    async function handleProjectMarkdownExport(projectName) {
        if (!projectName) return;
        setProjectsStatus(`Generating Markdown report for "${projectName}"...`, 'info');
        try {
            await downloadFile(
                `/export_project_md/${encodeURIComponent(projectName)}`,
                `${projectName}_threat_model.md`
            );
            setProjectsStatus(`Markdown report downloaded for "${projectName}".`, 'success');
        } catch (err) {
            setProjectsStatus(err && err.message ? err.message : 'Failed to export Markdown report.', 'danger');
            throw err;
        }
    }

    async function handleProjectPdfExport(projectName) {
        if (!projectName) return;
        const url = `/export_project_pdf/${encodeURIComponent(projectName)}`;
        window.open(url, '_blank', 'noopener');
        setProjectsStatus(`Opened PDF report view for "${projectName}".`, 'info');
    }

    async function showAppView(target) {
        const desired = viewElements.has(target) ? target : 'threat-model';
        if (viewState.current === desired) return;
        if (viewState.current === 'compliance' && desired !== 'compliance') {
            const saved = await ensureComplianceMappingSaved({ silent: true });
            if (!saved) return;
        }
        viewState.current = desired;
        ensureViewVisibility(desired);
        if (desired === 'dashboard') {
            loadDashboardData();
        } else if (desired === 'projects') {
            loadProjectsData();
        } else if (desired === 'catalog') {
            loadCatalogData();
        } else if (desired === 'compliance') {
            loadComplianceMatrix();
        }
    }

    ensureViewVisibility(viewState.current);

    if (viewTriggers && viewTriggers.forEach) {
        viewTriggers.forEach(trigger => {
            if (!trigger) return;
            trigger.addEventListener('click', async event => {
                const target = trigger.getAttribute('data-view-target');
                if (!target) return;
                event.preventDefault();
                if (target === viewState.current) return;
                if (viewState.current === 'compliance' && target !== 'compliance') {
                    const saved = await ensureComplianceMappingSaved({ silent: true });
                    if (!saved) return;
                }
                viewState.current = target;
                ensureViewVisibility(target);
                if (target === 'dashboard') {
                    loadDashboardData();
                } else if (target === 'projects') {
                    loadProjectsData();
                } else if (target === 'catalog') {
                    loadCatalogData();
                } else if (target === 'compliance') {
                    loadComplianceMatrix();
                }
            });
        });
    }

    if (dashboardRefreshBtn) {
        dashboardRefreshBtn.addEventListener('click', () => {
            loadDashboardData(true);
        });
    }

    if (projectsRefreshBtn) {
        projectsRefreshBtn.addEventListener('click', () => {
            loadProjectsData(true);
        });
    }

    if (complianceRefreshBtn) {
        complianceRefreshBtn.addEventListener('click', async () => {
            setComplianceStatus('');
            setComplianceMappingStatus('');
            setComplianceExpertStatus('');
            const saved = await ensureComplianceMappingSaved({ silent: true });
            if (!saved) return;
            clearComplianceMappingResultView();
            loadComplianceMatrix(true);
        });
    }
    if (complianceSaveBtn) {
        complianceSaveBtn.addEventListener('click', async () => {
            await persistComplianceMappingSnapshot({ silent: false });
        });
    }
    if (typeof window !== 'undefined') {
        window.addEventListener('beforeunload', () => {
            if (complianceState.mappingDirty && complianceState.mappingResult) {
                sendComplianceMappingBeacon();
            }
        });
    }
    if (complianceExportCsvBtn) {
        complianceExportCsvBtn.addEventListener('click', () => {
            exportComplianceCsv();
        });
    }
    if (complianceResetFiltersBtn) {
        complianceResetFiltersBtn.addEventListener('click', event => {
            event.preventDefault();
            resetComplianceFilters();
        });
    }
    if (complianceRegulationSelect) {
        complianceRegulationSelect.addEventListener('change', () => {
            complianceState.filters.regulation = complianceRegulationSelect.value;
            recomputeComplianceView();
        });
    }
    if (complianceMaturitySelect) {
        complianceMaturitySelect.addEventListener('change', () => {
            complianceState.filters.maturity = complianceMaturitySelect.value;
            recomputeComplianceView();
        });
    }
    if (complianceTagSelect) {
        complianceTagSelect.addEventListener('change', () => {
            complianceState.filters.tag = complianceTagSelect.value;
            recomputeComplianceView();
        });
    }
    if (complianceTypeSelect) {
        complianceTypeSelect.addEventListener('change', () => {
            complianceState.filters.type = complianceTypeSelect.value || 'all';
            recomputeComplianceView();
        });
    }
    if (complianceIecTypeCheckboxes.length) {
        complianceIecTypeCheckboxes.forEach(checkbox => {
            checkbox.addEventListener('change', () => {
                const typeKey = (checkbox.getAttribute('data-iec-type') || '').toLowerCase();
                const current = Array.isArray(complianceState.filters.iecExcludedTypes)
                    ? complianceState.filters.iecExcludedTypes.map(value => String(value).toLowerCase())
                    : [];
                const next = new Set(current);
                if (checkbox.checked && typeKey) {
                    next.add(typeKey);
                } else if (!checkbox.checked && typeKey) {
                    next.delete(typeKey);
                }
                complianceState.filters.iecExcludedTypes = Array.from(next);
                recomputeComplianceView();
            });
        });
    }
    if (complianceManualMappingBtn) {
        complianceManualMappingBtn.addEventListener('click', () => {
            openManualMappingModal();
        });
    }
    if (manualMappingRegulationIdInput) {
        const handleRegulationChange = () => {
            populateManualMappingSectionOptions(manualMappingRegulationIdInput.value);
            populateManualMappingRequirementOptions(
                manualMappingRegulationIdInput.value,
                manualMappingSectionIdInput ? manualMappingSectionIdInput.value : '',
            );
            if (manualMappingRequirementIdInput) manualMappingRequirementIdInput.value = '';
            if (manualMappingRequirementLabelInput) manualMappingRequirementLabelInput.value = '';
        };
        manualMappingRegulationIdInput.addEventListener('input', () => {
            handleRegulationChange();
        });
        manualMappingRegulationIdInput.addEventListener('change', () => {
            handleRegulationChange();
            applyManualMappingRequirementAutoFill();
        });
    }
    if (manualMappingSectionIdInput) {
        const handleSectionChange = () => {
            populateManualMappingRequirementOptions(
                manualMappingRegulationIdInput ? manualMappingRegulationIdInput.value : '',
                manualMappingSectionIdInput.value,
            );
            if (manualMappingRequirementIdInput) manualMappingRequirementIdInput.value = '';
            if (manualMappingRequirementLabelInput) manualMappingRequirementLabelInput.value = '';
        };
        manualMappingSectionIdInput.addEventListener('input', () => {
            handleSectionChange();
            applyManualMappingRequirementAutoFill();
        });
        manualMappingSectionIdInput.addEventListener('change', () => {
            handleSectionChange();
            applyManualMappingRequirementAutoFill();
        });
    }
    if (manualMappingRequirementIdInput) {
        manualMappingRequirementIdInput.addEventListener('change', applyManualMappingRequirementAutoFill);
        manualMappingRequirementIdInput.addEventListener('blur', applyManualMappingRequirementAutoFill);
    }
    if (complianceManualMappingDeleteBtn) {
        complianceManualMappingDeleteBtn.addEventListener('click', () => {
            const entryKey = manualMappingEntryKeyInput ? manualMappingEntryKeyInput.value : '';
            if (!entryKey) {
                showComplianceManualError('No mapping entry is selected for deletion.');
                return;
            }
            const context = manualMappingDeleteContext || collectManualMappingContextFromInputs();
            confirmDeleteComplianceMappingEntry(entryKey, {
                context,
                onConfirm: () => {
                    if (complianceManualMappingModal && typeof complianceManualMappingModal.hide === 'function') {
                        complianceManualMappingModal.hide();
                    } else if (complianceManualMappingModalEl && window.bootstrap && typeof window.bootstrap.Modal === 'function') {
                        window.bootstrap.Modal.getOrCreateInstance(complianceManualMappingModalEl).hide();
                    }
                },
            });
        });
    }
    if (complianceManualMappingForm) {
        complianceManualMappingForm.addEventListener('submit', saveManualComplianceMapping);
    }
    if (complianceManualMappingModalEl) {
        complianceManualMappingModalEl.addEventListener('hidden.bs.modal', () => {
            resetComplianceManualForm();
        });
        complianceManualMappingModalEl.addEventListener('shown.bs.modal', () => {
            clearComplianceManualAlert();
            updateManualMappingSuggestionLists();
            if (manualMappingRegulationIdInput) manualMappingRegulationIdInput.focus();
        });
    }
    if (complianceMappingRunBtn) {
        complianceMappingRunBtn.addEventListener('click', () => {
            runComplianceMapping();
        });
    }
    if (complianceExpertRunBtn) {
        complianceExpertRunBtn.addEventListener('click', () => {
            runComplianceExpertReview();
        });
    }

    if (catalogThreatsTabBtn) {
        catalogThreatsTabBtn.addEventListener('click', () => {
            setActiveCatalogTab('threats').catch(() => {});
        });
    }
    if (catalogMitigationsTabBtn) {
        catalogMitigationsTabBtn.addEventListener('click', () => {
            setActiveCatalogTab('mitigations').catch(() => {});
        });
    }
    if (catalogVulnerabilitiesTabBtn) {
        catalogVulnerabilitiesTabBtn.addEventListener('click', () => {
            setActiveCatalogTab('vulnerabilities').catch(() => {});
        });
    }

    if (catalogSearchInput) {
        const handleSearchInput = () => {
            scheduleCatalogFilter();
        };
        catalogSearchInput.addEventListener('input', handleSearchInput);
        catalogSearchInput.addEventListener('search', handleSearchInput);
    }
    if (catalogCategorySelect) {
        catalogCategorySelect.addEventListener('change', () => {
            applyCatalogFilters({ preserveSelection: true });
        });
    }
    if (catalogLabelSelect) {
        catalogLabelSelect.addEventListener('change', () => {
            applyCatalogFilters({ preserveSelection: true });
        });
    }
    if (catalogSortSelect) {
        catalogSortSelect.addEventListener('change', () => {
            applyCatalogFilters({ preserveSelection: true });
        });
    }
    if (catalogIncludeMitreAttackToggle) {
        catalogIncludeMitreAttackToggle.checked = !!catalogSourcePreferences.mitreAttack;
        catalogIncludeMitreAttackToggle.addEventListener('change', () => {
            catalogSourcePreferences.mitreAttack = !!catalogIncludeMitreAttackToggle.checked;
            applyCatalogFilters({ preserveSelection: catalogSourcePreferences.mitreAttack });
            setCatalogStatus('', 'info');
            renderCatalogSourceSummary();
        });
    }
    if (catalogIncludeMitreD3fendToggle) {
        catalogIncludeMitreD3fendToggle.checked = !!catalogSourcePreferences.mitreD3fend;
        catalogIncludeMitreD3fendToggle.addEventListener('change', () => {
            catalogSourcePreferences.mitreD3fend = !!catalogIncludeMitreD3fendToggle.checked;
            applyCatalogFilters({ preserveSelection: catalogSourcePreferences.mitreD3fend });
            setCatalogStatus('', 'info');
            renderCatalogSourceSummary();
        });
    }
    if (catalogResetFiltersBtn) {
        catalogResetFiltersBtn.addEventListener('click', () => {
            if (catalogSearchInput) catalogSearchInput.value = '';
            if (catalogCategorySelect) catalogCategorySelect.value = '';
            if (catalogLabelSelect) catalogLabelSelect.value = '';
            if (catalogSortSelect) catalogSortSelect.value = 'text';
            if (catalogIncludeMitreAttackToggle) catalogIncludeMitreAttackToggle.checked = false;
            if (catalogIncludeMitreD3fendToggle) catalogIncludeMitreD3fendToggle.checked = false;
            catalogSourcePreferences.mitreAttack = false;
            catalogSourcePreferences.mitreD3fend = false;
            applyCatalogFilters({ preserveSelection: false });
            setCatalogStatus('', 'info');
            renderCatalogSourceSummary();
        });
    }

    renderCatalogSourceSummary();

    if (sampleGalleryModalEl) {
        sampleGalleryModalEl.addEventListener('shown.bs.modal', () => {
            loadSampleGallery(!sampleGalleryCache.items.length).catch(() => {});
        });
        sampleGalleryModalEl.addEventListener('hidden.bs.modal', () => {
            clearSampleGalleryMessages();
        });
    }

    if (sampleGalleryRefreshBtn) {
        sampleGalleryRefreshBtn.addEventListener('click', () => {
            loadSampleGallery(true).catch(() => {});
        });
    }

    if (sampleGalleryBtn) {
        sampleGalleryBtn.addEventListener('click', () => {
            const panelEl = document.getElementById('menuPanel');
            if (panelEl && window.bootstrap && window.bootstrap.Offcanvas) {
                try {
                    const instance = window.bootstrap.Offcanvas.getOrCreateInstance(panelEl);
                    instance.hide();
                } catch (_) { /* ignore */ }
            }
            if (sampleGalleryModal) sampleGalleryModal.show();
        });
    }

    if (projectArchiveForm) {
        projectArchiveForm.addEventListener('submit', async event => {
            event.preventDefault();
            const file = projectArchiveInput && projectArchiveInput.files ? projectArchiveInput.files[0] : null;
            if (!file) {
                setProjectsStatus('Select an archive to import.', 'warning');
                return;
            }
            const formData = projectArchiveForm ? new FormData(projectArchiveForm) : new FormData();
            if (file) {
                formData.set('archive', file, file.name);
            }
            setProjectsStatus('Uploading archive...', 'info');
            try {
                const response = await fetch('/projects/import', {
                    method: 'POST',
                    body: formData,
                    credentials: 'same-origin',
                });
                const payload = await response.json().catch(() => ({}));
                if (!response.ok || (payload && payload.error)) {
                    throw new Error((payload && payload.error) || `Import failed (${response.status})`);
                }
                const projectNameResult = payload && (payload.displayName || payload.project)
                    ? (payload.displayName || payload.project)
                    : ((file && file.name)
                        || 'project');
                await loadProjectsData(true, { silent: true });
                if (projectArchiveForm) projectArchiveForm.reset();
                if (projectArchiveModal && typeof projectArchiveModal.hide === 'function') {
                    projectArchiveModal.hide();
                }
                setProjectsStatus(`Project "${projectNameResult}" imported successfully.`, 'success');
            } catch (err) {
                setProjectsStatus(err && err.message ? err.message : 'Failed to import project archive.', 'danger');
            }
        });
    }

    if (projectModelForm) {
        projectModelForm.addEventListener('submit', async event => {
            event.preventDefault();
            const file = projectModelInput && projectModelInput.files ? projectModelInput.files[0] : null;
            if (!file) {
                setProjectsStatus('Select a model file to import.', 'warning');
                return;
            }
            const formData = projectModelForm ? new FormData(projectModelForm) : new FormData();
            if (file) {
                formData.set('model', file, file.name);
            }
            setProjectsStatus('Uploading model...', 'info');
            try {
                const response = await fetch('/projects/import_model', {
                    method: 'POST',
                    body: formData,
                    credentials: 'same-origin',
                });
                const payload = await response.json().catch(() => ({}));
                if (!response.ok || (payload && payload.error)) {
                    throw new Error((payload && payload.error) || `Import failed (${response.status})`);
                }
                const projectNameResult = payload && (payload.displayName || payload.project)
                    ? (payload.displayName || payload.project)
                    : ((file && file.name)
                        || 'project');
                await loadProjectsData(true, { silent: true });
                if (projectModelForm) projectModelForm.reset();
                if (projectModelModal && typeof projectModelModal.hide === 'function') {
                    projectModelModal.hide();
                }
                setProjectsStatus(`Model imported for project "${projectNameResult}".`, 'success');
            } catch (err) {
                setProjectsStatus(err && err.message ? err.message : 'Failed to import model.', 'danger');
            }
        });
    }

    if (projectRenameModalEl) {
        projectRenameModalEl.addEventListener('shown.bs.modal', () => {
            if (projectRenameDisplayInput) projectRenameDisplayInput.focus();
        });
        projectRenameModalEl.addEventListener('hidden.bs.modal', () => {
            if (projectRenameForm) projectRenameForm.reset();
            hideProjectRenameStatus();
            activeRenameProject = { name: '', identifier: '', display: '' };
        });
    }

    if (projectRenameForm) {
        projectRenameForm.addEventListener('submit', async event => {
            event.preventDefault();
            if (!activeRenameProject.name) {
                showProjectRenameStatus('Unable to determine the selected project.', 'danger');
                return;
            }
            const displayValue = projectRenameDisplayInput ? projectRenameDisplayInput.value.trim() : '';
            const identifierInput = projectRenameNameInput ? projectRenameNameInput.value : '';
            const identifierValue = normaliseProjectIdentifier(identifierInput || '');
            if (projectRenameNameInput) projectRenameNameInput.value = identifierValue;

            if (!displayValue) {
                showProjectRenameStatus('Enter a display name for the project.', 'warning');
                if (projectRenameDisplayInput) projectRenameDisplayInput.focus();
                return;
            }

            if (!identifierValue) {
                showProjectRenameStatus('Enter a valid project identifier.', 'warning');
                if (projectRenameNameInput) projectRenameNameInput.focus();
                return;
            }

            const payload = { displayName: displayValue };
            const currentIdentifier = activeRenameProject.identifier || activeRenameProject.name;
            const identifierChanged = identifierValue
                && identifierValue.toLowerCase() !== (currentIdentifier || '').toLowerCase();
            if (identifierChanged) {
                payload.name = identifierValue;
            }

            showProjectRenameStatus('Saving changes...', 'info');
            if (projectRenameSaveBtn) projectRenameSaveBtn.disabled = true;
            try {
                const response = await fetch(`/projects/${encodeURIComponent(activeRenameProject.name)}`, {
                    method: 'PATCH',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(payload),
                    credentials: 'same-origin',
                });
                const result = await response.json().catch(() => ({}));
                if (!response.ok || (result && result.error)) {
                    const message = (result && result.error) || `Rename failed (${response.status})`;
                    showProjectRenameStatus(message, 'danger');
                    return;
                }
                if (projectRenameModal && typeof projectRenameModal.hide === 'function') {
                    projectRenameModal.hide();
                }
                const updated = result && result.project ? result.project : {};
                const label = updated.displayName || updated.name || displayValue;
                await loadProjectsData(true, { silent: true });
                setProjectsStatus(`Project renamed to "${label}".`, 'success');
            } catch (err) {
                showProjectRenameStatus(err && err.message ? err.message : 'Failed to update project.', 'danger');
            } finally {
                if (projectRenameSaveBtn) projectRenameSaveBtn.disabled = false;
            }
        });
    }

    if (projectsListContainer) {
        projectsListContainer.addEventListener('click', async event => {
            const btn = event.target.closest('button[data-action]');
            if (!btn) return;
            event.preventDefault();
            const action = btn.dataset.action;
            const projectName = btn.dataset.project || '';
            if (!projectName) return;
            if (action === 'project-rename') {
                activeRenameProject = {
                    name: projectName,
                    identifier: btn.dataset.identifier || projectName,
                    display: btn.dataset.display || btn.dataset.identifier || projectName,
                };
                if (projectRenameDisplayInput) {
                    projectRenameDisplayInput.value = activeRenameProject.display || projectName;
                }
                if (projectRenameNameInput) {
                    projectRenameNameInput.value = activeRenameProject.identifier || projectName;
                }
                hideProjectRenameStatus();
                if (projectRenameModal && typeof projectRenameModal.show === 'function') {
                    projectRenameModal.show();
                }
                return;
            }
            if (action === 'open-project') {
                ensureViewVisibility('threat-model');
                window.location.href = `/visualize/project/${encodeURIComponent(projectName)}`;
                return;
            }
            if (action === 'project-versions') {
                await showProjectVersions(projectName);
                return;
            }
            if (action === 'project-reports') {
                await showProjectReports(projectName);
                return;
            }
            if (action === 'project-template') {
                await showProjectTemplateManager(projectName);
                return;
            }
            try {
                if (action === 'export-project') {
                    await handleProjectExport(projectName);
                } else if (action === 'export-model') {
                    await handleModelExport(projectName);
                } else if (action === 'export-docx') {
                    await handleProjectDocxExport(projectName);
                } else if (action === 'export-latex') {
                    await handleProjectLatexExport(projectName);
                } else if (action === 'export-evaluation') {
                    await handleProjectEvaluationExport(projectName);
                } else if (action === 'export-regulatory') {
                    await handleProjectRegulatoryExport(projectName);
                } else if (action === 'export-regulatory-pdf') {
                    await handleProjectRegulatoryPdfExport(projectName);
                } else if (action === 'export-md') {
                    await handleProjectMarkdownExport(projectName);
                } else if (action === 'export-pdf') {
                    await handleProjectPdfExport(projectName);
                }
            } catch (_) {}
        });
    }

    if (projectVersionsTableBody) {
        projectVersionsTableBody.addEventListener('click', async event => {
            const btn = event.target.closest('button[data-action]');
            if (!btn) return;
            const action = btn.dataset.action;
            const versionStr = btn.dataset.version;
            const version = Number.parseInt(versionStr || '', 10);
            if (!Number.isFinite(version) || !activeVersionsProject) return;
            if (action === 'load-version') {
                if (projectVersionsModal && typeof projectVersionsModal.hide === 'function') {
                    projectVersionsModal.hide();
                }
                ensureViewVisibility('threat-model');
                window.location.href = `/visualize/project/${encodeURIComponent(activeVersionsProject)}?version=${encodeURIComponent(version)}`;
            } else if (action === 'download-version') {
                try {
                    await downloadFile(
                        `/projects/${encodeURIComponent(activeVersionsProject)}/versions/${version}`,
                        `${activeVersionsProject}_v${version}.json`
                    );
                } catch (err) {
                    setProjectsStatus(err && err.message ? err.message : 'Failed to download revision.', 'danger');
                }
            }
        });
    }

    if (projectReportsList) {
        projectReportsList.addEventListener('click', async event => {
            const btn = event.target.closest('button[data-action]');
            if (!btn) return;
            const action = btn.dataset.action;
            const reportId = btn.dataset.reportId || '';
            if (!reportId || !activeReportsProject) return;
            if (action === 'open-report') {
                const url = `/risk_evaluation_view/${encodeURIComponent(activeReportsProject)}?report=${encodeURIComponent(reportId)}`;
                window.open(url, '_blank', 'noopener');
            } else if (action === 'download-report') {
                try {
                    await downloadFile(
                        `/risk_evaluation/${encodeURIComponent(activeReportsProject)}?reportId=${encodeURIComponent(reportId)}`,
                        `${activeReportsProject}_report_${reportId}.json`
                    );
                } catch (err) {
                    setProjectsStatus(err && err.message ? err.message : 'Failed to download report.', 'danger');
                }
            }
        });
    }

    if (projectComparisonList) {
        projectComparisonList.addEventListener('click', async event => {
            const btn = event.target.closest('button[data-action]');
            if (!btn) return;
            const action = btn.dataset.action;
            const reportId = btn.dataset.reportId || '';
            if (!reportId || !activeReportsProject) return;
            if (action === 'open-comparison') {
                const directUrl = btn.dataset.viewUrl || '';
                const fallbackUrl = `/comparison_report_view/${encodeURIComponent(activeReportsProject)}/${encodeURIComponent(reportId)}`;
                const targetUrl = directUrl || fallbackUrl;
                window.open(targetUrl, '_blank', 'noopener');
                return;
            }
            if (action === 'download-comparison') {
                const directUrl = btn.dataset.downloadUrl || '';
                const fallbackUrl = `/comparison_reports/${encodeURIComponent(activeReportsProject)}/${encodeURIComponent(reportId)}`;
                const downloadUrl = directUrl || fallbackUrl;
                try {
                    await downloadFile(downloadUrl, `${activeReportsProject}_comparison_${reportId}.json`);
                } catch (err) {
                    setProjectsStatus(err && err.message ? err.message : 'Failed to download comparison report.', 'danger');
                }
            }
        });
    }

    const TEMPLATE_EXTENSIONS = ['.docx', '.docm', '.dotx', '.dotm', '.tex'];
    const PRIMARY_TEMPLATE_EXTENSION = TEMPLATE_EXTENSIONS[0];
    const TEMPLATE_FORMAT_LABELS = { docx: 'Word', latex: 'LaTeX' };

    function hasAllowedTemplateExtension(filename) {
        if (!filename) return false;
        const lower = filename.toLowerCase();
        return TEMPLATE_EXTENSIONS.some(ext => lower.endsWith(ext));
    }

    function resolveTemplateFilename(originalName, projectName) {
        const rawName = typeof originalName === 'string' ? originalName : '';
        let trimmed = rawName.trim();

        if (trimmed) {
            trimmed = trimmed.replace(/^['"]+|['"]+$/g, '').trim();
        }

        if (trimmed.includes('/') || trimmed.includes('\\')) {
            const segments = trimmed.split(/[\\/]+/);
            trimmed = segments[segments.length - 1].trim();
        }

        if (!trimmed) {
            const safeProject = (projectName || '')
                .trim()
                .replace(/[^A-Za-z0-9._-]+/g, ' ')
                .replace(/\s+/g, '_')
                || 'project';
            return { filename: `${safeProject}_template${PRIMARY_TEMPLATE_EXTENSION}`, derived: true };
        }

        return { filename: trimmed, derived: false };
    }

    if (projectTemplateInput) {
        projectTemplateInput.addEventListener('change', () => {
            if (projectTemplateError) {
                projectTemplateError.classList.add('d-none');
                projectTemplateError.textContent = '';
            }
            if (projectTemplateSaveBtn) {
                projectTemplateSaveBtn.disabled = !(projectTemplateInput.files && projectTemplateInput.files.length);
            }
        });
    }

    if (projectTemplateDownloads) {
        projectTemplateDownloads.addEventListener('click', async event => {
            const button = event.target.closest('button[data-action="download-template"]');
            if (!button || !activeTemplateProject) return;
            const href = button.dataset.downloadUrl || '';
            if (!href) return;
            const fallbackName = button.dataset.downloadName
                || button.dataset.filename
                || `${activeTemplateProject}_template${PRIMARY_TEMPLATE_EXTENSION}`;
            try {
                await downloadFile(href, fallbackName);
            } catch (err) {
                setProjectsStatus(err && err.message ? err.message : 'Failed to download template.', 'danger');
            }
        });
    }

    if (projectTemplateForm) {
        projectTemplateForm.addEventListener('submit', async event => {
            event.preventDefault();
            event.stopPropagation();
            if (projectTemplateError) {
                projectTemplateError.classList.add('d-none');
                projectTemplateError.textContent = '';
            }
            if (!activeTemplateProject || !projectTemplateInput || !projectTemplateInput.files || !projectTemplateInput.files.length) {
                if (projectTemplateError) {
                    projectTemplateError.textContent = 'Select a template file to upload.';
                    projectTemplateError.classList.remove('d-none');
                }
                return;
            }
            const file = projectTemplateInput.files[0];
            const { filename: resolvedName, derived } = resolveTemplateFilename(
                file && typeof file.name === 'string' ? file.name : '',
                activeTemplateProject,
            );
            if (!derived && (!resolvedName || !hasAllowedTemplateExtension(resolvedName))) {
                const message = 'Template must be a .docx, .docm, .dotx, .dotm, or .tex file';
                if (projectTemplateError) {
                    projectTemplateError.textContent = message;
                    projectTemplateError.classList.remove('d-none');
                }
                setProjectsStatus(message, 'danger');
                return;
            }
            const formData = new FormData();
            formData.append('template', file, resolvedName);
            if (projectTemplateSaveBtn) {
                projectTemplateSaveBtn.disabled = true;
            }
            setProjectsStatus('Uploading template...', 'info');
            try {
                const response = await fetch(`/projects/${encodeURIComponent(activeTemplateProject)}/template`, {
                    method: 'POST',
                    body: formData,
                    credentials: 'same-origin',
                });
                const payload = await response.json().catch(() => ({}));
                if (!response.ok || (payload && payload.error)) {
                    throw new Error((payload && payload.error) || `Upload failed (${response.status})`);
                }
                if (projectTemplateForm) projectTemplateForm.reset();
                if (projectTemplateSaveBtn) {
                    projectTemplateSaveBtn.disabled = true;
                }
                await loadProjectTemplateMetadata(activeTemplateProject);
                setProjectsStatus('Template updated.', 'success');
            } catch (err) {
                if (projectTemplateError) {
                    projectTemplateError.textContent = err && err.message ? err.message : 'Failed to upload template.';
                    projectTemplateError.classList.remove('d-none');
                }
                setProjectsStatus(err && err.message ? err.message : 'Failed to upload template.', 'danger');
                if (projectTemplateSaveBtn) {
                    projectTemplateSaveBtn.disabled = false;
                }
            }
        });
    }


    const cvssUtils = window.cvssUtils || {};
    const computeCvssFromVector = typeof cvssUtils.computeCvssFromVector === 'function'
        ? cvssUtils.computeCvssFromVector
        : () => ({ baseScore: null, exploitability: null, impact: null });
    const cvssSeverityFromScore = typeof cvssUtils.cvssSeverityFromScore === 'function'
        ? cvssUtils.cvssSeverityFromScore
        : () => '';
    const buildCvssVectorFromMetrics = typeof cvssUtils.buildVectorFromMetrics === 'function'
        ? cvssUtils.buildVectorFromMetrics
        : null;
    const parseCvssVector = typeof cvssUtils.parseCvssVector === 'function'
        ? cvssUtils.parseCvssVector
        : () => null;
    const defaultCvssMetrics = cvssUtils && cvssUtils.DEFAULT_METRICS
        ? { ...cvssUtils.DEFAULT_METRICS }
        : { AV: 'N', AC: 'L', PR: 'N', UI: 'N', S: 'U', C: 'H', I: 'H', A: 'H' };

    const cvss4Utils = window.cvss4Utils || {};
    const computeCvss40FromVector = typeof cvss4Utils.computeBaseFromVector === 'function'
        ? cvss4Utils.computeBaseFromVector
        : () => ({ baseScore: null, severity: '', equivalentClasses: '', nomenclature: '', vector: '' });
    const buildCvss40VectorFromMetrics = typeof cvss4Utils.buildVectorFromMetrics === 'function'
        ? cvss4Utils.buildVectorFromMetrics
        : null;
    const parseCvss40Vector = typeof cvss4Utils.parseVector === 'function'
        ? cvss4Utils.parseVector
        : () => null;
    const defaultCvss40Metrics = cvss4Utils && cvss4Utils.DEFAULT_METRICS
        ? { ...cvss4Utils.DEFAULT_METRICS }
        : { AV: 'N', AC: 'L', AT: 'N', PR: 'N', UI: 'N', VC: 'N', VI: 'N', VA: 'N', SC: 'N', SI: 'N', SA: 'N' };
    const cvssSeverityClassMap = {
        Critical: 'bg-danger',
        High: 'bg-danger',
        Medium: 'bg-warning text-dark',
        Low: 'bg-success',
        None: 'bg-secondary',
    };
    // Attack tree pane controls (fit/export removed)
    function setStatusAlert(el, message, tone = 'info', options = {}) {
        const opts = options || {};
        const title = opts.title || 'Status';
        const context = opts.context || null;
        const autoHide = typeof opts.autoHide === 'boolean' ? opts.autoHide : tone === 'success';
        const propagateToGlobal = !!context && (opts.forwardGlobal || tone === 'success');
        if (el) {
            el.classList.add('alert');
            const classes = ['alert-info', 'alert-success', 'alert-warning', 'alert-danger'];
            classes.forEach(cls => el.classList.remove(cls));
            if (!message) {
                el.classList.add('d-none');
                el.textContent = '';
            } else {
                const toneClass = tone === 'success' ? 'alert-success' : tone === 'danger' ? 'alert-danger' : tone === 'warning' ? 'alert-warning' : 'alert-info';
                el.classList.remove('d-none');
                el.classList.add(toneClass);
                el.textContent = message;
            }
            if (message && !propagateToGlobal) return;
            if (!context) return;
        }
        if (typeof window === 'undefined') return;
        if (!message) {
            try {
                if (window.hideGlobalProgress) window.hideGlobalProgress(context || undefined);
            } catch (_) {}
            return;
        }
        try {
            const progressEl = document.getElementById('analysisProgress');
            const progressVisible = progressEl && !progressEl.classList.contains('d-none');
            if (tone === 'info' && progressVisible && window.updateGlobalProgress) {
                window.updateGlobalProgress({ title, message });
                return;
            }
            if (window.displayGlobalStatus) {
                window.displayGlobalStatus({ context, title, message, tone, autoHide, celebrate: tone === 'success' });
            }
        } catch (_) {}
    }

    function setAttackTreeStatus(message, tone = 'info') {
        setStatusAlert(attackTreeStatus, message, tone, { title: 'Attack Trees', context: 'attack-tree' });
    }

    function setKillChainStatus(message, tone = 'info') {
        setStatusAlert(killChainStatus, message, tone, { title: 'Cyber Kill Chain', context: 'kill-chain' });
    }

    const atkAutoLayoutBtn = document.getElementById('atkAutoLayoutBtn');
    // Theme toggle
    const exportPdfBtn = document.getElementById('exportPdfBtn');
    // LLM tabs (System Description / Codebase Analysis)
    const llmTabButtons = document.querySelectorAll('#llmPanel .nav-link');
    const llmBusyContexts = new Map();

    function refreshLlmTabDisabledState() {
        if (!llmTabButtons || !llmTabButtons.forEach) return;
        const isBusy = llmBusyContexts.size > 0;
        const allowedTargets = new Set();
        llmBusyContexts.forEach(target => {
            if (target) allowedTargets.add(target);
        });
        llmTabButtons.forEach(btn => {
            if (!btn) return;
            const target = btn.getAttribute('data-bs-target');
            const disable = isBusy && !allowedTargets.has(target);
            btn.classList.toggle('disabled', disable);
            btn.classList.toggle('opacity-50', disable);
            if (disable) {
                btn.setAttribute('aria-disabled', 'true');
                if (!btn.dataset.llmPrevTabIndex) {
                    const prev = btn.getAttribute('tabindex');
                    if (prev != null) {
                        btn.dataset.llmPrevTabIndex = prev;
                    } else {
                        btn.dataset.llmPrevTabIndex = '';
                    }
                }
                btn.setAttribute('tabindex', '-1');
                btn.style.pointerEvents = 'none';
            } else {
                const wasDisabled = btn.dataset.llmPrevTabIndex !== undefined;
                if (!isBusy || allowedTargets.has(target)) {
                    btn.removeAttribute('aria-disabled');
                    btn.style.pointerEvents = '';
                    if (btn.getAttribute('tabindex') === '-1') {
                        if (wasDisabled) {
                            const restore = btn.dataset.llmPrevTabIndex;
                            if (restore) {
                                btn.setAttribute('tabindex', restore);
                            } else {
                                btn.removeAttribute('tabindex');
                            }
                        } else {
                            btn.removeAttribute('tabindex');
                        }
                    }
                }
                if (!isBusy && wasDisabled) {
                    delete btn.dataset.llmPrevTabIndex;
                }
            }
        });
    }

    function setLlmIntegrationBusy(contextId, activeTarget = null) {
        if (!contextId) return;
        llmBusyContexts.set(contextId, activeTarget || null);
        refreshLlmTabDisabledState();
    }

    function clearLlmIntegrationBusy(contextId) {
        if (!contextId) return;
        llmBusyContexts.delete(contextId);
        refreshLlmTabDisabledState();
    }

    try {
        if (typeof window !== 'undefined') {
            window.setLlmIntegrationBusy = setLlmIntegrationBusy;
            window.clearLlmIntegrationBusy = clearLlmIntegrationBusy;
        }
    } catch (_) {}
    const exportPngBtn = document.getElementById('exportPngBtn');
    const exportDocxBtn = document.getElementById('exportDocxBtn');
    const quickSaveCurrentBtn = document.getElementById('quickSaveCurrentBtn');
    const quickSaveCurrentHeaderBtn = document.getElementById('quickSaveCurrentHeaderBtn');
    const quickSaveButtons = [quickSaveCurrentBtn, quickSaveCurrentHeaderBtn].filter(Boolean);
    const currentProjectBadges = [
        document.getElementById('currentProjectHeaderBadge'),
    ].filter(Boolean);

    function showCurrentProjectBadge(name) {
        if (!name) {
            hideCurrentProjectBadge();
            return;
        }
        currentProjectBadges.forEach(badge => {
            badge.textContent = `Project: ${name}`;
            badge.classList.remove('d-none');
        });
    }

    function hideCurrentProjectBadge() {
        currentProjectBadges.forEach(badge => badge.classList.add('d-none'));
    }

    function cloneModelForSave(model) {
        try {
            return JSON.parse(JSON.stringify(model || {}));
        } catch (_) {
            return model;
        }
    }

    const EMB3D_PRIMARY_LABEL = 'EMB3ED';

    function normalizeLabelValue(value) {
        return String(value || '').trim().toLowerCase();
    }

    function ensureEmb3dLabels(list) {
        const labels = Array.isArray(list) ? list.map(label => String(label)) : [];
        const seen = new Set();
        const result = [];

        for (const label of labels) {
            const normalized = normalizeLabelValue(label);
            if (!normalized) continue;
            if (normalized === 'emb3d' || normalized === 'emb3ed') {
                continue;
            }
            if (!seen.has(normalized)) {
                seen.add(normalized);
                result.push(label);
            }
        }

        result.unshift(EMB3D_PRIMARY_LABEL);
        return result;
    }

    function hasEmb3dLikeLabel(list) {
        return Array.isArray(list) && list.some(label => {
            const normalized = normalizeLabelValue(label);
            if (!normalized) return false;
            if (normalized === 'emb3d' || normalized === 'emb3ed') return true;
            return normalized.startsWith('emb3d:') || normalized.includes('emb3d');
        });
    }

    function migrateLegacyEmb3dThreats(model) {
        if (!model || typeof model !== 'object') return;
        const threats = Array.isArray(model.threats) ? model.threats : [];
        if (!threats.length) return;
        const usedIds = new Set();
        threats.forEach(thr => {
            if (thr && thr.id != null) {
                usedIds.add(String(thr.id));
            }
        });
        const EMB3D_REGEX = /^tid-\d{3,}$/i;
        threats.forEach(thr => {
            if (!thr || typeof thr !== 'object') return;
            const legacyIds = Array.isArray(thr.emb3dIds) ? thr.emb3dIds.map(id => String(id)) : [];
            const candidate = legacyIds.find(id => EMB3D_REGEX.test(id));
            if (candidate) {
                const labels = ensureEmb3dLabels(Array.isArray(thr.labels) ? thr.labels.map(lbl => String(lbl)) : []);
                if (labels.length) thr.labels = Array.from(new Set(labels));
                const currentId = thr.id != null ? String(thr.id) : '';
                if ((!currentId || /^threat-/i.test(currentId)) && !usedIds.has(candidate)) {
                    thr.id = candidate;
                    usedIds.add(candidate);
                }
            } else if (hasEmb3dLikeLabel(thr.labels)) {
                const labels = ensureEmb3dLabels(thr.labels);
                if (labels.length) thr.labels = Array.from(new Set(labels));
            }
            if ('emb3dIds' in thr) {
                try { delete thr.emb3dIds; } catch (_) { thr.emb3dIds = undefined; }
            }
        });
    }

    async function autoSaveModelToProject(projectName, model) {
        const target = (projectName || '').trim();
        if (!target || !model) return { ok: false };
        const payload = cloneModelForSave(model);
        try {
            const resp = await fetch('/save_project', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ project_name: target, model: payload, overwrite: true })
            });
            if (!resp.ok) {
                const text = await resp.text();
                console.error('Auto-save failed:', text);
                alert(`Automatic save to project "${target}" failed: ${resp.status} ${text}`);
                return { ok: false };
            } else {
                console.info(`Auto-saved generated threat model to project: ${target}`);
                return { ok: true, project: target };
            }
        } catch (error) {
            console.error('Auto-save error:', error);
            alert(`Automatic save to project "${target}" failed: ${(error && error.message) || error}`);
            return { ok: false };
        }
    }
    // Model comparison controls
    const compareTargetProjectSelect = document.getElementById('compareTargetProjectSelect');
    const compareTargetVersionGroup = document.getElementById('compareTargetVersionGroup');
    const compareTargetVersionSelect = document.getElementById('compareTargetVersionSelect');
    // Threats Summary filters (badge chips)
    const filterChipAtkTree = document.getElementById('filterChipAtkTree');
    const filterChipAI = document.getElementById('filterChipAI');
    const filterChipEmb3ed = document.getElementById('filterChipEmb3ed');
    const filterChipReviewed = document.getElementById('filterChipReviewed');
    const filterChipSevCritical = document.getElementById('filterChipSevCritical');
    const filterChipSevHigh = document.getElementById('filterChipSevHigh');
    const filterChipSevMedium = document.getElementById('filterChipSevMedium');
    const filterChipSevLow = document.getElementById('filterChipSevLow');
    const filterChipSevUnknown = document.getElementById('filterChipSevUnknown');
    const clearThreatFiltersBtn = document.getElementById('clearThreatFilters');
    const editExistingThreatFilters = document.getElementById('editExistingThreatFilters');
    const editFilterChipAtkTree = document.getElementById('editFilterChipAtkTree');
    const editFilterChipAI = document.getElementById('editFilterChipAI');
    const editFilterChipEmb3ed = document.getElementById('editFilterChipEmb3ed');
    const editFilterChipReviewed = document.getElementById('editFilterChipReviewed');
    const editFilterChipSevCritical = document.getElementById('editFilterChipSevCritical');
    const editFilterChipSevHigh = document.getElementById('editFilterChipSevHigh');
    const editFilterChipSevMedium = document.getElementById('editFilterChipSevMedium');
    const editFilterChipSevLow = document.getElementById('editFilterChipSevLow');
    const editFilterChipSevUnknown = document.getElementById('editFilterChipSevUnknown');
    const clearEditThreatFiltersBtn = document.getElementById('clearEditThreatFilters');
    // Chat elements
    const chatFab = document.getElementById('chatFab');
    const chatPanel = document.getElementById('chatPanel');
    const chatCloseBtn = document.getElementById('chatCloseBtn');
    const chatResizeBtn = document.getElementById('chatResizeBtn');
    const chatMessages = document.getElementById('chatMessages');
    const chatInput = document.getElementById('chatInput');
    const chatSendBtn = document.getElementById('chatSendBtn');
    const chatClearBtn = document.getElementById('chatClearBtn');
    const chatDownloadBtn = document.getElementById('chatDownloadBtn');

    const chatAvailable = !!(chatPanel && chatInput && chatSendBtn);
    if (document.body) {
        document.body.classList.toggle('has-chat', chatAvailable);
    }

    let chatExpanded = false;

    function syncChatResizeUi() {
        if (!chatPanel || !chatResizeBtn) return;
        chatPanel.classList.toggle('chat-expanded', chatExpanded);
        const title = chatExpanded ? 'Collapse chat panel' : 'Expand chat panel';
        chatResizeBtn.setAttribute('title', title);
        chatResizeBtn.setAttribute('aria-label', title);
        chatResizeBtn.setAttribute('aria-pressed', chatExpanded ? 'true' : 'false');
        const icon = chatResizeBtn.querySelector('i');
        if (icon) {
            icon.className = chatExpanded ? 'bi bi-arrows-angle-contract' : 'bi bi-arrows-angle-expand';
        }
    }

    function buildAskAiButtonMarkup(threat) {
        if (!chatAvailable || !threat || typeof threat !== 'object') return '';
        const rawId = threat.id != null ? String(threat.id) : '';
        if (!rawId.trim()) return '';
        const collapse = (value) => {
            if (value == null) return '';
            return String(value).replace(/\s+/g, ' ').trim();
        };
        const severity = collapse(resolveThreatSeverity(threat));
        const summary = collapse(resolveThreatSummary(threat)).slice(0, 600);
        const nameText = collapse(threat.name || threat.title || '');
        const labelSource = nameText || rawId;
        const accessibleLabel = labelSource
            ? `Ask AI about ${labelSource}`
            : 'Ask AI about this threat';
        return `
            <button type="button" class="btn btn-sm btn-outline-secondary ask-ai-btn"
                data-ask-ai-threat-id="${escapeHtml(rawId)}"
                data-ask-ai-threat-name="${escapeHtml(nameText)}"
                data-ask-ai-threat-severity="${escapeHtml(severity)}"
                data-ask-ai-threat-summary="${escapeHtml(summary)}"
                aria-label="${escapeHtml(accessibleLabel)}"
                title="${escapeHtml(accessibleLabel)}">
                <i class="bi bi-stars" aria-hidden="true"></i>
                <span class="ask-ai-btn-text">Ask AI</span>
            </button>
        `.trim();
    }

    const DEFAULT_CHAT_SESSION = 'default';
    let chatSessionId = DEFAULT_CHAT_SESSION;
    let chatTranscript = [];
    let chatHistoryProject = null;
    let chatHistoryLoading = false;
    let chatSelectedThreatContext = null;

    function getChatUtils() {
        if (typeof window !== 'undefined' && window.MedicalArrowChatUtils) {
            return window.MedicalArrowChatUtils;
        }
        return null;
    }

    function cloneSerializable(value) {
        try {
            return JSON.parse(JSON.stringify(value));
        } catch (_) {
            return null;
        }
    }

    function normalizeChatMitigation(entry) {
        if (!entry) return null;
        if (typeof entry === 'string') {
            const trimmed = entry.trim();
            if (!trimmed) return null;
            return { text: trimmed, id: trimmed };
        }
        if (typeof entry !== 'object') return null;
        const text = (entry.text || entry.name || entry.description || entry.id || '').toString().trim();
        if (!text) return null;
        const normalized = { text };
        if (entry.id != null && String(entry.id).trim()) {
            normalized.id = String(entry.id).trim();
        }
        if (Object.prototype.hasOwnProperty.call(entry, 'implemented')) {
            normalized.implemented = !!entry.implemented;
        }
        if (entry.level) {
            normalized.level = String(entry.level).trim();
        }
        return normalized;
    }

    function collectThreatMitigationsForChat(threat, fallbackMitigations) {
        const lists = [];
        if (threat && Array.isArray(threat.mitigationProposals) && threat.mitigationProposals.length) {
            lists.push(threat.mitigationProposals);
        } else if (threat && Array.isArray(threat.mitigations) && threat.mitigations.length) {
            lists.push(threat.mitigations);
        }
        if (Array.isArray(fallbackMitigations) && fallbackMitigations.length) {
            lists.push(fallbackMitigations);
        }
        const seen = new Set();
        const mitigations = [];
        lists.forEach(list => {
            (Array.isArray(list) ? list : []).forEach(item => {
                const normalized = normalizeChatMitigation(item);
                if (!normalized || !normalized.text) return;
                const key = normalized.id ? `${normalized.id}::${normalized.text}` : normalized.text;
                if (seen.has(key)) return;
                seen.add(key);
                mitigations.push(normalized);
            });
        });
        return mitigations;
    }

    function buildThreatChatContext(details = {}) {
        const id = details && details.id != null ? String(details.id).trim() : '';
        if (!id) return null;
        const threat = getThreatById(id);
        const context = { id };
        if (threat && threat.name) context.name = threat.name;
        if (!context.name && details && details.name) {
            context.name = String(details.name).trim();
        }
        const severity = threat ? resolveThreatSeverity(threat) : '';
        if (severity) context.severity = severity;
        else if (details && details.severity) context.severity = String(details.severity).trim();
        const category = threat && threat.category ? String(threat.category).trim() : '';
        if (category) context.category = category;
        const threatSummary = threat ? resolveThreatSummary(threat) : '';
        const providedSummary = details && details.summary ? String(details.summary).trim() : '';
        if (threatSummary) context.summary = threatSummary;
        else if (providedSummary) context.summary = providedSummary;
        const mitigations = collectThreatMitigationsForChat(threat, details && details.mitigations);
        context.mitigations = mitigations;
        if (threat && threat.cvss && typeof threat.cvss === 'object') {
            const cvss = {};
            ['severity', 'baseScore', 'vector'].forEach(key => {
                if (Object.prototype.hasOwnProperty.call(threat.cvss, key) && threat.cvss[key] != null) {
                    cvss[key] = threat.cvss[key];
                }
            });
            if (Object.keys(cvss).length) {
                context.cvss = cvss;
            }
        }
        return context;
    }

    function focusThreatInSidebar(threatId) {
        const id = threatId != null ? String(threatId).trim() : '';
        if (!id || !threatsList) return false;
        const items = Array.from(threatsList.querySelectorAll('[data-threat-id]'));
        const target = items.find(item => {
            const datasetId = item && item.dataset ? String(item.dataset.threatId || '').trim() : '';
            return datasetId === id;
        });
        if (!target) return false;
        try {
            target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } catch (_) {
            try { target.scrollIntoView(); } catch (__) { /* ignore */ }
        }
        try {
            if (typeof target.focus === 'function') {
                target.focus({ preventScroll: true });
            }
        } catch (_) { /* ignore */ }
        target.classList.add('chat-citation-active');
        window.setTimeout(() => {
            target.classList.remove('chat-citation-active');
        }, 2000);
        return true;
    }

    function resolveActiveProjectName() {
        if (typeof taskId === 'string' && taskId.startsWith('__project__:')) {
            const parts = taskId.split(':', 2);
            return parts[1] || '';
        }
        return '';
    }

    function formatTimestampLabel(value) {
        if (!value) return '';
        try {
            const parsed = new Date(value);
            if (!Number.isNaN(parsed.getTime())) {
                return parsed.toLocaleString();
            }
        } catch (_) {
            /* ignore */
        }
        return value;
    }

    function renderChatTranscript(messages) {
        if (!chatMessages) return;
        chatMessages.innerHTML = '';
        const items = Array.isArray(messages) ? messages : [];
        if (items.length === 0) {
            const empty = document.createElement('div');
            empty.className = 'text-muted small fst-italic text-center py-3';
            empty.textContent = 'No chat history yet. Ask a question to get started.';
            chatMessages.appendChild(empty);
            return;
        }
        items.forEach(entry => {
            const role = (entry && entry.role ? entry.role : '').toString().toLowerCase();
            const content = (entry && (entry.content || entry.message)) ? (entry.content || entry.message) : '';
            const metadata = (entry && entry.metadata && typeof entry.metadata === 'object') ? entry.metadata : {};
            const citations = Array.isArray(metadata.citations) ? metadata.citations.filter(Boolean) : [];
            const wrap = document.createElement('div');
            wrap.className = 'mb-2';
            if (entry && entry.pending) {
                wrap.classList.add('opacity-75');
            }
            const badge = document.createElement('span');
            const isUser = role === 'user';
            badge.className = 'badge ' + (isUser ? 'bg-info' : 'bg-secondary');
            badge.innerText = isUser ? 'You' : 'AI';
            const body = document.createElement('div');
            body.className = 'mt-1';
            if (entry && entry.error) {
                body.classList.add('text-danger');
            }
            const textBlock = document.createElement('div');
            textBlock.textContent = content;
            body.appendChild(textBlock);
            if (citations.length && !(entry && entry.pending)) {
                const citationsWrap = document.createElement('div');
                citationsWrap.className = 'mt-2 chat-citation-container d-flex flex-wrap gap-1';
                const utils = getChatUtils();
                const handleSelect = (threatId) => {
                    focusThreatInSidebar(threatId);
                };
                if (utils && typeof utils.renderCitations === 'function') {
                    const frag = utils.renderCitations(document, citations, { onSelect: handleSelect });
                    citationsWrap.appendChild(frag);
                } else {
                    citations.forEach(id => {
                        const normalized = id != null ? String(id).trim() : '';
                        if (!normalized) return;
                        const btn = document.createElement('button');
                        btn.type = 'button';
                        btn.className = 'btn btn-sm btn-outline-secondary chat-citation-badge';
                        btn.textContent = normalized;
                        btn.addEventListener('click', (event) => {
                            event.preventDefault();
                            focusThreatInSidebar(normalized);
                        });
                        citationsWrap.appendChild(btn);
                    });
                }
                if (citationsWrap.childNodes.length) {
                    body.appendChild(citationsWrap);
                }
            }
            const stampLabel = formatTimestampLabel(entry && entry.createdAt);
            if (stampLabel) {
                const stamp = document.createElement('div');
                stamp.className = 'small text-muted mt-1';
                stamp.textContent = stampLabel;
                body.appendChild(stamp);
            }
            wrap.appendChild(badge);
            wrap.appendChild(body);
            chatMessages.appendChild(wrap);
        });
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    function updateChatTranscript(messages) {
        chatTranscript = Array.isArray(messages) ? messages.slice() : [];
        renderChatTranscript(chatTranscript);
    }

    // Add Attack Tree modal elements (manual generation via Edit > Add New)
    const addAttackTreeModal = getModal('addAttackTreeModal');
    const addAtkThreatSelect = document.getElementById('addAtkThreatSelect');
    const addAttackTreeError = document.getElementById('addAttackTreeError');
    const confirmAddAttackTreeBtn = document.getElementById('confirmAddAttackTree');
    function openAddAttackTree() {
        try { if (addAttackTreeError) addAttackTreeError.classList.add('d-none'); } catch(_) {}
        try { populateAttackTreeThreatSelect(addAtkThreatSelect); } catch(_) {}
        if (addAttackTreeModal && addAttackTreeModal.show) addAttackTreeModal.show();
    }

    // Edit Attack Tree meta modal
    const editAttackTreeModal = getModal('editAttackTreeModal');
    const editAtkTitle = document.getElementById('editAtkTitle');
    const editAtkThreatSelect = document.getElementById('editAtkThreatSelect');
    const saveAttackTreeMetaBtn = document.getElementById('saveAttackTreeMetaBtn');
    const editAttackTreeMetaError = document.getElementById('editAttackTreeMetaError');

    // Edit Attack Tree node modal
    const editAttackTreeNodeModalEl = document.getElementById('editAttackTreeNodeModal');
    const editAttackTreeNodeModal = getModal('editAttackTreeNodeModal');
    const editAtkNodeId = document.getElementById('editAtkNodeId');
    const editAtkNodeLabel = document.getElementById('editAtkNodeLabel');
    const editAtkNodeType = document.getElementById('editAtkNodeType');
    const editAtkNodeCvssVector = document.getElementById('editAtkNodeCvssVector');
    const editAtkNodeCvssBase = document.getElementById('editAtkNodeCvssBase');
    const editAtkNodeCvssExploitability = document.getElementById('editAtkNodeCvssExploitability');
    const editAtkNodeCvssSeverity = document.getElementById('editAtkNodeCvssSeverity');
    const editAtkNodeNotes = document.getElementById('editAtkNodeNotes');
    const editAtkNodeRefs = document.getElementById('editAtkNodeRefs');
    const editAtkNodeMits = document.getElementById('editAtkNodeMits');
    const editAtkNodeIsThreat = document.getElementById('editAtkNodeIsThreat');
    const editAtkNodeThreatStatus = document.getElementById('editAtkNodeThreatStatus');
    const editAtkNodeChildren = document.getElementById('editAtkNodeChildren');
    const saveAttackTreeNodeBtn = document.getElementById('saveAttackTreeNodeBtn');
    const deleteAttackTreeNodeBtn = document.getElementById('deleteAttackTreeNodeBtn');
    const addChildAttackTreeNodeBtn = document.getElementById('addChildAttackTreeNodeBtn');
    const editAtkNodeNavUpBtn = document.getElementById('editAtkNodeNavUp');
    const editAtkNodeNavDownBtn = document.getElementById('editAtkNodeNavDown');
    const editAttackTreeNodeError = document.getElementById('editAttackTreeNodeError');

    let editingAttackTreeRef = null; // currently edited attack tree
    let editingAttackTreeNodeRef = null; // currently edited node
    let editingAttackTreeParentRef = null; // parent node when editing a new child
    let editingAttackTreeNodeIsNew = false;
    let attackTreeNodeModalInitialState = null;
    let attackTreeNodeModalDirty = false;
    let attackTreeNodeModalVisible = false;

    function getAttackTreeNodeFormState() {
        return {
            label: (editAtkNodeLabel && editAtkNodeLabel.value || '').trim(),
            type: (editAtkNodeType && editAtkNodeType.value || '').trim(),
            cvssVector: (editAtkNodeCvssVector && editAtkNodeCvssVector.value || '').trim(),
            notes: (editAtkNodeNotes && editAtkNodeNotes.value || '').trim(),
            refs: (editAtkNodeRefs && editAtkNodeRefs.value || '').trim(),
            mits: (editAtkNodeMits && editAtkNodeMits.value || '').trim()
        };
    }

    function updateAttackTreeNodeCvssDisplay(existingCvss = null) {
        if (!editAtkNodeCvssBase || !editAtkNodeCvssExploitability || !editAtkNodeCvssSeverity) return;
        const vector = (editAtkNodeCvssVector && editAtkNodeCvssVector.value && editAtkNodeCvssVector.value.trim()) || '';
        let baseScore = null;
        let exploitability = null;
        let severity = '';
        if (vector) {
            try {
                const computed = computeCvssFromVector(vector);
                if (computed) {
                    baseScore = computed.baseScore !== null ? computed.baseScore : null;
                    exploitability = computed.exploitability !== null ? computed.exploitability : null;
                    if (baseScore !== null) severity = cvssSeverityFromScore(baseScore);
                }
            } catch (_) {
                baseScore = null;
                exploitability = null;
            }
        }
        if (existingCvss && typeof existingCvss === 'object') {
            if (baseScore === null && typeof existingCvss.baseScore === 'number') baseScore = existingCvss.baseScore;
            if (exploitability === null && typeof existingCvss.exploitability === 'number') exploitability = existingCvss.exploitability;
            if ((!severity || severity === '\u2014') && existingCvss.severity) severity = existingCvss.severity;
        }
        editAtkNodeCvssBase.textContent = baseScore === null ? '\u2014' : baseScore.toFixed(1);
        editAtkNodeCvssExploitability.textContent = exploitability === null ? '\u2014' : exploitability.toFixed(1);
        editAtkNodeCvssSeverity.textContent = severity ? severity : '\u2014';
    }

    function resetAttackTreeNodeFormBaseline() {
        attackTreeNodeModalInitialState = getAttackTreeNodeFormState();
        attackTreeNodeModalDirty = false;
    }

    function updateAttackTreeNodeDirtyFlag() {
        if (!attackTreeNodeModalInitialState) {
            attackTreeNodeModalDirty = false;
            return;
        }
        try {
            const current = getAttackTreeNodeFormState();
            attackTreeNodeModalDirty = JSON.stringify(current) !== JSON.stringify(attackTreeNodeModalInitialState);
        } catch (_) {
            attackTreeNodeModalDirty = false;
        }
    }

    function confirmDiscardNodeEdits() {
        if (!attackTreeNodeModalVisible || !attackTreeNodeModalDirty) return true;
        const proceed = window.confirm('Discard unsaved changes to this attack tree node? Your edits will be lost.');
        if (proceed) {
            attackTreeNodeModalDirty = false;
        }
        return proceed;
    }

    function clearAttackTreeNodeModalState() {
        editingAttackTreeRef = null;
        editingAttackTreeNodeRef = null;
        editingAttackTreeParentRef = null;
        editingAttackTreeNodeIsNew = false;
        attackTreeNodeModalInitialState = null;
        attackTreeNodeModalDirty = false;
        if (addChildAttackTreeNodeBtn) addChildAttackTreeNodeBtn.disabled = false;
        if (deleteAttackTreeNodeBtn) deleteAttackTreeNodeBtn.classList.remove('d-none');
    }

    if (editAttackTreeNodeModalEl) {
        editAttackTreeNodeModalEl.addEventListener('hide.bs.modal', (event) => {
            if (!attackTreeNodeModalDirty) return;
            if (!window.confirm('Discard unsaved changes to this attack tree node? Your edits will be lost.')) {
                event.preventDefault();
                event.stopImmediatePropagation();
            } else {
                attackTreeNodeModalDirty = false;
            }
        });
        editAttackTreeNodeModalEl.addEventListener('shown.bs.modal', () => {
            attackTreeNodeModalVisible = true;
        });
        editAttackTreeNodeModalEl.addEventListener('hidden.bs.modal', () => {
            attackTreeNodeModalVisible = false;
            clearAttackTreeNodeModalState();
        });
    }

    function openEditAttackTreeMeta(tree) {
        try { if (editAttackTreeMetaError) editAttackTreeMetaError.classList.add('d-none'); } catch(_) {}
        editingAttackTreeRef = tree;
        if (editAtkTitle) editAtkTitle.value = tree.title || '';
        try { populateAttackTreeThreatSelect(editAtkThreatSelect); } catch(_) {}
        if (editAtkThreatSelect) editAtkThreatSelect.value = tree.threatId || '';
        if (editAttackTreeModal) editAttackTreeModal.show();
    }

    function refsToTextareaLines(refs) {
        const arr = Array.isArray(refs) ? refs : [];
        return arr.map(r => {
            const t = (r.type || '').toString().toUpperCase();
            const id = r.id || '';
            const title = r.title || r.name || '';
            const url = r.url || '';
            const main = `${t} ${id}${title ? `: ${title}` : ''}`;
            return url ? `${main} | ${url}` : main;
        }).join('\n');
    }
    function textareaLinesToRefs(text) {
        const out = [];
        (text || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean).forEach(line => {
            // Format: TYPE ID: Title | URL
            let [left, url] = line.split('|').map(x => x.trim());
            const m = left.match(/^(\w+)\s+([^:]+)(?::\s*(.+))?$/);
            if (!m) return;
            const type = (m[1] || '').toUpperCase();
            const id = (m[2] || '').trim();
            const title = (m[3] || '').trim();
            const r = { type, id };
            if (title) r.title = title;
            if (url) r.url = url;
            out.push(r);
        });
        return out;
    }
    function mitsToTextarea(mits) {
        const arr = Array.isArray(mits) ? mits : [];
        return arr.map(m => (m && (m.text || m.name || m.id)) || '').filter(Boolean).join('\n');
    }
    function textareaToMits(text) {
        return (text || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean).map(t => ({ text: t }));
    }

    function findNodeParent(root, target) {
        let parent = null, node = null;
        function dfs(cur, p) {
            if (!cur || node) return;
            if (cur === target) { node = cur; parent = p; return; }
            const ch = Array.isArray(cur.children) ? cur.children : [];
            for (const c of ch) dfs(c, cur);
        }
        dfs(root, null);
        return { node, parent };
    }

    function findNodeById(root, nodeId) {
        if (!root || nodeId == null) return null;
        const target = String(nodeId);
        let found = null;
        (function dfs(cur) {
            if (!cur || found) return;
            const curId = cur.id != null ? String(cur.id) : null;
            if (curId === target) { found = cur; return; }
            const ch = Array.isArray(cur.children) ? cur.children : [];
            for (const c of ch) dfs(c);
        })(root);
        return found;
    }

    function renderAttackTreeNodeChildren(tree, node) {
        if (!editAtkNodeChildren) return;
        const children = Array.isArray(node && node.children) ? node.children : [];
        if (!children.length) {
            editAtkNodeChildren.innerHTML = '<div class="text-muted fst-italic">No child nodes yet. Use "Add Child" to create the next step.</div>';
            return;
        }
        function renderList(nodes) {
            if (!Array.isArray(nodes) || !nodes.length) return '';
            return nodes.map(child => {
                if (!child) return '';
                if (!child.id) child.id = rid('n');
                const type = escapeHtml(String(child.type || 'LEAF').toUpperCase());
                const nodeId = escapeHtml(String(child.id));
                const label = escapeHtml(child.label || child.type || 'Step');
                const idBadge = nodeId ? `<span class="badge bg-light text-muted border ms-2">${nodeId}</span>` : '';
                const threatFlag = child.promotedThreatId ? '<span class="badge bg-danger ms-2">Threat</span>' : '';
                const cvss = child && child.cvss ? child.cvss : null;
                let meta = threatFlag;
                if (cvss && (cvss.baseScore != null || cvss.severity || cvss.vector)) {
                    const parts = [];
                    if (typeof cvss.baseScore === 'number' && !Number.isNaN(cvss.baseScore)) {
                        parts.push(`Score: ${escapeHtml(cvss.baseScore.toFixed(1))}`);
                    }
                    if (cvss.severity) {
                        parts.push(`Severity: ${escapeHtml(cvss.severity)}`);
                    }
                    if (!parts.length && cvss.vector) {
                        parts.push(`Vector: ${escapeHtml(cvss.vector)}`);
                    }
                    if (parts.length) {
                        meta = `<span class="text-muted small ms-2">CVSS ${parts.join(' \u00b7 ')}</span>${threatFlag}`;
                    }
                }
                const nested = (Array.isArray(child.children) && child.children.length)
                    ? `<div class="ms-4 ps-3 border-start border-2 mt-2">${renderList(child.children)}</div>`
                    : '';
                return `<div class="mb-2">
                            <div class="d-flex align-items-center gap-2">
                                <span class="badge bg-secondary">${type}</span>
                                <button type="button" class="btn btn-link btn-sm text-start flex-grow-1 px-0 text-decoration-none" data-action="edit" data-node-id="${nodeId}" title="Edit node">
                                    <span class="text-body">${label}</span>${idBadge}${meta}
                                </button>
                                <button type="button" class="btn btn-outline-success btn-sm" data-action="add-child" data-node-id="${nodeId}" title="Add child node">
                                    <i class="bi bi-plus-lg"></i>
                                </button>
                            </div>
                            ${nested}
                        </div>`;
            }).join('');
        }
        editAtkNodeChildren.innerHTML = renderList(children);
    }

    function getThreatById(id) {
        if (id == null) return null;
        const list = Array.isArray(threatModel && threatModel.threats) ? threatModel.threats : [];
        const key = String(id);
        return list.find(t => t && String(t.id) === key) || null;
    }

    function ensureAttackTreeThreatMeta(threat, tree, node) {
        if (!threat) return;
        if (!Array.isArray(threat.labels)) threat.labels = [];
        ['attacktree', 'attacktree-node'].forEach(label => {
            if (!threat.labels.includes(label)) threat.labels.push(label);
        });
        if (tree && tree.id != null && !threat.attackTreeId) threat.attackTreeId = tree.id;
        if (node && node.id != null) threat.attackTreeNodeId = node.id;
        if (!threat.name && node) threat.name = node.label || 'Attack Tree Threat';
        if (node) {
            const descFallback = node.notes || (tree && tree.title ? `Attack tree step "${node.label || 'Node'}" under "${tree.title}".` : 'Threat promoted from attack tree node.');
            if (!threat.description || !threat.description.trim()) threat.description = descFallback;
        }
    }

    function normalizeAttackTreeNodeMitigations(mitigations) {
        return (Array.isArray(mitigations) ? mitigations : [])
            .map(mit => {
                if (!mit) return null;
                if (typeof mit === 'string') {
                    const text = mit.trim();
                    return text ? { text } : null;
                }
                const text = (mit.text || mit.name || mit.description || mit.id || '').toString().trim();
                if (!text) return null;
                const normalized = { text };
                if (mit.id != null && String(mit.id).trim()) normalized.id = mit.id;
                const level = mit.level || mit.type;
                if (level) normalized.level = level;
                if (mit.description) normalized.description = mit.description;
                if (mit.aiGenerated) normalized.aiGenerated = true;
                return normalized;
            })
            .filter(Boolean);
    }

    function normalizeAttackTreeNodeReferences(references) {
        return (Array.isArray(references) ? references : [])
            .map(ref => {
                if (!ref) return null;
                if (typeof ref === 'string') {
                    const value = ref.trim();
                    return value ? { citation: value } : null;
                }
                const normalized = {};
                ['type', 'id', 'title', 'url', 'description'].forEach(key => {
                    if (ref[key] != null && String(ref[key]).trim() !== '') {
                        normalized[key] = ref[key];
                    }
                });
                return Object.keys(normalized).length ? normalized : null;
            })
            .filter(Boolean);
    }

    function mergeUniqueRecords(existing, additions, keyFn) {
        const result = [];
        const seen = new Set();
        (Array.isArray(existing) ? existing : []).forEach(item => {
            if (!item) return;
            const key = keyFn(item);
            if (key && !seen.has(key)) {
                result.push(item);
                seen.add(key);
            }
        });
        (Array.isArray(additions) ? additions : []).forEach(item => {
            if (!item) return;
            const normalized = Object.assign({}, item);
            const key = keyFn(normalized);
            if (key && !seen.has(key)) {
                result.push(normalized);
                seen.add(key);
            }
        });
        return result;
    }

    function ensurePromotedNodeThreat(tree, node, opts = {}) {
        if (!tree || !node) return null;
        if (!Array.isArray(threatModel.threats)) threatModel.threats = [];
        const byId = new Map(threatModel.threats.filter(t => t && t.id != null).map(t => [String(t.id), t]));
        let threat = null;
        if (node.promotedThreatId != null && byId.has(String(node.promotedThreatId))) {
            threat = byId.get(String(node.promotedThreatId));
        }
        if (!threat) {
            let newId = node.promotedThreatId != null ? node.promotedThreatId : rid('threat-');
            while (byId.has(String(newId))) newId = rid('threat-');
            threat = {
                id: newId,
                name: node.label || 'Attack Tree Threat',
                category: 'Uncategorized',
                description: node.notes || (tree && tree.title ? `Attack tree step "${node.label || 'Node'}" under "${tree.title}".` : 'Threat promoted from attack tree node.'),
                aiGenerated: true,
                labels: ['attacktree', 'attacktree-node'],
                attackTreeId: tree.id || null,
                attackTreeNodeId: node.id || null
            };
            threatModel.threats.push(threat);
            byId.set(String(threat.id), threat);
            ensureAttackTreeThreatMeta(threat, tree, node);
        } else {
            ensureAttackTreeThreatMeta(threat, tree, node);
        }

        const nodeMitigations = normalizeAttackTreeNodeMitigations(node.mitigations);
        if (nodeMitigations.length) {
            const existingMitigations = threat.mitigationProposals && threat.mitigationProposals.length
                ? threat.mitigationProposals
                : (Array.isArray(threat.mitigations) ? threat.mitigations : []);
            const mergedMitigations = mergeUniqueRecords(existingMitigations, nodeMitigations, (item) => {
                const id = item && item.id != null ? String(item.id).trim() : '';
                if (id) return `id:${id}`;
                const text = (item && (item.text || item.name || '')).toString().trim().toLowerCase();
                return text ? `text:${text}` : null;
            });
            if (mergedMitigations.length) {
                threat.mitigationProposals = mergedMitigations;
                threat.mitigations = mergedMitigations;
            }
        }

        const nodeReferences = normalizeAttackTreeNodeReferences(node.references);
        if (nodeReferences.length) {
            const mergedReferences = mergeUniqueRecords(threat.references, nodeReferences, (item) => {
                const parts = [];
                if (item.type) parts.push(`type:${String(item.type).toLowerCase()}`);
                if (item.id) parts.push(`id:${String(item.id).toLowerCase()}`);
                if (item.title) parts.push(`title:${String(item.title).toLowerCase()}`);
                if (item.citation) parts.push(`citation:${String(item.citation).toLowerCase()}`);
                if (!parts.length && item.url) parts.push(`url:${String(item.url).toLowerCase()}`);
                return parts.length ? parts.join('|') : (item.url ? `url:${String(item.url).toLowerCase()}` : null);
            });
            if (mergedReferences.length) {
                threat.references = mergedReferences;
            }
        }

        if (node && node.cvss && typeof node.cvss === 'object') {
            threat.cvss = Object.assign({}, node.cvss);
        }
        if (threat && 'likelihood' in threat) delete threat.likelihood;
        if (threat && 'impact' in threat) delete threat.impact;

        node.promotedThreatId = threat.id;
        if (!Array.isArray(node.associatedThreatIds)) node.associatedThreatIds = [];
        const tid = String(threat.id);
        if (!node.associatedThreatIds.includes(tid)) node.associatedThreatIds.unshift(tid);
        if (!opts.silent) {
            try { populateThreatsTable(); } catch (_) {}
            markDirty();
        }
        return threat;
    }

    function removePromotedNodeThreat(tree, node, opts = {}) {
        if (!node || node.promotedThreatId == null) return;
        const tid = String(node.promotedThreatId);
        if (Array.isArray(node.associatedThreatIds)) {
            node.associatedThreatIds = node.associatedThreatIds.filter(id => String(id) !== tid);
        }
        const list = Array.isArray(threatModel && threatModel.threats) ? threatModel.threats : [];
        const idx = list.findIndex(t => t && String(t.id) === tid);
        if (idx !== -1) {
            const threat = list[idx];
            const belongsToNode = !threat || threat.attackTreeNodeId == null || String(threat.attackTreeNodeId) === String(node.id);
            const belongsToTree = !tree || !threat || !threat.attackTreeId || String(threat.attackTreeId) === String(tree.id);
            if (belongsToNode && belongsToTree) {
                list.splice(idx, 1);
            }
        }
        node.promotedThreatId = null;
        if (!opts.silent) {
            try { populateThreatsTable(); } catch (_) {}
            markDirty();
        }
    }

    function updateEditNodeThreatStatus(node) {
        if (!editAtkNodeThreatStatus) return;
        const willBeThreat = !!(editAtkNodeIsThreat && editAtkNodeIsThreat.checked);
        const existingThreat = node && node.promotedThreatId ? getThreatById(node.promotedThreatId) : null;
        if (willBeThreat) {
            if (existingThreat) {
                const name = escapeHtml(existingThreat.name || existingThreat.id || 'Threat');
                editAtkNodeThreatStatus.innerHTML = `<span class="badge bg-danger me-2">Threat</span>Linked to <strong>${name}</strong>`;
            } else {
                editAtkNodeThreatStatus.textContent = 'A threat entry will be created when you save this node.';
            }
            editAtkNodeThreatStatus.classList.remove('text-muted');
        } else {
            editAtkNodeThreatStatus.classList.add('text-muted');
            if (existingThreat) {
                editAtkNodeThreatStatus.textContent = 'Existing threat link will be removed when you save this node.';
            } else {
                editAtkNodeThreatStatus.textContent = 'This node is not tracked as a standalone threat.';
            }
        }
    }

    function addAttackTreeChildNode(tree, parentNode) {
        if (!tree || !parentNode) return null;
        const nn = { id: rid('n'), label: 'New step', type: 'LEAF', children: [] };
        openEditAttackTreeNode(tree, nn, { parent: parentNode, isNew: true });
        return nn;
    }

    function resolveAttackTreeParent(tree, node, explicitParent) {
        if (explicitParent) return explicitParent;
        if (!tree || !tree.root || !node || tree.root === node) return null;
        const found = findNodeParent(tree.root, node);
        return (found && found.parent) || null;
    }

    function updateAttackTreeNodeNavButtons(tree, node) {
        if (editAtkNodeNavUpBtn) {
            const parent = resolveAttackTreeParent(tree, node, editingAttackTreeParentRef);
            editAtkNodeNavUpBtn.disabled = !parent;
        }
        if (editAtkNodeNavDownBtn) {
            const children = Array.isArray(node && node.children) ? node.children.filter(Boolean) : [];
            editAtkNodeNavDownBtn.disabled = children.length === 0;
        }
    }

    function openEditAttackTreeNode(tree, node, options = {}) {
        if (!tree || !node) return;
        const skipCheck = options && options.skipDirtyCheck;
        if (!skipCheck && attackTreeNodeModalVisible && attackTreeNodeModalDirty) {
            if (!confirmDiscardNodeEdits()) {
                return;
            }
        }
        editingAttackTreeRef = tree;
        editingAttackTreeNodeRef = node;
        const explicitParent = options && options.parent ? options.parent : null;
        editingAttackTreeParentRef = resolveAttackTreeParent(tree, node, explicitParent);
        editingAttackTreeNodeIsNew = options && options.isNew === true;
        if (editingAttackTreeNodeIsNew && !node.id) {
            node.id = rid('n');
        }
        if (editAtkNodeId) {
            editAtkNodeId.value = node.id != null ? String(node.id) : '';
        }
        if (editAtkNodeLabel) editAtkNodeLabel.value = node.label || '';
        if (editAtkNodeType) editAtkNodeType.value = (node.type || 'LEAF').toUpperCase();
        if (editAtkNodeCvssVector) editAtkNodeCvssVector.value = (node.cvss && node.cvss.vector) || '';
        updateAttackTreeNodeCvssDisplay(node.cvss || null);
        if (editAtkNodeNotes) editAtkNodeNotes.value = node.notes || '';
        if (editAtkNodeRefs) editAtkNodeRefs.value = refsToTextareaLines(node.references);
        if (editAtkNodeMits) editAtkNodeMits.value = mitsToTextarea(node.mitigations);
        if (editAtkNodeIsThreat) editAtkNodeIsThreat.checked = !!node.promotedThreatId;
        updateEditNodeThreatStatus(node);
        renderAttackTreeNodeChildren(tree, node);
        updateAttackTreeNodeNavButtons(tree, node);
        try { if (editAttackTreeNodeError) editAttackTreeNodeError.classList.add('d-none'); } catch(_) {}
        if (deleteAttackTreeNodeBtn) {
            if (editingAttackTreeNodeIsNew) {
                deleteAttackTreeNodeBtn.classList.add('d-none');
            } else {
                deleteAttackTreeNodeBtn.classList.remove('d-none');
                deleteAttackTreeNodeBtn.disabled = false;
            }
        }
        if (addChildAttackTreeNodeBtn) {
            addChildAttackTreeNodeBtn.disabled = !!editingAttackTreeNodeIsNew;
        }
        resetAttackTreeNodeFormBaseline();
        if (editAttackTreeNodeModal) editAttackTreeNodeModal.show();
    }

    [editAtkNodeLabel, editAtkNodeType,
        editAtkNodeNotes, editAtkNodeRefs, editAtkNodeMits].forEach(el => {
        if (!el) return;
        el.addEventListener('input', updateAttackTreeNodeDirtyFlag);
        el.addEventListener('change', updateAttackTreeNodeDirtyFlag);
    });

    if (editAtkNodeCvssVector) {
        editAtkNodeCvssVector.addEventListener('input', () => {
            updateAttackTreeNodeCvssDisplay();
            updateAttackTreeNodeDirtyFlag();
        });
        editAtkNodeCvssVector.addEventListener('change', () => {
            updateAttackTreeNodeCvssDisplay();
            updateAttackTreeNodeDirtyFlag();
        });
    }

    

    function downloadDataUrl(dataUrl, filename) {
        const a = document.createElement('a');
        a.href = dataUrl;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
    }

    function getNetworkPNGDataUrl(scale=2) {
        if (!network || !network.canvas || !network.canvas.frame || !network.canvas.frame.canvas) {
            return null;
        }
        const srcCanvas = network.canvas.frame.canvas;
        const w = srcCanvas.width;
        const h = srcCanvas.height;
        const tmp = document.createElement('canvas');
        tmp.width = Math.max(1, Math.floor(w * scale));
        tmp.height = Math.max(1, Math.floor(h * scale));
        const ctx = tmp.getContext('2d');
        // Fill background according to theme (light-like -> white; dark -> dark bg)
        const bg = isLightLikeTheme() ? '#ffffff' : getComputedStyle(document.body).getPropertyValue('--dark-bg').trim() || '#0f172a';
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, tmp.width, tmp.height);
        // Draw original canvas scaled
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(srcCanvas, 0, 0, tmp.width, tmp.height);
        return tmp.toDataURL('image/png');
    }

    async function persistDiagramPNG(projectName, scale=3) {
        if (!projectName) return false;
        const dataUrl = getNetworkPNGDataUrl(scale);
        if (!dataUrl) return false;
        const resp = await fetch(`/save_diagram_png/${encodeURIComponent(projectName)}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ dataUrl })
        });
        return resp.ok;
    }

    function exportNetworkAsPNG(filenameBase) {
        const dataUrl = getNetworkPNGDataUrl(2);
        if (!dataUrl) { alert('Diagram is not initialized yet.'); return; }
        downloadDataUrl(dataUrl, (filenameBase || 'diagram') + '.png');
    }

    

    // Predeclare network state so theme init can safely reference them
    let network = null;
    let nodes = null;
    let edges = null;
    let trustBoundaries = [];
    let editMode = false;
    let selectedElement = null; // { type, originalData }
    let isDirty = false;
    let optsReady = false; // set true after options object is created
    let allowEmptySave = false;

    function setSharedNetworkVisibility(show) {
        if (!sharedNetworkWrapper) return;
        if (show) {
            sharedNetworkWrapper.classList.remove('d-none');
            try {
                if (network && typeof network.redraw === 'function') {
                    network.redraw();
                }
            } catch (_) { /* ignore */ }
        } else {
            sharedNetworkWrapper.classList.add('d-none');
        }
        refreshDiagramLayouts();
    }

    function refreshDiagramLayouts() {
        clearTimeout(refreshDiagramLayouts._pending);
        refreshDiagramLayouts._pending = setTimeout(() => {
            try {
                if (network && typeof network.redraw === 'function') {
                    network.redraw();
                }
            } catch (_) { /* ignore */ }
            try {
                if (attackTreeNetwork && typeof attackTreeNetwork.redraw === 'function') {
                    attackTreeNetwork.redraw();
                }
            } catch (_) { /* ignore */ }
        }, 80);
    }

    function setDiagramCardVisibility(cardEl, show) {
        if (!cardEl) return;
        cardEl.classList.toggle('d-none', !show);
    }

    function moveDiagramStackTo(host) {
        if (!diagramStack || !host) return;
        const isSidebar = Boolean(diagramHostKillChain && host === diagramHostKillChain);
        if (diagramHostPrimary) {
            diagramHostPrimary.classList.toggle('d-none', isSidebar);
            diagramHostPrimary.setAttribute('aria-hidden', isSidebar ? 'true' : 'false');
        }
        if (diagramHostKillChain) {
            diagramHostKillChain.classList.toggle('d-none', !isSidebar);
            diagramHostKillChain.setAttribute('aria-hidden', isSidebar ? 'false' : 'true');
        }
        if (detailsSidebarContent) {
            detailsSidebarContent.classList.toggle('d-none', isSidebar);
            detailsSidebarContent.setAttribute('aria-hidden', isSidebar ? 'true' : 'false');
        }
        diagramStack.dataset.panelLocation = isSidebar ? 'sidebar' : 'main';
        if (diagramStack.parentElement !== host) {
            host.appendChild(diagramStack);
        }
        refreshDiagramLayouts();
    }

    // Enable Bootstrap tooltips for icon-only filter buttons
    if (window.bootstrap && window.bootstrap.Tooltip) {
        const tooltipTriggerList = Array.from(document.querySelectorAll('[data-bs-toggle="tooltip"]'));
        tooltipTriggerList.forEach(el => new window.bootstrap.Tooltip(el));
    }

    // Initialize Attack Tree toggle label to match current mode
    try {
        if (attackTreeToggleViewBtn) {
            if (attackTreeViewMode === 'diagram') {
                attackTreeToggleViewBtn.innerHTML = '<i class="bi bi-diagram-3 me-1"></i>Diagram View';
            } else {
                attackTreeToggleViewBtn.innerHTML = '<i class="bi bi-list-ul me-1"></i>Text View';
            }
        }
    } catch(_) {}

    // Theme-accent helpers so JS visuals match CSS theme
    function isHexColor(value) {
        return /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test((value || '').trim());
    }
    function hexToRgb(hex) {
        if (!isHexColor(hex)) return { r: 100, g: 181, b: 246 };
        const clean = hex.replace('#', '').trim();
        const expanded = clean.length === 3 ? clean.split('').map((ch) => ch + ch).join('') : clean;
        const m = expanded.match(/.{1,2}/g);
        if (!m) return { r: 100, g: 181, b: 246 };
        return { r: parseInt(m[0], 16), g: parseInt(m[1], 16), b: parseInt(m[2], 16) };
    }
    function lighten(hex, amount = 0.18) {
        if (!isHexColor(hex)) return hex;
        const { r, g, b } = hexToRgb(hex);
        const lr = Math.round(r + (255 - r) * amount);
        const lg = Math.round(g + (255 - g) * amount);
        const lb = Math.round(b + (255 - b) * amount);
        return `#${lr.toString(16).padStart(2, '0')}${lg.toString(16).padStart(2, '0')}${lb.toString(16).padStart(2, '0')}`;
    }
    function darken(hex, amount = 0.18) {
        if (!isHexColor(hex)) return hex;
        const { r, g, b } = hexToRgb(hex);
        const dr = Math.round(r * (1 - amount));
        const dg = Math.round(g * (1 - amount));
        const db = Math.round(b * (1 - amount));
        return `#${dr.toString(16).padStart(2, '0')}${dg.toString(16).padStart(2, '0')}${db.toString(16).padStart(2, '0')}`;
    }
    function currentAccent() {
        const cs = getComputedStyle(document.body);
        let acc = (cs.getPropertyValue('--accent-color') || cs.getPropertyValue('--accent-primary') || '').trim();
        return acc || '#64B5F6';
    }
    function getTextPrimary() {
        const cs = getComputedStyle(document.body);
        const t = (cs.getPropertyValue('--text-primary') || '').trim();
        return t || '#0a2540';
    }
    function getDiagramLabelTextColor() {
        const cs = getComputedStyle(document.body);
        const t = (cs.getPropertyValue('--diagram-label-text') || '').trim();
        if (t) return t;
        return isLightLikeTheme() ? '#000000' : '#f4fbff';
    }
    function getDiagramLabelBackground() {
        const cs = getComputedStyle(document.body);
        const bg = (cs.getPropertyValue('--diagram-label-bg') || '').trim();
        if (bg) return bg;
        return isLightLikeTheme() ? '#ffffff' : 'rgba(33, 33, 33, 0.9)';
    }
    function getDiagramLabelStrokeColor() {
        const cs = getComputedStyle(document.body);
        const stroke = (cs.getPropertyValue('--diagram-label-stroke') || '').trim();
        if (stroke) return stroke;
        return isLightLikeTheme() ? 'transparent' : '#000000';
    }
    function getDiagramLabelStrokeWidth() {
        const cs = getComputedStyle(document.body);
        const raw = (cs.getPropertyValue('--diagram-label-stroke-width') || '').trim();
        if (raw) {
            const parsed = Number.parseFloat(raw);
            if (Number.isFinite(parsed)) {
                return parsed;
            }
        }
        return isLightLikeTheme() ? 0 : 2;
    }
    function readCssVariable(name, fallback = '') {
        try {
            const cs = getComputedStyle(document.body);
            const value = (cs.getPropertyValue(name) || '').trim();
            return value || fallback;
        } catch (_) {
            return fallback;
        }
    }
    function createDiagramColors() {
        const cs = getComputedStyle(document.body);
        const read = (name, fallback) => {
            const value = (cs.getPropertyValue(name) || '').trim();
            return value || fallback;
        };
        const componentBorder = read('--diagram-component-border', '#157347');
        const assetBorder = read('--diagram-asset-border', '#fb8c00');
        const threatBorder = read('--diagram-threat-border', '#d32f2f');
        const trustBorder = read('--diagram-trust-border', '#ff3b30');
        const trustFill = read('--diagram-trust-fill', 'rgba(255, 59, 48, 0.06)');
        const trustLabel = read('--diagram-trust-label', trustBorder || '#ff3b30');
        const accentBase = read('--accent-color', currentAccent());
        const dataFlowBase = read('--diagram-dataflow-color', accentBase || currentAccent());
        const dataFlowHighlightRaw = read('--diagram-dataflow-highlight', '');
        const baseColor = dataFlowBase || currentAccent();
        const isHex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(baseColor);
        const highlightColor = dataFlowHighlightRaw || (isHex ? lighten(baseColor, 0.18) : baseColor);
        const rgb = isHex ? hexToRgb(baseColor) : null;
        const shadowColor = rgb ? `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.35)` : 'rgba(0,0,0,0.35)';
        return {
            component: {
                background: read('--diagram-component-bg', '#198754'),
                border: componentBorder || '#157347',
                highlight: {
                    background: read('--diagram-component-highlight', '#429D73'),
                    border: componentBorder || '#157347',
                },
                font: { color: read('--diagram-component-font', '#ffffff') },
            },
            // DFD Element Type Colors
            externalEntity: {
                background: read('--diagram-external-entity-bg', '#6366f1'),
                border: read('--diagram-external-entity-border', '#4f46e5'),
                highlight: {
                    background: read('--diagram-external-entity-highlight', '#818cf8'),
                    border: read('--diagram-external-entity-border', '#4f46e5'),
                },
                font: { color: read('--diagram-external-entity-font', '#ffffff') },
            },
            process: {
                background: read('--diagram-process-bg', '#10b981'),
                border: read('--diagram-process-border', '#059669'),
                highlight: {
                    background: read('--diagram-process-highlight', '#34d399'),
                    border: read('--diagram-process-border', '#059669'),
                },
                font: { color: read('--diagram-process-font', '#ffffff') },
            },
            dataStore: {
                background: read('--diagram-datastore-bg', '#f59e0b'),
                border: read('--diagram-datastore-border', '#d97706'),
                highlight: {
                    background: read('--diagram-datastore-highlight', '#fbbf24'),
                    border: read('--diagram-datastore-border', '#d97706'),
                },
                font: { color: read('--diagram-datastore-font', '#ffffff') },
            },
            asset: {
                background: read('--diagram-asset-bg', '#ffb300'),
                border: assetBorder || '#fb8c00',
                highlight: {
                    background: read('--diagram-asset-highlight', '#ffc947'),
                    border: assetBorder || '#fb8c00',
                },
                font: { color: read('--diagram-asset-font', '#1f1f1f') },
            },
            threat: {
                background: read('--diagram-threat-bg', '#f44336'),
                border: threatBorder || '#d32f2f',
                highlight: {
                    background: read('--diagram-threat-highlight', '#ef5350'),
                    border: threatBorder || '#d32f2f',
                },
                font: { color: read('--diagram-threat-font', '#ffffff') },
            },
            trustBoundary: {
                background: read('--diagram-trust-bg', trustBorder || '#ff3b30'),
                border: trustBorder || '#ff3b30',
                highlight: {
                    background: read('--diagram-trust-highlight', '#ff6b61'),
                    border: trustBorder || '#ff3b30',
                },
                font: { color: read('--diagram-trust-font', '#ffffff') },
                fill: trustFill || 'rgba(255, 59, 48, 0.06)',
                label: trustLabel || trustBorder || '#ff3b30',
            },
            dataFlow: {
                base: baseColor,
                highlight: highlightColor,
                hover: highlightColor,
                shadow: shadowColor,
            },
        };
    }

    function createAttackTreeColors() {
        const andBg = readCssVariable('--attack-tree-and-bg', '#283593');
        const orBg = readCssVariable('--attack-tree-or-bg', '#1565C0');
        const leafBg = readCssVariable('--attack-tree-leaf-bg', '#0E7490');
        const baseEdge = readCssVariable('--attack-tree-edge-color', readCssVariable('--accent-color', currentAccent()));
        const baseHighlight = readCssVariable('--attack-tree-edge-highlight', '');
        const resolveHighlight = () => {
            if (baseHighlight) return baseHighlight;
            return isHexColor(baseEdge) ? lighten(baseEdge, 0.18) : baseEdge;
        };
        const edgeHighlight = resolveHighlight();
        const edgeShadow = isHexColor(baseEdge)
            ? (() => {
                const { r, g, b } = hexToRgb(baseEdge);
                return `rgba(${r}, ${g}, ${b}, 0.35)`;
            })()
            : 'rgba(0,0,0,0.35)';
        return {
            and: {
                bg: andBg,
                border: readCssVariable('--attack-tree-and-border', '#1E3A8A') || andBg,
            },
            or: {
                bg: orBg,
                border: readCssVariable('--attack-tree-or-border', '#0D47A1') || orBg,
            },
            leaf: {
                bg: leafBg,
                border: readCssVariable('--attack-tree-leaf-border', '#0B5C73') || leafBg,
            },
            root: {
                border: readCssVariable('--attack-tree-root-border', '#E53935') || '#E53935',
                glow: readCssVariable('--attack-tree-root-glow', 'rgba(229, 57, 53, 0.55)') || 'rgba(229, 57, 53, 0.55)',
            },
            promoted: {
                border: readCssVariable('--attack-tree-promoted-border', '#F97316') || '#F97316',
                glow: readCssVariable('--attack-tree-promoted-glow', 'rgba(249, 115, 22, 0.4)') || 'rgba(249, 115, 22, 0.4)',
            },
            edge: {
                base: baseEdge || currentAccent(),
                highlight: edgeHighlight || baseEdge || currentAccent(),
                shadow: edgeShadow,
            },
        };
    }
    function getDataFlowColorConfig() {
        const df = COLORS && COLORS.dataFlow ? COLORS.dataFlow : null;
        const base = df && df.base ? df.base : currentAccent();
        const isHex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(base);
        const fallbackHighlight = isHex ? lighten(base, 0.18) : base;
        const highlight = df && df.highlight ? df.highlight : fallbackHighlight;
        const hover = df && df.hover ? df.hover : highlight;
        return { color: base, highlight, hover };
    }
    let COLORS = createDiagramColors();
    function isLightLikeTheme() {
        const b = document.body;
        return b.classList.contains('light-theme') || b.classList.contains('theme-light');
    }
    function updateEdgeColorsForTheme() {
        const colorConfig = getDataFlowColorConfig();
        // Update existing edges (data flows) to match accent
        if (edges && edges.forEach) {
            const updates = [];
            edges.forEach(e => {
                if (e.type === 'dataFlow') {
                    updates.push({
                        id: e.id,
                        color: { color: colorConfig.color, highlight: colorConfig.highlight, hover: colorConfig.hover },
                        originalColor: cloneColorConfig(colorConfig),
                    });
                }
            });
            if (updates.length) edges.update(updates);
        }
        if (network) {
            const df = COLORS && COLORS.dataFlow ? COLORS.dataFlow : null;
            let shadowColor = df && df.shadow ? df.shadow : null;
            if (!shadowColor) {
                if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(colorConfig.color)) {
                    const { r, g, b } = hexToRgb(colorConfig.color);
                    shadowColor = `rgba(${r}, ${g}, ${b}, 0.5)`;
                } else {
                    shadowColor = 'rgba(0, 0, 0, 0.35)';
                }
            }
            network.setOptions({
                edges: {
                    color: { color: colorConfig.color, highlight: colorConfig.highlight, hover: colorConfig.hover },
                    shadow: { enabled: true, color: shadowColor, size: 8, x: 0, y: 0 }
                }
            });
        }
    }

    function updateTextStylesForTheme() {
        const labelBg = getDiagramLabelBackground();
        const labelColor = getDiagramLabelTextColor();
        const stroke = getDiagramLabelStrokeColor();
        const strokeWidth = getDiagramLabelStrokeWidth();
        // Update defaults
        options.edges.font = Object.assign({}, options.edges.font, { background: labelBg, color: labelColor, strokeColor: stroke, strokeWidth });
        options.nodes.font = Object.assign({}, options.nodes.font, { color: labelColor });
        // Apply to network live
        if (network) {
            network.setOptions({ edges: { font: { background: labelBg, color: labelColor, strokeColor: stroke, strokeWidth } }, nodes: { font: { color: labelColor } } });
        }
    }

    // Helper function to wrap text for multiline labels
    function wrapLabel(text, maxCharsPerLine = 20) {
        if (!text || typeof text !== 'string') return text;

        const words = text.split(' ');
        const lines = [];
        let currentLine = '';

        words.forEach(word => {
            const testLine = currentLine ? `${currentLine} ${word}` : word;
            if (testLine.length <= maxCharsPerLine) {
                currentLine = testLine;
            } else {
                if (currentLine) {
                    lines.push(currentLine);
                }
                currentLine = word;
            }
        });

        if (currentLine) {
            lines.push(currentLine);
        }

        return lines.join('\n');
    }

    // Get node properties based on DFD element type
    function getNodePropertiesForDfdType(component) {
        const dfdType = component && component.dfdElementType ? component.dfdElementType : null;

        // Determine color palette and shape based on dfdElementType
        // Following DFD best practices:
        // - External Entity: Sharp cornered rectangle
        // - Process: Rounded rectangle
        // - Data Store: Cylindrical shape (database icon)
        let colorKey = 'component'; // default
        let shape = 'box';
        let shapeProperties = { borderRadius: 10 };
        let borderWidth = 2;

        if (dfdType === 'externalEntity') {
            colorKey = 'externalEntity';
            shape = 'box';
            shapeProperties = { borderRadius: 0 };  // Sharp corners for external entities
            borderWidth = 2;  // Slightly thicker for external entities (unselected)
        } else if (dfdType === 'process') {
            colorKey = 'process';
            shape = 'box';
            shapeProperties = { borderRadius: 18 };  // Rounded rectangle for processes
            borderWidth = 1;  // Thinner border for processes (unselected)
        } else if (dfdType === 'dataStore') {
            colorKey = 'dataStore';
            shape = 'database';  // Cylindrical shape for data stores
            shapeProperties = {};
            borderWidth = 1;  // Thinner border for data stores (unselected)
        }

        const palette = COLORS[colorKey] || COLORS.component;

        return {
            shape,
            shapeProperties,
            borderWidth,
            color: cloneColorConfig(palette),
            originalColor: cloneColorConfig(palette),
            font: getNodeFontOptions(colorKey),
            dfdElementType: dfdType
        };
    }

    function updateNodeColorsForTheme() {
        if (!nodes || typeof nodes.forEach !== 'function') return;
        const updates = [];
        nodes.forEach((node) => {
            if (!node || !node.type) return;
            if (node.type === 'component') {
                // For components, use DFD element type if available
                const props = getNodePropertiesForDfdType(node.originalData);
                updates.push({
                    id: node.id,
                    color: props.color,
                    originalColor: props.originalColor,
                    font: props.font,
                    shape: props.shape,
                    shapeProperties: props.shapeProperties,
                    borderWidth: props.borderWidth
                });
            } else if (node.type === 'asset' || node.type === 'threat') {
                const palette = COLORS[node.type];
                if (!palette) return;
                const base = cloneColorConfig(palette);
                updates.push({
                    id: node.id,
                    color: base,
                    originalColor: cloneColorConfig(palette),
                    font: getNodeFontOptions(node.type),
                });
            }
        });
        if (updates.length) {
            nodes.update(updates);
        }
    }
    function syncThemeDependentVisuals() {
        disableRiskOverlay({ skipRedraw: true });
        COLORS = createDiagramColors();
        if (optsReady) {
            updateEdgeColorsForTheme();
            updateTextStylesForTheme();
            updateNodeColorsForTheme();
        }
        try {
            const sel = attackTreeSelect && attackTreeSelect.value;
            const tree = getSelectedTreeById(sel);
            if (tree) renderAttackTreeInTab(tree);
        } catch (_) {}
        updateLlmTabStyles();
    }

    document.addEventListener('theme:change', syncThemeDependentVisuals);

    // Adjust LLM tab text color to match theme on active tab
    function updateLlmTabStyles() {
        if (!llmTabButtons || !llmTabButtons.forEach) return;
        llmTabButtons.forEach(btn => {
            const isActive = btn.classList.contains('active');
            btn.classList.remove('text-light', 'text-dark', 'llm-tab-active');
            if (isActive) {
                btn.classList.add('llm-tab-active');
            }
        });
    }
    // Update when tabs change
    if (llmTabButtons && llmTabButtons.forEach) {
        llmTabButtons.forEach(btn => {
            btn.addEventListener('shown.bs.tab', () => updateLlmTabStyles());
        });
    }
    // Initial sync
    updateLlmTabStyles();

    async function loadChatHistory(force = false) {
        if (!chatMessages) return;
        const projectName = resolveActiveProjectName();
        if (!projectName || !projectName.trim()) {
            chatHistoryProject = '';
            updateChatTranscript([]);
            return;
        }
        if (chatHistoryLoading) return;
        if (!force && chatHistoryProject === projectName && chatTranscript.length) {
            return;
        }
        chatHistoryLoading = true;
        try {
            const params = new URLSearchParams({ project: projectName, session: chatSessionId });
            const res = await fetch(`/chat?${params.toString()}`);
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error((data && data.error) ? data.error : `Failed to load history (${res.status})`);
            }
            chatSessionId = (data && data.session) ? data.session : chatSessionId;
            chatHistoryProject = projectName;
            updateChatTranscript(data && Array.isArray(data.messages) ? data.messages : []);
        } catch (err) {
            console.warn('[LLM] Failed to load chat history', err);
            if (!chatTranscript.length) {
                const fallback = [{ role: 'assistant', content: String(err), error: true, createdAt: new Date().toISOString() }];
                updateChatTranscript(fallback);
            }
        } finally {
            chatHistoryLoading = false;
        }
    }

    function toggleChat(show) {
        if (!chatPanel) return;
        if (show === undefined) {
            chatPanel.classList.toggle('d-none');
        } else {
            chatPanel.classList.toggle('d-none', !show);
        }
        const isOpen = !chatPanel.classList.contains('d-none');
        if (isOpen) {
            loadChatHistory();
            if (chatInput) {
                setTimeout(() => chatInput.focus(), 50);
            }
        }
    }

    function formatThreatAiPrompt(details = {}) {
        const lines = ['Please help analyze the following threat from the model:'];
        const name = (details.name || '').toString().trim();
        const id = (details.id || '').toString().trim();
        const severity = (details.severity || '').toString().trim();
        const summary = (details.summary || '').toString().trim();
        if (name) {
            lines.push(`Name: ${name}`);
        }
        if (id) {
            lines.push(`Identifier: ${id}`);
        }
        if (severity) {
            lines.push(`Severity: ${severity}`);
        }
        lines.push(`Summary: ${summary || 'Not provided.'}`);
        lines.push(
            '',
            'Recommend mitigations, validation steps, and questions to ask stakeholders. '
            + 'Reference relevant standards if helpful.'
        );
        return lines.join('\n');
    }

    function prefillChatPromptFromThreat(details, options = {}) {
        if (!chatAvailable || !chatInput) return;
        chatSelectedThreatContext = buildThreatChatContext(details || {}) || null;
        const prompt = formatThreatAiPrompt(details || {});
        chatInput.value = prompt;
        try {
            chatInput.dispatchEvent(new Event('input', { bubbles: true }));
        } catch (_) {
            /* ignore */
        }
        toggleChat(true);
        if (options.focus !== false && chatInput) {
            setTimeout(() => chatInput.focus(), 50);
        }
    }
    if (chatFab) chatFab.addEventListener('click', () => toggleChat());
    if (chatCloseBtn) chatCloseBtn.addEventListener('click', () => toggleChat(false));
    if (chatResizeBtn) {
        chatResizeBtn.addEventListener('click', () => {
            chatExpanded = !chatExpanded;
            syncChatResizeUi();
        });
        syncChatResizeUi();
    }

    async function clearChatHistory() {
        const projectName = resolveActiveProjectName();
        if (!projectName) {
            updateChatTranscript([]);
            return;
        }
        const ok = window.confirm('Clear stored chat history for this project?');
        if (!ok) return;
        try {
            const res = await fetch('/chat', {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ project: projectName, session: chatSessionId })
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error((data && data.error) ? data.error : `Failed (${res.status})`);
            }
            chatSessionId = (data && data.session) ? data.session : chatSessionId;
            updateChatTranscript(data && Array.isArray(data.messages) ? data.messages : []);
        } catch (err) {
            alert('Failed to clear chat history: ' + (err && err.message ? err.message : String(err)));
        }
    }

    function downloadChatHistory() {
        if (!chatTranscript || chatTranscript.length === 0) {
            alert('No chat history to download yet.');
            return;
        }
        const projectName = resolveActiveProjectName() || 'session';
        const lines = chatTranscript.map(entry => {
            const role = (entry.role || '').toUpperCase();
            const stamp = entry.createdAt ? ` [${formatTimestampLabel(entry.createdAt)}]` : '';
            const content = entry.content || entry.message || '';
            return `[${role}]${stamp}\n${content}`;
        });
        const blob = new Blob([lines.join('\n\n')], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${projectName}-${chatSessionId || DEFAULT_CHAT_SESSION}-chat.txt`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    let llmSettingsPromise = null;
    let llmSettingsMeta = null;

    async function loadLlmSettings() {
        if (!llmSettingsPromise) {
            llmSettingsPromise = (async () => {
                try {
                    const res = await fetch('/settings');
                    let data = null;
                    try {
                        data = await res.json();
                    } catch (_) {
                        data = null;
                    }
                    if (!res.ok) {
                        const message = (data && data.error) ? data.error : 'Failed to load settings';
                        throw new Error(message);
                    }
                    llmSettingsMeta = (data && typeof data === 'object') ? data : null;
                    return (llmSettingsMeta && llmSettingsMeta.llm) ? llmSettingsMeta.llm : null;
                } catch (err) {
                    console.warn('[LLM] Failed to load settings for chat', err);
                    llmSettingsMeta = null;
                    return null;
                }
            })();
        }
        return llmSettingsPromise;
    }

    function resetLlmSettingsCache() {
        llmSettingsPromise = null;
        llmSettingsMeta = null;
    }

    async function ensureComplianceLlmReady() {
        try {
            const llm = await loadLlmSettings();
            if (!llm) {
                return {
                    ok: false,
                    message: 'LLM settings are unavailable. Configure an LLM provider in Settings before running the compliance expert.',
                    tone: 'warning',
                };
            }
            const baseCfg = (llm.default && typeof llm.default === 'object') ? llm.default : {};
            const contexts = (llm.contexts && typeof llm.contexts === 'object') ? llm.contexts : {};
            const override = (contexts.compliance && typeof contexts.compliance === 'object') ? contexts.compliance : null;
            const effectiveCfg = override ? Object.assign({}, baseCfg, override) : baseCfg;
            const provider = (effectiveCfg.provider || llm.provider || '').toString().trim().toLowerCase();
            if (!provider) {
                return {
                    ok: false,
                    message: 'Select an LLM provider for the compliance expert in LLM Settings.',
                    tone: 'warning',
                };
            }
            let hasApiKey = typeof (override && override.hasApiKey) === 'boolean'
                ? !!override.hasApiKey
                : typeof llm.hasApiKey === 'boolean'
                    ? !!llm.hasApiKey
                    : false;
            if (!hasApiKey && provider && llm.storedApiKeys && Object.prototype.hasOwnProperty.call(llm.storedApiKeys, provider)) {
                hasApiKey = !!llm.storedApiKeys[provider];
            }
            let requiresApiKey = false;
            if (llmSettingsMeta && Array.isArray(llmSettingsMeta.availableProviders)) {
                const providerMeta = llmSettingsMeta.availableProviders.find(meta => meta && meta.id === provider);
                if (providerMeta && typeof providerMeta.requiresApiKey === 'boolean') {
                    requiresApiKey = !!providerMeta.requiresApiKey;
                }
            }
            if (requiresApiKey && !hasApiKey) {
                return {
                    ok: false,
                    message: 'Add an API key for the configured LLM provider in LLM Settings before running the compliance expert.',
                    tone: 'warning',
                };
            }
            return { ok: true };
        } catch (err) {
            console.warn('[Compliance] Unable to validate LLM settings', err);
            return {
                ok: false,
                message: 'Unable to validate LLM settings. Refresh the page and try again.',
                tone: 'danger',
            };
        }
    }

    document.addEventListener('llm-settings-updated', () => {
        resetLlmSettingsCache();
    });

    async function resolveConfiguredModel(contextId) {
        try {
            const llm = await loadLlmSettings();
            if (!llm) return null;
            const baseCfg = (llm.default && typeof llm.default === 'object') ? llm.default : {};
            let cfg = baseCfg;
            if (contextId && contextId !== 'default' && llm.contexts && typeof llm.contexts === 'object') {
                const override = llm.contexts[contextId];
                if (override && typeof override === 'object') {
                    cfg = Object.assign({}, baseCfg, override);
                }
            }
            const provider = (cfg.provider || llm.provider || '').toString().trim().toLowerCase();
            const model = (cfg.model || llm.model || '').toString().trim();
            if (model && provider) {
                return `${provider}::${model}`;
            }
            if (model) {
                return model;
            }
        } catch (err) {
            console.warn('[LLM] Failed to resolve model from settings', err);
        }
        return null;
    }

    async function sendChat() {
        const text = (chatInput && chatInput.value.trim()) || '';
        if (!text) return;
        const projectName = resolveActiveProjectName();
        const nowIso = new Date().toISOString();
        const selectedThreatForMessage = chatSelectedThreatContext
            ? (cloneSerializable(chatSelectedThreatContext) || { ...chatSelectedThreatContext })
            : null;
        const userMessage = {
            project: projectName || null,
            session: chatSessionId,
            role: 'user',
            content: text,
            createdAt: nowIso,
            metadata: selectedThreatForMessage ? { selectedThreat: selectedThreatForMessage } : {}
        };
        const pendingResponse = {
            project: projectName || null,
            session: chatSessionId,
            role: 'assistant',
            content: '...',
            createdAt: nowIso,
            pending: true,
            metadata: {}
        };
        chatTranscript.push(userMessage, pendingResponse);
        renderChatTranscript(chatTranscript);
        if (chatInput) chatInput.value = '';
        if (chatSendBtn) chatSendBtn.disabled = true;
        try {
            const model = await resolveConfiguredModel('default');
            const payload = { message: text, session: chatSessionId };
            if (model) {
                payload.model = model;
            }
            if (projectName) {
                payload.project = projectName;
            }
            if (selectedThreatForMessage) {
                payload.selectedThreat = selectedThreatForMessage;
            }
            const res = await fetch('/analysis/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error((data && data.error) ? data.error : `Request failed (${res.status})`);
            }
            chatSessionId = (data && data.session) ? data.session : chatSessionId;
            updateChatTranscript(data && Array.isArray(data.messages) ? data.messages : []);
        } catch (err) {
            pendingResponse.content = err && err.message ? err.message : String(err);
            pendingResponse.error = true;
            renderChatTranscript(chatTranscript);
        } finally {
            chatSelectedThreatContext = null;
            if (chatSendBtn) chatSendBtn.disabled = false;
        }
    }
    if (chatSendBtn) chatSendBtn.addEventListener('click', sendChat);
    if (chatInput) chatInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') sendChat(); });
    if (chatClearBtn) chatClearBtn.addEventListener('click', clearChatHistory);
    if (chatDownloadBtn) chatDownloadBtn.addEventListener('click', downloadChatHistory);

    // Export handlers: PDF (project only), PNG diagram (always)
    const archExportPngBtn = document.getElementById('archExportPngBtn');
    if (archExportPngBtn) {
        archExportPngBtn.addEventListener('click', () => {
            const tid = (typeof taskId !== 'undefined') ? taskId : '';
            const projectName = tid && tid.startsWith('__project__:') ? tid.substring('__project__:'.length) : 'diagram';
            exportNetworkAsPNG(projectName || 'diagram');
        });
    }
    // Export current Attack Tree as PNG (saved to project and downloaded)
    (function setupExportAtkPng(){
        const buttons = ['attackTreeExportBtn', 'attackTreeExportPngSideBtn']
            .map(id => document.getElementById(id))
            .filter(Boolean);
        if (!buttons.length) return;
        const tid = (typeof taskId !== 'undefined') ? taskId : '';
        const isProject = tid && tid.startsWith('__project__:');
        if (!isProject) {
            buttons.forEach(button => {
                button.addEventListener('click', () => alert('Open a saved project to export the current attack tree.'));
            });
            return;
        }
        const projectName = tid.substring('__project__:'.length);
        const handleExport = async () => {
            try {
                const atSel = document.getElementById('attackTreeSelect');
                const treeId = atSel && atSel.value ? atSel.value : '';
                if (!treeId) { alert('No attack tree selected.'); return; }
                if (!(attackTreeNetwork && attackTreeNetwork.canvas && attackTreeNetwork.canvas.frame && attackTreeNetwork.canvas.frame.canvas)) {
                    alert('Attack tree diagram not available.');
                    return;
                }
                // Capture hi-res PNG
                const srcCanvas = attackTreeNetwork.canvas.frame.canvas;
                const scale = 3;
                const tmp = document.createElement('canvas');
                tmp.width = Math.max(1, Math.floor(srcCanvas.width * scale));
                tmp.height = Math.max(1, Math.floor(srcCanvas.height * scale));
                const ctx = tmp.getContext('2d');
                const bg = isLightLikeTheme() ? '#ffffff' : getComputedStyle(document.body).getPropertyValue('--dark-bg').trim() || '#0f172a';
                ctx.fillStyle = bg;
                ctx.fillRect(0, 0, tmp.width, tmp.height);
                ctx.imageSmoothingEnabled = true;
                ctx.imageSmoothingQuality = 'high';
                ctx.drawImage(srcCanvas, 0, 0, tmp.width, tmp.height);
                const atDataUrl = tmp.toDataURL('image/png');
                // Save to project on server
                const resp = await fetch(`/save_attack_tree_png/${encodeURIComponent(projectName)}/${encodeURIComponent(treeId)}`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ dataUrl: atDataUrl })
                });
                const data = await resp.json().catch(() => ({}));
                if (!resp.ok || !data || !data.ok || !data.path) {
                    throw new Error((data && data.error) || 'Failed to save attack tree image');
                }
                // Trigger download via project asset endpoint
                const assetUrl = `/project_asset/${encodeURIComponent(projectName)}/${encodeURIComponent(data.path)}`;
                window.open(assetUrl, '_blank');
            } catch (e) {
                alert('Export failed: ' + (e && e.message ? e.message : String(e)));
            }
        };
        buttons.forEach(button => button.addEventListener('click', handleExport));
    })();

    // Export current Attack Tree as text (Markdown-like outline)
    (function setupExportAtkText(){
        const btn = document.getElementById('attackTreeExportTextBtn');
        if (!btn) return;
        const tid = (typeof taskId !== 'undefined') ? taskId : '';
        const isProject = tid && tid.startsWith('__project__:');
        const projectName = isProject ? tid.substring('__project__:'.length) : '';
        btn.addEventListener('click', () => {
            try {
                const atSel = document.getElementById('attackTreeSelect');
                const treeId = atSel && atSel.value ? atSel.value : '';
                if (!treeId) { alert('No attack tree selected.'); return; }
                const tree = getSelectedTreeById(treeId);
                if (!tree || !tree.root) { alert('Selected attack tree is empty.'); return; }
                function renderText(n, depth=0){
                    if (!n || typeof n !== 'object') return '';
                    const lines = [];
                    const indent = '  '.repeat(depth);
                    const type = (n.type || 'LEAF');
                    const label = (n.label || '');
                    lines.push(`${indent}- [${type}] ${label}`);
                    if (n.notes) lines.push(`${indent}  Notes: ${n.notes}`);
                    const mits = Array.isArray(n.mitigations) ? n.mitigations : [];
                    mits.forEach(m => {
                        const t = (m && (m.name || m.text || m.id)) || '';
                        if (t) lines.push(`${indent}  Mitigation: ${t}`);
                    });
                    const ch = Array.isArray(n.children) ? n.children : [];
                    ch.forEach(c => { lines.push(renderText(c, depth+1)); });
                    return lines.join('\n');
                }
                const title = (tree.title || tree.id || 'Attack Tree');
                const header = `# ${title}`;
                const text = [header, '', renderText(tree.root, 0)].join('\n');
                const blob = new Blob([text], { type: 'text/markdown;charset=utf-8' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                const base = projectName ? `${projectName}_` : '';
                a.download = `${base}attack_tree_${(tree.id || 'tree')}.md`;
                a.href = url;
                document.body.appendChild(a);
                a.click();
                a.remove();
                setTimeout(() => URL.revokeObjectURL(url), 1000);
            } catch (e) {
                alert('Export failed: ' + (e && e.message ? e.message : String(e)));
            }
        });
    })();
    
    if (exportPdfBtn) {
        const tid = (typeof taskId !== 'undefined') ? taskId : '';
        const isProject = tid && tid.startsWith('__project__:');
        if (!isProject) {
            // Disable and show hint if not a project view
            exportPdfBtn.addEventListener('click', () => alert('Please save as a project first (Save), then export.'));
        } else {
            const projectName = tid.startsWith('__project__:') ? tid.substring('__project__:'.length) : '';
            exportPdfBtn.addEventListener('click', async () => {
                if (!projectName) return alert('Project name not detected.');
                // Save current diagram PNG to project, then open PDF view
                try {
                    await persistDiagramPNG(projectName, 3);
                } catch (e) { console.warn('Failed to save diagram PNG:', e); }
                const url = `/export_project_pdf/${encodeURIComponent(projectName)}`;
                window.open(url, '_blank');
            });
        }
    }

    // DOCX export (project only)
    if (exportDocxBtn) {
        const tid = (typeof taskId !== 'undefined') ? taskId : '';
        const isProject = tid && tid.startsWith('__project__:');
        if (!isProject) {
            exportDocxBtn.addEventListener('click', () => alert('Please save as a project first (Save), then export.'));
        } else {
            const projectName = tid.startsWith('__project__:') ? tid.substring('__project__:'.length) : '';
            exportDocxBtn.addEventListener('click', async () => {
                if (!projectName) return alert('Project name not detected.');
                try {
                    await persistDiagramPNG(projectName, 3);
                } catch (e) { console.warn('Failed to save diagram PNG:', e); }
                // Save the currently displayed attack tree diagram (if any)
                try {
                    const atSel = document.getElementById('attackTreeSelect');
                    const treeId = atSel && atSel.value ? atSel.value : '';
                    if (treeId && attackTreeNetwork && attackTreeNetwork.canvas && attackTreeNetwork.canvas.frame && attackTreeNetwork.canvas.frame.canvas) {
                        const srcCanvas = attackTreeNetwork.canvas.frame.canvas;
                        const scale = 3;
                        const tmp = document.createElement('canvas');
                        tmp.width = Math.max(1, Math.floor(srcCanvas.width * scale));
                        tmp.height = Math.max(1, Math.floor(srcCanvas.height * scale));
                        const ctx = tmp.getContext('2d');
                        const bg = isLightLikeTheme() ? '#ffffff' : getComputedStyle(document.body).getPropertyValue('--dark-bg').trim() || '#0f172a';
                        ctx.fillStyle = bg;
                        ctx.fillRect(0, 0, tmp.width, tmp.height);
                        ctx.imageSmoothingEnabled = true;
                        ctx.imageSmoothingQuality = 'high';
                        ctx.drawImage(srcCanvas, 0, 0, tmp.width, tmp.height);
                        const atDataUrl = tmp.toDataURL('image/png');
                        await fetch(`/save_attack_tree_png/${encodeURIComponent(projectName)}/${encodeURIComponent(treeId)}`, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ dataUrl: atDataUrl })
                        });
                    }
                } catch (e) { console.warn('Failed to save attack tree PNG:', e); }
                const url = `/export_project_docx/${encodeURIComponent(projectName)}`;
                window.open(url, '_blank');
            });
        }
    }
    
    // Filter buttons
    const showAllBtn = document.getElementById('showAllBtn');
    const showComponentsBtn = document.getElementById('showComponentsBtn');
    const showDataFlowsBtn = document.getElementById('showDataFlowsBtn');
    const showAssetsBtn = document.getElementById('showAssetsBtn');
    const showTrustBoundariesBtn = document.getElementById('showTrustBoundariesBtn');
    
    // Network visualization variables
    nodes = new vis.DataSet();
    edges = new vis.DataSet();

    function markDirty() { isDirty = true; }

    // Threat model data
    let threatModel = null;
    let riskOverlayActive = false;

    // Node and edge maps for quick reference
    let nodeMap = new Map();
    let edgeMap = new Map();
    
    // Display modes and current filters
    const DISPLAY_MODES = {
        ALL: 'all',
        COMPONENTS: 'components',
        DATA_FLOWS: 'dataFlows',
        ASSETS: 'assets',
        TRUST_BOUNDARIES: 'trustBoundaries'
    };
    
    let currentDisplayMode = DISPLAY_MODES.ALL;
    
    // Colors for different node types (darker theme)
    function cloneColorConfig(config) {
        if (!config || typeof config !== 'object') {
            return config || null;
        }
        try {
            return JSON.parse(JSON.stringify(config));
        } catch (_) {
            const clone = Array.isArray(config) ? [] : {};
            Object.keys(config).forEach(key => {
                clone[key] = cloneColorConfig(config[key]);
            });
            return clone;
        }
    }

    function getNodeFontOptions(type) {
        const config = COLORS[type];
        if (config && config.font) {
            return { ...config.font };
        }
        return { color: getDiagramLabelTextColor() };
    }

    const RISK_SEVERITY_ORDER = ['critical', 'high', 'medium', 'low', 'informational', 'none', 'unknown'];
    const RISK_SEVERITY_LABELS = {
        informational: 'Informational',
        none: 'None',
        unknown: 'Unknown',
    };
    const RISK_SEVERITY_WEIGHTS = {
        critical: 6,
        high: 5,
        medium: 4,
        low: 3,
        informational: 2,
        none: 1,
        unknown: 0,
    };
    const RISK_SEVERITY_ALIAS_MAP = {
        'very high': 'high',
        'very-high': 'high',
        vh: 'high',
        med: 'medium',
        moderate: 'medium',
        'very low': 'low',
        'very-low': 'low',
        negligible: 'low',
        minor: 'low',
        info: 'informational',
        informational: 'informational',
        'n/a': 'none',
        na: 'none',
    };
    const RISK_SEVERITY_DOWNGRADE_MAP = {
        critical: 'high',
        high: 'medium',
        medium: 'low',
        low: 'informational',
        informational: 'none',
        none: 'none',
        unknown: 'unknown',
    };
    const RISK_OVERLAY_BASE_COLORS = {
        critical: '#dc3545',
        high: '#fd7e14',
        medium: '#ffc107',
        low: '#198754',
        informational: '#0dcaf0',
        none: '#6c757d',
        unknown: '#adb5bd',
    };

    function normalizeSeverity(value) {
        if (value == null) return '';
        const normalized = String(value).trim().toLowerCase();
        if (!normalized) return '';
        if (Object.prototype.hasOwnProperty.call(RISK_SEVERITY_WEIGHTS, normalized)) {
            return normalized;
        }
        if (Object.prototype.hasOwnProperty.call(RISK_SEVERITY_ALIAS_MAP, normalized)) {
            return RISK_SEVERITY_ALIAS_MAP[normalized];
        }
        if (normalized.includes('critical')) return 'critical';
        if (normalized.includes('high')) return 'high';
        if (normalized.includes('medium') || normalized.includes('moderate')) return 'medium';
        if (normalized.includes('low') || normalized.includes('minor')) return 'low';
        if (normalized.includes('info')) return 'informational';
        if (normalized.includes('none') || normalized.includes('no risk')) return 'none';
        if (normalized.includes('unknown') || normalized.includes('tbd') || normalized.includes('undetermined')) return 'unknown';
        return '';
    }

    function normalizeBoolean(value) {
        if (typeof value === 'boolean') return value;
        if (typeof value === 'number') return value !== 0;
        if (typeof value === 'string') {
            const lowered = value.trim().toLowerCase();
            if (!lowered) return false;
            return ['1', 'true', 'yes', 'implemented', 'complete', 'completed', 'done', 'finished'].includes(lowered);
        }
        if (value == null) return false;
        return Boolean(value);
    }

    function getSeverityWeight(key) {
        if (!key) return -1;
        return Object.prototype.hasOwnProperty.call(RISK_SEVERITY_WEIGHTS, key)
            ? RISK_SEVERITY_WEIGHTS[key]
            : -1;
    }

    function getRiskOverlayBaseColor(severityKey) {
        return RISK_OVERLAY_BASE_COLORS[severityKey] || RISK_OVERLAY_BASE_COLORS.unknown;
    }

    function buildRiskColorConfig(baseColor) {
        const highlightBg = lighten(baseColor, 0.12);
        const border = darken(baseColor, 0.2);
        return {
            background: baseColor,
            border,
            highlight: {
                background: highlightBg,
                border,
            },
            hover: {
                background: highlightBg,
                border,
            },
        };
    }

    function getRiskLegendTextColor(baseColor) {
        try {
            const { r, g, b } = hexToRgb(baseColor);
            const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
            return luminance > 0.65 ? '#212529' : '#ffffff';
        } catch (_) {
            return '#212529';
        }
    }

    function formatSeverityLabel(key) {
        if (!key) return '';
        if (Object.prototype.hasOwnProperty.call(RISK_SEVERITY_LABELS, key)) {
            return RISK_SEVERITY_LABELS[key];
        }
        return key.charAt(0).toUpperCase() + key.slice(1);
    }

    function deriveThreatMitigationStatus(threat) {
        if (!threat || typeof threat !== 'object') {
            return {
                total: 0,
                implemented: 0,
                fullyImplemented: false,
                partiallyImplemented: false,
                hasData: false,
            };
        }

        const mitigationLists = [];
        if (Array.isArray(threat.mitigationProposals) && threat.mitigationProposals.length) {
            mitigationLists.push(threat.mitigationProposals);
        } else if (Array.isArray(threat.mitigations) && threat.mitigations.length) {
            mitigationLists.push(threat.mitigations);
        }

        let total = 0;
        let implemented = 0;

        mitigationLists.forEach(list => {
            list.forEach(item => {
                if (!item || typeof item !== 'object' || !Object.prototype.hasOwnProperty.call(item, 'implemented')) {
                    return;
                }
                total += 1;
                if (normalizeBoolean(item.implemented)) implemented += 1;
            });
        });

        const hasThreatFlag = Object.prototype.hasOwnProperty.call(threat, 'mitigationImplemented');
        const threatLevelImplemented = hasThreatFlag ? normalizeBoolean(threat.mitigationImplemented) : false;

        if (total === 0) {
            return {
                total: hasThreatFlag ? 1 : 0,
                implemented: threatLevelImplemented && hasThreatFlag ? 1 : 0,
                fullyImplemented: threatLevelImplemented,
                partiallyImplemented: false,
                hasData: hasThreatFlag,
            };
        }

        if (threatLevelImplemented && implemented < total) {
            implemented = total;
        }

        const fullyImplemented = implemented >= total;
        const partiallyImplemented = !fullyImplemented && implemented > 0;

        return {
            total,
            implemented,
            fullyImplemented,
            partiallyImplemented,
            hasData: total > 0 || hasThreatFlag,
        };
    }

    function adjustSeverityForMitigation(severityKey, mitigationStatus) {
        const status = mitigationStatus || {
            total: 0,
            implemented: 0,
            fullyImplemented: false,
            partiallyImplemented: false,
            hasData: false,
        };

        if (status.fullyImplemented) {
            return { severityKey: 'none', mitigationState: 'mitigated' };
        }

        if (status.partiallyImplemented) {
            const downgraded = RISK_SEVERITY_DOWNGRADE_MAP[severityKey] || severityKey;
            return { severityKey: downgraded, mitigationState: 'partial' };
        }

        if (status.hasData) {
            return { severityKey, mitigationState: status.implemented > 0 ? 'partial' : 'unmitigated' };
        }

        return { severityKey, mitigationState: 'unknown' };
    }

    function calculateComponentRiskLevel(component) {
        const threats = getThreatsForComponent(component && component.id);
        if (!Array.isArray(threats) || !threats.length) return null;
        let best = null;

        threats.forEach(threat => {
            if (!threat) return;
            const cvss = threat.cvss || {};
            const baseScore = (typeof cvss.baseScore === 'number' && !Number.isNaN(cvss.baseScore))
                ? cvss.baseScore
                : null;
            let severityKey = normalizeSeverity(cvss.severity || threat.riskRating || threat.severity);
            if (!severityKey && baseScore !== null && typeof cvssSeverityFromScore === 'function') {
                try { severityKey = normalizeSeverity(cvssSeverityFromScore(baseScore)); } catch (_) { severityKey = ''; }
            }
            if (!severityKey) {
                severityKey = normalizeSeverity(`${threat.riskRating || ''} ${threat.severity || ''}`);
            }
            if (!severityKey && baseScore !== null) {
                severityKey = 'unknown';
            }
            if (!severityKey) return;

            const mitigationStatus = deriveThreatMitigationStatus(threat);
            const adjusted = adjustSeverityForMitigation(severityKey, mitigationStatus);
            severityKey = adjusted.severityKey;

            const weight = getSeverityWeight(severityKey);
            if (weight < 0) return;
            const candidate = {
                severityKey,
                weight,
                score: baseScore,
                severityLabel: formatSeverityLabel(severityKey),
                mitigationState: adjusted.mitigationState,
            };

            if (!best || weight > best.weight) {
                best = candidate;
                return;
            }

            if (weight === best.weight) {
                const currentScore = candidate.score != null ? candidate.score : -1;
                const bestScore = best.score != null ? best.score : -1;
                if (currentScore > bestScore) {
                    best = candidate;
                }
            }
        });

        return best;
    }

    function restoreComponentNodeColors() {
        if (!nodes || typeof nodes.forEach !== 'function') return;
        const updates = [];
        nodes.forEach(node => {
            if (!node || node.type !== 'component') return;
            if (node.originalColor) {
                updates.push({
                    id: node.id,
                    color: cloneColorConfig(node.originalColor),
                    font: getNodeFontOptions('component'),
                });
            }
        });
        if (updates.length) {
            nodes.update(updates);
        }
    }

    function updateRiskOverlayLegend(severityCounts = new Map(), meta = {}) {
        if (!riskOverlayLegend) return;
        if (!riskOverlayActive) {
            riskOverlayLegend.innerHTML = '';
            riskOverlayLegend.classList.add('d-none');
            riskOverlayLegend.classList.add('text-muted');
            return;
        }

        const counts = severityCounts instanceof Map ? severityCounts : new Map();
        RISK_SEVERITY_ORDER.forEach(key => {
            if (!counts.has(key)) counts.set(key, 0);
        });

        const {
            hasSeverityData = false,
            totalComponents = 0,
            mitigationStateCounts = {},
            hasMitigationData = false,
        } = meta || {};
        const legendBadges = RISK_SEVERITY_ORDER.map(key => {
            const base = getRiskOverlayBaseColor(key);
            const textColor = getRiskLegendTextColor(base);
            const count = counts.get(key) || 0;
            const classes = ['badge', 'rounded-pill', 'me-1'];
            if (!count) classes.push('opacity-50');
            const label = escapeHtml(formatSeverityLabel(key));
            const countHtml = count ? `<span class="ms-1 fw-normal">(${count})</span>` : '';
            return `<span class="${classes.join(' ')}" style="background:${base};color:${textColor};">${label}${countHtml}</span>`;
        }).join('');

        let trailing = '';
        if (!totalComponents) {
            trailing = '<span class="text-muted ms-2">No components available</span>';
        } else if (!hasSeverityData) {
            trailing = '<span class="text-muted ms-2">No severity data</span>';
        }

        let mitigationSummary = '';
        if (hasMitigationData) {
            const counts = {
                mitigated: mitigationStateCounts.mitigated || 0,
                partial: mitigationStateCounts.partial || 0,
                unmitigated: mitigationStateCounts.unmitigated || 0,
                unknown: mitigationStateCounts.unknown || 0,
            };
            const segments = [];
            if (counts.unmitigated) {
                segments.push(`<span class="text-danger fw-semibold">${counts.unmitigated} unmitigated</span>`);
            }
            if (counts.partial) {
                segments.push(`<span class="text-warning fw-semibold">${counts.partial} partial</span>`);
            }
            if (counts.mitigated) {
                segments.push(`<span class="text-success fw-semibold">${counts.mitigated} mitigated</span>`);
            }
            if (!segments.length && counts.unknown) {
                segments.push(`<span class="text-muted">${counts.unknown} unknown</span>`);
            } else if (segments.length && counts.unknown) {
                segments.push(`<span class="text-muted">${counts.unknown} unknown</span>`);
            }
            if (segments.length) {
                mitigationSummary = `<span class="ms-3">Mitigation: ${segments.join('<span class=\"text-muted mx-1\">\u2022</span>')}</span>`;
            }
        }

        riskOverlayLegend.innerHTML = `<span class="fw-semibold me-2">Risk overlay:</span>${legendBadges}${trailing}${mitigationSummary}`;
        riskOverlayLegend.classList.remove('d-none');
        riskOverlayLegend.classList.remove('text-muted');
    }

    function updateRiskOverlayButton() {
        if (!toggleRiskOverlayBtn) return;
        const label = riskOverlayActive ? 'Hide risk overlay' : 'Show risk overlay';
        toggleRiskOverlayBtn.classList.toggle('active', riskOverlayActive);
        toggleRiskOverlayBtn.classList.toggle('btn-primary', riskOverlayActive);
        toggleRiskOverlayBtn.classList.toggle('btn-outline-primary', !riskOverlayActive);
        toggleRiskOverlayBtn.setAttribute('aria-pressed', riskOverlayActive ? 'true' : 'false');
        toggleRiskOverlayBtn.setAttribute('aria-label', label);
        toggleRiskOverlayBtn.setAttribute('title', label);
        toggleRiskOverlayBtn.setAttribute('data-bs-original-title', label);
        if (window.bootstrap && window.bootstrap.Tooltip) {
            const tooltip = window.bootstrap.Tooltip.getInstance(toggleRiskOverlayBtn);
            if (tooltip && typeof tooltip.setContent === 'function') {
                tooltip.setContent({ '.tooltip-inner': label });
            }
        }
    }

    function disableRiskOverlay(options = {}) {
        const opts = options || {};
        const wasActive = riskOverlayActive;
        riskOverlayActive = false;
        if (wasActive && !opts.skipColorReset) {
            restoreComponentNodeColors();
        }
        if (wasActive && network && !opts.skipRedraw) {
            try { network.redraw(); } catch (_) {}
        }
        updateRiskOverlayLegend();
        updateRiskOverlayButton();
    }

    function applyRiskOverlayToNodes() {
        if (!riskOverlayActive) {
            updateRiskOverlayLegend();
            updateRiskOverlayButton();
            return;
        }
        if (!nodes || !threatModel || !Array.isArray(threatModel.components)) {
            updateRiskOverlayLegend(new Map(), { hasSeverityData: false, totalComponents: 0 });
            updateRiskOverlayButton();
            return;
        }

        const severityCounts = new Map();
        RISK_SEVERITY_ORDER.forEach(key => severityCounts.set(key, 0));
        const captureOriginal = [];
        const updates = [];
        const mitigationStateCounts = {
            mitigated: 0,
            partial: 0,
            unmitigated: 0,
            unknown: 0,
        };

        threatModel.components.forEach(component => {
            if (!component || component.id == null) return;
            const nodeId = `component-${component.id}`;
            const node = nodes.get(nodeId);
            if (!node) return;
            if (!node.originalColor && node.color) {
                captureOriginal.push({ id: nodeId, originalColor: cloneColorConfig(node.color) });
            }
            const risk = calculateComponentRiskLevel(component);
            if (!risk || !risk.severityKey) {
                mitigationStateCounts.unknown += 1;
                return;
            }

            const baseColor = getRiskOverlayBaseColor(risk.severityKey);
            const colorConfig = buildRiskColorConfig(baseColor);
            const textColor = getRiskLegendTextColor(baseColor);
            severityCounts.set(risk.severityKey, (severityCounts.get(risk.severityKey) || 0) + 1);
            const mitigationState = risk.mitigationState || 'unknown';
            if (!Object.prototype.hasOwnProperty.call(mitigationStateCounts, mitigationState)) {
                mitigationStateCounts[mitigationState] = 0;
            }
            mitigationStateCounts[mitigationState] += 1;
            const fontConfig = node.font ? { ...node.font } : getNodeFontOptions('component');
            fontConfig.color = textColor;
            updates.push({ id: nodeId, color: colorConfig, font: fontConfig });
        });

        if (captureOriginal.length) nodes.update(captureOriginal);
        if (updates.length) nodes.update(updates);

        const totalComponents = Array.isArray(threatModel.components) ? threatModel.components.length : 0;
        const hasSeverityData = Array.from(severityCounts.values()).some(count => count > 0);
        const mitigationTotals = Object.entries(mitigationStateCounts).reduce((acc, entry) => {
            const [state, count] = entry;
            if (state === 'unknown') return acc;
            return acc + count;
        }, 0);
        updateRiskOverlayLegend(severityCounts, {
            hasSeverityData,
            totalComponents,
            mitigationStateCounts,
            hasMitigationData: mitigationTotals > 0,
        });
        updateRiskOverlayButton();
        if (network) {
            try { network.redraw(); } catch (_) {}
        }
    }

    // Enhanced network options with better spacing
    const options = {
        nodes: {
            shape: 'box',
            margin: 12,
            borderWidth: 1,  // Reduced from 2 to 1 for unselected components
            shadow: true,
            widthConstraint: {
                minimum: 120,
                maximum: 180
            },
            font: {
                size: 14,
                face: 'Roboto, Arial, sans-serif',
                color: getDiagramLabelTextColor(),
                multi: 'html',  // Enable multiline text support
                bold: {}  // Support bold text in multiline
            },
            chosen: {
                node: function(values, id, selected, hovering) {
                    // Keep the same styling when selected - prevents size changes
                    // Only change border width slightly for visual feedback
                    if (selected) {
                        values.borderWidth = values.borderWidth + 1;
                    }
                }
            }
        },
        edges: {
            arrows: {
                to: { enabled: true, scaleFactor: 1.2 }
            },
            width: 2,
            font: {
                size: 12,
                face: 'Roboto, Arial, sans-serif',
                align: 'middle',
                color: getDiagramLabelTextColor(),
                strokeWidth: getDiagramLabelStrokeWidth(),
                strokeColor: getDiagramLabelStrokeColor(),
                multi: 'html'
            },
            color: getDataFlowColorConfig(),
            // Note: edge-level hover config is not supported; control via interaction.hover
            // Better spacing for data flows with more curve
            smooth: {
                type: 'curvedCW',
                roundness: 0.3,
                forceDirection: 'none'
            },
            // Edge shadow configuration (supported as an object)
            shadow: (() => {
                const df = COLORS && COLORS.dataFlow ? COLORS.dataFlow : null;
                if (df && df.shadow) {
                    return { enabled: true, color: df.shadow, size: 8, x: 0, y: 0 };
                }
                const cfg = getDataFlowColorConfig();
                if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(cfg.color)) {
                    const { r, g, b } = hexToRgb(cfg.color);
                    return { enabled: true, color: `rgba(${r}, ${g}, ${b}, 0.35)`, size: 8, x: 0, y: 0 };
                }
                return { enabled: true, color: 'rgba(0, 0, 0, 0.35)', size: 8, x: 0, y: 0 };
            })()
        },
        physics: {
            enabled: true,
            barnesHut: {
                gravitationalConstant: -5000,
                centralGravity: 0.1,
                springLength: 200,
                springConstant: 0.05,
                damping: 0.09,
                avoidOverlap: 1
            },
            solver: 'barnesHut',
            stabilization: {
                iterations: 200,
                fit: true
            }
        },
        interaction: {
            hover: false, // Disable global hover behaviour
            tooltipDelay: 200,
            hideEdgesOnDrag: false, // Keep edges visible while panning or dragging
            navigationButtons: false,
            keyboard: true,
            zoomView: true,
            dragNodes: true // always allow dragging
        },
        layout: {
            improvedLayout: true,
            randomSeed: 42 // For more consistent layouts
        }
    };
    // Mark options ready and sync styles now that options exists
    optsReady = true;
    syncThemeDependentVisuals();
    
    // Fetch and render the threat model, unless we're in chooser mode
    if (taskId === '__choose__') {
        // Show hint and open loader
        networkContainer.innerHTML = `
            <div class="alert alert-info text-center my-5">
                <p>Select a saved model to view the system data flow.</p>
                <button class="btn btn-primary" id="openLoaderNow">Open Saved Model</button>
            </div>
        `;
        setTimeout(() => {
            const btn = document.getElementById('openLoaderNow');
            if (btn) btn.addEventListener('click', () => openLoadModal());
            openLoadModal();
        }, 50);
    } else {
        try {
            const response = await fetch(`/get_task_data/${taskId}`);
            if (!response.ok) {
                throw new Error(`Failed to fetch data: ${response.status} ${response.statusText}`);
            }
            
            threatModel = await response.json();
            migrateLegacyEmb3dThreats(threatModel);
            // Normalize attackTrees shape if needed (array preferred)
            try {
                threatModel.attackTrees = getAttackTreesArray(threatModel);
            } catch (_) {}
            // Normalize killChains shape
            try {
                if (!Array.isArray(threatModel.killChains)) threatModel.killChains = getKillChainsArray(threatModel);
            } catch (_) {}
            try { window.currentThreatModel = threatModel; } catch (_) {}
            // Ensure threats referenced by attack trees always exist in threats list
            try { ensureAttackTreeThreatsPresent(threatModel); } catch (_) {}
            try {
                console.info('[AttackTrees] Loaded model:', {
                    components: Array.isArray(threatModel.components) ? threatModel.components.length : 0,
                    threats: Array.isArray(threatModel.threats) ? threatModel.threats.length : 0,
                    trees: Array.isArray(threatModel.attackTrees) ? threatModel.attackTrees.length : 0
                });
            } catch (_) {}
            try {
                const autoSaveTarget = sessionStorage.getItem('autoSaveProjectAfterAnalysis') || '';
                if (autoSaveTarget) {
                    sessionStorage.removeItem('autoSaveProjectAfterAnalysis');
                    autoSaveModelToProject(autoSaveTarget, threatModel)
                        .then(result => {
                            if (result && result.ok && result.project) {
                                try { sessionStorage.setItem('activeProjectContext', result.project); } catch (_) {}
                                const tid = (typeof taskId !== 'undefined') ? taskId : '';
                                const isProjectView = tid && tid.startsWith('__project__:');
                                const currentName = isProjectView ? tid.split(':', 2)[1] || '' : '';
                                if (!isProjectView || currentName !== result.project) {
                                    window.location.replace(`/visualize/project/${encodeURIComponent(result.project)}`);
                                }
                            }
                        })
                        .catch(() => {});
                }
            } catch (_) {}
            // Only mark as clean if loading from a saved project, not from fresh analysis
            const isLoadingFromProject = typeof taskId === 'string' && taskId.startsWith('__project__:');
            if (isLoadingFromProject) {
                isDirty = false;
            }
            disableRiskOverlay();
            renderThreatModel();
            // Show current project name if viewing a saved project
            try {
                if (typeof taskId === 'string' && taskId.startsWith('__project__:')) {
                    const parts = taskId.split(':', 2);
                    const pname = parts.length === 2 ? parts[1] : '';
                    try { if (typeof window !== 'undefined') { window.currentProjectName = pname || ''; } } catch (_) {}
                    try { sessionStorage.setItem('activeProjectContext', pname || ''); } catch (_) {}
                    if (pname) {
                        showCurrentProjectBadge(pname);
                    }
                    quickSaveButtons.forEach(btn => btn.classList.remove('d-none'));
                } else {
                    let persistedProject = '';
                    try { persistedProject = sessionStorage.getItem('activeProjectContext') || ''; } catch (_) {}
                    if (persistedProject) {
                        try { if (typeof window !== 'undefined') { window.currentProjectName = persistedProject; } } catch (_) {}
                        showCurrentProjectBadge(persistedProject);
                    } else {
                        hideCurrentProjectBadge();
                        try { if (typeof window !== 'undefined') { window.currentProjectName = ''; } } catch (_) {}
                    }
                    quickSaveButtons.forEach(btn => btn.classList.add('d-none'));
                }
            } catch (_) {}
            // Populate selects now that model is loaded
            populateAttackTreeSelect(attackTreeSelect);
            populateKillChainSelect(killChainSelect);
            // Auto-select first tree to display if available
            if (attackTreeSelect && attackTreeSelect.options && attackTreeSelect.options.length > 0) {
                attackTreeSelect.selectedIndex = 0;
                attackTreeSelect.dispatchEvent(new Event('change'));
            }
            if (killChainSelect && killChainSelect.options && killChainSelect.options.length > 0) {
                killChainSelect.selectedIndex = 0;
                killChainSelect.dispatchEvent(new Event('change'));
            }
            populateAttackTreeThreatSelect(llmAttackTreeThreatSelect);
            populateKillChainThreatSelect(llmKillChainThreatSelect);
        } catch (error) {
            console.error('Error loading threat model:', error);
            networkContainer.innerHTML = `
                <div class="alert alert-danger text-center my-5">
                    <p>Failed to load threat model data:</p>
                    <p>${error.message}</p>
                </div>
            `;
        }
    }
    
    // Initialize the network visualization
    function initializeNetwork() {
        const data = {
            nodes: nodes,
            edges: edges
        };
        
        network = new vis.Network(networkContainer, data, options);
        
        // Network events
        network.on('click', handleNetworkClick);
        network.on('beforeDrawing', drawTrustBoundaries);
        network.on('afterDrawing', drawTrustBoundaryLabels);
        // Persist positions when dragging stops
        network.on('dragEnd', (params) => {
            if (!params || !params.nodes || params.nodes.length === 0) return;
            const moved = params.nodes;
            const posMap = network.getPositions(moved);
            moved.forEach(nodeId => {
                const p = posMap[nodeId];
                if (!p) return;
                if (nodeId.startsWith('component-')) {
                    const cid = nodeId.replace('component-', '');
                    const comp = (threatModel.components || []).find(c => String(c.id) === String(cid));
                    if (comp) {
                        comp.position = { x: p.x, y: p.y };
                        markDirty();
                    }
                } else if (nodeId.startsWith('asset-')) {
                    const aid = nodeId.replace('asset-', '');
                    const asset = (threatModel.assets || []).find(a => String(a.id) === String(aid));
                    if (asset) {
                        asset.position = { x: p.x, y: p.y };
                        markDirty();
                    }
                }
            });
        });
        network.on('stabilizationIterationsDone', () => {
            // Once the network is stable, fit it to view and disable physics
            network.fit({
                animation: {
                    duration: 1000,
                    easingFunction: 'easeInOutQuad'
                }
            });
            // Disable physics after stabilization
            network.setOptions({ physics: { enabled: false } });
            // Ensure edge colors reflect current theme once drawn
            updateEdgeColorsForTheme();
        });
    }

    // ----------------------
    // ID helpers
    // ----------------------
    function rid(prefix) {
        return prefix + Math.random().toString(36).slice(2, 6) + Date.now().toString(36).slice(-4);
    }

    // ----------------------
    // Incremental add helpers
    // ----------------------
    function addComponent(component) {
        if (!threatModel.components) threatModel.components = [];
        threatModel.components.push(component);
        const nodeId = `component-${component.id}`;
        const props = getNodePropertiesForDfdType(component);
        const node = {
            id: nodeId,
            label: wrapLabel(component.name),  // Wrap text for multiline display
            title: component.description || component.name,
            group: 'component',
            type: 'component',
            originalData: component,
            shape: props.shape,
            shapeProperties: props.shapeProperties,
            borderWidth: props.borderWidth,
            color: props.color,
            originalColor: props.originalColor,
            font: props.font
        };
        if (component.position && typeof component.position.x === 'number' && typeof component.position.y === 'number') {
            node.x = component.position.x;
            node.y = component.position.y;
            node.physics = false;
        }
        nodes.add(node);
        nodeMap.set(nodeId, node);
        refreshCounts();
        markDirty();
    }

    function addAsset(asset) {
        if (!threatModel.assets) threatModel.assets = [];
        threatModel.assets.push(asset);
        const nodeId = `asset-${asset.id}`;
        const baseColor = cloneColorConfig(COLORS.asset);
        const node = {
            id: nodeId,
            label: wrapLabel(asset.name),  // Wrap text for multiline display
            title: asset.description || asset.name,
            group: 'asset',
            type: 'asset',
            shape: 'ellipse',  // Assets are elliptical/circular
            originalData: asset,
            color: baseColor,
            originalColor: cloneColorConfig(baseColor),
            font: getNodeFontOptions('asset')
        };
        if (asset.position && typeof asset.position.x === 'number' && typeof asset.position.y === 'number') {
            node.x = asset.position.x;
            node.y = asset.position.y;
            node.physics = false;
        }
        nodes.add(node);
        nodeMap.set(nodeId, node);
        refreshCounts();
    }

    function ensureComponentHasAssetsArray(component) {
        if (!component.assets) component.assets = [];
    }

    function linkAssetToComponent(componentId, assetId) {
        const comp = (threatModel.components || []).find(c => c.id === componentId);
        if (!comp) return;
        ensureComponentHasAssetsArray(comp);
        if (!comp.assets.includes(assetId)) {
            comp.assets.push(assetId);
            const edgeId = `edge-comp-asset-${componentId}-${assetId}`;
            if (!edgeMap.has(edgeId)) {
                const edge = {
                    id: edgeId,
                    from: `component-${componentId}`,
                    to: `asset-${assetId}`,
                    arrows: { to: { enabled: false } },
                    dashes: true,
                    label: 'uses',
                    font: { align: 'middle' },
                    originalData: { type: 'component-asset' }
                };
                edges.add(edge);
                edgeMap.set(edgeId, edge);
            }
            markDirty();
        }
    }

    function unlinkAssetFromComponent(componentId, assetId) {
        const comp = (threatModel.components || []).find(c => c.id === componentId);
        if (!comp || !comp.assets) return;
        const idx = comp.assets.indexOf(assetId);
        if (idx !== -1) comp.assets.splice(idx, 1);
        const edgeId = `edge-comp-asset-${componentId}-${assetId}`;
        if (edgeMap.has(edgeId)) {
            edges.remove(edgeId);
            edgeMap.delete(edgeId);
        }
        markDirty();
    }

    function addDataFlow(flow) {
        if (!threatModel.dataFlows) threatModel.dataFlows = [];
        threatModel.dataFlows.push(flow);
        const sourceNodeId = `component-${flow.source}`;
        const destNodeId = `component-${flow.destination}`;
        if (nodeMap.has(sourceNodeId) && nodeMap.has(destNodeId)) {
            const edgeId = `flow-${flow.id}`;
            const baseColor = getDataFlowColorConfig();
            const edge = {
                id: edgeId,
                from: sourceNodeId,
                to: destNodeId,
                label: flow.description || `Flow ${flow.id}`,
                title: `Data Classification: ${flow.dataClassification || 'Unclassified'}`,
                color: cloneColorConfig(baseColor),
                originalColor: cloneColorConfig(baseColor),
                originalData: flow,
                type: 'dataFlow'
            };
            edges.add(edge);
            edgeMap.set(edgeId, edge);
        }
        markDirty();
    }

    function normalizeThreatLinkIds(ids, excludeId = null) {
        const out = new Set();
        const exclude = excludeId != null ? String(excludeId) : null;
        (ids || []).forEach(id => {
            const val = String(id == null ? '' : id).trim();
            if (!val) return;
            if (exclude && val === exclude) return;
            out.add(val);
        });
        return Array.from(out);
    }

    function syncThreatLinkReferences(threatId, linkIds = []) {
        if (!threatModel || !Array.isArray(threatModel.threats)) return;
        const targetId = String(threatId);
        const normalized = normalizeThreatLinkIds(linkIds, targetId);
        const normalizedSet = new Set(normalized);
        threatModel.threats.forEach(t => {
            if (!t || t.id == null) return;
            const tid = String(t.id);
            if (tid === targetId) {
                t.linkedThreatIds = Array.from(normalizedSet);
            } else {
                const existing = new Set(Array.isArray(t.linkedThreatIds) ? t.linkedThreatIds.map(id => String(id)) : []);
                if (normalizedSet.has(tid)) {
                    existing.add(targetId);
                } else {
                    existing.delete(targetId);
                }
                t.linkedThreatIds = Array.from(existing);
            }
        });
    }

    function addThreat(threat) {
        if (!threatModel.threats) threatModel.threats = [];
        threatModel.threats.push(threat);
        syncThreatLinkReferences(threat.id, threat.linkedThreatIds);
        refreshThreatsList();
        markDirty();
        try { window.currentThreatModel = threatModel; } catch (_) {}
    }

    function addBoundary(boundary) {
        if (!threatModel.trustBoundaries) threatModel.trustBoundaries = [];
        threatModel.trustBoundaries.push(boundary);
        trustBoundaries = threatModel.trustBoundaries.map(b => ({ ...b }));
        network.redraw();
        markDirty();
    }

    function refreshCounts() {
        const componentCountEl = document.getElementById('componentCount');
        const assetCountEl = document.getElementById('assetCount');
        if (componentCountEl) componentCountEl.textContent = threatModel.components ? threatModel.components.length : 0;
        if (assetCountEl) assetCountEl.textContent = threatModel.assets ? threatModel.assets.length : 0;
    }
    
    // Create graph nodes from components
    function createComponentNodes() {
        if (!threatModel.components) return;

        threatModel.components.forEach(component => {
            const nodeId = `component-${component.id}`;
            const props = getNodePropertiesForDfdType(component);
            const node = {
                id: nodeId,
                label: wrapLabel(component.name),  // Wrap text for multiline display
                title: component.description || component.name,
                group: 'component',
                type: 'component',
                originalData: component,
                shape: props.shape,
                shapeProperties: props.shapeProperties,
                borderWidth: props.borderWidth,
                color: props.color,
                originalColor: props.originalColor,
                font: props.font
            };
            if (component.position && typeof component.position.x === 'number' && typeof component.position.y === 'number') {
                node.x = component.position.x;
                node.y = component.position.y;
                node.physics = false; // keep position; still draggable
            }

            nodes.add(node);
            nodeMap.set(nodeId, node);
        });
    }
    
    // Create graph nodes from assets
    function createAssetNodes() {
        if (!threatModel.assets) return;
        
        threatModel.assets.forEach(asset => {
            const nodeId = `asset-${asset.id}`;
            const baseColor = cloneColorConfig(COLORS.asset);
            const node = {
                id: nodeId,
                label: wrapLabel(asset.name),  // Wrap text for multiline display
                title: asset.description || asset.name,
                group: 'asset',
                type: 'asset',
                shape: 'ellipse',  // Assets are elliptical/circular
                originalData: asset,
                color: baseColor,
                originalColor: cloneColorConfig(baseColor),
                font: getNodeFontOptions('asset')
            };
            if (asset.position && typeof asset.position.x === 'number' && typeof asset.position.y === 'number') {
                node.x = asset.position.x;
                node.y = asset.position.y;
                node.physics = false; // keep position; still draggable
            }
            
            nodes.add(node);
            nodeMap.set(nodeId, node);
            
            // Connect assets to components
            threatModel.components.forEach(component => {
                if (component.assets && component.assets.includes(asset.id)) {
                    const edgeId = `edge-comp-asset-${component.id}-${asset.id}`;
                    const edge = {
                        id: edgeId,
                        from: `component-${component.id}`,
                        to: nodeId,
                        arrows: { to: { enabled: false } },
                        dashes: true,
                        label: 'uses',
                        font: { align: 'middle' },
                        originalData: { type: 'component-asset' }
                    };
                    
                    edges.add(edge);
                    edgeMap.set(edgeId, edge);
                }
            });
        });
    }
    
    // Create graph edges from data flows
    function createDataFlowEdges() {
        if (!threatModel.dataFlows) return;
        
        threatModel.dataFlows.forEach(flow => {
            const sourceNodeId = `component-${flow.source}`;
            const destNodeId = `component-${flow.destination}`;

            if (nodeMap.has(sourceNodeId) && nodeMap.has(destNodeId)) {
                const edgeId = `flow-${flow.id}`;
                const colorConfig = getDataFlowColorConfig();
                const edge = {
                    id: edgeId,
                    from: sourceNodeId,
                    to: destNodeId,
                    label: flow.description || `Flow ${flow.id}`,
                    title: `Data Classification: ${flow.dataClassification || 'Unclassified'}`,
                    color: cloneColorConfig(colorConfig),
                    originalColor: cloneColorConfig(colorConfig),
                    originalData: flow,
                    type: 'dataFlow'
                };

                edges.add(edge);
                edgeMap.set(edgeId, edge);
            }
        });
    }
    
    // Create trust boundary definitions for overlay drawing
    function createTrustBoundaries() {
        if (!threatModel.trustBoundaries) return;
        trustBoundaries = threatModel.trustBoundaries.map(b => ({ ...b }));
    }

    function getTrustBoundaryLabelColor() {
        if (COLORS && COLORS.trustBoundary) {
            if (COLORS.trustBoundary.label) return COLORS.trustBoundary.label;
            if (COLORS.trustBoundary.border) return COLORS.trustBoundary.border;
        }
        return '#FF3B30';
    }

    // Draw trust boundaries under nodes/edges
    function drawTrustBoundaries(ctx) {
        if (!trustBoundaries || trustBoundaries.length === 0) return;
        const scale = network ? network.getScale() || 1 : 1;
        const padding = 40 / scale; // maintain ~40px visual padding
        const fillColor = COLORS && COLORS.trustBoundary && COLORS.trustBoundary.fill ? COLORS.trustBoundary.fill : 'rgba(255, 59, 48, 0.06)';
        const strokeColor = COLORS && COLORS.trustBoundary && COLORS.trustBoundary.border ? COLORS.trustBoundary.border : '#FF3B30';
        trustBoundaries.forEach(boundary => {
            const nodeIds = (boundary.components || [])
                .map(id => `component-${id}`)
                .filter(id => {
                    const n = nodes.get(id);
                    return n && !n.hidden;
                });
            if (nodeIds.length === 0) return;

            // Use union of each node's bounding box so large nodes/labels fit inside
            let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
            nodeIds.forEach(id => {
                try {
                    const bb = network.getBoundingBox(id);
                    if (!bb) return;
                    if (bb.left < minX) minX = bb.left;
                    if (bb.top < minY) minY = bb.top;
                    if (bb.right > maxX) maxX = bb.right;
                    if (bb.bottom > maxY) maxY = bb.bottom;
                } catch (_) { /* ignore */ }
            });
            if (!isFinite(minX) || !isFinite(minY) || !isFinite(maxX) || !isFinite(maxY)) return;

            minX -= padding; maxX += padding; minY -= padding; maxY += padding;

            const r = 12; // corner radius
            ctx.save();
            ctx.fillStyle = fillColor;
            ctx.strokeStyle = strokeColor;
            ctx.lineWidth = 2 / scale; // keep ~2px line visually
            ctx.beginPath();
            ctx.moveTo(minX + r, minY);
            ctx.lineTo(maxX - r, minY);
            ctx.quadraticCurveTo(maxX, minY, maxX, minY + r);
            ctx.lineTo(maxX, maxY - r);
            ctx.quadraticCurveTo(maxX, maxY, maxX - r, maxY);
            ctx.lineTo(minX + r, maxY);
            ctx.quadraticCurveTo(minX, maxY, minX, maxY - r);
            ctx.lineTo(minX, minY + r);
            ctx.quadraticCurveTo(minX, minY, minX + r, minY);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.restore();
        });
    }

    // Draw trust boundary labels over nodes/edges
    function drawTrustBoundaryLabels(ctx) {
        if (!trustBoundaries || trustBoundaries.length === 0) return;
        const scale = network ? network.getScale() || 1 : 1;
        const padding = 40 / scale;
        const labelColor = getTrustBoundaryLabelColor();
        trustBoundaries.forEach(boundary => {
            const nodeIds = (boundary.components || [])
                .map(id => `component-${id}`)
                .filter(id => {
                    const n = nodes.get(id);
                    return n && !n.hidden;
                });
            if (nodeIds.length === 0) return;

            // Anchor label at union top-left
            let minX = Infinity, minY = Infinity;
            nodeIds.forEach(id => {
                try {
                    const bb = network.getBoundingBox(id);
                    if (!bb) return;
                    if (bb.left < minX) minX = bb.left;
                    if (bb.top < minY) minY = bb.top;
                } catch (_) { /* ignore */ }
            });
            if (!isFinite(minX) || !isFinite(minY)) return;
            minX -= padding; minY -= padding;

            ctx.save();
            ctx.fillStyle = labelColor;
            const labelPx = 14;
            ctx.font = `bold ${labelPx / scale}px Inter, Arial, sans-serif`;
            ctx.textBaseline = 'top';
            ctx.fillText(boundary.name || 'Trust Boundary', minX + 10 / scale, minY + 8 / scale);
            ctx.restore();
        });
    }
    
    function chipIsActive(el) {
        return !!(el && el.getAttribute && el.getAttribute('data-active') === '1');
    }

    function getThreatFilterStateFromChips(config = {}) {
        const { atk, ai, emb3ed, reviewed, severities } = config;
        const severityChips = Array.isArray(severities) ? severities : [];
        const activeSeverities = severityChips
            .map(chip => {
                if (!chipIsActive(chip)) return null;
                const sev = (chip?.dataset?.sev || chip?.dataset?.severity || '').toString().toLowerCase();
                return sev || null;
            })
            .filter(Boolean);
        return {
            wantAtk: chipIsActive(atk),
            wantAI: chipIsActive(ai),
            wantEmb3ed: chipIsActive(emb3ed),
            wantReviewed: chipIsActive(reviewed),
            severities: new Set(activeSeverities),
        };
    }

    function threatMatchesFilters(threat, filters) {
        if (!filters) return true;
        if (filters.wantAtk) {
            const labs = Array.isArray(threat && threat.labels) ? threat.labels : [];
            if (!labs.includes('attacktree')) return false;
        }
        if (filters.wantEmb3ed) {
            if (!hasEmb3dLikeLabel(threat && threat.labels)) return false;
        }
        if (filters.wantAI && !(threat && threat.aiGenerated)) return false;
        if (filters.wantReviewed && !(threat && threat.reviewed)) return false;
        if (filters.severities && filters.severities.size > 0) {
            const severitySource = ((threat && threat.cvss && threat.cvss.severity) || threat?.severity || threat?.riskRating || '').toString().toLowerCase();
            const sevKey = severitySource || 'unknown';
            if (!filters.severities.has(sevKey)) return false;
        }
        return true;
    }

    function applyThreatFilters(threats, filters) {
        if (!Array.isArray(threats)) return [];
        return threats.filter(t => threatMatchesFilters(t, filters));
    }

    // Populate threats list in sidebar
    function populateThreatsTable() {
        if (!threatModel.threats) return;

        if (threatsList) {
            threatsList.innerHTML = '';
        }
        if (threatSummaryModalList) {
            threatSummaryModalList.innerHTML = '';
        }

        const totalThreats = Array.isArray(threatModel.threats) ? threatModel.threats.length : 0;
        if (threatCount) {
            threatCount.textContent = totalThreats;
        }
        if (threatSummaryModalCount) {
            threatSummaryModalCount.textContent = totalThreats;
        }
        
        // Update component and asset counts
        const componentCount = document.getElementById('componentCount');
        const assetCount = document.getElementById('assetCount');
        
        if (componentCount) {
            componentCount.textContent = threatModel.components ? threatModel.components.length : 0;
        }
        
        if (assetCount) {
            assetCount.textContent = threatModel.assets ? threatModel.assets.length : 0;
        }
        // Sort threats by criticality (CVSS severity/baseScore, then patientSafetyImpact)
        const sevBucket = (t) => {
            const cv = t.cvss || {};
            const sevSource = cv.severity || t.severity || t.riskRating;
            const sev = (sevSource || '').toString().toLowerCase();
            if (sev) {
                if (sev === 'critical') return 4;
                if (sev === 'high') return 3;
                if (sev === 'medium') return 2;
                if (sev === 'low') return 1;
            }
            const bs = typeof cv.baseScore === 'number' ? cv.baseScore : null;
            if (bs != null) {
                if (bs >= 9.0) return 4;
                if (bs >= 7.0) return 3;
                if (bs >= 4.0) return 2;
                if (bs > 0) return 1;
            }
            return -1; // unknown
        };
        const safetyBucket = (t) => {
            const psi = (t.patientSafetyImpact || '').toString().toLowerCase();
            if (!psi) return -1;
            if (psi === 'critical') return 4;
            if (psi === 'serious') return 3;
            if (psi === 'minor') return 2;
            if (psi === 'negligible') return 1;
            if (psi === 'none') return 0;
            return -1;
        };
        const scoreTuple = (t) => {
            const sb = sevBucket(t);
            const bs = (t.cvss && typeof t.cvss.baseScore === 'number') ? t.cvss.baseScore : -1;
            const ps = safetyBucket(t);
            // primary: CVSS bucket; tie: baseScore; fallback: patient safety bucket; then name
            return [sb, bs, ps, (t.name || '').toString().toLowerCase()];
        };
        const filtered = applyThreatFilters(threatModel.threats || [], getThreatFilterStateFromChips({
            atk: filterChipAtkTree,
            ai: filterChipAI,
            emb3ed: filterChipEmb3ed,
            reviewed: filterChipReviewed,
            severities: [
                filterChipSevCritical,
                filterChipSevHigh,
                filterChipSevMedium,
                filterChipSevLow,
                filterChipSevUnknown,
            ],
        }));

        const sortedThreats = filtered.slice().sort((a, b) => {
            const A = scoreTuple(a), B = scoreTuple(b);
            // Descending on buckets and baseScore
            if (A[0] !== B[0]) return B[0] - A[0];
            if (A[1] !== B[1]) return (B[1] - A[1]);
            if (A[2] !== B[2]) return B[2] - A[2];
            return A[3].localeCompare(B[3]);
        });

        if (threatSummaryModalCount) {
            threatSummaryModalCount.textContent = `${sortedThreats.length} / ${totalThreats}`;
        }

        if (!sortedThreats.length) {
            const emptyState = document.createElement('div');
            emptyState.className = 'p-3 text-muted small';
            emptyState.textContent = 'No threats match the current filters.';
            if (threatsList) {
                threatsList.appendChild(emptyState);
            }
            if (threatSummaryModalList) {
                const modalEmpty = emptyState.cloneNode(true);
                threatSummaryModalList.appendChild(modalEmpty);
            }
            return;
        }

        sortedThreats.forEach(threat => {
            // Build badges aligned right: AI first, then severity/impact
            const badges = [];
            const hasEmb3dLabel = hasEmb3dLikeLabel(threat && threat.labels);
            if (threat.reviewed) {
                const reviewerTitle = threat.reviewedBy ? ` title="Verified by ${escapeHtml(threat.reviewedBy)}"` : '';
                badges.push(`<span class="badge bg-primary"${reviewerTitle}><i class="bi bi-person-check me-1"></i>Reviewed</span>`);
            }
            if (threat.mitigationImplemented) {
                badges.push('<span class="badge bg-success"><i class="bi bi-check-circle me-1"></i>Mitigated</span>');
            }
            if (threat.aiGenerated) {
                badges.push('<span class="badge bg-secondary">AI</span>');
            }
            if (Array.isArray(threat.labels) && threat.labels.includes('attacktree')) {
                badges.push('<span class="badge bg-dark">AttackTree</span>');
            }
            if (hasEmb3dLabel) {
                badges.push(`<span class="badge bg-info text-dark">${escapeHtml(EMB3D_PRIMARY_LABEL)}</span>`);
            }
            if (Array.isArray(threat.linkedThreatIds) && threat.linkedThreatIds.length) {
                badges.push('<span class="badge bg-secondary"><i class="bi bi-link-45deg me-1"></i>' + threat.linkedThreatIds.length + '</span>');
            }
            const severityText = ((threat.cvss && threat.cvss.severity) || threat.severity || threat.riskRating || '').toString();
            if (severityText) {
                const sev = severityText.toLowerCase();
                let sevClass = 'bg-success';
                if (sev === 'critical' || sev === 'high') sevClass = 'bg-danger';
                else if (sev === 'medium') sevClass = 'bg-warning';
                badges.push('<span class="badge ' + sevClass + '">' + severityText + '</span>');
            } else if (threat.patientSafetyImpact) {
                badges.push('<span class="badge bg-info">' + threat.patientSafetyImpact + '</span>');
            }
            const badgeHtml = badges.length
                ? '<span class="badge-group d-inline-flex align-items-center">' + badges.join('') + '</span>'
                : '';
            const rightHtml = '<span class="d-inline-flex align-items-center gap-2">' + badgeHtml + '</span>';
            
            const threatItem = document.createElement('button');
            threatItem.className = 'list-group-item list-group-item-action d-flex justify-content-between align-items-center';
            threatItem.dataset.threatId = threat.id;
            threatItem.innerHTML = `
                <div>
                    <div class="fw-bold">${threat.name}</div>
                    <small class="text-muted">${threat.category || 'Uncategorized'}</small>
                </div>
                ${rightHtml}
            `;

            const handleThreatClick = (fromModal = false) => {
                if (editMode) {
                    selectedElement = { type: 'threat', originalData: threat };
                    updateEditButtonsState();
                    openEditThreat(threat);
                } else {
                    showThreatDetails(threat);
                    if (fromModal) {
                        if (threatSummaryModal && typeof threatSummaryModal.hide === 'function') {
                            threatSummaryModal.hide();
                        } else if (threatSummaryModalEl && window.bootstrap && typeof window.bootstrap.Modal === 'function') {
                            try {
                                const instance = window.bootstrap.Modal.getInstance
                                    ? window.bootstrap.Modal.getInstance(threatSummaryModalEl)
                                    : null;
                                if (instance && typeof instance.hide === 'function') instance.hide();
                            } catch (_) { /* ignore */ }
                        }
                    }
                }
            };

            threatsList.appendChild(threatItem);
            threatItem.addEventListener('click', () => handleThreatClick(false));

            if (threatSummaryModalList) {
                const modalItem = threatItem.cloneNode(true);
                modalItem.addEventListener('click', () => handleThreatClick(true));
                threatSummaryModalList.appendChild(modalItem);
            }

            // Attack tree actions now live in the dedicated Attack Trees tab and LLM panel
        });

        if (riskOverlayActive) {
            applyRiskOverlayToNodes();
        }
    }

    function refreshThreatsList() {
        if (threatsList) {
            threatsList.innerHTML = '';
        }
        if (threatSummaryModalList) {
            threatSummaryModalList.innerHTML = '';
        }
        const total = Array.isArray(threatModel.threats) ? threatModel.threats.length : 0;
        if (threatCount) {
            threatCount.textContent = total;
        }
        if (threatSummaryModalCount) {
            threatSummaryModalCount.textContent = total;
        }
        populateThreatsTable();
    }
    
    
    
    async function maybeEnrichThreatCWEs(threat) {
        try {
            if (!threat) return false;
            if (threat._cweEnriched) return false;
            const needs = Array.isArray(threat.cwes) && threat.cwes.some(c => !c || (!c.description && !c.title && !c.url));
            if (!needs) return false;
            const hasEmb3dLabel = hasEmb3dLikeLabel(threat && threat.labels);
            const srcId = hasEmb3dLabel && threat.id ? String(threat.id) : null;
            if (!srcId) return false;
            const resp = await fetch(`/threat_catalog/detail/${encodeURIComponent(srcId)}`);
            if (!resp.ok) return false;
            const det = await resp.json();
            const byId = new Map((det.cwes || []).map(c => [c.id, c]));
            threat.cwes = (threat.cwes || []).map(c => {
                if (!c || !c.id) return c;
                const m = byId.get(c.id) || {};
                return {
                    id: c.id,
                    title: c.title || m.title,
                    url: c.url || m.url,
                    description: c.description || m.description
                };
            });
            threat._cweEnriched = true;
            return true;
        } catch (_) {
            return false;
        }
    }

    // Show threat details in modal
async function showThreatDetails(threat) {
        // Try to enrich missing CWE info from catalog, then continue rendering
        await maybeEnrichThreatCWEs(threat);
        const hasAtkTreeLbl = Array.isArray(threat.labels) && threat.labels.includes('attacktree');
        detailsModalLabel.textContent = threat.name + (threat.aiGenerated ? '  (AI)' : '') + (hasAtkTreeLbl ? '  (AttackTree)' : '');
        
        // Format affected components
        const affectedComponents = threat.affectedComponents && threat.affectedComponents.length > 0 ?
            threat.affectedComponents.map(componentId => {
                const component = threatModel.components.find(c => c.id === componentId || c.id === componentId.replace('component-', ''));
                return component ? component.name : componentId;
            }).join(', ') : 'None';
        
        // Format affected data flows
        const affectedDataFlows = threat.affectedDataFlows && threat.affectedDataFlows.length > 0 ?
            threat.affectedDataFlows.map(flowId => {
                const flow = threatModel.dataFlows.find(f => f.id === flowId || f.id === flowId.replace('flow-', ''));
                return flow ? (flow.description || `Flow ${flow.id}`) : flowId;
            }).join(', ') : 'None';
        
        const endangeredAssets = getThreatEndangeredAssets(threat);
        const endangeredAssetsHtml = endangeredAssets.length
            ? `<ul class="list-group list-group-flush mb-3">${endangeredAssets.map(assetMeta => {
                const name = escapeHtml(assetMeta.name || assetMeta.id || 'Asset');
                const idBadge = assetMeta.id ? `<span class="badge bg-secondary ms-2">${escapeHtml(assetMeta.id)}</span>` : '';
                return `<li class="list-group-item d-flex justify-content-between align-items-center">${name}${idBadge}</li>`;
            }).join('')}</ul>`
            : '<p class="text-muted">No assets linked to this threat</p>';

        // Format mitigation proposals (fallback to legacy mitigations)
        let mpros = Array.isArray(threat.mitigationProposals) && threat.mitigationProposals.length > 0
            ? threat.mitigationProposals.slice()
            : (Array.isArray(threat.mitigations) ? threat.mitigations.slice() : []);
        if (!Array.isArray(threat.mitigationProposals) || threat.mitigationProposals !== mpros) {
            threat.mitigationProposals = mpros;
        }
        if (!Array.isArray(threat.mitigations) || threat.mitigations !== threat.mitigationProposals) {
            threat.mitigations = threat.mitigationProposals;
        }
        mpros = (threat.mitigationProposals || []).map((m, idx) => {
            if (!m) return { text: `Mitigation ${idx + 1}`, implemented: false };
            if (typeof m === 'string') {
                const trimmed = m.trim();
                return trimmed ? { id: trimmed, text: trimmed, name: trimmed, implemented: false } : { text: `Mitigation ${idx + 1}`, implemented: false };
            }
            const normalized = normalizeMitigationSelection(m, m);
            return normalized || { ...m, implemented: !!m.implemented };
        });
        threat.mitigationProposals = mpros;
        threat.mitigations = mpros;
        const totalMitigations = mpros.length;
        const implementedCount = mpros.filter(m => m && m.implemented).length;
        const allImplemented = totalMitigations ? implementedCount === totalMitigations : !!threat.mitigationImplemented;
        if (totalMitigations) {
            threat.mitigationImplemented = allImplemented;
        }
        const summaryText = totalMitigations
            ? `${implementedCount} of ${totalMitigations} mitigation${totalMitigations === 1 ? '' : 's'} implemented`
            : (allImplemented ? 'Mitigation implemented' : 'Mitigation pending');
        const detailNote = totalMitigations
            ? (implementedCount < totalMitigations ? 'Mitigation pending for some proposals' : 'Ready for evaluation')
            : (allImplemented ? 'Ready for evaluation' : 'Mitigation not yet confirmed');
        const safeThreatId = String(threat.id || 'threat').replace(/[^a-zA-Z0-9_-]/g, '');
        const mitigationCardsHtml = totalMitigations ? mpros.map((m, idx) => {
            const title = escapeHtml((m && (m.text || m.name || m.id)) || `Mitigation ${idx + 1}`);
            const desc = m && m.description ? `<p class=\"card-text text-muted mb-0\">${escapeHtml(m.description)}</p>` : '';
            const levelBadge = (m && (m.level || m.type)) ? `<span class=\"badge bg-info ms-2\">${escapeHtml(m.level || m.type)}</span>` : '';
            const aiBadge = m && m.aiGenerated ? `<span class=\"badge bg-secondary ms-2\">AI</span>` : '';
            const implemented = !!(m && m.implemented);
            const toggleId = `mitigationToggle-${safeThreatId}-${idx}`;
            return `
                <div class=\"card mb-2\" data-mitigation-index=\"${idx}\">
                    <div class=\"card-body p-3\">
                        <div class=\"d-flex align-items-start justify-content-between gap-3 flex-wrap\">
                            <div class=\"flex-grow-1\">
                                <h6 class=\"card-title mb-1 d-flex align-items-center gap-2\">${title}${levelBadge}${aiBadge}</h6>
                                ${desc}
                            </div>
                            <div class=\"form-check form-switch m-0\">
                                <input class=\"form-check-input mitigation-implemented-toggle\" type=\"checkbox\" id=\"${toggleId}\" data-mitigation-index=\"${idx}\" ${implemented ? 'checked' : ''}>
                                <label class=\"form-check-label small\" for=\"${toggleId}\">${implemented ? 'Implemented' : 'Pending'}</label>
                            </div>
                        </div>
                    </div>
                </div>`;
        }).join('') : '';
        const mitigationProposalsHtml = totalMitigations
            ? `<div class=\"small text-muted mb-2\" id=\"threatMitigationSummary\">${escapeHtml(summaryText)}</div>${mitigationCardsHtml}`
            : '<p class="text-muted">No mitigation proposals</p>';
        const allThreats = Array.isArray(threatModel && threatModel.threats) ? threatModel.threats : [];
        const linkedThreats = Array.isArray(threat.linkedThreatIds)
            ? threat.linkedThreatIds
                .map(id => allThreats.find(t => String(t.id) === String(id)))
                .filter(Boolean)
            : [];
        let linkedThreatsHtml = '';
        if (linkedThreats.length) {
            const items = linkedThreats.map(t => {
                const name = escapeHtml(t.name || t.id || 'Threat');
                const badge = t.category ? `<span class=\"badge bg-danger ms-2\">${escapeHtml(t.category)}</span>` : '';
                const idAttr = escapeHtml(String(t.id));
                return `<li class=\"list-group-item d-flex justify-content-between align-items-center\">`
                    + `<span>${name}${badge}</span>`
                    + `<button type=\"button\" class=\"btn btn-sm btn-outline-primary\" data-linked-threat-id=\"${idAttr}\">Open</button>`
                    + `</li>`;
            }).join('');
            linkedThreatsHtml = `
                <div class=\"related-threats mt-3\">
                    <h6>Linked Threats</h6>
                    <ul class=\"list-group\">
                        ${items}
                    </ul>
                </div>`;
        }

        const attackTreeLinkHtml = (() => {
            if (!threat.attackTreeId || !threat.attackTreeNodeId) return '';
            const trees = Array.isArray(threatModel && threatModel.attackTrees) ? threatModel.attackTrees : [];
            const tree = trees.find(tr => String(tr.id) === String(threat.attackTreeId));
            const title = tree ? (tree.title || tree.id) : threat.attackTreeId;
            return `
                <div class="alert alert-info d-flex justify-content-between align-items-center gap-2">
                    <div>
                        <div class="fw-semibold">Attack Tree Node</div>
                        <div class="small">${escapeHtml(title || 'Attack Tree')}</div>
                    </div>
                    <button type="button" class="btn btn-sm btn-outline-primary" id="openThreatAttackTreeBtn" data-tree-id="${escapeHtml(threat.attackTreeId)}" data-node-id="${escapeHtml(threat.attackTreeNodeId)}">
                        <i class="bi bi-diagram-3 me-1"></i>View Node
                    </button>
                </div>`;
        })();

        // CWE references (if available)
        const cwesHtml = (threat.cwes && threat.cwes.length > 0) ? `
            <h6 class="mt-3">Related CWEs</h6>
            <ul class="list-group list-group-flush mb-3">
                ${threat.cwes.map(c => `
                    <li class="list-group-item">
                        <div class="d-flex justify-content-between align-items-start">
                            <div>
                                <strong>${c.id}</strong>${c.title ? `: ${c.title}` : ''}
                                ${c.url ? ` - <a href="${c.url}" target="_blank">Link</a>` : ''}
                                ${c.description ? `<div class=\"small text-muted mt-1\">${c.description}</div>` : ''}
                            </div>
                        </div>
                    </li>
                `).join('')}
            </ul>
        ` : '';

        // Populate modal content
        const cvssRationaleText = (typeof threat.cvssRationale === 'string') ? threat.cvssRationale.trim() : '';
        let cvssInfo = '';
        if (threat.cvss || cvssRationaleText) {
            const cvssVectorText = (threat.cvss && typeof threat.cvss.vector === 'string') ? threat.cvss.vector.trim() : '';
            const baseScore = (threat.cvss && typeof threat.cvss.baseScore === 'number')
                ? threat.cvss.baseScore.toFixed(1)
                : null;
            const exploitabilityScore = (threat.cvss && typeof threat.cvss.exploitability === 'number')
                ? threat.cvss.exploitability.toFixed(1)
                : null;
            const severity = (threat.cvss && threat.cvss.severity) ? threat.cvss.severity : '';
            const severityBadgeClass = getCvssSeverityBadgeClass(severity);
            const severityBadge = severity
                ? `<span class="${severityBadgeClass}">${escapeHtml(severity)}</span>`
                : '';
            const scoreParts = [];
            if (baseScore !== null) {
                scoreParts.push(`Base Score: <strong>${baseScore}</strong>`);
            }
            if (exploitabilityScore !== null) {
                scoreParts.push(`Exploitability: <strong>${exploitabilityScore}</strong>`);
            }
            const vectorHtml = cvssVectorText
                ? `<div class="small text-muted text-break"><span class="fw-semibold">Vector:</span> ${escapeHtml(cvssVectorText)}</div>`
                : '';
            const scoresHtml = scoreParts.length
                ? `<div class="small text-muted${vectorHtml ? ' mt-2' : ''}">${scoreParts.join(' \u00b7 ')}</div>`
                : '';
            const rationaleHtml = cvssRationaleText
                ? `<div class="small text-muted${(vectorHtml || scoresHtml) ? ' mt-2' : ''}"><span class="fw-semibold">CVSS Rationale:</span> ${escapeHtml(cvssRationaleText)}</div>`
                : '';
            const cvssDetails = [vectorHtml, scoresHtml, rationaleHtml].filter(Boolean).join('')
                || '<div class="small text-muted">No CVSS details recorded yet.</div>';

            cvssInfo = `
                <div class="mt-3">
                    <div class="d-flex align-items-center gap-2 mb-2">
                        <h6 class="mb-0">CVSS Assessment</h6>
                        ${severityBadge}
                    </div>
                    <div class="surface-subtle border rounded p-3">
                        ${cvssDetails}
                    </div>
                </div>`;
        }
        const riskConsiderationsHtml = (threat.riskConsiderations && threat.riskConsiderations.trim()) ? `
            <h6 class="mt-3">Risk Considerations</h6>
            <p>${escapeHtml(threat.riskConsiderations)}</p>
        ` : '';
        const implemented = allImplemented;
        const statusBadgeClass = implemented ? 'bg-success' : 'bg-secondary';
        const statusLabel = implemented ? 'Implemented' : 'Pending';
        const toggleLabel = totalMitigations
            ? (implemented ? 'Mark All Pending' : 'Mark All Implemented')
            : (implemented ? 'Mark Pending' : 'Mark Implemented');
        const toggleClass = implemented ? 'btn-outline-warning' : 'btn-outline-success';
        const toggleDisabledAttr = totalMitigations ? '' : 'disabled';
        const implementationControls = `
            <div class="d-flex align-items-center justify-content-between surface-subtle border rounded p-3 mb-3 threat-status-card">
                <div>
                    <h6 class="mb-1">Mitigation Status</h6>
                    <span class="badge ${statusBadgeClass}" id="threatImplementationBadge">${statusLabel}</span>
                    <div class="small text-muted" id="threatImplementationStatusText">${escapeHtml(summaryText)}</div>
                    <div class="small text-muted" id="threatImplementationDetailText">${escapeHtml(detailNote)}</div>
                </div>
                <button type="button" class="btn btn-sm ${toggleClass}" id="threatImplementationToggle" ${toggleDisabledAttr}>${toggleLabel}</button>
            </div>
        `;
        const reviewed = !!threat.reviewed;
        const reviewerName = threat.reviewedBy || '';
        const reviewComment = threat.reviewComment || '';
        const reviewStatusText = reviewed ? (reviewerName ? `Reviewed by ${reviewerName}` : 'Reviewed') : 'Not reviewed yet';
        const reviewControls = `
            <div class="surface-subtle border rounded p-3 mb-3 threat-status-card">
                <div class="d-flex align-items-center justify-content-between">
                    <div>
                        <h6 class="mb-1">Review Status</h6>
                        <div class="small text-muted" id="threatReviewStatusText">${escapeHtml(reviewStatusText)}</div>
                    </div>
                    <div class="form-check form-switch m-0">
                        <input class="form-check-input" type="checkbox" role="switch" id="threatReviewToggle" ${reviewed ? 'checked' : ''}>
                        <label class="form-check-label" for="threatReviewToggle">Reviewed</label>
                    </div>
                </div>
                <div class="mt-3 ${reviewed ? '' : 'd-none'}" id="threatReviewMeta">
                    <label class="form-label small mb-1" for="threatReviewByInput">Verified By</label>
                    <input type="text" class="form-control form-control-sm" id="threatReviewByInput" placeholder="Your name" value="${escapeHtml(reviewerName)}">
                    <label class="form-label small mb-1 mt-3" for="threatReviewCommentInput">Review Comments</label>
                    <textarea class="form-control form-control-sm" id="threatReviewCommentInput" rows="3" placeholder="Add review notes">${escapeHtml(reviewComment)}</textarea>
                </div>
            </div>
        `;
        const requirementId = threat.mitigationRequirementId ? String(threat.mitigationRequirementId) : '';
        const requirementStatusText = requirementId
            ? `Linked to <strong>${escapeHtml(requirementId)}</strong>`
            : 'No requirement ID has been recorded yet.';
        const requirementControls = `
            <div class="surface-subtle border rounded p-3 mb-3 threat-status-card">
                <div class="d-flex align-items-start gap-3">
                    <div class="flex-grow-1">
                        <h6 class="mb-1">Mitigation Requirement</h6>
                        <div class="small text-muted mb-2" id="threatRequirementStatusText">${requirementStatusText}</div>
                        <input type="text" class="form-control form-control-sm" id="threatRequirementInput"
                            value="${escapeHtml(requirementId)}"
                            placeholder="Enter requirement ID (e.g., REQ-1234 or CAPA-42)"
                            disabled>
                        <div class="small text-muted mt-2">Unlock to add or edit the requirement or ticket identifier for traceability.</div>
                    </div>
                    <button type="button" class="btn btn-sm btn-outline-secondary" id="threatRequirementLock"
                        data-locked="true" aria-label="Unlock requirement editing" title="Unlock requirement editing">
                        <i class="bi bi-lock-fill" aria-hidden="true"></i>
                    </button>
                </div>
            </div>
        `;
        const threatIdText = escapeHtml(threat.id != null ? String(threat.id) : '');
        const threatIdHtml = threatIdText ? `<div class="small text-muted">Threat ID: ${threatIdText}</div>` : '';
        const detailBody = `
            <div class="row threat-details">
                <div class="col-md-6">
                    <h6>Category</h6>
                    <p>${threat.category || 'Uncategorized'}</p>

                    <h6>Description</h6>
                    <p>${threat.description || 'No description available'}</p>
                    ${threatIdHtml}

                    <h6>Patient Safety Impact</h6>
                    <p>${threat.patientSafetyImpact || 'None'}</p>
                    ${riskConsiderationsHtml}
                    ${cvssInfo}
                </div>
                <div class="col-md-6">
                    <h6>Affected Components</h6>
                    <p>${affectedComponents}</p>

                    <h6>Affected Data Flows</h6>
                    <p>${affectedDataFlows}</p>
                    <h6>Endangered Assets</h6>
                    ${endangeredAssetsHtml}
                    ${linkedThreatsHtml}
                </div>
            </div>

            <!-- Attack tree is displayed in a dedicated modal -->
            
            <h6 class="mt-3">Mitigation Proposals</h6>
            <div class="mitigations-container">${mitigationProposalsHtml}</div>
            ${cwesHtml}
        `;
        detailsModalContent.innerHTML = implementationControls + reviewControls + requirementControls + attackTreeLinkHtml + detailBody;

        const linkedBtns = detailsModalContent.querySelectorAll('[data-linked-threat-id]');
        linkedBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const tid = btn.getAttribute('data-linked-threat-id');
                if (!tid) return;
                const target = allThreats.find(t => String(t.id) === String(tid));
                if (target) {
                    showThreatDetails(target);
                }
            });
        });

        const toggleBtn = document.getElementById('threatImplementationToggle');
        const badgeEl = document.getElementById('threatImplementationBadge');
        const statusTextEl = document.getElementById('threatImplementationStatusText');
        const detailTextEl = document.getElementById('threatImplementationDetailText');
        const mitigationSummaryEl = document.getElementById('threatMitigationSummary');
        const mitigationToggleInputs = detailsModalContent.querySelectorAll('.mitigation-implemented-toggle');

        const updateMitigationToggleLabel = (input) => {
            if (!input) return;
            const label = input.nextElementSibling;
            if (label) label.textContent = input.checked ? 'Implemented' : 'Pending';
        };

        const updateImplementationUi = (markModelDirty = false) => {
            const total = mpros.length;
            const implementedNow = mpros.filter(m => m && m.implemented).length;
            const allNow = total ? implementedNow === total : !!threat.mitigationImplemented;
            if (total) {
                threat.mitigationImplemented = allNow;
            }
            const summary = total
                ? `${implementedNow} of ${total} mitigation${total === 1 ? '' : 's'} implemented`
                : (allNow ? 'Mitigation implemented' : 'Mitigation pending');
            const detail = total
                ? (implementedNow < total ? 'Mitigation pending for some proposals' : 'Ready for evaluation')
                : (allNow ? 'Ready for evaluation' : 'Mitigation not yet confirmed');
            if (statusTextEl) statusTextEl.textContent = summary;
            if (mitigationSummaryEl) mitigationSummaryEl.textContent = summary;
            if (detailTextEl) detailTextEl.textContent = detail;
            if (badgeEl) {
                badgeEl.textContent = allNow ? 'Implemented' : 'Pending';
                badgeEl.classList.toggle('bg-success', allNow);
                badgeEl.classList.toggle('bg-secondary', !allNow);
            }
            if (toggleBtn) {
                toggleBtn.textContent = total
                    ? (allNow ? 'Mark All Pending' : 'Mark All Implemented')
                    : (allNow ? 'Mark Pending' : 'Mark Implemented');
                toggleBtn.classList.toggle('btn-outline-warning', allNow);
                toggleBtn.classList.toggle('btn-outline-success', !allNow);
                toggleBtn.disabled = !total;
            }
            threat.mitigationProposals = mpros;
            threat.mitigations = mpros;
            if (markModelDirty) {
                if (typeof markDirty === 'function') markDirty();
                refreshThreatsList();
            }
        };

        mitigationToggleInputs.forEach(input => {
            updateMitigationToggleLabel(input);
            input.addEventListener('change', () => {
                const idx = Number(input.getAttribute('data-mitigation-index'));
                if (!Number.isNaN(idx) && mpros[idx]) {
                    mpros[idx].implemented = !!input.checked;
                }
                updateMitigationToggleLabel(input);
                updateImplementationUi(true);
            });
        });

        if (toggleBtn) {
            toggleBtn.addEventListener('click', () => {
                if (!mpros.length) return;
                const shouldImplementAll = !mpros.every(m => m && m.implemented);
                mpros.forEach((m, idx) => {
                    if (!m) return;
                    m.implemented = shouldImplementAll;
                    const input = detailsModalContent.querySelector(`.mitigation-implemented-toggle[data-mitigation-index="${idx}"]`);
                    if (input) {
                        input.checked = shouldImplementAll;
                        updateMitigationToggleLabel(input);
                    }
                });
                updateImplementationUi(true);
            });
        }

        updateImplementationUi(false);

        const reviewToggle = document.getElementById('threatReviewToggle');
        const reviewStatusEl = document.getElementById('threatReviewStatusText');
        const reviewMetaEl = document.getElementById('threatReviewMeta');
        const reviewByInput = document.getElementById('threatReviewByInput');
        const reviewCommentInput = document.getElementById('threatReviewCommentInput');
        const updateReviewStatusText = () => {
            if (!reviewStatusEl) return;
            const text = threat.reviewed ? (threat.reviewedBy ? `Reviewed by ${threat.reviewedBy}` : 'Reviewed') : 'Not reviewed yet';
            reviewStatusEl.textContent = text;
        };
        if (reviewToggle) {
            reviewToggle.addEventListener('change', () => {
                const isReviewed = !!reviewToggle.checked;
                threat.reviewed = isReviewed;
                if (!isReviewed) {
                    threat.reviewedBy = '';
                    threat.reviewComment = '';
                    if (reviewByInput) reviewByInput.value = '';
                    if (reviewCommentInput) reviewCommentInput.value = '';
                }
                if (reviewMetaEl) reviewMetaEl.classList.toggle('d-none', !isReviewed);
                updateReviewStatusText();
                if (typeof markDirty === 'function') markDirty();
                refreshThreatsList();
            });
        }
        if (reviewByInput) {
            const updateReviewer = () => {
                if (!threat.reviewed) return;
                threat.reviewedBy = reviewByInput.value.trim();
                updateReviewStatusText();
                if (typeof markDirty === 'function') markDirty();
                refreshThreatsList();
            };
            reviewByInput.addEventListener('change', updateReviewer);
            reviewByInput.addEventListener('blur', updateReviewer);
            reviewByInput.addEventListener('input', updateReviewer);
        }
        if (reviewCommentInput) {
            const updateReviewComment = () => {
                if (!threat.reviewed) return;
                threat.reviewComment = reviewCommentInput.value.trim();
                if (typeof markDirty === 'function') markDirty();
                refreshThreatsList();
            };
            reviewCommentInput.addEventListener('change', updateReviewComment);
            reviewCommentInput.addEventListener('blur', updateReviewComment);
            reviewCommentInput.addEventListener('input', updateReviewComment);
        }

        const requirementLockBtn = document.getElementById('threatRequirementLock');
        const requirementInput = document.getElementById('threatRequirementInput');
        const requirementStatusEl = document.getElementById('threatRequirementStatusText');
        if (requirementLockBtn && requirementInput) {
            let requirementLocked = true;
            const updateRequirementLockUi = () => {
                requirementInput.disabled = requirementLocked;
                const iconClass = requirementLocked ? 'bi-lock-fill' : 'bi-unlock';
                requirementLockBtn.innerHTML = `<i class="bi ${iconClass}" aria-hidden="true"></i>`;
                requirementLockBtn.classList.toggle('btn-outline-secondary', requirementLocked);
                requirementLockBtn.classList.toggle('btn-outline-primary', !requirementLocked);
                requirementLockBtn.setAttribute('aria-label', requirementLocked ? 'Unlock requirement editing' : 'Lock requirement editing');
                requirementLockBtn.setAttribute('title', requirementLocked ? 'Unlock requirement editing' : 'Lock requirement editing');
                if (!requirementLocked) {
                    requirementInput.focus();
                    requirementInput.select();
                }
            };
            const applyRequirementUpdate = () => {
                if (requirementLocked) return;
                const value = requirementInput.value.trim();
                if (value) {
                    threat.mitigationRequirementId = value;
                    if (requirementStatusEl) {
                        requirementStatusEl.innerHTML = `Linked to <strong>${escapeHtml(value)}</strong>`;
                    }
                } else {
                    delete threat.mitigationRequirementId;
                    if (requirementStatusEl) {
                        requirementStatusEl.textContent = 'No requirement ID has been recorded yet.';
                    }
                }
                if (typeof markDirty === 'function') markDirty();
                refreshThreatsList();
            };
            requirementLockBtn.addEventListener('click', () => {
                requirementLocked = !requirementLocked;
                updateRequirementLockUi();
            });
            requirementInput.addEventListener('change', applyRequirementUpdate);
            requirementInput.addEventListener('blur', applyRequirementUpdate);
            requirementInput.addEventListener('keydown', evt => {
                if (evt.key === 'Enter') {
                    evt.preventDefault();
                    requirementInput.blur();
                }
            });
            updateRequirementLockUi();
        }

        const openAtkBtn = document.getElementById('openThreatAttackTreeBtn');
        if (openAtkBtn) {
            openAtkBtn.addEventListener('click', () => {
                try { openAttackTreeNodeFromThreat(threat); } catch (_) {}
            });
        }

        // Show the modal
        if (detailsModal && detailsModal.show) {
            detailsModal.show();
        }

        // Highlight affected components and data flows in the graph
        highlightThreatPath(threat);

        // No attack tree generation inside threat info window (moved to LLM panel)
    }
    
    // Highlight the threat path in the network
    function highlightThreatPath(threat) {
        // Reset all nodes and edges to their original colors (using updates)
        const toResetNodes = [];
        nodes.forEach(node => {
            if (node.originalColor && node.color !== node.originalColor) {
                toResetNodes.push({ id: node.id, color: node.originalColor });
            }
        });
        if (toResetNodes.length) nodes.update(toResetNodes);

        const toResetEdges = [];
        edges.forEach(edge => {
            if (edge.originalColor && edge.color !== edge.originalColor) {
                toResetEdges.push({ id: edge.id, color: edge.originalColor });
            }
        });
        if (toResetEdges.length) edges.update(toResetEdges);

        // Ensure we have original colors captured for all items
        const toCaptureNodes = [];
        nodes.forEach(node => {
            if (!node.originalColor) {
                toCaptureNodes.push({ id: node.id, originalColor: node.color });
            }
        });
        if (toCaptureNodes.length) nodes.update(toCaptureNodes);

        const toCaptureEdges = [];
        edges.forEach(edge => {
            if (!edge.originalColor) {
                toCaptureEdges.push({ id: edge.id, originalColor: edge.color });
            }
        });
        if (toCaptureEdges.length) edges.update(toCaptureEdges);

        // Highlight affected components
        if (threat.affectedComponents) {
            threat.affectedComponents.forEach(componentId => {
                const normalizedId = componentId.startsWith('component-') ? componentId : `component-${componentId}`;
                const node = nodes.get(normalizedId);
                if (node) {
                    nodes.update({ id: normalizedId, color: COLORS.threat });
                }
            });
        }
        
        // Highlight affected data flows
        if (threat.affectedDataFlows) {
            threat.affectedDataFlows.forEach(flowId => {
                const normalizedId = flowId.startsWith('flow-') ? flowId : `flow-${flowId}`;
                const edge = edges.get(normalizedId);
                if (edge) {
                    edges.update({ 
                        id: normalizedId, 
                        color: { color: COLORS.threat.border, highlight: COLORS.threat.border }
                    });
                }
            });
        }
        
        // Update the network
        network.redraw();
    }

    // Clear any threat highlight when selecting non-threat elements
    function clearThreatHighlight() {
        let touched = false;
        nodes.forEach(node => {
            if (node.originalColor && node.color !== node.originalColor) {
                nodes.update({ id: node.id, color: node.originalColor });
                touched = true;
            }
        });
        edges.forEach(edge => {
            if (edge.originalColor && edge.color !== edge.originalColor) {
                edges.update({ id: edge.id, color: edge.originalColor });
                touched = true;
            }
        });
        if (touched && network) network.redraw();
        if (riskOverlayActive) {
            applyRiskOverlayToNodes();
        }
    }

    if (detailsModalEl) {
        detailsModalEl.addEventListener('hidden.bs.modal', () => {
            try { clearThreatHighlight(); } catch (_) {}
        });
    }
    
    // Show details for the selected element
    function showElementDetails(element) {
        let html = '';
        
        if (element.type === 'component') {
            const component = element.originalData;
            // Helper to format DFD element type
            const dfdTypeMap = {
                'externalEntity': 'External Entity',
                'process': 'Process',
                'dataStore': 'Data Store'
            };
            const dfdTypeLabel = component.dfdElementType ? dfdTypeMap[component.dfdElementType] || component.dfdElementType : 'Not specified';

            html = `
                <h5>${component.name}</h5>
                <p>${component.description || 'No description available'}</p>
                <dl class="row">
                    <dt class="col-sm-4">Type</dt>
                    <dd class="col-sm-8">${component.type || 'Not specified'}</dd>

                    <dt class="col-sm-4">DFD Element Type</dt>
                    <dd class="col-sm-8">${dfdTypeLabel}</dd>

                    <dt class="col-sm-4">Trust Level</dt>
                    <dd class="col-sm-8">${component.trustLevel || 'Not specified'}</dd>
                </dl>
                
                <h6>Associated Assets</h6>
                <ul class="list-group list-group-flush mb-3">
                    ${component.assets && component.assets.length > 0 ?
                        component.assets.map(assetId => {
                            const asset = threatModel.assets.find(a => a.id === assetId);
                            return asset ?
                                `<li class="list-group-item">${asset.name} <span class="badge bg-info">${asset.sensitivity || 'N/A'}</span></li>` :
                                `<li class="list-group-item">Asset ${assetId}</li>`;
                        }).join('') :
                        '<li class="list-group-item text-muted">No assets associated</li>'}
                </ul>

                <h6>Related Threats</h6>
                <ul class="list-group list-group-flush">
                    ${getThreatsForComponent(component.id).map(threat => {
                        const name = escapeHtml(threat.name || threat.id || 'Threat');
                        const categoryBadge = threat.category
                            ? `<span class="badge bg-danger">${escapeHtml(threat.category)}</span>`
                            : '';
                        const threatIdAttr = threat.id != null ? escapeHtml(String(threat.id)) : '';
                        const viewButton = threatIdAttr
                            ? `<button type="button" class="btn btn-sm btn-outline-primary" data-open-threat-id="${threatIdAttr}">View</button>`
                            : '';
                        const askAiButton = buildAskAiButtonMarkup(threat);
                        const actionContent = [viewButton, askAiButton]
                            .filter(fragment => fragment && fragment.trim())
                            .join('');
                        const actions = actionContent
                            ? `<div class="d-flex threat-list-actions align-items-center justify-content-end">${actionContent}</div>`
                            : '';
                        return `
                            <li class="list-group-item d-flex flex-wrap align-items-center justify-content-between gap-2">
                                <span class="d-flex flex-wrap align-items-center gap-2 fw-semibold">${name}${categoryBadge ? ` ${categoryBadge}` : ''}</span>
                                ${actions}
                            </li>
                        `;
                    }).join('') || '<li class="list-group-item text-muted">No threats associated</li>'}
                </ul>
            `;
        } else if (element.type === 'asset') {
            const asset = element.originalData;
            const endangeringThreats = getThreatsEndangeringAsset(asset);
            const endangeringThreatsHtml = endangeringThreats.length
                ? endangeringThreats.map(threat => {
                    const name = escapeHtml(threat.name || threat.id || 'Threat');
                    const categoryBadge = threat.category
                        ? `<span class="badge bg-danger">${escapeHtml(threat.category)}</span>`
                        : '';
                    const descriptionText = threat.description
                        ? escapeHtml(threat.description)
                        : '<span class="text-muted fst-italic">No description provided.</span>';
                    const threatIdAttr = threat.id != null ? escapeHtml(String(threat.id)) : '';
                    const viewButton = threatIdAttr
                        ? `<button type="button" class="btn btn-sm btn-outline-primary" data-open-threat-id="${threatIdAttr}">View</button>`
                        : '';
                    const askAiButton = buildAskAiButtonMarkup(threat);
                    const actionContent = [viewButton, askAiButton]
                        .filter(fragment => fragment && fragment.trim())
                        .join('');
                    const actions = actionContent
                        ? `<div class="d-flex threat-list-actions align-items-center justify-content-start justify-content-md-end">${actionContent}</div>`
                        : '';
                    return `
                        <li class="list-group-item">
                            <div class="row g-3 align-items-start">
                                <div class="col-sm-12 col-md-4 text-md-end">
                                    <div class="fw-semibold">${name}</div>
                                    ${categoryBadge ? `<div class="mt-1">${categoryBadge}</div>` : ''}
                                </div>
                                <div class="col-sm-12 col-md-6">
                                    <div class="text-start">${descriptionText}</div>
                                </div>
                                <div class="col-sm-12 col-md-2">
                                    ${actions}
                                </div>
                            </div>
                        </li>
                    `;
                }).join('')
                : '<li class="list-group-item text-muted">No threats endangering this asset</li>';
            html = `
                <h5>${asset.name}</h5>
                <p>${asset.description || 'No description available'}</p>
                <dl class="row">
                    <dt class="col-sm-4">Sensitivity</dt>
                    <dd class="col-sm-8">${asset.sensitivity || 'Not specified'}</dd>
                </dl>

                <h6>Used by Components</h6>
                <ul class="list-group list-group-flush">
                    ${getComponentsForAsset(asset.id).map(component =>
                        `<li class="list-group-item">${component.name}</li>`
                    ).join('') || '<li class="list-group-item text-muted">No components use this asset</li>'}
                </ul>

                <h6 class="mt-3">Endangered By Threats</h6>
                <ul class="list-group list-group-flush">
                    ${endangeringThreatsHtml}
                </ul>
            `;
        } else if (element.type === 'dataFlow') {
            const flow = element.originalData;
            const sourceComponent = threatModel.components.find(c => c.id === flow.source);
            const destComponent = threatModel.components.find(c => c.id === flow.destination);
            
            html = `
                <h5>Data Flow</h5>
                <p>${flow.description || 'No description available'}</p>
                <dl class="row">
                    <dt class="col-sm-4">Source</dt>
                    <dd class="col-sm-8">${sourceComponent ? sourceComponent.name : flow.source}</dd>
                    
                    <dt class="col-sm-4">Destination</dt>
                    <dd class="col-sm-8">${destComponent ? destComponent.name : flow.destination}</dd>
                    
                    <dt class="col-sm-4">Classification</dt>
                    <dd class="col-sm-8">${flow.dataClassification || 'Not specified'}</dd>
                </dl>
                
                <h6>Related Threats</h6>
                <ul class="list-group list-group-flush">
                    ${getThreatsForDataFlow(flow.id).map(threat => {
                        const name = escapeHtml(threat.name || threat.id || 'Threat');
                        const categoryBadge = threat.category
                            ? `<span class="badge bg-danger">${escapeHtml(threat.category)}</span>`
                            : '';
                        const threatIdAttr = threat.id != null ? escapeHtml(String(threat.id)) : '';
                        const viewButton = threatIdAttr
                            ? `<button type="button" class="btn btn-sm btn-outline-primary" data-open-threat-id="${threatIdAttr}">View</button>`
                            : '';
                        const askAiButton = buildAskAiButtonMarkup(threat);
                        const actionContent = [viewButton, askAiButton]
                            .filter(fragment => fragment && fragment.trim())
                            .join('');
                        const actions = actionContent
                            ? `<div class="d-flex threat-list-actions align-items-center justify-content-end">${actionContent}</div>`
                            : '';
                        return `
                            <li class="list-group-item d-flex flex-wrap align-items-center justify-content-between gap-2">
                                <span class="d-flex flex-wrap align-items-center gap-2 fw-semibold">${name}${categoryBadge ? ` ${categoryBadge}` : ''}</span>
                                ${actions}
                            </li>
                        `;
                    }).join('') || '<li class="list-group-item text-muted">No threats associated</li>'}
                </ul>
            `;
        } else if (element.type === 'trustBoundary') {
            const boundary = element.originalData;
            html = `
                <h5>${boundary.name}</h5>
                <p>${boundary.description || 'No description available'}</p>
                
                <h6>Components within Boundary</h6>
                <ul class="list-group list-group-flush">
                    ${boundary.components && boundary.components.length > 0 ? 
                        boundary.components.map(componentId => {
                            const component = threatModel.components.find(c => c.id === componentId);
                            return component ? 
                                `<li class="list-group-item">${component.name}</li>` : 
                                `<li class="list-group-item">Component ${componentId}</li>`;
                        }).join('') : 
                        '<li class="list-group-item text-muted">No components defined</li>'}
                </ul>
            `;
        }

        elementDetails.innerHTML = html;

        const threatButtons = elementDetails.querySelectorAll('[data-open-threat-id]');
        threatButtons.forEach(button => {
            button.addEventListener('click', () => {
                const threatId = button.getAttribute('data-open-threat-id');
                if (!threatId) return;
                const threat = (threatModel.threats || []).find(t => String(t.id) === String(threatId));
                if (threat) {
                    const result = showThreatDetails(threat);
                    if (result && typeof result.then === 'function') {
                        result.catch(() => {});
                    }
                }
            });
        });
        if (chatAvailable && typeof prefillChatPromptFromThreat === 'function') {
            const askAiButtons = elementDetails.querySelectorAll('[data-ask-ai-threat-id]');
            askAiButtons.forEach(button => {
                button.addEventListener('click', () => {
                    const { dataset } = button;
                    if (!dataset) return;
                    prefillChatPromptFromThreat({
                        id: dataset.askAiThreatId || '',
                        name: dataset.askAiThreatName || '',
                        severity: dataset.askAiThreatSeverity || '',
                        summary: dataset.askAiThreatSummary || ''
                    });
                });
            });
        }
    }

    // Build subset of current model for the backend
    function currentModelSubset() {
        const pick = (obj, keys) => { const out = {}; keys.forEach(k=>{ if (obj[k]!==undefined) out[k]=obj[k]; }); return out; };
        const m = { components: [], assets: [], dataFlows: [], trustBoundaries: [], threats: [] };
        (threatModel.components || []).forEach(c => m.components.push(pick(c, ['id','name','type','description','assets','trustLevel'])));
        (threatModel.assets || []).forEach(a => m.assets.push(pick(a, ['id','name','description','sensitivity','endangeredByThreats'])));
        (threatModel.dataFlows || []).forEach(f => m.dataFlows.push(pick(f, ['id','source','destination','description','dataClassification'])));
        (threatModel.trustBoundaries || []).forEach(b => m.trustBoundaries.push(pick(b, ['id','name','description','components'])));
        (threatModel.threats || []).forEach(t => m.threats.push(pick(t, ['id','name','category','description','affectedComponents','affectedDataFlows','cwes','linkedThreatIds','riskConsiderations','endangeredAssets'])));
        return m;
    }

    function sanitizeModelForLlm(model) {
        try {
            const copy = JSON.parse(JSON.stringify(model || {}));
            (function walk(node) {
                if (!node || typeof node !== 'object') return;
                if (Array.isArray(node)) {
                    node.forEach(walk);
                    return;
                }
                if (Object.prototype.hasOwnProperty.call(node, 'position')) {
                    delete node.position;
                }
                Object.keys(node).forEach((key) => {
                    const value = node[key];
                    if (value && typeof value === 'object') {
                        walk(value);
                    }
                });
            })(copy);
            return copy;
        } catch (_) {
            return model || {};
        }
    }

    // Ensure attack-tree-referenced threats exist in the model's threats list and are labeled
    function ensureAttackTreeThreatsPresent(model) {
        if (!model || typeof model !== 'object') return;
        const trees = getAttackTreesArray(model);
        if (!Array.isArray(model.threats)) model.threats = [];
        const byId = new Map(model.threats.filter(t => t && t.id != null).map(t => [String(t.id), t]));
        const addLabel = (threat, label) => {
            if (!threat) return;
            if (!Array.isArray(threat.labels)) threat.labels = [];
            if (label && !threat.labels.includes(label)) threat.labels.push(label);
        };
        let created = false;

        const walkNodes = (tree, node) => {
            if (!node || typeof node !== 'object') return;
            if (node.promotedThreatId != null) {
                const tid = String(node.promotedThreatId);
                let threat = byId.get(tid);
                if (!threat) {
                    threat = ensurePromotedNodeThreat(tree, node, { silent: true });
                    if (threat) {
                        byId.set(String(threat.id), threat);
                        created = true;
                    }
                } else {
                    ensureAttackTreeThreatMeta(threat, tree, node);
                }
                if (!Array.isArray(node.associatedThreatIds)) node.associatedThreatIds = [];
                if (!node.associatedThreatIds.includes(tid)) node.associatedThreatIds.unshift(tid);
            }
            if (node.threatId != null) {
                const threat = byId.get(String(node.threatId));
                addLabel(threat, 'attacktree-node');
            }
            if (Array.isArray(node.associatedThreatIds)) {
                node.associatedThreatIds.forEach(id => {
                    const threat = byId.get(String(id));
                    addLabel(threat, 'attacktree-node');
                });
            }
            const children = Array.isArray(node.children) ? node.children : [];
            children.forEach(child => walkNodes(tree, child));
        };

        trees.forEach(tr => {
            if (!tr) return;
            if (tr.threatId != null) {
                const threat = byId.get(String(tr.threatId));
                if (threat) addLabel(threat, 'attacktree');
            }
            if (tr.root) walkNodes(tr, tr.root);
        });

        if (created) {
            try { populateThreatsTable(); } catch (_) {}
        }
    }

    // Render a nested UL for an attack tree (legacy fallback)
    function renderAttackTreeHTML(node) {
        if (!node || typeof node !== 'object') return '';
        const esc = (s) => String(s == null ? '' : s);
        const type = esc(node.type || 'LEAF');
        const label = esc(node.label || '');
        const nodeId = esc(node.id || '');
        const idPart = nodeId ? ` <span class="text-muted">(${nodeId})</span>` : '';
        let html = `<li>[${type}] ${label}${idPart}`;
        const notes = node.notes ? esc(node.notes) : '';
        const mits = Array.isArray(node.mitigations) ? node.mitigations : [];
        if (notes || (mits && mits.length)) {
            html += '<ul>';
            if (notes) html += `<li><em>Notes:</em> ${notes}</li>`;
            mits.forEach(m => { const t = (m && (m.name||m.text||m.id)) || ''; if (t) html += `<li><em>Mitigation:</em> ${esc(t)}</li>`; });
            html += '</ul>';
        }
        const children = Array.isArray(node.children) ? node.children : [];
        if (children.length) {
            html += '<ul>' + children.map(renderAttackTreeHTML).join('') + '</ul>';
        }
        html += '</li>';
        return html;
    }

    // Render attack tree as a diagram using vis-network into the provided container
    function renderAttackTreeDiagram(container, tree) {
        try {
            if (!container || !tree || !tree.root) {
                if (container) container.innerHTML = '<div class="text-muted">No attack tree to display.</div>';
                return;
            }
            // Reset container content
            container.innerHTML = '';

            container.classList.add('attack-tree-diagram-container');

            const attackTreeColors = createAttackTreeColors();
            const legendAndBorder = attackTreeColors.and.border || attackTreeColors.and.bg || '#1E3A8A';
            const legendOrBorder = attackTreeColors.or.border || attackTreeColors.or.bg || '#0D47A1';
            const legendLeafBorder = attackTreeColors.leaf.border || attackTreeColors.leaf.bg || '#0B5C73';

            // Add a small legend for node types
            const legend = document.createElement('div');
            legend.className = 'attack-tree-diagram-legend small text-muted d-flex align-items-center gap-3 px-2 py-1';
            legend.innerHTML = `
                <span><span style="display:inline-block;width:14px;height:10px;background:${attackTreeColors.and.bg};border-radius:8px;margin-right:6px;border:1px solid ${legendAndBorder};"></span>AND</span>
                <span><span style="display:inline-block;width:14px;height:10px;background:${attackTreeColors.or.bg};border-radius:8px;margin-right:6px;border:1px solid ${legendOrBorder};"></span>OR</span>
                <span><span style="display:inline-block;width:14px;height:10px;background:${attackTreeColors.leaf.bg};border-radius:8px;margin-right:6px;border:1px solid ${legendLeafBorder};"></span>LEAF</span>
            `;
            container.appendChild(legend);
            // Create a dedicated inner canvas container to avoid CSS conflicts
            const inner = document.createElement('div');
            inner.className = 'attack-tree-diagram-canvas';
            inner.style.width = '100%';
            inner.style.height = '100%';
            inner.style.minHeight = '0';
            if (isLightLikeTheme()) {
                inner.style.backgroundColor = '#ffffff';
            } else {
                inner.style.backgroundColor = '';
            }
            container.appendChild(inner);

            // Build nodes/edges recursively
            const nodes = new vis.DataSet();
            const edges = new vis.DataSet();
            const prefix = String(tree.id || 'atk');
            const seen = new Set();
            attackTreeNodeIndex.clear();

            // Detect if positions exist to preserve a custom layout
            let anyPositions = false;
            (function scan(n){
                if (!n || typeof n !== 'object') return;
                if (n.position && typeof n.position.x === 'number' && typeof n.position.y === 'number') anyPositions = true;
                const ch = Array.isArray(n.children) ? n.children : [];
                ch.forEach(scan);
            })(tree.root);

            // Pick a harmonious, depth-variant palette per node type
            function getAtkPaletteColor(type, depth) {
                const palette = {
                    AND: attackTreeColors.and,
                    OR: attackTreeColors.or,
                    LEAF: attackTreeColors.leaf,
                };
                const base = palette[type] || palette.LEAF;
                const baseBg = base?.bg || '#0E7490';
                const steps = [0, 0.1, 0.2, 0.3, 0.4, 0.48];
                const amt = steps[Math.max(0, depth) % steps.length];
                const bg = isHexColor(baseBg) ? lighten(baseBg, amt) : baseBg;
                const border = base?.border || baseBg;
                const highlightBg = isHexColor(bg) ? lighten(bg, 0.08) : bg;
                return { bg, border, highlight: highlightBg };
            }

            function addNode(n, parentId, depth = 0) {
                if (!n || typeof n !== 'object') return;
                const nid = prefix + ':' + String(n.id || ('node-' + Math.random().toString(36).slice(2, 8)));
                if (seen.has(nid)) return; // avoid duplicates
                seen.add(nid);

                const type = String(n.type || 'LEAF').toUpperCase();
                const rawLabel = String(n.label || type);
                const gateSymbol = type === 'AND' ? '\u2227 ' : type === 'OR' ? '\u2228 ' : '\u2022 ';
                const threatIndicator = n.promotedThreatId ? '\u26a0  ' : '';
                const label = `${threatIndicator}${gateSymbol}${rawLabel}`;
                // All nodes use rounded rectangles
                const SHAPE = { AND: 'box', OR: 'box', LEAF: 'box' };
                const col = getAtkPaletteColor(type, depth);
                const idLine = n.id != null ? `\nID: ${String(n.id)}` : '';
                const data = {
                    id: nid,
                    label,
                    shape: SHAPE[type] || 'box',
                    // Rounded corners for all nodes
                    shapeProperties: { borderDashes: false, borderRadius: 10 },
                    color: {
                        background: col.bg,
                        border: col.border,
                        highlight: { background: col.highlight, border: col.border },
                        hover: { background: col.highlight, border: col.border },
                    },
                    font: { color: '#000000' },
                    margin: 10,
                    title: `${type} node\n${rawLabel}${idLine}`
                };
                // Use logical gate symbols for AND/OR nodes
                try { data.label = label; } catch(_) { data.label = label; }
                if (n.promotedThreatId) {
                    const promotedBorder = attackTreeColors.promoted.border || col.border;
                    const promotedGlow = attackTreeColors.promoted.glow || 'rgba(249, 115, 22, 0.4)';
                    data.color = {
                        background: col.bg,
                        border: promotedBorder,
                        highlight: { background: col.highlight, border: promotedBorder },
                        hover: { background: col.highlight, border: promotedBorder },
                    };
                    data.borderWidth = 3;
                    data.shadow = { enabled: true, color: promotedGlow, size: 18, x: 0, y: 0 };
                    data.title += '\nTracked as threat';
                }
                // Root node: red outline and subtle glow
                if (!parentId) {
                    const rootBorder = attackTreeColors.root.border || '#E53935';
                    const rootGlow = attackTreeColors.root.glow || 'rgba(229, 57, 53, 0.55)';
                    data.color = {
                        background: col.bg,
                        border: rootBorder,
                        highlight: { background: col.bg, border: rootBorder },
                        hover: { background: col.bg, border: rootBorder }
                    };
                    data.borderWidth = 3;
                    data.borderWidthSelected = 4;
                    data.shadow = { enabled: true, color: rootGlow, size: 12, x: 0, y: 0 };
                }
                if (n.position && typeof n.position.x === 'number' && typeof n.position.y === 'number') {
                    data.x = n.position.x; data.y = n.position.y;
                }
                nodes.add(data);
                // Map back to source node for selection/position updates
                attackTreeNodeIndex.set(nid, { treeId: prefix, node: n });

                if (parentId) {
                    edges.add({ from: parentId, to: nid, arrows: 'to' });
                }
                const children = Array.isArray(n.children) ? n.children : [];
                children.forEach(ch => addNode(ch, nid, depth + 1));
            }

            addNode(tree.root, null);

            // Destroy any previous network in this context
            try { if (attackTreeNetwork && attackTreeNetwork.destroy) attackTreeNetwork.destroy(); } catch (_) {}

            const edgeBase = attackTreeColors.edge.base || currentAccent();
            const edgeHighlight = attackTreeColors.edge.highlight || (isHexColor(edgeBase) ? lighten(edgeBase, 0.18) : edgeBase);
            const nodeLabelColor = '#000000';
            const edgeStrokeColor = getDiagramLabelStrokeColor();
            const edgeStrokeWidth = getDiagramLabelStrokeWidth();
            const edgeShadow = attackTreeColors.edge.shadow || (isHexColor(edgeBase) ? (() => {
                const { r, g, b } = hexToRgb(edgeBase);
                return `rgba(${r}, ${g}, ${b}, 0.35)`;
            })() : 'rgba(0,0,0,0.35)');
            const options = {
                physics: false,
                layout: {
                    hierarchical: { enabled: !anyPositions, direction: 'UD', sortMethod: 'directed', nodeSpacing: 100, levelSeparation: 120 }
                },
                nodes: {
                    font: { color: nodeLabelColor }
                },
                edges: {
                    smooth: { enabled: true, type: 'cubicBezier', roundness: 0.5 },
                    arrows: { to: { enabled: true, scaleFactor: 0.7 } },
                    color: { color: edgeBase, highlight: edgeHighlight, hover: edgeHighlight },
                    font: { color: nodeLabelColor, strokeColor: edgeStrokeColor, strokeWidth: edgeStrokeWidth },
                    shadow: { enabled: true, color: edgeShadow, size: 6, x: 0, y: 0 }
                }
            };
            attackTreeNetwork = new vis.Network(inner, { nodes, edges }, options);
            attackTreeLastFocus = null;
            const allNodeIds = nodes.getIds();
            const scheduleFit = () => {
                try {
                    focusAttackTreeOnNodes(allNodeIds, { duration: 320, padding: 160 });
                } catch (_) { /* ignore */ }
            };
            try {
                attackTreeNetwork.once('afterDrawing', () => {
                    requestAnimationFrame(scheduleFit);
                });
            } catch (_) {
                scheduleFit();
            }

            attackTreeHighlightContext.highlightedNodes = new Map();
            attackTreeHighlightContext.treeId = tree && tree.id != null ? String(tree.id) : null;
            attackTreeHighlightContext.treePrefix = String(prefix);
            attackTreeHighlightContext.lastTargetSignature = null;
            attackTreeHighlightContext.lastTargetTreeId = null;
            attackTreeHighlightContext.lastTargetPosition = null;
            attackTreeHighlightContext.lastTargetScale = null;

            // Selection: show details offcanvas for the selected attack tree node
            attackTreeNetwork.on('selectNode', (params) => {
                try {
                    const nid = (params.nodes && params.nodes[0]) || null;
                    const entry = attackTreeNodeIndex.get(nid);
                    if (!entry) return;
                    showAttackTreeNodeDetails(tree, entry.node);
                } catch (_) {}
            });

            // Save positions when user drags nodes
            attackTreeNetwork.on('dragEnd', (params) => {
                try {
                    const moved = params.nodes || [];
                    if (!moved.length) return;
                    const pos = attackTreeNetwork.getPositions(moved);
                    let changed = false;
                    moved.forEach(id => {
                        const entry = attackTreeNodeIndex.get(id);
                        if (!entry || !pos[id]) return;
                        const p = pos[id];
                        entry.node.position = { x: p.x, y: p.y };
                        changed = true;
                    });
                    if (changed) markDirty();
                } catch (_) {}
            });
        } catch (e) {
            try { console.error('Attack tree diagram render failed:', e); } catch(_) {}
            // Fallback to HTML tree on error
            if (container && tree && tree.root) {
                const html = '<ul class="mb-0">' + renderAttackTreeHTML(tree.root) + '</ul>';
                container.innerHTML = html;
            }
        }
    }

    function showAttackTreeNodeDetails(tree, node) {
        try {
            const body = document.getElementById('attackTreeElementDetails');
            if (!body) return;
            const esc = (s) => String(s == null ? '' : s);
            const type = esc(node.type || 'LEAF');
            const label = esc(node.label || type);
            const notes = esc(node.notes || '');
            const cvss = (node && node.cvss && typeof node.cvss === 'object') ? node.cvss : null;
            const cvssVectorRaw = cvss && cvss.vector ? String(cvss.vector) : '';
            const cvssVector = cvssVectorRaw ? escapeHtml(cvssVectorRaw) : '';
            const cvssBase = (cvss && typeof cvss.baseScore === 'number' && !Number.isNaN(cvss.baseScore)) ? cvss.baseScore : null;
            const cvssExploit = (cvss && typeof cvss.exploitability === 'number' && !Number.isNaN(cvss.exploitability)) ? cvss.exploitability : null;
            const cvssSeverityRaw = cvss && cvss.severity ? String(cvss.severity) : '';
            let cvssSeverity = cvssSeverityRaw ? escapeHtml(cvssSeverityRaw) : '';
            if (!cvssSeverity && cvssBase !== null) {
                try { cvssSeverity = escapeHtml(cvssSeverityFromScore(cvssBase)); } catch (_) { cvssSeverity = ''; }
            }
            const mits = Array.isArray(node.mitigations) ? node.mitigations : [];
            const refs = Array.isArray(node.references) ? node.references : [];
            const threatsList = Array.isArray((threatModel && threatModel.threats)) ? threatModel.threats : [];
            const byId = new Map(threatsList.map(t => [String(t.id), t]));
            const promotedThreat = node.promotedThreatId != null ? byId.get(String(node.promotedThreatId)) : null;
            const linkedThreat = (tree.threatId != null) ? byId.get(String(tree.threatId)) : null;
            const threatBadge = node.promotedThreatId ? '<span class="badge bg-danger ms-2">Threat</span>' : '';
            const safeId = (id) => String(id == null ? '' : id).replace(/[^a-zA-Z0-9_-]/g, '_');
            const switchId = `attackTreePromoteSwitch-${safeId(node.id || 'node')}`;
            const statusId = `${switchId}-status`;
            const isTrackedThreat = node.promotedThreatId != null;

            let html = '';
            const nodeIdText = esc(node.id || '');
            html += `<div class="mb-2"><span class="badge bg-secondary me-2">${type}</span><strong>${label}</strong>${threatBadge}</div>`;
            html += `<div class="small text-muted mb-2">Node ID: ${nodeIdText || '\u2014'}</div>`;
            html += `<div class="form-check form-switch mb-2">
                        <input class="form-check-input" type="checkbox" role="switch" id="${switchId}" ${isTrackedThreat ? 'checked' : ''}>
                        <label class="form-check-label" for="${switchId}">Track this node as a threat</label>
                    </div>`;
            const statusText = isTrackedThreat
                ? (promotedThreat
                    ? `Linked to threat <strong>${esc(promotedThreat.name || promotedThreat.id || 'Threat')}</strong>.`
                    : 'A threat entry is associated with this node.')
                : 'Use the switch above to create a tracked threat for this node.';
            html += `<div class="small ${isTrackedThreat ? '' : 'text-muted'} mb-2" id="${statusId}">${statusText}</div>`;
            if (promotedThreat) {
                html += `<div class="mb-2">` +
                        `<div class="fw-semibold">Threat Entry</div>` +
                        `<div>${esc(promotedThreat.name)}${promotedThreat.category ? ' <span class=\"badge bg-danger ms-1\">' + esc(promotedThreat.category) + '</span>' : ''}</div>` +
                        (promotedThreat.description ? `<div class="small text-muted mt-1">${esc(promotedThreat.description)}</div>` : '') +
                        `<div class="mt-2"><button type="button" class="btn btn-sm btn-outline-primary" data-role="open-threat" data-threat-id="${esc(promotedThreat.id)}">Open Threat Details</button></div>` +
                        `</div>`;
            } else {
                html += `<div class="mb-2 text-muted small">Not currently tracked as a standalone threat yet.</div>`;
            }
            if (linkedThreat && (!promotedThreat || String(linkedThreat.id) !== String(promotedThreat.id))) {
                html += `<div class="mb-2">` +
                        `<div class="fw-semibold">Attack Tree Linked Threat</div>` +
                        `<div>${esc(linkedThreat.name)}${linkedThreat.category ? ' <span class=\"badge bg-danger ms-1\">' + esc(linkedThreat.category) + '</span>' : ''}</div>` +
                        (linkedThreat.description ? `<div class="small text-muted mt-1">${esc(linkedThreat.description)}</div>` : '') +
                        `<div class="mt-2"><button type="button" class="btn btn-sm btn-outline-primary" data-role="open-threat" data-threat-id="${esc(linkedThreat.id)}">Open Threat Details</button></div>` +
                        `</div>`;
            }
            // Additional associations inferred per node
            if (Array.isArray(node.associatedThreatIds) && node.associatedThreatIds.length) {
                const items = node.associatedThreatIds
                    .map(id => byId.get(String(id)))
                    .filter(Boolean)
                    .map(t => `<li class=\"list-group-item d-flex justify-content-between align-items-center\">${esc(t.name)}${t.category ? ' <span class=\\\"badge bg-danger ms-1\\\">' + esc(t.category) + '</span>' : ''}<button type=\"button\" class=\"btn btn-sm btn-outline-primary ms-2\" data-threat-id=\"${esc(t.id)}\">Open</button></li>`)
                    .join('');
                if (items) {
                    html += `<div class=\"mb-2\"><div class=\"fw-semibold\">Other Associated Threats</div><ul class=\"list-group list-group-flush\">${items}</ul></div>`;
                }
            }
            if (notes) html += `<div class="mb-2">${notes}</div>`;
            if (editMode) {
                html += `<div class="mb-2"><button type="button" class="btn btn-sm btn-warning" id="editAttackTreeNodeBtn"><i class="bi bi-pencil-square me-1"></i>Edit Node</button></div>`;
            }
            if (cvssVector || cvssBase !== null || cvssExploit !== null || cvssSeverity) {
                const severityClass = (() => {
                    const sev = (cvssSeverityRaw || cvssSeverity || '').toLowerCase();
                    if (sev === 'critical' || sev === 'high') return 'badge bg-danger';
                    if (sev === 'medium') return 'badge bg-warning text-dark';
                    if (sev === 'low') return 'badge bg-success';
                    return 'badge bg-secondary';
                })();
                const badges = [];
                if (cvssBase !== null) badges.push(`<span class="badge bg-primary me-1">Score: ${cvssBase.toFixed(1)}</span>`);
                if (cvssExploit !== null) badges.push(`<span class="badge bg-secondary me-1">Exploitability: ${cvssExploit.toFixed(1)}</span>`);
                if (cvssSeverity) badges.push(`<span class="${severityClass}">${cvssSeverity}</span>`);
                html += `<div class="mb-2">` +
                    (badges.length ? badges.join('') : '') +
                    (cvssVector ? `<div class="small text-muted">Vector: ${cvssVector}</div>` : '') +
                    `</div>`;
            } else if (node && (node.likelihood || node.impact)) {
                const legacyLikelihood = escapeHtml(String(node.likelihood || ''));
                const legacyImpact = escapeHtml(String(node.impact || ''));
                if (legacyLikelihood || legacyImpact) {
                    html += `<div class="mb-2">` +
                        (legacyLikelihood ? `<span class="badge bg-info me-1">Likelihood: ${legacyLikelihood}</span>` : '') +
                        (legacyImpact ? `<span class="badge bg-warning text-dark">Impact: ${legacyImpact}</span>` : '') +
                        `</div>`;
                }
            }
            if (mits.length) {
                html += `<div class="mb-2"><div class="fw-semibold">Mitigations</div><ul class="list-group list-group-flush">` +
                    mits.map(m => {
                        const t = (m && (m.name || m.text || m.id)) || '';
                        const l = (m && m.level) ? ` <span class=\"badge bg-light text-dark ms-1\">${esc(m.level)}</span>` : '';
                        return `<li class="list-group-item">${esc(t)}${l}</li>`;
                    }).join('') + `</ul></div>`;
            }
            if (refs.length) {
                html += `<div class="mb-2"><div class="fw-semibold">References</div><ul class="list-group list-group-flush">` +
                    refs.map(r => {
                        const typ = esc(r.type || 'DOC');
                        const id = esc(r.id || '');
                        const title = esc(r.title || r.name || '');
                        const label = title ? `${id}: ${title}` : id;
                        const url = r.url ? ` <a href="${esc(r.url)}" target="_blank" rel="noopener">link</a>` : '';
                        return `<li class="list-group-item"><span class="badge bg-secondary me-2">${typ}</span>${label}${url}</li>`;
                    }).join('') + `</ul></div>`;
            }
            body.innerHTML = html;
            // Ensure panel is expanded and scrolled into view
            try {
                const card = document.getElementById('attackDetailsCardCollapse');
                if (card && window.bootstrap && window.bootstrap.Collapse) {
                    const c = window.bootstrap.Collapse.getOrCreateInstance(card, { toggle: false });
                    c.show();
                }
                body.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                const threatSwitch = document.getElementById(switchId);
                if (threatSwitch) {
                    threatSwitch.addEventListener('change', () => {
                        try {
                            if (threatSwitch.checked) {
                                ensurePromotedNodeThreat(tree, node);
                            } else {
                                removePromotedNodeThreat(tree, node);
                            }
                            // Rerender details and diagram to reflect updated threat linkage
                            showAttackTreeNodeDetails(tree, node);
                            const sel = attackTreeSelect && attackTreeSelect.value;
                            if (sel && getSelectedTreeById(sel) === tree && attackTreeTabViewer) {
                                renderAttackTreeDiagram(attackTreeTabViewer, tree);
                            }
                        } catch (_) {}
                    });
                }
                // Bind edit node button
                const enb = document.getElementById('editAttackTreeNodeBtn');
                if (enb && editMode) {
                    enb.addEventListener('click', () => {
                        try { openEditAttackTreeNode(tree, node); } catch (_) {}
                    });
                }
                // Bind open buttons for other associated threats
                Array.from(document.querySelectorAll('#attackTreeElementDetails button[data-threat-id]')).forEach(b => {
                    b.addEventListener('click', async (e) => {
                        const id = e.currentTarget.getAttribute('data-threat-id');
                        const t = (threatModel.threats || []).find(x => String(x.id) === String(id));
                        if (t) { try { await showThreatDetails(t); } catch (_) {} }
                    });
                });
            } catch (_) {}
        } catch (_) {}
    }

    function buildAttackTreeTitle(baseTitle, threatId) {
        const base = (typeof baseTitle === 'string' && baseTitle.trim()) ? baseTitle.trim().replace(/\s*\(\d+\)\s*$/, '') : 'Attack Tree';
        if (!threatId) return base;
        const existing = getAttackTreesArray(threatModel).filter(tr => tr && tr.threatId === threatId);
        const nextIndex = existing.length + 1;
        return nextIndex > 1 ? `${base} (${nextIndex})` : base;
    }

    function assignAttackTreeTitle(tree, threat) {
        if (!tree || typeof tree !== 'object') return;
        const threatId = threat && (threat.id || threat.threatId) ? String(threat.id || threat.threatId) : null;
        if (!threatId) {
            tree.title = (typeof tree.title === 'string' && tree.title.trim()) ? tree.title.trim() : 'Attack Tree';
            return;
        }
        tree.title = buildAttackTreeTitle(tree.title, threatId);
    }

    // Find existing attack tree for a threat
    function findAttackTreeForThreat(threat) {
        const tid = threat && (threat.id || threat.threatId);
        const trees = threatModel.attackTrees || [];
        return trees.find(tr => tr && (tr.threatId === tid));
    }

    async function generateOrShowAttackTree(threat, opts = {}) {
        let reviewerApi = (typeof window !== 'undefined' && window.__reviewer) ? window.__reviewer : null;
        let reviewRequest = null;
        try {
            const reuseExisting = !(opts && opts.forceNew);
            let tree = opts.tree || (reuseExisting && threat ? findAttackTreeForThreat(threat) : null);
            const container = opts.containerEl || attackTreeViewerContainer;
            if (!container) return;
            if (!tree && threat) {
                const controller = new AbortController();
                attackTreeAbortController = controller;
                if (llmAttackTreeCancelBtn) {
                    llmAttackTreeCancelBtn.classList.remove('d-none');
                    llmAttackTreeCancelBtn.disabled = false;
                }
                setAttackTreeStatus('Generating attack tree...', 'info');
                if (window.setWorkflowStage) {
                    try { window.setWorkflowStage('attack', 'idle'); } catch (_) {}
                }
                if (llmAttackTreeGenerateBtn) llmAttackTreeGenerateBtn.disabled = true;
                if (window.showGlobalProgress) {
                    window.showGlobalProgress({ context: 'attack-tree', title: 'Attack Trees', message: 'Generating attack tree...' });
                }

                try {
                    const fullModel = sanitizeModelForLlm(threatModel);
                    if (reviewerApi && typeof reviewerApi.preparePayload === 'function') {
                        reviewRequest = reviewerApi.preparePayload('attack', {
                            pendingMessage: 'Reviewer will evaluate the attack tree after generation completes.',
                        });
                    }
            const projectName = (typeof window !== 'undefined' && window.currentProjectName)
                ? String(window.currentProjectName).trim()
                : '';
            const payload = {
                threat: { id: threat.id, name: threat.name, category: threat.category, affectedComponents: threat.affectedComponents, affectedDataFlows: threat.affectedDataFlows, cwes: threat.cwes },
                model: fullModel
            };
            if (projectName) {
                payload.project = projectName;
            }
            if (reviewRequest) {
                payload.review = reviewRequest;
            }
            const resp = await fetch('/attack_tree/generate', {
                method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(payload),
                        signal: controller.signal,
                    });
                    const data = await resp.json();
                    if (!resp.ok) throw new Error(data.error || 'Failed to generate attack tree');
                    tree = data.attackTree;
                    assignAttackTreeTitle(tree, threat);
                    if (!Array.isArray(threatModel.attackTrees)) threatModel.attackTrees = [];
                    threatModel.attackTrees.push(tree);
                    markDirty();
                    threat.attackTreeId = tree.id;
                    try { ensureAttackTreeThreatsPresent(threatModel); } catch (_) {}
                    if (Array.isArray(data.newThreats) && data.newThreats.length) {
                        if (!Array.isArray(threatModel.threats)) threatModel.threats = [];
                        const byId = new Map(threatModel.threats.filter(t => t && t.id != null).map(t => [String(t.id), t]));
                        const normThreat = (t) => {
                            const o = Object.assign({}, t || {});
                            o.name = (o.name || o.title || 'Threat').toString();
                            o.category = (o.category || '').toString();
                            o.description = (o.description || '').toString();
                            if (!Array.isArray(o.affectedComponents)) o.affectedComponents = [];
                            if (!Array.isArray(o.affectedDataFlows)) o.affectedDataFlows = [];
                            if (Array.isArray(o.cwes)) {
                                o.cwes = o.cwes.map(c => {
                                    if (typeof c === 'string') return { id: c };
                                    const id = (c && (c.id || c.cwe || c.identifier)) || '';
                                    const title = c && (c.title || c.name);
                                    const url = c && c.url;
                                    return { id, title, url };
                                }).filter(c => c && c.id);
                            }
                            if (Array.isArray(o.mitigationProposals)) {
                                o.mitigationProposals = o.mitigationProposals.map(m => {
                                    if (typeof m === 'string') return { text: m, aiGenerated: true };
                                    const text = (m && (m.text || m.name || m.id)) || '';
                                    const level = m && m.level;
                                    return { text, level, aiGenerated: true };
                                }).filter(m => m.text);
                            }
                            o.aiGenerated = true;
                            if (!Array.isArray(o.labels)) o.labels = [];
                            if (!o.labels.includes('attacktree')) o.labels.push('attacktree');
                            return o;
                        };
                        data.newThreats.forEach(nt => {
                            if (!nt || nt.id == null) return;
                            const key = String(nt.id);
                            if (!byId.has(key)) {
                                const merged = normThreat(nt);
                                threatModel.threats.push(merged);
                                byId.set(key, nt);
                            }
                        });
                    }
                    try { associateAttackTreeNodesWithThreats(tree, threatModel); } catch (_) {}
                    try { populateThreatsTable(); } catch (_) {}
                    try { window.currentThreatModel = threatModel; } catch (_) {}
                    setAttackTreeStatus('Attack tree generated.', 'success');
                    if (window.setWorkflowStage) {
                        try { window.setWorkflowStage('attack', 'copy'); } catch (_) {}
                    }
                    if (reviewerApi && typeof reviewerApi.applySummary === 'function') {
                        reviewerApi.applySummary('attack', data.review, {
                            successMessage: 'Reviewer insights for this attack tree are ready below.',
                            emptyMessage: 'Reviewer completed without additional attack tree notes.',
                        });
                    }
                } catch (error) {
                    const aborted = error && error.name === 'AbortError';
                    if (aborted) {
                        setAttackTreeStatus('Attack tree generation cancelled.', 'warning');
                        if (window.setWorkflowStage) {
                            try { window.setWorkflowStage('attack', 'start'); } catch (_) {}
                        }
                        if (reviewerApi && reviewerApi.setStatus && reviewRequest && reviewRequest.enabled) {
                            reviewerApi.setStatus('attack', 'Reviewer request cancelled.', 'warning');
                        }
                        return null;
                    }
                    setAttackTreeStatus(error && error.message ? error.message : 'Failed to generate attack tree', 'danger');
                    if (window.setWorkflowStage) {
                        try { window.setWorkflowStage('attack', 'start'); } catch (_) {}
                    }
                    if (reviewerApi && reviewerApi.setStatus && reviewRequest && reviewRequest.enabled) {
                        reviewerApi.setStatus('attack', 'Reviewer improvements unavailable due to an error.', 'danger');
                    }
                    throw error;
                } finally {
                    attackTreeAbortController = null;
                    if (llmAttackTreeCancelBtn) {
                        llmAttackTreeCancelBtn.classList.add('d-none');
                        llmAttackTreeCancelBtn.disabled = true;
                    }
                    if (llmAttackTreeGenerateBtn) llmAttackTreeGenerateBtn.disabled = false;
                }
            }
            // Render tree
            // Respect the current view mode when rendering into the tab container
            if (container === attackTreeTabViewer) {
                renderAttackTreeInTab(tree);
            } else {
                // For modal or external containers, default to diagram rendering
                renderAttackTreeDiagram(container, tree);
            }
            if (!opts.containerEl && attackTreeModalLabel) {
                const t = tree && (tree.title || tree.id) ? (tree.title || tree.id) : 'Attack Tree';
                const tt = (threat && threat.name) ? ` \u2014 ${threat.name}` : '';
                attackTreeModalLabel.textContent = t + tt;
            }
            if (!opts.containerEl && attackTreeModal && attackTreeModal.show && opts.modal !== false) attackTreeModal.show();
            return tree;
        } catch (e) {
            alert('Attack tree error: ' + (e && e.message ? e.message : e));
            return null;
        }
    }

    // Handle guided attack tree add from main.js
    window.addEventListener('architecture:modified', (ev) => {
        try {
            const detail = (ev && ev.detail) || {};
            const model = detail.model;
            if (!model) return;
            disableRiskOverlay({ skipColorReset: true, skipRedraw: true });
            threatModel = model;
            migrateLegacyEmb3dThreats(threatModel);
            try { window.currentThreatModel = threatModel; } catch (_) {}
            if (network && network.destroy) {
                try { network.destroy(); } catch (_) {}
            }
            network = null;
            if (attackTreeNetwork && attackTreeNetwork.destroy) {
                try { attackTreeNetwork.destroy(); } catch (_) {}
            }
            attackTreeNetwork = null;
            trustBoundaries = [];
            nodes = new vis.DataSet();
            edges = new vis.DataSet();
            nodeMap = new Map();
            edgeMap = new Map();
            renderThreatModel();
            try { populateAttackTreeSelect(attackTreeSelect); } catch (_) {}
            try { populateKillChainSelect(killChainSelect); } catch (_) {}
            try { populateAttackTreeThreatSelect(llmAttackTreeThreatSelect); } catch (_) {}
            try { populateKillChainThreatSelect(llmKillChainThreatSelect); } catch (_) {}
            if (attackTreeSelect && attackTreeSelect.options && attackTreeSelect.options.length > 0) {
                if (!attackTreeSelect.value) attackTreeSelect.selectedIndex = 0;
                attackTreeSelect.dispatchEvent(new Event('change'));
            }
            if (killChainSelect && killChainSelect.options && killChainSelect.options.length > 0) {
                if (!killChainSelect.value) killChainSelect.selectedIndex = 0;
                killChainSelect.dispatchEvent(new Event('change'));
            }
            markDirty();
        } catch (error) {
            console.error('Failed to apply updated architecture:', error);
        }
    });

    window.addEventListener('attacktree:add', (ev) => {
        try {
            const d = (ev && ev.detail) || {};
            const tree = d.tree;
            const newThreats = Array.isArray(d.newThreats) ? d.newThreats : [];
            if (!tree || typeof tree !== 'object' || !tree.root) {
                alert('Invalid attack tree payload in guided mode.');
                return;
            }
            if (!Array.isArray(threatModel.attackTrees)) threatModel.attackTrees = [];
            // Avoid duplicate by id
            const exists = threatModel.attackTrees.find(t => t && t.id === tree.id);
            if (!exists) {
                assignAttackTreeTitle(tree, tree && tree.threatId ? { id: tree.threatId } : null);
                threatModel.attackTrees.push(tree);
                markDirty();
            }
            try { ensureAttackTreeThreatsPresent(threatModel); } catch (_) {}
            // Merge new threats as in generation path
            if (Array.isArray(newThreats) && newThreats.length) {
                if (!Array.isArray(threatModel.threats)) threatModel.threats = [];
                const byId = new Map(threatModel.threats.filter(t => t && t.id != null).map(t => [String(t.id), t]));
                const normThreat = (t) => {
                    const o = Object.assign({}, t || {});
                    o.name = (o.name || o.title || 'Threat').toString();
                    o.category = (o.category || '').toString();
                    o.description = (o.description || '').toString();
                    if (!Array.isArray(o.affectedComponents)) o.affectedComponents = [];
                    if (!Array.isArray(o.affectedDataFlows)) o.affectedDataFlows = [];
                    if (Array.isArray(o.cwes)) {
                        o.cwes = o.cwes.map(c => {
                            if (typeof c === 'string') return { id: c };
                            const id = (c && (c.id || c.cwe || c.identifier)) || '';
                            const title = c && (c.title || c.name);
                            const url = c && c.url;
                            return { id, title, url };
                        }).filter(c => c && c.id);
                    }
                    if (Array.isArray(o.mitigationProposals)) {
                        o.mitigationProposals = o.mitigationProposals.map(m => {
                            if (typeof m === 'string') return { text: m, aiGenerated: true };
                            const text = (m && (m.text || m.name || m.id)) || '';
                            const level = m && m.level;
                            return { text, level, aiGenerated: true };
                        }).filter(m => m.text);
                    }
                    o.aiGenerated = true;
                    if (!Array.isArray(o.labels)) o.labels = [];
                    if (!o.labels.includes('attacktree')) o.labels.push('attacktree');
                    return o;
                };
                newThreats.forEach(nt => {
                    if (!nt || nt.id == null) return;
                    const key = String(nt.id);
                    if (!byId.has(key)) {
                        const merged = normThreat(nt);
                        threatModel.threats.push(merged);
                        byId.set(key, merged);
                    }
                });
            }
            // Annotate nodes with associated threats from the (now updated) model
            try { associateAttackTreeNodesWithThreats(tree, threatModel); } catch (_) {}
            // Update UI: switch to Attack Trees tab, populate dropdown, select new tree, and render
            try {
                const tabBtn = document.getElementById('tab-attacktrees');
                if (tabBtn && window.bootstrap && window.bootstrap.Tab) {
                    const t = window.bootstrap.Tab.getOrCreateInstance(tabBtn);
                    t.show();
                }
            } catch (_) {}
            populateAttackTreeSelect(attackTreeSelect);
            if (attackTreeSelect && tree && tree.id) {
                attackTreeSelect.value = tree.id;
                attackTreeSelect.dispatchEvent(new Event('change'));
            }
            populateThreatsTable();

            populateAttackTreeThreatSelect(llmAttackTreeThreatSelect);
        } catch (e) {
            alert('Failed to add guided attack tree: ' + (e && e.message ? e.message : e));
        }
    });

    // Heuristic association between attack tree nodes and existing threats in the model.
    function associateAttackTreeNodesWithThreats(tree, model) {
        if (!tree || !tree.root || !model) return;
        const threats = Array.isArray(model.threats) ? model.threats : [];
        const compById = new Map((model.components || []).map(c => [String(c.id), c]));
        const minLen = 4;
        const toTokens = (s) => String(s || '').toLowerCase().split(/[^a-z0-9]+/).filter(x => x.length >= minLen);

        function matchThreats(text) {
            const tset = new Set();
            const tokens = toTokens(text);
            if (!tokens.length) return [];
            threats.forEach(t => {
                if (!t || t.id == null) return;
                const name = String(t.name || '').toLowerCase();
                if (name && tokens.some(tok => name.includes(tok))) {
                    tset.add(String(t.id));
                    return;
                }
                // Also try component names referenced by the threat
                const ac = Array.isArray(t.affectedComponents) ? t.affectedComponents : [];
                for (const cid of ac) {
                    const c = compById.get(String(cid)) || compById.get(String((cid || '').toString().replace('component-', '')));
                    if (c && String(c.name || '').toLowerCase() && tokens.some(tok => String(c.name).toLowerCase().includes(tok))) {
                        tset.add(String(t.id));
                        break;
                    }
                }
            });
            return Array.from(tset).slice(0, 3); // cap to 3 associations
        }

        function walk(n) {
            if (!n || typeof n !== 'object') return;
            const text = [n.label, n.notes].filter(Boolean).join(' ').toLowerCase();
            const assoc = matchThreats(text);
            if (assoc.length) n.associatedThreatIds = assoc;
            const children = Array.isArray(n.children) ? n.children : [];
            children.forEach(walk);
        }
        walk(tree.root);
    }

    async function generateKillChainForThreat(threat) {
        if (!threat) return null;
        const controller = new AbortController();
        killChainAbortController = controller;
        if (llmKillChainCancelBtn) {
            llmKillChainCancelBtn.classList.remove('d-none');
            llmKillChainCancelBtn.disabled = false;
        }
        if (llmKillChainGenerateBtn) llmKillChainGenerateBtn.disabled = true;
        setKillChainStatus('Generating cyber kill chain...', 'info');
        if (window.setWorkflowStage) {
            try { window.setWorkflowStage('kill', 'idle'); } catch (_) {}
        }
        let reviewerApi = (typeof window !== 'undefined' && window.__reviewer) ? window.__reviewer : null;
        let reviewRequest = null;
        try {
            if (window.showGlobalProgress) {
                window.showGlobalProgress({ context: 'kill-chain', title: 'Cyber Kill Chain', message: 'Generating cyber kill chain...' });
            }
            const modelCopy = sanitizeModelForLlm(threatModel);
            if (reviewerApi && typeof reviewerApi.preparePayload === 'function') {
                reviewRequest = reviewerApi.preparePayload('kill', {
                    pendingMessage: 'Reviewer will evaluate the kill chain after generation completes.',
                });
            }
            const projectName = (typeof window !== 'undefined' && window.currentProjectName)
                ? String(window.currentProjectName).trim()
                : '';
            const payload = {
                threat: { id: threat.id, name: threat.name, category: threat.category, description: threat.description, affectedComponents: threat.affectedComponents, affectedDataFlows: threat.affectedDataFlows, cwes: threat.cwes },
                model: modelCopy
            };
            if (projectName) {
                payload.project = projectName;
            }
            if (reviewRequest) {
                payload.review = reviewRequest;
            }
            const resp = await fetch('/kill_chain/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
                signal: controller.signal,
            });
            const data = await resp.json();
            if (!resp.ok) {
                throw new Error((data && data.error) ? data.error : 'Failed to generate kill chain');
            }
            const chain = (data && (data.killChain || data.kill_chain || data.chain)) || data;
            if (!chain || typeof chain !== 'object') {
                throw new Error('Kill chain response malformed.');
            }
            if (!Array.isArray(chain.stages) || chain.stages.length === 0) {
                throw new Error('Kill chain response missing stages.');
            }
            if (threat.id && !chain.threatId) {
                chain.threatId = threat.id;
            }
            if (!chain.id) {
                chain.id = `kc-${Math.random().toString(36).slice(2, 8)}`;
            }
            assignKillChainTitle(chain, threat);
            if (!Array.isArray(threatModel.killChains)) {
                threatModel.killChains = [];
            }
            const existingIndex = threatModel.killChains.findIndex(k => String(k.id) === String(chain.id));
            if (existingIndex !== -1) {
                threatModel.killChains[existingIndex] = chain;
            } else {
                threatModel.killChains.push(chain);
            }
            markDirty();
            populateKillChainSelect(killChainSelect);
            if (killChainSelect && chain.id) {
                killChainSelect.value = String(chain.id);
                killChainSelect.dispatchEvent(new Event('change'));
            } else if (chain) {
                renderKillChainInTab(chain);
            }
            try { populateKillChainThreatSelect(llmKillChainThreatSelect); } catch (_) {}
            setKillChainStatus('Cyber kill chain generated.', 'success');
            if (window.setWorkflowStage) {
                try { window.setWorkflowStage('kill', 'copy'); } catch (_) {}
            }
            if (reviewerApi && typeof reviewerApi.applySummary === 'function') {
                reviewerApi.applySummary('kill', data.review, {
                    successMessage: 'Reviewer insights for this kill chain are ready below.',
                    emptyMessage: 'Reviewer completed without additional kill chain notes.',
                });
            }
            return chain;
        } catch (error) {
            const aborted = error && error.name === 'AbortError';
            if (aborted) {
                setKillChainStatus('Kill chain generation cancelled.', 'warning');
                if (reviewerApi && reviewerApi.setStatus && reviewRequest && reviewRequest.enabled) {
                    reviewerApi.setStatus('kill', 'Reviewer request cancelled.', 'warning');
                }
            } else {
                setKillChainStatus(error && error.message ? error.message : 'Failed to generate kill chain', 'danger');
                if (reviewerApi && reviewerApi.setStatus && reviewRequest && reviewRequest.enabled) {
                    reviewerApi.setStatus('kill', 'Reviewer improvements unavailable due to an error.', 'danger');
                }
            }
            if (window.setWorkflowStage) {
                try { window.setWorkflowStage('kill', 'start'); } catch (_) {}
            }
            if (!aborted) throw error;
            return null;
    } finally {
        killChainAbortController = null;
        if (llmKillChainCancelBtn) {
            llmKillChainCancelBtn.classList.add('d-none');
            llmKillChainCancelBtn.disabled = true;
        }
        if (llmKillChainGenerateBtn) llmKillChainGenerateBtn.disabled = false;
    }
}

    // ---------------
    // Attack Trees Tab
    // ---------------
    function getAttackTreesArray(model) {
        if (!model || typeof model !== 'object') return [];
        let trees = model.attackTrees;
        if (Array.isArray(trees)) return trees;
        if (trees && typeof trees === 'object') {
            try { trees = Object.values(trees); } catch (_) { trees = []; }
            if (Array.isArray(trees)) return trees;
        }
        // Fallback: infer from threats that embed a single attackTree
        const out = [];
        const threats = Array.isArray(model.threats) ? model.threats : [];
        threats.forEach(t => {
            if (!t || typeof t !== 'object') return;
            const emb = t.attackTree || t.attack_tree || null;
            if (emb && typeof emb === 'object') {
                const tr = { ...emb };
                if (!tr.id) tr.id = 'atk-' + (t.id || Math.random().toString(36).slice(2,8));
                if (!tr.threatId && t.id) tr.threatId = t.id;
                if (tr.root && typeof tr.root === 'object') out.push(tr);
            }
        });
        return out;
    }

    function getAttackTreeById(id, model = null) {
        if (id == null) return null;
        const trees = getAttackTreesArray(model || threatModel);
        const normalized = normalizeGraphRefValue(id).trim();
        if (!normalized) return null;
        return trees.find(tree => tree && tree.id != null && String(tree.id) === normalized) || null;
    }

    function findAttackTreeByThreat(threatId, model = null) {
        if (threatId == null) return null;
        const trees = getAttackTreesArray(model || threatModel);
        const normalized = normalizeGraphRefValue(threatId).trim();
        if (!normalized) return null;
        return trees.find(tree => tree && tree.threatId != null && String(tree.threatId) === normalized) || null;
    }

    function getLlmAtkSeverity() {
        const ids = ['llmAtkSevAll','llmAtkSevCritical','llmAtkSevHigh','llmAtkSevMedium','llmAtkSevLow','llmAtkSevUnknown'];
        const map = { llmAtkSevAll:'all', llmAtkSevCritical:'critical', llmAtkSevHigh:'high', llmAtkSevMedium:'medium', llmAtkSevLow:'low', llmAtkSevUnknown:'unknown' };
        for (const id of ids) {
            const el = document.getElementById(id);
            if (el && el.getAttribute('data-active') === '1') return map[id];
        }
        return 'all';
    }
    function populateAttackTreeThreatSelect(selectEl) {
        if (!selectEl) return;
        const prev = selectEl.dataset ? (selectEl.dataset.selectedThreatId || attackTreeThreatSelectionId || selectEl.value) : (selectEl.value || '');
        while (selectEl.options && selectEl.options.length) selectEl.remove(0);
        const ths = (threatModel && Array.isArray(threatModel.threats)) ? threatModel.threats : [];
        const wanted = getLlmAtkSeverity();
        const filtered = ths.filter(t => {
            const sev = (((t.cvss || {}).severity) || '').toString().toLowerCase();
            if (wanted === 'all') return true;
            if (wanted === 'unknown') return !sev;
            return sev === wanted;
        });
        let hasPrev = false;
        filtered.forEach(t => {
            const opt = document.createElement('option');
            opt.value = t.id || t.name || '';
            const sev = (((t.cvss || {}).severity) || '').toString();
            const sevBadge = sev ? ` [${sev}]` : '';
            opt.textContent = (t.name || t.id || 'Threat') + (t.category ? ` - ${t.category}` : '') + sevBadge;
            selectEl.appendChild(opt);
            if (!hasPrev && prev && opt.value && String(opt.value) === String(prev)) hasPrev = true;
        });
        if (hasPrev) {
            selectEl.value = prev;
        }
        const active = selectEl && selectEl.value != null ? String(selectEl.value) : '';
        const fallback = prev != null ? String(prev) : '';
        const stored = active || fallback;
        if (selectEl.dataset) selectEl.dataset.selectedThreatId = stored;
        attackTreeThreatSelectionId = stored;
    }

    if (llmAttackTreeThreatSelect) {
        llmAttackTreeThreatSelect.addEventListener('change', () => {
            const active = llmAttackTreeThreatSelect.value != null ? String(llmAttackTreeThreatSelect.value) : '';
            if (llmAttackTreeThreatSelect.dataset) llmAttackTreeThreatSelect.dataset.selectedThreatId = active || attackTreeThreatSelectionId || '';
            if (active) attackTreeThreatSelectionId = active;
        });
    }

    function updateAtkFilterSeverityIcon(value) {
        try {
            const dot = document.getElementById('llmAtkFilterSeverityDot');
            if (!dot) return;
            const v = (value || '').toString().toLowerCase();
            const classes = ['sev-all','sev-unknown','sev-low','sev-medium','sev-high','sev-critical'];
            dot.classList.remove(...classes);
            if (v === 'critical') dot.classList.add('sev-critical');
            else if (v === 'high') dot.classList.add('sev-high');
            else if (v === 'medium') dot.classList.add('sev-medium');
            else if (v === 'low') dot.classList.add('sev-low');
            else if (v === 'unknown') dot.classList.add('sev-unknown');
            else dot.classList.add('sev-all');
        } catch (_) { /* ignore */ }
    }

    function populateAttackTreeSelect(selectEl) {
        // For Attack Trees tab: list existing trees
        if (!selectEl) return;
        while (selectEl.options && selectEl.options.length) selectEl.remove(0);
        const trees = getAttackTreesArray(threatModel);
        try { console.info('[AttackTrees] Populating dropdown with', trees.length, 'trees'); } catch (_) {}
        const byThreat = new Map(((threatModel && threatModel.threats) || []).map(t => [t.id, t]));
        trees.forEach(tr => {
            const opt = document.createElement('option');
            opt.value = tr.id || '';
            const tname = (tr.title || tr.id || 'Attack Tree');
            const ref = tr.threatId && byThreat.get(tr.threatId) ? ` \u2014 ${byThreat.get(tr.threatId).name}` : '';
            opt.textContent = tname + ref;
            selectEl.appendChild(opt);
        });
        // Update empty state UI
        if (trees.length === 0) {
            showAttackTreeEmptyState();
        }
        // Update count badge
        try {
            const badge = document.getElementById('attackTreeCount');
            if (badge) {
                if (trees.length > 0) {
                    badge.textContent = String(trees.length);
                    badge.classList.remove('d-none');
                } else {
                    badge.classList.add('d-none');
                }
            }
        } catch (_) { /* ignore */ }
    }

    function getSelectedThreatById(id) {
        return (threatModel && Array.isArray(threatModel.threats)) ? threatModel.threats.find(t => (t.id === id || (!t.id && (t.name === id)))) : null;
    }

    function getSelectedTreeById(id) {
        return (threatModel && Array.isArray(threatModel.attackTrees)) ? threatModel.attackTrees.find(tr => (tr.id === id)) : null;
    }

    function focusAttackTreeEditor(tree, opts = {}) {
        if (!tree) return;
        try {
            const tabBtn = document.getElementById('tab-attacktrees');
            if (tabBtn && window.bootstrap && window.bootstrap.Tab) {
                const t = window.bootstrap.Tab.getOrCreateInstance(tabBtn);
                t.show();
            }
        } catch (_) {}
        const ensureSelected = () => {
            if (!attackTreeSelect) return;
            const id = tree.id || '';
            if (id && String(attackTreeSelect.value) !== String(id)) {
                attackTreeSelect.value = id;
            }
            attackTreeSelect.dispatchEvent(new Event('change'));
        };
        try { ensureSelected(); } catch (_) {}
        setTimeout(() => { try { ensureSelected(); } catch (_) {} }, 75);
        try {
            const pane = document.getElementById('pane-attacktrees');
            if (pane) pane.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } catch (_) {}
        if (opts.openNodeEditor && editMode && tree.root) {
            setTimeout(() => {
                try { openEditAttackTreeNode(tree, tree.root); } catch (_) {}
            }, 150);
        }
    }

    function focusAttackTreeNodeById(treeId, nodeId, treeRef = null) {
        if (!treeId || !nodeId) return;
        const ensureFocus = () => {
            if (!attackTreeNetwork) return;
            let targetVisId = null;
            for (const [visId, entry] of attackTreeNodeIndex.entries()) {
                if (!entry || !entry.node) continue;
                if (String(entry.treeId) !== String(treeId)) continue;
                if (String(entry.node.id) === String(nodeId)) {
                    targetVisId = visId;
                    break;
                }
            }
            if (targetVisId) {
                try {
                    attackTreeNetwork.selectNodes([targetVisId]);
                    attackTreeNetwork.focus(targetVisId, { animation: { duration: 400, easingFunction: 'easeInOutQuad' }, scale: 1.1 });
                    const entry = attackTreeNodeIndex.get(targetVisId);
                    const treeObj = treeRef || getSelectedTreeById(treeId) || ((Array.isArray(threatModel && threatModel.attackTrees) ? threatModel.attackTrees : []).find(tr => String(tr.id) === String(treeId)) || null);
                    if (treeObj && entry && entry.node) {
                        showAttackTreeNodeDetails(treeObj, entry.node);
                    }
                } catch (_) {}
            }
        };
        setTimeout(ensureFocus, 200);
        setTimeout(ensureFocus, 600);
    }

    function openAttackTreeNodeFromThreat(threat) {
        if (!threat) return;
        const treeId = threat.attackTreeId;
        const nodeId = threat.attackTreeNodeId;
        if (!treeId || !nodeId) return;
        const trees = Array.isArray(threatModel && threatModel.attackTrees) ? threatModel.attackTrees : [];
        const tree = trees.find(tr => String(tr.id) === String(treeId));
        if (!tree) return;
        focusAttackTreeEditor(tree);
        setTimeout(() => { focusAttackTreeNodeById(tree.id || treeId, nodeId, tree); }, 250);
    }

    // No separate viewer button; inline renderer is used in the tab

    if (llmAttackTreeGenerateBtn) {
        llmAttackTreeGenerateBtn.addEventListener('click', async () => {
            try {
                const sel = llmAttackTreeThreatSelect && llmAttackTreeThreatSelect.value;
                const threat = getSelectedThreatById(sel);
                console.log('[AttackTree] Selected threat ID from dropdown:', sel);
                console.log('[AttackTree] Resolved threat object:', threat);
                if (!threat) {
                    alert('Select a threat from the current model first.');
                    return;
                }
                // If guided mode is enabled, start guided attack-tree-only flow
                try {
                    const guidedSwitch = document.getElementById('guidedModeSwitch');
                    const guidedOn = !!(guidedSwitch && guidedSwitch.checked);
                    if (guidedOn) {
                        // Ensure LLM panel Attack Trees tab is visible so controls are available
                        const descTabBtn = document.querySelector('#llmPanel [data-bs-target="#llmAtkTab"]');
                        if (descTabBtn && window.bootstrap && window.bootstrap.Tab) {
                            const t = window.bootstrap.Tab.getOrCreateInstance(descTabBtn);
                            t.show();
                        }
                        // Signal main.js to enter attackTreeOnly guided mode with selected threat
                        window.dispatchEvent(new CustomEvent('attacktree:guided:start', { detail: { threatId: threat.id, name: threat.name } }));
                        return;
                    }
                } catch (_) {}
                // Non-guided: Switch to Attack Trees tab and render in-pane now
                try {
                    const tabBtn = document.getElementById('tab-attacktrees');
                    if (tabBtn && window.bootstrap && window.bootstrap.Tab) {
                        const t = window.bootstrap.Tab.getOrCreateInstance(tabBtn);
                        t.show();
                    }
                } catch (_) {}
                const tree = await generateOrShowAttackTree(threat, { containerEl: attackTreeTabViewer, modal: false, forceNew: true });
                // Update tab dropdown to include/select the new tree
                populateAttackTreeSelect(attackTreeSelect);
                if (attackTreeSelect && tree && tree.id) {
                    attackTreeSelect.value = tree.id;
                    attackTreeSelect.dispatchEvent(new Event('change'));
                }
                // Refresh threats list/selector if new threats were added
                populateThreatsTable();

                // Restore the original selection without re-populating the dropdown
                if (llmAttackTreeThreatSelect && sel) {
                    llmAttackTreeThreatSelect.value = sel;
                }
            } catch (e) {
                alert('Attack tree error: ' + (e && e.message ? e.message : e));
            }
        });
    }

    if (llmAttackTreeCancelBtn) {
        llmAttackTreeCancelBtn.addEventListener('click', () => {
            if (attackTreeAbortController) {
                try { attackTreeAbortController.abort(); } catch (_) {}
            }
        });
    }

    // Criticality filter listener for LLM threat selection
    (function setupAtkTreeSeverityFilter() {
        try {
            const sevEl = document.getElementById('llmAtkFilterSeverity');
            if (sevEl) {
                // Initialize icon on load
                updateAtkFilterSeverityIcon(sevEl.value);
                sevEl.addEventListener('change', () => {
                    updateAtkFilterSeverityIcon(sevEl.value);
                    populateAttackTreeThreatSelect(llmAttackTreeThreatSelect);
                });
            }
        } catch (_) { /* ignore */ }
    })();

    // Warn before leaving or refreshing if there are unsaved changes
    try {
        window.addEventListener('beforeunload', (e) => {
            if (!isDirty) return;
            e.preventDefault();
            // Modern browsers ignore the string but require setting returnValue
            e.returnValue = 'You have unsaved changes. Leave this page?';
            return 'You have unsaved changes. Leave this page?';
        });
    } catch (_) {}

    // Render selected attack tree in tab on change
    if (attackTreeSelect) {
        attackTreeSelect.addEventListener('change', () => {
            const sel = attackTreeSelect && attackTreeSelect.value;
            try { console.info('[AttackTrees] Selected value:', sel); } catch (_) {}
            const tree = getSelectedTreeById(sel);
            if (tree && attackTreeTabViewer) {
                renderAttackTreeInTab(tree);
                try { console.info('[AttackTrees] Rendered tree:', tree && (tree.title || tree.id)); } catch (_) {}
            } else if (attackTreeTabViewer) {
                showAttackTreeEmptyState();
            }
        });
    }

    // Repopulate when the Attack Trees tab becomes visible (do not fetch from server to avoid losing unsaved trees)
    (function setupAttackTreeTabRefresh() {
        try {
            const tabBtn = document.getElementById('tab-attacktrees');
            if (tabBtn && window.bootstrap && window.bootstrap.Tab) {
                tabBtn.addEventListener('shown.bs.tab', () => {
                    try {
                        resetAttackTreeDetailsPanel();
                        resetElementDetailsPanel();
                    } catch (_) {}
                    // When Attack Trees tab is shown, show ATK details and hide Data Flow details
                    try {
                        const dfCard = (document.getElementById('elementDetails') || {}).closest && document.getElementById('elementDetails').closest('.card');
                        const atkCard = (document.getElementById('attackTreeElementDetails') || {}).closest && document.getElementById('attackTreeElementDetails').closest('.card');
                        if (dfCard) dfCard.classList.add('d-none');
                        if (atkCard) atkCard.classList.remove('d-none');
                    } catch (_) {}
                    moveDiagramStackTo(diagramHostPrimary || (diagramStack && diagramStack.parentElement));
                    setDiagramCardVisibility(diagramCardDataFlow, false);
                    setDiagramCardVisibility(diagramCardAttackTree, true);
                    refreshDiagramLayouts();
                    setSharedNetworkVisibility(false);
                    const prev = attackTreeSelect && attackTreeSelect.value;
                    populateAttackTreeSelect(attackTreeSelect);
                    if (attackTreeSelect && attackTreeSelect.options && attackTreeSelect.options.length > 0) {
                        if (prev && getSelectedTreeById(prev)) {
                            attackTreeSelect.value = prev;
                        } else if (!attackTreeSelect.value) {
                            attackTreeSelect.selectedIndex = 0;
                        }
                        attackTreeSelect.dispatchEvent(new Event('change'));
                        // If diagram mode, ensure the network fits after becoming visible
                        setTimeout(() => {
                            try {
                                if (attackTreeViewMode === 'diagram' && attackTreeNetwork && attackTreeNetwork.fit) {
                                    attackTreeNetwork.fit({ animation: { duration: 250, easingFunction: 'easeInOutQuad' } });
                                }
                            } catch (_) {}
                        }, 50);
                    }
                });
            }
        } catch (_) { /* ignore */ }
    })();

    // Repopulate when the Kill Chain tab becomes visible and render selection
    (function setupKillChainTabRefresh() {
        try {
            const tabBtn = document.getElementById('tab-killchain');
                if (tabBtn && window.bootstrap && window.bootstrap.Tab) {
                    tabBtn.addEventListener('shown.bs.tab', () => {
                        try {
                            resetElementDetailsPanel();
                            resetAttackTreeDetailsPanel();
                        } catch (_) {}
                        moveDiagramStackTo(diagramHostKillChain || (diagramStack && diagramStack.parentElement));
                        setDiagramCardVisibility(diagramCardDataFlow, true);
                        setDiagramCardVisibility(diagramCardAttackTree, true);
                        refreshDiagramLayouts();
                        setSharedNetworkVisibility(true);
                        try { populateKillChainSelect(killChainSelect); } catch (_) {}
                        if (killChainSelect && killChainSelect.options && killChainSelect.options.length > 0) {
                            if (!killChainSelect.value) killChainSelect.selectedIndex = 0;
                            killChainSelect.dispatchEvent(new Event('change'));
                    } else {
                        try { showKillChainEmptyState(); } catch (_) {}
                    }
                });
                tabBtn.addEventListener('hidden.bs.tab', () => {
                    try { stopKillChainAnimation(); } catch (_) {}
                });
            }
        } catch (_) { /* ignore */ }
    })();

    // When Architecture (main) tab is shown, show Data Flow details and hide Attack Tree details
    (function setupArchitectureTabDetailsToggle() {
        try {
            const archBtn = document.getElementById('tab-architecture');
            if (archBtn && window.bootstrap && window.bootstrap.Tab) {
                archBtn.addEventListener('shown.bs.tab', () => {
                    try {
                        resetElementDetailsPanel();
                        resetAttackTreeDetailsPanel();
                    } catch (_) {}
                    try {
                        const dfCard = (document.getElementById('elementDetails') || {}).closest && document.getElementById('elementDetails').closest('.card');
                        const atkCard = (document.getElementById('attackTreeElementDetails') || {}).closest && document.getElementById('attackTreeElementDetails').closest('.card');
                        if (dfCard) dfCard.classList.remove('d-none');
                        if (atkCard) atkCard.classList.add('d-none');
                    } catch (_) {}
                    moveDiagramStackTo(diagramHostPrimary || (diagramStack && diagramStack.parentElement));
                    setDiagramCardVisibility(diagramCardDataFlow, true);
                    setDiagramCardVisibility(diagramCardAttackTree, false);
                    refreshDiagramLayouts();
                    setSharedNetworkVisibility(true);
                });
            }
        } catch (_) { /* ignore */ }
    })();

    // Initialize details panel visibility for initial active tab (architecture by default)
    (function initDetailsPanelVisibility() {
        try {
            const dfCard = (document.getElementById('elementDetails') || {}).closest && document.getElementById('elementDetails').closest('.card');
            const atkCard = (document.getElementById('attackTreeElementDetails') || {}).closest && document.getElementById('attackTreeElementDetails').closest('.card');
            // Architecture tab is default active; show Data Flow, hide Attack Tree
            if (dfCard) dfCard.classList.remove('d-none');
            if (atkCard) atkCard.classList.add('d-none');
        } catch (_) {}
        setDiagramCardVisibility(diagramCardDataFlow, true);
        setDiagramCardVisibility(diagramCardAttackTree, false);
        moveDiagramStackTo(diagramHostPrimary || (diagramStack && diagramStack.parentElement));
        setSharedNetworkVisibility(true);
    })();

    function renderAttackTreeInTab(tree) {
        if (!attackTreeTabViewer || !tree) return;
        if (attackTreeViewMode === 'text') {
            const html = '<ul class="mb-0">' + renderAttackTreeHTML(tree.root) + '</ul>';
            attackTreeTabViewer.innerHTML = html;
        } else {
            renderAttackTreeDiagram(attackTreeTabViewer, tree);
        }
        // Keep toggle label synced to current mode
        try {
            if (attackTreeToggleViewBtn) {
                if (attackTreeViewMode === 'diagram') {
                    attackTreeToggleViewBtn.innerHTML = '<i class="bi bi-diagram-3 me-1"></i>Diagram View';
                } else {
                    attackTreeToggleViewBtn.innerHTML = '<i class="bi bi-list-ul me-1"></i>Text View';
                }
            }
        } catch (_) {}
    }

    // Kill Chain generate: build prompt for selected threat (guided or not)
    function getLlmKcSeverity() {
        const ids = ['llmKcSevAll','llmKcSevCritical','llmKcSevHigh','llmKcSevMedium','llmKcSevLow','llmKcSevUnknown'];
        const map = { llmKcSevAll:'all', llmKcSevCritical:'critical', llmKcSevHigh:'high', llmKcSevMedium:'medium', llmKcSevLow:'low', llmKcSevUnknown:'unknown' };
        for (const id of ids) {
            const el = document.getElementById(id);
            if (el && el.getAttribute('data-active') === '1') return map[id];
        }
        return 'all';
    }
    function buildKillChainThreatOptionKey(threat, index, usedKeys) {
        if (!threat || typeof threat !== 'object') return '';
        const parts = [];
        if (threat.id != null && threat.id !== '') parts.push(`id:${threat.id}`);
        if (threat.uuid != null && threat.uuid !== '') parts.push(`uuid:${threat.uuid}`);
        if (threat.externalId != null && threat.externalId !== '') parts.push(`external:${threat.externalId}`);
        if (parts.length === 0 && threat.name) parts.push(`name:${threat.name}`);
        if (parts.length === 0 && threat.title) parts.push(`title:${threat.title}`);
        if (parts.length === 0 && index != null && index >= 0) parts.push(`idx:${index}`);
        if (parts.length === 0) parts.push('idx:unknown');
        let baseKey = parts.join('|');
        let uniqueKey = baseKey;
        let counter = 1;
        while (usedKeys.has(uniqueKey)) {
            counter += 1;
            uniqueKey = `${baseKey}#${counter}`;
        }
        return uniqueKey;
    }

    function populateKillChainThreatSelect(sel) {
        try {
            if (!sel) return;
            const prev = sel.dataset ? (sel.dataset.selectedThreatKey || killChainThreatSelectionKey || sel.value) : (sel.value || '');
            const ths = (threatModel && Array.isArray(threatModel.threats)) ? threatModel.threats : [];
            sel.innerHTML = '';
            const wanted = getLlmKcSeverity();
            const filtered = ths.filter(t => {
                const sev = (((t.cvss || {}).severity) || '').toString().toLowerCase();
                if (wanted === 'all') return true;
                if (wanted === 'unknown') return !sev;
                return sev === wanted;
            });
            killChainThreatOptionMap.clear();
            const usedKeys = new Set();
            let hasPrev = false;
            filtered.forEach((t, filteredIndex) => {
                const opt = document.createElement('option');
                const originalIndex = ths.indexOf(t);
                const resolvedIndex = originalIndex >= 0 ? originalIndex : filteredIndex;
                const key = buildKillChainThreatOptionKey(t, resolvedIndex, usedKeys);
                usedKeys.add(key);
                opt.value = key;
                opt.textContent = (t.name || t.id || 'Threat') + (t.category ? ` - ${t.category}` : '');
                sel.appendChild(opt);
                killChainThreatOptionMap.set(opt.value, t);
                if (!hasPrev && prev && opt.value && String(opt.value) === String(prev)) hasPrev = true;
            });
            if (hasPrev) {
                sel.value = prev;
            } else if (prev && killChainThreatOptionMap.has(String(prev))) {
                sel.value = prev;
            }
            if (!sel.value && sel.options && sel.options.length > 0) {
                sel.selectedIndex = 0;
            }
            const activeKey = sel.value != null ? String(sel.value) : '';
            if (sel.dataset) sel.dataset.selectedThreatKey = activeKey;
            killChainThreatSelectionKey = activeKey;
        } catch (_) {}
    }

    if (llmKillChainThreatSelect) {
        llmKillChainThreatSelect.addEventListener('change', () => {
            const activeKey = llmKillChainThreatSelect.value != null ? String(llmKillChainThreatSelect.value) : '';
            if (llmKillChainThreatSelect.dataset) llmKillChainThreatSelect.dataset.selectedThreatKey = activeKey;
            killChainThreatSelectionKey = activeKey;
        });
    }

    function resolveKillChainThreatByKey(key) {
        if (!key) return null;
        if (killChainThreatOptionMap.has(key)) return killChainThreatOptionMap.get(key);
        const threats = (threatModel && Array.isArray(threatModel.threats)) ? threatModel.threats : [];
        if (!key.includes(':')) {
            return threats.find(x => String(x.id) === String(key) || String(x.name) === String(key));
        }
        const [prefix, rawValue = ''] = key.split(':', 2);
        const value = rawValue.replace(/#\d+$/, '');
        if (prefix === 'id') return threats.find(x => String(x.id) === value);
        if (prefix === 'uuid') return threats.find(x => String(x.uuid) === value);
        if (prefix === 'external') return threats.find(x => String(x.externalId) === value || String(x.external_id) === value);
        if (prefix === 'name') return threats.find(x => String(x.name) === value);
        if (prefix === 'title') return threats.find(x => String(x.title) === value);
        if (prefix === 'idx') {
            const idx = Number.parseInt(value, 10);
            if (Number.isInteger(idx) && idx >= 0 && idx < threats.length) return threats[idx];
            return null;
        }
        return threats.find(x => String(x.id) === value || String(x.name) === value);
    }
    if (llmKillChainGenerateBtn) {
        llmKillChainGenerateBtn.addEventListener('click', async () => {
            try {
                const selectedKey = llmKillChainThreatSelect ? String(llmKillChainThreatSelect.value || '') : '';
                const th = resolveKillChainThreatByKey(selectedKey) || resolveKillChainThreatByKey(killChainThreatSelectionKey);
                if (!th) { alert('Select a threat or scope first.'); return; }
                // Ensure KC tab in LLM is visible
                try {
                    const kcTabBtn = document.querySelector('#llmPanel [data-bs-target="#llmKcTab"]');
                    if (kcTabBtn && window.bootstrap && window.bootstrap.Tab) {
                        const t = window.bootstrap.Tab.getOrCreateInstance(kcTabBtn);
                        t.show();
                    }
                } catch (_) {}
                // If guided mode is on, start guided-only KC flow
                try {
                    const guidedOn = !!((document.getElementById('guidedModeSwitchKC')||{}).checked || (document.getElementById('guidedModeSwitch')||{}).checked);
                    if (guidedOn) {
                        window.dispatchEvent(new CustomEvent('killchain:guided:start', { detail: { threatId: th.id, name: th.name } }));
                        const copyBtn = document.getElementById('copyPromptBtnKC');
                        if (copyBtn) copyBtn.setAttribute('data-threat-id', th.id || th.name || '');
                        return;
                    }
                    const copyBtn = document.getElementById('copyPromptBtnKC');
                    if (copyBtn) {
                        copyBtn.setAttribute('data-threat-id', th.id || th.name || '');
                    }
                    await generateKillChainForThreat(th);
                } catch (_) {}
            } catch (e) {
                alert('Kill Chain generate error: ' + (e && e.message ? e.message : e));
            }
        });
    }

    if (llmKillChainCancelBtn) {
        llmKillChainCancelBtn.addEventListener('click', () => {
            if (killChainAbortController) {
                try { killChainAbortController.abort(); } catch (_) {}
            }
        });
    }

    // Chip click handlers for LLM Attack Tree severity
    (function setupLlmAtkSeverityChips(){
        const ids = ['llmAtkSevAll','llmAtkSevCritical','llmAtkSevHigh','llmAtkSevMedium','llmAtkSevLow','llmAtkSevUnknown'];
        ids.forEach(id => {
            const el = document.getElementById(id);
            if (!el) return;
            el.addEventListener('click', () => {
                ids.forEach(i2 => {
                    const e2 = document.getElementById(i2);
                    if (!e2) return;
                    const on = (i2 === id);
                    e2.setAttribute('data-active', on ? '1' : '0');
                    e2.classList.toggle('opacity-50', !on);
                });
                try { populateAttackTreeThreatSelect(llmAttackTreeThreatSelect); } catch(_) {}
            });
        });
    })();

    // Chip click handlers for LLM Kill Chain severity
    (function setupLlmKcSeverityChips(){
        const ids = ['llmKcSevAll','llmKcSevCritical','llmKcSevHigh','llmKcSevMedium','llmKcSevLow','llmKcSevUnknown'];
        ids.forEach(id => {
            const el = document.getElementById(id);
            if (!el) return;
            el.addEventListener('click', () => {
                ids.forEach(i2 => {
                    const e2 = document.getElementById(i2);
                    if (!e2) return;
                    const on = (i2 === id);
                    e2.setAttribute('data-active', on ? '1' : '0');
                    e2.classList.toggle('opacity-50', !on);
                });
                try { populateKillChainThreatSelect(llmKillChainThreatSelect); } catch(_) {}
            });
        });
    })();

    // Refresh KC threat selector when KC tab is shown in LLM panel
    (function setupKcThreatSelectRefresh(){
        try {
            const kcTabBtn = document.querySelector('#llmPanel [data-bs-target="#llmKcTab"]');
            if (kcTabBtn && window.bootstrap && window.bootstrap.Tab) {
                kcTabBtn.addEventListener('shown.bs.tab', () => {
                    try { populateKillChainThreatSelect(llmKillChainThreatSelect); } catch(_) {}
                });
            }
        } catch (_) {}
    })();

    // Kill Chain support
    function getKillChainsArray(model) {
        if (!model) return [];
        const kc = model.killChains;
        if (Array.isArray(kc)) return kc;
        if (kc && typeof kc === 'object' && Array.isArray(kc.items)) return kc.items;
        return [];
    }

    function buildKillChainTitle(baseTitle, threatId) {
        const base = (typeof baseTitle === 'string' && baseTitle.trim()) ? baseTitle.trim().replace(/\s*\(\d+\)\s*$/, '') : 'Kill Chain';
        if (!threatId) return base;
        const existing = getKillChainsArray(threatModel).filter(k => k && k.threatId === threatId);
        const nextIndex = existing.length + 1;
        return nextIndex > 1 ? `${base} (${nextIndex})` : base;
    }

    function assignKillChainTitle(chain, threat) {
        if (!chain || typeof chain !== 'object') return;
        const threatId = threat && (threat.id || threat.threatId) ? String(threat.id || threat.threatId) : (chain && chain.threatId ? String(chain.threatId) : null);
        if (!threatId) {
            chain.title = (typeof chain.title === 'string' && chain.title.trim()) ? chain.title.trim() : (chain.name || 'Kill Chain');
            return;
        }
        const base = chain.title || chain.name || 'Kill Chain';
        chain.title = buildKillChainTitle(base, threatId);
    }

    function populateKillChainSelect(sel) {
        try {
            if (!sel) return;
            const previousValue = sel.value != null ? String(sel.value) : '';
            const arr = getKillChainsArray(threatModel);
            sel.innerHTML = '';
            if (!arr || arr.length === 0) {
                const opt = document.createElement('option'); opt.textContent = 'No kill chains yet'; opt.value = ''; sel.appendChild(opt);
                showKillChainEmptyState();
                const badge = document.getElementById('killChainCount'); if (badge) { badge.classList.add('d-none'); }
                return;
            }
            arr.forEach((kc, idx) => {
                const opt = document.createElement('option');
                const name = (kc && (kc.title || kc.name || kc.id)) || ('Kill Chain #' + (idx+1));
                opt.textContent = name;
                opt.value = kc.id || String(idx+1);
                sel.appendChild(opt);
            });
            if (previousValue) {
                const restored = Array.from(sel.options || [])
                    .some(option => {
                        if (String(option.value) === previousValue) {
                            sel.value = previousValue;
                            return true;
                        }
                        return false;
                    });
                if (!restored && sel.options && sel.options.length > 0) {
                    sel.selectedIndex = 0;
                }
            } else if (sel.options && sel.options.length > 0) {
                sel.selectedIndex = 0;
            }
            const badge = document.getElementById('killChainCount');
            if (badge) { badge.classList.toggle('d-none', !(arr && arr.length)); badge.textContent = String(arr.length || 0); }
        } catch (_) {}
    }

    function showKillChainEmptyState() {
        if (!killChainTabViewer) return;
        stopKillChainAnimation();
        killChainTabViewer.innerHTML = '<div class="text-muted">No kill chain to display.</div>';
        if (killChainPlayPauseBtn) {
            killChainPlayPauseBtn.disabled = true;
            killChainPlayPauseBtn.setAttribute('aria-disabled', 'true');
            killChainPlayPauseBtn.setAttribute('aria-pressed', 'false');
            const icon = killChainPlayPauseBtn.querySelector('i');
            const label = killChainPlayPauseBtn.querySelector('span[data-label]');
            if (icon) icon.className = 'bi bi-play-fill me-1';
            if (label) label.textContent = 'Play';
            killChainPlayPauseBtn.classList.remove('btn-primary');
            killChainPlayPauseBtn.classList.add('btn-outline-primary');
        }
        if (killChainPlaybackStatus) {
            killChainPlaybackStatus.textContent = 'Select a kill chain to begin animation.';
        }
    }

    const KILL_CHAIN_ANIMATION_DEFAULT_DELAY = 3500;
    const KILL_CHAIN_ANIMATION_MIN_DELAY = 500;
    const KILL_CHAIN_PLAYBACK_DEFAULT_STATUS = 'Press play or select a stage card to explore the kill chain.';

    const killChainAnimationContext = {
        chainId: null,
        chainThreatId: null,
        chainThreatIds: [],
        chainThreatNames: [],
        chainAttackTreeId: null,
        stages: [],
        currentIndex: -1,
        isPlaying: false,
        timeoutId: null,
        delayMs: KILL_CHAIN_ANIMATION_DEFAULT_DELAY,
        speedMultiplier: 1,
        highlightedNodes: new Map(),
        highlightedEdges: new Map(),
        controlEl: null,
        statusEl: null,
        stageElements: [],
        progressEl: null,
        progressLabelEl: null,
        attackTreeStageAssignments: new WeakMap(),
        lastFocusSignature: null,
        lastFocusPosition: null,
        lastFocusScale: null,
    };

    function ensureArray(value) {
        if (Array.isArray(value)) return value;
        if (value == null) return [];
        return [value];
    }

    function normalizeGraphRefValue(value) {
        if (value == null) return '';
        if (typeof value === 'object') {
            if (value.id != null) return String(value.id);
            if (value.value != null) return String(value.value);
        }
        return String(value);
    }

    function normalizeComponentGraphId(value) {
        const raw = normalizeGraphRefValue(value).trim();
        if (!raw) return null;
        if (raw.startsWith('component-') || raw.startsWith('asset-')) return raw;
        return `component-${raw}`;
    }

    function normalizeAssetGraphId(value) {
        const raw = normalizeGraphRefValue(value).trim();
        if (!raw) return null;
        if (raw.startsWith('asset-')) return raw;
        return `asset-${raw}`;
    }

    function normalizeDataFlowGraphId(value) {
        const raw = normalizeGraphRefValue(value).trim();
        if (!raw) return null;
        if (raw.startsWith('flow-')) return raw;
        return `flow-${raw}`;
    }

    function buildThreatGraphRefs(threat) {
        const refs = { components: [], assets: [], dataFlows: [] };
        if (!threat || typeof threat !== 'object') return refs;

        const componentSet = new Set();
        ensureArray(threat.affectedComponents).forEach((componentId) => {
            const normalized = normalizeComponentGraphId(componentId);
            if (normalized && !componentSet.has(normalized)) {
                componentSet.add(normalized);
                refs.components.push(normalized);
            }
        });

        const flowSet = new Set();
        ensureArray(threat.affectedDataFlows).forEach((flowId) => {
            const normalized = normalizeDataFlowGraphId(flowId);
            if (normalized && !flowSet.has(normalized)) {
                flowSet.add(normalized);
                refs.dataFlows.push(normalized);
            }
        });

        const assetSet = new Set();
        const addAssetRef = (value) => {
            const normalized = normalizeAssetGraphId(value);
            if (normalized && !assetSet.has(normalized)) {
                assetSet.add(normalized);
                refs.assets.push(normalized);
            }
        };

        ensureArray(threat.affectedAssets).forEach(addAssetRef);
        ensureArray(threat.endangeredAssets).forEach(addAssetRef);
        const endangeredAssets = getThreatEndangeredAssets(threat);
        endangeredAssets.forEach(asset => {
            if (asset && asset.id != null) {
                addAssetRef({ id: asset.id });
            }
        });

        return refs;
    }

    function extractKillChainGraphRefs(stage) {
        const refs = { components: [], assets: [], dataFlows: [] };
        if (!stage || typeof stage !== 'object') return refs;
        const graphRefs = (stage.graphRefs && typeof stage.graphRefs === 'object') ? stage.graphRefs : {};
        const componentSet = new Set();
        const assetSet = new Set();
        const flowSet = new Set();

        [graphRefs.components, graphRefs.componentIds, stage.components, stage.affectedComponents]
            .forEach(list => {
                ensureArray(list).forEach(item => {
                    const normalized = normalizeComponentGraphId(item);
                    if (normalized && !componentSet.has(normalized)) {
                        componentSet.add(normalized);
                        refs.components.push(normalized);
                    }
                });
            });

        [graphRefs.assets, stage.assets, stage.affectedAssets]
            .forEach(list => {
                ensureArray(list).forEach(item => {
                    const normalized = normalizeAssetGraphId(item);
                    if (normalized && !assetSet.has(normalized)) {
                        assetSet.add(normalized);
                        refs.assets.push(normalized);
                    }
                });
            });

        [graphRefs.dataFlows, graphRefs.flows, stage.dataFlows, stage.affectedDataFlows]
            .forEach(list => {
                ensureArray(list).forEach(item => {
                    const normalized = normalizeDataFlowGraphId(item);
                    if (normalized && !flowSet.has(normalized)) {
                        flowSet.add(normalized);
                        refs.dataFlows.push(normalized);
                    }
                });
            });

        return refs;
    }

    function extractKillChainAttackTreeRefs(stage, defaultThreatId = null) {
        const refs = {
            treeCandidates: [],
            nodeIds: [],
            nodeLabels: [],
            treeId: '',
            threatId: defaultThreatId != null ? normalizeGraphRefValue(defaultThreatId) : '',
            threatNames: [],
        };
        if (!stage || typeof stage !== 'object') return refs;
        const graphRefs = (stage.graphRefs && typeof stage.graphRefs === 'object') ? stage.graphRefs : {};

        const addTreeCandidate = (value) => {
            const normalized = normalizeGraphRefValue(value).trim();
            if (!normalized) return;
            if (!refs.treeCandidates.includes(normalized)) refs.treeCandidates.push(normalized);
        };

        [
            stage.attackTreeId,
            stage.attack_tree_id,
            stage.attackTreeID,
            stage.killChainAttackTreeId,
            stage.attackTree && stage.attackTree.id,
            stage.attackTree && stage.attackTree.treeId,
            graphRefs.attackTreeId,
            graphRefs.attack_tree_id,
            graphRefs.attackTree && graphRefs.attackTree.id,
            graphRefs.attackTree && graphRefs.attackTree.treeId,
        ].forEach(addTreeCandidate);

        const addNodeId = (value) => {
            const normalized = normalizeGraphRefValue(value).trim();
            if (!normalized) return;
            if (!refs.nodeIds.includes(normalized)) refs.nodeIds.push(normalized);
        };

        [
            stage.attackTreeNodes,
            stage.attackTreeNodeIds,
            stage.attack_tree_nodes,
            stage.attack_tree_node_ids,
            stage.attackTreePathNodes,
            graphRefs.attackTreeNodes,
            graphRefs.attackTreeNodeIds,
            graphRefs.attackTree && graphRefs.attackTree.nodes,
            graphRefs.attackTree && graphRefs.attackTree.nodeIds,
        ].forEach(list => { ensureArray(list).forEach(addNodeId); });

        const labelSet = new Set();
        const addLabel = (value) => {
            if (value == null) return;
            if (typeof value === 'string') {
                const trimmed = value.trim();
                if (trimmed) labelSet.add(trimmed);
            } else if (typeof value === 'object') {
                if (value.label) {
                    const trimmed = String(value.label).trim();
                    if (trimmed) labelSet.add(trimmed);
                } else if (value.name) {
                    const trimmed = String(value.name).trim();
                    if (trimmed) labelSet.add(trimmed);
                }
            }
        };

        [
            stage.attackTreeLabels,
            stage.attackTreeNodeLabels,
            stage.attack_tree_labels,
            stage.attack_tree_node_labels,
            graphRefs.attackTreeLabels,
            graphRefs.attackTreeNodeLabels,
        ].forEach(list => { ensureArray(list).forEach(addLabel); });

        const parsePath = (value) => {
            if (!value) return;
            if (typeof value === 'string') {
                value.split(/>|->|\u2192|\u203a|\//).map(part => part.trim()).filter(Boolean).forEach(addLabel);
            } else if (Array.isArray(value)) {
                value.forEach(parsePath);
            }
        };
        parsePath(stage.attackTreePath);
        parsePath(graphRefs.attackTreePath);

        refs.nodeLabels = Array.from(labelSet);

        const threatNameSet = new Set();
        const addThreatName = (value) => {
            if (!value) return;
            if (typeof value === 'string') {
                const trimmed = value.trim();
                if (trimmed) threatNameSet.add(trimmed);
            } else if (typeof value === 'object') {
                if (value.name) addThreatName(value.name);
                if (value.title) addThreatName(value.title);
                if (value.label) addThreatName(value.label);
            }
        };

        if (!refs.threatId) {
            if (stage.threatId != null) refs.threatId = normalizeGraphRefValue(stage.threatId);
            else if (stage.threat && stage.threat.id != null) refs.threatId = normalizeGraphRefValue(stage.threat.id);
            else if (graphRefs.threatId != null) refs.threatId = normalizeGraphRefValue(graphRefs.threatId);
        }

        [
            stage.threatName,
            stage.threatTitle,
            stage.rootThreat,
            stage.threat && stage.threat.name,
            stage.threat && stage.threat.title,
            graphRefs.threatName,
            graphRefs.threatTitle,
            graphRefs.threat && graphRefs.threat.name,
            graphRefs.threat && graphRefs.threat.title,
        ].forEach(addThreatName);

        ensureArray(stage.threatNames).forEach(addThreatName);
        ensureArray(graphRefs.threatNames).forEach(addThreatName);
        if (stage.threat) addThreatName(stage.threat);
        if (graphRefs.threat) addThreatName(graphRefs.threat);

        refs.threatNames = Array.from(threatNameSet);
        if (refs.treeCandidates.length && !refs.treeId) {
            refs.treeId = refs.treeCandidates[0];
        }
        return refs;
    }

    function normalizeThreatNameKey(value) {
        if (value == null) return '';
        if (typeof value === 'object') {
            if (value.name) return normalizeThreatNameKey(value.name);
            if (value.title) return normalizeThreatNameKey(value.title);
            if (value.label) return normalizeThreatNameKey(value.label);
        }
        return String(value).trim().toLowerCase();
    }

    function collectThreatNameCandidates(threat) {
        const names = new Set();
        if (!threat || typeof threat !== 'object') return names;
        const add = (value) => {
            const normalized = normalizeThreatNameKey(value);
            if (normalized) names.add(normalized);
        };
        [
            threat.name,
            threat.title,
            threat.shortName,
            threat.displayName,
            threat.threatName,
        ].forEach(add);
        ensureArray(threat.aliases).forEach(add);
        return names;
    }

    function collectAttackTreeNameCandidates(tree) {
        const names = new Set();
        if (!tree || typeof tree !== 'object') return names;
        const add = (value) => {
            const normalized = normalizeThreatNameKey(value);
            if (normalized) names.add(normalized);
        };
        [
            tree.title,
            tree.name,
            tree.threatName,
            tree.threatTitle,
            tree.root && tree.root.label,
            tree.root && tree.root.name,
        ].forEach(add);
        if (tree.threat && typeof tree.threat === 'object') {
            add(tree.threat.name);
            add(tree.threat.title);
            add(tree.threat.label);
        }
        if (tree.threatId != null) {
            const related = getThreatById(tree.threatId);
            collectThreatNameCandidates(related).forEach(name => names.add(name));
        }
        return names;
    }

    function collectKillChainThreatContext(chain, threat) {
        const ids = new Set();
        const names = new Set();
        const addId = (value) => {
            const normalized = normalizeGraphRefValue(value).trim();
            if (normalized) ids.add(normalized);
        };
        const addName = (value) => {
            if (!value) return;
            if (typeof value === 'string') {
                const trimmed = value.trim();
                if (trimmed) names.add(trimmed);
            } else if (typeof value === 'object') {
                if (value.name) addName(value.name);
                if (value.title) addName(value.title);
                if (value.label) addName(value.label);
            }
        };

        if (chain && typeof chain === 'object') {
            addId(chain.threatId);
            addId(chain.rootThreatId);
            addId(chain.rootThreat && chain.rootThreat.id);
            if (chain.threat && typeof chain.threat === 'object') {
                addId(chain.threat.id);
                addId(chain.threat.threatId);
                addId(chain.threat.uuid);
                addId(chain.threat.externalId);
            }
            [
                chain.threatName,
                chain.threatTitle,
                chain.rootThreat,
                chain.rootThreatName,
                chain.rootThreatTitle,
                chain.threat && chain.threat.name,
                chain.threat && chain.threat.title,
            ].forEach(addName);
            ensureArray(chain.threatNames).forEach(addName);
        }

        if (threat && typeof threat === 'object') {
            addId(threat.id);
            addId(threat.threatId);
            addId(threat.uuid);
            addId(threat.externalId);
            [
                threat.name,
                threat.title,
                threat.shortName,
                threat.displayName,
            ].forEach(addName);
            ensureArray(threat.aliases).forEach(addName);
        }

        return {
            ids: Array.from(ids),
            names: Array.from(names),
        };
    }

    function buildAttackTreeParentMap(tree) {
        const parents = new Map();
        if (!tree || !tree.root) return parents;
        (function walk(node, parentId) {
            if (!node || typeof node !== 'object') return;
            if (node.id != null) parents.set(String(node.id), parentId != null ? String(parentId) : null);
            ensureArray(node.children).forEach(child => walk(child, node.id != null ? node.id : parentId));
        })(tree.root, null);
        return parents;
    }

    function collectAttackTreeNodeIdsByLabels(tree, labels) {
        const ids = new Set();
        if (!tree || !tree.root || !labels || labels.size === 0) return ids;
        (function walk(node) {
            if (!node || typeof node !== 'object') return;
            const label = (node.label || '').toString().toLowerCase();
            labels.forEach(target => {
                if (target && label.includes(target)) {
                    if (node.id != null) ids.add(String(node.id));
                }
            });
            ensureArray(node.children).forEach(walk);
        })(tree.root);
        return ids;
    }

    const TOKEN_STOP_WORDS = new Set([
        'the', 'and', 'for', 'with', 'from', 'that', 'this', 'into', 'onto', 'over', 'under', 'while', 'when', 'where',
        'which', 'shall', 'will', 'would', 'could', 'should', 'their', 'there', 'have', 'has', 'had', 'been', 'being',
        'able', 'using', 'used', 'such', 'also', 'via', 'through', 'without', 'within', 'between', 'against', 'among',
        'after', 'before', 'during', 'per', 'each', 'other', 'more', 'most', 'least', 'some', 'many', 'very', 'every',
        'ensure', 'ensures', 'ensuring', 'enable', 'enables', 'enabling', 'allow', 'allows', 'allowing', 'prevent',
        'prevents', 'preventing', 'maintain', 'maintains', 'maintaining'
    ]);

    function addTokensToSet(targetSet, value) {
        if (!targetSet || value == null) return;
        if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
            const text = String(value).toLowerCase();
            text.split(/[^a-z0-9]+/).forEach((token) => {
                if (!token) return;
                if (token.length < 3) return;
                if (TOKEN_STOP_WORDS.has(token)) return;
                targetSet.add(token);
            });
        } else if (Array.isArray(value)) {
            value.forEach(item => addTokensToSet(targetSet, item));
        } else if (typeof value === 'object') {
            addTokensToSet(targetSet, value.label);
            addTokensToSet(targetSet, value.name);
            addTokensToSet(targetSet, value.title);
            addTokensToSet(targetSet, value.description);
            addTokensToSet(targetSet, value.summary);
            addTokensToSet(targetSet, value.notes);
            addTokensToSet(targetSet, value.value);
            addTokensToSet(targetSet, value.text);
        }
    }

    function collectKillChainStageTokens(stage) {
        const tokens = new Set();
        if (!stage || typeof stage !== 'object') return tokens;
        const add = (value) => addTokensToSet(tokens, value);
        add(stage.name);
        add(stage.description);
        add(stage.notApplicableReason);
        add(stage.confidence);
        add(stage.effects);
        add(stage.detections);
        add(stage.mitigations);
        add(stage.preconditions);
        add(stage.postconditions);
        add(stage.attckTechniques);
        add(stage.techniques);
        add(stage.actions);
        add(stage.steps);
        add(stage.requirements);
        add(stage.conditions);
        if (stage.graphRefs && typeof stage.graphRefs === 'object') {
            add(stage.graphRefs.components);
            add(stage.graphRefs.assets);
            add(stage.graphRefs.dataFlows);
            add(stage.graphRefs.flows);
            add(stage.graphRefs.labels);
        }
        if (stage.attackTreeRefs && typeof stage.attackTreeRefs === 'object') {
            add(stage.attackTreeRefs.nodeLabels);
            add(stage.attackTreeRefs.treeId);
            add(stage.attackTreeRefs.treeCandidates);
            add(stage.attackTreeRefs.threatNames);
        }
        if (stage.threat && typeof stage.threat === 'object') {
            add(stage.threat.name);
            add(stage.threat.title);
            add(stage.threat.description);
        }
        add(stage.threatName);
        add(stage.threatTitle);
        add(stage.threatNames);
        return tokens;
    }

    function buildKillChainStageText(stage) {
        if (!stage || typeof stage !== 'object') return '';
        const parts = [];
        const pushText = (value) => {
            if (value == null) return;
            if (typeof value === 'string' || typeof value === 'number') {
                const text = String(value).trim().toLowerCase();
                if (text) parts.push(text);
            } else if (Array.isArray(value)) {
                value.forEach(pushText);
            } else if (typeof value === 'object') {
                pushText(value.label);
                pushText(value.name);
                pushText(value.title);
                pushText(value.description);
                pushText(value.summary);
                pushText(value.notes);
                pushText(value.value);
            }
        };
        pushText(stage.name);
        pushText(stage.description);
        pushText(stage.notApplicableReason);
        pushText(stage.confidence);
        pushText(stage.effects);
        pushText(stage.detections);
        pushText(stage.mitigations);
        pushText(stage.preconditions);
        pushText(stage.postconditions);
        pushText(stage.attckTechniques);
        pushText(stage.techniques);
        pushText(stage.actions);
        pushText(stage.steps);
        pushText(stage.requirements);
        pushText(stage.conditions);
        if (stage.graphRefs && typeof stage.graphRefs === 'object') {
            pushText(stage.graphRefs.components);
            pushText(stage.graphRefs.assets);
            pushText(stage.graphRefs.dataFlows);
            pushText(stage.graphRefs.flows);
            pushText(stage.graphRefs.labels);
        }
        if (stage.attackTreeRefs && typeof stage.attackTreeRefs === 'object') {
            pushText(stage.attackTreeRefs.nodeLabels);
            pushText(stage.attackTreeRefs.threatNames);
        }
        if (stage.threat && typeof stage.threat === 'object') {
            pushText(stage.threat.name);
            pushText(stage.threat.title);
            pushText(stage.threat.description);
        }
        pushText(stage.threatName);
        pushText(stage.threatTitle);
        pushText(stage.threatNames);
        return parts.join(' ');
    }

    function buildAttackTreeNodeCatalog(tree) {
        if (!tree || typeof tree !== 'object' || !tree.root) return null;
        const nodes = [];
        const leaves = [];
        const skipKeys = new Set(['children', 'id', 'type', 'position', 'promotedThreatId', 'threatId']);

        function gatherNodeTokens(node) {
            const tokens = new Set();
            if (!node || typeof node !== 'object') return tokens;
            addTokensToSet(tokens, node.label);
            addTokensToSet(tokens, node.description);
            addTokensToSet(tokens, node.summary);
            addTokensToSet(tokens, node.notes);
            addTokensToSet(tokens, node.goal);
            addTokensToSet(tokens, node.objective);
            addTokensToSet(tokens, node.action);
            addTokensToSet(tokens, node.actions);
            addTokensToSet(tokens, node.attackStep);
            addTokensToSet(tokens, node.attackSteps);
            addTokensToSet(tokens, node.effect);
            addTokensToSet(tokens, node.effects);
            addTokensToSet(tokens, node.consequence);
            addTokensToSet(tokens, node.consequences);
            addTokensToSet(tokens, node.conditions);
            addTokensToSet(tokens, node.preconditions);
            addTokensToSet(tokens, node.detections);
            addTokensToSet(tokens, node.mitigations);
            addTokensToSet(tokens, node.assets);
            addTokensToSet(tokens, node.components);
            addTokensToSet(tokens, node.tools);
            addTokensToSet(tokens, node.techniques);
            addTokensToSet(tokens, node.capabilities);
            addTokensToSet(tokens, node.requirements);
            addTokensToSet(tokens, node.tags);
            Object.keys(node).forEach((key) => {
                if (skipKeys.has(key)) return;
                const value = node[key];
                if (value == null) return;
                if (typeof value === 'object' && !Array.isArray(value)) {
                    addTokensToSet(tokens, value.name);
                    addTokensToSet(tokens, value.title);
                    addTokensToSet(tokens, value.label);
                    addTokensToSet(tokens, value.description);
                    addTokensToSet(tokens, value.summary);
                } else {
                    addTokensToSet(tokens, value);
                }
            });
            return tokens;
        }

        function gatherNodeText(node) {
            if (!node || typeof node !== 'object') return '';
            const parts = [];
            const push = (value) => {
                if (value == null) return;
                if (typeof value === 'string' || typeof value === 'number') {
                    const text = String(value).trim().toLowerCase();
                    if (text) parts.push(text);
                } else if (Array.isArray(value)) {
                    value.forEach(push);
                } else if (typeof value === 'object') {
                    push(value.label);
                    push(value.name);
                    push(value.title);
                    push(value.description);
                    push(value.summary);
                    push(value.notes);
                }
            };
            push(node.label);
            push(node.description);
            push(node.summary);
            push(node.notes);
            push(node.goal);
            push(node.objective);
            push(node.action);
            push(node.actions);
            push(node.attackStep);
            push(node.attackSteps);
            push(node.effect);
            push(node.effects);
            push(node.consequence);
            push(node.consequences);
            push(node.conditions);
            push(node.preconditions);
            push(node.detections);
            push(node.mitigations);
            push(node.assets);
            push(node.components);
            push(node.tools);
            push(node.techniques);
            push(node.capabilities);
            push(node.requirements);
            push(node.tags);
            return parts.join(' ');
        }

        (function walk(node, depth = 0) {
            if (!node || typeof node !== 'object') return;
            const id = node.id != null ? String(node.id) : null;
            const entry = {
                node,
                id,
                depth,
                type: String(node.type || (ensureArray(node.children).length ? 'AND' : 'LEAF')).toUpperCase(),
                label: typeof node.label === 'string' ? node.label : '',
                labelNormalized: typeof node.label === 'string' ? node.label.toLowerCase() : '',
                tokens: gatherNodeTokens(node),
                text: gatherNodeText(node),
            };
            nodes.push(entry);
            const children = ensureArray(node.children);
            if (!children.length) {
                leaves.push(entry);
            }
            children.forEach(child => walk(child, depth + 1));
        })(tree.root, 0);

        return { nodes, leaves };
    }

    function computeStageNodeMatchScore(stageTokens, stageText, entry) {
        if (!entry) return 0;
        let score = 0;
        const nodeText = entry.text || '';
        const labelNormalized = entry.labelNormalized || '';
        if (labelNormalized && stageText && stageText.includes(labelNormalized)) {
            score += Math.min(labelNormalized.length / 2, 12);
        }
        if (labelNormalized && stageTokens && stageTokens.has(labelNormalized)) {
            score += 6;
        }
        if (stageTokens && stageTokens.size && entry.tokens && entry.tokens.size) {
            let matches = 0;
            stageTokens.forEach((token) => {
                if (entry.tokens.has(token)) matches += 1;
            });
            if (matches) {
                score += matches * 3;
            }
        }
        if (stageTokens && stageTokens.size && nodeText) {
            stageTokens.forEach((token) => {
                if (entry.tokens && entry.tokens.has(token)) return;
                if (token.length >= 5 && nodeText.includes(token)) {
                    score += 1;
                }
            });
        }
        if (entry.type === 'LEAF') score += 2;
        if (Number.isFinite(entry.depth)) {
            score += Math.min(entry.depth, 6) * 0.25;
        }
        return score;
    }

    function ensureKillChainStageAssignmentState(context, tree) {
        if (!context) return null;
        if (!(context.attackTreeStageAssignments instanceof WeakMap)) {
            context.attackTreeStageAssignments = new WeakMap();
        }
        if (!tree || typeof tree !== 'object') return null;
        let state = context.attackTreeStageAssignments.get(tree);
        if (!state) {
            state = {
                stageMap: new Map(),
                usedNodeIds: new Set(),
                lastSequentialIndex: 0,
                heuristics: null,
            };
            context.attackTreeStageAssignments.set(tree, state);
        }
        if (!state.heuristics) {
            state.heuristics = buildAttackTreeNodeCatalog(tree);
        }
        return state;
    }

    function registerKillChainStageNodes(context, tree, stage, nodeIds) {
        if (!context || !tree || !stage || !nodeIds || !nodeIds.size) return;
        const state = ensureKillChainStageAssignmentState(context, tree);
        if (!state) return;
        let set = state.stageMap.get(stage);
        if (!set) {
            set = new Set();
            state.stageMap.set(stage, set);
        }
        nodeIds.forEach((nodeId) => {
            if (nodeId == null) return;
            const normalized = String(nodeId);
            set.add(normalized);
            state.usedNodeIds.add(normalized);
        });
    }

    function takeSequentialAttackTreeLeaf(heuristics, state, stage) {
        if (!heuristics || !state) return null;
        const leaves = Array.isArray(heuristics.leaves) ? heuristics.leaves : [];
        if (!leaves.length) return null;
        const total = leaves.length;
        let start = Number.isInteger(state.lastSequentialIndex) ? state.lastSequentialIndex : 0;
        if (stage && Number.isInteger(stage.index)) {
            start = Math.max(0, Math.min(total - 1, stage.index));
        }
        for (let offset = 0; offset < total; offset += 1) {
            const idx = (start + offset) % total;
            const entry = leaves[idx];
            if (!entry || entry.id == null) continue;
            const normalized = String(entry.id);
            if (!state.usedNodeIds.has(normalized)) {
                state.lastSequentialIndex = idx + 1;
                return entry;
            }
        }
        const fallbackIdx = ((start % total) + total) % total;
        state.lastSequentialIndex = fallbackIdx + 1;
        return leaves[fallbackIdx];
    }

    function deriveKillChainStageNodeMatches(tree, stage, context) {
        const result = new Set();
        if (!tree || !stage) return result;
        const state = ensureKillChainStageAssignmentState(context, tree);
        if (!state) return result;
        const existing = state.stageMap.get(stage);
        if (existing && existing.size) {
            existing.forEach(id => result.add(id));
            return result;
        }
        const heuristics = state.heuristics || buildAttackTreeNodeCatalog(tree);
        if (!heuristics) return result;
        const stageTokens = collectKillChainStageTokens(stage);
        const stageText = buildKillChainStageText(stage);
        let candidate = null;
        let bestScore = 0;
        const considerList = (list, allowUsed) => {
            if (!Array.isArray(list)) return;
            list.forEach((entry) => {
                if (!entry || entry.id == null) return;
                const normalized = String(entry.id);
                const alreadyUsed = state.usedNodeIds.has(normalized);
                if (alreadyUsed && !allowUsed) return;
                const score = computeStageNodeMatchScore(stageTokens, stageText, entry);
                if (score <= 0) return;
                const finalScore = alreadyUsed ? score * 0.5 : score;
                if (finalScore > bestScore) {
                    bestScore = finalScore;
                    candidate = entry;
                }
            });
        };
        considerList(heuristics.leaves, false);
        if (!candidate) considerList(heuristics.nodes, false);
        if (!candidate) considerList(heuristics.leaves, true);
        if (!candidate) considerList(heuristics.nodes, true);
        if (!candidate) {
            candidate = takeSequentialAttackTreeLeaf(heuristics, state, stage);
        }
        if (candidate && candidate.id != null) {
            const normalized = String(candidate.id);
            const assigned = new Set([normalized]);
            state.stageMap.set(stage, assigned);
            state.usedNodeIds.add(normalized);
            const leaves = Array.isArray(heuristics.leaves) ? heuristics.leaves : [];
            const idx = leaves.findIndex(entry => entry && entry.id != null && String(entry.id) === normalized);
            if (idx >= 0) {
                state.lastSequentialIndex = idx + 1;
            }
            assigned.forEach(id => result.add(id));
        }
        return result;
    }

    function clearAttackTreeHighlights() {
        const highlighted = attackTreeHighlightContext.highlightedNodes;
        if (!highlighted || highlighted.size === 0) {
            attackTreeHighlightContext.highlightedNodes = new Map();
            attackTreeHighlightContext.treeId = null;
            attackTreeHighlightContext.treePrefix = null;
            attackTreeHighlightContext.lastTargetSignature = null;
            attackTreeHighlightContext.lastTargetTreeId = null;
            attackTreeHighlightContext.lastTargetPosition = null;
            attackTreeHighlightContext.lastTargetScale = null;
            return;
        }
        if (!(attackTreeNetwork && attackTreeNetwork.body && attackTreeNetwork.body.data && attackTreeNetwork.body.data.nodes)) {
            attackTreeHighlightContext.highlightedNodes = new Map();
            attackTreeHighlightContext.treeId = null;
            attackTreeHighlightContext.treePrefix = null;
            attackTreeHighlightContext.lastTargetSignature = null;
            attackTreeHighlightContext.lastTargetTreeId = null;
            attackTreeHighlightContext.lastTargetPosition = null;
            attackTreeHighlightContext.lastTargetScale = null;
            return;
        }
        const dataset = attackTreeNetwork.body.data.nodes;
        const updates = [];
        highlighted.forEach((original, nodeId) => {
            if (!original) return;
            const update = { id: nodeId };
            if (original.color) update.color = cloneColorConfig(original.color);
            if (Object.prototype.hasOwnProperty.call(original, 'shadow')) {
                update.shadow = original.shadow ? cloneColorConfig(original.shadow) : { enabled: false };
            }
            if (Object.prototype.hasOwnProperty.call(original, 'borderWidth') && original.borderWidth != null) {
                update.borderWidth = original.borderWidth;
            }
            if (Object.prototype.hasOwnProperty.call(original, 'borderWidthSelected') && original.borderWidthSelected != null) {
                update.borderWidthSelected = original.borderWidthSelected;
            }
            updates.push(update);
        });
        if (updates.length) {
            try { dataset.update(updates); } catch (_) {}
        }
        try { if (attackTreeNetwork.unselectAll) attackTreeNetwork.unselectAll(); } catch (_) {}
        try { if (attackTreeNetwork.redraw) attackTreeNetwork.redraw(); } catch (_) {}
        attackTreeHighlightContext.highlightedNodes = new Map();
        attackTreeHighlightContext.treeId = null;
        attackTreeHighlightContext.treePrefix = null;
        attackTreeHighlightContext.lastTargetSignature = null;
        attackTreeHighlightContext.lastTargetTreeId = null;
        attackTreeHighlightContext.lastTargetPosition = null;
        attackTreeHighlightContext.lastTargetScale = null;
    }

    function ensureAttackTreeDiagramVisible(tree) {
        if (!tree) return false;
        try {
            attackTreeViewMode = 'diagram';
            if (attackTreeSelect && tree.id != null) {
                attackTreeSelect.value = String(tree.id);
            }
            renderAttackTreeInTab(tree);
            return true;
        } catch (_) {
            return false;
        }
    }

    function buildAttackTreeHighlightTargets(tree, refs, stage = null, context = {}) {
        const visIds = new Set();
        if (!tree) return visIds;
        const prefix = String(tree.id || 'atk');
        const nodeIdToVis = new Map();
        attackTreeNodeIndex.forEach((entry, visId) => {
            if (!entry || String(entry.treeId) !== prefix) return;
            if (entry.node && entry.node.id != null) {
                nodeIdToVis.set(String(entry.node.id), visId);
            }
        });
        const targetNodeIds = new Set();
        const assignmentState = stage ? ensureKillChainStageAssignmentState(context, tree) : null;
        if (assignmentState && assignmentState.stageMap) {
            const existing = assignmentState.stageMap.get(stage);
            if (existing && existing.size) {
                existing.forEach(id => targetNodeIds.add(String(id)));
            }
        }
        ensureArray(refs && refs.nodeIds).forEach(nodeId => {
            const normalized = normalizeGraphRefValue(nodeId).trim();
            if (normalized) targetNodeIds.add(normalized);
        });
        const labelTargets = new Set();
        ensureArray(refs && refs.nodeLabels).forEach(label => {
            if (typeof label === 'string') {
                const normalized = label.trim().toLowerCase();
                if (normalized) labelTargets.add(normalized);
            }
        });
        if (labelTargets.size) {
            collectAttackTreeNodeIdsByLabels(tree, labelTargets).forEach(id => targetNodeIds.add(id));
        }
        if (!targetNodeIds.size && stage) {
            deriveKillChainStageNodeMatches(tree, stage, context).forEach(id => targetNodeIds.add(String(id)));
        }
        if (targetNodeIds.size && stage) {
            registerKillChainStageNodes(context, tree, stage, targetNodeIds);
        }
        const parents = buildAttackTreeParentMap(tree);
        const expanded = new Set(targetNodeIds);
        targetNodeIds.forEach((id) => {
            let current = id;
            const guard = new Set();
            while (current && parents.has(String(current)) && !guard.has(current)) {
                guard.add(current);
                const parent = parents.get(String(current));
                if (!parent) break;
                expanded.add(parent);
                current = parent;
            }
        });
        if (!expanded.size && tree.root && tree.root.id != null) {
            expanded.add(String(tree.root.id));
        }
        expanded.forEach(nodeId => {
            const visId = nodeIdToVis.get(String(nodeId));
            if (visId) visIds.add(visId);
        });
        if (!visIds.size && nodeIdToVis.size) {
            const first = nodeIdToVis.values().next();
            if (first && !first.done) visIds.add(first.value);
        }
        return visIds;
    }

    function mergeGraphRefLists(primary, derived) {
        const result = [];
        const seen = new Set();
        ensureArray(primary).forEach((value) => {
            const normalized = normalizeGraphRefValue(value).trim();
            if (!normalized || seen.has(normalized)) return;
            seen.add(normalized);
            result.push(normalized);
        });
        ensureArray(derived).forEach((value) => {
            const normalized = normalizeGraphRefValue(value).trim();
            if (!normalized || seen.has(normalized)) return;
            seen.add(normalized);
            result.push(normalized);
        });
        return result;
    }

    function resolveKillChainStageAttackTreeContext(stage, context = {}) {
        const ctx = context || {};
        const result = {
            stage: stage || null,
            refs: null,
            tree: null,
            highlightTargets: new Set(),
            nodeIds: new Set(),
            derivedGraphRefs: { components: [], assets: [], dataFlows: [] },
            resolvedGraphRefs: null,
        };
        if (!stage || typeof stage !== 'object') return result;

        const refs = stage.attackTreeRefs && typeof stage.attackTreeRefs === 'object'
            ? stage.attackTreeRefs
            : extractKillChainAttackTreeRefs(stage, ctx.chainThreatId);
        result.refs = refs;

        const tree = resolveAttackTreeForStage(refs, ctx);
        if (!tree) return result;
        result.tree = tree;

        const targets = buildAttackTreeHighlightTargets(tree, refs, stage, ctx);
        if (targets && targets.size) {
            result.highlightTargets = targets;
        }

        const assignmentState = ensureKillChainStageAssignmentState(ctx, tree);
        const stageNodeIds = new Set();
        if (assignmentState && assignmentState.stageMap && assignmentState.stageMap.has(stage)) {
            const assigned = assignmentState.stageMap.get(stage);
            if (assigned && assigned.size) {
                assigned.forEach((nodeId) => {
                    const normalized = normalizeGraphRefValue(nodeId).trim();
                    if (normalized) stageNodeIds.add(normalized);
                });
            }
        }

        if (!stageNodeIds.size) {
            ensureArray(refs && refs.nodeIds).forEach((nodeId) => {
                const normalized = normalizeGraphRefValue(nodeId).trim();
                if (normalized) stageNodeIds.add(normalized);
            });
        }
        result.nodeIds = stageNodeIds;

        const heuristics = assignmentState && assignmentState.heuristics
            ? assignmentState.heuristics
            : buildAttackTreeNodeCatalog(tree);
        const nodeLookup = new Map();
        if (heuristics && Array.isArray(heuristics.nodes)) {
            heuristics.nodes.forEach((entry) => {
                if (!entry || entry.id == null || !entry.node) return;
                nodeLookup.set(String(entry.id), entry.node);
            });
        }

        const seenThreats = new Set();
        const components = new Set();
        const assets = new Set();
        const dataFlows = new Set();
        const addThreatRefs = (threat) => {
            if (!threat || typeof threat !== 'object') return;
            const tid = threat.id != null ? String(threat.id) : null;
            if (tid && seenThreats.has(tid)) return;
            if (tid) seenThreats.add(tid);
            const refsFromThreat = buildThreatGraphRefs(threat);
            ensureArray(refsFromThreat.components).forEach((value) => {
                const normalized = normalizeGraphRefValue(value).trim();
                if (normalized) components.add(normalized);
            });
            ensureArray(refsFromThreat.assets).forEach((value) => {
                const normalized = normalizeGraphRefValue(value).trim();
                if (normalized) assets.add(normalized);
            });
            ensureArray(refsFromThreat.dataFlows).forEach((value) => {
                const normalized = normalizeGraphRefValue(value).trim();
                if (normalized) dataFlows.add(normalized);
            });
        };

        const treeThreat = tree && tree.threatId != null ? getThreatById(tree.threatId) : null;
        if (stageNodeIds.size) {
            stageNodeIds.forEach((nodeId) => {
                const lookupKey = String(nodeId);
                const node = nodeLookup.get(lookupKey) || findNodeById(tree.root, lookupKey);
                const promotedThreat = node && node.promotedThreatId != null
                    ? getThreatById(node.promotedThreatId)
                    : null;
                if (promotedThreat) {
                    addThreatRefs(promotedThreat);
                } else if (treeThreat) {
                    addThreatRefs(treeThreat);
                }
            });
        } else if (treeThreat) {
            addThreatRefs(treeThreat);
        }

        result.derivedGraphRefs = {
            components: Array.from(components),
            assets: Array.from(assets),
            dataFlows: Array.from(dataFlows),
        };

        const baseGraphRefs = (stage.graphRefs && typeof stage.graphRefs === 'object')
            ? stage.graphRefs
            : {};
        result.resolvedGraphRefs = {
            components: mergeGraphRefLists(baseGraphRefs.components, result.derivedGraphRefs.components),
            assets: mergeGraphRefLists(baseGraphRefs.assets, result.derivedGraphRefs.assets),
            dataFlows: mergeGraphRefLists(baseGraphRefs.dataFlows, result.derivedGraphRefs.dataFlows),
        };

        return result;
    }

    function resolveAttackTreeForStage(refs, context = {}) {
        const trees = getAttackTreesArray(threatModel);
        if (!Array.isArray(trees) || !trees.length) return null;

        const seen = new Set();
        const exactCandidates = [];
        const pushExact = (value) => {
            const normalized = normalizeGraphRefValue(value).trim();
            if (!normalized || seen.has(normalized)) return;
            seen.add(normalized);
            exactCandidates.push(normalized);
        };

        if (refs) {
            if (refs.treeId) pushExact(refs.treeId);
            if (Array.isArray(refs.treeCandidates)) refs.treeCandidates.forEach(pushExact);
            if (refs.threatId) pushExact(refs.threatId);
        }
        if (context.chainAttackTreeId) pushExact(context.chainAttackTreeId);
        if (context.chainThreatId) pushExact(context.chainThreatId);
        if (Array.isArray(context.chainThreatIds)) context.chainThreatIds.forEach(pushExact);

        for (const candidate of exactCandidates) {
            const byId = trees.find(tree => tree && tree.id != null && String(tree.id) === candidate);
            if (byId) return byId;
            const byThreat = trees.find(tree => tree && tree.threatId != null && String(tree.threatId) === candidate);
            if (byThreat) return byThreat;
        }

        const fuzzyTargets = new Set();
        const addFuzzy = (value) => {
            const normalized = normalizeThreatNameKey(value);
            if (normalized) fuzzyTargets.add(normalized);
        };
        if (refs) {
            ensureArray(refs.threatNames).forEach(addFuzzy);
        }
        if (context.chainThreatNames) {
            ensureArray(context.chainThreatNames).forEach(addFuzzy);
        }

        if (fuzzyTargets.size) {
            const threats = Array.isArray(threatModel && threatModel.threats) ? threatModel.threats : [];
            const threatByName = new Map();
            threats.forEach(threat => {
                collectThreatNameCandidates(threat).forEach(name => {
                    if (!threatByName.has(name)) threatByName.set(name, []);
                    threatByName.get(name).push(threat);
                });
            });
            for (const name of fuzzyTargets) {
                const matches = threatByName.get(name);
                if (matches && matches.length) {
                    for (const threat of matches) {
                        const tree = findAttackTreeByThreat(threat.id);
                        if (tree) return tree;
                    }
                }
            }
            for (const tree of trees) {
                const names = collectAttackTreeNameCandidates(tree);
                if (!names.size) continue;
                for (const candidate of fuzzyTargets) {
                    if (names.has(candidate)) return tree;
                    const hasPartial = Array.from(names).some(name => name && (name.includes(candidate) || candidate.includes(name)));
                    if (hasPartial) return tree;
                }
            }
        }

        if (refs && refs.threatId) {
            const fallback = findAttackTreeByThreat(refs.threatId);
            if (fallback) return fallback;
        }
        if (context.chainThreatId) {
            const fallback = findAttackTreeByThreat(context.chainThreatId);
            if (fallback) return fallback;
        }
        if (Array.isArray(context.chainThreatIds)) {
            for (const threatId of context.chainThreatIds) {
                const fallback = findAttackTreeByThreat(threatId);
                if (fallback) return fallback;
            }
        }

        return trees[0] || null;
    }

    function computeAttackTreeFocusState(nodeIds, options = {}) {
        if (!attackTreeNetwork || !Array.isArray(nodeIds) || nodeIds.length === 0) return null;
        const sortedIds = nodeIds.map(id => String(id)).sort();
        const positions = attackTreeNetwork.getPositions(nodeIds);
        let minX = Infinity;
        let maxX = -Infinity;
        let minY = Infinity;
        let maxY = -Infinity;
        nodeIds.forEach((id) => {
            const pos = positions[id];
            if (!pos) return;
            minX = Math.min(minX, pos.x);
            maxX = Math.max(maxX, pos.x);
            minY = Math.min(minY, pos.y);
            maxY = Math.max(maxY, pos.y);
        });
        if (!Number.isFinite(minX) || !Number.isFinite(maxX) || !Number.isFinite(minY) || !Number.isFinite(maxY)) return null;
        const padding = Number.isFinite(options.padding) ? options.padding : 120;
        const containerEl = (attackTreeNetwork.body && attackTreeNetwork.body.container) || null;
        const containerWidth = containerEl ? (containerEl.clientWidth || containerEl.offsetWidth || 0) : 0;
        const containerHeight = containerEl ? (containerEl.clientHeight || containerEl.offsetHeight || 0) : 0;
        const width = Math.max(10, maxX - minX);
        const height = Math.max(10, maxY - minY);
        const currentScale = attackTreeNetwork.getScale ? attackTreeNetwork.getScale() : 1;
        let scale = currentScale;
        if (containerWidth && containerHeight) {
            const scaleX = containerWidth / (width + padding);
            const scaleY = containerHeight / (height + padding);
            scale = Math.min(scaleX, scaleY);
            if (!Number.isFinite(scale) || scale <= 0) {
                scale = currentScale;
            }
            scale = Math.min(Math.max(scale, 0.2), 1.8);
        }
        const position = {
            x: (minX + maxX) / 2,
            y: (minY + maxY) / 2,
        };
        return {
            position,
            scale,
            nodeSignature: sortedIds.join('|'),
        };
    }

    function focusAttackTreeOnNodes(nodeIds, options = {}) {
        const focusState = computeAttackTreeFocusState(nodeIds, options);
        if (!focusState) return;
        const { position, scale, nodeSignature } = focusState;
        const duration = Number.isFinite(options.duration) ? options.duration : 400;
        const contextTreeId = attackTreeHighlightContext && attackTreeHighlightContext.treeId
            ? String(attackTreeHighlightContext.treeId)
            : null;
        const shouldForce = options.force === true;
        const last = attackTreeLastFocus;
        let skipMove = false;
        const threshold = Number.isFinite(options.positionThreshold) ? options.positionThreshold : 2;
        const scaleThreshold = Number.isFinite(options.scaleThreshold) ? options.scaleThreshold : 0.01;
        const currentView = attackTreeNetwork.getViewPosition ? attackTreeNetwork.getViewPosition() : null;
        const currentScale = attackTreeNetwork.getScale ? attackTreeNetwork.getScale() : null;
        if (!shouldForce && currentView && Number.isFinite(currentScale)) {
            const deltaXView = Math.abs(currentView.x - position.x);
            const deltaYView = Math.abs(currentView.y - position.y);
            const deltaScaleView = Math.abs(currentScale - scale);
            if (deltaXView <= threshold && deltaYView <= threshold && deltaScaleView <= scaleThreshold) {
                skipMove = true;
            }
        } else if (!shouldForce && last && last.treeId === contextTreeId && last.nodeSignature === nodeSignature) {
            const deltaX = Math.abs((last.position?.x || 0) - position.x);
            const deltaY = Math.abs((last.position?.y || 0) - position.y);
            const deltaScale = Math.abs((last.scale || 0) - scale);
            if (deltaX <= threshold && deltaY <= threshold && deltaScale <= scaleThreshold) {
                skipMove = true;
            }
        }
        attackTreeLastFocus = {
            treeId: contextTreeId,
            nodeSignature,
            position,
            scale,
        };
        if (skipMove) return;
        try {
            attackTreeNetwork.moveTo({
                position,
                scale,
                animation: { duration, easingFunction: 'easeInOutQuad' },
            });
        } catch (_) { /* ignore */ }
    }

    function applyAttackTreeHighlight(tree, visNodeIds) {
        if (!(attackTreeNetwork && attackTreeNetwork.body && attackTreeNetwork.body.data && attackTreeNetwork.body.data.nodes)) {
            attackTreeHighlightContext.highlightedNodes = new Map();
            attackTreeHighlightContext.treeId = null;
            attackTreeHighlightContext.treePrefix = null;
            return;
        }
        const dataset = attackTreeNetwork.body.data.nodes;
        const highlightSet = new Set();
        ensureArray(Array.from(visNodeIds || [])).forEach(id => {
            if (id != null) highlightSet.add(String(id));
        });
        const focusTargets = (() => {
            if (highlightSet.size) return Array.from(highlightSet);
            const allIds = dataset.getIds ? dataset.getIds() : [];
            return Array.isArray(allIds) ? allIds : [];
        })();
        const focusOptions = highlightSet.size
            ? { duration: 500, padding: 140 }
            : { duration: 400, padding: 160 };
        const focusState = computeAttackTreeFocusState(focusTargets, focusOptions) || null;
        const nodeSignature = focusState ? focusState.nodeSignature : focusTargets.map(id => String(id)).sort().join('|');
        const currentTreeId = tree && tree.id != null ? String(tree.id) : null;
        const lastSignature = attackTreeHighlightContext.lastTargetSignature;
        const lastTreeId = attackTreeHighlightContext.lastTargetTreeId;
        const positionThreshold = Number.isFinite(focusOptions.positionThreshold) ? focusOptions.positionThreshold : 2;
        const scaleThreshold = Number.isFinite(focusOptions.scaleThreshold) ? focusOptions.scaleThreshold : 0.01;
        if (focusState && lastSignature === nodeSignature && lastTreeId === currentTreeId) {
            const currentView = attackTreeNetwork.getViewPosition ? attackTreeNetwork.getViewPosition() : null;
            const currentScale = attackTreeNetwork.getScale ? attackTreeNetwork.getScale() : null;
            if (currentView && Number.isFinite(currentScale)) {
                const deltaX = Math.abs(currentView.x - focusState.position.x);
                const deltaY = Math.abs(currentView.y - focusState.position.y);
                const deltaScale = Math.abs(currentScale - focusState.scale);
                if (deltaX <= positionThreshold && deltaY <= positionThreshold && deltaScale <= scaleThreshold) {
                    return;
                }
                focusAttackTreeOnNodes(focusTargets, { ...focusOptions, force: true });
                attackTreeHighlightContext.lastTargetSignature = nodeSignature;
                attackTreeHighlightContext.lastTargetTreeId = currentTreeId;
                attackTreeHighlightContext.lastTargetPosition = focusState.position;
                attackTreeHighlightContext.lastTargetScale = focusState.scale;
                return;
            }
        }
        clearAttackTreeHighlights();
        const accent = currentAccent();
        const highlightBg = lighten(accent, 0.32);
        const highlightBorder = darken(accent, 0.12);
        const rgb = hexToRgb(accent);
        const glowColor = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.35)`;
        const highlightColor = {
            background: highlightBg,
            border: highlightBorder,
            highlight: { background: highlightBg, border: highlightBorder },
            hover: { background: highlightBg, border: highlightBorder },
        };
        const dimColor = {
            background: '#f8f9fa',
            border: '#ced4da',
            highlight: '#ced4da',
            hover: '#ced4da',
        };
        const updates = [];
        dataset.getIds().forEach((id) => {
            const node = dataset.get(id);
            if (!node) return;
            const key = String(id);
            const original = {
                color: node.originalColor ? cloneColorConfig(node.originalColor) : cloneColorConfig(node.color),
                shadow: node.shadow ? cloneColorConfig(node.shadow) : null,
                borderWidth: Number.isFinite(node.borderWidth) ? node.borderWidth : null,
                borderWidthSelected: Number.isFinite(node.borderWidthSelected) ? node.borderWidthSelected : null,
            };
            attackTreeHighlightContext.highlightedNodes.set(key, original);
            if (highlightSet.has(key)) {
                updates.push({
                    id,
                    color: highlightColor,
                    borderWidth: Math.max(original.borderWidth != null ? original.borderWidth : 2, 4),
                    borderWidthSelected: Math.max(original.borderWidthSelected != null ? original.borderWidthSelected : 2, 4),
                    shadow: { enabled: true, color: glowColor, size: 18, x: 0, y: 0 },
                });
            } else {
                const dimUpdate = {
                    id,
                    color: dimColor,
                    shadow: { enabled: false },
                };
                if (original.borderWidth != null) dimUpdate.borderWidth = original.borderWidth;
                if (original.borderWidthSelected != null) dimUpdate.borderWidthSelected = original.borderWidthSelected;
                updates.push(dimUpdate);
            }
        });
        if (updates.length) {
            try { dataset.update(updates); } catch (_) {}
        }
        try { if (attackTreeNetwork.redraw) attackTreeNetwork.redraw(); } catch (_) {}
        attackTreeHighlightContext.treeId = tree && tree.id != null ? String(tree.id) : null;
        attackTreeHighlightContext.treePrefix = tree ? String(tree.id || 'atk') : null;
        if (attackTreeNetwork) {
            try {
                if (highlightSet.size) {
                    const nodes = Array.from(highlightSet);
                    attackTreeNetwork.selectNodes(nodes);
                    focusAttackTreeOnNodes(nodes, focusOptions);
                } else {
                    attackTreeNetwork.unselectAll();
                    focusAttackTreeOnNodes(focusTargets, focusOptions);
                }
            } catch (_) { /* ignore */ }
        }
        attackTreeHighlightContext.lastTargetSignature = nodeSignature;
        attackTreeHighlightContext.lastTargetTreeId = currentTreeId;
        attackTreeHighlightContext.lastTargetPosition = focusState ? focusState.position : null;
        attackTreeHighlightContext.lastTargetScale = focusState ? focusState.scale : null;
    }

    function highlightAttackTreeForKillChainStage(stage) {
        try {
            const ctx = killChainAnimationContext || {};
            const precomputed = stage && stage._attackTreeContext ? stage._attackTreeContext : null;
            let refs = precomputed ? precomputed.refs : null;
            if (!refs) {
                refs = stage && stage.attackTreeRefs
                    ? stage.attackTreeRefs
                    : extractKillChainAttackTreeRefs(stage, ctx.chainThreatId);
                if (precomputed) precomputed.refs = refs;
            }
            let tree = precomputed ? precomputed.tree : null;
            if (!tree) {
                tree = resolveAttackTreeForStage(refs, ctx);
                if (precomputed) precomputed.tree = tree;
            }
            if (!tree) {
                clearAttackTreeHighlights();
                if (attackTreeTabViewer) {
                    attackTreeTabViewer.innerHTML = '<div class="text-muted">No linked attack tree available.</div>';
                }
                if (stage && stage._attackTreeContext) stage._attackTreeContext = null;
                return;
            }
            if (!ensureAttackTreeDiagramVisible(tree)) {
                clearAttackTreeHighlights();
                return;
            }
            let targets = precomputed ? precomputed.highlightTargets : null;
            if (!targets || !(targets instanceof Set)) {
                targets = buildAttackTreeHighlightTargets(tree, refs, stage, ctx);
                if (precomputed) precomputed.highlightTargets = targets;
            }
            applyAttackTreeHighlight(tree, targets);
        } catch (error) {
            try { console.warn('Attack tree highlight failed:', error); } catch (_) {}
        }
    }

    function updateKillChainPlaybackButtonState(isPlaying) {
        const ctx = killChainAnimationContext;
        const button = (ctx && ctx.controlEl) || killChainPlayPauseBtn;
        if (!button) return;
        button.setAttribute('aria-pressed', isPlaying ? 'true' : 'false');
        button.setAttribute('aria-label', isPlaying ? 'Pause kill chain animation' : 'Play kill chain animation');
        if (!button.disabled) {
            button.classList.toggle('btn-primary', isPlaying);
            button.classList.toggle('btn-outline-primary', !isPlaying);
        }
        const icon = button.querySelector('i');
        const label = button.querySelector('span[data-label]');
        if (icon) icon.className = `bi ${isPlaying ? 'bi-pause-fill' : 'bi-play-fill'} me-1`;
        if (label) label.textContent = isPlaying ? 'Pause' : 'Play';
    }

    function updateKillChainStatusMessage(message) {
        const ctx = killChainAnimationContext;
        const statusEl = (ctx && ctx.statusEl) || killChainPlaybackStatus;
        if (!statusEl) return;
        if (message) {
            statusEl.textContent = message;
        } else {
            statusEl.textContent = KILL_CHAIN_PLAYBACK_DEFAULT_STATUS;
        }
    }

    function getKillChainProgressElements() {
        const ctx = killChainAnimationContext || {};
        return {
            progressEl: ctx.progressEl || killChainProgressBar || null,
            labelEl: ctx.progressLabelEl || killChainProgressLabel || null,
        };
    }

    function resetKillChainProgress(total = null) {
        const { progressEl, labelEl } = getKillChainProgressElements();
        if (progressEl) {
            progressEl.style.width = '0%';
            progressEl.setAttribute('aria-valuenow', '0');
        }
        if (labelEl) {
            if (Number.isFinite(total) && total > 0) {
                labelEl.textContent = `0/${total}`;
            } else {
                labelEl.textContent = '';
            }
        }
    }

    function updateKillChainProgress(currentIndex, total) {
        const { progressEl, labelEl } = getKillChainProgressElements();
        if (progressEl && Number.isFinite(total) && total > 0) {
            const completed = Number.isFinite(currentIndex) && currentIndex >= 0
                ? Math.min(total, currentIndex + 1)
                : 0;
            const percent = Math.max(0, Math.min(100, Math.round((completed / total) * 100)));
            progressEl.style.width = `${percent}%`;
            progressEl.setAttribute('aria-valuenow', String(percent));
        }
        if (labelEl && Number.isFinite(total) && total > 0) {
            const completed = Number.isFinite(currentIndex) && currentIndex >= 0
                ? Math.min(total, currentIndex + 1)
                : 0;
            labelEl.textContent = `${completed}/${total}`;
        }
    }

    function updateKillChainNavigationButtons() {
        if (!killChainPrevBtn && !killChainNextBtn) return;
        const ctx = killChainAnimationContext || {};
        const total = Array.isArray(ctx.stages) ? ctx.stages.length : 0;
        const hasStages = total > 0;
        const current = Number.isInteger(ctx.currentIndex) ? ctx.currentIndex : -1;

        if (killChainPrevBtn) {
            const disabled = !hasStages || current <= 0;
            killChainPrevBtn.disabled = disabled;
            killChainPrevBtn.setAttribute('aria-disabled', disabled ? 'true' : 'false');
        }

        if (killChainNextBtn) {
            let disabled = !hasStages;
            if (hasStages) {
                disabled = current >= total - 1 && total > 0;
            }
            killChainNextBtn.disabled = disabled;
            killChainNextBtn.setAttribute('aria-disabled', disabled ? 'true' : 'false');
        }
    }

    function setKillChainActiveCard(index) {
        const ctx = killChainAnimationContext;
        (ctx.stageElements || []).forEach((el, idx) => {
            if (!el) return;
            const isActive = idx === index;
            if (isActive) {
                el.classList.add('border', 'border-primary', 'border-2', 'shadow');
                el.classList.remove('shadow-sm');
                el.setAttribute('aria-current', 'step');
            } else {
                el.classList.remove('border', 'border-primary', 'border-2', 'shadow');
                if (!el.classList.contains('shadow-sm')) el.classList.add('shadow-sm');
                el.removeAttribute('aria-current');
            }
        });
    }

    function clearKillChainHighlights(options = {}) {
        const ctx = killChainAnimationContext;
        const preserveFocusCache = options && options.preserveFocusCache === true;
        const resetFocusCache = () => {
            if (preserveFocusCache) return;
            ctx.lastFocusSignature = null;
            ctx.lastFocusPosition = null;
            ctx.lastFocusScale = null;
        };
        const nodeUpdates = [];
        if (ctx.highlightedNodes && ctx.highlightedNodes.forEach) {
            ctx.highlightedNodes.forEach((originalStyle, nodeId) => {
                if (!originalStyle) return;
                const update = { id: nodeId };
                if (originalStyle.color) {
                    update.color = cloneColorConfig(originalStyle.color);
                }
                if (Object.prototype.hasOwnProperty.call(originalStyle, 'shadow')) {
                    update.shadow = originalStyle.shadow ? cloneColorConfig(originalStyle.shadow) : { enabled: false };
                }
                if (Object.prototype.hasOwnProperty.call(originalStyle, 'borderWidth')) {
                    update.borderWidth = originalStyle.borderWidth != null ? originalStyle.borderWidth : 1;
                }
                if (Object.prototype.hasOwnProperty.call(originalStyle, 'borderWidthSelected')) {
                    update.borderWidthSelected = originalStyle.borderWidthSelected != null ? originalStyle.borderWidthSelected : 2;
                }
                nodeUpdates.push(update);
            });
        }
        if (nodeUpdates.length && nodes && nodes.update) {
            nodes.update(nodeUpdates);
        }

        const edgeUpdates = [];
        if (ctx.highlightedEdges && ctx.highlightedEdges.forEach) {
            ctx.highlightedEdges.forEach((originalStyle, edgeId) => {
                if (!originalStyle) return;
                const update = { id: edgeId };
                if (originalStyle.color) {
                    update.color = cloneColorConfig(originalStyle.color);
                }
                if (Object.prototype.hasOwnProperty.call(originalStyle, 'shadow')) {
                    update.shadow = originalStyle.shadow ? cloneColorConfig(originalStyle.shadow) : { enabled: false };
                }
                if (Object.prototype.hasOwnProperty.call(originalStyle, 'width')) {
                    update.width = originalStyle.width != null ? originalStyle.width : 1;
                }
                edgeUpdates.push(update);
            });
        }
        if (edgeUpdates.length && edges && edges.update) {
            edges.update(edgeUpdates);
        }

        if ((nodeUpdates.length || edgeUpdates.length) && network && network.redraw) {
            network.redraw();
        }

        ctx.highlightedNodes = new Map();
        ctx.highlightedEdges = new Map();
        resetFocusCache();

        if (network && typeof network.unselectAll === 'function') {
            try { network.unselectAll(); } catch (_) { /* ignore */ }
        }

        if (riskOverlayActive) {
            applyRiskOverlayToNodes();
        }

        clearAttackTreeHighlights();
    }

    function applyKillChainStageHighlight(stage) {
        const ctx = killChainAnimationContext;
        clearKillChainHighlights({ preserveFocusCache: true });
        ctx.highlightedNodes = new Map();
        ctx.highlightedEdges = new Map();

        const refs = stage && stage.resolvedGraphRefs
            ? stage.resolvedGraphRefs
            : stage && stage.graphRefs
                ? stage.graphRefs
                : null;
        if (!stage || !refs) {
            if (network && network.redraw) network.redraw();
            ctx.lastFocusSignature = null;
            ctx.lastFocusPosition = null;
            ctx.lastFocusScale = null;
            return;
        }

        const nodesToUpdate = [];
        const edgesToUpdate = [];
        const highlightedNodeIds = new Set();
        const highlightedEdgeIds = new Set();
        const componentHighlight = COLORS.component && COLORS.component.highlight
            ? cloneColorConfig(COLORS.component.highlight)
            : { background: '#0d6efd', border: '#0b5ed7' };
        const assetHighlight = COLORS.asset && COLORS.asset.highlight
            ? cloneColorConfig(COLORS.asset.highlight)
            : { background: '#ffc107', border: '#fd7e14' };
        const flowColors = getDataFlowColorConfig();
        const flowHighlight = {
            color: flowColors.highlight || flowColors.color,
            highlight: flowColors.highlight || flowColors.color,
            hover: flowColors.highlight || flowColors.color,
        };
        const dimNodeColor = {
            background: '#f8f9fa',
            border: '#ced4da',
            highlight: '#ced4da',
            hover: '#ced4da',
        };
        const dimEdgeColor = {
            color: 'rgba(108,117,125,0.35)',
            highlight: 'rgba(108,117,125,0.35)',
            hover: 'rgba(108,117,125,0.35)',
        };

        const applyNodeHighlight = (nodeId, typeOverride = null) => {
            if (!nodes || !nodes.get) return;
            const node = nodes.get(nodeId);
            if (!node) return;
            const originalStyle = {
                color: node.originalColor ? cloneColorConfig(node.originalColor) : cloneColorConfig(node.color),
            };
            originalStyle.shadow = node.shadow ? cloneColorConfig(node.shadow) : null;
            originalStyle.borderWidth = Number.isFinite(node.borderWidth) ? node.borderWidth : null;
            originalStyle.borderWidthSelected = Number.isFinite(node.borderWidthSelected) ? node.borderWidthSelected : null;
            ctx.highlightedNodes.set(nodeId, originalStyle);
            const nodeType = typeOverride || node.type || 'component';
            const highlight = nodeType === 'asset' ? assetHighlight : componentHighlight;
            const highlightColor = cloneColorConfig(highlight);
            const glowColor = highlightColor && highlightColor.border ? highlightColor.border : (highlightColor && highlightColor.background ? highlightColor.background : '#0d6efd');
            nodesToUpdate.push({
                id: nodeId,
                color: highlightColor,
                borderWidth: Math.max(Number.isFinite(node.borderWidth) ? node.borderWidth : 2, 4),
                borderWidthSelected: Math.max(Number.isFinite(node.borderWidthSelected) ? node.borderWidthSelected : 2, 4),
                shadow: { enabled: true, color: glowColor, size: 18, x: 0, y: 0 },
            });
            highlightedNodeIds.add(String(nodeId));
        };

        const applyEdgeHighlight = (edgeId) => {
            if (!edges || !edges.get) return;
            const edge = edges.get(edgeId);
            if (!edge) return;
            const originalStyle = {
                color: edge.originalColor ? cloneColorConfig(edge.originalColor) : cloneColorConfig(edge.color),
            };
            originalStyle.shadow = edge.shadow ? cloneColorConfig(edge.shadow) : null;
            originalStyle.width = Number.isFinite(edge.width) ? edge.width : null;
            ctx.highlightedEdges.set(edgeId, originalStyle);
            const highlightColor = cloneColorConfig(flowHighlight);
            let glowColor = '#0d6efd';
            if (highlightColor) {
                if (typeof highlightColor.highlight === 'string') {
                    glowColor = highlightColor.highlight;
                } else if (highlightColor.highlight && typeof highlightColor.highlight === 'object') {
                    glowColor = highlightColor.highlight.color || highlightColor.highlight;
                } else if (highlightColor.color) {
                    glowColor = highlightColor.color;
                }
            }
            edgesToUpdate.push({
                id: edgeId,
                color: highlightColor,
                width: Math.max(Number.isFinite(edge.width) ? edge.width : 2, 4),
                shadow: { enabled: true, color: glowColor, size: 12, x: 0, y: 0 },
            });
            highlightedEdgeIds.add(String(edgeId));
        };

        ensureArray(refs.components).forEach((nodeId) => {
            if (nodeId == null) return;
            applyNodeHighlight(nodeId, 'component');
        });
        ensureArray(refs.assets).forEach((nodeId) => {
            if (nodeId == null) return;
            applyNodeHighlight(nodeId, 'asset');
        });
        ensureArray(refs.dataFlows).forEach((edgeId) => {
            if (edgeId == null) return;
            applyEdgeHighlight(edgeId);
        });

        const hasHighlights = highlightedNodeIds.size > 0 || highlightedEdgeIds.size > 0;

        if (hasHighlights && nodes && typeof nodes.getIds === 'function') {
            nodes.getIds().forEach((nodeId) => {
                if (highlightedNodeIds.has(String(nodeId))) return;
                const node = nodes.get(nodeId);
                if (!node) return;
                const originalColor = node.originalColor
                    ? cloneColorConfig(node.originalColor)
                    : cloneColorConfig(node.color);
                if (!ctx.highlightedNodes.has(nodeId)) {
                    ctx.highlightedNodes.set(nodeId, {
                        color: originalColor,
                        shadow: node.shadow ? cloneColorConfig(node.shadow) : null,
                        borderWidth: Number.isFinite(node.borderWidth) ? node.borderWidth : null,
                        borderWidthSelected: Number.isFinite(node.borderWidthSelected) ? node.borderWidthSelected : null,
                    });
                }
                nodesToUpdate.push({
                    id: nodeId,
                    color: cloneColorConfig(dimNodeColor),
                    shadow: { enabled: false },
                    borderWidth: 1,
                    borderWidthSelected: 1,
                });
            });
        }

        if (hasHighlights && edges && typeof edges.getIds === 'function') {
            edges.getIds().forEach((edgeId) => {
                if (highlightedEdgeIds.has(String(edgeId))) return;
                const edge = edges.get(edgeId);
                if (!edge) return;
                const originalColor = edge.originalColor
                    ? cloneColorConfig(edge.originalColor)
                    : cloneColorConfig(edge.color);
                if (!ctx.highlightedEdges.has(edgeId)) {
                    ctx.highlightedEdges.set(edgeId, {
                        color: originalColor,
                        shadow: edge.shadow ? cloneColorConfig(edge.shadow) : null,
                        width: Number.isFinite(edge.width) ? edge.width : null,
                    });
                }
                edgesToUpdate.push({
                    id: edgeId,
                    color: cloneColorConfig(dimEdgeColor),
                    shadow: { enabled: false },
                    width: 1,
                });
            });
        }

        if (nodesToUpdate.length && nodes && nodes.update) {
            nodes.update(nodesToUpdate);
        }
        if (edgesToUpdate.length && edges && edges.update) {
            edges.update(edgesToUpdate);
        }
        if ((nodesToUpdate.length || edgesToUpdate.length) && network && network.redraw) {
            network.redraw();
        }

        if (network) {
            try {
                if (typeof network.selectNodes === 'function') {
                    network.selectNodes(Array.from(highlightedNodeIds));
                }
                if (typeof network.selectEdges === 'function') {
                    network.selectEdges(Array.from(highlightedEdgeIds));
                }
            } catch (_) { /* ignore selection issues */ }

            const focusNodeIds = new Set(highlightedNodeIds);
            if (highlightedEdgeIds.size && edges && typeof edges.get === 'function') {
                highlightedEdgeIds.forEach((edgeId) => {
                    try {
                        const edge = edges.get(edgeId);
                        if (edge) {
                            if (edge.from != null) focusNodeIds.add(String(edge.from));
                            if (edge.to != null) focusNodeIds.add(String(edge.to));
                        }
                    } catch (_) { /* ignore */ }
                });
            }
            const focusNodeList = Array.from(focusNodeIds).map(id => String(id)).filter(Boolean);
            if (focusNodeList.length && typeof network.fit === 'function') {
                const sortedFocusNodeList = focusNodeList.slice().sort();
                const focusSignature = sortedFocusNodeList.join('|');
                const lastSignature = ctx.lastFocusSignature;
                const lastPosition = ctx.lastFocusPosition;
                const lastScale = ctx.lastFocusScale;
                const currentPosition = typeof network.getViewPosition === 'function'
                    ? network.getViewPosition()
                    : null;
                const currentScale = typeof network.getScale === 'function'
                    ? network.getScale()
                    : null;
                const positionThreshold = 2;
                const scaleThreshold = 0.01;
                let shouldRefit = true;
                if (focusSignature && focusSignature === lastSignature
                    && lastPosition && Number.isFinite(lastPosition.x) && Number.isFinite(lastPosition.y)
                    && Number.isFinite(lastScale)
                    && currentPosition && Number.isFinite(currentPosition.x) && Number.isFinite(currentPosition.y)
                    && Number.isFinite(currentScale)) {
                    const deltaX = Math.abs(currentPosition.x - lastPosition.x);
                    const deltaY = Math.abs(currentPosition.y - lastPosition.y);
                    const deltaScale = Math.abs(currentScale - lastScale);
                    if (deltaX <= positionThreshold && deltaY <= positionThreshold && deltaScale <= scaleThreshold) {
                        shouldRefit = false;
                    }
                }
                if (shouldRefit) {
                    let didFit = false;
                    try {
                        network.fit({
                            nodes: sortedFocusNodeList,
                            animation: { duration: 600, easingFunction: 'easeInOutQuad' },
                        });
                        didFit = true;
                    } catch (_) { /* ignore focus issues */ }
                    if (didFit) {
                        const newPosition = typeof network.getViewPosition === 'function'
                            ? network.getViewPosition()
                            : null;
                        const newScale = typeof network.getScale === 'function'
                            ? network.getScale()
                            : null;
                        ctx.lastFocusSignature = focusSignature;
                        ctx.lastFocusPosition = newPosition || null;
                        ctx.lastFocusScale = Number.isFinite(newScale) ? newScale : null;
                    }
                }
            } else {
                ctx.lastFocusSignature = null;
                ctx.lastFocusPosition = null;
                ctx.lastFocusScale = null;
            }
        }
    }

    function activateKillChainStage(targetIndex, options = {}) {
        const ctx = killChainAnimationContext;
        if (!Array.isArray(ctx.stages) || ctx.stages.length === 0) return false;
        const total = ctx.stages.length;
        if (!Number.isInteger(targetIndex) || targetIndex < 0 || targetIndex >= total) return false;

        ctx.currentIndex = targetIndex;
        setKillChainActiveCard(targetIndex);

        if (options.scroll !== false && ctx.stageElements && ctx.stageElements[targetIndex]
            && typeof ctx.stageElements[targetIndex].scrollIntoView === 'function') {
            try { ctx.stageElements[targetIndex].scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (_) {}
        }

        const stage = ctx.stages[targetIndex];
        if (stage) {
            const contextInfo = resolveKillChainStageAttackTreeContext(stage, ctx);
            if (contextInfo) {
                stage._attackTreeContext = contextInfo;
                if (contextInfo.resolvedGraphRefs) {
                    stage.resolvedGraphRefs = contextInfo.resolvedGraphRefs;
                } else if (stage.graphRefs && typeof stage.graphRefs === 'object') {
                    stage.resolvedGraphRefs = {
                        components: mergeGraphRefLists(stage.graphRefs.components, []),
                        assets: mergeGraphRefLists(stage.graphRefs.assets, []),
                        dataFlows: mergeGraphRefLists(stage.graphRefs.dataFlows, []),
                    };
                } else {
                    stage.resolvedGraphRefs = null;
                }
            } else {
                stage._attackTreeContext = null;
                if (stage.graphRefs && typeof stage.graphRefs === 'object') {
                    stage.resolvedGraphRefs = {
                        components: mergeGraphRefLists(stage.graphRefs.components, []),
                        assets: mergeGraphRefLists(stage.graphRefs.assets, []),
                        dataFlows: mergeGraphRefLists(stage.graphRefs.dataFlows, []),
                    };
                } else {
                    stage.resolvedGraphRefs = null;
                }
            }
        }
        applyKillChainStageHighlight(stage);
        highlightAttackTreeForKillChainStage(stage);
        updateKillChainProgress(targetIndex, total);

        if (!options.silent) {
            const name = stage && stage.name ? stage.name : `Stage ${targetIndex + 1}`;
            const remaining = total - targetIndex - 1;
            if (options.manual) {
                const remainingLabel = remaining > 0
                    ? `${remaining} ${remaining === 1 ? 'stage' : 'stages'} remaining.`
                    : 'Final stage.';
                const hint = remaining > 0
                    ? 'Use Play to resume or Next to continue.'
                    : 'Press Play to replay from the beginning.';
                updateKillChainStatusMessage(`Selected stage ${targetIndex + 1}/${total}: ${name}. ${remainingLabel} ${hint}`);
            } else {
                const remainingLabel = remaining > 0
                    ? `${remaining} ${remaining === 1 ? 'stage' : 'stages'} remaining`
                    : 'Final stage';
                updateKillChainStatusMessage(`Stage ${targetIndex + 1}/${total}: ${name}. ${remainingLabel}.`);
            }
        }

        updateKillChainNavigationButtons();
        return true;
    }

    function selectKillChainStage(targetIndex, options = {}) {
        const ctx = killChainAnimationContext;
        if (!Array.isArray(ctx.stages) || ctx.stages.length === 0) return;
        if (!Number.isInteger(targetIndex) || targetIndex < 0 || targetIndex >= ctx.stages.length) return;

        if (ctx.timeoutId) {
            clearTimeout(ctx.timeoutId);
            ctx.timeoutId = null;
        }

        if (ctx.isPlaying) {
            ctx.isPlaying = false;
            updateKillChainPlaybackButtonState(false);
        }

        activateKillChainStage(targetIndex, { manual: true, scroll: options.scroll !== false });
    }

    function manualStepKillChain(direction = 1) {
        const ctx = killChainAnimationContext;
        if (!Array.isArray(ctx.stages) || ctx.stages.length === 0) return;
        const normalizedDirection = direction >= 0 ? 1 : -1;

        if (ctx.timeoutId) {
            clearTimeout(ctx.timeoutId);
            ctx.timeoutId = null;
        }

        if (ctx.isPlaying) {
            ctx.isPlaying = false;
            updateKillChainPlaybackButtonState(false);
        }

        const total = ctx.stages.length;
        let target = Number.isInteger(ctx.currentIndex) ? ctx.currentIndex : -1;
        if (target < 0) {
            target = normalizedDirection > 0 ? 0 : total - 1;
        } else {
            target += normalizedDirection;
            if (target < 0) target = 0;
            if (target >= total) target = total - 1;
        }

        activateKillChainStage(target, { manual: true });
    }

    function scheduleKillChainStage(targetIndex) {
        const ctx = killChainAnimationContext;
        if (!ctx.isPlaying) return;
        if (!Array.isArray(ctx.stages) || ctx.stages.length === 0) {
            finishKillChainAnimation(false);
            return;
        }
        if (targetIndex >= ctx.stages.length) {
            finishKillChainAnimation(true);
            return;
        }

        if (!activateKillChainStage(targetIndex)) {
            finishKillChainAnimation(false);
            return;
        }

        if (ctx.timeoutId) {
            clearTimeout(ctx.timeoutId);
            ctx.timeoutId = null;
        }
        const effectiveDelay = Math.max(KILL_CHAIN_ANIMATION_MIN_DELAY, ctx.delayMs / ctx.speedMultiplier);
        ctx.timeoutId = setTimeout(() => scheduleKillChainStage(targetIndex + 1), effectiveDelay);
    }

    function finishKillChainAnimation(completed) {
        const ctx = killChainAnimationContext;
        if (ctx.timeoutId) {
            clearTimeout(ctx.timeoutId);
            ctx.timeoutId = null;
        }
        ctx.isPlaying = false;
        updateKillChainPlaybackButtonState(false);
        if (completed) {
            const total = ctx.stages ? ctx.stages.length : 0;
            const stage = total > 0 ? ctx.stages[total - 1] : null;
            const name = stage && stage.name ? stage.name : `Stage ${total}`;
            updateKillChainProgress(total - 1, total || null);
            updateKillChainStatusMessage(`Kill chain animation complete. Last stage ${total}/${total}: ${name}.`);
        } else {
            updateKillChainStatusMessage('Kill chain animation stopped.');
            clearKillChainHighlights();
            setKillChainActiveCard(-1);
            const total = Array.isArray(ctx.stages) ? ctx.stages.length : null;
            resetKillChainProgress(total);
        }
        updateKillChainNavigationButtons();
    }

    function pauseKillChainAnimation() {
        const ctx = killChainAnimationContext;
        if (!ctx.isPlaying) return;
        if (ctx.timeoutId) {
            clearTimeout(ctx.timeoutId);
            ctx.timeoutId = null;
        }
        ctx.isPlaying = false;
        updateKillChainPlaybackButtonState(false);
        const idx = ctx.currentIndex;
        if (idx >= 0 && Array.isArray(ctx.stages) && ctx.stages[idx]) {
            const stage = ctx.stages[idx];
            const remaining = ctx.stages.length - idx - 1;
            const name = stage && stage.name ? stage.name : `Stage ${idx + 1}`;
            const remainingLabel = remaining > 0
                ? `${remaining} ${remaining === 1 ? 'stage' : 'stages'} remaining.`
                : 'Replay to start over.';
            updateKillChainStatusMessage(`Paused on stage ${idx + 1}/${ctx.stages.length}: ${name}. ${remainingLabel}`);
        } else {
            updateKillChainStatusMessage('Kill chain animation paused.');
        }
        updateKillChainNavigationButtons();
    }

    function stopKillChainAnimation() {
        const ctx = killChainAnimationContext;
        if (ctx.timeoutId) {
            clearTimeout(ctx.timeoutId);
            ctx.timeoutId = null;
        }
        ctx.isPlaying = false;
        const total = Array.isArray(ctx.stages) ? ctx.stages.length : null;
        ctx.currentIndex = -1;
        ctx.chainId = null;
        ctx.chainThreatId = null;
        ctx.chainThreatIds = [];
        ctx.chainThreatNames = [];
        ctx.chainAttackTreeId = null;
        ctx.stages = [];
        ctx.delayMs = KILL_CHAIN_ANIMATION_DEFAULT_DELAY;
        updateKillChainPlaybackButtonState(false);
        ctx.attackTreeStageAssignments = new WeakMap();
        clearKillChainHighlights();
        setKillChainActiveCard(-1);
        ctx.stageElements = [];
        ctx.controlEl = null;
        ctx.statusEl = null;
        resetKillChainProgress(total);
        updateKillChainNavigationButtons();
        updateKillChainStatusMessage(KILL_CHAIN_PLAYBACK_DEFAULT_STATUS);
    }

    function animateKillChain(config = {}) {
        const ctx = killChainAnimationContext;
        const {
            chainId = '',
            stages = [],
            controlEl = null,
            statusEl = null,
            stageElements = null,
            delayMs = null,
            progressEl = null,
            progressLabelEl = null,
        } = config || {};

        if (!Array.isArray(stages) || stages.length === 0) {
            ctx.chainId = String(chainId || '');
            ctx.stages = [];
            updateKillChainStatusMessage('Selected kill chain has no stages to animate.');
            resetKillChainProgress(null);
            updateKillChainNavigationButtons();
            return;
        }

        if (controlEl) {
            ctx.controlEl = controlEl;
            ctx.controlEl.disabled = false;
            ctx.controlEl.setAttribute('aria-disabled', 'false');
        } else if (killChainPlayPauseBtn && !killChainPlayPauseBtn.disabled) {
            ctx.controlEl = killChainPlayPauseBtn;
        }

        if (statusEl) {
            ctx.statusEl = statusEl;
        } else if (killChainPlaybackStatus) {
            ctx.statusEl = killChainPlaybackStatus;
        }

        if (Array.isArray(stageElements)) {
            ctx.stageElements = stageElements;
        }

        if (progressEl) {
            ctx.progressEl = progressEl;
        } else if (killChainProgressBar) {
            ctx.progressEl = killChainProgressBar;
        }

        if (progressLabelEl) {
            ctx.progressLabelEl = progressLabelEl;
        } else if (killChainProgressLabel) {
            ctx.progressLabelEl = killChainProgressLabel;
        }

        const parsedDelay = Number(delayMs);
        if (Number.isFinite(parsedDelay) && parsedDelay >= KILL_CHAIN_ANIMATION_MIN_DELAY) {
            ctx.delayMs = parsedDelay;
        } else {
            ctx.delayMs = KILL_CHAIN_ANIMATION_DEFAULT_DELAY;
        }

        const normalizedId = String(chainId || '');
        const sameChain = ctx.chainId === normalizedId;

        if (!sameChain) {
            ctx.chainId = normalizedId;
            ctx.currentIndex = -1;
            ctx.stages = stages.slice();
            clearKillChainHighlights();
            setKillChainActiveCard(-1);
            resetKillChainProgress(ctx.stages.length);
        } else {
            ctx.stages = stages.slice();
        }

        updateKillChainNavigationButtons();

        if (ctx.isPlaying) {
            pauseKillChainAnimation();
            return;
        }

        if (ctx.currentIndex >= ctx.stages.length - 1) {
            ctx.currentIndex = -1;
            resetKillChainProgress(ctx.stages.length);
        }

        ctx.isPlaying = true;
        updateKillChainPlaybackButtonState(true);
        updateKillChainStatusMessage('Starting kill chain animation...');
        updateKillChainNavigationButtons();
        scheduleKillChainStage(ctx.currentIndex + 1);
    }

    function getKillChainById(id) {
        try {
            const arr = getKillChainsArray(threatModel);
            const found = arr.find(k => String(k.id) === String(id)) || arr.find((_, idx) => String(idx+1) === String(id)) || null;

            // DEBUG
            if (found && found.stages && found.stages[0]) {
                console.log('📥 getKillChainById returning:', found.id);
                console.log('  - First stage:', found.stages[0].name);
                console.log('  - Has narrative?', !!found.stages[0].narrative);
                console.log('  - Has temporal?', !!found.stages[0].temporal);
                console.log('  - Has impact?', !!found.stages[0].impact);
                console.log('  - Has abstraction?', !!found.stages[0].abstraction);
            }

            return found;
        } catch (_) { return null; }
    }

    function buildEnhancedStageCardHTML(st, index, esc, escapeHtml) {
        console.log(`🎨 Building enhanced card for stage ${index}:`, st.name);
        console.log('  - Has narrative?', !!st.narrative);
        console.log('  - Has temporal?', !!st.temporal);
        console.log('  - Has impact?', !!st.impact);
        console.log('  - Has abstraction?', !!st.abstraction);

        const rawTitle = st.name || (`Stage ${index + 1}`);
        const safeTitle = escapeHtml(rawTitle);
        const ariaLabel = escapeHtml(`Select stage ${index + 1}: ${rawTitle}`);

        let html = `<div class="card shadow-sm kill-chain-stage-card" data-killchain-stage-index="${index}" style="min-width:280px; max-width:350px; flex:1 1 280px; cursor:pointer;" role="button" tabindex="0" aria-label="${ariaLabel}">`;

        // Header with risk indicators
        html += `<div class="card-header py-2 d-flex justify-content-between align-items-center">`;
        html += `<strong>${index + 1}. ${safeTitle}</strong>`;

        // Risk score badge
        if (st.impact && st.impact.riskScore) {
            const score = st.impact.riskScore;
            const badgeClass = score >= 8 ? 'bg-danger' : score >= 5 ? 'bg-warning text-dark' : 'bg-info';
            html += `<span class="badge ${badgeClass}" title="Risk Score">${score}/10</span>`;
        }
        html += `</div>`;

        html += '<div class="card-body small">';

        // Patient safety indicator (medical devices)
        if (st.impact && st.impact.patientSafetyImpact && st.impact.patientSafetyImpact !== 'None') {
            const safetyClass = st.impact.patientSafetyImpact === 'Critical' ? 'danger' :
                              st.impact.patientSafetyImpact === 'Major' ? 'warning' : 'info';
            html += `<div class="alert alert-${safetyClass} alert-sm py-1 px-2 mb-2">
                <i class="bi bi-heart-pulse-fill"></i> Patient Safety: <strong>${st.impact.patientSafetyImpact}</strong>
            </div>`;
        }

        // Narrative section (Story Mode)
        if (st.narrative) {
            html += `<div class="kill-chain-narrative mb-2 p-2 rounded">
                <div class="d-flex align-items-start gap-2">
                    <i class="bi bi-book text-primary"></i>
                    <div class="small">${st.narrative}</div>
                </div>
            </div>`;
        }

        // Abstraction layers
        const hasAbstraction = st.abstraction && (st.abstraction.executive || st.abstraction.operational || st.abstraction.technical);
        if (hasAbstraction) {
            if (st.abstraction.executive) html += `<div class="kill-chain-abstraction-executive mb-2" style="display:none;"><strong>Business Impact:</strong> ${st.abstraction.executive}</div>`;
            if (st.abstraction.operational) html += `<div class="kill-chain-abstraction-operational mb-2" style="display:none;"><strong>Detection & Response:</strong> ${st.abstraction.operational}</div>`;
            if (st.abstraction.technical) html += `<div class="kill-chain-abstraction-technical mb-2"><strong>Technical Details:</strong> ${st.abstraction.technical}</div>`;
        }

        // Standard description (fallback if no abstraction)
        if (!hasAbstraction && st.description) {
            html += `<div class="mb-2">${st.description}</div>`;
        } else if (st.notApplicableReason) {
            html += `<div class="mb-2 text-muted"><em>Not applicable:</em> ${st.notApplicableReason}</div>`;
        }

        // Temporal information
        if (st.temporal) {
            html += `<div class="kill-chain-temporal mb-2 p-2 border-start border-3 border-secondary">`;
            if (st.temporal.estimatedDuration) {
                html += `<div class="small"><i class="bi bi-clock me-1"></i><strong>Duration:</strong> ${st.temporal.estimatedDuration}</div>`;
            }
            if (st.temporal.detectionWindow) {
                html += `<div class="small"><i class="bi bi-eye me-1"></i><strong>Detection Window:</strong> ${st.temporal.detectionWindow}</div>`;
            }
            if (st.temporal.dwellTime) {
                html += `<div class="small"><i class="bi bi-hourglass me-1"></i><strong>Dwell Time:</strong> ${st.temporal.dwellTime}</div>`;
            }
            html += `</div>`;
        }

        // Transition to next stage
        if (st.transition) {
            html += `<div class="kill-chain-transition mb-2 p-2 border-start border-3 border-primary rounded">
                <div class="small"><i class="bi bi-arrow-right-circle text-primary me-1"></i><strong>What's Next:</strong> ${st.transition}</div>
            </div>`;
        }

        // Defender perspective
        if (st.defenderPerspective) {
            html += `<div class="kill-chain-defender mb-2 p-2 border-start border-3 border-success rounded">
                <div class="small"><i class="bi bi-shield-check text-success me-1"></i><strong>Defense:</strong> ${st.defenderPerspective}</div>
            </div>`;
        }

        // Critical moment
        if (st.criticalMoment) {
            html += `<div class="kill-chain-critical mb-2 p-2 bg-danger bg-opacity-10 border-start border-3 border-danger rounded">
                <div class="small"><i class="bi bi-exclamation-triangle text-danger me-1"></i><strong>Critical Moment:</strong> ${st.criticalMoment}</div>
            </div>`;
        }

        // Existing fields (collapsed by default for cleaner view)
        const hasDetails = (st.preconditions && st.preconditions.length) || (st.detections && st.detections.length) ||
                          (st.mitigations && st.mitigations.length) || (st.effects && st.effects.length);

        if (hasDetails) {
            const detailsId = `details-${index}`;
            html += `<div class="mt-2"><a class="small text-decoration-none" data-bs-toggle="collapse" href="#${detailsId}" role="button" aria-expanded="false">
                <i class="bi bi-chevron-down"></i> Show Technical Details
            </a></div>`;
            html += `<div class="collapse mt-2" id="${detailsId}">`;
            if (st.preconditions && st.preconditions.length) html += `<div class="mb-1"><em>Preconditions:</em><ul class="small mb-1">${st.preconditions.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`;
            if (st.detections && st.detections.length) html += `<div class="mb-1"><em>Detections:</em><ul class="small mb-1">${st.detections.map(d => `<li>${d}</li>`).join('')}</ul></div>`;
            if (st.mitigations && st.mitigations.length) html += `<div class="mb-1"><em>Mitigations:</em><ul class="small mb-1">${st.mitigations.map(m => `<li>${m}</li>`).join('')}</ul></div>`;
            if (st.effects && st.effects.length) html += `<div class="mb-1"><em>Effects:</em><ul class="small mb-1">${st.effects.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`;
            html += `</div>`;
        }

        if (st.confidence) html += `<div class="mb-1 small"><em>Confidence:</em> ${esc(st.confidence)}</div>`;

        // ATT&CK techniques
        if (st.attckTechniques && st.attckTechniques.length) {
            const list = st.attckTechniques.map(t => {
                const idPart = t && t.id ? String(t.id) : '';
                const titlePart = t && t.title ? `: ${t.title}` : '';
                const text = esc(`${idPart}${titlePart}`);
                const url = t && t.url ? `<a href="${t.url}" target="_blank" rel="noopener" class="small">link</a>` : '';
                return `<li class="small">${text}${url ? ` ${url}` : ''}</li>`;
            }).join('');
            html += `<div class="mb-1 small"><em>ATT&CK:</em><ul class="mb-1">${list}</ul></div>`;
        }

        html += '</div></div>';
        return html;
    }

    function renderKillChainInTab(chain) {
        try {
            if (!killChainTabViewer) return;
            if (!chain || !Array.isArray(chain.stages) || chain.stages.length === 0) { showKillChainEmptyState(); return; }

            stopKillChainAnimation();

            const esc = (s) => String(s == null ? '' : s);
            const chainThreatId = chain.threatId || (chain.threat && (chain.threat.id || chain.threat.threatId));
            const chainThreat = chainThreatId ? getThreatById(chainThreatId) : null;
            const threatFallbackRefs = chainThreat ? buildThreatGraphRefs(chainThreat) : null;
            const stages = chain.stages.map((stage, index) => {
                const attackTreeRefs = extractKillChainAttackTreeRefs(stage, chainThreatId);
                const graphRefs = (() => {
                    const refs = extractKillChainGraphRefs(stage);
                    if (threatFallbackRefs) {
                        if ((!refs.components || refs.components.length === 0) && threatFallbackRefs.components.length) {
                            refs.components = threatFallbackRefs.components.slice();
                        }
                        if ((!refs.assets || refs.assets.length === 0) && threatFallbackRefs.assets.length) {
                            refs.assets = threatFallbackRefs.assets.slice();
                        }
                        if ((!refs.dataFlows || refs.dataFlows.length === 0) && threatFallbackRefs.dataFlows.length) {
                            refs.dataFlows = threatFallbackRefs.dataFlows.slice();
                        }
                    }
                    return refs;
                })();
                return {
                    index,
                    name: esc(stage.name || ''),
                    description: esc(stage.description || ''),
                    detections: Array.isArray(stage.detections) ? stage.detections : [],
                    mitigations: Array.isArray(stage.mitigations) ? stage.mitigations : [],
                    notApplicableReason: esc(stage.notApplicableReason || ''),
                    preconditions: Array.isArray(stage.preconditions) ? stage.preconditions : [],
                    effects: Array.isArray(stage.effects) ? stage.effects : [],
                    confidence: esc(stage.confidence || ''),
                    attckTechniques: Array.isArray(stage.attckTechniques) ? stage.attckTechniques : [],
                    graphRefs,
                    resolvedGraphRefs: null,
                    attackTreeRefs,
                    _attackTreeContext: null,
                    // Enhanced fields (Phase 2 & 3)
                    narrative: stage.narrative || null,
                    transition: stage.transition || null,
                    defenderPerspective: stage.defenderPerspective || null,
                    criticalMoment: stage.criticalMoment || null,
                    temporal: stage.temporal || null,
                    impact: stage.impact || null,
                    abstraction: stage.abstraction || null,
                };
            });

            if (!stages.length) { showKillChainEmptyState(); return; }

            const normalizedThreatId = chainThreatId != null ? normalizeGraphRefValue(chainThreatId) : '';
            killChainAnimationContext.chainThreatId = normalizedThreatId || (chainThreat && chainThreat.id != null
                ? normalizeGraphRefValue(chainThreat.id)
                : null);
            const threatContext = collectKillChainThreatContext(chain, chainThreat);
            if (killChainAnimationContext.chainThreatId) {
                threatContext.ids.push(killChainAnimationContext.chainThreatId);
            }
            const uniqueIds = new Set();
            threatContext.ids.forEach(id => {
                const normalized = normalizeGraphRefValue(id).trim();
                if (normalized) uniqueIds.add(normalized);
            });
            killChainAnimationContext.chainThreatIds = Array.from(uniqueIds);
            const uniqueNames = new Set();
            threatContext.names.forEach(name => {
                if (typeof name === 'string') {
                    const trimmed = name.trim();
                    if (trimmed) uniqueNames.add(trimmed);
                }
            });
            killChainAnimationContext.chainThreatNames = Array.from(uniqueNames);

            let defaultAttackTreeId = chain.attackTreeId || (chain.attackTree && chain.attackTree.id);
            if (!defaultAttackTreeId && normalizedThreatId) {
                const match = findAttackTreeByThreat(normalizedThreatId);
                if (match && match.id != null) defaultAttackTreeId = match.id;
            }
            if (!defaultAttackTreeId) {
                const stageCandidate = stages.find(st => st.attackTreeRefs && st.attackTreeRefs.treeId);
                if (stageCandidate && stageCandidate.attackTreeRefs.treeId) {
                    defaultAttackTreeId = stageCandidate.attackTreeRefs.treeId;
                } else if (stageCandidate && stageCandidate.attackTreeRefs.threatId) {
                    const byThreat = findAttackTreeByThreat(stageCandidate.attackTreeRefs.threatId);
                    if (byThreat && byThreat.id != null) defaultAttackTreeId = byThreat.id;
                }
            }
            killChainAnimationContext.chainAttackTreeId = defaultAttackTreeId ? normalizeGraphRefValue(defaultAttackTreeId) : null;

            const describeGraphRefs = (refs) => {
                if (!refs) return '';
                const segments = [];
                if (refs.components && refs.components.length) {
                    const names = refs.components.map(id => {
                        const node = nodeMap.get(id);
                        const label = node && node.label ? node.label : id.replace(/^component-/, '');
                        return escapeHtml(label);
                    });
                    segments.push(`Components: ${names.join(', ')}`);
                }
                if (refs.assets && refs.assets.length) {
                    const names = refs.assets.map(id => {
                        const node = nodeMap.get(id);
                        const label = node && node.label ? node.label : id.replace(/^asset-/, '');
                        return escapeHtml(label);
                    });
                    segments.push(`Assets: ${names.join(', ')}`);
                }
                if (refs.dataFlows && refs.dataFlows.length) {
                    const names = refs.dataFlows.map(id => {
                        const edge = edgeMap.get(id);
                        const label = edge && edge.label ? edge.label : id.replace(/^flow-/, 'Flow ');
                        return escapeHtml(label);
                    });
                    segments.push(`Data Flows: ${names.join(', ')}`);
                }
                return segments.join(' \u2022 ');
            };

            let timeline = '<div class="mb-2"><div class="d-flex align-items-center gap-2 flex-wrap">';
            stages.forEach((st, i) => {
                const muted = (!st.description && !!st.notApplicableReason);
                const cls = muted ? 'badge bg-secondary' : 'badge bg-primary';
                const label = st.name || (`Stage ${i + 1}`);
                timeline += `<span class="${cls}">${i + 1}. ${label}</span>`;
                if (i < stages.length - 1) timeline += '<span class="text-muted">\u2192</span>';
            });
            timeline += '</div></div>';

            let html = `${timeline}<div class="d-flex flex-wrap gap-3">`;
            stages.forEach((st, i) => {
                html += buildEnhancedStageCardHTML(st, i, esc, escapeHtml);
            });
            html += '</div>';
            killChainTabViewer.innerHTML = html;

            const stageElements = Array.from(killChainTabViewer.querySelectorAll('[data-killchain-stage-index]'));
            killChainAnimationContext.stageElements = stageElements;
            killChainAnimationContext.controlEl = killChainPlayPauseBtn || null;
            killChainAnimationContext.statusEl = killChainPlaybackStatus || null;
            killChainAnimationContext.progressEl = killChainProgressBar || null;
            killChainAnimationContext.progressLabelEl = killChainProgressLabel || null;
            killChainAnimationContext.stages = stages.slice();
            killChainAnimationContext.chainId = String(chain.id || chain.title || chain.name || '');
            killChainAnimationContext.currentIndex = -1;
            killChainAnimationContext.isPlaying = false;

            resetKillChainProgress(stages.length);
            updateKillChainPlaybackButtonState(false);
            updateKillChainNavigationButtons();

            updateKillChainStatusMessage(KILL_CHAIN_PLAYBACK_DEFAULT_STATUS);
            if (killChainPlayPauseBtn) {
                killChainPlayPauseBtn.disabled = false;
                killChainPlayPauseBtn.setAttribute('aria-disabled', 'false');
                killChainPlayPauseBtn.setAttribute('aria-pressed', 'false');
                killChainPlayPauseBtn.classList.remove('btn-primary');
                killChainPlayPauseBtn.classList.add('btn-outline-primary');
                if (killChainPlayPauseHandler) {
                    killChainPlayPauseBtn.removeEventListener('click', killChainPlayPauseHandler);
                }
                killChainPlayPauseHandler = () => {
                    animateKillChain({
                        chainId: chain.id || chain.title || '',
                        stages,
                        controlEl: killChainPlayPauseBtn,
                        statusEl: killChainPlaybackStatus,
                        stageElements,
                        progressEl: killChainProgressBar,
                        progressLabelEl: killChainProgressLabel,
                        delayMs: chain.animationDelayMs || chain.stageDelayMs || chain.delayMs,
                    });
                };
                killChainPlayPauseBtn.addEventListener('click', killChainPlayPauseHandler);
                updateKillChainPlaybackButtonState(false);
            }

            stageElements.forEach((el) => {
                if (!el) return;
                const idx = Number.parseInt(el.getAttribute('data-killchain-stage-index'), 10);
                if (!Number.isInteger(idx)) return;
                el.addEventListener('click', () => selectKillChainStage(idx));
                el.addEventListener('keydown', (event) => {
                    if (event.key === 'Enter' || event.key === ' ' || event.key === 'Spacebar') {
                        event.preventDefault();
                        selectKillChainStage(idx);
                    }
                });
            });
        } catch (_) { showKillChainEmptyState(); }
    }

    // Lightweight client-side validator for Kill Chain; returns [] if OK or list of issues
    function validateKillChain(chain) {
        const issues = [];
        if (!chain || typeof chain !== 'object') { issues.push('Kill Chain must be an object.'); return issues; }
        if (!chain.id) issues.push('Missing id.');
        if (!chain.title) issues.push('Missing title.');
        if (!Array.isArray(chain.stages) || chain.stages.length === 0) issues.push('stages must be a non-empty array.');
        const canonical = ['Reconnaissance','Weaponization','Delivery','Exploitation','Installation','Command and Control','Actions on Objectives'];
        const names = new Set((Array.isArray(chain.stages) ? chain.stages : []).map(s => (s && s.name) ? String(s.name).trim() : ''));
        canonical.forEach(n => { if (!names.has(n)) issues.push(`Missing canonical stage: ${n}`); });
        (chain.stages || []).forEach((s, idx) => {
            if (!s || typeof s !== 'object') { issues.push(`Stage #${idx+1} must be an object`); return; }
            const name = s.name || `Stage ${idx+1}`;
            const desc = (s.description || '').toString().trim();
            const nar = (s.notApplicableReason || '').toString().trim();
            if (!desc && !nar) issues.push(`${name}: provide description or notApplicableReason.`);
            const conf = s.confidence;
            if (conf && ['Low','Medium','High'].indexOf(conf) === -1) issues.push(`${name}: confidence must be Low|Medium|High.`);
            const att = s.attckTechniques;
            if (att && !Array.isArray(att)) issues.push(`${name}: attckTechniques must be an array.`);
        });
        return issues;
    }
    try { window.validateKillChain = validateKillChain; } catch(_) {}

    if (killChainSelect) {
        killChainSelect.addEventListener('change', () => {
            const sel = killChainSelect.value;
            const kc = getKillChainById(sel);
            renderKillChainInTab(kc);
        });
    }

    if (killChainPrevBtn) {
        killChainPrevBtn.addEventListener('click', () => manualStepKillChain(-1));
    }

    if (killChainNextBtn) {
        killChainNextBtn.addEventListener('click', () => manualStepKillChain(1));
    }

    function setKillChainSpeed(speed) {
        const validSpeed = Math.max(0.1, Math.min(10, Number(speed) || 1));
        killChainAnimationContext.speedMultiplier = validSpeed;

        // Update button states
        const speedButtons = document.querySelectorAll('[data-speed]');
        speedButtons.forEach(btn => {
            const btnSpeed = Number(btn.getAttribute('data-speed'));
            if (btnSpeed === validSpeed) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });
    }

    // Speed control buttons
    const speedButtons = document.querySelectorAll('[data-speed]');
    speedButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const speed = Number(btn.getAttribute('data-speed'));
            setKillChainSpeed(speed);
        });
    });

    // Abstraction level switcher
    const abstractionLevelInputs = document.querySelectorAll('input[name="killChainAbstractionLevel"]');
    abstractionLevelInputs.forEach(input => {
        input.addEventListener('change', (event) => {
            const level = event.target.value; // 'executive', 'operational', or 'technical'

            // Hide all abstraction levels first
            document.querySelectorAll('.kill-chain-abstraction-executive, .kill-chain-abstraction-operational, .kill-chain-abstraction-technical').forEach(el => {
                el.style.display = 'none';
            });

            // Show the selected level
            document.querySelectorAll(`.kill-chain-abstraction-${level}`).forEach(el => {
                el.style.display = 'block';
            });
        });
    });

    // Story mode toggle
    const narrativeToggle = document.getElementById('killChainShowNarrative');
    if (narrativeToggle) {
        narrativeToggle.addEventListener('change', (event) => {
            const showNarrative = event.target.checked;
            document.querySelectorAll('.kill-chain-narrative, .kill-chain-transition, .kill-chain-defender, .kill-chain-critical').forEach(el => {
                el.style.display = showNarrative ? 'block' : 'none';
            });
        });
    }

    // Keyboard shortcuts for kill chain navigation
    document.addEventListener('keydown', (event) => {
        // Don't trigger shortcuts when typing in inputs, textareas, or contenteditable elements
        const target = event.target;
        if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' ||
            target.isContentEditable || target.closest('[contenteditable="true"]'))) {
            return;
        }

        // Only activate shortcuts when kill chain has stages loaded
        const ctx = killChainAnimationContext;
        if (!ctx.stages || ctx.stages.length === 0) return;

        // Check if Kill Chain tab is visible/active (optional - helps avoid conflicts)
        const killChainTab = document.querySelector('[data-bs-target="#killChainTab"]');
        if (killChainTab && !killChainTab.classList.contains('active')) return;

        switch (event.key) {
            case ' ': // Space - Play/Pause
                event.preventDefault();
                if (killChainPlayPauseBtn && !killChainPlayPauseBtn.disabled) {
                    killChainPlayPauseBtn.click();
                }
                break;

            case 'ArrowLeft': // Previous stage
                event.preventDefault();
                if (killChainPrevBtn && !killChainPrevBtn.disabled) {
                    manualStepKillChain(-1);
                }
                break;

            case 'ArrowRight': // Next stage
                event.preventDefault();
                if (killChainNextBtn && !killChainNextBtn.disabled) {
                    manualStepKillChain(1);
                }
                break;

            case 'Escape': // Stop animation
                event.preventDefault();
                stopKillChainAnimation();
                break;
        }
    });

    if (killChainDeleteBtn) {
        killChainDeleteBtn.addEventListener('click', () => {
            try {
                const sel = killChainSelect && killChainSelect.value;
                if (!sel) { alert('No Kill Chain selected.'); return; }
                const kc = getKillChainById(sel);
                if (!kc) { alert('Selected Kill Chain not found.'); return; }
                if (!confirm(`Delete Kill Chain "${kc.title || kc.id || sel}"? This cannot be undone.`)) return;
                if (Array.isArray(threatModel.killChains)) {
                    threatModel.killChains = threatModel.killChains.filter(k => String(k.id) !== String(kc.id));
                }
                markDirty();
                populateKillChainSelect(killChainSelect);
                renderKillChainInTab(getKillChainById(killChainSelect && killChainSelect.value));
            } catch (_) { alert('Failed to delete Kill Chain.'); }
        });
    }

    if (killChainEditBtn) {
        killChainEditBtn.addEventListener('click', () => {
            try {
                const sel = killChainSelect && killChainSelect.value;
                if (!sel) { alert('No Kill Chain selected.'); return; }
                const kc = getKillChainById(sel);
                if (!kc) { alert('Selected Kill Chain not found.'); return; }
                const text = prompt('Edit Kill Chain JSON', JSON.stringify(kc, null, 2));
                if (!text) return;
                let obj;
                try { obj = JSON.parse(text); } catch (e) { alert('Invalid JSON: ' + e); return; }
                // Validate
                try {
                    const issues = validateKillChain(obj);
                    if (issues && issues.length) { alert('Validation failed:\n' + issues.map(x => '- ' + x).join('\n')); return; }
                } catch(_) {}
                if (!obj || !Array.isArray(obj.stages)) { alert('Expected an object with stages[].'); return; }
                // Replace existing by id
                const arr = Array.isArray(threatModel.killChains) ? threatModel.killChains : (threatModel.killChains = []);
                const idx = arr.findIndex(k => String(k.id) === String(kc.id));
                if (idx >= 0) arr[idx] = obj; else arr.push(obj);
                markDirty();
                populateKillChainSelect(killChainSelect);
                const id = obj.id || kc.id;
                if (killChainSelect && id) { killChainSelect.value = String(id); }
                renderKillChainInTab(obj);
            } catch (_) { alert('Failed to edit Kill Chain.'); }
        });
    }

    window.addEventListener('killchain:add', (ev) => {
        try {
            const chain = (ev && ev.detail && ev.detail.chain) || null;
            if (!chain) return;
            if (!Array.isArray(threatModel.killChains)) threatModel.killChains = [];
            if (!chain.id) chain.id = 'kc-' + (threatModel.killChains.length + 1);
            assignKillChainTitle(chain, chain && chain.threatId ? { id: chain.threatId } : null);
            threatModel.killChains.push(chain);
            markDirty();
            populateKillChainSelect(killChainSelect);
            if (killChainSelect) { killChainSelect.value = String(chain.id); killChainSelect.dispatchEvent(new Event('change')); }
        } catch (_) {}
    });

    if (attackTreeToggleViewBtn) {
        attackTreeToggleViewBtn.addEventListener('click', () => {
            attackTreeViewMode = (attackTreeViewMode === 'diagram') ? 'text' : 'diagram';
            // Update button label/icon to reflect current mode
            if (attackTreeToggleViewBtn) {
                if (attackTreeViewMode === 'diagram') {
                    attackTreeToggleViewBtn.innerHTML = '<i class="bi bi-diagram-3 me-1"></i>Diagram View';
                } else {
                    attackTreeToggleViewBtn.innerHTML = '<i class="bi bi-list-ul me-1"></i>Text View';
                    clearAttackTreeHighlights();
                }
            }
            // Ensure a selection exists and render the selected tree immediately
            let sel = attackTreeSelect && attackTreeSelect.value;
            let tree = getSelectedTreeById(sel);
            if (!tree && attackTreeSelect && attackTreeSelect.options && attackTreeSelect.options.length > 0) {
                // Default to first available tree when none selected
                attackTreeSelect.selectedIndex = 0;
                sel = attackTreeSelect.value;
                tree = getSelectedTreeById(sel);
            }
            if (tree) {
                renderAttackTreeInTab(tree);
                if (attackTreeViewMode === 'diagram') {
                    const ctx = killChainAnimationContext || {};
                    const currentStage = Array.isArray(ctx.stages) && ctx.currentIndex >= 0
                        ? ctx.stages[ctx.currentIndex]
                        : null;
                    if (currentStage) {
                        highlightAttackTreeForKillChainStage(currentStage);
                    }
                }
            } else {
                showAttackTreeEmptyState();
            }
        });
    }

    if (attackTreeEditMetaBtn) {
        attackTreeEditMetaBtn.addEventListener('click', () => {
            try {
                const sel = attackTreeSelect && attackTreeSelect.value;
                const tree = sel ? getSelectedTreeById(sel) : null;
                if (!tree) {
                    alert('Select an attack tree to edit its info.');
                    return;
                }
                openEditAttackTreeMeta(tree);
            } catch (_) {}
        });
    }

    async function refreshAttackTreesFromServer() {
        try {
            if (!taskId) return;
            const res = await fetch(`/get_task_data/${taskId}`);
            if (!res.ok) return;
            const data = await res.json();
            // Update only parts we need for the tab
            if (data && typeof data === 'object') {
                if (Array.isArray(data.threats)) {
                    threatModel.threats = data.threats;
                }
                const trees = getAttackTreesArray(data);
                if (Array.isArray(trees)) {
                    threatModel.attackTrees = trees;
                }
                // Keep threats in sync with trees
                ensureAttackTreeThreatsPresent(threatModel);
                try { window.currentThreatModel = threatModel; } catch (_) {}
            }
        } catch (_) { /* ignore refresh errors silently */ }
    }

    function showAttackTreeEmptyState() {
        if (!attackTreeTabViewer) return;
        attackTreeTabViewer.innerHTML = `
            <div class="alert alert-info d-flex justify-content-between align-items-center">
                <div>
                    <strong>No attack trees yet.</strong>
                    <span class="ms-1">Create one manually or use the LLM integration for suggestions.</span>
                </div>
                <button type="button" class="btn btn-primary btn-sm" id="attackTreeGoGenerateBtn">
                    <i class="bi bi-magic me-1"></i>Open Attack Tree Tools
                </button>
            </div>
        `;
        const btn = document.getElementById('attackTreeGoGenerateBtn');
        if (btn) {
            btn.addEventListener('click', () => {
                try {
                    openAddAttackTree();
                    const tabBtn = document.getElementById('tab-attacktrees');
                    if (tabBtn && window.bootstrap && window.bootstrap.Tab) {
                        const t = window.bootstrap.Tab.getOrCreateInstance(tabBtn);
                        t.show();
                    }
                } catch (_) {}
            });
        }
    }

    // Delete an attack tree from the model and refresh UI
    function deleteAttackTree(treeId) {
        try {
            if (Array.isArray(threatModel.attackTrees)) {
                threatModel.attackTrees = threatModel.attackTrees.filter(tr => tr && tr.id !== treeId);
            }
            populateAttackTreeSelect(attackTreeSelect);
            // If the deleted one was selected, clear view
            const sel = attackTreeSelect && attackTreeSelect.value;
            if (!sel || !getSelectedTreeById(sel)) {
                showAttackTreeEmptyState();
            }
            markDirty();
        } catch (_) {}
    }

    // Manual generation via Add Attack Tree modal
    if (confirmAddAttackTreeBtn) {
        confirmAddAttackTreeBtn.addEventListener('click', async () => {
            try {
                if (addAttackTreeError) addAttackTreeError.classList.add('d-none');
                const sel = addAtkThreatSelect && addAtkThreatSelect.value;
                const threat = getSelectedThreatById(sel);
                const tree = {
                    id: rid('atk-'),
                    title: threat ? `${threat.name || threat.id || 'Threat'} Attack Tree` : 'New Attack Tree',
                    threatId: threat ? threat.id : null,
                    root: {
                        id: rid('atkroot-'),
                        label: threat ? `${threat.name || threat.id || 'Threat'} Goal` : 'Root Goal',
                        type: 'LEAF',
                        children: []
                    }
                };
                assignAttackTreeTitle(tree, threat);
                if (!Array.isArray(threatModel.attackTrees)) threatModel.attackTrees = [];
                threatModel.attackTrees.push(tree);
                if (threat) threat.attackTreeId = tree.id;
                markDirty();
                populateAttackTreeSelect(attackTreeSelect);
                populateThreatsTable();
                populateAttackTreeThreatSelect(llmAttackTreeThreatSelect);
                if (addAttackTreeModal) addAttackTreeModal.hide();
                focusAttackTreeEditor(tree, { openNodeEditor: true });
                setAttackTreeStatus('Attack tree created. Edit the root goal to begin building your scenario.', 'success');
            } catch (e) {
                if (addAttackTreeError) { addAttackTreeError.textContent = e && e.message ? e.message : 'Failed to create attack tree.'; addAttackTreeError.classList.remove('d-none'); }
            }
        });
    }
    
    // Helper to get threats for a component
    function getThreatsForComponent(componentId) {
        if (!threatModel.threats) return [];
        
        return threatModel.threats.filter(threat => 
            threat.affectedComponents && 
            threat.affectedComponents.some(c => c === componentId || c === `component-${componentId}`)
        );
    }
    
    // Helper to get threats for a data flow
    function getThreatsForDataFlow(flowId) {
        if (!threatModel.threats) return [];
        
        return threatModel.threats.filter(threat => 
            threat.affectedDataFlows && 
            threat.affectedDataFlows.some(f => f === flowId || f === `flow-${flowId}`)
        );
    }
    
    // Helper to get components for an asset
    function getComponentsForAsset(assetId) {
        if (!threatModel.components) return [];

        return threatModel.components.filter(component =>
            component.assets && component.assets.includes(assetId)
        );
    }

    function normalizeAssetId(ref) {
        if (!ref) return null;
        if (typeof ref === 'string') return ref.trim();
        if (typeof ref === 'object' && ref.id != null) return String(ref.id).trim();
        return null;
    }

    function getThreatEndangeredAssets(threat) {
        if (!threat || typeof threat !== 'object') return [];
        const assetsById = new Map();
        const ensureAsset = (assetId, fallbackName) => {
            if (!assetId) return;
            const key = String(assetId);
            if (assetsById.has(key)) return;
            const assetMeta = (threatModel.assets || []).find(a => String(a.id) === key) || null;
            const name = fallbackName || (assetMeta && assetMeta.name) || key;
            assetsById.set(key, { id: key, name });
        };

        const direct = Array.isArray(threat.endangeredAssets) ? threat.endangeredAssets : [];
        direct.forEach(entry => {
            if (typeof entry === 'string') {
                ensureAsset(normalizeAssetId(entry));
            } else if (entry && typeof entry === 'object') {
                ensureAsset(normalizeAssetId(entry), entry.name && String(entry.name));
            }
        });
        if (assetsById.size) {
            return Array.from(assetsById.values()).sort((a, b) => a.name.localeCompare(b.name));
        }

        const includeAssetRef = (ref) => {
            const assetId = normalizeAssetId(ref);
            if (assetId) ensureAsset(assetId);
        };

        const affectedAssets = Array.isArray(threat.affectedAssets) ? threat.affectedAssets : [];
        affectedAssets.forEach(includeAssetRef);

        const components = Array.isArray(threatModel.components) ? threatModel.components : [];
        const dataFlows = Array.isArray(threatModel.dataFlows) ? threatModel.dataFlows : [];

        const affectedComponents = Array.isArray(threat.affectedComponents) ? threat.affectedComponents : [];
        affectedComponents.forEach(componentId => {
            const normalizedId = (typeof componentId === 'string' && componentId.startsWith('component-'))
                ? componentId.slice('component-'.length)
                : String(componentId);
            const component = components.find(c => c && String(c.id) === normalizedId);
            if (!component || !Array.isArray(component.assets)) return;
            component.assets.forEach(includeAssetRef);
        });

        const affectedFlows = Array.isArray(threat.affectedDataFlows) ? threat.affectedDataFlows : [];
        affectedFlows.forEach(flowId => {
            const normalizedId = (typeof flowId === 'string' && flowId.startsWith('flow-'))
                ? flowId.slice('flow-'.length)
                : String(flowId);
            const flow = dataFlows.find(f => f && String(f.id) === normalizedId);
            if (!flow || !Array.isArray(flow.assets)) return;
            flow.assets.forEach(includeAssetRef);
        });

        return Array.from(assetsById.values()).sort((a, b) => a.name.localeCompare(b.name));
    }

    function getThreatsEndangeringAsset(asset) {
        if (!asset || typeof asset !== 'object') return [];
        const threatsById = new Map();
        const ensureThreat = (threatId, fallback = {}) => {
            if (threatId == null) return;
            const key = String(threatId);
            if (threatsById.has(key)) return;
            const threatMeta = (threatModel.threats || []).find(t => t && String(t.id) === key) || null;
            const fallbackName = fallback && (fallback.name || fallback.text);
            const fallbackCategory = fallback && fallback.category;
            const fallbackDescription = fallback && (fallback.description || fallback.text);
            const name = fallbackName || (threatMeta && (threatMeta.name || threatMeta.text)) || key;
            const category = fallbackCategory || (threatMeta && threatMeta.category);
            const description = fallbackDescription || (threatMeta && (threatMeta.description || threatMeta.text)) || '';
            threatsById.set(key, { id: key, name, category, description });
        };

        const direct = Array.isArray(asset.endangeredByThreats) ? asset.endangeredByThreats : [];
        direct.forEach(entry => {
            if (typeof entry === 'string') {
                ensureThreat(entry);
            } else if (entry && typeof entry === 'object') {
                ensureThreat(entry.id, entry);
            }
        });
        if (threatsById.size) {
            return Array.from(threatsById.values()).sort((a, b) => a.name.localeCompare(b.name));
        }

        const threatenedAssets = Array.isArray(threatModel.threats) ? threatModel.threats : [];
        const assetId = normalizeAssetId(asset.id != null ? { id: asset.id } : null);
        threatenedAssets.forEach(threat => {
            if (!threat) return;
            const endangered = getThreatEndangeredAssets(threat);
            if (endangered.some(a => a.id === assetId)) {
                ensureThreat(threat.id, threat);
            }
        });

        return Array.from(threatsById.values()).sort((a, b) => a.name.localeCompare(b.name));
    }

    // Inline edit button removed; use top-right Edit controls instead
    
    // Handle click on a node or edge in the network
    function handleNetworkClick(params) {
        // Selecting any graph element should clear previous threat highlighting
        clearThreatHighlight();
        if (params.nodes.length > 0) {
            const nodeId = params.nodes[0];
            const node = nodeMap.get(nodeId);
            if (node) {
                showElementDetails(node);
                selectedElement = { type: node.type, originalData: node.originalData };
                updateEditButtonsState();
            }
        } else if (params.edges.length > 0) {
            const edgeId = params.edges[0];
            const edge = edgeMap.get(edgeId);
            if (edge && edge.originalData) {
                const el = { type: 'dataFlow', originalData: edge.originalData };
                showElementDetails(el);
                selectedElement = el;
                updateEditButtonsState();
            }
        }
    }
    
    // Update the network display based on the selected filter
    function updateNetworkDisplay(mode) {
        disableRiskOverlay();
        currentDisplayMode = mode;

        // Reset all nodes and edges to visible
        nodes.forEach(node => {
            nodes.update({ id: node.id, hidden: false });
        });
        
        edges.forEach(edge => {
            edges.update({ id: edge.id, hidden: false });
        });
        
        if (mode === DISPLAY_MODES.ALL) {
            // All elements are already visible
            return;
        }
        
        // Hide elements based on the selected mode
        if (mode === DISPLAY_MODES.COMPONENTS) {
            // Show only components
            nodes.forEach(node => {
                if (node.type !== 'component') {
                    nodes.update({ id: node.id, hidden: true });
                }
            });
            
            // Hide all edges
            edges.forEach(edge => {
                edges.update({ id: edge.id, hidden: true });
            });
        } else if (mode === DISPLAY_MODES.DATA_FLOWS) {
            // Show components and data flow edges
            nodes.forEach(node => {
                if (node.type !== 'component') {
                    nodes.update({ id: node.id, hidden: true });
                }
            });
            
            edges.forEach(edge => {
                if (edge.type !== 'dataFlow') {
                    edges.update({ id: edge.id, hidden: true });
                }
            });
        } else if (mode === DISPLAY_MODES.ASSETS) {
            // Show components, assets, and component-asset edges
            nodes.forEach(node => {
                if (node.type !== 'component' && node.type !== 'asset') {
                    nodes.update({ id: node.id, hidden: true });
                }
            });
            
            edges.forEach(edge => {
                if (edge.originalData && edge.originalData.type !== 'component-asset') {
                    edges.update({ id: edge.id, hidden: true });
                }
            });
        } else if (mode === DISPLAY_MODES.TRUST_BOUNDARIES) {
            // Emphasize trust boundaries: show components only; hide assets and all edges
            nodes.forEach(node => {
                if (node.type !== 'component') {
                    nodes.update({ id: node.id, hidden: true });
                }
            });

            // Hide all edges
            edges.forEach(edge => {
                edges.update({ id: edge.id, hidden: true });
            });
        }
    }
    
    // Render the threat model visualization
    function renderThreatModel() {
        disableRiskOverlay({ skipRedraw: true });
        // Create nodes and edges
        createComponentNodes();
        createAssetNodes();
        createDataFlowEdges();
        createTrustBoundaries();
        
        // Initialize the network
        initializeNetwork();
        
        // Populate the threats list
        populateThreatsTable();

    }
    
        // Threats filter chip handlers
    function toggleChip(el, callback) {
        if (!el) return;
        const on = el.getAttribute('data-active') === '1';
        el.setAttribute('data-active', on ? '0' : '1');
        el.classList.toggle('opacity-50', on);
        if (typeof callback === 'function') callback();
        else refreshThreatsList();
    }
    function resetChips(chips, callback) {
        const list = Array.isArray(chips) ? chips : [];
        list.forEach(chip => {
            if (!chip) return;
            chip.setAttribute('data-active', '0');
            chip.classList.add('opacity-50');
        });
        if (typeof callback === 'function') callback();
    }
    const primaryThreatChips = [filterChipAtkTree, filterChipAI, filterChipEmb3ed, filterChipReviewed, filterChipSevCritical, filterChipSevHigh, filterChipSevMedium, filterChipSevLow, filterChipSevUnknown];
    primaryThreatChips.forEach(el => { if (el) el.addEventListener('click', () => toggleChip(el)); });
    if (clearThreatFiltersBtn) {
        clearThreatFiltersBtn.addEventListener('click', () => resetChips(primaryThreatChips, refreshThreatsList));
    }
    const editThreatChips = [editFilterChipAtkTree, editFilterChipAI, editFilterChipEmb3ed, editFilterChipReviewed, editFilterChipSevCritical, editFilterChipSevHigh, editFilterChipSevMedium, editFilterChipSevLow, editFilterChipSevUnknown];
    editThreatChips.forEach(el => { if (el) el.addEventListener('click', () => toggleChip(el, refreshEditExistingThreatList)); });
    if (clearEditThreatFiltersBtn) {
        clearEditThreatFiltersBtn.addEventListener('click', () => resetChips(editThreatChips, refreshEditExistingThreatList));
    }
// Filter button event listeners
    showAllBtn && showAllBtn.addEventListener('click', () => updateNetworkDisplay(DISPLAY_MODES.ALL));
    // Components filter removed from UI; keep mode for internal use but no button binding
    if (showComponentsBtn) {
        showComponentsBtn.addEventListener('click', () => updateNetworkDisplay(DISPLAY_MODES.COMPONENTS));
    }
    showDataFlowsBtn && showDataFlowsBtn.addEventListener('click', () => updateNetworkDisplay(DISPLAY_MODES.DATA_FLOWS));
    showAssetsBtn && showAssetsBtn.addEventListener('click', () => updateNetworkDisplay(DISPLAY_MODES.ASSETS));
    showTrustBoundariesBtn && showTrustBoundariesBtn.addEventListener('click', () => updateNetworkDisplay(DISPLAY_MODES.TRUST_BOUNDARIES));

    if (toggleRiskOverlayBtn) {
        toggleRiskOverlayBtn.addEventListener('click', () => {
            if (riskOverlayActive) {
                disableRiskOverlay();
            } else {
                riskOverlayActive = true;
                applyRiskOverlayToNodes();
            }
        });
    }

    updateRiskOverlayButton();
    updateRiskOverlayLegend();

    // ----------------------
    // Edit toolbar handlers
    // ----------------------
    const toggleEditBtn = document.getElementById('toggleEditBtn');
    const editControlsGroup = document.getElementById('editControlsGroup');
    const editTypeSelect = document.getElementById('editTypeSelect');
    const addByTypeBtn = document.getElementById('addByTypeBtn');
    const editExistingBtn = document.getElementById('editExistingBtn');

    function currentEditType() { return editTypeSelect ? editTypeSelect.value : ''; }
    function updateEditButtonsState() {
        const hasType = !!currentEditType();
        if (addByTypeBtn) addByTypeBtn.disabled = !(editMode && hasType);
        if (editExistingBtn) editExistingBtn.disabled = !(editMode && hasType);
        if (editTypeSelect) editTypeSelect.disabled = !editMode;
    }

    function setEditEnabled(enabled) {
        editMode = enabled;
        if (toggleEditBtn) toggleEditBtn.classList.toggle('active', enabled);
        if (editControlsGroup) editControlsGroup.classList.toggle('d-none', !enabled);
        updateEditButtonsState();
        // Dragging is always enabled now; no need to toggle here
    }

    if (toggleEditBtn) {
        setEditEnabled(false);
        toggleEditBtn.addEventListener('click', () => setEditEnabled(!editMode));
        updateEditButtonsState();
    }

    if (editTypeSelect) editTypeSelect.disabled = true;

    // Turn off Edit mode when the sidebar menu closes
    const menuPanel = document.getElementById('menuPanel');
    if (menuPanel) {
        menuPanel.addEventListener('show.bs.offcanvas', () => {
            document.body.classList.add('menu-panel-open');
        });
        menuPanel.addEventListener('hide.bs.offcanvas', () => {
            document.body.classList.remove('menu-panel-open');
        });
        menuPanel.addEventListener('hidden.bs.offcanvas', () => {
            if (editMode) setEditEnabled(false);
            document.body.classList.remove('menu-panel-open');
        });
    }

    // Add Component
    const addComponentModal = getModal('addComponentModal');
    const compName = document.getElementById('compName');
    const compDesc = document.getElementById('compDesc');
    const compType = document.getElementById('compType');
    const compTrust = document.getElementById('compTrust');
    const compDfdElementType = document.getElementById('compDfdElementType');
    const compError = document.getElementById('compError');
    const confirmAddComponent = document.getElementById('confirmAddComponent');
    let editingComponentId = null;
    function openAddComponent() {
        if (compError) compError.classList.add('d-none');
        if (compName) compName.value = '';
        if (compDesc) compDesc.value = '';
        if (compType) compType.value = '';
        if (compTrust) compTrust.value = '';
        if (compDfdElementType) compDfdElementType.value = '';
        if (addComponentModal) addComponentModal.show();
    }
    if (confirmAddComponent) confirmAddComponent.addEventListener('click', () => {
        const name = (compName && compName.value.trim()) || '';
        if (!name) {
            if (compError) { compError.textContent = 'Name is required'; compError.classList.remove('d-none'); }
            return;
        }
        if (editingComponentId) {
            const comp = (threatModel.components || []).find(c => c.id === editingComponentId);
            if (comp) {
                comp.name = name;
                comp.description = (compDesc && compDesc.value) || '';
                comp.type = (compType && compType.value) || '';
                comp.trustLevel = (compTrust && compTrust.value) || '';
                comp.dfdElementType = (compDfdElementType && compDfdElementType.value) || '';
                const nodeId = `component-${comp.id}`;
                const props = getNodePropertiesForDfdType(comp);
                nodes.update({
                    id: nodeId,
                    label: wrapLabel(comp.name),  // Wrap text for multiline display
                    title: comp.description || comp.name,
                    shape: props.shape,
                    shapeProperties: props.shapeProperties,
                    borderWidth: props.borderWidth,
                    color: props.color,
                    originalColor: props.originalColor,
                    font: props.font
                });
            }
            editingComponentId = null;
            const lbl = document.getElementById('addComponentModalLabel'); if (lbl) lbl.textContent = 'Add Component';
            if (confirmAddComponent) confirmAddComponent.textContent = 'Add';
            addComponentModal.hide();
            markDirty();
        } else {
            const component = {
                id: rid('c'),
                name,
                description: (compDesc && compDesc.value) || '',
                type: (compType && compType.value) || '',
                trustLevel: (compTrust && compTrust.value) || '',
                dfdElementType: (compDfdElementType && compDfdElementType.value) || '',
                assets: []
            };
            addComponent(component);
            addComponentModal.hide();
            markDirty();
        }
    });

    function openEditComponent(component) {
        if (!component) return;
        if (compError) compError.classList.add('d-none');
        editingComponentId = component.id;
        if (compName) compName.value = component.name || '';
        if (compDesc) compDesc.value = component.description || '';
        if (compType) compType.value = component.type || '';
        if (compTrust) compTrust.value = component.trustLevel || '';
        if (compDfdElementType) compDfdElementType.value = component.dfdElementType || '';
        const lbl = document.getElementById('addComponentModalLabel'); if (lbl) lbl.textContent = 'Edit Component';
        if (confirmAddComponent) confirmAddComponent.textContent = 'Save';
        if (addComponentModal) addComponentModal.show();
    }

    // Add Asset
    const addAssetModal = getModal('addAssetModal');
    const assetName = document.getElementById('assetName');
    const assetDesc = document.getElementById('assetDesc');
    const assetComponentsDiv = document.getElementById('assetComponents');
    const assetError = document.getElementById('assetError');
    const confirmAddAsset = document.getElementById('confirmAddAsset');
    let editingAssetId = null;

    function populateAssetComponents(selectedSet = new Set()) {
        if (!assetComponentsDiv) return;
        assetComponentsDiv.innerHTML = '';
        (threatModel.components || []).forEach(c => {
            const id = rid('chk');
            const wrap = document.createElement('div');
            wrap.className = 'form-check';
            const checked = selectedSet.has(c.id) ? 'checked' : '';
            wrap.innerHTML = `<input class="form-check-input" type="checkbox" id="${id}" value="${c.id}" ${checked}>
                              <label class="form-check-label" for="${id}">${c.name}</label>`;
            assetComponentsDiv.appendChild(wrap);
        });
    }

    function openEditAsset(asset) {
        if (!asset) return;
        if (assetError) assetError.classList.add('d-none');
        editingAssetId = asset.id;
        if (assetName) assetName.value = asset.name || '';
        if (assetDesc) assetDesc.value = asset.description || '';
        const selected = new Set((threatModel.components || []).filter(c => c.assets && c.assets.includes(asset.id)).map(c => c.id));
        populateAssetComponents(selected);
        const lbl = document.getElementById('addAssetModalLabel'); if (lbl) lbl.textContent = 'Edit Asset';
        const btn = document.getElementById('confirmAddAsset'); if (btn) btn.textContent = 'Save';
        if (addAssetModal) addAssetModal.show();
    }
    function openAddAsset() {
        if (assetError) assetError.classList.add('d-none');
        if (assetName) assetName.value = '';
        if (assetDesc) assetDesc.value = '';
        editingAssetId = null;
        populateAssetComponents();
        document.getElementById('addAssetModalLabel').textContent = 'Add Asset';
        document.getElementById('confirmAddAsset').textContent = 'Add';
        if (addAssetModal) addAssetModal.show();
    }
    if (confirmAddAsset) confirmAddAsset.addEventListener('click', () => {
        const name = (assetName && assetName.value.trim()) || '';
        if (!name) {
            if (assetError) { assetError.textContent = 'Name is required'; assetError.classList.remove('d-none'); }
            return;
        }
        if (editingAssetId) {
            // Save edits
            const asset = (threatModel.assets || []).find(a => a.id === editingAssetId);
            if (asset) {
                asset.name = name;
                asset.description = (assetDesc && assetDesc.value) || '';
                // Update node label/title
                const nodeId = `asset-${asset.id}`;
                nodes.update({ id: nodeId, label: wrapLabel(asset.name), title: asset.description || asset.name });  // Wrap text for multiline display
                // Update component links from checkboxes
                const selected = new Set(Array.from(assetComponentsDiv ? assetComponentsDiv.querySelectorAll('input[type=checkbox]:checked') : []).map(el => el.value));
                // Add missing links and remove unchecked
                (threatModel.components || []).forEach(c => {
                    const has = c.assets && c.assets.includes(asset.id);
                    if (selected.has(c.id) && !has) linkAssetToComponent(c.id, asset.id);
                    if (!selected.has(c.id) && has) unlinkAssetFromComponent(c.id, asset.id);
                });
            }
        } else {
            const asset = { id: rid('a'), name, description: (assetDesc && assetDesc.value) || '' };
            addAsset(asset);
            // Link to selected components
            const selected = Array.from(assetComponentsDiv ? assetComponentsDiv.querySelectorAll('input[type=checkbox]:checked') : []).map(el => el.value);
            selected.forEach(cid => linkAssetToComponent(cid, asset.id));
        }
        addAssetModal.hide();
        markDirty();
    });

    // Add Data Flow
    const addFlowModal = getModal('addFlowModal');
    const addFlowModalEl = document.getElementById('addFlowModal');
    const flowSource = document.getElementById('flowSource');
    const flowDest = document.getElementById('flowDest');
    const flowDesc = document.getElementById('flowDesc');
    const flowClass = document.getElementById('flowClass');
    const flowError = document.getElementById('flowError');
    const confirmAddFlow = document.getElementById('confirmAddFlow');
    let editingFlowId = null;
    function populateFlowComponentSelects() {
        if (!threatModel.components) return;
        const opts = threatModel.components.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
        if (flowSource) flowSource.innerHTML = opts;
        if (flowDest) flowDest.innerHTML = opts;
    }
    // Allow selecting source/destination by clicking components in the graph while the modal is open
    let flowPickClickHandler = null;
    function enableFlowPickClicks() {
        if (!network || flowPickClickHandler) return;
        flowPickClickHandler = (params) => {
            if (!params || !params.nodes || params.nodes.length === 0) return;
            const nodeId = params.nodes[0];
            const node = nodeMap.get(nodeId);
            if (!node || node.type !== 'component' || !node.originalData) return;
            const compId = node.originalData.id;
            // Set first empty: source first, then destination; avoid same for both
            if (flowSource && (!flowSource.value || flowSource.value === '')) {
                flowSource.value = compId;
            } else if (flowDest && (!flowDest.value || flowDest.value === '')) {
                if (flowSource && flowSource.value === compId) return; // ignore same as source
                flowDest.value = compId;
            } else {
                // Both already set: update destination for convenience
                if (flowSource && flowSource.value !== compId) {
                    flowDest.value = compId;
                }
            }
        };
        network.on('click', flowPickClickHandler);
    }
    function disableFlowPickClicks() {
        if (network && flowPickClickHandler) {
            network.off('click', flowPickClickHandler);
            flowPickClickHandler = null;
        }
    }
    if (addFlowModalEl) {
        addFlowModalEl.addEventListener('hidden.bs.modal', disableFlowPickClicks);
    }

    function openAddFlow() {
        if (flowError) flowError.classList.add('d-none');
        populateFlowComponentSelects();
        if (flowDesc) flowDesc.value = '';
        if (flowClass) flowClass.value = '';
        // Enable picking by clicking component nodes while dialog is open
        enableFlowPickClicks();
        if (addFlowModal) addFlowModal.show();
    }
    if (confirmAddFlow) confirmAddFlow.addEventListener('click', () => {
        const src = flowSource ? flowSource.value : '';
        const dst = flowDest ? flowDest.value : '';
        if (!src || !dst || src === dst) {
            if (flowError) { flowError.textContent = 'Choose distinct source and destination'; flowError.classList.remove('d-none'); }
            return;
        }
        if (editingFlowId) {
            const flow = (threatModel.dataFlows || []).find(f => f.id === editingFlowId);
            if (flow) {
                flow.source = src;
                flow.destination = dst;
                flow.description = (flowDesc && flowDesc.value) || '';
                flow.dataClassification = (flowClass && flowClass.value) || '';
                const edgeId = `flow-${flow.id}`;
                const fromId = `component-${flow.source}`;
                const toId = `component-${flow.destination}`;
                edges.update({ id: edgeId, from: fromId, to: toId, label: flow.description || `Flow ${flow.id}`, title: `Data Classification: ${flow.dataClassification || 'Unclassified'}` });
            }
            editingFlowId = null;
            const lbl = document.getElementById('addFlowModalLabel'); if (lbl) lbl.textContent = 'Add Data Flow';
            const btn = document.getElementById('confirmAddFlow'); if (btn) btn.textContent = 'Add';
            if (flowSource) flowSource.disabled = false;
            if (flowDest) flowDest.disabled = false;
            addFlowModal.hide();
            markDirty();
        } else {
            const flow = {
                id: rid('f'),
                source: src,
                destination: dst,
                description: (flowDesc && flowDesc.value) || '',
                dataClassification: (flowClass && flowClass.value) || ''
            };
            addDataFlow(flow);
            addFlowModal.hide();
            markDirty();
        }
    });

    function openEditFlow(flow) {
        if (!flow) return;
        if (flowError) flowError.classList.add('d-none');
        editingFlowId = flow.id;
        populateFlowComponentSelects();
        if (flowSource) { flowSource.value = flow.source; flowSource.disabled = false; }
        if (flowDest) { flowDest.value = flow.destination; flowDest.disabled = false; }
        if (flowDesc) flowDesc.value = flow.description || '';
        if (flowClass) flowClass.value = flow.dataClassification || '';
        const lbl = document.getElementById('addFlowModalLabel'); if (lbl) lbl.textContent = 'Edit Data Flow';
        const btn = document.getElementById('confirmAddFlow'); if (btn) btn.textContent = 'Save';
        enableFlowPickClicks();
        if (addFlowModal) addFlowModal.show();
    }


    // Add Trust Boundary
    const addBoundaryModal = getModal('addBoundaryModal');
    const boundaryName = document.getElementById('boundaryName');
    const boundaryDesc = document.getElementById('boundaryDesc');
    const boundaryComponents = document.getElementById('boundaryComponents');
    const boundaryError = document.getElementById('boundaryError');
    const confirmAddBoundary = document.getElementById('confirmAddBoundary');
    let editingBoundaryId = null;
    function populateBoundaryComponents(selectedSet = new Set()) {
        if (!boundaryComponents) return;
        boundaryComponents.innerHTML = '';
        (threatModel.components || []).forEach(c => {
            const id = rid('chk');
            const wrap = document.createElement('div');
            wrap.className = 'form-check';
            const checked = selectedSet.has(c.id) ? 'checked' : '';
            wrap.innerHTML = `<input class="form-check-input" type="checkbox" id="${id}" value="${c.id}" ${checked}>
                              <label class="form-check-label" for="${id}">${c.name}</label>`;
            boundaryComponents.appendChild(wrap);
        });
    }

    function openAddBoundary() {
        if (boundaryError) boundaryError.classList.add('d-none');
        if (boundaryName) boundaryName.value = '';
        if (boundaryDesc) boundaryDesc.value = '';
        editingBoundaryId = null;
        const lbl = document.getElementById('addBoundaryModalLabel'); if (lbl) lbl.textContent = 'Add Trust Boundary';
        if (confirmAddBoundary) confirmAddBoundary.textContent = 'Add';
        populateBoundaryComponents();
        if (addBoundaryModal) addBoundaryModal.show();
    }

    if (confirmAddBoundary) confirmAddBoundary.addEventListener('click', () => {
        const name = (boundaryName && boundaryName.value.trim()) || '';
        if (!name) {
            if (boundaryError) { boundaryError.textContent = 'Name is required'; boundaryError.classList.remove('d-none'); }
            return;
        }
        const comps = Array.from(boundaryComponents ? boundaryComponents.querySelectorAll('input[type=checkbox]:checked') : [])
            .map(el => el.value);
        if (editingBoundaryId) {
            const b = (threatModel.trustBoundaries || []).find(x => x.id === editingBoundaryId);
            if (b) {
                b.name = name;
                b.description = (boundaryDesc && boundaryDesc.value) || '';
                b.components = comps;
            }
            editingBoundaryId = null;
            const lbl = document.getElementById('addBoundaryModalLabel'); if (lbl) lbl.textContent = 'Add Trust Boundary';
            if (confirmAddBoundary) confirmAddBoundary.textContent = 'Add';
            trustBoundaries = (threatModel.trustBoundaries || []).map(b => ({ ...b }));
            network && network.redraw();
            markDirty();
            addBoundaryModal.hide();
        } else {
            const boundary = { id: rid('b'), name, description: (boundaryDesc && boundaryDesc.value) || '', components: comps };
            addBoundary(boundary);
            addBoundaryModal.hide();
        }
    });

    function openEditBoundary(boundary) {
        if (!boundary) return;
        if (boundaryError) boundaryError.classList.add('d-none');
        editingBoundaryId = boundary.id;
        if (boundaryName) boundaryName.value = boundary.name || '';
        if (boundaryDesc) boundaryDesc.value = boundary.description || '';
        const selected = new Set((boundary.components || []).slice());
        populateBoundaryComponents(selected);
        const lbl = document.getElementById('addBoundaryModalLabel'); if (lbl) lbl.textContent = 'Edit Trust Boundary';
        if (confirmAddBoundary) confirmAddBoundary.textContent = 'Save';
        if (addBoundaryModal) addBoundaryModal.show();
    }


    // Add Threat
    const addThreatModal = getModal('addThreatModal');
    const threatIdDisplay = document.getElementById('threatIdDisplay');
    const threatName = document.getElementById('threatName');
    const threatCategory = document.getElementById('threatCategory');
    const threatDesc = document.getElementById('threatDesc');
    const riskConsiderationsInput = document.getElementById('riskConsiderations');
    const patientSafetyImpact = document.getElementById('patientSafetyImpact');
    const threatMitigationImplemented = document.getElementById('threatMitigationImplemented');
    const threatMitigationRequirementIdInput = document.getElementById('threatMitigationRequirementId');
    const threatComponentsDiv = document.getElementById('threatComponents');
    const threatFlowsDiv = document.getElementById('threatFlows');
    const threatError = document.getElementById('threatError');
    const confirmAddThreat = document.getElementById('confirmAddThreat');
    const threatCweIds = document.getElementById('threatCweIds');
    const threatMitigationFilter = document.getElementById('threatMitigationFilter');
    const threatMitigationList = document.getElementById('threatMitigationList');
    const selectedMitigationsContainer = document.getElementById('selectedMitigationsSummary');
    const threatLinkFilter = document.getElementById('threatLinkFilter');
    const threatLinkList = document.getElementById('threatLinkList');
    let currentThreatLinkExcludeId = null;
    // Mitigation modal elements
    const addMitigationModal = getModal('addMitigationModal');
    const mitIdInput = document.getElementById('mitId');
    const mitNameInput = document.getElementById('mitName');
    const mitTextInput = document.getElementById('mitText');
    const mitLevelSelect = document.getElementById('mitLevel');
    const mitError = document.getElementById('mitError');
    const confirmAddMitigationBtn = document.getElementById('confirmAddMitigation');
    let editingMitigationKey = null; // id or text
    // CVSS inputs
    const cvssVectorInput = document.getElementById('cvssVector');
    const cvssBaseScoreSpan = document.getElementById('cvssBaseScore');
    const cvssExploitabilitySpan = document.getElementById('cvssExploitability');
    const cvssSeveritySpan = document.getElementById('cvssSeverity');
    let editingThreatId = null;
    let threatCatalog = null;
    let selectedThreatCatalogDetail = null;
    let mitigationSelectionState = new Map();

    if (threatMitigationImplemented) {
        threatMitigationImplemented.addEventListener('change', () => {
            const setTo = !!threatMitigationImplemented.checked;
            mitigationSelectionState.forEach((entry, key) => {
                if (!entry) return;
                mitigationSelectionState.set(key, { ...entry, implemented: setTo });
            });
            renderSelectedMitigationsSummary();
        });
    }

    function deriveMitigationKey(source) {
        if (!source) return null;
        if (typeof source === 'string') {
            const trimmed = source.trim();
            return trimmed || null;
        }
        if (source.id != null) {
            const idStr = String(source.id).trim();
            if (idStr) return idStr;
        }
        const text = (source.text || source.name || '').toString().trim();
        if (text) return text;
        return null;
    }

    function normalizeMitigationSelection(source, existing) {
        const prior = existing ? { ...existing } : {};
        if (!source && !existing) return null;
        if (typeof source === 'string') {
            const trimmed = source.trim();
            if (!trimmed) return null;
            return {
                id: trimmed,
                text: trimmed,
                name: trimmed,
                implemented: prior.implemented ?? false
            };
        }
        const entry = { ...prior, ...source };
        if (entry.id != null) {
            const idStr = String(entry.id).trim();
            if (idStr) entry.id = idStr; else delete entry.id;
        }
        if (entry.text != null) entry.text = String(entry.text).trim();
        if (entry.name != null) entry.name = String(entry.name).trim();
        if (!entry.text && entry.name) entry.text = entry.name;
        if (!entry.name && entry.text) entry.name = entry.text;
        if (!entry.text && entry.id) entry.text = entry.id;
        if (!entry.name && entry.id) entry.name = entry.id;
        if (entry.level == null && entry.type != null) entry.level = entry.type;
        if (entry.level == null) delete entry.level;
        if (!entry.description) delete entry.description;
        if (entry.aiGenerated) entry.aiGenerated = true; else delete entry.aiGenerated;
        if (Object.prototype.hasOwnProperty.call(entry, 'implemented')) {
            entry.implemented = !!entry.implemented;
        } else if (prior && Object.prototype.hasOwnProperty.call(prior, 'implemented')) {
            entry.implemented = !!prior.implemented;
        } else {
            entry.implemented = false;
        }
        entry.source = entry.source || (source && source.source) || undefined;
        delete entry.type;
        return (entry.id || entry.text || entry.name) ? entry : null;
    }

    function renderSelectedMitigationsSummary() {
        if (!selectedMitigationsContainer) return;
        selectedMitigationsContainer.innerHTML = '';
        const entries = Array.from(mitigationSelectionState.entries())
            .map(([key, value]) => ({ key, value }))
            .sort((a, b) => {
                const textA = (a.value && (a.value.text || a.value.name || a.value.id || '')).toString().toLowerCase();
                const textB = (b.value && (b.value.text || b.value.name || b.value.id || '')).toString().toLowerCase();
                return textA.localeCompare(textB);
            });
        if (!entries.length) {
            if (threatMitigationImplemented) {
                threatMitigationImplemented.indeterminate = false;
                threatMitigationImplemented.checked = false;
            }
            const empty = document.createElement('div');
            empty.className = 'text-muted small mb-0';
            empty.textContent = 'No mitigation proposals selected.';
            selectedMitigationsContainer.appendChild(empty);
            return;
        }
        const implementedCount = entries.filter(({ value }) => value && value.implemented).length;
        if (threatMitigationImplemented) {
            threatMitigationImplemented.indeterminate = implementedCount > 0 && implementedCount < entries.length;
            threatMitigationImplemented.checked = implementedCount === entries.length;
        }
        const summary = document.createElement('div');
        summary.className = 'small text-muted mb-2';
        summary.textContent = `${implementedCount} of ${entries.length} mitigation${entries.length === 1 ? '' : 's'} implemented.`;
        selectedMitigationsContainer.appendChild(summary);
        entries.forEach(({ key, value }, idx) => {
            const card = document.createElement('div');
            card.className = 'card mb-2';
            const body = document.createElement('div');
            body.className = 'card-body p-2';
            const layout = document.createElement('div');
            layout.className = 'd-flex align-items-start justify-content-between gap-2';
            const info = document.createElement('div');
            info.className = 'flex-grow-1';
            const title = document.createElement('div');
            title.className = 'fw-semibold small';
            title.textContent = value.name || value.text || value.id || `Mitigation ${idx + 1}`;
            info.appendChild(title);
            const badgeRow = document.createElement('div');
            badgeRow.className = 'd-flex align-items-center gap-2 flex-wrap mt-1';
            let hasBadge = false;
            if (value.level) {
                const levelBadge = document.createElement('span');
                levelBadge.className = 'badge bg-info';
                levelBadge.textContent = value.level;
                badgeRow.appendChild(levelBadge);
                hasBadge = true;
            }
            if (value.aiGenerated) {
                const aiBadge = document.createElement('span');
                aiBadge.className = 'badge bg-secondary';
                aiBadge.textContent = 'AI';
                badgeRow.appendChild(aiBadge);
                hasBadge = true;
            }
            if (hasBadge) info.appendChild(badgeRow);
            if (value.description) {
                const desc = document.createElement('div');
                desc.className = 'small text-muted mt-1';
                desc.textContent = value.description;
                info.appendChild(desc);
            }
            const switchWrap = document.createElement('div');
            switchWrap.className = 'form-check form-switch m-0';
            const safeKey = key.replace(/[^a-zA-Z0-9_-]/g, '') || `mit${idx}`;
            const input = document.createElement('input');
            input.type = 'checkbox';
            input.className = 'form-check-input selected-mitigation-toggle';
            input.id = `selectedMitigationToggle-${safeKey}-${idx}`;
            input.dataset.mitigationKey = key;
            input.checked = !!value.implemented;
            const label = document.createElement('label');
            label.className = 'form-check-label small';
            label.setAttribute('for', input.id);
            label.textContent = value.implemented ? 'Implemented' : 'Pending';
            input.addEventListener('change', () => {
                const stored = mitigationSelectionState.get(key);
                if (stored) {
                    stored.implemented = !!input.checked;
                }
                renderSelectedMitigationsSummary();
            });
            switchWrap.appendChild(input);
            switchWrap.appendChild(label);
            layout.appendChild(info);
            layout.appendChild(switchWrap);
            body.appendChild(layout);
            card.appendChild(body);
            selectedMitigationsContainer.appendChild(card);
        });
    }

    function handleMitigationSelectionChange(key, source, checked) {
        if (!key) return;
        if (checked) {
            const existing = mitigationSelectionState.get(key);
            const normalized = normalizeMitigationSelection(source, existing);
            if (normalized) mitigationSelectionState.set(key, normalized);
        } else {
            mitigationSelectionState.delete(key);
        }
        renderSelectedMitigationsSummary();
    }

    async function loadThreatCatalogOnce(force = false) {
        if (!force && threatCatalog) return threatCatalog;
        try {
            const resp = await fetch('/threat_catalog');
            const data = await resp.json();
            threatCatalog = (data && data.threats) ? data.threats : [];
        } catch (_) {
            threatCatalog = [];
        }
        return threatCatalog;
    }

    let mitigationCatalog = null;
    let vulnerabilityCatalog = null;
    async function loadMitigationCatalogOnce(force = false) {
        if (!force && mitigationCatalog) return mitigationCatalog;
        try {
            const resp = await fetch('/mitigations_catalog');
            const data = await resp.json();
            mitigationCatalog = (data && data.mitigations) ? data.mitigations : [];
        } catch (_) {
            mitigationCatalog = [];
        }
        return mitigationCatalog;
    }

    async function loadVulnerabilityCatalogOnce(force = false) {
        if (!force && vulnerabilityCatalog) return vulnerabilityCatalog;
        try {
            const resp = await fetch('/vulnerabilities_catalog');
            const data = await resp.json();
            vulnerabilityCatalog = (data && data.vulnerabilities) ? data.vulnerabilities : [];
        } catch (_) {
            vulnerabilityCatalog = [];
        }
        return vulnerabilityCatalog;
    }

    function populateMitigationList() {
        if (!threatMitigationList) return;
        threatMitigationList.innerHTML = '';
        const filterText = (threatMitigationFilter && threatMitigationFilter.value ? threatMitigationFilter.value.toLowerCase() : '');
        const selectedKeys = new Set(Array.from(mitigationSelectionState.keys()));
        // Prepare and sort: selected first, then by label
        const items = (mitigationCatalog || [])
            .map(m => ({
                m,
                label: m.text || m.name || m.id || '',
                key: deriveMitigationKey(m) || (m.text || m.name || m.id || ''),
                selected: selectedKeys.has(deriveMitigationKey(m) || (m.text || m.name || m.id || ''))
            }))
            .filter(x => {
                if (!filterText) return true;
                const key = (x.key || '').toString().toLowerCase();
                const id = (x.m.id || '').toString().toLowerCase();
                return x.label.toLowerCase().includes(filterText) || key.includes(filterText) || id.includes(filterText);
            })
            .sort((a, b) => (b.selected - a.selected) || a.label.localeCompare(b.label));

        items.forEach(({ m, label, key, selected }) => {
            const row = document.createElement('label');
            row.className = 'list-group-item d-flex align-items-center';
            const chk = document.createElement('input');
            chk.type = 'checkbox';
            chk.className = 'form-check-input';
            chk.value = key;
            chk.dataset.mitigationKey = key;
            chk.checked = !!selected;
            const span = document.createElement('span');
            span.className = 'ms-2 flex-grow-1';
            // Source badges: AI, project(user), or EMB3D if neither
            let srcBadges = '';
            if (m.aiGenerated) srcBadges += `<span class=\"badge bg-secondary ms-2\">AI</span>`;
            if (m.source === 'project' || m.source === 'user') srcBadges += `<span class=\"badge bg-primary ms-2\">${m.source}</span>`;
            // Use secondary for EMB3D to ensure readability across themes
            if (!m.aiGenerated && !m.source) srcBadges += `<span class=\"badge bg-secondary ms-2\">EMB3D</span>`;
            span.innerHTML = `${label} ${m.level ? `<span class=\"badge bg-info ms-2\">${m.level}</span>` : ''} ${srcBadges}`;
            row.appendChild(chk);
            row.appendChild(span);
            threatMitigationList.appendChild(row);

            chk.addEventListener('change', () => {
                handleMitigationSelectionChange(key, m, chk.checked);
            });
        });
    }

    function getSelectedLinkedThreatIds() {
        if (!threatLinkList) return [];
        return Array.from(threatLinkList.querySelectorAll('input[type=checkbox]:checked'))
            .map(chk => chk.value)
            .filter(Boolean);
    }

    function populateThreatLinkList(preselected = new Set(), excludeId = null) {
        if (!threatLinkList) return;
        currentThreatLinkExcludeId = excludeId != null ? String(excludeId) : null;
        const normalizedPreselected = new Set(Array.from(preselected).map(id => String(id)));
        threatLinkList.innerHTML = '';
        const filterText = (threatLinkFilter && threatLinkFilter.value ? threatLinkFilter.value.toLowerCase() : '');
        const threats = Array.isArray(threatModel && threatModel.threats) ? threatModel.threats : [];
        const items = threats
            .filter(t => t && t.id != null && String(t.id) !== currentThreatLinkExcludeId)
            .map(t => {
                const idStr = String(t.id);
                const label = t.name || idStr;
                const search = `${label} ${t.category || ''}`.toLowerCase();
                return {
                    threat: t,
                    id: idStr,
                    label,
                    category: t.category || '',
                    selected: normalizedPreselected.has(idStr),
                    matches: !filterText || search.includes(filterText)
                };
            })
            .filter(entry => entry.matches)
            .sort((a, b) => (b.selected - a.selected) || a.label.localeCompare(b.label));

        if (!items.length) {
            const note = document.createElement('div');
            note.className = 'text-muted small';
            note.textContent = filterText ? 'No threats match the filter.' : 'No other threats available to link.';
            threatLinkList.appendChild(note);
            return;
        }

        items.forEach(({ threat, id, label, category, selected }) => {
            const row = document.createElement('label');
            row.className = 'list-group-item d-flex align-items-start gap-2';
            const chk = document.createElement('input');
            chk.type = 'checkbox';
            chk.className = 'form-check-input mt-1';
            chk.value = id;
            chk.checked = !!selected;
            const span = document.createElement('span');
            span.className = 'flex-grow-1';
            const safeLabel = escapeHtml(label);
            const categoryBadge = category ? `<span class="badge bg-danger ms-2">${escapeHtml(category)}</span>` : '';
            span.innerHTML = `${safeLabel}${categoryBadge}`;
            row.appendChild(chk);
            row.appendChild(span);
            threatLinkList.appendChild(row);
        });
    }

    if (threatLinkFilter) {
        threatLinkFilter.addEventListener('input', () => {
            const selection = new Set(getSelectedLinkedThreatIds());
            populateThreatLinkList(selection, currentThreatLinkExcludeId);
        });
    }

    // ---------- Mitigation add/edit ----------
    function openAddMitigation() {
        editingMitigationKey = null;
        if (mitError) mitError.classList.add('d-none');
        if (mitIdInput) mitIdInput.value = '';
        if (mitNameInput) mitNameInput.value = '';
        if (mitTextInput) mitTextInput.value = '';
        if (mitLevelSelect) mitLevelSelect.value = '';
        if (addMitigationModal) addMitigationModal.show();
    }

    function openEditMitigation(item) {
        editingMitigationKey = (item && (item.id || item.text || item.name)) || null;
        if (mitError) mitError.classList.add('d-none');
        if (mitIdInput) mitIdInput.value = item.id || '';
        if (mitNameInput) mitNameInput.value = item.name || item.text || '';
        if (mitTextInput) mitTextInput.value = item.text || item.name || '';
        if (mitLevelSelect) mitLevelSelect.value = item.level || '';
        if (addMitigationModal) addMitigationModal.show();
    }

    async function saveMitigationFromModal() {
        const id = (mitIdInput && mitIdInput.value.trim()) || '';
        const name = (mitNameInput && mitNameInput.value.trim()) || '';
        const text = (mitTextInput && mitTextInput.value.trim()) || '';
        const level = (mitLevelSelect && mitLevelSelect.value) || '';
        const key = id || text || name;
        if (!key) {
            if (mitError) { mitError.textContent = 'Please provide an ID or Text/Name'; mitError.classList.remove('d-none'); }
            return;
        }
        try {
            const resp = await fetch('/mitigations_catalog', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id: id || undefined, name: name || undefined, text: text || name || id, level: level || undefined })
            });
            if (!resp.ok) {
                const t = await resp.text();
                throw new Error(`${resp.status} ${t}`);
            }
            const saved = await resp.json();
            // Update local catalog (replace or add)
            await loadMitigationCatalogOnce();
            let found = false;
            mitigationCatalog = (mitigationCatalog || []).map(m => {
                const mid = (m.id || m.text || m.name);
                if (mid === (editingMitigationKey || key)) {
                    found = true;
                    return { ...m, ...saved, source: 'user' };
                }
                return m;
            });
            if (!found) mitigationCatalog.push({ ...saved, source: 'user' });
            if (addMitigationModal) addMitigationModal.hide();
            // If mitigation checklist is visible, refresh it
            populateMitigationList();
        } catch (e) {
            if (mitError) { mitError.textContent = String(e); mitError.classList.remove('d-none'); }
        }
    }
    if (confirmAddMitigationBtn) confirmAddMitigationBtn.addEventListener('click', saveMitigationFromModal);

    function populateThreatDatalist() {
        const dl = document.getElementById('threatCatalogList');
        if (!dl || !threatCatalog) return;
        dl.innerHTML = '';
        threatCatalog.forEach(t => {
            const opt = document.createElement('option');
            // Use EMB3D id as option value; label shows human-friendly name
            opt.value = t.id;
            opt.label = `${t.text} (${t.id})`;
            dl.appendChild(opt);
        });
    }

    function guessStride(text) {
        const s = (text || '').toLowerCase();
        if (s.includes('spoof') || s.includes('impersonat')) return 'Spoofing';
        if (s.includes('tamper') || s.includes('integrity') || s.includes('injection')) return 'Tampering';
        if (s.includes('repudiat') || s.includes('audit') || s.includes('logging')) return 'Repudiation';
        if (s.includes('dos') || s.includes('denial of service') || s.includes('exhaust')) return 'Denial of Service';
        if (s.includes('privilege') || s.includes('eop') || s.includes('elevation') || s.includes('bypass')) return 'Elevation of Privilege';
        if (s.includes('leak') || s.includes('exposure') || s.includes('readout') || s.includes('extract') || s.includes('disclosure')) return 'Information Disclosure';
        return 'Information Disclosure';
    }

    async function applyCatalogSelectionByText(nameText) {
        if (!nameText || !threatCatalog) return;
        // Accept either id or text; prefer id match
        const match = threatCatalog.find(t => t.id === nameText) || threatCatalog.find(t => t.text === nameText);
        if (!match) return;
        if (threatName) threatName.value = match.text || '';
        const stride = guessStride(match.text);
        if (threatCategory) threatCategory.value = stride;
        // Fetch enriched details
        try {
            const resp = await fetch(`/threat_catalog/detail/${encodeURIComponent(match.id)}`);
            const det = await resp.json();
            selectedThreatCatalogDetail = det || null;
            if (threatIdDisplay) {
                threatIdDisplay.value = match.id || '';
                threatIdDisplay.placeholder = threatIdDisplay.value ? '' : 'Assigned on save';
            }
            if (threatDesc) {
                if (det && det.description) {
                    threatDesc.value = det.description;
                } else if (det && det.text) {
                    threatDesc.value = det.text;
                } else if (!threatDesc.value) {
                    threatDesc.value = match.text || '';
                }
            }
            // Also prefill CWE IDs
            if (threatCweIds && det && Array.isArray(det.cwes)) {
                const ids = det.cwes.map(c => c.id ? (c.title ? `${c.id}: ${c.title}` : c.id) : '').filter(Boolean).join(', ');
                threatCweIds.value = ids;
            }
            // Auto-select mapped mitigations in the checklist
            let nextMitigationState = new Map();
            if (det && Array.isArray(det.mitigations)) {
                await loadMitigationCatalogOnce();
                det.mitigations.forEach(m => {
                    const key = deriveMitigationKey(m);
                    const normalized = normalizeMitigationSelection(m, nextMitigationState.get(key));
                    if (key && normalized) nextMitigationState.set(key, normalized);
                });
            }
            mitigationSelectionState = nextMitigationState;
            renderSelectedMitigationsSummary();
            populateMitigationList();
            if (threatMitigationFilter) {
                threatMitigationFilter.value = '';
                threatMitigationFilter.oninput = () => populateMitigationList();
            }
        } catch (_) {
            selectedThreatCatalogDetail = null;
            if (threatIdDisplay) {
                threatIdDisplay.value = '';
                threatIdDisplay.placeholder = 'Assigned on save';
            }
            if (threatDesc && !threatDesc.value) threatDesc.value = match.text || '';
        }
    }
    function populateThreatSelectors() {
        if (threatComponentsDiv) {
            threatComponentsDiv.innerHTML = '';
            (threatModel.components || []).forEach(c => {
                const id = rid('chk');
                const wrap = document.createElement('div');
                wrap.className = 'form-check';
                wrap.innerHTML = `<input class="form-check-input" type="checkbox" id="${id}" value="${c.id}">
                                  <label class="form-check-label" for="${id}">${c.name}</label>`;
                threatComponentsDiv.appendChild(wrap);
            });
        }
        if (threatFlowsDiv) {
            threatFlowsDiv.innerHTML = '';
            (threatModel.dataFlows || []).forEach(f => {
                const id = rid('chk');
                const wrap = document.createElement('div');
                wrap.className = 'form-check';
                const src = (threatModel.components || []).find(c => c.id === f.source)?.name || f.source;
                const dst = (threatModel.components || []).find(c => c.id === f.destination)?.name || f.destination;
                const label = (f.description && f.description.trim()) ? f.description.trim() : `${src} \u2192 ${dst}`;
                wrap.innerHTML = `<input class="form-check-input" type="checkbox" id="${id}" value="${f.id}">
                                  <label class="form-check-label" for="${id}">${label}</label>`;
                threatFlowsDiv.appendChild(wrap);
            });
        }
    }
    function openAddThreat() {
        if (threatError) threatError.classList.add('d-none');
        if (threatIdDisplay) {
            threatIdDisplay.value = '';
            threatIdDisplay.placeholder = 'Assigned on save';
        }
        if (threatName) threatName.value = '';
        if (threatCategory) threatCategory.value = '';
        if (threatDesc) threatDesc.value = '';
        if (riskConsiderationsInput) riskConsiderationsInput.value = '';
        if (patientSafetyImpact) patientSafetyImpact.value = 'None';
        if (threatMitigationImplemented) threatMitigationImplemented.checked = false;
        if (threatMitigationRequirementIdInput) threatMitigationRequirementIdInput.value = '';
        if (threatCweIds) threatCweIds.value = '';
        if (cvssVectorInput) cvssVectorInput.value = '';
        if (cvssBaseScoreSpan) cvssBaseScoreSpan.textContent = '\u2014';
        if (cvssExploitabilitySpan) cvssExploitabilitySpan.textContent = '\u2014';
        mitigationSelectionState = new Map();
        renderSelectedMitigationsSummary();
        populateThreatSelectors();
        loadThreatCatalogOnce().then(populateThreatDatalist);
        loadMitigationCatalogOnce().then(() => populateMitigationList());
        if (threatMitigationFilter) {
            threatMitigationFilter.value = '';
            threatMitigationFilter.oninput = () => populateMitigationList();
        }
        if (threatLinkFilter) threatLinkFilter.value = '';
        populateThreatLinkList(new Set(), null);
        if (threatName) {
            threatName.oninput = () => applyCatalogSelectionByText(threatName.value);
            threatName.onchange = () => applyCatalogSelectionByText(threatName.value);
        }
        document.getElementById('addThreatModalLabel').textContent = 'Add Threat';
        document.getElementById('confirmAddThreat').textContent = 'Add';
        editingThreatId = null;
        selectedThreatCatalogDetail = null;
        if (addThreatModal) addThreatModal.show();
    }

async function openEditThreat(threat) {
        if (!threat) return;
        if (threatError) threatError.classList.add('d-none');
        editingThreatId = threat.id;
        if (threatIdDisplay) {
            threatIdDisplay.value = threat.id != null ? String(threat.id) : '';
            threatIdDisplay.placeholder = threatIdDisplay.value ? '' : 'Assigned on save';
        }
        if (threatName) threatName.value = threat.name || '';
        if (threatCategory) threatCategory.value = threat.category || '';
        if (threatDesc) threatDesc.value = threat.description || '';
        if (riskConsiderationsInput) riskConsiderationsInput.value = threat.riskConsiderations || '';
        if (patientSafetyImpact) patientSafetyImpact.value = threat.patientSafetyImpact || 'None';
        if (threatMitigationImplemented) threatMitigationImplemented.checked = !!threat.mitigationImplemented;
        if (threatMitigationRequirementIdInput) {
            threatMitigationRequirementIdInput.value = threat.mitigationRequirementId ? String(threat.mitigationRequirementId) : '';
        }
        if (threatCweIds) {
            const cwes = (threat.cwes && threat.cwes.length > 0) ? threat.cwes : [];
            const cweStr = cwes.map(c => {
                const id = c.id || '';
                const title = c.title || '';
                return title ? `${id}: ${title}` : id;
            }).filter(Boolean).join(', ');
            threatCweIds.value = cweStr;
        }
        // CVSS from threat
        if (cvssVectorInput) cvssVectorInput.value = (threat.cvss && threat.cvss.vector) || '';
        const comp = computeCvssFromVector((threat.cvss && threat.cvss.vector) || '');
        if (cvssBaseScoreSpan) cvssBaseScoreSpan.textContent = comp && comp.baseScore !== null ? comp.baseScore.toFixed(1) : '\u2014';
        if (cvssExploitabilitySpan) cvssExploitabilitySpan.textContent = comp && comp.exploitability !== null ? comp.exploitability.toFixed(1) : '\u2014';
        if (cvssSeveritySpan) cvssSeveritySpan.textContent = (comp && comp.baseScore !== null) ? cvssSeverityFromScore(comp.baseScore) : '\u2014';
        await loadMitigationCatalogOnce();
        mitigationSelectionState = new Map();
        const existingMitigations = (Array.isArray(threat.mitigationProposals) && threat.mitigationProposals.length > 0)
            ? threat.mitigationProposals
            : (Array.isArray(threat.mitigations) ? threat.mitigations : []);
        (existingMitigations || []).forEach(m => {
            const key = deriveMitigationKey(m);
            const normalized = normalizeMitigationSelection(m, mitigationSelectionState.get(key));
            if (key && normalized) mitigationSelectionState.set(key, normalized);
        });
        renderSelectedMitigationsSummary();
        populateMitigationList();
        if (threatMitigationFilter) {
            threatMitigationFilter.value = '';
            threatMitigationFilter.oninput = () => populateMitigationList();
        }
        if (patientSafetyImpact) patientSafetyImpact.value = threat.patientSafetyImpact || 'None';
        populateThreatSelectors();
        loadThreatCatalogOnce().then(() => {
            populateThreatDatalist();
            const currentDesc = threatDesc && threatDesc.value ? threatDesc.value.trim() : '';
            const candidateId = threat.id != null ? String(threat.id) : '';
            if (!currentDesc) {
                if (candidateId && EMB3D_ID_REGEX.test(candidateId)) {
                    applyCatalogSelectionByText(candidateId);
                } else if (threatName && threatName.value) {
                    applyCatalogSelectionByText(threatName.value);
                }
            }
        });
        if (threatName) {
            threatName.oninput = () => applyCatalogSelectionByText(threatName.value);
            threatName.onchange = () => applyCatalogSelectionByText(threatName.value);
        }
        // Pre-check
        const compSet = new Set(threat.affectedComponents || []);
        const flowSet = new Set(threat.affectedDataFlows || []);
        (threatComponentsDiv ? threatComponentsDiv.querySelectorAll('input[type=checkbox]') : []).forEach(chk => {
            chk.checked = compSet.has(chk.value);
        });
        (threatFlowsDiv ? threatFlowsDiv.querySelectorAll('input[type=checkbox]') : []).forEach(chk => {
            chk.checked = flowSet.has(chk.value);
        });
        if (threatLinkFilter) threatLinkFilter.value = '';
        const linkSet = new Set(Array.isArray(threat.linkedThreatIds) ? threat.linkedThreatIds.map(id => String(id)) : []);
        populateThreatLinkList(linkSet, threat.id);
        document.getElementById('addThreatModalLabel').textContent = 'Edit Threat';
        document.getElementById('confirmAddThreat').textContent = 'Save';
        selectedThreatCatalogDetail = null;
        if (addThreatModal) addThreatModal.show();
    }

    // --- CVSS v3.x calculator ---
    const cvssCalcForm = document.getElementById('cvssCalcForm');
    const cvssCalcVersion = document.getElementById('cvssCalcVersion');
    const cvssCalcVectorDisplay = document.getElementById('cvssCalcVector');
    const cvssCalcVectorInput = document.getElementById('cvssCalcVectorInput');
    const cvssCalcParseBtn = document.getElementById('cvssCalcParseBtn');
    const cvssCalcResetBtn = document.getElementById('cvssCalcResetBtn');
    const cvssCalcCopyBtn = document.getElementById('cvssCalcCopyBtn');
    const cvssCalcBaseScore = document.getElementById('cvssCalcBaseScore');
    const cvssCalcExploitability = document.getElementById('cvssCalcExploitability');
    const cvssCalcSeverityBadge = document.getElementById('cvssCalcSeverityBadge');
    const cvssCalcStatus = document.getElementById('cvssCalcStatus');

    function applySeverityBadge(el, severity) {
        if (!el) return;
        const classesToRemove = ['bg-secondary', 'bg-success', 'bg-warning', 'bg-danger', 'bg-info', 'text-dark'];
        classesToRemove.forEach(cls => el.classList.remove(cls));
        if (!severity) {
            el.classList.add('bg-secondary');
            el.textContent = '\u2014';
            return;
        }
        const classList = (cvssSeverityClassMap[severity] || 'bg-secondary').split(' ');
        classList.forEach(cls => el.classList.add(cls));
        el.textContent = severity;
    }

    function setCalcStatus(target, message, tone = 'muted') {
        if (!target) return;
        target.textContent = message || '';
        target.classList.remove('text-danger', 'text-success', 'text-muted');
        if (!message) return;
        const cls = tone === 'success' ? 'text-success' : tone === 'danger' ? 'text-danger' : 'text-muted';
        target.classList.add(cls);
    }

    function updateCalculatorFromMetrics(metricInputs) {
        if (!buildCvssVectorFromMetrics) return;
        const metrics = {};
        (metricInputs || []).forEach(input => {
            const key = input.getAttribute('data-metric');
            if (!key) return;
            metrics[key] = (input.value || '').toUpperCase();
        });
        const version = cvssCalcVersion ? (cvssCalcVersion.value || '3.1') : '3.1';
        const vector = buildCvssVectorFromMetrics(metrics, { version });
        if (cvssCalcVectorDisplay) cvssCalcVectorDisplay.textContent = vector || '\u2014';
        if (cvssCalcVectorInput) cvssCalcVectorInput.value = vector || '';
        const computed = vector ? computeCvssFromVector(vector) : { baseScore: null, exploitability: null };
        if (cvssCalcBaseScore) cvssCalcBaseScore.textContent = (computed.baseScore === null) ? '\u2014' : computed.baseScore.toFixed(1);
        if (cvssCalcExploitability) cvssCalcExploitability.textContent = (computed.exploitability === null) ? '\u2014' : computed.exploitability.toFixed(1);
        if (cvssCalcSeverityBadge) {
            const severity = (computed.baseScore === null) ? '' : cvssSeverityFromScore(computed.baseScore);
            applySeverityBadge(cvssCalcSeverityBadge, severity);
        }
        setCalcStatus(cvssCalcStatus, '');
        return vector;
    }

    if (cvssCalcForm && buildCvssVectorFromMetrics) {
        const metricInputs = Array.from(cvssCalcForm.querySelectorAll('[data-metric]'));
        const defaultVersion = (cvssCalcVersion && cvssCalcVersion.getAttribute('data-default')) || '3.1';

        const resetCalculator = (silent = false) => {
            metricInputs.forEach(input => {
                const key = input.getAttribute('data-metric');
                const fallback = key && defaultCvssMetrics[key] ? defaultCvssMetrics[key] : '';
                const preset = input.getAttribute('data-default') || fallback;
                if (preset) input.value = preset;
            });
            if (cvssCalcVersion) cvssCalcVersion.value = defaultVersion;
            updateCalculatorFromMetrics(metricInputs);
            setCalcStatus(cvssCalcStatus, silent ? '' : 'Reset to defaults', 'muted');
        };

        metricInputs.forEach(input => {
            input.addEventListener('change', () => updateCalculatorFromMetrics(metricInputs));
            input.addEventListener('input', () => updateCalculatorFromMetrics(metricInputs));
        });
        if (cvssCalcVersion) {
            cvssCalcVersion.addEventListener('change', () => updateCalculatorFromMetrics(metricInputs));
        }
        if (cvssCalcResetBtn) {
            cvssCalcResetBtn.addEventListener('click', event => {
                event.preventDefault();
                resetCalculator(false);
            });
        }
        if (cvssCalcParseBtn) {
            cvssCalcParseBtn.addEventListener('click', event => {
                event.preventDefault();
                const raw = (cvssCalcVectorInput && cvssCalcVectorInput.value ? cvssCalcVectorInput.value.trim() : '');
                if (!raw) {
                    setCalcStatus(cvssCalcStatus, 'Enter a CVSS vector to apply.', 'muted');
                    return;
                }
                const parsed = parseCvssVector(raw);
                if (!parsed) {
                    setCalcStatus(cvssCalcStatus, 'Unable to parse the provided vector.', 'danger');
                    return;
                }
                metricInputs.forEach(input => {
                    const key = input.getAttribute('data-metric');
                    if (!key) return;
                    const value = (parsed.metrics && parsed.metrics[key]) || parsed[key];
                    if (value) input.value = value;
                });
                if (cvssCalcVersion && parsed.version) cvssCalcVersion.value = parsed.version;
                updateCalculatorFromMetrics(metricInputs);
                setCalcStatus(cvssCalcStatus, 'Vector applied.', 'success');
            });
        }
        if (cvssCalcCopyBtn) {
            cvssCalcCopyBtn.addEventListener('click', async event => {
                event.preventDefault();
                const vector = cvssCalcVectorDisplay ? cvssCalcVectorDisplay.textContent : '';
                if (!vector || vector.trim() === '\u2014') {
                    setCalcStatus(cvssCalcStatus, 'Nothing to copy yet.', 'muted');
                    return;
                }
                try {
                    if (navigator.clipboard && navigator.clipboard.writeText) {
                        await navigator.clipboard.writeText(vector.trim());
                        setCalcStatus(cvssCalcStatus, 'Vector copied to clipboard.', 'success');
                    } else {
                        throw new Error('clipboard unavailable');
                    }
                } catch (_) {
                    if (cvssCalcVectorInput) {
                        cvssCalcVectorInput.focus();
                        cvssCalcVectorInput.select();
                    }
                    setCalcStatus(cvssCalcStatus, 'Copy failed. Please copy manually.', 'danger');
                }
            });
        }

        resetCalculator(true);
    }

    // --- CVSS v4.0 calculator ---
    const cvss40CalcForm = document.getElementById('cvss40CalcForm');
    const cvss40CalcVectorDisplay = document.getElementById('cvss40CalcVector');
    const cvss40CalcVectorInput = document.getElementById('cvss40CalcVectorInput');
    const cvss40CalcParseBtn = document.getElementById('cvss40CalcParseBtn');
    const cvss40CalcResetBtn = document.getElementById('cvss40CalcResetBtn');
    const cvss40CalcCopyBtn = document.getElementById('cvss40CalcCopyBtn');
    const cvss40CalcBaseScore = document.getElementById('cvss40CalcBaseScore');
    const cvss40CalcSeverityBadge = document.getElementById('cvss40CalcSeverityBadge');
    const cvss40CalcExploitability = document.getElementById('cvss40CalcExploitability');
    const cvss40CalcStatus = document.getElementById('cvss40CalcStatus');

    function updateCvss40Calculator(metricInputs) {
        if (!buildCvss40VectorFromMetrics) return '';
        const metrics = {};
        (metricInputs || []).forEach(input => {
            const key = input.getAttribute('data-metric');
            if (!key) return;
            metrics[key] = (input.value || '').toUpperCase();
        });
        const vector = buildCvss40VectorFromMetrics(metrics);
        if (cvss40CalcVectorDisplay) cvss40CalcVectorDisplay.textContent = vector || '\u2014';
        if (cvss40CalcVectorInput) cvss40CalcVectorInput.value = vector || '';
        const computed = vector ? computeCvss40FromVector(vector) : { baseScore: null, severity: '', exploitability: null, equivalentClasses: '', nomenclature: '' };
        if (cvss40CalcBaseScore) {
            cvss40CalcBaseScore.textContent = (computed.baseScore === null || computed.baseScore === undefined)
                ? '\u2014'
                : Number(computed.baseScore).toFixed(1);
        }
        if (cvss40CalcSeverityBadge) {
            applySeverityBadge(cvss40CalcSeverityBadge, computed.severity || '');
        }
        if (cvss40CalcExploitability) {
            if (computed.exploitability === null || computed.exploitability === undefined) {
                cvss40CalcExploitability.textContent = '\u2014';
            } else {
                const value = Number(computed.exploitability);
                cvss40CalcExploitability.textContent = Number.isFinite(value) ? value.toFixed(1) : '\u2014';
            }
        }
        setCalcStatus(cvss40CalcStatus, '');
        return vector;
    }

    if (cvss40CalcForm && buildCvss40VectorFromMetrics) {
        const metricInputs = Array.from(cvss40CalcForm.querySelectorAll('[data-metric]'));

        const resetCvss40Calculator = (silent = false) => {
            metricInputs.forEach(input => {
                const key = input.getAttribute('data-metric');
                const fallback = key && defaultCvss40Metrics[key] ? defaultCvss40Metrics[key] : '';
                const preset = input.getAttribute('data-default') || fallback;
                if (preset) input.value = preset;
            });
            updateCvss40Calculator(metricInputs);
            setCalcStatus(cvss40CalcStatus, silent ? '' : 'Reset to defaults', 'muted');
        };

        metricInputs.forEach(input => {
            input.addEventListener('change', () => updateCvss40Calculator(metricInputs));
            input.addEventListener('input', () => updateCvss40Calculator(metricInputs));
        });

        if (cvss40CalcResetBtn) {
            cvss40CalcResetBtn.addEventListener('click', event => {
                event.preventDefault();
                resetCvss40Calculator(false);
            });
        }

        if (cvss40CalcParseBtn) {
            cvss40CalcParseBtn.addEventListener('click', event => {
                event.preventDefault();
                const raw = (cvss40CalcVectorInput && cvss40CalcVectorInput.value ? cvss40CalcVectorInput.value.trim() : '');
                if (!raw) {
                    setCalcStatus(cvss40CalcStatus, 'Enter a CVSS vector to apply.', 'muted');
                    return;
                }
                const parsed = parseCvss40Vector(raw);
                if (!parsed) {
                    setCalcStatus(cvss40CalcStatus, 'Unable to parse the provided vector.', 'danger');
                    return;
                }
                metricInputs.forEach(input => {
                    const key = input.getAttribute('data-metric');
                    if (!key) return;
                    const value = (parsed.metrics && parsed.metrics[key]) || '';
                    if (value) input.value = value;
                });
                updateCvss40Calculator(metricInputs);
                setCalcStatus(cvss40CalcStatus, 'Vector applied.', 'success');
            });
        }

        if (cvss40CalcCopyBtn) {
            cvss40CalcCopyBtn.addEventListener('click', async event => {
                event.preventDefault();
                const vector = cvss40CalcVectorDisplay ? cvss40CalcVectorDisplay.textContent : '';
                if (!vector || vector.trim() === '\u2014') {
                    setCalcStatus(cvss40CalcStatus, 'Nothing to copy yet.', 'muted');
                    return;
                }
                try {
                    if (navigator.clipboard && navigator.clipboard.writeText) {
                        await navigator.clipboard.writeText(vector.trim());
                        setCalcStatus(cvss40CalcStatus, 'Vector copied to clipboard.', 'success');
                    } else {
                        throw new Error('clipboard unavailable');
                    }
                } catch (_) {
                    if (cvss40CalcVectorInput) {
                        cvss40CalcVectorInput.focus();
                        cvss40CalcVectorInput.select();
                    }
                    setCalcStatus(cvss40CalcStatus, 'Copy failed. Please copy manually.', 'danger');
                }
            });
        }

        resetCvss40Calculator(true);
    }

    function updateCvssDisplay() {
        if (!cvssBaseScoreSpan || !cvssExploitabilitySpan) return;
        const vec = (cvssVectorInput && cvssVectorInput.value) || '';
        const res = computeCvssFromVector(vec);
        cvssBaseScoreSpan.textContent = (res.baseScore === null || res.baseScore === undefined)
            ? '\u2014'
            : Number(res.baseScore).toFixed(1);
        cvssExploitabilitySpan.textContent = (res.exploitability === null || res.exploitability === undefined)
            ? '\u2014'
            : Number(res.exploitability).toFixed(1);
        if (cvssSeveritySpan) {
            const severity = (res.baseScore === null || res.baseScore === undefined)
                ? ''
                : cvssSeverityFromScore(res.baseScore);
            cvssSeveritySpan.textContent = severity || '\u2014';
        }
    }
    if (cvssVectorInput) {
        cvssVectorInput.addEventListener('input', updateCvssDisplay);
        cvssVectorInput.addEventListener('change', updateCvssDisplay);
    }

    // Unified add/edit controls
    if (addByTypeBtn) addByTypeBtn.addEventListener('click', () => {
        switch (currentEditType()) {
            case 'component': openAddComponent(); break;
            case 'asset': openAddAsset(); break;
            case 'dataFlow': openAddFlow(); break;
            case 'trustBoundary': openAddBoundary(); break;
            case 'threat': openAddThreat(); break;
            case 'mitigation': openAddMitigation(); break;
            case 'attackTree': openAddAttackTree(); break;
            default: break;
        }
    });

    // Save attack tree meta
    if (saveAttackTreeMetaBtn) {
        saveAttackTreeMetaBtn.addEventListener('click', () => {
            try {
                if (!editingAttackTreeRef) return;
                const title = (editAtkTitle && editAtkTitle.value.trim()) || '';
                const tid = (editAtkThreatSelect && editAtkThreatSelect.value) || '';
                if (!title) {
                    if (editAttackTreeMetaError) { editAttackTreeMetaError.textContent = 'Title is required'; editAttackTreeMetaError.classList.remove('d-none'); }
                    return;
                }
                editingAttackTreeRef.title = title;
                editingAttackTreeRef.threatId = tid || null;
                markDirty();
                populateAttackTreeSelect(attackTreeSelect);
                if (editAttackTreeModal) editAttackTreeModal.hide();
            } catch (_) {}
        });
    }

    // Save/Delete/Add child for attack tree node
   if (saveAttackTreeNodeBtn) {
      saveAttackTreeNodeBtn.addEventListener('click', () => {
          try {
              if (!editingAttackTreeRef) return;
              if (!editingAttackTreeNodeRef) return;

              const n = editingAttackTreeNodeRef;

              const label = (editAtkNodeLabel && editAtkNodeLabel.value) || n.label;
              const type = (editAtkNodeType && editAtkNodeType.value) || n.type || 'LEAF';

              n.label = label;
              n.type = type;
              const cvssVector = (editAtkNodeCvssVector && editAtkNodeCvssVector.value && editAtkNodeCvssVector.value.trim()) || '';
              if (cvssVector) {
                  let computed = null;
                  try { computed = computeCvssFromVector(cvssVector); } catch (_) { computed = null; }
                  if (computed && computed.baseScore !== null) {
                      n.cvss = {
                          vector: cvssVector,
                          baseScore: computed.baseScore,
                          exploitability: computed.exploitability,
                          severity: cvssSeverityFromScore(computed.baseScore)
                      };
                      if (n.cvss.exploitability === null) delete n.cvss.exploitability;
                  } else {
                      n.cvss = { vector: cvssVector };
                  }
              } else {
                  if (n.cvss) delete n.cvss;
              }
              if ('likelihood' in n) delete n.likelihood;
              if ('impact' in n) delete n.impact;
              n.notes = (editAtkNodeNotes && editAtkNodeNotes.value) || '';
              n.references = textareaLinesToRefs(editAtkNodeRefs ? editAtkNodeRefs.value : '');
              n.mitigations = textareaToMits(editAtkNodeMits ? editAtkNodeMits.value : '');

              // From codex/add-classification-for-attack-tree-elements
              const wantsThreat = !!(editAtkNodeIsThreat && editAtkNodeIsThreat.checked);
              if (wantsThreat) {
                  ensurePromotedNodeThreat(editingAttackTreeRef, n);
              } else {
                  removePromotedNodeThreat(editingAttackTreeRef, n);
              }

              // From main: insert new node into tree structure
              if (editingAttackTreeNodeIsNew) {
                  const parent = editingAttackTreeParentRef;
                  if (parent) {
                      const children = Array.isArray(parent.children) ? parent.children : (parent.children = []);
                      if (!children.includes(n)) children.push(n);
                  } else if (!editingAttackTreeRef.root) {
                      editingAttackTreeRef.root = n;
                  }
              }

              renderAttackTreeNodeChildren(editingAttackTreeRef, n);

              // Rerender currently selected tree if visible
              const sel = attackTreeSelect && attackTreeSelect.value;
              if (sel && getSelectedTreeById(sel) === editingAttackTreeRef) {
                  renderAttackTreeDiagram(attackTreeTabViewer, editingAttackTreeRef);
              }

              attackTreeNodeModalDirty = false;
              markDirty();
              if (editAttackTreeNodeModal) editAttackTreeNodeModal.hide();
          } catch (_) {}
      });
    }
    if (deleteAttackTreeNodeBtn) {
        deleteAttackTreeNodeBtn.addEventListener('click', () => {
            try {
                if (editingAttackTreeNodeIsNew) {
                    if (editAttackTreeNodeModal) editAttackTreeNodeModal.hide();
                    return;
                }
                if (!editingAttackTreeNodeRef || !editingAttackTreeRef) return;
                const { node, parent } = findNodeParent(editingAttackTreeRef.root, editingAttackTreeNodeRef);
                if (!node) return;
                if (!parent) {
                    // Deleting root: replace with a minimal leaf
                    editingAttackTreeRef.root = { id: rid('root'), label: 'Root', type: 'LEAF', children: [] };
                } else {
                    parent.children = (parent.children || []).filter(c => c !== node);
                }
                const sel = attackTreeSelect && attackTreeSelect.value;
                if (sel && getSelectedTreeById(sel) === editingAttackTreeRef) {
                    renderAttackTreeDiagram(attackTreeTabViewer, editingAttackTreeRef);
                }
                markDirty();
                if (editAttackTreeNodeModal) editAttackTreeNodeModal.hide();
            } catch (_) {}
        });
    }
    if (addChildAttackTreeNodeBtn) {
        addChildAttackTreeNodeBtn.addEventListener('click', () => {
            try {
                if (!editingAttackTreeNodeRef || !editingAttackTreeRef) return;
                addAttackTreeChildNode(editingAttackTreeRef, editingAttackTreeNodeRef);
            } catch (_) {}
        });
    }
    if (editAtkNodeIsThreat) {
        editAtkNodeIsThreat.addEventListener('change', () => {
            updateEditNodeThreatStatus(editingAttackTreeNodeRef);
        });
    }
    if (editAtkNodeChildren) {
        editAtkNodeChildren.addEventListener('click', (event) => {
            try {
                const btn = event.target && event.target.closest('button[data-node-id]');
                if (!btn || !editingAttackTreeRef || !editingAttackTreeRef.root) return;
                event.preventDefault();
                const nodeId = btn.getAttribute('data-node-id');
                const action = btn.getAttribute('data-action') || 'edit';
                const targetNode = findNodeById(editingAttackTreeRef.root, nodeId);
                if (!targetNode) return;
                if (action === 'add-child') {
                    addAttackTreeChildNode(editingAttackTreeRef, targetNode);
                } else {
                    openEditAttackTreeNode(editingAttackTreeRef, targetNode);
                }
            } catch (_) {}
        });
    }
    if (editAtkNodeNavUpBtn) {
        editAtkNodeNavUpBtn.addEventListener('click', () => {
            try {
                if (!editingAttackTreeRef || !editingAttackTreeNodeRef) return;
                const parent = resolveAttackTreeParent(editingAttackTreeRef, editingAttackTreeNodeRef, editingAttackTreeParentRef);
                if (!parent) return;
                const grandParent = resolveAttackTreeParent(editingAttackTreeRef, parent, null);
                openEditAttackTreeNode(editingAttackTreeRef, parent, { parent: grandParent });
            } catch (_) {}
        });
    }
    if (editAtkNodeNavDownBtn) {
        editAtkNodeNavDownBtn.addEventListener('click', () => {
            try {
                if (!editingAttackTreeRef || !editingAttackTreeNodeRef) return;
                const children = Array.isArray(editingAttackTreeNodeRef.children) ? editingAttackTreeNodeRef.children.filter(Boolean) : [];
                if (!children.length) return;
                const target = children[0];
                openEditAttackTreeNode(editingAttackTreeRef, target, { parent: editingAttackTreeNodeRef });
            } catch (_) {}
        });
    }
    // Edit Existing: open a picker of current items for the chosen type
    const editExistingModal = getModal('editExistingModal');
    const editExistingList = document.getElementById('editExistingList');
    const editExistingHelp = document.getElementById('editExistingHelp');
    const editExistingError = document.getElementById('editExistingError');
    let editExistingCurrentType = '';
    let editExistingCurrentItems = [];

    function renderEditExistingList(items, type) {
        if (!editExistingList) return;
        const baseItems = Array.isArray(items) ? items : [];
        const isThreat = type === 'threat';
        let listItems = baseItems;
        if (isThreat) {
            const filterState = getThreatFilterStateFromChips({
                atk: editFilterChipAtkTree,
                ai: editFilterChipAI,
                emb3ed: editFilterChipEmb3ed,
                reviewed: editFilterChipReviewed,
                severities: [
                    editFilterChipSevCritical,
                    editFilterChipSevHigh,
                    editFilterChipSevMedium,
                    editFilterChipSevLow,
                    editFilterChipSevUnknown,
                ],
            });
            listItems = applyThreatFilters(baseItems, filterState);
        }
        editExistingList.innerHTML = '';
        if (!listItems.length) {
            const message = (isThreat && baseItems.length > 0)
                ? 'No threats match the selected filters.'
                : 'No items available';
            editExistingList.innerHTML = `<div class="text-muted">${message}</div>`;
            return;
        }
        listItems.forEach(item => {
            const row = document.createElement('div');
            row.className = 'list-group-item d-flex justify-content-between align-items-center';
            const label = document.createElement('button');
            label.type = 'button';
            label.className = 'btn btn-sm btn-outline-secondary flex-grow-1 text-start edit-list-label';
            label.style.marginRight = '0.5rem';
            if (type === 'dataFlow') {
                label.textContent = (item.description || item.id);
            } else if (type === 'mitigation') {
                label.textContent = (item.name || item.text || item.id);
            } else if (type === 'attackTree') {
                const byThreat = new Map(((threatModel && threatModel.threats) || []).map(tt => [String(tt.id), tt]));
                const tname = (item.title || item.id || 'Attack Tree');
                const tref = item.threatId && byThreat.get(String(item.threatId)) ? ` \u2014 ${byThreat.get(String(item.threatId)).name}` : '';
                label.textContent = tname + tref;
            } else if (type === 'threat') {
                label.textContent = (item.name || item.id || 'Threat');
            } else {
                label.textContent = (item.name || item.id);
            }
            label.addEventListener('click', () => {
                editExistingModal.hide();
                if (type === 'component') openEditComponent(item);
                else if (type === 'asset') openEditAsset(item);
                else if (type === 'dataFlow') openEditFlow(item);
                else if (type === 'threat') openEditThreat(item);
                else if (type === 'trustBoundary') {
                    openEditBoundary(item);
                } else if (type === 'mitigation') {
                    openEditMitigation(item);
                } else if (type === 'attackTree') {
                    focusAttackTreeEditor(item, { openNodeEditor: true });
                }
            });
            const del = document.createElement('button');
            del.type = 'button';
            del.className = 'btn btn-sm btn-outline-danger';
            del.innerHTML = '<i class="bi bi-trash"></i>';
            del.addEventListener('click', (ev) => {
                ev.stopPropagation();
                const name = (item.name || item.id);
                if (!confirm(`Delete ${type} "${name}"? This cannot be undone.`)) return;
                if (type === 'component') deleteComponent(item.id);
                else if (type === 'asset') deleteAsset(item.id);
                else if (type === 'dataFlow') deleteDataFlow(item.id);
                else if (type === 'threat') deleteThreat(item.id);
                else if (type === 'trustBoundary') deleteBoundary(item.id);
                else if (type === 'mitigation') {
                    mitigationCatalog = (mitigationCatalog || []).filter(m => (m.id || m.text) !== (item.id || item.text));
                } else if (type === 'attackTree') {
                    deleteAttackTree(item.id);
                }
                row.remove();
                if (type === 'threat') {
                    refreshEditExistingThreatList();
                } else if (!editExistingList.querySelector('.list-group-item')) {
                    editExistingList.innerHTML = '<div class="text-muted">No items available</div>';
                }
            });
            row.appendChild(label);
            row.appendChild(del);
            editExistingList.appendChild(row);
        });
    }

    function refreshEditExistingThreatList() {
        if (editExistingCurrentType !== 'threat') return;
        editExistingCurrentItems = threatModel.threats || [];
        renderEditExistingList(editExistingCurrentItems, editExistingCurrentType);
    }

    function displayNameForFlow(f) {
        const src = (threatModel.components || []).find(c => c.id === f.source)?.name || f.source;
        const dst = (threatModel.components || []).find(c => c.id === f.destination)?.name || f.destination;
        return `${label}${f.description ? ` - ${f.description}` : ''}`;
    }

    // -------- Deletion helpers --------
    function removeEdgeById(edgeId) {
        try { edges.remove(edgeId); } catch (_) {}
        if (edgeMap.has(edgeId)) edgeMap.delete(edgeId);
    }

    function deleteThreat(threatId) {
        if (!threatModel.threats) return;
        threatModel.threats = threatModel.threats.filter(t => t.id !== threatId);
        (threatModel.threats || []).forEach(t => {
            if (!Array.isArray(t.linkedThreatIds)) return;
            t.linkedThreatIds = t.linkedThreatIds
                .filter(id => String(id) !== String(threatId));
        });
        refreshThreatsList();
        markDirty();
    }

    function deleteDataFlow(flowId) {
        // Remove edge
        removeEdgeById(`flow-${flowId}`);
        // Remove from model
        if (threatModel.dataFlows) {
            threatModel.dataFlows = threatModel.dataFlows.filter(f => f.id !== flowId);
        }
        // Remove from threats references
        if (threatModel.threats) {
            threatModel.threats.forEach(t => {
                if (t.affectedDataFlows) {
                    t.affectedDataFlows = t.affectedDataFlows.filter(id => id !== flowId && id !== `flow-${flowId}`);
                }
            });
        }
        network && network.redraw();
        markDirty();
    }

    function deleteAsset(assetId) {
        // Remove node
        try { nodes.remove(`asset-${assetId}`); } catch (_) {}
        nodeMap.delete(`asset-${assetId}`);
        // Remove component links + edges
        (threatModel.components || []).forEach(c => {
            if (c.assets && c.assets.includes(assetId)) {
                c.assets = c.assets.filter(a => a !== assetId);
                removeEdgeById(`edge-comp-asset-${c.id}-${assetId}`);
            }
        });
        // Remove from model
        if (threatModel.assets) {
            threatModel.assets = threatModel.assets.filter(a => a.id !== assetId);
        }
        refreshCounts();
        network && network.redraw();
        markDirty();
    }

    function deleteComponent(componentId) {
        // Remove node
        try { nodes.remove(`component-${componentId}`); } catch (_) {}
        nodeMap.delete(`component-${componentId}`);
        // Remove component-asset edges
        const comp = (threatModel.components || []).find(c => c.id === componentId);
        if (comp && comp.assets) {
            comp.assets.forEach(assetId => removeEdgeById(`edge-comp-asset-${componentId}-${assetId}`));
        }
        // Remove related data flows (edges + model)
        if (threatModel.dataFlows) {
            const toRemove = threatModel.dataFlows.filter(f => f.source === componentId || f.destination === componentId);
            toRemove.forEach(f => removeEdgeById(`flow-${f.id}`));
            threatModel.dataFlows = threatModel.dataFlows.filter(f => !(f.source === componentId || f.destination === componentId));
            // Remove flows from threats
            (threatModel.threats || []).forEach(t => {
                if (t.affectedDataFlows) {
                    t.affectedDataFlows = t.affectedDataFlows.filter(fid => !toRemove.some(f => fid === f.id || fid === `flow-${f.id}`));
                }
            });
        }
        // Remove from trust boundaries membership
        (threatModel.trustBoundaries || []).forEach(b => {
            if (b.components) b.components = b.components.filter(id => id !== componentId);
        });
        trustBoundaries = (threatModel.trustBoundaries || []).map(b => ({...b}));
        // Remove from threats affectedComponents
        (threatModel.threats || []).forEach(t => {
            if (t.affectedComponents) t.affectedComponents = t.affectedComponents.filter(id => id !== componentId && id !== `component-${componentId}`);
        });
        // Remove from model
        if (threatModel.components) {
            threatModel.components = threatModel.components.filter(c => c.id !== componentId);
        }
        refreshCounts();
        refreshThreatsList();
        network && network.redraw();
        markDirty();
    }

    function deleteBoundary(boundaryId) {
        if (threatModel.trustBoundaries) {
            threatModel.trustBoundaries = threatModel.trustBoundaries.filter(b => b.id !== boundaryId);
        }
        trustBoundaries = (threatModel.trustBoundaries || []).map(b => ({...b}));
        network && network.redraw();
        markDirty();
    }

    async function openEditExisting() {
        if (!editMode) return;
        const t = currentEditType();
        if (!t) return;
        if (editExistingError) editExistingError.classList.add('d-none');
        let items = [];
        if (t === 'component') items = threatModel.components || [];
        else if (t === 'asset') items = threatModel.assets || [];
        else if (t === 'dataFlow') items = threatModel.dataFlows || [];
        else if (t === 'threat') items = threatModel.threats || [];
        else if (t === 'trustBoundary') items = threatModel.trustBoundaries || [];
        else if (t === 'mitigation') { await loadMitigationCatalogOnce(); items = mitigationCatalog || []; }
        else if (t === 'attackTree') { items = getAttackTreesArray(threatModel) || []; }
        editExistingCurrentType = t;
        editExistingCurrentItems = Array.isArray(items) ? items : [];
        const showThreatFilters = t === 'threat';
        if (editExistingThreatFilters) {
            editExistingThreatFilters.classList.toggle('d-none', !showThreatFilters);
        }
        if (!showThreatFilters) {
            resetChips(editThreatChips);
        }
        renderEditExistingList(editExistingCurrentItems, t);
        if (editExistingHelp) editExistingHelp.textContent = `Choose a ${t} to edit`;
        if (editExistingModal) editExistingModal.show();
    }
    if (editExistingBtn) editExistingBtn.addEventListener('click', openEditExisting);
    // Simple HTML escaper for injected labels
    function escapeHtml(s) {
        return String(s)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/\"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }
    if (editTypeSelect) editTypeSelect.addEventListener('change', updateEditButtonsState);
    if (confirmAddThreat) confirmAddThreat.addEventListener('click', () => {
        const name = (threatName && threatName.value.trim()) || '';
        if (!name) {
            if (threatError) { threatError.textContent = 'Name is required'; threatError.classList.remove('d-none'); }
            return;
        }
        const affectedComponents = Array.from(threatComponentsDiv ? threatComponentsDiv.querySelectorAll('input[type=checkbox]:checked') : [])
            .map(el => el.value);
        const affectedDataFlows = Array.from(threatFlowsDiv ? threatFlowsDiv.querySelectorAll('input[type=checkbox]:checked') : [])
            .map(el => el.value);
        // Build editable CWE list from input, preserving optional titles
        const cwes = (threatCweIds && threatCweIds.value ? threatCweIds.value.split(',') : [])
            .map(s => s.trim())
            .map(s => {
                if (!s) return null;
                // Prefer pattern: "CWE-123: Some Title"
                let m = s.match(/^\s*(CWE-\d+)(?::\s*(.+))?$/i);
                if (m) {
                    const id = (m[1] || '').toUpperCase();
                    const title = (m[2] || '').trim();
                    return title ? { id, title } : { id };
                }
                // Fallback: find CWE id anywhere, and optional title after a colon
                m = s.match(/(CWE-\d+)/i);
                if (m) {
                    const id = (m[1] || '').toUpperCase();
                    const after = s.slice(m.index + m[0].length);
                    const m2 = after.match(/:\s*(.+)$/);
                    const title = m2 ? m2[1].trim() : '';
                    return title ? { id, title } : { id };
                }
                return null;
            })
            .filter(Boolean);
        // Build proposals from selected checkboxes
        const proposals = Array.from(mitigationSelectionState.values())
            .map(entry => {
                if (!entry) return null;
                const out = {};
                if (entry.id) out.id = entry.id;
                if (entry.name) out.name = entry.name;
                if (entry.text) out.text = entry.text;
                if (!out.text && entry.id) out.text = entry.id;
                if (!out.name && out.text) out.name = out.text;
                if (entry.level) out.level = entry.level;
                if (entry.description) out.description = entry.description;
                if (entry.aiGenerated) out.aiGenerated = true;
                out.implemented = !!entry.implemented;
                return (out.id || out.text || out.name) ? out : null;
            })
            .filter(Boolean);
        const mitigationImplemented = threatMitigationImplemented ? !!threatMitigationImplemented.checked : false;
        const mitigationRequirementId = threatMitigationRequirementIdInput ? threatMitigationRequirementIdInput.value.trim() : '';
        const linkedThreatIds = getSelectedLinkedThreatIds().map(id => String(id));
        const riskText = riskConsiderationsInput ? riskConsiderationsInput.value.trim() : '';

        // Compute CVSS from vector
        const vec = (cvssVectorInput && cvssVectorInput.value && cvssVectorInput.value.trim()) || '';
        const cvss = vec ? computeCvssFromVector(vec) : { baseScore: null, exploitability: null };

        if (editingThreatId) {
            const thr = (threatModel.threats || []).find(t => t.id === editingThreatId);
            if (thr) {
                thr.name = name;
                thr.category = (threatCategory && threatCategory.value) || '';
                thr.description = (threatDesc && threatDesc.value) || '';
                if (riskText) {
                    thr.riskConsiderations = riskText;
                } else {
                    delete thr.riskConsiderations;
                }
                thr.patientSafetyImpact = (patientSafetyImpact && patientSafetyImpact.value) || 'None';
                thr.affectedComponents = affectedComponents;
                thr.affectedDataFlows = affectedDataFlows;
                // Prefer explicit editor values; else catalog selection if available
                thr.cwes = (cwes && cwes.length > 0) ? cwes : (selectedThreatCatalogDetail ? (selectedThreatCatalogDetail.cwes || []) : (thr.cwes || []));
                const catPros = selectedThreatCatalogDetail ? (selectedThreatCatalogDetail.mitigations || []) : [];
                // Normalize catalog mitigations to {id, text, level}
                const normCatPros = catPros.map(m => ({ id: m.id, text: m.name || m.text || m.id, level: m.level, implemented: !!m.implemented }));
                thr.mitigationProposals = (proposals && proposals.length > 0) ? proposals : (normCatPros.length ? normCatPros : (thr.mitigationProposals || []));
                thr.mitigationImplemented = mitigationImplemented;
                if (mitigationRequirementId) {
                    thr.mitigationRequirementId = mitigationRequirementId;
                } else {
                    delete thr.mitigationRequirementId;
                }
                // Save CVSS
                if (vec && cvss.baseScore !== null) {
                    thr.cvss = { vector: vec, baseScore: cvss.baseScore, exploitability: cvss.exploitability, severity: cvssSeverityFromScore(cvss.baseScore) };
                } else {
                    delete thr.cvss;
                }
                if (selectedThreatCatalogDetail && selectedThreatCatalogDetail.id) {
                    const existingLabels = ensureEmb3dLabels(thr.labels);
                    if (existingLabels.length) thr.labels = existingLabels;
                }
                // Keep legacy field in sync
                thr.mitigations = thr.mitigationProposals;
                syncThreatLinkReferences(editingThreatId, linkedThreatIds);
                refreshThreatsList();
            }
            editingThreatId = null;
            document.getElementById('addThreatModalLabel').textContent = 'Add Threat';
            document.getElementById('confirmAddThreat').textContent = 'Add';
            addThreatModal.hide();
            markDirty();
        } else {
            const catalogId = selectedThreatCatalogDetail && selectedThreatCatalogDetail.id ? String(selectedThreatCatalogDetail.id) : '';
            let assignedId = rid('t');
            if (catalogId) {
                const exists = Array.isArray(threatModel.threats) && threatModel.threats.some(t => t && String(t.id) === catalogId);
                if (!exists) {
                    assignedId = catalogId;
                }
            }
            const threat = {
                id: assignedId,
                name,
                category: (threatCategory && threatCategory.value) || '',
                description: (threatDesc && threatDesc.value) || '',
                patientSafetyImpact: (patientSafetyImpact && patientSafetyImpact.value) || 'None',
                affectedComponents,
                affectedDataFlows,
                mitigations: []
            };
            threat.mitigationImplemented = mitigationImplemented;
            if (mitigationRequirementId) {
                threat.mitigationRequirementId = mitigationRequirementId;
            }
            if (riskText) {
                threat.riskConsiderations = riskText;
            }
            // Apply editor values or catalog detail when available
            threat.cwes = (cwes && cwes.length > 0) ? cwes : (selectedThreatCatalogDetail ? (selectedThreatCatalogDetail.cwes || []) : []);
            const catPros = selectedThreatCatalogDetail ? (selectedThreatCatalogDetail.mitigations || []) : [];
            const normCatPros = catPros.map(m => ({ id: m.id, text: m.name || m.text || m.id, level: m.level, implemented: !!m.implemented }));
            threat.mitigationProposals = (proposals && proposals.length > 0) ? proposals : normCatPros;
            // Save CVSS
            if (vec && cvss.baseScore !== null) {
                threat.cvss = { vector: vec, baseScore: cvss.baseScore, exploitability: cvss.exploitability, severity: cvssSeverityFromScore(cvss.baseScore) };
            }
            if (catalogId && assignedId === catalogId) {
                threat.labels = ensureEmb3dLabels(threat.labels);
            }
            // Keep legacy field in sync
            threat.mitigations = threat.mitigationProposals;
            threat.linkedThreatIds = linkedThreatIds.slice();
            addThreat(threat);
            addThreatModal.hide();
            markDirty();
        }
        selectedThreatCatalogDetail = null;
    });

    // Model comparison helpers
    async function populateCompareTargetProjects() {
        if (!compareTargetProjectSelect) return;
        const previousValue = compareTargetProjectSelect.value;
        compareTargetProjectSelect.innerHTML = '';
        compareTargetProjectSelect.disabled = true;

        const loadingOption = document.createElement('option');
        loadingOption.value = '';
        loadingOption.textContent = 'Loading...';
        compareTargetProjectSelect.appendChild(loadingOption);

        const currentProjectName = resolveActiveProjectName();

        try {
            const resp = await fetch('/projects');
            if (!resp.ok) {
                throw new Error(`${resp.status} ${resp.statusText}`);
            }
            const data = await resp.json();
            const allProjects = Array.isArray(data.projects) ? data.projects : [];
            const selectable = allProjects.filter(p => p && p.name);

            compareTargetProjectSelect.innerHTML = '';
            if (selectable.length === 0) {
                const emptyOption = document.createElement('option');
                emptyOption.value = '';
                emptyOption.textContent = 'No saved projects available';
                compareTargetProjectSelect.appendChild(emptyOption);
                compareTargetProjectSelect.disabled = true;
                resetCompareTargetVersionSelector();
                return;
            }

            const placeholder = document.createElement('option');
            placeholder.value = '';
            placeholder.textContent = 'Select a project...';
            compareTargetProjectSelect.appendChild(placeholder);

            selectable.forEach(project => {
                const opt = document.createElement('option');
                opt.value = project.name;
                const source = project.source === 'repo' ? ' (Sample)' : '';
                const currentMarker = project.name === currentProjectName ? ' (Current project)' : '';
                opt.textContent = `${project.name}${source}${currentMarker}`;
                if (project.name === currentProjectName) {
                    opt.dataset.currentProject = '1';
                }
                opt.dataset.source = project.source || '';
                compareTargetProjectSelect.appendChild(opt);
            });

            compareTargetProjectSelect.disabled = false;
            const nextValue = (previousValue && selectable.some(p => p.name === previousValue)) ? previousValue : '';
            compareTargetProjectSelect.value = nextValue;
            compareTargetProjectSelect.dispatchEvent(new Event('change'));
        } catch (err) {
            compareTargetProjectSelect.innerHTML = '';
            const errorOption = document.createElement('option');
            errorOption.value = '';
            errorOption.textContent = 'Failed to load projects';
            compareTargetProjectSelect.appendChild(errorOption);
            compareTargetProjectSelect.disabled = true;
            console.error('Failed to populate comparison projects:', err);
            resetCompareTargetVersionSelector();
        }
    }

    // Save/Load handlers
    const saveBtn = document.getElementById('saveProjectBtn');
    const saveProjectBtnHeader = document.getElementById('saveProjectBtnHeader');
    const saveButtons = [saveBtn, saveProjectBtnHeader].filter(Boolean);

    const newEmptyProjectBtn = document.getElementById('newEmptyProjectBtn');
    const loadBtn = document.getElementById('loadProjectBtn');
    const saveModal = getModal('saveProjectModal');
    const loadModal = getModal('loadProjectModal');
    const projectNameInput = document.getElementById('projectNameInput');
    const saveError = document.getElementById('saveError');
    const confirmSaveBtn = document.getElementById('confirmSaveBtn');
    const projectsList = document.getElementById('projectsList');
    const loadError = document.getElementById('loadError');

    function openLoadModal() {
        if (!loadModal) return;
        if (projectsList) {
            projectsList.innerHTML = '<div class="text-muted">Loading...</div>';
        }
        if (loadError) {
            loadError.classList.add('d-none');
            loadError.textContent = '';
        }
        if (loadModal) loadModal.show();
        fetch('/projects')
            .then(r => r.json())
            .then(data => {
                if (!projectsList) return;
                const items = (data.projects || []);
                projectsList.innerHTML = '';
                if (items.length === 0) {
                    projectsList.innerHTML = '<div class="text-muted">No saved projects found.</div>';
                    return;
                }
                items.forEach(p => {
                    if (!p || !p.name) return;
                    const row = document.createElement('div');
                    row.className = 'list-group-item d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3';

                    const infoWrap = document.createElement('div');
                    infoWrap.className = 'flex-grow-1';
                    const title = document.createElement('div');
                    title.className = 'fw-semibold';
                    title.textContent = p.displayName || p.name;
                    const meta = document.createElement('div');
                    meta.className = 'small text-muted project-meta';
                    const updatedLabel = p.updatedAt ? `Updated ${p.updatedAt}` : 'No saved model yet';
                    const versionHint = typeof p.latestVersion === 'number' ? ` \u00b7 v${p.latestVersion}` : '';
                    meta.textContent = `${updatedLabel}${versionHint}`;
                    infoWrap.appendChild(title);
                    infoWrap.appendChild(meta);

                    const actions = document.createElement('div');
                    actions.className = 'btn-group btn-group-sm';
                    const openBtn = document.createElement('button');
                    openBtn.type = 'button';
                    openBtn.className = 'btn btn-primary';
                    openBtn.innerHTML = '<i class="bi bi-diagram-3 me-1"></i>Open';
                    openBtn.addEventListener('click', () => {
                        if (typeof isDirty !== 'undefined' && isDirty) {
                            const ok = window.confirm('You have unsaved changes. Discard them and open this project?');
                            if (!ok) return;
                        }
                        if (loadModal && typeof loadModal.hide === 'function') {
                            loadModal.hide();
                        }
                        window.location.href = `/visualize/project/${encodeURIComponent(p.name)}`;
                    });

                    const revisionsBtn = document.createElement('button');
                    revisionsBtn.type = 'button';
                    revisionsBtn.className = 'btn btn-outline-secondary';
                    revisionsBtn.innerHTML = '<i class="bi bi-clock-history me-1"></i>Revisions';
                    revisionsBtn.addEventListener('click', async (event) => {
                        event.stopPropagation();
                        if (loadModal && typeof loadModal.hide === 'function') {
                            loadModal.hide();
                        }
                        await showProjectVersions(p.name);
                    });

                    const delBtn = document.createElement('button');
                    delBtn.type = 'button';
                    delBtn.className = 'btn btn-outline-danger';
                    delBtn.innerHTML = '<i class="bi bi-trash"></i>';
                    delBtn.title = 'Delete project';
                    delBtn.addEventListener('click', async (ev) => {
                        ev.stopPropagation();
                        const confirmMsg = `Delete project "${p.name}" from the database? This cannot be undone.`;
                        const ok = window.confirm(confirmMsg);
                        if (!ok) return;
                        try {
                            const resp = await fetch(`/projects/${encodeURIComponent(p.name)}`, { method: 'DELETE' });
                            const out = await resp.json();
                            if (!resp.ok || !out.ok) {
                                throw new Error(out.error || `Failed: ${resp.status}`);
                            }
                            row.remove();
                            if (!projectsList.querySelector('.list-group-item')) {
                                projectsList.innerHTML = '<div class="text-muted">No saved projects found.</div>';
                            }
                            await loadProjectsData(true, { silent: true });
                        } catch (err) {
                            alert('Failed to delete project: ' + (err && err.message ? err.message : String(err)));
                        }
                    });

                    actions.appendChild(openBtn);
                    actions.appendChild(revisionsBtn);
                    actions.appendChild(delBtn);

                    row.appendChild(infoWrap);
                    row.appendChild(actions);
                    row.addEventListener('click', (event) => {
                        if (event.target.closest('button')) return;
                        openBtn.click();
                    });
                    projectsList.appendChild(row);
                });
            })
            .catch(err => {
                if (loadError) {
                    loadError.classList.remove('d-none');
                    loadError.textContent = String(err);
                }
            });
    }

    // Export Markdown (project only)
    (function setupExportMd(){
        const btn = document.getElementById('exportMdBtn');
        if (!btn) return;
        const tid = (typeof taskId !== 'undefined') ? taskId : '';
        const isProject = tid && tid.startsWith('__project__:');
        if (!isProject) {
            btn.addEventListener('click', () => alert('Please save as a project first (Save), then export.'));
            return;
        }
        const projectName = tid.substring('__project__:'.length);
        btn.addEventListener('click', () => {
            const url = `/export_project_md/${encodeURIComponent(projectName)}`;
            window.open(url, '_blank');
        });
    })();

    if (loadBtn) {
        loadBtn.addEventListener('click', openLoadModal);
    }

    if (compareTargetProjectSelect) {
        compareTargetProjectSelect.addEventListener('change', () => {
            updateCompareTargetVersionSelector(compareTargetProjectSelect.value);
        });
    }

    if (typeof window !== 'undefined') {
        window.__compareTargetVersion = {
            update: (projectName, options) => updateCompareTargetVersionSelector(projectName, options),
            reset: resetCompareTargetVersionSelector,
            fetch: fetchProjectVersions,
            getSelectElement: () => compareTargetVersionSelect || null,
        };
    }

    populateCompareTargetProjects();

    if (newEmptyProjectBtn) {
        newEmptyProjectBtn.addEventListener('click', () => {
            allowEmptySave = true;
            if (saveError) saveError.classList.add('d-none');
            if (projectNameInput) projectNameInput.value = '';
            if (saveModal) saveModal.show();
        });
    }

    if (saveButtons.length) {
        const handleSaveClick = () => {
            allowEmptySave = false;
            if (!threatModel) {
                // No model loaded
                if (saveError) {
                    saveError.classList.remove('d-none');
                    saveError.textContent = 'No model to save yet.';
                }
                if (saveModal) saveModal.show();
                return;
            }
            if (saveError) saveError.classList.add('d-none');
            if (projectNameInput) {
                const tid = (typeof taskId !== 'undefined') ? taskId : '';
                const isProject = tid && tid.startsWith('__project__:');
                projectNameInput.value = isProject ? tid.substring('__project__:'.length) : '';
            }
            if (saveModal) saveModal.show();
        };
        saveButtons.forEach(btn => btn.addEventListener('click', handleSaveClick));
    }

    if (confirmSaveBtn) {
        confirmSaveBtn.addEventListener('click', async () => {
            const name = projectNameInput ? projectNameInput.value.trim() : '';
            if (!name) {
                if (saveError) {
                    saveError.classList.remove('d-none');
                    saveError.textContent = 'Please enter a project name.';
                }
                return;
            }
            try {
                if (!threatModel && !allowEmptySave) {
                    if (saveError) {
                        saveError.classList.remove('d-none');
                        saveError.textContent = 'No model to save yet.';
                    }
                    return;
                }
                const emptyModel = { components: [], assets: [], dataFlows: [], trustBoundaries: [], threats: [] };
                const modelToSave = allowEmptySave ? emptyModel : threatModel;
                // Preflight: check if project exists; if yes, ask for overwrite
                let overwrite = false;
                try {
                    const pr = await fetch('/projects');
                    const pdata = await pr.json();
                    const exists = (pdata.projects || []).some(p => p.name === name);
                    if (exists) {
                        overwrite = window.confirm(`Project "${name}" already exists. Overwrite it?`);
                        if (!overwrite) return; // keep modal open
                    }
                } catch (_) { /* ignore */ }
                const resp = await fetch('/save_project', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ project_name: name, model: modelToSave, overwrite })
                });
                if (!resp.ok) {
                    const t = await resp.text();
                    throw new Error(`${resp.status} ${t}`);
                }
                try {
                    await persistDiagramPNG(name, 3);
                } catch (e) { console.warn('Failed to save diagram PNG:', e); }
                saveModal.hide();
                // Redirect to the saved project view
                isDirty = false;
                allowEmptySave = false;
                window.location.href = `/visualize/project/${encodeURIComponent(name)}`;
            } catch (err) {
                if (saveError) {
                    saveError.classList.remove('d-none');
                    saveError.textContent = String(err);
                }
            }
        });
    }

    // Quick save: save directly to current project name (if viewing a project)
    if (quickSaveButtons.length) {
        const handleQuickSave = async () => {
            try {
                const tid = (typeof taskId !== 'undefined') ? taskId : '';
                const isProject = tid && tid.startsWith('__project__:');
                if (!isProject) { alert('Open a saved project first, then use Quick Save.'); return; }
                const name = tid.substring('__project__:'.length);
                if (!name) { alert('Project name not detected.'); return; }
                if (!threatModel) { alert('Nothing to save yet.'); return; }
                const resp = await fetch('/save_project', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ project_name: name, model: threatModel, overwrite: true })
                });
                if (!resp.ok) {
                    const t = await resp.text();
                    throw new Error(`${resp.status} ${t}`);
                }
                try {
                    await persistDiagramPNG(name, 3);
                } catch (e) { console.warn('Failed to save diagram PNG:', e); }
                isDirty = false;
            } catch (e) {
                alert('Quick Save failed: ' + (e && e.message ? e.message : e));
            }
        };
        quickSaveButtons.forEach(btn => btn.addEventListener('click', handleQuickSave));
    }

    updateCatalogToggleButtons();
    updateCatalogDetailHeading();

    // LLM availability check removed
    if (typeof module !== 'undefined' && module.exports) {
        module.exports.resolveKillChainStageAttackTreeContext = resolveKillChainStageAttackTreeContext;
        module.exports.applyKillChainStageHighlight = applyKillChainStageHighlight;
        module.exports.killChainAnimationContext = killChainAnimationContext;
        module.exports.nodes = nodes;
        module.exports.edges = edges;
    }
});


