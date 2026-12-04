// /js/side-nav.js
import { NAV_STRUCTURE } from "/js/nav-data.js";

export class SideNav extends HTMLElement {
  connectedCallback() {
    const currentPath = window.location.pathname;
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

    // Replace <side-nav> directly with <aside class="side-nav"> so CSS selectors match
    this.outerHTML = `
      <aside class="side-nav">
        <h4>${section.title}</h4>
        <ul>
          ${this.renderItems(visibleItems, currentPath)}
        </ul>
      </aside>
    `;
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
    if (node.href === path) return true;
    return (node.children || []).some((child) => this.treeHasPath(child, path));
  }

  renderItems(items, currentPath) {
    return items
      .map((item) => {
        const isActive = currentPath === item.href;
        const activeAttr = isActive ? ` class="active" aria-current="page"` : "";
        const subItems = (item.children || []).filter((sub) => sub.showInSidebar !== false);

        if (subItems.length > 0) {
          return `
            <li class="has-sub">
              <a href="${item.href}"${activeAttr}>${item.title}</a>
              <ul class="sub-nav">
                ${this.renderItems(subItems, currentPath)}
              </ul>
            </li>
          `;
        }

        return `<li><a href="${item.href}"${activeAttr}>${item.title}</a></li>`;
      })
      .join("");
  }
}

if (!customElements.get("side-nav")) {
  customElements.define("side-nav", SideNav);
}