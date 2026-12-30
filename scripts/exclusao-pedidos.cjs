// Lê os pedidos em "exclusoes". Só apaga se MODO for exatamente "apagar".
// Os logs são públicos: nunca imprimir IDs.
const path = require("path");
const { spawnSync } = require("child_process");
const { initializeApp, cert } = require("firebase-admin/app");
const { getFirestore } = require("firebase-admin/firestore");

const MAXIMO = 5; // por execução

async function main() {
  const conta = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT || "null");
  if (conta?.project_id !== "portal-nebuloso") throw new Error("Projeto Firebase inesperado.");
  initializeApp({ credential: cert(conta) });

  const pedidos = (await getFirestore().collection("exclusoes").get()).docs;
  const apagar = process.env.MODO === "apagar";
  console.log(`Modo: ${apagar ? "APAGAR" : "TESTE (nada é apagado)"}`);
  console.log(`Pedidos pendentes: ${pedidos.length}`);

  const script = path.join(__dirname, apagar ? "exclusao-conta.cjs" : "exclusao-teste.cjs");
  let falhas = 0;
  for (const pedido of pedidos.slice(0, MAXIMO)) {
    const r = spawnSync(process.execPath, [script], {
      stdio: "inherit",
      env: { ...process.env, UID_TESTE: pedido.id, CONFIRMACAO: apagar ? "APAGAR" : "" }
    });
    if (r.status !== 0) falhas++;
  }

  if (falhas) throw new Error(`Falhas: ${falhas}`);
  // Em teste, falha de propósito para você ser avisado de que há pedido esperando.
  if (!apagar && pedidos.length) throw new Error("Há pedidos esperando: atenda manualmente em até 30 dias.");
}

main().catch(erro => {
  console.error(erro.code || erro.message);
  process.exitCode = 1;
});
