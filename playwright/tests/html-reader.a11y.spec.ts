import { expect, test } from '@playwright/test';
import { HtmlReaderPage } from '../pageobjects/web-reader.page.ts';
import { checkA11y } from '../utils/accessibility.ts';

test.describe('HTML reader a11y', () => {
  for (const route of ['/html/moby-epub3', '/html/fixed-layout']) {
    test(`has no violations on initial load: ${route}`, async ({
      page,
    }, testInfo) => {
      const htmlReaderPage = new HtmlReaderPage(page);
      await htmlReaderPage.loadPub(route);
      await expect(htmlReaderPage.settingsButton).toBeVisible();
      await checkA11y(page, testInfo);
    });
  }

  test('has no violations with the table of contents open', async ({
    page,
  }, testInfo) => {
    const htmlReaderPage = new HtmlReaderPage(page);
    await htmlReaderPage.loadPub('/html/moby-epub3');
    await htmlReaderPage.tocButton.click();
    await expect(page.getByRole('menu')).toHaveCSS('opacity', '1');
    await expect(htmlReaderPage.firstChapter).toBeVisible();
    await checkA11y(page, testInfo);
  });

  test('has no violations with the settings open', async ({
    page,
  }, testInfo) => {
    const htmlReaderPage = new HtmlReaderPage(page);
    await htmlReaderPage.loadPub('/html/moby-epub3');
    await htmlReaderPage.settingsButton.click();
    await expect(htmlReaderPage.dyslexiaFont).toBeVisible();
    await checkA11y(page, testInfo);
  });

  const themes = [
    { name: 'sepia', option: (p: HtmlReaderPage) => p.sepiaBackground },
    { name: 'night', option: (p: HtmlReaderPage) => p.blackBackground },
  ];
  for (const { name, option } of themes) {
    test(`has no violations with the ${name} theme`, async ({
      page,
    }, testInfo) => {
      const htmlReaderPage = new HtmlReaderPage(page);
      await htmlReaderPage.loadPub('/html/moby-epub3');
      await htmlReaderPage.settingsButton.click();
      await option(htmlReaderPage).click();
      await expect(option(htmlReaderPage)).toBeChecked();
      await checkA11y(page, testInfo);
    });
  }

  test('has no violations with a dyslexia font and larger text', async ({
    page,
  }, testInfo) => {
    const htmlReaderPage = new HtmlReaderPage(page);
    await htmlReaderPage.loadPub('/html/moby-epub3');
    await htmlReaderPage.changeSettings();
    await checkA11y(page, testInfo);
  });

  test('has no violations in full screen', async ({ page }, testInfo) => {
    const htmlReaderPage = new HtmlReaderPage(page);
    await htmlReaderPage.loadPub('/html/moby-epub3');
    await htmlReaderPage.fullScreenButton.click();
    await expect(htmlReaderPage.exitFullScreenButton).toBeVisible();
    await checkA11y(page, testInfo);
  });

  test('has no violations on a mobile viewport', async ({ page }, testInfo) => {
    const htmlReaderPage = new HtmlReaderPage(page);
    await htmlReaderPage.changeScreenSize();
    await htmlReaderPage.loadPub('/html/moby-epub3');
    await checkA11y(page, testInfo);
  });
});

test.describe('HTML reader error states a11y', () => {
  const MANIFEST = 'https://example.test/manifest.json';
  const url = `/html/url/${encodeURIComponent(MANIFEST)}`;

  test('has no violations when the manifest returns 404', async ({
    page,
  }, testInfo) => {
    await page.route(MANIFEST, (route) => route.fulfill({ status: 404 }));
    await page.goto(url);
    await expect(
      page.getByRole('heading', { name: 'An error occurred' })
    ).toBeVisible();
    await checkA11y(page, testInfo);
  });

  test('has no violations when the manifest is malformed', async ({
    page,
  }, testInfo) => {
    await page.route(MANIFEST, (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: '{' })
    );
    await page.goto(url);
    await expect(
      page.getByRole('heading', { name: 'An error occurred' })
    ).toBeVisible();
    await checkA11y(page, testInfo);
  });
});

test.describe('HTML reader loading state a11y', () => {
  test('has no violations while the manifest is loading', async ({
    page,
  }, testInfo) => {
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => (release = resolve));
    await page.route(
      '**/samples/moby-epub3-exploded/manifest.json',
      async (route) => {
        await gate;
        await route.continue();
      }
    );
    await page.goto('/html/moby-epub3', { waitUntil: 'domcontentloaded' });
    await expect(page.getByLabel('Loading book...')).toBeVisible();
    await checkA11y(page, testInfo);
    release();
  });
});
