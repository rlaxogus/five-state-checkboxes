# Five-state checkboxes

Click a task checkbox to move it to the next state.

![The five checkbox states](https://raw.githubusercontent.com/rlaxogus/five-state-checkboxes/main/images/preview.png)

| Order | Markdown | State | Look |
|---|---|---|---|
| 1 | `- [ ]` | Open | Empty box in your theme's style |
| 2 | `- [x]` | Done | Green, checkmark, crossed-out text |
| 3 | `- [+]` | Pending | Blue, clock hands, italic text |
| 4 | `- [=]` | Blocked | Amber, pause bars, bold text |
| 5 | `- [-]` | Cancelled | Red, x mark, fainter crossed-out text |

After cancelled, the next click returns the task to open. This is the default order, which you can change.

## Settings

Under Settings, Five-state checkboxes:

- **Turn states on or off.** Clicking skips a state that is off. Open is always on.
- **Reorder states** with the up and down arrows.
- **Restore defaults** turns everything back on in the original order.

Turning a state off does not change your notes. Items already in that state keep their icon and style, and one click moves them on.

<img src="images/settings.png" alt="Settings page with a toggle and up and down arrows for each state" width="360">

Here only Cancelled is on, so clicking switches between open and cancelled.

Works in Live Preview and Reading view, on desktop and mobile.

## Notes

- Clicking replaces Obsidian's own on/off toggle. A character outside the table goes back to open.
- Other plugins or themes that restyle or handle checkboxes may conflict.
- The plugin changes only the task character in the line you click.
- No network access, no telemetry, and no access to files outside your vault.

## Manual installation

Copy `main.js`, `manifest.json` and `styles.css` into `<vault>/.obsidian/plugins/five-state-checkboxes/`, then enable the plugin under Settings, Community plugins.

## License

MIT
