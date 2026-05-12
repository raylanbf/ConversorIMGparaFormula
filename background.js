chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "converter-formula",
    title: "Converter fórmula",
    contexts: ["image"]
  });
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId !== "converter-formula") return;

  const { apiKey } = await chrome.storage.local.get("apiKey");

  if (!apiKey) {
    chrome.tabs.sendMessage(tab.id, {
      type: "ERROR",
      message: "Configure sua chave da API OpenRouter clicando no ícone da extensão."
    });
    return;
  }

  chrome.tabs.sendMessage(tab.id, { type: "PROCESSING" });

  try {
    const { base64, mimeType } = await fetchImageAsBase64(info.srcUrl);
    const result = await callOpenRouter(apiKey, base64, mimeType);

    await copyToClipboard(result.latex, tab.id);

    chrome.tabs.sendMessage(tab.id, { type: "RESULT" });
  } catch (error) {
    chrome.tabs.sendMessage(tab.id, {
      type: "ERROR",
      message: error.message
    });
  }
});

async function copyToClipboard(text, tabId) {
  await chrome.scripting.executeScript({
    target: { tabId },
    func: (latex) => {
      const ta = document.createElement("textarea");
      ta.value = latex;
      ta.style.cssText = "position:fixed;top:0;left:0;opacity:0;pointer-events:none";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      document.execCommand("copy");
      ta.remove();
    },
    args: [text]
  });
}

async function fetchImageAsBase64(url) {
  const response = await fetch(url, { credentials: "include" });

  if (!response.ok) {
    throw new Error(`Não foi possível carregar a imagem (erro ${response.status})`);
  }

  const buffer = await response.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const mimeType = (response.headers.get("content-type") || "image/png").split(";")[0];

  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }

  return { base64: btoa(binary), mimeType };
}

async function callOpenRouter(apiKey, base64Image, mimeType) {
  const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${apiKey}`,
      "X-Title": "Conversor de Fórmula"
    },
    body: JSON.stringify({
      model: "openai/gpt-4o",
      messages: [
        {
          role: "user",
          content: [
            {
              type: "text",
              text: `Analise a fórmula matemática nesta imagem e retorne APENAS um JSON válido com dois campos:
- "latex": a fórmula em LaTeX puro, SEMPRE começando com \\large (sem delimitadores $ ou $$)
- "descricao": descrição em português claro de como a fórmula é lida em voz alta, pensada para estudantes com deficiência visual

Exemplo de resposta:
{"latex": "\\\\large x = \\\\frac{-b \\\\pm \\\\sqrt{b^2 - 4ac}}{2a}", "descricao": "x é igual a menos b, mais ou menos a raiz quadrada de b ao quadrado menos quatro vezes a vezes c, tudo isso dividido por dois vezes a"}`
            },
            {
              type: "image_url",
              image_url: {
                url: `data:${mimeType};base64,${base64Image}`,
                detail: "high"
              }
            }
          ]
        }
      ],
      max_tokens: 1000,
      response_format: { type: "json_object" }
    })
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error?.message || `Erro na API (${response.status})`);
  }

  const data = await response.json();

  try {
    return JSON.parse(data.choices[0].message.content);
  } catch {
    throw new Error("Resposta inválida da API. Tente novamente.");
  }
}
