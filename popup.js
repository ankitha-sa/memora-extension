document.addEventListener(
    "DOMContentLoaded",
    async () => {

        const tabs =
            await chrome.tabs.query({
                active: true,
                currentWindow: true
            });

        const activeTab = tabs[0];

        document.getElementById(
            "active-page"
        ).textContent =
            activeTab.title;

        const mockResults = [
            {
                preview:
                    "Neural networks are inspired by the human brain and learn patterns from data.",
                topic:
                    "Machine Learning",
                source:
                    "ML Notes"
            },
            {
                preview:
                    "React components can be reused across multiple pages and applications.",
                topic:
                    "Frontend",
                source:
                    "React Handbook"
            },
            {
                preview:
                    "Normalization reduces data redundancy and improves consistency.",
                topic:
                    "Database Systems",
                source:
                    "DBMS Revision Notes"
            }
        ];

        const container =
            document.getElementById(
                "results-container"
            );

        mockResults.forEach(
            (result) => {

                const card =
                    document.createElement("div");

                card.className =
                    "result-card";

                card.innerHTML = `
                    <div class="preview">
                        ${result.preview}
                    </div>

                    <div class="badge">
                        ${result.topic}
                    </div>

                    <a href="#"
                       class="source-link">
                        ${result.source}
                    </a>
                `;

                container.appendChild(card);
            }
        );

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