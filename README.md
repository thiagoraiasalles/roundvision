# RoundVision

[![Apoie no Ko-fi](https://img.shields.io/badge/Apoie%20no-Ko--fi-ff5f5f?style=for-the-badge\&logo=kofi\&logoColor=white)](https://ko-fi.com/thiagoraia)

## Sobre o projeto

**RoundVision** é um sistema para campeonatos e partidas de **Counter-Strike 2** que processa automaticamente arquivos de demo `.dem`, gera estatísticas completas dos jogadores e exibe tudo em um painel visual moderno para TV.

A ideia do projeto é transformar o fim de cada partida em uma experiência parecida com transmissão profissional, mostrando MVP, placar, destaques, melhores jogadas, rankings e estatísticas de forma automática, animada e visualmente bonita.

O RoundVision foi criado para facilitar campeonatos internos, eventos presenciais, torneios entre amigos, lan houses, comunidades e organizações que querem apresentar os resultados das partidas de CS2 de um jeito mais profissional.

## O que o RoundVision faz

* Monitora automaticamente uma pasta de uploads de demos.
* Processa arquivos `.dem` do CS2.
* Gera estatísticas dos jogadores.
* Calcula MVP da partida.
* Identifica highlights reais por round.
* Detecta multi-kills, 2K, 3K, 4K, ACE, headshots, knife kills e opening kills.
* Consulta avatares e nomes da Steam, quando configurado.
* Salva os dados em banco MySQL.
* Exibe um painel TV moderno em tempo real.
* Mostra countdown, animações, sons e efeitos visuais.
* Mostra tela de MVP com reveal cinematográfico.
* Mostra tela de melhores jogadas da partida.
* Mostra scoreboard completo com todos os jogadores.
* Usa vídeos de tema como fundo para os highlights.

## Objetivo

O objetivo do RoundVision é automatizar a apresentação pós-partida de campeonatos de CS2.

Em vez de alguém precisar montar placar, MVP e estatísticas manualmente, o sistema faz tudo sozinho a partir da demo da partida.

Fluxo básico:

```txt
Upload da demo .dem
↓
Parser processa a partida
↓
Sistema identifica estatísticas e highlights
↓
Dados são salvos no banco
↓
Painel TV exibe o resumo automaticamente
```

## Recursos principais

### Parser de demos

O sistema utiliza Python para processar a demo da partida e extrair informações como:

* Kills
* Deaths
* Assists
* Headshots
* HS%
* Damage
* ADR
* K/D
* Rating
* Tiros disparados
* Aproveitamento
* Placar
* Rounds válidos
* MVP
* Highlights por round

### Painel TV

O painel TV foi feito para ser exibido em telões, TVs ou monitores durante campeonatos.

Ele possui:

* Tela de espera
* Tela de processamento
* Countdown com som
* Flash cinematográfico
* Reveal do MVP
* Nome do MVP aparecendo letra por letra
* Estatísticas com efeitos sonoros
* Tela de melhores jogadas
* Vídeos de fundo por tema
* Scoreboard final com todos os jogadores

### Highlights

O RoundVision identifica destaques automaticamente, como:

* ACE
* 4K
* 3K
* 2K
* Opening Kill
* Headshot
* Knife Kill
* Jogadas de maior impacto por round

Esses highlights são usados na tela de melhores jogadas da partida.

### Integração Steam

Quando configurado com uma Steam API Key, o sistema pode buscar:

* Nome público do jogador na Steam
* Avatar
* Link do perfil

Caso a chave Steam não esteja configurada, o sistema continua funcionando normalmente usando os nomes da demo.

## Tecnologias utilizadas

* Node.js
* Express
* Socket.IO
* MySQL
* Python
* demoparser2
* HTML
* CSS
* JavaScript
* Steam Web API

## Estrutura do projeto

```txt
roundvision/
├─ app.js
├─ package.json
├─ .env.example
├─ README.md
├─ config/
├─ database/
├─ parser/
├─ python/
│  ├─ estatisticas_partida.py
│  └─ requirements.txt
├─ public/
│  ├─ tv.html
│  ├─ css/
│  ├─ js/
│  └─ videos/
├─ services/
├─ sockets/
├─ uploads/
│  └─ demos/
└─ watcher/
```

## Instalação

Clone o repositório:

```bash
git clone https://github.com/SEU-USUARIO/roundvision.git
cd roundvision
```

Instale as dependências do Node.js:

```bash
npm install
```

Crie o arquivo `.env` com base no `.env.example`:

```env
PORT=3000

DB_HOST=localhost
DB_USER=root
DB_PASS=
DB_NAME=roundvision

WATCH_FOLDER=E:\roundvision\uploads\demos

STEAM_API_KEY=
```

Instale as dependências Python:

```bash
cd python
python -m venv venv
.\venv\Scripts\pip install -r requirements.txt
```

Volte para a raiz do projeto:

```bash
cd ..
```

Inicie o sistema:

```bash
node app.js
```

Acesse o painel TV:

```txt
http://localhost:3000/tv.html
```

## Banco de dados

O projeto utiliza MySQL para armazenar partidas e estatísticas dos jogadores.

Antes de iniciar, crie o banco:

```sql
CREATE DATABASE roundvision;
```

Depois importe ou crie as tabelas necessárias conforme os scripts SQL do projeto.

## Como usar

1. Inicie o sistema com `node app.js`.
2. Abra o painel TV no navegador.
3. Coloque uma demo `.dem` na pasta configurada em `WATCH_FOLDER`.
4. O sistema detecta a demo automaticamente.
5. O parser processa a partida.
6. O painel exibe o resumo, MVP, highlights e scoreboard final.

## Vídeos de tema

O RoundVision pode usar vídeos de fundo para a tela de highlights.

Pasta recomendada:

```txt
public/videos/
```

Exemplos:

```txt
highlight-theme.mp4
ace-theme.mp4
multikill-theme.mp4
headshot-theme.mp4
knife-theme.mp4
opening-theme.mp4
```

Esses vídeos são usados para deixar a apresentação mais visual e profissional.

## Segurança

Não envie para o GitHub:

```txt
.env
node_modules/
venv/
uploads/demos/*.dem
uploads/demos/*.json
chaves de API
senhas de banco
```

Use sempre um `.env.example` para mostrar quais variáveis precisam ser configuradas.

## Apoie o projeto

O RoundVision é gratuito e open-source.

Se esse projeto te ajudou, se você usou em um campeonato, ou se quer apoiar novas melhorias, considere fazer uma doação:

[☕ Apoiar no Ko-fi](https://ko-fi.com/thiagoraia)

Sua contribuição ajuda a manter o projeto evoluindo com novas telas, recursos, integração com rankings, melhorias no parser e novas animações.

## Ideias futuras

Algumas melhorias planejadas:

* Ranking geral do campeonato
* Histórico de partidas
* Top MVPs
* Jogador com mais ACEs
* Jogador com mais 3K/4K
* Tela de ranking geral para TV
* Sistema de times/campeonatos
* Dashboard administrativo
* Upload web de demos
* Exportação de estatísticas
* Geração automática de artes pós-partida

## Licença

Este projeto é distribuído sob a licença MIT.

Você pode usar, modificar e contribuir com o RoundVision, mantendo os créditos do projeto original.


## Banco de dados

O projeto utiliza MySQL.

Para criar o banco e as tabelas, execute o arquivo:

```bash
database/roundvision_database.sql
