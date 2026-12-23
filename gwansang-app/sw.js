// 김관상 베타 — 홈 화면 앱용 서비스워커
// 화면(html)은 늘 새로 받고(안 되면 저장본), 그림·모델·스크립트는 한 번 받으면 저장해 두고 씀.
// 얼굴·손 사진은 여기 거치지 않음(폰 안에서만 처리, 저장 안 함).
const CACHE = 'gs-beta-10';

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  if (req.headers.has('range')) return; // 소리·영상 조각 요청은 그대로 통과 (아이폰은 저장본을 통째로 주면 재생을 못 함)
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  // 화면: 네트워크 먼저 → 새 버전 바로 반영, 오프라인이면 저장본
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put('./', copy));
          return res;
        })
        .catch(() => caches.match('./')),
    );
    return;
  }

  // 나머지(이름에 해시 붙은 스크립트, 캐릭터 그림, 모델, wasm): 저장본 먼저
  e.respondWith(
    caches.match(req).then(
      (hit) =>
        hit ||
        fetch(req).then((res) => {
          if (res.ok && res.type === 'basic') {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        }),
    ),
  );
});
