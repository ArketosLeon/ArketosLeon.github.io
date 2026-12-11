# Histórico de correções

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
