import { auth } from "./firebase-config.js";
import { signInWithCustomToken } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const FUNCAO = "https://gmskpvoihqkbykqpmguy.supabase.co/functions/v1/discord-login";
const CHAVE = "discordState";

async function chamar(corpo) {
  const resposta = await fetch(FUNCAO, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(corpo)
  });
  const dados = await resposta.json();
  if (!resposta.ok) throw new Error(dados.erro || dados.message || resposta.status);
  return dados;
}

const falhou = erro => {
  console.error("Login Discord:", erro.message);
  alert("Não foi possível entrar com o Discord. Tente de novo.");
};

async function iniciar() {
  try {
    const { authorization_url } = await chamar({ action: "start", flow: "login", platform: "web" });
    localStorage.setItem(CHAVE, new URL(authorization_url).searchParams.get("state"));
    location.href = authorization_url;
  } catch (erro) {
    falhou(erro);
  }
}

// Volta do Discord: ?code=...&state=...
async function concluir() {
  const parametros = new URLSearchParams(location.search);
  const code = parametros.get("code");
  const state = parametros.get("state");
  if (!code || !state) return;

  history.replaceState(null, "", location.pathname);
  // Só aceita o retorno de um login iniciado neste navegador.
  if (state !== localStorage.getItem(CHAVE)) return;
  localStorage.removeItem(CHAVE);

  try {
    const { custom_token } = await chamar({ action: "exchange", code });
    await signInWithCustomToken(auth, custom_token);
  } catch (erro) {
    falhou(erro);
  }
}

document.getElementById("loginDiscord")?.addEventListener("click", iniciar);
concluir();
