---
version: alpha
name: Mineral Editorial
description: Sistema claro editorial para clínica odontológica e estética em Botafogo, RJ.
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

# Design System: Clínica Lumina (Mineral Editorial)

Derivado de `@../../DESIGN.md`, calibrado para transmitir calma clínica, luz natural e atendimento sem pressa.

## Overview

Superfície clara em tom mineral de papel, tipografia editorial de alto respiro e fotografias naturais de travertino, madeira clara e iluminação da manhã. Sem aparência hospitalar fria nem ostentação artificial de luxo.

## Colors

- **Warm Mineral Paper (`#F4F2EC`):** Fundo geral com calor sutil que acompanha a fotografia da recepção.
- **Stone Band (`#EAE6DC`):** Alternância tonal nas seções de pré-agendamento e dúvidas.
- **Alabaster Surface (`#FAF8F4`):** Interior da ficha de envio e botões de seleção.
- **Graphite Ink (`#161614`):** Texto principal e estados ativos.
- **Deep Slate Green (`#2C3A34`):** Ênfase sutil no itálico da manchete principal.
- **Grounded WhatsApp (`#1B6B40` / `#145432`):** Ação principal de agendamento direto.

## Typography

`Instrument Serif` (títulos com itálico em *"naturalidade."*), `Hanken Grotesk` (corpo) e `IBM Plex Mono` (índices `01–06`, durações, horários e legendas).

## Layout

Hero assimétrico seguido pela foto panorâmica `16:9` da recepção sem overlays; duas fotos clínicas distintas e sem sobreposição na seção *A clínica*.

## Elevation & Depth

Plano e arquitetônico, apoiado em linhas finas `#D3CEC1` e contraste tonal entre faixas.

## Shapes

Arestas limpas de `2px` em fotos e `3px` em controles.

## Motion & Micro-interaction

Curva suave `cubic-bezier(0.22, 1, 0.36, 1)` em `150ms` (interações rápidas) e `280ms` (acordeão de dúvidas).

## Voice & Content Strategy

Tom acolhedor, direto e sem exageros estéticos; explica tempo de consulta, reembolso e estacionamento com clareza.

## Components

Herda integralmente os componentes do sistema raiz (`button-whatsapp`, `slip-panel`, índice horizontal `01–06`, acordeão `<details>`).

## Do's and Don'ts

- **Do:** Preservar luz natural e respiro amplo ao redor da fotografia clínica.
- **Don't:** Não usar verde neon, dourado brilhante, selos sobre fotos ou caixas arredondadas de clínica genérica.
