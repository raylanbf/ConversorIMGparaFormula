document.addEventListener("DOMContentLoaded", async () => {
  const input       = document.getElementById("apiKey");
  const salvarBtn   = document.getElementById("salvar");
  const trocarBtn   = document.getElementById("trocar");
  const semChave    = document.getElementById("estado-sem-chave");
  const comChave    = document.getElementById("estado-com-chave");
  const status      = document.getElementById("status");

  const { apiKey } = await chrome.storage.local.get("apiKey");
  mostrarEstado(!!apiKey);

  salvarBtn.addEventListener("click", async () => {
    const key = input.value.trim();

    if (!key) {
      showStatus("Insira uma chave válida.", "erro");
      return;
    }

    if (!key.startsWith("sk-or-")) {
      showStatus("A chave deve começar com sk-or-", "erro");
      return;
    }

    await chrome.storage.local.set({ apiKey: key });
    input.value = "";
    mostrarEstado(true);
    showStatus("Chave salva com sucesso!", "ok");
  });

  trocarBtn.addEventListener("click", async () => {
    await chrome.storage.local.remove("apiKey");
    mostrarEstado(false);
    input.focus();
  });

  function mostrarEstado(temChave) {
    semChave.classList.toggle("hidden", temChave);
    comChave.classList.toggle("hidden", !temChave);
  }

  function showStatus(msg, tipo) {
    status.textContent = msg;
    status.className = `status ${tipo}`;
    setTimeout(() => {
      status.textContent = "";
      status.className = "status";
    }, 3000);
  }
});
