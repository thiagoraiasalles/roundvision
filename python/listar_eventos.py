from demoparser2 import DemoParser

demo = DemoParser(
    r"E:\roundvision\uploads\demos\2026-05-30__2224__1__27068669__de_overpass__team-murilean__vs__team-bombonier1.dem"
)

try:
    eventos = demo.list_game_events()

    print("\nEVENTOS DISPONIVEIS:\n")

    for evento in eventos:
        print(evento)

except Exception as erro:
    print(erro)