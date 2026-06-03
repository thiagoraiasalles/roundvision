import pandas as pd
from demoparser2 import DemoParser

DEMO_PATH = "../uploads/demos/partida.dem"

parser = DemoParser(DEMO_PATH)

player_team = parser.parse_event("player_team")

print("=" * 60)
print("PLAYER_TEAM")
print("=" * 60)

print("\nCOLUNAS:\n")
print(player_team.columns)

print("\nPRIMEIROS REGISTROS:\n")
print(player_team.head(30))

# Remove bots e desconexões
df = player_team[
    (player_team["isbot"] == False) &
    (player_team["disconnect"] == False)
].copy()

# Conta quantas mudanças aconteceram por tick
trocas_por_tick = df.groupby("tick").size().reset_index(name="qtd")

# Provável virada de lado: tick com várias trocas ao mesmo tempo
provavel_virada = trocas_por_tick.sort_values("qtd", ascending=False).iloc[0]

tick_virada = provavel_virada["tick"]

print("\n" + "=" * 60)
print("PROVÁVEL VIRADA DE LADO")
print("=" * 60)
print(f"Tick da virada: {tick_virada}")
print(f"Quantidade de trocas nesse tick: {provavel_virada['qtd']}")

# Pega apenas registros antes da virada
antes_virada = df[df["tick"] < tick_virada].copy()

# Para cada jogador, pega o último time válido antes da virada
times_iniciais = (
    antes_virada
    .sort_values("tick")
    .groupby("user_steamid")
    .tail(1)
    .sort_values(["team", "user_name"])
)

print("\n" + "=" * 60)
print("TIMES INICIAIS DA PARTIDA")
print("=" * 60)

for team_id, nome_time in [(2, "TR / Team 2"), (3, "CT / Team 3")]:
    jogadores = times_iniciais[times_iniciais["team"] == team_id]

    print(f"\n{nome_time}:")
    for _, row in jogadores.iterrows():
        print(f"- {row['user_name']} | SteamID: {row['user_steamid']} | Tick: {row['tick']}")

print("\n" + "=" * 60)
print("RESUMO")
print("=" * 60)
print(times_iniciais[["user_name", "user_steamid", "team", "tick"]])