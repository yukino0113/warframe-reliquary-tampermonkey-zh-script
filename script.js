// ==UserScript==
// @name         WF Reliquary 中文化（僅在 #wishlist）
// @namespace    https://wf.xuerian.net/
// @version      0.1
// @match        https://wf.xuerian.net/*
// @grant        none
// @run-at       document-start
// ==/UserScript==

function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const map = {
    "Blueprint": "藍圖",
    "Systems": "系統",
    "Chassis": "機體",
    "Neuroptics": "頭部神經光學",
    "Barrel": "槍管",
    "Receiver": "槍機",
    "Stock": "槍托",
    "Handle": "握柄",
    "Blade": "刀刃",
    "Guard": "護手",
    "Hilt": "劍柄",
    "String": "弓弦",
    "Grip": "握把",
    "Link": "連結",
    "Carapace": "甲殼",
    "Cerebrum": "腦殼",
    "Harness": "背帶",
    "Boot": "靴",
    "Gauntlet": "護腕",
    "Pouch": "彈袋",
    "Upper Limb": "上弓臂",
    "Lower Limb": "下弓臂",
    "Stars": "飛鏢",
    "Capsule": "藥夾",
    "Ornament": "飾件",
    "Head": "頭部", // 個別部件偶爾會這樣寫
    "Handle/Blade": "握柄/刀刃", // 有些複合件可視情況調整
    // 你可以在跑完一次後看 Console 抓到未翻到的部件，然後補在這邊

    "Paris": "帕里斯",
    "Orthos": "歐特魯斯",
  };;

const pairs = Object.entries(map).map(([k, v]) => {
  const re = new RegExp(escapeRegex(k), 'gi');
  return [re, v];
});

(function () {
  'use strict';

  // --- 2) 翻譯工具 ---
  const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT']);
  const ATTRS = ['title', 'alt', 'placeholder', 'value', 'aria-label'];

  function translateText(str) {
    if (!str || !str.trim()) return str;
    let out = str;
    for (const [re, rep] of pairs) out = out.replace(re, rep);
    return out;
  }

  function processTextNode(node) {
    const old = node.nodeValue;
    const neu = translateText(old);
    if (neu !== old) node.nodeValue = neu;
  }

  function processAttributes(el) {
    for (const a of ATTRS) {
      if (el.hasAttribute?.(a)) {
        const old = el.getAttribute(a);
        const neu = translateText(old);
        if (neu !== old) el.setAttribute(a, neu);
      }
    }
  }

  function walk(root) {
    if (!root) return;
    if (root.nodeType === Node.ELEMENT_NODE) {
      if (SKIP_TAGS.has(root.tagName)) return;
      processAttributes(root);
    } else if (root.nodeType === Node.TEXT_NODE) {
      processTextNode(root);
    }
    // children
    let n = root.firstChild;
    while (n) { walk(n); n = n.nextSibling; }
    // Shadow DOM
    if (root.shadowRoot) walk(root.shadowRoot);
  }

  // --- 3) Observer（可啟可停） ---
  let observer = null;
  function startObserver() {
    if (observer) return; // 已啟動
    walk(document.documentElement);
    observer = new MutationObserver(muts => {
      for (const m of muts) {
        if (m.type === 'characterData' && m.target.nodeType === Node.TEXT_NODE) {
          processTextNode(m.target);
        } else if (m.type === 'childList') {
          m.addedNodes.forEach(n => {
            if (n.nodeType === Node.TEXT_NODE) processTextNode(n);
            else if (n.nodeType === Node.ELEMENT_NODE && !SKIP_TAGS.has(n.tagName)) {
              walk(n);
              if (n.shadowRoot) walk(n.shadowRoot);
            }
          });
        } else if (m.type === 'attributes' && m.target.nodeType === Node.ELEMENT_NODE) {
          processAttributes(m.target);
        }
      }
    });
    observer.observe(document.documentElement, {
      subtree: true, childList: true, characterData: true, attributes: true
    });
    // console.log('[TM] translator ON');
  }

  function stopObserver() {
    if (!observer) return;
    observer.disconnect();
    observer = null;
    // console.log('[TM] translator OFF');
  }

  // --- 4) 僅在 #wishlist 生效 ---
  function onRoute() {
    // 允許 #wishlist 或 #wishlist/...（子路由）
    if (location.hash?.toLowerCase().startsWith('#wishlist')) {
      startObserver();
    } else {
      stopObserver();
    }
  }

  // 初次與之後的路由切換
  window.addEventListener('hashchange', onRoute, true);

  // 有些 SPA 會用 pushState 改寫 hash/路由（保險）
  const origPush = history.pushState;
  const origReplace = history.replaceState;
  history.pushState = function () { const r = origPush.apply(this, arguments); queueMicrotask(onRoute); return r; };
  history.replaceState = function () { const r = origReplace.apply(this, arguments); queueMicrotask(onRoute); return r; };

  // DOM 準備好後檢查一次當前路由
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', onRoute);
  } else {
    onRoute();
  }
})();
