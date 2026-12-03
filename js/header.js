import { NAV_STRUCTURE } from "/js/nav-data.js";

export class SiteHeader extends HTMLElement {
  connectedCallback() {
    this.renderShell();
    this.applyAutoSEO();
  }

  applyAutoSEO() {
    const baseUrl = "https://nhga.netlify.app";
    const path = window.location.pathname;
    const fullUrl = `${baseUrl}${path}`;

    // 1. Block search engines from indexing unfinished template pages
    if (path.includes("template.html")) {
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
          // Level 2 Sub-dropdown
          return `
            <li class="dropdown">
              <a href="${item.href}">${item.title}</a>
              <ul class="sub-dropdown">
                ${this.renderNavItems(item.children, currentPath, true)}
              </ul>
            </li>
          `;
        }

        // Top-level dropdown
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
    const currentPath = window.location.pathname;

    this.innerHTML = `
        <!-- Top Announcement Banner -->
      <div id="site-top-banner" class="top-banner full-width">
        <div class="container-inner top-banner-content">
          <span class="banner-badge">NOTICE</span>
          <span class="banner-text">
            This repository is ordained and governed under the authoritative directive, counsel, and venerable wisdom of Mr. Ruddat.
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
              <h3>Academy Training &amp; Program Guide</h3>
            </div>
          </div>

          <div class="header-right">
            <div class="header-search-wrapper">
              <input 
                type="text" 
                id="nav-quiz-search" 
                placeholder="Search..." 
                aria-label="Search Subjects" 
                class="header-search-input"
              />
            </div>
          </div>
        </div>
      </header>

      <!-- Navigation Bar -->
      <nav class="full-width" id="navbar">
        <div class="container-inner">
          <button id="hamburger-btn" class="hamburger" aria-label="Toggle Navigation" type="button">
            <span class="hamburger-bar"></span>
            <span class="hamburger-bar"></span>
            <span class="hamburger-bar"></span>
          </button>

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

    if (hamburgerBtn && navDrawer) {
      hamburgerBtn.onclick = (e) => {
        e.stopPropagation();
        hamburgerBtn.classList.toggle("is-active");
        navDrawer.classList.toggle("is-open");
      };

      document.addEventListener("click", (e) => {
        if (!this.contains(e.target)) {
          hamburgerBtn.classList.remove("is-active");
          navDrawer.classList.remove("is-open");
        }
      });
    }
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

  bindSearchInput() {
    const searchInput = this.querySelector("#nav-quiz-search");
    if (!searchInput) return;

    searchInput.addEventListener("input", (e) => {
      const query = e.target.value.toLowerCase().trim();
      const mainContent = document.querySelector(".main") || document.querySelector("main");

      if (!mainContent) return;

      const searchableElements = mainContent.querySelectorAll("h1, h2, h3, h4, p, li, section");
      searchableElements.forEach((el) => {
        if (query === "") {
          el.style.display = "";
        } else {
          const text = el.textContent.toLowerCase();
          el.style.display = text.includes(query) ? "" : "none";
        }
      });
    });
  }
}

if (!customElements.get("site-header")) {
  customElements.define("site-header", SiteHeader);
}