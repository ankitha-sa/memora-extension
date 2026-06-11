document.addEventListener(
    "DOMContentLoaded",
    async () => {

        const tabs = await chrome.tabs.query({
            active: true,
            currentWindow: true
        });

        const activeTab = tabs[0];

        document.getElementById(
            "active-page"
        ).textContent = activeTab.title;

        const container =
            document.getElementById(
                "results-container"
            );

        const storageKey =
            `resurface-results-${activeTab.id}`;

        const stored =
            await chrome.storage.session.get(
                storageKey
            );

        const results =
            stored[storageKey];

        if (!results) {

            container.innerHTML = `
                <div class="empty-state">
                    Checking your knowledge base...
                </div>
            `;

            setTimeout(() => {

                if (
                    container.innerHTML.includes(
                        "Checking"
                    )
                ) {

                    container.innerHTML = `
                        <div class="empty-state">
                            Nothing saved related to this page yet.
                        </div>
                    `;
                }

            }, 2000);

        }

        else if (
            results.length === 0
        ) {

            container.innerHTML = `
                <div class="empty-state">
                    Nothing saved related to this page yet.
                </div>
            `;
        }

        else {

    results.forEach(
        (result) => {

            const card =
                document.createElement(
                    "div"
                );

            card.className =
                "result-card";

            card.innerHTML = `
                <div class="badge">
                    ${result.topic}
                </div>

                <div class="preview">
                    ${result.preview}
                </div>

                <a
                    href="${result.sourceUrl}"
                    target="_blank"
                    class="source-link"
                >
                    ${result.sourceTitle}
                </a>

                <div class="timestamp">
                    Just now
                </div>
            `;

            container.appendChild(
                card
            );
        }
    );
}

        document
            .getElementById(
                "open-memora-btn"
            )
            .addEventListener(
                "click",
                () => {

                    chrome.tabs.create({
                        url:
                            "http://localhost:5173"
                    });

                }
            );
    }
);