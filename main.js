const { Plugin } = require("obsidian");

// Click order. The last one wraps around to the first.
const STATES = [" ", "x", "+", "=", "-"];
const TASK = /^(\s*(?:>\s*)*(?:[-*+]|\d+[.)])\s+\[)(.)(\])/;

// Returns the line with its task moved to the next state, or null if not a task.
function cycle(line) {
  const m = line.match(TASK);
  if (!m) return null;
  const next = STATES[(STATES.indexOf(m[2].toLowerCase()) + 1) % STATES.length];
  return m[1] + next + line.slice(m[1].length + 1);
}

const isCheckbox = (el) => el?.matches?.("input.task-list-item-checkbox");

function swallow(event) {
  event.preventDefault();
  event.stopImmediatePropagation();
}

module.exports = class CheckboxCycle extends Plugin {
  onload() {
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
    if (cycle(editor.getLine(lineNo)) === null) return;

    swallow(event);
    // Wait until the browser has finished undoing the native tick
    setTimeout(() => {
      const next = cycle(editor.getLine(lineNo));
      if (next !== null) editor.setLine(lineNo, next);
    }, 0);
  }

  onPreviewClick(event, box, el, ctx) {
    const section = ctx.getSectionInfo(el);
    const file = this.app.vault.getFileByPath(ctx.sourcePath);
    if (!section || !file) return; // leave Obsidian's default behavior
    const lineNo = section.lineStart + Number(box.getAttribute("data-line"));
    if (cycle(section.text.split("\n")[lineNo] ?? "") === null) return;

    swallow(event);
    this.app.vault.process(file, (text) => {
      const lines = text.split("\n");
      const next = cycle(lines[lineNo] ?? "");
      if (next !== null) lines[lineNo] = next;
      return lines.join("\n");
    });
  }
};
