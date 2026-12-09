
const { initializeApp, cert } = require("firebase-admin/app");
const { getFirestore, Timestamp } = require("firebase-admin/firestore");

async function main() {
    const chave = process.env.FIREBASE_SERVICE_ACCOUNT;

    if (!chave) {
        throw new Error("Segredo FIREBASE_SERVICE_ACCOUNT não encontrado.");
    }

    const conta = JSON.parse(chave);

    if (conta.project_id !== "portal-nebuloso") {
        throw new Error("A conta de serviço não pertence ao projeto esperado.");
    }

    initializeApp({
        credential: cert(conta)
    });

    const db = getFirestore();
    const agora = Timestamp.now();

    const LIMITE = 200;

    let consulta = db.collectionGroup("mensagens")
        .where("expiraEm", "<=", agora)
        .orderBy("expiraEm")
        .limit(LIMITE);

    let total = 0;

    const contagem = {
        global: 0,
        grupos: 0,
        privadas: 0,
        outras: 0
    };

    console.log("=== TESTE DE LIMPEZA DO PORTAL NEBULOSO ===");
    console.log("Modo: SIMULAÇÃO. Nenhuma mensagem será excluída.");

    while (true) {
        const resultado = await consulta.get();

        for (const documento of resultado.docs) {
            const partes = documento.ref.path.split("/");

            if (partes[0] === "mensagens") {
                contagem.global++;
            } else if (partes[0] === "conversas") {
                contagem.grupos++;
            } else if (partes[0] === "conversas_privadas") {
                contagem.privadas++;
            } else {
                contagem.outras++;
            }

            total++;
        }

        if (resultado.size < LIMITE) break;

        const ultimo = resultado.docs[resultado.docs.length - 1];
        consulta = consulta.startAfter(ultimo);
    }

    console.log("Mensagens vencidas encontradas:", total);
    console.log("Chat global:", contagem.global);
    console.log("Grupos:", contagem.grupos);
    console.log("Conversas privadas:", contagem.privadas);
    console.log("Outras coleções:", contagem.outras);

    console.log("SIMULAÇÃO FINALIZADA. Nenhum documento foi apagado.");
}

main().catch((erro) => {
    console.error("Erro na simulação:", erro);
    process.exitCode = 1;
});
