// #ifdef APP-PLUS
import iconv from 'iconv-lite';
import { Buffer } from 'buffer';
// #endif

const encodeGBK = (str) => {
    // #ifdef APP-PLUS
    let buffer = iconv.encode(str || '', 'gbk');
    // #endif
    // #ifdef H5
    let encoder = new TextEncoder();
    let buffer = encoder.encode(str || '');
    // #endif
    return new Uint8Array(buffer);
}

const decodeGBK = (bytes) => {
    // #ifdef APP-PLUS
    let buffer = Buffer.from(bytes);
    return iconv.decode(buffer, 'gbk');
    // #endif
    // #ifdef H5
    let decoder = new TextDecoder();
    return decoder.decode(bytes)
    // #endif
}

export {
    encodeGBK,
    decodeGBK
}