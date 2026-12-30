if (!localStorage.getItem("avisoCookies")) {
  const caixa = document.createElement("div");
  caixa.style.cssText = "position:fixed;left:12px;right:12px;bottom:12px;max-width:420px;margin:auto;z-index:300000;padding:16px;border:1px solid #00d9e8;border-radius:14px;background:#07121c;color:#fff;font:14px/1.5 sans-serif;text-align:center;box-shadow:0 0 20px rgba(0,217,232,.3)";
  caixa.innerHTML = '<p style="margin:0 0 12px">🍪 Usamos apenas o necessário para o login e o funcionamento do site. <a href="Pol%C3%ADtica%20x%20Exclus%C3%A3o/politica-de-privacidade.html" style="color:#00d9e8">Saiba mais</a></p><button type="button" style="width:100%;padding:10px;border:0;border-radius:10px;background:#00d9e8;color:#000;font-weight:bold">Entendi</button>';
  caixa.querySelector("button").onclick = () => {
    localStorage.setItem("avisoCookies", "1");
    caixa.remove();
  };
  document.body.appendChild(caixa);
}
