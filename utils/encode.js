import iconv from 'iconv-lite';
import { Buffer } from 'buffer';

const encodeGBK = (str) => {
    const buffer = iconv.encode(str || '', 'gbk');
    return new Uint8Array(buffer);
}

const decodeGBK = (bytes) => {
    const buffer = Buffer.from(bytes)
    return iconv.decode(buffer, 'gbk');
}

export {
    encodeGBK,
    decodeGBK
}