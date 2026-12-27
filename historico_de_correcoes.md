# Histórico de correções

## 2.0.4 - 2026-12-27
**Problema:** a página citava menos dados do que o Google informa coletar.
**Causa:** texto feito antes das respostas de privacidade da App Store.
**Solução:** incluir localização aproximada, toques, desempenho e falhas.
**Arquivos:** `leon-biblia/privacidade.html`, `VERSION`.
**Impacto:** só site estático.

## 2.0.3 - 2026-12-22
**Problema:** privacidade e termos do Leon Bíblia não batiam com o app.
**Causa:** o limite da IA passou para o servidor depois da publicação das páginas.
**Solução:** textos atualizados e e-mail de contato igual ao das outras páginas.
**Arquivos:** `leon-biblia/privacidade.html`, `leon-biblia/termos.html`, `VERSION`.
**Impacto:** só site estático; exigido pela revisão da Apple.

## 2.0.2 - 2026-12-10
**Problema:** botão do topo mostrava "Demo nstração grátis".
**Causa:** a palavra foi partida em "Demo" + span "nstração" dentro de um botão flex com `gap:8px`; o gap virou espaço no meio da palavra.
**Solução:** dois rótulos inteiros ("Demonstração grátis" no computador, "Demo grátis" no celular), alternados por CSS.
**Arquivos:** `index.html`, `site.css`, `VERSION`.
**Impacto:** só site estático.

## 2.0.1 - 2026-12-10
**Problema:** seção sobre o fundador pouco executiva.
**Causa:** texto institucional curto, sem posicionamento pessoal.
**Solução:** perfil de CEO com cartão, citação, bio e pilares.
**Arquivos:** `index.html`, `site.css`, `VERSION`.
**Impacto:** só site estático. Servidor, Android e iOS sem impacto.

## 2.0.0 - 2026-12-10
**Problema:** o site comunicava muitas promessas ao mesmo tempo, tinha FAQ vazio, números de exemplo sem aviso, simulador sem premissas e vários CTAs diferentes.
**Causa:** conteúdo cresceu por acréscimo, sem uma narrativa única.
**Solução:** nova página em 9 seções na ordem dor → perda → visão → como funciona → soluções → planos → confiança → dúvidas → contato.
**Arquivos:** `index.html` (reescrito), `site.css` (novo), `site.js` (novo; reaproveita telemetria e formulário do `app.js`).
**Impacto:** apenas site estático (GitHub Pages). Servidor (funções `lead` e `evento` do Supabase) sem alteração: mesmos campos `f-nome`, `f-neg`, `f-tel`, `f-tipo`, `f-plano`, `f-site`. Android/iOS: sem impacto.
