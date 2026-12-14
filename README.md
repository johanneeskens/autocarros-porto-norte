# Autocarros Porto e Norte

Site pessoal com horários fictícios da Unir e das Antigas Operadoras.

- `index.html`: o site (o mesmo do artefacto, com mapa OpenStreetMap quando servido no GitHub Pages).
- `data.json`: dados da Unir (gerados pelo pipeline em `horarios-site/`).
- `data_ao.json`: dados das Antigas Operadoras.
- `data_tuviana.json`: TUViana (Viana do Castelo), passado dos PDF oficiais da Câmara (em vigor desde 2/3/2026).
- `data_tupr.json` / `data_verdinho.json`: TUPR (Peso da Régua) e Verdinho (Lamego), passados do Moovit (script em `urbanos_douro/build.py` na pasta do projeto).
- `data_rodoamarante.json`: Rodoamarante (Amarante, 29 linhas), passado do Moovit (partidas por viagem + paragens dos PDF por linha; horas intermédias estimadas).
- `data_getbus.json`: Aerobus da Getbus (Aeroporto Francisco Sá Carneiro ↔ Braga, Guimarães, Alto Minho e Chaves/Vila Real/Amarante), passado à mão das páginas de getbus.eu (outubro de 2026).
- `data_ttm.json`: Terras de Trás-os-Montes (Rodonorte), passado dos 9 PDF oficiais da CIM TTM (em vigor desde 1/11/2026); scripts em `ttm/` na pasta do projeto.
- `data_circula.json`: CIRCULA (CIM Alto Minho, 100 linhas intermunicipais e municipais), passado das fichas oficiais em PDF de cim-altominho.pt (dezembro de 2026; 12 fichas em imagem lidas por OCR e revistas); scripts em `circula/` na pasta do projeto. Os códigos das linhas (I1, PL3…) não são oficiais.
- Viagens só em certos dias da semana (Terras, Rodoamarante, Verdinho) levam `w` (dias, 0=domingo), marcado por `tripdays/tripdays.py` na pasta do projeto: correr de novo depois de regenerar esses ficheiros.
- `vendor/leaflet`: Leaflet 1.9.4 (licença BSD-2, ver `vendor/leaflet/LICENSE`).

Mapas © contribuidores do OpenStreetMap.
- `data_move.json`: Move (Alto Tâmega e Barroso), horários dos dias úteis corrigidos pelos PDF oficiais da CIMAT (14/12/2026); a Move não tem serviço ao fim de semana.
- `sw.js`: service worker só para as notificações de atraso (botão «Avisar atrasos +20 min», qualquer operadora; corre no browser, só avisa com o site aberto). Não guarda nada em cache.
- `scripts/avisos-atraso.mjs` + `.github/workflows/avisos-atraso.yml`: de 5 em 5 min o GitHub Actions abre o site, corre a simulação e manda push para a app ntfy (tópico no segredo `NTFY_TOPIC`, ou o tópico por defeito do workflow) quando um autocarro de qualquer operadora passa os 20 min de atraso. Não vê as ações do centro de comando (ficam só no teu browser).
- Separador «💬 Queixas»: queixas fictícias de passageiros inventados (nomes e textos inventados, ao estilo do Portal da Queixa), geradas pela simulação (atrasos de 15 min ou mais, viagens suprimidas no centro de comando) e ao acaso (faltam autocarros à hora de ponta, calculado pelos buracos reais nos horários; autocarro cheio, motorista, conforto, paragem, bilhetes, acessibilidade, informação, passou antes da hora). Os textos são montados por peças com muitas variantes e não repetem as peças usadas recentemente. Cada pessoa tem uma personalidade que se nota na escrita; respondes à tua maneira, com dicas (o que aconteceu no nosso mundo, personalidade, frases sugeridas), e a pessoa reage. Fica tudo no teu browser. O robô dos atrasos também manda as queixas novas para a ntfy (link abre já nessa queixa). As queixas aparecem divididas por operador, com uma tabela de satisfação por operador (toca num para filtrar).
- `data_reforcos.json`: reforços extra nas pontas (viagens extra prometidas nos Compromissos das queixas), juntados aos horários das redes ao carregar e marcados com «R». Também na folha Google «Reforços extra nas pontas» (uma aba por rede + análise).
- Semáforos no mapa ao vivo: os do OpenStreetMap (`highway=traffic_signals`, todo o Norte). Cada browser pede-os uma vez ao Overpass e guarda-os 30 dias (Cache Storage); se um dia houver `data_semaforos.json` (mesmo formato: `p` = lat, lon em 1e-5 graus, em diferenças), usa esse. Em ~55 % dos semáforos o autocarro para 10 a 60 s (sempre igual para a mesma viagem), no máximo 35 % do tempo do troço, e anda um pouco mais depressa no resto para chegar à paragem seguinte à hora do horário.
