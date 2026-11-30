/**
 * Cliente HTTP oficial do Vendinha Fácil
 * - Utiliza exclusivamente POST com application/x-www-form-urlencoded
 * - Não utiliza no-cors
 * - Nunca aceita "Accepted" como confirmação de sucesso
 * - Não realiza retentativas automáticas
 */
window.Api = {
  async request(acao, payload = {}, customWebhookUrl = null) {
    const operacoes = window.VENDINHA_CONFIG.OPERACOES_PERMITIDAS;
    if (!operacoes.includes(acao)) {
      throw new Error(`Operação não permitida: ${acao}`);
    }

    const url = (customWebhookUrl && customWebhookUrl.trim())
      ? customWebhookUrl.trim()
      : window.getWebhookUrl();

    if (!url) {
      throw new Error("URL do Webhook não configurada.");
    }

    const params = new URLSearchParams();
    params.set("acao", acao);

    Object.entries(payload).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        params.set(key, String(value));
      }
    });

    const sentBody = params.toString();
    let response;

    try {
      response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8"
        },
        body: sentBody
      });
    } catch (networkErr) {
      throw new Error(
        "Falha de conexão com o Make (verifique sua internet, a URL do Webhook ou o CORS do cenário)."
      );
    }

    const rawText = await response.text();
    const trimmed = rawText.trim();

    if (trimmed.toLowerCase() === "accepted") {
      throw new Error(
        "O Make respondeu 'Accepted' sem executar o Webhook Response. Verifique se o cenário está ligado (ON) ou com 'Run once' ativo."
      );
    }

    let parsed;
    try {
      parsed = JSON.parse(trimmed);
    } catch (_) {
      throw new Error(
        `Resposta inválida do servidor (HTTP ${response.status}): ${trimmed.slice(0, 180) || "corpo vazio"}`
      );
    }

    if (!response.ok || parsed.sucesso !== true) {
      throw new Error(
        parsed.mensagem || `Erro HTTP ${response.status} ao executar ${acao}.`
      );
    }

    return {
      status: response.status,
      sentBody,
      rawText: trimmed,
      data: parsed
    };
  },

  // CLIENTES
  clientesRead() {
    return this.request("clientes_read");
  },
  clientesCreate({ nome, telefone, companhia, pelotao }) {
    return this.request("clientes_create", { nome, telefone, companhia, pelotao });
  },
  clientesUpdate({ telefone, nome, companhia, pelotao }) {
    return this.request("clientes_update", { telefone, nome, companhia, pelotao });
  },
  clientesDelete({ telefone }) {
    return this.request("clientes_delete", { telefone });
  },

  // PRODUTOS
  produtosRead() {
    return this.request("produtos_read");
  },
  produtosCreate({ nome_produto, preco_custo, preco_venda, estoque_atual, imagem }) {
    return this.request("produtos_create", {
      nome_produto,
      preco_custo,
      preco_venda,
      estoque_atual,
      imagem
    });
  },
  produtosUpdate({ nome_produto_original, nome_produto, preco_custo, preco_venda, estoque_atual, imagem }) {
    return this.request("produtos_update", {
      nome_produto_original,
      nome_produto,
      preco_custo,
      preco_venda,
      estoque_atual,
      imagem
    });
  },
  produtosDelete({ nome_produto }) {
    return this.request("produtos_delete", { nome_produto });
  },

  // VENDAS
  vendasRead() {
    return this.request("vendas_read");
  },
  vendasRegistrar({ cliente, data_venda, valor_total, pagar_dia_primeiro, valor_dia_primeiro }) {
    return this.request("vendas_registrar", {
      cliente,
      data_venda,
      valor_total,
      pagar_dia_primeiro,
      valor_dia_primeiro
    });
  }
};
