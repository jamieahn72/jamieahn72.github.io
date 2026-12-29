(() => {
  if (typeof HTMLDialogElement === "undefined" || !HTMLDialogElement.prototype.showModal) return;

  const dialog = document.createElement("dialog");
  dialog.className = "kmon-game-dialog";
  dialog.setAttribute("aria-label", "KMON PLAY");
  document.body.append(dialog);

  let frame;
  let opener;
  let fallbackTimer;
  let waiting = false;

  function closeGame() {
    if (!dialog.open) return;
    dialog.close();
    frame.remove();
    frame = null;
    opener.focus({ preventScroll: true });
  }

  document.querySelectorAll("#play a[href='./kmon-memory.html']").forEach(link => {
    link.addEventListener("click", event => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (waiting || dialog.open) return;
      waiting = true;
      opener = link;
      opener.setAttribute("aria-busy", "true");
      frame = document.createElement("iframe");
      frame.title = "KMON MEMORY";
      frame.src = link.href + "?embedded=1";
      dialog.append(frame);
      fallbackTimer = setTimeout(() => {
        opener.removeAttribute("aria-busy");
        frame.remove();
        frame = null;
        waiting = false;
        location.assign(link.href);
      }, 8000);
    });
  });

  window.addEventListener("message", event => {
    if (!frame || event.origin !== location.origin || event.source !== frame.contentWindow) return;
    if (event.data === "kmon-memory-ready" && waiting) {
      clearTimeout(fallbackTimer);
      waiting = false;
      opener.removeAttribute("aria-busy");
      try {
        dialog.showModal();
        history.pushState({ ...history.state, kmonMemory: true }, "");
      } catch {
        closeGame();
        location.assign(opener.href);
        return;
      }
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
})();
