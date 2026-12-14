# Changelog

All notable changes to this project are documented here.

## [v0.1.2] - 2026-12-14

### Fixed

- Declare support for DSH `0.3.0-rc.2` so the host no longer rejects the plugin on activation. The `0.2.3` range remains supported.
- Apply the reserve only while it fits within `--dsh-chat-end-reserve-max` so narrow windows keep the host layout at the intended column width instead of squeezing it to the start edge or leaving empty end padding.

### Internal

- Add a host contract check that verifies the conversation slot, the chat-end CSS properties, the Session panel reserve, and the module loader in a DSH tree, and that `engines.dsh` accepts that tree's version.
- Pin the tested DSH versions and the absence of a client isolation opt-in in tests.

## [v0.1.1] - 2026-11-25

### Added

- Chinese locale metadata for the plugin title and description.
- A storefront screenshot declaration for the before and after previews.

### Changed

- Documented the bundle check and the supported DSH version in the README.

### Internal

- Added an `npm run check` script that packs the bundle and runs the client test.
- Added CI that runs `npm run check` on pushes and pull requests.

## [v0.1.0] - 2026-11-25

### Added

- A DSH plugin that keeps the conversation transcript and composer centered in the space beside the docked Session panel, instead of pinning them to the start edge.

[v0.1.2]: https://github.com/dkmnx/dsh-session-panel-centering/compare/v0.1.1...v0.1.2
[v0.1.1]: https://github.com/dkmnx/dsh-session-panel-centering/compare/v0.1.0...v0.1.1
[v0.1.0]: https://github.com/dkmnx/dsh-session-panel-centering/compare/4076387...v0.1.0
