import { classifyUserAgent, declaredBotSignals } from './declaredBot';

// Real user agents seen in field data, 2026-11-18..2026-12-17.
const declared: [ua: string, name: string, operator: string, kind: string][] = [
    ['Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko; compatible; Claude-Agent/1.0) Chrome/158.0.0.0 Safari/537.36', 'claude-agent', 'anthropic', 'agent'],
    ['Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.8127.107 Mobile Safari/537.36 (compatible; Google-Agent; +https://developers.google.com/crawling/docs/crawlers-fetchers/google-agent)', 'google-agent', 'google', 'agent'],
    ['Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.8127.107 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)', 'googlebot', 'google', 'crawler'],
    ['Mozilla/5.0 (X11; Linux x86_64; Storebot-Google/1.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/147.0.0.0 Safari/537.36', 'storebot-google', 'google', 'crawler'],
    ['Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; GoogleOther) Chrome/159.0.8154.58 Safari/537.36', 'googleother', 'google', 'crawler'],
    ['Google-NotebookLM', 'google-notebooklm', 'google', 'fetcher'],
    ['DuckAssistBot/1.2; (+http://duckduckgo.com/duckassistbot.html)', 'duckassistbot', 'duckduckgo', 'fetcher'],
    ['DuckDuckBot/1.1; (+http://duckduckgo.com/duckduckbot.html)', 'duckduckbot', 'duckduckgo', 'crawler'],
    ['Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; MistralAI-User/1.0; +https://docs.mistral.ai/robots)', 'mistralai-user', 'mistral', 'fetcher'],
    ['Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36 (compatible; OAI-SearchBot/1.0; +https://openai.com/searchbot)', 'oai-searchbot', 'openai', 'crawler'],
    ['Mozilla/5.0 (compatible; PerplexityBot/1.0; +https://perplexity.ai/perplexitybot)', 'perplexitybot', 'perplexity', 'crawler'],
    ['Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36 (compatible; meta-externalagent/1.1 (+https://developers.facebook.com/docs/sharing/webmasters/crawler))', 'meta-externalagent', 'meta', 'crawler'],
    ['Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36 (compatible; meta-webindexer/1.1 (+https://developers.facebook.com/docs/sharing/webmasters/crawler))', 'meta-webindexer', 'meta', 'crawler'],
    ['facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)', 'facebookexternalhit', 'meta', 'fetcher'],
    ['Mozilla/5.0 (compatible; Bytespider; spider-feedback@bytedance.com) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/70.0.0.0 Safari/537.36', 'bytespider', 'bytedance', 'crawler'],
    ['Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Amazonbot/0.1; +https://developer.amazon.com/support/amazonbot) Chrome/119.0.6045.214 Safari/537.36', 'amazonbot', 'amazon', 'crawler'],
    ['Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm) Chrome/136.0.0.0 Safari/537.36', 'bingbot', 'microsoft', 'crawler'],
    ['Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15 (Applebot/0.1; +http://www.apple.com/go/applebot)', 'applebot', 'apple', 'crawler'],
    ['Mozilla/5.0 (compatible; Baiduspider-render/2.0; +http://www.baidu.com/search/spider.html)', 'baiduspider', 'baidu', 'crawler'],
    ['Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/146.0.0.0 Safari/537.36', 'headless-chrome', 'unknown', 'automation'],
    ['Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.0.0 Safari/537.36; Manus-User/1.0', 'manus-user', 'manus', 'agent'],
    ['Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/148.0.0.0 Amazon-Bedrock-AgentCore-Browser/1.0 (Chromium; +https://docs.aws.amazon.com/bedrock-agentcore/)', 'bedrock-agentcore-browser', 'amazon', 'agent'],
    ['Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko; compatible; Yeti/1.1; +https://naver.me/spd) Chrome/153.0.0.0 Safari/537.36', 'yeti', 'naver', 'crawler'],
];

const generic = [
    'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; ShapBot/0.1.0',
    'YisouSpider',
    'Sogou web spider/4.0(+http://www.sogou.com/docs/help/webmasters.htm#07)',
    'Mozilla/5.0 (compatible; SitemetricsBot/1.0; +https://www.sitemetrics.com/bot/)',
    'AmazonSelectionExplorerBot',
    'ArcSpanScraper',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36 Edg/140.0.0.0; 360Spider',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36 WilDiScraper/1.0',
    'Mozilla/5.0 (X11; Linux x86_64; rv:109.0) Gecko/20100101 Firefox/115.0 (compatible; AmazonProductDiscovery/1.0; https://vendorcentral.amazon.com/support/amazonproductbot)',
];

// People's browsers, including in-app browsers of AI apps (a person tapped a link there).
const human = [
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/148.0.0.0 Safari/537.36',
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.6.1 Mobile/15E148 Safari/604.1',
    'Mozilla/5.0 (iPhone; CPU iPhone OS 27_2_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/24B156 Instagram 459.0.0.32.64 (iPhone17,5; iOS 27_2_1; en_GB; en-GB; scale=3.00; 1170x2532; IABMV/1; 1137873095) Safari/604.1',
    'Mozilla/5.0 (iPhone; CPU iPhone OS 27_2_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 GoogleWv/1.0 (WKWebView) GeminiiOS/1.2026.4870302',
    'Mozilla/5.0 (iPhone; CPU iPhone OS 27_2_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2.1 Mobile/15E148 Safari/604.1 GrokApp/1.4.76',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Claude/1.0.0 Chrome/140.0.0.0 Electron/38.0.0 Safari/537.36',
    'Mozilla/5.0 (Linux; Android 17; SM-S931U Build/CP2A.251005.001; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/150.0.0.0 Mobile Safari/537.36 AgentWeb/5.0.0  UCBrowser/11.6.4.950',
    'Mozilla/5.0 (Linux; Android 13; CUBOT P80 Build/TP1A.220624.014) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Mobile Safari/537.36',
    'Mozilla/5.0 (Linux; Android 14; KINGKONG STAR 2 Build/UP1A.231005.007; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/159.0.8154.74 Mobile Safari/537.36 Instagram 458.0.0.50.69 Android',
    'Dalvik/2.1.0 (Linux; U; Android 13; CUBOT KINGKONG 9 Build/TP1A.220624.014)',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Perplexity/26.11.2 Chrome/156.0.8078.48 Electron/45.0.0 Safari/537.36',
];

describe('classifyUserAgent', () => {
    it.each(declared)('classifies a declared bot: %s', (ua, name, operator, kind) => {
        expect(classifyUserAgent(ua)).toEqual({ name, operator, kind });
    });

    it.each(generic)('reports a generic declared bot as unknown: %s', (ua) => {
        expect(classifyUserAgent(ua)).toEqual({ name: 'unknown', operator: 'unknown', kind: 'crawler' });
    });

    it.each(human)('returns null for a browser that declares no bot: %s', (ua) => {
        expect(classifyUserAgent(ua)).toBeNull();
    });

    it('prefers the more specific token when one contains another', () => {
        expect(classifyUserAgent('Mozilla/5.0 (compatible; Google-Agent; Googlebot)')?.name).toBe('google-agent');
    });

    it('ignores a token that is the tail of a longer word', () => {
        expect(classifyUserAgent('Mozilla/5.0 (Linux; Android 14; XGPTBOT-9 Build/AB12) Chrome/150.0.0.0')).toBeNull();
    });

    it.each([undefined, null, ''])('returns null for %p', (ua) => {
        expect(classifyUserAgent(ua)).toBeNull();
    });
});

describe('declaredBotSignals', () => {
    it('reports a declared bot with its details', () => {
        expect(declaredBotSignals('Mozilla/5.0 (KHTML, like Gecko; compatible; Claude-Agent/1.0) Chrome/158.0.0.0')).toEqual({
            client_declared_bot: true,
            client_declared_bot_name: 'claude-agent',
            client_declared_bot_operator: 'anthropic',
            client_declared_bot_kind: 'agent',
        });
    });

    it('reports false with null details for a browser', () => {
        expect(declaredBotSignals('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/148.0.0.0 Safari/537.36')).toEqual({
            client_declared_bot: false,
            client_declared_bot_name: null,
            client_declared_bot_operator: null,
            client_declared_bot_kind: null,
        });
    });

    it.each([undefined, null, '', 42])('reports null when there is no user agent to read: %p', (ua) => {
        expect(declaredBotSignals(ua)).toEqual({
            client_declared_bot: null,
            client_declared_bot_name: null,
            client_declared_bot_operator: null,
            client_declared_bot_kind: null,
        });
    });
});
