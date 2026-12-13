
/* ⚡ PORTAL NEBULOSO — SERVICE WORKER */

const CACHE_NAME = "portal-nebuloso-v5";

const FILES_TO_CACHE = [
  "./",
  "./index.html",
  "./manifest.json",

  "./CSS/base.css",
  "./CSS/components.css",
  "./CSS/layout.css",
  "./CSS/loader.css",
  "./CSS/login.css",
  "./CSS/profile.css",
  "./CSS/pwa.css",

  "./Assets/imagens/Banner.png",

  "./Assets/icons/icon-192.png",
  "./Assets/icons/icon-512.png",
  "./Assets/icons/maskable-icon-512.png"
];

/* INSTALAÇÃO */
self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);

    await Promise.allSettled(
      FILES_TO_CACHE.map(async caminho => {
        try {
          const resposta = await fetch(caminho, {
            cache: "no-cache"
          });

          if (resposta.ok) {
            await cache.put(caminho, resposta);
          }
        } catch (erro) {
          console.warn(
            "[Nebuloso] Não foi possível salvar:",
            caminho
          );
        }
      })
    );

    await self.skipWaiting();
  })());
});

/* ATIVAÇÃO */
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const chaves = await caches.keys();

    await Promise.all(
      chaves
        .filter(chave =>
          chave.startsWith("portal-nebuloso-") &&
          chave !== CACHE_NAME
        )
        .map(chave => caches.delete(chave))
    );

    await self.clients.claim();
  })());
});

/* REQUISIÇÕES */
self.addEventListener("fetch", event => {
  const request = event.request;

  if (request.method !== "GET") return;

  const url = new URL(request.url);

  if (url.origin !== self.location.origin) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);

    try {
      /* Tenta buscar sempre a versão mais recente */
      const requestAtualizada = new Request(request, {
        cache: "no-cache"
      });

      const respostaRede = await fetch(requestAtualizada);

      if (respostaRede.ok) {
        try {
          await cache.put(request, respostaRede.clone());
        } catch (erroCache) {
          console.warn(
            "[Nebuloso] Não foi possível atualizar o cache:",
            request.url
          );
        }
      }

      return respostaRede;

    } catch (erro) {
      /* Sem internet, utiliza a versão salva */
      const respostaCache = await cache.match(request);

      if (respostaCache) {
        return respostaCache;
      }

      if (request.mode === "navigate") {
        const pagina = await cache.match("./index.html");

        if (pagina) return pagina;
      }

      return new Response("Você está offline.", {
        status: 503,
        headers: {
          "Content-Type": "text/plain; charset=utf-8"
        }
      });
    }
  })());
});
