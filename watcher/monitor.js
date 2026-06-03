const chokidar = require("chokidar");
const path = require("path");
const fs = require("fs");

const { processarDemo } = require("../parser/processar_demo");
const { salvarResultado } = require("../database/salvarResultado");
const { buscarPartidaCompleta } = require("../database/buscarPartidaCompleta");
const { emitirEvento } = require("../sockets/socket");

function iniciarMonitoramento() {
    const pastaEnv = process.env.WATCH_FOLDER || "./uploads/demos";

    const pasta = path.isAbsolute(pastaEnv)
        ? pastaEnv
        : path.resolve(__dirname, "..", pastaEnv);

    if (!fs.existsSync(pasta)) {
        console.error("");
        console.error("❌ Pasta de monitoramento não encontrada:");
        console.error(pasta);
        return;
    }

    console.log("");
    console.log("================================");
    console.log("MONITORANDO PASTA");
    console.log(pasta);
    console.log("================================");

    const watcher = chokidar.watch(pasta, {
        persistent: true,
        ignoreInitial: true,
        awaitWriteFinish: {
            stabilityThreshold: 5000,
            pollInterval: 1000
        }
    });

    watcher.on("add", async (arquivo) => {
        if (path.extname(arquivo).toLowerCase() !== ".dem") {
            return;
        }

        const caminhoDemo = path.resolve(arquivo);
        const nomeDemo = path.basename(caminhoDemo);

        console.log("");
        console.log("🚨 NOVA DEMO DETECTADA");
        console.log("Arquivo:", caminhoDemo);
        console.log("Nome:", nomeDemo);
        console.log("Aguardando finalização da cópia...");

        emitirEvento("demo:detectada", {
            nomeDemo,
            caminhoDemo,
            mensagem: "Nova demo detectada"
        });

        try {
            console.log("");
            console.log("⏳ Etapa 1: preparando análise...");

            emitirEvento("demo:processando", {
                etapa: "upload",
                mensagem: "Upload finalizado. Preparando análise..."
            });

            console.log("⏳ Etapa 2: processando demo com Python...");

            const { caminhoJson, resultado } = await processarDemo(caminhoDemo);

            console.log("✅ Python processou a demo");
            console.log("JSON gerado:", caminhoJson);
            console.log("Jogadores no resultado:", resultado.jogadores?.length || 0);
            console.log("MVP:", resultado.mvp?.jogador || "-");

            emitirEvento("demo:processando", {
                etapa: "estatisticas",
                mensagem: "Estatísticas capturadas. Salvando resultado..."
            });

            console.log("");
            console.log("💾 Etapa 3: salvando resultado no banco...");

            const salvo = await salvarResultado(caminhoDemo, caminhoJson, resultado);

            console.log("");
            console.log("✅ DEMO PROCESSADA COM SUCESSO");
            console.log("JSON:", caminhoJson);
            console.log(`Placar: CT inicial ${resultado.placar.ct_inicial} x ${resultado.placar.tr_inicial} TR inicial`);
            console.log("MVP:", resultado.mvp.jogador);
            console.log("Rating:", resultado.mvp.rating);

            console.log("");
            console.log("✅ PARTIDA SALVA NO BANCO");
            console.log("ID da partida:", salvo.partidaId);
            console.log("Demo:", salvo.demoNome);
            console.log("Jogadores salvos:", salvo.jogadores);

            console.log("");
            console.log("📺 Buscando resultado completo para TV...");

            const resultadoTv = await buscarPartidaCompleta(salvo.partidaId);

            if (resultadoTv) {
                console.log("✅ Resultado TV carregado do banco");
                console.log("Jogadores TV:", resultadoTv.jogadores?.length || 0);
                console.log("Avatar MVP:", resultadoTv.mvp?.avatar_url ? "SIM" : "NÃO");
            } else {
                console.log("⚠️ Não foi possível buscar resultado completo. Enviando resultado original.");
            }

            emitirEvento("demo:resultado", {
                partidaId: salvo.partidaId,
                caminhoJson,
                resultado: resultadoTv || resultado
            });

        } catch (erro) {
            console.error("");
            console.error("❌ ERRO AO PROCESSAR/SALVAR DEMO");
            console.error("Mensagem:", erro.message || erro);

            if (erro.sqlMessage) {
                console.error("SQL:", erro.sqlMessage);
            }

            if (erro.code) {
                console.error("Código:", erro.code);
            }

            emitirEvento("demo:erro", {
                mensagem: erro.message || "Erro ao processar demo"
            });
        }
    });

    watcher.on("error", (erro) => {
        console.error("");
        console.error("❌ ERRO NO MONITORAMENTO");
        console.error(erro.message || erro);
    });
}

module.exports = iniciarMonitoramento;