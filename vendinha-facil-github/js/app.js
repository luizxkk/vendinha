/**
 * Lógica principal do aplicativo Vendinha Fácil
 * Compatível 100% com o banco de dados Vendinha e Webhook existente no Make.
 */
(function () {
  const state = {
    clientes: [],
    produtos: [],
    vendas: [],
    cart: [],
    isBusy: false,
    lastReceipt: null
  };

  const els = {
    globalAlert: document.getElementById("globalAlert"),
    btnSyncAll: document.getElementById("btnSyncAll"),
    // KPIs
    kpiClientes: document.getElementById("kpiClientes"),
    kpiProdutos: document.getElementById("kpiProdutos"),
    kpiEstoque: document.getElementById("kpiEstoque"),
    kpiVendasTotal: document.getElementById("kpiVendasTotal"),
    kpiVendasDiaPrimeiro: document.getElementById("kpiVendasDiaPrimeiro"),
    // Clientes
    formCliente: document.getElementById("formCliente"),
    clienteFormTitle: document.getElementById("clienteFormTitle"),
    clienteEditMode: document.getElementById("clienteEditMode"),
    clienteNome: document.getElementById("clienteNome"),
    clienteTelefone: document.getElementById("clienteTelefone"),
    clienteTelefoneHint: document.getElementById("clienteTelefoneHint"),
    clienteCompanhia: document.getElementById("clienteCompanhia"),
    clientePelotao: document.getElementById("clientePelotao"),
    btnSalvarCliente: document.getElementById("btnSalvarCliente"),
    btnCancelarEdicaoCliente: document.getElementById("btnCancelarEdicaoCliente"),
    buscaCliente: document.getElementById("buscaCliente"),
    listaClientes: document.getElementById("listaClientes"),
    // Produtos
    formProduto: document.getElementById("formProduto"),
    produtoFormTitle: document.getElementById("produtoFormTitle"),
    produtoEditMode: document.getElementById("produtoEditMode"),
    produtoNomeOriginal: document.getElementById("produtoNomeOriginal"),
    produtoNome: document.getElementById("produtoNome"),
    produtoCusto: document.getElementById("produtoCusto"),
    produtoVenda: document.getElementById("produtoVenda"),
    produtoEstoque: document.getElementById("produtoEstoque"),
    produtoImagem: document.getElementById("produtoImagem"),
    produtoPreviewImg: document.getElementById("produtoPreviewImg"),
    produtoPreviewStatus: document.getElementById("produtoPreviewStatus"),
    indicadorLucroUnit: document.getElementById("indicadorLucroUnit"),
    indicadorLucroTotal: document.getElementById("indicadorLucroTotal"),
    btnSalvarProduto: document.getElementById("btnSalvarProduto"),
    btnCancelarEdicaoProduto: document.getElementById("btnCancelarEdicaoProduto"),
    listaProdutos: document.getElementById("listaProdutos"),
    // Nova Venda
    vendaCliente: document.getElementById("vendaCliente"),
    vendaProduto: document.getElementById("vendaProduto"),
    vendaEstoqueInfo: document.getElementById("vendaEstoqueInfo"),
    vendaQuantidade: document.getElementById("vendaQuantidade"),
    btnAdicionarCarrinho: document.getElementById("btnAdicionarCarrinho"),
    carrinhoLista: document.getElementById("carrinhoLista"),
    toggleDiaPrimeiroCard: document.getElementById("toggleDiaPrimeiroCard"),
    toggleDiaPrimeiro: document.getElementById("toggleDiaPrimeiro"),
    diaPrimeiroInfo: document.getElementById("diaPrimeiroInfo"),
    resumoUnidades: document.getElementById("resumoUnidades"),
    resumoOriginal: document.getElementById("resumoOriginal"),
    linhaAcrescimo: document.getElementById("linhaAcrescimo"),
    resumoAcrescimo: document.getElementById("resumoAcrescimo"),
    linhaDataDiaPrimeiro: document.getElementById("linhaDataDiaPrimeiro"),
    resumoDataDiaPrimeiro: document.getElementById("resumoDataDiaPrimeiro"),
    resumoFinal: document.getElementById("resumoFinal"),
    btnConfirmarVenda: document.getElementById("btnConfirmarVenda"),
    btnWhatsAppComprovante: document.getElementById("btnWhatsAppComprovante"),
    // Histórico
    filtroVendaCliente: document.getElementById("filtroVendaCliente"),
    filtroVendaData: document.getElementById("filtroVendaData"),
    filtroVendaDiaPrimeiro: document.getElementById("filtroVendaDiaPrimeiro"),
    listaVendas: document.getElementById("listaVendas")
  };

  function showAlert(message, type = "success") {
    els.globalAlert.className = `alert alert-${type}`;
    els.globalAlert.textContent = message;
    els.globalAlert.classList.remove("hidden");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function clearAlert() {
    els.globalAlert.className = "alert hidden";
    els.globalAlert.textContent = "";
  }

  function setBusy(busy) {
    state.isBusy = busy;
    els.btnSyncAll.disabled = busy;
    els.btnSalvarCliente.disabled = busy;
    els.btnSalvarProduto.disabled = busy;
    els.btnConfirmarVenda.disabled = busy;
  }

  function refreshIcons() {
    if (window.lucide && typeof window.lucide.createIcons === "function") {
      window.lucide.createIcons();
    }
  }

  // Navegação entre telas
  function navigateTo(viewName) {
    document.querySelectorAll(".view-section").forEach((sec) => {
      sec.classList.toggle("active", sec.id === `view-${viewName}`);
    });
    document.querySelectorAll(".nav-item").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.nav === viewName);
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  document.querySelectorAll("[data-nav]").forEach((btn) => {
    btn.addEventListener("click", () => navigateTo(btn.dataset.nav));
  });

  // Normalização de registros vindos do Make / Google Sheets
  function normalizeCliente(raw) {
    return {
      nome: String(raw.nome ?? raw.Nome ?? "").trim(),
      telefone: Utils.onlyDigits(raw.telefone ?? raw.Telefone ?? ""),
      companhia: String(raw.companhia ?? raw.Companhia ?? "").trim(),
      pelotao: String(raw.pelotao ?? raw["Pelotão"] ?? raw.Pelotao ?? "").trim()
    };
  }

  function normalizeProduto(raw) {
    return {
      nome_produto: String(raw.nome_produto ?? raw["Nome do produto"] ?? "").trim(),
      preco_custo: Utils.parseNumber(raw.preco_custo ?? raw["Preço de custo"] ?? 0),
      preco_venda: Utils.parseNumber(raw.preco_venda ?? raw["Preço de venda"] ?? 0),
      estoque_atual: Utils.parseIntSafe(raw.estoque_atual ?? raw["Estoque atual"] ?? 0),
      imagem: String(raw.imagem ?? raw["Imagem PNG"] ?? "").trim()
    };
  }

  function normalizeVenda(raw) {
    const pagarRaw = String(raw.pagar_dia_primeiro ?? raw["Pagar dia 1º?"] ?? "nao").trim().toLowerCase();
    const pagarSim = pagarRaw === "sim" || pagarRaw === "s" || pagarRaw === "true" || pagarRaw === "1";
    return {
      cliente: String(raw.cliente ?? raw.Cliente ?? "").trim(),
      data_venda: String(raw.data_venda ?? raw["Data da venda"] ?? "").trim(),
      valor_total: Utils.parseNumber(raw.valor_total ?? raw.total ?? raw["Valor total"] ?? 0),
      pagar_dia_primeiro: pagarSim ? "sim" : "nao",
      valor_dia_primeiro: Utils.parseNumber(raw.valor_dia_primeiro ?? raw.saldo_dia_primeiro ?? raw["Saldo para dia 1º"] ?? 0)
    };
  }

  // Carregamento inicial / sincronização
  async function loadAllData(silent = false) {
    if (state.isBusy) return;
    setBusy(true);
    if (!silent) clearAlert();

    try {
      const [resClientes, resProdutos, resVendas] = await Promise.all([
        Api.clientesRead(),
        Api.produtosRead(),
        Api.vendasRead()
      ]);

      state.clientes = Array.isArray(resClientes.data.dados)
        ? resClientes.data.dados.map(normalizeCliente).filter((c) => c.nome || c.telefone)
        : [];

      state.produtos = Array.isArray(resProdutos.data.dados)
        ? resProdutos.data.dados.map(normalizeProduto).filter((p) => p.nome_produto)
        : [];

      state.vendas = Array.isArray(resVendas.data.dados)
        ? resVendas.data.dados.map(normalizeVenda).filter((v) => v.cliente || v.data_venda)
        : [];

      renderDashboard();
      renderClientes();
      renderProdutos();
      renderVendaSelectors();
      renderCart();
      renderVendas();

      if (!silent) {
        showAlert("Dados sincronizados com a planilha com sucesso.", "success");
      }
    } catch (err) {
      showAlert(`Erro ao carregar dados: ${err.message}`, "error");
    } finally {
      setBusy(false);
    }
  }

  // Tela Inicial (KPIs reais)
  function renderDashboard() {
    const totalClientes = state.clientes.length;
    const qtdProdutos = state.produtos.length;
    const totalEstoque = state.produtos.reduce((acc, p) => acc + p.estoque_atual, 0);
    const valorVendas = state.vendas.reduce((acc, v) => acc + v.valor_total, 0);
    const valorDiaPrimeiro = state.vendas
      .filter((v) => v.pagar_dia_primeiro === "sim")
      .reduce((acc, v) => acc + (v.valor_dia_primeiro > 0 ? v.valor_dia_primeiro : v.valor_total), 0);

    els.kpiClientes.textContent = String(totalClientes);
    els.kpiProdutos.textContent = String(qtdProdutos);
    els.kpiEstoque.textContent = String(totalEstoque);
    els.kpiVendasTotal.textContent = Utils.formatBRL(valorVendas);
    els.kpiVendasDiaPrimeiro.textContent = Utils.formatBRL(valorDiaPrimeiro);
  }

  // CRUD CLIENTES
  function resetClienteForm() {
    els.formCliente.reset();
    els.clienteEditMode.value = "create";
    els.clienteFormTitle.textContent = "Cadastrar cliente";
    els.clienteTelefone.readOnly = false;
    els.clienteTelefoneHint.textContent = "Informe DDD + número (apenas dígitos).";
    els.btnSalvarCliente.querySelector("span").textContent = "Cadastrar cliente";
    els.btnCancelarEdicaoCliente.style.display = "none";
  }

  function startEditCliente(telefone) {
    const cliente = state.clientes.find((c) => c.telefone === telefone);
    if (!cliente) return;

    els.clienteEditMode.value = "update";
    els.clienteFormTitle.textContent = "Editar cliente";
    els.clienteNome.value = cliente.nome;
    els.clienteTelefone.value = cliente.telefone;
    els.clienteTelefone.readOnly = true;
    els.clienteTelefoneHint.textContent = "O telefone é a chave única no Make e não pode ser alterado.";
    els.clienteCompanhia.value = cliente.companhia;
    els.clientePelotao.value = cliente.pelotao;
    els.btnSalvarCliente.querySelector("span").textContent = "Salvar alterações";
    els.btnCancelarEdicaoCliente.style.display = "inline-flex";
    navigateTo("clientes");
  }

  async function handleDeleteCliente(telefone) {
    const cleanPhone = Utils.onlyDigits(telefone);
    if (!cleanPhone) {
      showAlert("Não é possível excluir: telefone inválido ou vazio.", "error");
      return;
    }

    const matches = state.clientes.filter((c) => c.telefone === cleanPhone);
    if (matches.length !== 1) {
      showAlert("Exclusão bloqueada: registro ausente ou telefone duplicado na base.", "error");
      return;
    }

    const cliente = matches[0];
    const ok = window.confirm(`Deseja realmente excluir o cliente "${cliente.nome}" (${Utils.formatPhone(cleanPhone)})?`);
    if (!ok || state.isBusy) return;

    setBusy(true);
    clearAlert();
    try {
      const res = await Api.clientesDelete({ telefone: cleanPhone });
      showAlert(res.data.mensagem || "Cliente excluído com sucesso.", "success");
      await loadAllData(true);
    } catch (err) {
      showAlert(`Falha ao excluir cliente: ${err.message}`, "error");
    } finally {
      setBusy(false);
    }
  }

  els.formCliente.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (state.isBusy) return;

    const mode = els.clienteEditMode.value;
    const nome = els.clienteNome.value.trim();
    const telefone = Utils.onlyDigits(els.clienteTelefone.value);
    const companhia = els.clienteCompanhia.value.trim();
    const pelotao = els.clientePelotao.value.trim();

    if (!nome || !telefone || !companhia || !pelotao) {
      showAlert("Preencha todos os campos do cliente (Nome, Telefone, Companhia e Pelotão).", "error");
      return;
    }

    if (mode === "create" && state.clientes.some((c) => c.telefone === telefone)) {
      showAlert("Já existe um cliente cadastrado com este telefone.", "error");
      return;
    }

    setBusy(true);
    clearAlert();
    try {
      const res = mode === "update"
        ? await Api.clientesUpdate({ telefone, nome, companhia, pelotao })
        : await Api.clientesCreate({ nome, telefone, companhia, pelotao });

      resetClienteForm();
      showAlert(res.data.mensagem || "Operação realizada com sucesso.", "success");
      await loadAllData(true);
    } catch (err) {
      showAlert(`Erro ao salvar cliente: ${err.message}`, "error");
    } finally {
      setBusy(false);
    }
  });

  els.btnCancelarEdicaoCliente.addEventListener("click", resetClienteForm);
  els.buscaCliente.addEventListener("input", renderClientes);

  function renderClientes() {
    const q = els.buscaCliente.value.trim().toLowerCase();
    const filtered = state.clientes.filter((c) => {
      if (!q) return true;
      return (
        c.nome.toLowerCase().includes(q) ||
        c.telefone.includes(q) ||
        c.companhia.toLowerCase().includes(q) ||
        c.pelotao.toLowerCase().includes(q)
      );
    });

    if (filtered.length === 0) {
      els.listaClientes.innerHTML = `<div class="card empty-state">Nenhum cliente encontrado.</div>`;
      return;
    }

    els.listaClientes.innerHTML = filtered.map((c) => {
      const waUrl = Utils.buildWhatsAppUrl(c.telefone, `Olá, ${c.nome}! Tudo bem?`);
      return `
        <article class="item-card">
          <div class="item-header">
            <div class="item-title">${Utils.escapeHTML(c.nome)}</div>
            <span class="badge">${Utils.escapeHTML(Utils.formatPhone(c.telefone))}</span>
          </div>
          <div class="meta-grid">
            <div>Companhia<strong>${Utils.escapeHTML(c.companhia)}</strong></div>
            <div>Pelotão<strong>${Utils.escapeHTML(c.pelotao)}</strong></div>
          </div>
          <div class="card-actions">
            <button class="btn btn-outline btn-sm" type="button" data-edit-cliente="${Utils.escapeHTML(c.telefone)}">
              <i data-lucide="pencil" style="width:15px;height:15px;"></i>
              <span>Editar</span>
            </button>
            <a class="btn btn-whatsapp btn-sm" href="${waUrl}" target="_blank" rel="noopener">
              <i data-lucide="message-circle" style="width:15px;height:15px;"></i>
              <span>WhatsApp</span>
            </a>
            <button class="btn btn-danger btn-sm" type="button" data-del-cliente="${Utils.escapeHTML(c.telefone)}">
              <i data-lucide="trash-2" style="width:15px;height:15px;"></i>
              <span>Excluir</span>
            </button>
          </div>
        </article>
      `;
    }).join("");

    els.listaClientes.querySelectorAll("[data-edit-cliente]").forEach((btn) => {
      btn.addEventListener("click", () => startEditCliente(btn.dataset.editCliente));
    });
    els.listaClientes.querySelectorAll("[data-del-cliente]").forEach((btn) => {
      btn.addEventListener("click", () => handleDeleteCliente(btn.dataset.delCliente));
    });
    refreshIcons();
  }

  // CRUD PRODUTOS
  function updateProdutoCalculosEPreview() {
    const custo = Utils.parseNumber(els.produtoCusto.value);
    const venda = Utils.parseNumber(els.produtoVenda.value);
    const estoque = Utils.parseIntSafe(els.produtoEstoque.value);
    const lucroUnit = venda - custo;
    const lucroTotal = lucroUnit * estoque;

    els.indicadorLucroUnit.textContent = Utils.formatBRL(lucroUnit);
    els.indicadorLucroTotal.textContent = Utils.formatBRL(lucroTotal);

    const imgUrl = els.produtoImagem.value.trim();
    if (!imgUrl) {
      els.produtoPreviewImg.src = "./assets/icon.svg";
      els.produtoPreviewStatus.textContent = "Nenhuma URL informada (ícone padrão).";
      return;
    }

    els.produtoPreviewImg.src = imgUrl;
    els.produtoPreviewStatus.textContent = Utils.isPngUrl(imgUrl)
      ? "Pré-visualização carregada."
      : "Atenção: utilize uma URL de imagem PNG (.png).";
  }

  els.produtoPreviewImg.addEventListener("error", () => {
    els.produtoPreviewImg.src = "./assets/icon.svg";
    els.produtoPreviewStatus.textContent = "Não foi possível carregar a imagem desta URL.";
  });

  [els.produtoCusto, els.produtoVenda, els.produtoEstoque, els.produtoImagem].forEach((input) => {
    input.addEventListener("input", updateProdutoCalculosEPreview);
  });

  function resetProdutoForm() {
    els.formProduto.reset();
    els.produtoEditMode.value = "create";
    els.produtoNomeOriginal.value = "";
    els.produtoFormTitle.textContent = "Cadastrar produto";
    els.btnSalvarProduto.querySelector("span").textContent = "Cadastrar produto";
    els.btnCancelarEdicaoProduto.style.display = "none";
    updateProdutoCalculosEPreview();
  }

  function startEditProduto(nomeProduto) {
    const prod = state.produtos.find((p) => p.nome_produto === nomeProduto);
    if (!prod) return;

    els.produtoEditMode.value = "update";
    els.produtoNomeOriginal.value = prod.nome_produto;
    els.produtoFormTitle.textContent = "Editar produto";
    els.produtoNome.value = prod.nome_produto;
    els.produtoCusto.value = prod.preco_custo.toFixed(2);
    els.produtoVenda.value = prod.preco_venda.toFixed(2);
    els.produtoEstoque.value = String(prod.estoque_atual);
    els.produtoImagem.value = prod.imagem;
    els.btnSalvarProduto.querySelector("span").textContent = "Salvar alterações";
    els.btnCancelarEdicaoProduto.style.display = "inline-flex";
    updateProdutoCalculosEPreview();
    navigateTo("produtos");
  }

  async function handleDeleteProduto(nomeProduto) {
    const cleanName = String(nomeProduto ?? "").trim();
    if (!cleanName) {
      showAlert("Não é possível excluir: nome do produto vazio.", "error");
      return;
    }

    const matches = state.produtos.filter((p) => p.nome_produto === cleanName);
    if (matches.length !== 1) {
      showAlert("Exclusão bloqueada: produto ausente ou duplicado na base.", "error");
      return;
    }

    const ok = window.confirm(`Deseja realmente excluir o produto "${cleanName}"?`);
    if (!ok || state.isBusy) return;

    setBusy(true);
    clearAlert();
    try {
      const res = await Api.produtosDelete({ nome_produto: cleanName });
      showAlert(res.data.mensagem || "Produto excluído com sucesso.", "success");
      await loadAllData(true);
    } catch (err) {
      showAlert(`Falha ao excluir produto: ${err.message}`, "error");
    } finally {
      setBusy(false);
    }
  }

  els.formProduto.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (state.isBusy) return;

    const mode = els.produtoEditMode.value;
    const nomeOriginal = els.produtoNomeOriginal.value.trim();
    const nome_produto = els.produtoNome.value.trim();
    const preco_custo = Utils.parseNumber(els.produtoCusto.value);
    const preco_venda = Utils.parseNumber(els.produtoVenda.value);
    const estoque_atual = Utils.parseIntSafe(els.produtoEstoque.value);
    const imagem = els.produtoImagem.value.trim();

    if (!nome_produto) {
      showAlert("Informe o nome do produto.", "error");
      return;
    }

    if (imagem && !Utils.isPngUrl(imagem)) {
      showAlert("O campo imagem deve conter o endereço URL de uma imagem PNG (.png).", "error");
      return;
    }

    if (mode === "create" && state.produtos.some((p) => p.nome_produto.toLowerCase() === nome_produto.toLowerCase())) {
      showAlert("Já existe um produto cadastrado com este nome.", "error");
      return;
    }

    setBusy(true);
    clearAlert();
    try {
      const res = mode === "update"
        ? await Api.produtosUpdate({
            nome_produto_original: nomeOriginal,
            nome_produto,
            preco_custo: preco_custo.toFixed(2),
            preco_venda: preco_venda.toFixed(2),
            estoque_atual: String(estoque_atual),
            imagem
          })
        : await Api.produtosCreate({
            nome_produto,
            preco_custo: preco_custo.toFixed(2),
            preco_venda: preco_venda.toFixed(2),
            estoque_atual: String(estoque_atual),
            imagem
          });

      resetProdutoForm();
      showAlert(res.data.mensagem || "Produto salvo com sucesso.", "success");
      await loadAllData(true);
    } catch (err) {
      showAlert(`Erro ao salvar produto: ${err.message}`, "error");
    } finally {
      setBusy(false);
    }
  });

  els.btnCancelarEdicaoProduto.addEventListener("click", resetProdutoForm);

  function renderProdutos() {
    if (state.produtos.length === 0) {
      els.listaProdutos.innerHTML = `<div class="card empty-state">Nenhum produto cadastrado.</div>`;
      return;
    }

    els.listaProdutos.innerHTML = state.produtos.map((p) => {
      const thumb = p.imagem || "./assets/icon.svg";
      const stockClass = p.estoque_atual === 0 ? "badge badge-danger" : "badge";
      return `
        <article class="item-card">
          <div class="product-row">
            <img class="product-thumb" src="${Utils.escapeHTML(thumb)}" alt="${Utils.escapeHTML(p.nome_produto)}" onerror="this.src='./assets/icon.svg'" />
            <div style="flex:1;min-width:0;">
              <div class="item-header" style="margin-bottom:4px;">
                <div class="item-title">${Utils.escapeHTML(p.nome_produto)}</div>
                <span class="${stockClass}">Estoque: ${p.estoque_atual}</span>
              </div>
              <div class="meta-grid" style="margin-bottom:0;">
                <div>Preço de venda<strong>${Utils.formatBRL(p.preco_venda)}</strong></div>
                <div>Preço de custo<strong>${Utils.formatBRL(p.preco_custo)}</strong></div>
              </div>
            </div>
          </div>
          <div class="card-actions">
            <button class="btn btn-outline btn-sm" type="button" data-edit-produto="${Utils.escapeHTML(p.nome_produto)}">
              <i data-lucide="pencil" style="width:15px;height:15px;"></i>
              <span>Editar</span>
            </button>
            <button class="btn btn-danger btn-sm" type="button" data-del-produto="${Utils.escapeHTML(p.nome_produto)}">
              <i data-lucide="trash-2" style="width:15px;height:15px;"></i>
              <span>Excluir</span>
            </button>
          </div>
        </article>
      `;
    }).join("");

    els.listaProdutos.querySelectorAll("[data-edit-produto]").forEach((btn) => {
      btn.addEventListener("click", () => startEditProduto(btn.dataset.editProduto));
    });
    els.listaProdutos.querySelectorAll("[data-del-produto]").forEach((btn) => {
      btn.addEventListener("click", () => handleDeleteProduto(btn.dataset.delProduto));
    });
    refreshIcons();
  }

  // TELA DE NOVA VENDA
  function renderVendaSelectors() {
    const selectedCliente = els.vendaCliente.value;
    els.vendaCliente.innerHTML = `<option value="">Escolha um cliente cadastrado...</option>` +
      state.clientes.map((c) => (
        `<option value="${Utils.escapeHTML(c.telefone)}">${Utils.escapeHTML(c.nome)} (${Utils.escapeHTML(c.companhia)} - ${Utils.escapeHTML(c.pelotao)})</option>`
      )).join("");
    if (selectedCliente) els.vendaCliente.value = selectedCliente;

    const selectedProduto = els.vendaProduto.value;
    els.vendaProduto.innerHTML = `<option value="">Escolha um produto...</option>` +
      state.produtos.map((p) => (
        `<option value="${Utils.escapeHTML(p.nome_produto)}">${Utils.escapeHTML(p.nome_produto)} — ${Utils.formatBRL(p.preco_venda)} (Disp.: ${p.estoque_atual})</option>`
      )).join("");
    if (selectedProduto) els.vendaProduto.value = selectedProduto;

    updateSelectedProdutoStockHint();
  }

  function getAvailableStockForCart(nomeProduto) {
    const prod = state.produtos.find((p) => p.nome_produto === nomeProduto);
    if (!prod) return 0;
    const inCart = state.cart.find((item) => item.nome_produto === nomeProduto);
    const reserved = inCart ? inCart.quantidade : 0;
    return Math.max(0, prod.estoque_atual - reserved);
  }

  function updateSelectedProdutoStockHint() {
    const nomeProduto = els.vendaProduto.value;
    if (!nomeProduto) {
      els.vendaEstoqueInfo.textContent = "Estoque disponível: selecione um produto.";
      return;
    }
    const disp = getAvailableStockForCart(nomeProduto);
    els.vendaEstoqueInfo.textContent = `Estoque disponível para adicionar: ${disp} unidade(s).`;
    els.vendaQuantidade.max = String(Math.max(1, disp));
  }

  els.vendaProduto.addEventListener("change", updateSelectedProdutoStockHint);

  els.btnAdicionarCarrinho.addEventListener("click", () => {
    clearAlert();
    const nomeProduto = els.vendaProduto.value;
    const qtd = Utils.parseIntSafe(els.vendaQuantidade.value);

    if (!nomeProduto) {
      showAlert("Selecione um produto antes de adicionar ao carrinho.", "error");
      return;
    }
    if (qtd <= 0) {
      showAlert("Informe uma quantidade válida (mínimo 1).", "error");
      return;
    }

    const prod = state.produtos.find((p) => p.nome_produto === nomeProduto);
    if (!prod) {
      showAlert("Produto não encontrado.", "error");
      return;
    }

    const disp = getAvailableStockForCart(nomeProduto);
    if (qtd > disp) {
      showAlert(`Estoque insuficiente para "${prod.nome_produto}". Disponível: ${disp}.`, "error");
      return;
    }

    const existing = state.cart.find((item) => item.nome_produto === nomeProduto);
    if (existing) {
      existing.quantidade += qtd;
    } else {
      state.cart.push({
        nome_produto: prod.nome_produto,
        preco_venda: prod.preco_venda,
        quantidade: qtd
      });
    }

    els.vendaQuantidade.value = "1";
    els.btnWhatsAppComprovante.style.display = "none";
    updateSelectedProdutoStockHint();
    renderCart();
  });

  function removeCartItem(nomeProduto) {
    state.cart = state.cart.filter((item) => item.nome_produto !== nomeProduto);
    updateSelectedProdutoStockHint();
    renderCart();
  }

  function calculateSaleTotals() {
    const unidades = state.cart.reduce((acc, item) => acc + item.quantidade, 0);
    const valorOriginal = state.cart.reduce((acc, item) => acc + (item.preco_venda * item.quantidade), 0);
    const pagarDiaPrimeiro = els.toggleDiaPrimeiro.checked;
    const acrescimo = pagarDiaPrimeiro ? (unidades * window.VENDINHA_CONFIG.ACRESCIMO_DIA_PRIMEIRO_POR_UNIDADE) : 0;
    const valorFinal = valorOriginal + acrescimo;

    return {
      unidades,
      valorOriginal,
      pagarDiaPrimeiro,
      acrescimo,
      valorFinal,
      proximaDataDiaPrimeiro: Utils.nextFirstDayOfMonth()
    };
  }

  function renderCart() {
    if (state.cart.length === 0) {
      els.carrinhoLista.innerHTML = `<div class="empty-state">Nenhum produto adicionado ao carrinho.</div>`;
    } else {
      els.carrinhoLista.innerHTML = state.cart.map((item) => {
        const subtotal = item.preco_venda * item.quantidade;
        return `
          <div class="cart-item">
            <div>
              <strong style="display:block;font-size:0.94rem;">${Utils.escapeHTML(item.nome_produto)}</strong>
              <span style="font-size:0.82rem;color:#475569;">
                ${item.quantidade}x ${Utils.formatBRL(item.preco_venda)} = <strong>${Utils.formatBRL(subtotal)}</strong>
              </span>
            </div>
            <button class="btn btn-danger btn-sm" type="button" data-remove-cart="${Utils.escapeHTML(item.nome_produto)}">
              Remover
            </button>
          </div>
        `;
      }).join("");

      els.carrinhoLista.querySelectorAll("[data-remove-cart]").forEach((btn) => {
        btn.addEventListener("click", () => removeCartItem(btn.dataset.removeCart));
      });
    }

    const totals = calculateSaleTotals();
    els.toggleDiaPrimeiroCard.classList.toggle("active", totals.pagarDiaPrimeiro);
    els.diaPrimeiroInfo.textContent = totals.pagarDiaPrimeiro
      ? `Ativado: +R$ 1,00 por unidade. Próximo dia 1º: ${totals.proximaDataDiaPrimeiro}.`
      : "Desativado: pagamento imediato pelo valor normal.";

    els.resumoUnidades.textContent = String(totals.unidades);
    els.resumoOriginal.textContent = Utils.formatBRL(totals.valorOriginal);
    els.resumoAcrescimo.textContent = Utils.formatBRL(totals.acrescimo);
    els.resumoDataDiaPrimeiro.textContent = totals.proximaDataDiaPrimeiro;
    els.resumoFinal.textContent = Utils.formatBRL(totals.valorFinal);

    els.linhaAcrescimo.style.display = totals.pagarDiaPrimeiro ? "flex" : "none";
    els.linhaDataDiaPrimeiro.style.display = totals.pagarDiaPrimeiro ? "flex" : "none";
  }

  els.toggleDiaPrimeiro.addEventListener("change", renderCart);

  function buildReceiptText(cliente, items, totals, dataVenda) {
    const linhasItens = items.map(
      (i) => `- ${i.quantidade}x ${i.nome_produto} (${Utils.formatBRL(i.preco_venda * i.quantidade)})`
    ).join("
");

    const linhas = [
      `*Comprovante - Vendinha Fácil*`,
      `Cliente: ${cliente.nome}`,
      `Data: ${Utils.formatDateBR(dataVenda)}`,
      ``,
      `*Itens:*`,
      linhasItens,
      ``,
      `Valor original: ${Utils.formatBRL(totals.valorOriginal)}`
    ];

    if (totals.pagarDiaPrimeiro) {
      linhas.push(`Pagamento dia 1º (${totals.proximaDataDiaPrimeiro}): Sim`);
      linhas.push(`Acréscimo (R$ 1,00/un.): ${Utils.formatBRL(totals.acrescimo)}`);
      linhas.push(`*Valor final para dia 1º: ${Utils.formatBRL(totals.valorFinal)}*`);
    } else {
      linhas.push(`Pagamento dia 1º: Não`);
      linhas.push(`*Valor final: ${Utils.formatBRL(totals.valorFinal)}*`);
    }

    return linhas.join("
");
  }

  els.btnConfirmarVenda.addEventListener("click", async () => {
    if (state.isBusy) return;
    clearAlert();

    const telefoneCliente = els.vendaCliente.value;
    const cliente = state.clientes.find((c) => c.telefone === telefoneCliente);
    if (!cliente) {
      showAlert("Selecione um cliente cadastrado para registrar a venda.", "error");
      return;
    }

    if (state.cart.length === 0) {
      showAlert("Adicione pelo menos um produto ao carrinho.", "error");
      return;
    }

    const totals = calculateSaleTotals();
    const cartSnapshot = state.cart.map((item) => ({ ...item }));
    const dataVenda = Utils.todayISO();

    setBusy(true);
    try {
      // 1. Verificar novamente o estoque disponível na planilha antes de gravar
      const freshProdutosRes = await Api.produtosRead();
      const freshProdutos = Array.isArray(freshProdutosRes.data.dados)
        ? freshProdutosRes.data.dados.map(normalizeProduto)
        : [];

      const stockUpdates = [];
      for (const item of cartSnapshot) {
        const current = freshProdutos.find((p) => p.nome_produto === item.nome_produto);
        if (!current) {
          throw new Error(`O produto "${item.nome_produto}" não foi encontrado na planilha.`);
        }
        if (current.estoque_atual < item.quantidade) {
          throw new Error(
            `Estoque insuficiente para "${item.nome_produto}". Disponível: ${current.estoque_atual}, solicitado: ${item.quantidade}.`
          );
        }
        stockUpdates.push({
          produto: current,
          novoEstoque: current.estoque_atual - item.quantidade
        });
      }

      // 2. Registrar a venda (enviando exclusivamente os 5 campos permitidos)
      await Api.vendasRegistrar({
        cliente: cliente.nome,
        data_venda: dataVenda,
        valor_total: totals.valorOriginal.toFixed(2),
        pagar_dia_primeiro: totals.pagarDiaPrimeiro ? "sim" : "nao",
        valor_dia_primeiro: totals.pagarDiaPrimeiro ? totals.valorFinal.toFixed(2) : "0.00"
      });

      // 3. Realizar a baixa de estoque via produtos_update (não atômica; reporta exatamente o que ocorreu)
      const baixasOk = [];
      const baixasPendentes = [];

      for (const upd of stockUpdates) {
        try {
          await Api.produtosUpdate({
            nome_produto_original: upd.produto.nome_produto,
            nome_produto: upd.produto.nome_produto,
            preco_custo: upd.produto.preco_custo.toFixed(2),
            preco_venda: upd.produto.preco_venda.toFixed(2),
            estoque_atual: String(upd.novoEstoque),
            imagem: upd.produto.imagem
          });
          baixasOk.push(`${upd.produto.nome_produto} (novo estoque: ${upd.novoEstoque})`);
        } catch (errStock) {
          baixasPendentes.push(`${upd.produto.nome_produto}: ${errStock.message}`);
        }
      }

      // Preparar comprovante WhatsApp
      const receiptText = buildReceiptText(cliente, cartSnapshot, totals, dataVenda);
      els.btnWhatsAppComprovante.href = Utils.buildWhatsAppUrl(cliente.telefone, receiptText);
      els.btnWhatsAppComprovante.style.display = "inline-flex";

      // Limpar carrinho
      state.cart = [];
      els.toggleDiaPrimeiro.checked = false;
      renderCart();

      if (baixasPendentes.length === 0) {
        showAlert(
          "Venda registrada na planilha e baixa de estoque concluída com sucesso!",
          "success"
        );
      } else {
        showAlert(
          `Atenção (operação não atômica): a venda FOI gravada na aba Vendas, mas a baixa de estoque ficou pendente para: ${baixasPendentes.join("; ")}. Ajuste manualmente na aba Produtos sem repetir a venda.`,
          "warning"
        );
      }

      await loadAllData(true);
    } catch (err) {
      showAlert(`Venda não registrada: ${err.message}`, "error");
    } finally {
      setBusy(false);
    }
  });

  // HISTÓRICO DE VENDAS
  [els.filtroVendaCliente, els.filtroVendaData, els.filtroVendaDiaPrimeiro].forEach((el) => {
    el.addEventListener("input", renderVendas);
    el.addEventListener("change", renderVendas);
  });

  function renderVendas() {
    const qCliente = els.filtroVendaCliente.value.trim().toLowerCase();
    const qData = els.filtroVendaData.value.trim();
    const qDiaPrimeiro = els.filtroVendaDiaPrimeiro.value;

    const filtered = state.vendas.filter((v) => {
      if (qCliente && !v.cliente.toLowerCase().includes(qCliente)) return false;
      if (qData && v.data_venda !== qData) return false;
      if (qDiaPrimeiro !== "todos" && v.pagar_dia_primeiro !== qDiaPrimeiro) return false;
      return true;
    });

    if (filtered.length === 0) {
      els.listaVendas.innerHTML = `<div class="card empty-state">Nenhuma venda encontrada para os filtros selecionados.</div>`;
      return;
    }

    els.listaVendas.innerHTML = filtered.slice().reverse().map((v) => {
      const isDiaPrimeiro = v.pagar_dia_primeiro === "sim";
      return `
        <article class="item-card">
          <div class="item-header">
            <div class="item-title">${Utils.escapeHTML(v.cliente)}</div>
            <span class="${isDiaPrimeiro ? "badge badge-warn" : "badge"}">
              Dia 1º: ${isDiaPrimeiro ? "Sim" : "Não"}
            </span>
          </div>
          <div class="meta-grid" style="margin-bottom:0;">
            <div>Data da venda<strong>${Utils.escapeHTML(Utils.formatDateBR(v.data_venda))}</strong></div>
            <div>Valor original<strong>${Utils.formatBRL(v.valor_total)}</strong></div>
            <div style="grid-column:1 / -1;">
              Valor para pagamento no dia primeiro
              <strong>${Utils.formatBRL(v.valor_dia_primeiro)}</strong>
            </div>
          </div>
        </article>
      `;
    }).join("");
  }

  // Botão de atualização manual
  els.btnSyncAll.addEventListener("click", () => loadAllData(false));

  // Registro do Service Worker (PWA)
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    });
  }

  // Inicialização
  refreshIcons();
  updateProdutoCalculosEPreview();
  renderCart();
  loadAllData(true);
})();
