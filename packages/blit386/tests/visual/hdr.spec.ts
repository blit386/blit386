import type { Page } from '@playwright/test';

import { expect, test } from './coverage-fixture';
import { openFixture } from './open-fixture';

/** The parts of the page the in-browser callbacks read. */
interface HDRWindow {
    BT: { isHDRActive: boolean; captureFrame: () => Promise<Blob> };
}

/**
 * Fixes the answer to `(dynamic-range: high)`, so a test does not depend on the screen it runs on. Every other media
 * query still reaches the browser. Call before opening a fixture.
 *
 * @param page - Playwright page handle.
 * @param isHigh - Whether the page should see an HDR screen.
 */
async function mockHDRScreen(page: Page, isHigh: boolean): Promise<void> {
    await page.addInitScript((matches) => {
        const original = window.matchMedia.bind(window);

        window.matchMedia = (query) =>
            query === '(dynamic-range: high)'
                ? (Object.assign(new EventTarget(), { matches, media: query }) as unknown as MediaQueryList)
                : original(query);
    }, isHigh);
}

/**
 * Reads the format the browser gave the WebGPU canvas.
 *
 * @param page - Playwright page handle, with a fixture open on the WebGPU backend.
 * @returns The canvas format; `'rgba16float'` when the browser accepted the HDR canvas.
 */
async function readCanvasFormat(page: Page): Promise<string | undefined> {
    return page.evaluate(() => document.querySelector('canvas')?.getContext('webgpu')?.getConfiguration?.()?.format);
}

/**
 * Captures a frame through the engine and decodes the PNG.
 *
 * @param page - Playwright page handle, with a fixture open.
 * @returns Straight RGBA bytes, row by row.
 */
async function capturePixels(page: Page): Promise<Buffer> {
    const pixels = await page.evaluate(async () => {
        const blob = await (window as unknown as HDRWindow).BT.captureFrame();
        const bitmap = await createImageBitmap(blob);
        const context = new OffscreenCanvas(bitmap.width, bitmap.height).getContext('2d');

        if (!context) {
            throw new Error('OffscreenCanvas 2D context unavailable');
        }

        context.drawImage(bitmap, 0, 0);

        return Array.from(context.getImageData(0, 0, bitmap.width, bitmap.height).data);
    });

    return Buffer.from(pixels);
}

/**
 * Palette slots with an HDR intensity must look like their authored colors wherever HDR is not shown: on a standard
 * screen, on the software backend, and in a captured frame. On an HDR screen the canvas itself must look different.
 * Renders `hdr.html` and compares byte for byte, with no stored baseline.
 */
test.describe('HDR palette intensity', () => {
    test('should render boosted slots identically on WebGPU and software without an HDR screen', async ({ page }) => {
        await mockHDRScreen(page, false);

        const backend = await openFixture(page, '/hdr.html');

        // Skip only a silent software fallback (no WebGPU in this browser); a failed init (null) must fail.
        test.skip(backend === 'software', 'WebGPU not available in this environment');
        expect(backend).toBe('webgpu');

        // Without this, a browser that refuses the HDR canvas would compare the standard canvas with itself.
        expect(await readCanvasFormat(page)).toBe('rgba16float');

        const hdr = await page.locator('canvas').screenshot();

        // Software goes second: a step from '/hdr.html' to '/hdr.html#standard' changes only the hash, which does not
        // reload the page.
        expect(await openFixture(page, '/hdr.html?backend=software')).toBe('software');

        const software = await page.locator('canvas').screenshot();

        expect(await openFixture(page, '/hdr.html#standard')).toBe('webgpu');
        expect(await readCanvasFormat(page)).not.toBe('rgba16float');

        const standard = await page.locator('canvas').screenshot();

        expect(Buffer.compare(standard, software)).toBe(0);
        expect(Buffer.compare(hdr, standard)).toBe(0);
    });

    test('should capture boosted slots identically on WebGPU and software on an HDR screen', async ({ page }) => {
        await mockHDRScreen(page, true);

        const backend = await openFixture(page, '/hdr.html');

        // Skip only a silent software fallback (no WebGPU in this browser); a failed init (null) must fail.
        test.skip(backend === 'software', 'WebGPU not available in this environment');
        expect(backend).toBe('webgpu');

        // Without this, a browser that refuses the HDR canvas would pass with nothing boosted.
        expect(await page.evaluate(() => (window as unknown as HDRWindow).BT.isHDRActive)).toBe(true);

        // Before the capture, which draws its one frame without the boost.
        const gpuScreen = await page.locator('canvas').screenshot();
        const gpu = await capturePixels(page);

        expect(await openFixture(page, '/hdr.html?backend=software')).toBe('software');

        const softwareScreen = await page.locator('canvas').screenshot();
        const software = await capturePixels(page);

        expect(Buffer.compare(gpu, software)).toBe(0);

        // The screen does show the boost, so the captures are equal because the engine left it out.
        expect(Buffer.compare(gpuScreen, softwareScreen)).not.toBe(0);
    });
});
