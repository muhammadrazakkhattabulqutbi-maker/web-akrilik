/**
 * METODE PEMBAYARAN
 * Data diambil dari js/config.js (SITE.pembayaran).
 * Dipakai di halaman Pesan (pilih metode) dan Pesanan Saya (info transfer).
 */
(function () {
  "use strict";

  var App = window.App;
  var PAY = window.SITE.pembayaran;

  var COLORS = {
    SeaBank: "#f26b21",
    DANA: "#118eea",
    GoPay: "#00aed6",
    "Bank Mandiri": "#003d79",
    "Bank BNI": "#007a87",
  };

  /** Semua metode: { nama, label, nomor } */
  var LIST = PAY.ewallet.daftar
    .map(function (n) {
      return { nama: n, label: "Nomor " + n, nomor: PAY.ewallet.nomor };
    })
    .concat(
      PAY.bank.map(function (b) {
        return { nama: b.nama, label: "No. rekening", nomor: b.rekening };
      })
    );

  var COD = "COD (Bayar di Tempat)";
  var codOn = !!(window.SITE.ongkir && window.SITE.ongkir.cod);
  COLORS[COD] = "#198754";
  if (codOn) LIST.push({ nama: COD, label: "", nomor: "" });

  function find(name) {
    return LIST.filter(function (m) { return m.nama === name; })[0] || null;
  }

  function badge(name) {
    return '<span class="pay-badge" style="background:' + (COLORS[name] || "#444") + '">' + App.esc(name) + "</span>";
  }

  /** Kartu detail satu metode (nomor + tombol salin) */
  function detailHTML(name) {
    var m = find(name);
    if (!m) return "";
    if (m.nama === COD) {
      return '<div class="pay-card">' + badge(m.nama) + '<p class="pay-holder">' + App.esc(window.SITE.ongkir.catatanCod || "") + "</p></div>";
    }
    return (
      '<div class="pay-card">' + badge(m.nama) +
      '<div class="pay-row"><div><small>' + m.label + "</small><b>" + m.nomor + "</b></div>" +
      '<button type="button" class="copy-btn" data-copy="' + m.nomor + '">Salin</button></div>' +
      (PAY.atasNama ? '<p class="pay-holder">a.n. <b>' + App.esc(PAY.atasNama) + "</b></p>" : "") +
      "</div>"
    );
  }

  /** Pilihan metode (radio) + detail metode terpilih, langsung di form pesanan */
  function renderMethodPicker(pickerEl, detailEl, allowCod) {
    var shown = LIST.filter(function (m) { return m.nama !== COD || allowCod !== false; });
    pickerEl.innerHTML = shown.map(function (m, i) {
      return (
        '<label class="method"><input type="radio" name="metode" value="' + App.esc(m.nama) + '"' + (i === 0 ? " checked" : "") + ">" +
        '<span class="method__box"><i style="background:' + (COLORS[m.nama] || "#444") + '"></i>' + App.esc(m.nama) + "</span></label>"
      );
    }).join("");

    function show() {
      var chosen = pickerEl.querySelector("input:checked");
      detailEl.innerHTML = chosen ? detailHTML(chosen.value) : "";
    }
    if (!pickerEl.__bound) {
      pickerEl.addEventListener("change", show);
      pickerEl.__bound = true;
    }
    show();
  }

  function selectedMethod(form) {
    var el = form.querySelector('input[name="metode"]:checked');
    return el ? el.value : "";
  }

  // Tombol "Salin" (berlaku di seluruh halaman)
  document.addEventListener("click", function (e) {
    var btn = e.target.closest && e.target.closest("[data-copy]");
    if (!btn) return;
    var text = btn.getAttribute("data-copy");
    var done = function () {
      btn.textContent = "Tersalin ✓";
      btn.classList.add("is-done");
      setTimeout(function () {
        btn.textContent = "Salin";
        btn.classList.remove("is-done");
      }, 1800);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () {});
    } else {
      var t = document.createElement("textarea");
      t.value = text;
      document.body.appendChild(t);
      t.select();
      try { document.execCommand("copy"); done(); } catch (err) {}
      document.body.removeChild(t);
    }
  });

  App.METHODS = LIST.map(function (m) { return m.nama; });
  App.methodDetail = detailHTML;
  App.renderMethodPicker = renderMethodPicker;
  App.selectedMethod = selectedMethod;
})();
