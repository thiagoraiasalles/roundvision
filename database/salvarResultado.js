const path = require("path");
const db = require("../config/database");
const { buscarPerfisSteam } = require("../services/steamService");

async function salvarResultado(caminhoDemo, caminhoJson, resultado) {
    const conexao = await db.getConnection();

    try {
        await conexao.beginTransaction();

        const demoNome = path.basename(caminhoDemo);

        let mapa = null;
        const matchMapa = demoNome.match(/__(de_[a-zA-Z0-9_]+)__/);

        if (matchMapa) {
            mapa = matchMapa[1];
        }

        // ==============================
        // BUSCAR PERFIS STEAM
        // ==============================
        const steamids = Array.isArray(resultado.jogadores)
            ? resultado.jogadores.map((jogador) => jogador.SteamID)
            : [];

        const perfisSteam = await buscarPerfisSteam(steamids);

        // ==============================
        // ANEXAR DADOS STEAM NO MVP
        // ==============================
        if (resultado.mvp?.steamid) {
            const perfilMvp = perfisSteam[String(resultado.mvp.steamid)] || {};

            resultado.mvp.nome_steam = perfilMvp.nome_steam || null;
            resultado.mvp.avatar_url = perfilMvp.avatar_full || null;
            resultado.mvp.perfil_url = perfilMvp.perfil_url || null;
        }

        // ==============================
        // SALVAR PARTIDA
        // ==============================
        const [partidaResult] = await conexao.execute(
            `
            INSERT INTO partidas (
                demo_nome,
                demo_caminho,
                json_caminho,
                mapa,
                rounds_validos,
                ct_inicial_score,
                tr_inicial_score,
                mvp_steamid,
                mvp_nome,
                mvp_rating
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `,
            [
                demoNome,
                caminhoDemo,
                caminhoJson,
                mapa,
                resultado.rounds_validos || 0,
                resultado.placar?.ct_inicial || 0,
                resultado.placar?.tr_inicial || 0,
                resultado.mvp?.steamid || null,
                resultado.mvp?.jogador || null,
                resultado.mvp?.rating || 0
            ]
        );

        const partidaId = partidaResult.insertId;

        // ==============================
        // SALVAR ESTATÍSTICAS DOS JOGADORES
        // ==============================
        if (Array.isArray(resultado.jogadores)) {
            for (const jogador of resultado.jogadores) {
                const perfilSteam = perfisSteam[String(jogador.SteamID)] || {};

                // Anexa dados da Steam no JSON que será enviado para o painel TV
                jogador.NomeSteam = perfilSteam.nome_steam || null;
                jogador.AvatarURL = perfilSteam.avatar_full || null;
                jogador.PerfilURL = perfilSteam.perfil_url || null;

                await conexao.execute(
                    `
                    INSERT INTO estatisticas_jogadores (
                        partida_id,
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
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    `,
                    [
                        partidaId,
                        jogador.SteamID,
                        jogador.Jogador,
                        jogador.NomeSteam,
                        jogador.AvatarURL,
                        jogador.PerfilURL,
                        jogador.Time,
                        jogador.Kills || 0,
                        jogador.Deaths || 0,
                        jogador.Assists || 0,
                        jogador.Diff || 0,
                        jogador["K/D"] || 0,
                        jogador.HS || 0,
                        jogador["HS %"] || 0,
                        jogador.Damage || 0,
                        jogador.ADR || 0,
                        jogador.Shots || 0,
                        jogador["Aproveitamento %"] || 0,
                        jogador.Rating || 0
                    ]
                );
            }
        }

        await conexao.commit();

        return {
            sucesso: true,
            partidaId,
            demoNome,
            jogadores: resultado.jogadores?.length || 0
        };

    } catch (erro) {
        await conexao.rollback();
        throw erro;
    } finally {
        conexao.release();
    }
}

module.exports = { salvarResultado };