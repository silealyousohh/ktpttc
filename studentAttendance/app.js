/**
 * Student Attendance Management System (KTPTTC)
 * ប្រព័ន្ធគ្រប់គ្រងវត្តមានគរុនិស្សិត — សាលាគរុកោសល្យ និងវិក្រឹតការខេត្តក្រចេះ
 */

(function () {
  'use strict';

  const STORAGE_KEY = 'ktpttc_attendance_system_v1';
  const STMS_FALLBACK_KEY = 'ktpttc_stms_data_v2';
  const AUTH_STORAGE_KEY = 'ktpttc_attendance_staff_v1';

  const DEFAULT_CLASSES = [
    'ជាប់ស្ថាពរ ក្រុមទី១ (ថ្នាក់ ក)',
    'ជាប់ស្ថាពរ ក្រុមទី១ (ថ្នាក់ ខ)',
    'ជាប់ស្ថាពរ ក្រុមទី២ (ថ្នាក់ ក)',
    'ជាប់ស្ថាពរ ក្រុមទី២ (ថ្នាក់ ខ)',
    'ជាប់បម្រុង ក្រុមទី១',
    'ជាប់បម្រុង ក្រុមទី២'
  ];

  const DEFAULT_SUBJECTS = [
    { code: 'GENERAL', nameKh: 'វត្តមានប្រចាំថ្ងៃទូទៅ (General Daily Roll)' },
    { code: 'PED-101', nameKh: 'គរុកោសល្យ' },
    { code: 'PSY-102', nameKh: 'ចិត្តវិទ្យាអប់រំ' },
    { code: 'KHM-103', nameKh: 'ភាសាខ្មែរ' },
    { code: 'MTH-104', nameKh: 'គណិតវិទ្យា' },
    { code: 'SCI-105', nameKh: 'វិទ្យាសាស្ត្រ' },
    { code: 'SOC-106', nameKh: 'សិក្សាសង្គម' },
    { code: 'RES-107', nameKh: 'ការស្រាវជ្រាវអប់រំ' },
    { code: 'ASM-108', nameKh: 'ការវាយតម្លៃការសិក្សា' },
    { code: 'ICT-105', nameKh: 'បច្ចេកវិទ្យាព័ត៌មាន (ICT)' },
    { code: 'TMK-110', nameKh: 'វិធីសាស្រ្តបង្រៀនភាសាខ្មែរ១' },
    { code: 'TMM-111', nameKh: 'វិធីសាស្រ្តបង្រៀនគណិត១' },
    { code: 'PRAC-112', nameKh: 'កម្មសិក្សាគរុកោសល្យ១' }
  ];

  const PERIOD_SLOTS = [
    { value: '', label: 'ទាំងអស់ក្នុងវេន (Full Shift)' },
    { value: '07:00 - 08:00', label: '07:00 - 08:00 (ម៉ោងទី ១ ព្រឹក)' },
    { value: '08:00 - 09:00', label: '08:00 - 09:00 (ម៉ោងទី ២ ព្រឹក)' },
    { value: '09:00 - 10:00', label: '09:00 - 10:00 (ម៉ោងទី ៣ ព្រឹក)' },
    { value: '10:00 - 11:00', label: '10:00 - 11:00 (ម៉ោងទី ៤ ព្រឹក)' },
    { value: '13:00 - 14:00', label: '13:00 - 14:00 (ម៉ោងទី ១ រសៀល)' },
    { value: '14:00 - 15:00', label: '14:00 - 15:00 (ម៉ោងទី ២ រសៀល)' },
    { value: '15:00 - 16:00', label: '15:00 - 16:00 (ម៉ោងទី ៣ រសៀល)' },
    { value: '16:00 - 17:00', label: '16:00 - 17:00 (ម៉ោងទី ៤ រសៀល)' }
  ];

  const STATUS_META = {
    present: { label: 'វត្តមាន', short: '✓', badgeClass: 'present', cellCode: 'P' },
    permission: { label: 'ច្បាប់', short: 'ច', badgeClass: 'permission', cellCode: 'L' },
    late: { label: 'យឺត', short: 'យ', badgeClass: 'late', cellCode: 'Late' },
    absent: { label: 'ឥតច្បាប់', short: '×', badgeClass: 'absent', cellCode: 'A' }
  };

  const DEFAULT_CONFIG = {
    lateCutoffMorning: '07:15',
    lateCutoffAfternoon: '13:15',
    maxUnexcusedAbsences: 3,
    minAttendanceRate: 80,
    lateWeight: 0.5,
    permissionCountsAsPresent: true,
    autoApplyApprovedLeave: true
  };

  const state = {
    activeTab: 'dashboard',
    cloudConnected: false,
    staffUser: { nameKh: 'គណៈគ្រប់គ្រង', roleLabel: 'អ្នកស្រង់វត្តមាន', avatar: '👨‍🏫' },
    data: {
      institution: {},
      defaultClasses: [...DEFAULT_CLASSES],
      classes: [],
      customClasses: [],
      subjects: [...DEFAULT_SUBJECTS],
      users: [],
      trainees: [],
      attendanceSessions: [],
      leaveRequests: [],
      holidays: [],
      attendanceConfig: { ...DEFAULT_CONFIG }
    },
    roll: {
      date: todayIso(),
      session: 'ព្រឹក',
      periodSlot: '',
      className: 'all',
      subjectCode: 'GENERAL',
      trainerName: '',
      search: '',
      draftRecords: {},
      draftNotes: {},
      loadedSessionId: null
    },
    kiosk: {
      date: todayIso(),
      session: 'ព្រឹក',
      periodSlot: '07:00 - 08:00',
      className: 'all',
      subjectCode: 'GENERAL',
      lastResult: null,
      recentScans: [],
      cameraActive: false,
      mediaStream: null,
      scanTimer: null
    },
    leave: {
      filterStatus: 'all',
      search: ''
    },
    monthly: {
      month: todayIso().slice(0, 7),
      className: '',
      subjectCode: 'all',
      search: ''
    },
    students: {
      className: 'all',
      search: ''
    }
  };

  // ==========================================================================
  // CORE UTILITIES
  // ==========================================================================
  function todayIso() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function escapeHtml(val) {
    return String(val === null || val === undefined ? '' : val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getApiBase() {
    if (window.location.protocol === 'file:') return '';
    const host = (window.location.hostname || '').toLowerCase();
    if (host.includes('ktpttc.net') || host.includes('ktpttc.com')) {
      return 'https://ktpttc.net/api';
    }
    return '/api';
  }

  function showToast(message, type = 'info') {
    const container = document.getElementById('attToastContainer');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = `att-toast ${type}`;
    const icon = type === 'success' ? 'fa-check-circle' : type === 'warning' ? 'fa-exclamation-triangle' : type === 'error' ? 'fa-times-circle' : 'fa-info-circle';
    toast.innerHTML = `<i class="fas ${icon}"></i><span>${escapeHtml(message)}</span>`;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transition = 'opacity 0.25s ease';
      setTimeout(() => toast.remove(), 260);
    }, 3400);
  }

  function playBeep(ok = true) {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = ok ? 'sine' : 'triangle';
      osc.frequency.value = ok ? 880 : 320;
      gain.gain.value = 0.08;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      setTimeout(() => {
        osc.stop();
        ctx.close().catch(() => {});
      }, ok ? 120 : 220);
    } catch (_) {}
  }

  function updateCloudPill(connected, label) {
    state.cloudConnected = connected;
    const pill = document.getElementById('cloudSyncPill');
    const text = document.getElementById('cloudSyncText');
    if (pill) {
      pill.classList.remove('online', 'offline');
      pill.classList.add(connected ? 'online' : 'offline');
    }
    if (text) text.textContent = label || (connected ? 'ភ្ជាប់ Cloud (STMS Sync)' : 'របៀប Offline (Local)');
  }

  function configureStmsPortalLink() {
    const link = document.getElementById('stmsLinkBtn');
    if (!link) return;
    if (window.location.hostname.endsWith('ktpttc.net')) {
      link.href = 'https://stms.ktpttc.net/';
    } else {
      link.href = '/stms';
    }
  }

  function getAllClasses() {
    const set = new Set();
    (state.data.defaultClasses || DEFAULT_CLASSES).forEach(c => c && set.add(String(c).trim()));
    (state.data.classes || []).forEach(c => {
      const name = typeof c === 'string' ? c : (c && c.name);
      if (name) set.add(String(name).trim());
    });
    (state.data.customClasses || []).forEach(c => {
      const name = typeof c === 'string' ? c : (c && c.name);
      if (name) set.add(String(name).trim());
    });
    (state.data.trainees || []).forEach(t => {
      if (t && t.className) set.add(String(t.className).trim());
    });
    return Array.from(set);
  }

  function getAllSubjects() {
    const map = new Map();
    DEFAULT_SUBJECTS.forEach(s => map.set(s.code, s));
    (state.data.subjects || []).forEach(s => {
      if (s && s.code) map.set(s.code, s);
    });
    return Array.from(map.values());
  }

  function getConfig() {
    return { ...DEFAULT_CONFIG, ...(state.data.attendanceConfig || {}) };
  }

  function recomputeAllTraineeSummaries() {
    const cfg = getConfig();
    const sessions = state.data.attendanceSessions || [];
    state.data.trainees = (state.data.trainees || []).map(t => {
      let present = 0;
      let permission = 0;
      let late = 0;
      let absent = 0;
      sessions.forEach(sess => {
        const status = sess && sess.records && sess.records[t.id];
        if (status === 'present') present++;
        else if (status === 'permission') permission++;
        else if (status === 'late') late++;
        else if (status === 'absent') absent++;
      });
      const total = present + permission + late + absent;
      let rate = 100;
      if (total > 0) {
        const credit = present + (cfg.permissionCountsAsPresent ? permission : 0) + (late * (Number(cfg.lateWeight) || 0.5));
        rate = Math.max(0, Math.min(100, Math.round((credit / total) * 100)));
      }
      return { ...t, attendanceSummary: { present, permission, late, absent, rate } };
    });
  }

  function saveLocalSnapshot() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.data));
    } catch (_) {}
  }

  function loadLocalFallback() {
    try {
      const localAtt = localStorage.getItem(STORAGE_KEY);
      if (localAtt) {
        const parsed = JSON.parse(localAtt);
        if (parsed && typeof parsed === 'object') {
          mergeDataIntoState(parsed);
          return true;
        }
      }
      const stmsRaw = localStorage.getItem(STMS_FALLBACK_KEY);
      if (stmsRaw) {
        const parsedStms = JSON.parse(stmsRaw);
        if (parsedStms && typeof parsedStms === 'object') {
          mergeDataIntoState(parsedStms);
          return true;
        }
      }
    } catch (_) {}
    return false;
  }

  function mergeDataIntoState(payload) {
    if (!payload || typeof payload !== 'object') return;
    state.data = {
      ...state.data,
      ...payload,
      defaultClasses: Array.isArray(payload.defaultClasses) && payload.defaultClasses.length > 0 ? payload.defaultClasses : DEFAULT_CLASSES,
      subjects: Array.isArray(payload.subjects) && payload.subjects.length > 0 ? payload.subjects : [...DEFAULT_SUBJECTS],
      trainees: Array.isArray(payload.trainees) ? payload.trainees : (state.data.trainees || []),
      attendanceSessions: Array.isArray(payload.attendanceSessions) ? payload.attendanceSessions : (state.data.attendanceSessions || []),
      leaveRequests: Array.isArray(payload.leaveRequests) ? payload.leaveRequests : (state.data.leaveRequests || []),
      holidays: Array.isArray(payload.holidays) ? payload.holidays : (state.data.holidays || []),
      customClasses: Array.isArray(payload.customClasses) ? payload.customClasses : (state.data.customClasses || []),
      attendanceConfig: { ...DEFAULT_CONFIG, ...(payload.attendanceConfig || {}) }
    };
    recomputeAllTraineeSummaries();
    if (!state.monthly.className) {
      const classes = getAllClasses();
      const firstPopulated = classes.find(c => state.data.trainees.some(t => t.className === c));
      state.monthly.className = firstPopulated || classes[0] || '';
    }
    if (!state.roll.trainerName && state.staffUser && state.staffUser.nameKh) {
      state.roll.trainerName = state.staffUser.nameKh;
    }
    updatePendingLeaveBadge();
    saveLocalSnapshot();
  }

  async function apiRequest(path, options = {}) {
    const apiBase = getApiBase();
    if (!apiBase) throw new Error('Offline mode');
    const resp = await fetch(`${apiBase}${path}`, {
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      ...options
    });
    const json = await resp.json().catch(() => ({}));
    if (!resp.ok || json.success === false) {
      throw new Error(json.message || `HTTP ${resp.status}`);
    }
    return json;
  }

  async function refreshFromServer(manual = false) {
    const spin = document.getElementById('syncSpinIcon');
    if (spin) spin.classList.add('fa-spin');
    try {
      const json = await apiRequest('/attendance/bootstrap', { method: 'GET' });
      if (json && json.data) {
        mergeDataIntoState(json.data);
        updateCloudPill(true, 'ភ្ជាប់ Cloud (STMS Sync)');
        if (manual) showToast('បានទាញទិន្នន័យចុងក្រោយពី Server ជោគជ័យ!', 'success');
      }
    } catch (err) {
      const loadedLocal = loadLocalFallback();
      updateCloudPill(false, loadedLocal ? 'ទិន្នន័យក្នុងម៉ាស៊ីន (Local)' : 'Offline Mode');
      if (manual) showToast('មិនអាចភ្ជាប់ Server បានទេ — កំពុងប្រើទិន្នន័យ Local។', 'warning');
    } finally {
      if (spin) spin.classList.remove('fa-spin');
      initRollDraftFromContext();
      renderCurrentTab();
    }
  }

  function updatePendingLeaveBadge() {
    const badge = document.getElementById('pendingLeaveBadge');
    if (!badge) return;
    const count = (state.data.leaveRequests || []).filter(r => r && r.status === 'pending').length;
    badge.textContent = count;
    badge.style.display = count > 0 ? 'inline-block' : 'none';
  }

  function loadSavedStaffAuth() {
    try {
      const raw = localStorage.getItem(AUTH_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.nameKh) state.staffUser = parsed;
      }
    } catch (_) {}
    renderStaffPill();
  }

  function renderStaffPill() {
    const av = document.getElementById('staffAvatar');
    const name = document.getElementById('staffDisplayName');
    const role = document.getElementById('staffDisplayRole');
    if (av) av.textContent = state.staffUser.avatar || '👨‍🏫';
    if (name) name.textContent = state.staffUser.nameKh || 'គណៈគ្រប់គ្រង';
    if (role) role.textContent = state.staffUser.roleLabel || 'អ្នកស្រង់វត្តមាន';
  }

  // ==========================================================================
  // TAB NAVIGATION & MODALS
  // ==========================================================================
  function switchTab(tabName) {
    if (state.activeTab === 'kiosk' && tabName !== 'kiosk') {
      stopKioskCamera();
    }
    state.activeTab = tabName;
    document.querySelectorAll('#mainTabBar .att-tab-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === tabName);
    });
    if (tabName === 'rollcall') {
      initRollDraftFromContext();
    }
    renderCurrentTab();
  }

  function renderCurrentTab() {
    const viewport = document.getElementById('attMainViewport');
    if (!viewport) return;
    switch (state.activeTab) {
      case 'dashboard': renderDashboard(viewport); break;
      case 'rollcall': renderRollCall(viewport); break;
      case 'kiosk': renderKiosk(viewport); break;
      case 'leave': renderLeaveRequests(viewport); break;
      case 'monthly': renderMonthlyRegister(viewport); break;
      case 'students': renderStudentsAndSettings(viewport); break;
      default: renderDashboard(viewport);
    }
  }

  function openModal(titleHtml, bodyHtml, footerHtml = '') {
    const backdrop = document.getElementById('attModalBackdrop');
    if (!backdrop) return;
    backdrop.innerHTML = `
      <div class="att-modal-dialog">
        <div class="att-modal-header">
          <h3>${titleHtml}</h3>
          <button type="button" class="att-modal-close" onclick="closeModal()">&times;</button>
        </div>
        <div class="att-modal-body">${bodyHtml}</div>
        ${footerHtml ? `<div class="att-modal-footer">${footerHtml}</div>` : ''}
      </div>
    `;
    backdrop.style.display = 'flex';
  }

  function closeModal() {
    const backdrop = document.getElementById('attModalBackdrop');
    if (backdrop) {
      backdrop.style.display = 'none';
      backdrop.innerHTML = '';
    }
  }

  // ==========================================================================
  // TAB 1: DASHBOARD & ANALYTICS
  // ==========================================================================
  function computeDayStats(dateStr) {
    const sessions = (state.data.attendanceSessions || []).filter(s => s && s.date === dateStr);
    const counts = { present: 0, permission: 0, late: 0, absent: 0, sessions: sessions.length };
    sessions.forEach(s => {
      Object.values(s.records || {}).forEach(st => {
        if (st === 'present') counts.present++;
        else if (st === 'permission') counts.permission++;
        else if (st === 'late') counts.late++;
        else if (st === 'absent') counts.absent++;
      });
    });
    const total = counts.present + counts.permission + counts.late + counts.absent;
    counts.rate = total > 0 ? Math.round(((counts.present + counts.permission + counts.late * 0.5) / total) * 100) : null;
    return counts;
  }

  function renderDashboard(container) {
    const trainees = state.data.trainees || [];
    const sessions = state.data.attendanceSessions || [];
    const cfg = getConfig();
    const today = todayIso();
    const todayStats = computeDayStats(today);
    const pendingLeaves = (state.data.leaveRequests || []).filter(r => r && r.status === 'pending').length;

    const atRisk = trainees.filter(t => {
      const s = t.attendanceSummary || { absent: 0, rate: 100 };
      return s.absent >= cfg.maxUnexcusedAbsences || s.rate < cfg.minAttendanceRate;
    });

    const classes = getAllClasses();
    const lastDates = [];
    for (let i = 6; i >= 0; i--) {
      const dt = new Date();
      dt.setDate(dt.getDate() - i);
      const iso = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
      lastDates.push({ iso, label: `${String(dt.getDate()).padStart(2, '0')}/${String(dt.getMonth() + 1).padStart(2, '0')}`, stats: computeDayStats(iso) });
    }

    container.innerHTML = `
      <section class="att-hero-banner">
        <div class="att-hero-left">
          <h1>ប្រព័ន្ធគ្រប់គ្រងវត្តមានគរុនិស្សិត • KTPTTC</h1>
          <p>តាមដានវត្តមានប្រចាំថ្ងៃ ស្កេន Check-In គ្រប់គ្រងច្បាប់ឈប់ និងបោះពុម្ពបញ្ជីផ្លូវការក្រសួងអប់រំ យុវជន និងកីឡា • ថ្ងៃទី ${escapeHtml(today)}</p>
        </div>
        <div class="att-hero-actions">
          <button type="button" class="att-btn att-btn-success" onclick="switchTab('rollcall')">
            <i class="fas fa-clipboard-check"></i> ស្រង់វត្តមានឥឡូវនេះ
          </button>
          <button type="button" class="att-btn att-btn-glass" onclick="switchTab('kiosk')">
            <i class="fas fa-qrcode"></i> ស្កេន Check-In
          </button>
          <button type="button" class="att-btn att-btn-glass" onclick="switchTab('monthly')">
            <i class="fas fa-print"></i> បញ្ជីខែ &amp; បោះពុម្ព
          </button>
        </div>
      </section>

      <section class="att-kpi-grid">
        <div class="att-kpi-card">
          <div class="att-kpi-icon blue"><i class="fas fa-users"></i></div>
          <div class="att-kpi-meta">
            <strong>${trainees.length}</strong>
            <span>គរុនិស្សិតសរុប (${classes.length} ថ្នាក់)</span>
          </div>
        </div>
        <div class="att-kpi-card">
          <div class="att-kpi-icon green"><i class="fas fa-check-circle"></i></div>
          <div class="att-kpi-meta">
            <strong>${todayStats.rate !== null ? todayStats.rate + '%' : '—'}</strong>
            <span>អត្រាវត្តមានថ្ងៃនេះ (${todayStats.present} វត្តមាន • ${todayStats.late} យឺត)</span>
          </div>
        </div>
        <div class="att-kpi-card">
          <div class="att-kpi-icon amber"><i class="fas fa-envelope-open-text"></i></div>
          <div class="att-kpi-meta">
            <strong>${todayStats.permission} / ${pendingLeaves}</strong>
            <span>ច្បាប់ថ្ងៃនេះ / រង់ចាំអនុម័ត</span>
          </div>
        </div>
        <div class="att-kpi-card">
          <div class="att-kpi-icon red"><i class="fas fa-user-times"></i></div>
          <div class="att-kpi-meta">
            <strong>${todayStats.absent}</strong>
            <span>អវត្តមានឥតច្បាប់ថ្ងៃនេះ (${todayStats.sessions} វគ្គ)</span>
          </div>
        </div>
        <div class="att-kpi-card">
          <div class="att-kpi-icon orange"><i class="fas fa-exclamation-triangle"></i></div>
          <div class="att-kpi-meta">
            <strong>${atRisk.length}</strong>
            <span>ត្រូវព្រមានវិន័យ (≥${cfg.maxUnexcusedAbsences} ដង ឬ &lt;${cfg.minAttendanceRate}%)</span>
          </div>
        </div>
      </section>

      ${trainees.length === 0 ? `
        <div class="att-alert-banner info">
          <div>
            <strong><i class="fas fa-info-circle"></i> មិនទាន់មានបញ្ជីឈ្មោះគរុនិស្សិតនៅឡើយទេ៖</strong>
            សូមចុច «បញ្ជីសិស្ស &amp; កំណត់ប្រព័ន្ធ» ដើម្បីបន្ថែមគរុនិស្សិត ឬនាំចូលពីឯកសារ Excel/CSV ឬចុច «ធ្វើបច្ចុប្បន្នភាព» ដើម្បីទាញទិន្នន័យពី STMS Server។
          </div>
          <button type="button" class="att-btn att-btn-primary att-btn-sm" onclick="switchTab('students')">
            <i class="fas fa-user-plus"></i> បន្ថែម / Import សិស្ស
          </button>
        </div>
      ` : ''}

      <section class="att-grid-2">
        <div class="att-card">
          <div class="att-card-header">
            <div class="att-card-title"><i class="fas fa-chart-bar"></i> និន្នាការវត្តមាន ៧ ថ្ងៃចុងក្រោយ</div>
            <span class="att-badge neutral">${sessions.length} វគ្គសរុប</span>
          </div>
          <div class="att-chart-bars">
            ${lastDates.map(item => {
              const pct = item.stats.rate !== null ? item.stats.rate : 0;
              return `
                <div class="att-chart-col" title="${item.iso}: ${item.stats.rate !== null ? pct + '% (' + item.stats.sessions + ' វគ្គ)' : 'មិនមានទិន្នន័យ'}">
                  <small style="font-size:0.7rem; font-weight:700; color:${item.stats.rate !== null ? '#059669' : '#94a3b8'};">${item.stats.rate !== null ? pct + '%' : '—'}</small>
                  <div class="att-chart-bar-wrap">
                    <div class="att-chart-bar-fill" style="height:${pct}%; background:${pct < 80 && item.stats.rate !== null ? 'linear-gradient(180deg,#f59e0b,#dc2626)' : 'linear-gradient(180deg,#10b981,#059669)'};"></div>
                  </div>
                  <small style="font-size:0.72rem; color:#475569; font-weight:600;">${item.label}</small>
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <div class="att-card">
          <div class="att-card-header">
            <div class="att-card-title"><i class="fas fa-exclamation-circle" style="color:#dc2626;"></i> គរុនិស្សិតត្រូវតាមដានវិន័យ (${atRisk.length} នាក់)</div>
            <button type="button" class="att-btn att-btn-outline att-btn-sm" onclick="openTelegramReportModal()">
              <i class="fab fa-telegram" style="color:#0284c7;"></i> ផ្ញើ Telegram
            </button>
          </div>
          ${atRisk.length === 0 ? `
            <div style="text-align:center; padding:34px 12px; color:#166534; background:#f0fdf4; border-radius:10px;">
              <i class="fas fa-shield-alt fa-2x" style="margin-bottom:8px;"></i>
              <div style="font-weight:700;">ល្អប្រសើរ! មិនមានគរុនិស្សិតឈានដល់កម្រិតព្រមានវិន័យឡើយ។</div>
            </div>
          ` : `
            <div class="att-table-wrap" style="max-height:220px; overflow-y:auto;">
              <table class="att-table">
                <thead>
                  <tr>
                    <th>ឈ្មោះគរុនិស្សិត</th>
                    <th>ថ្នាក់</th>
                    <th style="text-align:center;">ឥតច្បាប់</th>
                    <th style="text-align:center;">អត្រា</th>
                    <th style="text-align:center;">ព័ត៌មាន</th>
                  </tr>
                </thead>
                <tbody>
                  ${atRisk.slice(0, 12).map(t => {
                    const s = t.attendanceSummary || { absent: 0, rate: 100 };
                    return `
                      <tr>
                        <td><strong>${escapeHtml(t.nameKh)}</strong><br><small style="color:#64748b;">${escapeHtml(t.id)}</small></td>
                        <td><small>${escapeHtml(t.className || '-')}</small></td>
                        <td style="text-align:center;"><span class="att-badge absent">${s.absent} ដង</span></td>
                        <td style="text-align:center;"><strong>${s.rate}%</strong></td>
                        <td style="text-align:center;">
                          <button type="button" class="att-btn att-btn-outline att-btn-sm" data-student-id="${escapeHtml(t.id)}" onclick="openStudentHistoryModal(this.dataset.studentId)">ប្រវត្តិ</button>
                        </td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            </div>
          `}
        </div>
      </section>

      <section class="att-card">
        <div class="att-card-header">
          <div class="att-card-title"><i class="fas fa-school"></i> សង្ខេបវត្តមានតាមថ្នាក់រៀនទាំងអស់</div>
          <span class="att-badge neutral">${classes.length} ថ្នាក់</span>
        </div>
        <div class="att-class-cards">
          ${classes.map(cls => {
            const members = trainees.filter(t => t.className === cls);
            const avgRate = members.length > 0
              ? Math.round(members.reduce((sum, m) => sum + ((m.attendanceSummary && m.attendanceSummary.rate) || 100), 0) / members.length)
              : 100;
            const riskCount = members.filter(m => {
              const s = m.attendanceSummary || { absent: 0, rate: 100 };
              return s.absent >= cfg.maxUnexcusedAbsences || s.rate < cfg.minAttendanceRate;
            }).length;
            return `
              <div class="att-class-card">
                <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px;">
                  <strong style="color:#1e3a8a; font-size:0.9rem;">${escapeHtml(cls)}</strong>
                  <span class="att-badge ${avgRate >= 90 ? 'present' : avgRate >= 80 ? 'permission' : 'absent'}">${avgRate}%</span>
                </div>
                <div style="font-size:0.78rem; color:#475569; display:flex; justify-content:space-between;">
                  <span>សិស្ស៖ <strong>${members.length} នាក់</strong></span>
                  <span style="color:${riskCount > 0 ? '#dc2626' : '#059669'};">ព្រមាន៖ <strong>${riskCount}</strong></span>
                </div>
                <div class="att-progress-track">
                  <div class="att-progress-fill" style="width:${avgRate}%; background:${avgRate >= 80 ? '#10b981' : '#ef4444'};"></div>
                </div>
                <div style="display:flex; gap:8px; margin-top:4px;">
                  <button type="button" class="att-btn att-btn-primary att-btn-sm" style="flex:1;" data-class-name="${escapeHtml(cls)}" onclick="openClassRollCall(this.dataset.className)">
                    <i class="fas fa-edit"></i> ស្រង់វត្តមាន
                  </button>
                  <button type="button" class="att-btn att-btn-outline att-btn-sm" data-class-name="${escapeHtml(cls)}" onclick="openClassMonthlyRegister(this.dataset.className)">
                    <i class="fas fa-table"></i> តារាងខែ
                  </button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </section>

      <section class="att-card">
        <div class="att-card-header">
          <div class="att-card-title"><i class="fas fa-history"></i> ប្រវត្តិកំណត់ត្រាស្រង់វត្តមានថ្មីៗ</div>
        </div>
        ${sessions.length === 0 ? `
          <div style="text-align:center; padding:26px; color:#64748b;">មិនទាន់មានកំណត់ត្រាស្រង់វត្តមាននៅឡើយទេ។</div>
        ` : `
          <div class="att-table-wrap">
            <table class="att-table">
              <thead>
                <tr>
                  <th>កាលបរិច្ឆេទ</th>
                  <th>វេន / ម៉ោង</th>
                  <th>ថ្នាក់រៀន</th>
                  <th>មុខវិជ្ជា</th>
                  <th style="text-align:center;">លទ្ធផល (P / ច / យ / អ)</th>
                  <th style="text-align:right;">សកម្មភាព</th>
                </tr>
              </thead>
              <tbody>
                ${sessions.slice(0, 15).map(sess => {
                  const vals = Object.values(sess.records || {});
                  const p = vals.filter(v => v === 'present').length;
                  const pm = vals.filter(v => v === 'permission').length;
                  const lt = vals.filter(v => v === 'late').length;
                  const ab = vals.filter(v => v === 'absent').length;
                  return `
                    <tr>
                      <td><strong>${escapeHtml(sess.date)}</strong></td>
                      <td>${escapeHtml(sess.session || 'ព្រឹក')}${sess.periodSlot ? ` • <small>${escapeHtml(sess.periodSlot)}</small>` : ''}</td>
                      <td>${escapeHtml(sess.targetClass || sess.className || sess.cohort || 'គ្រប់ថ្នាក់')}</td>
                      <td><code>${escapeHtml(sess.subjectCode || 'GENERAL')}</code> ${escapeHtml(sess.subjectName || '')}</td>
                      <td style="text-align:center;">
                        <span class="att-badge present">${p}</span>
                        <span class="att-badge permission">${pm}</span>
                        <span class="att-badge late">${lt}</span>
                        <span class="att-badge absent">${ab}</span>
                      </td>
                      <td style="text-align:right; white-space:nowrap;">
                        <button type="button" class="att-btn att-btn-outline att-btn-sm" data-session-id="${escapeHtml(sess.id)}" onclick="reopenSessionIntoRollCall(this.dataset.sessionId)">
                          <i class="fas fa-pen"></i> កែសម្រួល
                        </button>
                        <button type="button" class="att-btn att-btn-danger att-btn-sm" data-session-id="${escapeHtml(sess.id)}" onclick="deleteAttendanceSession(this.dataset.sessionId)">
                          <i class="fas fa-trash"></i>
                        </button>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        `}
      </section>
    `;
  }

  function openClassRollCall(clsName) {
    state.roll.className = clsName || 'all';
    switchTab('rollcall');
  }

  function openClassMonthlyRegister(clsName) {
    state.monthly.className = clsName || '';
    switchTab('monthly');
  }

  function reopenSessionIntoRollCall(sessionId) {
    const sess = (state.data.attendanceSessions || []).find(s => s && s.id === sessionId);
    if (!sess) return;
    const rawClass = sess.targetClass || sess.className || sess.cohort || 'all';
    state.roll.date = sess.date || todayIso();
    state.roll.session = sess.session || 'ព្រឹក';
    state.roll.periodSlot = sess.periodSlot || '';
    state.roll.className = rawClass.startsWith('គ្រប់ថ្នាក់') ? 'all' : rawClass;
    state.roll.subjectCode = sess.subjectCode || 'GENERAL';
    state.roll.trainerName = sess.trainerName || '';
    switchTab('rollcall');
  }

  // ==========================================================================
  // TAB 2: DAILY / HOURLY ROLL CALL
  // ==========================================================================
  function getApprovedLeaveForStudentOnDate(studentId, dateStr, shiftName) {
    return (state.data.leaveRequests || []).find(r => {
      if (!r || r.status !== 'approved' || r.studentId !== studentId) return false;
      const start = r.startDate;
      const end = r.endDate || r.startDate;
      if (dateStr < start || dateStr > end) return false;
      if (!r.sessionScope || r.sessionScope === 'ពេញមួយថ្ងៃ') return true;
      if (!shiftName || shiftName === 'ពេញមួយថ្ងៃ') return true;
      return r.sessionScope.includes(shiftName);
    });
  }

  function getFilteredRollStudents() {
    const cls = state.roll.className;
    const q = (state.roll.search || '').trim().toLowerCase();
    return (state.data.trainees || []).filter(t => {
      if (!t) return false;
      if (cls !== 'all' && t.className !== cls) return false;
      if (q) {
        const hay = `${t.id} ${t.nameKh || ''} ${t.nameEn || ''} ${t.className || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function findExistingRollSession() {
    return (state.data.attendanceSessions || []).find(s => {
      if (!s) return false;
      const sClass = s.targetClass || s.className || s.cohort || 'all';
      return (
        s.date === state.roll.date &&
        (s.session || 'ព្រឹក') === state.roll.session &&
        (s.periodSlot || '') === (state.roll.periodSlot || '') &&
        (s.subjectCode || 'GENERAL') === (state.roll.subjectCode || 'GENERAL') &&
        sClass === (state.roll.className || 'all')
      );
    });
  }

  function initRollDraftFromContext() {
    const existing = findExistingRollSession();
    const cfg = getConfig();
    state.roll.draftRecords = {};
    state.roll.draftNotes = {};
    state.roll.draftCheckInTimes = {};
    state.roll.loadedSessionId = existing ? existing.id : null;

    if (existing) {
      state.roll.draftRecords = { ...(existing.records || {}) };
      state.roll.draftNotes = { ...(existing.notes || {}) };
      state.roll.draftCheckInTimes = { ...(existing.checkInTimes || {}) };
      if (existing.trainerName) state.roll.trainerName = existing.trainerName;
    }

    (state.data.trainees || []).forEach(t => {
      if (!t || !t.id) return;
      if (!state.roll.draftRecords[t.id]) {
        const leave = cfg.autoApplyApprovedLeave ? getApprovedLeaveForStudentOnDate(t.id, state.roll.date, state.roll.session) : null;
        if (leave) {
          state.roll.draftRecords[t.id] = 'permission';
          state.roll.draftNotes[t.id] = `${leave.leaveType}${leave.reason ? ': ' + leave.reason : ''}`;
        } else {
          state.roll.draftRecords[t.id] = 'present';
        }
      }
    });
  }

  function renderRollCall(container) {
    const classes = getAllClasses();
    const subjects = getAllSubjects();
    const students = getFilteredRollStudents();
    const holiday = (state.data.holidays || []).find(h => h && h.date === state.roll.date);
    const existing = state.roll.loadedSessionId;

    let pres = 0, perm = 0, late = 0, abs = 0;
    students.forEach(s => {
      const st = state.roll.draftRecords[s.id] || 'present';
      if (st === 'present') pres++;
      else if (st === 'permission') perm++;
      else if (st === 'late') late++;
      else if (st === 'absent') abs++;
    });

    container.innerHTML = `
      <div class="att-card">
        <div class="att-card-header">
          <div class="att-card-title">
            <i class="fas fa-clipboard-check" style="color:#059669;"></i>
            ស្រង់វត្តមានគរុនិស្សិតប្រចាំថ្ងៃ / តាមម៉ោងសិក្សា
            ${existing ? '<span class="att-badge present">មានកំណត់ត្រារួចហើយ (កែសម្រួល)</span>' : '<span class="att-badge neutral">វគ្គថ្មី</span>'}
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button type="button" class="att-btn att-btn-outline att-btn-sm" onclick="markAllRollStatus('present')">
              <i class="fas fa-check-double" style="color:#059669;"></i> វត្តមានទាំងអស់
            </button>
            <button type="button" class="att-btn att-btn-outline att-btn-sm" onclick="markAllRollStatus('absent')">
              <i class="fas fa-times" style="color:#dc2626;"></i> អវត្តមានទាំងអស់
            </button>
            <button type="button" class="att-btn att-btn-outline att-btn-sm" onclick="applyApprovedLeavesToDraft()">
              <i class="fas fa-envelope-open-text" style="color:#d97706;"></i> អនុវត្តច្បាប់ឈប់
            </button>
          </div>
        </div>

        <div class="att-filter-bar">
          <div class="att-filter-fields">
            <div class="att-field">
              <label for="rollDateInput">កាលបរិច្ឆេទ</label>
              <input id="rollDateInput" type="date" class="att-input" value="${escapeHtml(state.roll.date)}" onchange="updateRollFilter('date', this.value)">
            </div>
            <div class="att-field">
              <label for="rollShiftInput">វេនសិក្សា</label>
              <select id="rollShiftInput" class="att-select" onchange="updateRollFilter('session', this.value)">
                <option value="ព្រឹក" ${state.roll.session === 'ព្រឹក' ? 'selected' : ''}>វេនព្រឹក</option>
                <option value="រសៀល" ${state.roll.session === 'រសៀល' ? 'selected' : ''}>វេនរសៀល</option>
                <option value="ពេញមួយថ្ងៃ" ${state.roll.session === 'ពេញមួយថ្ងៃ' ? 'selected' : ''}>ពេញមួយថ្ងៃ</option>
              </select>
            </div>
            <div class="att-field">
              <label for="rollPeriodInput">ម៉ោងសិក្សា (១ម៉ោង/វគ្គ)</label>
              <select id="rollPeriodInput" class="att-select" onchange="updateRollFilter('periodSlot', this.value)">
                ${PERIOD_SLOTS.map(p => `<option value="${escapeHtml(p.value)}" ${state.roll.periodSlot === p.value ? 'selected' : ''}>${escapeHtml(p.label)}</option>`).join('')}
              </select>
            </div>
            <div class="att-field grow">
              <label for="rollClassInput">ថ្នាក់រៀន</label>
              <select id="rollClassInput" class="att-select" onchange="updateRollFilter('className', this.value)">
                <option value="all" ${state.roll.className === 'all' ? 'selected' : ''}>គ្រប់ថ្នាក់ទាំងអស់ (${state.data.trainees.length} នាក់)</option>
                ${classes.map(c => `<option value="${escapeHtml(c)}" ${state.roll.className === c ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('')}
              </select>
            </div>
            <div class="att-field grow">
              <label for="rollSubjectInput">មុខវិជ្ជា / កម្មវិធី</label>
              <select id="rollSubjectInput" class="att-select" onchange="updateRollFilter('subjectCode', this.value)">
                ${subjects.map(s => `<option value="${escapeHtml(s.code)}" ${state.roll.subjectCode === s.code ? 'selected' : ''}>${escapeHtml(s.code)} • ${escapeHtml(s.nameKh)}</option>`).join('')}
              </select>
            </div>
            <div class="att-field">
              <label for="rollSearchInput">ស្វែងរកគរុនិស្សិត</label>
              <input id="rollSearchInput" type="search" class="att-input" placeholder="ឈ្មោះ ឬ អត្តលេខ..." value="${escapeHtml(state.roll.search)}" oninput="updateRollSearch(this.value)">
            </div>
          </div>
        </div>

        ${holiday ? `
          <div class="att-alert-banner warning" style="margin-top:12px;">
            <span><i class="fas fa-calendar-day"></i> <strong>ថ្ងៃឈប់សម្រាកផ្លូវការ៖</strong> ${escapeHtml(holiday.name || holiday.date)}</span>
          </div>
        ` : ''}

        <div class="att-table-wrap" style="margin-top:14px;">
          <table class="att-table">
            <thead>
              <tr>
                <th style="width:48px;">ល.រ</th>
                <th>ឈ្មោះគរុនិស្សិត</th>
                <th>អត្តលេខ</th>
                <th>ថ្នាក់រៀន</th>
                <th style="text-align:center;">ស្ថានភាពវត្តមាន</th>
                <th>កំណត់សម្គាល់ / មូលហេតុ</th>
                <th style="text-align:center;">ប្រវត្តិ</th>
              </tr>
            </thead>
            <tbody id="rollCallTableBody">
              ${students.length === 0 ? `
                <tr><td colspan="7" style="text-align:center; padding:34px; color:#64748b;">មិនមានគរុនិស្សិតត្រូវនឹងលក្ខខណ្ឌស្វែងរកឡើយ។</td></tr>
              ` : students.map((t, idx) => {
                const status = state.roll.draftRecords[t.id] || 'present';
                const note = state.roll.draftNotes[t.id] || '';
                const checkInAt = state.roll.draftCheckInTimes && state.roll.draftCheckInTimes[t.id];
                const approvedLeave = getApprovedLeaveForStudentOnDate(t.id, state.roll.date, state.roll.session);
                return `
                  <tr data-student-id="${escapeHtml(t.id)}">
                    <td>${idx + 1}</td>
                    <td>
                      <div style="display:flex; align-items:center; gap:9px;">
                        <span style="width:30px; height:30px; border-radius:50%; background:#e0f2fe; color:#0369a1; display:inline-flex; align-items:center; justify-content:center; font-weight:800; font-size:0.8rem; overflow:hidden; flex-shrink:0;">
                          ${t.photo ? `<img src="${escapeHtml(t.photo)}" alt="" style="width:100%; height:100%; object-fit:cover;">` : escapeHtml((t.nameKh || '?').slice(0, 1))}
                        </span>
                        <div>
                          <strong>${escapeHtml(t.nameKh)}</strong>
                          <small style="display:block; color:#64748b;">${escapeHtml(t.gender || '')}${checkInAt ? ` • <span style="color:#0284c7; font-weight:700;">ស្កេន ${escapeHtml(checkInAt)}</span>` : ''}${approvedLeave ? ` • <span style="color:#d97706; font-weight:700;">មានច្បាប់អនុម័ត (${escapeHtml(approvedLeave.leaveType)})</span>` : ''}</small>
                        </div>
                      </div>
                    </td>
                    <td><code>${escapeHtml(t.id)}</code></td>
                    <td><small>${escapeHtml(t.className || '-')}</small></td>
                    <td style="text-align:center;">
                      <div class="att-pill-group">
                        ${['present', 'permission', 'late', 'absent'].map(key => `
                          <button type="button"
                            class="att-pill-btn ${key} ${status === key ? 'active' : ''}"
                            data-student-id="${escapeHtml(t.id)}"
                            data-status="${key}"
                            onclick="setDraftStudentStatus(this.dataset.studentId, this.dataset.status)">
                            ${escapeHtml(STATUS_META[key].label)}
                          </button>
                        `).join('')}
                      </div>
                    </td>
                    <td>
                      <input type="text" class="att-input" style="height:32px; font-size:0.78rem; min-width:150px; width:100%;"
                        value="${escapeHtml(note)}"
                        placeholder="កំណត់សម្គាល់..."
                        data-student-id="${escapeHtml(t.id)}"
                        oninput="setDraftStudentNote(this.dataset.studentId, this.value)">
                    </td>
                    <td style="text-align:center;">
                      <button type="button" class="att-btn att-btn-outline att-btn-sm" data-student-id="${escapeHtml(t.id)}" onclick="openStudentHistoryModal(this.dataset.studentId)" title="មើលប្រវត្តិវត្តមានសិស្ស">
                        <i class="fas fa-history"></i>
                      </button>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="att-sticky-save-bar">
        <div class="att-live-counters" id="rollLiveCounters">
          <span style="color:#4ade80;"><i class="fas fa-check-circle"></i> វត្តមាន៖ <strong id="cntPres">${pres}</strong></span>
          <span style="color:#fbbf24;"><i class="fas fa-envelope-open-text"></i> ច្បាប់៖ <strong id="cntPerm">${perm}</strong></span>
          <span style="color:#fb923c;"><i class="fas fa-clock"></i> យឺត៖ <strong id="cntLate">${late}</strong></span>
          <span style="color:#f87171;"><i class="fas fa-times-circle"></i> ឥតច្បាប់៖ <strong id="cntAbs">${abs}</strong></span>
          <span style="color:#93c5fd;">សរុប៖ <strong>${students.length} នាក់</strong></span>
        </div>
        <div style="display:flex; gap:10px; align-items:center; flex-wrap:wrap;">
          <input type="text" class="att-input" style="height:36px; width:190px;" placeholder="ឈ្មោះអ្នកស្រង់វត្តមាន..."
            value="${escapeHtml(state.roll.trainerName || state.staffUser.nameKh || '')}"
            oninput="stateRollTrainer(this.value)">
          <button type="button" class="att-btn att-btn-success" onclick="saveCurrentRollSession()">
            <i class="fas fa-save"></i> រក្សាទុក &amp; Sync Server
          </button>
        </div>
      </div>
    `;
  }

  function stateRollTrainer(val) {
    state.roll.trainerName = val;
  }

  function updateRollFilter(key, val) {
    state.roll[key] = val;
    initRollDraftFromContext();
    renderCurrentTab();
  }

  function updateSearchAndKeepFocus(section, val, inputId) {
    state[section].search = val;
    renderCurrentTab();
    const input = document.getElementById(inputId);
    if (input) {
      input.focus();
      input.setSelectionRange(val.length, val.length);
    }
  }

  function updateRollSearch(val) {
    updateSearchAndKeepFocus('roll', val, 'rollSearchInput');
  }

  function setDraftStudentStatus(studentId, status) {
    state.roll.draftRecords[studentId] = status;
    const row = document.querySelector(`#rollCallTableBody tr[data-student-id="${CSS.escape(studentId)}"]`);
    if (row) {
      row.querySelectorAll('.att-pill-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.status === status);
      });
    }
    refreshRollLiveCounters();
  }

  function setDraftStudentNote(studentId, note) {
    state.roll.draftNotes[studentId] = note;
  }

  function refreshRollLiveCounters() {
    const students = getFilteredRollStudents();
    let pres = 0, perm = 0, late = 0, abs = 0;
    students.forEach(s => {
      const st = state.roll.draftRecords[s.id] || 'present';
      if (st === 'present') pres++;
      else if (st === 'permission') perm++;
      else if (st === 'late') late++;
      else if (st === 'absent') abs++;
    });
    const elP = document.getElementById('cntPres');
    const elPm = document.getElementById('cntPerm');
    const elL = document.getElementById('cntLate');
    const elA = document.getElementById('cntAbs');
    if (elP) elP.textContent = pres;
    if (elPm) elPm.textContent = perm;
    if (elL) elL.textContent = late;
    if (elA) elA.textContent = abs;
  }

  function markAllRollStatus(status) {
    const students = getFilteredRollStudents();
    students.forEach(s => {
      state.roll.draftRecords[s.id] = status;
    });
    renderCurrentTab();
    showToast(`បានកំណត់សិស្សទាំង ${students.length} នាក់ជា "${STATUS_META[status].label}"`, 'info');
  }

  function applyApprovedLeavesToDraft() {
    const students = getFilteredRollStudents();
    let count = 0;
    students.forEach(s => {
      const lv = getApprovedLeaveForStudentOnDate(s.id, state.roll.date, state.roll.session);
      if (lv) {
        state.roll.draftRecords[s.id] = 'permission';
        state.roll.draftNotes[s.id] = `${lv.leaveType}${lv.reason ? ': ' + lv.reason : ''}`;
        count++;
      }
    });
    renderCurrentTab();
    showToast(count > 0 ? `បានអនុវត្តច្បាប់ឈប់អនុម័តចំនួន ${count} នាក់!` : 'គ្មានច្បាប់ឈប់អនុម័តសម្រាប់ថ្ងៃនេះទេ។', count > 0 ? 'success' : 'info');
  }

  async function saveCurrentRollSession() {
    const students = getFilteredRollStudents();
    if (students.length === 0) {
      showToast('មិនមានគរុនិស្សិតសម្រាប់រក្សាទុកទេ!', 'warning');
      return;
    }

    const records = {};
    const notes = {};
    // Include all trainees in scope (if searching, preserve other visible/class members in draftRecords)
    const scopeStudents = (state.data.trainees || []).filter(t => state.roll.className === 'all' || t.className === state.roll.className);
    scopeStudents.forEach(s => {
      records[s.id] = state.roll.draftRecords[s.id] || 'present';
      if (state.roll.draftNotes[s.id]) notes[s.id] = state.roll.draftNotes[s.id];
    });

    const subj = getAllSubjects().find(s => s.code === state.roll.subjectCode) || { code: state.roll.subjectCode, nameKh: state.roll.subjectCode };
    const sessionPayload = {
      id: state.roll.loadedSessionId || undefined,
      date: state.roll.date,
      session: state.roll.session,
      periodSlot: state.roll.periodSlot,
      targetClass: state.roll.className,
      className: state.roll.className,
      subjectCode: subj.code,
      subjectName: subj.nameKh,
      trainerName: state.roll.trainerName || state.staffUser.nameKh || 'គណៈគ្រប់គ្រង',
      records,
      notes
    };

    try {
      const res = await apiRequest('/attendance/session', {
        method: 'POST',
        body: JSON.stringify(sessionPayload)
      });
      state.data.attendanceSessions = res.attendanceSessions || state.data.attendanceSessions;
      state.data.trainees = res.trainees || state.data.trainees;
      state.roll.loadedSessionId = res.session && res.session.id ? res.session.id : state.roll.loadedSessionId;
      saveLocalSnapshot();
      updateCloudPill(true, 'បានរក្សាទុកលើ Cloud');
      showToast(`រក្សាទុកវត្តមាន (${scopeStudents.length} នាក់) ទៅ Server ជោគជ័យ!`, 'success');
    } catch (err) {
      // Local fallback save
      const existingIdx = state.data.attendanceSessions.findIndex(s => s && s.id === state.roll.loadedSessionId);
      const localSess = {
        ...sessionPayload,
        id: sessionPayload.id || `ATT-${Date.now()}`,
        cohort: state.roll.className === 'all' ? 'គ្រប់ថ្នាក់' : state.roll.className,
        updatedAt: new Date().toISOString()
      };
      if (existingIdx >= 0) state.data.attendanceSessions[existingIdx] = localSess;
      else state.data.attendanceSessions.unshift(localSess);
      state.roll.loadedSessionId = localSess.id;
      recomputeAllTraineeSummaries();
      saveLocalSnapshot();
      updateCloudPill(false, 'រក្សាទុក Local');
      showToast('រក្សាទុកក្នុង Local រួចរាល់ (Server មិនទាន់តភ្ជាប់)', 'warning');
    }
    renderCurrentTab();
  }

  async function deleteAttendanceSession(sessionId) {
    if (!confirm('តើអ្នកពិតជាចង់លុបកំណត់ត្រាវគ្គវត្តមាននេះមែនទេ?')) return;
    try {
      const res = await apiRequest(`/attendance/session/${encodeURIComponent(sessionId)}`, { method: 'DELETE' });
      state.data.attendanceSessions = res.attendanceSessions || [];
      state.data.trainees = res.trainees || state.data.trainees;
      saveLocalSnapshot();
      showToast('បានលុបកំណត់ត្រាវត្តមានជោគជ័យ!', 'success');
    } catch (_) {
      state.data.attendanceSessions = state.data.attendanceSessions.filter(s => s && s.id !== sessionId);
      recomputeAllTraineeSummaries();
      saveLocalSnapshot();
      showToast('បានលុបកំណត់ត្រាវត្តមានក្នុង Local!', 'warning');
    }
    renderCurrentTab();
  }

  // ==========================================================================
  // TAB 3: QUICK QR / STUDENT ID KIOSK CHECK-IN
  // ==========================================================================
  function renderKiosk(container) {
    const classes = getAllClasses();
    const subjects = getAllSubjects();
    const cfg = getConfig();
    const cutoff = state.kiosk.session === 'រសៀល' ? cfg.lateCutoffAfternoon : cfg.lateCutoffMorning;
    const cameraSupported = typeof window.BarcodeDetector !== 'undefined' && navigator.mediaDevices && navigator.mediaDevices.getUserMedia;

    container.innerHTML = `
      <div class="att-card">
        <div class="att-card-header">
          <div class="att-card-title">
            <i class="fas fa-qrcode" style="color:#2563eb;"></i>
            ស្កេនកាតសិស្ស / វាយអត្តលេខ Check-In ឆ្លាតវៃ (Quick Kiosk)
          </div>
          <span class="att-badge neutral">ម៉ោងកំណត់យឺត៖ ${escapeHtml(cutoff)}</span>
        </div>

        <div class="att-filter-bar" style="margin-bottom:16px;">
          <div class="att-filter-fields">
            <div class="att-field">
              <label>កាលបរិច្ឆេទ</label>
              <input type="date" class="att-input" value="${escapeHtml(state.kiosk.date)}" onchange="state.kiosk.date = this.value">
            </div>
            <div class="att-field">
              <label>វេន</label>
              <select class="att-select" onchange="stateKioskShift(this.value)">
                <option value="ព្រឹក" ${state.kiosk.session === 'ព្រឹក' ? 'selected' : ''}>ព្រឹក</option>
                <option value="រសៀល" ${state.kiosk.session === 'រសៀល' ? 'selected' : ''}>រសៀល</option>
              </select>
            </div>
            <div class="att-field">
              <label>ម៉ោងសិក្សា</label>
              <select class="att-select" onchange="stateKioskField('periodSlot', this.value)">
                ${PERIOD_SLOTS.map(p => `<option value="${escapeHtml(p.value)}" ${state.kiosk.periodSlot === p.value ? 'selected' : ''}>${escapeHtml(p.label)}</option>`).join('')}
              </select>
            </div>
            <div class="att-field grow">
              <label>ថ្នាក់រៀន</label>
              <select class="att-select" onchange="stateKioskField('className', this.value)">
                <option value="all" ${state.kiosk.className === 'all' ? 'selected' : ''}>ស្វ័យប្រវត្តិតាមថ្នាក់របស់សិស្ស</option>
                ${classes.map(c => `<option value="${escapeHtml(c)}" ${state.kiosk.className === c ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('')}
              </select>
            </div>
            <div class="att-field grow">
              <label>មុខវិជ្ជា</label>
              <select class="att-select" onchange="stateKioskField('subjectCode', this.value)">
                ${subjects.map(s => `<option value="${escapeHtml(s.code)}" ${state.kiosk.subjectCode === s.code ? 'selected' : ''}>${escapeHtml(s.code)} • ${escapeHtml(s.nameKh)}</option>`).join('')}
              </select>
            </div>
          </div>
        </div>

        <div class="att-kiosk-grid">
          <div class="att-kiosk-scan-box">
            <i class="fas fa-id-badge fa-3x" style="color:#2563eb; margin-bottom:10px;"></i>
            <h3 style="color:#1e3a8a; margin-bottom:6px;">ស្កេនកូដកាត ឬ វាយអត្តលេខ / ឈ្មោះសិស្ស</h3>
            <p style="font-size:0.82rem; color:#475569; margin-bottom:14px;">
              គាំទ្រម៉ាស៊ីនស្កេន USB Barcode/QR វាយលេខកូដកាត ឬប្រើកាមេរ៉ាស្កេនផ្ទាល់ (សម្គាល់យឺតដោយស្វ័យប្រវត្តិក្រោយម៉ោង ${escapeHtml(cutoff)})
            </p>
            <form onsubmit="submitKioskCheckIn(event)" style="display:flex; gap:8px; max-width:520px; margin:0 auto;">
              <input id="kioskScanInput" type="text" class="att-input" list="kioskStudentDatalist"
                style="flex:1; height:44px; font-size:0.95rem; font-weight:700;"
                placeholder="វាយ ឬស្កេន អត្តលេខ (ឧ. 3853) ឬ ឈ្មោះ..." autocomplete="off">
              <datalist id="kioskStudentDatalist">
                ${(state.data.trainees || []).map(t => `<option value="${escapeHtml(t.id)}">${escapeHtml(t.nameKh)} (${escapeHtml(t.className || '')})</option>`).join('')}
              </datalist>
              <button type="submit" class="att-btn att-btn-success" style="height:44px; padding:0 18px;">
                <i class="fas fa-sign-in-alt"></i> Check-In
              </button>
            </form>

            <div style="margin-top:12px; display:flex; justify-content:center; gap:10px; flex-wrap:wrap;">
              ${state.kiosk.cameraActive ? `
                <button type="button" class="att-btn att-btn-danger att-btn-sm" onclick="stopKioskCamera(); renderCurrentTab();">
                  <i class="fas fa-video-slash"></i> បិទកាមេរ៉ាស្កេន
                </button>
              ` : `
                <button type="button" class="att-btn att-btn-outline att-btn-sm" onclick="startKioskCamera()" ${cameraSupported ? '' : 'title="កម្មវិធីរុករកនេះមិនគាំទ្រ BarcodeDetector ទេ"'}>
                  <i class="fas fa-camera"></i> បើកកាមេរ៉ាស្កេន QR
                </button>
              `}
            </div>

            ${state.kiosk.cameraActive ? `
              <div class="att-camera-wrap">
                <video id="kioskCameraVideo" autoplay playsinline muted></video>
              </div>
            ` : ''}

            ${state.kiosk.lastResult ? `
              <div class="att-checkin-result" style="border-color:${state.kiosk.lastResult.status === 'late' ? '#fdba74' : '#86efac'}; background:${state.kiosk.lastResult.status === 'late' ? '#fff7ed' : '#f0fdf4'};">
                <div style="width:52px; height:52px; border-radius:50%; background:#ffffff; border:2px solid #cbd5e1; display:flex; align-items:center; justify-content:center; font-size:1.4rem; overflow:hidden; flex-shrink:0;">
                  ${state.kiosk.lastResult.trainee.photo ? `<img src="${escapeHtml(state.kiosk.lastResult.trainee.photo)}" alt="" style="width:100%; height:100%; object-fit:cover;">` : escapeHtml((state.kiosk.lastResult.trainee.nameKh || '?').slice(0, 1))}
                </div>
                <div style="flex:1;">
                  <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
                    <strong style="font-size:1.05rem; color:#0f172a;">${escapeHtml(state.kiosk.lastResult.trainee.nameKh)}</strong>
                    <span class="att-badge ${state.kiosk.lastResult.status}">${escapeHtml(STATUS_META[state.kiosk.lastResult.status].label)} • ${escapeHtml(state.kiosk.lastResult.time)}</span>
                  </div>
                  <div style="font-size:0.8rem; color:#475569;">
                    អត្តលេខ៖ <code>${escapeHtml(state.kiosk.lastResult.trainee.id)}</code> • ${escapeHtml(state.kiosk.lastResult.trainee.className || '-')}
                  </div>
                </div>
              </div>
            ` : ''}
          </div>

          <div class="att-card" style="box-shadow:none; background:#f8fafc;">
            <div class="att-card-header">
              <div class="att-card-title"><i class="fas fa-stream"></i> បញ្ជី Check-In ថ្មីៗ (${state.kiosk.recentScans.length})</div>
            </div>
            ${state.kiosk.recentScans.length === 0 ? `
              <div style="text-align:center; padding:36px 12px; color:#94a3b8;">មិនទាន់មានគរុនិស្សិត Check-In ក្នុងវគ្គនេះទេ។</div>
            ` : `
              <div style="display:flex; flex-direction:column; gap:8px; max-height:360px; overflow-y:auto;">
                ${state.kiosk.recentScans.map(item => `
                  <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:10px; padding:10px 12px; display:flex; justify-content:space-between; align-items:center;">
                    <div>
                      <strong style="font-size:0.86rem;">${escapeHtml(item.nameKh)}</strong>
                      <div style="font-size:0.74rem; color:#64748b;"><code>${escapeHtml(item.id)}</code> • ${escapeHtml(item.className || '-')}</div>
                    </div>
                    <span class="att-badge ${item.status}">${escapeHtml(STATUS_META[item.status].label)} (${escapeHtml(item.time)})</span>
                  </div>
                `).join('')}
              </div>
            `}
          </div>
        </div>
      </div>
    `;
    const input = document.getElementById('kioskScanInput');
    if (input) input.focus();
    if (state.kiosk.cameraActive && state.kiosk.mediaStream) {
      const liveVideo = document.getElementById('kioskCameraVideo');
      if (liveVideo && liveVideo.srcObject !== state.kiosk.mediaStream) {
        liveVideo.srcObject = state.kiosk.mediaStream;
        liveVideo.play().catch(() => {});
      }
    }
  }

  function stateKioskShift(val) {
    state.kiosk.session = val;
    renderCurrentTab();
  }

  function stateKioskField(key, val) {
    state.kiosk[key] = val;
  }

  async function submitKioskCheckIn(event) {
    if (event) event.preventDefault();
    const input = document.getElementById('kioskScanInput');
    const query = (input ? input.value : '').trim();
    if (!query) return;
    await processCheckInCode(query);
    if (input) {
      input.value = '';
      input.focus();
    }
  }

  async function processCheckInCode(rawCode) {
    const q = String(rawCode || '').trim().toLowerCase();
    const trainees = state.data.trainees || [];
    const match = trainees.find(t =>
      t && (
        String(t.id).toLowerCase() === q ||
        String(t.id).toLowerCase().endsWith(q) ||
        String(t.username || '').toLowerCase() === q ||
        String(t.nameKh || '').toLowerCase().includes(q)
      )
    );

    if (!match) {
      playBeep(false);
      showToast(`រកមិនឃើញគរុនិស្សិត "${rawCode}" ក្នុងប្រព័ន្ធឡើយ!`, 'error');
      return;
    }

    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const cfg = getConfig();
    const cutoff = state.kiosk.session === 'រសៀល' ? cfg.lateCutoffAfternoon : cfg.lateCutoffMorning;
    const status = timeStr > cutoff ? 'late' : 'present';
    const targetClass = state.kiosk.className === 'all' ? (match.className || 'all') : state.kiosk.className;
    const subj = getAllSubjects().find(s => s.code === state.kiosk.subjectCode) || { code: state.kiosk.subjectCode, nameKh: state.kiosk.subjectCode };

    try {
      const res = await apiRequest('/attendance/checkin', {
        method: 'POST',
        body: JSON.stringify({
          studentId: match.id,
          date: state.kiosk.date,
          session: state.kiosk.session,
          periodSlot: state.kiosk.periodSlot,
          subjectCode: subj.code,
          subjectName: subj.nameKh,
          targetClass,
          status,
          timestamp: timeStr
        })
      });
      if (res.session) {
        const idx = state.data.attendanceSessions.findIndex(s => s.id === res.session.id);
        if (idx >= 0) state.data.attendanceSessions[idx] = res.session;
        else state.data.attendanceSessions.unshift(res.session);
      }
      recomputeAllTraineeSummaries();
      saveLocalSnapshot();
    } catch (_) {
      let idx = state.data.attendanceSessions.findIndex(s =>
        s &&
        s.date === state.kiosk.date &&
        (s.session || 'ព្រឹក') === state.kiosk.session &&
        (s.periodSlot || '') === (state.kiosk.periodSlot || '') &&
        (s.subjectCode || 'GENERAL') === subj.code &&
        (s.targetClass || s.className || 'all') === targetClass
      );
      if (idx >= 0) {
        state.data.attendanceSessions[idx].records = { ...(state.data.attendanceSessions[idx].records || {}), [match.id]: status };
        state.data.attendanceSessions[idx].checkInTimes = { ...(state.data.attendanceSessions[idx].checkInTimes || {}), [match.id]: timeStr };
      } else {
        state.data.attendanceSessions.unshift({
          id: `ATT-${Date.now()}`,
          date: state.kiosk.date,
          session: state.kiosk.session,
          periodSlot: state.kiosk.periodSlot,
          subjectCode: subj.code,
          subjectName: subj.nameKh,
          targetClass,
          className: targetClass,
          trainerName: 'Check-In Kiosk',
          records: { [match.id]: status },
          checkInTimes: { [match.id]: timeStr },
          createdAt: new Date().toISOString()
        });
      }
      recomputeAllTraineeSummaries();
      saveLocalSnapshot();
    }

    playBeep(true);
    state.kiosk.lastResult = { trainee: match, status, time: timeStr };
    state.kiosk.recentScans.unshift({ id: match.id, nameKh: match.nameKh, className: match.className, status, time: timeStr });
    state.kiosk.recentScans = state.kiosk.recentScans.slice(0, 25);
    showToast(`${match.nameKh} • ${STATUS_META[status].label} (${timeStr})`, status === 'late' ? 'warning' : 'success');
    renderCurrentTab();
  }

  async function startKioskCamera() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showToast('ឧបករណ៍ ឬ browser នេះមិនអនុញ្ញាតឱ្យបើកកាមេរ៉ាទេ!', 'warning');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      state.kiosk.cameraActive = true;
      state.kiosk.mediaStream = stream;
      renderCurrentTab();
      const video = document.getElementById('kioskCameraVideo');
      if (video) {
        video.srcObject = stream;
        await video.play();
      }
      if (typeof window.BarcodeDetector !== 'undefined') {
        const detector = new window.BarcodeDetector();
        let lastCode = '';
        let lastAt = 0;
        state.kiosk.scanTimer = setInterval(async () => {
          const liveVideo = document.getElementById('kioskCameraVideo');
          if (!state.kiosk.cameraActive || !liveVideo || liveVideo.readyState < 2) return;
          try {
            const barcodes = await detector.detect(liveVideo);
            if (barcodes && barcodes.length > 0) {
              const code = (barcodes[0].rawValue || '').trim();
              const now = Date.now();
              if (code && (code !== lastCode || now - lastAt > 4000)) {
                lastCode = code;
                lastAt = now;
                await processCheckInCode(code);
              }
            }
          } catch (_) {}
        }, 550);
      } else {
        showToast('កាមេរ៉ាបានបើក — ប៉ុន្តែ browser នេះគ្មាន BarcodeDetector (សូមប្រើ Chrome/Edge ឬវាយអត្តលេខ)', 'info');
      }
    } catch (err) {
      stopKioskCamera();
      showToast('មិនអាចបើកកាមេរ៉ាបានទេ៖ ' + err.message, 'error');
    }
  }

  function stopKioskCamera() {
    if (state.kiosk.scanTimer) {
      clearInterval(state.kiosk.scanTimer);
      state.kiosk.scanTimer = null;
    }
    if (state.kiosk.mediaStream) {
      state.kiosk.mediaStream.getTracks().forEach(t => t.stop());
      state.kiosk.mediaStream = null;
    }
    state.kiosk.cameraActive = false;
  }

  // ==========================================================================
  // TAB 4: LEAVE / PERMISSION REQUESTS
  // ==========================================================================
  function renderLeaveRequests(container) {
    const trainees = state.data.trainees || [];
    const requests = (state.data.leaveRequests || []).filter(r => {
      if (!r) return false;
      if (state.leave.filterStatus !== 'all' && r.status !== state.leave.filterStatus) return false;
      if (state.leave.search) {
        const hay = `${r.studentId} ${r.studentNameKh} ${r.className} ${r.reason}`.toLowerCase();
        if (!hay.includes(state.leave.search.toLowerCase())) return false;
      }
      return true;
    });

    container.innerHTML = `
      <div class="att-grid-2">
        <div class="att-card">
          <div class="att-card-header">
            <div class="att-card-title"><i class="fas fa-file-signature" style="color:#d97706;"></i> កត់ត្រាសំណើសុំច្បាប់ឈប់សម្រាក</div>
          </div>
          <form onsubmit="submitLeaveRequest(event)" style="display:flex; flex-direction:column; gap:12px;">
            <div class="att-field">
              <label for="lvStudentId">ជ្រើសរើសគរុនិស្សិត *</label>
              <select id="lvStudentId" class="att-select" required>
                <option value="">-- ជ្រើសរើសគរុនិស្សិត --</option>
                ${trainees.map(t => `<option value="${escapeHtml(t.id)}">${escapeHtml(t.nameKh)} (${escapeHtml(t.id)}) • ${escapeHtml(t.className || '')}</option>`).join('')}
              </select>
            </div>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
              <div class="att-field">
                <label for="lvType">ប្រភេទច្បាប់</label>
                <select id="lvType" class="att-select">
                  <option value="ច្បាប់ឈឺ">ច្បាប់ឈឺ (Medical)</option>
                  <option value="ធុរៈគ្រួសារ">ធុរៈគ្រួសារ (Family)</option>
                  <option value="បេសកកម្ម">បេសកកម្មសាលា</option>
                  <option value="ផ្សេងៗ">ផ្សេងៗ</option>
                </select>
              </div>
              <div class="att-field">
                <label for="lvScope">វេនសិក្សា</label>
                <select id="lvScope" class="att-select">
                  <option value="ពេញមួយថ្ងៃ">ពេញមួយថ្ងៃ</option>
                  <option value="ពេលព្រឹក">ពេលព្រឹក</option>
                  <option value="ពេលរសៀល">ពេលរសៀល</option>
                </select>
              </div>
            </div>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
              <div class="att-field">
                <label for="lvStart">ចាប់ពីថ្ងៃទី *</label>
                <input id="lvStart" type="date" class="att-input" value="${escapeHtml(todayIso())}" required>
              </div>
              <div class="att-field">
                <label for="lvEnd">ដល់ថ្ងៃទី *</label>
                <input id="lvEnd" type="date" class="att-input" value="${escapeHtml(todayIso())}" required>
              </div>
            </div>
            <div class="att-field">
              <label for="lvReason">មូលហេតុលម្អិត *</label>
              <textarea id="lvReason" class="att-textarea" placeholder="បញ្ជាក់មូលហេតុសុំច្បាប់..." required></textarea>
            </div>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
              <button type="submit" data-auto-approve="false" onclick="window._lvApproveNext=false" class="att-btn att-btn-warning">
                <i class="fas fa-paper-plane"></i> ដាក់ស្នើ (រង់ចាំអនុម័ត)
              </button>
              <button type="submit" data-auto-approve="true" onclick="window._lvApproveNext=true" class="att-btn att-btn-success">
                <i class="fas fa-check-circle"></i> រក្សាទុក &amp; អនុម័តភ្លាម
              </button>
            </div>
          </form>
        </div>

        <div class="att-card">
          <div class="att-card-header">
            <div class="att-card-title"><i class="fas fa-list-alt"></i> បញ្ជីសំណើសុំច្បាប់ (${requests.length})</div>
            <div style="display:flex; gap:8px;">
              <select class="att-select" style="height:32px; font-size:0.78rem;" onchange="state.leave.filterStatus = this.value; renderCurrentTab();">
                <option value="all" ${state.leave.filterStatus === 'all' ? 'selected' : ''}>គ្រប់ស្ថានភាព</option>
                <option value="pending" ${state.leave.filterStatus === 'pending' ? 'selected' : ''}>រង់ចាំអនុម័ត</option>
                <option value="approved" ${state.leave.filterStatus === 'approved' ? 'selected' : ''}>បានអនុម័ត</option>
                <option value="rejected" ${state.leave.filterStatus === 'rejected' ? 'selected' : ''}>បានបដិសេធ</option>
              </select>
            </div>
          </div>

          <input id="leaveSearchInput" type="search" class="att-input" style="width:100%; margin-bottom:12px;" placeholder="ស្វែងរកតាមឈ្មោះ ឬមូលហេតុ..."
            value="${escapeHtml(state.leave.search)}" oninput="updateSearchAndKeepFocus('leave', this.value, 'leaveSearchInput')">

          ${requests.length === 0 ? `
            <div style="text-align:center; padding:36px 14px; color:#64748b;">មិនមានសំណើសុំច្បាប់ឈប់សម្រាកឡើយ។</div>
          ` : `
            <div style="display:flex; flex-direction:column; gap:10px; max-height:470px; overflow-y:auto;">
              ${requests.map(r => `
                <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:12px; padding:12px 14px;">
                  <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px; margin-bottom:6px;">
                    <div>
                      <strong style="color:#1e3a8a;">${escapeHtml(r.studentNameKh || r.studentId)}</strong>
                      <small style="color:#64748b; display:block;">${escapeHtml(r.className || '-')} • <code>${escapeHtml(r.studentId)}</code></small>
                    </div>
                    <span class="att-badge ${escapeHtml(r.status)}">
                      ${r.status === 'approved' ? 'បានអនុម័ត' : r.status === 'rejected' ? 'បានបដិសេធ' : 'រង់ចាំអនុម័ត'}
                    </span>
                  </div>
                  <div style="font-size:0.82rem; color:#334155; margin-bottom:8px;">
                    <strong>${escapeHtml(r.leaveType)}</strong> (${escapeHtml(r.sessionScope || 'ពេញមួយថ្ងៃ')}) •
                    <code>${escapeHtml(r.startDate)}</code> → <code>${escapeHtml(r.endDate || r.startDate)}</code>
                    <div style="margin-top:4px; color:#475569;">${escapeHtml(r.reason)}</div>
                  </div>
                  <div style="display:flex; gap:6px; justify-content:flex-end;">
                    ${r.status !== 'approved' ? `
                      <button type="button" class="att-btn att-btn-success att-btn-sm" data-leave-id="${escapeHtml(r.id)}" onclick="updateLeaveStatus(this.dataset.leaveId, 'approved')">
                        <i class="fas fa-check"></i> អនុម័ត
                      </button>
                    ` : ''}
                    ${r.status !== 'rejected' ? `
                      <button type="button" class="att-btn att-btn-warning att-btn-sm" data-leave-id="${escapeHtml(r.id)}" onclick="updateLeaveStatus(this.dataset.leaveId, 'rejected')">
                        <i class="fas fa-ban"></i> បដិសេធ
                      </button>
                    ` : ''}
                    <button type="button" class="att-btn att-btn-danger att-btn-sm" data-leave-id="${escapeHtml(r.id)}" onclick="deleteLeaveRequest(this.dataset.leaveId)">
                      <i class="fas fa-trash"></i>
                    </button>
                  </div>
                </div>
              `).join('')}
            </div>
          `}
        </div>
      </div>
    `;
  }

  async function submitLeaveRequest(event) {
    event.preventDefault();
    const stuId = document.getElementById('lvStudentId')?.value;
    const stu = (state.data.trainees || []).find(t => t && t.id === stuId);
    if (!stu) {
      showToast('សូមជ្រើសរើសគរុនិស្សិត!', 'warning');
      return;
    }
    const payload = {
      studentId: stu.id,
      studentNameKh: stu.nameKh,
      className: stu.className || '',
      leaveType: document.getElementById('lvType')?.value || 'ច្បាប់ឈឺ',
      sessionScope: document.getElementById('lvScope')?.value || 'ពេញមួយថ្ងៃ',
      startDate: document.getElementById('lvStart')?.value,
      endDate: document.getElementById('lvEnd')?.value,
      reason: document.getElementById('lvReason')?.value.trim(),
      status: window._lvApproveNext ? 'approved' : 'pending',
      reviewedBy: state.staffUser.nameKh || 'គណៈគ្រប់គ្រង'
    };

    try {
      const res = await apiRequest('/attendance/leave', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      state.data.leaveRequests = res.leaveRequests || state.data.leaveRequests;
    } catch (_) {
      state.data.leaveRequests.unshift({ ...payload, id: `LV-${Date.now()}`, createdAt: new Date().toISOString() });
    }
    updatePendingLeaveBadge();
    saveLocalSnapshot();
    showToast('បានកត់ត្រាសំណើសុំច្បាប់រួចរាល់!', 'success');
    renderCurrentTab();
  }

  async function updateLeaveStatus(leaveId, status) {
    const existing = (state.data.leaveRequests || []).find(r => r && r.id === leaveId);
    if (!existing) return;
    const updated = { ...existing, status, reviewedBy: state.staffUser.nameKh || 'គណៈគ្រប់គ្រង' };
    try {
      const res = await apiRequest('/attendance/leave', {
        method: 'POST',
        body: JSON.stringify(updated)
      });
      state.data.leaveRequests = res.leaveRequests || state.data.leaveRequests;
    } catch (_) {
      existing.status = status;
    }
    updatePendingLeaveBadge();
    saveLocalSnapshot();
    showToast(`បាន${status === 'approved' ? 'អនុម័ត' : 'បដិសេធ'}សំណើសុំច្បាប់!`, 'success');
    renderCurrentTab();
  }

  async function deleteLeaveRequest(leaveId) {
    if (!confirm('លុបសំណើសុំច្បាប់នេះ?')) return;
    try {
      const res = await apiRequest(`/attendance/leave/${encodeURIComponent(leaveId)}`, { method: 'DELETE' });
      state.data.leaveRequests = res.leaveRequests || [];
    } catch (_) {
      state.data.leaveRequests = state.data.leaveRequests.filter(r => r && r.id !== leaveId);
    }
    updatePendingLeaveBadge();
    saveLocalSnapshot();
    renderCurrentTab();
  }

  // ==========================================================================
  // TAB 5: MONTHLY MATRIX & OFFICIAL A4 REGISTER PRINT / EXCEL EXPORT
  // ==========================================================================
  function getDaysInMonth(ym) {
    const [y, m] = ym.split('-').map(Number);
    return new Date(y, m, 0).getDate();
  }

  function buildMonthlyStudentMatrix(studentId, ym, subjectFilter) {
    const days = getDaysInMonth(ym);
    const cfg = getConfig();
    const sessions = (state.data.attendanceSessions || []).filter(s =>
      s &&
      String(s.date || '').startsWith(ym) &&
      (subjectFilter === 'all' || s.subjectCode === subjectFilter)
    );

    const priority = { absent: 4, late: 3, permission: 2, present: 1 };
    const dayCodes = {};
    let p = 0, perm = 0, late = 0, abs = 0;

    for (let d = 1; d <= days; d++) {
      const dateStr = `${ym}-${String(d).padStart(2, '0')}`;
      const daySessions = sessions.filter(s => s.date === dateStr && s.records && s.records[studentId]);
      if (daySessions.length === 0) {
        dayCodes[d] = null;
        continue;
      }
      let dominant = daySessions[0].records[studentId];
      daySessions.forEach(s => {
        const st = s.records[studentId];
        if ((priority[st] || 0) > (priority[dominant] || 0)) dominant = st;
        if (st === 'present') p++;
        else if (st === 'permission') perm++;
        else if (st === 'late') late++;
        else if (st === 'absent') abs++;
      });
      dayCodes[d] = dominant;
    }

    const total = p + perm + late + abs;
    const rate = total > 0
      ? Math.max(0, Math.min(100, Math.round(((p + (cfg.permissionCountsAsPresent ? perm : 0) + late * (Number(cfg.lateWeight) || 0.5)) / total) * 100)))
      : 100;

    return { dayCodes, present: p, permission: perm, late, absent: abs, rate, total };
  }

  function renderMonthlyRegister(container) {
    const classes = getAllClasses();
    const subjects = getAllSubjects();
    const cfg = getConfig();
    const ym = state.monthly.month || todayIso().slice(0, 7);
    const daysCount = getDaysInMonth(ym);
    const [yearNum, monthNum] = ym.split('-').map(Number);

    const targetClass = state.monthly.className || 'all';
    const q = (state.monthly.search || '').trim().toLowerCase();
    const students = (state.data.trainees || []).filter(t => {
      if (!t) return false;
      if (targetClass !== 'all' && t.className !== targetClass) return false;
      if (q && !`${t.id} ${t.nameKh || ''} ${t.nameEn || ''}`.toLowerCase().includes(q)) return false;
      return true;
    });

    const holidaySet = new Set((state.data.holidays || []).map(h => h.date));

    container.innerHTML = `
      <div class="att-card">
        <div class="att-card-header">
          <div class="att-card-title">
            <i class="fas fa-calendar-alt" style="color:#1e3a8a;"></i>
            តារាងវត្តមានប្រចាំខែ (Monthly Attendance Matrix &amp; Register)
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button type="button" class="att-btn att-btn-primary att-btn-sm" onclick="printOfficialMonthlyRegister()">
              <i class="fas fa-print"></i> បោះពុម្ព A4 ផ្លូវការ
            </button>
            <button type="button" class="att-btn att-btn-success att-btn-sm" onclick="exportMonthlyExcelWorkbook()">
              <i class="fas fa-file-excel"></i> ទាញយក Excel (.xlsx)
            </button>
            <button type="button" class="att-btn att-btn-outline att-btn-sm" onclick="openTelegramReportModal()">
              <i class="fab fa-telegram" style="color:#0284c7;"></i> ផ្ញើរបាយការណ៍ Telegram
            </button>
          </div>
        </div>

        <div class="att-filter-bar" style="margin-bottom:14px;">
          <div class="att-filter-fields">
            <div class="att-field">
              <label>ខែ / ឆ្នាំ</label>
              <input type="month" class="att-input" value="${escapeHtml(ym)}" onchange="state.monthly.month = this.value; renderCurrentTab();">
            </div>
            <div class="att-field grow">
              <label>ថ្នាក់រៀន</label>
              <select class="att-select" onchange="state.monthly.className = this.value; renderCurrentTab();">
                <option value="all" ${targetClass === 'all' ? 'selected' : ''}>គ្រប់ថ្នាក់ទាំងអស់</option>
                ${classes.map(c => `<option value="${escapeHtml(c)}" ${targetClass === c ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('')}
              </select>
            </div>
            <div class="att-field">
              <label>មុខវិជ្ជា</label>
              <select class="att-select" onchange="state.monthly.subjectCode = this.value; renderCurrentTab();">
                <option value="all" ${state.monthly.subjectCode === 'all' ? 'selected' : ''}>គ្រប់មុខវិជ្ជា</option>
                ${subjects.map(s => `<option value="${escapeHtml(s.code)}" ${state.monthly.subjectCode === s.code ? 'selected' : ''}>${escapeHtml(s.code)} • ${escapeHtml(s.nameKh)}</option>`).join('')}
              </select>
            </div>
            <div class="att-field">
              <label>ស្វែងរកសិស្ស</label>
              <input id="monthlySearchInput" type="search" class="att-input" placeholder="ឈ្មោះ ឬ អត្តលេខ..." value="${escapeHtml(state.monthly.search)}" oninput="updateSearchAndKeepFocus('monthly', this.value, 'monthlySearchInput')">
            </div>
          </div>
        </div>

        <div style="display:flex; gap:10px; flex-wrap:wrap; margin-bottom:12px; font-size:0.78rem;">
          <span class="att-badge present">✓ = វត្តមាន (P)</span>
          <span class="att-badge permission">ច = ច្បាប់ (L)</span>
          <span class="att-badge late">យ = យឺត (Late)</span>
          <span class="att-badge absent">× = ឥតច្បាប់ (A)</span>
        </div>

        <div class="att-table-wrap">
          <table class="att-table att-matrix-table">
            <thead>
              <tr>
                <th>ល.រ</th>
                <th class="sticky-col">ឈ្មោះគរុនិស្សិត</th>
                ${Array.from({ length: daysCount }, (_, i) => {
                  const d = i + 1;
                  const dateStr = `${ym}-${String(d).padStart(2, '0')}`;
                  const dayOfWeek = new Date(yearNum, monthNum - 1, d).getDay();
                  const isWk = dayOfWeek === 0 || dayOfWeek === 6;
                  const isHol = holidaySet.has(dateStr);
                  return `<th class="${isHol ? 'is-holiday' : isWk ? 'is-weekend' : ''}">${d}</th>`;
                }).join('')}
                <th>P</th>
                <th>ច</th>
                <th>យ</th>
                <th>អ</th>
                <th>អត្រា</th>
                <th>វិន័យ</th>
              </tr>
            </thead>
            <tbody>
              ${students.length === 0 ? `
                <tr><td colspan="${daysCount + 8}" style="padding:32px; color:#64748b;">មិនមានទិន្នន័យគរុនិស្សិតសម្រាប់ថ្នាក់នេះឡើយ។</td></tr>
              ` : students.map((t, idx) => {
                const m = buildMonthlyStudentMatrix(t.id, ym, state.monthly.subjectCode);
                const flagged = m.absent >= cfg.maxUnexcusedAbsences || m.rate < cfg.minAttendanceRate;
                return `
                  <tr>
                    <td>${idx + 1}</td>
                    <td class="sticky-col">
                      <strong>${escapeHtml(t.nameKh)}</strong>
                      <small style="display:block; color:#64748b;">${escapeHtml(t.id)}</small>
                    </td>
                    ${Array.from({ length: daysCount }, (_, i) => {
                      const d = i + 1;
                      const dateStr = `${ym}-${String(d).padStart(2, '0')}`;
                      const dayOfWeek = new Date(yearNum, monthNum - 1, d).getDay();
                      const isWk = dayOfWeek === 0 || dayOfWeek === 6;
                      const isHol = holidaySet.has(dateStr);
                      const status = m.dayCodes[d];
                      const meta = status ? STATUS_META[status] : null;
                      return `<td class="${isHol ? 'is-holiday' : isWk ? 'is-weekend' : ''}">
                        <span class="att-day-cell ${meta ? meta.cellCode : 'empty'}">${meta ? meta.short : '-'}</span>
                      </td>`;
                    }).join('')}
                    <td style="color:#059669; font-weight:700;">${m.present}</td>
                    <td style="color:#d97706; font-weight:700;">${m.permission}</td>
                    <td style="color:#ea580c; font-weight:700;">${m.late}</td>
                    <td style="color:#dc2626; font-weight:700;">${m.absent}</td>
                    <td><strong>${m.rate}%</strong></td>
                    <td><span class="att-badge ${flagged ? 'absent' : 'present'}">${flagged ? 'ព្រមាន' : 'ល្អ'}</span></td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function printOfficialMonthlyRegister() {
    const printRoot = document.getElementById('attPrintRoot');
    if (!printRoot) return;
    const ym = state.monthly.month || todayIso().slice(0, 7);
    const daysCount = getDaysInMonth(ym);
    const targetClass = state.monthly.className || 'all';
    const students = (state.data.trainees || []).filter(t => targetClass === 'all' || t.className === targetClass);

    printRoot.innerHTML = `
      <div class="print-cambodia-head">
        <div>ព្រះរាជាណាចក្រកម្ពុជា</div>
        <div>ជាតិ សាសនា ព្រះមហាក្សត្រ</div>
      </div>
      <div class="print-top-split">
        <div style="font-size:8.5pt; line-height:1.5;">
          <div>ក្រសួងអប់រំ យុវជន និងកីឡា</div>
          <div><strong>សាលាគរុកោសល្យ និងវិក្រឹតការខេត្តក្រចេះ</strong></div>
        </div>
        <div style="font-size:8.5pt; text-align:right; line-height:1.5;">
          <div>ឆ្នាំសិក្សា ២០២៦-២០២៧</div>
          <div>ខែ៖ <strong>${escapeHtml(ym)}</strong></div>
        </div>
      </div>
      <div class="print-register-title">
        <h2>បញ្ជីស្រង់វត្តមានគរុនិស្សិតប្រចាំខែ</h2>
        <div style="font-size:9pt;">ថ្នាក់៖ <strong>${escapeHtml(targetClass === 'all' ? 'គ្រប់ថ្នាក់ទាំងអស់' : targetClass)}</strong> • ចំនួនសរុប៖ ${students.length} នាក់</div>
      </div>
      <table class="print-table">
        <thead>
          <tr>
            <th>ល.រ</th>
            <th>អត្តលេខ</th>
            <th>គោត្តនាម-នាម</th>
            <th>ភេទ</th>
            ${Array.from({ length: daysCount }, (_, i) => `<th>${i + 1}</th>`).join('')}
            <th>P</th>
            <th>ច</th>
            <th>យ</th>
            <th>អ</th>
            <th>%</th>
          </tr>
        </thead>
        <tbody>
          ${students.map((t, idx) => {
            const m = buildMonthlyStudentMatrix(t.id, ym, state.monthly.subjectCode);
            return `
              <tr>
                <td>${idx + 1}</td>
                <td>${escapeHtml(t.id)}</td>
                <td class="name-cell">${escapeHtml(t.nameKh)}</td>
                <td>${escapeHtml(t.gender || '')}</td>
                ${Array.from({ length: daysCount }, (_, i) => {
                  const st = m.dayCodes[i + 1];
                  return `<td>${st ? STATUS_META[st].short : ''}</td>`;
                }).join('')}
                <td>${m.present}</td>
                <td>${m.permission}</td>
                <td>${m.late}</td>
                <td>${m.absent}</td>
                <td>${m.rate}%</td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
      <div style="margin-top:6px; font-size:7.8pt;">សម្គាល់៖ ✓ = វត្តមាន (P) | ច = ច្បាប់ (L) | យ = យឺត | × = អវត្តមានឥតច្បាប់ (A)</div>
      <div class="print-signatures">
        <div class="print-sig-box">
          <div>បានឃើញ និងឯកភាព</div>
          <div><strong>នាយកសាលា</strong></div>
        </div>
        <div class="print-sig-box">
          <div>ថ្ងៃទី ...... ខែ ........ ឆ្នាំ ២០២..</div>
          <div><strong>ប្រធានក្រុម / អ្នកស្រង់វត្តមាន</strong></div>
        </div>
      </div>
    `;
    window.print();
  }

  function exportMonthlyExcelWorkbook() {
    if (typeof XLSX === 'undefined') {
      showToast('មិនអាចផ្ទុក SheetJS (XLSX) បានទេ!', 'error');
      return;
    }
    const ym = state.monthly.month || todayIso().slice(0, 7);
    const daysCount = getDaysInMonth(ym);
    const targetClass = state.monthly.className || 'all';
    const students = (state.data.trainees || []).filter(t => targetClass === 'all' || t.className === targetClass);

    const summaryRows = students.map((t, idx) => {
      const m = buildMonthlyStudentMatrix(t.id, ym, state.monthly.subjectCode);
      return {
        'ល.រ': idx + 1,
        'អត្តលេខ': t.id,
        'ឈ្មោះគរុនិស្សិត': t.nameKh,
        'ឈ្មោះឡាតាំង': t.nameEn || '',
        'ភេទ': t.gender || '',
        'ថ្នាក់': t.className || '',
        'វត្តមាន (P)': m.present,
        'ច្បាប់ (L)': m.permission,
        'យឺត (Late)': m.late,
        'ឥតច្បាប់ (A)': m.absent,
        'អត្រាវត្តមាន (%)': `${m.rate}%`
      };
    });

    const matrixRows = students.map((t, idx) => {
      const m = buildMonthlyStudentMatrix(t.id, ym, state.monthly.subjectCode);
      const row = { 'ល.រ': idx + 1, 'អត្តលេខ': t.id, 'ឈ្មោះ': t.nameKh };
      for (let d = 1; d <= daysCount; d++) {
        row[String(d)] = m.dayCodes[d] ? STATUS_META[m.dayCodes[d]].short : '';
      }
      row['វត្តមាន'] = m.present;
      row['ច្បាប់'] = m.permission;
      row['យឺត'] = m.late;
      row['ឥតច្បាប់'] = m.absent;
      return row;
    });

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(summaryRows), 'សង្ខេបវត្តមាន');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(matrixRows), 'តារាងប្រចាំថ្ងៃ');
    XLSX.writeFile(wb, `KTPTTC_Attendance_${ym}.xlsx`);
    showToast('បានទាញយកឯកសារ Excel ជោគជ័យ!', 'success');
  }

  // ==========================================================================
  // TAB 6: STUDENT ROSTER, EXCEL IMPORT & SYSTEM SETTINGS
  // ==========================================================================
  function renderStudentsAndSettings(container) {
    const classes = getAllClasses();
    const cfg = getConfig();
    const q = (state.students.search || '').trim().toLowerCase();
    const students = (state.data.trainees || []).filter(t => {
      if (!t) return false;
      if (state.students.className !== 'all' && t.className !== state.students.className) return false;
      if (q && !`${t.id} ${t.nameKh || ''} ${t.nameEn || ''} ${t.phone || ''}`.toLowerCase().includes(q)) return false;
      return true;
    });

    container.innerHTML = `
      <div class="att-grid-2">
        <div class="att-card">
          <div class="att-card-header">
            <div class="att-card-title"><i class="fas fa-sliders-h"></i> កំណត់ច្បាប់វត្តមាន &amp; វិន័យ (Rules)</div>
          </div>
          <form onsubmit="saveAttendanceSettings(event)" style="display:flex; flex-direction:column; gap:10px;">
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
              <div class="att-field">
                <label>ម៉ោងកំណត់យឺត (វេនព្រឹក)</label>
                <input id="cfgLateAM" type="time" class="att-input" value="${escapeHtml(cfg.lateCutoffMorning)}">
              </div>
              <div class="att-field">
                <label>ម៉ោងកំណត់យឺត (វេនរសៀល)</label>
                <input id="cfgLatePM" type="time" class="att-input" value="${escapeHtml(cfg.lateCutoffAfternoon)}">
              </div>
              <div class="att-field">
                <label>អវត្តមានព្រមានវិន័យ (ដង)</label>
                <input id="cfgMaxAbsent" type="number" min="1" max="30" class="att-input" value="${escapeHtml(cfg.maxUnexcusedAbsences)}">
              </div>
              <div class="att-field">
                <label>អត្រាអប្បបរមាមានសិទ្ធិប្រឡង (%)</label>
                <input id="cfgMinRate" type="number" min="10" max="100" class="att-input" value="${escapeHtml(cfg.minAttendanceRate)}">
              </div>
            </div>
            <label style="display:flex; align-items:center; gap:8px; font-size:0.83rem; font-weight:600;">
              <input id="cfgAutoLeave" type="checkbox" ${cfg.autoApplyApprovedLeave ? 'checked' : ''}>
              អនុវត្តច្បាប់ឈប់ដែលបានអនុម័តដោយស្វ័យប្រវត្តិពេលស្រង់វត្តមាន
            </label>
            <button type="submit" class="att-btn att-btn-primary">
              <i class="fas fa-save"></i> រក្សាទុកការកំណត់
            </button>
          </form>
        </div>

        <div class="att-card">
          <div class="att-card-header">
            <div class="att-card-title"><i class="fas fa-calendar-times"></i> ថ្ងៃឈប់សម្រាកផ្លូវការ (Holidays)</div>
          </div>
          <form onsubmit="addHolidayDate(event)" style="display:flex; gap:8px; margin-bottom:12px; flex-wrap:wrap;">
            <input id="holDate" type="date" class="att-input" required>
            <input id="holName" type="text" class="att-input" style="flex:1; min-width:160px;" placeholder="ឈ្មោះពិធីបុណ្យ / ថ្ងៃឈប់សម្រាក..." required>
            <button type="submit" class="att-btn att-btn-success"><i class="fas fa-plus"></i> បន្ថែម</button>
          </form>
          ${(state.data.holidays || []).length === 0 ? `
            <p style="font-size:0.82rem; color:#64748b;">មិនទាន់មានថ្ងៃឈប់សម្រាកដែលបានកំណត់ទេ។</p>
          ` : `
            <div style="display:flex; flex-direction:column; gap:6px; max-height:170px; overflow-y:auto;">
              ${(state.data.holidays || []).map((h, i) => `
                <div style="display:flex; justify-content:space-between; align-items:center; padding:6px 10px; background:#fefce8; border:1px solid #fde68a; border-radius:8px; font-size:0.82rem;">
                  <span><code>${escapeHtml(h.date)}</code> • <strong>${escapeHtml(h.name)}</strong></span>
                  <button type="button" class="att-btn att-btn-danger att-btn-sm" onclick="removeHoliday(${i})">&times;</button>
                </div>
              `).join('')}
            </div>
          `}
        </div>
      </div>

      <div class="att-card">
        <div class="att-card-header">
          <div class="att-card-title"><i class="fas fa-user-graduate"></i> បញ្ជីគរុនិស្សិត (${students.length} នាក់)</div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <input type="file" id="importRosterFile" accept=".xlsx,.xls,.csv" style="display:none;" onchange="handleExcelStudentImport(this)">
            <button type="button" class="att-btn att-btn-outline att-btn-sm" onclick="document.getElementById('importRosterFile').click()">
              <i class="fas fa-file-import" style="color:#059669;"></i> នាំចូលពី Excel/CSV
            </button>
            <button type="button" class="att-btn att-btn-primary att-btn-sm" onclick="openAddStudentModal()">
              <i class="fas fa-user-plus"></i> បន្ថែមគរុនិស្សិត
            </button>
          </div>
        </div>

        <div class="att-filter-bar" style="margin-bottom:14px;">
          <div class="att-filter-fields">
            <div class="att-field grow">
              <label>ច្រោះតាមថ្នាក់</label>
              <select class="att-select" onchange="state.students.className = this.value; renderCurrentTab();">
                <option value="all" ${state.students.className === 'all' ? 'selected' : ''}>គ្រប់ថ្នាក់ (${state.data.trainees.length})</option>
                ${classes.map(c => `<option value="${escapeHtml(c)}" ${state.students.className === c ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('')}
              </select>
            </div>
            <div class="att-field grow">
              <label>ស្វែងរកសិស្ស</label>
              <input id="studentsSearchInput" type="search" class="att-input" placeholder="ឈ្មោះ, អត្តលេខ, ទូរស័ព្ទ..." value="${escapeHtml(state.students.search)}" oninput="updateSearchAndKeepFocus('students', this.value, 'studentsSearchInput')">
            </div>
          </div>
        </div>

        <div class="att-table-wrap">
          <table class="att-table">
            <thead>
              <tr>
                <th>ល.រ</th>
                <th>អត្តលេខ</th>
                <th>ឈ្មោះគរុនិស្សិត</th>
                <th>ភេទ</th>
                <th>ថ្នាក់រៀន</th>
                <th style="text-align:center;">P / ច / យ / អ</th>
                <th style="text-align:center;">អត្រា</th>
                <th style="text-align:right;">សកម្មភាព</th>
              </tr>
            </thead>
            <tbody>
              ${students.length === 0 ? `
                <tr><td colspan="8" style="text-align:center; padding:32px; color:#64748b;">មិនមានទិន្នន័យគរុនិស្សិតទេ។</td></tr>
              ` : students.map((t, idx) => {
                const s = t.attendanceSummary || { present: 0, permission: 0, late: 0, absent: 0, rate: 100 };
                return `
                  <tr>
                    <td>${idx + 1}</td>
                    <td><code>${escapeHtml(t.id)}</code></td>
                    <td><strong>${escapeHtml(t.nameKh)}</strong><small style="display:block; color:#64748b;">${escapeHtml(t.nameEn || '')}</small></td>
                    <td>${escapeHtml(t.gender || '-')}</td>
                    <td>${escapeHtml(t.className || '-')}</td>
                    <td style="text-align:center;">${s.present} / ${s.permission} / ${s.late} / <strong style="color:#dc2626;">${s.absent}</strong></td>
                    <td style="text-align:center;"><span class="att-badge ${s.rate >= 80 ? 'present' : 'absent'}">${s.rate}%</span></td>
                    <td style="text-align:right;">
                      <button type="button" class="att-btn att-btn-outline att-btn-sm" data-student-id="${escapeHtml(t.id)}" onclick="openStudentHistoryModal(this.dataset.studentId)">ប្រវត្តិវត្តមាន</button>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  async function saveAttendanceSettings(event) {
    event.preventDefault();
    const cfg = {
      lateCutoffMorning: document.getElementById('cfgLateAM')?.value || '07:15',
      lateCutoffAfternoon: document.getElementById('cfgLatePM')?.value || '13:15',
      maxUnexcusedAbsences: Number(document.getElementById('cfgMaxAbsent')?.value || 3),
      minAttendanceRate: Number(document.getElementById('cfgMinRate')?.value || 80),
      autoApplyApprovedLeave: Boolean(document.getElementById('cfgAutoLeave')?.checked)
    };
    state.data.attendanceConfig = { ...state.data.attendanceConfig, ...cfg };
    try {
      await apiRequest('/attendance/config', { method: 'POST', body: JSON.stringify({ attendanceConfig: state.data.attendanceConfig }) });
    } catch (_) {}
    recomputeAllTraineeSummaries();
    saveLocalSnapshot();
    showToast('បានរក្សាទុកច្បាប់កំណត់វត្តមានជោគជ័យ!', 'success');
    renderCurrentTab();
  }

  async function addHolidayDate(event) {
    event.preventDefault();
    const date = document.getElementById('holDate')?.value;
    const name = document.getElementById('holName')?.value.trim();
    if (!date || !name) return;
    state.data.holidays.push({ date, name });
    try {
      await apiRequest('/attendance/config', { method: 'POST', body: JSON.stringify({ holidays: state.data.holidays }) });
    } catch (_) {}
    saveLocalSnapshot();
    showToast('បានបន្ថែមថ្ងៃឈប់សម្រាក!', 'success');
    renderCurrentTab();
  }

  async function removeHoliday(index) {
    state.data.holidays.splice(index, 1);
    try {
      await apiRequest('/attendance/config', { method: 'POST', body: JSON.stringify({ holidays: state.data.holidays }) });
    } catch (_) {}
    saveLocalSnapshot();
    renderCurrentTab();
  }

  function openAddStudentModal() {
    const classes = getAllClasses();
    openModal(
      '<i class="fas fa-user-plus"></i> បន្ថែមគរុនិស្សិតថ្មី',
      `
        <form id="addStuQuickForm" onsubmit="saveQuickStudent(event)" style="display:flex; flex-direction:column; gap:12px;">
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
            <div class="att-field">
              <label>អត្តលេខគរុនិស្សិត *</label>
              <input id="qsId" class="att-input" value="KTPTTC-2026-${String((state.data.trainees || []).length + 1).padStart(3, '0')}" required>
            </div>
            <div class="att-field">
              <label>ភេទ</label>
              <select id="qsGender" class="att-select">
                <option value="ប្រុស">ប្រុស</option>
                <option value="ស្រី">ស្រី</option>
              </select>
            </div>
          </div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
            <div class="att-field">
              <label>គោត្តនាម-នាម (ខ្មែរ) *</label>
              <input id="qsNameKh" class="att-input" placeholder="ឧ. សុខ សំណាង" required>
            </div>
            <div class="att-field">
              <label>ឈ្មោះឡាតាំង</label>
              <input id="qsNameEn" class="att-input" placeholder="Sok Samnang">
            </div>
          </div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
            <div class="att-field">
              <label>ថ្នាក់រៀន *</label>
              <select id="qsClass" class="att-select">
                ${classes.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('')}
              </select>
            </div>
            <div class="att-field">
              <label>លេខទូរស័ព្ទ</label>
              <input id="qsPhone" class="att-input" placeholder="012 345 678">
            </div>
          </div>
          <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:6px;">
            <button type="button" class="att-btn att-btn-outline" onclick="closeModal()">បោះបង់</button>
            <button type="submit" class="att-btn att-btn-success"><i class="fas fa-save"></i> រក្សាទុក</button>
          </div>
        </form>
      `
    );
  }

  async function saveQuickStudent(event) {
    event.preventDefault();
    const stu = {
      id: document.getElementById('qsId').value.trim(),
      nameKh: document.getElementById('qsNameKh').value.trim(),
      nameEn: document.getElementById('qsNameEn').value.trim(),
      gender: document.getElementById('qsGender').value,
      className: document.getElementById('qsClass').value,
      cohort: document.getElementById('qsClass').value,
      phone: document.getElementById('qsPhone').value.trim(),
      status: 'active',
      attendanceSummary: { present: 0, permission: 0, late: 0, absent: 0, rate: 100 }
    };
    try {
      const res = await apiRequest('/attendance/students', { method: 'POST', body: JSON.stringify({ student: stu }) });
      state.data.trainees = res.trainees || state.data.trainees;
    } catch (_) {
      state.data.trainees.push(stu);
    }
    saveLocalSnapshot();
    closeModal();
    showToast(`បានបន្ថែមគរុនិស្សិត «${stu.nameKh}» ជោគជ័យ!`, 'success');
    renderCurrentTab();
  }

  async function handleExcelStudentImport(input) {
    const file = input.files && input.files[0];
    if (!file || typeof XLSX === 'undefined') return;
    try {
      const data = await file.arrayBuffer();
      const wb = XLSX.read(data, { type: 'array' });
      const sheet = wb.Sheets[wb.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json(sheet, { defval: '' });
      if (rows.length === 0) {
        showToast('ឯកសារមិនមានទិន្នន័យសិស្សទេ!', 'warning');
        return;
      }
      const imported = [];
      let nextSeq = (state.data.trainees || []).length + 1;
      rows.forEach(r => {
        const nameKh = String(r['គោត្តនាម-នាម'] || r['ឈ្មោះគរុនិស្សិត'] || r['ឈ្មោះ'] || r['nameKh'] || r['Name'] || '').trim();
        if (!nameKh) return;
        const id = String(r['អត្តលេខ'] || r['ID'] || r['id'] || `KTPTTC-2026-${String(nextSeq++).padStart(3, '0')}`).trim();
        const gender = String(r['ភេទ'] || r['Gender'] || 'ប្រុស').trim();
        const className = String(r['ថ្នាក់'] || r['ថ្នាក់រៀន'] || r['ក្រុម'] || r['Class'] || DEFAULT_CLASSES[0]).trim();
        const nameEn = String(r['ឈ្មោះឡាតាំង'] || r['NameEn'] || '').trim();
        const phone = String(r['លេខទូរស័ព្ទ'] || r['Phone'] || '').trim();
        imported.push({ id, nameKh, nameEn, gender, className, cohort: className, phone, status: 'active' });
      });

      if (imported.length === 0) {
        showToast('រកមិនឃើញជួរឈរឈ្មោះសិស្សត្រឹមត្រូវក្នុងឯកសារទេ!', 'warning');
        return;
      }
      try {
        const res = await apiRequest('/attendance/students', { method: 'POST', body: JSON.stringify({ students: imported }) });
        state.data.trainees = res.trainees || state.data.trainees;
      } catch (_) {
        const map = new Map((state.data.trainees || []).map(t => [t.id, t]));
        imported.forEach(s => map.set(s.id, { ...(map.get(s.id) || {}), ...s }));
        state.data.trainees = Array.from(map.values());
      }
      recomputeAllTraineeSummaries();
      saveLocalSnapshot();
      showToast(`បាននាំចូលគរុនិស្សិតចំនួន ${imported.length} នាក់ជោគជ័យ!`, 'success');
      renderCurrentTab();
    } catch (err) {
      showToast('កំហុសក្នុងការអានឯកសារ Excel៖ ' + err.message, 'error');
    } finally {
      input.value = '';
    }
  }

  // ==========================================================================
  // MODALS: STUDENT HISTORY, STAFF AUTH, TELEGRAM REPORT
  // ==========================================================================
  function openStudentHistoryModal(studentId) {
    const stu = (state.data.trainees || []).find(t => t && t.id === studentId);
    if (!stu) return;
    const sum = stu.attendanceSummary || { present: 0, permission: 0, late: 0, absent: 0, rate: 100 };
    const logs = (state.data.attendanceSessions || []).filter(s => s && s.records && s.records[stu.id]);

    openModal(
      `<i class="fas fa-user-clock"></i> ប្រវត្តិវត្តមាន៖ ${escapeHtml(stu.nameKh)}`,
      `
        <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:10px; padding:12px 14px; background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; margin-bottom:14px;">
          <div>
            <strong>${escapeHtml(stu.nameKh)}</strong> (<code>${escapeHtml(stu.id)}</code>)
            <div style="font-size:0.8rem; color:#64748b;">ថ្នាក់៖ ${escapeHtml(stu.className || '-')}</div>
          </div>
          <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
            <span class="att-badge present">វត្តមាន ${sum.present}</span>
            <span class="att-badge permission">ច្បាប់ ${sum.permission}</span>
            <span class="att-badge late">យឺត ${sum.late}</span>
            <span class="att-badge absent">ឥតច្បាប់ ${sum.absent}</span>
            <span class="att-badge ${sum.rate >= 80 ? 'present' : 'absent'}">${sum.rate}%</span>
          </div>
        </div>
        ${logs.length === 0 ? `<p style="color:#64748b; text-align:center; padding:20px;">មិនទាន់មានកំណត់ត្រាវត្តមានលម្អិតទេ។</p>` : `
          <div class="att-table-wrap">
            <table class="att-table">
              <thead>
                <tr><th>កាលបរិច្ឆេទ</th><th>វេន/ម៉ោង</th><th>មុខវិជ្ជា</th><th>ស្ថានភាព</th><th>កំណត់សម្គាល់</th></tr>
              </thead>
              <tbody>
                ${logs.map(s => {
                  const st = s.records[stu.id];
                  const note = (s.notes && s.notes[stu.id]) || '';
                  return `
                    <tr>
                      <td><strong>${escapeHtml(s.date)}</strong></td>
                      <td>${escapeHtml(s.session || 'ព្រឹក')} ${escapeHtml(s.periodSlot || '')}</td>
                      <td>${escapeHtml(s.subjectName || s.subjectCode || '-')}</td>
                      <td><span class="att-badge ${escapeHtml(st)}">${escapeHtml(STATUS_META[st] ? STATUS_META[st].label : st)}</span></td>
                      <td><small>${escapeHtml(note)}</small></td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        `}
      `,
      `<button type="button" class="att-btn att-btn-outline" onclick="closeModal()">បិទ</button>`
    );
  }

  function openStaffAuthModal() {
    openModal(
      '<i class="fas fa-user-shield"></i> គណនីអ្នកស្រង់វត្តមាន (STMS Staff Sign-In)',
      `
        <form onsubmit="submitStaffLogin(event)" style="display:flex; flex-direction:column; gap:12px;">
          <div class="att-alert-banner info">
            <span>ប្រើគណនី Admin ឬ គ្រូឧទ្ទេស STMS ដើម្បីភ្ជាប់ឈ្មោះអ្នកស្រង់វត្តមានផ្ទាល់ខ្លួន</span>
          </div>
          <div class="att-field">
            <label>ឈ្មោះគណនី (Username)</label>
            <input id="authUser" class="att-input" placeholder="ឧ. admin ឬ trainer" required>
          </div>
          <div class="att-field">
            <label>ពាក្យសម្ងាត់ (Password)</label>
            <input id="authPass" type="password" class="att-input" placeholder="••••••••" required>
          </div>
          <div style="display:flex; justify-content:flex-end; gap:8px;">
            <button type="button" class="att-btn att-btn-outline" onclick="closeModal()">បិទ</button>
            <button type="submit" class="att-btn att-btn-primary"><i class="fas fa-sign-in-alt"></i> ចូលប្រព័ន្ធ</button>
          </div>
        </form>
      `
    );
  }

  async function submitStaffLogin(event) {
    event.preventDefault();
    const username = document.getElementById('authUser')?.value.trim();
    const password = document.getElementById('authPass')?.value.trim();
    try {
      const res = await apiRequest('/stms/login', { method: 'POST', body: JSON.stringify({ username, password }) });
      if (res.user) {
        state.staffUser = {
          id: res.user.id,
          nameKh: res.user.nameKh || res.user.username,
          roleLabel: res.user.roleLabel || res.user.role,
          avatar: res.user.avatar || '👨‍🏫'
        };
        state.roll.trainerName = state.staffUser.nameKh;
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(state.staffUser));
        if (res.data) mergeDataIntoState(res.data);
        renderStaffPill();
        closeModal();
        showToast(`ស្វាគមន៍ ${state.staffUser.nameKh}!`, 'success');
        renderCurrentTab();
      }
    } catch (err) {
      showToast(err.message || 'ឈ្មោះគណនី ឬពាក្យសម្ងាត់មិនត្រឹមត្រូវ', 'error');
    }
  }

  function openTelegramReportModal() {
    const today = todayIso();
    const stats = computeDayStats(today);
    const cfg = getConfig();
    const atRisk = (state.data.trainees || []).filter(t => (t.attendanceSummary && t.attendanceSummary.absent >= cfg.maxUnexcusedAbsences));
    const defaultMsg = [
      `📊 របាយការណ៍វត្តមានគរុនិស្សិតប្រចាំថ្ងៃ (${today})`,
      `• វត្តមាន: ${stats.present} | ច្បាប់: ${stats.permission} | យឺត: ${stats.late} | ឥតច្បាប់: ${stats.absent}`,
      `• គរុនិស្សិតត្រូវព្រមានវិន័យ (≥${cfg.maxUnexcusedAbsences} ដង): ${atRisk.length} នាក់`,
      atRisk.slice(0, 8).map(s => `  - ${s.nameKh} (${s.className}): ${s.attendanceSummary.absent} ដង`).join('\n')
    ].filter(Boolean).join('\n');

    openModal(
      '<i class="fab fa-telegram"></i> ផ្ញើរបាយការណ៍វត្តមានទៅ Telegram',
      `
        <form onsubmit="sendTelegramAttendanceAlert(event)" style="display:flex; flex-direction:column; gap:12px;">
          <div class="att-field">
            <label>ខ្លឹមសារជូនដំណឹង Telegram</label>
            <textarea id="tgMsgInput" class="att-textarea" style="min-height:140px;" required>${escapeHtml(defaultMsg)}</textarea>
          </div>
          <div style="display:flex; justify-content:flex-end; gap:8px;">
            <button type="button" class="att-btn att-btn-outline" onclick="closeModal()">បោះបង់</button>
            <button type="submit" class="att-btn att-btn-primary"><i class="fas fa-paper-plane"></i> ផ្ញើឥឡូវនេះ</button>
          </div>
        </form>
      `
    );
  }

  async function sendTelegramAttendanceAlert(event) {
    event.preventDefault();
    const message = document.getElementById('tgMsgInput')?.value.trim();
    try {
      const res = await apiRequest('/attendance/notify-telegram', {
        method: 'POST',
        body: JSON.stringify({ subject: 'របាយការណ៍វត្តមានគរុនិស្សិត KTPTTC', message })
      });
      closeModal();
      showToast(res.message || 'បានផ្ញើទៅ Telegram ជោគជ័យ!', 'success');
    } catch (err) {
      showToast(err.message || 'មិនទាន់ភ្ជាប់ Telegram Bot Token/Chat ID ទេ', 'error');
    }
  }

  // Expose public handlers for HTML event attributes
  Object.assign(window, {
    switchTab,
    refreshFromServer,
    openStaffAuthModal,
    submitStaffLogin,
    closeModal,
    openClassRollCall,
    openClassMonthlyRegister,
    reopenSessionIntoRollCall,
    deleteAttendanceSession,
    updateRollFilter,
    updateRollSearch,
    updateSearchAndKeepFocus,
    setDraftStudentStatus,
    setDraftStudentNote,
    markAllRollStatus,
    applyApprovedLeavesToDraft,
    saveCurrentRollSession,
    stateRollTrainer,
    stateKioskShift,
    stateKioskField,
    submitKioskCheckIn,
    startKioskCamera,
    stopKioskCamera,
    submitLeaveRequest,
    updateLeaveStatus,
    deleteLeaveRequest,
    printOfficialMonthlyRegister,
    exportMonthlyExcelWorkbook,
    saveAttendanceSettings,
    addHolidayDate,
    removeHoliday,
    openAddStudentModal,
    saveQuickStudent,
    handleExcelStudentImport,
    openStudentHistoryModal,
    openTelegramReportModal,
    sendTelegramAttendanceAlert
  });

  document.addEventListener('DOMContentLoaded', () => {
    configureStmsPortalLink();
    loadSavedStaffAuth();
    refreshFromServer(false);
  });
})();
