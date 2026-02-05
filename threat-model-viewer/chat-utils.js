(function (root, factory) {
    if (typeof module === 'object' && typeof module.exports === 'object') {
        module.exports = factory();
    } else {
        const current = root.MedicalArrowChatUtils || {};
        const api = factory();
        root.MedicalArrowChatUtils = Object.assign({}, current, api);
    }
}(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    function normalizeCitationId(value) {
        if (value == null) return '';
        const text = String(value).trim();
        return text;
    }

    function createCitationBadge(doc, threatId, options = {}) {
        if (!doc || !threatId) return null;
        const normalized = normalizeCitationId(threatId);
        if (!normalized) return null;
        const button = doc.createElement('button');
        button.type = 'button';
        button.className = 'btn btn-sm btn-outline-secondary chat-citation-badge';
        button.textContent = normalized;
        button.dataset.threatId = normalized;
        if (typeof options.onSelect === 'function') {
            button.addEventListener('click', (event) => {
                event.preventDefault();
                options.onSelect(normalized, event);
            });
        }
        return button;
    }

    function renderCitations(doc, citations, options = {}) {
        const fragment = doc.createDocumentFragment();
        const seen = new Set();
        (Array.isArray(citations) ? citations : []).forEach((raw) => {
            const id = normalizeCitationId(raw);
            if (!id || seen.has(id)) return;
            seen.add(id);
            const badge = createCitationBadge(doc, id, options);
            if (badge) {
                fragment.appendChild(badge);
            }
        });
        return fragment;
    }

    return {
        normalizeCitationId,
        createCitationBadge,
        renderCitations,
    };
}));
