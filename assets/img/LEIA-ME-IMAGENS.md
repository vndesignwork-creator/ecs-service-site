# Como adicionar imagens reais ao site

Basta **copiar o ficheiro para a pasta certa com o nome indicado**. Não é preciso mexer no HTML nem no CSS.

- Se o ficheiro existir, a foto aparece automaticamente com o tratamento visual do site: tom escuro, cor da marca, grão subtil, parallax e cor total ao passar o rato.
- Se o ficheiro não existir, continua a aparecer a ilustração animada. O design nunca fica "partido".

## Fotografias — `assets/img/fotos/`

| Ficheiro | Onde aparece | Conteúdo sugerido |
|---|---|---|
| `oficina.jpg` | Início, secção "Quem somos" | Técnico na bancada a reparar uma placa |
| `loja.jpg` | Empresa, secção "Desde 1977" | Fachada ou interior da loja em Alfornelos |
| `instalacao.jpg` | Serviços, "Instalação" | Instalação de TV em casa de um cliente |
| `monitores-profissionais.jpg` | Serviços, "Monitores profissionais" | Videowall ou sinalética digital instalada |
| `eventos.jpg` | Serviços, "Eventos" | Ecrãs montados num evento |
| `producao-a-medida.webp` | Serviços, "Produção à medida" | Suporte ECS, recortado com fundo transparente |
| `reparacao.jpg` | Serviços, "Reparação" | Trabalho numa placa |
| `galeria-1.jpg` … `galeria-3.jpg` | Empresa, "Na oficina" | Fotos da oficina, formato vertical 4:5 |

**Especificações**
- Formato JPG (ou WebP), largura de **1600 px**, qualidade ~80 %, até ~300 KB.
- Proporção: **4:3** (Início e Empresa) e **16:9** (Serviços). Outras proporções são recortadas ao centro automaticamente.
- Funcionam bem fotos claras ou escuras, porque o tratamento uniformiza o aspeto. Evite fotos com texto importante junto às margens.

## Fotos de produto recortadas

A secção **Venda** usa uma foto real de componentes (PNG/WebP com fundo transparente) de `assets/img/hero/`, que flutuam sobre a grelha.

Para usar outro produto, coloque um PNG/WebP transparente e altere o caminho em `SERVICE_PHOTOS` no gerador. Também pode trocar diretamente o `src` em `servicos.html`.

## Logótipos de parceiros — `assets/img/parceiros/`

Atualmente: `samsung.png` e `lg.png` (vindos do site antigo).

Para acrescentar um parceiro, coloque o logótipo nesta pasta e adicione-o à lista `PARTNERS` no gerador (ou duplique um bloco `.partner` em `parceiros.html`).

- De preferência **PNG ou SVG com fundo transparente**, com cerca de 600 px de largura.
- Os logótipos são convertidos automaticamente para **branco** (para ficarem uniformes no fundo escuro) e ficam mais destacados ao passar o rato.
- Para usar SVG, troque a extensão `.png` por `.svg` no `parceiros.html`.
- Indique o nome da marca no `alt`.

## Textos alternativos (acessibilidade e SEO)

Cada imagem tem uma descrição (`alt`) já escrita. Se a foto real mostrar outra coisa, ajuste o `alt` correspondente no HTML.
