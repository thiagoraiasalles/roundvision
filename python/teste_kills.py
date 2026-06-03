from demoparser2 import DemoParser

DEMO_PATH = r"E:\roundvision\uploads\demos\partida.dem"

parser = DemoParser(DEMO_PATH)

kills = parser.parse_event("player_death")

print("=" * 60)
print("PLAYER_DEATH")
print("=" * 60)

print("\nCOLUNAS:\n")
print(kills.columns)

print("\nPRIMEIROS REGISTROS:\n")
print(kills.head(30).to_string())