"""Gera ../index.html a partir de pagina.html, nucleo.js e exemplos/.

Uso (na pasta do projeto):  python -I fonte/montar.py
"""
import json
import os

FONTE = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.dirname(FONTE)


def ler(*p):
    with open(os.path.join(FONTE, *p), encoding="utf-8") as fh:
        return fh.read().replace("\r\n", "\n")


EXEMPLOS = [
    {"rotulo": "Ingressos com cláusulas abusivas", "nome": "IngressoAbusivo.sol", "quem": "fornecedor",
     "codigo": ler("exemplos", "IngressoAbusivo.sol"), "termos": ""},
    {"rotulo": "Ingressos revisado + termos de uso", "nome": "IngressoConforme.sol", "quem": "fornecedor",
     "codigo": ler("exemplos", "IngressoConforme.sol"), "termos": ler("exemplos", "termos-de-uso.md")},
    {"rotulo": "Clube de pontos atualizável", "nome": "PontosFidelidade.sol", "quem": "consumidor",
     "codigo": ler("exemplos", "PontosFidelidade.sol"), "termos": ""},
]

pagina = ler("pagina.html")
nucleo = ler("nucleo.js").replace("if (typeof module !== 'undefined') module.exports = Nucleo;", "")
pagina = pagina.replace("/*@@NUCLEO@@*/", nucleo).replace("/*@@EXEMPLOS@@*/[]", json.dumps(EXEMPLOS, ensure_ascii=False).replace("</", "<\\/"))
assert "@@" not in pagina

corte = pagina.index('<div class="wrap">')
cabeca, corpo = pagina[:corte].rstrip(), pagina[corte:].rstrip()
icone = ("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect x='5' y='3' width='22' height='26' rx='3' fill='%23151A21'/%3E"
         "%3Crect x='9' y='9' width='14' height='2.5' rx='1' fill='%23fff'/%3E%3Crect x='9' y='14' width='14' height='2.5' rx='1' fill='%23fff'/%3E"
         "%3Crect x='9' y='19' width='9' height='2.5' rx='1' fill='%23D3AC52'/%3E%3C/svg%3E")
doc = f"""<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#eef1ef" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#12161a" media="(prefers-color-scheme: dark)">
<meta name="description" content="Envie um smart contract em Solidity e receba os pontos que podem violar o CDC ou expor o consumidor, com linha, fundamento, remédio e diagramas.">
<link rel="icon" href="{icone}">
<style>:root {{ padding-top: env(safe-area-inset-top, 0px); padding-bottom: env(safe-area-inset-bottom, 0px); }} body {{ margin: 0; }} [hidden] {{ display: none !important; }}</style>
{cabeca}
</head>
<body>
{corpo}
</body>
</html>
"""
with open(os.path.join(RAIZ, "index.html"), "w", encoding="utf-8", newline="\n") as fh:
    fh.write(doc)
print("index.html", len(doc), "caracteres")
