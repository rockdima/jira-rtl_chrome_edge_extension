var elementsToChange = [
	'textarea',
	'.user-content-block',
	'.ak-editor-content-area',
	'.ak-renderer-document'
]
// Direction is resolved per top-level unit. Lists and tables resolve as a
// WHOLE (majority over all their text) so every bullet/cell sits on the same
// side — anything inside them is excluded from individual resolution.
var blockSelector = ':is(p, h1, h2, h3, h4, h5, h6, blockquote, pre, ul, ol, table)' +
	':not(:is(li, td, th, table) *)';
var parentClass = 'JiraRTLClass';
var buttonClass = 'rtlBtn';

var segments = [
	{ mode: 'auto', glyph: '⇄', label: 'Auto — direction follows the text' },
	{ mode: 'rtl', glyph: '→', label: 'Force right-to-left' },
	{ mode: 'ltr', glyph: '←', label: 'Force left-to-right' }
];

var settings = { enabled: true, auto: true, showButton: true };

// Global default applied when a field has no manual override.
function baseMode() {
	return settings.auto ? 'auto' : 'ltr';
}

// Strong-directionality classes: Hebrew, Arabic, Syriac, Thaana, NKo,
// Samaritan, Mandaic + presentation forms vs Latin (incl. accented).
var RTL_CHARS = new RegExp('[\\u0590-\\u08FF\\uFB1D-\\uFDFF\\uFE70-\\uFEFF]', 'g');
var LTR_CHARS = new RegExp('[A-Za-z\\u00C0-\\u024F]', 'g');
var FIRST_STRONG = new RegExp(
	'[A-Za-z\\u00C0-\\u024F\\u0590-\\u08FF\\uFB1D-\\uFDFF\\uFE70-\\uFEFF]');

// The first strong character decides the direction, unless the opposite
// script clearly dominates the text (more than 2x the characters).
function detectDirection(text) {
	var rtl = (text.match(RTL_CHARS) || []).length;
	var ltr = (text.match(LTR_CHARS) || []).length;
	if (rtl === 0 && ltr === 0) return 'ltr';

	var startsRtl = new RegExp(RTL_CHARS.source).test(text.match(FIRST_STRONG)[0]);
	if (startsRtl) return ltr > rtl * 2 ? 'ltr' : 'rtl';
	return rtl > ltr * 2 ? 'rtl' : 'ltr';
}

function clearBlocks(el) {
	var blocks = el.querySelectorAll('[data-jrtl-block]');
	for (var i = 0; i < blocks.length; i++) {
		blocks[i].removeAttribute('dir');
		delete blocks[i].dataset.jrtlBlock;
	}
}

function applyContainer(el) {
	var mode = settings.enabled ? (el.dataset.jrtlOverride || baseMode()) : null;

	if (mode === 'rtl' || mode === 'ltr') {
		clearBlocks(el);
		el.setAttribute('dir', mode);
	} else if (mode === 'auto') {
		if (el.tagName === 'TEXTAREA') {
			el.setAttribute('dir', detectDirection(el.value));
		} else if (el.classList.contains('ak-editor-content-area')) {
			// Live editor: ProseMirror recreates nodes on every keystroke,
			// which wipes per-block dir attributes and makes the text flicker.
			// Direction is handled by CSS instead (unicode-bidi: plaintext in
			// style.css, active while the container has no dir attribute).
			clearBlocks(el);
			el.removeAttribute('dir');
		} else {
			var blocks = el.querySelectorAll(blockSelector);
			if (blocks.length === 0) {
				// Nothing block-level to tag — detect from the container's own
				// text (minus our button label, which is always Latin).
				var text = el.textContent;
				var ownBtn = el.querySelector(':scope > .' + buttonClass);
				if (ownBtn) text = text.replace(ownBtn.textContent, '');
				el.setAttribute('dir', detectDirection(text));
			} else {
				el.removeAttribute('dir');
				for (var i = 0; i < blocks.length; i++) {
					blocks[i].setAttribute('dir', detectDirection(blocks[i].textContent));
					blocks[i].dataset.jrtlBlock = '1';
				}
			}
		}
	} else {
		// Extension disabled: undo everything we set.
		clearBlocks(el);
		el.removeAttribute('dir');
	}

	var btn = el.querySelector(':scope > .' + buttonClass);
	if (btn) {
		var effective = el.dataset.jrtlOverride || baseMode();
		btn.classList.toggle('pinned', 'jrtlOverride' in el.dataset);
		var segBtns = btn.querySelectorAll('button');
		for (var j = 0; j < segBtns.length; j++) {
			segBtns[j].setAttribute('aria-pressed',
				String(segBtns[j].dataset.mode === effective));
		}
	}
}

function setupContainer(el) {
	el.classList.add(parentClass);

	if (el.tagName === 'TEXTAREA') {
		el.addEventListener('input', function () {
			applyContainer(el);
		});
		return;
	}

	if (el.querySelectorAll(':scope > .' + buttonClass).length === 0) {
		var button = document.createElement("div");

		button.className = buttonClass;
		button.setAttribute("role", "radiogroup");
		button.setAttribute("aria-label", "Text direction");
		// A dir attribute on the control excludes its content from the
		// parent's dir="auto" first-strong-character detection.
		button.setAttribute("dir", "ltr");

		segments.forEach(function (seg) {
			var b = document.createElement("button");
			b.type = "button";
			b.textContent = seg.glyph;
			b.title = seg.label;
			b.dataset.mode = seg.mode;
			b.setAttribute("aria-pressed", "false");

			b.addEventListener("click", function (event) {
				event.preventDefault();
				event.stopPropagation();
				event.stopImmediatePropagation();

				var parent = this.closest('.' + parentClass);
				if (parent.dataset.jrtlOverride === seg.mode) {
					// Unpin: back to following the popup setting.
					delete parent.dataset.jrtlOverride;
				} else {
					parent.dataset.jrtlOverride = seg.mode;
				}
				applyContainer(parent);
			});

			button.appendChild(b);
		});

		el.prepend(button);
	}
}

function processElements() {
	var els = document.querySelectorAll(elementsToChange.join(','));
	for (var i = 0; i < els.length; i++) {
		if (!els[i].classList.contains(parentClass)) {
			setupContainer(els[i]);
		}
		applyContainer(els[i]);
	}
}

function updateRootClass() {
	document.documentElement.classList.toggle(
		'jrtl-hide-btn',
		!settings.enabled || !settings.showButton
	);
	document.documentElement.classList.toggle(
		'jrtl-auto',
		settings.enabled && settings.auto
	);
}

// Debounce: Jira mutates the DOM in bursts (page load, editor keystrokes).
var applyScheduled = false;
function scheduleApply() {
	if (applyScheduled) return;
	applyScheduled = true;
	setTimeout(function () {
		applyScheduled = false;
		processElements();
	}, 150);
}

const observer = new MutationObserver((mutationsList) => {
	for (const mutation of mutationsList) {
		if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
			scheduleApply();
			break;
		}
	}
});

chrome.storage.sync.get(settings).then((stored) => {
	settings = stored;
	updateRootClass();
	processElements();

	observer.observe(document.body, {
		childList: true,  // added/removed nodes (new fields, rendered content)
		subtree: true
	});
});

// React live when settings change from the popup.
chrome.storage.onChanged.addListener((changes, area) => {
	if (area !== 'sync') return;
	for (var key in changes) {
		if (key in settings) settings[key] = changes[key].newValue;
	}
	updateRootClass();
	processElements();
});
