
/* 🔐 AUTENTICAÇÃO — PORTAL NEBULOSO */

import {
  GoogleAuthProvider,
  signInWithPopup,
  signInAnonymously,
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

import {
  doc,
  getDoc,
  setDoc
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

export function configurarAuth({ auth, db, mostrarSite, mostrarLogin }) {
  const provider = new GoogleAuthProvider();

  /* ================= LOGIN GOOGLE ================= */

  window.loginGoogle = async function () {
    try {
      await signInWithPopup(auth, provider);
    } catch (erro) {
      console.error("Erro no login Google:", erro);
      alert("Não foi possível entrar com o Google.");
    }
  };

  /* ================= LOGIN VISITANTE ================= */

  window.loginAnonimo = async function () {
    try {
      await signInAnonymously(auth);
    } catch (erro) {
      console.error("Erro no login visitante:", erro);
      alert("Não foi possível entrar como visitante.");
    }
  };

  /* ================= SAIR ================= */

  window.logout = async function () {
    try {
      await signOut(auth);
    } catch (erro) {
      console.error("Erro ao sair:", erro);
      alert("Não foi possível sair da conta.");
    }
  };

  /* ================= JANELA DE PERFIL ================= */

  function criarJanelaPerfil() {
    if (document.getElementById("modalPerfil")) return;

    const modal = document.createElement("div");
    modal.id = "modalPerfil";

    modal.style.cssText = `
      display:none;
      position:fixed;
      inset:0;
      background:rgba(0,0,0,.85);
      z-index:200000;
      align-items:center;
      justify-content:center;
      padding:20px;
    `;

    modal.innerHTML = `
      <div style="
        width:100%;
        max-width:360px;
        padding:25px;
        border:1px solid #00ffff;
        border-radius:18px;
        background:#07121c;
        color:white;
        box-shadow:0 0 25px rgba(0,255,255,.25);
        text-align:center;
      ">
        <h2 style="color:#00ffff;margin-top:0;">
          👤 Meu Perfil
        </h2>

        <p style="font-size:14px;">
          Escolha o apelido que aparecerá no seu perfil do Portal Nebuloso.
        </p>

        <input
          id="campoApelido"
          type="text"
          maxlength="30"
          placeholder="Digite seu apelido"
          style="
            box-sizing:border-box;
            width:100%;
            padding:12px;
            border-radius:10px;
            border:1px solid #00ffff;
            background:#101d29;
            color:white;
            outline:none;
            margin:12px 0;
          "
        >

        <p id="statusApelido" style="font-size:13px;"></p>

        <button id="salvarApelido" style="
          width:100%;
          padding:12px;
          border:0;
          border-radius:10px;
          background:#00ffff;
          color:black;
          font-weight:bold;
          cursor:pointer;
        ">
          💾 Salvar apelido
        </button>

        <button id="fecharPerfil" style="
          width:100%;
          padding:10px;
          margin-top:10px;
          border:1px solid #777;
          border-radius:10px;
          background:transparent;
          color:white;
          cursor:pointer;
        ">
          Fechar
        </button>
      </div>
    `;

    document.body.appendChild(modal);

    document.getElementById("fecharPerfil").addEventListener("click", () => {
      modal.style.display = "none";
    });

    modal.addEventListener("click", (event) => {
      if (event.target === modal) {
        modal.style.display = "none";
      }
    });

    document.getElementById("salvarApelido").addEventListener("click", salvarApelido);
  }

  /* ================= ABRIR PERFIL ================= */

  async function abrirPerfil() {
    const user = auth.currentUser;

    if (!user || user.isAnonymous) {
      alert("Entre com o Google para cadastrar seu apelido.");
      return;
    }

    const modal = document.getElementById("modalPerfil");
    const campo = document.getElementById("campoApelido");
    const status = document.getElementById("statusApelido");

    modal.style.display = "flex";
    status.textContent = "Carregando perfil...";
    status.style.color = "#00ffff";

    try {
      const perfil = await getDoc(doc(db, "usuarios", user.uid));

      campo.value = perfil.exists()
        ? perfil.data().apelido || ""
        : "";

      status.textContent = perfil.exists()
        ? "Você pode alterar seu apelido quando quiser."
        : "Você ainda não cadastrou um apelido.";

    } catch (erro) {
      console.error("Erro ao carregar perfil:", erro);
      status.textContent = "Não foi possível carregar seu perfil.";
      status.style.color = "#ff5555";
    }
  }

  /* ================= SALVAR APELIDO ================= */

  async function salvarApelido() {
    const user = auth.currentUser;

    if (!user || user.isAnonymous) {
      alert("Entre com o Google primeiro.");
      return;
    }

    const campo = document.getElementById("campoApelido");
    const status = document.getElementById("statusApelido");
    const botao = document.getElementById("salvarApelido");

    const apelido = campo.value.trim();

    if (!apelido) {
      status.textContent = "Digite um apelido.";
      status.style.color = "#ff5555";
      return;
    }

    if (apelido.length > 30) {
      status.textContent = "O apelido pode ter no máximo 30 caracteres.";
      status.style.color = "#ff5555";
      return;
    }

    botao.disabled = true;
    botao.textContent = "Salvando...";

    try {
      await setDoc(doc(db, "usuarios", user.uid), {
        apelido: apelido
      }, { merge: true });

      window.meuApelido = apelido;

      status.textContent = "Apelido salvo com sucesso! 🎉";
      status.style.color = "#00ff99";

    } catch (erro) {
      console.error("Erro ao salvar apelido:", erro);

      status.textContent = "Não foi possível salvar o apelido.";
      status.style.color = "#ff5555";

    } finally {
      botao.disabled = false;
      botao.textContent = "💾 Salvar apelido";
    }
  }

  /* ================= CONFIGURAR MENU ================= */

  function configurarMenuPerfil() {
    const menu = document.getElementById("profileMenu");

    if (!menu || document.getElementById("botaoMeuPerfil")) return;

    const botao = document.createElement("button");

    botao.id = "botaoMeuPerfil";
    botao.textContent = "👤 Meu Perfil";

    botao.style.cssText = `
      width:100%;
      padding:8px;
      border:0;
      border-radius:8px;
      background:#00ffff;
      color:black;
      cursor:pointer;
      font-weight:bold;
      margin-bottom:8px;
    `;

    botao.addEventListener("click", abrirPerfil);

    menu.insertBefore(botao, menu.firstChild);
  }

  criarJanelaPerfil();
  configurarMenuPerfil();

  /* ================= ESTADO DO LOGIN ================= */

  onAuthStateChanged(auth, async (user) => {
    const loader = document.getElementById("loader");
    const loading = document.getElementById("loading");
    const userInfo = document.getElementById("userInfo");
    const userName = document.getElementById("userName");
    const userPhoto = document.getElementById("userPhoto");

    if (loader) {
      loader.style.opacity = "0";
      setTimeout(() => loader.remove(), 600);
    }

    if (loading) {
      loading.style.opacity = "0";
      setTimeout(() => {
        loading.style.display = "none";
      }, 300);
    }

    if (user) {
      mostrarSite();

      if (userInfo) {
        userInfo.style.display = "flex";
      }

      if (userName) {
        userName.textContent = user.displayName ||
          (user.isAnonymous ? "Visitante" : "Minha conta");
      }

      if (userPhoto) {
        userPhoto.src = user.photoURL ||
          "https://ui-avatars.com/api/?name=User";
      }

      const saudacao = document.getElementById("saudacao");

      if (user.isAnonymous) {
        window.meuApelido = "";

        if (saudacao) {
          saudacao.textContent = "✨ Bem-vindo, Visitante";
        }

      } else {
        try {
          const perfil = await getDoc(doc(db, "usuarios", user.uid));

          const apelido = perfil.exists()
            ? perfil.data().apelido || ""
            : "";

          window.meuApelido = apelido;

          if (saudacao) {
            saudacao.textContent = apelido
              ? `✨ Bem-vindo, ${apelido}`
              : "✨ Bem-vindo ao Portal Nebuloso";
          }

        } catch (erro) {
          console.error("Erro ao carregar apelido:", erro);
        }
      }

    } else {
      mostrarLogin();

      window.meuApelido = "";

      if (userInfo) {
        userInfo.style.display = "none";
      }
    }
  });
}
