const WaslaAlert = (() => {
  let container;

  const init = () => {
    if (document.getElementById('wasla-alert-container')) return;
    container = document.createElement('div');
    container.id = 'wasla-alert-container';
    container.style.cssText = `
      position: fixed; top: 0; left: 0; right: 0; bottom: 0;
      z-index: 99999; display: flex; align-items: center; justify-content: center;
      padding: 20px; pointer-events: none;
    `;
    document.body.appendChild(container);

    const toastContainer = document.createElement('div');
    toastContainer.id = 'wasla-toast-container';
    toastContainer.style.cssText = `
      position: fixed; top: 20px; right: 20px; z-index: 100000;
      display: flex; flex-direction: column; gap: 10px; pointer-events: none;
      max-width: 360px; width: 100%;
    `;
    document.body.appendChild(toastContainer);
  };

  const icons = {
    success: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><polyline points="9 12 11 14 15 10"/></svg>`,
    error:   `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>`,
    warning: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
    info:    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`,
    confirm: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
    delete:  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4h6v2"/></svg>`,
  };

  const colors = {
    success: { bg: 'rgba(34,197,94,0.15)', border: 'rgba(34,197,94,0.3)', icon: '#4ADE80', btn: '#22C55E' },
    error:   { bg: 'rgba(239,68,68,0.15)',  border: 'rgba(239,68,68,0.3)',  icon: '#F87171', btn: '#EF4444' },
    warning: { bg: 'rgba(245,158,11,0.15)', border: 'rgba(245,158,11,0.3)', icon: '#FCD34D', btn: '#F59E0B' },
    info:    { bg: 'rgba(34,211,238,0.15)', border: 'rgba(34,211,238,0.3)', icon: '#22D3EE', btn: '#06B6D4' },
    confirm: { bg: 'rgba(37,99,235,0.15)',  border: 'rgba(37,99,235,0.3)',  icon: '#60A5FA', btn: '#2563EB' },
    delete:  { bg: 'rgba(239,68,68,0.15)',  border: 'rgba(239,68,68,0.3)',  icon: '#F87171', btn: '#EF4444' },
  };

  const fire = (options) => {
    return new Promise((resolve) => {
      init();
      const type = options.type || 'info';
      const c = colors[type] || colors.info;

      const overlay = document.createElement('div');
      overlay.style.cssText = `
        position: fixed; inset: 0; background: rgba(0,0,0,0.7);
        backdrop-filter: blur(8px); z-index: 99998;
        animation: waslaOverlayIn 0.2s ease;
      `;

      const modal = document.createElement('div');
      modal.style.cssText = `
        background: #1E293B;
        border: 1px solid ${c.border};
        border-radius: 20px;
        padding: 40px 36px 32px;
        max-width: 420px;
        width: 100%;
        text-align: center;
        position: relative;
        z-index: 99999;
        pointer-events: all;
        animation: waslaModalIn 0.35s cubic-bezier(0.34, 1.56, 0.64, 1);
        box-shadow: 0 25px 60px rgba(0,0,0,0.5), 0 0 0 1px ${c.border};
      `;

      const iconWrap = document.createElement('div');
      iconWrap.style.cssText = `
        width: 72px; height: 72px; border-radius: 50%;
        background: ${c.bg}; border: 2px solid ${c.border};
        display: flex; align-items: center; justify-content: center;
        margin: 0 auto 24px; color: ${c.icon};
      `;
      iconWrap.innerHTML = `<div style="width:32px;height:32px;">${icons[type]}</div>`;

      const title = document.createElement('h3');
      title.textContent = options.title || '';
      title.style.cssText = `font-size: 22px; font-weight: 700; color: #F8FAFC; margin-bottom: 10px; font-family: 'Syne', sans-serif;`;

      const text = document.createElement('p');
      text.textContent = options.text || '';
      text.style.cssText = `font-size: 15px; color: #94A3B8; line-height: 1.6; margin-bottom: 28px;`;

      const btnWrap = document.createElement('div');
      btnWrap.style.cssText = `display: flex; gap: 12px; justify-content: center;`;

      const closeModal = (value) => {
        overlay.style.animation = 'waslaOverlayOut 0.2s ease forwards';
        modal.style.animation = 'waslaModalOut 0.2s ease forwards';
        setTimeout(() => {
          overlay.remove();
          container.style.pointerEvents = 'none';
          resolve(value);
        }, 200);
      };

      if (options.showCancelButton !== false && (type === 'confirm' || type === 'delete' || options.showCancelButton)) {
        const cancelBtn = document.createElement('button');
        cancelBtn.textContent = options.cancelButtonText || 'Cancel';
        cancelBtn.style.cssText = `
          padding: 12px 28px; border-radius: 999px; font-size: 15px; font-weight: 600;
          background: #334155; color: #94A3B8; cursor: pointer; border: none;
          transition: all 0.2s; font-family: inherit;
        `;
        cancelBtn.onmouseover = () => { cancelBtn.style.background = '#475569'; cancelBtn.style.color = '#F8FAFC'; };
        cancelBtn.onmouseout = () => { cancelBtn.style.background = '#334155'; cancelBtn.style.color = '#94A3B8'; };
        cancelBtn.onclick = () => closeModal({ isConfirmed: false, isDismissed: true });
        btnWrap.appendChild(cancelBtn);
      }

      const confirmBtn = document.createElement('button');
      confirmBtn.textContent = options.confirmButtonText || 'OK';
      confirmBtn.style.cssText = `
        padding: 12px 28px; border-radius: 999px; font-size: 15px; font-weight: 600;
        background: linear-gradient(135deg, ${c.btn}, ${c.btn}dd);
        color: #fff; cursor: pointer; border: none;
        box-shadow: 0 4px 15px ${c.btn}44;
        transition: all 0.2s; font-family: inherit;
      `;
      confirmBtn.onmouseover = () => { confirmBtn.style.transform = 'translateY(-2px)'; confirmBtn.style.boxShadow = `0 8px 25px ${c.btn}55`; };
      confirmBtn.onmouseout = () => { confirmBtn.style.transform = 'translateY(0)'; confirmBtn.style.boxShadow = `0 4px 15px ${c.btn}44`; };
      confirmBtn.onclick = () => closeModal({ isConfirmed: true, isDismissed: false });

      btnWrap.appendChild(confirmBtn);
      modal.appendChild(iconWrap);
      if (options.title) modal.appendChild(title);
      if (options.text) modal.appendChild(text);
      if (options.html) { const d = document.createElement('div'); d.innerHTML = options.html; d.style.cssText = 'margin-bottom:28px;'; modal.appendChild(d); }
      modal.appendChild(btnWrap);

      overlay.onclick = (e) => { if (e.target === overlay) closeModal({ isConfirmed: false, isDismissed: true }); };

      container.style.pointerEvents = 'all';
      document.body.appendChild(overlay);
      container.appendChild(modal);
    });
  };

  const toast = (options) => {
    init();
    const type = options.type || 'info';
    const c = colors[type] || colors.info;
    const toastEl = document.createElement('div');
    toastEl.style.cssText = `
      background: #1E293B; border: 1px solid ${c.border};
      border-radius: 14px; padding: 14px 16px;
      display: flex; align-items: center; gap: 12px;
      pointer-events: all; cursor: pointer;
      animation: waslaToastIn 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
      box-shadow: 0 8px 32px rgba(0,0,0,0.4);
      position: relative; overflow: hidden;
    `;

    const progress = document.createElement('div');
    const duration = options.timer || 3500;
    progress.style.cssText = `
      position: absolute; bottom: 0; left: 0; height: 3px;
      background: ${c.btn}; border-radius: 0 0 0 14px;
      width: 100%; transform-origin: left;
      animation: waslaProgress ${duration}ms linear forwards;
    `;

    const iconEl = document.createElement('div');
    iconEl.style.cssText = `width:22px;height:22px;color:${c.icon};flex-shrink:0;`;
    iconEl.innerHTML = icons[type];

    const msgEl = document.createElement('div');
    msgEl.style.cssText = 'flex:1;';

    if (options.title) {
      const t = document.createElement('div');
      t.textContent = options.title;
      t.style.cssText = 'font-size:14px;font-weight:700;color:#F8FAFC;margin-bottom:2px;';
      msgEl.appendChild(t);
    }
    if (options.text) {
      const p = document.createElement('div');
      p.textContent = options.text;
      p.style.cssText = 'font-size:13px;color:#94A3B8;';
      msgEl.appendChild(p);
    }

    const closeBtn = document.createElement('button');
    closeBtn.innerHTML = '&times;';
    closeBtn.style.cssText = `background:none;border:none;color:#94A3B8;font-size:18px;cursor:pointer;padding:0;line-height:1;`;

    const dismiss = () => {
      toastEl.style.animation = 'waslaToastOut 0.3s ease forwards';
      setTimeout(() => toastEl.remove(), 300);
    };

    closeBtn.onclick = dismiss;
    toastEl.onclick = dismiss;
    toastEl.appendChild(progress);
    toastEl.appendChild(iconEl);
    toastEl.appendChild(msgEl);
    toastEl.appendChild(closeBtn);

    const tc = document.getElementById('wasla-toast-container');
    tc.appendChild(toastEl);

    setTimeout(dismiss, duration);
  };

  const style = document.createElement('style');
  style.textContent = `
    @keyframes waslaOverlayIn { from { opacity: 0; } to { opacity: 1; } }
    @keyframes waslaOverlayOut { from { opacity: 1; } to { opacity: 0; } }
    @keyframes waslaModalIn { from { opacity: 0; transform: scale(0.85) translateY(20px); } to { opacity: 1; transform: scale(1) translateY(0); } }
    @keyframes waslaModalOut { from { opacity: 1; transform: scale(1); } to { opacity: 0; transform: scale(0.9); } }
    @keyframes waslaToastIn { from { opacity: 0; transform: translateX(100%) scale(0.9); } to { opacity: 1; transform: translateX(0) scale(1); } }
    @keyframes waslaToastOut { from { opacity: 1; transform: translateX(0); } to { opacity: 0; transform: translateX(100%); } }
    @keyframes waslaProgress { from { transform: scaleX(1); } to { transform: scaleX(0); } }
  `;
  document.head.appendChild(style);

  return {
    fire,
    toast,
    success: (title, text) => fire({ type: 'success', title, text, confirmButtonText: 'Great!' }),
    error: (title, text) => fire({ type: 'error', title, text }),
    warning: (title, text) => fire({ type: 'warning', title, text }),
    info: (title, text) => fire({ type: 'info', title, text }),
    confirm: (title, text, opts = {}) => fire({ type: 'confirm', title, text, showCancelButton: true, confirmButtonText: opts.confirmText || 'Confirm', cancelButtonText: opts.cancelText || 'Cancel', ...opts }),
    delete: (title, text) => fire({ type: 'delete', title, text, showCancelButton: true, confirmButtonText: 'Delete', cancelButtonText: 'Cancel' }),
  };
})();
