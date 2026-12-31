#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Atualiza o "Potencial de Negocio" 2027 e o mapa do painel.

Fonte: Portaria Interministerial MEC/MF n. 14, de 29/12/2026 (Fundeb 2027),
DOU de 31/12/2026, edicao 246, secao 1, pagina 51.

Modos: diagnostico | extrair | atualizar
"""

import argparse
import hashlib
import json
import re
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[1]
INDEX = RAIZ / "index.html"
MANIFESTO = RAIZ / "tests" / "dados-originais.json"
DIAG = RAIZ / "diag" / "potencial-2027-diagnostico.md"
DADOS = RAIZ / "dados" / "potencial-2027.json"
CONFIG = RAIZ / "tools" / "potencial-2027.config.json"

FONTE = (
    "Portaria Interministerial MEC/MF n. 14, de 29/12/2026 - DOU de 31/12/2026, "
    "edicao 246, secao 1, pagina 51 (Fundeb 2027)"
)
VAAF_MIN = 6175.23
VAAT_MIN = 10395.70
TOTAL_VAAT = 33961745317.65
TOTAL_VAAR = 8086129837.54

RE_BLOCO = re.compile(r'<script type="application/json" id="([^"]+)">(.*?)</script>', re.S)
RE_ANEXO = re.compile(r"^\s*ANEXO\s+(III|IV|VI)\s*$", re.I)
RE_TOTAL = re.compile(r"^\s*TOTAL\b(.*)$")
RE_MUN = re.compile(r"^\s*([A-Z]{2})\s+(.+?)\s+(\d{7})\s+(.*)$")
RE_UF = re.compile(r"^\s*([A-Z]{2})\s+(.+?)\s+(\d{2})\s+(.*)$")


def blocos(html):
    return {m.group(1): m.group(2) for m in RE_BLOCO.finditer(html)}


def sha256(texto):
    return hashlib.sha256(texto.encode("utf-8")).hexdigest()


def numero(token):
    t = token.replace("%", "")
    if "," in t:
        t = t.replace(".", "").replace(",", ".")
    elif re.fullmatch(r"\d{1,3}(\.\d{3})+", t):
        t = t.replace(".", "")
    return float(t)


def tokens(texto):
    out = []
    for tk in texto.split():
        if tk == "-":
            out.append(0.0)
        elif re.fullmatch(r"[\d.,]+%?", tk) and any(c.isdigit() for c in tk):
            out.append(numero(tk))
    return out


def montar(linhas):
    municipios = {}
    totais_uf = {"III": {}, "IV": {}, "VI": {}}
    total_geral = {}
    anexo = None
    atual = None

    def fechar():
        nonlocal atual
        if not atual:
            return
        if atual["tipo"] == "mun":
            municipios.setdefault(
                atual["cod"], {"uf": atual["uf"], "nome": atual["nome"]}
            )[atual["anexo"]] = atual["nums"]
        else:
            totais_uf[atual["anexo"]][atual["cod"]] = atual["nums"]
        atual = None

    for bruta in linhas:
        linha = bruta.strip()
        if not linha:
            continue
        m = RE_ANEXO.match(linha)
        if m:
            fechar()
            anexo = m.group(1).upper()
            continue
        if anexo is None:
            continue
        mt = RE_TOTAL.match(linha)
        if mt:
            fechar()
            vals = tokens(mt.group(1))
            if vals:
                total_geral[anexo] = vals
            continue
        mm = RE_MUN.match(linha)
        if mm:
            fechar()
            atual = {
                "tipo": "mun", "anexo": anexo, "uf": mm.group(1),
                "nome": mm.group(2).strip(), "cod": mm.group(3),
                "nums": tokens(mm.group(4)),
            }
            continue
        mu = RE_UF.match(linha)
        if mu:
            fechar()
            atual = {
                "tipo": "uf", "anexo": anexo, "uf": mu.group(1),
                "nome": mu.group(2).strip(), "cod": mu.group(3),
                "nums": tokens(mu.group(4)),
            }
            continue
        if atual is not None:
            atual["nums"].extend(tokens(linha))
    fechar()
    return municipios, totais_uf, total_geral


def ler_pdf(caminho):
    import pdfplumber

    linhas = []
    with pdfplumber.open(str(caminho)) as doc:
        for pag in doc.pages:
            try:
                ls = pag.extract_text_lines()
            except Exception:
                ls = []
            ls.sort(key=lambda l: l.get("top", 0))
            linhas.extend(l.get("text", "") for l in ls)
    return montar(linhas)


def consolidar(municipios):
    saida = {}
    for cod, reg in municipios.items():
        base = saida.setdefault(cod, {"uf": reg["uf"], "nome": reg["nome"]})
        if "III" in reg:
            nums = reg["III"]
            coef = nums[0] if nums else 0.0
            meses = nums[1:]
            base["vaaf"] = {
                "coef": coef,
                "meses": [round(x, 2) for x in meses],
                "total": round(sum(meses), 2),
            }
        if "IV" in reg and len(reg["IV"]) >= 3:
            nums = reg["IV"]
            base["vaat"] = {
                "anterior": round(nums[0], 2),
                "com_complementacao": round(nums[1], 2),
                "complementacao": round(nums[2], 2),
                "pct_infantil": round(nums[3], 2) if len(nums) > 3 else None,
            }
        if "VI" in reg and len(reg["VI"]) >= 2:
            nums = reg["VI"]
            base["vaar"] = {"coef": nums[0], "total": round(nums[1], 2)}
    return saida


def validar(dados, totais_uf, censo_codes=None):
    erros, avisos = [], []
    codigos = set(dados)

    if any(c.startswith("53") for c in codigos):
        erros.append("linha do Distrito Federal entrou como municipio (rede municipal nao tem DF)")
    if any(len(c) != 7 for c in codigos):
        erros.append("codigo IBGE fora do padrao de 7 digitos")
    if len(codigos) < 5000:
        erros.append(f"apenas {len(codigos)} municipios lidos (esperado ~5571)")

    if censo_codes:
        faltam = sorted(censo_codes - codigos)
        if faltam:
            avisos.append(
                f"municipios do painel sem valor em 2027: {len(faltam)} (ex.: {', '.join(faltam[:5])})"
            )

    soma_vaaf = sum(v.get("vaaf", {}).get("total", 0.0) for v in dados.values())
    soma_vaat = sum(v.get("vaat", {}).get("complementacao", 0.0) for v in dados.values())
    soma_vaar = sum(v.get("vaar", {}).get("total", 0.0) for v in dados.values())

    if abs(soma_vaar - TOTAL_VAAR) / TOTAL_VAAR > 0.01:
        erros.append(f"soma VAAR {soma_vaar:,.2f} difere do TOTAL publicado {TOTAL_VAAR:,.2f}")
    if abs(soma_vaat - TOTAL_VAAT) / TOTAL_VAAT > 0.01:
        avisos.append(f"soma VAAT {soma_vaat:,.2f} difere do TOTAL {TOTAL_VAAT:,.2f}")

    por_uf = {}
    for v in dados.values():
        por_uf[v["uf"]] = por_uf.get(v["uf"], 0.0) + v.get("vaaf", {}).get("total", 0.0)
    for uf, total in sorted(por_uf.items()):
        nums = totais_uf.get("III", {}).get(uf)
        if nums:
            ref = sum(nums[1:])
            if ref and abs(total - ref) / ref > 0.005:
                avisos.append(f"{uf}: VAAF somado {total:,.2f} vs total da UF {ref:,.2f}")

    return erros, avisos, {
        "municipios": len(codigos),
        "soma_vaaf": round(soma_vaaf, 2),
        "soma_vaat_complementacao": round(soma_vaat, 2),
        "soma_vaar": round(soma_vaar, 2),
    }


def modo_diagnostico():
    html = INDEX.read_text(encoding="utf-8", errors="replace")
    B = blocos(html)
    p = ["# Diagnostico - Potencial de Negocio 2027", ""]
    p.append(f"index.html: {len(html):,} caracteres, {len(B)} blocos JSON".replace(",", "."))
    p += ["", "## Blocos JSON embutidos", ""]
    for bid, corpo in sorted(B.items()):
        try:
            v = json.loads(corpo)
        except Exception as e:
            p.append(f"- {bid}: JSON invalido ({e})")
            continue
        if isinstance(v, dict):
            p.append(f"- {bid}: objeto, {len(v)} chaves; inicio: {json.dumps(list(v.items())[:1], ensure_ascii=False)[:180]}")
        elif isinstance(v, list):
            p.append(f"- {bid}: lista, {len(v)} itens; primeiro: {json.dumps(v[:1], ensure_ascii=False)[:180]}")
        else:
            p.append(f"- {bid}: {type(v).__name__} = {str(v)[:60]}")
    p += ["", "## Trechos com 'Potencial' no codigo", ""]
    achados = list(re.finditer(r"potencial", html, re.I))
    achados.sort(key=lambda m: 0 if "neg" in html[m.start():m.start() + 40].lower() else 1)
    for m in achados[:40]:
        i = m.start()
        trecho = html[max(0, i - 250):i + 350].replace("\n", " ").replace("\r", " ")
        p.append(f"### posicao {i}\n\n```\n{trecho}\n```\n")
    DIAG.parent.mkdir(parents=True, exist_ok=True)
    DIAG.write_text("\n".join(p), encoding="utf-8")
    print(f"Relatorio gravado em {DIAG}")


def modo_extrair(pdf):
    if not pdf or not Path(pdf).exists():
        sys.exit("PDF nao encontrado. Informe --pdf ou envie o arquivo em dados/")
    municipios, totais_uf, total_geral = ler_pdf(pdf)
    dados = consolidar(municipios)
    censo = None
    if INDEX.exists():
        try:
            censo = {r[0] for r in json.loads(blocos(INDEX.read_text(encoding="utf-8", errors="replace"))["censo-emb"])}
        except Exception:
            censo = None
    erros, avisos, resumo = validar(dados, totais_uf, censo)
    saida = {
        "ano": 2027,
        "fonte": FONTE,
        "vaaf_min": VAAF_MIN,
        "vaat_min": VAAT_MIN,
        "municipios": dados,
        "totais_publicados": {
            "vaat_complementacao": TOTAL_VAAT,
            "vaar": TOTAL_VAAR,
            "linha_total_anexos": total_geral,
        },
        "resumo": resumo,
    }
    DADOS.parent.mkdir(parents=True, exist_ok=True)
    DADOS.write_text(json.dumps(saida, ensure_ascii=False), encoding="utf-8")
    print(json.dumps(resumo, ensure_ascii=False, indent=2))
    for a in avisos:
        print("AVISO:", a)
    for e in erros:
        print("ERRO:", e)
    if erros:
        sys.exit(1)


def modo_atualizar():
    if not CONFIG.exists():
        sys.exit(
            "Falta tools/potencial-2027.config.json. Rode o modo diagnostico, "
            "defina qual bloco alimenta a aba Potencial de Negocio e o formato, "
            "e crie o config antes de atualizar."
        )
    if not DADOS.exists():
        sys.exit("Falta dados/potencial-2027.json. Rode o modo extrair primeiro.")
    cfg = json.loads(CONFIG.read_text(encoding="utf-8"))
    bloco = cfg["bloco"]
    campo = cfg.get("campo", "vaaf.total")
    dados = json.loads(DADOS.read_text(encoding="utf-8"))["municipios"]

    def valor(reg):
        alvo = reg
        for parte in campo.split("."):
            alvo = alvo.get(parte, {}) if isinstance(alvo, dict) else {}
        return alvo or 0.0

    html = INDEX.read_text(encoding="utf-8")
    B = blocos(html)
    if bloco not in B:
        sys.exit(f"Bloco {bloco} nao existe no index.html")
    antigo = json.loads(B[bloco])
    novo = {cod: round(valor(reg), 2) for cod, reg in dados.items()}
    if isinstance(antigo, list):
        corpo = json.dumps([[cod, v] for cod, v in sorted(novo.items())], ensure_ascii=False)
    else:
        corpo = json.dumps(novo, ensure_ascii=False)
    html = html.replace(
        f'<script type="application/json" id="{bloco}">{B[bloco]}</script>',
        f'<script type="application/json" id="{bloco}">{corpo}</script>',
    )
    INDEX.write_text(html, encoding="utf-8")

    if MANIFESTO.exists():
        man = json.loads(MANIFESTO.read_text(encoding="utf-8"))
        man.setdefault("blocos_index", {})[bloco] = sha256(corpo)
        MANIFESTO.write_text(json.dumps(man, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"Bloco {bloco} atualizado com {len(novo)} municipios (campo {campo}).")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("modo", choices=["diagnostico", "extrair", "atualizar"])
    ap.add_argument("--pdf", default=str(RAIZ / "dados" / "portaria-mec-mf-14-2026.pdf"))
    args = ap.parse_args()
    if args.modo == "diagnostico":
        modo_diagnostico()
    elif args.modo == "extrair":
        modo_extrair(args.pdf)
    else:
        modo_atualizar()


if __name__ == "__main__":
    main()
