export class StatusBar {
  constructor() {
    this.element = window.os_gui_utils.E("footer", {
      className: "status-bar",
      style: "display: flex; gap: 2px;",
      "aria-label": "Status Bar",
    });

    const leftSection = window.os_gui_utils.E("div", {
      className: "status-bar-field",
      style:
        "flex: 1; display: flex; align-items: center; gap: 4px; padding: 0 2px; border: 1px inset;",
    });

    this.statusText = window.os_gui_utils.E("div", {
      style:
        "flex: 3; padding: 2px 4px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; height: 16px;",
    });

    leftSection.append(this.statusText);

    this.element.append(leftSection);
  }

  setText(text) {
    this.statusText.textContent = text;
  }
}
