
const tabTimers = {};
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

        const response = await fetch(
            "http://localhost:8080/api/v1/content/save",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization":
                        "Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJiYzk2NGYyNi1hZGQzLTQxNTEtYWZiNi1jNzk3MjY3M2IxZDkiLCJlbWFpbCI6ImFua2l0aGExMjNAZXhhbXBsZS5jb20iLCJpYXQiOjE3ODEzMzA1OTUsImV4cCI6MTc4MTQxNjk5NX0.UJh5WvARlmkr_l4ZKlavyUre8ymq5ozk34zgQwCesRo"
                },
                body: JSON.stringify(payload)
            }
        );

        const data = await response.json();

        console.log("Response status:", response.status);
        console.log("Response body:", data);

        if (response.status === 201) {

            sendResponse({
                success: true,
                contentId: data.id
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
                reason: "service-unavailable"
            });

            return;
        }

        sendResponse({
            success: false,
            reason: "unknown-error"
        });

    } catch (error) {

        console.error("Save failed:", error);

        sendResponse({
            success: false,
            reason: "network-error"
        });
    }
}


chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {

    if (changeInfo.status !== "complete") {
        return;
    }

    if (!tab.url) {
        return;
    }

    if (tabTimers[tabId]) {
        clearTimeout(tabTimers[tabId]);
    }

    tabTimers[tabId] = setTimeout(async () => {

        try {

            const url = new URL(tab.url);

            const context =
                `${tab.title} ${url.hostname}`;


    const token =
"eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJiYzk2NGYyNi1hZGQzLTQxNTEtYWZiNi1jNzk3MjY3M2IxZDkiLCJlbWFpbCI6ImFua2l0aGExMjNAZXhhbXBsZS5jb20iLCJpYXQiOjE3ODEzMzA1OTUsImV4cCI6MTc4MTQxNjk5NX0.UJh5WvARlmkr_l4ZKlavyUre8ymq5ozk34zgQwCesRo"; // use your actual JWT

const response = await fetch(
    `http://localhost:8080/api/v1/content/resurface?context=${encodeURIComponent(context)}`,
    {
        method: "GET",
        headers: {
            "Authorization": `Bearer ${token}`
        }
    }
);

if (response.ok) {

    const results =
        await response.json();

    await chrome.storage.session.set({
        [`resurface-results-${tabId}`]:
            results,
        [`resurface-timestamp-${tabId}`]:
            Date.now()
    });

    console.log(
        "Stored resurface results",
        results
    );

} else {

    await chrome.storage.session.set({
        [`resurface-results-${tabId}`]:
            []
    });

    console.log(
        "No resurface results"
    );
}
        } catch (error) {

            console.error(
                "Context detection failed",
                error
            );
        }

    }, 10000);

});

chrome.runtime.onInstalled.addListener(() => {

    chrome.contextMenus.create({
        id: "save-page",
        title: "Save this page to Memora",
        contexts: ["page"]
    });

    chrome.contextMenus.create({
        id: "save-image",
        title: "Save image to Memora",
        contexts: ["image"]
    });

 

});

chrome.contextMenus.onClicked.addListener(
    async (info, tab) => {

        if (info.menuItemId === "save-page") {

            await savePage(tab);

        }

        if (info.menuItemId === "save-image") {

            await saveImage(info, tab);

        }

    }
);

async function savePage(tab) {

    console.log("Save page clicked");

    const result =
        await chrome.scripting.executeScript({
            target: {
                tabId: tab.id
            },
            func: () => {
                return document.body.innerText
                    .trim()
                    .slice(0, 2000);
            }
        });

    const pageText =
        result[0].result;

    console.log(
        "Extracted text:",
        pageText
    );

    const payload = {
        type: "TEXT",
        rawContent: pageText,
        sourceUrl: tab.url,
        pageTitle: tab.title
    };

    console.log(
        "Page payload:",
        payload
    );

    const response = await fetch(
        "http://localhost:8080/api/v1/content/save",
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization":
                    "Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJiYzk2NGYyNi1hZGQzLTQxNTEtYWZiNi1jNzk3MjY3M2IxZDkiLCJlbWFpbCI6ImFua2l0aGExMjNAZXhhbXBsZS5jb20iLCJpYXQiOjE3ODEzMzA1OTUsImV4cCI6MTc4MTQxNjk5NX0.UJh5WvARlmkr_l4ZKlavyUre8ymq5ozk34zgQwCesRo"
            },
            body: JSON.stringify(payload)
        }
    );

    console.log(
        "Save page status:",
        response.status
    );
}


async function saveImage(info, tab) {

    console.log("Image save clicked");

    try {

        const imageResponse =
            await fetch(info.srcUrl);

        const imageBlob =
            await imageResponse.blob();

        const base64 =
            await blobToBase64(
                imageBlob
            );

        console.log(
            "Base64 created"
        );

        const payload = {

            type: "IMAGE",

            rawContent: null,

            minioKey: info.srcUrl,

            imageData: base64,

            sourceUrl: tab.url,

            pageTitle:
                `Image from ${tab.title}`
        };

        console.log(
            "Image payload:",
            payload
        );

        try {

    const response =
        await fetch(
            "http://localhost:8080/api/v1/content/save",
            {
                method: "POST",

                headers: {
                    "Content-Type":
                        "application/json",

                    "Authorization":
    "Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJiYzk2NGYyNi1hZGQzLTQxNTEtYWZiNi1jNzk3MjY3M2IxZDkiLCJlbWFpbCI6ImFua2l0aGExMjNAZXhhbXBsZS5jb20iLCJpYXQiOjE3ODEzMzA1OTUsImV4cCI6MTc4MTQxNjk5NX0.UJh5WvARlmkr_l4ZKlavyUre8ymq5ozk34zgQwCesRo"
                },

                body: JSON.stringify(
                    payload
                )
            }
        );

    if (response.ok) {

    chrome.notifications.create({
        type: "basic",
        iconUrl: "icons/icon128.png",
        title: "Memora",
        message:
            "Image saved to your knowledge base"
    });

    console.log(
        "Image saved successfully"
    );

} else {

    console.error(
        "Backend returned:",
        response.status
    );
}

} catch (error) {

    console.error(
        "Failed to save image:",
        error
    );
}

    } catch (error) {

        console.error(
            "Image save failed:",
            error
        );
    }
}

function blobToBase64(blob) {

    return new Promise(
        (resolve, reject) => {

            const reader =
                new FileReader();

            reader.onloadend =
                () => resolve(
                    reader.result
                );

            reader.onerror =
                reject;

            reader.readAsDataURL(
                blob
            );
        }
    );
}