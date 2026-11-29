import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { clampBandWidth, createResizeBand, pickScale } from '../resize-band.js';

const range = { minWidth: 160, maxWidth: 800, scale: 2, available: 1200 };

describe('clampBandWidth', () => {
    it('keeps a width inside the range and rounds it down to whole game pixels', () => {
        assert.equal(clampBandWidth(601, range), 600);
        assert.equal(clampBandWidth(600, range), 600);
    });

    it('never goes below minWidth game pixels', () => {
        assert.equal(clampBandWidth(10, range), 320);
    });

    it('never goes past maxWidth game pixels or the available page width', () => {
        assert.equal(clampBandWidth(5000, range), 1200);
        assert.equal(clampBandWidth(5000, { ...range, available: 4000 }), 1600);
        assert.equal(clampBandWidth(5000, { ...range, available: 1201 }), 1200);
    });

    it('lets the minimum win when the page is too narrow for it', () => {
        assert.equal(clampBandWidth(100, { ...range, available: 200 }), 320);
    });
});

describe('pickScale', () => {
    it('uses the preferred scale when minWidth and both handles fit', () => {
        assert.equal(pickScale(160, 2, 352), 2);
    });

    it('steps down when the page is too narrow, but never below 1', () => {
        assert.equal(pickScale(160, 3, 400), 2);
        assert.equal(pickScale(160, 2, 351), 1);
        assert.equal(pickScale(160, 2, 50), 1);
    });
});

// A tiny stand-in for the browser page: just the element and event features
// createResizeBand() uses, so the drag code runs under node:test with no real DOM.
class FakeElement {
    constructor(tag) {
        this.tagName = tag;
        this.children = [];
        this.parentElement = null;
        this.className = '';
        this.dataset = {};
        this.style = {};
        this.hidden = false;
        this.attributes = new Map();
        this.listeners = new Map();
        this.clientWidth = 0;
    }

    get classList() {
        return { contains: (name) => this.className.split(' ').includes(name) };
    }

    setAttribute(name, value) {
        this.attributes.set(name, value);
    }

    getAttribute(name) {
        return this.attributes.get(name);
    }

    append(child) {
        const oldParent = child.parentElement;

        if (oldParent) {
            oldParent.children.splice(oldParent.children.indexOf(child), 1);
        }

        child.parentElement = this;
        this.children.push(child);
    }

    insertBefore(child, before) {
        child.parentElement = this;
        this.children.splice(this.children.indexOf(before), 0, child);
    }

    addEventListener(type, listener) {
        const list = this.listeners.get(type) ?? [];

        list.push(listener);
        this.listeners.set(type, list);
    }

    dispatch(type, fields = {}) {
        const event = { button: 0, buttons: 1, pointerId: 1, clientX: 0, preventDefault() {}, ...fields };

        for (const listener of this.listeners.get(type) ?? []) {
            listener(event);
        }
    }

    setPointerCapture() {}
}

const settings = { height: 144, minWidth: 160, maxWidth: 800 };

// Builds a fresh page holding a 1000-pixel-wide container with the canvas inside, then
// wraps the canvas at scale 2 and 240 game pixels wide (480 CSS pixels).
function makePage() {
    const resizeListeners = [];

    globalThis.document = { createElement: (tag) => new FakeElement(tag) };
    globalThis.window = { addEventListener: (_type, listener) => resizeListeners.push(listener) };

    const container = new FakeElement('div');
    const canvas = new FakeElement('canvas');

    container.clientWidth = 1000;
    container.append(canvas);

    const band = createResizeBand(canvas, settings, 2, 240).element;
    const handleOf = (side) => band.children.find((child) => child.dataset.side === side);
    const outline = band.children.find((child) => child.className === 'resize-outline');
    const resizeWindow = () => {
        for (const listener of resizeListeners) {
            listener();
        }
    };

    return { container, canvas, band, outline, resizeWindow, left: handleOf('left'), right: handleOf('right') };
}

describe('createResizeBand', () => {
    it('wraps the canvas once and hands back the same band when called again', () => {
        const page = makePage();
        const again = createResizeBand(page.canvas, settings, 2, 240);

        assert.equal(page.canvas.parentElement, page.band);
        assert.equal(again.element, page.band);
        assert.equal(again.scale, 2);
        assert.equal(page.container.children.length, 1);
        assert.equal(page.band.style.width, '480px');
    });

    it('explains a missing canvas instead of failing on null', () => {
        assert.throws(() => createResizeBand(null, settings, 2, 240), /createResizeBand: there is no canvas/);
    });

    it('shows the outline while dragging and resizes only on release', () => {
        const { band, outline, right } = makePage();

        right.dispatch('pointerdown', { clientX: 100 });
        right.dispatch('pointermove', { clientX: 130 });

        assert.equal(outline.hidden, false);
        assert.equal(outline.style.width, '540px');
        assert.equal(band.style.width, '480px');

        right.dispatch('pointerup', { clientX: 130, buttons: 0 });

        assert.equal(outline.hidden, true);
        assert.equal(band.style.width, '540px');
    });

    it('finishes a drag whose release went missing', () => {
        const { band, outline, right } = makePage();

        // A move with no button held: the release happened somewhere else.
        right.dispatch('pointerdown', { clientX: 100 });
        right.dispatch('pointermove', { clientX: 130 });
        right.dispatch('pointermove', { clientX: 200, buttons: 0 });

        assert.equal(outline.hidden, true);
        assert.equal(band.style.width, '540px');

        // The browser taking the pointer away counts as letting go too.
        right.dispatch('pointerdown', { clientX: 100 });
        right.dispatch('pointermove', { clientX: 120 });
        right.dispatch('lostpointercapture');

        assert.equal(outline.hidden, true);
        assert.equal(band.style.width, '580px');
    });

    it('drops a cancelled drag and ignores buttons other than the main one', () => {
        const { band, outline, right } = makePage();

        right.dispatch('pointerdown', { button: 2, buttons: 2 });
        assert.equal(outline.hidden, true);

        right.dispatch('pointerdown', { clientX: 100 });
        right.dispatch('pointermove', { clientX: 150 });
        right.dispatch('pointercancel');

        assert.equal(outline.hidden, true);
        assert.equal(band.style.width, '480px');
    });

    it('lets only the pointer that started a drag move or end it', () => {
        const { band, left, right } = makePage();

        right.dispatch('pointerdown', { clientX: 100, pointerId: 1 });

        // A second finger, on the same handle or the other one, changes nothing.
        right.dispatch('pointerdown', { clientX: 300, pointerId: 2 });
        left.dispatch('pointerdown', { clientX: 0, pointerId: 3 });
        right.dispatch('pointermove', { clientX: 130, pointerId: 1 });
        right.dispatch('pointerup', { clientX: 130, pointerId: 2, buttons: 0 });

        assert.equal(band.style.width, '480px');

        right.dispatch('pointerup', { clientX: 130, pointerId: 1, buttons: 0 });

        assert.equal(band.style.width, '540px');
    });

    it('tells screen readers the current width and the widest the page allows', () => {
        const { container, left, resizeWindow } = makePage();

        assert.equal(left.getAttribute('aria-valuenow'), '240');
        assert.equal(left.getAttribute('aria-valuemax'), '484');

        // Narrower than the smallest band: the maximum never drops below the minimum.
        container.clientWidth = 300;
        resizeWindow();

        assert.equal(left.getAttribute('aria-valuemin'), '160');
        assert.equal(left.getAttribute('aria-valuemax'), '160');
        assert.equal(left.getAttribute('aria-valuenow'), '160');
    });
});
