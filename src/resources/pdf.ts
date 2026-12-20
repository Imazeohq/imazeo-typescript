import type {
  BinaryResult,
  PdfExtractOptions,
  PdfInfo,
  PdfRenderOptions,
  PdfRenderPage,
  UploadSource,
} from '../types.js';
import type {
  HtmlPdfInput,
  ImagePdfInput,
  MediaOptions,
  OfficePdfOptions,
  PdfBox,
  PdfEdit,
  PdfFormChange,
  PdfFormSource,
  PdfImages,
  PdfLayout,
  PdfMetadata,
  PdfMetadataSource,
  PdfOptions,
  PdfPageEdit,
  PdfPageNumbersOptions,
  PdfPageSource,
  PdfPreview,
  PdfRanges,
  PdfRedactionBox,
  PdfResizeOptions,
  PdfResult,
  PdfSourceOptions,
  PdfSplit,
  PdfSplitOptions,
  PdfThumbnails,
  PdfWatermarkOptions,
  WebsitePdfInput,
} from '../pdf-types.js';
import { appendFile, prepareUpload } from '../http/multipart.js';
import type { JsonSuccess } from '../http/transport.js';
import { PDF_TIMEOUT_MS } from '../version.js';
import { processingHeaders, ProjectResource } from './project.js';

type Media = BinaryResult | JsonSuccess<unknown>;
type Fields = Record<string, string | undefined>;
const positions = ['ranges', 'position', 'color', 'font', 'fontSize'];
const officeSourceFields = {
  docx: [
    'page',
    'scale',
    'fitSinglePage',
    'honorWordPageBreaks',
    'renderHeaders',
    'renderFooters',
    'renderFootnotes',
    'renderEndnotes',
    'repairBrokenRelationships',
    'unwrapSdt',
    'collapseMcAlternate',
    'ignoreImageWrap',
    'ignoreTableWrap',
    'applyWordChrome',
    'normalizeTheme',
    'renderChanges',
  ],
  xlsx: [
    'page',
    'scale',
    'engine',
    'sheet',
    'renderMode',
    'range',
    'showGridLines',
    'paperSize',
  ],
  pptx: ['page', 'scale', 'engine'],
} satisfies { [E in keyof OfficePdfOptions]: (keyof OfficePdfOptions[E])[] };

// Only explicitly named options belong in a URL. Other inputs can contain secrets or files.
function pick(options: object, keys: string[]): object {
  return Object.fromEntries(
    Object.entries(options).filter(([key]) => keys.includes(key)),
  );
}

function binary(result: Media): BinaryResult {
  if ('meta' in result) throw new Error('Expected a binary media response');
  return result;
}

function json<T>(result: Media): T {
  if (!('meta' in result)) throw new Error('Expected a JSON media response');
  return result.data as T;
}

function output<P extends boolean>(result: Media, preview?: P): PdfResult<P> {
  if (!preview) return binary(result) as PdfResult<P>;
  if (!('meta' in result)) throw new Error('Expected a PDF preview');
  const data = result.data as PdfPreview;
  if (!data?.pdf || !Number.isInteger(data.pageCount))
    throw new Error('Invalid PDF preview');
  return { ...data, requestId: result.meta.requestId } as PdfResult<P>;
}

export class PdfResource extends ProjectResource {
  private async send(
    path: string[],
    body: FormData | string,
    options: MediaOptions,
    query?: object,
  ): Promise<Media> {
    return this.http.requestMedia('POST', await this.url(path, query), {
      body,
      headers: {
        ...processingHeaders(options),
        ...(typeof body === 'string'
          ? { 'Content-Type': 'application/json' }
          : {}),
      },
      timeoutMs: PDF_TIMEOUT_MS,
      signal: options.signal,
    });
  }

  private async upload(
    route: string,
    sources: readonly UploadSource[],
    options: PdfOptions,
    query: object = {},
    fields: Fields = {},
    image?: UploadSource,
  ): Promise<Media> {
    if (!sources.length || sources.length > 10)
      throw new Error('Provide 1 to 10 PDFs');
    const form = new FormData();
    for (const [index, source] of sources.entries()) {
      appendFile(
        form,
        'file',
        await prepareUpload(source, {
          filename:
            options.filename ??
            (sources.length === 1 ? 'document.pdf' : `file-${index + 1}.pdf`),
          contentType: 'application/pdf',
        }),
      );
    }
    for (const [key, value] of Object.entries(fields)) {
      if (value !== undefined) form.append(key, value);
    }
    if (image !== undefined)
      appendFile(
        form,
        'image',
        await prepareUpload(image, { filename: 'watermark' }),
      );
    return this.send(
      ['tools', 'pdf', ...route.split('/')],
      form,
      options,
      query,
    );
  }

  private async edit<P extends boolean>(
    route: string,
    source: UploadSource,
    options: PdfEdit<P>,
    query: object = {},
    fields: Fields = {},
    image?: UploadSource,
  ): Promise<PdfResult<P>> {
    const result = await this.upload(
      route,
      [source],
      options,
      { ...query, preview: options.preview },
      fields,
      image,
    );
    return output(result, options.preview);
  }

  async info(source: UploadSource, options: PdfOptions = {}): Promise<PdfInfo> {
    return json(await this.upload('info', [source], options));
  }

  async render(
    source: UploadSource,
    options: PdfRenderOptions & PdfOptions = {},
  ): Promise<BinaryResult | { pages: PdfRenderPage[]; requestId: string }> {
    const query = pick(options, [
      'pages',
      'rangeStart',
      'rangeEnd',
      'all',
      'format',
      'scale',
      'quality',
    ]);
    const result = await this.upload('render', [source], options, query);
    if (!('meta' in result)) return result;
    const { pages } = json<{ pages: PdfRenderPage[] }>(result);
    if (!Array.isArray(pages)) throw new Error('Expected rendered PDF pages');
    return { pages, requestId: result.meta.requestId };
  }

  async merge(
    sources: readonly UploadSource[],
    options: MediaOptions = {},
  ): Promise<BinaryResult> {
    return binary(await this.upload('merge', sources, options));
  }

  async extract(
    source: UploadSource,
    options: PdfExtractOptions & PdfOptions,
  ): Promise<BinaryResult> {
    return binary(
      await this.upload(
        'extract',
        [source],
        options,
        pick(options, ['pages', 'rangeStart', 'rangeEnd']),
      ),
    );
  }

  async metadataSource(
    source: UploadSource,
    options: PdfSourceOptions = {},
  ): Promise<PdfMetadataSource> {
    return json(await this.upload('metadata/source', [source], options));
  }

  metadata<P extends boolean = false>(
    source: UploadSource,
    options: Partial<PdfMetadata> & PdfEdit<P>,
  ): Promise<PdfResult<P>> {
    const { title, author, subject, keywords } = options;
    return this.edit(
      'metadata',
      source,
      options,
      {},
      { title, author, subject, keywords },
    );
  }

  async formFieldsSource(
    source: UploadSource,
    options: PdfSourceOptions = {},
  ): Promise<PdfFormSource> {
    return json(await this.upload('form-fields/source', [source], options));
  }

  formFields<P extends boolean = false>(
    source: UploadSource,
    options: PdfEdit<P> & { values: readonly PdfFormChange[] },
  ): Promise<PdfResult<P>> {
    return this.edit(
      'form-fields',
      source,
      options,
      {},
      { values: JSON.stringify(options.values) },
    );
  }

  async text(
    source: UploadSource,
    options: PdfOptions & PdfRanges = {},
  ): Promise<BinaryResult> {
    return binary(
      await this.upload('text', [source], options, { ranges: options.ranges }),
    );
  }

  async images(
    source: UploadSource,
    options: PdfOptions & PdfRanges = {},
  ): Promise<PdfImages> {
    return json(
      await this.upload('images', [source], options, {
        ranges: options.ranges,
      }),
    );
  }

  ocr<P extends boolean = false>(
    source: UploadSource,
    options: PdfEdit<P> &
      PdfRanges & {
        language?: 'eng' | 'spa' | 'fra';
        recognitionQuality?: 'standard' | 'high';
      } = {},
  ): Promise<PdfResult<P>> {
    return this.edit(
      'ocr',
      source,
      options,
      pick(options, ['language', 'recognitionQuality', 'ranges']),
    );
  }

  pdfa<P extends boolean = false>(
    source: UploadSource,
    options: PdfEdit<P> & { part?: 1 | 2 | 3 } = {},
  ): Promise<PdfResult<P>> {
    return this.edit('pdfa', source, options, { part: options.part });
  }

  async thumbnails(
    source: UploadSource,
    options: PdfSourceOptions = {},
  ): Promise<PdfThumbnails> {
    return json(await this.upload('organize/thumbnails', [source], options));
  }

  async organize(
    sources: readonly UploadSource[],
    options: MediaOptions & { layout: readonly PdfPageEdit[] },
  ): Promise<BinaryResult> {
    const layout = options.layout
      .map(
        ({ source = 1, page, rotation }) =>
          (source === 1 ? '' : source + '/') + page + ':' + rotation,
      )
      .join(',');
    return binary(await this.upload('organize', sources, options, { layout }));
  }

  async compress(
    source: UploadSource,
    options: PdfOptions & { level?: 'lossless' | 'balanced' | 'strong' } = {},
  ): Promise<BinaryResult> {
    return binary(
      await this.upload('compress', [source], options, {
        level: options.level,
      }),
    );
  }

  flatten<P extends boolean = false>(
    source: UploadSource,
    options: PdfEdit<P> & { target?: 'both' | 'forms' | 'annotations' } = {},
  ): Promise<PdfResult<P>> {
    return this.edit('flatten', source, options, { target: options.target });
  }

  repair<P extends boolean = false>(
    source: UploadSource,
    options: PdfEdit<P> = {},
  ): Promise<PdfResult<P>> {
    return this.edit('repair', source, options);
  }

  watermark<P extends boolean = false>(
    source: UploadSource,
    options: PdfEdit<P> & PdfWatermarkOptions,
  ): Promise<PdfResult<P>> {
    const query = pick(options, [
      ...positions,
      'type',
      'opacity',
      'size',
      'rotation',
    ]);
    return this.edit(
      'watermark',
      source,
      options,
      query,
      { text: options.text },
      options.image,
    );
  }

  pageNumbers<P extends boolean = false>(
    source: UploadSource,
    options: PdfEdit<P> & PdfPageNumbersOptions = {},
  ): Promise<PdfResult<P>> {
    return this.edit(
      'page-numbers',
      source,
      options,
      pick(options, [...positions, 'numberFormat', 'startNumber']),
    );
  }

  async split(
    source: UploadSource,
    options: PdfSplitOptions,
  ): Promise<PdfSplit> {
    return json(
      await this.upload(
        'split',
        [source],
        options,
        pick(options, ['splitMode', 'ranges']),
      ),
    );
  }

  async protect(
    source: UploadSource,
    options: PdfOptions & { password: string },
  ): Promise<BinaryResult> {
    return binary(
      await this.upload(
        'protect',
        [source],
        options,
        {},
        { password: options.password },
      ),
    );
  }

  async unlock(
    source: UploadSource,
    options: PdfOptions & { password: string },
  ): Promise<BinaryResult> {
    return binary(
      await this.upload(
        'unlock',
        [source],
        options,
        {},
        { password: options.password },
      ),
    );
  }

  async redactSource(
    source: UploadSource,
    options: PdfSourceOptions & { page?: number } = {},
  ): Promise<PdfPageSource> {
    return json(
      await this.upload('redact/source', [source], options, {
        page: options.page,
      }),
    );
  }

  redact<P extends boolean = false>(
    source: UploadSource,
    options: PdfEdit<P> & { boxes: readonly PdfRedactionBox[] },
  ): Promise<PdfResult<P>> {
    return this.edit(
      'redact',
      source,
      options,
      {},
      { boxes: JSON.stringify(options.boxes) },
    );
  }

  async cropSource(
    source: UploadSource,
    options: PdfSourceOptions & { page?: number } = {},
  ): Promise<PdfPageSource> {
    return json(
      await this.upload('crop/source', [source], options, {
        page: options.page,
      }),
    );
  }

  crop<P extends boolean = false>(
    source: UploadSource,
    options: PdfEdit<P> & PdfRanges & { cropBox: PdfBox },
  ): Promise<PdfResult<P>> {
    const { left, top, right, bottom } = options.cropBox;
    return this.edit('crop', source, options, {
      cropBox: [left, top, right, bottom].join(','),
      ranges: options.ranges,
    });
  }

  resize<P extends boolean = false>(
    source: UploadSource,
    options: PdfEdit<P> & PdfResizeOptions,
  ): Promise<PdfResult<P>> {
    return this.edit(
      'resize',
      source,
      options,
      pick(options, [
        'pageSize',
        'widthMm',
        'heightMm',
        'orientation',
        'scaling',
        'ranges',
      ]),
    );
  }

  async fromHtml<P extends boolean = false>(
    input: HtmlPdfInput & { preview?: P },
    options: MediaOptions = {},
  ): Promise<PdfResult<P>> {
    return output(
      await this.send(
        ['tools', 'pdf', 'html-to-pdf'],
        JSON.stringify(input),
        options,
      ),
      input.preview,
    );
  }

  async fromWebsite<P extends boolean = false>(
    input: WebsitePdfInput & { preview?: P },
    options: MediaOptions = {},
  ): Promise<PdfResult<P>> {
    return output(
      await this.send(
        ['tools', 'pdf', 'website-to-pdf'],
        JSON.stringify(input),
        options,
      ),
      input.preview,
    );
  }

  async fromImage<P extends boolean = false>(
    input: ImagePdfInput & { preview?: P },
    options: MediaOptions = {},
  ): Promise<PdfResult<P>> {
    return output(
      await this.send(['transforms', 'pdf'], JSON.stringify(input), options),
      input.preview,
    );
  }

  async fromOffice<E extends keyof OfficePdfOptions, P extends boolean = false>(
    engine: E,
    source: UploadSource,
    options: MediaOptions & {
      source?: OfficePdfOptions[E];
      pdf?: PdfLayout & { preview?: P };
    } = {},
  ): Promise<PdfResult<P>> {
    if (!Object.hasOwn(officeSourceFields, engine))
      throw new Error('Expected docx, xlsx or pptx');
    const query = pick(options.source ?? {}, officeSourceFields[engine]);
    const form = new FormData();
    appendFile(
      form,
      'file',
      await prepareUpload(source, { filename: 'document.' + engine }),
    );
    if (options.pdf) form.append('pdf', JSON.stringify(options.pdf));
    return output(
      await this.send(
        ['tools', 'pdf', engine + '-to-pdf'],
        form,
        options,
        query,
      ),
      options.pdf?.preview,
    );
  }
}
