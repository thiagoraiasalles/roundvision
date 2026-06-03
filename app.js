require("dotenv").config();

const express = require("express");
const path = require("path");
const http = require("http");

const iniciarMonitoramento = require("./watcher/monitor");
const rankingRoutes = require("./routes/ranking");
const { iniciarSocket } = require("./sockets/socket");

const app = express();
const server = http.createServer(app);

const PORT = process.env.PORT || 3000;

app.use(express.static(path.join(__dirname, "public")));

app.get("/status", (req, res) => {
    res.json({
        sucesso: true,
        mensagem: "RoundVision Online"
    });
});

app.use("/", rankingRoutes);

iniciarSocket(server);

server.listen(PORT, () => {
    console.log("");
    console.log("================================");
    console.log(`RoundVision iniciado na porta ${PORT}`);
    console.log("================================");

    iniciarMonitoramento();
});