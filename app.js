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
  onSnapshot,
  query,
  where,
  orderBy,
  limit,
  limitToLast,
  writeBatch,
  serverTimestamp,
} from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-firestore.js';

/* ─── Constants ─────────────────────────────────────────────────────── */
const ACCENT_COLORS = [
  '#0f766e',
  '#2563eb',
  '#7c3aed',
  '#be123c',
  '#d97706',
  '#0284c7',
  '#475569',
  '#059669',
];

const AVATAR_EMOJIS = ['😊', '🚀', '☕', '🎧', '🌙', '✨', '🎨', '📚', '🌿', '🐱', '🔥', '💬'];
const QUICK_REACTIONS = ['❤️', '😂', '👍', '😮', '😢', '🔥'];

const EMOJI_DATA = {
  Smileys: [
    '😀','😃','😄','😁','😆','😅','🤣','😂','🙂','🙃','😉','😊','😇','🥰','😍','🤩',
    '😘','😗','😚','😋','😛','😜','🤪','😝','🤑','🤗','🤭','🤫','🤔','🤐','🤨','😐',
    '😑','😶','😏','😒','🙄','😬','😌','😔','😪','🤤','😴','😷','🤒','🤕','🤢','🥳',
    '😎','🤓','🧐','😕','😟','🙁','😮','😯','😲','😳','🥺','😦','😢','😭','😱','😤',
  ],
  Gestures: [
    '👍','👎','👌','✌️','🤞','🤟','🤘','🤙','👈','👉','👆','👇','☝️','✋','🤚','🖐️',
    '👋','👏','🙌','👐','🤲','🤝','🙏','💪','🫂','🫶','❤️','🧡','💛','💚','💙','💜',
  ],
  Hearts: [
    '❤️','🩷','🧡','💛','💚','💙','🩵','💜','🤎','🖤','🤍','💔','❤️‍🔥','💕','💞','💓',
    '💗','💖','💘','💝','💟','💌','🌹','🌸','🌺','🌷','🌻','✨','💫','⭐','🌟','🎉',
  ],
  Fun: [
    '☕','🍵','🧋','🍕','🍔','🍟','🍰','🍩','🍫','🍿','🎮','🎧','🎵','🎸','🎬','📸',
    '📚','💻','🚀','🌙','☀️','🌈','⚡','🔥','💎','🎁','🎈','🏆','⚽','🏀','✈️','🏠',
  ],
};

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
      isAnonymous: auth?.currentUser?.isAnonymous ?? null,
      tenantId: auth?.currentUser?.tenantId || null,
      providerInfo:
        auth?.currentUser?.providerData?.map((p) => ({
          providerId: p.providerId,
          email: p.email,
        })) || [],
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
      showToast('Unable to reach database. Check your connection.', true);
    }
  }
}

/* ─── Application State ─────────────────────────────────────────────── */
const state = {
  user: null,
  myProfile: null,
  theme: localStorage.getItem('kotha_theme') || 'light',
  activeTab: 'chats', // 'chats' | 'friends' | 'requests' | 'discover'
  friendsSubfilter: 'all', // 'all' | 'blocked'
  searchQuery: '',

  profiles: new Map(), // uid -> publicProfile
  friendships: new Map(), // friendshipId -> doc
  friendIds: new Set(),
  incomingRequests: new Map(), // reqId -> doc
  outgoingRequests: new Map(), // reqId -> doc
  nicknames: new Map(), // targetUid -> nickname string
  blocks: new Set(), // targetUids I blocked
  blockedByActivePeer: false,

  conversations: new Map(), // convId -> doc
  activeConvId: null,
  activeMembers: new Map(), // uid -> member doc
  activeMessages: [],
  replyTo: null, // { id, text, senderId }

  drawerOpen: false,
  activeEmojiCategory: 'Smileys',
  profileAccentDraft: ACCENT_COLORS[0],
  profileAvatarTypeDraft: 'monogram',
  groupAccentDraft: ACCENT_COLORS[0],

  unsubs: [],
  convUnsubs: [],
  confirmCallback: null,
  nicknameTarget: null, // { mode: 'personal' | 'group', targetId, convId, label }
};

/* ─── DOM Helpers ───────────────────────────────────────────────────── */
const $ = (id) => document.getElementById(id);

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function showToast(message, isError = false) {
  const container = $('toast-container');
  const el = document.createElement('div');
  el.className = `toast${isError ? ' error' : ''}`;
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(6px)';
    setTimeout(() => el.remove(), 220);
  }, 2800);
}

function applyTheme(theme) {
  state.theme = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', state.theme);
  localStorage.setItem('kotha_theme', state.theme);
  const authToggle = $('auth-theme-toggle');
  if (authToggle) {
    authToggle.textContent = state.theme === 'dark' ? 'Light mode' : 'Dark mode';
  }
}

async function toggleTheme() {
  const next = state.theme === 'dark' ? 'light' : 'dark';
  applyTheme(next);
  if (state.user) {
    try {
      await updateDoc(doc(db, 'users', state.user.uid, 'private', 'account'), {
        theme: next,
        updatedAt: serverTimestamp(),
      });
    } catch {
      // Ignore if private doc not created yet
    }
  }
}

function openModal(id) {
  $(id)?.classList.remove('hidden');
}

function closeModal(id) {
  $(id)?.classList.add('hidden');
}

function openConfirm(title, message, okLabel, onConfirm) {
  $('confirm-title').textContent = title;
  $('confirm-message').textContent = message;
  $('confirm-ok-btn').textContent = okLabel || 'Confirm';
  state.confirmCallback = onConfirm;
  openModal('confirm-modal');
}

function sortedPair(a, b) {
  return a < b ? [a, b] : [b, a];
}

function dmConvId(a, b) {
  const [x, y] = sortedPair(a, b);
  return `dm_${x}_${y}`;
}

function sanitizeHandle(raw) {
  const cleaned = String(raw || '')
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 32);
  return cleaned.length >= 2 ? cleaned : 'user_' + Math.floor(Math.random() * 900 + 100);
}

function getInitials(name) {
  const parts = String(name || '?').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function isSafeHttpUrl(url) {
  return typeof url === 'string' && /^https?:\/\/.+/.test(url.trim());
}

function renderAvatarInto(el, profile, fallbackColor = '#0f766e', fallbackText = '?') {
  if (!el) return;
  const color = profile?.accentColor || fallbackColor;
  el.style.backgroundColor = color;
  el.innerHTML = '';

  if (profile?.avatarType === 'url' && isSafeHttpUrl(profile.avatarValue)) {
    const img = document.createElement('img');
    img.src = profile.avatarValue.trim();
    img.alt = profile.displayName || 'Avatar';
    img.referrerPolicy = 'no-referrer';
    img.onerror = () => {
      el.innerHTML = '';
      el.textContent = getInitials(profile.displayName || fallbackText);
    };
    el.appendChild(img);
    return;
  }

  if (profile?.avatarType === 'emoji' && profile.avatarValue) {
    el.textContent = profile.avatarValue;
    return;
  }

  el.textContent = getInitials(profile?.displayName || fallbackText);
}

function buildAvatarHtml(profile, sizeClass = 'avatar-md', groupConv = null) {
  if (groupConv && groupConv.type === 'group') {
    const bg = escapeHtml(groupConv.accentColor || '#0f766e');
    const icon = escapeHtml(groupConv.iconEmoji || '💬');
    return `<span class="avatar ${sizeClass}" style="background:${bg}">${icon}</span>`;
  }
  const bg = escapeHtml(profile?.accentColor || '#0f766e');
  if (profile?.avatarType === 'url' && isSafeHttpUrl(profile.avatarValue)) {
    return `<span class="avatar ${sizeClass}" style="background:${bg}"><img src="${escapeHtml(
      profile.avatarValue.trim(),
    )}" alt="${escapeHtml(profile.displayName || 'Avatar')}" referrerpolicy="no-referrer" /></span>`;
  }
  if (profile?.avatarType === 'emoji' && profile.avatarValue) {
    return `<span class="avatar ${sizeClass}" style="background:${bg}">${escapeHtml(profile.avatarValue)}</span>`;
  }
  return `<span class="avatar ${sizeClass}" style="background:${bg}">${escapeHtml(
    getInitials(profile?.displayName || '?'),
  )}</span>`;
}

function getOtherMemberId(conv) {
  if (!conv || conv.type !== 'dm' || !state.user) return null;
  return conv.memberIds.find((id) => id !== state.user.uid) || null;
}

function getDisplayName(uid, convId = null) {
  if (uid === state.user?.uid) {
    const groupNick = convId === state.activeConvId ? state.activeMembers.get(uid)?.groupNickname : '';
    if (groupNick) return groupNick;
    return state.myProfile?.displayName || 'You';
  }
  // If inside active group conversation, prefer group nickname, then personal nickname, then real display name
  if (convId && convId === state.activeConvId) {
    const conv = state.conversations.get(convId);
    if (conv?.type === 'group') {
      const gNick = state.activeMembers.get(uid)?.groupNickname;
      if (gNick) return gNick;
    }
  }
  const personalNick = state.nicknames.get(uid);
  if (personalNick) return personalNick;
  return state.profiles.get(uid)?.displayName || 'User';
}

function getRealName(uid) {
  if (uid === state.user?.uid) return state.myProfile?.displayName || 'You';
  return state.profiles.get(uid)?.displayName || 'User';
}

function formatTimeShort(ts) {
  if (!ts) return '';
  const d = ts.toDate ? ts.toDate() : new Date(ts);
  if (Number.isNaN(d.getTime())) return '';
  const now = new Date();
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  if (sameDay) {
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

function formatMessageTime(ts) {
  if (!ts) return 'Sending…';
  const d = ts.toDate ? ts.toDate() : new Date(ts);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatDateHeading(ts) {
  if (!ts) return 'Today';
  const d = ts.toDate ? ts.toDate() : new Date(ts);
  const now = new Date();
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  if (sameDay) return 'Today';
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (
    d.getFullYear() === yesterday.getFullYear() &&
    d.getMonth() === yesterday.getMonth() &&
    d.getDate() === yesterday.getDate()
  ) {
    return 'Yesterday';
  }
  return d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
}

function tsMillis(ts) {
  if (!ts) return Date.now();
  if (typeof ts.toMillis === 'function') return ts.toMillis();
  if (ts.seconds) return ts.seconds * 1000;
  return 0;
}

/* ─── Account Bootstrap ──────────────────────────────────────────────── */
async function ensureUserProfiles(user) {
  const pubRef = doc(db, 'publicProfiles', user.uid);
  const privRef = doc(db, 'users', user.uid, 'private', 'account');

  let pubSnap;
  try {
    pubSnap = await getDoc(pubRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `publicProfiles/${user.uid}`);
  }

  if (!pubSnap.exists()) {
    const baseName = (user.displayName || 'Kotha User').trim().slice(0, 60);
    const emailPrefix = (user.email || 'user').split('@')[0];
    const uniqueSuffix = user.uid.slice(0, 4).toLowerCase().replace(/[^a-z0-9]/g, '');
    const handle = sanitizeHandle(`${emailPrefix}_${uniqueSuffix}`);
    const hasPhoto = isSafeHttpUrl(user.photoURL);
    const newPub = {
      userId: user.uid,
      displayName: baseName,
      handle,
      bio: '',
      statusText: 'Available to chat',
      statusEmoji: '👋',
      avatarType: hasPhoto ? 'url' : 'monogram',
      avatarValue: hasPhoto ? user.photoURL.slice(0, 500) : '',
      accentColor: ACCENT_COLORS[0],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(pubRef, newPub);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `publicProfiles/${user.uid}`);
    }
    state.myProfile = { ...newPub, createdAt: new Date(), updatedAt: new Date() };
  } else {
    state.myProfile = pubSnap.data();
  }

  let privSnap;
  try {
    privSnap = await getDoc(privRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `users/${user.uid}/private/account`);
  }

  if (!privSnap.exists()) {
    try {
      await setDoc(privRef, {
        userId: user.uid,
        email: (user.email || '').slice(0, 200),
        theme: state.theme,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/private/account`);
    }
  } else {
    const savedTheme = privSnap.data()?.theme;
    if (savedTheme === 'light' || savedTheme === 'dark') {
      applyTheme(savedTheme);
    }
  }

  state.profiles.set(user.uid, state.myProfile);
  renderMyProfileUI();
}

/* ─── Real-Time Subscriptions ───────────────────────────────────────── */
function clearSubscriptions() {
  state.unsubs.forEach((fn) => fn());
  state.unsubs = [];
  clearConversationSubscriptions();
}

function clearConversationSubscriptions() {
  state.convUnsubs.forEach((fn) => fn());
  state.convUnsubs = [];
}

function startSubscriptions(uid) {
  clearSubscriptions();

  // 1. Public profiles directory (bounded)
  const unsubProfiles = onSnapshot(
    query(collection(db, 'publicProfiles'), limit(50)),
    (snap) => {
      snap.forEach((d) => {
        const data = d.data();
        state.profiles.set(d.id, data);
        if (d.id === uid) {
          state.myProfile = data;
          renderMyProfileUI();
        }
      });
      renderSidebar();
      if (state.activeConvId) {
        renderChatHeader();
        if (state.drawerOpen) renderDrawer();
      }
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'publicProfiles'),
  );
  state.unsubs.push(unsubProfiles);

  // 2. Friendships
  const unsubFriends = onSnapshot(
    query(collection(db, 'friendships'), where('memberIds', 'array-contains', uid), limit(50)),
    (snap) => {
      state.friendships.clear();
      state.friendIds.clear();
      snap.forEach((d) => {
        const data = d.data();
        state.friendships.set(d.id, data);
        const other = data.memberIds.find((id) => id !== uid);
        if (other) state.friendIds.add(other);
      });
      renderSidebar();
      if (state.activeConvId && state.drawerOpen) renderDrawer();
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'friendships'),
  );
  state.unsubs.push(unsubFriends);

  // 3. Incoming Friend Requests
  const unsubInReq = onSnapshot(
    query(collection(db, 'friendRequests'), where('toUid', '==', uid), limit(50)),
    (snap) => {
      state.incomingRequests.clear();
      snap.forEach((d) => state.incomingRequests.set(d.id, { id: d.id, ...d.data() }));
      updateRequestBadge();
      renderSidebar();
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'friendRequests'),
  );
  state.unsubs.push(unsubInReq);

  // 4. Outgoing Friend Requests
  const unsubOutReq = onSnapshot(
    query(collection(db, 'friendRequests'), where('fromUid', '==', uid), limit(50)),
    (snap) => {
      state.outgoingRequests.clear();
      snap.forEach((d) => state.outgoingRequests.set(d.id, { id: d.id, ...d.data() }));
      renderSidebar();
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'friendRequests'),
  );
  state.unsubs.push(unsubOutReq);

  // 5. Private Nicknames
  const unsubNicks = onSnapshot(
    query(collection(db, 'users', uid, 'nicknames'), where('ownerId', '==', uid), limit(100)),
    (snap) => {
      state.nicknames.clear();
      snap.forEach((d) => {
        state.nicknames.set(d.id, d.data().nickname);
      });
      renderSidebar();
      if (state.activeConvId) {
        renderChatHeader();
        renderMessages();
        if (state.drawerOpen) renderDrawer();
      }
    },
    (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/nicknames`),
  );
  state.unsubs.push(unsubNicks);

  // 6. My Blocks
  const unsubBlocks = onSnapshot(
    query(collection(db, 'users', uid, 'blocks'), where('ownerId', '==', uid), limit(100)),
    (snap) => {
      state.blocks.clear();
      snap.forEach((d) => state.blocks.add(d.id));
      $('blocked-count').textContent = String(state.blocks.size);
      renderSidebar();
      if (state.activeConvId) {
        updateBlockedBanner();
        if (state.drawerOpen) renderDrawer();
      }
    },
    (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/blocks`),
  );
  state.unsubs.push(unsubBlocks);

  // 7. Conversations
  const unsubConvs = onSnapshot(
    query(collection(db, 'conversations'), where('memberIds', 'array-contains', uid), limit(50)),
    (snap) => {
      state.conversations.clear();
      snap.forEach((d) => state.conversations.set(d.id, { id: d.id, ...d.data() }));
      if (state.activeConvId && !state.conversations.has(state.activeConvId)) {
        closeActiveConversation();
      }
      renderSidebar();
      if (state.activeConvId) {
        renderChatHeader();
        if (state.drawerOpen) renderDrawer();
      }
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'conversations'),
  );
  state.unsubs.push(unsubConvs);
}

/* ─── Render My Profile ─────────────────────────────────────────────── */
function renderMyProfileUI() {
  const p = state.myProfile;
  if (!p) return;
  renderAvatarInto($('sidebar-my-avatar'), p);
  renderAvatarInto($('footer-my-avatar'), p);
  $('footer-my-name').textContent = p.displayName || 'Your Profile';
  const mood = [p.statusEmoji, p.statusText].filter(Boolean).join(' ');
  $('footer-my-status').textContent = mood || `@${p.handle}`;
}

function updateRequestBadge() {
  const pending = [...state.incomingRequests.values()].filter((r) => r.status === 'pending').length;
  const badge = $('requests-count');
  if (pending > 0) {
    badge.textContent = String(pending);
    badge.classList.remove('hidden');
  } else {
    badge.classList.add('hidden');
  }
}

/* ─── Sidebar Rendering ─────────────────────────────────────────────── */
function renderSidebar() {
  const list = $('sidebar-list');
  if (!list || !state.user) return;
  const q = state.searchQuery.trim().toLowerCase();

  $('friends-subfilter').classList.toggle('hidden', state.activeTab !== 'friends');

  if (state.activeTab === 'chats') {
    const convs = [...state.conversations.values()]
      .sort((a, b) => tsMillis(b.lastMessageAt) - tsMillis(a.lastMessageAt))
      .filter((conv) => {
        if (!q) return true;
        if (conv.type === 'group') {
          return (conv.title || '').toLowerCase().includes(q);
        }
        const otherId = getOtherMemberId(conv);
        const nick = (state.nicknames.get(otherId) || '').toLowerCase();
        const prof = state.profiles.get(otherId);
        return (
          nick.includes(q) ||
          (prof?.displayName || '').toLowerCase().includes(q) ||
          (prof?.handle || '').toLowerCase().includes(q)
        );
      });

    if (convs.length === 0) {
      list.innerHTML = `
        <div class="sidebar-empty">
          <strong>No conversations yet</strong>
          Accept a friend request in Requests, find someone in Discover, or create a group.
        </div>`;
      return;
    }

    list.innerHTML = convs
      .map((conv) => {
        const isGroup = conv.type === 'group';
        const otherId = isGroup ? null : getOtherMemberId(conv);
        const otherProf = otherId ? state.profiles.get(otherId) : null;
        const title = isGroup ? conv.title || 'Group' : getDisplayName(otherId);
        const blockedTag = !isGroup && state.blocks.has(otherId) ? 'Blocked · ' : '';
        const preview = conv.lastMessageText
          ? `${conv.lastMessageSenderId === state.user.uid ? 'You: ' : ''}${conv.lastMessageText}`
          : isGroup
            ? `${conv.memberIds.length} members`
            : 'Say hello 👋';
        const activeClass = conv.id === state.activeConvId ? ' active' : '';
        return `
          <button type="button" class="list-item${activeClass}" data-open-conv="${escapeHtml(conv.id)}">
            ${buildAvatarHtml(otherProf, 'avatar-md', isGroup ? conv : null)}
            <span class="list-item-main">
              <span class="list-item-top">
                <span class="list-item-title">${escapeHtml(title)}</span>
                <span class="list-item-time tabular-nums">${escapeHtml(formatTimeShort(conv.lastMessageAt))}</span>
              </span>
              <span class="list-item-sub">${escapeHtml(blockedTag + preview)}</span>
            </span>
          </button>`;
      })
      .join('');
    return;
  }

  if (state.activeTab === 'friends') {
    if (state.friendsSubfilter === 'blocked') {
      const blockedIds = [...state.blocks].filter((id) => {
        if (!q) return true;
        const p = state.profiles.get(id);
        return (p?.displayName || '').toLowerCase().includes(q) || (p?.handle || '').toLowerCase().includes(q);
      });
      if (blockedIds.length === 0) {
        list.innerHTML = `
          <div class="sidebar-empty">
            <strong>No blocked users</strong>
            Anyone you block will appear here so you can unblock them anytime.
          </div>`;
        return;
      }
      list.innerHTML = blockedIds
        .map((uid) => {
          const p = state.profiles.get(uid);
          return `
            <div class="person-card">
              <div class="person-card-top">
                ${buildAvatarHtml(p, 'avatar-md')}
                <div class="list-item-main">
                  <div class="list-item-title">${escapeHtml(p?.displayName || 'User')}</div>
                  <div class="list-item-sub">@${escapeHtml(p?.handle || 'user')}</div>
                </div>
                <button type="button" class="btn btn-secondary btn-sm" data-unblock-uid="${escapeHtml(uid)}">Unblock</button>
              </div>
            </div>`;
        })
        .join('');
      return;
    }

    const friends = [...state.friendIds]
      .filter((uid) => {
        if (!q) return true;
        const p = state.profiles.get(uid);
        const nick = (state.nicknames.get(uid) || '').toLowerCase();
        return (
          nick.includes(q) ||
          (p?.displayName || '').toLowerCase().includes(q) ||
          (p?.handle || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => getDisplayName(a).localeCompare(getDisplayName(b)));

    if (friends.length === 0) {
      list.innerHTML = `
        <div class="sidebar-empty">
          <strong>No friends yet</strong>
          Open the Discover tab to send friend requests and start chatting.
        </div>`;
      return;
    }

    list.innerHTML = friends
      .map((uid) => {
        const p = state.profiles.get(uid);
        const nick = state.nicknames.get(uid);
        const isBlocked = state.blocks.has(uid);
        const subtitle = nick
          ? `${p?.displayName || 'User'} · @${p?.handle || 'user'}`
          : [p?.statusEmoji, p?.statusText].filter(Boolean).join(' ') || `@${p?.handle || 'user'}`;
        return `
          <div class="person-card">
            <div class="person-card-top">
              ${buildAvatarHtml(p, 'avatar-md')}
              <div class="list-item-main">
                <div class="list-item-title">${escapeHtml(nick || p?.displayName || 'User')}</div>
                <div class="list-item-sub">${escapeHtml(isBlocked ? 'Blocked' : subtitle)}</div>
              </div>
            </div>
            <div class="person-card-actions">
              <button type="button" class="btn btn-primary btn-sm" data-start-dm="${escapeHtml(uid)}">Message</button>
              <button type="button" class="btn btn-secondary btn-sm" data-nick-uid="${escapeHtml(uid)}">Nickname</button>
              ${
                isBlocked
                  ? `<button type="button" class="btn btn-ghost btn-sm" data-unblock-uid="${escapeHtml(uid)}">Unblock</button>`
                  : `<button type="button" class="btn btn-ghost btn-sm" data-block-uid="${escapeHtml(uid)}">Block</button>`
              }
              <button type="button" class="btn btn-ghost btn-sm" data-unfriend-uid="${escapeHtml(uid)}">Remove</button>
            </div>
          </div>`;
      })
      .join('');
    return;
  }

  if (state.activeTab === 'requests') {
    const incoming = [...state.incomingRequests.values()].filter((r) => r.status === 'pending');
    const outgoing = [...state.outgoingRequests.values()].filter((r) => r.status === 'pending');

    if (incoming.length === 0 && outgoing.length === 0) {
      list.innerHTML = `
        <div class="sidebar-empty">
          <strong>No pending requests</strong>
          Incoming and sent friend requests will appear right here.
        </div>`;
      return;
    }

    let html = '';
    if (incoming.length > 0) {
      html += `<div class="list-section-label">Incoming · ${incoming.length}</div>`;
      html += incoming
        .map((req) => {
          const p = state.profiles.get(req.fromUid);
          return `
            <div class="person-card">
              <div class="person-card-top">
                ${buildAvatarHtml(p, 'avatar-md')}
                <div class="list-item-main">
                  <div class="list-item-title">${escapeHtml(p?.displayName || 'User')}</div>
                  <div class="list-item-sub">@${escapeHtml(p?.handle || 'user')}</div>
                </div>
              </div>
              <div class="person-card-actions">
                <button type="button" class="btn btn-primary btn-sm" data-accept-req="${escapeHtml(req.id)}">Accept</button>
                <button type="button" class="btn btn-secondary btn-sm" data-decline-req="${escapeHtml(req.id)}">Decline</button>
              </div>
            </div>`;
        })
        .join('');
    }
    if (outgoing.length > 0) {
      html += `<div class="list-section-label">Sent · ${outgoing.length}</div>`;
      html += outgoing
        .map((req) => {
          const p = state.profiles.get(req.toUid);
          return `
            <div class="person-card">
              <div class="person-card-top">
                ${buildAvatarHtml(p, 'avatar-md')}
                <div class="list-item-main">
                  <div class="list-item-title">${escapeHtml(p?.displayName || 'User')}</div>
                  <div class="list-item-sub">Pending · @${escapeHtml(p?.handle || 'user')}</div>
                </div>
                <button type="button" class="btn btn-ghost btn-sm" data-cancel-req="${escapeHtml(req.id)}">Cancel</button>
              </div>
            </div>`;
        })
        .join('');
    }
    list.innerHTML = html;
    return;
  }

  // Discover tab
  const others = [...state.profiles.values()]
    .filter((p) => p.userId !== state.user.uid)
    .filter((p) => {
      if (!q) return true;
      return (
        (p.displayName || '').toLowerCase().includes(q) ||
        (p.handle || '').toLowerCase().includes(q) ||
        (p.bio || '').toLowerCase().includes(q)
      );
    })
    .sort((a, b) => (a.displayName || '').localeCompare(b.displayName || ''));

  if (others.length === 0) {
    list.innerHTML = `
      <div class="sidebar-empty">
        <strong>No people found</strong>
        Invite a friend to sign in to Kotha, then send them a friend request here.
      </div>`;
    return;
  }

  list.innerHTML = others
    .map((p) => {
      const uid = p.userId;
      const isFriend = state.friendIds.has(uid);
      const isBlocked = state.blocks.has(uid);
      const outReq = state.outgoingRequests.get(`${state.user.uid}_${uid}`);
      const inReq = state.incomingRequests.get(`${uid}_${state.user.uid}`);

      let actionBtn = `<button type="button" class="btn btn-primary btn-sm" data-send-req="${escapeHtml(uid)}">Add Friend</button>`;
      if (isBlocked) {
        actionBtn = `<button type="button" class="btn btn-secondary btn-sm" data-unblock-uid="${escapeHtml(uid)}">Unblock</button>`;
      } else if (isFriend) {
        actionBtn = `<button type="button" class="btn btn-secondary btn-sm" data-start-dm="${escapeHtml(uid)}">Message</button>`;
      } else if (inReq && inReq.status === 'pending') {
        actionBtn = `<button type="button" class="btn btn-primary btn-sm" data-accept-req="${escapeHtml(inReq.id)}">Accept</button>`;
      } else if (outReq && outReq.status === 'pending') {
        actionBtn = `<button type="button" class="btn btn-ghost btn-sm" data-cancel-req="${escapeHtml(outReq.id)}">Requested</button>`;
      }

      const bioLine = p.bio || [p.statusEmoji, p.statusText].filter(Boolean).join(' ') || `@${p.handle}`;
      return `
        <div class="person-card">
          <div class="person-card-top">
            ${buildAvatarHtml(p, 'avatar-md')}
            <div class="list-item-main">
              <div class="list-item-title">${escapeHtml(p.displayName)}</div>
              <div class="list-item-sub">@${escapeHtml(p.handle)} · ${escapeHtml(bioLine)}</div>
            </div>
          </div>
          <div class="person-card-actions">
            ${actionBtn}
            ${
              !isBlocked
                ? `<button type="button" class="btn btn-ghost btn-sm" data-block-uid="${escapeHtml(uid)}">Block</button>`
                : ''
            }
          </div>
        </div>`;
    })
    .join('');
}

/* ─── Friend Requests, Friendships & Blocking Actions ───────────────── */
async function sendFriendRequest(targetUid) {
  if (!state.user || targetUid === state.user.uid) return;
  const reqId = `${state.user.uid}_${targetUid}`;
  const ref = doc(db, 'friendRequests', reqId);
  const existing = state.outgoingRequests.get(reqId);

  try {
    if (existing && existing.status === 'declined') {
      await updateDoc(ref, { status: 'pending', updatedAt: serverTimestamp() });
    } else {
      await setDoc(ref, {
        fromUid: state.user.uid,
        toUid: targetUid,
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    showToast('Friend request sent');
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `friendRequests/${reqId}`);
  }
}

async function acceptFriendRequest(reqId) {
  const req = state.incomingRequests.get(reqId);
  if (!req || !state.user) return;
  const [userA, userB] = sortedPair(req.fromUid, req.toUid);
  const friendshipId = `${userA}_${userB}`;

  const batch = writeBatch(db);
  batch.update(doc(db, 'friendRequests', reqId), {
    status: 'accepted',
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(db, 'friendships', friendshipId), {
    userA,
    userB,
    memberIds: [userA, userB],
    createdAt: serverTimestamp(),
  });
  try {
    await batch.commit();
    showToast(`You are now friends with ${getRealName(req.fromUid)}`);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `friendships/${friendshipId}`);
  }
}

async function declineFriendRequest(reqId) {
  try {
    await updateDoc(doc(db, 'friendRequests', reqId), {
      status: 'declined',
      updatedAt: serverTimestamp(),
    });
    showToast('Friend request declined');
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `friendRequests/${reqId}`);
  }
}

async function cancelFriendRequest(reqId) {
  try {
    await deleteDoc(doc(db, 'friendRequests', reqId));
    showToast('Request canceled');
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `friendRequests/${reqId}`);
  }
}

async function removeFriend(targetUid) {
  const [userA, userB] = sortedPair(state.user.uid, targetUid);
  const friendshipId = `${userA}_${userB}`;
  const reqAB = state.outgoingRequests.get(`${state.user.uid}_${targetUid}`);
  const reqBA = state.incomingRequests.get(`${targetUid}_${state.user.uid}`);

  const batch = writeBatch(db);
  batch.delete(doc(db, 'friendships', friendshipId));
  if (reqAB) batch.delete(doc(db, 'friendRequests', reqAB.id));
  if (reqBA) batch.delete(doc(db, 'friendRequests', reqBA.id));

  try {
    await batch.commit();
    showToast('Friend removed');
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `friendships/${friendshipId}`);
  }
}

async function blockUser(targetUid) {
  if (!state.user || targetUid === state.user.uid) return;
  try {
    await setDoc(doc(db, 'users', state.user.uid, 'blocks', targetUid), {
      ownerId: state.user.uid,
      targetId: targetUid,
      blockedAt: serverTimestamp(),
    });
    showToast(`${getRealName(targetUid)} has been blocked`);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `users/${state.user.uid}/blocks/${targetUid}`);
  }
}

async function unblockUser(targetUid) {
  if (!state.user) return;
  try {
    await deleteDoc(doc(db, 'users', state.user.uid, 'blocks', targetUid));
    showToast(`${getRealName(targetUid)} unblocked`);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `users/${state.user.uid}/blocks/${targetUid}`);
  }
}

/* ─── Direct Messages & Group Creation ───────────────────────────────── */
async function openOrCreateDM(targetUid) {
  if (!state.user || targetUid === state.user.uid) return;
  const convId = dmConvId(state.user.uid, targetUid);

  if (state.conversations.has(convId)) {
    openConversation(convId);
    return;
  }

  // Check if blocked either way before creating DM
  if (state.blocks.has(targetUid)) {
    showToast('Unblock this user first to start a conversation.', true);
    return;
  }
  try {
    const peerBlockSnap = await getDoc(doc(db, 'users', targetUid, 'blocks', state.user.uid));
    if (peerBlockSnap.exists()) {
      showToast('You cannot message this user right now.', true);
      return;
    }
  } catch {
    // Ignore if unavailable
  }

  const batch = writeBatch(db);
  const now = serverTimestamp();
  const [uA, uB] = sortedPair(state.user.uid, targetUid);

  batch.set(doc(db, 'conversations', convId), {
    type: 'dm',
    title: '',
    description: '',
    iconEmoji: '',
    accentColor: state.profiles.get(targetUid)?.accentColor || ACCENT_COLORS[0],
    createdBy: state.user.uid,
    adminIds: [state.user.uid, targetUid],
    memberIds: [uA, uB],
    lastMessageText: '',
    lastMessageSenderId: '',
    lastMessageAt: now,
    createdAt: now,
    updatedAt: now,
  });

  batch.set(doc(db, 'conversations', convId, 'members', state.user.uid), {
    userId: state.user.uid,
    role: 'admin',
    groupNickname: '',
    joinedAt: now,
    updatedAt: now,
  });

  batch.set(doc(db, 'conversations', convId, 'members', targetUid), {
    userId: targetUid,
    role: 'admin',
    groupNickname: '',
    joinedAt: now,
    updatedAt: now,
  });

  try {
    await batch.commit();
    openConversation(convId);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `conversations/${convId}`);
  }
}

function openCreateGroupModal() {
  $('group-form').reset();
  $('group-emoji').value = '💬';
  $('group-error').classList.add('hidden');
  state.groupAccentDraft = ACCENT_COLORS[0];
  renderSwatches('group-accent-swatches', state.groupAccentDraft, (color) => {
    state.groupAccentDraft = color;
  });

  const picker = $('group-friends-picker');
  const friends = [...state.friendIds].filter((id) => !state.blocks.has(id));
  if (friends.length === 0) {
    picker.innerHTML = `<div class="sidebar-empty" style="padding:14px">You can create a group now and add friends later.</div>`;
  } else {
    picker.innerHTML = friends
      .map((uid) => {
        const p = state.profiles.get(uid);
        return `
          <label class="check-row">
            <input type="checkbox" value="${escapeHtml(uid)}" />
            ${buildAvatarHtml(p, 'avatar-xs')}
            <span>${escapeHtml(getDisplayName(uid))} <small style="color:var(--text-muted)">@${escapeHtml(p?.handle || 'user')}</small></span>
          </label>`;
      })
      .join('');
  }
  openModal('group-modal');
}

async function handleCreateGroup(e) {
  e.preventDefault();
  const title = $('group-name').value.trim().slice(0, 60);
  const description = $('group-desc').value.trim().slice(0, 220);
  const iconEmoji = $('group-emoji').value.trim().slice(0, 12) || '💬';
  const errEl = $('group-error');
  errEl.classList.add('hidden');

  if (!title) {
    errEl.textContent = 'Please enter a group name.';
    errEl.classList.remove('hidden');
    return;
  }

  const selectedIds = [...$('group-friends-picker').querySelectorAll('input[type="checkbox"]:checked')].map(
    (cb) => cb.value,
  );
  const memberIds = [...new Set([state.user.uid, ...selectedIds])].slice(0, 50);

  const convRef = doc(collection(db, 'conversations'));
  const convId = convRef.id;
  const now = serverTimestamp();
  const batch = writeBatch(db);

  batch.set(convRef, {
    type: 'group',
    title,
    description,
    iconEmoji,
    accentColor: state.groupAccentDraft,
    createdBy: state.user.uid,
    adminIds: [state.user.uid],
    memberIds,
    lastMessageText: `${state.myProfile?.displayName || 'Someone'} created the group`,
    lastMessageSenderId: state.user.uid,
    lastMessageAt: now,
    createdAt: now,
    updatedAt: now,
  });

  memberIds.forEach((uid) => {
    batch.set(doc(db, 'conversations', convId, 'members', uid), {
      userId: uid,
      role: uid === state.user.uid ? 'admin' : 'member',
      groupNickname: '',
      joinedAt: now,
      updatedAt: now,
    });
  });

  try {
    await batch.commit();
    closeModal('group-modal');
    showToast(`Group "${title}" created`);
    openConversation(convId);
  } catch (err) {
    errEl.textContent = 'Could not create group. Please try again.';
    errEl.classList.remove('hidden');
    handleFirestoreError(err, OperationType.CREATE, `conversations/${convId}`);
  }
}

/* ─── Active Conversation View ──────────────────────────────────────── */
function closeActiveConversation() {
  clearConversationSubscriptions();
  state.activeConvId = null;
  state.activeMembers.clear();
  state.activeMessages = [];
  state.replyTo = null;
  state.blockedByActivePeer = false;
  state.drawerOpen = false;

  $('chat-active-view').classList.add('hidden');
  $('chat-empty-state').classList.remove('hidden');
  $('info-drawer').classList.add('hidden');
  $('app-shell').classList.remove('drawer-open', 'mobile-chat-open');
  renderSidebar();
}

async function openConversation(convId) {
  if (!convId || !state.conversations.has(convId)) return;
  clearConversationSubscriptions();
  state.activeConvId = convId;
  state.activeMembers.clear();
  state.activeMessages = [];
  state.replyTo = null;
  state.blockedByActivePeer = false;

  $('reply-bar').classList.add('hidden');
  $('emoji-picker').classList.add('hidden');
  $('chat-empty-state').classList.add('hidden');
  $('chat-active-view').classList.remove('hidden');
  $('app-shell').classList.add('mobile-chat-open');

  // Switch tab to Chats so highlight stays intuitive
  if (state.activeTab !== 'chats') {
    setActiveTab('chats');
  } else {
    renderSidebar();
  }

  renderChatHeader();
  updateBlockedBanner();
  $('messages-container').innerHTML = `<div class="messages-empty">Loading messages…</div>`;

  // Listen to members subcollection
  const unsubMembers = onSnapshot(
    query(collection(db, 'conversations', convId, 'members'), limit(50)),
    (snap) => {
      state.activeMembers.clear();
      snap.forEach((d) => state.activeMembers.set(d.id, d.data()));
      renderChatHeader();
      renderMessages();
      if (state.drawerOpen) renderDrawer();
    },
    (err) => handleFirestoreError(err, OperationType.LIST, `conversations/${convId}/members`),
  );
  state.convUnsubs.push(unsubMembers);

  // Listen to messages (bounded last 100)
  const unsubMessages = onSnapshot(
    query(
      collection(db, 'conversations', convId, 'messages'),
      orderBy('createdAt', 'asc'),
      limitToLast(100),
    ),
    (snap) => {
      state.activeMessages = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      renderMessages();
    },
    (err) => handleFirestoreError(err, OperationType.LIST, `conversations/${convId}/messages`),
  );
  state.convUnsubs.push(unsubMessages);

  // Check if peer blocked me in DM
  const conv = state.conversations.get(convId);
  if (conv?.type === 'dm') {
    const otherId = getOtherMemberId(conv);
    if (otherId) {
      const unsubPeerBlock = onSnapshot(
        doc(db, 'users', otherId, 'blocks', state.user.uid),
        (snap) => {
          state.blockedByActivePeer = snap.exists();
          updateBlockedBanner();
        },
        () => {
          // Silently ignore if peer block doc unreadable
        },
      );
      state.convUnsubs.push(unsubPeerBlock);
    }
  }

  if (state.drawerOpen) renderDrawer();
  $('message-input')?.focus();
}

function renderChatHeader() {
  const conv = state.conversations.get(state.activeConvId);
  if (!conv) return;
  const isGroup = conv.type === 'group';
  const avatarEl = $('chat-header-avatar');

  if (isGroup) {
    avatarEl.innerHTML = escapeHtml(conv.iconEmoji || '💬');
    avatarEl.style.backgroundColor = conv.accentColor || '#0f766e';
    $('chat-header-name').textContent = conv.title || 'Group';
    $('chat-header-subtitle').textContent = `${conv.memberIds.length} member${conv.memberIds.length === 1 ? '' : 's'}${
      conv.description ? ` · ${conv.description}` : ''
    }`;
    $('header-nickname-btn').classList.add('hidden');
  } else {
    const otherId = getOtherMemberId(conv);
    const prof = state.profiles.get(otherId);
    const nick = state.nicknames.get(otherId);
    renderAvatarInto(avatarEl, prof);
    $('chat-header-name').textContent = nick || prof?.displayName || 'User';
    if (nick) {
      $('chat-header-subtitle').textContent = `${prof?.displayName || 'User'} · @${prof?.handle || 'user'}`;
    } else {
      const mood = [prof?.statusEmoji, prof?.statusText].filter(Boolean).join(' ');
      $('chat-header-subtitle').textContent = mood || `@${prof?.handle || 'user'}`;
    }
    $('header-nickname-btn').classList.remove('hidden');
  }
}

function updateBlockedBanner() {
  const conv = state.conversations.get(state.activeConvId);
  if (!conv || conv.type !== 'dm') {
    $('blocked-banner').classList.add('hidden');
    $('composer-area').classList.remove('hidden');
    return;
  }
  const otherId = getOtherMemberId(conv);
  const iBlocked = state.blocks.has(otherId);
  const peerBlocked = state.blockedByActivePeer;

  if (iBlocked) {
    $('blocked-banner').classList.remove('hidden');
    $('blocked-banner-text').textContent = `You blocked ${getRealName(otherId)}. Unblock to continue chatting.`;
    $('blocked-unblock-btn').classList.remove('hidden');
    $('blocked-unblock-btn').dataset.unblockUid = otherId;
    $('composer-area').classList.add('hidden');
  } else if (peerBlocked) {
    $('blocked-banner').classList.remove('hidden');
    $('blocked-banner-text').textContent = 'You can no longer send messages in this conversation.';
    $('blocked-unblock-btn').classList.add('hidden');
    $('composer-area').classList.add('hidden');
  } else {
    $('blocked-banner').classList.add('hidden');
    $('composer-area').classList.remove('hidden');
  }
}

function renderMessages() {
  const container = $('messages-container');
  const conv = state.conversations.get(state.activeConvId);
  if (!container || !conv) return;

  if (state.activeMessages.length === 0) {
    container.innerHTML = `<div class="messages-empty">No messages yet. Send the first message or pick an emoji!</div>`;
    return;
  }

  const nearBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 140;
  let lastDateKey = '';
  const isGroup = conv.type === 'group';

  const html = state.activeMessages
    .map((msg) => {
      const own = msg.senderId === state.user.uid;
      const dateLabel = formatDateHeading(msg.createdAt);
      let divider = '';
      if (dateLabel !== lastDateKey) {
        lastDateKey = dateLabel;
        divider = `<div class="date-divider"><span>${escapeHtml(dateLabel)}</span></div>`;
      }

      const senderProf = state.profiles.get(msg.senderId);
      const senderName = getDisplayName(msg.senderId, conv.id);

      const replyHtml =
        msg.replyToId && !msg.deleted
          ? `<div class="msg-reply-quote">
              <strong>${escapeHtml(getDisplayName(msg.replyToSenderId, conv.id))}</strong>
              <span>${escapeHtml(msg.replyToText || 'Message')}</span>
            </div>`
          : '';

      const reactionEntries = Object.entries(msg.reactions || {}).filter(
        ([, uids]) => Array.isArray(uids) && uids.length > 0,
      );
      const reactionsHtml =
        reactionEntries.length > 0
          ? `<div class="msg-reactions">
              ${reactionEntries
                .map(([emoji, uids]) => {
                  const mine = uids.includes(state.user.uid);
                  return `<button type="button" class="reaction-chip${mine ? ' mine' : ''} tabular-nums" data-toggle-react="${escapeHtml(msg.id)}" data-emoji="${escapeHtml(emoji)}">
                    <span>${escapeHtml(emoji)}</span>
                    <span>${uids.length}</span>
                  </button>`;
                })
                .join('')}
            </div>`
          : '';

      const actionsHtml = msg.deleted
        ? ''
        : `<div class="msg-actions">
            <button type="button" class="msg-action-btn" title="React" data-open-react="${escapeHtml(msg.id)}">😊</button>
            <button type="button" class="msg-action-btn" title="Reply" data-reply-msg="${escapeHtml(msg.id)}">↩</button>
            ${
              own
                ? `<button type="button" class="msg-action-btn" title="Delete" data-delete-msg="${escapeHtml(msg.id)}">🗑</button>`
                : ''
            }
          </div>`;

      const bubbleStyle =
        own && !msg.deleted && conv.accentColor
          ? `style="background:${escapeHtml(conv.accentColor)}"`
          : '';

      return `
        ${divider}
        <div class="msg-row ${own ? 'own' : 'other'}" data-msg-id="${escapeHtml(msg.id)}">
          ${!own ? buildAvatarHtml(senderProf, 'avatar-xs') : ''}
          <div class="msg-col">
            ${!own && isGroup ? `<span class="msg-sender">${escapeHtml(senderName)}</span>` : ''}
            <div class="msg-bubble-wrap">
              <div class="msg-bubble${msg.deleted ? ' deleted' : ''}" ${bubbleStyle}>
                ${replyHtml}
                <span>${escapeHtml(msg.deleted ? 'Message deleted' : msg.text)}</span>
              </div>
              ${actionsHtml}
            </div>
            ${reactionsHtml}
            <span class="msg-meta tabular-nums">${escapeHtml(formatMessageTime(msg.createdAt))}</span>
          </div>
        </div>`;
    })
    .join('');

  container.innerHTML = html;
  if (nearBottom || state.activeMessages.length <= 15) {
    container.scrollTop = container.scrollHeight;
  }
}

/* ─── Send, Reply, React, Delete Message ────────────────────────────── */
async function handleSendMessage(e) {
  e.preventDefault();
  const input = $('message-input');
  const text = input.value.trim().slice(0, 1500);
  const convId = state.activeConvId;
  if (!text || !convId || !state.user) return;

  const conv = state.conversations.get(convId);
  if (!conv) return;
  if (conv.type === 'dm') {
    const otherId = getOtherMemberId(conv);
    if (state.blocks.has(otherId) || state.blockedByActivePeer) {
      showToast('Messaging is blocked for this conversation.', true);
      return;
    }
  }

  const reply = state.replyTo;
  input.value = '';
  input.style.height = 'auto';
  state.replyTo = null;
  $('reply-bar').classList.add('hidden');
  $('emoji-picker').classList.add('hidden');

  const msgRef = doc(collection(db, 'conversations', convId, 'messages'));
  const now = serverTimestamp();
  const batch = writeBatch(db);

  batch.set(msgRef, {
    senderId: state.user.uid,
    text,
    replyToId: reply?.id || '',
    replyToText: (reply?.text || '').slice(0, 160),
    replyToSenderId: reply?.senderId || '',
    reactions: {},
    deleted: false,
    createdAt: now,
    updatedAt: now,
  });

  batch.update(doc(db, 'conversations', convId), {
    lastMessageText: text.slice(0, 160),
    lastMessageSenderId: state.user.uid,
    lastMessageAt: now,
    updatedAt: now,
  });

  try {
    await batch.commit();
    const container = $('messages-container');
    container.scrollTop = container.scrollHeight;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `conversations/${convId}/messages`);
    showToast('Could not send message. Please check block status or try again.', true);
  }
}

async function toggleReaction(msgId, emoji) {
  const convId = state.activeConvId;
  if (!convId || !state.user) return;
  const msg = state.activeMessages.find((m) => m.id === msgId);
  if (!msg || msg.deleted) return;

  const reactions = {};
  Object.entries(msg.reactions || {}).forEach(([k, v]) => {
    if (Array.isArray(v)) reactions[k] = [...v];
  });

  const list = reactions[emoji] || [];
  const idx = list.indexOf(state.user.uid);
  if (idx >= 0) {
    list.splice(idx, 1);
    if (list.length === 0) delete reactions[emoji];
    else reactions[emoji] = list;
  } else {
    if (!reactions[emoji] && Object.keys(reactions).length >= 12) {
      showToast('Maximum emoji reaction types reached.', true);
      return;
    }
    reactions[emoji] = [...list, state.user.uid].slice(0, 50);
  }

  try {
    await updateDoc(doc(db, 'conversations', convId, 'messages', msgId), {
      reactions,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `conversations/${convId}/messages/${msgId}`);
  }
}

async function deleteMessage(msgId) {
  const convId = state.activeConvId;
  if (!convId) return;
  try {
    await updateDoc(doc(db, 'conversations', convId, 'messages', msgId), {
      text: 'Message deleted',
      deleted: true,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `conversations/${convId}/messages/${msgId}`);
  }
}

function showQuickReactPopover(msgId, anchorBtn) {
  document.querySelectorAll('.quick-react-popover').forEach((el) => el.remove());
  const row = anchorBtn.closest('.msg-row');
  if (!row) return;
  const pop = document.createElement('div');
  pop.className = 'quick-react-popover';
  pop.innerHTML = QUICK_REACTIONS.map(
    (emoji) =>
      `<button type="button" class="quick-react-btn" data-toggle-react="${escapeHtml(msgId)}" data-emoji="${escapeHtml(emoji)}">${emoji}</button>`,
  ).join('');
  row.appendChild(pop);
  const closePop = (ev) => {
    if (!pop.contains(ev.target) && ev.target !== anchorBtn) {
      pop.remove();
      document.removeEventListener('click', closePop);
    }
  };
  setTimeout(() => document.addEventListener('click', closePop), 0);
}

/* ─── Info Drawer (Friend Details / Group Settings) ─────────────────── */
function toggleDrawer(forceOpen) {
  const open = typeof forceOpen === 'boolean' ? forceOpen : !state.drawerOpen;
  state.drawerOpen = open;
  $('info-drawer').classList.toggle('hidden', !open);
  $('app-shell').classList.toggle('drawer-open', open);
  if (open) renderDrawer();
}

function renderDrawer() {
  const conv = state.conversations.get(state.activeConvId);
  const body = $('drawer-body');
  if (!conv || !body) return;

  if (conv.type === 'dm') {
    const otherId = getOtherMemberId(conv);
    const p = state.profiles.get(otherId);
    const nick = state.nicknames.get(otherId);
    const isBlocked = state.blocks.has(otherId);
    const isFriend = state.friendIds.has(otherId);

    $('drawer-title').textContent = 'Contact Info';
    body.innerHTML = `
      <div class="drawer-hero">
        ${buildAvatarHtml(p, 'avatar-lg')}
        <h4>${escapeHtml(nick || p?.displayName || 'User')}</h4>
        <div class="drawer-meta">${escapeHtml(nick ? `${p?.displayName || 'User'} · ` : '')}@${escapeHtml(p?.handle || 'user')}</div>
        ${p?.statusText || p?.statusEmoji ? `<div class="drawer-meta">${escapeHtml([p?.statusEmoji, p?.statusText].filter(Boolean).join(' '))}</div>` : ''}
        ${p?.bio ? `<p class="drawer-bio">${escapeHtml(p.bio)}</p>` : ''}
      </div>

      <div class="drawer-section">
        <h5>Nickname</h5>
        <button type="button" class="btn btn-secondary btn-sm" data-nick-uid="${escapeHtml(otherId)}">
          ${nick ? `Edit "${escapeHtml(nick)}"` : 'Set personal nickname'}
        </button>
      </div>

      <div class="drawer-actions">
        ${
          isBlocked
            ? `<button type="button" class="btn btn-secondary" data-unblock-uid="${escapeHtml(otherId)}">Unblock user</button>`
            : `<button type="button" class="btn btn-danger-soft" data-block-uid="${escapeHtml(otherId)}">Block user</button>`
        }
        ${
          isFriend
            ? `<button type="button" class="btn btn-ghost" data-unfriend-uid="${escapeHtml(otherId)}">Remove friend</button>`
            : ''
        }
      </div>`;
    return;
  }

  // Group info
  const isAdmin = conv.adminIds?.includes(state.user.uid);
  const addableFriends = [...state.friendIds].filter(
    (uid) => !conv.memberIds.includes(uid) && !state.blocks.has(uid),
  );

  $('drawer-title').textContent = 'Group Info';
  body.innerHTML = `
    <div class="drawer-hero">
      ${buildAvatarHtml(null, 'avatar-lg', conv)}
      <h4>${escapeHtml(conv.title)}</h4>
      <div class="drawer-meta">${conv.memberIds.length} member${conv.memberIds.length === 1 ? '' : 's'}</div>
      ${conv.description ? `<p class="drawer-bio">${escapeHtml(conv.description)}</p>` : ''}
    </div>

    ${
      isAdmin
        ? `
      <form id="edit-group-form" class="drawer-section">
        <h5>Edit Group</h5>
        <div class="field-group">
          <label for="edit-group-title">Name</label>
          <input id="edit-group-title" type="text" maxlength="60" value="${escapeHtml(conv.title)}" required />
        </div>
        <div class="field-group">
          <label for="edit-group-desc">Description</label>
          <input id="edit-group-desc" type="text" maxlength="220" value="${escapeHtml(conv.description || '')}" />
        </div>
        <button type="submit" class="btn btn-secondary btn-sm">Save changes</button>
      </form>`
        : ''
    }

    <div class="drawer-section">
      <h5>Members & Nicknames</h5>
      ${conv.memberIds
        .map((uid) => {
          const p = state.profiles.get(uid);
          const m = state.activeMembers.get(uid);
          const gNick = m?.groupNickname || '';
          const role = conv.adminIds?.includes(uid) ? 'Admin' : 'Member';
          return `
            <div class="member-row">
              <div class="member-info">
                ${buildAvatarHtml(p, 'avatar-xs')}
                <div class="member-text">
                  <strong>${escapeHtml(gNick || p?.displayName || 'User')}${uid === state.user.uid ? ' (You)' : ''}</strong>
                  <span>${escapeHtml(role)}${gNick ? ` · ${escapeHtml(p?.displayName || 'User')}` : ''}</span>
                </div>
              </div>
              <div class="list-item-actions">
                <button type="button" class="btn btn-ghost btn-sm" data-group-nick-uid="${escapeHtml(uid)}">Nick</button>
                ${
                  isAdmin && uid !== state.user.uid
                    ? `<button type="button" class="btn btn-ghost btn-sm" data-remove-member="${escapeHtml(uid)}" title="Remove member">×</button>`
                    : ''
                }
              </div>
            </div>`;
        })
        .join('')}
    </div>

    ${
      isAdmin && addableFriends.length > 0
        ? `
      <div class="drawer-section">
        <h5>Add Friends to Group</h5>
        ${addableFriends
          .map((uid) => {
            const p = state.profiles.get(uid);
            return `
              <div class="member-row">
                <div class="member-info">
                  ${buildAvatarHtml(p, 'avatar-xs')}
                  <div class="member-text">
                    <strong>${escapeHtml(getDisplayName(uid))}</strong>
                    <span>@${escapeHtml(p?.handle || 'user')}</span>
                  </div>
                </div>
                <button type="button" class="btn btn-secondary btn-sm" data-add-member="${escapeHtml(uid)}">Add</button>
              </div>`;
          })
          .join('')}
      </div>`
        : ''
    }

    <div class="drawer-actions">
      <button type="button" class="btn btn-danger-soft" id="leave-group-btn">Leave group</button>
    </div>`;

  const editForm = $('edit-group-form');
  if (editForm) {
    editForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const newTitle = $('edit-group-title').value.trim().slice(0, 60);
      const newDesc = $('edit-group-desc').value.trim().slice(0, 220);
      if (!newTitle) return;
      try {
        await updateDoc(doc(db, 'conversations', conv.id), {
          title: newTitle,
          description: newDesc,
          updatedAt: serverTimestamp(),
        });
        showToast('Group updated');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `conversations/${conv.id}`);
      }
    });
  }

  $('leave-group-btn')?.addEventListener('click', () => {
    openConfirm('Leave group', `Are you sure you want to leave "${conv.title}"?`, 'Leave', async () => {
      const remainingMembers = conv.memberIds.filter((id) => id !== state.user.uid);
      if (remainingMembers.length === 0) {
        try {
          await deleteDoc(doc(db, 'conversations', conv.id));
          showToast('Group deleted');
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `conversations/${conv.id}`);
        }
        return;
      }
      let remainingAdmins = conv.adminIds.filter((id) => id !== state.user.uid);
      if (remainingAdmins.length === 0) {
        remainingAdmins = [remainingMembers[0]];
      }
      const batch = writeBatch(db);
      batch.update(doc(db, 'conversations', conv.id), {
        memberIds: remainingMembers,
        adminIds: remainingAdmins,
        updatedAt: serverTimestamp(),
      });
      batch.delete(doc(db, 'conversations', conv.id, 'members', state.user.uid));
      try {
        await batch.commit();
        showToast('You left the group');
        closeActiveConversation();
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `conversations/${conv.id}`);
      }
    });
  });
}

async function addMemberToGroup(uid) {
  const conv = state.conversations.get(state.activeConvId);
  if (!conv || conv.type !== 'group' || conv.memberIds.includes(uid)) return;
  if (conv.memberIds.length >= 50) {
    showToast('Group is full (max 50 members).', true);
    return;
  }
  const now = serverTimestamp();
  const batch = writeBatch(db);
  batch.update(doc(db, 'conversations', conv.id), {
    memberIds: [...conv.memberIds, uid],
    updatedAt: now,
  });
  batch.set(doc(db, 'conversations', conv.id, 'members', uid), {
    userId: uid,
    role: 'member',
    groupNickname: '',
    joinedAt: now,
    updatedAt: now,
  });
  try {
    await batch.commit();
    showToast(`${getRealName(uid)} added to group`);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `conversations/${conv.id}`);
  }
}

async function removeMemberFromGroup(uid) {
  const conv = state.conversations.get(state.activeConvId);
  if (!conv || conv.type !== 'group') return;
  const nextMembers = conv.memberIds.filter((id) => id !== uid);
  const nextAdmins = conv.adminIds.filter((id) => id !== uid);
  if (nextMembers.length === 0 || nextAdmins.length === 0) return;

  const batch = writeBatch(db);
  batch.update(doc(db, 'conversations', conv.id), {
    memberIds: nextMembers,
    adminIds: nextAdmins,
    updatedAt: serverTimestamp(),
  });
  batch.delete(doc(db, 'conversations', conv.id, 'members', uid));
  try {
    await batch.commit();
    showToast(`${getRealName(uid)} removed from group`);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `conversations/${conv.id}`);
  }
}

/* ─── Nickname Modal ────────────────────────────────────────────────── */
function openPersonalNicknameModal(targetUid) {
  state.nicknameTarget = { mode: 'personal', targetId: targetUid };
  const real = getRealName(targetUid);
  $('nickname-modal-title').textContent = 'Set Nickname';
  $('nickname-modal-desc').textContent = `Choose a private nickname for ${real}. Only you will see this across your chats.`;
  $('nickname-input').value = state.nicknames.get(targetUid) || '';
  $('nickname-error').classList.add('hidden');
  openModal('nickname-modal');
  $('nickname-input').focus();
}

function openGroupNicknameModal(targetUid) {
  const convId = state.activeConvId;
  if (!convId) return;
  state.nicknameTarget = { mode: 'group', targetId: targetUid, convId };
  const real = getRealName(targetUid);
  $('nickname-modal-title').textContent = 'Group Nickname';
  $('nickname-modal-desc').textContent = `Set a group nickname for ${real} visible to everyone in this group.`;
  $('nickname-input').value = state.activeMembers.get(targetUid)?.groupNickname || '';
  $('nickname-error').classList.add('hidden');
  openModal('nickname-modal');
  $('nickname-input').focus();
}

async function saveNickname(value) {
  const target = state.nicknameTarget;
  if (!target || !state.user) return;
  const trimmed = value.trim().slice(0, 40);

  if (target.mode === 'personal') {
    const ref = doc(db, 'users', state.user.uid, 'nicknames', target.targetId);
    try {
      if (!trimmed) {
        if (state.nicknames.has(target.targetId)) await deleteDoc(ref);
        showToast('Nickname cleared');
      } else {
        await setDoc(ref, {
          ownerId: state.user.uid,
          targetId: target.targetId,
          nickname: trimmed,
          updatedAt: serverTimestamp(),
        });
        showToast('Nickname saved');
      }
      closeModal('nickname-modal');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${state.user.uid}/nicknames/${target.targetId}`);
    }
    return;
  }

  // Group nickname
  const ref = doc(db, 'conversations', target.convId, 'members', target.targetId);
  try {
    await updateDoc(ref, {
      groupNickname: trimmed,
      updatedAt: serverTimestamp(),
    });
    showToast(trimmed ? 'Group nickname updated' : 'Group nickname cleared');
    closeModal('nickname-modal');
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `conversations/${target.convId}/members/${target.targetId}`);
  }
}

/* ─── Profile Customizer Modal ──────────────────────────────────────── */
function renderSwatches(containerId, activeColor, onSelect) {
  const container = $(containerId);
  if (!container) return;
  container.innerHTML = ACCENT_COLORS.map(
    (c) =>
      `<button type="button" class="swatch-btn${c === activeColor ? ' active' : ''}" data-color="${c}" style="background:${c}" aria-label="Color ${c}"></button>`,
  ).join('');
  container.onclick = (e) => {
    const btn = e.target.closest('.swatch-btn');
    if (!btn) return;
    const color = btn.dataset.color;
    container.querySelectorAll('.swatch-btn').forEach((b) => b.classList.toggle('active', b === btn));
    onSelect(color);
  };
}

function updateProfilePreview() {
  const name = $('prof-name').value.trim() || 'Your Name';
  const handle = $('prof-handle').value.trim() || 'handle';
  const bio = $('prof-bio').value.trim() || 'Add a short bio to introduce yourself.';
  const mood = [$('prof-status-emoji').value.trim(), $('prof-status-text').value.trim()].filter(Boolean).join(' ');
  const avatarType = state.profileAvatarTypeDraft;
  const avatarValue =
    avatarType === 'emoji'
      ? $('prof-avatar-emoji').value.trim() || '😊'
      : avatarType === 'url'
        ? $('prof-avatar-url').value.trim()
        : '';

  $('profile-preview-banner').style.backgroundColor = state.profileAccentDraft;
  $('profile-preview-name').textContent = name;
  $('profile-preview-handle').textContent = `@${handle}`;
  $('profile-preview-mood').textContent = mood;
  $('profile-preview-bio').textContent = bio;

  renderAvatarInto($('profile-preview-avatar'), {
    displayName: name,
    avatarType,
    avatarValue,
    accentColor: state.profileAccentDraft,
  });
}

function openProfileModal() {
  const p = state.myProfile;
  if (!p) return;
  $('prof-name').value = p.displayName || '';
  $('prof-handle').value = p.handle || '';
  $('prof-bio').value = p.bio || '';
  $('prof-status-emoji').value = p.statusEmoji || '';
  $('prof-status-text').value = p.statusText || '';
  state.profileAccentDraft = p.accentColor || ACCENT_COLORS[0];
  state.profileAvatarTypeDraft = p.avatarType || 'monogram';

  $('prof-avatar-emoji').value = p.avatarType === 'emoji' ? p.avatarValue || '😊' : '😊';
  $('prof-avatar-url').value = p.avatarType === 'url' ? p.avatarValue || '' : '';
  $('profile-error').classList.add('hidden');

  renderSwatches('profile-accent-swatches', state.profileAccentDraft, (color) => {
    state.profileAccentDraft = color;
    updateProfilePreview();
  });

  $('prof-emoji-presets').innerHTML = AVATAR_EMOJIS.map(
    (em) => `<button type="button" class="emoji-preset-btn" data-prof-emoji="${em}">${em}</button>`,
  ).join('');

  syncAvatarTypeUI();
  updateProfilePreview();
  openModal('profile-modal');
}

function syncAvatarTypeUI() {
  document.querySelectorAll('[data-avatar-type]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.avatarType === state.profileAvatarTypeDraft);
  });
  $('avatar-emoji-picker').classList.toggle('hidden', state.profileAvatarTypeDraft !== 'emoji');
  $('avatar-url-field').classList.toggle('hidden', state.profileAvatarTypeDraft !== 'url');
}

async function handleSaveProfile(e) {
  e.preventDefault();
  const errEl = $('profile-error');
  errEl.classList.add('hidden');

  const displayName = $('prof-name').value.trim().slice(0, 60);
  const handle = sanitizeHandle($('prof-handle').value);
  const bio = $('prof-bio').value.trim().slice(0, 220);
  const statusEmoji = $('prof-status-emoji').value.trim().slice(0, 12);
  const statusText = $('prof-status-text').value.trim().slice(0, 60);
  let avatarType = state.profileAvatarTypeDraft;
  let avatarValue = '';

  if (!displayName) {
    errEl.textContent = 'Display name is required.';
    errEl.classList.remove('hidden');
    return;
  }

  if (avatarType === 'emoji') {
    avatarValue = $('prof-avatar-emoji').value.trim().slice(0, 12) || '😊';
  } else if (avatarType === 'url') {
    const rawUrl = $('prof-avatar-url').value.trim();
    if (rawUrl && !isSafeHttpUrl(rawUrl)) {
      errEl.textContent = 'Please provide a valid https:// or http:// image URL.';
      errEl.classList.remove('hidden');
      return;
    }
    if (!rawUrl) avatarType = 'monogram';
    else avatarValue = rawUrl.slice(0, 500);
  }

  const ref = doc(db, 'publicProfiles', state.user.uid);
  try {
    await updateDoc(ref, {
      displayName,
      handle,
      bio,
      statusEmoji,
      statusText,
      avatarType,
      avatarValue,
      accentColor: state.profileAccentDraft,
      updatedAt: serverTimestamp(),
    });
    closeModal('profile-modal');
    showToast('Profile saved');
  } catch (err) {
    errEl.textContent = 'Could not save profile changes. Please try again.';
    errEl.classList.remove('hidden');
    handleFirestoreError(err, OperationType.UPDATE, `publicProfiles/${state.user.uid}`);
  }
}

/* ─── Emoji Picker ──────────────────────────────────────────────────── */
function renderEmojiPicker() {
  const catWrap = $('emoji-categories');
  const grid = $('emoji-grid');
  const queryText = $('emoji-search').value.trim().toLowerCase();

  catWrap.innerHTML = Object.keys(EMOJI_DATA)
    .map(
      (cat) =>
        `<button type="button" class="emoji-cat-btn${cat === state.activeEmojiCategory ? ' active' : ''}" data-emoji-cat="${cat}">${cat}</button>`,
    )
    .join('');

  let emojis = EMOJI_DATA[state.activeEmojiCategory] || [];
  if (queryText) {
    emojis = Object.values(EMOJI_DATA).flat().filter((em) => em.includes(queryText));
    if (emojis.length === 0) emojis = Object.values(EMOJI_DATA).flat().slice(0, 32);
  }

  grid.innerHTML = emojis
    .map((em) => `<button type="button" class="emoji-btn" data-insert-emoji="${em}">${em}</button>`)
    .join('');
}

function insertEmojiAtCursor(emoji) {
  const input = $('message-input');
  const start = input.selectionStart ?? input.value.length;
  const end = input.selectionEnd ?? input.value.length;
  input.value = input.value.slice(0, start) + emoji + input.value.slice(end);
  const pos = start + emoji.length;
  input.focus();
  input.setSelectionRange(pos, pos);
  autoResizeTextarea(input);
}

function autoResizeTextarea(el) {
  el.style.height = 'auto';
  el.style.height = `${Math.min(el.scrollHeight, 130)}px`;
}

/* ─── Navigation Tabs ───────────────────────────────────────────────── */
function setActiveTab(tab) {
  state.activeTab = tab;
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === tab);
  });
  const placeholders = {
    chats: 'Search conversations…',
    friends: 'Search friends…',
    requests: 'Filter requests…',
    discover: 'Search people by name or @handle…',
  };
  $('sidebar-search').placeholder = placeholders[tab] || 'Search…';
  renderSidebar();
}

/* ─── Event Binding ─────────────────────────────────────────────────── */
function bindEvents() {
  // Theme toggles
  $('theme-toggle-btn').addEventListener('click', toggleTheme);
  $('auth-theme-toggle').addEventListener('click', toggleTheme);

  // Google Sign-In
  $('google-signin-btn').addEventListener('click', async () => {
    const errEl = $('auth-error');
    errEl.classList.add('hidden');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      errEl.textContent = err?.code === 'auth/popup-closed-by-user'
        ? 'Sign-in popup was closed. Please try again.'
        : 'Sign-in failed. Please try again.';
      errEl.classList.remove('hidden');
    }
  });

  // Sign Out
  $('signout-btn').addEventListener('click', () => {
    openConfirm('Sign out', 'Are you sure you want to sign out of Kotha?', 'Sign out', async () => {
      clearSubscriptions();
      await signOut(auth);
    });
  });

  // Tabs & Subfilter
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => setActiveTab(btn.dataset.tab));
  });

  document.querySelectorAll('.subfilter-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.friendsSubfilter = btn.dataset.subfilter;
      document.querySelectorAll('.subfilter-btn').forEach((b) => {
        b.classList.toggle('active', b === btn);
      });
      renderSidebar();
    });
  });

  $('sidebar-search').addEventListener('input', (e) => {
    state.searchQuery = e.target.value;
    renderSidebar();
  });

  // Sidebar empty actions
  $('empty-discover-btn').addEventListener('click', () => setActiveTab('discover'));
  $('empty-group-btn').addEventListener('click', openCreateGroupModal);
  $('new-group-btn').addEventListener('click', openCreateGroupModal);

  // Profile modal triggers
  $('open-profile-btn').addEventListener('click', openProfileModal);
  $('footer-profile-btn').addEventListener('click', openProfileModal);
  $('profile-form').addEventListener('submit', handleSaveProfile);

  ['prof-name', 'prof-handle', 'prof-bio', 'prof-status-emoji', 'prof-status-text', 'prof-avatar-emoji', 'prof-avatar-url'].forEach(
    (id) => $(id).addEventListener('input', updateProfilePreview),
  );

  document.querySelectorAll('[data-avatar-type]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.profileAvatarTypeDraft = btn.dataset.avatarType;
      syncAvatarTypeUI();
      updateProfilePreview();
    });
  });

  $('prof-emoji-presets').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-prof-emoji]');
    if (!btn) return;
    $('prof-avatar-emoji').value = btn.dataset.profEmoji;
    updateProfilePreview();
  });

  // Group modal
  $('group-form').addEventListener('submit', handleCreateGroup);

  // Nickname modal
  $('nickname-form').addEventListener('submit', (e) => {
    e.preventDefault();
    saveNickname($('nickname-input').value);
  });
  $('clear-nickname-btn').addEventListener('click', () => saveNickname(''));

  // Confirm modal
  $('confirm-ok-btn').addEventListener('click', async () => {
    const cb = state.confirmCallback;
    state.confirmCallback = null;
    closeModal('confirm-modal');
    if (cb) await cb();
  });

  // Generic close modal buttons & backdrop click
  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
  });
  document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) backdrop.classList.add('hidden');
    });
  });

  // Chat header controls
  $('mobile-back-btn').addEventListener('click', () => {
    $('app-shell').classList.remove('mobile-chat-open');
    toggleDrawer(false);
  });
  $('header-info-btn').addEventListener('click', () => toggleDrawer());
  $('chat-header-profile-btn').addEventListener('click', () => toggleDrawer());
  $('close-drawer-btn').addEventListener('click', () => toggleDrawer(false));
  $('header-nickname-btn').addEventListener('click', () => {
    const conv = state.conversations.get(state.activeConvId);
    if (!conv || conv.type !== 'dm') return;
    const otherId = getOtherMemberId(conv);
    if (otherId) openPersonalNicknameModal(otherId);
  });

  $('blocked-unblock-btn').addEventListener('click', (e) => {
    const uid = e.currentTarget.dataset.unblockUid;
    if (uid) unblockUser(uid);
  });

  // Composer & Emoji picker
  const msgInput = $('message-input');
  msgInput.addEventListener('input', () => autoResizeTextarea(msgInput));
  msgInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      $('message-form').requestSubmit();
    }
  });
  $('message-form').addEventListener('submit', handleSendMessage);

  $('reply-cancel-btn').addEventListener('click', () => {
    state.replyTo = null;
    $('reply-bar').classList.add('hidden');
  });

  $('emoji-toggle-btn').addEventListener('click', (e) => {
    e.stopPropagation();
    const picker = $('emoji-picker');
    const willOpen = picker.classList.contains('hidden');
    picker.classList.toggle('hidden', !willOpen);
    e.currentTarget.setAttribute('aria-expanded', String(willOpen));
    if (willOpen) renderEmojiPicker();
  });

  $('emoji-search').addEventListener('input', renderEmojiPicker);

  $('emoji-picker').addEventListener('click', (e) => {
    e.stopPropagation();
    const catBtn = e.target.closest('[data-emoji-cat]');
    if (catBtn) {
      state.activeEmojiCategory = catBtn.dataset.emojiCat;
      renderEmojiPicker();
      return;
    }
    const emBtn = e.target.closest('[data-insert-emoji]');
    if (emBtn) {
      insertEmojiAtCursor(emBtn.dataset.insertEmoji);
    }
  });

  document.addEventListener('click', (e) => {
    const picker = $('emoji-picker');
    if (!picker.classList.contains('hidden') && !picker.contains(e.target) && e.target !== $('emoji-toggle-btn')) {
      picker.classList.add('hidden');
      $('emoji-toggle-btn').setAttribute('aria-expanded', 'false');
    }
  });

  // Delegated clicks for sidebar, messages, and drawer
  $('app-shell').addEventListener('click', (e) => {
    const openConvBtn = e.target.closest('[data-open-conv]');
    if (openConvBtn) {
      openConversation(openConvBtn.dataset.openConv);
      return;
    }

    const startDmBtn = e.target.closest('[data-start-dm]');
    if (startDmBtn) {
      openOrCreateDM(startDmBtn.dataset.startDm);
      return;
    }

    const sendReqBtn = e.target.closest('[data-send-req]');
    if (sendReqBtn) {
      sendFriendRequest(sendReqBtn.dataset.sendReq);
      return;
    }

    const acceptBtn = e.target.closest('[data-accept-req]');
    if (acceptBtn) {
      acceptFriendRequest(acceptBtn.dataset.acceptReq);
      return;
    }

    const declineBtn = e.target.closest('[data-decline-req]');
    if (declineBtn) {
      declineFriendRequest(declineBtn.dataset.declineReq);
      return;
    }

    const cancelBtn = e.target.closest('[data-cancel-req]');
    if (cancelBtn) {
      cancelFriendRequest(cancelBtn.dataset.cancelReq);
      return;
    }

    const nickBtn = e.target.closest('[data-nick-uid]');
    if (nickBtn) {
      openPersonalNicknameModal(nickBtn.dataset.nickUid);
      return;
    }

    const groupNickBtn = e.target.closest('[data-group-nick-uid]');
    if (groupNickBtn) {
      openGroupNicknameModal(groupNickBtn.dataset.groupNickUid);
      return;
    }

    const blockBtn = e.target.closest('[data-block-uid]');
    if (blockBtn) {
      const uid = blockBtn.dataset.blockUid;
      openConfirm(
        'Block user',
        `Block ${getRealName(uid)}? Neither of you will be able to send direct messages until unblocked.`,
        'Block',
        () => blockUser(uid),
      );
      return;
    }

    const unblockBtn = e.target.closest('[data-unblock-uid]');
    if (unblockBtn) {
      unblockUser(unblockBtn.dataset.unblockUid);
      return;
    }

    const unfriendBtn = e.target.closest('[data-unfriend-uid]');
    if (unfriendBtn) {
      const uid = unfriendBtn.dataset.unfriendUid;
      openConfirm(
        'Remove friend',
        `Remove ${getRealName(uid)} from your friends list?`,
        'Remove',
        () => removeFriend(uid),
      );
      return;
    }

    const addMemBtn = e.target.closest('[data-add-member]');
    if (addMemBtn) {
      addMemberToGroup(addMemBtn.dataset.addMember);
      return;
    }

    const remMemBtn = e.target.closest('[data-remove-member]');
    if (remMemBtn) {
      const uid = remMemBtn.dataset.removeMember;
      openConfirm(
        'Remove member',
        `Remove ${getRealName(uid)} from this group?`,
        'Remove',
        () => removeMemberFromGroup(uid),
      );
      return;
    }

    const openReactBtn = e.target.closest('[data-open-react]');
    if (openReactBtn) {
      e.stopPropagation();
      showQuickReactPopover(openReactBtn.dataset.openReact, openReactBtn);
      return;
    }

    const reactBtn = e.target.closest('[data-toggle-react]');
    if (reactBtn) {
      document.querySelectorAll('.quick-react-popover').forEach((el) => el.remove());
      toggleReaction(reactBtn.dataset.toggleReact, reactBtn.dataset.emoji);
      return;
    }

    const replyBtn = e.target.closest('[data-reply-msg]');
    if (replyBtn) {
      const msg = state.activeMessages.find((m) => m.id === replyBtn.dataset.replyMsg);
      if (msg) {
        state.replyTo = { id: msg.id, text: msg.text, senderId: msg.senderId };
        $('reply-bar-author').textContent = `Replying to ${getDisplayName(msg.senderId, state.activeConvId)}`;
        $('reply-bar-preview').textContent = msg.text;
        $('reply-bar').classList.remove('hidden');
        $('message-input').focus();
      }
      return;
    }

    const delBtn = e.target.closest('[data-delete-msg]');
    if (delBtn) {
      const msgId = delBtn.dataset.deleteMsg;
      openConfirm('Delete message', 'Delete this message for everyone in the chat?', 'Delete', () =>
        deleteMessage(msgId),
      );
    }
  });
}

/* ─── Boot Application ──────────────────────────────────────────────── */
async function init() {
  applyTheme(state.theme);
  bindEvents();

  let cfg;
  try {
    const res = await fetch('./firebase-applet-config.json');
    if (!res.ok) throw new Error('Config fetch failed');
    cfg = await res.json();
  } catch {
    $('boot-screen').innerHTML = `<div class="boot-mark"><span>Missing firebase-applet-config.json</span></div>`;
    return;
  }

  app = initializeApp(cfg);
  auth = getAuth(app);
  db = getFirestore(app, cfg.firestoreDatabaseId);

  testConnection();

  onAuthStateChanged(auth, async (user) => {
    $('boot-screen').classList.add('hidden');
    if (!user) {
      clearSubscriptions();
      state.user = null;
      state.myProfile = null;
      state.activeConvId = null;
      $('app-shell').classList.add('hidden');
      $('auth-screen').classList.remove('hidden');
      return;
    }

    state.user = user;
    $('auth-screen').classList.add('hidden');
    $('app-shell').classList.remove('hidden');

    try {
      await ensureUserProfiles(user);
      startSubscriptions(user.uid);
    } catch (err) {
      console.error('Initialization error:', err);
      showToast('Failed to load profile data. Please refresh.', true);
    }
  });
}

init();
