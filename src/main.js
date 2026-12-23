const { Plugin, PluginSettingTab, Setting } = require("obsidian");

// The states a user can turn off and reorder. Open is always first.
const STATES = {
  x: "Done",
  "+": "Pending",
  "=": "Blocked",
  "-": "Cancelled",
};
const DEFAULTS = { order: ["x", "+", "=", "-"], disabled: [] };
const TASK = /^(\s*(?:>\s*)*(?:[-*+]|\d+[.)])\s+\[)(.)(\])/;

// Returns the line with its task moved to the next enabled state, or null if
// not a task. A task already in a disabled state carries on from its position.
function cycle(line, { order, disabled } = DEFAULTS) {
  const m = line.match(TASK);
  if (!m) return null;
  const all = [" ", ...order];
  const from = all.indexOf(m[2].toLowerCase());
  let next = " ";
  for (let step = 1; step <= all.length; step++) {
    next = all[(from + step) % all.length];
    if (!disabled.includes(next)) break;
  }
  return m[1] + next + line.slice(m[1].length + 1);
}

const isCheckbox = (el) => el?.matches?.("input.task-list-item-checkbox");

function swallow(event) {
  event.preventDefault();
  event.stopImmediatePropagation();
}

// Drops anything unknown and restores anything missing from saved settings
function clean(saved) {
  const known = DEFAULTS.order;
  const order = [...new Set([...(saved?.order ?? []), ...known])]
    .filter((c) => known.includes(c));
  const disabled = (saved?.disabled ?? []).filter((c) => known.includes(c));
  return { order, disabled };
}

class CycleSettingTab extends PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display() {
    const { containerEl } = this;
    const { order, disabled } = this.plugin.settings;
    containerEl.empty();
    containerEl.createEl("p", {
      text: "Clicking a checkbox starts at open and goes down this list, " +
        "skipping states that are off.",
    });

    order.forEach((char, i) => {
      const move = async (to) => {
        [order[i], order[to]] = [order[to], order[i]];
        await this.plugin.saveSettings();
        this.display();
      };
      new Setting(containerEl)
        .setName(STATES[char])
        .setDesc("- [" + char + "]")
        .addExtraButton((button) => button
          .setIcon("arrow-up")
          .setTooltip("Move up")
          .setDisabled(i === 0)
          .onClick(() => i > 0 && move(i - 1)))
        .addExtraButton((button) => button
          .setIcon("arrow-down")
          .setTooltip("Move down")
          .setDisabled(i === order.length - 1)
          .onClick(() => i < order.length - 1 && move(i + 1)))
        .addToggle((toggle) => toggle
          .setValue(!disabled.includes(char))
          .onChange(async (on) => {
            const rest = this.plugin.settings.disabled.filter((c) => c !== char);
            this.plugin.settings.disabled = on ? rest : [...rest, char];
            disabled.splice(0, disabled.length, ...this.plugin.settings.disabled);
            await this.plugin.saveSettings();
          }));
    });

    new Setting(containerEl).addButton((button) => button
      .setButtonText("Restore defaults")
      .onClick(async () => {
        this.plugin.settings = clean();
        await this.plugin.saveSettings();
        this.display();
      }));
  }
}

module.exports = class CheckboxCycle extends Plugin {
  async saveSettings() {
    await this.saveData(this.settings);
  }

  // Obsidian calls this when sync or another device changes the saved settings
  async onExternalSettingsChange() {
    this.settings = clean(await this.loadData());
    if (this.tab.containerEl.isShown?.()) this.tab.display();
  }

  async onload() {
    this.settings = clean(await this.loadData());
    this.tab = new CycleSettingTab(this.app, this);
    this.addSettingTab(this.tab);

    // Live Preview: catch the click before Obsidian's own on/off toggle.
    const listen = (doc) =>
      this.registerDomEvent(doc, "click", (e) => this.onEditorClick(e), { capture: true });
    listen(document);
    this.registerEvent(this.app.workspace.on("window-open", (win) => listen(win.doc)));

    // Reading view
    this.registerMarkdownPostProcessor((el, ctx) => {
      el.querySelectorAll("input.task-list-item-checkbox").forEach((box) => {
        box.addEventListener("click", (e) => this.onPreviewClick(e, box, el, ctx));
      });
    });
  }

  onEditorClick(event) {
    const box = event.target;
    if (!isCheckbox(box) || !box.closest(".markdown-source-view")) return;
    const view = this.app.workspace.getLeavesOfType("markdown")
      .map((leaf) => leaf.view)
      .find((v) => v.containerEl.contains(box));
    const editor = view?.editor;
    if (!editor?.cm) return;

    // Inside a callout or table, data-line counts from the top of that block
    const block = box.closest(".cm-embed-block");
    const offset = block ? Number(box.getAttribute("data-line")) : 0;
    const lineNo = editor.offsetToPos(editor.cm.posAtDOM(block ?? box)).line + offset;
    if (cycle(editor.getLine(lineNo), this.settings) === null) return;

    swallow(event);
    // Wait until the browser has finished undoing the native tick
    setTimeout(() => {
      const next = cycle(editor.getLine(lineNo), this.settings);
      if (next !== null) editor.setLine(lineNo, next);
    }, 0);
  }

  onPreviewClick(event, box, el, ctx) {
    const section = ctx.getSectionInfo(el);
    const file = this.app.vault.getFileByPath(ctx.sourcePath);
    if (!section || !file) return; // leave Obsidian's default behavior
    const lineNo = section.lineStart + Number(box.getAttribute("data-line"));
    if (cycle(section.text.split("\n")[lineNo] ?? "", this.settings) === null) return;

    swallow(event);
    this.app.vault.process(file, (text) => {
      const lines = text.split("\n");
      const next = cycle(lines[lineNo] ?? "", this.settings);
      if (next !== null) lines[lineNo] = next;
      return lines.join("\n");
    });
  }
};
