const TOAST_ID = "fco-toast";
const STYLE_ID = "fco-style";

chrome.runtime.onMessage.addListener((message) => {
  if (message.type === "PROCESSING") showToast("loading", "Convertendo fórmula...");
  else if (message.type === "RESULT")  handleResult();
  else if (message.type === "ERROR")   showToast("error", message.message);
});

function handleResult() {
  showToast("success", "Fórmula LaTeX copiada!");
}

function showToast(type, text) {
  removeToast();
  injectStyles();

  const toast = document.createElement("div");
  toast.id = TOAST_ID;
  toast.className = `fco-toast fco-${type}`;
  toast.setAttribute("role", "status");
  toast.setAttribute("aria-live", "polite");

  const icons = { loading: "⏳", success: "✓", error: "✕" };
  toast.innerHTML = `<span class="fco-icon" aria-hidden="true">${icons[type]}</span><span>${escapeHtml(text)}</span>`;

  document.body.appendChild(toast);

  if (type !== "loading") {
    setTimeout(removeToast, 3000);
  }
}

function removeToast() {
  document.getElementById(TOAST_ID)?.remove();
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

function injectStyles() {
  if (document.getElementById(STYLE_ID)) return;

  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = `
    #fco-toast {
      position: fixed;
      bottom: 28px;
      right: 28px;
      z-index: 2147483647;
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 12px 18px;
      border-radius: 10px;
      font-family: system-ui, -apple-system, sans-serif;
      font-size: 14px;
      font-weight: 500;
      box-shadow: 0 6px 24px rgba(0,0,0,0.15);
      animation: fco-in 0.2s ease;
      max-width: 340px;
    }
    @keyframes fco-in {
      from { opacity: 0; transform: translateY(10px); }
      to   { opacity: 1; transform: translateY(0); }
    }
    #fco-toast.fco-loading {
      background: #1e293b;
      color: #f8fafc;
    }
    #fco-toast.fco-success {
      background: #166534;
      color: #f0fdf4;
    }
    #fco-toast.fco-error {
      background: #991b1b;
      color: #fef2f2;
    }
    #fco-toast .fco-icon {
      font-size: 16px;
      flex-shrink: 0;
    }
  `;
  document.head.appendChild(style);
}
