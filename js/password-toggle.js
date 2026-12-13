/**
 * TOMBOL MATA PADA KOLOM PASSWORD
 * Otomatis dipasang ke semua <input type="password"> (termasuk yang dibuat
 * belakangan oleh JavaScript, mis. form ganti password di dashboard admin).
 * Klik ikon mata untuk melihat / menyembunyikan password.
 */
(function () {
  "use strict";

  var EYE =
    '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  var EYE_OFF =
    '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M17.94 17.94A10.9 10.9 0 0 1 12 19C5 19 1 12 1 12a18.5 18.5 0 0 1 5.06-5.94"/>' +
    '<path d="M9.9 4.24A10.7 10.7 0 0 1 12 5c7 0 11 7 11 7a18.5 18.5 0 0 1-2.16 3.19"/>' +
    '<path d="M14.12 14.12A3 3 0 1 1 9.88 9.88"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';

  function enhance(input) {
    if (input.dataset.pwReady) return;
    input.dataset.pwReady = "1";

    var wrap = document.createElement("span");
    wrap.className = "pw";
    input.parentNode.insertBefore(wrap, input);
    wrap.appendChild(input);

    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "pw__toggle";
    btn.setAttribute("aria-label", "Tampilkan password");
    btn.setAttribute("aria-pressed", "false");
    btn.innerHTML = EYE;
    wrap.appendChild(btn);

    // Jangan mencuri fokus dari kolom saat tombol ditekan
    btn.addEventListener("mousedown", function (e) {
      e.preventDefault();
    });
    btn.addEventListener("click", function () {
      var show = input.type === "password";
      input.type = show ? "text" : "password";
      btn.innerHTML = show ? EYE_OFF : EYE;
      btn.setAttribute("aria-pressed", show ? "true" : "false");
      btn.setAttribute("aria-label", show ? "Sembunyikan password" : "Tampilkan password");
    });
  }

  function scan(root) {
    (root || document).querySelectorAll('input[type="password"]').forEach(enhance);
  }

  scan();
  new MutationObserver(function () {
    scan();
  }).observe(document.body, { childList: true, subtree: true });
})();
