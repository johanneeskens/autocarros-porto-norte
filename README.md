# Autocarros Porto e Norte

Site pessoal com horários fictícios da Unir e das Antigas Operadoras.

- `index.html`: o site (o mesmo do artefacto, com mapa OpenStreetMap quando servido no GitHub Pages).
- `data.json`: dados da Unir (gerados pelo pipeline em `horarios-site/`).
- `data_ao.json`: dados das Antigas Operadoras.
- `data_inicio.json`: separador «Unir - Início da Operação» (1/11/2023 a 1/9/2024, por agora só o lote 4), com as linhas antigas e as da Unir mescladas.
- `data_tuviana.json`: TUViana (Viana do Castelo), passado dos PDF oficiais da Câmara (em vigor desde 2/3/2026).
- `data_tupr.json` / `data_verdinho.json`: TUPR (Peso da Régua) e Verdinho (Lamego), passados do Moovit (script em `urbanos_douro/build.py` na pasta do projeto).
- `data_rodoamarante.json`: Rodoamarante (Amarante, 29 linhas), passado dos PDF oficiais de horário em rodoamarante.pt (dez. 2025); coordenadas das paragens do mesmo site.
- `data_getbus.json`: Aerobus da Getbus (Aeroporto Francisco Sá Carneiro ↔ Braga, Guimarães, Alto Minho e Chaves/Vila Real/Amarante), passado à mão das páginas de getbus.eu (outubro de 2026).
- `data_ttm.json`: Terras de Trás-os-Montes (Rodonorte), passado dos 9 PDF oficiais da CIM TTM (em vigor desde 1/11/2026); scripts em `ttm/` na pasta do projeto.
- `data_circula.json`: CIRCULA (CIM Alto Minho, 100 linhas intermunicipais e municipais), passado das fichas oficiais em PDF de cim-altominho.pt (dezembro de 2026; 12 fichas em imagem lidas por OCR e revistas); scripts em `circula/` na pasta do projeto. Os códigos das linhas (I1, PL3…) não são oficiais.
- Viagens só em certos dias da semana (Terras, Rodoamarante, Verdinho) levam `w` (dias, 0=domingo), marcado por `tripdays/tripdays.py` na pasta do projeto: correr de novo depois de regenerar esses ficheiros.
- `vendor/leaflet`: Leaflet 1.9.4 (licença BSD-2, ver `vendor/leaflet/LICENSE`).

Mapas © contribuidores do OpenStreetMap.
- `data_move.json`: Move (Alto Tâmega e Barroso), horários dos dias úteis corrigidos pelos PDF oficiais da CIMAT (14/12/2026); a Move não tem serviço ao fim de semana.
- `sw.js`: service worker só para as notificações de atraso (botão «Avisar atrasos +20 min», qualquer operadora; corre no browser, só avisa com o site aberto). Não guarda nada em cache.
- `scripts/avisos-atraso.mjs` + `.github/workflows/avisos-atraso.yml`: de 5 em 5 min o GitHub Actions abre o site, corre a simulação e manda push para a app ntfy (tópico no segredo `NTFY_TOPIC`, ou o tópico por defeito do workflow) quando um autocarro de qualquer operadora passa os 20 min de atraso. Não vê as ações do centro de comando (ficam só no teu browser).
- Semáforos no mapa ao vivo: os do OpenStreetMap (`highway=traffic_signals`, todo o Norte). Cada browser pede-os uma vez ao Overpass e guarda-os 30 dias (Cache Storage); se um dia houver `data_semaforos.json` (mesmo formato: `p` = lat, lon em 1e-5 graus, em diferenças), usa esse. Em ~55 % dos semáforos o autocarro para 10 a 60 s (sempre igual para a mesma viagem), no máximo 35 % do tempo do troço, e anda um pouco mais depressa no resto para chegar à paragem seguinte à hora do horário.
- Chuva e mau tempo (14 dez): o site pede de 30 em 30 min a previsão hora a hora da Open-Meteo (sem chave, 12 pontos do Norte). Com chuva os autocarros demoram mais nas paragens (3–7 s cada com chuva forte) e, onde não há trânsito real da TomTom, andam 3–9 % mais devagar; no máximo 1 min por troço e 6 min por viagem, à parte dos limites do trânsito. Aparece como causa «🌧️ Chuva» no centro de comando, que tem também um seletor do tempo (Automático / Seco / Chuva / Chuva forte; no artefacto, sem internet, só o seletor funciona). O robô da ntfy usa a mesma previsão.
- Antecipar ou atrasar (15 dez): no centro de comando e no quadro «Ação a tomar!» da viagem, ao lado de Suprimir / Começar mais à frente, o botão «Antecipar ou atrasar…» muda à mão a partida do terminal de uma viagem (ida ou volta) 10, 20 ou 30 min para trás ou para a frente. Todas as horas das paragens dessa viagem mudam o mesmo nas próximas passagens, no horário da linha (coluna marcada com +N/−N), no mapa ao vivo e no centro de comando. Só vale para hoje e fica guardado no browser, como as outras ações; «Repor hora» desfaz.
- `data_motoristas.json` (20 dez): motoristas fictícios da Unir (o «Operador» de cada chapa), com nacionalidade, recolha, personalidade e estilo de condução, e o motorista de cada chapa por tipo de dia. Gerado por `motoristas/gerar_motoristas.py` na pasta do projeto (volta a correr depois de mudar as chapas: mantém os motoristas que já existem e só dá motorista às chapas novas).
- `data_chapas.json` (16 dez): esboço das chapas de motorista e do autocarro de cada viagem da Unir (lote 4, madrugada 92xx/GATO e linhas dos lotes 2 e 5 feitas pela UTC/JES), gerado por `frota-transportes-xxi/lote4/esboco.py` (`exportar`) na pasta do projeto. Chave = linha | sentido | 1.ª hora da viagem (como o `tripId`). O cartão do autocarro no mapa ao vivo, as próximas passagens, o horário da viagem e o centro de comando mostram o nº de frota Unir, o modelo e a chapa.
