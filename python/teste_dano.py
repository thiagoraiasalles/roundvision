from demoparser2 import DemoParser
import pandas as pd

DEMO_PATH = r"E:\roundvision\uploads\demos\partida.dem"

parser = DemoParser(DEMO_PATH)

hurt = parser.parse_event("player_hurt")

print("=" * 80)
print("PLAYER_HURT")
print("=" * 80)

print("\nCOLUNAS:\n")
print(hurt.columns)

print("\nPRIMEIROS REGISTROS:\n")
print(hurt.head(30).to_string())