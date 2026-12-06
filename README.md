# Vendinha Fácil (MVP — Sistematização 02)

Aplicativo web progressivo (PWA) desenvolvido para pequenos vendedores gerenciarem seus clientes, estoque e vendas diretamente pelo navegador, com envio rápido de comprovante via WhatsApp.

## Características Principais
- **100% Local e Offline-first**: Sem tela de login, sem servidores externos, sem webhooks/Make e sem serviços pagos. Os dados são persistidos no **LocalStorage** do navegador deste aparelho.
- **Gestão de Clientes**: Cadastro, busca instantânea, edição, exclusão e atalho direto para conversa no WhatsApp (chave única: telefone).
- **Estoque e Produtos**: Controle de preço de custo, preço de venda, estoque atual, cálculo automático de lucro bruto unitário e potencial, formatação monetária BRL automática e upload opcional de imagem (PNG, JPEG, JPG ou WebP) com redimensionamento automático.
- **Carrinho e "Pagar dia primeiro?"**: Adição de múltiplos produtos com validação de estoque, legenda dinâmica de disponibilidade, opção de acréscimo automático de **R$ 1,00 por unidade** para pagamento no 1º dia do mês seguinte e geração de comprovante formatado para WhatsApp.
- **Histórico e Resumo Financeiro**: Acompanhamento das vendas realizadas, pagamentos parciais, entradas recebidas, saídas financeiras e saldo a receber no dia 1º.
- **Backup em JSON**: Exportação e importação validada com confirmação antes de substituir registros locais.
- **Central de Testes**: Página `testes.html` com bateria automatizada em namespace isolado (`vft_`).
