---
version: alpha
name: Editorial Local B2B
description: Sistema de design editorial, sem CRUD e orientado a WhatsApp para pequenos negócios locais.
colors:
  primary: "#161614"
  on-primary: "#F4F2EC"
  background: "#F4F2EC"
  surface: "#FAF8F4"
  surface-alt: "#EAE6DC"
  on-surface: "#161614"
  on-surface-variant: "#4B4942"
  muted: "#6B685F"
  outline: "#D3CEC1"
  accent: "#2C3A34"
  on-accent: "#F4F2EC"
  whatsapp: "#1B6B40"
  whatsapp-hover: "#145432"
  on-whatsapp: "#FFFFFF"
typography:
  display-lg:
    fontFamily: Instrument Serif
    fontSize: 82px
    fontWeight: 400
    lineHeight: 0.97
    letterSpacing: -0.028em
  headline-lg:
    fontFamily: Instrument Serif
    fontSize: 48px
    fontWeight: 400
    lineHeight: 1.06
    letterSpacing: -0.02em
  body-md:
    fontFamily: Hanken Grotesk
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.58
  label-mono:
    fontFamily: IBM Plex Mono
    fontSize: 12px
    fontWeight: 400
    lineHeight: 1.4
    letterSpacing: 0.06em
rounded:
  none: 0px
  photo: 2px
  control: 3px
spacing:
  unit: 8px
  container-max: 1200px
  band-desktop: 80px
  band-mobile: 48px
motion:
  fast:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.22, 1, 0.36, 1)
  standard:
    duration: 280ms
    delay: 0ms
    timingFunction: cubic-bezier(0.22, 1, 0.36, 1)
components:
  button-whatsapp:
    backgroundColor: "{colors.whatsapp}"
    textColor: "{colors.on-whatsapp}"
    rounded: "{rounded.control}"
    height: 46px
  option-selected:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.control}"
  slip-panel:
    backgroundColor: "{colors.surface}"
    borderColor: "{colors.outline}"
    rounded: "{rounded.control}"
---

# Design System: Editorial Local B2B

Fonte única de verdade visual para todos os sites estáticos gerados em `b2b-sites`. Cada cliente sobrescreve apenas os tokens que mudam a identidade (normalmente em `clients/<slug>/DESIGN.md`), enquanto `config.json` guarda exclusivamente conteúdo e dados do negócio.

## Overview

A estética é inspirada em **publicações impressas e arquitetura editorial**: calma, legível, sem ruído visual e construída para pequenos estabelecimentos locais onde confiança e contato rápido valem mais do que efeitos decorativos.

- **Densidade:** Equilibrada para leitura rápida no celular (4/10).
- **Assimetria:** Grids desalinhados intencionais no topo (1.32fr / 0.68fr) e no manifesto (0.36fr / 0.64fr).
- **Movimento:** Contido e tátil (3/10), respeitando sempre `prefers-reduced-motion`.

## Colors

A paleta base separa papel neutro, texto de alto contraste e um único verde funcional reservado à ação de WhatsApp:

- **Graphite Ink (`#161614`):** Texto principal, estados ativos e ênfase tipográfica (nunca preto puro `#000000`).
- **Warm Mineral Paper (`#F4F2EC`):** Fundo principal da página.
- **Alabaster Surface (`#FAF8F4`):** Superfície limpa da ficha de pré-agendamento e botões de opção.
- **Stone Band (`#EAE6DC`):** Faixa tonal alternada para quebrar o ritmo sem depender de caixas ou sombras.
- **Stone Soft (`#4B4942`)** e **Muted Umber (`#6B685F`):** Texto secundário e metadados em monoespaçada.
- **Hairline Rule (`#D3CEC1`):** Linhas divisórias de 1px que substituem cartões arredondados.
- **Slate Accent (`#2C3A34`):** Ênfase sutil de marca no itálico da manchete principal.
- **Grounded WhatsApp (`#1B6B40` / hover `#145432`):** Cor funcional única reservada exclusivamente aos botões de abertura de conversa no WhatsApp.

Todos os pares críticos de contraste são validados automaticamente no build (`WCAG AA ≥ 4.5:1`).

## Typography

Três vozes tipográficas claras, com carregamento otimizado via Google Fonts gerado a partir dos tokens YAML:

- **Display (`Instrument Serif`, 400):** Títulos editoriais com `letter-spacing` negativo e itálico intencional em uma palavra-chave da manchete.
- **Body (`Hanken Grotesk`, 400/500/600):** Corpo de texto limpo, leitura relaxada (`line-height: 1.58`) e largura máxima confortável (`≤ 58ch`).
- **Mono (`IBM Plex Mono`, 400/500):** Índices (`01–06`), durações, preços, horários com `tabular-nums`, legendas de foto e rótulos de seção.

## Layout

Arquitetura CSS Grid-first com contenção máxima de `1200px` e margens laterais responsivas:

- Hero assimétrico em 2 colunas alinhadas pela base, seguido por fotografia horizontal `16:9` limpa de ponta a ponta.
- Manifesto em grade `30% / 70%` separada por filetes finos.
- Índice de serviços em linhas horizontais (`border-bottom: 1px`), nunca em grade de 3 cartões iguais.
- Seção de história com duas fotografias em células independentes, zero sobreposição.
- Colapso estrito para coluna única abaixo de `768px`, zero scroll horizontal (`overflow: 0`) e barra fixa inferior no celular (`Mapa` + `WhatsApp`).

## Elevation & Depth

Sistema **estritamente plano (flat)**. Hierarquia nasce de escala tipográfica, faixas tonais (`background` vs `surface-alt`) e divisórias de `1px solid`, nunca de sombras projetadas, brilho neon ou glassmorphism exagerado.

## Shapes

Cantos arquitetônicos discretos em todo o sistema:

- **Fotografias:** `2px` (`rounded.photo`), arestas limpas.
- **Botões, inputs e ficha de envio:** `3px` (`rounded.control`), sem pílulas `999px`.

## Motion & Micro-interaction

Transições curtas com curva desacelerada `cubic-bezier(0.22, 1, 0.36, 1)`:

- **`fast` (`150ms`):** Cor de link, hover de linha de serviço, seleção de chips e empurrão tátil no `:active` dos botões (`translateY(1px)`).
- **`standard` (`280ms`):** Abertura/fechamento suave do acordeão nativo `<details>` via `::details-content` e `transition-behavior: allow-discrete`.
- Animações restritas a `transform`, `opacity`, `color`, `background-color` e `border-color`, desabilitadas sob `prefers-reduced-motion: reduce`.

## Voice & Content Strategy

Escreva como um estabelecimento real do bairro: direto, calmo e concreto.

- Evite jargão de SaaS/LLM (*"sem fricção"*, *"0 burocracia"*, *"Esqueça a correria"*, *"experiência impecável"*, excesso de travessões `—`).
- Prefira fatos práticos: duração, endereço, referência de transporte, horário real e como funciona a resposta no WhatsApp.

## Components

- **Wordmark:** Nome tipográfico puro + bairro discreto em monoespaçada (sem monograma circular).
- **Primary WhatsApp Button (`button-whatsapp`):** Retangular (`3px`), altura mínima `46px` (alvo de toque ≥ `44px`), seta `↗` simples.
- **Service Index Row:** `01` (mono) + título (`Instrument Serif`) + descrição curta + meta (mono) + link `Agendar ↗` direto para `https://wa.me/...`.
- **Pre-Scheduling Slip (`slip-panel`):** Ficha plana de `1px` sem mockup falso de celular; atualiza prévia e URL `wa.me` ao vivo no cliente.
- **Unobstructed Photos:** Sempre com `width`/`height` explícitos, `fetchpriority="high"` apenas no hero e `loading="lazy"` nas fotos abaixo da dobra, legenda fora da imagem.
- **FAQ Accordion:** `<details>/<summary>` nativo com linhas de `1px`, `aria-labelledby` na seção e nenhum heading dentro de `<summary>`.

## Do's and Don'ts

**Do:**
- Usar `DESIGN.md` como fonte única de tokens visuais e validar contraste `WCAG AA ≥ 4.5:1` no build.
- Manter fotos 100% livres de badges, textos flutuantes ou pontos pulsando.
- Manter todas as interações reais e sem backend (WhatsApp `wa.me`, fuso `America/Sao_Paulo`, foco `:focus-visible`).

**Don't:**
- Não usar `Inter`, `Roboto`, `Plus Jakarta Sans` nem preto puro `#000000`.
- Não empilhar cartões arredondados (`card-itis`), sombras difusas ou pílulas `999px`.
- Não inventar métricas falsas (`99.9%`, `0 burocracia`), selos `LABEL // 2026`, emojis ou banners escuros arredondados antes do rodapé.
- Não usar fotos sobrepostas em recorte nem mockups falsos de WhatsApp.
