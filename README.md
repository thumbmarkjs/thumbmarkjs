<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://www.thumbmarkjs.com/logo-dark.svg?v=2">
  <source media="(prefers-color-scheme: light)" srcset="https://www.thumbmarkjs.com/logo-light.svg?v=2">
  <img alt="ThumbmarkJS" src="https://www.thumbmarkjs.com/logo-dark.svg?v=2" height="60">
</picture><br><br>

[![NPM Version](https://img.shields.io/npm/v/@thumbmarkjs/thumbmarkjs)](https://www.npmjs.com/package/@thumbmarkjs/thumbmarkjs)
[![NPM Downloads](https://img.shields.io/npm/dm/%40thumbmarkjs%2Fthumbmarkjs)](https://www.npmjs.com/package/@thumbmarkjs/thumbmarkjs)
[![jsDelivr hits](https://img.shields.io/jsdelivr/npm/hm/%40thumbmarkjs%2Fthumbmarkjs)](https://www.jsdelivr.com/package/npm/@thumbmarkjs/thumbmarkjs)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](https://opensource.org/licenses/MIT)

ThumbmarkJS is a free, open-source JavaScript browser fingerprinting library. Use it to identify returning visitors, detect fraud and bots, and more — all client-side, with no backend required.

MIT-licensed and commercially usable, it is used on **60,000+ websites**, generating over a **billion fingerprints every month**.

## Try it now

Visit the [live demo →](https://www.thumbmarkjs.com/resources/demo/) to see your browser's fingerprint and the individual components that make it up.

Or paste this into your browser's developer console to get your fingerprint hash and component breakdown directly:

```javascript
import('https://cdn.jsdelivr.net/npm/@thumbmarkjs/thumbmarkjs/dist/thumbmark.umd.js')
  .then(() => {
    const tm = new ThumbmarkJS.Thumbmark();
    tm.get().then((res) => console.log(res));
  })
```

## Performance

The client library achieves ~80% uniqueness across general browser populations. Mac/Safari users can show higher collision rates or higher noise depending on the audience.

### Need higher accuracy? Try the ThumbmarkJS API

The open-source library is great for many use cases, but if you need production-grade accuracy for fraud prevention or user identification, the [ThumbmarkJS API](https://www.thumbmarkjs.com) takes it significantly further. A free tier is available.

The API combines the client-side signals with server-side analysis — including TLS handshake details, HTTP headers, and connection-level data — to produce fingerprints with over 99% uniqueness. It also adds smart signals: bot detection, VPN and TOR detection, datacenter traffic identification, and a threat level score per visitor.

[Learn more at thumbmarkjs.com →](https://www.thumbmarkjs.com)

## Installation

### NPM

```bash
npm install @thumbmarkjs/thumbmarkjs
```

> ⚠️ ThumbmarkJS runs in the browser. It requires browser APIs to compute fingerprint components and cannot run server-side.

See the [NPM usage guide →](https://docs.thumbmarkjs.com/docs/installation/usage-npm)

### CDN (jsDelivr)

Transpiled bundles are available on [jsDelivr](https://www.jsdelivr.com/package/npm/@thumbmarkjs/thumbmarkjs):

| Format | URL |
|---|---|
| UMD | `https://cdn.jsdelivr.net/npm/@thumbmarkjs/thumbmarkjs/dist/thumbmark.umd.js` |
| CommonJS | `https://cdn.jsdelivr.net/npm/@thumbmarkjs/thumbmarkjs/dist/thumbmark.cjs.js` |
| ESM | `https://cdn.jsdelivr.net/npm/@thumbmarkjs/thumbmarkjs/dist/thumbmark.esm.js` |

## Documentation

Full documentation at **[docs.thumbmarkjs.com](https://docs.thumbmarkjs.com/docs/intro)** — including installation, configuration, integrations, and the API reference.

### Configuration

Options are passed to the `Thumbmark` constructor:

```javascript
const tm = new ThumbmarkJS.Thumbmark({
  option_key: option_value
})
```

| Option | Type | Default | Description |
|---|---|---|---|
| `api_key` | string | — | API key from [thumbmarkjs.com](https://thumbmarkjs.com). Enables server-side signals and visitorId. |
| `exclude` | string[] | — | Components to exclude from the fingerprint hash. Excluding a top-level component also improves performance. |
| `include` | string[] | — | Only include these components. `exclude` still applies. Does not apply to observations. |
| `permissions_to_check` | string[] | — | Limit which browser permissions are checked. Permissions are the slowest component to resolve. |
| `timeout` | integer | 5000 | Component timeout in milliseconds. |
| `logging` | boolean | true | At most 0.01% of runs send an anonymous sample to improve the library. See [Sampled logging](#sampled-logging). |
| `collect_beacon` | boolean | true | When the pro API asks the client to (see [Collect beacon](#collect-beacon)), sends the User-Agent and thumbmark hash to `collect.thumbmarkjs.com`. Never fires on an anonymous install (one that sets neither `api_key` nor `simple_request`), since no API call is made at all in that case. |
| `performance` | boolean | false | When true, includes per-component resolution time in milliseconds. |
| `stabilize` | string[] | `['private', 'iframe']` | Preset exclusion list for stability across private browsing and iframes. Does not apply to observations. |
| `metadata` | varies | — | Passed to webhooks. Does not affect the fingerprint. |

See the [configuration reference →](https://docs.thumbmarkjs.com/docs/configuration/options)

### Sampled logging

By default, at most 0.01% of runs — and never more than once per browser session — send an anonymous sample to `api.thumbmarkjs.com/log`. This is how the library gets improved: it shows which components turn out to be unstable across real browsers.

When a run is sampled, the library also fetches a small script from `experimental.thumbmarkjs.com` and evaluates it. That script computes fraud-prevention signals that are still under evaluation — they are included in the sample but are **not** part of the fingerprint hash and are never returned to the caller. Keeping them out of the bundle means they can be iterated without a release.

The script is published in readable, non-minified form alongside the minified build the library actually loads, so you can read exactly what runs: [experimental.js](https://experimental.thumbmarkjs.com/experimental.js)

Nothing is fetched or evaluated on the other 99.99% of runs. To disable both the sample and the fetch:

```javascript
const tm = new ThumbmarkJS.Thumbmark({ logging: false })
```

If your Content Security Policy omits `'unsafe-eval'`, or does not allow `experimental.thumbmarkjs.com`, the fetch or evaluation fails silently and fingerprinting is unaffected.

### Environment observations

With an `api_key` (or `simple_request`), the API request also carries an `observations` object: a few raw facts about the browser environment (for example the unmasked WebGL vendor and renderer, media decode support, `navigator.webdriver`, whether some `navigator` properties have been overridden, and how many bytes differ between two reads of the same unmodified canvas). The API uses them to compute `info.signals`. The client only collects and sends raw values; it makes no judgement about them.

- They are sent next to `components` in the API request, and in the [sampled log](#sampled-logging) when a run is sampled. They are not part of the fingerprint or the thumbmark hash, and are not returned in the result.
- Observations are collected while the components run. The request includes whatever has been collected by the time the components finish; it never waits for observations. A value that has not resolved by then is left out, so a missing key means "unknown", not "false". It never prompts or changes the page.
- Nothing is collected unless an API request will be built (not when a cached API response is used) or the run is sampled for logging. One collection serves both.
- `exclude`, `include` and `stabilize` do not apply to observations.
- The payload type is exported as `ObservationsInterface`.

### Declared bots (`info.signals`)

Some AI agents, crawlers and automated browsers run JavaScript and say what they are in their user agent (for example `Claude-Agent`, `Google-Agent`, `GPTBot` or `HeadlessChrome`). The result reports this in `info.signals`:

```json
{
  "client_declared_bot": true,
  "client_declared_bot_name": "claude-agent",
  "client_declared_bot_operator": "anthropic",
  "client_declared_bot_kind": "agent"
}
```

- `client_declared_bot` is `true` when the user agent declares a bot, `false` when it does not, and `null` when there is no user agent to read (for example when `system` is excluded). The detail keys are `null` unless it is `true`.
- `client_declared_bot_kind` is `crawler`, `fetcher` (fetches a page because a person asked an assistant), `agent` (drives a browser for a person) or `automation` (a generic automated or headless browser). Names, operators and kinds are open lists: expect new values.
- It is computed in the browser when no API is used, and the API returns the same keys. It is not part of the fingerprint or the thumbmark hash.
- The prefix names where the evidence comes from: `client_` means data the browser itself sent. A user agent is chosen by the client, so this is what the visitor claims, not proof. Agents that present an ordinary browser user agent are not reported here.
- The [ThumbmarkJS API](https://www.thumbmarkjs.com) sees more than the browser reports: the request's IP address, headers and TLS handshake. It combines them into its own verdict in `info.classification.bot`.
- `classifyUserAgent(userAgent)` is exported if you want the same classification for a user agent string on your own server.

### Collect beacon

If you use a pro `api_key` (or proxy requests via `simple_request`), the API
can occasionally instruct the client to send one small extra request, direct
from the browser to `collect.thumbmarkjs.com` (or your `collect_endpoint`):

```json
{
  "ua": "<navigator.userAgent>",
  "thumbmark": "<the resolved thumbmark hash>",
  "ja4": "<the JA4 TLS fingerprint the API observed>",
  "ja4_source": "<the header the API read it from>"
}
```

The receiving server **also fingerprints the TLS handshake of that
connection** (its "JA4") and stores it alongside those fields. This builds
network-level fraud-detection signals for your account — it is not library
telemetry. An install with neither `api_key` nor `simple_request` makes no
API call, so it never receives the instruction and never sends this beacon.

The response is never read, so nothing about it reaches your code or affects
`getThumbmark()`. At most one beacon per browser session, best-effort. If
your CSP `connect-src` disallows the host, the browser blocks the request and
logs a CSP violation.

`logging: false` does not disable this — that flag covers only the anonymous
sample above. Use `collect_beacon: false`.

### Integrations

React, Vue, Angular, and Preact integration plugins are available. [See the integrations docs →](https://docs.thumbmarkjs.com/docs/category/integrations)

### Fingerprint components

ThumbmarkJS combines multiple browser fingerprinting techniques to maximise uniqueness. The following signals are collected client-side:

- Audio fingerprinting
- Canvas fingerprinting
- WebGL fingerprinting and GPU info
- Available fonts and rendering behaviour
- Hardware details
- Browser languages and timezone
- Math precision characteristics
- Browser permissions
- Installed plugins
- Screen details and media queries
- Speech synthesis voices
- System and browser details
- WebRTC fingerprinting

The following are available via the API only:

- TLS handshake details
- HTTP headers
- Connection and IP details

See the [full components reference →](https://docs.thumbmarkjs.com/docs/category/components)

### Custom components

Add your own signals to the fingerprint with `includeComponent(key, fn)`:

```javascript
tm.includeComponent('my_signal', () => 'custom_value');
```

The function can return a string, number, or object. See the [custom components docs →](https://docs.thumbmarkjs.com/docs/configuration/custom-components)

### Technical details

The library is intentionally simple to build, extend, and audit. See [technical_details.md](technical_details.md) for an overview of the architecture.

## Enjoying ThumbmarkJS?

If it's working well for you, a quick review on [SourceForge](https://sourceforge.net/projects/thumbmarkjs.mirror/reviews/) helps other developers find it when they're comparing fingerprinting libraries. Takes about 5 minutes — thank you!

## Community & support

- 💬 [Discord](https://discord.gg/PAqxQ3TnDA) — questions, ideas, and discussion
- 📧 [contact@thumbmarkjs.com](mailto:contact@thumbmarkjs.com)
- 📖 [Documentation](https://docs.thumbmarkjs.com)
