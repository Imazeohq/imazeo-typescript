import type {
  DocxOptions,
  XlsxOptions,
  PptxOptions,
  WebsiteOptions,
  ProcessingOptions,
} from './api-types.js';
import type { BinaryResult, TransformSpec, UploadSource } from './types.js';

export type MediaOptions = ProcessingOptions & { signal?: AbortSignal };
export type PdfSourceOptions = { filename?: string; signal?: AbortSignal };
export type PdfOptions = ProcessingOptions & PdfSourceOptions;
export type PdfRanges = { ranges?: string };
export type PdfEdit<P extends boolean = boolean> = PdfOptions & { preview?: P };

/** PDF and page images are base64, without data URL prefixes. */
export type PdfPreview = {
  pdf: string;
  pageCount: number;
  firstPage: string | null;
  previewPageNumber?: number;
};
export type PdfResult<P extends boolean> = P extends true
  ? PdfPreview & { requestId: string }
  : BinaryResult;

export type PdfMetadata = {
  title: string;
  author: string;
  subject: string;
  keywords: string;
};
export type PdfMetadataSource = PdfMetadata & {
  signed: boolean;
  encrypted: boolean;
};
export type PdfInspectionDetails = PdfMetadata & {
  signed: boolean;
  fileBytes: number;
  version: string;
  creator: string;
  producer: string;
  createdAt: string | null;
  modifiedAt: string | null;
  formType: 'none' | 'acroform' | 'xfa';
  tagged: boolean;
  linearized: boolean;
  portfolio: boolean;
};
export type PdfFormChange = {
  name: string;
  value: string | boolean | string[] | null;
};
export type PdfFormField = PdfFormChange & {
  type:
    | 'text'
    | 'checkbox'
    | 'radio'
    | 'dropdown'
    | 'list'
    | 'signature'
    | 'button'
    | 'other';
  label?: string;
  editable: boolean;
  reason?: string;
  multiline?: boolean;
  maxLength?: number;
  multiple?: boolean;
  options?: { value: string; label: string }[];
};
export type PdfFormSource = {
  fields: PdfFormField[];
  signed: boolean;
  xfa: boolean;
};
export type PdfPageSource = {
  pageNumber: number;
  pageCount: number;
  png: string;
};
export type PdfThumbnails = { maxPages: number; thumbnails: (string | null)[] };
export type PdfImages = {
  images: { page: number; width: number; height: number; png: string }[];
};
export type PdfSplit = { parts: { start: number; end: number; pdf: string }[] };
export type PdfSplitOptions = PdfOptions &
  (
    | { splitMode: 'pages'; ranges?: never }
    | { splitMode: 'ranges'; ranges: string }
  );
export type PdfPageEdit = {
  source?: number;
  page: number;
  rotation: 0 | 90 | 180 | 270;
};
/** Coordinates in thousandths of the displayed page, measured from its top left. */
export type PdfBox = {
  left: number;
  top: number;
  right: number;
  bottom: number;
};
export type PdfRedactionBox = PdfBox & { page: number };
export type PdfResizeOptions = PdfRanges & {
  scaling?: 'fit' | 'fill' | 'stretch';
} & (
    | {
        pageSize: 'A4' | 'Letter';
        orientation?: 'portrait' | 'landscape';
        widthMm?: never;
        heightMm?: never;
      }
    | {
        pageSize: 'custom';
        orientation?: never;
        widthMm: number;
        heightMm: number;
      }
  );
type Font =
  | 'helvetica'
  | 'helvetica-bold'
  | 'times-roman'
  | 'times-bold'
  | 'courier'
  | 'courier-bold';
type Position =
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right';
type TextStyle = { font?: Font; fontSize?: number; color?: string };
export type PdfPageNumbersOptions = PdfRanges &
  TextStyle & {
    position?: Position;
    numberFormat?: 'number' | 'page' | 'page-of-total';
    startNumber?: number;
  };
export type PdfWatermarkOptions = PdfRanges & {
  position?: Position | 'middle-left' | 'center' | 'middle-right';
  opacity?: number;
  rotation?: number;
} & (
    | ({ type: 'text'; text: string; image?: never; size?: never } & TextStyle)
    | {
        type: 'image';
        image: UploadSource;
        text?: never;
        size?: number;
        font?: never;
        fontSize?: never;
        color?: never;
      }
  );

export type PdfLayout = {
  paperSize?: 'A4' | 'Letter' | 'Legal' | 'A3' | 'A5';
  orientation?: 'portrait' | 'landscape';
  marginTop?: number;
  marginRight?: number;
  marginBottom?: number;
  marginLeft?: number;
  password?: string;
};
export type PdfCaptureSelection = Omit<
  WebsiteOptions,
  'engine' | 'page' | 'quality' | 'format'
>;
export type WebPdfOptions = PdfLayout & {
  scale?: number;
  cssMedia?: 'print' | 'screen';
  printBackground?: boolean;
  capture?: PdfCaptureSelection;
};
export type HtmlPdfInput = WebPdfOptions & { html: string; css?: string };
export type WebsitePdfInput = WebPdfOptions & {
  url: string;
  device?: 'desktop' | 'tablet' | 'mobile';
  colorScheme?: 'light' | 'dark';
  javascriptEnabled?: boolean;
};
export type HtmlCaptureInput = Omit<
  WebsiteOptions,
  | 'page'
  | 'engine'
  | 'javascriptEnabled'
  | 'blockTrackers'
  | 'autoScroll'
  | 'waitUntil'
  | 'waitMs'
> & { html: string; css?: string };
export type ImagePdfInput = PdfLayout &
  ({ imageId: string; url?: never } | { url: string; imageId?: never }) & {
    maxOutputBytes?: number;
    transform?: Omit<TransformSpec, 'format' | 'quality'>;
  };
export type OfficePdfOptions = {
  docx: Omit<DocxOptions, 'format' | 'quality'>;
  xlsx: Omit<XlsxOptions, 'format' | 'quality'>;
  pptx: Omit<PptxOptions, 'format' | 'quality'>;
};
