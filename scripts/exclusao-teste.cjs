// MODO DE TESTE: este script só LÊ e CONTA. Não apaga nem altera nada.
// Os logs de um repositório público são públicos: nunca imprimir IDs, nomes ou caminhos.
const { initializeApp, cert } = require("firebase-admin/app");
const { getFirestore } = require("firebase-admin/firestore");
const { getAuth } = require("firebase-admin/auth");
const { createClient } = require("@supabase/supabase-js");

const total = {};
const somar = (nome, n = 1) => { total[nome] = (total[nome] || 0) + n; };

async function main() {
  const env = process.env;
  for (const nome of ["FIREBASE_SERVICE_ACCOUNT", "SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "UID_TESTE"]) {
    if (!env[nome]) throw new Error(`Segredo ${nome} não encontrado.`);
  }
  const uid = env.UID_TESTE.trim();
  if (!/^[A-Za-z0-9_-]{10,128}$/.test(uid)) throw new Error("UID_TESTE com formato inválido.");

  const conta = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT);
  if (conta.project_id !== "portal-nebuloso") throw new Error("Projeto Firebase inesperado.");
  initializeApp({ credential: cert(conta) });
  const db = getFirestore();
  const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false }
  });

  const contar = async (nome, consulta) => somar(nome, (await consulta.get()).size);

  // Conta de login e perfil
  try {
    await getAuth().getUser(uid);
    somar("Conta de login");
  } catch (erro) {
    if (erro.code !== "auth/user-not-found") throw erro;
  }
  const perfil = db.collection("usuarios").doc(uid);
  if ((await perfil.get()).exists) somar("Perfil");
  for (const sub of await perfil.listCollections()) await contar(`Perfil: ${sub.id}`, sub);

  // Códigos, contatos e pedidos
  await contar("Códigos de amizade", db.collection("codigos_usuarios").where("uid", "==", uid));
  await contar("Pedidos enviados", db.collection("solicitacoes_contato").where("de", "==", uid));
  await contar("Pedidos recebidos", db.collection("solicitacoes_contato").where("para", "==", uid));
  await contar("Contatos", db.collection("contatos").where("participantes", "array-contains", uid));
  await contar("Amizades removidas", db.collection("amizades_removidas").where("participantes", "array-contains", uid));

  // Mensagens da pessoa e trechos dela citados por outros
  async function chat(nome, colecao) {
    const minhas = await colecao.where("uid", "==", uid).get();
    somar(`${nome}: mensagens`, minhas.size);
    const ids = minhas.docs.map(d => d.id);
    for (let i = 0; i < ids.length; i += 30) {
      const citacoes = await colecao.where("respostaId", "in", ids.slice(i, i + 30)).get();
      somar(`${nome}: citações a limpar`, citacoes.docs.filter(d => d.get("uid") !== uid).length);
    }
    return new Set(ids);
  }

  await chat("Chat global", db.collection("mensagens"));

  for (const [nome, raiz] of [["Grupos", "conversas"], ["Privadas", "conversas_privadas"]]) {
    for (const ref of await db.collection(raiz).listDocuments()) {
      const ids = await chat(nome, ref.collection("mensagens"));
      const dados = (await ref.get()).data() || {};
      if (ids.has(dados.mensagemFixadaId)) somar(`${nome}: fixadas a limpar`);
      if (raiz === "conversas") {
        if ((dados.participantes || []).includes(uid)) somar("Grupos: saídas");
        if (dados.criadoPor === uid) somar("Grupos: passar a outra pessoa");
      }
    }
  }

  // Reações (o ID do documento é o UID)
  const reacoes = await db.collectionGroup("reacoes").select().get();
  somar("Reações", reacoes.docs.filter(d => d.id === uid).length);

  // Galeria, Hall da Fama e pedido de exclusão
  await contar("Fotos da galeria", db.collection("galeria").where("uid", "==", uid));
  await contar("Hall da Fama", db.collection("hall_da_fama").where("uid", "==", uid));
  if ((await db.collection("exclusoes").doc(uid).get()).exists) somar("Pedido de exclusão");

  // Status da pessoa (presença)
  if ((await db.collection("status").doc(uid).get()).exists) somar("Status");

  // Arquivos no Supabase
  async function arquivos(bucket, pasta) {
    let n = 0;
    for (let inicio = 0; ; inicio += 100) {
      const { data, error } = await supabase.storage.from(bucket).list(pasta, { limit: 100, offset: inicio });
      if (error) throw new Error(`Falha ao listar o bucket ${bucket}.`);
      for (const item of data) n += item.id ? 1 : await arquivos(bucket, `${pasta}/${item.name}`);
      if (data.length < 100) return n;
    }
  }
  for (const bucket of ["fotos-perfil", "galeria-partidas"]) {
    somar(`Arquivos em ${bucket}`, await arquivos(bucket, uid));
  }

  // Ligações com o Discord
  const links = await supabase.from("discord_firebase_links").select("discord_user_id").eq("firebase_uid", uid);
  if (links.error) throw new Error("Falha ao consultar discord_firebase_links.");
  somar("Ligações com Discord", links.data.length);

  const filtros = [`firebase_uid.eq."${uid}"`];
  for (const { discord_user_id } of links.data) {
    if (/^\d+$/.test(String(discord_user_id))) filtros.push(`discord_user_id.eq.${discord_user_id}`);
  }
  const sessoes = await supabase.from("discord_oauth_sessions")
    .select("*", { count: "exact", head: true }).or(filtros.join(","));
  if (sessoes.error) throw new Error("Falha ao consultar discord_oauth_sessions.");
  somar("Sessões do Discord", sessoes.count || 0);

  console.log("=== TESTE: NADA FOI APAGADO ===");
  for (const [nome, n] of Object.entries(total)) console.log(`${nome}: ${n}`);
}

main().catch(erro => {
  console.error("Erro no teste. Código:", erro.code || "sem código");
  if (!erro.code) console.error(erro.message);
  process.exitCode = 1;
});
