---
version: alpha
name: Archival Charcoal
description: Sistema escuro editorial para barbearia clássica em Copacabana, RJ.
colors:
  primary: "#ECE7DD"
  on-primary: "#111110"
  background: "#111110"
  surface: "#1F1E1B"
  surface-alt: "#181715"
  on-surface: "#ECE7DD"
  on-surface-variant: "#BDB6A9"
  muted: "#948D81"
  outline: "#2E2C27"
  accent: "#C97E4D"
  on-accent: "#111110"
  whatsapp: "#1E7345"
  whatsapp-hover: "#175C36"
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
  slip-panel:
    backgroundColor: "{colors.surface}"
    borderColor: "{colors.outline}"
    rounded: "{rounded.control}"
---

# Design System: Barbearia Nobre (Archival Charcoal)

Variação escura do mesmo esqueleto editorial raiz, demonstrando troca completa de atmosfera apenas por `DESIGN.md`.

## Overview

Carvão quente (nunca preto puro `#000000`), tipografia marfim e acento único em terracota seca remetendo a couro, madeira e ofício clássico de barbearia.

## Colors

- **Archival Charcoal (`#111110`):** Fundo principal.
- **Deep Umber Band (`#181715`):** Alternância tonal nas seções de reserva e dúvidas.
- **Smoked Surface (`#1F1E1B`):** Ficha de resumo do pedido e botões de opção.
- **Parchment Ivory (`#ECE7DD`):** Texto principal e estados ativos.
- **Dry Terracotta (`#C97E4D`):** Acento sutil no itálico da manchete principal.
- **Grounded WhatsApp (`#1E7345` / `#175C36`):** Botões de reserva direta.

## Typography

Mesma trinca `Instrument Serif` + `Hanken Grotesk` + `IBM Plex Mono`, provando que a mudança de clima depende da paleta e do conteúdo — não de trocar fontes a esmo.

## Layout

Estrutura idêntica à raiz, colapsando para coluna única abaixo de `768px` com preços e durações alinhados em monoespaçada tabular.

## Elevation & Depth

Plano e sóbrio, com divisórias finas `#2E2C27` sem sombras ou brilhos externos.

## Shapes

Arestas de `2px` nas fotos e `3px` nos controles.

## Motion & Micro-interaction

`150ms` rápido e `280ms` padrão na curva `cubic-bezier(0.22, 1, 0.36, 1)`.

## Voice & Content Strategy

Curto, direto e de bairro — foco em horário respeitado, preço claro e reserva rápida no WhatsApp.

## Components

Mesmo conjunto de componentes da raiz, com suporte limpo a placeholders pontilhados enquanto fotos reais não são enviadas.

## Do's and Don'ts

- **Do:** Manter contraste alto em fundos escuros e números tabulares nos preços.
- **Don't:** Não usar preto puro `#000000`, brilho neon laranja nem excesso de adornos vintage.
