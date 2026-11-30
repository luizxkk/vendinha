# Contrato da API — Vendinha Fácil (Make)

- **Endpoint:** Único Custom Webhook configurado em `js/config.js`.
- **Método:** `POST`
- **Content-Type:** `application/x-www-form-urlencoded;charset=UTF-8`
- **Roteamento:** Campo obrigatório `acao`.

## Operações Suportadas

1. `clientes_create`: `acao`, `nome`, `telefone`, `companhia`, `pelotao`
2. `clientes_read`: `acao`
3. `clientes_update`: `acao`, `telefone` (chave única), `nome`, `companhia`, `pelotao`
4. `clientes_delete`: `acao`, `telefone`
5. `produtos_create`: `acao`, `nome_produto`, `preco_custo`, `preco_venda`, `estoque_atual`, `imagem`
6. `produtos_read`: `acao`
7. `produtos_update`: `acao`, `nome_produto_original`, `nome_produto`, `preco_custo`, `preco_venda`, `estoque_atual`, `imagem`
8. `produtos_delete`: `acao`, `nome_produto`
9. `vendas_registrar`: `acao`, `cliente`, `data_venda`, `valor_total`, `pagar_dia_primeiro` (`sim` ou `nao`), `valor_dia_primeiro`
10. `vendas_read`: `acao`

## Formato de Resposta Esperado

```json
{
  "sucesso": true,
  "mensagem": "Operação realizada com sucesso",
  "dados": []
}
```
