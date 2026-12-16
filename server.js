
const http = require("node:http");

// Création du serveur HTTP
function createServer() {
    return http.createServer((request, response) => {
        if (request.url === "/") {
            response.writeHead(200, {
                "Content-Type": "text/plain; charset=utf-8"
            });
            response.end("Bonjour ! L'application fonctionne.\n");
            return;
        }

        if (request.url === "/health") {
            response.writeHead(200, {
                "Content-Type": "text/plain; charset=utf-8"
            });
            response.end("OK\n");
            return;
        }

        // Version de l'image déployée (injectée au build Docker)
        if (request.url === "/version") {
            response.writeHead(200, {
                "Content-Type": "text/plain; charset=utf-8"
            });
            response.end(`${process.env.APP_VERSION || "dev"}\n`);
            return;
        }

        response.writeHead(404, {
            "Content-Type": "text/plain; charset=utf-8"
        });
        response.end("Page introuvable.\n");
    });
}

// Démarrage du serveur uniquement en exécution directe
if (require.main === module) {
    const port = Number(process.env.PORT || 3000);
    const server = createServer();

    server.listen(port, "0.0.0.0", () => {
        console.log(`Serveur démarré sur le port ${port}`);
    });
}

// Exportation pour les tests automatisés
module.exports = { createServer };
