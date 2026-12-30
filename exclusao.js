import { auth, db, provider } from "./firebase-config.js";
import { reauthenticateWithPopup, signOut } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { doc, getDoc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const PAGINA = "Pol%C3%ADtica%20x%20Exclus%C3%A3o/exclusao-de-dados.html";

async function excluirConta(botao) {
  const user = auth.currentUser;

  // Visitantes seguem pelo pedido por e-mail.
  if (!user || user.isAnonymous) {
    location.href = PAGINA;
    return;
  }
  const google = user.providerData.some(p => p.providerId === "google.com");
  if (!google) {
    // Discord: a regra exige um login feito há menos de 5 minutos.
    const { authTime } = await user.getIdTokenResult();
    if (Date.now() - new Date(authTime).getTime() > 4 * 60 * 1000) {
      alert("Por segurança, saia da conta, entre de novo com o Discord e toque em Excluir minha conta em até 4 minutos.");
      return;
    }
  }
  if (!confirm("Pedir a exclusão da sua conta? Ela vale para o site e o app, apaga seus dados e não pode ser desfeita.")) return;

  botao.disabled = true;
  try {
    if (google) {
      await reauthenticateWithPopup(user, provider);
      await user.getIdToken(true);
    }

    const pedido = doc(db, "exclusoes", user.uid);
    if (!(await getDoc(pedido)).exists()) {
      await setDoc(pedido, { pedidoEm: serverTimestamp() });
    }

    alert("Pedido registrado. A exclusão será feita em até 30 dias.");
    await signOut(auth);
    location.reload();
  } catch (erro) {
    console.error(erro.code);
    alert("Não foi possível registrar o pedido. Tente de novo ou envie um e-mail para suporte.portalnebuloso@gmail.com.");
    botao.disabled = false;
  }
}

const botao = document.getElementById("excluirContaBtn");
botao?.addEventListener("click", () => excluirConta(botao));
