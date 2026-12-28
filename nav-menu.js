(() => {
  function ensureFetchCache() {
    if (window.__rusFetchCacheInstalled) return Promise.resolve();
    const existing = [...document.scripts].find((s) =>
      /rus-fetch-cache\.js(?:\?|$)/.test(s.getAttribute("src") || ""),
    );
    return new Promise((resolve) => {
      if (existing) {
        if (window.__rusFetchCacheInstalled) {
          resolve();
          return;
        }
        existing.addEventListener("load", resolve, { once: true });
        existing.addEventListener("error", resolve, { once: true });
        setTimeout(resolve, 1200);
        return;
      }
      const s = document.createElement("script");
      s.src = "rus-fetch-cache.js?v=20260818-perf5";
      s.dataset.rusFetchCache = "1";
      s.onload = resolve;
      s.onerror = resolve;
      document.head.appendChild(s);
    });
  }
  const fetchCacheReady = ensureFetchCache();
  const GA_ID = "G-VB4Y6BRN9M";
  function setupAnalytics() {
    if (!document.querySelector(`script[data-rus-ga="${GA_ID}"]`)) {
      const s = document.createElement("script");
      s.async = true;
      s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`;
      s.dataset.rusGa = GA_ID;
      document.head.appendChild(s);
    }
    window.dataLayer = window.dataLayer || [];
    window.gtag =
      window.gtag ||
      function () {
        window.dataLayer.push(arguments);
      };
    if (!window.__RUS_GA_CONFIGURED__) {
      window.__RUS_GA_CONFIGURED__ = true;
      window.gtag("js", new Date());
      window.gtag("config", GA_ID);
    }
  }
  function afterFirstPaint(fn, timeout = 1200) {
    let queued = false;
    const queue = () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          if ("requestIdleCallback" in window)
            requestIdleCallback(() => fn(), { timeout });
          else setTimeout(fn, 120);
        }),
      );
    };
    if (document.readyState !== "loading") queue();
    else document.addEventListener("DOMContentLoaded", queue, { once: true });
  }
  // Mobile builds its More sheet from these same links.
  const groups = {
    Teams: {
      Programs: [
        ["Teams by classification", "teams.html"],
        ["My Teams", "my-teams.html"],
        ["Team stats", "team-stats.html"],
        ["All-time team stats", "programs.html"],
        ["Coaches", "coaches.html"],
        ["Football map", "map.html"],
      ],
      "Players & awards": [
        ["Players", "players.html"],
        ["Stat leaders", "stat-leaders-hub.html"],
        ["Weekly awards", "weekly-awards.html"],
        ["MVP race", "mvp-race.html"],
        ["All-Utah team", "all-utah.html"],
        ["All-State & region watch", "all-state-watch.html"],
      ],
    },
    Games: {
      Schedule: [
        ["Scoreboard & schedule", "scoreboard.html"],
        ["Game Week", "game-week.html"],
        ["Game Center", "game-center.html"],
        ["Storylines", "storylines.html"],
      ],
      Results: [
        ["Game database", "games.html"],
        ["Out of state", "out-of-state.html"],
        ["Upset tracker", "upsets.html"],
        ["Scorigami", "scorigami.html"],
      ],
    },
    Rankings: {
      Standings: [
        ["Editorial rankings", "rankings.html"],
        ["Region standings", "standings.html"],
        ["UHSAA RPI", "rpi.html"],
        ["Playoff picture", "playoff-picture.html"],
      ],
      Analytics: [
        ["Team ratings", "rankings.html#team-ratings"],
        ["ELO", "elo.html"],
        ["Power ratings & spreads", "power-ratings.html"],
        ["Madden ratings", "madden-ratings.html"],
      ],
    },
    History: {
      "Seasons & awards": [
        ["Season recaps", "season-recap.html"],
        ["Championships", "championships.html"],
        ["Season explorer", "season.html"],
        ["Past rankings", "historical-rankings.html"],
        ["Greatest seasons", "greatest-seasons.html"],
        ["All-State archive", "all-state.html"],
        ["Past award winners", "awards-2025.html"],
      ],
      "Records & rivalries": [
        ["Records", "records.html"],
        ["Active streaks", "streaks.html"],
        ["Milestone watch", "milestones.html"],
        ["Rivalry hub", "rivalry.html"],
        ["Dynasty explorer", "dynasty.html"],
        ["History Lab", "history-lab.html"],
      ],
    },
    Interactive: {
      "Picks & simulations": [
        ["Weekly Pick’em", "simulators.html?tab=weekly"],
        ["Playoff Pick’em", "playoff-pickem.html"],
        ["Matchup & season simulators", "simulators.html"],
        ["Fantasy football", "fantasy-football.html"],
      ],
      "Compare & build": [
        ["Team comparison", "compare.html"],
        ["Player comparison", "player-compare.html"],
        ["Create a classification", "classification-builder.html"],
        ["Promotion / relegation", "promotion-relegation.html"],
      ],
    },
  };
  const file = (location.pathname.split("/").pop() || "index.html").toLowerCase();
  const path = file === "football.html" ? "index.html" : file;
  function active(href) {
    if (file === "simulators.html") {
      const weekly = new URLSearchParams(location.search).get("tab") === "weekly" || location.hash === "#weekly";
      return href === (weekly ? "simulators.html?tab=weekly" : file);
    }
    if (file === "rankings.html" && location.hash === "#team-ratings") return href === file + location.hash;
    return href === file;
  }
  function injectStyles() {
    if (document.getElementById("rus-nav-v2")) return;
    const style = document.createElement("style");
    style.id = "rus-nav-v2";
    style.textContent = `
    nav{position:relative;z-index:2147482000;overflow:visible!important}
    .header-home{cursor:pointer}
    header .rus-switch-sport{display:inline-flex;align-items:center;justify-content:center;gap:7px;margin-left:auto;min-height:44px;flex:none;color:#ff915f;text-decoration:none;font:800 12px/1.2 Arial,sans-serif}
    header .rus-switch-sport:hover{text-decoration:underline}
    header .rus-switch-sport svg{fill:none;stroke:currentColor;stroke-width:2;width:18px;height:18px}
    header .rus-switch-sport~.rus-search-trigger,header .rus-switch-sport~.rus-header-favorites{margin-left:0!important;flex:none}
    header .rus-switch-sport~.rus-search-trigger{order:1;min-height:44px;padding-block:0}
    header .rus-switch-sport~.rus-search-trigger svg{flex:none}
    header .rus-switch-sport~.rus-header-favorites{order:2}
    html body nav .nav-content.rus-nav.rus-compact{display:flex;align-items:stretch;flex-wrap:nowrap;overflow:visible!important;gap:0;max-width:1450px;margin:auto}
    html body nav .nav-content.rus-nav.rus-compact>a,html body nav .nav-content.rus-nav.rus-compact>details>summary{
      display:flex;align-items:center;justify-content:center;min-height:46px;gap:7px;list-style:none;cursor:pointer;
      padding:0 clamp(10px,1.8vw,28px)!important;font:900 12px/1.2 Arial,sans-serif!important;letter-spacing:.35px!important;
      text-decoration:none;text-transform:uppercase;color:#fff
    }
    .rus-nav details>summary::-webkit-details-marker{display:none}
    .rus-nav .caret{width:6px;height:6px;border-right:1.5px solid;border-bottom:1.5px solid;transform:translateY(-2px) rotate(45deg)}
    .rus-nav details[open] .caret{transform:translateY(2px) rotate(225deg)}
    html body nav .rus-nav.rus-compact>a:is(:hover,.active),html body nav .rus-nav.rus-compact details:is(.active,[open])>summary{background:#F14D07;color:#090909}
    .rus-nav details{position:relative}
    .rus-nav.rus-compact>.rus-about-drop{display:none!important}
    body>footer .rus-cred-footer-links{align-items:center;gap:6px 15px;margin-top:5px}
    body>footer .rus-cred-footer-links a{display:inline-flex;align-items:center;min-height:36px}
    .rus-nav details[open]{z-index:1001}
    .rus-nav .drop{display:none}
    html body nav .rus-nav details[open]>.drop{
      position:absolute;top:100%;left:0;z-index:1002;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));
      background:#101010;border:1px solid #393939;border-top:3px solid #F14D07;border-radius:0 0 10px 10px;
      box-shadow:0 12px 26px #0008;width:min(520px,96vw);padding:10px;max-height:70vh;overflow-y:auto;overscroll-behavior:contain
    }
    .rus-nav .drop>div+div{border-left:1px solid #333}
    .rus-nav .drop strong{display:block;padding:8px 13px;color:#ff915f;font:900 11px/1.4 Arial,sans-serif;letter-spacing:1px;text-transform:uppercase}
    .rus-nav .drop a{display:flex;align-items:center;min-height:42px;padding:9px 13px;border-radius:4px;color:#fff;text-decoration:none;font:700 14px/1.3 Arial,sans-serif;text-transform:none;white-space:normal;text-align:left}
    .rus-nav .drop a:is(:hover,:focus-visible,.active){background:#F14D07;color:#000}
    html body nav .nav-content.rus-nav .drop a small{display:none!important}
    .rus-nav :focus-visible,.rus-switch-sport:focus-visible{outline:2px solid #ffac81;outline-offset:-3px}
    @media(max-width:900px){
      header .header-content>.rus-switch-sport{min-width:40px}
      header .header-content>.rus-switch-sport span{position:absolute;clip-path:inset(50%);width:1px;height:1px;overflow:hidden}
      header .header-content>.rus-switch-sport svg{width:22px;height:22px}
      html body nav .nav-content.rus-nav.rus-compact>a,html body nav .nav-content.rus-nav.rus-compact>details>summary{padding-inline:10px!important;font-size:11px!important}
    }
    @media(max-width:700px){
      html body>header .header-content:has(.rus-switch-sport){gap:6px!important}
      html body>header .header-content .site-title h1{font-size:clamp(14px,4.1vw,18px)!important;letter-spacing:.4px!important}
      html body>header .header-content .site-title p{display:none}
      html body>header .header-content .logo{width:42px!important;height:42px!important;min-width:42px!important;flex-basis:42px!important}
      html body>header .header-content .rus-switch-sport{min-width:42px;flex-direction:column;gap:1px}
      html body>header .header-content .rus-switch-sport span{position:static;width:auto;height:auto;clip-path:none;font-size:10px}
      html body>header .header-content .rus-search-trigger,html body>header .header-content .rus-header-favorites>summary{width:42px;padding:0!important}
      html body nav .nav-content.rus-nav.rus-compact{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))}
      .rus-nav details{position:static}
      html body nav .rus-nav details[open]>.drop{width:100%;max-height:60vh}
    }
    @supports(content-visibility:auto){@media(max-width:700px){.week-review,.about,.thanks,#board .game:nth-child(n+5),#state25List .state25-row:nth-child(n+9),#rankings .rank-card:nth-child(n+3),#rusMtGrid .rus-mt-card:nth-child(n+3),#page .single-game-explorer,#page .record-grid,#page .history-wrap{content-visibility:auto;contain-intrinsic-size:auto 360px}#board .game:nth-child(n+5){contain-intrinsic-size:auto 280px}#state25List .state25-row:nth-child(n+9){contain-intrinsic-size:auto 80px}#rusMtGrid .rus-mt-card:nth-child(n+3){contain-intrinsic-size:auto 520px}#page .history-wrap{contain-intrinsic-size:auto 520px}}}
  `;
    document.head.appendChild(style);
  }
  function link(label, href, extra = "") {
    return `<a href="${href}" class="${active(href) ? "active " : ""}${extra}"${active(href) ? ' aria-current="page"' : ""}>${label}</a>`;
  }
  function dropdown(label, columns) {
    const related = {
      Teams: ["team.html", "player.html", "stat-leaders.html", "basketball-stat-leaders.html"],
      Games: ["game.html"],
    };
    const selected = related[label]?.includes(file) || Object.values(columns).flat().some(([, href]) => active(href));
    const sections = Object.entries(columns).map(([title, links]) =>
      `<div><strong>${title}</strong>${links.map(([name, href]) => link(name, href)).join("")}</div>`
    ).join("");
    return `<details name="football-navigation" class="${selected ? "active" : ""}"><summary>${label}<span class="caret" aria-hidden="true"></span></summary><div class="drop">${sections}</div></details>`;
  }

  function installNavigation(host) {
    host.classList.add("rus-nav", "rus-compact");
    host.innerHTML = link("Home", "football.html", "home-link") +
      Object.entries(groups).map(([name, columns]) => dropdown(name, columns)).join("");
    const header = document.querySelector("body>header");
    const brand = header?.querySelector(".header-content, .brand") || header;
    if (brand && !brand.querySelector(".rus-switch-sport")) {
      brand.insertAdjacentHTML("beforeend", `<a class="rus-switch-sport" href="index.html" aria-label="Choose sport" title="Choose sport">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h17l-4-4M21 17H4l4 4"/></svg><span>Sports</span></a>`);
    }
    const menus = [...host.querySelectorAll("details")];
    function closeOthers(except) {
      for (const menu of menus) if (menu !== except) menu.open = false;
    }
    function placeMenu() {
      const menu = menus.find(m => m.open);
      if (!menu) return;
      const drop = menu.querySelector(".drop");
      const rect = menu.getBoundingClientRect();
      const left = Math.max(8, Math.min(rect.left, document.documentElement.clientWidth - drop.offsetWidth - 8));
      drop.style.left = matchMedia("(min-width:701px)").matches ? (left - rect.left) + "px" : "";
      drop.style.maxHeight = Math.max(100, innerHeight - drop.getBoundingClientRect().top - 10) + "px";
    }
    for (const menu of menus) {
      menu.querySelector("summary").addEventListener("click", () => closeOthers(menu));
      menu.addEventListener("toggle", () => {
        if (!menu.open) return;
        closeOthers(menu);
        placeMenu();
      });
    }
    document.addEventListener("click", e => {
      if (!host.contains(e.target) || e.target.closest("a")) closeOthers();
    });
    document.addEventListener("focusin", e => {
      if (!host.contains(e.target)) closeOthers();
    });
    host.addEventListener("keydown", e => {
      if (e.key !== "Escape") return;
      const open = menus.find(m => m.open);
      closeOthers();
      open?.querySelector("summary").focus();
    });
    window.addEventListener("resize", placeMenu, {passive:true});
    window.addEventListener("scroll", placeMenu, {passive:true});
  }
  function addScript(src, key, async = true) {
    const attr = `data-${key.replace(/[A-Z]/g, (m) => "-" + m.toLowerCase())}`;
    if (
      document.querySelector(`script[${attr}]`) ||
      (key === "rusSchoolAssets" && window.RUSSchoolAssets)
    )
      return;
    const s = document.createElement("script");
    s.src = src;
    s.async = async;
    s.dataset[key] = "1";
    document.body.appendChild(s);
  }
  function oneOf(...names) {
    return names.includes(path);
  }
  async function loadExtras() {
    await fetchCacheReady;
    addScript("pwa.js?v=20260922-no-sw2", "rusPwa", true);
    addScript("site-search.js?v=20260921-search-runtime1", "rusSiteSearch", true);
    addScript(
      "optimization-polish.js?v=20260921-search-runtime1",
      "rusOptimizationPolish",
      true,
    );
    addScript("recently-viewed.js?v=20260817-app4", "rusRecentlyViewed", true);
    if (oneOf("index.html","team.html","championships.html","games.html","records.html","elo.html","season.html","game.html","programs.html"))
      addScript("site-extras.js?v=20260922-load-audit2", "rusExtras", true);
    if (oneOf("index.html","historical-rankings.html"))
      addScript("site-polish.js?v=20260921-shared-audit1", "rusSitePolish", true);
    else
      addScript("table-accessibility.js?v=20260921-shared-audit1", "rusTableAccessibility", true);
    addScript("app-shell-polish.js?v=20260921-shared-audit1", "rusAppShellPolish", true);
    const fullSharePages = [
      "records.html","greatest-seasons.html","games.html","championships.html",
      "teams.html","boys-basketball-teams.html","boys-basketball-scoreboard.html","rankings.html","standings.html","scorigami.html","out-of-state.html",
      "compare.html","simulators.html","mvp-race.html","all-state-watch.html",
      "all-utah.html","awards-2025.html","team-stats.html"
    ];
    if (fullSharePages.includes(path))
      addScript("site-share.js?v=20260921-shared-audit1", "rusShare", true);
    else
      addScript("site-share-lite.js?v=20260921-shared-audit1", "rusShareLite", true);
    addScript("favorites.js?v=20260817-header3", "rusFavorites", true);
    const mobileMedia = window.matchMedia("(max-width:700px)");
    const loadDeviceOptimizations = () => {
      if (mobileMedia.matches) {
        addScript(
          "mobile-optimizations.js?v=20260925-team-logo-mobile1",
          "rusMobileOptimizations",
          true,
        );
      } else {
        addScript(
          "desktop-optimizations.js?v=20260928-basketball-hover-preview1",
          "rusDesktopOptimizations",
          true,
        );
      }
    };
    loadDeviceOptimizations();
    if (!window.__RUS_DEVICE_OPTIMIZATION_WATCH__) {
      window.__RUS_DEVICE_OPTIMIZATION_WATCH__ = true;
      mobileMedia.addEventListener?.("change", loadDeviceOptimizations);
    }
    const schoolAssetPages = [
      "teams.html",
      "team.html",
      "boys-basketball-teams.html",
      "boys-basketball-team.html",
      "boys-basketball-scoreboard.html",
      "scoreboard.html",
      "standings.html",
      "rankings.html",
      "storylines.html",
      "records.html",
      "stat-leaders.html",
      "weekly-awards.html",
      "team-stats.html",
      "mvp-race.html",
      "all-utah.html",
      "all-state-watch.html",
      "awards-2025.html",
      "player.html",
      "map.html",
      "compare.html",
      "rivalry.html",
      "streaks.html",
      "milestones.html",
      "rpi.html",
      "playoff-picture.html",
      "upsets.html",
      "game-week.html",
      "my-teams.html",
      "player-compare.html",
      "fantasy-football.html",
      "historical-rankings.html",
    ];
    if (oneOf(...schoolAssetPages)) {
      const assetScript =
        path === "scoreboard.html"
          ? "school-assets-bundle.js?v=20260925-all-logo-discs1"
          : "school-assets-core.js?v=20260925-all-logo-discs1";
      addScript(assetScript, "rusSchoolAssets", true);
      if (path !== "boys-basketball-teams.html")
        addScript(
          "school-logo-integration.js?v=20260925-all-logo-discs1",
          "rusSchoolLogoIntegration",
          true,
        );
      addScript("school-colors.js?v=20260813c", "rusSchoolColors", true);
    }
    if (oneOf("team.html", "player.html"))
      addScript("season-dropdown.js?v=20260814a", "rusSeasonDropdown", true);
    if (path === "team.html") {
      addScript("team-dashboard.js?v=20260817a", "rusTeamDashboard", true);
      addScript("team-ratings-summary.js?v=20261010-calibrated2", "rusTeamRatingsSummary", true);
      addScript("ratings-image-share.js?v=20261010-graphic1", "rusRatingsImageShare", true);
      addScript("team-stats.js?v=20260817c", "rusTeamStats", true);
      addScript(
        "team-overview-cleanup.js?v=20260817a",
        "rusTeamOverviewCleanup",
        true,
      );
      addScript("program-timeline.js?v=20260812a", "rusProgramTimeline", true);
      addScript(
        "team-greatest-paths.js?v=20260925-live-rating2",
        "rusTeamGreatestPaths",
        true,
      );
      addScript("team-tabs.js?v=20260925-tab-click-fix2", "rusTeamTabs", true);
      addScript(
        "player-profile-links.js?v=20260814a",
        "rusPlayerProfileLinks",
        true,
      );
      if (new URLSearchParams(location.search).get("season") === "2025")
        addScript(
          "team-season-archive.js?v=20260814a",
          "rusTeamSeasonArchive",
          false,
        );
    }
    if (path === "records.html") {
      addScript(
        "record-watch-filter.js?v=20260825-dedupe1",
        "rusRecordWatchFilter",
        true,
      );
      addScript("uhsaa-record-book.js?v=20260928-season-yards1", "rusUhsaaRecordBook", true);
      addScript(
        "uhsaa-record-watch.js?v=20260928-football-formats",
        "rusUhsaaRecordWatch",
        true,
      );
      addScript(
        "records-layout-enhancements.js?v=20260814c",
        "rusRecordsLayoutEnhancements",
        true,
      );
    }
    if (path === "programs.html")
      addScript(
        "program-leaderboard-filter.js?v=20260929-alltime-team-stats1",
        "rusProgramLeaderboardFilter",
        true,
      );
    if (
      oneOf(
        "history-lab.html",
        "season.html",
        "greatest-seasons.html",
        "dynasty.html",
      )
    )
      addScript(
        "history-tools-integration.js?v=20260812c",
        "rusHistoryTools",
        true,
      );
    if (path === "rivalry.html")
      addScript(
        "rivalry-interactive.js?v=20260812a",
        "rusRivalryInteractive",
        true,
      );
    if (path === "elo.html")
      addScript("elo-explainer.js?v=20260812b", "rusEloExplainer", true);
    if (path === "index.html") {
      if (!document.body.classList.contains("rus-offseason")) {
        addScript(
          "home-rivalry-watch.js?v=20260922-lazy-history1",
          "rusHomeRivalry",
          true,
        );
      }
      if (!document.getElementById("football-hub"))
        addScript("home-personalized.js?v=20261228-football", "rusHomePersonalized");
      addScript("did-you-know.js?v=20260812a", "rusDidYouKnow", true);
      addScript(
        "today-history-more.js?v=20260813a",
        "rusTodayHistoryMore",
        true,
      );
      addScript(
        "record-watch-filter.js?v=20260825-dedupe1",
        "rusRecordWatchFilter",
        true,
      );
    }
    if (path.includes("simulator"))
      [
        ["season-simulator-core.js?v=20260813a", "rusSeasonCore"],
        ["season-simulator-odds.js?v=20260813a", "rusSeasonOdds"],
        ["season-simulator-score.js?v=20260813e", "rusSeasonScore"],
        ["season-simulator-elo.js?v=20260813e", "rusSeasonElo"],
        ["season-simulator-run.js?v=20260813e", "rusSeasonRun"],
        ["season-simulator-stats.js?v=20260824b", "rusSeasonStats"],
        ["season-simulator-view.js?v=20260813h", "rusSeasonView"],
        ["season-simulator-ui.js?v=20260813f", "rusSeasonUi"],
      ].forEach(([src, key]) => addScript(src, key, false));
    if (path === "scoreboard.html") {
      addScript(
        "mobile-scoreboard-polish.js?v=20260817-final1",
        "rusScoreboardMobilePolish",
        true,
      );
      addScript(
        "rus-lines-dashboard.js?v=20260817-app4",
        "rusLinesDashboard",
        true,
      );
    }
    if (path === "game.html")
      addScript(
        "game-center-upgrade.js?v=20260817-app4",
        "rusGameCenterUpgrade",
        true,
      );
    if (path === "my-teams.html")
      addScript(
        "my-teams-dashboard.js?v=20260817-app4",
        "rusMyTeamsDashboard",
        true,
      );
    if (path === "rankings.html") {
      addScript(
        "rankings-live-records.js?v=20260922-week7-adjust2",
        "rusRankingsLiveRecords",
        true,
      );
      addScript(
        "rankings-mobile-fix.js?v=20261027-runtime-repair1",
        "rusRankingsMobileFix",
        true,
      );
      addScript(
        "computer-rankings.js?v=20260817-past-only",
        "rusComputerRankings",
        true,
      );
    }
    if (
      [
        "player.html",
        "mvp-race.html",
        "all-state-watch.html",
        "all-utah.html",
      ].includes(path)
    ) {
      addScript(
        "award-scoring-core.js?v=20260831-quality-wins1",
        "rusAwardScoringCore",
        false,
      );
      addScript(
        "player-awards-integration.js?v=20260908-mvp-classification1",
        "rusPlayerAwards",
        false,
      );
    }
    if (
      [
        "mvp-race.html",
        "all-state-watch.html",
        "all-utah.html",
        "awards-2025.html",
      ].includes(path)
    )
      addScript(
        "award-school-branding.js?v=20260831-quality-wins1",
        "rusAwardSchoolBranding",
        true,
      );
    if (path === "awards-2025.html") {
      addScript(
        "past-awards-allstate-layout.js?v=20260817-rural-hm",
        "rusPastAwardsAllState",
        true,
      );
      addScript(
        "past-awards-shared-scoring.js?v=20260817a",
        "rusPastAwardsScoring",
        true,
      );
    }
    if (path === "stat-leaders.html")
      addScript(
        "stat-leaders-branding.js?v=20260818-rowfix2",
        "rusStatLeadersBranding",
        true,
      );
    if (path === "map.html")
      addScript(
        "map-distance-tools.js?v=20260814b",
        "rusMapDistanceTools",
        true,
      );
    if (path === "storylines.html")
      addScript(
        "storylines-live-fix.js?v=20260814a",
        "rusStorylinesLiveFix",
        true,
      );
    if (path === "all-state-watch.html") {
      addScript(
        "all-state-region-order.js?v=20260817-layout",
        "rusAllStateRegionOrder",
        false,
      );
    }
  }
  function setup() {
    injectStyles();
    const host = document.querySelector("nav .nav-content");
    if (host) {
      installNavigation(host);
      // Mobile navigation is part of the critical shell. Load it as soon as
      // the canonical nav exists instead of waiting for window.load and an
      // idle callback, either of which can be delayed by a slow page asset.
      addScript(
        "mobile-shell.js?v=20261228-football",
        "rusMobileShell",
        true,
      );
    }
    const logo = document.querySelector("header .logo");
    if (logo && !logo.closest("a")) {
      logo.classList.add("header-home");
      logo.setAttribute("title", "Home");
      logo.setAttribute("role", "link");
      logo.setAttribute("tabindex", "0");
      const go = () => {
        location.href = "football.html";
      };
      logo.addEventListener("click", go);
      logo.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          go();
        }
      });
    }
    afterFirstPaint(loadExtras, 900);
    afterFirstPaint(setupAnalytics, 1800);
  }
  // Most pages include this script after their nav markup. Initialize at once
  // in that case so the mobile shell does not sit behind earlier defer scripts.
  if (document.querySelector("nav .nav-content")) setup();
  else if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", setup, { once: true });
  else setup();
})();
