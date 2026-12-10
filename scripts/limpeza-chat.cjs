
const { initializeApp, cert } = require("firebase-admin/app");
const { getFirestore, Timestamp } = require("firebase-admin/firestore");
const { createClient } = require("@supabase/supabase-js");

async function main() {
    const chave = process.env.FIREBASE_SERVICE_ACCOUNT;
    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!chave) {
        throw new Error("Segredo FIREBASE_SERVICE_ACCOUNT não encontrado.");
    }

    if (!supabaseUrl || !supabaseKey) {
        throw new Error("Segredos do Supabase não encontrados.");
    }

    const conta = JSON.parse(chave);

    if (conta.project_id !== "portal-nebuloso") {
        throw new Error("A conta de serviço não pertence ao projeto esperado.");
    }

    initializeApp({
        credential: cert(conta)
    });

    const db = getFirestore();

    const supabase = createClient(supabaseUrl, supabaseKey, {
        auth: {
            persistSession: false,
            autoRefreshToken: false
        }
    });

    const agora = Timestamp.now();
    const LIMITE = 200;

    const consulta = db.collectionGroup("mensagens")
        .where("expiraEm", "<=", agora)
        .orderBy("expiraEm")
        .limit(LIMITE);

    console.log("=== LIMPEZA AUTOMÁTICA DO PORTAL NEBULOSO ===");
    console.log("Modo: EXCLUSÃO REAL.");
    console.log("Limite por execução:", LIMITE);

    const resultado = await consulta.get();
    const lote = db.batch();

    const contagem = {
        global: 0,
        grupos: 0,
        privadas: 0,
        imagensPrivadas: 0,
        imagensComFalha: 0,
        ignoradas: 0
    };

    for (const documento of resultado.docs) {
        const partes = documento.ref.path.split("/");
        let tipo = null;

        if (
            partes[0] === "mensagens" &&
            partes.length === 2
        ) {
            tipo = "global";
        } else if (
            partes[0] === "conversas" &&
            partes.length === 4 &&
            partes[2] === "mensagens"
        ) {
            tipo = "grupos";
        } else if (
            partes[0] === "conversas_privadas" &&
            partes.length === 4 &&
            partes[2] === "mensagens"
        ) {
            tipo = "privadas";
        }

        if (!tipo) {
            contagem.ignoradas++;
            continue;
        }

        if (
            tipo === "privadas" &&
            documento.get("tipo") === "imagem"
        ) {
            const uid = documento.get("uid");
            const caminho = documento.get("caminhoImagem");
            const conversaId = partes[1];

            const caminhoEsperado =
                `${uid}/privado/${conversaId}/`;

            if (
                typeof uid !== "string" ||
                typeof caminho !== "string" ||
                !caminho.startsWith(caminhoEsperado) ||
                caminho.includes("..")
            ) {
                console.error(
                    "Imagem ignorada por caminho inválido:",
                    documento.id
                );
                contagem.imagensComFalha++;
                continue;
            }

            try {
                const { error } = await supabase.storage
                    .from("galeria-partidas")
                    .remove([caminho]);

                if (error) {
                    throw error;
                }

                contagem.imagensPrivadas++;

            } catch (erro) {
                console.error(
                    "Falha ao apagar imagem:",
                    documento.id,
                    erro.message
                );

                contagem.imagensComFalha++;
                continue;
            }
        }

        lote.delete(documento.ref);
        contagem[tipo]++;
    }

    const total =
        contagem.global +
        contagem.grupos +
        contagem.privadas;

    if (total > 0) {
        await lote.commit();
    }

    console.log("Mensagens vencidas encontradas:", resultado.size);
    console.log("Mensagens excluídas:", total);
    console.log("Chat global:", contagem.global);
    console.log("Grupos:", contagem.grupos);
    console.log("Conversas privadas:", contagem.privadas);
    console.log("Imagens privadas apagadas:", contagem.imagensPrivadas);
    console.log("Falhas ao apagar imagens:", contagem.imagensComFalha);
    console.log("Documentos ignorados:", contagem.ignoradas);

    if (resultado.size === LIMITE) {
        console.log(
            "Limite atingido. O restante será verificado na próxima execução."
        );
    }

    console.log("LIMPEZA FINALIZADA.");
}

main().catch((erro) => {
    console.error("Erro na limpeza:", erro);
    process.exitCode = 1;
});
