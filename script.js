// ====== PIXAVERSE MAIN SCRIPT WITH FIREBASE CLOUD STORAGE ======
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.0/firebase-app.js";
import { getFirestore, collection, addDoc, getDocs, deleteDoc, doc } from "https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js";
import { getStorage, ref, uploadBytes, getDownloadURL, deleteObject } from "https://www.gstatic.com/firebasejs/11.0.0/firebase-storage.js";

// ====== FIREBASE CONFIG ======
const firebaseConfig = {
  apiKey: "AIzaSyA9ThwhOBrK9PG7pfDVaW_2XhGy4v65Iqg",
  authDomain: "pixaverse-7b390.firebaseapp.com",
  projectId: "pixaverse-7b390",
  storageBucket: "pixaverse-7b390.firebasestorage.app",
  messagingSenderId: "579092073161",
  appId: "1:579092073161:web:794d7408472b30a63edb18",
  measurementId: "G-Y5ZCP1XZSD"
};

// ====== INIT FIREBASE ======
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const storage = getStorage(app);

// ====== MAIN FUNCTION ======
document.addEventListener("DOMContentLoaded", async () => {
  const menuBtn = document.getElementById("menuBtn");
  const menu = document.getElementById("menu");
  const uploadBtn = document.getElementById("uploadBtn");
  const lockBtn = document.getElementById("lockBtn");
  const searchInput = document.getElementById("searchInput");
  const adminTitle = document.getElementById("adminLink");
  const wallpapersSection = document.getElementById("wallpapers");
  const cardTmpl = document.getElementById("cardTmpl");

  const uploadPopup = document.getElementById("uploadPopup");
  const popupCategory = document.getElementById("popupCategory");
  const popupRatio = document.getElementById("popupRatio");
  const popupOk = document.getElementById("popupOk");
  const popupCancel = document.getElementById("popupCancel");

  // ====== ADMIN MODE ======
  uploadBtn.classList.add("hidden-btn");
  lockBtn.classList.add("hidden-btn");
  const isAdmin = localStorage.getItem("pixaverseAdmin") === "true";
  if (isAdmin) {
    uploadBtn.classList.remove("hidden-btn");
    lockBtn.classList.remove("hidden-btn");
  }

  adminTitle.addEventListener("click", () => {
    const password = prompt("Enter admin password:");
    if (password === "pix@1535") {
      localStorage.setItem("pixaverseAdmin", "true");
      uploadBtn.classList.remove("hidden-btn");
      lockBtn.classList.remove("hidden-btn");
      alert("Admin Unlocked ✅");
    } else {
      alert("Incorrect password ❌");
    }
  });

  lockBtn.addEventListener("click", () => {
    localStorage.removeItem("pixaverseAdmin");
    uploadBtn.classList.add("hidden-btn");
    lockBtn.classList.add("hidden-btn");
    alert("Admin Locked 🔒");
  });

  menuBtn.addEventListener("click", () => menu.classList.toggle("open"));

  // ====== LOAD WALLPAPERS FROM FIRESTORE ======
  wallpapersSection.innerHTML = `<div class="empty">Loading wallpapers...</div>`;
  await loadWallpapers();

  // ====== UPLOAD FLOW ======
  let selectedFiles = [];
  uploadBtn.addEventListener("click", () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.multiple = true;
    input.addEventListener("change", (e) => {
      selectedFiles = Array.from(e.target.files);
      if (selectedFiles.length) uploadPopup.classList.remove("hidden");
    });
    input.click();
  });

  popupCancel.addEventListener("click", () => {
    uploadPopup.classList.add("hidden");
    selectedFiles = [];
  });

  popupOk.addEventListener("click", async () => {
    const cat = popupCategory.value;
    const ratio = popupRatio.value;
    if (!cat || !ratio) return alert("Please choose both category and ratio.");
    uploadPopup.classList.add("hidden");

    for (const file of selectedFiles) {
      await uploadWallpaperToFirebase(file, cat, ratio);
    }

    selectedFiles = [];
    popupCategory.value = "";
    popupRatio.value = "";
  });

  // ====== FIREBASE FUNCTIONS ======
  async function uploadWallpaperToFirebase(file, category, ratio) {
    try {
      const id = Date.now() + Math.random().toString(36).substring(2, 8);
      const storageRef = ref(storage, `wallpapers/${id}_${file.name}`);
      await uploadBytes(storageRef, file);
      const downloadURL = await getDownloadURL(storageRef);

      const wallpaperObj = {
        id,
        name: file.name.replace(/\.[^.]+$/, ""),
        src: downloadURL,
        category,
        ratio,
        date: new Date().toLocaleString(),
      };

      await addDoc(collection(db, "wallpapers"), wallpaperObj);
      renderWallpaper(wallpaperObj);
      alert(`Uploaded: ${file.name}`);
    } catch (err) {
      console.error("Upload failed:", err);
      alert("Upload failed. Check console for details.");
    }
  }

  async function loadWallpapers() {
    try {
      const querySnapshot = await getDocs(collection(db, "wallpapers"));
      wallpapersSection.innerHTML = "";
      if (querySnapshot.empty) {
        wallpapersSection.innerHTML = `<div class="empty">No Wallpapers Uploaded Yet</div>`;
        return;
      }
      querySnapshot.forEach((docSnap) => {
        const w = docSnap.data();
        w.docId = docSnap.id;
        renderWallpaper(w);
      });
    } catch (err) {
      console.error("Error loading wallpapers:", err);
      wallpapersSection.innerHTML = `<div class="empty">Failed to load wallpapers ❌</div>`;
    }
  }

  // ====== RENDER WALLPAPER ======
  function renderWallpaper(w) {
    const clone = cardTmpl.content.cloneNode(true);
    const imgEl = clone.querySelector("img");
    const badgeEl = clone.querySelector(".badge");
    const card = clone.querySelector(".card");

    imgEl.src = w.src;
    imgEl.alt = `${w.category} ${w.ratio}`;
    badgeEl.textContent = `${w.category} • ${w.ratio}`;
    card.dataset.category = w.category;
    card.dataset.ratio = w.ratio;
    card.dataset.id = w.id;

    imgEl.addEventListener("click", () => openPreviewWindow(w));

    wallpapersSection.prepend(clone);
    const empty = wallpapersSection.querySelector(".empty");
    if (empty) empty.remove();
  }

  // ====== PREVIEW WINDOW ======
  function openPreviewWindow(w) {
    const adminMode = localStorage.getItem("pixaverseAdmin") === "true";
    const win = window.open("", "_blank");
    win.document.write(`
      <!doctype html><html><head><meta charset='utf-8'>
      <meta name='viewport' content='width=device-width,initial-scale=1'>
      <title>${w.category}_${w.ratio}</title>
      <style>
        html,body{height:100%;margin:0;background:#000;color:#fff;font-family:sans-serif}
        .wrap{display:flex;align-items:center;justify-content:center;height:100%}
        img{max-width:100%;max-height:100%}
        .controls{position:fixed;top:16px;right:16px;display:flex;gap:8px;z-index:1000}
        button{background:rgba(255,255,255,0.12);border:none;color:#fff;padding:8px 12px;border-radius:8px;cursor:pointer}
        button:hover{background:rgba(255,255,255,0.24)}
      </style>
      </head><body>
      <div class='controls'>
        <button id='dl'>⬇️ Download</button>
        <button id='sh'>🔗 Share</button>
        ${adminMode ? "<button id='del'>🗑️ Delete</button>" : ""}
      </div>
      <div class='wrap'><img src='${w.src}' alt='${w.category}_${w.ratio}'></div>
      <script>
        document.getElementById('dl').onclick = () => {
          const a = document.createElement('a');
          a.href = '${w.src}';
          a.download = '${w.category}_${w.ratio}';
          a.click();
        };
        document.getElementById('sh').onclick = () => {
          if (navigator.share) {
            navigator.share({ title: '${w.category}_${w.ratio}', url: '${w.src}' });
          } else {
            alert('Sharing not supported.');
          }
        };
        ${adminMode ? `
        document.getElementById('del').onclick = () => {
          if (confirm('Delete this wallpaper?')) {
            window.opener.postMessage({ type: 'deleteWallpaper', id: '${w.id}', src: '${w.src}' }, '*');
            window.close();
          }
        };` : ""}
      <\/script>
      </body></html>
    `);
  }

  // ====== DELETE WALLPAPER ======
  window.addEventListener("message", async (e) => {
    if (e.data && e.data.type === "deleteWallpaper") {
      await deleteWallpaper(e.data.id, e.data.src);
    }
  });

  async function deleteWallpaper(id, src) {
    if (!confirm("Are you sure you want to delete this wallpaper?")) return;

    try {
      // Delete Firestore record
      const querySnapshot = await getDocs(collection(db, "wallpapers"));
      let targetDoc = null;
      querySnapshot.forEach((docSnap) => {
        const data = docSnap.data();
        if (data.id === id || data.src === src) {
          targetDoc = docSnap.id;
        }
      });

      if (targetDoc) {
        await deleteDoc(doc(db, "wallpapers", targetDoc));
      }

      // Delete from Storage
      const fileRef = ref(storage, src);
      await deleteObject(fileRef).catch(() => console.log("Storage delete skipped (not found)"));

      // Remove from UI
      document.querySelectorAll(".card").forEach(card => {
        if (card.dataset.id === id) card.remove();
      });

      alert("Wallpaper deleted successfully!");
    } catch (err) {
      console.error("Delete error:", err);
      alert("Failed to delete wallpaper ❌");
    }
  }

  // ====== SEARCH ======
  searchInput.addEventListener("input", () => {
    const query = searchInput.value.toLowerCase();
    document.querySelectorAll(".card").forEach(card => {
      const badge = card.querySelector(".badge")?.textContent.toLowerCase() || "";
      card.style.display = badge.includes(query) ? "" : "none";
    });
  });
});
