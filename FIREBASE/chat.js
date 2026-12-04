
import { auth, db } from "./firebase-config.js";

import {
  collection,
  addDoc,
  query,
  orderBy,
  onSnapshot,
  doc,
  getDoc
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

/* ================= CHAT ================= */

window.enviarMensagem = async function () {
  const input = document.getElementById("mensagemInput");
  if (!input) return;

  const texto = input.value.trim();
  if (!texto) return;

  const user = auth.currentUser;

  if (!user) {
    alert("Faça login primeiro.");
    return;
  }

  if (user.isAnonymous) {
    alert("Visitantes não podem enviar mensagens.");
    return;
  }

  try {
    const perfil = await getDoc(doc(db, "usuarios", user.uid));
    const apelido = perfil.exists() ? perfil.data().apelido : "";

    if (!apelido || !apelido.trim()) {
      alert("Escolha e salve seu apelido no Perfil antes de conversar.");
      return;
    }

    await addDoc(collection(db, "mensagens"), {
      nome: apelido.trim(),
      texto: texto,
      data: Date.now()
    });

    input.value = "";

  } catch (erro) {
    console.error("Erro ao enviar mensagem:", erro);
    alert("Não foi possível enviar a mensagem.");
  }
};

/* ================= EXIBIR MENSAGENS ================= */

const q = query(
  collection(db, "mensagens"),
  orderBy("data", "asc")
);

onSnapshot(q, (snapshot) => {
  const chat = document.getElementById("mensagens");
  if (!chat) return;

  chat.innerHTML = "";

  const fragment = document.createDocumentFragment();
  const meuApelido = window.meuApelido || "";

  snapshot.forEach((docSnap) => {
    const msg = docSnap.data();

    const minhaMsg =
      meuApelido !== "" && meuApelido === msg.nome;

    const div = document.createElement("div");

    div.style.cssText = `
      display:flex;
      gap:10px;
      margin-bottom:12px;
      justify-content:${minhaMsg ? "flex-end" : "flex-start"};
      align-items:flex-start;
    `;

    const bolha = document.createElement("div");

    bolha.style.cssText = `
      background:${minhaMsg ? "rgba(0,255,255,.18)" : "rgba(0,255,255,.08)"};
      padding:6px 10px;
      border-radius:18px;
      max-width:75%;
      word-break:break-word;
      backdrop-filter:blur(4px);
    `;

    const nome = document.createElement("span");

    nome.style.cssText = `
      display:block;
      font-size:11px;
      color:#00ffff;
      margin-bottom:5px;
    `;

    nome.textContent = msg.nome || "Usuário";

    const texto = document.createElement("div");
    texto.style.cssText = "white-space:pre-wrap;";
    texto.textContent = msg.texto || "";

    bolha.appendChild(nome);
    bolha.appendChild(texto);
    div.appendChild(bolha);
    fragment.appendChild(div);
  });

  chat.appendChild(fragment);
  chat.scrollTop = chat.scrollHeight;
});

/* ================= APELIDO DO USUÁRIO ================= */

auth.onAuthStateChanged(async (user) => {
  window.meuApelido = "";

  if (!user || user.isAnonymous) return;

  try {
    const perfil = await getDoc(doc(db, "usuarios", user.uid));

    if (perfil.exists()) {
      window.meuApelido = perfil.data().apelido || "";
    }
  } catch (erro) {
    console.error("Erro ao buscar apelido:", erro);
  }
});