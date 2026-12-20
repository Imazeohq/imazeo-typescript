import type {
  ToolArtifact,
  ArtifactSaveInput,
  ListOptions,
} from '../api-types.js';
import type { Page, BinaryResult, UploadSource } from '../types.js';
import { appendFile, prepareUpload } from '../http/multipart.js';
import { ProjectResource } from './project.js';
export class ArtifactsResource extends ProjectResource {
  list(
    params: Pick<ListOptions, 'page' | 'limit' | 'q' | 'kind'> = {},
  ): Promise<Page<ToolArtifact>> {
    return this.page(['tools', 'artifacts'], params);
  }
  get(id: string): Promise<ToolArtifact> {
    return this.json('GET', ['tools', 'artifacts', id]);
  }
  delete(id: string): Promise<{ message: string }> {
    return this.json('DELETE', ['tools', 'artifacts', id]);
  }
  async download(id: string): Promise<BinaryResult> {
    return this.http.requestBinary(
      'GET',
      await this.url(['tools', 'artifacts', id, 'content']),
    );
  }
  async save(
    source: UploadSource,
    input: ArtifactSaveInput,
  ): Promise<ToolArtifact> {
    const prepared = await prepareUpload(source, {
      contentType: input.contentType,
    });
    const form = new FormData();
    const {
      kind,
      displayName,
      contentType,
      sourceImageId,
      password,
      requestSnapshot,
    } = input;
    if (kind === 'pdf_protect' && !password)
      throw new Error('A protected PDF requires its password');
    for (const [key, value] of Object.entries({
      kind,
      displayName,
      contentType,
      sourceImageId,
      password,
    })) {
      if (value !== undefined) form.append(key, value);
    }
    if (requestSnapshot !== undefined)
      form.append('requestSnapshot', JSON.stringify(requestSnapshot));
    appendFile(form, 'file', prepared);
    return (
      await this.http.requestMultipartJson<ToolArtifact>(
        'POST',
        await this.url(['tools', 'artifacts']),
        form,
        { uploadLength: prepared.byteLength },
      )
    ).data;
  }
}
