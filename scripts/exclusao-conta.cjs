// APAGA DE VERDADE os dados da conta em UID_TESTE. Não há como desfazer.
// Os logs são públicos: nunca imprimir IDs, nomes ou caminhos.
const { initializeApp, cert } = require("firebase-admin/app");
const { getFirestore, FieldValue } = require("firebase-admin/firestore");
const { getAuth } = require("firebase-admin/auth");
const { createClient } = require("@supabase/supabase-js");

const DONOS = ["E4GCiw3qLahdPeIbfKqozDv16jj1", "4XsXCHKxsld0N4LFpdMVojp6ZRx1"];
const total = {};
const somar = (nome, n = 1) => { total[nome] = (total[nome] || 0) + n; };

async function main() {
  const env = process.env;
  if (env.CONFIRMACAO !== "APAGAR") throw new Error("Confirmação incorreta. Nada foi apagado.");
  for (const nome of ["FIREBASE_SERVICE_ACCOUNT", "SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "UID_TESTE"]) {
    if (!env[nome]) throw new Error(`Segredo ${nome} não encontrado.`);
  }
  const uid = env.UID_TESTE.trim();
  if (!/^[A-Za-z0-9_-]{10,128}$/.test(uid)) throw new Error("UID_TESTE com formato inválido.");
  if (DONOS.includes(uid)) throw new Error("Conta de dono não pode ser apagada.");

  const conta = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT);
  if (conta.project_id !== "portal-nebuloso") throw new Error("Projeto Firebase inesperado.");
  initializeApp({ credential: cert(conta) });
  const db = getFirestore();
  const auth = getAuth();
  const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false }
  });
  const checar = (resposta, onde) => {
    if (resposta.error) throw new Error(`Falha no Supabase: ${onde}.`);
    return resposta.data;
  };

  // 1. Bloqueia a conta. Se faltar permissão, para aqui, antes de apagar.
  let temLogin = true;
  try {
    await auth.updateUser(uid, { disabled: true });
    await auth.revokeRefreshTokens(uid);
  } catch (erro) {
    if (erro.code !== "auth/user-not-found") throw erro;
    temLogin = false;
  }
  // Confere o acesso ao Supabase antes de apagar.
  const links = checar(await supabase.from("discord_firebase_links")
    .select("discord_user_id").eq("firebase_uid", uid), "ligações");

  const apagar = async (nome, ref) => { await db.recursiveDelete(ref); somar(nome); };
  const apagarTudo = async (nome, consulta) => {
    for (const d of (await consulta.get()).docs) await apagar(nome, d.ref);
  };

  // 2. Mensagens: primeiro limpa citações, depois apaga.
  async function limparChat(nome, colecao) {
    const minhas = (await colecao.where("uid", "==", uid).get()).docs;
    const ids = minhas.map(d => d.id);
    for (let i = 0; i < ids.length; i += 30) {
      const citacoes = await colecao.where("respostaId", "in", ids.slice(i, i + 30)).get();
      for (const d of citacoes.docs.filter(d => d.get("uid") !== uid)) {
        await d.ref.update({ respostaNome: "Conta excluída", respostaTexto: "Mensagem apagada" });
        somar("Citações limpas");
      }
    }
    return { ids: new Set(ids), apagar: async () => {
      for (const d of minhas) await apagar(`${nome}: mensagens`, d.ref);
    } };
  }
  await (await limparChat("Chat global", db.collection("mensagens"))).apagar();

  const semFixada = campos => Object.fromEntries(campos.map(c => [`mensagemFixada${c}`, FieldValue.delete()]));

  for (const ref of await db.collection("conversas").listDocuments()) {
    const chat = await limparChat("Grupos", ref.collection("mensagens"));
    const dados = (await ref.get()).data();
    if (dados && chat.ids.has(dados.mensagemFixadaId)) await ref.update(semFixada(["Id", "Por", "Em"]));
    await chat.apagar();
    if (!dados) continue;
    const participantes = dados.participantes || [];
    if (!participantes.includes(uid) && dados.criadoPor !== uid) continue;
    const restantes = participantes.filter(p => p !== uid);
    if (!restantes.length) { await apagar("Grupos vazios", ref); continue; }
    const admins = (dados.admins || []).filter(p => p !== uid);
    const mudancas = { participantes: restantes };
    if (dados.admins) mudancas.admins = admins;
    if (dados.criadoPor === uid) mudancas.criadoPor = admins.find(p => restantes.includes(p)) || restantes[0];
    if (String(dados.fotoCaminho || "").startsWith(`${uid}/`)) {
      mudancas.fotoUrl = FieldValue.delete();
      mudancas.fotoCaminho = FieldValue.delete();
    }
    await ref.update(mudancas);
    somar("Grupos: saídas");
  }

  for (const ref of await db.collection("conversas_privadas").listDocuments()) {
    const colecao = ref.collection("mensagens");
    const chat = await limparChat("Privadas", colecao);
    const dados = (await ref.get()).data();
    if (dados && (chat.ids.has(dados.mensagemFixadaId) || dados.mensagemFixadaPor === uid)) {
      await ref.update(semFixada(["Id", "Texto", "Nome", "Por", "Em"]));
    }
    await chat.apagar();
    // Se a conversa da pessoa ficou vazia, remove o registro dela.
    if ((dados?.participantes || []).includes(uid) && (await colecao.get()).empty) {
      await apagar("Privadas vazias", ref);
    }
  }

  // 3. Reações, galeria, hall, códigos e contatos
  const reacoes = await db.collectionGroup("reacoes").select().get();
  for (const d of reacoes.docs.filter(d => d.id === uid)) await apagar("Reações", d.ref);
  await apagarTudo("Fotos da galeria", db.collection("galeria").where("uid", "==", uid));
  await apagarTudo("Hall da Fama", db.collection("hall_da_fama").where("uid", "==", uid));
  await apagarTudo("Códigos de amizade", db.collection("codigos_usuarios").where("uid", "==", uid));
  await apagarTudo("Pedidos de contato", db.collection("solicitacoes_contato").where("de", "==", uid));
  await apagarTudo("Pedidos de contato", db.collection("solicitacoes_contato").where("para", "==", uid));
  await apagarTudo("Contatos", db.collection("contatos").where("participantes", "array-contains", uid));
  await apagarTudo("Amizades removidas", db.collection("amizades_removidas").where("participantes", "array-contains", uid));

  // 4. Arquivos no Supabase
  async function listar(bucket, pasta) {
    const caminhos = [];
    for (let inicio = 0; ; inicio += 100) {
      const itens = checar(await supabase.storage.from(bucket).list(pasta, { limit: 100, offset: inicio }), bucket);
      for (const item of itens) {
        if (item.id) caminhos.push(`${pasta}/${item.name}`);
        else caminhos.push(...await listar(bucket, `${pasta}/${item.name}`));
      }
      if (itens.length < 100) return caminhos;
    }
  }
  for (const bucket of ["fotos-perfil", "galeria-partidas"]) {
    const caminhos = await listar(bucket, uid);
    for (let i = 0; i < caminhos.length; i += 100) {
      checar(await supabase.storage.from(bucket).remove(caminhos.slice(i, i + 100)), bucket);
    }
    somar(`Arquivos em ${bucket}`, caminhos.length);
  }

  // 5. Discord: sessões antes das ligações
  const filtros = [`firebase_uid.eq."${uid}"`];
  for (const { discord_user_id } of links) {
    if (/^\d+$/.test(String(discord_user_id))) filtros.push(`discord_user_id.eq.${discord_user_id}`);
  }
  checar(await supabase.from("discord_oauth_sessions").delete().or(filtros.join(",")), "sessões");
  checar(await supabase.from("discord_firebase_links").delete().eq("firebase_uid", uid), "ligações");

  // Status da pessoa (presença)
  const status = db.collection("status").doc(uid);
  if ((await status.get()).exists) somar("Status");
  await db.recursiveDelete(status);

  // 6. Perfil, pedido de exclusão e, por último, o login
  await db.recursiveDelete(db.collection("usuarios").doc(uid));
  await db.collection("exclusoes").doc(uid).delete();
  if (temLogin) await auth.deleteUser(uid);

  console.log("=== EXCLUSÃO CONCLUÍDA ===");
  for (const [nome, n] of Object.entries(total)) console.log(`${nome}: ${n}`);
}

main().catch(erro => {
  console.error("Exclusão interrompida. Código:", erro.code || "sem código");
  if (!erro.code) console.error(erro.message);
  process.exitCode = 1;
});
