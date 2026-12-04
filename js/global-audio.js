// /js/global-audio.js
import { bugleCalls, music } from "/assets/audio/audio.js";

const allAudio = [...bugleCalls, ...music];

// Restore persisted state across page loads
let callQueue = JSON.parse(localStorage.getItem("callQueue") || "[]");
let callPlaying = false;

let musicQueue = [];
let musicPlaying = localStorage.getItem("musicPlaying") === "true";
let currentMusicIndex = parseInt(localStorage.getItem("currentMusicIndex") || "0", 10);
let currentMusicAudio = null;
let fadeInterval = null;

let musicVolume = parseFloat(localStorage.getItem("musicVolume") || "1");
let bugleVolume = parseFloat(localStorage.getItem("bugleVolume") || "1");

function savePlaybackState() {
  localStorage.setItem("musicPlaying", String(musicPlaying));
  localStorage.setItem("currentMusicIndex", String(currentMusicIndex));
  localStorage.setItem("currentMusicTime", currentMusicAudio ? String(currentMusicAudio.currentTime) : "0");
}

function updateNowPlayingUI(text) {
  const pageBanner = document.getElementById("nowPlaying");
  if (pageBanner) pageBanner.textContent = text;

  const headerPill = document.getElementById("global-now-playing");
  if (headerPill) {
    if (text === "Playing: None") {
      headerPill.hidden = true;
      headerPill.style.display = "none";
    } else {
      headerPill.hidden = false;
      headerPill.style.display = "inline-flex";
      headerPill.querySelector("span").textContent = text;
    }
  }
}

// Save exact timestamp right before navigating to another page
window.addEventListener("beforeunload", savePlaybackState);

// Resume background music automatically if it was playing on the previous page
export function initGlobalAudio() {
  if (musicPlaying) {
    musicQueue = music.filter((track) => track.sensitive == false);
    const savedTime = parseFloat(localStorage.getItem("currentMusicTime") || "0");
    playNextMusic(savedTime);
  }

  // Run the daily bugle scheduler on every page
  const FADE_DURATION = 10000;
  const TOLERANCE = 5000;

  setInterval(() => {
    // Re-read callQueue in case it was edited in another tab
    callQueue = JSON.parse(localStorage.getItem("callQueue") || "[]");
    const playedToday = JSON.parse(localStorage.getItem("playedToday") || "{}");

    const now = new Date();
    const todayKey = now.toDateString();
    const callsToPlayNow = [];

    callQueue.forEach((item) => {
      const [hh, mm] = item.time.split(":");
      const callTime = new Date();
      callTime.setHours(parseInt(hh, 10), parseInt(mm, 10), 0, 0);

      const timeDiff = callTime - now;
      const uniqueKey = `${item.id}_${item.time}`;

      if (timeDiff <= TOLERANCE && timeDiff >= -TOLERANCE && playedToday[uniqueKey] !== todayKey) {
        playedToday[uniqueKey] = todayKey;
        callsToPlayNow.push(item);
      }
    });

    if (callsToPlayNow.length > 0 && !callPlaying) {
      localStorage.setItem("playedToday", JSON.stringify(playedToday));

      const earliestCallTime = callsToPlayNow.reduce((earliest, c) => {
        const [hh, mm] = c.time.split(":");
        const callTime = new Date();
        callTime.setHours(parseInt(hh, 10), parseInt(mm, 10), 0, 0);
        return callTime < earliest ? callTime : earliest;
      }, new Date(Date.now() + 86400000));

      const fadeTimeDiff = earliestCallTime - now;

      if (musicPlaying && currentMusicAudio && fadeTimeDiff > 0 && fadeTimeDiff <= FADE_DURATION) {
        fadeVolume(currentMusicAudio, 0, fadeTimeDiff);
        setTimeout(() => {
          if (currentMusicAudio && !currentMusicAudio.paused) currentMusicAudio.pause();
          playScheduledCallsInOrder(callsToPlayNow.slice());
        }, fadeTimeDiff);
      } else {
        playScheduledCallsInOrder(callsToPlayNow.slice());
      }
    }
  }, 1000);
}

function playScheduledCallsInOrder(calls) {
  if (calls.length === 0) {
    callPlaying = false;
    if (musicPlaying && currentMusicAudio) {
      currentMusicAudio.play().catch(() => {});
      fadeVolume(currentMusicAudio, musicVolume, 2000);
      const track = musicQueue[currentMusicIndex];
      updateNowPlayingUI(track ? `Playing: ${track.name}` : "Playing: None");
    } else {
      updateNowPlayingUI("Playing: None");
    }
    return;
  }

  callPlaying = true;
  const call = calls.shift();
  const data = allAudio.find((c) => c.id === call.id);
  if (!data || !data.file) return playScheduledCallsInOrder(calls);

  const audio = new Audio(data.file);
  audio.volume = bugleVolume;
  audio.play().catch(() => {});
  updateNowPlayingUI(`Playing: ${data.name}`);

  audio.onended = () => {
    playScheduledCallsInOrder(calls);
  };
}

function playNextMusic(startTime = 0) {
  if (currentMusicAudio) {
    currentMusicAudio.pause();
    currentMusicAudio = null;
  }

  if (!musicPlaying || currentMusicIndex >= musicQueue.length) {
    musicPlaying = false;
    currentMusicIndex = 0;
    savePlaybackState();
    updateNowPlayingUI("Playing: None");
    const btn = document.getElementById("musicToggleBtn");
    if (btn) {
      btn.textContent = "Start Music";
      btn.classList.remove("active");
    }
    return;
  }

  const track = musicQueue[currentMusicIndex];
  currentMusicAudio = new Audio(track.file);
  currentMusicAudio.volume = musicVolume;
  currentMusicAudio.currentTime = startTime;

  // Browsers require user interaction once per session before autoplay works
  currentMusicAudio.play().catch(() => {
    updateNowPlayingUI(`Paused (Click anywhere to resume): ${track.name}`);
    const resumeOnce = () => {
      if (musicPlaying && currentMusicAudio) {
        currentMusicAudio.play().catch(() => {});
        updateNowPlayingUI(`Playing: ${track.name}`);
      }
      document.removeEventListener("click", resumeOnce);
    };
    document.addEventListener("click", resumeOnce);
  });

  updateNowPlayingUI(`Playing: ${track.name}`);
  savePlaybackState();

  currentMusicAudio.onended = () => {
    currentMusicIndex++;
    localStorage.setItem("currentMusicTime", "0");
    playNextMusic(0);
  };
}

function fadeVolume(audioEl, targetVol, duration) {
  if (!audioEl) return;
  clearInterval(fadeInterval);
  const startVol = audioEl.volume;
  const stepTime = 100;
  const steps = duration / stepTime;
  const volStep = (targetVol - startVol) / steps;
  let currentStep = 0;

  fadeInterval = setInterval(() => {
    if (currentStep >= steps) {
      clearInterval(fadeInterval);
      audioEl.volume = targetVol;
    } else {
      audioEl.volume = Math.min(1, Math.max(0, audioEl.volume + volStep));
      currentStep++;
    }
  }, stepTime);
}

// Global controls exposed to both header and scheduler page
window.toggleMusic = function () {
  const musicBtn = document.getElementById("musicToggleBtn");

  if (musicPlaying) {
    if (currentMusicAudio) {
      currentMusicAudio.pause();
      currentMusicAudio = null;
    }
    musicPlaying = false;
    currentMusicIndex = 0;
    musicQueue = [];
    localStorage.setItem("currentMusicTime", "0");
    savePlaybackState();
    updateNowPlayingUI("Playing: None");
    if (musicBtn) {
      musicBtn.textContent = "Start Music";
      musicBtn.classList.remove("active");
    }
    return;
  }

  musicQueue = music.filter((track) => track.sensitive == false);
  if (musicQueue.length === 0) return;

  currentMusicIndex = 0;
  musicPlaying = true;
  if (musicBtn) {
    musicBtn.textContent = "Stop Music";
    musicBtn.classList.add("active");
  }
  playNextMusic(0);
};

window.setMusicVolume = function (val) {
  musicVolume = parseFloat(val);
  localStorage.setItem("musicVolume", String(musicVolume));
  if (currentMusicAudio) currentMusicAudio.volume = musicVolume;
};

window.setBugleVolume = function (val) {
  bugleVolume = parseFloat(val);
  localStorage.setItem("bugleVolume", String(bugleVolume));
};

window.isMusicPlaying = () => musicPlaying;