/* দোকান হিসাব: অ্যাপের ফাইল জমিয়ে রাখে, যাতে নেট ছাড়াও অ্যাপ খোলে। ডেটা Firebase নিজেই জমায়। */
const V = "dokan-hisab-v10";
const SHELL = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

function cacheable(u) {
  if (u.origin === self.location.origin) return true;
  if (u.hostname === "cdnjs.cloudflare.com") return true;
  if (u.hostname === "fonts.googleapis.com" || u.hostname === "fonts.gstatic.com") return true;
  if (u.hostname === "www.gstatic.com" && u.pathname.startsWith("/firebasejs/")) return true;
  return false; /* Firestore, লগইন ইত্যাদি সরাসরি নেটে যায় */
}

self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET") return;
  const u = new URL(r.url);
  if (!cacheable(u)) return;
  if (r.mode === "navigate") {
    e.respondWith(
      fetch(r).then(res => { const c = res.clone(); caches.open(V).then(x => x.put("index.html", c)); return res; })
        .catch(() => caches.match("index.html").then(m => m || caches.match("./")))
    );
    return;
  }
  e.respondWith(
    caches.match(r).then(hit => {
      const net = fetch(r).then(res => {
        if (res && (res.ok || res.type === "opaque")) { const c = res.clone(); caches.open(V).then(x => x.put(r, c)); }
        return res;
      }).catch(() => hit);
      return hit || net;
    })
  );
});
