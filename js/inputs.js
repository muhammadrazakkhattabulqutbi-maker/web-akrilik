/**
 * PENYEMPURNA KOLOM INPUT
 * -----------------------------------------------------------
 * - Semua kolom password otomatis diberi tombol "mata" untuk melihat/menyembunyikan isinya.
 * - Kolom dengan atribut data-icon="user|lock" diberi ikon di sebelah kiri.
 * Berlaku juga untuk form yang dibuat lewat JavaScript (dashboard admin).
 */
(function () {
  "use strict";

  var ICON = {
    user: '<svg viewBox="0 0 24 24" width="20" height="20" style="width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/></svg>',
    lock: '<svg viewBox="0 0 24 24" width="20" height="20" style="width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8"><rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
    eye: '<svg viewBox="0 0 24 24" width="22" height="22" style="width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
    eyeOff: '<svg viewBox="0 0 24 24" width="22" height="22" style="width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round"><path d="M3 3l18 18"/><path d="M10.6 5.1A10.4 10.4 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4.2M6.5 6.6A17 17 0 0 0 2 12s3.6 7 10 7c1.7 0 3.2-.4 4.5-1"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>',
  };

  function wrap(input) {
    var box = document.createElement("span");
    box.className = "in-wrap";
    input.parentNode.insertBefore(box, input);
    box.appendChild(input);
    return box;
  }

  function enhance(input) {
    if (input.getAttribute("data-enhanced")) return;
    var isPw = input.type === "password";
    var icon = input.getAttribute("data-icon");
    if (!isPw && !icon) return;
    input.setAttribute("data-enhanced", "1");

    var box = wrap(input);

    if (icon && ICON[icon]) {
      var ico = document.createElement("span");
      ico.className = "in-icon";
      ico.setAttribute("aria-hidden", "true");
      ico.innerHTML = ICON[icon];
      box.insertBefore(ico, input);
      box.classList.add("has-icon");
    }

    if (isPw) {
      box.classList.add("has-eye");
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "in-eye";
      btn.setAttribute("aria-label", "Tampilkan password");
      btn.setAttribute("aria-pressed", "false");
      btn.innerHTML = ICON.eyeOff;
      btn.addEventListener("click", function () {
        var show = input.type === "password";
        input.type = show ? "text" : "password";
        btn.innerHTML = show ? ICON.eye : ICON.eyeOff;
        btn.setAttribute("aria-pressed", String(show));
        btn.setAttribute("aria-label", show ? "Sembunyikan password" : "Tampilkan password");
        input.focus();
      });
      box.appendChild(btn);
    }
  }

  function scan(root) {
    (root.querySelectorAll ? root : document).querySelectorAll('input[type="password"], input[data-icon]').forEach(enhance);
  }

  scan(document);
  new MutationObserver(function (list) {
    list.forEach(function (m) {
      m.addedNodes.forEach(function (n) {
        if (n.nodeType === 1) {
          if (n.matches && n.matches('input[type="password"], input[data-icon]')) enhance(n);
          else scan(n);
        }
      });
    });
  }).observe(document.body, { childList: true, subtree: true });

  // Form di-reset: pastikan password kembali tersembunyi
  document.addEventListener("reset", function (e) {
    e.target.querySelectorAll(".in-wrap input").forEach(function (i) {
      if (i.hasAttribute("data-enhanced") && i.closest(".has-eye") && i.type === "text") i.nextElementSibling.click();
    });
  });
})();
