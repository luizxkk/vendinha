(function (g) {
  let NS = 'vf_';
  const dig = s => String(s == null ? '' : s).replace(/\D/g, '');
  const r2 = n => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

  function parseBRL(v) {
    if (typeof v === 'number') return Number.isFinite(v) ? v : NaN;
    const raw = String(v == null ? '' : v)
      .replace(/R\$/gi, '')
      .replace(/\s+/g, '')
      .trim();
    if (!raw) return NaN;

    let normalized = raw;
    if (raw.includes(',') && raw.includes('.')) {
      if (raw.lastIndexOf(',') > raw.lastIndexOf('.')) {
        normalized = raw.replace(/\./g, '').replace(',', '.');
      } else {
        normalized = raw.replace(/,/g, '');
      }
    } else if (raw.includes(',')) {
      const parts = raw.split(',');
      normalized = parts[0].replace(/\./g, '') + '.' + parts.slice(1).join('');
    } else if (raw.includes('.')) {
      const dotParts = raw.split('.');
      if (dotParts.length > 2 || (dotParts.length === 2 && dotParts[1].length === 3 && Number(dotParts[0]) >= 1)) {
        normalized = dotParts.join('');
      }
    }

    const n = Number(normalized);
    return Number.isFinite(n) ? n : NaN;
  }

  const num = v => {
    if (typeof v === 'string' && v.trim() === '') return NaN;
    if (typeof v === 'number') return Number.isFinite(v) ? v : NaN;
    return parseBRL(v);
  };

  const brl = n => Number(n || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  function fmtMoneyInput(v, finalizeCents = false, apagando = false) {
    if (v == null) return finalizeCents ? 'R$ 0,00' : '';
    const s = String(v).replace(/R\$/gi, '').replace(/\s+/g, '');
    if (!s) return finalizeCents ? 'R$ 0,00' : '';

    // Separador decimal: a última vírgula. Sem vírgula, o ponto só é decimal
    // quando não for um separador de milhar (3 dígitos depois dele) e o usuário
    // não estiver apagando (ao apagar "1.234" sobra "1.23", que é milhar).
    let idx = s.lastIndexOf(',');
    if (idx < 0 && !apagando) {
      const d = s.lastIndexOf('.');
      if (d >= 0 && s.length - d - 1 !== 3) idx = d;
    }

    if (idx >= 0) {
      const intDigits = s.slice(0, idx).replace(/\D/g, '') || '0';
      const decDigits = s.slice(idx + 1).replace(/\D/g, '').slice(0, 2);
      const intFormatted = Number(intDigits).toLocaleString('pt-BR');
      if (finalizeCents) {
        return 'R$ ' + intFormatted + ',' + decDigits.padEnd(2, '0');
      }
      return 'R$ ' + intFormatted + ',' + decDigits;
    }

    const onlyDigits = s.replace(/\D/g, '');
    if (!onlyDigits) return finalizeCents ? 'R$ 0,00' : '';
    const intFormatted = Number(onlyDigits).toLocaleString('pt-BR');
    return finalizeCents ? 'R$ ' + intFormatted + ',00' : 'R$ ' + intFormatted;
  }

  const pad = n => String(n).padStart(2, '0');
  const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const br = s => s ? s.split('-').reverse().join('/') : '';

  function fmtTel(t) {
    const d = dig(t);
    if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
    if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
    if (d.length === 13 && d.startsWith('55')) return `+55 (${d.slice(2, 4)}) ${d.slice(4, 9)}-${d.slice(9)}`;
    if (d.length === 12 && d.startsWith('55')) return `+55 (${d.slice(2, 4)}) ${d.slice(4, 8)}-${d.slice(8)}`;
    return d || String(t || '');
  }

  function get(k) {
    const r = localStorage.getItem(NS + k);
    if (r === null) return [];
    try {
      const d = JSON.parse(r);
      if (!Array.isArray(d)) throw 0;
      return d;
    } catch (e) {
      throw new Error('Dados corrompidos em "' + k + '". Restaure um backup.');
    }
  }

  function wr(k, d) {
    try {
      localStorage.setItem(NS + k, JSON.stringify(d));
    } catch (e) {
      throw new Error('Não foi possível salvar: armazenamento cheio ou bloqueado.');
    }
  }

  function saveCliente(c, old) {
    const nome = String(c.nome || '').trim();
    const tel = dig(c.telefone);
    if (!nome) throw new Error('Informe o nome do cliente.');
    if (tel.length < 10 || tel.length > 13) throw new Error('Telefone inválido. Use DDD + número.');
    const l = get('clientes');
    const o = old ? dig(old) : null;
    if (l.some(x => x.telefone === tel && x.telefone !== o)) {
      throw new Error('Já existe um cliente cadastrado com este telefone.');
    }
    const n = {
      nome,
      telefone: tel,
      companhia: String(c.companhia || '').trim(),
      pelotao: String(c.pelotao || '').trim()
    };
    const i = o ? l.findIndex(x => x.telefone === o) : -1;
    if (i >= 0) l[i] = n;
    else l.push(n);
    wr('clientes', l);
    return n;
  }

  function delCliente(tel) {
    wr('clientes', get('clientes').filter(x => x.telefone !== dig(tel)));
  }

  function saveProduto(p, old) {
    const nome = String(p.nome || '').trim();
    if (!nome) throw new Error('Informe o nome do produto.');
    const custo = num(p.custo);
    const venda = num(p.venda);
    const est = num(p.estoque);
    if (!(custo >= 0) || !(venda >= 0)) throw new Error('Informe preços de custo e de venda válidos.');
    if (!Number.isInteger(est) || est < 0) throw new Error('O estoque deve ser um número inteiro, 0 ou mais.');
    const l = get('produtos');
    const k = s => String(s || '').toLowerCase();
    if (l.some(x => k(x.nome) === k(nome) && k(x.nome) !== k(old))) {
      throw new Error('Já existe um produto cadastrado com este nome.');
    }
    const n = {
      nome,
      custo: r2(custo),
      venda: r2(venda),
      estoque: est,
      imagem: p.imagem || ''
    };
    const i = old ? l.findIndex(x => k(x.nome) === k(old)) : -1;
    if (i >= 0) l[i] = n;
    else l.push(n);
    wr('produtos', l);
    return n;
  }

  function delProduto(nome) {
    wr('produtos', get('produtos').filter(x => x.nome !== nome));
  }

  const lucro = (c, v, e) => {
    const un = r2(num(v) - num(c));
    const pot = r2(un * num(e));
    return {
      un: Number.isFinite(un) ? un : 0,
      pot: Number.isFinite(pot) ? pot : 0
    };
  };

  function calc(itens, primeiro, hoje) {
    const un = itens.reduce((a, i) => a + i.qtd, 0);
    const orig = r2(itens.reduce((a, i) => a + i.qtd * i.preco, 0));
    const ac = primeiro ? r2(un) : 0;
    const d = hoje || new Date();
    return {
      unidades: un,
      original: orig,
      acrescimo: ac,
      total: r2(orig + ac),
      previsto: primeiro ? iso(new Date(d.getFullYear(), d.getMonth() + 1, 1)) : ''
    };
  }

  function getSalePaid(v) {
    const total = Number(v.total || 0);
    if (typeof v.valorPago === 'number' && Number.isFinite(v.valorPago)) {
      return r2(Math.min(total, Math.max(0, v.valorPago)));
    }
    if (Array.isArray(v.pagamentos)) {
      const sum = v.pagamentos.reduce((acc, p) => acc + Number(p.valor || 0), 0);
      return r2(Math.min(total, Math.max(0, sum)));
    }
    return v.primeiro ? 0 : r2(total);
  }

  function getSalePending(v) {
    const total = r2(Number(v.total || 0));
    return r2(Math.max(0, total - getSalePaid(v)));
  }

  function registrarPagamento(vendaId, valorRaw, dataIso) {
    const valor = num(valorRaw);
    if (!(valor > 0)) throw new Error('Informe um valor de pagamento maior que zero.');
    const vs = get('vendas');
    const idx = vs.findIndex(x => x.id === vendaId);
    if (idx < 0) throw new Error('Venda não encontrada.');
    const v = Object.assign({}, vs[idx]);
    const atualPago = getSalePaid(v);
    const saldo = r2(Math.max(0, Number(v.total || 0) - atualPago));
    if (saldo <= 0) throw new Error('Esta venda já está quitada.');
    if (r2(valor) > saldo) {
      throw new Error('O valor excede o saldo pendente de ' + brl(saldo) + '.');
    }
    const novoPago = r2(atualPago + r2(valor));
    const hist = Array.isArray(v.pagamentos) ? v.pagamentos.slice() : [];
    hist.push({ valor: r2(valor), data: dataIso || iso(new Date()) });
    v.valorPago = novoPago;
    v.pagamentos = hist;
    vs[idx] = v;
    wr('vendas', vs);
    return v;
  }

  function saveSaida(descricaoRaw, valorRaw, dataIso) {
    const descricao = String(descricaoRaw || '').trim();
    const valor = num(valorRaw);
    if (!descricao) throw new Error('Informe a descrição da saída.');
    if (!(valor > 0)) throw new Error('Informe um valor de saída maior que zero.');
    const saidas = get('saidas');
    const item = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      descricao,
      valor: r2(valor),
      data: dataIso || iso(new Date())
    };
    saidas.push(item);
    wr('saidas', saidas);
    return item;
  }

  function delSaida(id) {
    wr('saidas', get('saidas').filter(x => x.id !== id));
  }

  function vender(tel, itens, primeiro, hoje) {
    const cl = get('clientes').find(c => c.telefone === dig(tel));
    if (!cl) throw new Error('Selecione um cliente.');
    if (!itens || !itens.length) throw new Error('O carrinho está vazio.');
    const ps = get('produtos');
    const vs = get('vendas');
    const agg = {};
    itens.forEach(i => {
      agg[i.produto] = (agg[i.produto] || 0) + i.qtd;
    });
    const lin = [];
    for (const n in agg) {
      const p = ps.find(x => x.nome === n);
      const q = agg[n];
      if (!p) throw new Error('Produto não encontrado: ' + n);
      if (!Number.isInteger(q) || q < 1) throw new Error('Quantidade inválida para ' + n + '.');
      if (q > p.estoque) throw new Error('Estoque insuficiente de ' + n + ' (disponível: ' + p.estoque + ').');
      lin.push({ produto: n, qtd: q, preco: p.venda });
    }
    const c = calc(lin, primeiro, hoje);
    const d = hoje || new Date();
    const v = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      cliente: cl.nome,
      telefone: cl.telefone,
      data: iso(d),
      itens: lin,
      original: c.original,
      acrescimo: c.acrescimo,
      total: c.total,
      primeiro: !!primeiro,
      valorPrimeiro: primeiro ? c.total : 0,
      valorPago: primeiro ? 0 : c.total,
      pagamentos: primeiro ? [] : [{ valor: c.total, data: iso(d) }],
      previsto: c.previsto
    };
    wr('produtos', ps.map(p => agg[p.nome] ? Object.assign({}, p, { estoque: p.estoque - agg[p.nome] }) : p));
    try {
      wr('vendas', vs.concat([v]));
    } catch (e) {
      wr('produtos', ps);
      throw e;
    }
    return v;
  }

  function resumoFinanceiro() {
    const v = get('vendas');
    const s = get('saidas');
    const totalVendas = r2(v.reduce((a, x) => a + Number(x.total || 0), 0));
    const totalEntradas = r2(v.reduce((a, x) => a + getSalePaid(x), 0));
    const totalSaidas = r2(s.reduce((a, x) => a + Number(x.valor || 0), 0));
    const totalAReceberDia1 = r2(
      v
        .filter(x => !!x.primeiro)
        .reduce((a, x) => a + getSalePending(x), 0)
    );
    return {
      totalVendas,
      totalEntradas,
      totalSaidas,
      totalAReceberDia1
    };
  }

  function stats() {
    const c = get('clientes');
    const p = get('produtos');
    const fin = resumoFinanceiro();
    return {
      clientes: c.length,
      produtos: p.length,
      unidades: p.reduce((a, x) => a + x.estoque, 0),
      vendas: fin.totalVendas,
      primeiro: fin.totalAReceberDia1
    };
  }

  function verificar() {
    const o = [];
    try {
      const c = get('clientes');
      const p = get('produtos');
      const v = get('vendas');
      if (new Set(c.map(x => x.telefone)).size !== c.length) o.push('Há clientes com telefone repetido.');
      if (new Set(p.map(x => x.nome.toLowerCase())).size !== p.length) o.push('Há produtos com nome repetido.');
      if (p.some(x => !Number.isInteger(x.estoque) || x.estoque < 0)) o.push('Há produto com estoque inválido.');
      if (v.some(x => Math.abs(x.total - (x.original + x.acrescimo)) > 0.005)) o.push('Há venda com total inconsistente.');
    } catch (x) {
      o.push(x.message);
    }
    return o;
  }

  function exportar() {
    return JSON.stringify({
      app: 'vendinha-facil',
      versao: 2,
      exportadoEm: new Date().toISOString(),
      clientes: get('clientes'),
      produtos: get('produtos'),
      vendas: get('vendas'),
      saidas: get('saidas')
    }, null, 2);
  }

  function validar(txt) {
    let d;
    try {
      d = JSON.parse(txt);
    } catch (e) {
      throw new Error('O arquivo não é um JSON válido.');
    }
    if (!d || d.app !== 'vendinha-facil') throw new Error('Este arquivo não é um backup do Vendinha Fácil.');
    const s = x => typeof x === 'string';
    const ok = (a, f) => Array.isArray(a) && a.every(f);
    if (!ok(d.clientes, c => s(c.nome) && c.nome && /^\d{10,13}$/.test(c.telefone) && s(c.companhia) && s(c.pelotao))) {
      throw new Error('Backup com clientes inválidos.');
    }
    if (!ok(d.produtos, p => s(p.nome) && p.nome && p.custo >= 0 && p.venda >= 0 && Number.isInteger(p.estoque) && p.estoque >= 0)) {
      throw new Error('Backup com produtos inválidos.');
    }
    if (!ok(d.vendas, v => s(v.cliente) && v.data && v.total >= 0 && typeof v.primeiro === 'boolean' && v.valorPrimeiro >= 0 && Array.isArray(v.itens))) {
      throw new Error('Backup com vendas inválidas.');
    }
    if (d.saidas !== undefined && !ok(d.saidas, x => s(x.descricao) && Number(x.valor) >= 0 && s(x.data))) {
      throw new Error('Backup com saídas financeiras inválidas.');
    }
    if (
      new Set(d.clientes.map(c => c.telefone)).size !== d.clientes.length ||
      new Set(d.produtos.map(p => p.nome.toLowerCase())).size !== d.produtos.length
    ) {
      throw new Error('Backup com registros duplicados.');
    }
    return d;
  }

  function importar(txt) {
    const d = validar(txt);
    const a = [get('clientes'), get('produtos'), get('vendas'), get('saidas')];
    try {
      wr('clientes', d.clientes);
      wr('produtos', d.produtos);
      wr('vendas', d.vendas);
      if (Array.isArray(d.saidas)) wr('saidas', d.saidas);
    } catch (e) {
      try {
        wr('clientes', a[0]);
        wr('produtos', a[1]);
        wr('vendas', a[2]);
        wr('saidas', a[3]);
      } catch (_) {}
      throw e;
    }
  }

  const ALLOWED_IMG_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
  const ALLOWED_IMG_EXTS = ['.png', '.jpg', '.jpeg', '.webp'];

  function resolveImageMime(file) {
    const mime = String(file && file.type || '').toLowerCase();
    if (ALLOWED_IMG_TYPES.includes(mime)) {
      return mime === 'image/webp' ? 'image/webp' : mime;
    }
    const name = String(file && file.name || '').toLowerCase();
    if (name.endsWith('.png')) return 'image/png';
    if (name.endsWith('.jpg') || name.endsWith('.jpeg')) return 'image/jpeg';
    if (name.endsWith('.webp')) return 'image/webp';
    return null;
  }

  function imgArquivo(f) {
    return new Promise((ok, no) => {
      if (!f) return ok('');
      const outMime = resolveImageMime(f);
      if (!outMime) {
        return no(new Error('Formato não suportado. Use PNG, JPEG, JPG ou WebP.'));
      }
      const extOk = ALLOWED_IMG_EXTS.some(ext => String(f.name || '').toLowerCase().endsWith(ext));
      if (!f.type && !extOk) {
        return no(new Error('Formato não suportado. Use PNG, JPEG, JPG ou WebP.'));
      }
      const u = URL.createObjectURL(f);
      const im = new Image();
      im.onload = () => {
        const s = Math.min(1, 160 / Math.max(im.width, im.height));
        const cv = document.createElement('canvas');
        cv.width = Math.round(im.width * s) || 1;
        cv.height = Math.round(im.height * s) || 1;
        const ctx = cv.getContext('2d');
        if (outMime === 'image/jpeg') {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, cv.width, cv.height);
        }
        ctx.drawImage(im, 0, 0, cv.width, cv.height);
        URL.revokeObjectURL(u);
        try {
          ok(cv.toDataURL(outMime, 0.85));
        } catch (_) {
          ok(cv.toDataURL('image/png'));
        }
      };
      im.onerror = () => {
        URL.revokeObjectURL(u);
        no(new Error('Não foi possível ler a imagem selecionada.'));
      };
      im.src = u;
    });
  }

  const imgPng = imgArquivo;

  function msg(v) {
    const L = ['*Vendinha Fácil*', 'Cliente: ' + v.cliente, 'Data: ' + br(v.data), ''];
    v.itens.forEach(i => L.push(i.qtd + 'x ' + i.produto + ' - ' + brl(i.qtd * i.preco)));
    L.push('', 'Valor original: ' + brl(v.original));
    if (v.primeiro) L.push('Acréscimo (pagar dia primeiro): ' + brl(v.acrescimo));
    L.push('*Valor final: ' + brl(v.total) + '*');
    if (v.primeiro) L.push('Pagamento previsto: ' + br(v.previsto));
    return L.join('\n');
  }

  const waNum = t => {
    const d = dig(t);
    return d.length <= 11 ? '55' + d : d;
  };
  const waUrl = v => 'https://wa.me/' + waNum(v.telefone) + '?text=' + encodeURIComponent(msg(v));

  const VF = {
    ns: x => { if (x) NS = x; return NS; },
    get, saveCliente, delCliente, saveProduto, delProduto,
    lucro, calc, vender, stats, verificar,
    getSalePaid, getSalePending, registrarPagamento,
    saveSaida, delSaida, resumoFinanceiro,
    exportar, validar, importar, imgPng, imgArquivo, parseBRL, fmtMoneyInput,
    msg, waUrl, waNum, brl, br, iso, dig, fmtTel
  };

  if (typeof module !== 'undefined') module.exports = VF;
  else g.VF = VF;
})(this);
