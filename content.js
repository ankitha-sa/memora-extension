// content.js 

function showToast(message, backgroundColor) {

    const toast = document.createElement("div");

    toast.textContent = message;

    Object.assign(toast.style, {
        position: "fixed",
        bottom: "20px",
        right: "20px",
        background: backgroundColor,
        color: "#ffffff",
        padding: "12px 16px",
        borderRadius: "8px",
        fontFamily: "Arial, sans-serif",
        fontSize: "14px",
        zIndex: "999999",
        boxShadow: "0 4px 12px rgba(0,0,0,0.2)"
    });

    document.body.appendChild(toast);

    setTimeout(() => {
        toast.remove();
    }, 3000);
}

function removeHighlight(uuid) {

    const highlight = document.querySelector(
        `[data-memora-highlight="${uuid}"]`
    );

    if (!highlight) return;

    const parent = highlight.parentNode;

    while (highlight.firstChild) {
        parent.insertBefore(
            highlight.firstChild,
            highlight
        );
    }

    parent.removeChild(highlight);
}

function generateUUID() {
    return crypto.randomUUID();
}

console.log("UUID Test:", generateUUID());

function getHighlightMetadata(uuid) {
    const selection = window.getSelection();

    if (!selection || selection.rangeCount === 0) {
        return null;
    }

    const range = selection.getRangeAt(0);

    const selectedText = selection.toString().trim();

    const bodyText = document.body.innerText;

    const selectionIndex = bodyText.indexOf(selectedText);

    const beforeContext = bodyText.slice(
        Math.max(0, selectionIndex - 200),
        selectionIndex
    );

    const afterContext = bodyText.slice(
        selectionIndex + selectedText.length,
        selectionIndex + selectedText.length + 200
    );

    return {
        id: uuid,
        selectedText,
        beforeContext,
        afterContext,
        pageUrl: window.location.href,
        pageTitle: document.title,
        startOffset: range.startOffset
    };
}

function sendHighlightToBackground(data, uuid) {
    // Guard: check if extension context is still valid
    if (!chrome?.runtime?.id) {
        showToast("Please refresh the page");
        return;
    }

    try {
    chrome.runtime.sendMessage(
        {
            type: "SAVE_HIGHLIGHT",
            ...data
        },
        (response) => {

            if (chrome.runtime.lastError) {

                console.warn(
                    "Runtime error:",
                    chrome.runtime.lastError.message
                );

                removeHighlight(uuid);

                showToast(
                    "Could not save — check your connection",
                    "#EF4444"
                );

                return;
            }

            if (response?.success) {

                showToast(
                    "Saved to Memora",
                    "#22C55E"
                );

                return;
            }

            switch (response?.reason) {

                case "duplicate":

                    removeHighlight(uuid);

                    showToast(
                        "Already in your knowledge base",
                        "#EAB308"
                    );

                    break;

                case "service-unavailable":

                    removeHighlight(uuid);

                    showToast(
                        "Could not save — server is busy. Try again in a moment.",
                        "#EF4444"
                    );

                    break;

                case "network-error":

                    removeHighlight(uuid);

                    showToast(
                        "Could not save — check your connection",
                        "#EF4444"
                    );

                    break;

                default:

                    removeHighlight(uuid);

                    showToast(
                        "Save failed",
                        "#EF4444"
                    );
            }
        }
    );

} catch (err) {

    console.warn(
        "Extension context invalidated:",
        err
    );

    removeHighlight(uuid);

    showToast(
        "Could not save — check your connection",
        "#EF4444"
    );
}
}
function highlightSelectedText(uuid) {

    const selection = window.getSelection();

    if (!selection || selection.rangeCount === 0) {
        return false;
    }

    const range = selection.getRangeAt(0);

    const span = document.createElement("span");

    span.style.backgroundColor = "#FFD700";
    span.setAttribute("data-memora-highlight", uuid);

    try {

        const fragment = range.extractContents();

        span.appendChild(fragment);

        range.insertNode(span);

        selection.removeAllRanges();

        return true;

    } catch (error) {

        console.error("Highlight failed:", error);

        return false;
    }
}

console.log("Memora content script loaded on:", window.location.href);

let memoraToolbarEl = null;
let ignoreNextDocumentClick = false; // prevents immediate removal right after mouseup

function getSelectedTextTrimmed() {
	return window.getSelection().toString().trim();
}

function getSelectionRect() {
	// Task 2.3 requires this exact API chain
	const selection = window.getSelection();
	if (!selection || selection.rangeCount === 0) return null;

	return selection.getRangeAt(0).getBoundingClientRect();
}

function removeToolbarFromDom() {
	if (!memoraToolbarEl) return;
	memoraToolbarEl.remove();
	memoraToolbarEl = null;
}

function createToolbar() {
	if (memoraToolbarEl) return memoraToolbarEl;

	const toolbar = document.createElement("div");
	toolbar.id = "memora-toolbar";

	// Task 2.2 styles
	Object.assign(toolbar.style, {
		position: "absolute",
		background: "#ffffff",
		boxShadow: "0 6px 18px rgba(0,0,0,0.12)", // subtle shadow
		borderRadius: "8px",
		padding: "8px",
		display: "none",
		zIndex: "2147483647",
		alignItems: "center",
		gap: "8px",
		userSelect: "none",
		fontFamily: "Arial, sans-serif",
		flexDirection: "row",
	});

	toolbar.addEventListener("click", (e) => e.stopPropagation());

	function makeButton({ id, label, svg }) {
		const btn = document.createElement("button");
		btn.id = id;
		btn.type = "button";

		Object.assign(btn.style, {
			display: "inline-flex",
			alignItems: "center",
			gap: "6px",
			border: "1px solid rgba(0,0,0,0.10)",
			background: "#ffffff",
			borderRadius: "8px",
			padding: "6px 10px",
			cursor: "pointer",
			fontSize: "13px",
			color: "#111827",
			lineHeight: "1",
			whiteSpace: "nowrap",
		});

		btn.addEventListener("mouseenter", () => {
			btn.style.background = "rgba(0,0,0,0.03)";
		});
		btn.addEventListener("mouseleave", () => {
			btn.style.background = "#ffffff";
		});

		const icon = document.createElement("span");
		icon.innerHTML = svg;

		const text = document.createElement("span");
		text.textContent = label;

		btn.appendChild(icon);
		btn.appendChild(text);
		return btn;
	}

	// Inline SVG icons (no dependencies)
	const highlightSvg = `
<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
  <path fill="#FACC15" d="M4 20h16v2H4z"/>
  <path fill="#111827" d="M7 14.5l7.6-7.6c.8-.8 2-.8 2.8 0l.2.2c.8.8.8 2 0 2.8L10 17.5 7 18l.5-3.5z"/>
</svg>`;

	const bookmarkSvg = `
<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
  <path fill="#111827" d="M6 2h12a2 2 0 0 1 2 2v18l-8-4-8 4V4a2 2 0 0 1 2-2z"/>
</svg>`;

	const highlightBtn = makeButton({
		id: "memora-highlight-btn",
		label: "Highlight",
		svg: highlightSvg,
	});

	const saveBtn = makeButton({
		id: "memora-save-btn",
		label: "Save",
		svg: bookmarkSvg,
	});

	// Minimal button handlers (you can extend later)
	highlightBtn.addEventListener("click", (e) => {

    console.log("STEP 1: Button clicked");

    e.preventDefault();
    e.stopPropagation();

    const uuid = generateUUID();

    console.log("STEP 2: UUID", uuid);

    const metadata = getHighlightMetadata(uuid);

    console.log("STEP 3: Metadata", metadata);

    if (!metadata) {
        console.log("FAILED: metadata is null");
        return;
    }

    const success = highlightSelectedText(uuid);

    console.log("STEP 4: Highlight success", success);

    if (!success) {
        console.log("FAILED: highlight failed");
        return;
    }

    console.log("STEP 5: Sending message");

    sendHighlightToBackground(metadata , uuid);

    console.log("STEP 6: Message sent");

    removeToolbarFromDom();

    console.log("STEP 7: Toolbar removed");
});

	saveBtn.addEventListener("click", (e) => {
		e.preventDefault();
		e.stopPropagation();
		console.log("Save:", getSelectedTextTrimmed());
	});

	toolbar.appendChild(highlightBtn);
	toolbar.appendChild(saveBtn);

	// Inject into page body (Task 2.2)
	document.body.appendChild(toolbar);

	memoraToolbarEl = toolbar;
	return toolbar;
}

function showToolbarAboveSelection(rect) {
	const toolbar = createToolbar();

	// Show invisibly first to measure height (needed for Task 2.3 formula)
	toolbar.style.display = "flex";
	toolbar.style.visibility = "hidden";

	const toolbarHeight = toolbar.offsetHeight || 0;

	const scrollX = window.scrollX || document.documentElement.scrollLeft || 0;
	const scrollY = window.scrollY || document.documentElement.scrollTop || 0;

	// Task 2.3 exact positioning rule:
	// top = selection top - toolbar height - 8px
	// left = selection left
	const top = rect.top + scrollY - toolbarHeight - 8;
	const left = rect.left + scrollX;

	toolbar.style.top = `${Math.max(0, top)}px`;
	toolbar.style.left = `${Math.max(0, left)}px`;

	toolbar.style.visibility = "visible";

	// Prevent Task 2.4 click handler from removing it immediately
	ignoreNextDocumentClick = true;
	setTimeout(() => {
		ignoreNextDocumentClick = false;
	}, 0);
}

/* =========================
   Task 2.1: mouseup handler
========================= */
document.addEventListener(
  "mouseup",
  () => {
    // Delay makes Britannica (and some others) work reliably
    setTimeout(() => {
      const selected = getSelectedTextTrimmed();

      // Task 2.1 condition: fewer than 10 chars => do nothing
      if (selected.length < 10) return;

      const rect = getSelectionRect();
      if (!rect || (rect.width === 0 && rect.height === 0)) return;

      showToolbarAboveSelection(rect);
    }, 0);
  },
  true // capture phase (important on some sites)
);

/* =========================
   Task 2.4: click outside removes toolbar from DOM
========================= */
document.addEventListener("click", (e) => {
	if (!memoraToolbarEl) return;

	// Avoid instant removal on the same user action that created it
	if (ignoreNextDocumentClick) return;

	// If click is on/inside toolbar, keep it
	if (memoraToolbarEl === e.target || memoraToolbarEl.contains(e.target)) return;

	// Otherwise remove from DOM (Task 2.4)
	removeToolbarFromDom();
});