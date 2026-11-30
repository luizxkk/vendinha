/**
 * Configuração centralizada do Vendinha Fácil (pronto para GitHub Pages)
 * ATENÇÃO: Em repositórios públicos no GitHub, evite expor webhooks reais em produção.
 * Você pode configurar a URL diretamente pela tela Testes (salva no navegador via localStorage)
 * ou criar um arquivo local não versionado `js/config.local.js`.
 */
window.VENDINHA_CONFIG = {
  WEBHOOK_URL: "",
  STORAGE_WEBHOOK_KEY: "vendinha_facil_webhook_url_v3",
  ACRESCIMO_DIA_PRIMEIRO_POR_UNIDADE: 1.00,
  OPERACOES_PERMITIDAS: [
    "clientes_create",
    "clientes_read",
    "clientes_update",
    "clientes_delete",
    "produtos_create",
    "produtos_read",
    "produtos_update",
    "produtos_delete",
    "vendas_registrar",
    "vendas_read"
  ]
};

window.getWebhookUrl = function () {
  const custom = localStorage.getItem(window.VENDINHA_CONFIG.STORAGE_WEBHOOK_KEY);
  return (custom && custom.trim()) ? custom.trim() : window.VENDINHA_CONFIG.WEBHOOK_URL;
};

window.setWebhookUrl = function (url) {
  if (!url || !url.trim()) {
    localStorage.removeItem(window.VENDINHA_CONFIG.STORAGE_WEBHOOK_KEY);
    return;
  }
  localStorage.setItem(window.VENDINHA_CONFIG.STORAGE_WEBHOOK_KEY, url.trim());
};

window.isValidWebhookUrl = function (url) {
  if (!url || typeof url !== "string") return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === "https:" && parsed.hostname.includes("make.com");
  } catch (_) {
    return false;
  }
};
