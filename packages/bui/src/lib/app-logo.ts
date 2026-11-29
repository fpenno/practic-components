/**
 * The circle behind the crow in its light logo (`@practic/bui/assets/practic-logo-light.svg`). Icons that cannot be
 * transparent, such as an iOS home screen icon or a maskable one, fill their background with it, so the crow sits on
 * its own colour, and a web app manifest takes it as its theme and background colours. It lives here rather than in
 * `@practic/bui/app`, which is client code, so server code (a manifest, an icon route) reads it as a value.
 */
export const appLogoBackground = '#e8eef9'
