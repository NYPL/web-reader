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
