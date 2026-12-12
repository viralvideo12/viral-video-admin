import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getAuth,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  setDoc,
  query,
  orderBy,
  serverTimestamp,
  getCountFromServer
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { firebaseConfig, isFirebaseConfigured } from "../../FIREBASE/firebase-config.js";

// ----------------------------------------------------------------------------
// State
// ----------------------------------------------------------------------------
let auth = null;
let db = null;
let videosCache = [];
let currentSettings = {
  siteName: "Vial Video",
  heroBadge: "ফ্রি এইচডি ভিডিও ও হাই-স্পিড অ্যাক্সেস",
  heroTitle: "স্বাগতম Vial Video-তে",
  heroSubtitle: "যেকোনো ভিডিওর ডেমো ইমেজে ক্লিক করে নির্ধারিত বিজ্ঞাপন দেখুন এবং আমাদের অফিসিয়াল চ্যানেলে যুক্ত হোন।",
  footerText: "© ২০২৬ Vial Video — সর্বস্বত্ব সংরক্ষিত",
  adEnabled: true,
  entryAdEnabled: true,
  entryAdTitle: "স্বাগতম Vial Video-তে!",
  entryAdDesc: "আমাদের ফ্রি সেবা চালু রাখতে নিচের বিজ্ঞাপনটি ভিজিট করুন অথবা সরাসরি ওয়েবসাইটে প্রবেশ করুন।",
  directLink1: "",
  directLink2: "",
  adLimit: 2,
  whatsappLink: "",
  telegramLink: "",
  cloudinaryCloudName: "",
  cloudinaryUploadPreset: ""
};

// ----------------------------------------------------------------------------
// DOM Elements
// ----------------------------------------------------------------------------
const configWarning = document.getElementById("configWarning");
const loginSection = document.getElementById("loginSection");
const dashboardSection = document.getElementById("dashboardSection");
const loginForm = document.getElementById("loginForm");
const loginError = document.getElementById("loginError");
const adminEmailDisplay = document.getElementById("adminEmailDisplay");
const logoutBtn = document.getElementById("logoutBtn");

const statTotalUsers = document.getElementById("statTotalUsers");
const statTotalVideos = document.getElementById("statTotalVideos");
const statTotalViews = document.getElementById("statTotalViews");
const statAdLimit = document.getElementById("statAdLimit");

const videoForm = document.getElementById("videoForm");
const videoFormTitle = document.getElementById("videoFormTitle");
const editVideoId = document.getElementById("editVideoId");
const cancelEditBtn = document.getElementById("cancelEditBtn");
const videoCategory = document.getElementById("videoCategory");
const customCategoryWrap = document.getElementById("customCategoryWrap");
const customCategoryInput = document.getElementById("customCategoryInput");
const demoImageFile = document.getElementById("demoImageFile");
const uploadCloudinaryBtn = document.getElementById("uploadCloudinaryBtn");
const uploadProgressWrap = document.getElementById("uploadProgressWrap");
const uploadProgressBar = document.getElementById("uploadProgressBar");
const videoThumbnailUrl = document.getElementById("videoThumbnailUrl");
const thumbPreviewWrap = document.getElementById("thumbPreviewWrap");
const thumbPreviewImg = document.getElementById("thumbPreviewImg");
const adminVideoList = document.getElementById("adminVideoList");
const adminVideoCountBadge = document.getElementById("adminVideoCountBadge");

const adsForm = document.getElementById("adsForm");
const settingsForm = document.getElementById("settingsForm");
const adminToast = document.getElementById("adminToast");

// ----------------------------------------------------------------------------
// Helpers
// ----------------------------------------------------------------------------
function toBanglaNumber(num) {
  const bn = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
  return String(num).replace(/\d/g, (d) => bn[Number(d)]);
}

function showToast(msg) {
  adminToast.textContent = msg;
  adminToast.classList.remove("hidden");
  clearTimeout(window.__adminToastTimer);
  window.__adminToastTimer = setTimeout(() => adminToast.classList.add("hidden"), 3200);
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// ----------------------------------------------------------------------------
// Initialization & Auth State
// ----------------------------------------------------------------------------
if (!isFirebaseConfigured()) {
  configWarning.classList.remove("hidden");
} else {
  const app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);

  onAuthStateChanged(auth, async (user) => {
    if (!user) {
      loginSection.classList.remove("hidden");
      dashboardSection.classList.add("hidden");
      return;
    }

    // Verify user is listed in Firestore admins/{uid}
    try {
      const adminSnap = await getDoc(doc(db, "admins", user.uid));
      if (!adminSnap.exists()) {
        await signOut(auth);
        loginError.textContent = "এই অ্যাকাউন্টটির অ্যাডমিন অনুমতি নেই। Firestore-এ admins কালেকশন চেক করুন।";
        loginError.classList.remove("hidden");
        return;
      }

      adminEmailDisplay.textContent = user.email;
      loginSection.classList.add("hidden");
      dashboardSection.classList.remove("hidden");
      await refreshDashboard();
    } catch (err) {
      console.error("Admin verification error:", err);
      loginError.textContent = "অনুমতি যাচাই করতে সমস্যা হয়েছে।";
      loginError.classList.remove("hidden");
    }
  });
}

// Login Form Submit
loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!auth) {
    showToast("প্রথমে FIREBASE/firebase-config.js কনফিগার করুন।");
    return;
  }

  loginError.classList.add("hidden");
  const email = document.getElementById("loginEmail").value.trim();
  const password = document.getElementById("loginPassword").value;

  const btn = document.getElementById("loginSubmitBtn");
  btn.disabled = true;
  btn.textContent = "লগইন হচ্ছে...";

  try {
    await signInWithEmailAndPassword(auth, email, password);
  } catch (err) {
    loginError.textContent = "ইমেইল অথবা পাসওয়ার্ড সঠিক নয়।";
    loginError.classList.remove("hidden");
  } finally {
    btn.disabled = false;
    btn.textContent = "লগইন করুন";
  }
});

logoutBtn.addEventListener("click", async () => {
  if (auth) await signOut(auth);
});

// ----------------------------------------------------------------------------
// Tabs Navigation
// ----------------------------------------------------------------------------
document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
    document.querySelectorAll(".tab-panel").forEach((p) => p.classList.add("hidden"));
    btn.classList.add("active");
    document.getElementById(btn.dataset.tab).classList.remove("hidden");
  });
});

// ----------------------------------------------------------------------------
// Load Dashboard Data
// ----------------------------------------------------------------------------
async function refreshDashboard() {
  await Promise.all([loadSettings(), loadVideos(), loadUsersCount()]);
}

async function loadUsersCount() {
  try {
    const snapshot = await getCountFromServer(collection(db, "users"));
    statTotalUsers.textContent = toBanglaNumber(snapshot.data().count);
  } catch (err) {
    console.warn("User count error:", err);
    statTotalUsers.textContent = "০";
  }
}

async function loadSettings() {
  try {
    const snap = await getDoc(doc(db, "settings", "general"));
    if (snap.exists()) {
      currentSettings = { ...currentSettings, ...snap.data() };
    }
    populateSettingsForms();
  } catch (err) {
    console.error("Load settings failed:", err);
  }
}

function populateSettingsForms() {
  document.getElementById("adEnabled").checked = Boolean(currentSettings.adEnabled);
  document.getElementById("entryAdEnabled").checked = Boolean(currentSettings.entryAdEnabled);
  document.getElementById("directLink1").value = currentSettings.directLink1 || "";
  document.getElementById("directLink2").value = currentSettings.directLink2 || "";
  document.getElementById("adLimit").value = currentSettings.adLimit ?? 2;
  document.getElementById("entryAdTitle").value = currentSettings.entryAdTitle || "";
  document.getElementById("entryAdDesc").value = currentSettings.entryAdDesc || "";

  document.getElementById("whatsappLink").value = currentSettings.whatsappLink || "";
  document.getElementById("telegramLink").value = currentSettings.telegramLink || "";
  document.getElementById("cloudinaryCloudName").value = currentSettings.cloudinaryCloudName || "";
  document.getElementById("cloudinaryUploadPreset").value = currentSettings.cloudinaryUploadPreset || "";
  document.getElementById("siteName").value = currentSettings.siteName || "Vial Video";
  document.getElementById("heroBadge").value = currentSettings.heroBadge || "";
  document.getElementById("heroTitle").value = currentSettings.heroTitle || "";
  document.getElementById("heroSubtitle").value = currentSettings.heroSubtitle || "";
  document.getElementById("footerText").value = currentSettings.footerText || "";

  statAdLimit.textContent = `${toBanglaNumber(currentSettings.adLimit ?? 2)}টি`;
}

async function loadVideos() {
  const q = query(collection(db, "videos"), orderBy("createdAt", "desc"));
  const snap = await getDocs(q);
  videosCache = snap.docs.map((d) => ({ id: d.id, ...d.data() }));

  const totalViews = videosCache.reduce((sum, v) => sum + (Number(v.views) || 0), 0);
  statTotalVideos.textContent = toBanglaNumber(videosCache.length);
  statTotalViews.textContent = toBanglaNumber(totalViews);
  adminVideoCountBadge.textContent = `${toBanglaNumber(videosCache.length)}টি ভিডিও`;

  renderAdminVideoList();
}

function renderAdminVideoList() {
  if (videosCache.length === 0) {
    adminVideoList.innerHTML = `<p class="muted-text">এখনো কোনো ভিডিও যোগ করা হয়নি।</p>`;
    return;
  }

  adminVideoList.innerHTML = "";
  videosCache.forEach((video) => {
    const row = document.createElement("div");
    row.className = "admin-video-item";
    row.innerHTML = `
      <div class="item-left">
        <img src="${escapeHtml(video.thumbnailUrl)}" alt="${escapeHtml(video.title)}" />
        <div class="item-info">
          <h4>${escapeHtml(video.title)}</h4>
          <div class="item-meta">
            <span>📁 ${escapeHtml(video.category)}</span>
            <span>⏱ ${escapeHtml(video.duration)}</span>
            <span>👁 ${toBanglaNumber(video.views || 0)} ভিউ</span>
          </div>
        </div>
      </div>
      <div class="item-actions">
        <button type="button" class="btn-outline edit-btn">এডিট</button>
        <button type="button" class="btn-danger-outline delete-btn">ডিলিট</button>
      </div>
    `;

    row.querySelector(".edit-btn").addEventListener("click", () => startEditVideo(video));
    row.querySelector(".delete-btn").addEventListener("click", () => handleDeleteVideo(video));
    adminVideoList.appendChild(row);
  });
}

// ----------------------------------------------------------------------------
// Cloudinary Demo Image Upload (Unsigned Preset)
// ----------------------------------------------------------------------------
uploadCloudinaryBtn.addEventListener("click", async () => {
  const file = demoImageFile.files[0];
  if (!file) {
    showToast("প্রথমে একটি ডেমো ইমেজ ফাইল সিলেক্ট করুন।");
    return;
  }

  const cloudName = (currentSettings.cloudinaryCloudName || "").trim();
  const uploadPreset = (currentSettings.cloudinaryUploadPreset || "").trim();

  if (!cloudName || !uploadPreset) {
    showToast("প্রথমে 'চ্যানেল ও সেটিংস' ট্যাবে Cloudinary Cloud Name এবং Preset সেভ করুন।");
    return;
  }

  uploadProgressWrap.classList.remove("hidden");
  uploadProgressBar.style.width = "30%";
  uploadCloudinaryBtn.disabled = true;
  uploadCloudinaryBtn.textContent = "আপলোড হচ্ছে...";

  try {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("upload_preset", uploadPreset);

    const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
      method: "POST",
      body: formData
    });

    uploadProgressBar.style.width = "85%";
    const data = await res.json();

    if (!res.ok || !data.secure_url) {
      throw new Error(data.error?.message || "Upload failed");
    }

    uploadProgressBar.style.width = "100%";
    videoThumbnailUrl.value = data.secure_url;
    thumbPreviewImg.src = data.secure_url;
    thumbPreviewWrap.classList.remove("hidden");
    showToast("ডেমো ইমেজ সফলভাবে Cloudinary-তে আপলোড হয়েছে!");
  } catch (err) {
    console.error("Cloudinary upload error:", err);
    showToast("Cloudinary আপলোড ব্যর্থ হয়েছে: " + err.message);
  } finally {
    uploadCloudinaryBtn.disabled = false;
    uploadCloudinaryBtn.textContent = "Cloudinary-তে আপলোড করুন";
    setTimeout(() => {
      uploadProgressWrap.classList.add("hidden");
      uploadProgressBar.style.width = "0%";
    }, 800);
  }
});

videoThumbnailUrl.addEventListener("input", () => {
  const val = videoThumbnailUrl.value.trim();
  if (val.startsWith("http")) {
    thumbPreviewImg.src = val;
    thumbPreviewWrap.classList.remove("hidden");
  } else {
    thumbPreviewWrap.classList.add("hidden");
  }
});

// Category selector custom toggle
videoCategory.addEventListener("change", () => {
  if (videoCategory.value === "__custom__") {
    customCategoryWrap.classList.remove("hidden");
  } else {
    customCategoryWrap.classList.add("hidden");
  }
});

// ----------------------------------------------------------------------------
// Add / Edit / Delete Video
// ----------------------------------------------------------------------------
videoForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const title = document.getElementById("videoTitle").value.trim();
  const duration = document.getElementById("videoDuration").value.trim();
  const thumbnailUrl = videoThumbnailUrl.value.trim();
  let category = videoCategory.value;

  if (category === "__custom__") {
    category = customCategoryInput.value.trim();
  }

  if (!title || !category || !duration || !thumbnailUrl) {
    showToast("সবগুলো প্রয়োজনীয় তথ্য পূরণ করুন।");
    return;
  }

  const btn = document.getElementById("saveVideoBtn");
  btn.disabled = true;
  btn.textContent = "সেভ হচ্ছে...";

  try {
    const id = editVideoId.value;
    if (id) {
      await updateDoc(doc(db, "videos", id), {
        title,
        category,
        duration,
        thumbnailUrl,
        updatedAt: serverTimestamp()
      });
      showToast("ভিডিও সফলভাবে আপডেট হয়েছে!");
    } else {
      await addDoc(collection(db, "videos"), {
        title,
        category,
        duration,
        thumbnailUrl,
        views: 0,
        clicks: 0,
        createdAt: serverTimestamp()
      });
      showToast("নতুন ভিডিও সফলভাবে যোগ করা হয়েছে!");
    }

    resetVideoForm();
    await loadVideos();
  } catch (err) {
    console.error("Save video error:", err);
    showToast("ভিডিও সেভ করতে সমস্যা হয়েছে: " + err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = editVideoId.value ? "ভিডিও আপডেট করুন" : "ভিডিও সেভ করুন";
  }
});

function startEditVideo(video) {
  editVideoId.value = video.id;
  videoFormTitle.textContent = "ভিডিও এডিট করুন";
  cancelEditBtn.classList.remove("hidden");
  document.getElementById("saveVideoBtn").textContent = "ভিডিও আপডেট করুন";

  document.getElementById("videoTitle").value = video.title || "";
  document.getElementById("videoDuration").value = video.duration || "00:00";
  videoThumbnailUrl.value = video.thumbnailUrl || "";
  thumbPreviewImg.src = video.thumbnailUrl || "";
  thumbPreviewWrap.classList.toggle("hidden", !video.thumbnailUrl);

  const stdCats = ["ট্রেন্ডিং", "মিউজিক", "টেক", "বিনোদন"];
  if (stdCats.includes(video.category)) {
    videoCategory.value = video.category;
    customCategoryWrap.classList.add("hidden");
  } else {
    videoCategory.value = "__custom__";
    customCategoryWrap.classList.remove("hidden");
    customCategoryInput.value = video.category || "";
  }

  window.scrollTo({ top: 0, behavior: "smooth" });
}

function resetVideoForm() {
  videoForm.reset();
  editVideoId.value = "";
  videoFormTitle.textContent = "নতুন ভিডিও যোগ করুন (ডেমো ইমেজ সহ)";
  cancelEditBtn.classList.add("hidden");
  customCategoryWrap.classList.add("hidden");
  thumbPreviewWrap.classList.add("hidden");
  document.getElementById("saveVideoBtn").textContent = "ভিডিও সেভ করুন";
}

cancelEditBtn.addEventListener("click", resetVideoForm);

async function handleDeleteVideo(video) {
  if (!confirm(`আপনি কি নিশ্চিতভাবে "${video.title}" ভিডিওটি ডিলিট করতে চান?`)) return;
  try {
    await deleteDoc(doc(db, "videos", video.id));
    showToast("ভিডিও ডিলিট করা হয়েছে।");
    await loadVideos();
  } catch (err) {
    console.error("Delete video error:", err);
    showToast("ডিলিট করতে সমস্যা হয়েছে।");
  }
}

// ----------------------------------------------------------------------------
// Save Ad Settings & General Settings
// ----------------------------------------------------------------------------
adsForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const payload = {
    adEnabled: document.getElementById("adEnabled").checked,
    entryAdEnabled: document.getElementById("entryAdEnabled").checked,
    directLink1: document.getElementById("directLink1").value.trim(),
    directLink2: document.getElementById("directLink2").value.trim(),
    adLimit: Math.max(0, parseInt(document.getElementById("adLimit").value || "2", 10)),
    entryAdTitle: document.getElementById("entryAdTitle").value.trim(),
    entryAdDesc: document.getElementById("entryAdDesc").value.trim(),
    updatedAt: serverTimestamp()
  };

  try {
    await setDoc(doc(db, "settings", "general"), payload, { merge: true });
    currentSettings = { ...currentSettings, ...payload };
    statAdLimit.textContent = `${toBanglaNumber(payload.adLimit)}টি`;
    showToast("বিজ্ঞাপন সেটিংস সফলভাবে সেভ হয়েছে!");
  } catch (err) {
    console.error("Save ads error:", err);
    showToast("বিজ্ঞাপন সেটিংস সেভ করা যায়নি।");
  }
});

settingsForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const payload = {
    whatsappLink: document.getElementById("whatsappLink").value.trim(),
    telegramLink: document.getElementById("telegramLink").value.trim(),
    cloudinaryCloudName: document.getElementById("cloudinaryCloudName").value.trim(),
    cloudinaryUploadPreset: document.getElementById("cloudinaryUploadPreset").value.trim(),
    siteName: document.getElementById("siteName").value.trim() || "Vial Video",
    heroBadge: document.getElementById("heroBadge").value.trim(),
    heroTitle: document.getElementById("heroTitle").value.trim(),
    heroSubtitle: document.getElementById("heroSubtitle").value.trim(),
    footerText: document.getElementById("footerText").value.trim(),
    updatedAt: serverTimestamp()
  };

  try {
    await setDoc(doc(db, "settings", "general"), payload, { merge: true });
    currentSettings = { ...currentSettings, ...payload };
    showToast("চ্যানেল ও ওয়েবসাইট সেটিংস সফলভাবে সেভ হয়েছে!");
  } catch (err) {
    console.error("Save settings error:", err);
    showToast("সেটিংস সেভ করতে সমস্যা হয়েছে।");
  }
});
