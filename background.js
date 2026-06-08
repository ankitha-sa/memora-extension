chrome.runtime.onMessage.addListener(
    (message, sender, sendResponse) => {

        if (message.type !== "SAVE_HIGHLIGHT") {
            return;
        }

        saveHighlight(message, sendResponse);

        return true;
    }
);

async function saveHighlight(
    message,
    sendResponse
) {

    const payload = {

        type: "TEXT",

        rawContent:
            message.selectedText,

        sourceUrl:
            message.pageUrl,

        pageTitle:
            message.pageTitle,

        highlightData: {

            surroundingContext:
                `${message.beforeContext} ${message.selectedText} ${message.afterContext}`,

            startOffset:
                message.startOffset,

            highlightColor:
                "yellow"
        }
    };

    try {

        const response =
            await fetch(
                "http://localhost:8080/api/v1/content/save",
                {
                    method: "POST",

                    headers: {
                        "Content-Type":
                            "application/json",

                        Authorization:
                            "Bearer hardcoded-test-token"
                    },

                    body: JSON.stringify(payload)
                }
            );

        if (response.status === 201) {

            const data =
                await response.json();

            sendResponse({
                success: true,
                contentId:
                    data.contentId
            });

            return;
        }

        if (response.status === 409) {

            sendResponse({
                success: false,
                reason: "duplicate"
            });

            return;
        }

        if (response.status === 503) {

            sendResponse({
                success: false,
                reason:
                    "service-unavailable"
            });

            return;
        }

        sendResponse({
            success: false,
            reason: "unknown-error"
        });

    } catch (error) {

        sendResponse({
            success: false,
            reason: "network-error"
        });
    }
}
