if (!localStorage.getItem("avisoCookies")) {
  const estilo = document.createElement("style");
  estilo.textContent = `
    #avisoCookies{position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));max-width:460px;margin:auto;z-index:300000;
      box-sizing:border-box;padding:16px;border:1px solid rgba(243,216,152,.45);border-radius:18px;
      background:linear-gradient(135deg,#171033,#0a1022);color:#e9e6f5;font:13px/1.45 system-ui,sans-serif;text-align:left;
      box-shadow:0 10px 35px rgba(0,0,0,.6),0 0 22px rgba(139,92,246,.35);animation:sobeAviso .45s ease-out}
    #avisoCookies .linha{display:flex;gap:12px;align-items:center}
    #avisoCookies .icone{font-size:30px}
    #avisoCookies b{display:block;color:#f3d898;font-size:15px;margin-bottom:2px}
    #avisoCookies .acoes{display:flex;gap:8px;margin-top:10px}
    #avisoCookies a,#avisoCookies button{flex:1;box-sizing:border-box;padding:10px 4px;border-radius:12px;font:bold 12px system-ui,sans-serif;text-align:center;text-decoration:none;cursor:pointer}
    #avisoCookies a{border:1px solid rgba(243,216,152,.45);color:#f3d898}
    #avisoCookies button{border:0;background:linear-gradient(90deg,#f3d898,#e0b860);color:#171033}
    @keyframes sobeAviso{from{opacity:0;transform:translateY(40px)}to{opacity:1;transform:none}}
    @media (prefers-reduced-motion:reduce){#avisoCookies{animation:none}}
  `;
  const caixa = document.createElement("div");
  caixa.id = "avisoCookies";
  caixa.innerHTML = `
    <div class="linha">
      <span class="icone">🍪</span>
      <div><b>Cookies na nebulosa</b>Usamos só o necessário para o login e o funcionamento do site.</div>
    </div>
    <div class="acoes">
      <a href="Pol%C3%ADtica%20x%20Exclus%C3%A3o/politica-de-privacidade.html">Privacidade</a>
      <a href="Pol%C3%ADtica%20x%20Exclus%C3%A3o/exclusao-de-dados.html">Exclusão</a>
      <a href="Pol%C3%ADtica%20x%20Exclus%C3%A3o/termos-de-servico.html">Termos</a>
    </div>
    <div class="acoes">
      <button type="button">Entendi ✨</button>
    </div>`;
  caixa.querySelector("button").onclick = () => {
    localStorage.setItem("avisoCookies", "1");
    caixa.remove();
  };
  document.head.appendChild(estilo);
  document.body.appendChild(caixa);
}
