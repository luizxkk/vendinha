/**
 * Central de Testes Integrada — Vendinha Fácil
 */
(function () {
  const CHECKLIST_STORAGE_KEY = "vendinha_facil_checklist_v3";
  const ops = window.VENDINHA_CONFIG.OPERACOES_PERMITIDAS;

  const els = {
    testWebhookUrl: document.getElementById("testWebhookUrl"),
    webhookFormatStatus: document.getElementById("webhookFormatStatus"),
    btnSalvarWebhook: document.getElementById("btnSalvarWebhook"),
    progressLabel: document.getElementById("progressLabel"),
    progressBarFill: document.getElementById("progressBarFill"),
    checklistContainer: document.getElementById("checklistContainer"),
    diagStatusBadge: document.getElementById("diagStatusBadge"),
    diagHttpCode: document.getElementById("diagHttpCode"),
    diagRequestBox: document.getElementById("diagRequestBox"),
    diagResponseBox: document.getElementById("diagResponseBox"),
    tVendaData: document.getElementById("tVendaData")
  };

  els.tVendaData.value = Utils.todayISO();
  els.testWebhookUrl.value = window.getWebhookUrl();

  function updateUrlIndicator() {
    const val = els.testWebhookUrl.value.trim();
    const valid = window.isValidWebhookUrl(val);
    if (valid) {
      els.webhookFormatStatus.textContent = "Formato válido de Webhook do Make (https://...make.com/...).";
      els.webhookFormatStatus.style.color = "#166534";
    } else {
      els.webhookFormatStatus.textContent = "Formato inválido: informe uma URL HTTPS válida do Make.";
      els.webhookFormatStatus.style.color = "#DC2626";
    }
  }

  els.testWebhookUrl.addEventListener("input", updateUrlIndicator);
  els.btnSalvarWebhook.addEventListener("click", () => {
    window.setWebhookUrl(els.testWebhookUrl.value);
    updateUrlIndicator();
    alert("URL do Webhook salva no navegador.");
  });
  updateUrlIndicator();

  // Checklist manual das 10 operações
  function loadChecklist() {
    try {
      const raw = localStorage.getItem(CHECKLIST_STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (_) {
      return {};
    }
  }

  function saveChecklist(state) {
    localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(state));
  }

  function renderChecklist() {
    const state = loadChecklist();
    const checkedCount = ops.filter((op) => Boolean(state[op])).length;
    const pct = Math.round((checkedCount / ops.length) * 100);

    els.progressLabel.textContent = `${checkedCount} / ${ops.length} (${pct}%)`;
    els.progressBarFill.style.width = `${pct}%`;

    els.checklistContainer.innerHTML = ops.map((op) => `
      <label class="check-item">
        <input type="checkbox" data-check-op="${op}" ${state[op] ? "checked" : ""} />
        <span>${op}</span>
      </label>
    `).join("");

    els.checklistContainer.querySelectorAll("[data-check-op]").forEach((cb) => {
      cb.addEventListener("change", () => {
        const next = loadChecklist();
        next[cb.dataset.checkOp] = cb.checked;
        saveChecklist(next);
        renderChecklist();
      });
    });
  }
  renderChecklist();

  // Abas
  document.querySelectorAll("[data-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.tab;
      document.querySelectorAll("[data-tab]").forEach((b) => b.classList.toggle("active", b === btn));
      document.querySelectorAll(".view-section").forEach((s) => s.classList.toggle("active", s.id === `tab-${target}`));
    });
  });

  // Limpar formulários
  document.querySelectorAll("[data-clear]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const group = btn.dataset.clear;
      if (group === "clientes") {
        ["tClienteNome", "tClienteTelefone", "tClienteCompanhia", "tClientePelotao"].forEach((id) => {
          document.getElementById(id).value = "";
        });
      } else if (group === "produtos") {
        ["tProdutoNomeOriginal", "tProdutoNome", "tProdutoCusto", "tProdutoVenda", "tProdutoEstoque", "tProdutoImagem"].forEach((id) => {
          document.getElementById(id).value = "";
        });
      } else if (group === "vendas") {
        ["tVendaCliente", "tVendaTotal", "tVendaValorDia1"].forEach((id) => {
          document.getElementById(id).value = "";
        });
        document.getElementById("tVendaData").value = Utils.todayISO();
        document.getElementById("tVendaPagarDia1").value = "nao";
      }
    });
  });

  function getPayloadForOperation(op) {
    switch (op) {
      case "clientes_create":
        return {
          nome: document.getElementById("tClienteNome").value.trim(),
          telefone: Utils.onlyDigits(document.getElementById("tClienteTelefone").value),
          companhia: document.getElementById("tClienteCompanhia").value.trim(),
          pelotao: document.getElementById("tClientePelotao").value.trim()
        };
      case "clientes_read":
        return {};
      case "clientes_update":
        return {
          telefone: Utils.onlyDigits(document.getElementById("tClienteTelefone").value),
          nome: document.getElementById("tClienteNome").value.trim(),
          companhia: document.getElementById("tClienteCompanhia").value.trim(),
          pelotao: document.getElementById("tClientePelotao").value.trim()
        };
      case "clientes_delete":
        return {
          telefone: Utils.onlyDigits(document.getElementById("tClienteTelefone").value)
        };
      case "produtos_create":
        return {
          nome_produto: document.getElementById("tProdutoNome").value.trim(),
          preco_custo: document.getElementById("tProdutoCusto").value.trim(),
          preco_venda: document.getElementById("tProdutoVenda").value.trim(),
          estoque_atual: document.getElementById("tProdutoEstoque").value.trim(),
          imagem: document.getElementById("tProdutoImagem").value.trim()
        };
      case "produtos_read":
        return {};
      case "produtos_update":
        return {
          nome_produto_original: document.getElementById("tProdutoNomeOriginal").value.trim(),
          nome_produto: document.getElementById("tProdutoNome").value.trim(),
          preco_custo: document.getElementById("tProdutoCusto").value.trim(),
          preco_venda: document.getElementById("tProdutoVenda").value.trim(),
          estoque_atual: document.getElementById("tProdutoEstoque").value.trim(),
          imagem: document.getElementById("tProdutoImagem").value.trim()
        };
      case "produtos_delete":
        return {
          nome_produto: document.getElementById("tProdutoNome").value.trim()
        };
      case "vendas_registrar": {
        const pagar = document.getElementById("tVendaPagarDia1").value;
        return {
          cliente: document.getElementById("tVendaCliente").value.trim(),
          data_venda: document.getElementById("tVendaData").value.trim(),
          valor_total: document.getElementById("tVendaTotal").value.trim(),
          pagar_dia_primeiro: pagar,
          valor_dia_primeiro: pagar === "sim"
            ? document.getElementById("tVendaValorDia1").value.trim()
            : "0.00"
        };
      }
      case "vendas_read":
        return {};
      default:
        return {};
    }
  }

  let running = false;

  document.querySelectorAll("[data-op]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (running) return;
      const op = btn.dataset.op;
      const payload = getPayloadForOperation(op);

      if (op === "clientes_delete" || op === "produtos_delete") {
        const keyVal = op === "clientes_delete" ? payload.telefone : payload.nome_produto;
        if (!keyVal) {
          alert("Informe a chave antes de excluir.");
          return;
        }
        if (!window.confirm(`Confirmar exclusão manual (${op}) para "${keyVal}"?`)) {
          return;
        }
      }

      const previewParams = new URLSearchParams({ acao: op, ...payload }).toString();
      els.diagRequestBox.textContent = `POST ${els.testWebhookUrl.value.trim()}
Content-Type: application/x-www-form-urlencoded

${previewParams}`;
      els.diagResponseBox.textContent = "Executando requisição no Make...";
      els.diagHttpCode.textContent = "...";
      els.diagStatusBadge.className = "badge badge-warn";
      els.diagStatusBadge.textContent = "Executando";

      running = true;
      btn.disabled = true;

      try {
        const res = await Api.request(op, payload, els.testWebhookUrl.value.trim());
        els.diagHttpCode.textContent = String(res.status);
        els.diagStatusBadge.className = "badge";
        els.diagStatusBadge.textContent = "Sucesso";
        els.diagResponseBox.textContent = JSON.stringify(res.data, null, 2);
      } catch (err) {
        els.diagHttpCode.textContent = "Erro";
        els.diagStatusBadge.className = "badge badge-danger";
        els.diagStatusBadge.textContent = "Falha";
        els.diagResponseBox.textContent = err.message;
      } finally {
        running = false;
        btn.disabled = false;
      }
    });
  });

  if (window.lucide && typeof window.lucide.createIcons === "function") {
    window.lucide.createIcons();
  }
})();
