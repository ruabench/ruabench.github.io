(function () {
  "use strict";
  const legacy = {"home":"index.html","installation":"installation.html","quick-evaluation":"evaluation-protocol.html#quick-evaluation","configuration":"configuration.html","policy-integration":"policy-integration.html","evaluation-protocol":"evaluation-protocol.html","leaderboard":"https://ruabench.github.io/leaderboard/","installation-issues":"installation-issues.html","evaluation-issues":"evaluation-issues.html","overview":"index.html","task-directory":"simulation.html","task-directory/sim-overview":"simulation.html","task-directory/sim-timing":"evaluation-protocol.html","task-directory/sim-randomization":"domain-randomization.html","task-directory/sim-capabilities":"simulation.html#task-catalog","task-directory/cap-target-selection":"simulation.html#ts","task-directory/workflow-pick-parcel":"pick-parcel.html","task-directory/workflow-sort-parcels":"sort-parcels.html","task-directory/workflow-build-largest-number":"build-largest-number.html","task-directory/workflow-probe-buttons":"probe-buttons.html","task-directory/workflow-reload-order":"reload-order.html","task-directory/workflow-spell-rondo":"spell-rondo.html","task-directory/workflow-find-ball":"find-ball.html","task-directory/workflow-pack-order":"pack-order.html","task-directory/workflow-dispatch-parcels":"dispatch-parcels.html","task-directory/workflow-flip-parcel":"flip-parcel.html","task-directory/workflow-complete-kit":"complete-kit.html","task-directory/workflow-assemble-kit":"assemble-kit.html","task-directory/cap-precise-execution":"simulation.html#pe","task-directory/workflow-match-rod-and-groove":"match-rod-and-groove.html","task-directory/workflow-slice-banana":"slice-banana.html","task-directory/workflow-stack-bowls":"stack-bowls.html","task-directory/workflow-slot-tools":"slot-tools.html","task-directory/workflow-pull-yellow-book":"pull-yellow-book.html","task-directory/workflow-fetch-wrench":"fetch-wrench.html","task-directory/workflow-block-wind":"block-wind.html","task-directory/workflow-nest-bowl-sets":"nest-bowl-sets.html","task-directory/workflow-rack-two-mugs":"rack-two-mugs.html","task-directory/workflow-harvest-tomato":"harvest-tomato.html","task-directory/workflow-build-pyramid":"build-pyramid.html","task-directory/cap-motion-prediction":"simulation.html#mp","task-directory/workflow-hang-mug":"hang-mug.html","task-directory/workflow-stamp-sheets":"stamp-sheets.html","task-directory/workflow-catch-balls":"catch-balls.html","task-directory/workflow-bank-ball":"bank-ball.html","task-directory/workflow-clear-track":"clear-track.html","task-directory/workflow-bank-hidden-ball":"bank-hidden-ball.html","task-directory/workflow-fetch-tool-from-box":"fetch-tool-from-box.html","task-directory/workflow-insert-pins":"insert-pins.html","task-directory/workflow-load-eggs":"load-eggs.html","task-directory/cap-reactive-control":"simulation.html#rc","task-directory/workflow-fill-cup":"fill-cup.html","task-directory/workflow-stop-leak":"stop-leak.html","task-directory/workflow-collect-distillate":"collect-distillate.html","task-directory/workflow-titrate-solution":"titrate-solution.html","task-directory/workflow-separate-layers":"separate-layers.html","task-directory/workflow-fetch-iced-drink":"fetch-iced-drink.html","task-directory/workflow-sear-steak":"sear-steak.html","task-directory/workflow-dose-antifoam":"dose-antifoam.html","task-directory/workflow-derust-plate":"derust-plate.html","task-directory/workflow-plate-copper":"plate-copper.html","task-directory/workflow-carbonate-limewater":"carbonate-limewater.html","task-directory/workflow-brew-coffee":"brew-coffee.html","task-directory/workflow-tilt-tray":"tilt-tray.html","task-directory/workflow-catch-jet":"catch-jet.html","task-directory/workflow-pour-agar":"pour-agar.html","task-directory/workflow-swirl-flask":"swirl-flask.html","task-directory/workflow-pour-tea":"pour-tea.html","task-directory/cap-long-horizon-planning":"simulation.html#lh","task-directory/workflow-pack-and-ship-carton":"pack-and-ship-carton.html","task-directory/workflow-burn-iron":"burn-iron.html","task-directory/workflow-clear-and-pack-obstacles":"clear-and-pack-obstacles.html","task-directory/workflow-separate-and-assay-sample":"separate-and-assay-sample.html","task-directory/workflow-process-iron-wire":"process-iron-wire.html","task-directory/workflow-fetch-and-serve-steak":"fetch-and-serve-steak.html","task-directory/workflow-prop-and-sort-tools":"prop-and-sort-tools.html","task-directory/workflow-light-lamp-and-recycle-match":"light-lamp-and-recycle-match.html"};
  const zh = document.documentElement.lang === "zh-Hans";
  // Pages serves extensionless URLs, while the local server uses .html.
  const slug = location.pathname.split("/").pop() || "index";
  const pageFile = slug.endsWith(".html") ? slug : slug + ".html";
  function bindGuideNavigation() {
    const tower = document.querySelector(".sidebar .tower");
    const simulation = tower.querySelector(".simulation-group");
    const pageLink = tower.querySelector('a[aria-current="page"]');
    const destinations = new Map(Array.from(tower.querySelectorAll('a[href*="#"]'),
      link => [link.getAttribute("href"), link]));
    if (window.matchMedia("(max-width: 52rem)").matches) {
      for (const group of tower.querySelectorAll(".doc-group[open]")) {
        if (!group.contains(pageLink)) group.open = false;
      }
    }
    const sidebar = tower.closest(".sidebar");
    let current = pageLink;
    function revealTarget(target) {
      if (simulation.contains(target)) {
        const bottom = simulation.offsetTop + simulation.offsetHeight;
        sidebar.scrollTop = Math.min(simulation.offsetTop - 16, bottom - sidebar.clientHeight + 12);
      }
      const row = target.getBoundingClientRect();
      const bounds = sidebar.getBoundingClientRect();
      if (row.top < bounds.top || row.bottom > bounds.bottom - 16) {
        sidebar.scrollTop += row.top - bounds.top - (sidebar.clientHeight - row.height) / 2;
      }
    }
    function selectDestination() {
      const page = pageFile;
      // Coverage is the verification step of a suite run on the shared results page.
      const hash = location.hash === "#leaderboard-verify-the-result-package"
        ? "#leaderboard-evaluate-a-pinned-suite" : location.hash;
      const section = hash && destinations.get(page + hash);
      const next = section || pageLink;
      if (!next) return;
      if (current && current !== next) current.removeAttribute("aria-current");
      current = next;
      next.setAttribute("aria-current", section ? "location" : "page");
      // An overview link such as simulation.html#ts targets a capability.
      const category = page === "simulation.html" && location.hash
        ? Array.from(simulation.querySelectorAll(".tw-group")).find(item => item.classList.contains(location.hash.slice(1)))
        : null;
      const target = category ? category.querySelector("summary") : next;
      for (let group = target.closest("details"); group; group = group.parentElement.closest("details")) {
        group.open = true;
      }
      revealTarget(target);
      // Font loading can change the height of wrapped task names.
      if (document.fonts.status === "loading") {
        document.fonts.ready.then(() => {
          if (current === next && target.getClientRects().length) revealTarget(target);
        });
      }
    }
    selectDestination();
    window.addEventListener("hashchange", selectDestination);

    const menuButton = document.querySelector(".menu-btn");
    function closeMobileMenu() {
      document.body.classList.remove("nav-open");
      menuButton.setAttribute("aria-expanded", "false");
    }
    // A same-page section link leaves the mobile drawer open unless we dismiss it.
    tower.addEventListener("click", function (event) {
      if (event.target.closest("a[href]") && document.body.classList.contains("nav-open")) {
        closeMobileMenu();
      }
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && document.body.classList.contains("nav-open") &&
          !event.target.closest(".search-modal, .lightbox")) {
        closeMobileMenu();
        menuButton.focus();
      }
    });
  }

  if (location.hash === "#documentation" && document.querySelector(".project-paper")) {
    location.replace("usage.html");
  }
  // Keep bookmarks to submission and evaluation sections moved across pages.
  if (location.hash === "#leaderboard-read-the-leaderboard") {
    location.replace("submission.html");
    return;
  }
  if (pageFile === "leaderboard.html" && location.hash.startsWith("#leaderboard-")) {
    location.replace("evaluation-protocol.html" + location.hash);
    return;
  }
  bindGuideNavigation();

  // The guide translations use the same heading IDs on both sides.
  const localeLink = document.querySelector(".doc-locale");
  if (localeLink) {
    const alternate = localeLink.getAttribute("href");
    function syncGuideAnchor() {
      const target = document.getElementById(location.hash.slice(1));
      localeLink.href = alternate + (target ? location.hash : "");
      if (target && target.matches("details[data-jump]")) target.open = true;
    }
    syncGuideAnchor();
    window.addEventListener("hashchange", syncGuideAnchor);
  }


  function followPreviousDocLink() {
    if (!/(?:\/|\/index\.html)$/.test(location.pathname)) return;
    const hash = location.hash.slice(1);
    if (!hash) return;
    const [page, section] = hash.split("/");
    let target = Object.hasOwn(legacy, hash) && legacy[hash];
    if (!target && section && Object.hasOwn(legacy, page)) target = legacy[page].split("#")[0] + "#" + section;
    if (target) location.replace(target);
  }
  followPreviousDocLink();
  window.addEventListener("hashchange", followPreviousDocLink);

  document.addEventListener("click", async function (event) {
    const button = event.target.closest("button.copy");
    if (!button) return;
    const code = button.closest(".codebox").querySelector("pre code");
    try {
      await navigator.clipboard.writeText(code.textContent);
      button.textContent = zh ? "已复制" : "Copied";
    } catch {
      const range = document.createRange();
      range.selectNodeContents(code);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      button.textContent = document.execCommand("copy") ? (zh ? "已复制" : "Copied") : (zh ? "已选中文本" : "Text selected");
    }
    setTimeout(function () { button.textContent = zh ? "复制" : "Copy"; }, 1600);
  });
})();
