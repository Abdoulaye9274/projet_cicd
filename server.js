const http = require("node:http");

const port = process.env.PORT || 3000;

const server = http.createServer((request, response) => {
  if (request.url === "/") {
    response.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
    response.end("Bonjour ! L'application fonctionne.\n");
    return;
  }

  if (request.url === "/health") {
    response.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
    response.end("OK\n");
    return;
  }

  response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
  response.end("Page introuvable.\n");
});

server.listen(port, "0.0.0.0", () => {
  console.log(`Serveur démarré sur le port ${port}`);
});
