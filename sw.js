importScripts("https://www.gstatic.com/firebasejs/13.5.1/firebase-app-compat.js","https://www.gstatic.com/firebasejs/13.5.1/firebase-messaging-compat.js");
firebase.initializeApp({apiKey:"AIzaSyBw619eJddqWZtAKzSGSngsF4A6EPsruG8",authDomain:"machokoto-era.firebaseapp.com",projectId:"machokoto-era",storageBucket:"machokoto-era.firebasestorage.app",messagingSenderId:"846036641456",appId:"1:846036641456:web:28455f7f03a9f0e363bd75",measurementId:"G-BFBLS76VVH"});
const messaging=firebase.messaging();
messaging.onBackgroundMessage(payload=>{if(payload.notification)return;return self.registration.showNotification(payload.data?.title||"THE MACHOKOTO ERA",{body:payload.data?.body||"New update",icon:"./logo.png"});});
self.addEventListener("notificationclick",event=>{event.notification.close();const url=new URL("./",self.location.href).href;event.waitUntil(clients.matchAll({type:"window",includeUncontrolled:true}).then(windows=>{for(const w of windows){if(w.url===url&&"focus" in w)return w.focus();}return clients.openWindow(url);}));});
const CACHE = "machokoto-era-v2";
const CORE = ["./", "./index.html", "./logo.png", "./manifest.webmanifest"];
self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith("machokoto-era-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;
  if (request.mode === "navigate") {
    event.respondWith(fetch(request).then(response => {
      if (response.ok) { const copy = response.clone(); event.waitUntil(caches.open(CACHE).then(cache => cache.put("./index.html", copy))); }
      if (!response.ok) return caches.match("./index.html").then(hit => hit || response);
      return response;
    }).catch(() => caches.match("./index.html")));
    return;
  }
  event.respondWith(caches.match(request).then(hit => hit || fetch(request)));
});
