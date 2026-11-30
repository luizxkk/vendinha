# Vendinha Fácil

Aplicativo web mobile-first (PWA) para controle simples de **Clientes**, **Produtos**, **Vendas** e **Pagamento no dia primeiro**, integrado via **Custom Webhook do Make** ao Google Sheets.

## Estrutura do Repositório (pronta para GitHub Pages)

- `index.html` — Aplicativo principal (Painel Geral, Clientes, Produtos, Nova Venda e Histórico).
- `testes.html` — Central de testes integrada para configurar a URL do Webhook e validar as 10 operações do Make.
- `css/styles.css` — Estilização responsiva mobile-first.
- `js/config.js` — Configuração centralizada (lê a URL salva no navegador via `localStorage`).
- `js/utils.js` — Formatação de moeda, datas, telefones e validação de URL PNG.
- `js/api.js` — Cliente HTTP (`POST application/x-www-form-urlencoded`).
- `js/app.js` — Regras de negócio, carrinho, cálculo de acréscimo no dia 1º e baixa de estoque.
- `js/testes.js` — Lógica da central de testes e checklist manual.
- `manifest.json` e `sw.js` — Configuração PWA com caminhos relativos compatíveis com subdiretórios do GitHub Pages.
- `.nojekyll` e `.gitignore` — Arquivos de suporte para publicação limpa no GitHub.
- `make-e-planilhas/` — Blueprint corrigido do Make (`Vendinha_Facil_API_Unificada_CORRIGIDO.json`) e modelos CSV das abas do Google Sheets.

## Como publicar no GitHub e GitHub Pages

1. Extraia o conteúdo deste ZIP e envie todos os arquivos diretamente para a **raiz** do seu repositório no GitHub (branch `main`).
2. No repositório do GitHub, acesse **Settings > Pages**.
3. Em **Build and deployment > Source**, escolha **Deploy from a branch**, selecione `main` e `/ (root)`, e clique em **Save**.
4. Após publicar, abra `https://<seu-usuario>.github.io/<seu-repositorio>/testes.html`, cole a URL do seu **Custom Webhook** do Make e clique em **Salvar URL no navegador**.
