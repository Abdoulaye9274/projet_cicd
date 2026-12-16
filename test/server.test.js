
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { createServer } = require("../server");

const server = createServer();
let baseUrl;

// Démarre le serveur sur un port disponible
before(async () => {
    await new Promise((resolve) => {
        server.listen(0, "127.0.0.1", resolve);
    });

    const port = server.address().port;
    baseUrl = `http://127.0.0.1:${port}`;
});

// Arrête le serveur après les tests
after(async () => {
    await new Promise((resolve, reject) => {
        server.close((error) => {
            if (error) reject(error);
            else resolve();
        });
    });
});

// Test de la route d'accueil
test("GET / retourne le message de bienvenue", async () => {
    const response = await fetch(baseUrl);

    assert.equal(response.status, 200);
    assert.equal(
        await response.text(),
        "Bonjour ! L'application fonctionne.\n"
    );
});

// Test de la route health
test("GET /health retourne OK", async () => {
    const response = await fetch(`${baseUrl}/health`);

    assert.equal(response.status, 200);
    assert.equal(await response.text(), "OK\n");
});

// Test de la route version
test("GET /version retourne la version de l'application", async () => {
    const response = await fetch(`${baseUrl}/version`);

    assert.equal(response.status, 200);
    assert.equal(
        await response.text(),
        `${process.env.APP_VERSION || "dev"}\n`
    );
});

// Test d'une route inexistante
test("Une route inconnue retourne 404", async () => {
    const response = await fetch(`${baseUrl}/inconnue`);

    assert.equal(response.status, 404);
});
