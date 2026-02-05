/* Utility helpers shared across pages (loaded before main.js/graph.js) */
(function(){
  'use strict';

  const LEGACY_THEME_MAP = Object.freeze({
    dark: {
      classes: ['theme-dark'],
      icon: 'bi-moon',
    },
    light: {
      classes: ['light-theme', 'theme-light'],
      icon: 'bi-sun',
    },
    bright: {
      classes: ['theme-bright', 'theme-light', 'light-theme'],
      icon: 'bi-sun',
    },
    startrek: {
      classes: ['theme-startrek'],
      icon: 'bi-stars',
    },
    starwars: {
      classes: ['theme-starwars'],
      icon: 'bi-rocket-takeoff',
    },
  });

  const LEGACY_THEME_ALIASES = Object.freeze({
    medical: 'light',
  });

  const LEGACY_THEME_CLASSLIST = [
    'light-theme',
    'theme-light',
    'theme-medical',
    'theme-dark',
    'theme-startrek',
    'theme-starwars',
    'theme-bright',
  ];

  function getGlobalThemeManager(){
    try{
      const mgr = window.__themeManager;
      if (mgr && typeof mgr.applyTheme === 'function'){
        return mgr;
      }
    }catch(_){ /* ignore */ }
    return null;
  }

  function normaliseLegacyTheme(theme){
    const key = String(theme == null ? '' : theme).toLowerCase();
    return LEGACY_THEME_ALIASES[key] || key;
  }

  function applyLegacyTheme(theme){
    const body = document.body;
    if (!body) return normaliseLegacyTheme(theme);
    const normalized = normaliseLegacyTheme(theme);
    const legacy = LEGACY_THEME_MAP[normalized];
    if (legacy){
      try{
        body.classList.remove.apply(body.classList, LEGACY_THEME_CLASSLIST);
      }catch(_){
        LEGACY_THEME_CLASSLIST.forEach(function(cls){
          try{ body.classList.remove(cls); }catch(_2){}
        });
      }
      legacy.classes.forEach(function(cls){
        if (cls){
          try{ body.classList.add(cls); }catch(_){/* noop */}
        }
      });
      const iconEl = document.getElementById('themeToggleIcon');
      if (iconEl){
        const iconClasses = ['bi-moon', 'bi-sun', 'bi-palette', 'bi-palette2', 'bi-stars', 'bi-rocket-takeoff'];
        try{ iconEl.classList.remove.apply(iconEl.classList, iconClasses); }
        catch(_){ iconClasses.forEach(function(cls){ try{ iconEl.classList.remove(cls); }catch(_2){} }); }
        try{ iconEl.classList.add(legacy.icon || 'bi-moon'); }catch(_){ /* noop */ }
      }
    }
    return legacy ? normalized : (theme || '');
  }

  function escapeHtml(s){
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function downloadDataUrl(dataUrl, filename){
    try{
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = filename || 'download';
      document.body.appendChild(a);
      a.click();
      a.remove();
    }catch(_){ /* ignore */ }
  }

  function showError(ids, message){
    try{
      const alertEl = ids && ids.alertId ? document.getElementById(ids.alertId) : document.getElementById('errorAlert');
      const msgEl = ids && ids.messageId ? document.getElementById(ids.messageId) : document.getElementById('errorMessage');
      if (!alertEl || !msgEl) return;
      msgEl.textContent = String(message || 'Unexpected error');
      alertEl.classList.remove('d-none');
    }catch(_){/* noop */}
  }

  function hideError(alertId){
    try{
      const alertEl = alertId ? document.getElementById(alertId) : document.getElementById('errorAlert');
      if (alertEl) alertEl.classList.add('d-none');
    }catch(_){/* noop */}
  }

  function applyTheme(theme){
    const manager = getGlobalThemeManager();
    if (manager){
      try{
        manager.applyTheme(theme);
        return;
      }catch(_){/* fall back to legacy */}
    }
    try{
      const applied = applyLegacyTheme(theme);
      if (applied && applied !== theme){
        localStorage.setItem('theme', applied);
      }else if (theme){
        localStorage.setItem('theme', theme);
      }
    }catch(_){/* noop */}
  }

  function initThemeFromStorage(){
    try{
      const saved = localStorage.getItem('theme') || 'dark';
      const manager = getGlobalThemeManager();
      if (manager){
        manager.applyTheme(saved);
        return saved;
      }
      const normalized = applyLegacyTheme(saved);
      if (normalized && normalized !== saved){
        localStorage.setItem('theme', normalized);
      }
      return normalized || saved;
    }catch(_){ return 'dark'; }
  }

  function debounce(fn, ms){
    let t;
    return function(){
      const ctx = this, args = arguments;
      clearTimeout(t);
      t = setTimeout(function(){ fn.apply(ctx, args); }, ms);
    };
  }

  window.UI = Object.freeze({
    escapeHtml,
    downloadDataUrl,
    showError,
    hideError,
    applyTheme,
    initThemeFromStorage,
    debounce,
  });
})();

