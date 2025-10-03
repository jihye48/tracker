// ===================== Tracker.js =====================
// 사용자의 웹사이트에 삽입되는 추적 스크립트
// 1. 사용자 ID(config) 저장
// 2. 페이지뷰 등 이벤트 수집
// 3. 서버(/collect 엔드포인트)로 안전하게 전송
// =======================================================

//================사용자 입력 코드==============
// <script>
// (function() {
// var s = document.createElement('script');
// s.src = "https://harley-postantennal-noncommendably.ngrok-free.dev/tracker.js"; 
// s.async = true;
// document.head.appendChild(s);
// })();
// </script>

(function() {
  // ------------------------------
  // 추적 서버 URL 자동 탐지 함수
  // ------------------------------
//   function resolveTrackingUrl() {
//     // (1) window.ANALYTICS_ENDPOINT 전역 변수 설정 시 우선 사용
//     if (window.ANALYTICS_ENDPOINT) return window.ANALYTICS_ENDPOINT;

//     // (2) 현재 로드된 <script> 태그 탐색
//     var currentScript = document.currentScript;
//     if (!currentScript) {
//       var scripts = document.getElementsByTagName('script');
//       currentScript = scripts[scripts.length - 1];
//     }

//     if (currentScript) {
//       // (2-1) <script data-api="https://.../collect"> 속성이 있으면 사용
//       var dataApi = currentScript.getAttribute('data-api');
//       if (dataApi) return dataApi;

//       // (2-2) tracker.js의 src 기반으로 origin 추출 후 /collect 붙이기
//       var src = currentScript.src;
//       try {
//         if (src) {
//           var u = new URL(src);
//           return new URL('/collect', u.origin).href;
//         }
//       } catch (e) {
//         // URL 파싱 실패 시 무시
//       }
//     }

//     // (3) 마지막 fallback: 필요하다면 절대 경로를 직접 하드코딩 가능
//     // return 'https://xxx.ngrok-free.dev/collect';
//     return null;
//   }

  // 최종 TRACKING_URL 계산
//   const TRACKING_URL = resolveTrackingUrl(); //이거 해야 에러 안 남..
//   if (!TRACKING_URL) {
//     console.error('[Tracker] 추적 서버 URL을 확인할 수 없습니다. window.ANALYTICS_ENDPOINT를 설정하세요.');
//   }
  const TRACKING_URL = 'https://harley-postantennal-noncommendably.ngrok-free.dev/collect'; // 수집 서버 URL
//   const TRACKING_URL = '/api/collect';

    // --- 설정(Config)을 위한 저장소 ---
    const settings = {
        userId: null
    };

    function analytics() {
        const args = Array.prototype.slice.call(arguments);
        const command = args[0];

        if (command === 'config' && args.length >= 2) {
            settings.userId = args[1]; // 두 번째 인수를 userId로 저장
        }
        // 이 함수가 tracker.js 로드 후에 직접 호출되면 바로 settings를 업데이트합니다.
    }

    // ⭐ 큐 처리 함수: window.analytics.q에 쌓인 명령을 실행합니다. ⭐
    function processQueue() {
        if (window.analytics && window.analytics.q && window.analytics.q.length > 0) {
            console.log("[Tracker] Processing queue...");
            let item;
            while (item = window.analytics.q.shift()) {
                const [command, value] = item;
                if (command === 'config' && value) {
                    settings.userId = value;
                    console.log(`[Tracker] UserID loaded from queue: ${value}`);
                }
            }
        }
    }

    // window.analytics 함수가 정의되어 있지 않으면, 정의합니다.
    if (!window.analytics || !window.analytics.q) {
        window.analytics = analytics;
    } 

    // ⭐ tracker.js가 로드된 직후, 큐에 남아있는 모든 명령을 처리합니다. ⭐
    // (config 명령이 먼저 호출되어 큐에 쌓여 있을 경우 대비)
    processQueue();
    
    // ------------------------------------------------------------------

    // 페이로드 생성 함수
    function buildPayload() {
        const basePayload = {
            userId: settings.userId, 
            event: 'pageview',
            url: window.location.href,
            referrer: document.referrer,
            userAgent: navigator.userAgent,
            language: navigator.language,
            title: document.title,
            ts: Date.now()
        };
        console.log("[Tracker] Payload built:", basePayload); // 🔹
        return basePayload;
    }

    // 서버로 전송 함수
    function send(payload) {
        if (!payload.userId) {
            console.warn("Analytics: userId is missing. Data not sent.");
            return;
        }
        console.log("[Tracker] Sending payload to", TRACKING_URL); // 🔹
        // ... (navigator.sendBeacon 및 fetch 로직은 그대로 유지) ...
        try {
            const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
            if (navigator.sendBeacon) {
                navigator.sendBeacon(TRACKING_URL, blob);
                console.log("[Tracker] Sent via sendBeacon"); // 🔹
                return;
            }
        } catch (e) {
            console.error("[Tracker] sendBeacon error", e); //🔹
        }
        //fallback: fetch
        fetch(TRACKING_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
            keepalive: true
        }).catch(() => {}); 
    }


    // 페이지 DOM 구조가 로드되자마자 페이지뷰 전송 시도
    window.addEventListener('DOMContentLoaded', function() { 
        const p = buildPayload();
        send(p);
    });

})();
