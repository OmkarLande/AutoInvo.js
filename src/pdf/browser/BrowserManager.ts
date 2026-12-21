import puppeteer, { Browser } from 'puppeteer';

/**
 * Shares one headless Chrome between all PDF renders instead of launching one per PDF.
 *
 * Chrome runs with its sandbox on. Set AUTOINVO_CHROME_NO_SANDBOX=1 only where the sandbox
 * cannot start (for example as root inside Docker).
 */
export class BrowserManager {
    private static browser?: Promise<Browser>;

    /**
     * Gets the shared Browser, launching it on first use. Concurrent callers share one launch.
     */
    public static getBrowser(): Promise<Browser> {
        if (!this.browser) {
            const noSandbox = process.env.AUTOINVO_CHROME_NO_SANDBOX === '1';
            const launch = puppeteer.launch({
                headless: true,
                args: noSandbox ? ['--no-sandbox', '--disable-setuid-sandbox'] : [],
            });
            this.browser = launch;
            launch.then(
                // Relaunch on next use if Chrome crashes or is closed elsewhere.
                (browser) => browser.once('disconnected', () => {
                    if (this.browser === launch) this.browser = undefined;
                }),
                () => {
                    if (this.browser === launch) this.browser = undefined;
                },
            );
        }
        return this.browser;
    }

    /**
     * Closes the shared Browser, if one was launched.
     */
    public static async closeBrowser(): Promise<void> {
        const launch = this.browser;
        this.browser = undefined;
        if (launch) {
            await (await launch).close();
        }
    }
}
