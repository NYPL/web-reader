import React, { forwardRef, useImperativeHandle } from 'react';
import { UseWebReaderArguments, WebReaderHandle } from './types';
import ErrorBoundary from './ui/ErrorBoundary';
import ManagerUI from './ui/manager';
import useWebReader from './useWebReader';

/**
 * The main React component export.
 */

export type WebReaderProps = UseWebReaderArguments<string | Uint8Array>;

export const WebReaderWithoutBoundary = forwardRef<
  WebReaderHandle,
  WebReaderProps
>(({ webpubManifestUrl, proxyUrl, getContent, ...props }, ref) => {
  const webReader = useWebReader({
    webpubManifestUrl,
    proxyUrl,
    getContent,
    ...props,
  });
  const { content, navigator } = webReader;

  useImperativeHandle(
    ref,
    () => ({
      goToPageNumber: (page: number) => navigator?.goToPageNumber(page),
    }),
    [navigator]
  );

  return <ManagerUI {...webReader}>{content}</ManagerUI>;
});
WebReaderWithoutBoundary.displayName = 'WebReaderWithoutBoundary';

const WebReader = forwardRef<WebReaderHandle, WebReaderProps>((props, ref) => {
  return (
    <ErrorBoundary {...props}>
      <WebReaderWithoutBoundary {...props} ref={ref} />
    </ErrorBoundary>
  );
});
WebReader.displayName = 'WebReader';

export default WebReader;

export * from './constants';
export { default as useHtmlReader } from './HtmlReader';
export { default as usePdfReader } from './PdfReader';
export { default as addTocToManifest } from './PdfReader/addTocToManifest';
export type { WebReaderHandle, WebReaderUiEvent } from './types';
export { default as useColorModeValue } from './ui/hooks/useColorModeValue';
export { getTheme } from './ui/theme';
export { default as useWebReader } from './useWebReader';
export { clearWebReaderLocalStorage } from './utils/localstorage';
export type { ReadiumLink } from './WebpubManifestTypes/ReadiumLink';
export type { WebpubManifest } from './WebpubManifestTypes/WebpubManifest';
