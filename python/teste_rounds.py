from demoparser2 import DemoParser
import pandas as pd

DEMO_PATH = r"E:\roundvision\uploads\demos\partida.dem"

parser = DemoParser(DEMO_PATH)

round_end = parser.parse_event("round_end")

# ==============================
# ROUNDS
# ==============================
round_end = parser.parse_event("round_end")

# Remove round 0 e rodada de faca/knife round
rounds_validos = round_end[
    (round_end["round"] > 1) &
    (round_end["winner"].notna())
].copy()

rounds_jogados = len(rounds_validos)

# Tick onde acabou a knife round
knife_round = round_end[round_end["round"] == 1]

if not knife_round.empty:
    tick_inicio_partida = int(knife_round.iloc[0]["tick"])
else:
    tick_inicio_partida = 0