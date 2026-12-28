(() => {
  "use strict";
  const byId = id => document.getElementById(id);
  const hub = byId("football-hub");
  if (!hub) return;

  // August through November includes the state playoffs. Use Utah's calendar
  // even when a visitor is in a different time zone.
  const month = Number(new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Denver", month: "numeric"
  }).format(new Date()));
  const inSeason = month >= 8 && month <= 11;
  document.body.classList.toggle("rus-offseason", !inSeason);

  function loadScript(src, onError) {
    const script = document.createElement("script");
    script.src = src;
    script.async = false;
    if (onError) script.onerror = onError;
    document.body.append(script);
  }

  function tabs(bar, panels, onSelect) {
    const buttons = [];
    bar.setAttribute("role", "tablist");
    bar.hidden = false;
    function select(panel) {
      panels.forEach((item, i) => {
        const selected = item === panel;
        buttons[i].setAttribute("aria-selected", String(selected));
        buttons[i].tabIndex = selected ? 0 : -1;
        item.hidden = !selected;
        if (item.tagName === "DETAILS") item.open = selected;
      });
      onSelect?.(panel);
    }
    panels.forEach((panel, i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.id = "tab-" + panel.id;
      btn.textContent = panel.dataset.tab;
      btn.setAttribute("role", "tab");
      btn.setAttribute("aria-controls", panel.id);
      panel.setAttribute("role", "tabpanel");
      panel.setAttribute("aria-labelledby", btn.id);
      panel.tabIndex = 0;
      btn.addEventListener("click", () => {
        select(panel);
        history.replaceState(history.state, "", "#" + panel.id);
      });
      btn.addEventListener("keydown", event => {
        const count = panels.length;
        const next = {ArrowRight:(i+1)%count, ArrowLeft:(i+count-1)%count, Home:0, End:count-1}[event.key];
        if (next === undefined) return;
        event.preventDefault();
        buttons[next].focus();
        buttons[next].click();
      });
      bar.append(btn);
      buttons.push(btn);
    });
    return select;
  }

  const awards = byId("rus-all-state-2026");
  const grid = awards.querySelector(".award-grid");
  const classes = [...grid.children];
  const classBar = document.createElement("div");
  classBar.className = "award-tabs";
  classBar.setAttribute("aria-label", "All-State classification");
  grid.before(classBar);
  for (const item of classes) {
    const summary = item.querySelector("summary");
    const cls = summary.textContent.trim().split(" ")[0];
    item.id = "class-" + cls.toLowerCase();
    item.dataset.tab = cls;
    summary.hidden = true;
  }
  const showClass = tabs(classBar, classes);
  const dashboard = byId("dashboard");
  if (inSeason) {
    dashboard.dataset.tab = "This week";
    dashboard.querySelector("h2").textContent = "This week in football";
  }
  const panels = inSeason
    ? [dashboard, byId("watch"), byId("review"), byId("picks")]
    : [byId("recap"), awards, byId("history"), dashboard];
  if (inSeason) {
    // Keep existing player and award bookmarks usable throughout the year.
    panels.push(awards);
    loadScript("school-logo-integration.js?v=20260817-ridgeline6");
    loadScript("playoff-season-sync-2026.js?v=20261106-week1");
    loadScript("home-this-week.js?v=20261228-football");
    loadScript("home-week-review.js?v=20260921-load-audit1");
    loadScript("share-graphic.js?v=20261228-football");
    loadScript("home-feature-share.js?v=20261228-football");
    loadScript("home-record-alerts.js?v=20261228-football");
  } else {
    renderFinals();
  }
  loadScript("home-season-record-alerts.js?v=20261026-hide-until-verified-v1");
  let dashboardLoaded = false;
  const showPanel = tabs(hub.querySelector(".hub-tabs"), panels, panel => {
    if (panel === dashboard && !dashboardLoaded) {
      dashboardLoaded = true;
      loadScript("home-personalized.js?v=20261228-football", () => {
        dashboard.querySelector(".dashboard-status").textContent = "Dashboard unavailable. Open My teams to see your saved programs.";
      });
    }
  });

  function restoreView() {
    const id = location.hash.slice(1);
    const match = id.match(/^(?:class-)?([1-6]a)(?:-|$)/i);
    const cls = match && byId("class-" + match[1].toLowerCase());
    const target = byId(id);
    const destination = panels.find(p => p.id === id || (target && p.contains(target)));
    showPanel(cls ? awards : destination || panels[0]);
    showClass(cls || classes[0]);
  }
  restoreView();
  window.addEventListener("hashchange", restoreView);

  function teamLink(name, key, logos) {
    const link = document.createElement("a");
    link.href = "team.html?team=" + encodeURIComponent(key || name);
    const mark = document.createElement("img");
    mark.alt = "";
    mark.width = mark.height = 30;
    // Use the archived PNG for Beaver. The WebP copy decodes blank on some devices.
    const url = key === "BEAVER" ? "school-logo-cache/beaver.png" : logos[key] || window.RUSSchoolAssets?.logoUrl(key);
    if (url) {
      mark.onerror = () => {
        const fallback = window.RUSSchoolAssets?.fallbackLogo(key);
        if (fallback && mark.src !== fallback) {
          mark.onerror = () => mark.remove();
          mark.src = fallback;
        } else mark.remove();
      };
      mark.src = url;
      link.append(mark);
    }
    link.append(document.createTextNode(name));
    return link;
  }

  async function renderFinals() {
    const finals = byId("finals");
    async function read(file) {
      const response = await fetch(file);
      if (!response.ok) throw new Error(file);
      return response.json();
    }
    try {
      const [archive, logos] = await Promise.all([
        read("championships.json"), read("school-logo-cache.json").catch(() => ({}))
      ]);
      const games = archive.filter(g => g.status === "championship" && g.champion && g.runnerUp && g.score);
      const year = Math.max(...games.map(g => Number(g.year)));
      const order = ["6A", "5A", "4A", "3A", "2A", "1A", "8-Player"];
      const rows = games.filter(g => Number(g.year) === year)
        .sort((a,b) => order.indexOf(a.classification) - order.indexOf(b.classification));
      if (!rows.length) throw new Error("Missing title games");
      const table = document.createElement("table");
      table.setAttribute("aria-label", year + " football state championship results");
      table.innerHTML = "<thead><tr><th>Class</th><th>Champion</th><th>Final</th><th>Runner-up</th></tr></thead>";
      const body = document.createElement("tbody");
      for (const game of rows) {
        const tr = document.createElement("tr");
        const cls = document.createElement("th");
        cls.scope = "row";
        cls.textContent = game.classification;
        if (game.classification === "8-Player") {
          cls.innerHTML = '<span class="eight-player">8-Player</span><abbr title="8-Player">8P</abbr>';
        }
        tr.append(cls);
        for (const value of [
          teamLink(game.champion, game.championKey, logos),
          String(game.score).replace("-", "–"),
          teamLink(game.runnerUp, game.runnerUpKey, logos)
        ]) {
          const td = document.createElement("td");
          td.append(value);
          tr.append(td);
        }
        body.append(tr);
      }
      table.append(body);
      byId("finals-year").textContent = year;
      byId("recap").querySelectorAll('a[href^="season-recap.html"]').forEach(link => {
        link.search = "?year=" + year;
      });
      finals.replaceChildren(table);
    } catch {
      finals.innerHTML = '<a href="championships.html">View championship results in the archive →</a>';
    }
  }
})();
