const socket = io();

const idleScreen = document.getElementById("idleScreen");
const loadingScreen = document.getElementById("loadingScreen");
const countdownScreen = document.getElementById("countdownScreen");
const mvpRevealScreen = document.getElementById("mvpRevealScreen");
const highlightsScreen = document.getElementById("highlightsScreen");
const resultScreen = document.getElementById("resultScreen");
const flashScreen = document.getElementById("flashScreen");

const loadingTitle = document.getElementById("loadingTitle");
const loadingMessage = document.getElementById("loadingMessage");
const countNumber = document.getElementById("countNumber");

const stepUpload = document.getElementById("stepUpload");
const stepParser = document.getElementById("stepParser");
const stepStats = document.getElementById("stepStats");
const stepSave = document.getElementById("stepSave");

let timerIdle = null;
let ultimoResultado = null;

let audioCtx = null;
let somLiberado = false;

const soundUnlock = document.getElementById("soundUnlock");

// ==============================
// SOM / AUDIO
// ==============================
function liberarSom() {
    try {
        if (!audioCtx) {
            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }

        if (audioCtx.state === "suspended") {
            audioCtx.resume();
        }

        somLiberado = true;

        if (soundUnlock) {
            soundUnlock.classList.add("hidden");
        }

        tocarSomLiberado();
    } catch (erro) {
        console.warn("Não foi possível liberar áudio:", erro);
    }
}

if (soundUnlock) {
    soundUnlock.addEventListener("click", liberarSom);
}

document.addEventListener("click", () => {
    if (!somLiberado) {
        liberarSom();
    }
}, { once: true });

document.addEventListener("keydown", () => {
    if (!somLiberado) {
        liberarSom();
    }
}, { once: true });

// ==============================
// TELAS
// ==============================
function showScreen(screen) {
    [
        idleScreen,
        loadingScreen,
        countdownScreen,
        mvpRevealScreen,
        highlightsScreen,
        resultScreen
    ].forEach((item) => {
        if (item) {
            item.classList.remove("active");
        }
    });

    if (screen) {
        screen.classList.add("active");
    }
}

function resetSteps() {
    [stepUpload, stepParser, stepStats, stepSave].forEach((step) => {
        if (step) {
            step.classList.remove("active");
        }
    });
}

function setStep(step) {
    resetSteps();

    if (step === "upload") {
        stepUpload?.classList.add("active");
    }

    if (step === "parser") {
        stepUpload?.classList.add("active");
        stepParser?.classList.add("active");
    }

    if (step === "estatisticas") {
        stepUpload?.classList.add("active");
        stepParser?.classList.add("active");
        stepStats?.classList.add("active");
    }

    if (step === "banco") {
        stepUpload?.classList.add("active");
        stepParser?.classList.add("active");
        stepStats?.classList.add("active");
        stepSave?.classList.add("active");
    }
}

// ==============================
// SOCKET
// ==============================
socket.on("connect", () => {
    console.log("Painel TV conectado ao RoundVision");
});

socket.on("painel:status", (dados) => {
    console.log(dados.mensagem || "Socket conectado");
});

socket.on("demo:detectada", (dados) => {
    clearTimeout(timerIdle);

    showScreen(loadingScreen);
    setStep("upload");

    loadingTitle.textContent = "Nova partida detectada";
    loadingMessage.textContent = `Capturando upload: ${dados.nomeDemo || "demo recebida"}`;
});

socket.on("demo:processando", (dados) => {
    showScreen(loadingScreen);

    if (dados.etapa === "upload") {
        setStep("parser");
    } else if (dados.etapa === "estatisticas") {
        setStep("estatisticas");
    } else if (dados.etapa === "banco") {
        setStep("banco");
    }

    loadingTitle.textContent = "Processando partida";
    loadingMessage.textContent = dados.mensagem || "Analisando estatísticas da demo...";
});

socket.on("demo:resultado", async (dados) => {
    ultimoResultado = dados.resultado;

    clearTimeout(timerIdle);

    showScreen(loadingScreen);
    setStep("banco");

    loadingTitle.textContent = "Estatísticas concluídas";
    loadingMessage.textContent = "Preparando apresentação do resumo...";

    await delay(1000);

    iniciarCountdown(5, async () => {
        await executarFlashBranco();

        await executarRevealMvp(ultimoResultado);

        await executarHighlightsKills(ultimoResultado);

        renderResultado(ultimoResultado);
        showScreen(resultScreen);

        setTimeout(() => {
            animarDestaquesDosJogadores();
        }, 1200);

        timerIdle = setTimeout(() => {
            showScreen(idleScreen);
        }, 120000);
    });
});

socket.on("demo:erro", (dados) => {
    showScreen(loadingScreen);
    resetSteps();

    loadingTitle.textContent = "Erro ao processar demo";
    loadingMessage.textContent = dados.mensagem || "Falha desconhecida no processamento.";
});

// ==============================
// COUNTDOWN
// ==============================
function iniciarCountdown(segundos, callback) {
    let atual = segundos;

    countNumber.textContent = atual;
    showScreen(countdownScreen);

    tocarTickCountdown(atual);

    const intervalo = setInterval(() => {
        atual -= 1;

        if (atual <= 0) {
            clearInterval(intervalo);
            tocarImpactoFinal();

            setTimeout(() => {
                callback();
            }, 260);

            return;
        }

        countNumber.textContent = atual;
        tocarTickCountdown(atual);
    }, 1000);
}

// ==============================
// FLASH BRANCO
// ==============================
async function executarFlashBranco() {
    if (!flashScreen) {
        return;
    }

    flashScreen.classList.remove("active");
    void flashScreen.offsetWidth;
    flashScreen.classList.add("active");

    tocarFlashImpacto();

    await delay(430);

    flashScreen.classList.remove("active");
}

// ==============================
// REVEAL MVP
// ==============================
async function executarRevealMvp(resultado) {
    const mvp = resultado?.mvp || {};

    preencherRevealMvp(mvp);
    resetRevealStats();

    showScreen(mvpRevealScreen);

    prepararAnimacaoRevealMvp();

    tocarOvacaoForte();

    await delay(450);

    await escreverNomeLetraPorLetra(getNomeMvp(mvp));

    await delay(450);
    travarRevealStat("revealStatKills", "revealKills", mvp.kills ?? "-");

    await delay(500);
    travarRevealStat("revealStatKd", "revealKd", mvp.kd ?? "-");

    await delay(500);
    travarRevealStat("revealStatAdr", "revealAdr", mvp.adr ?? "-");

    await delay(500);
    travarRevealStat("revealStatRating", "revealRating", mvp.rating ?? "-");

    await delay(1700);
}

function preencherRevealMvp(mvp) {
    const nameEl = document.getElementById("revealMvpName");
    const avatarEl = document.getElementById("revealMvpAvatar");

    const nome = getNomeMvp(mvp);
    const avatarUrl = mvp.avatar_url || mvp.AvatarURL || null;

    if (nameEl) {
        nameEl.textContent = "";
        nameEl.classList.add("typing");
    }

    if (!avatarEl) {
        return;
    }

    avatarEl.classList.remove("zoom-in");

    if (avatarUrl) {
        avatarEl.innerHTML = `
            <img 
                src="${escapeAttribute(avatarUrl)}" 
                alt="${escapeAttribute(nome)}"
                onerror="this.parentElement.textContent='${getIniciais(nome)}'"
            >
        `;
    } else {
        avatarEl.textContent = getIniciais(nome);
    }
}

function prepararAnimacaoRevealMvp() {
    const avatarEl = document.getElementById("revealMvpAvatar");
    const contentEl = document.querySelector(".reveal-content");

    if (avatarEl) {
        avatarEl.classList.remove("zoom-in");
        void avatarEl.offsetWidth;
        avatarEl.classList.add("zoom-in");
    }

    if (contentEl) {
        contentEl.classList.remove("cinematic-pop");
        void contentEl.offsetWidth;
        contentEl.classList.add("cinematic-pop");
    }
}

async function escreverNomeLetraPorLetra(nome) {
    const nameEl = document.getElementById("revealMvpName");

    if (!nameEl) {
        return;
    }

    nameEl.innerHTML = "";

    const texto = String(nome || "-");
    const letras = Array.from(texto);

    letras.forEach((letra, index) => {
        const span = document.createElement("span");

        span.className = "letter";
        span.style.animationDelay = `${index * 0.045}s`;
        span.textContent = letra === " " ? "\u00A0" : letra;

        nameEl.appendChild(span);
    });

    tocarSequenciaNome(letras.length);

    await delay(Math.min(1300, letras.length * 45 + 460));
}

function resetRevealStats() {
    const statIds = [
        "revealStatKills",
        "revealStatKd",
        "revealStatAdr",
        "revealStatRating"
    ];

    statIds.forEach((id) => {
        const el = document.getElementById(id);
        if (el) {
            el.classList.remove("locked");
        }
    });

    const revealKills = document.getElementById("revealKills");
    const revealKd = document.getElementById("revealKd");
    const revealAdr = document.getElementById("revealAdr");
    const revealRating = document.getElementById("revealRating");

    if (revealKills) revealKills.textContent = "-";
    if (revealKd) revealKd.textContent = "-";
    if (revealAdr) revealAdr.textContent = "-";
    if (revealRating) revealRating.textContent = "-";
}

function travarRevealStat(cardId, valueId, valor) {
    const card = document.getElementById(cardId);
    const value = document.getElementById(valueId);

    if (value) {
        value.textContent = formatNumber(valor);
    }

    if (card) {
        card.classList.add("locked");
    }

    tocarTiroStat();
}

// ==============================
// HIGHLIGHTS REAIS / FALLBACK
// ==============================
async function executarHighlightsKills(resultado) {
    const highlights = gerarHighlightsKills(resultado);

    if (!highlights || highlights.length === 0) {
        return;
    }

    renderHighlightsKills(highlights);

    showScreen(highlightsScreen);

    await delay(300);

    const main = document.getElementById("highlightMain");
    const card2 = document.getElementById("highlightCard2");
    const card3 = document.getElementById("highlightCard3");
    const card4 = document.getElementById("highlightCard4");

    [main, card2, card3, card4].forEach((item) => {
        if (item) {
            item.classList.remove("show");
        }
    });

    if (main) {
        void main.offsetWidth;
        main.classList.add("show");
        tocarImpactoMvp();
    }

    await delay(750);

    if (card2) {
        card2.classList.add("show");
        tocarTiroStat();
    }

    await delay(420);

    if (card3) {
        card3.classList.add("show");
        tocarTiroStat();
    }

    await delay(420);

    if (card4) {
        card4.classList.add("show");
        tocarTiroStat();
    }

    await delay(2600);
}

function gerarHighlightsKills(resultado) {
    if (Array.isArray(resultado?.highlights) && resultado.highlights.length > 0) {
        return normalizarHighlightsReais(resultado);
    }

    return gerarHighlightsFallback(resultado);
}

function normalizarHighlightsReais(resultado) {
    const jogadores = resultado?.jogadores || [];

    return resultado.highlights
        .map((h, index) => {
            const steamid = h.killer_steamid || h.steamid || h.SteamID || null;
            const jogadorBase = jogadores.find((j) => {
                const sid = getValorJogador(j, "SteamID", "steamid");
                return String(sid) === String(steamid);
            });

            const nome = h.killer_nome
                || h.jogador
                || h.nome
                || getNomeJogador(jogadorBase)
                || "-";

            const tipo = h.tipo_highlight
                || h.tipo
                || h.tag
                || "Highlight";

            const arma = h.arma || h.weapon || h.Weapon || "-";
            const round = h.round_num || h.round || h.Round || "-";
            const pontos = h.pontos || h.score || h.points || 0;
            const kills = h.kills || h.kill_count || h.Kills || 1;

            return {
                origem: "real",
                rank: `TOP ${index + 1}`,
                tipo,
                jogador: jogadorBase || {
                    Jogador: nome,
                    SteamID: steamid,
                    AvatarURL: h.avatar_url || h.AvatarURL || null
                },
                titulo: nome,
                descricao: montarDescricaoHighlight(tipo, round, arma, kills),
                valor: pontos ? `${pontos} pts` : `${kills} kill${kills > 1 ? "s" : ""}`,
                round,
                arma,
                pontos,
                kills
            };
        })
        .sort((a, b) => Number(b.pontos || 0) - Number(a.pontos || 0))
        .slice(0, 4);
}

function gerarHighlightsFallback(resultado) {
    const jogadores = resultado?.jogadores || [];

    if (jogadores.length === 0) {
        return [];
    }

    const ordenadosKills = [...jogadores].sort((a, b) => {
        return Number(getValorJogador(b, "Kills", "kills") || 0)
            - Number(getValorJogador(a, "Kills", "kills") || 0);
    });

    const melhorHs = [...jogadores].sort((a, b) => {
        return Number(getValorJogador(b, "HS %", "hs_percent") || 0)
            - Number(getValorJogador(a, "HS %", "hs_percent") || 0);
    })[0];

    const highlights = [];

    ordenadosKills.slice(0, 3).forEach((jogador, index) => {
        const labels = ["Maior impacto", "Top fragger", "Pressão constante"];

        highlights.push({
            origem: "fallback",
            rank: `TOP ${index + 1}`,
            tipo: labels[index],
            jogador,
            titulo: getNomeJogador(jogador),
            descricao: index === 0
                ? "Jogador com mais eliminações na partida"
                : index === 1
                    ? "Segundo maior número de kills"
                    : "Terceiro destaque em eliminações",
            valor: `${getValorJogador(jogador, "Kills", "kills") || 0} kills`,
            round: "-",
            arma: "-",
            pontos: getValorJogador(jogador, "Kills", "kills") || 0,
            kills: getValorJogador(jogador, "Kills", "kills") || 0
        });
    });

    if (melhorHs) {
        highlights.push({
            origem: "fallback",
            rank: "HEADSHOT",
            tipo: "Headshot",
            jogador: melhorHs,
            titulo: getNomeJogador(melhorHs),
            descricao: "Melhor taxa de headshot",
            valor: `${formatNumber(getValorJogador(melhorHs, "HS %", "hs_percent"))}% HS`,
            round: "-",
            arma: "-",
            pontos: getValorJogador(melhorHs, "HS %", "hs_percent") || 0,
            kills: getValorJogador(melhorHs, "Kills", "kills") || 0
        });
    }

    return highlights.slice(0, 4);
}

function montarDescricaoHighlight(tipo, round, arma, kills) {
    const tipoUpper = String(tipo || "").toUpperCase();

    if (tipoUpper.includes("ACE")) {
        return `ACE no round ${round} usando ${arma}`;
    }

    if (tipoUpper.includes("CLUTCH")) {
        return `Clutch decisivo no round ${round}`;
    }

    if (tipoUpper.includes("4K")) {
        return `4 eliminações no round ${round}`;
    }

    if (tipoUpper.includes("3K")) {
        return `3 eliminações no round ${round}`;
    }

    if (tipoUpper.includes("OPENING")) {
        return `Abriu o round ${round} com impacto`;
    }

    if (tipoUpper.includes("HEADSHOT")) {
        return `Precisão fatal no round ${round}`;
    }

    return `${kills} kill${kills > 1 ? "s" : ""} no round ${round} com ${arma}`;
}

function renderHighlightsKills(highlights) {
    const main = highlights[0];

    if (!main) {
        return;
    }

    const mainRank = document.getElementById("highlightMainRank");
    const mainAvatar = document.getElementById("highlightMainAvatar");
    const mainTag = document.getElementById("highlightMainTag");
    const mainName = document.getElementById("highlightMainName");
    const mainDesc = document.getElementById("highlightMainDesc");
    const mainRound = document.getElementById("highlightMainRound");
    const mainWeapon = document.getElementById("highlightMainWeapon");
    const mainPoints = document.getElementById("highlightMainPoints");

    const jogador = main.jogador;
    const nome = main.titulo || getNomeJogador(jogador);
    const avatarUrl = getAvatarJogador(jogador);

    if (mainRank) mainRank.textContent = main.rank || "TOP 1";
    if (mainAvatar) mainAvatar.innerHTML = gerarAvatarInternoHtml(avatarUrl, nome);
    if (mainTag) mainTag.textContent = main.tipo || "Maior impacto";
    if (mainName) mainName.textContent = nome;
    if (mainDesc) mainDesc.textContent = main.descricao || "-";
    if (mainRound) mainRound.textContent = main.round || "-";
    if (mainWeapon) mainWeapon.textContent = main.arma || "-";
    if (mainPoints) mainPoints.textContent = main.pontos ? `${main.pontos}` : main.valor || "-";

    preencherHighlightCard(2, highlights[1]);
    preencherHighlightCard(3, highlights[2]);
    preencherHighlightCard(4, highlights[3]);
}

function preencherHighlightCard(numero, highlight) {
    const pos = document.getElementById(`highlightPos${numero}`);
    const name = document.getElementById(`highlightName${numero}`);
    const desc = document.getElementById(`highlightDesc${numero}`);
    const value = document.getElementById(`highlightValue${numero}`);

    if (!highlight) {
        if (pos) pos.textContent = `TOP ${numero}`;
        if (name) name.textContent = "-";
        if (desc) desc.textContent = "-";
        if (value) value.textContent = "-";
        return;
    }

    if (pos) pos.textContent = highlight.rank || highlight.tipo || `TOP ${numero}`;
    if (name) name.textContent = highlight.titulo || getNomeJogador(highlight.jogador);
    if (desc) desc.textContent = highlight.descricao || "-";
    if (value) value.textContent = highlight.valor || "-";
}

function gerarAvatarInternoHtml(avatarUrl, nome) {
    const iniciais = getIniciais(nome);

    if (avatarUrl) {
        return `
            <img 
                src="${escapeAttribute(avatarUrl)}" 
                alt="${escapeAttribute(nome)}"
                onerror="this.parentElement.textContent='${iniciais}'"
            >
        `;
    }

    return iniciais;
}

// ==============================
// RENDER RESULTADO
// ==============================
function renderResultado(resultado) {
    if (!resultado) {
        return;
    }

    const jogadores = resultado.jogadores || [];
    const mvp = resultado.mvp || {};

    const melhorAproveitamento = [...jogadores].sort((a, b) => {
        return Number(getValorJogador(b, "Aproveitamento %", "aproveitamento_percent") || 0)
            - Number(getValorJogador(a, "Aproveitamento %", "aproveitamento_percent") || 0);
    })[0];

    const maisKills = [...jogadores].sort((a, b) => {
        return Number(getValorJogador(b, "Kills", "kills") || 0)
            - Number(getValorJogador(a, "Kills", "kills") || 0);
    })[0];

    const maisDeaths = [...jogadores].sort((a, b) => {
        return Number(getValorJogador(b, "Deaths", "deaths") || 0)
            - Number(getValorJogador(a, "Deaths", "deaths") || 0);
    })[0];

    const maisShots = [...jogadores].sort((a, b) => {
        return Number(getValorJogador(b, "Shots", "shots") || 0)
            - Number(getValorJogador(a, "Shots", "shots") || 0);
    })[0];

    const mapa = resultado.mapa || extrairMapa(resultado.demo);

    document.getElementById("matchTitle").textContent = "Partida finalizada";
    document.getElementById("mapText").textContent = `Mapa: ${mapa || "-"}`;

    document.getElementById("scoreText").textContent =
        `CT ${resultado.placar?.ct_inicial ?? 0} x ${resultado.placar?.tr_inicial ?? 0} TR`;

    document.getElementById("mvpName").textContent = getNomeMvp(mvp);
    document.getElementById("mvpKills").textContent = formatNumber(mvp.kills ?? "-");
    document.getElementById("mvpKd").textContent = formatNumber(mvp.kd ?? "-");
    document.getElementById("mvpAdr").textContent = formatNumber(mvp.adr ?? "-");
    document.getElementById("mvpRating").textContent = formatNumber(mvp.rating ?? "-");

    renderMvpAvatar(mvp);

    document.getElementById("bestAccuracyName").textContent = getNomeJogador(melhorAproveitamento);
    document.getElementById("bestAccuracyValue").textContent = melhorAproveitamento
        ? `${formatNumber(getValorJogador(melhorAproveitamento, "Aproveitamento %", "aproveitamento_percent"))}%`
        : "-";

    document.getElementById("mostKillsName").textContent = getNomeJogador(maisKills);
    document.getElementById("mostKillsValue").textContent = maisKills
        ? `${getValorJogador(maisKills, "Kills", "kills") || 0} kills`
        : "-";

    document.getElementById("mostDeathsName").textContent = getNomeJogador(maisDeaths);
    document.getElementById("mostDeathsValue").textContent = maisDeaths
        ? `${getValorJogador(maisDeaths, "Deaths", "deaths") || 0} mortes`
        : "-";

    document.getElementById("mostShotsName").textContent = getNomeJogador(maisShots);
    document.getElementById("mostShotsValue").textContent = maisShots
        ? `${getValorJogador(maisShots, "Shots", "shots") || 0} tiros`
        : "-";

    document.getElementById("roundsText").textContent = `Rounds válidos: ${resultado.rounds_validos || "-"}`;
    document.getElementById("updatedText").textContent = "Atualizado agora";

    renderJogadores(jogadores, mvp);
}

function renderJogadores(jogadores, mvp) {
    const playersList = document.getElementById("playersList");
    const playersCount = document.getElementById("playersCount");

    if (!playersList || !playersCount) {
        return;
    }

    playersCount.textContent = `${jogadores.length} jogadores`;

    const ordenados = [...jogadores].sort((a, b) => {
        return Number(getValorJogador(b, "Rating", "rating") || 0)
            - Number(getValorJogador(a, "Rating", "rating") || 0);
    });

    playersList.innerHTML = "";

    ordenados.forEach((jogador, index) => {
        const steamid = getValorJogador(jogador, "SteamID", "steamid");
        const isMvp = String(steamid) === String(mvp.steamid);
        const time = getValorJogador(jogador, "Time", "time_inicial") || "-";
        const timeClass = String(time).toUpperCase() === "CT" ? "ct" : "tr";
        const delay = 0.86 + index * 0.04;

        const nomeExibicao = getNomeJogador(jogador);
        const avatarUrl = getAvatarJogador(jogador);
        const avatarHtml = gerarAvatarHtml(avatarUrl, nomeExibicao, "player-avatar");

        playersList.innerHTML += `
            <article
                class="player-card ${isMvp ? "mvp-player" : ""}"
                data-player-index="${index}"
                data-steamid="${escapeAttribute(steamid || "")}"
                data-mvp="${isMvp ? "1" : "0"}"
                style="animation-delay: ${delay}s"
            >
                <div class="player-main">
                    ${avatarHtml}

                    <div class="player-info">
                        <div class="player-name">${escapeHtml(nomeExibicao)}</div>
                        <span class="player-team ${timeClass}">${escapeHtml(time)}</span>
                    </div>
                </div>

                <div class="player-mini-stats">
                    <div>
                        <span>Kills</span>
                        <strong>${getValorJogador(jogador, "Kills", "kills") ?? 0}</strong>
                    </div>
                    <div>
                        <span>Deaths</span>
                        <strong>${getValorJogador(jogador, "Deaths", "deaths") ?? 0}</strong>
                    </div>
                    <div>
                        <span>ADR</span>
                        <strong>${formatNumber(getValorJogador(jogador, "ADR", "adr"))}</strong>
                    </div>
                    <div>
                        <span>K/D</span>
                        <strong>${formatNumber(getValorJogador(jogador, "K/D", "kd"))}</strong>
                    </div>
                    <div>
                        <span>HS%</span>
                        <strong>${formatNumber(getValorJogador(jogador, "HS %", "hs_percent"))}%</strong>
                    </div>
                    <div>
                        <span>Rating</span>
                        <strong>${formatNumber(getValorJogador(jogador, "Rating", "rating"))}</strong>
                    </div>
                </div>
            </article>
        `;
    });
}

function animarDestaquesDosJogadores() {
    const cards = Array.from(document.querySelectorAll(".player-card"));

    if (cards.length === 0) {
        return;
    }

    cards.forEach((card) => {
        card.classList.remove("spotlight-mvp", "spotlight-fast");
    });

    const mvpCard = cards.find((card) => card.dataset.mvp === "1");
    const outrosCards = cards.filter((card) => card.dataset.mvp !== "1");

    if (mvpCard) {
        setTimeout(() => {
            mvpCard.classList.remove("spotlight-mvp");
            void mvpCard.offsetWidth;
            mvpCard.classList.add("spotlight-mvp");
            tocarImpactoMvp();
        }, 120);
    }

    outrosCards.forEach((card, index) => {
        setTimeout(() => {
            card.classList.remove("spotlight-fast");
            void card.offsetWidth;
            card.classList.add("spotlight-fast");
            tocarTickJogador(index);
        }, 1650 + index * 120);
    });
}

// ==============================
// AVATARES / HELPERS
// ==============================
function renderMvpAvatar(mvp) {
    const el = document.getElementById("mvpAvatar");

    if (!el) {
        return;
    }

    const nome = getNomeMvp(mvp);
    const avatarUrl = mvp.avatar_url || mvp.AvatarURL || null;

    if (avatarUrl) {
        el.classList.remove("avatar-fallback");
        el.innerHTML = `
            <img 
                src="${escapeAttribute(avatarUrl)}" 
                alt="${escapeAttribute(nome)}" 
                onerror="this.parentElement.textContent='${getIniciais(nome)}'"
            >
        `;
    } else {
        el.classList.add("avatar-fallback");
        el.textContent = getIniciais(nome);
    }
}

function gerarAvatarHtml(avatarUrl, nome, classe) {
    const iniciais = getIniciais(nome);

    if (avatarUrl) {
        return `
            <div class="${classe}">
                <img 
                    src="${escapeAttribute(avatarUrl)}" 
                    alt="${escapeAttribute(nome)}" 
                    onerror="this.parentElement.textContent='${iniciais}'"
                >
            </div>
        `;
    }

    return `
        <div class="${classe}">
            ${iniciais}
        </div>
    `;
}

function getNomeMvp(mvp) {
    return mvp?.nome_steam || mvp?.NomeSteam || mvp?.jogador || mvp?.Jogador || "-";
}

function getNomeJogador(jogador) {
    if (!jogador) {
        return "-";
    }

    return jogador.NomeSteam
        || jogador.nome_steam
        || jogador.Jogador
        || jogador.jogador
        || "-";
}

function getAvatarJogador(jogador) {
    if (!jogador) {
        return null;
    }

    return jogador.AvatarURL
        || jogador.avatar_url
        || jogador.avatar
        || null;
}

function getValorJogador(jogador, campoMaiusculo, campoMinusculo) {
    if (!jogador) {
        return null;
    }

    if (jogador[campoMaiusculo] !== undefined && jogador[campoMaiusculo] !== null) {
        return jogador[campoMaiusculo];
    }

    if (jogador[campoMinusculo] !== undefined && jogador[campoMinusculo] !== null) {
        return jogador[campoMinusculo];
    }

    return null;
}

function getIniciais(nome) {
    if (!nome) {
        return "??";
    }

    const limpo = String(nome)
        .replace(/[^\p{L}\p{N}\s]/gu, "")
        .trim();

    if (!limpo) {
        return "??";
    }

    const partes = limpo.split(/\s+/).slice(0, 2);

    return partes
        .map((parte) => parte[0])
        .join("")
        .toUpperCase();
}

function formatNumber(valor) {
    if (valor === null || valor === undefined || valor === "") {
        return "0";
    }

    const numero = Number(valor);

    if (Number.isNaN(numero)) {
        return valor;
    }

    return Number.isInteger(numero) ? String(numero) : numero.toFixed(2);
}

function escapeHtml(valor) {
    return String(valor ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}

function escapeAttribute(valor) {
    return escapeHtml(valor);
}

function extrairMapa(demoPath) {
    if (!demoPath) {
        return "-";
    }

    const match = demoPath.match(/__(de_[a-zA-Z0-9_]+)__/);

    if (match) {
        return match[1];
    }

    return "-";
}

// ==============================
// SONS
// ==============================
function tocarSomLiberado() {
    tocarSom({
        frequencia: 680,
        duracao: 0.08,
        tipo: "sine",
        volume: 0.055
    });
}

function tocarTickCountdown(numero) {
    const freq = 340 + numero * 55;

    tocarSom({
        frequencia: freq,
        duracao: 0.12,
        tipo: "square",
        volume: 0.075
    });

    tocarNoise({
        duracao: 0.055,
        volume: 0.035
    });
}

function tocarImpactoFinal() {
    tocarSom({
        frequencia: 88,
        duracao: 0.32,
        tipo: "sawtooth",
        volume: 0.16
    });

    setTimeout(() => {
        tocarSom({
            frequencia: 46,
            duracao: 0.38,
            tipo: "sine",
            volume: 0.18
        });
    }, 60);

    tocarNoise({
        duracao: 0.22,
        volume: 0.10
    });
}

function tocarFlashImpacto() {
    tocarSom({
        frequencia: 72,
        duracao: 0.20,
        tipo: "sawtooth",
        volume: 0.14
    });

    tocarNoise({
        duracao: 0.16,
        volume: 0.085
    });
}

function tocarOvacaoForte() {
    if (!somLiberado || !audioCtx) {
        return;
    }

    tocarSom({ frequencia: 220, duracao: 0.22, tipo: "triangle", volume: 0.10 });
    setTimeout(() => tocarSom({ frequencia: 330, duracao: 0.24, tipo: "triangle", volume: 0.11 }), 110);
    setTimeout(() => tocarSom({ frequencia: 440, duracao: 0.28, tipo: "triangle", volume: 0.12 }), 230);
    setTimeout(() => tocarSom({ frequencia: 660, duracao: 0.34, tipo: "sine", volume: 0.13 }), 390);
    setTimeout(() => tocarCrowdRoar({ duracao: 1.35, volume: 0.105 }), 80);

    setTimeout(() => tocarPalma(), 260);
    setTimeout(() => tocarPalma(), 430);
    setTimeout(() => tocarPalma(), 620);
    setTimeout(() => tocarPalma(), 860);
}

function tocarSequenciaNome(qtdLetras) {
    if (!somLiberado || !audioCtx) {
        return;
    }

    const total = Math.min(qtdLetras, 22);

    for (let i = 0; i < total; i++) {
        setTimeout(() => {
            tocarSom({
                frequencia: 420 + i * 14,
                duracao: 0.035,
                tipo: "triangle",
                volume: 0.032
            });
        }, i * 45);
    }
}

function tocarPalma() {
    tocarNoise({
        duracao: 0.045,
        volume: 0.075
    });

    tocarSom({
        frequencia: 920,
        duracao: 0.045,
        tipo: "square",
        volume: 0.035
    });
}

function tocarCrowdRoar({ duracao = 1.2, volume = 0.08 }) {
    if (!somLiberado || !audioCtx) {
        return;
    }

    const agora = audioCtx.currentTime;
    const sampleRate = audioCtx.sampleRate;
    const bufferSize = Math.max(1, Math.floor(sampleRate * duracao));

    const buffer = audioCtx.createBuffer(1, bufferSize, sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
        const t = i / bufferSize;
        const envelope = Math.sin(Math.PI * t);
        const noise = Math.random() * 2 - 1;

        data[i] = noise * envelope * 0.75;
    }

    const source = audioCtx.createBufferSource();
    const lowpass = audioCtx.createBiquadFilter();
    const gain = audioCtx.createGain();

    lowpass.type = "lowpass";
    lowpass.frequency.setValueAtTime(850, agora);
    lowpass.frequency.exponentialRampToValueAtTime(1600, agora + duracao * 0.65);

    gain.gain.setValueAtTime(0.0001, agora);
    gain.gain.exponentialRampToValueAtTime(volume, agora + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.0001, agora + duracao);

    source.buffer = buffer;
    source.connect(lowpass);
    lowpass.connect(gain);
    gain.connect(audioCtx.destination);

    source.start(agora);
    source.stop(agora + duracao);
}

function tocarTiroStat() {
    tocarSom({
        frequencia: 180,
        duracao: 0.05,
        tipo: "square",
        volume: 0.11
    });

    setTimeout(() => {
        tocarNoise({
            duracao: 0.07,
            volume: 0.065
        });
    }, 12);
}

function tocarImpactoMvp() {
    tocarSom({
        frequencia: 160,
        duracao: 0.22,
        tipo: "sawtooth",
        volume: 0.11
    });

    setTimeout(() => {
        tocarSom({
            frequencia: 520,
            duracao: 0.18,
            tipo: "triangle",
            volume: 0.08
        });
    }, 80);
}

function tocarTickJogador(index) {
    tocarSom({
        frequencia: 500 + index * 16,
        duracao: 0.05,
        tipo: "triangle",
        volume: 0.042
    });
}

function tocarSom({ frequencia = 440, duracao = 0.1, tipo = "sine", volume = 0.06 }) {
    if (!somLiberado || !audioCtx) {
        return;
    }

    const agora = audioCtx.currentTime;

    const oscillator = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    oscillator.type = tipo;
    oscillator.frequency.setValueAtTime(frequencia, agora);

    gain.gain.setValueAtTime(0.0001, agora);
    gain.gain.exponentialRampToValueAtTime(volume, agora + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, agora + duracao);

    oscillator.connect(gain);
    gain.connect(audioCtx.destination);

    oscillator.start(agora);
    oscillator.stop(agora + duracao + 0.03);
}

function tocarNoise({ duracao = 0.1, volume = 0.04 }) {
    if (!somLiberado || !audioCtx) {
        return;
    }

    const agora = audioCtx.currentTime;
    const sampleRate = audioCtx.sampleRate;
    const bufferSize = Math.max(1, Math.floor(sampleRate * duracao));

    const buffer = audioCtx.createBuffer(1, bufferSize, sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * 0.8;
    }

    const noise = audioCtx.createBufferSource();
    const gain = audioCtx.createGain();

    gain.gain.setValueAtTime(volume, agora);
    gain.gain.exponentialRampToValueAtTime(0.0001, agora + duracao);

    noise.buffer = buffer;
    noise.connect(gain);
    gain.connect(audioCtx.destination);

    noise.start(agora);
    noise.stop(agora + duracao);
}

function delay(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}