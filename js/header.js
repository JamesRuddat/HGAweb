import { NAV_STRUCTURE } from "/js/nav-data.js";
import { initGlobalAudio } from "/js/global-audio.js";

export class SiteHeader extends HTMLElement {
  connectedCallback() {
    this.renderShell();
    this.applyAutoSEO();
    initGlobalAudio();
  }

  applyAutoSEO() {
    const baseUrl = "https://nhga.netlify.app";
    const path = window.location.pathname;
    const fullUrl = `${baseUrl}${path}`;

    // 1. Block search engines from indexing unfinished template pages
    if (path.includes("template")) {
      if (!document.querySelector('meta[name="robots"]')) {
        const robots = document.createElement("meta");
        robots.name = "robots";
        robots.content = "noindex, follow";
        document.head.appendChild(robots);
      }
      return;
    }

    // 2. Auto-inject canonical link if not already hardcoded
    if (!document.querySelector('link[rel="canonical"]')) {
      const canonical = document.createElement("link");
      canonical.rel = "canonical";
      canonical.href = fullUrl;
      document.head.appendChild(canonical);
    }

    // 3. Build breadcrumb trail from NAV_STRUCTURE
    const trail = [{ name: "Home", url: `${baseUrl}/` }];
    for (const section of NAV_STRUCTURE) {
      if (section.href === path) {
        trail.push({ name: section.title, url: `${baseUrl}${section.href}` });
      } else if (section.children) {
        for (const child of section.children) {
          if (child.href === path) {
            trail.push({ name: section.title, url: `${baseUrl}${section.href}` });
            trail.push({ name: child.title, url: `${baseUrl}${child.href}` });
          } else if (child.children) {
            for (const sub of child.children) {
              if (sub.href === path) {
                trail.push({ name: section.title, url: `${baseUrl}${section.href}` });
                trail.push({ name: child.title, url: `${baseUrl}${child.href}` });
                trail.push({ name: sub.title, url: `${baseUrl}${sub.href}` });
              }
            }
          }
        }
      }
    }

    // 4. Auto-inject fallback <meta name="description"> & Open Graph tags if missing
    const pageTitle = document.title || `${trail[trail.length - 1].name} | Civil Air Patrol Honor Guard`;
    const firstParagraph = document.querySelector(".main-content p")?.textContent?.trim();
    const fallbackDesc = firstParagraph
      ? firstParagraph.slice(0, 155) + (firstParagraph.length > 155 ? "..." : "")
      : "Civil Air Patrol Honor Guard Academy training guide, drill manuals, uniform standards, and ceremonial protocols.";

    if (!document.querySelector('meta[name="description"]')) {
      const desc = document.createElement("meta");
      desc.name = "description";
      desc.content = fallbackDesc;
      document.head.appendChild(desc);
    }

    const ogTags = {
      "og:type": "website",
      "og:site_name": "Civil Air Patrol Honor Guard",
      "og:title": pageTitle,
      "og:description": document.querySelector('meta[name="description"]')?.content || fallbackDesc,
      "og:url": fullUrl,
      "og:image": `${baseUrl}/assets/HGA/CAP%20HGA%20Seal.png`
    };

    for (const [property, content] of Object.entries(ogTags)) {
      if (!document.querySelector(`meta[property="${property}"]`)) {
        const meta = document.createElement("meta");
        meta.setAttribute("property", property);
        meta.content = content;
        document.head.appendChild(meta);
      }
    }

    // 5. Inject JSON-LD BreadcrumbList schema for rich search snippets
    if (trail.length > 1 && !document.querySelector('script[data-auto-seo="breadcrumbs"]')) {
      const schema = {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: trail.map((item, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          name: item.name,
          item: item.url
        }))
      };
      const script = document.createElement("script");
      script.type = "application/ld+json";
      script.setAttribute("data-auto-seo", "breadcrumbs");
      script.textContent = JSON.stringify(schema);
      document.head.appendChild(script);
    }
  }

  renderNavItems(items, currentPath, isSub = false) {
    return items
      .map((item) => {
        const hasChildren = item.children && item.children.length > 0;
        const isActive =
          currentPath === item.href ||
          (hasChildren && item.children.some((c) => currentPath.startsWith(c.href || "")));

        if (!hasChildren) {
          return `<li><a href="${item.href}">${item.title}</a></li>`;
        }

        if (isSub) {
          return `
            <li class="dropdown">
              <a href="${item.href}">${item.title}</a>
              <ul class="sub-dropdown">
                ${this.renderNavItems(item.children, currentPath, true)}
              </ul>
            </li>
          `;
        }

        return `
          <li class="dropdown ${isActive ? "active-nav" : ""}">
            <a href="${item.href}">${item.title}</a>
            <ul class="dropdown-content">
              ${this.renderNavItems(item.children, currentPath, true)}
            </ul>
          </li>
        `;
      })
      .join("");
  }

  renderShell() {
    const currentPath = window.location.pathname.replace(/\.html$/, "").replace(/\/$/, "") || "/";

    this.innerHTML = `
      <!-- Top Announcement Banner -->
      <div id="site-top-banner" class="top-banner full-width">
        <div class="container-inner top-banner-content">
          <span class="banner-badge">Draft</span>
          <span class="banner-text">
            Draft curriculum and content.
          </span>
          <span id="global-now-playing" hidden style="display: inline-flex; align-items: center; gap: 8px;">
            <span></span>
          </span>
        </div>
      </div>

      <!-- Top Branding Header -->
      <header class="full-width header">
        <div class="container-inner header-layout">
          <div class="header-left">
            <img src="/assets/HGA/CAP HG Colored Emblem.png" alt="CAP HG Emblem" class="header-emblem">
            <div class="header-text">
              <h1>Civil Air Patrol Honor Guard</h1>
              <h3>Academy &amp; Program Guide</h3>
            </div>
          </div>

          <div class="header-right desktop-search-slot">
            <div class="header-search-wrapper" id="site-search-wrapper" style="position: relative;">
              <input 
                type="text" 
                id="nav-quiz-search" 
                placeholder="Search site..." 
                aria-label="Search Entire Site" 
                autocomplete="off"
                class="header-search-input"
              />
              <div id="site-search-results" class="search-results-dropdown" hidden></div>
            </div>
          </div>
        </div>
      </header>

      <!-- Navigation Bar -->
      <nav class="full-width" id="navbar">
        <div class="container-inner">
          <div class="mobile-nav-bar">
            <button id="hamburger-btn" class="hamburger" aria-label="Toggle Navigation" aria-expanded="false" type="button">
              <span class="hamburger-icon">
                <span class="hamburger-bar"></span>
                <span class="hamburger-bar"></span>
                <span class="hamburger-bar"></span>
              </span>
              <span class="hamburger-label">Menu</span>
            </button>

            <button id="mobile-search-btn" class="mobile-search-toggle" aria-label="Toggle Search" aria-expanded="false" type="button">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <circle cx="11" cy="11" r="8"></circle>
                <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
              </svg>
            </button>
          </div>

          <!-- Mobile Search Dropdown Drawer -->
          <div id="mobile-search-drawer" class="mobile-search-drawer"></div>

          <!-- Generated Navigation -->
          <ul id="nav-drawer" class="main-nav">
            ${this.renderNavItems(NAV_STRUCTURE, currentPath)}
          </ul>
        </div>
      </nav>
    `;

    this.bindMobileNav();
    this.bindMobileDropdowns();
    this.bindSearchInput();
  }

  bindMobileNav() {
    const hamburgerBtn = this.querySelector("#hamburger-btn");
    const navDrawer = this.querySelector("#nav-drawer");
    const mobileSearchBtn = this.querySelector("#mobile-search-btn");
    const mobileSearchDrawer = this.querySelector("#mobile-search-drawer");
    const desktopSlot = this.querySelector(".desktop-search-slot");
    const searchWrapper = this.querySelector("#site-search-wrapper");
    const searchInput = this.querySelector("#nav-quiz-search");

    // Move search bar between desktop header and mobile nav drawer cleanly
    const syncSearchPlacement = () => {
      if (window.innerWidth <= 768) {
        if (!mobileSearchDrawer.contains(searchWrapper)) {
          mobileSearchDrawer.appendChild(searchWrapper);
        }
      } else {
        mobileSearchDrawer.classList.remove("is-open");
        mobileSearchBtn?.setAttribute("aria-expanded", "false");
        if (!desktopSlot.contains(searchWrapper)) {
          desktopSlot.appendChild(searchWrapper);
        }
      }
    };

    syncSearchPlacement();
    window.addEventListener("resize", syncSearchPlacement);

    if (hamburgerBtn && navDrawer) {
      hamburgerBtn.onclick = (e) => {
        e.stopPropagation();
        const isOpen = hamburgerBtn.classList.toggle("is-active");
        navDrawer.classList.toggle("is-open", isOpen);
        hamburgerBtn.setAttribute("aria-expanded", String(isOpen));

        // Close search drawer if opening menu
        if (isOpen && mobileSearchDrawer) {
          mobileSearchDrawer.classList.remove("is-open");
          mobileSearchBtn?.setAttribute("aria-expanded", "false");
        }
      };
    }

    if (mobileSearchBtn && mobileSearchDrawer) {
      mobileSearchBtn.onclick = (e) => {
        e.stopPropagation();
        const isOpen = mobileSearchDrawer.classList.toggle("is-open");
        mobileSearchBtn.setAttribute("aria-expanded", String(isOpen));

        // Close nav drawer if opening search
        if (isOpen && hamburgerBtn && navDrawer) {
          hamburgerBtn.classList.remove("is-active");
          navDrawer.classList.remove("is-open");
          hamburgerBtn.setAttribute("aria-expanded", "false");
          searchInput?.focus();
        }
      };
    }

    document.addEventListener("click", (e) => {
      if (!this.contains(e.target)) {
        hamburgerBtn?.classList.remove("is-active");
        navDrawer?.classList.remove("is-open");
        hamburgerBtn?.setAttribute("aria-expanded", "false");
        mobileSearchDrawer?.classList.remove("is-open");
        mobileSearchBtn?.setAttribute("aria-expanded", "false");
      }
    });
  }

  bindMobileDropdowns() {
    const dropdownItems = this.querySelectorAll("nav .main-nav li.dropdown");

    dropdownItems.forEach((dropdown) => {
      const link = dropdown.querySelector(":scope > a");
      if (!link) return;

      link.addEventListener("click", (e) => {
        if (window.innerWidth <= 768) {
          const subMenu = dropdown.querySelector(":scope > ul");
          if (subMenu) {
            e.preventDefault();
            dropdown.classList.toggle("dropdown-active");
          }
        }
      });
    });
  }

  async bindSearchInput() {
    const searchInput = this.querySelector("#nav-quiz-search");
    const resultsBox = this.querySelector("#site-search-results");
    if (!searchInput || !resultsBox) return;

    let searchIndex = null;

    const loadIndex = async () => {
      if (searchIndex) return searchIndex;
      try {
        const res = await fetch("/search-index.json");
        searchIndex = await res.json();
      } catch (err) {
        console.error("Failed to load site search index:", err);
        searchIndex = [];
      }
      return searchIndex;
    };

    searchInput.addEventListener("focus", loadIndex);

    searchInput.addEventListener("input", async (e) => {
      const query = e.target.value.toLowerCase().trim();
      if (query.length < 2) {
        resultsBox.hidden = true;
        resultsBox.innerHTML = "";
        return;
      }

      const pages = await loadIndex();
      const matches = [];

      for (const page of pages) {
        const titleLower = (page.title || "").toLowerCase();
        const textLower = (page.text || "").toLowerCase();
        const titleMatch = titleLower.includes(query);
        const textIdx = textLower.indexOf(query);

        if (titleMatch || textIdx !== -1) {
          let snippet = "";
          if (textIdx !== -1) {
            const start = Math.max(0, textIdx - 45);
            const end = Math.min(page.text.length, textIdx + query.length + 75);
            snippet = (start > 0 ? "..." : "") + page.text.slice(start, end) + (end < page.text.length ? "..." : "");
          } else {
            snippet = page.text.slice(0, 110) + "...";
          }

          matches.push({
            title: page.title,
            url: page.url,
            snippet,
            score: titleMatch ? 2 : 1
          });
        }
      }

      matches.sort((a, b) => b.score - a.score);

      if (matches.length === 0) {
        resultsBox.innerHTML = `<div class="search-no-results">No matching pages found.</div>`;
      } else {
        resultsBox.innerHTML = matches
          .slice(0, 8)
          .map(
            (m) => `
            <a href="${m.url}" class="search-result-item">
              <strong>${m.title}</strong>
              <span>${m.snippet}</span>
            </a>
          `
          )
          .join("");
      }

      resultsBox.hidden = false;
    });

    document.addEventListener("click", (e) => {
      if (!this.contains(e.target)) {
        resultsBox.hidden = true;
      }
    });
  }
}

if (!customElements.get("site-header")) {
  customElements.define("site-header", SiteHeader);
}