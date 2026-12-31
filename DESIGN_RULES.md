# Regras Anti-Slop de Design (B2B Sites)

Guia curto para adaptar o esqueleto a novos clientes sem cair nos vícios visuais típicos de sites gerados por IA.

## O que é proibido por padrão
1. **Card-itis / bento-box em tudo:** não encapsule cada serviço, depoimento, dúvida ou endereço em cartões arredondados com sombra. Use **linhas horizontais/verticais de 1px** (`border: 1px solid var(--line)`), alinhamento à esquerda e espaço negativo.
2. **Repetição mecânica de seção (`Eyebrow + H2 + Lead`):** alterne ritmo visual entre as seções (hero assimétrico + foto limpa full-width → faixa manifesto 30/70 → índice tabular → ficha de pré-agendamento → história em 2 colunas → citações sem borda → FAQ em acordeão de linha → rodapé de contato/horários).
3. **Ornamentos falsos de SaaS / "luxo de IA":**
   - Nada de monograma circular genérico no header — use wordmark tipográfico puro.
   - Nada de selos/cards flutuando em cima de fotos nem pontos pulsando ("online agora").
   - Nada de foto sobrepondo foto em ângulo/recorte flutuante.
   - Nada de mockup falso de celular/app de WhatsApp com sombra pesada.
   - Nada de faixa de KPIs de vaidade (`100%`, `0 burocracia`, `+1.200`) ou seção genérica `01 / 02 / 03 Como funciona`.
   - Nada de estrelas amarelas repetidas nem banner gigante arredondado antes do rodapé.
4. **Pílulas e sombras em excesso:** evite `border-radius: 999px` em botões e chips. Prefira cantos arquitetônicos discretos (`2px`–`4px`) e superfícies planas.
5. **Tipografia e paletas batidas:** evite `Inter` + `Plus Jakarta Sans` + roxo/azul ou a tríade "creme + verde floresta + dourado" repetida por inércia. Aqui usamos **`Instrument Serif`** (com itálico intencional) + **`Hanken Grotesk`** + **`IBM Plex Mono`** (tabular para horários, índices e preços).
6. **Texto com cara de LLM:** corte frases como *"Esqueça a correria"*, *"sem fricção"*, *"0 burocracia"*, *"experiência impecável"* e excesso de travessões (`—`). Escreva curto, direto e concreto, como um estabelecimento real do bairro.

## O que sempre manter
- Hierarquia tipográfica clara e contraste mínimo WCAG AA (`≥ 4,5:1`).
- Fotos **100% limpas**, sem texto ou badge colado em cima, com legenda discreta fora da imagem.
- Foco real em conversão para WhatsApp: link direto em cada linha de serviço, **ficha de pré-agendamento** sem CRUD e barra fixa simples no celular (`Mapa` + `WhatsApp`).
- Imagens com `width` e `height` explícitos (`zero CLS`), `overflow: 0` em `390px` e `1440px`.
