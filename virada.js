(() => {
  const inicio = new Date("2027-01-01T00:00:00-03:00").getTime();
  const fim = new Date("2027-01-02T00:00:00-03:00").getTime();
  const teste = new URLSearchParams(location.search).has("virada");

  function comemorar() {
    const estilo = document.createElement("style");
    estilo.textContent = `
      .crowd-person{animation:pulaVirada .6s ease-in-out infinite alternate!important}
      .crowd-person:nth-of-type(even){animation-delay:.25s!important}
      .crowd-person:nth-of-type(3n){animation-delay:.4s!important}
      @keyframes pulaVirada{from{transform:translateY(0)}to{transform:translateY(-12px)}}
      #fogos{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:200000}
      #feliz{position:fixed;top:14%;left:0;right:0;text-align:center;pointer-events:none;z-index:200001;
        font:900 34px system-ui,sans-serif;color:#f3d898;text-shadow:0 0 18px #8b5cf6,0 2px 4px #000}
      @media (prefers-reduced-motion:reduce){.crowd-person{animation:none!important}#fogos{display:none}}
    `;
    const tela = document.createElement("canvas");
    tela.id = "fogos";
    const texto = document.createElement("div");
    texto.id = "feliz";
    texto.textContent = "Feliz 2027! 🎉";
    document.head.appendChild(estilo);
    document.body.append(tela, texto);

    const c = tela.getContext("2d");
    const cores = ["#f3d898", "#8b5cf6", "#00d9e8", "#ff6b9d", "#ffffff"];
    let particulas = [];
    let proximo = 0;
    const comeco = performance.now();

    function quadro(agora) {
      if (tela.width !== innerWidth || tela.height !== innerHeight) {
        tela.width = innerWidth;
        tela.height = innerHeight;
      }
      c.clearRect(0, 0, tela.width, tela.height);
      // Fogos por 1 minuto; depois a tela fica livre.
      if (agora > proximo && agora - comeco < 60000) {
        const x = Math.random() * tela.width;
        const y = 60 + Math.random() * tela.height * 0.45;
        const cor = cores[Math.floor(Math.random() * cores.length)];
        for (let i = 0; i < 46; i++) {
          const a = (i / 46) * Math.PI * 2;
          const v = 1 + Math.random() * 2.6;
          particulas.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vida: 1, cor });
        }
        proximo = agora + 550;
      }
      particulas = particulas.filter(p => p.vida > 0);
      for (const p of particulas) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.025;
        p.vida -= 0.013;
        c.globalAlpha = Math.max(p.vida, 0);
        c.fillStyle = p.cor;
        c.beginPath();
        c.arc(p.x, p.y, 2.4, 0, Math.PI * 2);
        c.fill();
      }
      if (agora - comeco < 65000) requestAnimationFrame(quadro);
      else { tela.remove(); texto.remove(); estilo.remove(); }
    }
    requestAnimationFrame(quadro);
  }

  const agora = Date.now();
  if (teste || (agora >= inicio && agora < fim)) comemorar();
  else if (agora < inicio) {
    const espera = setInterval(() => {
      if (Date.now() >= inicio) { clearInterval(espera); comemorar(); }
    }, 1000);
  }
})();
