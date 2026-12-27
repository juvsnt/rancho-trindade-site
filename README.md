# Rancho Trindade Praia — site de demonstração

Site estático (HTML, CSS e JavaScript puros), pensado primeiro para celular, para apresentar o Rancho Trindade Praia (Portal da Praia, Ilha Solteira-SP) ao proprietário.

## Estrutura

```
index.html        página única
css/style.css     estilos (paleta do logotipo: azul-marinho, laranja do sol, turquesa da água)
js/main.js        galeria em tela cheia, faixa de fotos, mapa sob demanda
img/              fotos (das páginas do rancho no Facebook e no Instagram) e logo.svg
robots.txt        bloqueia buscadores enquanto for demonstração
.nojekyll         faz o GitHub Pages servir os arquivos como estão
```

## Seções

Início com chamada para o WhatsApp · Galeria (faixa deslizante no celular, mosaico no computador, "Ver todas as fotos" por ambiente e foto em tela cheia com deslize) · Destaques · Estrutura e comodidades · Ocasiões · Avaliações reais do Google · Informações para reserva · Localização com mapa · Rodapé com redes.

## Antes de virar site oficial

1. Preencher os campos marcados em amarelo (capacidade, valores, horários, regras, banheiros, vagas).
2. Confirmar os itens com a etiqueta "confirmar" (vieram de avaliações de hóspedes, não das fotos).
3. Trocar as fotos por versões originais em alta resolução, se o proprietário tiver.
4. Remover a faixa "Prévia", as marcações (`demo-only`, `fill`, `confirm`), a meta `robots noindex` em `index.html` e o `robots.txt`.

## Publicar no GitHub Pages

Repositório → Settings → Pages → Source: "Deploy from a branch" → Branch `main`, pasta `/ (root)`.
Em contas gratuitas, o GitHub Pages só funciona com repositório público.

## Estatísticas de visitas
O site usa o GoatCounter (sem cookies e sem contador visível). O painel fica em https://ranchotrindade.goatcounter.com e só o dono da conta vê.

## Calendário de datas livres
A seção "Datas livres" (`js/disponibilidade.js`) lê a aba **Reservas** de uma Planilha Google (colunas Entrada e Saída, uma linha por reserva) e mostra cada dia como livre ou ocupado. A coluna Observação nunca é lida pelo site.

- O ID da planilha fica no atributo `data-sheet-id` da seção `#disponibilidade` em `index.html`. Para usar outra planilha (por exemplo, uma na conta do proprietário), basta trocar esse ID.
- A planilha precisa estar com acesso "qualquer pessoa com o link pode ver".
- Regra das datas: ficam ocupadas as noites da Entrada até a véspera da Saída. O dia da Saída aparece livre para a próxima entrada.
- Se a planilha não carregar, o calendário mostra um aviso e o botão do WhatsApp continua funcionando.
