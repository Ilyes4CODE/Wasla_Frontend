const API_BASE = 'http://127.0.0.1:8000/api';
const MEDIA_BASE = 'http://127.0.0.1:8000';

const Auth = {
  getToken: () => localStorage.getItem('wasla_access'),
  getRefresh: () => localStorage.getItem('wasla_refresh'),
  getUser: () => { try { return JSON.parse(localStorage.getItem('wasla_user')); } catch { return null; } },
  setTokens: (access, refresh) => { localStorage.setItem('wasla_access', access); if (refresh) localStorage.setItem('wasla_refresh', refresh); },
  setUser: (user) => localStorage.setItem('wasla_user', JSON.stringify(user)),
  clear: () => { localStorage.removeItem('wasla_access'); localStorage.removeItem('wasla_refresh'); localStorage.removeItem('wasla_user'); },
  isLoggedIn: () => !!localStorage.getItem('wasla_access'),
  requireAuth: () => { if (!Auth.isLoggedIn()) { window.location.href = '/pages/login.html'; return false; } return true; },
  redirectIfAuth: () => { if (Auth.isLoggedIn()) { window.location.href = '/pages/feed.html'; return true; } return false; },
};

function fixMediaUrl(url) {
  if (!url) return null;
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  if (url.startsWith('/media/')) return MEDIA_BASE + url;
  if (url.startsWith('media/')) return MEDIA_BASE + '/' + url;
  return MEDIA_BASE + '/media/' + url;
}

const api = async (endpoint, options = {}) => {
  const token = Auth.getToken();
  const headers = { 'Content-Type': 'application/json', ...(token ? { 'Authorization': `Bearer ${token}` } : {}), ...options.headers };
  if (options.body instanceof FormData) delete headers['Content-Type'];
  try {
    let res = await fetch(`${API_BASE}${endpoint}`, { ...options, headers });
    if (res.status === 401) {
      const refreshToken = Auth.getRefresh();
      if (refreshToken) {
        const r = await fetch(`${API_BASE}/auth/token/refresh/`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh: refreshToken }) });
        if (r.ok) {
          const data = await r.json();
          Auth.setTokens(data.access, data.refresh);
          headers['Authorization'] = `Bearer ${data.access}`;
          res = await fetch(`${API_BASE}${endpoint}`, { ...options, headers });
        } else { Auth.clear(); window.location.href = '/pages/login.html'; return null; }
      } else { Auth.clear(); window.location.href = '/pages/login.html'; return null; }
    }
    const contentType = res.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      const data = await res.json();
      return { ok: res.ok, status: res.status, data };
    }
    return { ok: res.ok, status: res.status, data: null };
  } catch (err) {
    return { ok: false, status: 0, data: { error: 'Network error.' } };
  }
};

const get = (endpoint, params = {}) => { const qs = new URLSearchParams(params).toString(); return api(`${endpoint}${qs ? '?' + qs : ''}`); };
const post = (endpoint, body, isForm = false) => api(endpoint, { method: 'POST', body: isForm ? body : JSON.stringify(body) });
const patch = (endpoint, body, isForm = false) => api(endpoint, { method: 'PATCH', body: isForm ? body : JSON.stringify(body) });
const del = (endpoint) => api(endpoint, { method: 'DELETE' });

function formatTime(dateStr) {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  const now = new Date();
  const diff = (now - date) / 1000;
  if (diff < 60) return 'Just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function formatTimeShort(dateStr) {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  const now = new Date();
  const diff = (now - date) / 1000;
  if (diff < 60) return 'now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}d`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function formatCount(n) {
  n = parseInt(n) || 0;
  if (n >= 1000000) return (n / 1000000).toFixed(1) + 'M';
  if (n >= 1000) return (n / 1000).toFixed(1) + 'K';
  return n;
}

function getInitials(name) {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return name[0].toUpperCase();
}

function renderAvatar(user, size = 'md') {
  const initials = getInitials(user.full_name || user.username);
  const avatarUrl = fixMediaUrl(user.avatar);
  if (avatarUrl) {
    return `<img src="${avatarUrl}" class="avatar avatar-${size}" alt="${escapeHtml(user.username)}" onerror="this.outerHTML='<div class=\\'avatar avatar-${size}\\'>${initials}</div>'">`;
  }
  return `<div class="avatar avatar-${size}">${initials}</div>`;
}

function debounce(fn, delay) { let timer; return (...args) => { clearTimeout(timer); timer = setTimeout(() => fn(...args), delay); }; }

function escapeHtml(str) {
  if (!str) return '';
  const d = document.createElement('div');
  d.appendChild(document.createTextNode(str));
  return d.innerHTML;
}

const reactions = {
  like:  { icon: 'fa-thumbs-up',        color: '#60A5FA', label: 'Like'  },
  love:  { icon: 'fa-heart',            color: '#F472B6', label: 'Love'  },
  haha:  { icon: 'fa-face-laugh-squint',color: '#FCD34D', label: 'Haha'  },
  wow:   { icon: 'fa-face-surprise',    color: '#FCD34D', label: 'Wow'   },
  sad:   { icon: 'fa-face-sad-tear',    color: '#60A5FA', label: 'Sad'   },
  angry: { icon: 'fa-face-angry',       color: '#F87171', label: 'Angry' },
};

const notifIcons = {
  like:           { icon: 'fa-heart',         color: 'var(--pink)'   },
  comment:        { icon: 'fa-comment',        color: 'var(--cyan)'   },
  reply:          { icon: 'fa-reply',          color: '#FCD34D'       },
  share:          { icon: 'fa-share-nodes',    color: '#4ADE80'       },
  friend_request: { icon: 'fa-user-plus',      color: 'var(--blue)'   },
  friend_accept:  { icon: 'fa-user-check',     color: '#4ADE80'       },
  new_message:    { icon: 'fa-message',        color: 'var(--purple)' },
  mention:        { icon: 'fa-at',             color: 'var(--cyan)'   },
  story_view:     { icon: 'fa-circle-play',    color: 'var(--pink)'   },
  system:         { icon: 'fa-bell',           color: 'var(--muted)'  },
};

let globalNotifWS = null;
let globalUnreadCount = 0;

function initGlobalNotifications() {
  const token = Auth.getToken();
  if (!token) return;

  const updateBadge = (count) => {
    globalUnreadCount = count;
    document.querySelectorAll('.global-notif-badge').forEach(el => {
      el.textContent = count > 99 ? '99+' : count;
      el.style.display = count > 0 ? 'flex' : 'none';
    });
  };

  get('/notifications/unread-count/').then(res => { if (res?.ok) updateBadge(res.data.unread_count || 0); });

  if (globalNotifWS) { try { globalNotifWS.close(); } catch(e) {} }

  globalNotifWS = new WebSocket(`ws://127.0.0.1:8000/ws/notifications/?token=${token}`);
  globalNotifWS.onmessage = (e) => {
    const data = JSON.parse(e.data);
    if (data.type === 'connected') updateBadge(data.unread_count || 0);
    if (data.type === 'notification') { updateBadge(globalUnreadCount + 1); showNotifPopup(data.notification); }
    if (data.type === 'all_marked_read') updateBadge(0);
    if (data.type === 'unread_count') updateBadge(data.count || 0);
  };
  globalNotifWS.onerror = () => {};
  globalNotifWS.onclose = () => { setTimeout(initGlobalNotifications, 8000); };
}

function showNotifPopup(notif) {
  let container = document.getElementById('notif-popup-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'notif-popup-container';
    container.style.cssText = 'position:fixed;top:20px;right:20px;z-index:99990;display:flex;flex-direction:column;gap:10px;max-width:360px;width:calc(100% - 40px);pointer-events:none;';
    document.body.appendChild(container);
  }

  const { icon, color } = notifIcons[notif.notif_type] || notifIcons.system;
  const avatarUrl = notif.sender?.avatar ? fixMediaUrl(notif.sender.avatar) : null;
  const senderName = notif.sender?.full_name || notif.sender?.username || 'Wasla';
  const initials = getInitials(senderName);

  const avatarHtml = avatarUrl
    ? `<img src="${avatarUrl}" style="width:42px;height:42px;border-radius:50%;object-fit:cover;flex-shrink:0;border:2px solid ${color}20;" onerror="this.outerHTML='<div style=\\'width:42px;height:42px;border-radius:50%;background:var(--gradient);display:flex;align-items:center;justify-content:center;color:#fff;font-weight:700;font-size:14px;flex-shrink:0;\\'>${initials}</div>'">`
    : `<div style="width:42px;height:42px;border-radius:50%;background:var(--gradient);display:flex;align-items:center;justify-content:center;color:#fff;font-weight:700;font-size:14px;flex-shrink:0;">${initials}</div>`;

  const popup = document.createElement('div');
  popup.style.cssText = `background:#1E293B;border:1px solid rgba(255,255,255,0.07);border-left:3px solid ${color};border-radius:14px;padding:14px 16px;display:flex;align-items:center;gap:12px;pointer-events:all;cursor:pointer;animation:popupSlideIn 0.4s cubic-bezier(0.34,1.56,0.64,1);box-shadow:0 12px 40px rgba(0,0,0,0.5);position:relative;overflow:hidden;`;

  popup.innerHTML = `
    ${avatarHtml}
    <div style="flex:1;min-width:0;">
      <div style="font-size:13px;font-weight:700;color:#F8FAFC;margin-bottom:3px;display:flex;align-items:center;gap:6px;">
        <i class="fa-solid ${icon}" style="color:${color};font-size:11px;"></i>
        ${escapeHtml(senderName)}
      </div>
      <div style="font-size:12px;color:#94A3B8;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(notif.message)}</div>
      <div style="font-size:11px;color:#475569;margin-top:3px;">${formatTimeShort(notif.created_at)}</div>
    </div>
    <button onclick="event.stopPropagation();this.parentElement.style.animation='popupSlideOut 0.3s ease forwards';setTimeout(()=>this.parentElement.remove(),300)" style="background:none;border:none;color:#475569;cursor:pointer;font-size:18px;line-height:1;flex-shrink:0;padding:2px 4px;">&times;</button>
    <div style="position:absolute;bottom:0;left:0;height:2px;background:${color};width:100%;transform-origin:left;animation:popupProgress 5s linear forwards;border-radius:0 0 14px 14px;"></div>`;

  popup.onclick = (e) => {
    if (e.target.tagName === 'BUTTON') return;
    if (notif.notif_type === 'new_message' && notif.extra_data?.conversation_id) window.location.href = `chat.html?conv=${notif.extra_data.conversation_id}`;
    else if (notif.post_id) window.location.href = `feed.html#post-${notif.post_id}`;
    else if (notif.sender?.username) window.location.href = `profile.html?u=${notif.sender.username}`;
    popup.remove();
  };

  container.appendChild(popup);
  setTimeout(() => { if (popup.parentElement) { popup.style.animation = 'popupSlideOut 0.3s ease forwards'; setTimeout(() => popup.remove(), 300); } }, 5000);
}

const _popupStyles = document.createElement('style');
_popupStyles.textContent = `
  @keyframes popupSlideIn { from { opacity:0; transform:translateX(110%) scale(0.9); } to { opacity:1; transform:translateX(0) scale(1); } }
  @keyframes popupSlideOut { from { opacity:1; transform:translateX(0); } to { opacity:0; transform:translateX(110%); } }
  @keyframes popupProgress { from { transform:scaleX(1); } to { transform:scaleX(0); } }
`;
document.head.appendChild(_popupStyles);