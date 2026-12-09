import { File, FileMode } from 'expo-file-system';
import { parseId3, resolveMeta } from './audioMeta';

const HEAD_BYTES = 262144;

async function readHead(asset) {
  if (asset.file && typeof asset.file.slice === 'function') {
    return new Uint8Array(await asset.file.slice(0, HEAD_BYTES).arrayBuffer());
  }
  const handle = new File(asset.uri).open(FileMode.ReadOnly);
  try {
    return await handle.readBytes(HEAD_BYTES);
  } finally {
    handle.close();
  }
}

export async function readTrackMeta(asset) {
  let tags = { title: '', artist: '' };
  try {
    tags = parseId3(await readHead(asset));
  } catch (error) {
    tags = { title: '', artist: '' };
  }
  return resolveMeta(tags, asset.name);
}
