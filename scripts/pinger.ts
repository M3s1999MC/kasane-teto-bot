import http from "node:http";

export function startKeepAliveServer(port = Number(process.env.PORT) || 3000) {
  const server = http.createServer((req, res) => {
    const url = req.url || "/";

    if (url === "/health" || url === "/ping") {
      res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
      res.end(
        JSON.stringify({
          status: "ok",
          bot: "Kasane Teto",
          uptimeSeconds: Math.floor(process.uptime()),
          timestamp: new Date().toISOString(),
        })
      );
      return;
    }

    res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("🥖 Teto Bot está vivo.");
  });

  server.listen(port, "0.0.0.0", () => {
    console.log(`🌐 Servidor keep-alive escuchando en el puerto ${port} (/health)`);
  });

  return server;
}
