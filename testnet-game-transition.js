(() => {
  if (typeof HTMLDialogElement === "undefined" || !HTMLDialogElement.prototype.showModal) return;

  const dialog = document.createElement("dialog");
  dialog.className = "kmon-game-dialog";
  dialog.setAttribute("aria-label", "KMON PLAY");
  document.body.append(dialog);

  const launchLinks = [...document.querySelectorAll("#play a[href='./kmon-memory.html']")];
  if (!launchLinks.length) return;

  const gameURL = new URL(launchLinks[0].href);
  gameURL.searchParams.set("embedded", "1");
  gameURL.searchParams.set("transition", "5");
  const retryStatus = document.createElement("p");
  retryStatus.className = "kmon-game-status";
  retryStatus.setAttribute("role", "status");
  retryStatus.hidden = true;
  document.getElementById("play").append(retryStatus);

  const retryLabels = {
    ko: "게임을 불러오지 못했습니다. 게임 시작을 다시 눌러 주세요.",
    en: "The game could not load. Tap Play game to try again.",
    zh: "游戏未能加载，请再次点击开始游戏。",
    ja: "ゲームを読み込めませんでした。もう一度「ゲーム開始」を押してください。",
    vi: "Không thể tải trò chơi. Hãy nhấn Chơi lại để thử lại.",
    id: "Game gagal dimuat. Ketuk Main lagi untuk mencoba kembali.",
    es: "No se pudo cargar el juego. Toca Jugar de nuevo.",
    fr: "Le jeu n’a pas pu se charger. Appuyez de nouveau sur Jouer.",
    de: "Das Spiel konnte nicht geladen werden. Tippe erneut auf Spielen.",
    pt: "Não foi possível carregar o jogo. Toque em Jogar novamente."
  };

  let frame;
  let frameLanguage;
  let frameReady = false;
  let opener;
  let loadTimer = null;

  function clearWaiting() {
    clearTimeout(loadTimer);
    loadTimer = null;
    for (const link of launchLinks) link.removeAttribute("aria-busy");
  }

  function removeFrame() {
    clearWaiting();
    frame?.remove();
    frame = null;
    frameReady = false;
    dialog.classList.remove("is-preparing");
  }

  function closeGame() {
    if (!dialog.open) return;
    dialog.close();
    removeFrame();
    opener.focus({ preventScroll: true });
  }

  function showRetry() {
    if (dialog.open) {
      closeGame();
      if (history.state?.kmonMemory) history.back();
    } else {
      removeFrame();
    }
    retryStatus.hidden = false;
    retryStatus.textContent = retryLabels[document.documentElement.lang] || retryLabels.en;
  }

  function prepareFrame() {
    if (frame) return;
    frame = document.createElement("iframe");
    frame.title = "KMON MEMORY";
    frame.src = gameURL.href;
    frameLanguage = document.documentElement.lang;
    frame.addEventListener("error", () => {
      if (loadTimer === null) removeFrame();
      else showRetry();
    }, {once:true});
    dialog.append(frame);
  }

  function openWhenReady() {
    if (!frameReady || loadTimer === null || dialog.open) return;
    dialog.classList.add("is-preparing");
    try {
      dialog.showModal();
      history.pushState({ ...history.state, kmonMemory: true }, "");
      frame.contentWindow.postMessage("kmon-memory-prepare", location.origin);
    } catch {
      showRetry();
    }
  }

  if ("IntersectionObserver" in window && !navigator.connection?.saveData &&
      !/^(slow-)?2g$/.test(navigator.connection?.effectiveType || "")) {
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting) ||
          document.documentElement.dataset.kmonAuth) return;
      observer.disconnect();
      prepareFrame();
    }, {threshold:0.2});
    observer.observe(document.getElementById("play-start"));
  }

  launchLinks.forEach(link => {
    link.addEventListener("click", event => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (dialog.open || loadTimer !== null) return;
      if (frame && frameLanguage !== document.documentElement.lang) removeFrame();
      opener = link;
      retryStatus.hidden = true;
      retryStatus.textContent = "";
      for (const launchLink of launchLinks) launchLink.setAttribute("aria-busy", "true");

      loadTimer = setTimeout(showRetry, 25000);
      prepareFrame();
      openWhenReady();
    });
  });

  window.addEventListener("message", event => {
    if (!frame || event.origin !== location.origin || event.source !== frame.contentWindow) return;

    if (event.data === "kmon-memory-ready") {
      frameReady = true;
      openWhenReady();
    } else if (event.data === "kmon-memory-painted" && dialog.open &&
               dialog.classList.contains("is-preparing")) {
      clearWaiting();
      dialog.classList.remove("is-preparing");
      document.querySelectorAll("video").forEach(video => {
        if (!video.paused) video.pause();
      });
      frame.focus();
    } else if (event.data === "kmon-memory-back" && dialog.open) {
      history.back();
    }
  });

  dialog.addEventListener("cancel", event => {
    event.preventDefault();
    history.back();
  });
  window.addEventListener("popstate", () => {
    if (!history.state?.kmonMemory) closeGame();
  });
  window.addEventListener("hashchange", () => {
    if (loadTimer === null) return;
    if (dialog.open) closeGame();
    else removeFrame();
  });
})();
