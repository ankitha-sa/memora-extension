chrome.runtime.onMessage.addListener(
    (message, sender, sendResponse) => {

        if (message.type === "SAVE_HIGHLIGHT") {

            console.log("SAVE_HIGHLIGHT received");

            console.log(message);

            sendResponse({
                success: true
            });
        }

        return true;
    }
);