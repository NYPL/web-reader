import { expect, test } from '@playwright/test';
import { PdfReaderPage } from '../pageobjects/web-reader.page.ts';
import { checkA11y } from '../utils/accessibility.ts';

test.describe('PDF reader a11y', () => {
  for (const route of [
    '/pdf/single-resource-short',
    '/pdf/fixed-height-embedded-collection',
  ]) {
    test(`has no violations on initial load: ${route}`, async ({
      page,
    }, testInfo) => {
      const pdfReaderPage = new PdfReaderPage(page);
      await pdfReaderPage.loadPub(route);
      await checkA11y(page, testInfo);
    });
  }

  test('has no violations after zooming in', async ({ page }, testInfo) => {
    const pdfReaderPage = new PdfReaderPage(page);
    await pdfReaderPage.loadPub('/pdf/single-resource-short');
    await pdfReaderPage.zoomIn();
    await checkA11y(page, testInfo);
  });

  test('has no violations after zooming out', async ({ page }, testInfo) => {
    const pdfReaderPage = new PdfReaderPage(page);
    await pdfReaderPage.loadPub('/pdf/single-resource-short');
    await pdfReaderPage.zoomOut();
    await checkA11y(page, testInfo);
  });

  test('has no violations with the table of contents open', async ({
    page,
  }, testInfo) => {
    const pdfReaderPage = new PdfReaderPage(page);
    await pdfReaderPage.loadPub('/pdf/single-resource-short');
    await pdfReaderPage.tocButton.click();
    await expect(page.getByRole('menu')).toHaveCSS('opacity', '1');
    await expect(pdfReaderPage.firstChapter).toBeVisible();
    await checkA11y(page, testInfo);
  });

  test('has no violations in full screen', async ({ page }, testInfo) => {
    const pdfReaderPage = new PdfReaderPage(page);
    await pdfReaderPage.loadPub('/pdf/single-resource-short');
    await pdfReaderPage.fullScreenButton.click();
    await pdfReaderPage.exitFullScreenButton.waitFor();
    await checkA11y(page, testInfo);
  });

  test('has no violations on a mobile viewport', async ({ page }, testInfo) => {
    const pdfReaderPage = new PdfReaderPage(page);
    await pdfReaderPage.changeScreenSize();
    await pdfReaderPage.loadPub('/pdf/single-resource-short');
    await checkA11y(page, testInfo);
  });
});

test.describe('PDF reader loading state a11y', () => {
  test('has no violations while the manifest is loading', async ({
    page,
  }, testInfo) => {
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => (release = resolve));
    await page.route(
      '**/samples/pdf/single-resource-short.json',
      async (route) => {
        await gate;
        await route.continue();
      }
    );
    await page.goto('/pdf/single-resource-short', {
      waitUntil: 'domcontentloaded',
    });
    await expect(page.getByText('Loading...')).toBeVisible();
    await checkA11y(page, testInfo);
    release();
  });

  test('has no violations while the PDF file is loading', async ({
    page,
  }, testInfo) => {
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => (release = resolve));
    let markRequested: () => void = () => undefined;
    const pdfRequested = new Promise<void>(
      (resolve) => (markRequested = resolve)
    );
    await page.route(
      (url) =>
        decodeURIComponent(url.href).includes('tagged_pdfs/33433131779294.pdf'),
      async (route) => {
        markRequested();
        await gate;
        await route.continue();
      }
    );
    await page.goto('/pdf/fixed-height-embedded-collection', {
      waitUntil: 'domcontentloaded',
    });
    await pdfRequested;
    await expect(page.getByLabel('Loading book...')).toBeVisible();
    await checkA11y(page, testInfo);
    release();
  });
});
