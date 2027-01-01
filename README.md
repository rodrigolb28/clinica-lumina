# B2B Sites — Esqueleto Responsivo Sem CRUD (Foco em WhatsApp)

Modelo reutilizável de site local **rápido, mobile-first e sem banco de dados** (zero CRUD, zero manutenção), feito para converter visitantes diretamente em conversas prontas no **WhatsApp** do dono do estabelecimento.

## Por que essa infraestrutura?

Para pequenos negócios locais (clínicas, barbearias, oficinas, pet shops, salões, escritórios, restaurantes), a melhor stack é **100% estática + CDN global**:

- **Hospedagem principal recomendada:** **Cloudflare Workers Static Assets** — plano gratuito generoso, CDN global com SSL automático, suporte a domínio `.com.br` do cliente e zero servidor para cair ou atualizar.
- **Alternativa igualmente grátis:** **GitHub Pages** (basta publicar a pasta `dist/<cliente>`).
- **Zero CRUD / Zero backend:** sem banco, sem painel administrativo vulnerável, sem senha pra cliente esquecer, sem custo mensal de servidor.
- **Conversão inteligente:** o visitante escolhe **serviço + período + nome** e vê a prévia exata da mensagem antes de abrir o `https://wa.me/...` já preenchido.

## Estrutura do projeto

```text
b2b-sites/
├── DESIGN.md            # Sistema de design raiz (spec DESIGN.md + tokens YAML + anti-slop)
├── templates/           # Esqueleto único (HTML5 + CSS por linhas/hairline + JS < 4 KB)
│   ├── index.html
│   ├── styles.css
│   └── app.js
├── clients/             # 1 pasta por cliente/demo (DESIGN.md visual + config.json conteúdo + fotos)
│   ├── clinica-lumina/  # Demo 1: Mineral Editorial (tema claro)
│   └── barbearia-nobre/ # Demo 2: Archival Charcoal (tema escuro)
├── scripts/
│   ├── design-md.mjs    # Parser YAML + resolvedor {ref} + check WCAG AA 4.5:1
│   └── build.mjs        # Gerador zero-dependência (Node.js puro)
├── cloudflare.config.ts # Config pronto para Cloudflare Workers Static Assets (`cf`)
├── docs/                # Publicação GitHub Pages (main /docs)
└── dist/                # Saída estática compilada
```

## Como adaptar para um novo estabelecimento (5 minutos)

1. Copie uma pasta existente:
   ```bash
   cp -r clients/clinica-lumina clients/nome-do-cliente
   ```
2. Edite `clients/nome-do-cliente/DESIGN.md` (opcional, se quiser paleta/fontes/motion próprios — o build valida contraste `WCAG AA ≥ 4.5:1` automaticamente).
3. Edite `clients/nome-do-cliente/config.json` (apenas dados e texto do negócio):
   - Nome, endereço, horários, link do Google Maps e **número real do WhatsApp** (`55DD9XXXXXXXX`).
   - Serviços, opções da ficha de envio, depoimentos e perguntas frequentes.
4. Troque as imagens em `clients/nome-do-cliente/assets/`.
5. Gere o site:
   ```bash
   node scripts/build.mjs nome-do-cliente
   ```
   *(Ou `node scripts/build.mjs --all` para gerar todos.)*

## Como testar localmente

```bash
python3 -m http.server 8080 --directory dist/clinica-lumina
```
Abra `http://localhost:8080`.

## Como publicar grátis (Cloudflare Workers Static Assets)

Com o CLI oficial `cf` instalado e autenticado (`npm i -g cf && cf auth login`):

```bash
cf deploy
```

*(O arquivo `cloudflare.config.ts` já aponta para `dist/clinica-lumina` com `observability` e `traces` ativados. Para publicar outro cliente, troque o `directory` ou crie um deploy por projeto.)*
