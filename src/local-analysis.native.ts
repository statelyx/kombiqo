import { requireOptionalNativeModule } from 'expo';
import { photoUri } from './photos';
import type { Part } from './cutout-domain';
import { Evidence } from './analysis-domain';
const native = requireOptionalNativeModule<{ analyzeImage?: (source: string, part: string | null) => Promise<Evidence> }>('KombiqoCutout');
export async function localEvidence(source: string, part?: Part): Promise<Evidence> {
  return native?.analyzeImage ? native.analyzeImage(photoUri(source), part ?? null) : {};
}
