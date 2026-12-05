// /js/side-nav.js
import { NAV_STRUCTURE } from "/js/nav-data.js";

export class SideNav extends HTMLElement {
  connectedCallback() {
    const currentPath = this.normalizePath(window.location.pathname);
    const section = this.findActiveSection(currentPath);

    if (!section || !section.children) {
      this.remove();
      return;
    }

    const visibleItems = section.children.filter((item) => item.showInSidebar !== false);
    if (visibleItems.length === 0) {
      this.remove();
      return;
    }

    const parent = this.parentElement;

    // Replace <side-nav> directly with <aside class="side-nav"> so CSS selectors match
    this.outerHTML = `
      <aside class="side-nav">
        <h4>${section.title}</h4>
        <ul>
          ${this.renderItems(visibleItems, currentPath)}
        </ul>
      </aside>
    `;

    // Attach mobile accordion toggle to the newly rendered <aside class="side-nav">
    const asideEl = parent?.querySelector(":scope > aside.side-nav") || document.querySelector("aside.side-nav");
    const headerEl = asideEl?.querySelector("h4");

    if (asideEl && headerEl) {
      headerEl.setAttribute("role", "button");
      headerEl.setAttribute("tabindex", "0");
      headerEl.setAttribute("aria-expanded", "false");

      const toggleMenu = () => {
        if (window.innerWidth <= 768) {
          const isOpen = asideEl.classList.toggle("is-open");
          headerEl.setAttribute("aria-expanded", String(isOpen));
        }
      };

      headerEl.addEventListener("click", toggleMenu);
      headerEl.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          toggleMenu();
        }
      });
    }
  }

  normalizePath(path) {
    return path.replace(/\.html$/, "").replace(/\/$/, "") || "/";
  }

  findActiveSection(currentPath) {
    for (const section of NAV_STRUCTURE) {
      if (this.treeHasPath(section, currentPath)) return section;
    }

    for (const section of NAV_STRUCTURE) {
      const folder = section.href.substring(0, section.href.lastIndexOf("/") + 1);
      if (folder !== "/pages/" && currentPath.startsWith(folder)) {
        return section;
      }
    }

    return null;
  }

  treeHasPath(node, path) {
    if (node.href && this.normalizePath(node.href) === path) return true;
    return (node.children || []).some((child) => this.treeHasPath(child, path));
  }

  renderItems(items, currentPath) {
    return items
      .map((item) => {
        const isExactActive = item.href && this.normalizePath(item.href) === currentPath;
        const isBranchActive = !isExactActive && this.treeHasPath(item, currentPath);

        const classes = [];
        if (isExactActive || isBranchActive) classes.push("active");
        if (isBranchActive) classes.push("active-parent");

        const classAttr = classes.length ? ` class="${classes.join(" ")}"` : "";
        const ariaAttr = isExactActive ? ` aria-current="page"` : "";
        const subItems = (item.children || []).filter((sub) => sub.showInSidebar !== false);

        if (subItems.length > 0) {
          return `
            <li class="has-sub${isBranchActive ? " active-parent" : ""}">
              <a href="${item.href}"${classAttr}${ariaAttr}>${item.title}</a>
              <ul class="sub-nav">
                ${this.renderItems(subItems, currentPath)}
              </ul>
            </li>
          `;
        }

        return `<li><a href="${item.href}"${classAttr}${ariaAttr}>${item.title}</a></li>`;
      })
      .join("");
  }
}

if (!customElements.get("side-nav")) {
  customElements.define("side-nav", SideNav);
}