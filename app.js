import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-app.js';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-auth.js';
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  addDoc,
  onSnapshot,
  query,
  orderBy,
  limit,
  writeBatch,
  serverTimestamp,
} from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-firestore.js';

/* ─── Constants & Defaults ──────────────────────────────────────────── */
const ADMIN_EMAIL = 'sharminakter320820@gmail.com';
const ACCENT_SWATCHES = ['#0f766e', '#1d4ed8', '#be123c', '#9333ea', '#b45309', '#1e293b'];
const PRESET_IMAGES = [
  { label: 'Portrait', url: './src/assets/images/hero_portrait_sharmin_1798364744781.jpg' },
  { label: 'Web Desk', url: './src/assets/images/project_web_design_1798364744911.jpg' },
  { label: 'Stationery', url: './src/assets/images/project_brand_identity_1798364745528.jpg' },
  { label: 'Mobile', url: './src/assets/images/project_mobile_product_1798364744936.jpg' },
];

const DEFAULT_SITE = {
  fullName: 'Sharmin Akter',
  brandMark: 'Sharmin Akter',
  tagline: 'Web Designer & Frontend Developer · Dhaka',
  heroHeadline: 'Crafting thoughtful digital experiences with warmth and clarity.',
  heroBio:
    'I am Sharmin Akter. I design and build responsive websites, clean interfaces, and expressive brand identities that help ideas feel effortless online.',
  heroImageUrl: './src/assets/images/hero_portrait_sharmin_1798364744781.jpg',
  aboutHeading: 'Designing calm, functional spaces on the web.',
  aboutBio:
    'I specialize in turning concepts into fast, expressive, and accessible websites. Combining clean typography with structured HTML, CSS, JavaScript, and modern cloud backends like Firebase, I focus on creating digital work that feels honest, intuitive, and easy to manage.',
  location: 'Dhaka, Bangladesh',
  email: 'Sharminakter320820@gmail.com',
  phone: '',
  resumeUrl: '',
  availability: 'Open for freelance & collaborations',
  stat1Value: '03+',
  stat1Label: 'Years of creative practice',
  stat2Value: '24+',
  stat2Label: 'Web & brand projects',
  stat3Value: '100%',
  stat3Label: 'Responsive & user-focused',
  socialGithub: 'https://github.com/',
  socialLinkedin: 'https://linkedin.com/',
  socialFacebook: 'https://facebook.com/',
  socialInstagram: '',
  socialBehance: '',
  accentColor: '#0f766e',
};

const DEFAULT_PROJECTS = [
  {
    id: 'starter-1',
    title: 'Editorial Web Workspace',
    category: 'Web Design',
    year: '2026',
    tools: 'HTML, CSS, JavaScript, Firebase',
    summary: 'A clean, responsive portfolio and real-time content studio built with pure web fundamentals.',
    description:
      'Designed with editorial restraint, warm gallery surfaces, and an integrated Firebase admin dashboard so every headline, project, and contact inquiry can be managed live from the browser.',
    imageUrl: './src/assets/images/project_web_design_1798364744911.jpg',
    liveUrl: '',
    repoUrl: '',
    featured: true,
    sortOrder: 1,
  },
  {
    id: 'starter-2',
    title: 'Monogram Brand Identity',
    category: 'Branding',
    year: '2025',
    tools: 'Brand Strategy, Typography, Print',
    summary: 'Minimalist visual identity system featuring custom embossed stationery and botanical color tones.',
    description:
      'A cohesive visual system built around tactile paper textures, restrained typography, and calm muted greens tailored for independent studios and personal brands.',
    imageUrl: './src/assets/images/project_brand_identity_1798364745528.jpg',
    liveUrl: '',
    repoUrl: '',
    featured: false,
    sortOrder: 2,
  },
  {
    id: 'starter-3',
    title: 'Companion Mobile Experience',
    category: 'Product',
    year: '2025',
    tools: 'UI/UX, Responsive Design, Prototyping',
    summary: 'Touch-friendly mobile interface designed for fast everyday communication and clear navigation.',
    description:
      'Crafted mobile-first with generous tap targets, clear typographic hierarchy, and seamless dark and light mode adaptation across screen sizes.',
    imageUrl: './src/assets/images/project_mobile_product_1798364744936.jpg',
    liveUrl: '',
    repoUrl: '',
    featured: false,
    sortOrder: 3,
  },
];

const DEFAULT_SKILLS = [
  { id: 'sk-1', name: 'HTML5 & Semantic Markup', category: 'Development', level: 95, sortOrder: 1 },
  { id: 'sk-2', name: 'CSS3 & Responsive Layout', category: 'Development', level: 92, sortOrder: 2 },
  { id: 'sk-3', name: 'JavaScript (ES6+)', category: 'Development', level: 85, sortOrder: 3 },
  { id: 'sk-4', name: 'UI & Editorial Web Design', category: 'Design', level: 90, sortOrder: 4 },
  { id: 'sk-5', name: 'Brand Visual Systems', category: 'Design', level: 84, sortOrder: 5 },
  { id: 'sk-6', name: 'Typography & Color', category: 'Design', level: 88, sortOrder: 6 },
  { id: 'sk-7', name: 'Firebase & Firestore', category: 'Tools', level: 86, sortOrder: 7 },
  { id: 'sk-8', name: 'Git & GitHub Pages', category: 'Tools', level: 90, sortOrder: 8 },
  { id: 'sk-9', name: 'Figma & Prototyping', category: 'Tools', level: 82, sortOrder: 9 },
];

const DEFAULT_TIMELINE = [
  {
    id: 'tl-1',
    type: 'experience',
    period: '2024 — Present',
    title: 'Independent Web Designer & Developer',
    organization: 'Freelance Studio',
    description: 'Designing and building responsive personal websites, portfolios, and Firebase-backed web apps for clients.',
    sortOrder: 1,
  },
  {
    id: 'tl-2',
    type: 'experience',
    period: '2022 — 2024',
    title: 'Frontend & Creative Contributor',
    organization: 'Digital Projects & Community',
    description: 'Focused on clean HTML, CSS, JavaScript interfaces, blogging templates, and mobile-first UX improvements.',
    sortOrder: 2,
  },
  {
    id: 'tl-3',
    type: 'education',
    period: '2021 — 2025',
    title: 'Bachelor Degree Program',
    organization: 'University / College',
    description: 'Click Admin Studio anytime to update your exact degree, institution name, and academic highlights.',
    sortOrder: 1,
  },
];

const DEFAULT_CERTS = [
  { id: 'ct-1', title: 'Responsive Web Design', issuer: 'Add your issuer in Admin Studio', year: '2025', credentialUrl: '', sortOrder: 1 },
  { id: 'ct-2', title: 'JavaScript Fundamentals', issuer: 'Add your issuer in Admin Studio', year: '2024', credentialUrl: '', sortOrder: 2 },
  { id: 'ct-3', title: 'Firebase Web Development', issuer: 'Add your issuer in Admin Studio', year: '2025', credentialUrl: '', sortOrder: 3 },
];

const OperationType = Object.freeze({
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write',
});

/* ─── Firebase Initialization ───────────────────────────────────────── */
let app;
let auth;
let db;
const googleProvider = new GoogleAuthProvider();

function handleFirestoreError(error, operationType, path) {
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth?.currentUser?.uid || null,
      email: auth?.currentUser?.email || null,
      emailVerified: auth?.currentUser?.emailVerified ?? null,
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

/* ─── Application State ─────────────────────────────────────────────── */
const state = {
  theme: localStorage.getItem('sharmin_theme') || 'light',
  hasRemoteSite: false,
  hasRemoteProjects: false,
  site: { ...DEFAULT_SITE },
  projects: [...DEFAULT_PROJECTS],
  skills: [...DEFAULT_SKILLS],
  timeline: [...DEFAULT_TIMELINE],
  certs: [...DEFAULT_CERTS],
  messages: [],

  activeCategory: 'All',
  user: null,
  isAdmin: false,
  adminTab: 'profile',
  editingProjectId: null,
  editingSkillId: null,
  editingTimelineId: null,
  editingCertId: null,
  confirmCallback: null,
  inboxUnsub: null,
};

/* ─── Helpers ───────────────────────────────────────────────────────── */
const $ = (id) => document.getElementById(id);

function escapeHtml(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isSafeUrl(url) {
  if (!url) return false;
  const s = String(url).trim();
  return /^(https?:\/\/|\.\/|\/)/i.test(s);
}

function showToast(msg, isError = false) {
  const wrap = $('toast-container');
  const el = document.createElement('div');
  el.className = `toast${isError ? ' error' : ''}`;
  el.textContent = msg;
  wrap.appendChild(el);
  setTimeout(() => el.remove(), 3000);
}

function applyTheme(theme) {
  state.theme = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', state.theme);
  localStorage.setItem('sharmin_theme', state.theme);
  $('theme-toggle-btn').textContent = state.theme === 'dark' ? 'Light mode' : 'Dark mode';
}

function applyAccentColor(hex) {
  if (!/^#[0-9a-fA-F]{6}$/.test(hex || '')) return;
  document.documentElement.style.setProperty('--accent', hex);
  document.documentElement.style.setProperty('--accent-hover', hex);
  document.documentElement.style.setProperty('--accent-soft', `color-mix(in srgb, ${hex} 13%, transparent)`);
}

function openConfirm(title, message, onConfirm) {
  $('confirm-title').textContent = title;
  $('confirm-message').textContent = message;
  state.confirmCallback = onConfirm;
  $('confirm-modal').classList.remove('hidden');
}

function isUserAdmin(user) {
  return Boolean(
    user &&
      user.emailVerified &&
      typeof user.email === 'string' &&
      user.email.toLowerCase() === ADMIN_EMAIL,
  );
}

function formatDate(ts) {
  if (!ts) return '';
  const d = ts.toDate ? ts.toDate() : new Date(ts);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
}

/* ─── Load Public Portfolio Data from Firestore ─────────────────────── */
async function loadPublicPortfolio() {
  try {
    const siteSnap = await getDoc(doc(db, 'portfolioSite', 'profile'));
    if (siteSnap.exists()) {
      state.site = { ...DEFAULT_SITE, ...siteSnap.data() };
      state.hasRemoteSite = true;
    } else {
      state.site = { ...DEFAULT_SITE };
      state.hasRemoteSite = false;
    }
  } catch (err) {
    console.warn('Site profile read fallback:', err);
  }

  try {
    const projSnap = await getDocs(query(collection(db, 'portfolioProjects'), limit(50)));
    if (!projSnap.empty) {
      state.projects = projSnap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));
      state.hasRemoteProjects = true;
    } else {
      state.projects = [...DEFAULT_PROJECTS];
      state.hasRemoteProjects = false;
    }
  } catch (err) {
    console.warn('Projects read fallback:', err);
  }

  try {
    const skillSnap = await getDocs(query(collection(db, 'portfolioSkills'), limit(60)));
    if (!skillSnap.empty) {
      state.skills = skillSnap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));
    }
  } catch (err) {
    console.warn('Skills read fallback:', err);
  }

  try {
    const tlSnap = await getDocs(query(collection(db, 'portfolioTimeline'), limit(40)));
    if (!tlSnap.empty) {
      state.timeline = tlSnap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));
    }
  } catch (err) {
    console.warn('Timeline read fallback:', err);
  }

  try {
    const certSnap = await getDocs(query(collection(db, 'portfolioCertificates'), limit(40)));
    if (!certSnap.empty) {
      state.certs = certSnap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));
    }
  } catch (err) {
    console.warn('Certificates read fallback:', err);
  }

  renderPortfolio();
}

/* ─── Render Public Portfolio ───────────────────────────────────────── */
function renderPortfolio() {
  const s = state.site;
  applyAccentColor(s.accentColor || '#0f766e');

  document.title = `${s.fullName} — Personal Portfolio`;
  $('nav-brand').textContent = s.brandMark || s.fullName;
  $('hero-tagline').textContent = s.tagline;
  $('hero-headline').textContent = s.heroHeadline;
  $('hero-bio').textContent = s.heroBio;

  const heroImg = $('hero-image');
  const heroFallback = $('hero-img-fallback');
  if (isSafeUrl(s.heroImageUrl)) {
    heroImg.src = s.heroImageUrl;
    heroImg.alt = `Portrait of ${s.fullName}`;
    heroImg.classList.remove('hidden');
    heroFallback.classList.add('hidden');
    heroImg.onerror = () => {
      heroImg.classList.add('hidden');
      heroFallback.textContent = (s.fullName || 'SA').split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
      heroFallback.classList.remove('hidden');
    };
  } else {
    heroImg.classList.add('hidden');
    heroFallback.classList.remove('hidden');
  }

  $('stat-1-value').textContent = s.stat1Value;
  $('stat-1-label').textContent = s.stat1Label;
  $('stat-2-value').textContent = s.stat2Value;
  $('stat-2-label').textContent = s.stat2Label;
  $('stat-3-value').textContent = s.stat3Value;
  $('stat-3-label').textContent = s.stat3Label;

  $('about-heading').textContent = s.aboutHeading;
  $('about-meta').textContent = [s.location, s.availability].filter(Boolean).join(' · ');
  $('about-bio').textContent = s.aboutBio;

  $('about-email-link').textContent = s.email || '—';
  $('about-email-link').href = s.email ? `mailto:${s.email}` : '#contact';
  $('about-location').textContent = s.location || '—';
  $('about-availability').textContent = s.availability || '—';

  const resumeLink = $('about-resume-link');
  if (isSafeUrl(s.resumeUrl)) {
    resumeLink.textContent = 'View Resume →';
    resumeLink.href = s.resumeUrl;
    resumeLink.target = '_blank';
    resumeLink.rel = 'noopener noreferrer';
  } else {
    resumeLink.textContent = 'Request CV';
    resumeLink.href = '#contact';
    resumeLink.removeAttribute('target');
  }

  $('contact-email').textContent = s.email;
  $('contact-email').href = s.email ? `mailto:${s.email}` : '#contact';
  $('contact-phone').textContent = s.phone || '';
  $('contact-phone').classList.toggle('hidden', !s.phone);
  $('contact-location').textContent = s.location || '';

  const socials = [
    { label: 'GitHub', url: s.socialGithub },
    { label: 'LinkedIn', url: s.socialLinkedin },
    { label: 'Facebook', url: s.socialFacebook },
    { label: 'Instagram', url: s.socialInstagram },
    { label: 'Behance', url: s.socialBehance },
  ].filter((x) => isSafeUrl(x.url));

  $('social-links').innerHTML = socials
    .map(
      (item) =>
        `<a href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.label)} ↗</a>`,
    )
    .join('');

  $('footer-copy').textContent = `© ${new Date().getFullYear()} ${s.fullName}. All rights reserved.`;

  renderProjects();
  renderSkills();
  renderTimeline();
  renderCertificates();
}

function renderProjects() {
  const categories = ['All', ...new Set(state.projects.map((p) => p.category).filter(Boolean))];
  if (!categories.includes(state.activeCategory)) state.activeCategory = 'All';

  $('project-filters').innerHTML = categories
    .map(
      (cat) =>
        `<button type="button" class="filter-btn${cat === state.activeCategory ? ' active' : ''}" data-filter-cat="${escapeHtml(cat)}">${escapeHtml(cat)}</button>`,
    )
    .join('');

  const visible = state.projects.filter(
    (p) => state.activeCategory === 'All' || p.category === state.activeCategory,
  );

  if (visible.length === 0) {
    $('projects-grid').innerHTML = `<p class="meta-line">No projects added in this category yet.</p>`;
    return;
  }

  $('projects-grid').innerHTML = visible
    .map((p, idx) => {
      const isFeatured = p.featured && idx === 0 && state.activeCategory === 'All';
      const meta = [p.category, p.year].filter(Boolean).join(' · ');
      return `
        <button type="button" class="project-card${isFeatured ? ' featured' : ''}" data-open-project="${escapeHtml(p.id)}">
          <div class="project-thumb">
            ${
              isSafeUrl(p.imageUrl)
                ? `<img src="${escapeHtml(p.imageUrl)}" alt="${escapeHtml(p.title)}" referrerpolicy="no-referrer" />`
                : `<div class="img-fallback">${escapeHtml(p.title.slice(0, 2).toUpperCase())}</div>`
            }
          </div>
          <div class="project-info">
            <span class="meta-line">${escapeHtml(meta)}</span>
            <h3>${escapeHtml(p.title)}</h3>
            <p class="project-summary">${escapeHtml(p.summary)}</p>
            <span class="project-cta">View project →</span>
          </div>
        </button>`;
    })
    .join('');
}

function renderSkills() {
  const groups = new Map();
  state.skills.forEach((sk) => {
    const key = sk.category || 'General';
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(sk);
  });

  if (groups.size === 0) {
    $('skills-grid').innerHTML = `<p class="meta-line">Skills can be added inside Admin Studio.</p>`;
    return;
  }

  $('skills-grid').innerHTML = [...groups.entries()]
    .map(
      ([cat, items]) => `
        <div class="skill-group">
          <h3>${escapeHtml(cat)}</h3>
          ${items
            .map(
              (sk) => `
                <div class="skill-row">
                  <div class="skill-row-head">
                    <span>${escapeHtml(sk.name)}</span>
                    <span class="tabular-nums">${Math.max(0, Math.min(100, Number(sk.level) || 0))}%</span>
                  </div>
                  <div class="skill-bar">
                    <div class="skill-bar-fill" style="width:${Math.max(0, Math.min(100, Number(sk.level) || 0))}%"></div>
                  </div>
                </div>`,
            )
            .join('')}
        </div>`,
    )
    .join('');
}

function renderTimeline() {
  const exp = state.timeline.filter((t) => t.type === 'experience');
  const edu = state.timeline.filter((t) => t.type === 'education');

  const renderItem = (item) => `
    <article class="timeline-item">
      <span class="timeline-period tabular-nums">${escapeHtml(item.period)}</span>
      <h3>${escapeHtml(item.title)}</h3>
      <span class="timeline-org">${escapeHtml(item.organization)}</span>
      ${item.description ? `<p class="timeline-desc">${escapeHtml(item.description)}</p>` : ''}
    </article>`;

  $('experience-list').innerHTML = exp.length ? exp.map(renderItem).join('') : `<p class="meta-line" style="margin-top:20px">Add experience entries in Admin Studio.</p>`;
  $('education-list').innerHTML = edu.length ? edu.map(renderItem).join('') : `<p class="meta-line" style="margin-top:20px">Add education entries in Admin Studio.</p>`;
}

function renderCertificates() {
  if (state.certs.length === 0) {
    $('certs-grid').innerHTML = `<p class="meta-line">Add certificates in Admin Studio.</p>`;
    return;
  }
  $('certs-grid').innerHTML = state.certs
    .map(
      (c) => `
        <article class="cert-card">
          <span class="meta-line tabular-nums">${escapeHtml(c.year || '')}</span>
          <strong>${escapeHtml(c.title)}</strong>
          <span class="meta-line">${escapeHtml(c.issuer)}</span>
          ${
            isSafeUrl(c.credentialUrl)
              ? `<a href="${escapeHtml(c.credentialUrl)}" target="_blank" rel="noopener noreferrer">View credential ↗</a>`
              : ''
          }
        </article>`,
    )
    .join('');
}

/* ─── Project Lightbox ──────────────────────────────────────────────── */
function openProjectModal(projectId) {
  const p = state.projects.find((x) => x.id === projectId);
  if (!p) return;
  const img = $('proj-modal-img');
  img.src = isSafeUrl(p.imageUrl) ? p.imageUrl : '';
  img.alt = p.title;
  $('proj-modal-meta').textContent = [p.category, p.year].filter(Boolean).join(' · ');
  $('proj-modal-title').textContent = p.title;
  $('proj-modal-desc').textContent = p.description || p.summary;
  $('proj-modal-tools').textContent = p.tools ? `Tools: ${p.tools}` : '';

  const liveBtn = $('proj-modal-live');
  const repoBtn = $('proj-modal-repo');
  if (isSafeUrl(p.liveUrl)) {
    liveBtn.href = p.liveUrl;
    liveBtn.classList.remove('hidden');
  } else {
    liveBtn.classList.add('hidden');
  }
  if (isSafeUrl(p.repoUrl)) {
    repoBtn.href = p.repoUrl;
    repoBtn.classList.remove('hidden');
  } else {
    repoBtn.classList.add('hidden');
  }
  $('project-modal').classList.remove('hidden');
}

/* ─── Contact Form Submission ───────────────────────────────────────── */
async function handleContactSubmit(e) {
  e.preventDefault();
  const statusEl = $('contact-status');
  const btn = $('contact-submit-btn');
  const name = $('c-name').value.trim().slice(0, 80);
  const email = $('c-email').value.trim().slice(0, 160);
  const subject = $('c-subject').value.trim().slice(0, 120);
  const message = $('c-message').value.trim().slice(0, 2000);

  if (!name || !email || !subject || !message) return;

  btn.disabled = true;
  statusEl.classList.add('hidden');

  try {
    await addDoc(collection(db, 'portfolioMessages'), {
      name,
      email,
      subject,
      message,
      read: false,
      createdAt: serverTimestamp(),
    });
    e.target.reset();
    statusEl.textContent = 'Thank you! Your message has been sent.';
    statusEl.classList.remove('hidden', 'error');
    showToast('Message sent successfully');
  } catch (err) {
    statusEl.textContent = 'Could not send message right now. Please check your email and try again.';
    statusEl.classList.remove('hidden');
    statusEl.classList.add('error');
    handleFirestoreError(err, OperationType.CREATE, 'portfolioMessages');
  } finally {
    btn.disabled = false;
  }
}

/* ─── Admin Studio Logic ────────────────────────────────────────────── */
function openAdminStudio() {
  $('admin-overlay').classList.remove('hidden');
  $('mobile-nav').classList.add('hidden');
  syncAdminAuthView();
}

function closeAdminStudio() {
  $('admin-overlay').classList.add('hidden');
}

function syncAdminAuthView() {
  const gate = $('admin-auth-gate');
  const denied = $('admin-denied-gate');
  const ws = $('admin-workspace');
  const signOutBtn = $('admin-signout-btn');
  const userLabel = $('admin-user-label');

  if (!state.user) {
    gate.classList.remove('hidden');
    denied.classList.add('hidden');
    ws.classList.add('hidden');
    signOutBtn.classList.add('hidden');
    userLabel.textContent = 'Manage every section live via Firebase';
    return;
  }

  signOutBtn.classList.remove('hidden');
  userLabel.textContent = `Signed in as ${state.user.email}`;

  if (!state.isAdmin) {
    gate.classList.add('hidden');
    denied.classList.remove('hidden');
    ws.classList.add('hidden');
    $('admin-denied-text').textContent = `Signed in as ${state.user.email}. Only the site owner (${ADMIN_EMAIL}) can edit this portfolio.`;
    return;
  }

  gate.classList.add('hidden');
  denied.classList.add('hidden');
  ws.classList.remove('hidden');
  $('admin-seed-bar').classList.toggle('hidden', state.hasRemoteSite && state.hasRemoteProjects);
  renderAdminTab();
}

function startAdminInboxListener() {
  if (state.inboxUnsub) state.inboxUnsub();
  state.inboxUnsub = onSnapshot(
    query(collection(db, 'portfolioMessages'), orderBy('createdAt', 'desc'), limit(60)),
    (snap) => {
      state.messages = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      const unread = state.messages.filter((m) => !m.read).length;
      $('admin-unread-count').textContent = unread > 0 ? `(${unread})` : '';
      if (state.adminTab === 'inbox' && !$('admin-overlay').classList.contains('hidden')) {
        renderAdminTab();
      }
    },
    (err) => console.warn('Inbox listener error:', err),
  );
}

async function seedStarterContent() {
  const btn = $('seed-starter-btn');
  btn.disabled = true;
  try {
    const batch = writeBatch(db);
    const now = serverTimestamp();

    batch.set(doc(db, 'portfolioSite', 'profile'), { ...DEFAULT_SITE, updatedAt: now });
    DEFAULT_PROJECTS.forEach((p) => {
      const { id, ...rest } = p;
      batch.set(doc(db, 'portfolioProjects', id), { ...rest, createdAt: now, updatedAt: now });
    });
    DEFAULT_SKILLS.forEach((sk) => {
      const { id, ...rest } = sk;
      batch.set(doc(db, 'portfolioSkills', id), { ...rest, updatedAt: now });
    });
    DEFAULT_TIMELINE.forEach((tl) => {
      const { id, ...rest } = tl;
      batch.set(doc(db, 'portfolioTimeline', id), { ...rest, updatedAt: now });
    });
    DEFAULT_CERTS.forEach((ct) => {
      const { id, ...rest } = ct;
      batch.set(doc(db, 'portfolioCertificates', id), { ...rest, updatedAt: now });
    });

    await batch.commit();
    showToast('Starter content saved to Firebase');
    await loadPublicPortfolio();
    syncAdminAuthView();
  } catch (err) {
    showToast('Failed to load starter content.', true);
    handleFirestoreError(err, OperationType.WRITE, 'seedStarterContent');
  } finally {
    btn.disabled = false;
  }
}

function renderAdminTab() {
  document.querySelectorAll('.admin-tab').forEach((t) => {
    t.classList.toggle('active', t.dataset.adminTab === state.adminTab);
  });

  const body = $('admin-body');
  if (state.adminTab === 'profile') {
    renderAdminProfile(body);
  } else if (state.adminTab === 'projects') {
    renderAdminProjects(body);
  } else if (state.adminTab === 'skills') {
    renderAdminSkills(body);
  } else if (state.adminTab === 'timeline') {
    renderAdminTimeline(body);
  } else if (state.adminTab === 'certs') {
    renderAdminCerts(body);
  } else if (state.adminTab === 'inbox') {
    renderAdminInbox(body);
  }
}

function renderAdminProfile(body) {
  const s = state.site;
  body.innerHTML = `
    <form id="admin-profile-form" class="admin-form">
      <div class="field-row">
        <div class="field-group">
          <label>Full Name</label>
          <input name="fullName" maxlength="80" value="${escapeHtml(s.fullName)}" required />
        </div>
        <div class="field-group">
          <label>Top Bar Brand Mark</label>
          <input name="brandMark" maxlength="30" value="${escapeHtml(s.brandMark)}" required />
        </div>
      </div>

      <div class="field-group">
        <label>Hero Tagline</label>
        <input name="tagline" maxlength="160" value="${escapeHtml(s.tagline)}" />
      </div>

      <div class="field-group">
        <label>Hero Headline</label>
        <input name="heroHeadline" maxlength="140" value="${escapeHtml(s.heroHeadline)}" required />
      </div>

      <div class="field-group">
        <label>Hero Intro</label>
        <textarea name="heroBio" rows="3" maxlength="600">${escapeHtml(s.heroBio)}</textarea>
      </div>

      <div class="field-group">
        <label>Portrait Image URL (https:// or relative path)</label>
        <input id="admin-hero-img-input" name="heroImageUrl" maxlength="500" value="${escapeHtml(s.heroImageUrl)}" />
        <div class="preset-img-row">
          ${PRESET_IMAGES.map((img) => `<button type="button" class="btn btn-outline btn-sm" data-set-hero-img="${escapeHtml(img.url)}">${escapeHtml(img.label)}</button>`).join('')}
        </div>
      </div>

      <div class="field-group">
        <label>Accent Color</label>
        <input type="hidden" id="admin-accent-input" name="accentColor" value="${escapeHtml(s.accentColor || '#0f766e')}" />
        <div class="swatch-row">
          ${ACCENT_SWATCHES.map(
            (c) => `<button type="button" class="swatch-btn${c === s.accentColor ? ' active' : ''}" data-pick-accent="${c}" style="background:${c}"></button>`,
          ).join('')}
        </div>
      </div>

      <div class="field-row">
        <div class="field-group"><label>Stat 1 Value</label><input name="stat1Value" maxlength="24" value="${escapeHtml(s.stat1Value)}" /></div>
        <div class="field-group"><label>Stat 1 Label</label><input name="stat1Label" maxlength="40" value="${escapeHtml(s.stat1Label)}" /></div>
      </div>
      <div class="field-row">
        <div class="field-group"><label>Stat 2 Value</label><input name="stat2Value" maxlength="24" value="${escapeHtml(s.stat2Value)}" /></div>
        <div class="field-group"><label>Stat 2 Label</label><input name="stat2Label" maxlength="40" value="${escapeHtml(s.stat2Label)}" /></div>
      </div>
      <div class="field-row">
        <div class="field-group"><label>Stat 3 Value</label><input name="stat3Value" maxlength="24" value="${escapeHtml(s.stat3Value)}" /></div>
        <div class="field-group"><label>Stat 3 Label</label><input name="stat3Label" maxlength="40" value="${escapeHtml(s.stat3Label)}" /></div>
      </div>

      <div class="field-group">
        <label>About Heading</label>
        <input name="aboutHeading" maxlength="120" value="${escapeHtml(s.aboutHeading)}" />
      </div>

      <div class="field-group">
        <label>About Bio</label>
        <textarea name="aboutBio" rows="4" maxlength="1500">${escapeHtml(s.aboutBio)}</textarea>
      </div>

      <div class="field-row">
        <div class="field-group"><label>Location</label><input name="location" maxlength="80" value="${escapeHtml(s.location)}" /></div>
        <div class="field-group"><label>Availability</label><input name="availability" maxlength="80" value="${escapeHtml(s.availability)}" /></div>
      </div>

      <div class="field-row">
        <div class="field-group"><label>Public Email</label><input name="email" maxlength="160" value="${escapeHtml(s.email)}" /></div>
        <div class="field-group"><label>Phone (optional)</label><input name="phone" maxlength="40" value="${escapeHtml(s.phone)}" /></div>
      </div>

      <div class="field-group"><label>Resume / CV URL (optional)</label><input name="resumeUrl" maxlength="500" value="${escapeHtml(s.resumeUrl)}" placeholder="https://..." /></div>

      <div class="field-row">
        <div class="field-group"><label>GitHub URL</label><input name="socialGithub" maxlength="300" value="${escapeHtml(s.socialGithub)}" /></div>
        <div class="field-group"><label>LinkedIn URL</label><input name="socialLinkedin" maxlength="300" value="${escapeHtml(s.socialLinkedin)}" /></div>
      </div>
      <div class="field-row">
        <div class="field-group"><label>Facebook URL</label><input name="socialFacebook" maxlength="300" value="${escapeHtml(s.socialFacebook)}" /></div>
        <div class="field-group"><label>Instagram URL</label><input name="socialInstagram" maxlength="300" value="${escapeHtml(s.socialInstagram)}" /></div>
      </div>
      <div class="field-group"><label>Behance / Portfolio Link</label><input name="socialBehance" maxlength="300" value="${escapeHtml(s.socialBehance)}" /></div>

      <button type="submit" class="btn btn-primary">Save Profile Changes</button>
    </form>`;

  body.querySelectorAll('[data-set-hero-img]').forEach((b) => {
    b.addEventListener('click', () => {
      $('admin-hero-img-input').value = b.dataset.setHeroImg;
    });
  });

  body.querySelectorAll('[data-pick-accent]').forEach((b) => {
    b.addEventListener('click', () => {
      const hex = b.dataset.pickAccent;
      $('admin-accent-input').value = hex;
      body.querySelectorAll('[data-pick-accent]').forEach((x) => x.classList.toggle('active', x === b));
      applyAccentColor(hex);
    });
  });

  $('admin-profile-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const payload = {
      fullName: String(fd.get('fullName') || '').trim().slice(0, 80),
      brandMark: String(fd.get('brandMark') || '').trim().slice(0, 30),
      tagline: String(fd.get('tagline') || '').trim().slice(0, 160),
      heroHeadline: String(fd.get('heroHeadline') || '').trim().slice(0, 140),
      heroBio: String(fd.get('heroBio') || '').trim().slice(0, 600),
      heroImageUrl: String(fd.get('heroImageUrl') || '').trim().slice(0, 500),
      aboutHeading: String(fd.get('aboutHeading') || '').trim().slice(0, 120),
      aboutBio: String(fd.get('aboutBio') || '').trim().slice(0, 1500),
      location: String(fd.get('location') || '').trim().slice(0, 80),
      availability: String(fd.get('availability') || '').trim().slice(0, 80),
      email: String(fd.get('email') || '').trim().slice(0, 160),
      phone: String(fd.get('phone') || '').trim().slice(0, 40),
      resumeUrl: String(fd.get('resumeUrl') || '').trim().slice(0, 500),
      stat1Value: String(fd.get('stat1Value') || '').trim().slice(0, 24),
      stat1Label: String(fd.get('stat1Label') || '').trim().slice(0, 40),
      stat2Value: String(fd.get('stat2Value') || '').trim().slice(0, 24),
      stat2Label: String(fd.get('stat2Label') || '').trim().slice(0, 40),
      stat3Value: String(fd.get('stat3Value') || '').trim().slice(0, 24),
      stat3Label: String(fd.get('stat3Label') || '').trim().slice(0, 40),
      socialGithub: String(fd.get('socialGithub') || '').trim().slice(0, 300),
      socialLinkedin: String(fd.get('socialLinkedin') || '').trim().slice(0, 300),
      socialFacebook: String(fd.get('socialFacebook') || '').trim().slice(0, 300),
      socialInstagram: String(fd.get('socialInstagram') || '').trim().slice(0, 300),
      socialBehance: String(fd.get('socialBehance') || '').trim().slice(0, 300),
      accentColor: String(fd.get('accentColor') || '#0f766e').trim(),
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, 'portfolioSite', 'profile'), payload);
      state.site = { ...state.site, ...payload };
      state.hasRemoteSite = true;
      renderPortfolio();
      showToast('Profile updated live');
    } catch (err) {
      showToast('Could not save profile.', true);
      handleFirestoreError(err, OperationType.WRITE, 'portfolioSite/profile');
    }
  });
}

function renderAdminProjects(body) {
  const editing = state.projects.find((p) => p.id === state.editingProjectId) || {
    title: '',
    category: 'Web Design',
    year: String(new Date().getFullYear()),
    tools: '',
    summary: '',
    description: '',
    imageUrl: PRESET_IMAGES[1].url,
    liveUrl: '',
    repoUrl: '',
    featured: false,
    sortOrder: state.projects.length + 1,
  };

  body.innerHTML = `
    <form id="admin-project-form" class="admin-card admin-form">
      <strong>${state.editingProjectId ? 'Edit Project' : 'Add New Project'}</strong>
      <div class="field-row">
        <div class="field-group"><label>Title</label><input name="title" maxlength="100" value="${escapeHtml(editing.title)}" required /></div>
        <div class="field-group"><label>Category</label><input name="category" maxlength="40" value="${escapeHtml(editing.category)}" required /></div>
      </div>
      <div class="field-row">
        <div class="field-group"><label>Year</label><input name="year" maxlength="16" value="${escapeHtml(editing.year)}" /></div>
        <div class="field-group"><label>Sort Order</label><input name="sortOrder" type="number" min="0" max="10000" value="${Number(editing.sortOrder ?? 1)}" /></div>
      </div>
      <div class="field-group"><label>Tools / Tech (comma separated)</label><input name="tools" maxlength="160" value="${escapeHtml(editing.tools)}" placeholder="HTML, CSS, JavaScript" /></div>
      <div class="field-group">
        <label>Image URL</label>
        <input id="admin-proj-img" name="imageUrl" maxlength="500" value="${escapeHtml(editing.imageUrl)}" />
        <div class="preset-img-row">
          ${PRESET_IMAGES.map((img) => `<button type="button" class="btn btn-outline btn-sm" data-set-proj-img="${escapeHtml(img.url)}">${escapeHtml(img.label)}</button>`).join('')}
        </div>
      </div>
      <div class="field-group"><label>Short Summary</label><textarea name="summary" rows="2" maxlength="400">${escapeHtml(editing.summary)}</textarea></div>
      <div class="field-group"><label>Full Description</label><textarea name="description" rows="3" maxlength="2000">${escapeHtml(editing.description)}</textarea></div>
      <div class="field-row">
        <div class="field-group"><label>Live URL (optional)</label><input name="liveUrl" maxlength="500" value="${escapeHtml(editing.liveUrl)}" /></div>
        <div class="field-group"><label>Repo URL (optional)</label><input name="repoUrl" maxlength="500" value="${escapeHtml(editing.repoUrl)}" /></div>
      </div>
      <label style="display:flex;align-items:center;gap:8px;font-size:13.5px;cursor:pointer;">
        <input type="checkbox" name="featured" ${editing.featured ? 'checked' : ''} /> Featured wide card
      </label>
      <div class="lightbox-actions">
        <button type="submit" class="btn btn-primary btn-sm">${state.editingProjectId ? 'Update Project' : 'Add Project'}</button>
        ${state.editingProjectId ? `<button type="button" id="cancel-proj-edit" class="btn btn-outline btn-sm">Cancel</button>` : ''}
      </div>
    </form>

    <div class="admin-form">
      ${state.projects
        .map(
          (p) => `
          <div class="admin-card">
            <div class="admin-card-head">
              <div>
                <strong>${escapeHtml(p.title)}</strong>
                <div class="meta-line">${escapeHtml([p.category, p.year, p.featured ? 'Featured' : ''].filter(Boolean).join(' · '))}</div>
              </div>
              <div class="admin-card-actions">
                <button type="button" class="btn btn-outline btn-sm" data-edit-proj="${escapeHtml(p.id)}">Edit</button>
                <button type="button" class="btn btn-danger-soft btn-sm" data-del-proj="${escapeHtml(p.id)}">Delete</button>
              </div>
            </div>
          </div>`,
        )
        .join('')}
    </div>`;

  body.querySelectorAll('[data-set-proj-img]').forEach((b) => {
    b.addEventListener('click', () => { $('admin-proj-img').value = b.dataset.setProjImg; });
  });
  $('cancel-proj-edit')?.addEventListener('click', () => { state.editingProjectId = null; renderAdminTab(); });

  $('admin-project-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const now = serverTimestamp();
    const data = {
      title: String(fd.get('title') || '').trim().slice(0, 100),
      category: String(fd.get('category') || 'Work').trim().slice(0, 40),
      year: String(fd.get('year') || '').trim().slice(0, 16),
      tools: String(fd.get('tools') || '').trim().slice(0, 160),
      summary: String(fd.get('summary') || '').trim().slice(0, 400),
      description: String(fd.get('description') || '').trim().slice(0, 2000),
      imageUrl: String(fd.get('imageUrl') || '').trim().slice(0, 500),
      liveUrl: String(fd.get('liveUrl') || '').trim().slice(0, 500),
      repoUrl: String(fd.get('repoUrl') || '').trim().slice(0, 500),
      featured: fd.get('featured') === 'on',
      sortOrder: Math.max(0, Math.min(10000, Number(fd.get('sortOrder') || 1))),
      updatedAt: now,
    };

    try {
      if (state.editingProjectId && state.hasRemoteProjects) {
        const orig = state.projects.find((x) => x.id === state.editingProjectId);
        await updateDoc(doc(db, 'portfolioProjects', state.editingProjectId), {
          ...data,
          createdAt: orig?.createdAt || now,
        });
        showToast('Project updated');
      } else {
        await addDoc(collection(db, 'portfolioProjects'), { ...data, createdAt: now });
        showToast('Project added');
      }
      state.editingProjectId = null;
      await loadPublicPortfolio();
      renderAdminTab();
    } catch (err) {
      showToast('Failed to save project.', true);
      handleFirestoreError(err, OperationType.WRITE, 'portfolioProjects');
    }
  });

  body.querySelectorAll('[data-edit-proj]').forEach((b) => {
    b.addEventListener('click', () => { state.editingProjectId = b.dataset.editProj; renderAdminTab(); });
  });
  body.querySelectorAll('[data-del-proj]').forEach((b) => {
    b.addEventListener('click', () => {
      openConfirm('Delete project', 'Remove this project from your live portfolio?', async () => {
        try {
          await deleteDoc(doc(db, 'portfolioProjects', b.dataset.delProj));
          showToast('Project deleted');
          await loadPublicPortfolio();
          renderAdminTab();
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `portfolioProjects/${b.dataset.delProj}`);
        }
      });
    });
  });
}

function renderAdminSkills(body) {
  const editing = state.skills.find((x) => x.id === state.editingSkillId) || {
    name: '',
    category: 'Development',
    level: 85,
    sortOrder: state.skills.length + 1,
  };

  body.innerHTML = `
    <form id="admin-skill-form" class="admin-card admin-form">
      <strong>${state.editingSkillId ? 'Edit Skill' : 'Add New Skill'}</strong>
      <div class="field-row">
        <div class="field-group"><label>Skill Name</label><input name="name" maxlength="60" value="${escapeHtml(editing.name)}" required /></div>
        <div class="field-group"><label>Category</label><input name="category" maxlength="40" value="${escapeHtml(editing.category)}" required /></div>
      </div>
      <div class="field-row">
        <div class="field-group"><label>Proficiency (0–100%)</label><input name="level" type="number" min="0" max="100" value="${Number(editing.level)}" required /></div>
        <div class="field-group"><label>Sort Order</label><input name="sortOrder" type="number" min="0" max="10000" value="${Number(editing.sortOrder ?? 1)}" /></div>
      </div>
      <div class="lightbox-actions">
        <button type="submit" class="btn btn-primary btn-sm">${state.editingSkillId ? 'Update Skill' : 'Add Skill'}</button>
        ${state.editingSkillId ? `<button type="button" id="cancel-skill-edit" class="btn btn-outline btn-sm">Cancel</button>` : ''}
      </div>
    </form>

    <div class="admin-form">
      ${state.skills
        .map(
          (sk) => `
          <div class="admin-card">
            <div class="admin-card-head">
              <div>
                <strong>${escapeHtml(sk.name)}</strong>
                <div class="meta-line tabular-nums">${escapeHtml(sk.category)} · ${sk.level}%</div>
              </div>
              <div class="admin-card-actions">
                <button type="button" class="btn btn-outline btn-sm" data-edit-skill="${escapeHtml(sk.id)}">Edit</button>
                <button type="button" class="btn btn-danger-soft btn-sm" data-del-skill="${escapeHtml(sk.id)}">Delete</button>
              </div>
            </div>
          </div>`,
        )
        .join('')}
    </div>`;

  $('cancel-skill-edit')?.addEventListener('click', () => { state.editingSkillId = null; renderAdminTab(); });
  $('admin-skill-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const data = {
      name: String(fd.get('name') || '').trim().slice(0, 60),
      category: String(fd.get('category') || 'General').trim().slice(0, 40),
      level: Math.max(0, Math.min(100, Number(fd.get('level') || 80))),
      sortOrder: Math.max(0, Math.min(10000, Number(fd.get('sortOrder') || 1))),
      updatedAt: serverTimestamp(),
    };
    try {
      if (state.editingSkillId) {
        await setDoc(doc(db, 'portfolioSkills', state.editingSkillId), data);
        showToast('Skill updated');
      } else {
        await addDoc(collection(db, 'portfolioSkills'), data);
        showToast('Skill added');
      }
      state.editingSkillId = null;
      await loadPublicPortfolio();
      renderAdminTab();
    } catch (err) {
      showToast('Failed to save skill.', true);
      handleFirestoreError(err, OperationType.WRITE, 'portfolioSkills');
    }
  });
  body.querySelectorAll('[data-edit-skill]').forEach((b) => {
    b.addEventListener('click', () => { state.editingSkillId = b.dataset.editSkill; renderAdminTab(); });
  });
  body.querySelectorAll('[data-del-skill]').forEach((b) => {
    b.addEventListener('click', () => {
      openConfirm('Delete skill', 'Remove this skill?', async () => {
        try {
          await deleteDoc(doc(db, 'portfolioSkills', b.dataset.delSkill));
          showToast('Skill deleted');
          await loadPublicPortfolio();
          renderAdminTab();
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `portfolioSkills/${b.dataset.delSkill}`);
        }
      });
    });
  });
}

function renderAdminTimeline(body) {
  const editing = state.timeline.find((x) => x.id === state.editingTimelineId) || {
    type: 'experience',
    title: '',
    organization: '',
    period: '',
    description: '',
    sortOrder: state.timeline.length + 1,
  };

  body.innerHTML = `
    <form id="admin-tl-form" class="admin-card admin-form">
      <strong>${state.editingTimelineId ? 'Edit Entry' : 'Add Experience or Education'}</strong>
      <div class="field-row">
        <div class="field-group">
          <label>Section</label>
          <select name="type">
            <option value="experience" ${editing.type === 'experience' ? 'selected' : ''}>Experience</option>
            <option value="education" ${editing.type === 'education' ? 'selected' : ''}>Education</option>
          </select>
        </div>
        <div class="field-group"><label>Period</label><input name="period" maxlength="60" value="${escapeHtml(editing.period)}" placeholder="2023 — Present" required /></div>
      </div>
      <div class="field-row">
        <div class="field-group"><label>Role / Degree</label><input name="title" maxlength="100" value="${escapeHtml(editing.title)}" required /></div>
        <div class="field-group"><label>Company / Institution</label><input name="organization" maxlength="120" value="${escapeHtml(editing.organization)}" required /></div>
      </div>
      <div class="field-group"><label>Description</label><textarea name="description" rows="2" maxlength="500">${escapeHtml(editing.description)}</textarea></div>
      <div class="field-group"><label>Sort Order</label><input name="sortOrder" type="number" min="0" max="10000" value="${Number(editing.sortOrder ?? 1)}" /></div>
      <div class="lightbox-actions">
        <button type="submit" class="btn btn-primary btn-sm">${state.editingTimelineId ? 'Update Entry' : 'Add Entry'}</button>
        ${state.editingTimelineId ? `<button type="button" id="cancel-tl-edit" class="btn btn-outline btn-sm">Cancel</button>` : ''}
      </div>
    </form>

    <div class="admin-form">
      ${state.timeline
        .map(
          (tl) => `
          <div class="admin-card">
            <div class="admin-card-head">
              <div>
                <strong>${escapeHtml(tl.title)}</strong>
                <div class="meta-line">${escapeHtml(`${tl.type === 'education' ? 'Education' : 'Experience'} · ${tl.organization} · ${tl.period}`)}</div>
              </div>
              <div class="admin-card-actions">
                <button type="button" class="btn btn-outline btn-sm" data-edit-tl="${escapeHtml(tl.id)}">Edit</button>
                <button type="button" class="btn btn-danger-soft btn-sm" data-del-tl="${escapeHtml(tl.id)}">Delete</button>
              </div>
            </div>
          </div>`,
        )
        .join('')}
    </div>`;

  $('cancel-tl-edit')?.addEventListener('click', () => { state.editingTimelineId = null; renderAdminTab(); });
  $('admin-tl-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const data = {
      type: fd.get('type') === 'education' ? 'education' : 'experience',
      title: String(fd.get('title') || '').trim().slice(0, 100),
      organization: String(fd.get('organization') || '').trim().slice(0, 120),
      period: String(fd.get('period') || '').trim().slice(0, 60),
      description: String(fd.get('description') || '').trim().slice(0, 500),
      sortOrder: Math.max(0, Math.min(10000, Number(fd.get('sortOrder') || 1))),
      updatedAt: serverTimestamp(),
    };
    try {
      if (state.editingTimelineId) {
        await setDoc(doc(db, 'portfolioTimeline', state.editingTimelineId), data);
        showToast('Entry updated');
      } else {
        await addDoc(collection(db, 'portfolioTimeline'), data);
        showToast('Entry added');
      }
      state.editingTimelineId = null;
      await loadPublicPortfolio();
      renderAdminTab();
    } catch (err) {
      showToast('Failed to save entry.', true);
      handleFirestoreError(err, OperationType.WRITE, 'portfolioTimeline');
    }
  });
  body.querySelectorAll('[data-edit-tl]').forEach((b) => {
    b.addEventListener('click', () => { state.editingTimelineId = b.dataset.editTl; renderAdminTab(); });
  });
  body.querySelectorAll('[data-del-tl]').forEach((b) => {
    b.addEventListener('click', () => {
      openConfirm('Delete entry', 'Remove this resume item?', async () => {
        try {
          await deleteDoc(doc(db, 'portfolioTimeline', b.dataset.delTl));
          showToast('Entry deleted');
          await loadPublicPortfolio();
          renderAdminTab();
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `portfolioTimeline/${b.dataset.delTl}`);
        }
      });
    });
  });
}

function renderAdminCerts(body) {
  const editing = state.certs.find((x) => x.id === state.editingCertId) || {
    title: '',
    issuer: '',
    year: String(new Date().getFullYear()),
    credentialUrl: '',
    sortOrder: state.certs.length + 1,
  };

  body.innerHTML = `
    <form id="admin-cert-form" class="admin-card admin-form">
      <strong>${state.editingCertId ? 'Edit Certificate' : 'Add Certificate'}</strong>
      <div class="field-row">
        <div class="field-group"><label>Title</label><input name="title" maxlength="100" value="${escapeHtml(editing.title)}" required /></div>
        <div class="field-group"><label>Issuer</label><input name="issuer" maxlength="100" value="${escapeHtml(editing.issuer)}" required /></div>
      </div>
      <div class="field-row">
        <div class="field-group"><label>Year</label><input name="year" maxlength="16" value="${escapeHtml(editing.year)}" /></div>
        <div class="field-group"><label>Sort Order</label><input name="sortOrder" type="number" min="0" max="10000" value="${Number(editing.sortOrder ?? 1)}" /></div>
      </div>
      <div class="field-group"><label>Credential URL (optional)</label><input name="credentialUrl" maxlength="500" value="${escapeHtml(editing.credentialUrl)}" placeholder="https://..." /></div>
      <div class="lightbox-actions">
        <button type="submit" class="btn btn-primary btn-sm">${state.editingCertId ? 'Update Certificate' : 'Add Certificate'}</button>
        ${state.editingCertId ? `<button type="button" id="cancel-cert-edit" class="btn btn-outline btn-sm">Cancel</button>` : ''}
      </div>
    </form>

    <div class="admin-form">
      ${state.certs
        .map(
          (c) => `
          <div class="admin-card">
            <div class="admin-card-head">
              <div>
                <strong>${escapeHtml(c.title)}</strong>
                <div class="meta-line">${escapeHtml([c.issuer, c.year].filter(Boolean).join(' · '))}</div>
              </div>
              <div class="admin-card-actions">
                <button type="button" class="btn btn-outline btn-sm" data-edit-cert="${escapeHtml(c.id)}">Edit</button>
                <button type="button" class="btn btn-danger-soft btn-sm" data-del-cert="${escapeHtml(c.id)}">Delete</button>
              </div>
            </div>
          </div>`,
        )
        .join('')}
    </div>`;

  $('cancel-cert-edit')?.addEventListener('click', () => { state.editingCertId = null; renderAdminTab(); });
  $('admin-cert-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const data = {
      title: String(fd.get('title') || '').trim().slice(0, 100),
      issuer: String(fd.get('issuer') || '').trim().slice(0, 100),
      year: String(fd.get('year') || '').trim().slice(0, 16),
      credentialUrl: String(fd.get('credentialUrl') || '').trim().slice(0, 500),
      sortOrder: Math.max(0, Math.min(10000, Number(fd.get('sortOrder') || 1))),
      updatedAt: serverTimestamp(),
    };
    try {
      if (state.editingCertId) {
        await setDoc(doc(db, 'portfolioCertificates', state.editingCertId), data);
        showToast('Certificate updated');
      } else {
        await addDoc(collection(db, 'portfolioCertificates'), data);
        showToast('Certificate added');
      }
      state.editingCertId = null;
      await loadPublicPortfolio();
      renderAdminTab();
    } catch (err) {
      showToast('Failed to save certificate.', true);
      handleFirestoreError(err, OperationType.WRITE, 'portfolioCertificates');
    }
  });
  body.querySelectorAll('[data-edit-cert]').forEach((b) => {
    b.addEventListener('click', () => { state.editingCertId = b.dataset.editCert; renderAdminTab(); });
  });
  body.querySelectorAll('[data-del-cert]').forEach((b) => {
    b.addEventListener('click', () => {
      openConfirm('Delete certificate', 'Remove this certificate?', async () => {
        try {
          await deleteDoc(doc(db, 'portfolioCertificates', b.dataset.delCert));
          showToast('Certificate deleted');
          await loadPublicPortfolio();
          renderAdminTab();
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `portfolioCertificates/${b.dataset.delCert}`);
        }
      });
    });
  });
}

function renderAdminInbox(body) {
  if (state.messages.length === 0) {
    body.innerHTML = `<p class="meta-line">No visitor messages yet. Submissions from your Contact form will appear here live.</p>`;
    return;
  }

  body.innerHTML = state.messages
    .map(
      (m) => `
        <div class="admin-card${m.read ? '' : ' msg-unread'}">
          <div class="admin-card-head">
            <div>
              <strong>${escapeHtml(m.subject)}</strong>
              <div class="meta-line">${escapeHtml(m.name)} · ${escapeHtml(m.email)} · ${escapeHtml(formatDate(m.createdAt))}</div>
            </div>
            <div class="admin-card-actions">
              <button type="button" class="btn btn-outline btn-sm" data-toggle-msg-read="${escapeHtml(m.id)}">${m.read ? 'Mark unread' : 'Mark read'}</button>
              <button type="button" class="btn btn-danger-soft btn-sm" data-del-msg="${escapeHtml(m.id)}">Delete</button>
            </div>
          </div>
          <p style="font-size:14px;color:var(--text-secondary);white-space:pre-wrap;">${escapeHtml(m.message)}</p>
        </div>`,
    )
    .join('');

  body.querySelectorAll('[data-toggle-msg-read]').forEach((b) => {
    b.addEventListener('click', async () => {
      const m = state.messages.find((x) => x.id === b.dataset.toggleMsgRead);
      if (!m) return;
      try {
        await updateDoc(doc(db, 'portfolioMessages', m.id), { read: !m.read });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `portfolioMessages/${m.id}`);
      }
    });
  });
  body.querySelectorAll('[data-del-msg]').forEach((b) => {
    b.addEventListener('click', () => {
      openConfirm('Delete message', 'Delete this contact message permanently?', async () => {
        try {
          await deleteDoc(doc(db, 'portfolioMessages', b.dataset.delMsg));
          showToast('Message deleted');
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `portfolioMessages/${b.dataset.delMsg}`);
        }
      });
    });
  });
}

/* ─── Events ────────────────────────────────────────────────────────── */
function bindEvents() {
  $('theme-toggle-btn').addEventListener('click', () => {
    applyTheme(state.theme === 'dark' ? 'light' : 'dark');
  });

  $('mobile-menu-btn').addEventListener('click', () => {
    const nav = $('mobile-nav');
    const willOpen = nav.classList.contains('hidden');
    nav.classList.toggle('hidden', !willOpen);
    $('mobile-menu-btn').setAttribute('aria-expanded', String(willOpen));
  });

  $('mobile-nav').querySelectorAll('a').forEach((a) => {
    a.addEventListener('click', () => $('mobile-nav').classList.add('hidden'));
  });

  $('project-filters').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-filter-cat]');
    if (!btn) return;
    state.activeCategory = btn.dataset.filterCat;
    renderProjects();
  });

  $('projects-grid').addEventListener('click', (e) => {
    const card = e.target.closest('[data-open-project]');
    if (card) openProjectModal(card.dataset.openProject);
  });

  $('contact-form').addEventListener('submit', handleContactSubmit);

  // Admin open/close
  ['open-admin-header', 'open-admin-mobile', 'open-admin-footer'].forEach((id) => {
    $(id)?.addEventListener('click', openAdminStudio);
  });
  $('close-admin-btn').addEventListener('click', closeAdminStudio);
  $('admin-backdrop').addEventListener('click', closeAdminStudio);

  $('admin-google-btn').addEventListener('click', async () => {
    const errEl = $('admin-auth-error');
    errEl.classList.add('hidden');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      errEl.textContent = err?.code === 'auth/popup-closed-by-user'
        ? 'Sign-in closed. Please try again.'
        : 'Sign-in failed. Please try again.';
      errEl.classList.remove('hidden');
    }
  });

  ['admin-signout-btn', 'admin-switch-btn'].forEach((id) => {
    $(id).addEventListener('click', async () => {
      if (state.inboxUnsub) {
        state.inboxUnsub();
        state.inboxUnsub = null;
      }
      await signOut(auth);
    });
  });

  $('seed-starter-btn').addEventListener('click', seedStarterContent);

  document.querySelectorAll('.admin-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.adminTab = btn.dataset.adminTab;
      renderAdminTab();
    });
  });

  // Modals & Confirm
  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => $(btn.dataset.closeModal).classList.add('hidden'));
  });
  document.querySelectorAll('.modal-backdrop').forEach((bd) => {
    bd.addEventListener('click', (e) => {
      if (e.target === bd) bd.classList.add('hidden');
    });
  });
  $('confirm-ok-btn').addEventListener('click', async () => {
    const cb = state.confirmCallback;
    state.confirmCallback = null;
    $('confirm-modal').classList.add('hidden');
    if (cb) await cb();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      $('project-modal').classList.add('hidden');
      $('confirm-modal').classList.add('hidden');
      closeAdminStudio();
    }
  });
}

/* ─── Boot ──────────────────────────────────────────────────────────── */
async function init() {
  applyTheme(state.theme);
  bindEvents();
  renderPortfolio();

  let cfg;
  try {
    const res = await fetch('./firebase-applet-config.json');
    if (!res.ok) throw new Error('Missing Firebase config');
    cfg = await res.json();
  } catch {
    console.warn('Running in offline preview mode — missing firebase-applet-config.json');
    return;
  }

  app = initializeApp(cfg);
  auth = getAuth(app);
  db = getFirestore(app, cfg.firestoreDatabaseId);

  testConnection();
  loadPublicPortfolio();

  onAuthStateChanged(auth, (user) => {
    state.user = user;
    state.isAdmin = isUserAdmin(user);
    if (state.isAdmin) {
      startAdminInboxListener();
    } else if (state.inboxUnsub) {
      state.inboxUnsub();
      state.inboxUnsub = null;
      state.messages = [];
    }
    if (!$('admin-overlay').classList.contains('hidden')) {
      syncAdminAuthView();
    }
  });
}

init();
