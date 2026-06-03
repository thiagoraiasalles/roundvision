from demoparser2 import DemoParser
import pandas as pd
import sys
import os
import json

try:
    sys.stdout.reconfigure(encoding="utf-8")
    sys.stderr.reconfigure(encoding="utf-8")
except Exception:
    pass

# ==============================
# RECEBER CAMINHO DA DEMO
# ==============================
if len(sys.argv) < 2:
    print("ERRO: informe o caminho da demo.")
    print(r"Exemplo:")
    print(r'.\venv\Scripts\python.exe estatisticas_partida.py E:\roundvision\uploads\demos\partida.dem')
    sys.exit(1)

DEMO_PATH = sys.argv[1]

if not os.path.exists(DEMO_PATH):
    print(f"ERRO: demo não encontrada: {DEMO_PATH}")
    sys.exit(1)

parser = DemoParser(DEMO_PATH)

# ==============================
# FUNÇÕES AUXILIARES
# ==============================
def safe_str(valor, padrao=""):
    if pd.isna(valor):
        return padrao
    return str(valor)


def safe_int(valor, padrao=0):
    try:
        if pd.isna(valor):
            return padrao
        return int(valor)
    except Exception:
        return padrao


def safe_bool(valor):
    try:
        if pd.isna(valor):
            return False
        return bool(valor)
    except Exception:
        return False


def arma_principal(series_armas):
    armas = [
        str(arma)
        for arma in series_armas
        if pd.notna(arma) and str(arma).strip() != ""
    ]

    if not armas:
        return "-"

    contagem = pd.Series(armas).value_counts()

    return str(contagem.index[0])


def classificar_multikill(qtd_kills):
    if qtd_kills >= 5:
        return "ACE"

    if qtd_kills == 4:
        return "4K"

    if qtd_kills == 3:
        return "3K"

    if qtd_kills == 2:
        return "2K"

    return "Kill"


def calcular_pontos_highlight(qtd_kills, qtd_hs, arma, opening=False):
    pontos = 0

    if qtd_kills >= 5:
        pontos += 130
    elif qtd_kills == 4:
        pontos += 100
    elif qtd_kills == 3:
        pontos += 75
    elif qtd_kills == 2:
        pontos += 48
    else:
        pontos += 20

    pontos += qtd_hs * 8

    if opening:
        pontos += 15

    arma_lower = str(arma).lower()

    if "knife" in arma_lower or "bayonet" in arma_lower:
        pontos += 35

    if "awp" in arma_lower:
        pontos += 8

    if "deagle" in arma_lower:
        pontos += 8

    return int(pontos)


def montar_tipo_highlight(qtd_kills, qtd_hs, arma, opening=False):
    arma_lower = str(arma).lower()

    if "knife" in arma_lower or "bayonet" in arma_lower:
        if qtd_kills >= 2:
            return f"Knife {classificar_multikill(qtd_kills)}"
        return "Knife Kill"

    if qtd_kills >= 5:
        return "ACE"

    if qtd_kills == 4:
        return "4K"

    if qtd_kills == 3:
        return "3K"

    if qtd_kills == 2:
        return "2K"

    if opening:
        return "Opening Kill"

    if qtd_hs > 0:
        return "Headshot"

    return "Kill"


def montar_descricao_highlight(tipo, round_num, arma, qtd_kills, qtd_hs, opening=False):
    tipo_upper = str(tipo).upper()

    if "ACE" in tipo_upper:
        return f"ACE no round {round_num} usando {arma}"

    if "4K" in tipo_upper:
        return f"4 eliminações no round {round_num}"

    if "3K" in tipo_upper:
        return f"3 eliminações no round {round_num}"

    if "2K" in tipo_upper:
        return f"2 eliminações no round {round_num}"

    if "KNIFE" in tipo_upper:
        return f"Eliminação de faca no round {round_num}"

    if "OPENING" in tipo_upper:
        return f"Abriu o round {round_num} com impacto"

    if "HEADSHOT" in tipo_upper:
        return f"Headshot no round {round_num}"

    if qtd_hs > 0:
        return f"{qtd_kills} kill(s), {qtd_hs} HS no round {round_num}"

    return f"{qtd_kills} kill(s) no round {round_num} com {arma}"


def definir_ranges_rounds(round_end_df):
    rounds = []

    round_end_ordenado = round_end_df.sort_values("tick").reset_index(drop=True)

    for idx, row in round_end_ordenado.iterrows():
        round_original = safe_int(row.get("round", 0))
        winner = row.get("winner", None)

        if round_original <= 1:
            continue

        if pd.isna(winner):
            continue

        tick_fim = safe_int(row["tick"])

        if idx > 0:
            tick_inicio = safe_int(round_end_ordenado.iloc[idx - 1]["tick"])
        else:
            tick_inicio = 0

        rounds.append({
            "round_num": len(rounds) + 1,
            "round_original": round_original,
            "tick_inicio": tick_inicio,
            "tick_fim": tick_fim,
            "winner": str(winner)
        })

    return rounds


def encontrar_round_por_tick(tick, ranges_rounds):
    tick = safe_int(tick)

    for round_info in ranges_rounds:
        if tick > round_info["tick_inicio"] and tick <= round_info["tick_fim"]:
            return round_info

    return None


def gerar_highlights_reais(kills_validas_df, ranges_rounds, jogadores_dict):
    highlights = []

    if kills_validas_df.empty:
        return highlights

    kills_com_round = []

    for _, kill in kills_validas_df.iterrows():
        tick = safe_int(kill["tick"])
        round_info = encontrar_round_por_tick(tick, ranges_rounds)

        if round_info is None:
            continue

        attacker = safe_str(kill["attacker_steamid"])
        victim = safe_str(kill["user_steamid"])

        if attacker == "" or victim == "" or attacker == victim:
            continue

        if attacker not in jogadores_dict:
            continue

        kills_com_round.append({
            "round_num": round_info["round_num"],
            "round_original": round_info["round_original"],
            "tick": tick,
            "killer_steamid": attacker,
            "killer_nome": safe_str(kill.get("attacker_name", jogadores_dict[attacker]["nome"])),
            "victim_steamid": victim,
            "victim_nome": safe_str(kill.get("user_name", "")),
            "arma": safe_str(kill.get("weapon", "-"), "-"),
            "headshot": safe_bool(kill.get("headshot", False))
        })

    if not kills_com_round:
        return highlights

    df_kills_round = pd.DataFrame(kills_com_round)

    # ==============================
    # OPENING KILLS POR ROUND
    # ==============================
    opening_por_round = {}

    for round_num, grupo_round in df_kills_round.groupby("round_num"):
        primeira_kill = grupo_round.sort_values("tick").iloc[0]
        opening_por_round[int(round_num)] = {
            "killer_steamid": str(primeira_kill["killer_steamid"]),
            "tick": int(primeira_kill["tick"])
        }

    # ==============================
    # MULTIKILLS / IMPACTOS POR ROUND
    # ==============================
    grupos = df_kills_round.groupby(["round_num", "killer_steamid"])

    for (round_num, killer_steamid), grupo in grupos:
        round_num = int(round_num)
        killer_steamid = str(killer_steamid)

        qtd_kills = int(len(grupo))
        qtd_hs = int(grupo["headshot"].sum())
        arma = arma_principal(grupo["arma"])

        tick_inicio = int(grupo["tick"].min())
        tick_fim = int(grupo["tick"].max())

        opening = (
            round_num in opening_por_round and
            opening_por_round[round_num]["killer_steamid"] == killer_steamid and
            opening_por_round[round_num]["tick"] == tick_inicio
        )

        # Para evitar excesso de highlights fracos, só considera:
        # multi-kill, opening, headshot, knife ou arma de alto impacto.
        arma_lower = str(arma).lower()
        tem_knife = "knife" in arma_lower or "bayonet" in arma_lower
        tem_awp_deagle = "awp" in arma_lower or "deagle" in arma_lower

        if qtd_kills < 2 and not opening and qtd_hs == 0 and not tem_knife and not tem_awp_deagle:
            continue

        tipo = montar_tipo_highlight(qtd_kills, qtd_hs, arma, opening)
        pontos = calcular_pontos_highlight(qtd_kills, qtd_hs, arma, opening)
        descricao = montar_descricao_highlight(tipo, round_num, arma, qtd_kills, qtd_hs, opening)

        jogador_info = jogadores_dict.get(killer_steamid, {})

        highlights.append({
            "tipo_highlight": tipo,
            "killer_steamid": killer_steamid,
            "killer_nome": str(jogador_info.get("nome", grupo.iloc[0]["killer_nome"])),
            "round": round_num,
            "round_num": round_num,
            "tick_inicio": tick_inicio,
            "tick_fim": tick_fim,
            "arma": arma,
            "weapon": arma,
            "kills": qtd_kills,
            "headshots": qtd_hs,
            "opening_kill": bool(opening),
            "descricao": descricao,
            "pontos": pontos
        })

    # ==============================
    # GARANTE ALGUNS OPENING KILLS COMO BACKUP
    # ==============================
    for round_num, dados_opening in opening_por_round.items():
        killer_steamid = dados_opening["killer_steamid"]

        ja_existe = any(
            h["round_num"] == round_num and
            h["killer_steamid"] == killer_steamid and
            h["tipo_highlight"] in ["Opening Kill", "2K", "3K", "4K", "ACE"]
            for h in highlights
        )

        if ja_existe:
            continue

        grupo_opening = df_kills_round[
            (df_kills_round["round_num"] == round_num) &
            (df_kills_round["killer_steamid"] == killer_steamid) &
            (df_kills_round["tick"] == dados_opening["tick"])
        ]

        if grupo_opening.empty:
            continue

        kill = grupo_opening.iloc[0]
        arma = str(kill["arma"])
        jogador_info = jogadores_dict.get(killer_steamid, {})

        highlights.append({
            "tipo_highlight": "Opening Kill",
            "killer_steamid": killer_steamid,
            "killer_nome": str(jogador_info.get("nome", kill["killer_nome"])),
            "round": int(round_num),
            "round_num": int(round_num),
            "tick_inicio": int(kill["tick"]),
            "tick_fim": int(kill["tick"]),
            "arma": arma,
            "weapon": arma,
            "kills": 1,
            "headshots": int(bool(kill["headshot"])),
            "opening_kill": True,
            "descricao": f"Abriu o round {round_num} com impacto",
            "pontos": 35 + (8 if bool(kill["headshot"]) else 0)
        })

    highlights = sorted(
        highlights,
        key=lambda h: (
            int(h.get("pontos", 0)),
            int(h.get("kills", 0)),
            int(h.get("headshots", 0))
        ),
        reverse=True
    )

    return highlights[:8]


# ==============================
# ROUNDS / INÍCIO REAL DA PARTIDA
# ==============================
round_end = parser.parse_event("round_end")

rounds_validos = round_end[
    (round_end["round"] > 1) &
    (round_end["winner"].notna())
].copy()

ranges_rounds = definir_ranges_rounds(round_end)

rounds_jogados = len(rounds_validos)

knife_round = round_end[round_end["round"] == 1]

if not knife_round.empty:
    tick_inicio_partida = int(knife_round.iloc[0]["tick"])
else:
    tick_inicio_partida = 0

if rounds_jogados <= 0:
    rounds_jogados = 1

# ==============================
# TIMES INICIAIS
# ==============================
player_team = parser.parse_event("player_team")

df_times = player_team[
    (player_team["isbot"] == False) &
    (player_team["disconnect"] == False)
].copy()

trocas_por_tick = df_times.groupby("tick").size().reset_index(name="qtd")
tick_virada = int(trocas_por_tick.sort_values("qtd", ascending=False).iloc[0]["tick"])

antes_virada = df_times[df_times["tick"] < tick_virada].copy()

times_iniciais = (
    antes_virada
    .sort_values("tick")
    .groupby("user_steamid")
    .tail(1)
    .sort_values(["team", "user_name"])
)

# ==============================
# PLACAR POR TIME INICIAL
# ==============================
placar_time_2 = 0  # TR inicial
placar_time_3 = 0  # CT inicial

for _, row in rounds_validos.iterrows():
    winner = row["winner"]
    tick_round = int(row["tick"])

    if tick_round < tick_virada:
        if winner == "T":
            placar_time_2 += 1
        elif winner == "CT":
            placar_time_3 += 1
    else:
        if winner == "T":
            placar_time_3 += 1
        elif winner == "CT":
            placar_time_2 += 1

jogadores = {}

for _, row in times_iniciais.iterrows():
    steamid = str(row["user_steamid"])

    jogadores[steamid] = {
        "nome": row["user_name"],
        "steamid": steamid,
        "time_inicial": int(row["team"]),
        "kills": 0,
        "deaths": 0,
        "assists": 0,
        "hs": 0,
        "damage": 0,
        "shots": 0
    }

# ==============================
# KILLS / DEATHS / ASSISTS / HS
# ==============================
kills = parser.parse_event("player_death")

kills_validas = kills[
    (kills["tick"] > tick_inicio_partida) &
    (kills["weapon"] != "world") &
    (kills["attacker_steamid"].notna()) &
    (kills["user_steamid"].notna())
].copy()

for _, row in kills_validas.iterrows():
    attacker = str(row["attacker_steamid"])
    victim = str(row["user_steamid"])

    if attacker == victim:
        continue

    if attacker in jogadores:
        jogadores[attacker]["kills"] += 1

        if bool(row["headshot"]):
            jogadores[attacker]["hs"] += 1

    if victim in jogadores:
        jogadores[victim]["deaths"] += 1

    if pd.notna(row["assister_steamid"]):
        assister = str(row["assister_steamid"])

        if assister in jogadores and assister != attacker and assister != victim:
            jogadores[assister]["assists"] += 1

# ==============================
# HIGHLIGHTS REAIS
# ==============================
highlights = gerar_highlights_reais(kills_validas, ranges_rounds, jogadores)

# ==============================
# DANO / ADR
# ==============================
hurt = parser.parse_event("player_hurt")

hurt_validos = hurt[
    (hurt["tick"] > tick_inicio_partida) &
    (hurt["attacker_steamid"].notna()) &
    (hurt["user_steamid"].notna()) &
    (hurt["weapon"].notna()) &
    (hurt["weapon"] != "") &
    (hurt["dmg_health"] > 0)
].copy()

for _, row in hurt_validos.iterrows():
    attacker = str(row["attacker_steamid"])
    victim = str(row["user_steamid"])

    if attacker == victim:
        continue

    if attacker in jogadores:
        jogadores[attacker]["damage"] += int(row["dmg_health"])

# ==============================
# TIROS DISPARADOS
# ==============================
try:
    weapon_fire = parser.parse_event("weapon_fire")

    tiros_validos = weapon_fire[
        (weapon_fire["tick"] > tick_inicio_partida) &
        (weapon_fire["user_steamid"].notna())
    ].copy()

    for _, row in tiros_validos.iterrows():
        steamid = str(row["user_steamid"])

        if steamid in jogadores:
            jogadores[steamid]["shots"] += 1

except Exception as erro:
    print(f"AVISO: não foi possível ler weapon_fire: {erro}")

# ==============================
# RESULTADO FINAL
# ==============================
resultado = []

for steamid, dados in jogadores.items():
    kills_qtd = dados["kills"]
    deaths_qtd = dados["deaths"]
    assists_qtd = dados["assists"]
    hs_qtd = dados["hs"]
    damage_qtd = dados["damage"]
    shots_qtd = dados["shots"]

    diff = kills_qtd - deaths_qtd
    kd = kills_qtd / deaths_qtd if deaths_qtd > 0 else kills_qtd
    hs_percent = (hs_qtd / kills_qtd * 100) if kills_qtd > 0 else 0
    adr = damage_qtd / rounds_jogados if rounds_jogados > 0 else 0

    accuracy = (kills_qtd / shots_qtd * 100) if shots_qtd > 0 else 0

    rating = (
        (kills_qtd * 2.0) +
        (assists_qtd * 0.7) +
        (damage_qtd / 100) +
        (diff * 1.2) +
        (hs_qtd * 0.3)
    )

    resultado.append({
        "Jogador": dados["nome"],
        "SteamID": steamid,
        "Time": "TR" if dados["time_inicial"] == 2 else "CT",
        "Kills": kills_qtd,
        "Deaths": deaths_qtd,
        "Assists": assists_qtd,
        "Diff": diff,
        "K/D": round(kd, 2),
        "HS": hs_qtd,
        "HS %": round(hs_percent, 1),
        "Damage": damage_qtd,
        "ADR": round(adr, 2),
        "Shots": shots_qtd,
        "Aproveitamento %": round(accuracy, 2),
        "Rating": round(rating, 2)
    })

df_resultado = pd.DataFrame(resultado)

df_resultado = df_resultado.sort_values(
    by=["Rating", "Kills", "Diff", "ADR"],
    ascending=[False, False, False, False]
)

# ==============================
# MVP
# ==============================
mvp = df_resultado.iloc[0]

# ==============================
# PRINT
# ==============================
print("=" * 130)
print("ESTATÍSTICAS DA PARTIDA")
print("=" * 130)
print(f"Demo: {DEMO_PATH}")
print(f"Rounds válidos: {rounds_jogados}")
print(f"Tick início da partida oficial: {tick_inicio_partida}")
print(f"Tick da virada de lado: {tick_virada}")
print(f"Placar: CT inicial {placar_time_3} x {placar_time_2} TR inicial")
print(f"Highlights gerados: {len(highlights)}")
print("-" * 130)

print(df_resultado.to_string(index=False))

print("\n" + "=" * 130)
print("MVP DA PARTIDA")
print("=" * 130)
print(f"🏆 MVP: {mvp['Jogador']}")
print(f"Kills: {mvp['Kills']}")
print(f"Deaths: {mvp['Deaths']}")
print(f"Assists: {mvp['Assists']}")
print(f"Diff: {mvp['Diff']}")
print(f"K/D: {mvp['K/D']}")
print(f"HS: {mvp['HS']} | HS%: {mvp['HS %']}%")
print(f"Damage: {mvp['Damage']}")
print(f"ADR: {mvp['ADR']}")
print(f"Shots: {mvp['Shots']}")
print(f"Aproveitamento: {mvp['Aproveitamento %']}%")
print(f"Rating: {mvp['Rating']}")

print("\n" + "=" * 130)
print("HIGHLIGHTS DA PARTIDA")
print("=" * 130)

if len(highlights) == 0:
    print("Nenhum highlight real encontrado.")
else:
    for idx, h in enumerate(highlights[:8], start=1):
        print(
            f"{idx}. {h['tipo_highlight']} | "
            f"{h['killer_nome']} | "
            f"Round {h['round']} | "
            f"{h['arma']} | "
            f"{h['kills']} kill(s) | "
            f"{h['headshots']} HS | "
            f"{h['pontos']} pts"
        )

# ==============================
# EXPORTAR JSON
# ==============================
saida = {
    "demo": DEMO_PATH,
    "rounds_validos": int(rounds_jogados),
    "tick_inicio_partida": int(tick_inicio_partida),
    "tick_virada": int(tick_virada),
    "placar": {
        "ct_inicial": int(placar_time_3),
        "tr_inicial": int(placar_time_2)
    },
    "mvp": {
        "jogador": str(mvp["Jogador"]),
        "steamid": str(mvp["SteamID"]),
        "kills": int(mvp["Kills"]),
        "deaths": int(mvp["Deaths"]),
        "assists": int(mvp["Assists"]),
        "diff": int(mvp["Diff"]),
        "kd": float(mvp["K/D"]),
        "hs": int(mvp["HS"]),
        "hs_percent": float(mvp["HS %"]),
        "damage": int(mvp["Damage"]),
        "adr": float(mvp["ADR"]),
        "shots": int(mvp["Shots"]),
        "aproveitamento_percent": float(mvp["Aproveitamento %"]),
        "rating": float(mvp["Rating"])
    },
    "jogadores": df_resultado.to_dict(orient="records"),
    "highlights": highlights
}

nome_json = os.path.splitext(os.path.basename(DEMO_PATH))[0] + "_resultado.json"
caminho_json = os.path.join(os.path.dirname(DEMO_PATH), nome_json)

with open(caminho_json, "w", encoding="utf-8") as f:
    json.dump(saida, f, ensure_ascii=False, indent=4)

print(f"\nArquivo JSON gerado: {caminho_json}")