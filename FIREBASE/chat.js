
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

    const dadosMensagem = {
      nome: apelido.trim(),
      texto: texto,
      data: Date.now()
    };

    console.log("TESTE CHAT:", {
      usuario: user.uid,
      anonimo: user.isAnonymous,
      dados: dadosMensagem
    });

    await addDoc(collection(db, "mensagens"), dadosMensagem);

    input.value = "";
    console.log("Mensagem enviada com sucesso!");

  } catch (erro) {
    console.error("Erro ao enviar mensagem:", erro);
    console.error("Código do erro:", erro.code);
    console.error("Detalhes:", erro.message);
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

  snapshot.forEach((docSnap) => {
    const msg = docSnap.data();

    const div = document.createElement("div");

    div.style.cssText = `
      display:flex;
      gap:10px;
      margin-bottom:12px;
      justify-content:flex-start;
      align-items:flex-start;
    `;

    const bolha = document.createElement("div");

    bolha.style.cssText = `
      background:rgba(0,255,255,.08);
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

    const textoMensagem = document.createElement("div");
    textoMensagem.style.cssText = "white-space:pre-wrap;";
    textoMensagem.textContent = msg.texto || "";

    bolha.appendChild(nome);
    bolha.appendChild(textoMensagem);
    div.appendChild(bolha);
    fragment.appendChild(div);
  });

  chat.appendChild(fragment);
  chat.scrollTop = chat.scrollHeight;

}, (erro) => {
  console.error("Erro ao carregar mensagens:", erro);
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
