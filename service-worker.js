
const CACHE_NAME = "rahgard-pwa-v1";
const CACHE_PREFIX = "rahgard-pwa-";

const APP_SHELL = [
  "./",
  "./index.html"
];

// نصب و ذخیره فایل‌های اصلی برنامه
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

// فعال‌سازی و حذف Cache نسخه‌های قدیمی
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames
            .filter((name) =>
              name.startsWith(CACHE_PREFIX) &&
              name !== CACHE_NAME
            )
            .map((name) => caches.delete(name))
        );
      })
      .then(() => self.clients.claim())
  );
});

// مدیریت درخواست‌ها و پشتیبانی آفلاین
self.addEventListener("fetch", (event) => {
  const request = event.request;

  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // فایل‌های خارجی را Cache نکن
  if (url.origin !== self.location.origin) return;

  // درخواست صفحه اصلی: ابتدا شبکه، سپس Cache
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();

            caches.open(CACHE_NAME)
              .then((cache) => cache.put(request, copy));
          }

          return response;
        })
        .catch(async () => {
          return (
            await caches.match(request)
          ) || (
            await caches.match("./index.html")
          ) || Response.error();
        })
    );

    return;
  }

  // سایر فایل‌های محلی: ابتدا Cache، سپس شبکه
  event.respondWith(
    caches.match(request)
      .then((cachedResponse) => {
        if (cachedResponse) return cachedResponse;

        return fetch(request).then((response) => {
          if (response.ok && response.type === "basic") {
            const copy = response.clone();

            caches.open(CACHE_NAME)
              .then((cache) => cache.put(request, copy));
          }

          return response;
        });
      })
  );
});
