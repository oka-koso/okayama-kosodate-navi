(() => {
  "use strict";

  const DATA_URL = "data/bibouroku.json?v=20261014-seo";

  const normalizeArticles = (data) => {
    const list = Array.isArray(data) ? data :
      Array.isArray(data?.articles) ? data.articles :
      Array.isArray(data?.items) ? data.items : [];
    return list
      .filter(a => a && (a.url || a.href) && (a.title || a.name))
      .map(a => ({
        ...a,
        url: a.url || a.href,
        title: a.title || a.name,
        date: a.publish_at || a.date || a.published_at || a.published || ""
      }))
      .sort((a,b) => String(b.date).localeCompare(String(a.date)));
  };

  const pathKey = (u) => {
    try {
      const x = new URL(u, location.href);
      return x.pathname.replace(/\/+/g,"/").replace(/\/$/,"");
    } catch (_) {
      return String(u || "").replace(/^\.\//,"").replace(/\/$/,"");
    }
  };

  const findHeading = (text) =>
    [...document.querySelectorAll("h1,h2,h3,h4")]
      .find(el => (el.textContent || "").replace(/\s+/g,"").includes(text.replace(/\s+/g,"")));

  const findSection = (heading) => {
    if (!heading) return null;
    return heading.closest("section") ||
           heading.closest(".section") ||
           heading.closest("[class*='section']") ||
           heading.parentElement;
  };

  function getHomeArticleCards() {
    const bibHeading = findHeading("子育て備忘録");
    const section = findSection(bibHeading);
    if (!section) return { section:null, cards:[] };

    const cards = [...section.querySelectorAll("a[href]")]
      .filter(a => {
        const href = a.getAttribute("href") || "";
        return href.includes("articles/") &&
          (a.classList.contains("bibouroku-card") ||
           a.querySelector(".bibouroku-card__meta") ||
           a.textContent.trim().length > 0);
      });

    return { section, cards: [...new Set(cards)] };
  }

  function orderCardsAndMarkNew(articles) {
    const { section, cards } = getHomeArticleCards();
    if (!section || !cards.length) return;

    const rank = new Map(articles.map((a,i) => [pathKey(a.url), i]));
    const sorted = [...cards].sort((a,b) => {
      const ra = rank.get(pathKey(a.getAttribute("href"))) ?? 9999;
      const rb = rank.get(pathKey(b.getAttribute("href"))) ?? 9999;
      return ra - rb;
    });

    const parent = sorted[0]?.parentElement;
    if (parent && sorted.every(x => x.parentElement === parent)) {
      sorted.forEach(card => parent.appendChild(card));
    }

    const latestKey = pathKey(articles[0].url);
    cards.forEach(card => {
      card.querySelectorAll(".bibouroku-new-ribbon").forEach(x => x.remove());
      if (pathKey(card.getAttribute("href")) === latestKey) {
        const badge = document.createElement("span");
        badge.className = "bibouroku-new-ribbon";
        badge.textContent = "NEW";
        card.appendChild(badge);
      }
    });
  }

  async function run() {
    try {
      const dataPromise = globalThis.OKNBibourokuDataPromise || (globalThis.OKNBibourokuDataPromise = fetch(DATA_URL, { cache: "no-store" }).then(res => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      }));
      const parts=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Tokyo",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());const dm=Object.fromEntries(parts.map(p=>[p.type,p.value]));const today=`${dm.year}-${dm.month}-${dm.day}`;const now=new Date();const articles = normalizeArticles(await dataPromise).filter(a=>{if(a.publish_at)return new Date(a.publish_at)<=now;return !a.published||a.published<=today;});
      if (!articles.length) return;

      // bibouroku.js may render its cards asynchronously; retry briefly.
      let tries = 0;
      const apply = () => {
        orderCardsAndMarkNew(articles);
        if (++tries < 10 && !getHomeArticleCards().cards.length) {
          setTimeout(apply, 180);
        }
      };
      apply();
    } catch (e) {
      console.warn("Home Bibouroku feature:", e);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", run, { once:true });
  } else {
    run();
  }
})();
