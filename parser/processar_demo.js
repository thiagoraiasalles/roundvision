const { spawn } = require("child_process");
const path = require("path");
const fs = require("fs");

function processarDemo(caminhoDemo) {
    return new Promise((resolve, reject) => {
        if (!caminhoDemo) {
            return reject(new Error("Caminho da demo não informado."));
        }

        if (!fs.existsSync(caminhoDemo)) {
            return reject(new Error(`Demo não encontrada: ${caminhoDemo}`));
        }

        const pythonExe = path.join(
            __dirname,
            "..",
            "python",
            "venv",
            "Scripts",
            "python.exe"
        );

        const scriptPython = path.join(
            __dirname,
            "..",
            "python",
            "estatisticas_partida.py"
        );

        const processo = spawn(pythonExe, [scriptPython, caminhoDemo], {
            cwd: path.join(__dirname, "..", "python"),
            shell: false,
            env: {
                ...process.env,
                PYTHONIOENCODING: "utf-8",
                PYTHONUTF8: "1"
            }
        });

        let stdout = "";
        let stderr = "";

        processo.stdout.on("data", (data) => {
            stdout += data.toString("utf8");
        });

        processo.stderr.on("data", (data) => {
            stderr += data.toString("utf8");
        });

        processo.on("close", (code) => {
            if (code !== 0) {
                return reject(
                    new Error(
                        `Erro ao processar demo.\nCódigo: ${code}\n\nSTDOUT:\n${stdout}\n\nSTDERR:\n${stderr}`
                    )
                );
            }

            const nomeBase = path.basename(caminhoDemo, path.extname(caminhoDemo));
            const caminhoJson = path.join(
                path.dirname(caminhoDemo),
                `${nomeBase}_resultado.json`
            );

            if (!fs.existsSync(caminhoJson)) {
                return reject(new Error(`JSON não foi gerado: ${caminhoJson}`));
            }

            let resultado;

            try {
                resultado = JSON.parse(fs.readFileSync(caminhoJson, "utf8"));
            } catch (err) {
                return reject(new Error(`Erro ao ler JSON: ${err.message}`));
            }

            resolve({
                stdout,
                caminhoJson,
                resultado
            });
        });

        processo.on("error", (err) => {
            reject(new Error(`Erro ao iniciar Python: ${err.message}`));
        });
    });
}

module.exports = { processarDemo };

// Teste direto pelo terminal
if (require.main === module) {
    const caminhoDemo = process.argv[2];

    if (!caminhoDemo) {
        console.error("Uso:");
        console.error("node parser/processar_demo.js E:\\roundvision\\uploads\\demos\\partida.dem");
        process.exit(1);
    }

    processarDemo(caminhoDemo)
        .then(({ caminhoJson, resultado }) => {
            console.log("Demo processada com sucesso!");
            console.log("JSON:", caminhoJson);
            console.log("Placar:", resultado.placar);
            console.log("MVP:", resultado.mvp.jogador);
            console.log("Rating:", resultado.mvp.rating);
        })
        .catch((err) => {
            console.error(err.message);
            process.exit(1);
        });
}