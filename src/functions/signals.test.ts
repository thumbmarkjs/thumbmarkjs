import { buildLocalSignals } from './signals';

const claudeAgent = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko; compatible; Claude-Agent/1.0) Chrome/158.0.0.0 Safari/537.36';
const chrome = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/148.0.0.0 Safari/537.36';

describe('buildLocalSignals', () => {
    it('reports a declared bot from the user agent component', () => {
        expect(buildLocalSignals({ system: { useragent: claudeAgent } })).toEqual({
            client_declared_bot: true,
            client_declared_bot_name: 'claude-agent',
            client_declared_bot_operator: 'anthropic',
            client_declared_bot_kind: 'agent',
        });
    });

    it('reports false for an ordinary browser', () => {
        expect(buildLocalSignals({ system: { useragent: chrome } }).client_declared_bot).toBe(false);
    });

    it('reports null when the system component is missing', () => {
        expect(buildLocalSignals({ screen: { colorDepth: 24 } }).client_declared_bot).toBeNull();
    });

    it('reports null when the user agent was excluded from the system component', () => {
        expect(buildLocalSignals({ system: { platform: 'Win32' } }).client_declared_bot).toBeNull();
    });

    it('does not modify the components it reads', () => {
        const components = { system: { useragent: claudeAgent } };
        buildLocalSignals(components);
        expect(components).toEqual({ system: { useragent: claudeAgent } });
    });
});
