---
version: alpha
name: Atmospheric Glass
description: Sistema Glassmorphism luminoso e sereno para estúdio de pilates, massoterapia e recuperação corporal em Ipanema, RJ.
colors:
  surface: "#0b1326"
  surface-dim: "#0b1326"
  surface-bright: "#31394d"
  surface-container-lowest: "#060e20"
  surface-container-low: "#131b2e"
  surface-container: "#171f33"
  surface-container-high: "#222a3d"
  surface-container-highest: "#2d3449"
  on-surface: "#dae2fd"
  on-surface-variant: "#c4c7c8"
  inverse-surface: "#dae2fd"
  inverse-on-surface: "#283044"
  outline: "#8e9192"
  outline-variant: "#444748"
  primary: "#ffffff"
  on-primary: "#1a1c1c"
  primary-fixed-dim: "#c6c6c7"
  secondary: "#adc9eb"
  on-secondary: "#14324e"
  secondary-container: "#304b68"
  background: "#0b1326"
  on-background: "#dae2fd"
typography:
  display-lg:
    fontFamily: Inter
    fontSize: 64px
    fontWeight: "700"
    lineHeight: 1.05
    letterSpacing: -0.04em
  headline-lg:
    fontFamily: Inter
    fontSize: 32px
    fontWeight: "600"
    lineHeight: 1.2
    letterSpacing: -0.02em
  headline-md:
    fontFamily: Inter
    fontSize: 22px
    fontWeight: "500"
    lineHeight: 1.32
  body-lg:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: "400"
    lineHeight: 1.56
  body-md:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: "400"
    lineHeight: 1.5
  label-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: "600"
    lineHeight: 1.35
    letterSpacing: 0.05em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  unit: 8px
  container-padding: 24px
  card-gap: 16px
  section-margin: 40px
  glass-padding: 20px
components:
  glass-card-standard:
    backgroundColor: rgba(255, 255, 255, 0.1)
    textColor: "{colors.primary}"
    rounded: "{rounded.lg}"
    padding: "{spacing.glass-padding}"
  glass-card-elevated:
    backgroundColor: rgba(255, 255, 255, 0.16)
    textColor: "{colors.primary}"
    rounded: "{rounded.xl}"
    padding: "{spacing.glass-padding}"
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.xl}"
    height: 48px
    padding: 0 24px
  button-ghost:
    backgroundColor: rgba(255, 255, 255, 0.08)
    textColor: "{colors.primary}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.xl}"
  input-field:
    backgroundColor: rgba(255, 255, 255, 0.1)
    textColor: "{colors.primary}"
    typography: "{typography.body-md}"
    rounded: "{rounded.xl}"
    padding: 20px
    height: 48px
---

# Design System: Aura Studio (Atmospheric Glass)

Adaptado de `examples/atmospheric-glass/DESIGN.md` para estúdio local de pilates, massoterapia e recuperação corporal em Ipanema, RJ. Mobile-first, sem backend e com agendamento direto pelo WhatsApp.

## Brand & Style

Estética Glassmorphism luminosa e calma: fundo atmosférico fixo com gradientes radiais profundos (azul `#1E3A8A`, roxo `#7E22CE` e rosa suave `#DB2777` sobre base `#0B1326`) e grão sutil, sustentando lentes translúcidas com `backdrop-filter` e borda de refração `1px` em branco suave.

## Colors & Contrast

- **Primary Canvas:** `#0B1326` com camadas radiais calibradas para manter energia cromática sem prejudicar contraste WCAG AA em texto real renderizado.
- **Text:** `#FFFFFF` para títulos/métricas e `#DAE2FD` / `#C4C7C8` para corpo e rótulos secundários.
- **Primary Action:** Botão sólido branco (`#FFFFFF` com texto `#1A1C1C`) garantindo leitura imediata sobre qualquer região do fundo.

## Elevation & Depth

- **Level 1 (Canvas):** Gradiente estático (zero animação contínua >5s, garantindo 60fps no mobile e respeito à WCAG 2.2.2) + textura SVG de grão (`0.035`).
- **Level 2 (Standard Glass):** `backdrop-filter: blur(20px)`, `rgba(255, 255, 255, 0.10)`, borda `1px solid rgba(255, 255, 255, 0.20)` e brilho interno superior/esquerdo.
- **Level 3 (Elevated & Modal):** `backdrop-filter: blur(40px)`, superfície translúcida reforçada e sombra difusa `0 8px 32px rgba(0, 0, 0, 0.18)`.
