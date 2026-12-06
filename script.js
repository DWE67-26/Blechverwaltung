const DEFAULT_DATA = {
  materials: [
    { name: "Stahl (S235)", density: 7.85, color: "#2563eb" },
    { name: "Edelstahl (1.4301)", density: 7.9, color: "#059669" },
    { name: "Aluminium (AlMg3)", density: 2.7, color: "#0284c7" },
    { name: "Kupfer", density: 8.96, color: "#d97706" },
    { name: "Messing", density: 8.5, color: "#eab308" },
  ],
  surfaces: [
    { name: "roh / walzblank", color: "#475569" },
    { name: "gebeizt", color: "#94a3b8" },
    { name: "verzinkt", color: "#cbd5e1" },
    { name: "geschliffen (K240)", color: "#38bdf8" },
    { name: "geschliffen + Schutzfolie", color: "#10b981" },
    { name: "gebürstet", color: "#818cf8" },
  ],
  formats: [
    { name: "Kleinformat", length: 2000, width: 1000 },
    { name: "Mittelformat", length: 2500, width: 1250 },
    { name: "Großformat", length: 3000, width: 1500 },
  ],
  thicknesses: [
    1.5, 2.0, 2.5, 3.0, 4.0, 5.0, 6.0, 8.0, 10.0, 12.0, 15.0, 20.0, 25.0, 30.0,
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
const PRESET_COLORS = [
  "#dc2626", // Signalrot
  "#ea580c", // Kräftiges Orange
  "#d97706", // Bernstein / Kupfer
  "#eab308", // Sonnengelb / Messing
  "#84cc16", // Limettengrün
  "#16a34a", // Grasgrün
  "#059669", // Smaragd / Edelstahl
  "#0d9488", // Petrol / Türkis
  "#0284c7", // Ozeanblau / Alu
  "#2563eb", // Königsblau / Stahl
  "#4f46e5", // Indigo
  "#7c3aed", // Violett
  "#9333ea", // Purpur
  "#c026d3", // Magenta
  "#db2777", // Pink
  "#78350f", // Dunkelbraun
  "#1e293b", // Anthrazit
  "#475569", // Schiefergrau
  "#94a3b8", // Silbergrau
  "#e2e8f0", // Hellgrau / Verzinkt
];

function renderColorPalette(
  containerId,
  hiddenInputId,
  triggerBtnId,
  selectedColor,
  autoClose = true,
) {
  const container = document.getElementById(containerId);
  if (!container) return;
  container.innerHTML = "";

  PRESET_COLORS.forEach((hex) => {
    const swatch = document.createElement("button");
    swatch.type = "button";
    swatch.className =
      "color-swatch" +
      (hex.toLowerCase() === selectedColor.toLowerCase() ? " selected" : "");
    swatch.style.backgroundColor = hex;
    swatch.title = hex;
    swatch.onclick = () => {
      document.getElementById(hiddenInputId).value = hex;
      if (triggerBtnId) {
        const btn = document.getElementById(triggerBtnId);
        if (btn) btn.style.backgroundColor = hex;
      }
      renderColorPalette(
        containerId,
        hiddenInputId,
        triggerBtnId,
        hex,
        autoClose,
      );
      if (autoClose) container.classList.add("hidden");
    };
    container.appendChild(swatch);
  });
}

function togglePalette(paletteId) {
  const el = document.getElementById(paletteId);
  if (el) el.classList.toggle("hidden");
}

let appData =
  JSON.parse(localStorage.getItem("blech_app_data")) ||
  JSON.parse(JSON.stringify(DEFAULT_DATA));

if (!Array.isArray(appData.formats)) {
  appData.formats = DEFAULT_DATA.formats;
}
if (!Array.isArray(appData.thicknesses)) {
  appData.thicknesses = DEFAULT_DATA.thicknesses;
}
appData.materials.forEach((m, i) => {
  if (!m.color) m.color = DEFAULT_DATA.materials[i]?.color || "#3b82f6";
});
appData.surfaces = appData.surfaces.map((s, i) =>
  typeof s === "string"
    ? { name: s, color: DEFAULT_DATA.surfaces[i]?.color || "#94a3b8" }
    : s,
);

let sortState = { field: null, dir: "asc" };
let undoStack = [];
const MAX_UNDO_STEPS = 15;
/* --- EIGENE BENACHRICHTIGUNGEN & DIALOGE --- */
function showToast(message, type = "info") {
  const container = document.getElementById("toast-container");
  if (!container) return;
  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.textContent = message;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transition = "opacity 0.3s ease";
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

function showConfirm(message, title = "Bitte bestätigen") {
  return new Promise((resolve) => {
    const modal = document.getElementById("confirm-modal");
    document.getElementById("confirm-title").textContent = title;
    document.getElementById("confirm-message").textContent = message;
    modal.classList.remove("hidden");

    const okBtn = document.getElementById("confirm-ok-btn");
    const cancelBtn = document.getElementById("confirm-cancel-btn");

    const cleanup = (result) => {
      modal.classList.add("hidden");
      okBtn.onclick = null;
      cancelBtn.onclick = null;
      resolve(result);
    };

    okBtn.onclick = () => cleanup(true);
    cancelBtn.onclick = () => cleanup(false);
  });
}

function openMasterEditModal(title, fieldsHtml, onSave) {
  const modal = document.getElementById("master-edit-modal");
  const form = document.getElementById("master-edit-form");
  document.getElementById("master-edit-title").textContent = title;
  document.getElementById("master-edit-fields").innerHTML = fieldsHtml;
  modal.classList.remove("hidden");

  form.onsubmit = (e) => {
    e.preventDefault();
    if (onSave()) {
      closeMasterEditModal();
    }
  };
}

function closeMasterEditModal() {
  document.getElementById("master-edit-modal").classList.add("hidden");
}

function updateUndoButton() {
  const btn = document.getElementById("undo-btn");
  if (!btn) return;
  btn.disabled = undoStack.length === 0;
  if (undoStack.length > 0) {
    const lastEntry = undoStack[undoStack.length - 1];
    btn.textContent = `↩️ Rückgängig (${undoStack.length})`;
    btn.title = `Rückgängig: ${lastEntry.label}`;
  } else {
    btn.textContent = "↩️ Rückgängig";
    btn.title = "Keine Änderungen zum Rückgängigmachen vorhanden";
  }
}

function undoLastAction() {
  if (undoStack.length === 0) return;

  const lastEntry = undoStack.pop();
  appData = JSON.parse(lastEntry.data);
  localStorage.setItem("blech_app_data", JSON.stringify(appData));
  refreshAllViews();
  showToast(`Rückgängig: ${lastEntry.label}`, "info");
}

function saveToLocal(actionLabel = "Änderung") {
  const currentStored = localStorage.getItem("blech_app_data");
  if (currentStored) {
    undoStack.push({ data: currentStored, label: actionLabel });
    if (undoStack.length > MAX_UNDO_STEPS) {
      undoStack.shift();
    }
  }
  localStorage.setItem("blech_app_data", JSON.stringify(appData));
  refreshAllViews();
}

function refreshAllViews() {
  renderDropdowns();
  renderFormatPresets();
  renderSettingsLists();
  renderTable();
  renderOrderList();
  renderThicknessPresets();
  updateUndoButton();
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

/* --- SORTIERUNG --- */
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
  });

  const mobileSelect = document.getElementById("mobile-sort");
  if (mobileSelect) {
    mobileSelect.value = sortState.field
      ? `${sortState.field}-${sortState.dir}`
      : "";
  }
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
    opt1.value = s.name;
    opt1.textContent = s.name;
    surfSelect.appendChild(opt1);

    const optEdit = document.createElement("option");
    optEdit.value = s.name;
    optEdit.textContent = s.name;
    editSurfSelect.appendChild(optEdit);

    const opt2 = document.createElement("option");
    opt2.value = s.name;
    opt2.textContent = s.name;
    surfFilter.appendChild(opt2);
  });

  surfFilter.value = currentSurfFilter;
  const fmtFilter = document.getElementById("filter-format");
  if (fmtFilter) {
    const currentFmtFilter = fmtFilter.value;
    fmtFilter.innerHTML = '<option value="">Alle Formate</option>';

    appData.formats.forEach((f) => {
      const opt = document.createElement("option");
      opt.value = `${f.length}x${f.width}`;
      opt.textContent = `${f.name} (${f.length} × ${f.width})`;
      fmtFilter.appendChild(opt);
    });
    fmtFilter.value = currentFmtFilter;
  }
  const thickFilter = document.getElementById("filter-thickness");
  if (thickFilter) {
    const currentThickFilter = thickFilter.value;
    thickFilter.innerHTML = '<option value="">Alle Dicken</option>';

    appData.thicknesses.forEach((t) => {
      const opt = document.createElement("option");
      opt.value = t.toString();
      opt.textContent = `${t} mm`;
      thickFilter.appendChild(opt);
    });
    thickFilter.value = currentThickFilter;
  }
}
function setThickness(val) {
  document.getElementById("thickness").value = val;
  calculateFromStack();
}

function setEditThickness(val) {
  document.getElementById("edit-thickness").value = val;
  calculateEditFromStack();
}

function renderThicknessPresets() {
  const addContainer = document.getElementById("add-thickness-presets");
  const editContainer = document.getElementById("edit-thickness-presets");
  if (!addContainer || !editContainer) return;

  if (appData.thicknesses.length === 0) {
    addContainer.innerHTML =
      '<span class="preset-label">Keine Standarddicken hinterlegt.</span>';
    editContainer.innerHTML =
      '<span class="preset-label">Keine Standarddicken hinterlegt.</span>';
    return;
  }

  let addHtml = '<span class="preset-label">Standarddicken:</span>';
  let editHtml = '<span class="preset-label">Dicke:</span>';

  appData.thicknesses.forEach((t) => {
    addHtml += `<button type="button" class="btn btn-outline btn-sm" onclick="setThickness(${t})">${t} mm</button>`;
    editHtml += `<button type="button" class="btn btn-outline btn-sm" onclick="setEditThickness(${t})">${t} mm</button>`;
  });

  addContainer.innerHTML = addHtml;
  editContainer.innerHTML = editHtml;
}

function renderSettingsLists() {
  const matList = document.getElementById("materials-list");
  matList.innerHTML = "";
  appData.materials.forEach((m, idx) => {
    const li = document.createElement("li");
    li.innerHTML = `
      <span class="item-list-label">
        <span class="color-bar-single" style="background:${m.color || "#3b82f6"}"></span>
        <span><strong>${m.name}</strong> (${m.density} g/cm³)</span>
      </span>
      <div class="action-group">
        <button type="button" class="btn btn-move" title="Nach oben" ${idx === 0 ? "disabled" : ""} onclick="moveItem('materials', ${idx}, -1)">▲</button>
        <button type="button" class="btn btn-move" title="Nach unten" ${idx === appData.materials.length - 1 ? "disabled" : ""} onclick="moveItem('materials', ${idx}, 1)">▼</button>
        <button type="button" class="btn btn-edit" title="Bearbeiten" onclick="editMaterial(${idx})">✏️</button>
        <button type="button" class="btn btn-danger" title="Löschen" onclick="deleteMaterial(${idx})">✕</button>
      </div>
    `;
    matList.appendChild(li);
  });

  const surfList = document.getElementById("surfaces-list");
  surfList.innerHTML = "";
  appData.surfaces.forEach((s, idx) => {
    const li = document.createElement("li");
    li.innerHTML = `
      <span class="item-list-label">
        <span class="color-bar-single" style="background:${s.color || "#94a3b8"}"></span>
        <span>${s.name}</span>
      </span>
      <div class="action-group">
        <button type="button" class="btn btn-move" title="Nach oben" ${idx === 0 ? "disabled" : ""} onclick="moveItem('surfaces', ${idx}, -1)">▲</button>
        <button type="button" class="btn btn-move" title="Nach unten" ${idx === appData.surfaces.length - 1 ? "disabled" : ""} onclick="moveItem('surfaces', ${idx}, 1)">▼</button>
        <button type="button" class="btn btn-edit" title="Bearbeiten" onclick="editSurface(${idx})">✏️</button>
        <button type="button" class="btn btn-danger" title="Löschen" onclick="deleteSurface(${idx})">✕</button>
      </div>
    `;
    surfList.appendChild(li);
  });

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
  // In renderSettingsLists() ergänzen:
  const thickList = document.getElementById("thicknesses-list");
  if (thickList) {
    thickList.innerHTML = "";
    appData.thicknesses.forEach((t, idx) => {
      const li = document.createElement("li");
      li.innerHTML = `
        <span><strong>${t} mm</strong></span>
        <div class="action-group">
          <button type="button" class="btn btn-move" title="Nach oben" ${idx === 0 ? "disabled" : ""} onclick="moveItem('thicknesses', ${idx}, -1)">▲</button>
          <button type="button" class="btn btn-move" title="Nach unten" ${idx === appData.thicknesses.length - 1 ? "disabled" : ""} onclick="moveItem('thicknesses', ${idx}, 1)">▼</button>
          <button type="button" class="btn btn-edit" title="Bearbeiten" onclick="editThickness(${idx})">✏️</button>
          <button type="button" class="btn btn-danger" title="Löschen" onclick="deleteThickness(${idx})">✕</button>
        </div>
      `;
      thickList.appendChild(li);
    });
  }
  renderColorPalette(
    "new-mat-palette",
    "new-mat-color",
    "new-mat-color-btn",
    document.getElementById("new-mat-color")?.value || "#2563eb",
    true,
  );
  renderColorPalette(
    "new-surf-palette",
    "new-surf-color",
    "new-surf-color-btn",
    document.getElementById("new-surf-color")?.value || "#475569",
    true,
  );
}
/* --- BLECHDICKEN VERWALTEN --- */
function addThickness(e) {
  e.preventDefault();
  const val = parseFloat(document.getElementById("new-thick-val").value);
  if (isNaN(val) || val <= 0) return;

  if (appData.thicknesses.includes(val)) {
    return showToast("Diese Blechdicke existiert bereits.", "error");
  }
  appData.thicknesses.push(val);
  document.getElementById("new-thick-val").value = "";
  saveToLocal(`Blechdicke ${val} mm hinzugefügt.`);
  showToast(`Blechdicke ${val} mm hinzugefügt.`, "success");
}

function editThickness(index) {
  const oldVal = appData.thicknesses[index];
  const fieldsHtml = `
    <div>
      <label for="t-edit-val">Blechdicke (mm)</label>
      <input type="number" id="t-edit-val" step="0.05" min="0.1" value="${oldVal}" required>
    </div>
  `;

  openMasterEditModal("✏️ Blechdicke bearbeiten", fieldsHtml, () => {
    const newVal = parseFloat(document.getElementById("t-edit-val").value);
    if (isNaN(newVal) || newVal <= 0) {
      showToast("Bitte eine gültige Dicke eingeben.", "error");
      return false;
    }

    appData.thicknesses[index] = newVal;
    if (oldVal !== newVal) {
      appData.inventory.forEach((item) => {
        if (item.thickness === oldVal) item.thickness = newVal;
      });
    }
    saveToLocal(`Blechdicke "${newVal}" bearbeitet`);
    showToast("Blechdicke aktualisiert.", "success");
    return true;
  });
}

async function deleteThickness(index) {
  const val = appData.thicknesses[index];
  const usedCount = appData.inventory.filter(
    (item) => item.thickness === val,
  ).length;

  if (usedCount > 0) {
    return showToast(
      `Die Blechdicke ${val} mm wird noch in ${usedCount} Lagerposition(en) verwendet.`,
      "error",
    );
  }

  const confirmed = await showConfirm(
    `Blechdicke ${val} mm wirklich löschen?`,
    "Blechdicke löschen",
  );
  if (confirmed) {
    appData.thicknesses.splice(index, 1);
    saveToLocal(`Blechdicke ${val} mm gelöscht.`);
    showToast(`Blechdicke ${val} mm gelöscht.`, "info");
  }
}
function moveItem(listName, index, direction) {
  const list = appData[listName];
  const targetIndex = index + direction;
  if (!list || targetIndex < 0 || targetIndex >= list.length) return;

  const temp = list[index];
  list[index] = list[targetIndex];
  list[targetIndex] = temp;
  saveToLocal("Reihenfolge in Stammdaten geändert");
}

/* --- MATERIALIEN VERWALTEN --- */
function addMaterial(e) {
  e.preventDefault();
  const name = document.getElementById("new-mat-name").value.trim();
  const density = parseFloat(document.getElementById("new-mat-density").value);
  const color = document.getElementById("new-mat-color").value || "#3b82f6";
  if (!name || isNaN(density)) return;

  if (
    appData.materials.some((m) => m.name.toLowerCase() === name.toLowerCase())
  ) {
    return showToast("Dieses Material existiert bereits.", "error");
  }
  appData.materials.push({ name, density, color });
  document.getElementById("new-mat-name").value = "";
  saveToLocal(`Material "${name}" hinzugefügt`);
  showToast(`Material "${name}" hinzugefügt.`, "success");
}

function editMaterial(index) {
  const mat = appData.materials[index];
  const currentColor = mat.color || "#2563eb";
  const fieldsHtml = `
    <div>
      <label for="m-edit-name">Materialname</label>
      <input type="text" id="m-edit-name" value="${mat.name}" required>
    </div>
    <div>
      <label for="m-edit-density">Dichte (g/cm³)</label>
      <input type="number" id="m-edit-density" step="0.01" value="${mat.density}" required>
    </div>
    <div style="grid-column: 1 / -1;">
      <label>Kennzeichnungsfarbe wählen</label>
      <input type="hidden" id="m-edit-color" value="${currentColor}">
      <div id="m-edit-palette" class="color-palette"></div>
    </div>
  `;

  openMasterEditModal("✏️ Material bearbeiten", fieldsHtml, () => {
    const newName = document.getElementById("m-edit-name").value.trim();
    const newDensity = parseFloat(
      document.getElementById("m-edit-density").value,
    );
    const newColor = document.getElementById("m-edit-color").value;
    if (!newName || isNaN(newDensity) || newDensity <= 0) {
      showToast("Bitte gültige Werte eingeben.", "error");
      return false;
    }

    const oldName = mat.name;
    mat.name = newName;
    mat.density = newDensity;
    mat.color = newColor;

    if (oldName !== newName) {
      appData.inventory.forEach((item) => {
        if (item.material === oldName) item.material = newName;
      });
    }
    saveToLocal(`Material "${newName}" bearbeitet`);
    showToast("Material aktualisiert.", "success");
    return true;
  });

  renderColorPalette(
    "m-edit-palette",
    "m-edit-color",
    null,
    currentColor,
    false,
  );
}

async function deleteMaterial(index) {
  if (appData.materials.length <= 1) {
    return showToast("Mindestens ein Material muss erhalten bleiben.", "error");
  }

  const matName = appData.materials[index].name;
  const usedCount = appData.inventory.filter(
    (item) => item.material === matName,
  ).length;

  if (usedCount > 0) {
    return showToast(
      `"${matName}" wird noch in ${usedCount} Lagerposition(en) verwendet.`,
      "error",
    );
  }

  const confirmed = await showConfirm(
    `Material "${matName}" wirklich unwiderruflich löschen?`,
    "Material löschen",
  );
  if (confirmed) {
    appData.materials.splice(index, 1);
    saveToLocal(`Material "${matName}" gelöscht.`);
    showToast(`Material "${matName}" gelöscht.`, "info");
  }
}

/* --- OBERFLÄCHEN VERWALTEN --- */
function addSurface(e) {
  e.preventDefault();
  const name = document.getElementById("new-surf-name").value.trim();
  const color = document.getElementById("new-surf-color").value || "#94a3b8";
  if (!name) return;

  if (
    appData.surfaces.some((s) => s.name.toLowerCase() === name.toLowerCase())
  ) {
    return showToast("Diese Oberfläche existiert bereits.", "error");
  }
  appData.surfaces.push({ name, color });
  document.getElementById("new-surf-name").value = "";
  saveToLocal(`Oberfläche "${name}" hinzugefügt`);
  showToast(`Oberfläche "${name}" hinzugefügt.`, "success");
}

function editSurface(index) {
  const surf = appData.surfaces[index];
  const oldName = surf.name;
  const currentColor = surf.color || "#475569";
  const fieldsHtml = `
    <div style="grid-column: 1 / -1;">
      <label for="s-edit-name">Bezeichnung der Oberfläche</label>
      <input type="text" id="s-edit-name" value="${oldName}" required>
    </div>
    <div style="grid-column: 1 / -1;">
      <label>Kennzeichnungsfarbe wählen</label>
      <input type="hidden" id="s-edit-color" value="${currentColor}">
      <div id="s-edit-palette" class="color-palette"></div>
    </div>
  `;

  openMasterEditModal("✏️ Oberfläche bearbeiten", fieldsHtml, () => {
    const newName = document.getElementById("s-edit-name").value.trim();
    const newColor = document.getElementById("s-edit-color").value;
    if (!newName) {
      showToast("Die Oberfläche darf nicht leer sein.", "error");
      return false;
    }

    surf.name = newName;
    surf.color = newColor;
    if (oldName !== newName) {
      appData.inventory.forEach((item) => {
        if (item.surface === oldName) item.surface = newName;
      });
    }
    saveToLocal(`Oberfläche "${newName}" bearbeitet`);
    showToast("Oberfläche aktualisiert.", "success");
    return true;
  });

  renderColorPalette(
    "s-edit-palette",
    "s-edit-color",
    null,
    currentColor,
    false,
  );
}

async function deleteSurface(index) {
  if (appData.surfaces.length <= 1) {
    return showToast(
      "Mindestens eine Oberfläche muss erhalten bleiben.",
      "error",
    );
  }

  const surfName = appData.surfaces[index].name;
  const usedCount = appData.inventory.filter(
    (item) => item.surface === surfName,
  ).length;

  if (usedCount > 0) {
    return showToast(
      `"${surfName}" wird noch in ${usedCount} Lagerposition(en) verwendet.`,
      "error",
    );
  }

  const confirmed = await showConfirm(
    `Oberfläche "${surfName}" wirklich unwiderruflich löschen?`,
    "Oberfläche löschen",
  );
  if (confirmed) {
    appData.surfaces.splice(index, 1);
    saveToLocal(`Oberfläche "${surfName}" gelöscht.`);
    showToast(`Oberfläche "${surfName}" gelöscht.`, "info");
  }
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
  saveToLocal(`Format "${name}" hinzugefügt`);
  showToast(`Format "${name}" hinzugefügt.`, "success");
}

function editFormat(index) {
  const fmt = appData.formats[index];
  const fieldsHtml = `
    <div>
      <label for="f-edit-name">Bezeichnung</label>
      <input type="text" id="f-edit-name" value="${fmt.name}" required>
    </div>
    <div>
      <label for="f-edit-length">Länge (mm)</label>
      <input type="number" id="f-edit-length" min="1" step="1" value="${fmt.length}" required>
    </div>
    <div>
      <label for="f-edit-width">Breite (mm)</label>
      <input type="number" id="f-edit-width" min="1" step="1" value="${fmt.width}" required>
    </div>
  `;

  openMasterEditModal("✏️ Blechformat bearbeiten", fieldsHtml, () => {
    const newName = document.getElementById("f-edit-name").value.trim();
    const newLength = parseFloat(
      document.getElementById("f-edit-length").value,
    );
    const newWidth = parseFloat(document.getElementById("f-edit-width").value);

    if (
      !newName ||
      isNaN(newLength) ||
      newLength <= 0 ||
      isNaN(newWidth) ||
      newWidth <= 0
    ) {
      showToast("Bitte gültige Maße eingeben.", "error");
      return false;
    }

    fmt.name = newName;
    fmt.length = newLength;
    fmt.width = newWidth;
    saveToLocal(`Format "${newName}" bearbeitet`);
    showToast("Blechformat aktualisiert.", "success");
    return true;
  });
}

async function deleteFormat(index) {
  const fmt = appData.formats[index];
  const usedCount = appData.inventory.filter(
    (item) => item.length === fmt.length && item.width === fmt.width,
  ).length;

  if (usedCount > 0) {
    return showToast(
      `Das Format "${fmt.name}" (${fmt.length} × ${fmt.width} mm) wird noch in ${usedCount} Lagerposition(en) verwendet.`,
      "error",
    );
  }

  const confirmed = await showConfirm(
    `Blechformat "${fmt.name} (${fmt.length} × ${fmt.width} mm)" wirklich löschen?`,
    "Format löschen",
  );
  if (confirmed) {
    appData.formats.splice(index, 1);
    saveToLocal(`Format "${fmt.name}" gelöscht.`);
    showToast(`Format "${fmt.name}" gelöscht.`, "info");
  }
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
    showToast(`Bestand um ${newItem.quantity} Stück erhöht!`, "success");
  } else {
    appData.inventory.push(newItem);
    showToast("Neues Blechpaket im Bestand gespeichert!", "success");
  }

  document.getElementById("stackHeight").value = "";
  saveToLocal(`Blech erfasst (${newItem.material} ${newItem.thickness} mm)`);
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

  saveToLocal(`Position bearbeitet (${item.material} ${item.thickness} mm)`);
  closeEditModal();
  showToast("Änderungen gespeichert.", "success");
}

function changeQty(id, delta) {
  const item = appData.inventory.find((i) => i.id === id);
  if (item) {
    item.quantity = Math.max(0, item.quantity + delta);
    saveToLocal(
      `Stückzahl ${delta > 0 ? "+" : "−"}1 (${item.material} ${item.thickness} mm)`,
    );
  }
}

async function deleteItem(id) {
  const item = appData.inventory.find((i) => i.id === id);
  if (!item) return;

  const confirmed = await showConfirm(
    `Position "${item.material} (${item.length} × ${item.width} × ${item.thickness} mm)" wirklich löschen?`,
    "Lagerposition löschen",
  );
  if (confirmed) {
    appData.inventory = appData.inventory.filter((i) => i.id !== id);
    saveToLocal(`Position gelöscht (${item.material} ${item.thickness} mm)`);
    showToast("Position gelöscht.", "info");
  }
}

function resetFilters() {
  document.getElementById("search").value = "";
  document.getElementById("filter-material").value = "";
  document.getElementById("filter-surface").value = "";
  const fmtFilter = document.getElementById("filter-format");
  if (fmtFilter) fmtFilter.value = "";
  document.getElementById("filter-stock").value = "all";
  const thickFilter = document.getElementById("filter-thickness");
  if (thickFilter) thickFilter.value = "";

  sortState = { field: null, dir: "asc" };
  renderTable();
  showToast("Filter & Sortierung zurückgesetzt.", "info");
}

function renderTable() {
  const tbody = document.getElementById("inventory-body");
  const search = document.getElementById("search").value.toLowerCase();
  const matFilter = document.getElementById("filter-material").value;
  const surfFilter = document.getElementById("filter-surface").value;
  const fmtFilter = document.getElementById("filter-format")
    ? document.getElementById("filter-format").value
    : "";
  const thickFilter = document.getElementById("filter-thickness")
    ? document.getElementById("filter-thickness").value
    : "";
  const stockFilter = document.getElementById("filter-stock").value;

  tbody.innerHTML = "";
  let lowCount = 0;

  let filteredItems = appData.inventory.filter((item) => {
    const isLow = item.quantity < item.minStock;
    if (isLow) lowCount++;

    if (matFilter && item.material !== matFilter) return false;
    if (surfFilter && item.surface !== surfFilter) return false;
    if (fmtFilter && `${item.length}x${item.width}` !== fmtFilter) return false;
    if (thickFilter && item.thickness.toString() !== thickFilter) return false;
    if (stockFilter === "low" && !isLow) return false;

    const textMatch =
      `${item.material} ${item.surface} ${item.location} ${item.length}x${item.width}x${item.thickness}`.toLowerCase();
    if (search && !textMatch.includes(search)) return false;

    return true;
  });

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

  filteredItems.forEach((item) => {
    const isLow = item.quantity < item.minStock;
    const tr = document.createElement("tr");
    if (isLow) tr.classList.add("low-stock");

    const itemMat = (item.material || "").trim().toLowerCase();
    const itemSurf = (item.surface || "").trim().toLowerCase();

    const matObj = appData.materials.find(
      (m) => (m.name || "").trim().toLowerCase() === itemMat,
    );
    const surfObj = appData.surfaces.find(
      (s) => (s.name || "").trim().toLowerCase() === itemSurf,
    );

    const matColor = matObj && matObj.color ? matObj.color : "#94a3b8";
    const surfColor = surfObj && surfObj.color ? surfObj.color : "#cbd5e1";

    tr.innerHTML = `
      <td data-label="Material">
        <div class="mat-cell-wrapper">
          <div class="color-bar-dual" title="Material: ${item.material} | Oberfläche: ${item.surface}">
            <div class="color-bar-top" style="background:${matColor}"></div>
            <div class="color-bar-bottom" style="background:${surfColor}"></div>
          </div>
          <div>
            <strong>${item.material}</strong><br>
            <small class="muted-text">${item.surface}</small>
          </div>
        </div>
      </td>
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

  const hasActiveFilter =
    search !== "" ||
    matFilter !== "" ||
    surfFilter !== "" ||
    fmtFilter !== "" ||
    thickFilter !== "" ||
    stockFilter !== "all" ||
    sortState.field !== null;

  const resetBtn = document.getElementById("reset-filters-btn");
  if (resetBtn) {
    resetBtn.classList.toggle("hidden", !hasActiveFilter);
  }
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
    '<div class="table-wrapper"><table><thead><tr><th>Material & Oberfläche</th><th>Format (mm)</th><th>Aktuell / Min</th><th>Fehlmenge</th></tr></thead><tbody>';
  lowItems.forEach((i) => {
    const diff = i.minStock - i.quantity;
    html += `<tr>
      <td data-label="Material"><strong>${i.material}</strong> (${i.surface})</td>
      <td data-label="Format">${i.length} × ${i.width} × ${i.thickness}</td>
      <td data-label="Bestand">${i.quantity} / ${i.minStock} Stk.</td>
      <td data-label="Nachbestellen"><strong style="color:var(--danger)">mind. ${diff} Stk.</strong></td>
    </tr>`;
  });
  html += "</tbody></table></div>";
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
  showToast("JSON-Sicherung heruntergeladen.", "success");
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
        if (!Array.isArray(imported.thicknesses))
          imported.thicknesses = DEFAULT_DATA.thicknesses;

        imported.materials.forEach((m, i) => {
          if (!m.color) m.color = DEFAULT_DATA.materials[i]?.color || "#3b82f6";
        });
        imported.surfaces = imported.surfaces.map((s, i) =>
          typeof s === "string"
            ? { name: s, color: DEFAULT_DATA.surfaces[i]?.color || "#94a3b8" }
            : s,
        );

        appData = imported;
        saveToLocal("JSON-Daten importiert");
        showToast("JSON-Daten erfolgreich importiert!", "success");
      }
    } catch (err) {
      showToast("Fehler beim Lesen der JSON-Datei.", "error");
    }
    event.target.value = "";
  };
  reader.readAsText(file);
}

async function copyHtmlTableToClipboard(headers, rows, plainTextFallback) {
  const thStyle =
    "border:1px solid #cbd5e1; background:#1e3a8a; color:#ffffff; padding:8px 12px; text-align:left; font-family:Arial,sans-serif; font-size:13px;";
  const tdStyle =
    "border:1px solid #cbd5e1; padding:7px 12px; font-family:Arial,sans-serif; font-size:13px;";

  let html = `<table style="border-collapse:collapse; width:100%; max-width:800px;"><thead><tr>`;
  headers.forEach((h) => {
    html += `<th style="${thStyle}">${h}</th>`;
  });
  html += `</tr></thead><tbody>`;

  rows.forEach((row, rIdx) => {
    const bg = rIdx % 2 === 1 ? "background:#f8fafc;" : "background:#ffffff;";
    html += `<tr style="${bg}">`;
    row.forEach((cell, cIdx) => {
      const align = cIdx >= 3 ? "text-align:right;" : "text-align:left;";
      html += `<td style="${tdStyle} ${align}">${cell}</td>`;
    });
    html += `</tr>`;
  });
  html += `</tbody></table>`;

  try {
    const htmlBlob = new Blob([html], { type: "text/html" });
    const textBlob = new Blob([plainTextFallback], { type: "text/plain" });
    await navigator.clipboard.write([
      new ClipboardItem({
        "text/html": htmlBlob,
        "text/plain": textBlob,
      }),
    ]);
    return true;
  } catch (err) {
    return false;
  }
}

function sortByMaterialAndSize(items) {
  return [...items].sort(
    (a, b) =>
      a.material.localeCompare(b.material, "de") ||
      a.surface.localeCompare(b.surface, "de") ||
      a.length - b.length ||
      a.width - b.width ||
      a.thickness - b.thickness,
  );
}
function getFilteredInventory() {
  const search = document.getElementById("search").value.toLowerCase();
  const matFilter = document.getElementById("filter-material").value;
  const surfFilter = document.getElementById("filter-surface").value;
  const fmtFilter = document.getElementById("filter-format")
    ? document.getElementById("filter-format").value
    : "";
  const thickFilter = document.getElementById("filter-thickness")
    ? document.getElementById("filter-thickness").value
    : "";
  const stockFilter = document.getElementById("filter-stock").value;

  return appData.inventory.filter((item) => {
    const isLow = item.quantity < item.minStock;

    if (matFilter && item.material !== matFilter) return false;
    if (surfFilter && item.surface !== surfFilter) return false;
    if (fmtFilter && `${item.length}x${item.width}` !== fmtFilter) return false;
    if (thickFilter && item.thickness.toString() !== thickFilter) return false;
    if (stockFilter === "low" && !isLow) return false;

    const textMatch =
      `${item.material} ${item.surface} ${item.location} ${item.length}x${item.width}x${item.thickness}`.toLowerCase();
    if (search && !textMatch.includes(search)) return false;

    return true;
  });
}

function getActiveFilterSummary() {
  const parts = [];
  const search = document.getElementById("search").value.trim();
  const matFilter = document.getElementById("filter-material").value;
  const surfFilter = document.getElementById("filter-surface").value;
  const fmtFilter = document.getElementById("filter-format")?.value;
  const thickFilter = document.getElementById("filter-thickness")?.value;
  const stockFilter = document.getElementById("filter-stock").value;

  if (matFilter) parts.push(`Material: ${matFilter}`);
  if (surfFilter) parts.push(`Oberfläche: ${surfFilter}`);
  if (fmtFilter) parts.push(`Format: ${fmtFilter.replace("x", " × ")} mm`);
  if (thickFilter) parts.push(`Dicke: ${thickFilter} mm`);
  if (stockFilter === "low") parts.push("Nur unter Mindestbestand");
  if (search) parts.push(`Suche: "${search}"`);

  return parts.length > 0 ? ` (Filter: ${parts.join(", ")})` : "";
}

async function exportEmail() {
  const filteredItems = getFilteredInventory();
  if (filteredItems.length === 0) {
    return showToast("Keine Bleche für den E-Mail-Export gefunden.", "info");
  }

  const date = new Date().toLocaleDateString("de-DE");
  const filterInfo = getActiveFilterSummary();
  const headers = [
    "Material",
    "Oberfläche",
    "Format (mm)",
    "Menge",
    "Gewicht",
    "Lagerort",
  ];

  const sortedItems = sortByMaterialAndSize(filteredItems);
  const rows = sortedItems.map((i) => [
    i.material,
    i.surface,
    `${i.length} × ${i.width} × ${i.thickness}`,
    `${i.quantity} Stk.`,
    `${calcWeight(i)} kg`,
    i.location,
  ]);

  const plainLines = rows.map((r) => r.join(" | ")).join("\n");
  const copied = await copyHtmlTableToClipboard(headers, rows, plainLines);

  if (copied) {
    showToast(
      `${sortedItems.length} Position(en) kopiert! In der E-Mail einfach Einfügen (Strg+V) drücken.`,
      "success",
    );
    const infoBody = `Aktueller Blechbestand vom ${date}${filterInfo}:\n\n`;
    window.location.href = `mailto:?subject=${encodeURIComponent("Blechbestand " + date + filterInfo)}&body=${encodeURIComponent(infoBody)}`;
  } else {
    const fallbackBody = `Aktueller Blechbestand vom ${date}${filterInfo}:\n\n${plainLines}`;
    window.location.href = `mailto:?subject=${encodeURIComponent("Blechbestand " + date + filterInfo)}&body=${encodeURIComponent(fallbackBody)}`;
  }
}

async function exportOrderEmail() {
  const lowItems = appData.inventory.filter((i) => i.quantity < i.minStock);
  if (lowItems.length === 0) {
    return showToast("Keine Positionen unter Mindestbestand.", "info");
  }

  const date = new Date().toLocaleDateString("de-DE");
  const headers = [
    "Bestellmenge",
    "Material",
    "Oberfläche",
    "Format (mm)",
    "Ist / Min",
  ];
  const sortedLowItems = sortByMaterialAndSize(lowItems);
  const rows = sortedLowItems.map((i) => {
    const orderQty = Math.max(1, i.minStock * 2 - i.quantity);
    return [
      `${orderQty} Stk.`,
      i.material,
      i.surface,
      `${i.length} × ${i.width} × ${i.thickness}`,
      `${i.quantity} / ${i.minStock}`,
    ];
  });

  const plainLines = rows.map((r) => r.join(" | ")).join("\n");
  const copied = await copyHtmlTableToClipboard(headers, rows, plainLines);

  if (copied) {
    showToast(
      "Bestelltabelle kopiert! In der E-Mail einfach Einfügen (Strg+V) drücken.",
      "success",
    );
    const infoBody = `Bitte folgende Bleche nachbestellen (Stand ${date}):\n\n`;
    window.location.href = `mailto:?subject=${encodeURIComponent("Blechbestellung " + date)}&body=${encodeURIComponent(infoBody)}`;
  } else {
    const fallbackBody = `Bitte folgende Bleche nachbestellen (Stand ${date}):\n\n${plainLines}`;
    window.location.href = `mailto:?subject=${encodeURIComponent("Blechbestellung " + date)}&body=${encodeURIComponent(fallbackBody)}`;
  }
}

function exportCSV() {
  const filteredItems = getFilteredInventory();
  if (filteredItems.length === 0) {
    return showToast("Keine Bleche für den CSV-Export gefunden.", "info");
  }

  const sortedItems = sortByMaterialAndSize(filteredItems);
  let csv =
    "Material;Oberflaeche;Laenge_mm;Breite_mm;Dicke_mm;Lagerort;Stueckzahl;Mindestbestand;Gewicht_kg\n";

  sortedItems.forEach((i) => {
    csv += `"${i.material}";"${i.surface}";${i.length};${i.width};${i.thickness};"${i.location}";${i.quantity};${i.minStock};${calcWeight(i).replace(".", ",")}\n`;
  });

  const hasFilter = sortedItems.length < appData.inventory.length;
  const suffix = hasFilter ? "_gefiltert" : "";
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `Blechbestand_${new Date().toISOString().slice(0, 10)}${suffix}.csv`;
  link.click();

  showToast(
    `CSV-Datei mit ${sortedItems.length} Position(en) erstellt.`,
    "success",
  );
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
