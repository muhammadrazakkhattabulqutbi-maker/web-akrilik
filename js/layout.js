/**
 * HEADER & FOOTER (satu kali tulis, tampil di semua halaman)
 * Untuk mengubah isi header atau footer, edit file ini saja.
 */
(function () {
  "use strict";

  var SITE = window.SITE;
  var App = window.App;
  var CATEGORIES = window.CATEGORIES;
  var PRODUCTS = window.PRODUCTS;

  // ---------- Menu "Semua Produk" (satu tombol, isi muncul saat diklik) ----------
  var menuColumns = CATEGORIES.map(function (c) {
    var items = PRODUCTS.filter(function (p) {
      return p.category === c;
    })
      .map(function (p) {
        return '<li><a href="' + App.productUrl(p) + '">' + App.esc(p.name) + "</a></li>";
      })
      .join("");
    return (
      '<div class="menu__col">' +
      '  <a class="menu__cat" href="' + App.categoryUrl(c) + '">' + App.esc(c) + "</a>" +
      "  <ul>" + items + "</ul>" +
      "</div>"
    );
  }).join("");

  var menuHTML =
    '<div class="menu" id="product-menu">' +
    '  <button type="button" class="btn btn--small header__all" id="menu-btn" aria-expanded="false" aria-controls="menu-panel">' +
    '    <span class="header__all-icon" aria-hidden="true">&#9776;</span> Semua Produk <span class="menu__caret" aria-hidden="true">&#9662;</span>' +
    "  </button>" +
    '  <div class="menu__panel" id="menu-panel" hidden>' +
    '    <div class="menu__grid">' + menuColumns + "</div>" +
    '    <div class="menu__foot"><a href="produk.html">Lihat semua produk &rarr;</a></div>' +
    "  </div>" +
    "</div>";

  // ---------- Header ----------
  var headerHTML =
    '<div class="container header__bar">' +
    '  <a class="brand" href="index.html">' +
    '    <img src="images/logo.png" alt="Logo ' + SITE.nama + '">' +
    "    <span>" + SITE.nama + "</span>" +
    "  </a>" +
    '  <form class="search" action="produk.html" method="get">' +
    '    <input name="q" type="search" placeholder="Cari produk..." aria-label="Cari produk">' +
    '    <button type="submit" aria-label="Cari">&#8981;</button>' +
    "  </form>" +
    '  <a class="btn btn--small header__chat" href="chat.html">' + App.icon("chat") + ' Chat Admin <b class="cart-count" data-chat-count hidden>0</b></a>' +
    menuHTML +
    '  <button type="button" class="navtoggle" id="nav-toggle" aria-label="Buka menu" aria-expanded="false" aria-controls="catbar-nav">' +
    '    <span class="navtoggle__bars" aria-hidden="true"><i></i><i></i><i></i></span>' +
    '    <b class="cart-count navtoggle__badge" data-cart-count hidden>0</b>' +
    "  </button>" +
    "</div>" +
    '<div class="catbar" id="catbar"><div class="container"><nav class="catbar__nav" id="catbar-nav">' +
    '  <a href="index.html">Beranda</a>' +
    '  <a href="pesan.html">Pesan Sekarang</a>' +
    '  <a href="pesanan.html">Pesanan Saya</a>' +
    '  <a href="chat.html">Chat Admin <b class="cart-count" data-chat-count hidden>0</b></a>' +
    '  <a href="index.html#toko">Tentang Kami</a>' +
    '  <a href="index.html#kontak">Kontak</a>' +
    '  <span class="catbar__spacer"></span>' +
    '  <a href="keranjang.html" class="catbar__cart">Keranjang <b class="cart-count" data-cart-count hidden>0</b></a>' +
    '  <span id="auth-links"></span>' +
    "</nav></div></div>";

  // ---------- Footer ----------
  var payChips = ["SeaBank", "DANA", "GoPay", "Mandiri", "BNI"]
    .map(function (n) {
      return "<span>" + n + "</span>";
    })
    .join("");

  var footerHTML =
    '<div class="container">' +
    '  <div class="footer__grid">' +
    "    <div>" +
    '      <img class="footer__logo" src="images/logo.png" alt="' + SITE.nama + '">' +
    "      <h4>" + SITE.nama + "</h4>" +
    "      <p>Cutting akrilik, grafir, neon box, plakat, nomor rumah, huruf timbul, papan nama, decal &amp; sticker, dan lain-lain.</p>" +
    '      <div class="social">' +
    '        <a data-facebook href="#">' + App.icon("facebook") + "Facebook</a>" +
    '        <a data-instagram href="#">' + App.icon("instagram") + "Instagram</a>" +
    '        <a data-tiktok href="#">' + App.icon("tiktok") + "TikTok</a>" +
    '        <a href="chat.html">' + App.icon("chat") + "Chat Admin</a>" +
    "      </div>" +
    "    </div>" +
    "    <div>" +
    "      <h4>Pesanan</h4>" +
    "      <ul>" +
    '        <li><a href="pesan.html">Pesan Sekarang</a></li>' +
    '        <li><a href="pesanan.html">Riwayat &amp; Lacak Pesanan</a></li>' +
    '        <li><a href="keranjang.html">Keranjang</a></li>' +
    '        <li><a href="produk.html">Semua Produk</a></li>' +
    "      </ul>" +
    "    </div>" +
    "    <div>" +
    "      <h4>Workshop &amp; Toko</h4>" +
    "      <p>Kunjungi toko kami di Lombok.</p>" +
    '      <p><a class="link-accent link-icon" data-maps href="#">' + App.icon("maps") + "Lihat lokasi di Google Maps</a></p>" +
    "    </div>" +
    "    <div>" +
    "      <h4>Customer Service</h4>" +
    "      <ul>" +
    '        <li class="link-icon">' + App.icon("phone") + '<a data-phone href="#"></a></li>' +
    '        <li class="link-icon">' + App.icon("chat") + '<a href="chat.html">Chat Admin</a></li>' +
    '        <li class="link-icon">' + App.icon("email") + '<a data-email href="#"></a></li>' +
    "      </ul>" +
    "    </div>" +
    "  </div>" +
    '  <div class="footer__pay"><b>Pembayaran:</b>' + payChips + "</div>" +
    '  <p class="footer__copy">&copy; <span data-year></span> ' + SITE.nama + ". All rights reserved.</p>" +
    "</div>";

  // ---------- Pasang ke halaman ----------
  var header = App.$("#site-header");
  var footer = App.$("#site-footer");

  if (header) {
    header.insertAdjacentHTML("beforebegin", '<div class="topbar">' + SITE.topbar + "</div>");
    header.innerHTML = headerHTML;
    var q = App.params.get("q");
    if (q) App.$(".search input").value = q;
  }

  if (footer) {
    footer.innerHTML = footerHTML;
  }
  document.body.insertAdjacentHTML(
    "beforeend",
    '<a class="chat-float" href="chat.html">' + App.icon("chat") + 'Chat Admin <b class="cart-count" data-chat-count hidden>0</b></a>'
  );

  if (/chat\.html$/.test(location.pathname)) App.$(".chat-float").remove();

  // ---------- Keranjang & akun (login / keluar) ----------
  function renderAccount() {
    var count = window.Cart ? window.Cart.count() : 0;
    App.$all("[data-cart-count]").forEach(function (el) {
      el.textContent = count;
      el.hidden = !count;
    });
    var me = window.Auth && window.Auth.current();
    var myId = me && me.role === "customer" ? me.id : !me && (window.Store.read(window.Store.KEY.guest, null) || {}).id;
    var unread = window.Store.chats().filter(function (m) { return m.userId === myId && m.from === "admin" && !m.dibaca; }).length;
    App.$all("[data-chat-count]").forEach(function (el) {
      el.textContent = unread;
      el.hidden = !unread;
    });
    var box = App.$("#auth-links");
    if (!box || !window.Auth) return;
    var s = window.Auth.current();
    if (!s) {
      box.innerHTML = '<a href="login.html">Masuk / Daftar</a>';
    } else if (s.role === "admin") {
      box.innerHTML = '<a href="admin.html">Dashboard Admin</a><a href="#" id="logout-link">Keluar</a>';
    } else {
      box.innerHTML = '<a href="pesanan.html">Hai, ' + App.esc(String(s.nama).split(" ")[0]) + '</a><a href="#" id="logout-link">Keluar</a>';
    }
    var out = App.$("#logout-link");
    if (out) {
      out.addEventListener("click", function (e) {
        e.preventDefault();
        window.Auth.logout();
        window.location.href = "index.html";
      });
    }
  }
  renderAccount();
  window.addEventListener("cart:change", renderAccount);
  window.addEventListener("storage", renderAccount);
  window.addEventListener("chat:change", renderAccount);

  // ---------- Buka / tutup menu Semua Produk ----------
  var menuBtn = App.$("#menu-btn");
  var menuPanel = App.$("#menu-panel");
  if (menuBtn && menuPanel) {
    var setMenu = function (open) {
      menuPanel.hidden = !open;
      menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
      menuBtn.classList.toggle("is-open", open);
    };
    menuBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      setMenu(menuPanel.hidden);
    });
    document.addEventListener("click", function (e) {
      if (!menuPanel.hidden && !menuPanel.contains(e.target)) setMenu(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !menuPanel.hidden) {
        setMenu(false);
        menuBtn.focus();
      }
    });
  }

  // ---------- Menu garis tiga (HP & tablet) ----------
  var navBtn = App.$("#nav-toggle");
  var catbar = App.$("#catbar");
  if (navBtn && catbar) {
    var setNav = function (open) {
      catbar.classList.toggle("is-open", open);
      navBtn.classList.toggle("is-open", open);
      navBtn.setAttribute("aria-expanded", open ? "true" : "false");
      navBtn.setAttribute("aria-label", open ? "Tutup menu" : "Buka menu");
      if (open && menuPanel && !menuPanel.hidden) {
        menuPanel.hidden = true;
        menuBtn.setAttribute("aria-expanded", "false");
        menuBtn.classList.remove("is-open");
      }
    };
    navBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      setNav(!catbar.classList.contains("is-open"));
    });
    // Tutup saat memilih menu, klik di luar, atau tekan Esc
    catbar.addEventListener("click", function (e) {
      if (e.target.closest("a")) setNav(false);
    });
    document.addEventListener("click", function (e) {
      if (catbar.classList.contains("is-open") && !catbar.contains(e.target)) setNav(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && catbar.classList.contains("is-open")) {
        setNav(false);
        navBtn.focus();
      }
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth > 900) setNav(false);
    });
    // Membuka "Semua Produk" menutup menu garis tiga
    if (menuBtn) {
      menuBtn.addEventListener("click", function () {
        if (!menuPanel.hidden) setNav(false);
      });
    }
  }

  // ---------- Ikon pada kartu kontak (atribut data-icon) ----------
  App.$all("[data-icon]").forEach(function (el) {
    el.insertAdjacentHTML("afterbegin", App.icon(el.getAttribute("data-icon")));
  });

  // ---------- Isi semua link kontak dari config.js ----------
  function setLink(selector, href, text) {
    App.$all(selector).forEach(function (el) {
      el.href = href;
      if (href.indexOf("http") === 0) {
        el.target = "_blank";
        el.rel = "noopener";
      }
      // Kartu kontak: isi teks ke <b> supaya ikon & label tidak tertimpa
      if (text) (App.$("b", el) || el).textContent = text;
    });
  }

  setLink("[data-maps]", SITE.maps);
  setLink("[data-facebook]", SITE.facebook);
  setLink("[data-instagram]", SITE.instagram);
  setLink("[data-tiktok]", SITE.tiktok);
  setLink("[data-email]", "mailto:" + SITE.email, SITE.email);
  setLink("[data-phone]", "tel:+" + SITE.wa, SITE.telpTampil);
  App.$all("[data-telp]").forEach(function (el) {
    el.textContent = SITE.telpTampil;
  });
  App.$all("[data-year]").forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });

  // ---------- Tombol "Kembali" (semua halaman kecuali beranda) ----------
  (function () {
    var main = document.querySelector("main.container");
    var page = (location.pathname.split("/").pop() || "index.html").toLowerCase();
    if (!main || page === "index.html" || page === "") return;
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "back-btn";
    btn.innerHTML = "<span aria-hidden=\"true\">&larr;</span> Kembali";
    btn.addEventListener("click", function () {
      if (history.length > 1 && document.referrer && document.referrer.indexOf(location.origin) === 0) history.back();
      else location.href = "index.html";
    });
    main.insertBefore(btn, main.firstChild);
  })();
})();
