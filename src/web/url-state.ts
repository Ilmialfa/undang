function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]!);
  }
  const b64 =
    typeof btoa === 'function'
      ? btoa(binary)
      : Buffer.from(bytes).toString('base64');
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(b64url: string): Uint8Array {
  const b64 = b64url.replace(/-/g, '+').replace(/_/g, '/');
  const pad = b64.length % 4 === 0 ? '' : '='.repeat(4 - (b64.length % 4));
  if (typeof atob === 'function') {
    const binary = atob(b64 + pad);
    const out = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      out[i] = binary.charCodeAt(i);
    }
    return out;
  }
  return new Uint8Array(Buffer.from(b64 + pad, 'base64'));
}

export async function encodeKodeKeHash(kode: string): Promise<string> {
  const rawBytes = new TextEncoder().encode(kode);
  if (typeof CompressionStream !== 'undefined') {
    try {
      const cs = new CompressionStream('deflate-raw');
      const writer = cs.writable.getWriter();
      await writer.write(rawBytes);
      await writer.close();
      const buf = await new Response(cs.readable).arrayBuffer();
      return `#udg=z.${bytesToBase64Url(new Uint8Array(buf))}`;
    } catch {
      // Fallback ke UTF-8 Base64URL polos
    }
  }
  return `#udg=u.${bytesToBase64Url(rawBytes)}`;
}

export async function decodeKodeDariHash(hash: string): Promise<string | null> {
  if (!hash.startsWith('#udg=')) {
    return null;
  }
  const payload = hash.slice(5);
  try {
    if (payload.startsWith('z.') && typeof DecompressionStream !== 'undefined') {
      const compressed = base64UrlToBytes(payload.slice(2));
      const ds = new DecompressionStream('deflate-raw');
      const writer = ds.writable.getWriter();
      await writer.write(new Uint8Array(compressed));
      await writer.close();
      const buf = await new Response(ds.readable).arrayBuffer();
      return new TextDecoder().decode(buf);
    }
    if (payload.startsWith('u.')) {
      const bytes = base64UrlToBytes(payload.slice(2));
      return new TextDecoder().decode(bytes);
    }
  } catch {
    return null;
  }
  return null;
}
