'use strict';

const STATS_FALLBACK_URL = 'https://breachline-online-23nzxgq42a-nw.a.run.app/api/stats';
const VERSION_METADATA_URL = 'https://breachline-online-23nzxgq42a-nw.a.run.app/version.json';

const GALLERY_ITEMS = [
  { kicker: 'HARİTA 01', title: 'DESERT TOWN', src: 'images/map_desert.webp', desc: 'Onarılmış 22 basamaklı Pazar B merdiveni, 10 balkon korkuluğu ve 12 kırılabilir camlı taktik çöl meydanı.' },
  { kicker: 'HARİTA 02', title: 'HARBOR DEPOT', src: 'images/map_harbor.webp', desc: 'Konteyner koridorları, geniş liman avlusu ve orta-uzun menzil çatışmalara uygun gümrük bölgesi.' },
  { kicker: 'HARİTA 03', title: 'AQUA CQB', src: 'images/map_aqua.webp', desc: 'Gerçekçi dalga/Fresnel su shaderlı olimpik havuz ve yüksek tempolu yakın mesafe spor kompleksi.' },
  { kicker: 'ÇEVRİMİÇİ LOBİ', title: 'V5.0 3D HANGAR LOBİSİ', src: 'images/shot_lobby.webp', desc: 'Canlı 3D operatör sahnesi, 6 haneli oda kurma paneli ve tek tıkla güncelleme kontrolü.' },
  { kicker: 'OPTİK YENİLİK', title: 'BERRAK HOLO NİŞANGAH', src: 'images/shot_holo_ads.webp', desc: 'Onarılmış cam katmanları ve emissive retikül ile kristal netliğinde nişan alma deneyimi.' },
  { kicker: 'KESKİN NİŞAN', title: '4× OPTİK DÜRBÜN', src: 'images/shot_scope_4x.webp', desc: 'Gerçekçi mil-dot çizgileri, yakınlaştırma etiketi ve keskin optik çerçeve ile uzun menzil kontrolü.' },
  { kicker: 'HAYATTA KALMA', title: 'İLK YARDIM KİTİ (+60 HP)', src: 'images/shot_medkit.webp', desc: '3D el animasyonu, ses efektleri ve hızlı kullanım butonuyla çatışma ortasında can yenile.' },
  { kicker: 'EKİPMAN', title: 'V5.2.2 CEPHANELİK & KİT', src: 'images/shot_buy_menu.webp', desc: 'Bomba İmha ve TDM modlarında dengeli gerçek fiyatlar, ilk yardım kiti ($350) ve uyumlu eklenti seçimi.' },
  { kicker: 'ÖZELLEŞTİRME', title: '12 TUŞ DÜZENİ EDİTÖRÜ', src: 'images/shot_hud_editor.webp', desc: 'Çakışmasız yeni yerleşimle 12 dokunmatik tuşun tamamını sürükle-bırak ile taşı, büyüt ve şeffaflığını ayarla.' },
  { kicker: 'FPS ELLER', title: 'KARAMBİT G10 TUTUŞU', src: 'images/shot_karambit.webp', desc: 'Karbon eklem korumalı dolgulu eldivenler ve 2 kemik IK ile gerçekçi hareketler.' },
  { kicker: 'BOT AI', title: 'BİYOMEKANİK HAREKET', src: 'images/shot_bots.webp', desc: 'Süzülmeden koşan, çömelerek yürüyen ve üst gövdeden tepki veren 5v5 taktik botlar.' },
];

const ROOM_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const VS_CONFIG = {
  '1v1': { slots: 2, label: '1v1 • DESERT TOWN • ÖZEL VS', ready: '2 / 2 HAZIR', ping: 'RTT 28 ms' },
  '2v2': { slots: 4, label: '2v2 • HARBOR DEPOT • BOMBA İMHA', ready: '4 / 4 HAZIR', ping: 'RTT 31 ms' },
  '5v5': { slots: 10, label: '5v5 • DESERT TOWN • BOMBA İMHA', ready: '10 / 10 HAZIR', ping: 'RTT 32 ms' },
};

let galleryIdx = 0;

function initHeaderAndNav() {
  const menuToggle = document.getElementById('menu-toggle');
  const mobileNav = document.getElementById('mobile-nav-panel');
  if (menuToggle && mobileNav) {
    menuToggle.addEventListener('click', () => {
      const open = menuToggle.getAttribute('aria-expanded') === 'true';
      menuToggle.setAttribute('aria-expanded', String(!open));
      mobileNav.hidden = open;
    });
    mobileNav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        menuToggle.setAttribute('aria-expanded', 'false');
        mobileNav.hidden = true;
      });
    });
  }

  const header = document.getElementById('site-header');
  if (header) {
    const syncHeader = () => header.classList.toggle('is-scrolled', window.scrollY > 40);
    window.addEventListener('scroll', syncHeader, { passive: true });
    syncHeader();
  }
}

function initScrollFallbacks() {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const progress = document.querySelector('.scroll-progress');
  if (progress && !CSS.supports('animation-timeline', 'scroll()') && !reduced) {
    window.addEventListener('scroll', () => {
      const scrollable = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      progress.style.transform = `scaleX(${Math.min(1, window.scrollY / scrollable)})`;
    }, { passive: true });
  }

  if (!CSS.supports('(animation-timeline: view()) and (animation-range: entry)') && !reduced) {
    const items = document.querySelectorAll('.reveal-item');
    const io = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      }
    }, { threshold: 0.12 });
    items.forEach((el) => io.observe(el));
  } else {
    document.querySelectorAll('.reveal-item').forEach((el) => el.classList.add('is-visible'));
  }
}

function initArmoryTabs() {
  const tablist = document.getElementById('armory-tablist');
  if (!tablist) return;
  const tabs = Array.from(tablist.querySelectorAll('[role="tab"]'));
  const panels = tabs.map((t) => document.getElementById(`panel-${t.dataset.weapon}`));

  function activateTab(idx, focusTab = false) {
    const target = tabs[idx];
    if (!target) return;
    tabs.forEach((t, i) => {
      const sel = i === idx;
      t.setAttribute('aria-selected', String(sel));
      t.tabIndex = sel ? 0 : -1;
      if (panels[i]) {
        panels[i].hidden = !sel;
        if (sel) panels[i].setAttribute('tabindex', '0');
        else panels[i].removeAttribute('tabindex');
      }
    });
    if (focusTab) target.focus();
    target.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    window.dispatchEvent(new CustomEvent('breachline:weapon-select', {
      detail: { key: target.dataset.weapon },
    }));
  }

  tabs.forEach((tab, idx) => {
    tab.addEventListener('click', () => activateTab(idx, false));
    tab.addEventListener('keydown', (e) => {
      let next = idx;
      if (e.key === 'ArrowRight') next = (idx + 1) % tabs.length;
      else if (e.key === 'ArrowLeft') next = (idx - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = tabs.length - 1;
      else return;
      e.preventDefault();
      activateTab(next, true);
    });
  });
}

function initRoomDemo() {
  const codeOut = document.getElementById('room-code-output');
  const copyBtn = document.getElementById('copy-code-btn');
  const regenBtn = document.getElementById('regen-code-btn');
  const feedback = document.getElementById('copy-feedback');
  const slotsLabel = document.getElementById('demo-slots-label');
  const readyLabel = document.getElementById('demo-ready-label');
  const pingEl = document.getElementById('demo-ping');
  const slotsBar = document.getElementById('demo-slots-bar');

  function makeCode() {
    let c = '';
    for (let i = 0; i < 6; i++) {
      c += ROOM_ALPHABET[Math.floor(Math.random() * ROOM_ALPHABET.length)];
    }
    return c;
  }

  function renderSlots(count) {
    if (!slotsBar) return;
    slotsBar.textContent = '';
    const half = count / 2;
    for (let i = 0; i < count; i++) {
      const pip = document.createElement('span');
      pip.className = `slot-pip ${i < half ? 'is-ct' : 'is-t'}`;
      slotsBar.appendChild(pip);
    }
  }

  document.querySelectorAll('[data-vs]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.getAttribute('data-vs');
      const cfg = VS_CONFIG[mode];
      if (!cfg) return;
      document.querySelectorAll('[data-vs]').forEach((b) => {
        b.setAttribute('aria-pressed', String(b === btn));
      });
      if (slotsLabel) slotsLabel.textContent = cfg.label;
      if (readyLabel) readyLabel.textContent = cfg.ready;
      if (pingEl) pingEl.textContent = cfg.ping;
      renderSlots(cfg.slots);
    });
  });

  if (regenBtn && codeOut) {
    regenBtn.addEventListener('click', () => {
      codeOut.textContent = makeCode();
      if (feedback) feedback.textContent = 'Yeni demo oda kodu oluşturuldu.';
    });
  }

  if (copyBtn && codeOut) {
    copyBtn.addEventListener('click', async () => {
      const val = (codeOut.textContent || '').trim();
      try {
        await navigator.clipboard.writeText(val);
        if (feedback) feedback.textContent = `"${val}" panoya kopyalandı.`;
      } catch (_) {
        if (feedback) feedback.textContent = `Oda kodu: ${val}`;
      }
    });
  }
}

function wireDialogLightDismiss(dialog) {
  if (!dialog) return;
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    const outside = (e) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    let pressedOutside = false;
    dialog.addEventListener('pointerdown', (e) => { pressedOutside = outside(e); });
    dialog.addEventListener('pointerup', (e) => { if (pressedOutside && outside(e)) dialog.close(); });
  }
  dialog.addEventListener('close', () => {
    dialog.returnValue = '';
  });
}

function initDialogs() {
  const galleryDlg = document.getElementById('gallery-dialog');
  const gKicker = document.getElementById('gallery-dialog-kicker');
  const gTitle = document.getElementById('gallery-dialog-title');
  const gImg = document.getElementById('gallery-dialog-img');
  const gDesc = document.getElementById('gallery-dialog-desc');
  const gCounter = document.getElementById('gallery-counter');
  const gClose = document.getElementById('gallery-close-btn');
  const gPrev = document.getElementById('gallery-prev-btn');
  const gNext = document.getElementById('gallery-next-btn');

  wireDialogLightDismiss(galleryDlg);

  function renderGallery(idx) {
    galleryIdx = (idx + GALLERY_ITEMS.length) % GALLERY_ITEMS.length;
    const item = GALLERY_ITEMS[galleryIdx];
    if (gKicker) gKicker.textContent = item.kicker;
    if (gTitle) gTitle.textContent = item.title;
    if (gImg) {
      gImg.src = item.src;
      gImg.alt = item.title;
    }
    if (gDesc) gDesc.textContent = item.desc;
    if (gCounter) gCounter.textContent = `${galleryIdx + 1} / ${GALLERY_ITEMS.length}`;
  }

  document.querySelectorAll('[data-gallery-index]').forEach((el) => {
    el.addEventListener('click', () => {
      const idx = Number(el.getAttribute('data-gallery-index') || 0);
      renderGallery(idx);
      if (galleryDlg && typeof galleryDlg.showModal === 'function') {
        galleryDlg.showModal();
      }
    });
  });

  if (gClose && galleryDlg) gClose.addEventListener('click', () => galleryDlg.close());
  if (gPrev) gPrev.addEventListener('click', () => renderGallery(galleryIdx - 1));
  if (gNext) gNext.addEventListener('click', () => renderGallery(galleryIdx + 1));

  const installDlg = document.getElementById('install-dialog');
  const openInstall = document.getElementById('open-install-btn');
  const footerInstall = document.getElementById('footer-install-btn');
  const closeInstall = document.getElementById('install-close-btn');

  wireDialogLightDismiss(installDlg);

  [openInstall, footerInstall].forEach((btn) => {
    if (btn && installDlg) {
      btn.addEventListener('click', () => {
        if (typeof installDlg.showModal === 'function') installDlg.showModal();
      });
    }
  });
  if (closeInstall && installDlg) closeInstall.addEventListener('click', () => installDlg.close());
}

async function fetchLiveStats() {
  const roomsEl = document.getElementById('stat-rooms');
  const playersEl = document.getElementById('stat-players');
  const verEl = document.getElementById('stat-version');
  const liveText = document.getElementById('header-live-text');

  const urls = location.hostname.endsWith('.run.app')
    ? ['/api/stats']
    : [STATS_FALLBACK_URL, '/api/stats'];

  for (const url of urls) {
    try {
      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) continue;
      const data = await res.json();
      if (!data.ok) continue;
      if (roomsEl) roomsEl.textContent = String(data.activeRooms ?? 0);
      if (playersEl) playersEl.textContent = String(data.onlinePlayers ?? 0);
      const pageVer = (verEl && verEl.textContent ? verEl.textContent.replace(/^v/i, '').trim() : '') || '5.2.2';
      const apiVer = typeof data.version === 'string' && data.version ? data.version.trim() : '';
      const parseVer = (v) => v.split('.').map((n) => parseInt(n, 10) || 0);
      const cmpVer = (a, b) => {
        const pa = parseVer(a);
        const pb = parseVer(b);
        for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
          const diff = (pa[i] || 0) - (pb[i] || 0);
          if (diff !== 0) return diff;
        }
        return 0;
      };
      const bestVer = apiVer && cmpVer(apiVer, pageVer) >= 0 ? apiVer : pageVer;
      if (verEl) verEl.textContent = `v${bestVer}`;
      if (liveText) {
        const count = Number(data.onlinePlayers ?? 0);
        liveText.textContent = count > 0 ? `${count} ÇEVRİMİÇİ` : `V${bestVer} CANLI`;
      }
      return;
    } catch (_) {}
  }
  if (roomsEl) roomsEl.textContent = '0';
  if (playersEl) playersEl.textContent = '0';
}

async function upgradeDownloadLinks() {
  const urls = ['./version.json', VERSION_METADATA_URL];

  for (const url of urls) {
    try {
      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) continue;
      const data = await res.json();
      if (!data || typeof data !== 'object') continue;

      if (typeof data.downloadUrl === 'string' && data.downloadUrl) {
        document.querySelectorAll('a[data-download="android"]').forEach((link) => {
          link.setAttribute('href', data.downloadUrl);
          link.removeAttribute('target');
          if (typeof data.apkName === 'string' && data.apkName) {
            link.setAttribute('download', data.apkName);
          }
        });
      }

      if (typeof data.windowsDownloadUrl === 'string' && data.windowsDownloadUrl) {
        document.querySelectorAll('a[data-download="windows"]').forEach((link) => {
          link.setAttribute('href', data.windowsDownloadUrl);
          link.removeAttribute('target');
          if (typeof data.windowsZipName === 'string' && data.windowsZipName) {
            link.setAttribute('download', data.windowsZipName);
          }
        });
      }

      const verStr = typeof data.version === 'string' && data.version ? data.version : '5.2.2';
      const verEl = document.getElementById('stat-version');
      if (verEl && data.version) verEl.textContent = `v${data.version}`;

      const apkSize = typeof data.apkSizeMB === 'number' && data.apkSizeMB > 0
        ? `${data.apkSizeMB.toFixed(1)} MB`
        : '93.9 MB';
      const winSize = typeof data.windowsSizeMB === 'number' && data.windowsSizeMB > 0
        ? `${data.windowsSizeMB.toFixed(1)} MB`
        : '80.5 MB';

      if (typeof data.apkSizeMB === 'number' || typeof data.windowsSizeMB === 'number') {
        const heroMeta = document.getElementById('hero-meta-note');
        if (heroMeta) {
          heroMeta.textContent = `Android 8.0+ 64-bit APK (${apkSize}) • Windows 10/11 64-bit ZIP (${winSize}) • Çapraz platform çevrimiçi oda desteği`;
        }
        const dlMeta = document.getElementById('download-meta-note');
        if (dlMeta) {
          dlMeta.innerHTML = '';
          const strong = document.createElement('strong');
          strong.textContent = `BREACHLINE v${verStr}`;
          dlMeta.append(strong, ` • Android 8.0+ 64-bit APK (${apkSize}) & Windows 10/11 64-bit ZIP (${winSize}) • Çapraz platform çevrimiçi oda desteği.`);
        }
        const androidHead = document.getElementById('install-android-head');
        if (androidHead) androidHead.textContent = `ANDROID 8.0+ 64-BIT APK (${apkSize})`;
        const winHead = document.getElementById('install-windows-head');
        if (winHead) winHead.textContent = `WINDOWS 10/11 64-BIT ZIP (${winSize})`;
      }
      return;
    } catch (_) {}
  }
}

initHeaderAndNav();
initScrollFallbacks();
initArmoryTabs();
initRoomDemo();
initDialogs();
fetchLiveStats();
upgradeDownloadLinks();
setInterval(fetchLiveStats, 15000);
