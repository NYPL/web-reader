import { render } from '@testing-library/react';
import * as React from 'react';
import { WebReaderWithoutBoundary } from '../src';
import { WebReaderHandle } from '../src/types';
import useWebReader from '../src/useWebReader';

jest.mock('../src/useWebReader', () => ({
  __esModule: true,
  default: jest.fn(),
}));
jest.mock('../src/HtmlReader', () => ({
  __esModule: true,
  default: jest.fn(),
}));
jest.mock('../src/PdfReader', () => ({ __esModule: true, default: jest.fn() }));
jest.mock('../src/PdfReader/addTocToManifest', () => ({
  __esModule: true,
  default: jest.fn(),
}));
jest.mock('../src/ui/manager', () => ({
  __esModule: true,
  default: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

const mockUseWebReader = useWebReader as jest.Mock;

describe('WebReader ref handle', () => {
  test('goToPageNumber delegates to the reader navigator', () => {
    const goToPageNumber = jest.fn();
    mockUseWebReader.mockReturnValue({
      content: <div />,
      navigator: { goToPageNumber },
    });
    const ref = React.createRef<WebReaderHandle>();

    render(<WebReaderWithoutBoundary ref={ref} />);
    ref.current?.goToPageNumber(7);

    expect(goToPageNumber).toHaveBeenCalledWith(7);
  });
});
