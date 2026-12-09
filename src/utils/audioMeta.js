const UNKNOWN_ARTIST = 'Artista desconhecido';

function decodeText(bytes) {
  if (bytes.length === 0) {
    return '';
  }
  const encoding = bytes[0];
  const body = bytes.slice(1);
  let text;
  if (encoding === 0) {
    text = Array.from(body, (b) => String.fromCharCode(b)).join('');
  } else if (encoding === 3) {
    text = new TextDecoder('utf-8').decode(body);
  } else {
    let little = encoding === 1 ? true : false;
    let start = 0;
    if (encoding === 1 && body.length >= 2) {
      if (body[0] === 0xff && body[1] === 0xfe) {
        little = true;
        start = 2;
      } else if (body[0] === 0xfe && body[1] === 0xff) {
        little = false;
        start = 2;
      }
    }
    let result = '';
    for (let i = start; i + 1 < body.length; i += 2) {
      const code = little ? body[i] | (body[i + 1] << 8) : (body[i] << 8) | body[i + 1];
      result += String.fromCharCode(code);
    }
    text = result;
  }
  return text.replace(/\0[\s\S]*$/, '').trim();
}

function synchsafe(bytes, offset) {
  return (bytes[offset] << 21) | (bytes[offset + 1] << 14) | (bytes[offset + 2] << 7) | bytes[offset + 3];
}

function plainSize(bytes, offset, length) {
  let size = 0;
  for (let i = 0; i < length; i += 1) {
    size = size * 256 + bytes[offset + i];
  }
  return size;
}

export function parseId3(bytes) {
  const found = { title: '', artist: '' };
  if (!bytes || bytes.length < 10 || bytes[0] !== 0x49 || bytes[1] !== 0x44 || bytes[2] !== 0x33) {
    return found;
  }
  const version = bytes[3];
  const end = Math.min(bytes.length, 10 + synchsafe(bytes, 6));
  const idLength = version === 2 ? 3 : 4;
  const headerLength = version === 2 ? 6 : 10;
  const titleId = version === 2 ? 'TT2' : 'TIT2';
  const artistId = version === 2 ? 'TP1' : 'TPE1';
  let offset = 10;
  while (offset + headerLength <= end) {
    const id = String.fromCharCode(...bytes.slice(offset, offset + idLength));
    if (!/^[A-Z0-9]+$/.test(id)) {
      break;
    }
    let size;
    if (version === 2) {
      size = plainSize(bytes, offset + 3, 3);
    } else if (version === 4) {
      size = synchsafe(bytes, offset + 4);
    } else {
      size = plainSize(bytes, offset + 4, 4);
    }
    const start = offset + headerLength;
    if (size <= 0 || start + size > bytes.length) {
      break;
    }
    if (id === titleId) {
      found.title = decodeText(bytes.slice(start, start + size));
    } else if (id === artistId) {
      found.artist = decodeText(bytes.slice(start, start + size));
    }
    offset = start + size;
  }
  return found;
}

export function parseFileName(fileName) {
  const base = String(fileName || '')
    .replace(/\.[^./\\]+$/, '')
    .replace(/_/g, ' ')
    .replace(/^\s*\d{1,3}\s*[-.)]\s*/, '')
    .trim();
  const parts = base.split(/\s+-\s+/).map((part) => part.trim()).filter(Boolean);
  if (parts.length >= 2) {
    return { artist: parts[0], title: parts.slice(1).join(' - ') };
  }
  return { artist: '', title: base };
}

export function resolveMeta(tags, fileName) {
  const fromName = parseFileName(fileName);
  return {
    title: tags.title || fromName.title || 'Sem título',
    artist: tags.artist || fromName.artist || UNKNOWN_ARTIST,
  };
}
