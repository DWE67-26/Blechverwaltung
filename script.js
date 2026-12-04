const DEFAULT_DATA = {
  materials: [
    { name: "Stahl (S235)", density: 7.85 },
    { name: "Edelstahl (1.4301)", density: 7.9 },
    { name: "Aluminium (AlMg3)", density: 2.7 },
    { name: "Kupfer", density: 8.96 },
    { name: "Messing", density: 8.5 },
  ],
  surfaces: [
    "roh / walzblank",
    "gebeizt",
    "verzinkt",
    "geschliffen (K240)",
    "geschliffen + Schutzfolie",
    "gebürstet",
  ],
  formats: [
    { name: "Kleinformat", length: 2000, width: 1000 },
    { name: "Mittelformat", length: 2500, width: 1250 },
    { name: "Großformat", length: 3000, width: 1500 },
  ],
  inventory: [
    {
      id: 1,
      material: "Stahl (S235)",
      surface: "gebeizt",
      length: 2000,
      width: 1000,
      thickness: 2.0,
      location: "Regal A1",
      quantity: 14,
      minStock: 5,
    },
    {
      id: 2,
      material: "Edelstahl (1.4301)",
      surface: "geschliffen + Schutzfolie",
      length: 2500,
      width: 1250,
      thickness: 1.5,
      location: "Regal B2",
      quantity: 3,
      minStock: 5,
    },
  ],
};

let appData =
  JSON.parse(localStorage.getItem("blech_app_data")) || DEFAULT_DATA;
if (!Array.isArray(appData.formats)) {
  appData.formats = DEFAULT_DATA.formats;
}
let sortState = { field: null, dir: "asc" };

function toggleSort(field) {
  if (sortState.field === field) {
    sortState.dir = sortState.dir === "asc" ? "desc" : "asc";
  } else {
    sortState.field = field;
    sortState.dir = "asc";
  }
  renderTable();
}

function applyMobileSort(value) {
  if (!value) {
    sortState = { field: null, dir: "asc" };
  } else {
    const [field, dir] = value.split("-");
    sortState = { field, dir };
  }
  renderTable();
}

function updateSortIndicators() {
  const fields = [
    "material",
    "format",
    "location",
    "quantity",
    "weight",
    "status",
  ];
  fields.forEach((f) => {
    const span = document.getElementById("sort-" + f);
    if (!span) return;
    const th = span.parentElement;
    if (sortState.field === f) {
      span.textContent = sortState.dir === "asc" ? "▲" : "▼";
      th.classList.add("active-sort");
    } else {
      span.textContent = "⇅";
      th.classList.remove("active-sort");
    }
    const mobileSelect = document.getElementById("mobile-sort");
    if (mobileSelect) {
      mobileSelect.value = sortState.field
        ? `${sortState.field}-${sortState.dir}`
        : "";
    }
  });
}

function saveToLocal() {
  localStorage.setItem("blech_app_data", JSON.stringify(appData));
  refreshAllViews();
}

function refreshAllViews() {
  renderDropdowns();
  renderFormatPresets();
  renderSettingsLists();
  renderTable();
  renderOrderList();
}

function switchTab(tabName, btn) {
  document
    .querySelectorAll(".tab-btn")
    .forEach((b) => b.classList.remove("active"));
  btn.classList.add("active");
  ["list", "add", "settings"].forEach((t) => {
    document.getElementById("tab-" + t).classList.add("hidden");
  });
  document.getElementById("tab-" + tabName).classList.remove("hidden");
}

/* --- SCHNELLAUSWAHL STANDARDFORMATE --- */
function setFormat(length, width) {
  document.getElementById("length").value = length;
  document.getElementById("width").value = width;
}

function setEditFormat(length, width) {
  document.getElementById("edit-length").value = length;
  document.getElementById("edit-width").value = width;
}

function renderFormatPresets() {
  const addContainer = document.getElementById("add-format-presets");
  const editContainer = document.getElementById("edit-format-presets");

  if (appData.formats.length === 0) {
    addContainer.innerHTML =
      '<span class="preset-label">Keine Standardformate hinterlegt.</span>';
    editContainer.innerHTML =
      '<span class="preset-label">Keine Standardformate hinterlegt.</span>';
    return;
  }

  let addHtml = '<span class="preset-label">Standardformate:</span>';
  let editHtml = '<span class="preset-label">Format:</span>';

  appData.formats.forEach((f) => {
    addHtml += `<button type="button" class="btn btn-outline btn-sm" onclick="setFormat(${f.length}, ${f.width})">${f.name} (${f.length} × ${f.width})</button>`;
    editHtml += `<button type="button" class="btn btn-outline btn-sm" onclick="setEditFormat(${f.length}, ${f.width})">${f.name} (${f.length} × ${f.width})</button>`;
  });

  addContainer.innerHTML = addHtml;
  editContainer.innerHTML = editHtml;
}

/* --- DROPDOWNS & STAMMDATEN --- */
function renderDropdowns() {
  const matSelect = document.getElementById("material");
  const editMatSelect = document.getElementById("edit-material");
  const matFilter = document.getElementById("filter-material");
  const currentMatFilter = matFilter.value;

  matSelect.innerHTML = "";
  editMatSelect.innerHTML = "";
  matFilter.innerHTML = '<option value="">Alle Materialien</option>';

  appData.materials.forEach((m) => {
    const labelText = `${m.name} (${m.density.toFixed(2)} g/cm³)`;

    const opt1 = document.createElement("option");
    opt1.value = m.name;
    opt1.textContent = labelText;
    matSelect.appendChild(opt1);

    const optEdit = document.createElement("option");
    optEdit.value = m.name;
    optEdit.textContent = labelText;
    editMatSelect.appendChild(optEdit);

    const opt2 = document.createElement("option");
    opt2.value = m.name;
    opt2.textContent = m.name;
    matFilter.appendChild(opt2);
  });
  matFilter.value = currentMatFilter;

  const surfSelect = document.getElementById("surface");
  const editSurfSelect = document.getElementById("edit-surface");
  const surfFilter = document.getElementById("filter-surface");
  const currentSurfFilter = surfFilter.value;

  surfSelect.innerHTML = "";
  editSurfSelect.innerHTML = "";
  surfFilter.innerHTML = '<option value="">Alle Oberflächen</option>';

  appData.surfaces.forEach((s) => {
    const opt1 = document.createElement("option");
    opt1.value = s;
    opt1.textContent = s;
    surfSelect.appendChild(opt1);

    const optEdit = document.createElement("option");
    optEdit.value = s;
    optEdit.textContent = s;
    editSurfSelect.appendChild(optEdit);

    const opt2 = document.createElement("option");
    opt2.value = s;
    opt2.textContent = s;
    surfFilter.appendChild(opt2);
  });
  surfFilter.value = currentSurfFilter;
}

function renderSettingsLists() {
  // Materialien
  const matList = document.getElementById("materials-list");
  matList.innerHTML = "";
  appData.materials.forEach((m, idx) => {
    const li = document.createElement("li");
    li.innerHTML = `
      <span><strong>${m.name}</strong> (${m.density} g/cm³)</span>
      <div class="action-group">
        <button type="button" class="btn btn-move" title="Nach oben" ${idx === 0 ? "disabled" : ""} onclick="moveItem('materials', ${idx}, -1)">▲</button>
        <button type="button" class="btn btn-move" title="Nach unten" ${idx === appData.materials.length - 1 ? "disabled" : ""} onclick="moveItem('materials', ${idx}, 1)">▼</button>
        <button type="button" class="btn btn-edit" title="Bearbeiten" onclick="editMaterial(${idx})">✏️</button>
        <button type="button" class="btn btn-danger" title="Löschen" onclick="deleteMaterial(${idx})">✕</button>
      </div>
    `;
    matList.appendChild(li);
  });

  // Oberflächen
  const surfList = document.getElementById("surfaces-list");
  surfList.innerHTML = "";
  appData.surfaces.forEach((s, idx) => {
    const li = document.createElement("li");
    li.innerHTML = `
      <span>${s}</span>
      <div class="action-group">
        <button type="button" class="btn btn-move" title="Nach oben" ${idx === 0 ? "disabled" : ""} onclick="moveItem('surfaces', ${idx}, -1)">▲</button>
        <button type="button" class="btn btn-move" title="Nach unten" ${idx === appData.surfaces.length - 1 ? "disabled" : ""} onclick="moveItem('surfaces', ${idx}, 1)">▼</button>
        <button type="button" class="btn btn-edit" title="Bearbeiten" onclick="editSurface(${idx})">✏️</button>
        <button type="button" class="btn btn-danger" title="Löschen" onclick="deleteSurface(${idx})">✕</button>
      </div>
    `;
    surfList.appendChild(li);
  });

  // Blechformate
  const fmtList = document.getElementById("formats-list");
  fmtList.innerHTML = "";
  appData.formats.forEach((f, idx) => {
    const li = document.createElement("li");
    li.innerHTML = `
      <span><strong>${f.name}</strong> (${f.length} × ${f.width} mm)</span>
      <div class="action-group">
        <button type="button" class="btn btn-move" title="Nach oben" ${idx === 0 ? "disabled" : ""} onclick="moveItem('formats', ${idx}, -1)">▲</button>
        <button type="button" class="btn btn-move" title="Nach unten" ${idx === appData.formats.length - 1 ? "disabled" : ""} onclick="moveItem('formats', ${idx}, 1)">▼</button>
        <button type="button" class="btn btn-edit" title="Bearbeiten" onclick="editFormat(${idx})">✏️</button>
        <button type="button" class="btn btn-danger" title="Löschen" onclick="deleteFormat(${idx})">✕</button>
      </div>
    `;
    fmtList.appendChild(li);
  });
}

function moveItem(listName, index, direction) {
  const list = appData[listName];
  const targetIndex = index + direction;
  if (!list || targetIndex < 0 || targetIndex >= list.length) return;

  const temp = list[index];
  list[index] = list[targetIndex];
  list[targetIndex] = temp;
  saveToLocal();
}

/* --- MATERIALIEN VERWALTEN --- */
function addMaterial(e) {
  e.preventDefault();
  const name = document.getElementById("new-mat-name").value.trim();
  const density = parseFloat(document.getElementById("new-mat-density").value);
  if (!name || isNaN(density)) return;

  if (
    appData.materials.some((m) => m.name.toLowerCase() === name.toLowerCase())
  ) {
    return alert("Material existiert bereits.");
  }
  appData.materials.push({ name, density });
  document.getElementById("new-mat-name").value = "";
  saveToLocal();
}

function editMaterial(index) {
  const mat = appData.materials[index];
  const newName = prompt("Materialname bearbeiten:", mat.name);
  if (newName === null) return;
  const trimmedName = newName.trim();
  if (!trimmedName) return alert("Der Name darf nicht leer sein.");

  const newDensityStr = prompt(
    `Dichte in g/cm³ für "${trimmedName}" bearbeiten:`,
    mat.density,
  );
  if (newDensityStr === null) return;
  const newDensity = parseFloat(newDensityStr.replace(",", "."));
  if (isNaN(newDensity) || newDensity <= 0)
    return alert("Bitte eine gültige Dichte eingeben.");

  const oldName = mat.name;
  mat.name = trimmedName;
  mat.density = newDensity;

  if (oldName !== trimmedName) {
    appData.inventory.forEach((item) => {
      if (item.material === oldName) item.material = trimmedName;
    });
  }
  saveToLocal();
}

function deleteMaterial(index) {
  if (appData.materials.length <= 1)
    return alert("Mindestens ein Material muss erhalten bleiben.");
  appData.materials.splice(index, 1);
  saveToLocal();
}

/* --- OBERFLÄCHEN VERWALTEN --- */
function addSurface(e) {
  e.preventDefault();
  const name = document.getElementById("new-surf-name").value.trim();
  if (!name) return;

  if (appData.surfaces.some((s) => s.toLowerCase() === name.toLowerCase())) {
    return alert("Oberfläche existiert bereits.");
  }
  appData.surfaces.push(name);
  document.getElementById("new-surf-name").value = "";
  saveToLocal();
}

function editSurface(index) {
  const oldName = appData.surfaces[index];
  const newName = prompt("Oberfläche bearbeiten:", oldName);
  if (newName === null) return;
  const trimmedName = newName.trim();
  if (!trimmedName) return alert("Die Oberfläche darf nicht leer sein.");

  appData.surfaces[index] = trimmedName;

  if (oldName !== trimmedName) {
    appData.inventory.forEach((item) => {
      if (item.surface === oldName) item.surface = trimmedName;
    });
  }
  saveToLocal();
}

function deleteSurface(index) {
  if (appData.surfaces.length <= 1)
    return alert("Mindestens eine Oberfläche muss erhalten bleiben.");
  appData.surfaces.splice(index, 1);
  saveToLocal();
}
/* --- BLECHFORMATE VERWALTEN --- */
function addFormat(e) {
  e.preventDefault();
  const name = document.getElementById("new-fmt-name").value.trim();
  const length = parseFloat(document.getElementById("new-fmt-length").value);
  const width = parseFloat(document.getElementById("new-fmt-width").value);
  if (!name || isNaN(length) || isNaN(width)) return;

  appData.formats.push({ name, length, width });
  document.getElementById("new-fmt-name").value = "";
  document.getElementById("new-fmt-length").value = "";
  document.getElementById("new-fmt-width").value = "";
  saveToLocal();
}
function editFormat(index) {
  const fmt = appData.formats[index];
  const newName = prompt(
    "Bezeichnung für das Blechformat bearbeiten:",
    fmt.name,
  );
  if (newName === null) return;
  const trimmedName = newName.trim();
  if (!trimmedName) return alert("Die Bezeichnung darf nicht leer sein.");

  const newLengthStr = prompt(
    `Länge (mm) für "${trimmedName}" bearbeiten:`,
    fmt.length,
  );
  if (newLengthStr === null) return;
  const newLength = parseFloat(newLengthStr);
  if (isNaN(newLength) || newLength <= 0)
    return alert("Bitte eine gültige Länge eingeben.");

  const newWidthStr = prompt(
    `Breite (mm) für "${trimmedName}" bearbeiten:`,
    fmt.width,
  );
  if (newWidthStr === null) return;
  const newWidth = parseFloat(newWidthStr);
  if (isNaN(newWidth) || newWidth <= 0)
    return alert("Bitte eine gültige Breite eingeben.");

  fmt.name = trimmedName;
  fmt.length = newLength;
  fmt.width = newWidth;
  saveToLocal();
}

function deleteFormat(index) {
  appData.formats.splice(index, 1);
  saveToLocal();
}

/* --- STAPELRECHNER & GEWICHT --- */
function calculateFromStack() {
  const height = parseFloat(document.getElementById("stackHeight").value);
  const thickness = parseFloat(document.getElementById("thickness").value);
  const offset = parseFloat(document.getElementById("foilOffset").value) || 0;

  if (height > 0 && thickness > 0) {
    const effectiveThickness = thickness + offset;
    const count = Math.round(height / effectiveThickness);
    document.getElementById("quantity").value = count;
  }
}

function calculateEditFromStack() {
  const height = parseFloat(document.getElementById("edit-stackHeight").value);
  const thickness = parseFloat(document.getElementById("edit-thickness").value);
  const offset =
    parseFloat(document.getElementById("edit-foilOffset").value) || 0;

  if (height > 0 && thickness > 0) {
    const effectiveThickness = thickness + offset;
    const count = Math.round(height / effectiveThickness);
    document.getElementById("edit-quantity").value = count;
  }
}

function calcWeight(item) {
  const matObj = appData.materials.find((m) => m.name === item.material);
  const density = matObj ? matObj.density : 7.85;
  const volCm3 = (item.length / 10) * (item.width / 10) * (item.thickness / 10);
  const weightPerSheetKg = (volCm3 * density) / 1000;
  return (weightPerSheetKg * item.quantity).toFixed(1);
}

/* --- BESTAND VERWALTEN --- */
function saveSheet(e) {
  e.preventDefault();
  const newItem = {
    id: Date.now(),
    material: document.getElementById("material").value,
    surface: document.getElementById("surface").value,
    length: parseFloat(document.getElementById("length").value),
    width: parseFloat(document.getElementById("width").value),
    thickness: parseFloat(document.getElementById("thickness").value),
    location: document.getElementById("location").value.trim() || "-",
    quantity: parseInt(document.getElementById("quantity").value),
    minStock: parseInt(document.getElementById("minStock").value) || 0,
  };

  const existing = appData.inventory.find(
    (i) =>
      i.material === newItem.material &&
      i.surface === newItem.surface &&
      i.length === newItem.length &&
      i.width === newItem.width &&
      i.thickness === newItem.thickness,
  );

  if (existing) {
    existing.quantity += newItem.quantity;
    if (newItem.location !== "-") existing.location = newItem.location;
    alert(`Bestand für vorhandenes Blech um ${newItem.quantity} Stück erhöht!`);
  } else {
    appData.inventory.push(newItem);
    alert("Neues Blechpaket gespeichert!");
  }

  document.getElementById("stackHeight").value = "";
  saveToLocal();
  document.querySelectorAll(".tab-btn")[0].click();
}

/* --- POSITION BEARBEITEN (MODAL) --- */
function openEditModal(id) {
  const item = appData.inventory.find((i) => i.id === id);
  if (!item) return;

  document.getElementById("edit-id").value = item.id;
  document.getElementById("edit-material").value = item.material;
  document.getElementById("edit-surface").value = item.surface;
  document.getElementById("edit-length").value = item.length;
  document.getElementById("edit-width").value = item.width;
  document.getElementById("edit-thickness").value = item.thickness;
  document.getElementById("edit-location").value =
    item.location === "-" ? "" : item.location;
  document.getElementById("edit-minStock").value = item.minStock;
  document.getElementById("edit-quantity").value = item.quantity;
  document.getElementById("edit-stackHeight").value = "";
  document.getElementById("edit-foilOffset").value = "0.00";

  document.getElementById("edit-modal").classList.remove("hidden");
}

function closeEditModal() {
  document.getElementById("edit-modal").classList.add("hidden");
}

function closeEditModalOnBackdrop(event) {
  if (event.target.id === "edit-modal") {
    closeEditModal();
  }
}

function updateSheet(e) {
  e.preventDefault();
  const id = parseInt(document.getElementById("edit-id").value);
  const item = appData.inventory.find((i) => i.id === id);
  if (!item) return;

  item.material = document.getElementById("edit-material").value;
  item.surface = document.getElementById("edit-surface").value;
  item.length = parseFloat(document.getElementById("edit-length").value);
  item.width = parseFloat(document.getElementById("edit-width").value);
  item.thickness = parseFloat(document.getElementById("edit-thickness").value);
  item.location = document.getElementById("edit-location").value.trim() || "-";
  item.minStock = parseInt(document.getElementById("edit-minStock").value) || 0;
  item.quantity = parseInt(document.getElementById("edit-quantity").value);

  saveToLocal();
  closeEditModal();
}

function changeQty(id, delta) {
  const item = appData.inventory.find((i) => i.id === id);
  if (item) {
    item.quantity = Math.max(0, item.quantity + delta);
    saveToLocal();
  }
}

function deleteItem(id) {
  if (confirm("Position wirklich löschen?")) {
    appData.inventory = appData.inventory.filter((i) => i.id !== id);
    saveToLocal();
  }
}

function renderTable() {
  const tbody = document.getElementById("inventory-body");
  const search = document.getElementById("search").value.toLowerCase();
  const matFilter = document.getElementById("filter-material").value;
  const surfFilter = document.getElementById("filter-surface").value;
  const stockFilter = document.getElementById("filter-stock").value;

  tbody.innerHTML = "";
  let lowCount = 0;

  // 1. Filtern & kritische Bestände zählen
  let filteredItems = appData.inventory.filter((item) => {
    const isLow = item.quantity < item.minStock;
    if (isLow) lowCount++;

    if (matFilter && item.material !== matFilter) return false;
    if (surfFilter && item.surface !== surfFilter) return false;
    if (stockFilter === "low" && !isLow) return false;

    const textMatch =
      `${item.material} ${item.surface} ${item.location} ${item.length}x${item.width}x${item.thickness}`.toLowerCase();
    if (search && !textMatch.includes(search)) return false;

    return true;
  });

  // 2. Sortieren nach gewählter Spalte
  if (sortState.field) {
    const factor = sortState.dir === "asc" ? 1 : -1;
    filteredItems.sort((a, b) => {
      switch (sortState.field) {
        case "material":
          return (
            a.material.localeCompare(b.material, "de") * factor ||
            a.surface.localeCompare(b.surface, "de") * factor
          );
        case "format":
          return (
            (a.thickness - b.thickness) * factor ||
            (a.length - b.length) * factor ||
            (a.width - b.width) * factor
          );
        case "location":
          return (
            a.location.localeCompare(b.location, "de", { numeric: true }) *
            factor
          );
        case "quantity":
          return (a.quantity - b.quantity) * factor;
        case "weight":
          return (
            (parseFloat(calcWeight(a)) - parseFloat(calcWeight(b))) * factor
          );
        case "status": {
          const lowA = a.quantity < a.minStock ? 0 : 1;
          const lowB = b.quantity < b.minStock ? 0 : 1;
          return (lowA - lowB) * factor;
        }
        default:
          return 0;
      }
    });
  }

  // 3. Zeilen ausgeben
  filteredItems.forEach((item) => {
    const isLow = item.quantity < item.minStock;
    const tr = document.createElement("tr");
    if (isLow) tr.classList.add("low-stock");

    tr.innerHTML = `
      <td data-label="Material"><strong>${item.material}</strong><br><small class="muted-text">${item.surface}</small></td>
      <td data-label="Format">${item.length} × ${item.width} × <strong>${item.thickness} mm</strong></td>
      <td data-label="Lagerort">${item.location}</td>
      <td data-label="Stückzahl">
        <div class="qty-controls">
          <button class="qty-btn" onclick="changeQty(${item.id}, -1)">−</button>
          <strong class="qty-value">${item.quantity}</strong>
          <button class="qty-btn" onclick="changeQty(${item.id}, 1)">+</button>
        </div>
      </td>
      <td data-label="Gewicht">${calcWeight(item)} kg</td>
      <td data-label="Status">
        ${
          isLow
            ? `<span class="badge badge-low">Min: ${item.minStock} Stk.</span>`
            : `<span class="badge badge-ok">OK</span>`
        }
      </td>
      <td data-label="Aktion">
        <div class="action-group">
          <button class="btn btn-edit" title="Bearbeiten" onclick="openEditModal(${item.id})">✏️</button>
          <button class="btn btn-danger" title="Löschen" onclick="deleteItem(${item.id})">✕</button>
        </div>
      </td>
    `;
    tbody.appendChild(tr);
  });

  updateSortIndicators();
  document.getElementById("count-total").textContent = appData.inventory.length;
  document.getElementById("count-low").textContent = lowCount;
}

function renderOrderList() {
  const container = document.getElementById("order-list");
  const lowItems = appData.inventory.filter((i) => i.quantity < i.minStock);
  if (lowItems.length === 0) {
    container.innerHTML =
      '<p style="color:var(--success); font-weight:600;">✅ Alle Bestände sind ausreichend.</p>';
    return;
  }

  let html =
    "<table><thead><tr><th>Material & Oberfläche</th><th>Format (mm)</th><th>Aktuell / Min</th><th>Fehlmenge</th></tr></thead><tbody>";
  lowItems.forEach((i) => {
    const diff = i.minStock - i.quantity;
    html += `<tr>
      <td data-label="Material"><strong>${i.material}</strong> (${i.surface})</td>
      <td data-label="Format">${i.length} × ${i.width} × ${i.thickness}</td>
      <td data-label="Bestand">${i.quantity} / ${i.minStock} Stk.</td>
      <td data-label="Nachbestellen"><strong style="color:var(--danger)">mind. ${diff} Stk.</strong></td>
    </tr>`;
  });
  html += "</tbody></table>";
  container.innerHTML = html;
}

/* --- JSON IMPORT / EXPORT & EMAIL / CSV --- */
function exportJSON() {
  const dataStr = JSON.stringify(appData, null, 2);
  const blob = new Blob([dataStr], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `blechdaten_${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
}
function importJSON(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function (e) {
    try {
      const imported = JSON.parse(e.target.result);
      if (
        Array.isArray(imported.materials) &&
        Array.isArray(imported.surfaces) &&
        Array.isArray(imported.inventory)
      ) {
        if (!Array.isArray(imported.formats))
          imported.formats = DEFAULT_DATA.formats;
        appData = imported;
        saveToLocal();
        alert("JSON-Daten erfolgreich importiert!");
      } else {
        alert(
          "Ungültiges Dateiformat: Es fehlen Materialien, Oberflächen oder Bestandsdaten.",
        );
      }
    } catch (err) {
      alert("Fehler beim Lesen der JSON-Datei: " + err.message);
    }
    event.target.value = "";
  };
  reader.readAsText(file);
}

function exportEmail() {
  const date = new Date().toLocaleDateString("de-DE");
  let body = `Aktueller Blechbestand vom ${date}:\n\n`;
  appData.inventory.forEach((i) => {
    body += `- ${i.material} | ${i.surface} | ${i.length}x${i.width}x${i.thickness} mm | Bestand: ${i.quantity} Stk. (${calcWeight(i)} kg) | Ort: ${i.location}\n`;
  });
  window.location.href = `mailto:?subject=${encodeURIComponent("Blechbestand " + date)}&body=${encodeURIComponent(body)}`;
}

function exportOrderEmail() {
  const lowItems = appData.inventory.filter((i) => i.quantity < i.minStock);
  if (lowItems.length === 0)
    return alert("Keine Positionen unter Mindestbestand.");
  const date = new Date().toLocaleDateString("de-DE");
  let body = `Bitte folgende Bleche nachbestellen (Stand ${date}):\n\n`;
  lowItems.forEach((i) => {
    const orderQty = Math.max(1, i.minStock * 2 - i.quantity);
    body += `- ${orderQty} Stück | ${i.material}, ${i.surface} | Format: ${i.length} x ${i.width} x ${i.thickness} mm (Aktuell: ${i.quantity} Stk.)\n`;
  });
  window.location.href = `mailto:?subject=${encodeURIComponent("Blechbestellung " + date)}&body=${encodeURIComponent(body)}`;
}

function exportCSV() {
  let csv =
    "Material;Oberflaeche;Laenge_mm;Breite_mm;Dicke_mm;Lagerort;Stueckzahl;Mindestbestand;Gewicht_kg\n";
  appData.inventory.forEach((i) => {
    csv += `"${i.material}";"${i.surface}";${i.length};${i.width};${i.thickness};"${i.location}";${i.quantity};${i.minStock};${calcWeight(i).replace(".", ",")}\n`;
  });
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `Blechbestand_${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
}

refreshAllViews();

if (
  "serviceWorker" in navigator &&
  window.location.protocol.startsWith("http")
) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("./sw.js")
      .catch((err) =>
        console.warn("Service Worker Registrierung fehlgeschlagen:", err),
      );
  });
}
