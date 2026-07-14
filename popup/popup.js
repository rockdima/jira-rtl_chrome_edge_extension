const $ = (id) => document.getElementById(id);

const DEFAULTS = { enabled: true, auto: true, showButton: true };

const HINTS = {
  on: "each paragraph follows its own language",
  off: "jira default (left-to-right)",
};

function renderAuto(auto) {
  $("fmt-auto").classList.toggle("active", auto);
  $("fmt-off").classList.toggle("active", !auto);
  $("mode-hint").textContent = auto ? HINTS.on : HINTS.off;
}

chrome.storage.sync.get(DEFAULTS).then((s) => {
  $("auto-toggle").checked = s.auto;
  renderAuto(s.auto);
  $("show-button").checked = s.showButton;
  $("enabled").checked = s.enabled;
});

$("auto-toggle").addEventListener("change", (e) => {
  chrome.storage.sync.set({ auto: e.target.checked });
  renderAuto(e.target.checked);
});

$("show-button").addEventListener("change", (e) => {
  chrome.storage.sync.set({ showButton: e.target.checked });
});

$("enabled").addEventListener("change", (e) => {
  chrome.storage.sync.set({ enabled: e.target.checked });
});
