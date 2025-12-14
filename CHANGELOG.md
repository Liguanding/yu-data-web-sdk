# Changelog

## [Unreleased]

### Added
- Implemented `HeatmapConfig` to support advanced auto-tracking configurations (clickmap, scroll_notice_map, collect_tags, etc.).
- Added `quick(command, ...args)` method to `WebSDK` for compatibility with `sensors.quick('autoTrack')` and `sensors.quick('isReady')`.
- Added `registerPage` as an alias for `registerCommonProperties` to match documentation.
- Supported dynamic common properties (function values) in `registerCommonProperties`.
- Implemented full user identity APIs: `bind(key, value)`, `unbind(key, value)`, and `resetAnonymousIdentity()`.
- Implemented missing user profile APIs: `incrementProfile`, `appendProfile`, `deleteProfile`, `unsetProfile`.
- Added `identities` field to event data to support full user association.

### Changed
- Refactored `SDKConfig` to use snake_case keys (`server_url`, `show_log`) to match documentation, while maintaining internal mapping for backward compatibility.
- Enhanced `AutoTrackPlugin` to respect `HeatmapConfig` for element filtering (`collect_element`), custom tags (`collect_tags`), and input collection (`collect_input`).
- Updated `AutoTrackPlugin` to support `data-sensors-click` attribute for explicit click tracking.
- Updated `track` method to resolve dynamic common properties before sending events.

### Fixed
- Fixed SPA support to use `is_track_single_page` config flag.
- Fixed TypeScript errors related to `serverUrl` property access.
