// ==UserScript==
// @name         YouTube 自動隱藏導覽列＋自動置頂
// @namespace    youtube-minimal
// @version      5.0.2
// @description  僅在 watch?v= 影片頁啟用原版動畫，載入期間修正延遲捲動。
// @match        https://www.youtube.com/*
// @run-at       document-start
// @grant        GM_addStyle
// @noframes
// ==/UserScript==

(() => {
    'use strict';

    // YouTube 站內換頁不會重新載入腳本，因此依目前網址切換樣式。
    const videoId = () => location.href.startsWith('https://www.youtube.com/watch?v=')
        ? new URLSearchParams(location.search).get('v')
        : '';

    GM_addStyle(`
        html[data-yt-settling] {
            overflow-anchor: none;
        }

        html[data-yt-auto-top]:not([data-yt-fullscreen]) {
            & ytd-page-manager {
                margin: 0 !important;
            }

            & ytd-watch-flexy:not([theater]) #columns > :is(#primary, #secondary) {
                padding-top: 0 !important;
            }

            /* 收合的側欄仍有一條透明邊緣，避免它攔截左上角。 */
            & #guide:not([opened]):not([persistent]) #contentContainer {
                pointer-events: none !important;
            }

            & #masthead-container {
                top: 0 !important;
                left: 0 !important;
                width: 100% !important;
                opacity: 0 !important;
                transition: opacity 2s cubic-bezier(0,1,0,1) !important;
            }

            /* 外框固定，只有內層縮放，避免每一幀都重排搜尋框和按鈕。 */
            & #masthead-container > ytd-masthead {
                transform-origin: left center;
                transform: translate(1%, -2px) scaleX(.95);
                transition: transform 2s cubic-bezier(0,1,0,1) !important;
            }

            & #masthead-container:not(:hover, :has(input:focus, :focus-visible)) {
                &, & * { pointer-events: none !important; }
            }

            & #masthead-container::before {
                z-index: -1;
                content: "";
                position: absolute;
                inset: 0 0 auto;
                height: 60px;
                pointer-events: auto !important;
            }

            & #masthead-container:is(:hover, :has(input:focus, :focus-visible)) {
                opacity: .9 !important;
                & > ytd-masthead { transform: none; }
            }
        }
    `);

    const keys = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ']);
    let current = '';
    let session;
    let finished = false;
    let cancelled = false;
    let corrections = 0;

    function detach() {
        session?.abort();
        session = null;
        document.documentElement?.removeAttribute('data-yt-settling');
    }

    function cancel() {
        cancelled = true;
        detach();
    }

    function watch() {
        if (!current || cancelled || document.fullscreenElement) return;
        detach();
        session = new AbortController();
        const { signal } = session;
        const options = { capture: true, passive: true, signal };
        document.documentElement.setAttribute('data-yt-settling', '');

        // 等排版和捲動穩定再校正。離開頁面或手動捲動就釋放所有暫時監聽器。
        let timer;
        const expiry = setTimeout(detach, 6000);
        signal.addEventListener('abort', () => {
            clearTimeout(timer);
            clearTimeout(expiry);
        }, { once: true });

        function correct() {
            if (window.scrollY <= 0 || document.fullscreenElement || videoId() !== current) return;
            window.scrollTo({ top: 0, behavior: 'instant' });
            if (++corrections >= 3) cancel();
        }

        function schedule() {
            clearTimeout(timer);
            timer = setTimeout(correct, 160);
        }

        window.addEventListener('onscrollend' in document ? 'scrollend' : 'scroll', schedule, { signal, passive: true });
        window.addEventListener('wheel', cancel, options);
        window.addEventListener('touchmove', cancel, options);
        window.addEventListener('keydown', event => {
            if (keys.has(event.key)) cancel();
        }, options);
        window.addEventListener('pointerdown', event => {
            if (event.button === 1 || event.clientX >= document.documentElement.clientWidth) cancel();
        }, options);
        document.addEventListener('fullscreenchange', cancel, { signal });
        schedule();
    }

    function sync() {
        if (!document.documentElement) return;
        const id = videoId();
        if (id === current) return;
        detach();
        current = id;
        finished = cancelled = false;
        corrections = 0;
        document.documentElement.toggleAttribute('data-yt-auto-top', !!id);
        watch();
    }

    function settle() {
        sync();
        if (finished) return;
        finished = true;
        watch();
    }
    function syncFullscreen() {
        document.documentElement.toggleAttribute('data-yt-fullscreen', !!document.fullscreenElement);
    }
    document.addEventListener('fullscreenchange', syncFullscreen);

    // document-start 有時早於 <html>，在根元素出現時立即套用版面。
    if (document.documentElement) {
        sync();
    } else {
        const observer = new MutationObserver(() => {
            if (!document.documentElement) return;
            observer.disconnect();
            sync();
        });
        observer.observe(document, { childList: true });
    }
    window.navigation?.addEventListener('currententrychange', sync);
    window.addEventListener('popstate', sync);
    window.addEventListener('yt-navigate-finish', settle, true);
    window.addEventListener('load', watch, { once: true });
    window.addEventListener('pageshow', event => {
        if (event.persisted) current = null;
        sync();
    });
    window.addEventListener('pagehide', cancel);
})();
