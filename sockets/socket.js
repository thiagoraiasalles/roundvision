let io = null;

function iniciarSocket(server) {
    const { Server } = require("socket.io");

    io = new Server(server, {
        cors: {
            origin: "*"
        }
    });

    io.on("connection", (socket) => {
        console.log("📺 Painel TV conectado:", socket.id);

        socket.emit("painel:status", {
            online: true,
            mensagem: "Conectado ao RoundVision"
        });

        socket.on("disconnect", () => {
            console.log("📺 Painel TV desconectado:", socket.id);
        });
    });

    return io;
}

function emitirEvento(evento, dados = {}) {
    if (!io) return;
    io.emit(evento, dados);
}

module.exports = {
    iniciarSocket,
    emitirEvento
};