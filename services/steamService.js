const axios = require("axios");

function temSteamApiKey() {
    return Boolean(process.env.STEAM_API_KEY && process.env.STEAM_API_KEY.trim() !== "");
}

async function buscarPerfisSteam(steamids = []) {
    if (!temSteamApiKey()) {
        console.log("ℹ️ STEAM_API_KEY não configurada. Continuando sem avatars da Steam.");
        return {};
    }

    if (!Array.isArray(steamids) || steamids.length === 0) {
        return {};
    }

    const idsLimpos = [
        ...new Set(
            steamids
                .filter(Boolean)
                .map((id) => String(id).trim())
                .filter((id) => id.length > 0)
        )
    ];

    if (idsLimpos.length === 0) {
        return {};
    }

    try {
        const resposta = await axios.get(
            "https://api.steampowered.com/ISteamUser/GetPlayerSummaries/v2/",
            {
                params: {
                    key: process.env.STEAM_API_KEY,
                    steamids: idsLimpos.join(",")
                },
                timeout: 10000
            }
        );

        const players = resposta.data?.response?.players || [];
        const perfis = {};

        for (const player of players) {
            const steamid = String(player.steamid);

            perfis[steamid] = {
                steamid,
                nome_steam: player.personaname || null,
                avatar: player.avatar || null,
                avatar_medium: player.avatarmedium || null,
                avatar_full: player.avatarfull || null,
                perfil_url: player.profileurl || null
            };
        }

        return perfis;

    } catch (erro) {
        console.error("⚠️ Erro ao buscar perfis Steam. Continuando sem avatars.");
        console.error(erro.message);
        return {};
    }
}

async function buscarPerfilSteam(steamid) {
    const perfis = await buscarPerfisSteam([steamid]);
    return perfis[String(steamid)] || null;
}

module.exports = {
    buscarPerfisSteam,
    buscarPerfilSteam,
    temSteamApiKey
};