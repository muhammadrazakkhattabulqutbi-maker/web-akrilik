/**
 * STRUK PEMBAYARAN (diunduh sebagai gambar PNG)
 * Digambar langsung di browser memakai <canvas>, tanpa library tambahan.
 */
(function () {
  "use strict";

  var App = window.App;
  var SITE = window.SITE;

  function rupiah(n) {
    return "Rp " + Number(n).toLocaleString("id-ID");
  }

  function fmtDate(v) {
    if (!v) return "";
    var d = new Date(v);
    if (isNaN(d)) return String(v);
    return d.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
  }

  /** Struk tersedia setelah admin menandai pembayaran LUNAS */
  function available(order) {
    return order.status !== "dibatalkan" && order.bayar === "lunas";
  }

  function wrap(ctx, text, maxW) {
    var words = String(text).split(/\s+/), lines = [], line = "";
    words.forEach(function (w) {
      var test = line ? line + " " + w : w;
      if (ctx.measureText(test).width > maxW && line) {
        lines.push(line);
        line = w;
      } else {
        line = test;
      }
    });
    if (line) lines.push(line);
    return lines.length ? lines : [""];
  }

  function download(order) {
    var W = 600, PAD = 36, SCALE = 2;
    var rows = [
      ["No. Pesanan", order.kode],
      ["Tanggal Pesan", fmtDate(order.tanggal)],
      ["Tanggal Bayar", fmtDate(order.tglBayar || order.update)],
      ["Nama", order.nama],
    ]
      .concat(
        (order.items || []).map(function (i, n) {
          return [n === 0 ? "Produk" : "", i.nama + " (" + i.ukuran + ") x" + i.jumlah + " = " + rupiah(i.harga * i.jumlah)];
        })
      )
      .concat([["Metode Bayar", order.metode]])
      .filter(function (r) { return r[1] !== undefined && r[1] !== null && r[1] !== ""; });

    var c = document.createElement("canvas");
    var ctx = c.getContext("2d");
    var font = "'Segoe UI', Roboto, Arial, sans-serif";

    // ukur tinggi
    ctx.font = "600 17px " + font;
    var valueW = W - PAD * 2 - 170;
    var measured = rows.map(function (r) { return wrap(ctx, r[1], valueW); });
    var H = 150 + 70; // header + stempel
    measured.forEach(function (l) { H += l.length * 24 + 10; });
    if (order.total) H += 70;
    H += 80; // footer

    c.width = W * SCALE;
    c.height = H * SCALE;
    ctx.scale(SCALE, SCALE);

    // latar
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, W, H);

    // header merah
    ctx.fillStyle = "#c8201e";
    ctx.fillRect(0, 0, W, 110);
    ctx.fillStyle = "#fff";
    ctx.textBaseline = "alphabetic";
    ctx.font = "800 26px " + font;
    ctx.fillText(SITE.nama.toUpperCase(), PAD, 52);
    ctx.font = "600 15px " + font;
    ctx.fillText("STRUK PEMBAYARAN", PAD, 80);

    // stempel LUNAS
    ctx.save();
    ctx.translate(W - PAD - 60, 170);
    ctx.rotate(-0.12);
    ctx.strokeStyle = "#1a8f4c";
    ctx.fillStyle = "#1a8f4c";
    ctx.lineWidth = 4;
    ctx.strokeRect(-62, -26, 124, 52);
    ctx.font = "800 28px " + font;
    ctx.textAlign = "center";
    ctx.fillText("LUNAS", 0, 10);
    ctx.restore();
    ctx.textAlign = "left";

    // baris data
    var y = 160;
    rows.forEach(function (r, i) {
      ctx.font = "400 15px " + font;
      ctx.fillStyle = "#6b6b6b";
      ctx.fillText(r[0], PAD, y + 1);
      ctx.font = "600 17px " + font;
      ctx.fillStyle = "#1b1b1b";
      measured[i].forEach(function (line, j) {
        ctx.fillText(line, PAD + 170, y + j * 24);
      });
      y += measured[i].length * 24 + 10;
    });

    // garis & total
    y += 4;
    ctx.strokeStyle = "#e8dedc";
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(PAD, y);
    ctx.lineTo(W - PAD, y);
    ctx.stroke();
    ctx.setLineDash([]);
    y += 34;
    if (order.total) {
      ctx.font = "600 17px " + font;
      ctx.fillStyle = "#6b6b6b";
      ctx.fillText("Total Bayar", PAD, y);
      ctx.font = "800 26px " + font;
      ctx.fillStyle = "#c8201e";
      ctx.textAlign = "right";
      ctx.fillText(rupiah(order.total), W - PAD, y);
      ctx.textAlign = "left";
      y += 40;
    }

    // footer
    ctx.font = "600 15px " + font;
    ctx.fillStyle = "#1b1b1b";
    ctx.textAlign = "center";
    ctx.fillText("Terima kasih telah memesan di " + SITE.nama + "!", W / 2, y + 10);
    ctx.font = "400 13px " + font;
    ctx.fillStyle = "#6b6b6b";
    ctx.fillText("WhatsApp " + SITE.telpTampil + "  |  " + SITE.email, W / 2, y + 34);
    ctx.fillText("Dicetak " + fmtDate(new Date()), W / 2, y + 56);

    c.toBlob(function (blob) {
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "Struk-" + order.kode + ".png";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
    }, "image/png");
  }

  App.receipt = { available: available, download: download };
})();
