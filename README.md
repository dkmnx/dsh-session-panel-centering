# dsh-session-panel-centering

[![npm version](https://img.shields.io/npm/v/dsh-session-panel-centering.svg)](https://www.npmjs.com/package/dsh-session-panel-centering)
[![check](https://github.com/dkmnx/dsh-session-panel-centering/actions/workflows/check.yml/badge.svg)](https://github.com/dkmnx/dsh-session-panel-centering/actions/workflows/check.yml)
[![license](https://img.shields.io/npm/l/dsh-session-panel-centering.svg)](LICENSE)

A DeepSeek Harness (DSH) UI plugin that keeps the conversation centered when the Session panel is docked beside it.

DSH normally pins the transcript toward the start edge when the Session panel opens. This plugin overrides the host's chat end inset so the transcript and composer stay centered in the space beside the panel.

## Install

In DSH, open **Plugins → Add plugin** and install:

```text
dsh-session-panel-centering
```

Or use the DSH CLI to install it into a profile. The `plugin` command forwards its remaining arguments to pnpm in that profile's directory:

```bash
dsh plugin --profile <profile> add dsh-session-panel-centering
```

For example, to install into the `web` profile:

```bash
dsh plugin --profile web add dsh-session-panel-centering
```

This requires `dsh` on your PATH. To remove it later, run `dsh plugin --profile <profile> remove dsh-session-panel-centering`.

Requires DSH `^0.2.3-alpha.2 || ^0.3.0-rc.2`.

## Preview

Before, DSH pinned the transcript toward the start edge when the Session panel was open:

![Before](assets/before.png)

With the plugin, the transcript stays centered in the space beside the panel:

![After](assets/after.png)

## How it works

The host sets `--dsh-chat-end-reserve` when a session panel or other side content needs space. This plugin sets `--dsh-chat-end-inset` to that reserve only while the reserve fits within `--dsh-chat-end-reserve-max`, so narrow windows keep the host layout at the intended column width. That re-centers the transcript column instead of leaving a dead gutter. It changes only CSS. It does not touch conversation data or settings.

## Verify the layout

Run the bundle check before publishing. It packs the plugin and runs the client test.

```bash
npm run check
```

CI runs the same command on pushes and pull requests.

To verify a new DSH tree before extending support to it, run the host contract check against that tree:

```bash
npm run check:host -- <deepseek-harness-tree>
```

It checks the conversation slot, the chat-end CSS properties, the Session panel reserve, and the module loader in that tree, and it checks that `engines.dsh` accepts that tree's version.

To check a running session, dock the Session panel and open browser DevTools. Run this in the console:

```js
getComputedStyle(document.querySelector('[data-conversation-content]'))
  .getPropertyValue('--dsh-chat-end-inset')
```

Compare the result with `--dsh-chat-end-reserve` and `--dsh-chat-end-reserve-max`, read from the same element. When the reserve fits within the maximum, a match with the reserve means the rule is active. On narrow windows the reserve exceeds the maximum, and the inset is `0px` with the layout unchanged. If the host sets no reserve, the value is also `0px`.

The plugin supports DSH `^0.2.3-alpha.2 || ^0.3.0-rc.2`, as declared in `package.json`. Older hosts may lack the conversation slot or the reserve variable. Extend the declared range only after the host contract check passes against that host tree.

## Development

The package exports `./index.js` (host half, no-op), `./client.js` (Client UI module), `./icon`, and `./locale/*.json`. `scripts/check-host-contract.mjs` is a development-only check and is not shipped in the package.

## License

MIT — see [LICENSE](LICENSE).
