//popup.js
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

            const createdDate =
    new Date(result.createdAt);

const daysAgo =
    Math.floor(
        (Date.now() - createdDate.getTime())
        / (1000 * 60 * 60 * 24)
    );

card.innerHTML = `
    <div class="badge">
        ${result.primaryTopicName}
    </div>

    <div class="preview">
        ${result.preview.substring(0, 150)}
    </div>

    <a
    class="source-link"
    data-url="${result.sourceUrl}"
>
        ${result.sourceTitle}
    </a>

    <div class="timestamp">
        ${daysAgo === 0 ? "Today" : `${daysAgo} days ago`}
    </div>
`;

            container.appendChild(
                card
            );
            card.querySelector(".source-link")
    .addEventListener("click", () => {

        chrome.tabs.create({
            url: result.sourceUrl
        });

    });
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