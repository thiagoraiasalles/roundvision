const fs = require("fs");
const db = require("../config/database");

async function buscarPartidaCompleta(partidaId) {
    const [partidas] = await db.execute(
        `
        SELECT
            id,
            demo_nome,
            demo_caminho,
            json_caminho,
            mapa,
            rounds_validos,
            ct_inicial_score,
            tr_inicial_score,
            mvp_nome,
            mvp_steamid,
            mvp_rating,
            criado_em
        FROM partidas
        WHERE id = ?
        `,
        [partidaId]
    );

    if (partidas.length === 0) {
        return null;
    }

    const partida = partidas[0];

    const [jogadores] = await db.execute(
        `
        SELECT
            steamid,
            jogador,
            nome_steam,
            avatar_url,
            perfil_url,
            time_inicial,
            kills,
            deaths,
            assists,
            diff_kd,
            kd,
            hs,
            hs_percent,
            damage,
            adr,
            shots,
            aproveitamento_percent,
            rating
        FROM estatisticas_jogadores
        WHERE partida_id = ?
        ORDER BY rating DESC, kills DESC, adr DESC
        `,
        [partidaId]
    );

    const mvpJogador = jogadores.find(
        (jogador) => String(jogador.steamid) === String(partida.mvp_steamid)
    );

    const highlights = lerHighlightsDoJson(partida.json_caminho, jogadores);

    return {
        demo: partida.demo_caminho,
        mapa: partida.mapa,
        rounds_validos: partida.rounds_validos,
        placar: {
            ct_inicial: partida.ct_inicial_score,
            tr_inicial: partida.tr_inicial_score
        },
        mvp: {
            jogador: partida.mvp_nome,
            steamid: partida.mvp_steamid,
            nome_steam: mvpJogador?.nome_steam || null,
            avatar_url: mvpJogador?.avatar_url || null,
            perfil_url: mvpJogador?.perfil_url || null,
            kills: mvpJogador?.kills || 0,
            deaths: mvpJogador?.deaths || 0,
            assists: mvpJogador?.assists || 0,
            diff: mvpJogador?.diff_kd || 0,
            kd: mvpJogador?.kd || 0,
            hs: mvpJogador?.hs || 0,
            hs_percent: mvpJogador?.hs_percent || 0,
            damage: mvpJogador?.damage || 0,
            adr: mvpJogador?.adr || 0,
            shots: mvpJogador?.shots || 0,
            aproveitamento_percent: mvpJogador?.aproveitamento_percent || 0,
            rating: mvpJogador?.rating || partida.mvp_rating || 0
        },
        jogadores: jogadores.map((jogador) => ({
            Jogador: jogador.jogador,
            NomeSteam: jogador.nome_steam,
            AvatarURL: jogador.avatar_url,
            PerfilURL: jogador.perfil_url,
            SteamID: jogador.steamid,
            Time: jogador.time_inicial,
            Kills: jogador.kills,
            Deaths: jogador.deaths,
            Assists: jogador.assists,
            Diff: jogador.diff_kd,
            "K/D": jogador.kd,
            HS: jogador.hs,
            "HS %": jogador.hs_percent,
            Damage: jogador.damage,
            ADR: jogador.adr,
            Shots: jogador.shots,
            "Aproveitamento %": jogador.aproveitamento_percent,
            Rating: jogador.rating
        })),
        highlights
    };
}

function lerHighlightsDoJson(caminhoJson, jogadoresBanco = []) {
    try {
        if (!caminhoJson || !fs.existsSync(caminhoJson)) {
            return [];
        }

        const conteudo = fs.readFileSync(caminhoJson, "utf8");
        const json = JSON.parse(conteudo);

        if (!Array.isArray(json.highlights)) {
            return [];
        }

        return json.highlights.map((highlight) => {
            const steamid = String(
                highlight.killer_steamid ||
                highlight.steamid ||
                highlight.SteamID ||
                ""
            );

            const jogadorBanco = jogadoresBanco.find(
                (jogador) => String(jogador.steamid) === steamid
            );

            return {
                ...highlight,

                killer_steamid: steamid || highlight.killer_steamid || null,
                killer_nome:
                    jogadorBanco?.nome_steam ||
                    highlight.killer_nome ||
                    jogadorBanco?.jogador ||
                    highlight.jogador ||
                    "-",

                jogador:
                    jogadorBanco?.nome_steam ||
                    highlight.killer_nome ||
                    jogadorBanco?.jogador ||
                    "-",

                nome:
                    jogadorBanco?.nome_steam ||
                    highlight.killer_nome ||
                    jogadorBanco?.jogador ||
                    "-",

                avatar_url: jogadorBanco?.avatar_url || highlight.avatar_url || null,
                AvatarURL: jogadorBanco?.avatar_url || highlight.AvatarURL || null,
                perfil_url: jogadorBanco?.perfil_url || highlight.perfil_url || null
            };
        });

    } catch (erro) {
        console.error("⚠️ Erro ao ler highlights do JSON:", erro.message);
        return [];
    }
}

module.exports = { buscarPartidaCompleta };