# ECS Service — Site

Proposta de novo site para a **ECS Service**, empresa de assistência técnica de eletrónica (TV, vídeo e áudio) e distribuidor oficial de peças, com loja em Alfornelos, Amadora, desde 1977.

Site estático em **HTML, CSS e JavaScript**, com:

- Hero em vista explodida, com parallax ao fazer scroll
- Cena **Three.js** (placa de circuito com impulsos de dados)
- Tema claro e escuro, com botão de alternância
- Animações de entrada, contadores e cartões 3D
- Design responsivo e acessível, que respeita `prefers-reduced-motion`

## Páginas

`index.html` · `empresa.html` · `servicos.html` · `parceiros.html` · `contactos.html` · `politica-privacidade.html`

## Ver localmente

O Three.js usa módulos ES, por isso é preciso um servidor local:

```bash
python -m http.server 5517
```

Depois abra http://localhost:5517.

## Imagens

Ver [`assets/img/LEIA-ME-IMAGENS.md`](assets/img/LEIA-ME-IMAGENS.md) para saber como trocar ou acrescentar fotografias.

---

Desenvolvido por VNDesign.
