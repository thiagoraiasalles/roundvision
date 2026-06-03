from demoparser2 import DemoParser

demo = DemoParser(
    r"E:\roundvision\uploads\demos\2026-05-30__2224__1__27068669__de_overpass__team-murilean__vs__team-bombonier1.dem"
)

# =====================================
# PLAYER SPAWN
# =====================================

spawns = demo.parse_event("player_spawn")

print("=" * 60)
print("PLAYER_SPAWN")
print("=" * 60)

print("\nCOLUNAS:\n")
print(spawns.columns)

print("\nPRIMEIROS REGISTROS:\n")
print(spawns.head(20))

# =====================================
# ROUND END
# =====================================

rounds = demo.parse_event("round_end")

print("\n" + "=" * 60)
print("ROUND_END")
print("=" * 60)

print("\nCOLUNAS:\n")
print(rounds.columns)

print("\nULTIMOS ROUNDS:\n")
print(rounds.tail(20))