#!/usr/bin/env python3
"""(Daniel, 21 dez) Greves nos transportes do Norte, lidas do hagreve.pt, para o planeador de viagens.

Escreve data_greves.json:
  {"atualizado": "...", "greves": [{"op": "cp"|"metro"|"stcp"|..., "de": "AAAA-MM-DD", "ate": "AAAA-MM-DD",
    "hi": "HH:MM", "hf": "HH:MM", "total": bool, "tit": ..., "sobre": ..., "impacto": ..., "minimos": ..., "url": ...,
    "porto": ["AAAA-MM-DD", ...]   # só CP: dias com impacto nos Urbanos do Porto (aviso da CP)
    "regional": [...], "longo": [...]}],  # só CP: Regionais / InterRegionais; Alfa Pendular e Intercidades
   "reforco_9058_9092": [...]}      # dias em que a greve da CP apanha a linha Porto–Espinho
Uso: python3 scripts/greves.py [saida.json]
"""
import json, re, sys, datetime as dt, urllib.request

URL = 'https://hagreve.pt/'
# empregador no hagreve.pt -> rede do site / planeador
OPS = [(r'^CP\b|Comboios de Portugal', 'cp'), (r'Metro do Porto', 'metro'), (r'\bSTCP\b|Sociedade de Transportes Colectivos do Porto', 'stcp'),
       (r'\bUnir\b', 'unir'), (r'\bTUB\b|Transportes Urbanos de Braga', 'tub'), (r'\bTUG\b|Guimarães', 'tug'),
       (r'Busway', 'busway'), (r'Mobiave', 'mobiave'), (r'Ave Mobilidade', 'ave'), (r'Cávado', 'cavado')]
MESES = {m: i + 1 for i, m in enumerate(['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto',
                                         'setembro', 'outubro', 'novembro', 'dezembro'])}


def rsc(html):
    """junta o conteúdo do Next.js (self.__next_f.push) num só texto"""
    parts = re.findall(r'self\.__next_f\.push\(\[1,"(.*?)"\]\)', html, flags=re.S)
    return ''.join(json.loads('"' + p + '"') for p in parts)


def objetos(t):
    out = []
    for m in re.finditer(r'\{"id":"', t):
        st, d = m.start(), 0
        for k in range(st, len(t)):
            c = t[k]
            if c == '{': d += 1
            elif c == '}':
                d -= 1
                if d == 0:
                    try:
                        o = json.loads(t[st:k + 1])
                        if 'startISO' in o and 'source' in o: out.append(o)
                    except Exception:
                        pass
                    break
    return out


def texto_ref(t, ref):
    """«$1b» -> texto guardado como 1b:T<tamanho em hexadecimal>,<texto>"""
    if not (isinstance(ref, str) and ref.startswith('$')): return ref or ''
    m = re.search(r'(?:^|[^0-9a-f])' + re.escape(ref[1:]) + r':T([0-9a-f]+),', t)
    if not m: return ''
    n = int(m.group(1), 16); b = t[m.end():].encode('utf-8')[:n]
    return b.decode('utf-8', 'ignore')


def dias(frase, ano0, mes0):
    """«19 e 31 de dezembro e 1 de janeiro» -> datas"""
    out, pend = [], []
    for tok in re.findall(r'\d{1,2}|' + '|'.join(MESES), frase.lower()):
        if tok.isdigit(): pend.append(int(tok))
        else:
            mes = MESES[tok]; ano = ano0 + (1 if mes < mes0 else 0)
            for d_ in pend:
                try: out.append(dt.date(ano, mes, d_).isoformat())
                except ValueError: pass
            pend = []
    return out


# (Daniel, 22/12/2026) greve do Metro do Porto que o hagreve.pt só tem em parte: total das 04:00 de 31/12 às 04:00 de 2/1 e parcial daí às 04:00 de 9/1
# (24 Notícias, Observador, Euronews). As datas são dias de serviço: a madrugada até às 04:00 conta para o dia anterior.
def acertos(G):
    tot = next((g for g in G if g['op'] == 'metro' and g['de'] == '2026-12-31'), None)
    if not tot: return
    if tot['ate'] in ('2027-01-02', '2027-01-09'): tot['ate'] = '2027-01-01'
    tot['total'] = True
    tot['sobre'] = 'Greve total dos maquinistas do Metro do Porto, das 04:00 de 31 de dezembro às 04:00 de 2 de janeiro.'
    if any(g['op'] == 'metro' and g['de'] > '2026-12-31' and g['de'] <= '2027-01-09' for g in G): return
    p = 'Greve parcial dos maquinistas do Metro do Porto, das 04:00 de 2 de janeiro às 04:00 de 9 de janeiro. Pode haver menos metros.'
    G.append(dict(tot, de='2027-01-02', ate='2027-01-08', hi='00:00', hf='23:59', total=False, tit='Greve parcial no Metro do Porto até 9 de janeiro',
                  sobre=p, impacto='', url='https://24noticias.sapo.pt/atualidade/artigos/metro-do-porto-tera-greve-total-na-passagem-de-ano-e-paralisacao-parcial-ate-9-de-janeiro'))


def main(saida='data_greves.json'):
    req = urllib.request.Request(URL, headers={'User-Agent': 'autocarros-porto-norte (horarios ficticios; planeador)'})
    html = urllib.request.urlopen(req, timeout=60).read().decode('utf-8')
    t = rsc(html)
    G, vistos = [], set()
    for o in objetos(t):
        if o.get('sector') != 'Transportes' or o.get('cancelled'): continue
        emp = o.get('employer') or ''
        op = next((v for p, v in OPS if re.search(p, emp)), None)
        if not op: continue
        s, e = o['startISO'][:16], o['endISO'][:16]  # o hagreve.pt guarda a hora de Lisboa com «Z»
        k = (op, s, e)
        if k in vistos: continue
        vistos.add(k)
        b = o.get('brief') or {}
        aviso = texto_ref(t, (o.get('notice') or {}).get('text'))
        g = {'op': op, 'de': s[:10], 'ate': e[:10], 'hi': s[11:16], 'hf': e[11:16], 'tit': o.get('title', ''),
             'sobre': b.get('about', ''), 'impacto': b.get('impact', ''), 'minimos': b.get('minimumServices', ''),
             'url': o.get('sourceUrl') or (o.get('notice') or {}).get('url') or '', 'empresa': emp}
        g['total'] = bool(re.search(r'greve total|paralisação total', (g['tit'] + ' ' + g['sobre']).lower()))
        if op == 'cp' and aviso:
            a0 = int(s[:4]); m0 = int(s[5:7])
            for lin in aviso.splitlines():
                ll = lin.strip().lower()
                if not ll.startswith('•') or ':' not in ll: continue  # só a lista «• serviço: dias»
                if 'urbanos do porto' in ll: g['porto'] = dias(lin.split(':', 1)[-1], a0, m0)
                elif 'regional' in ll: g['regional'] = dias(lin.split(':', 1)[-1], a0, m0)
                elif 'alfa' in ll or 'intercidades' in ll: g['longo'] = dias(lin.split(':', 1)[-1], a0, m0)
            g['aviso'] = aviso[:1500]
        G.append(g)
    acertos(G)
    G.sort(key=lambda g: (g['de'], g['op']))
    hoje = dt.date.today().isoformat()
    ref = sorted({d for g in G if g['op'] == 'cp' for d in g.get('porto', []) if d >= hoje})
    out = {'atualizado': dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%MZ'), 'fonte': URL, 'greves': G,
           'reforco_9058_9092': ref}
    try:  # sem mudanças (fora a hora), não reescreve: o robô só faz commit quando há greves novas
        old = json.load(open(saida))
        if old.get('greves') == G and old.get('reforco_9058_9092') == ref:
            print('sem mudanças'); return
    except Exception:
        pass
    json.dump(out, open(saida, 'w'), ensure_ascii=False, indent=1)
    print(len(G), 'greves;', 'reforço 9058/9092:', ref)


if __name__ == '__main__':
    main(*sys.argv[1:2])
