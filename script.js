(() => {
  // Fixed header translucency on scroll
  const header = document.getElementById("siteHeader");
  if (header) {
    const threshold = 10;
    const onScroll = () => {
      if (window.scrollY > threshold) header.classList.add("is-translucent");
      else header.classList.remove("is-translucent");
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  // Cover clips: a card with data-video="assets/work-XX.mp4" plays that clip
  // silently over its still. Mouse: on hover. Touch: while the card is in view.
  // If the file is missing the still simply stays.
  const cards = document.querySelectorAll(".card[data-video]");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const saveData = navigator.connection && navigator.connection.saveData;

  if (cards.length && !reducedMotion && !saveData) {
    const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

    const getVideo = (card) => {
      if (card._clip !== undefined) return card._clip;
      const thumb = card.querySelector(".thumb");
      const video = document.createElement("video");
      video.muted = true;
      video.loop = true;
      video.playsInline = true;
      video.setAttribute("muted", "");
      video.setAttribute("playsinline", "");
      video.setAttribute("aria-hidden", "true");
      video.preload = "auto";
      video.addEventListener("playing", () => {
        if (card._wantsPlay) thumb.classList.add("is-playing");
      });
      video.addEventListener("error", () => {
        thumb.classList.remove("is-playing");
        video.remove();
        card._clip = null;
      });
      video.src = card.dataset.video;
      thumb.appendChild(video);
      card._clip = video;
      return video;
    };

    const play = (card) => {
      card._wantsPlay = true;
      const video = getVideo(card);
      if (!video) return;
      const p = video.play();
      if (p && p.catch) p.catch(() => {});
    };

    const stop = (card) => {
      card._wantsPlay = false;
      const video = card._clip;
      if (!video) return;
      card.querySelector(".thumb").classList.remove("is-playing");
      video.pause();
    };

    if (canHover) {
      cards.forEach((card) => {
        card.addEventListener("mouseenter", () => play(card));
        card.addEventListener("mouseleave", () => stop(card));
        card.addEventListener("focus", () => play(card));
        card.addEventListener("blur", () => stop(card));
      });
    } else if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) play(entry.target);
            else stop(entry.target);
          });
        },
        { threshold: 0.6 }
      );
      cards.forEach((card) => io.observe(card));
    }
  }

  // Project video: the frame's ratio is set per page (--ar). Refine it with the
  // film's exact size from Vimeo so no black bars remain, also for new projects.
  document.querySelectorAll(".video iframe[src*='player.vimeo.com/video/']").forEach((frame) => {
    const match = frame.src.match(/video\/(\d+)/);
    if (!match || !window.fetch) return;
    fetch("https://vimeo.com/api/oembed.json?width=1920&url=" + encodeURIComponent("https://vimeo.com/" + match[1]))
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && data.width && data.height) {
          frame.parentElement.style.setProperty("--ar", data.width + "/" + data.height);
        }
      })
      .catch(() => {});
  });
})();
