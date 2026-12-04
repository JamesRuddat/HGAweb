import { bugleCalls, music, presets } from '/assets/audio/audio.js';

let editMode = false;

document.addEventListener("DOMContentLoaded", () => {
  // --- 1. Info Page Tables (bugle-calls.html) ---
  const bugleTable = document.querySelector("#bugleTable tbody");
  const musicTable = document.querySelector("#musicTable tbody");

  function renderTable(data, table) {
    data.forEach(item => {
      const row = document.createElement("tr");
      row.innerHTML = `
        <td>
          ${item.file ? `
            <audio id="${item.id}" src="${item.file}"></audio>
            <button type="button" id="btn-${item.id}" class="small-btn" onclick="toggleAudio('${item.id}')">Play</button>
          ` : 'No audio file'}
        </td>
        <td>${item.name}</td>
        <td>${item.description}</td>
      `;
      table.appendChild(row);
    });
  }

  if (bugleTable) renderTable(bugleCalls, bugleTable);
  if (musicTable) renderTable(music, musicTable);

  // --- 2. Scheduler Page Controls (bugle-call-scheduler.html) ---
  const builderDiv = document.getElementById("builder");
  const scheduleTableBody = document.querySelector("#scheduleTable tbody");
  if (!builderDiv || !scheduleTableBody) return;

  let callQueue = JSON.parse(localStorage.getItem('callQueue') || '[]');
  loadPresets();

  // Sync Start/Stop Music button state if music is already playing from another page
  const musicBtn = document.getElementById("musicToggleBtn");
  if (musicBtn && window.isMusicPlaying?.()) {
    musicBtn.textContent = "Stop Music";
    musicBtn.classList.add("active");
  }

  // Volume sliders
  const musicVolumeSlider = document.getElementById("musicVolume");
  const bugleVolumeSlider = document.getElementById("bugleVolume");
  const clickSound = new Audio('/assets/audio/other/click-box.wav');

  function playClickSound(volume) {
    clickSound.pause();
    clickSound.currentTime = 0;
    clickSound.volume = volume;
    clickSound.play().catch(() => {});
  }

  if (musicVolumeSlider) {
    musicVolumeSlider.value = localStorage.getItem("musicVolume") || "1";
    musicVolumeSlider.addEventListener("input", (e) => {
      window.setMusicVolume?.(e.target.value);
      playClickSound(parseFloat(e.target.value));
    });
  }

  if (bugleVolumeSlider) {
    bugleVolumeSlider.value = localStorage.getItem("bugleVolume") || "1";
    bugleVolumeSlider.addEventListener("input", (e) => {
      window.setBugleVolume?.(e.target.value);
      playClickSound(parseFloat(e.target.value));
    });
  }

  // --- Builder dropdown ---
  const rowDiv = document.createElement("div");
  rowDiv.className = "call-row";
  rowDiv.style.display = "flex";
  rowDiv.style.gap = "8px";
  rowDiv.style.alignItems = "center";

  const select = document.createElement("select");
  select.style.padding = "8px";

  const bugleGroup = document.createElement("optgroup");
  bugleGroup.label = "Bugle Calls";
  bugleCalls.forEach(call => {
    if (call.file) {
      const option = document.createElement("option");
      option.value = call.id;
      option.textContent = call.name;
      bugleGroup.appendChild(option);
    }
  });
  select.appendChild(bugleGroup);

  const musicGroup = document.createElement("optgroup");
  musicGroup.label = "Music";
  music.forEach(song => {
    if (song.file) {
      const option = document.createElement("option");
      option.value = song.id;
      option.textContent = song.name;
      musicGroup.appendChild(option);
    }
  });
  select.appendChild(musicGroup);

  const timeInput = document.createElement("input");
  timeInput.type = "time";
  timeInput.style.padding = "7px";

  const addBtn = document.createElement("button");
  addBtn.type = "button";
  addBtn.textContent = "Add";
  addBtn.className = "small-btn";
  addBtn.onclick = () => {
    const allAudio = [...bugleCalls, ...music];
    const selected = allAudio.find(c => c.id === select.value);
    const timeValue = timeInput.value;
    if (!timeValue) return alert("Please select a time!");
    if (callQueue.some(sc => sc.id === selected.id && sc.time === timeValue)) {
      return alert("This is already scheduled at that time!");
    }

    callQueue.push({ id: selected.id, time: timeValue });
    saveSchedule();
    renderSchedule();
  };

  rowDiv.appendChild(select);
  rowDiv.appendChild(timeInput);
  rowDiv.appendChild(addBtn);
  builderDiv.appendChild(rowDiv);

  const editBtn = document.getElementById("editToggle");
  if (editBtn) {
    editBtn.onclick = () => {
      editMode = !editMode;
      editBtn.textContent = editMode ? "Save Schedule" : "Edit Schedule";
      renderSchedule();
    };
  }

  function saveSchedule() {
    localStorage.setItem('callQueue', JSON.stringify(callQueue));
  }

  function syncScheduleToTextarea() {
    const textarea = document.getElementById("scheduleInput");
    if (!textarea) return;
    textarea.value = callQueue.map(item => `${item.id}|${item.time}`).join("\n");
  }

  window.renderSchedule = function () {
    scheduleTableBody.innerHTML = "";
    const allAudio = [...bugleCalls, ...music];

    callQueue.forEach((item, index) => {
      const data = allAudio.find(c => c.id === item.id);
      if (!data) return;

      const row = document.createElement("tr");
      row.innerHTML = `
        <td>${data.name}</td>
        <td>
          <input type="time" value="${item.time}" ${!editMode ? "disabled" : ""}>
        </td>
        <td class="actions"></td>
      `;

      const rowTimeInput = row.querySelector("input");
      rowTimeInput.onchange = (e) => {
        callQueue[index].time = e.target.value;
        saveSchedule();
        syncScheduleToTextarea();
      };

      const actionsTd = row.querySelector(".actions");

      if (editMode) {
        const group = document.createElement("div");
        group.className = "btn-group";

        const upBtn = document.createElement("button");
        upBtn.type = "button";
        upBtn.className = "small-btn";
        upBtn.textContent = "↑";
        upBtn.onclick = () => {
          if (index === 0) return;
          [callQueue[index - 1], callQueue[index]] = [callQueue[index], callQueue[index - 1]];
          saveSchedule();
          renderSchedule();
        };

        const downBtn = document.createElement("button");
        downBtn.type = "button";
        downBtn.className = "small-btn";
        downBtn.textContent = "↓";
        downBtn.onclick = () => {
          if (index === callQueue.length - 1) return;
          [callQueue[index + 1], callQueue[index]] = [callQueue[index], callQueue[index + 1]];
          saveSchedule();
          renderSchedule();
        };

        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "alt-btn";
        delBtn.textContent = "X";
        delBtn.onclick = () => {
          callQueue.splice(index, 1);
          saveSchedule();
          renderSchedule();
        };

        group.appendChild(upBtn);
        group.appendChild(downBtn);
        group.appendChild(delBtn);
        actionsTd.appendChild(group);
      } else {
        actionsTd.textContent = "Locked";
      }

      scheduleTableBody.appendChild(row);
    });

    syncScheduleToTextarea();
  };

  window.importScheduleText = function () {
    const raw = document.getElementById("scheduleInput")?.value.trim();
    if (!raw) return alert("No schedule text provided");

    const lines = raw.split("\n");
    const newSchedule = [];

    for (const line of lines) {
      const parts = line.split("|");
      if (parts.length < 2) continue;

      const id = parts[0].trim();
      const time = parts[1].trim();
      if (!id || !time) continue;

      newSchedule.push({ id, time });
    }

    callQueue = newSchedule;
    saveSchedule();
    renderSchedule();
    alert("Schedule loaded successfully!");
  };

  renderSchedule();
});

// --- Single Play / Stop Preview Toggle (for bugle-calls.html) ---
window.toggleAudio = function (id) {
  const audio = document.getElementById(id);
  const btn = document.getElementById(`btn-${id}`);
  if (!audio || !btn) return;

  if (!audio.paused) {
    audio.pause();
    audio.currentTime = 0;
    btn.textContent = "Play";
    btn.classList.remove("active");
    return;
  }

  document.querySelectorAll("audio").forEach(otherAudio => {
    if (!otherAudio.paused) {
      otherAudio.pause();
      otherAudio.currentTime = 0;
      const otherBtn = document.getElementById(`btn-${otherAudio.id}`);
      if (otherBtn) {
        otherBtn.textContent = "Play";
        otherBtn.classList.remove("active");
      }
    }
  });

  audio.currentTime = 0;
  audio.play();
  btn.textContent = "Stop";
  btn.classList.add("active");

  audio.onended = () => {
    btn.textContent = "Play";
    btn.classList.remove("active");
  };
};

function loadPresets() {
  const tbody = document.querySelector("#schedulePresets tbody");
  if (!tbody) return;
  tbody.innerHTML = "";

  presets.forEach(preset => {
    const headerRow = document.createElement("tr");
    const headerCell = document.createElement("td");
    headerCell.textContent = preset.name;
    headerCell.style.fontWeight = "bold";

    headerRow.appendChild(headerCell);
    tbody.appendChild(headerRow);

    const lines = preset.data.trim().split("\n");
    lines.forEach(line => {
      const row = document.createElement("tr");
      const cell = document.createElement("td");
      cell.textContent = line.trim();
      row.appendChild(cell);
      tbody.appendChild(row);
    });
  });
}