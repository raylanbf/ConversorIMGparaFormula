chrome.runtime.onMessage.addListener((message) => {
  if (message.type === "COPY") {
    navigator.clipboard.writeText(message.text);
  }
});
