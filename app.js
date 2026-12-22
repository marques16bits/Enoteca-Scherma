"use strict";
const $ = (s) => document.querySelector(s),
  grid = $("#wineGrid"),
  dialog = $("#wineDialog");
let category = "Todos",
  collection = "world",
  saved = new Set(),
  activeWine = null,
  lastFocus = null;
try {
  saved = new Set(
    JSON.parse(localStorage.getItem("scherma-cellar") || "[]").filter((id) =>
      wines.some((w) => w.id === id),
    ),
  );
} catch {}
const money = (n) =>
  new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 2,
  }).format(n);
const norm = (s) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
function save(id) {
  saved.has(id) ? saved.delete(id) : saved.add(id);
  try {
    localStorage.setItem("scherma-cellar", JSON.stringify([...saved]));
  } catch {}
  $("#savedCount").textContent = saved.size;
  renderCatalog();
  if (dialog.open && activeWine) renderDetails(activeWine);
}
const shelfCache = new Map();
function shelfCrop(shelf, name, done) {
  const [n, x, y, w, h] = shelf;
  let source = shelfCache.get(n);
  if (!source) {
    source = new Image();
    source.src = "assets/shelves/" + n + ".jpg";
    shelfCache.set(n, source);
  }
  function create() {
    let c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    let ctx = c.getContext("2d");
    ctx.translate(-x, 1200 - y);
    ctx.rotate(-Math.PI / 2);
    ctx.drawImage(source, 0, 0, 1200, 1600);
    done(c.toDataURL("image/jpeg", 0.92));
  }
  if (source.complete && source.naturalWidth) create();
  else source.addEventListener("load", create, { once: true });
}
function wineImage(w) {
  const img = new Image();
  img.alt = "Garrafa de " + w.name;
  img.loading = "lazy";
  img.draggable = false;
  img.src = studio(w);
  return img;
}
function makeCard(w) {
  let article = document.createElement("article");
  article.className = "wine-card";
  article.innerHTML =
    '<button class="card-art" aria-label="Explorar ' +
    w.name +
    ' "><span class="card-type">' +
    w.type +
    '</span><span class="card-360">Foto original</span></button><button class="favorite" type="button" aria-pressed="' +
    saved.has(w.id) +
    '" aria-label="' +
    (saved.has(w.id) ? "Remover dos favoritos" : "Salvar nos favoritos") +
    '">' +
    (saved.has(w.id) ? "♥" : "♡") +
    '</button><div class="card-content"><div class="region">' +
    w.country +
    " · " +
    w.region +
    "</div><h3>" +
    w.name +
    '</h3><p class="grape">' +
    w.grape +
    " · " +
    w.style +
    '</p><div class="tags">' +
    w.aromas
      .slice(0, 2)
      .map((a) => "<span>" + a + "</span>")
      .join("") +
    '</div><div class="card-footer"><div class="price">' +
    money(w.price) +
    '<small>Preço de referência</small></div><button class="wine-open">Ver detalhes</button></div></div>';
  const art = article.querySelector(".card-art");
  art.append(wineImage(w));
  art.onclick = () => openWine(w);
  article.querySelector(".wine-open").onclick = () => openWine(w);
  article.querySelector(".favorite").onclick = () => save(w.id);
  return article;
}
function renderCatalog() {
  let q = norm($("#wineSearch").value.trim());
  let result = wines.filter(
    (w) =>
      (collection === "world" || w.country === "Itália") &&
      ($("#countryFilter").value === "Todos" ||
        w.country === $("#countryFilter").value) &&
      (category === "Todos" ||
        (category === "Favoritos" ? saved.has(w.id) : w.type === category)) &&
      (!q ||
        norm(
          [
            w.name,
            w.country,
            w.producer,
            w.region,
            w.grape,
            w.type,
            w.style,
            w.aromas.join(" "),
            w.pair.join(" "),
          ].join(" "),
        ).includes(q)),
  );
  let sort = $("#wineSort").value;
  if (sort === "priceasc") result.sort((a, b) => a.price - b.price);
  if (sort === "pricedesc") result.sort((a, b) => b.price - a.price);
  if (sort === "name")
    result.sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  grid.replaceChildren(...result.map(makeCard));
  if (!result.length) {
    let empty = document.createElement("p");
    empty.className = "empty";
    empty.textContent =
      category === "Favoritos"
        ? "A sua adega ainda está vazia. Salve vinhos pelo coração para encontrá-los aqui."
        : "Nenhum vinho encontrado. Tente outra pesquisa ou categoria.";
    grid.append(empty);
  }
  $("#resultCount").textContent =
    result.length +
    " " +
    (result.length === 1 ? "rótulo encontrado" : "rótulos encontrados");
}
function setCategory(c) {
  category = c;
  document.querySelectorAll("#categoryTabs button").forEach((b) => {
    b.classList.toggle("active", b.dataset.category === c);
    b.setAttribute("aria-pressed", String(b.dataset.category === c));
  });
  renderCatalog();
}
document
  .querySelectorAll("#categoryTabs button")
  .forEach((b) =>
    b.addEventListener("click", () => setCategory(b.dataset.category)),
  );
function setCollection(c) {
  collection = c;
  $("#worldTab").classList.toggle("active", c === "world");
  $("#italyTab").classList.toggle("active", c === "italy");
  $("#worldTab").setAttribute("aria-pressed", String(c === "world"));
  $("#italyTab").setAttribute("aria-pressed", String(c === "italy"));
  $("#countryFilter").value = "Todos";
  $("#countryFilter").disabled = c === "italy";
  $("#pendingItalian").hidden = c !== "italy";
  $("#wineSearch").value = "";
  $("#catalogNumber").textContent =
    c === "italy"
      ? wines.filter((w) => w.country === "Itália").length
      : wines.length;
  $("#collectionTitle").innerHTML =
    c === "italy"
      ? "Vinhos <em>italianos.</em>"
      : "A nossa <em>coleção de vinhos.</em>";
  $("#collectionSubtitle").textContent =
    c === "italy"
      ? "Explore a coleção da Itália, incluindo os rótulos fotografados na adega."
      : "Rótulos reais de diferentes países. Use os filtros para descobrir o vinho ideal para cada ocasião.";
  setCategory("Todos");
}
$("#worldTab").onclick = () => setCollection("world");
$("#italyTab").onclick = () => setCollection("italy");
document
  .querySelectorAll("[data-italy]")
  .forEach((a) => a.addEventListener("click", () => setCollection("italy")));
document
  .querySelectorAll("[data-world]")
  .forEach((a) => a.addEventListener("click", () => setCollection("world")));
[...new Set(wines.map((w) => w.country))]
  .sort((a, b) => a.localeCompare(b, "pt-BR"))
  .forEach((c) => {
    $("#countryFilter").add(new Option(c, c));
  });
$("#countryFilter").onchange = renderCatalog;
$("#italyCount").textContent =
  "(" + wines.filter((w) => w.country === "Itália").length + ")";
$("#wineSearch").addEventListener("input", renderCatalog);
$("#wineSort").addEventListener("change", renderCatalog);
$("#savedNav").onclick = () => {
  $("#wineSearch").value = "";
  setCollection("world");
  setCategory("Favoritos");
  $("#colecao").scrollIntoView({ behavior: "smooth" });
};
$("#savedCount").textContent = saved.size;
$("#catalogNumber").textContent = wines.length;
const menu = $("#mobileMenu");
menu.onclick = () => {
  let open = $("#mainnav").classList.toggle("open");
  menu.setAttribute("aria-expanded", String(open));
  menu.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
};
document.querySelectorAll("#mainnav a").forEach((a) =>
  a.addEventListener("click", () => {
    $("#mainnav").classList.remove("open");
    menu.setAttribute("aria-expanded", "false");
    menu.setAttribute("aria-label", "Abrir menu");
    document
      .querySelectorAll("#mainnav a")
      .forEach((b) => b.classList.toggle("nav-active", b === a));
  }),
);
function renderDetails(w) {
  let body = $("#wineDetails");
  body.innerHTML =
    '<div class="kicker no-line">' +
    w.country.toUpperCase() +
    " · " +
    w.region.toUpperCase() +
    '</div><h2 id="modalTitle">' +
    w.name +
    '</h2><div class="detail-top"><span class="detail-chip">' +
    w.type +
    '</span><span class="detail-chip">' +
    w.style +
    '</span><span class="detail-chip">' +
    w.doc +
    "</span></div><p>" +
    w.description +
    '</p><p class="detail-producer">Produtor: ' +
    w.producer +
    '</p><div class="detail-price">' +
    money(w.price) +
    "<small>Referência aproximada · " +
    w.range +
    ' / 750 ml</small></div><button class="detail-fav" aria-pressed="' +
    saved.has(w.id) +
    '">' +
    (saved.has(w.id) ? "♥ Salvo na minha adega" : "♡ Salvar na minha adega") +
    '</button><div class="detail-block"><h3>Perfil sensorial</h3>' +
    [
      ["Corpo", w.body],
      ["Acidez", w.acid],
      ["Taninos", w.tannin],
      ["Doçura", w.sweet],
    ]
      .map(
        ([k, v]) =>
          '<div class="sensory-row"><span>' +
          k +
          '</span><div class="bar-track" role="meter" aria-valuemin="0" aria-valuemax="5" aria-valuenow="' +
          v +
          '" aria-label="' +
          k +
          '"><div class="bar-fill" style="width:' +
          v * 20 +
          '%"></div></div><span>' +
          v +
          "/5</span></div>",
      )
      .join("") +
    "<p>" +
    w.taste +
    '</p></div><div class="detail-block"><h3>Aromas predominantes</h3><div class="aromas">' +
    w.aromas.map((a) => "<span>" + a + "</span>").join("") +
    '</div></div><div class="detail-block"><h3>Harmonização</h3><div class="pair-tags">' +
    w.pair.map((p) => "<span>" + p + "</span>").join("") +
    '</div><p>Experimente combinar com alimentos de peso e intensidade semelhantes ao vinho.</p></div><div class="detail-block"><h3>Serviço e taça ideal</h3><div class="tech-grid"><div><small>Taça</small><strong>' +
    w.glass +
    "</strong></div><div><small>Temperatura</small><strong>" +
    w.temp +
    "</strong></div><div><small>Álcool típico</small><strong>" +
    w.abv +
    "</strong></div><div><small>Cor</small><strong>" +
    w.color +
    '</strong></div></div><p style="margin-top:13px">' +
    w.glassWhy +
    '</p></div><div class="detail-block"><p class="note">Perfil sensorial editorial e valores de referência. A safra, o mercado e a embalagem podem variar.</p><a class="source-link" href="' +
    w.source +
    '" target="_blank" rel="noopener noreferrer">Referência do vinho e mercado</a> · <a class="source-link" href="' +
    w.photoSource +
    '" target="_blank" rel="noopener noreferrer">Fonte da fotografia</a></div>';
  body.querySelector(".detail-fav").onclick = () => save(w.id);
  if (w.shelfReference) {
    const lastBlock = body.querySelector(".detail-block:last-child");
    lastBlock.innerHTML =
      '<p class="note">Preço de referência da etiqueta fotografada, não é cotação ao vivo. Perfil sensorial típico do estilo; safra e composição podem variar.</p>';
    let p = document.createElement("p");
    p.className = "note";
    p.textContent = "Fonte: fotos fornecidas da adega.";
    lastBlock.append(p);
    if (w.source) {
      let a = document.createElement("a");
      a.href = w.source;
      a.className = "source-link";
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.textContent = "Referência comercial do rótulo";
      lastBlock.append(a);
    }
  }
}
// Static original photography: no rotation, perspective, or automatic animation.
const model = $("#modelContainer"),
  photoViewer = $("#photoViewer");
const studio = (w) => "assets/studio/" + w.id + ".webp";
let photoZoom = 1;
function setPhotoZoom(value) {
  photoZoom = Math.min(2.3, Math.max(1, value));
  photoViewer.style.transform =
    photoZoom === 1 ? "none" : "scale(" + photoZoom + ")";
  $("#zoomOut").disabled = photoZoom <= 1;
  $("#zoomIn").disabled = photoZoom >= 2.3;
  $("#resetModel").disabled = photoZoom === 1;
}
function openWine(w) {
  lastFocus = document.activeElement;
  activeWine = w;
  renderDetails(w);
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  dialog.querySelector(".dialog-details").scrollTop = 0;
  document.body.style.overflow = "hidden";
  photoViewer.src = studio(w);
  photoViewer.alt = "Fotografia original de " + w.name;
  $("#modalVisualLabel").innerHTML =
    '<span class="dot"></span> GARRAFA ORIGINAL';
  $("#modelTip").textContent = "Use + e − para aproximar a fotografia";
  $("#modelNote").textContent =
    "Fotografia original do rótulo. A embalagem pode variar conforme a safra.";
  setPhotoZoom(1);
  model.focus({ preventScroll: true });
  dialog.scrollTop = 0;
}
function closeWine() {
  dialog.close();
}
dialog.addEventListener("close", () => {
  document.body.style.overflow = "";
  if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
  activeWine = null;
  photoViewer.removeAttribute("src");
  setPhotoZoom(1);
});
dialog.querySelectorAll("[data-close]").forEach((b) => (b.onclick = closeWine));
dialog.onclick = (e) => {
  if (e.target === dialog) closeWine();
};
$("#zoomIn").onclick = () => setPhotoZoom(photoZoom + 0.25);
$("#zoomOut").onclick = () => setPhotoZoom(photoZoom - 0.25);
$("#resetModel").onclick = () => setPhotoZoom(1);
model.addEventListener("keydown", (e) => {
  if (!activeWine) return;
  if (e.key === "+" || e.key === "=") {
    e.preventDefault();
    setPhotoZoom(photoZoom + 0.25);
  } else if (e.key === "-") {
    e.preventDefault();
    setPhotoZoom(photoZoom - 0.25);
  }
});
function renderDish(i) {
  const d = dishes[i];
  document.querySelectorAll(".dish").forEach((b, j) => {
    b.classList.toggle("active", i === j);
    b.setAttribute("aria-pressed", String(i === j));
  });
  let box = $("#pairContent");
  box.innerHTML =
    "<h3>" +
    d.title +
    "</h3><p>" +
    d.text +
    '</p><div class="pair-wines"></div>';
  d.wines.forEach((id) => {
    let w = wines.find((w) => w.id === id),
      b = document.createElement("button");
    b.className = "pair-wine";
    b.innerHTML =
      "<div><strong>" +
      w.name +
      "</strong><p>" +
      w.type +
      " · " +
      w.region +
      " · " +
      money(w.price) +
      ' ref.</p></div><span class="view-link">Ver vinho</span>';
    let src = w.photo;
    if (src) {
      let img = new Image();
      img.alt = "Garrafa de " + w.name;
      img.src = studio(w);
      b.prepend(img);
    }
    b.onclick = () => openWine(w);
    box.querySelector(".pair-wines").append(b);
  });
}
dishes.forEach((d, i) => {
  let b = document.createElement("button");
  b.className = "dish";
  b.innerHTML = '<span aria-hidden="true">' + d.icon + "</span>" + d.name;
  b.onclick = () => renderDish(i);
  $("#dishGrid").append(b);
});
function drawGlass(canvas, kind) {
  const x = canvas.getContext("2d");
  canvas.width = 220;
  canvas.height = 220;
  let cx = 110;
  const outlines = {
    bordeaux: [44, 35, 38, 76, 106, 23],
    burgundy: [62, 38, 68, 81, 106, 24],
    white: [37, 40, 43, 75, 102, 22],
    sparkling: [28, 23, 34, 103, 115, 21],
  };
  let [rim, neck, wide, bottom, bowl, foot] = outlines[kind];
  let g = x.createLinearGradient(40, 0, 180, 0);
  g.addColorStop(0, "#b8c6b844");
  g.addColorStop(0.3, "#eeeeceae");
  g.addColorStop(0.52, "#9fa79133");
  g.addColorStop(0.8, "#f1e4bf99");
  g.addColorStop(1, "#a8b5a855");
  x.strokeStyle = g;
  x.lineWidth = 2.2;
  x.fillStyle = "#e2d1a708";
  x.beginPath();
  x.moveTo(cx - rim, 15);
  x.bezierCurveTo(cx - wide, 40, cx - wide, bottom, cx, bowl + 20);
  x.bezierCurveTo(cx + wide, bottom, cx + wide, 40, cx + rim, 15);
  x.ellipse(cx, 15, rim, 5, 0, 0, Math.PI * 2);
  x.closePath();
  x.fill();
  x.stroke();
  x.beginPath();
  x.moveTo(cx, bowl + 20);
  x.lineTo(cx, 192);
  x.stroke();
  x.beginPath();
  x.ellipse(cx, 194, foot + 16, 5, 0, 0, Math.PI * 2);
  x.stroke();
  x.save();
  x.beginPath();
  x.moveTo(cx - rim, 15);
  x.bezierCurveTo(cx - wide, 40, cx - wide, bottom, cx, bowl + 20);
  x.bezierCurveTo(cx + wide, bottom, cx + wide, 40, cx + rim, 15);
  x.closePath();
  x.clip();
  let liquid =
    kind === "bordeaux" || kind === "burgundy" ? "#9d283c" : "#caae69";
  let lg = x.createLinearGradient(0, 65, 0, 135);
  lg.addColorStop(0, liquid + "99");
  lg.addColorStop(1, liquid + "44");
  x.fillStyle = lg;
  x.fillRect(32, kind === "sparkling" ? 58 : 76, 156, 100);
  x.restore();
  x.strokeStyle = "#ffebbb88";
  x.lineWidth = 1;
  x.beginPath();
  x.moveTo(cx - rim * 0.8, 25);
  x.quadraticCurveTo(cx - wide * 0.9, 67, cx - 13, bowl + 7);
  x.stroke();
}
glasses.forEach((g) => {
  let div = document.createElement("article");
  div.className = "glass-card";
  div.innerHTML =
    '<div class="glass-art"><canvas aria-label="Ilustração de uma taça ' +
    g.name +
    '" role="img"></canvas></div><h3>' +
    g.name +
    "</h3><p>" +
    g.text +
    "</p><small>Indicada para: " +
    g.wines +
    "</small>";
  drawGlass(div.querySelector("canvas"), g.shape);
  $("#glassGrid").append(div);
});
$("#featureOpen").onclick = $("#featureDetails").onclick = () =>
  openWine(wines[0]);
let featureImg = new Image();
featureImg.src = wines[0].photo;
featureImg.alt = "Catena Malbec, fotografia real";
$("#featureBottle").append(featureImg);
document.querySelectorAll("[data-hero]").forEach((b) => {
  if (b.tagName === "BUTTON")
    b.onclick = () => openWine(wines.find((w) => w.id === b.dataset.hero));
});
pendingItalian.forEach((w) => {
  let a = document.createElement("article");
  a.className = "pending-card";
  let h = document.createElement("strong");
  h.textContent = w.name;
  a.append(h);
  $("#pendingGrid").append(a);
});
renderCatalog();
renderDish(1);
