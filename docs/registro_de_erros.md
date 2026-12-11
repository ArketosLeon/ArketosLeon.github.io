# Registro de erros

| Data | Onde | Mensagem / sintoma | Causa real | Solução | Versão | Status |
|---|---|---|---|---|---|---|
| 2026-12-10 | site.css, seção #visao (celular 390px) | Painel do dono estourava a largura da tela | Itens de grid sem `min-width:0` e barras com coluna fixa de 9.5em | `min-width:0` nos filhos do grid e colunas menores no celular | 2.0.0 | resolvido |
| 2026-12-10 | site.js, seletor de segmento | Título gerado "Na salão e estética" (concordância errada) | Prefixo "Na" fixo para todos os segmentos | Prefixo próprio por segmento (campo `p`) | 2.0.0 | resolvido |
| 2026-12-10 | index.html, cabeçalho (celular) | Botão e marca quebravam em duas linhas | Texto longo sem `nowrap` | Rótulo curto "Demo grátis" no celular e `white-space:nowrap` | 2.0.0 | resolvido |
| 2026-12-10 | index.html, botão do cabeçalho (computador) | Texto "Demo nstração grátis" | Palavra partida em dois itens de um botão flex com `gap`, que inseriu espaço | Dois rótulos completos alternados por CSS | 2.0.2 | resolvido |
