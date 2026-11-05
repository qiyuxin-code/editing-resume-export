import { parentPort, workerData } from 'node:worker_threads';
import mammoth from 'mammoth';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { createRequire } from 'node:module';
import { dirname, join, sep } from 'node:path';
const pdfAssets = dirname(createRequire(import.meta.url).resolve('pdfjs-dist/package.json'));

function validateDocx(buffer) {
  // Inspect the ZIP central directory before decompression to bound expansion.
  let end = -1;
  for (let offset = buffer.length - 22; offset >= Math.max(0, buffer.length - 65557); offset--) {
    if (buffer.readUInt32LE(offset) === 0x06054b50) { end = offset; break; }
  }
  if (end < 0) throw new Error('DOCX 文件损坏，无法读取。');
  const count = buffer.readUInt16LE(end + 10);
  let offset = buffer.readUInt32LE(end + 16), total = 0, documentFound = false;
  if (count > 2000 || count === 65535) throw new Error('DOCX 结构过大，请精简文件。');
  for (let i = 0; i < count; i++) {
    if (offset + 46 > buffer.length || buffer.readUInt32LE(offset) !== 0x02014b50) throw new Error('DOCX 文件结构无效。');
    total += buffer.readUInt32LE(offset + 24);
    const size = buffer.readUInt16LE(offset + 28);
    const name = buffer.subarray(offset + 46, offset + 46 + size).toString();
    documentFound ||= name === 'word/document.xml';
    if (total > 30 * 1024 * 1024) throw new Error('DOCX 解压内容超过 30 MB，请精简文件。');
    offset += 46 + size + buffer.readUInt16LE(offset + 30) + buffer.readUInt16LE(offset + 32);
  }
  if (!documentFound) throw new Error('文件不是有效的 DOCX 简历。');
}

try {
  const buffer = Buffer.from(workerData.buffer);
  let text = '', warnings = [];
  if (workerData.extension === 'docx') {
    validateDocx(buffer);
    text = (await mammoth.extractRawText({ buffer })).value;
  } else {
    if (!buffer.subarray(0, 1024).includes(Buffer.from('%PDF-'))) throw new Error('文件不是有效的 PDF。');
    const loadingTask = getDocument({ data: new Uint8Array(buffer), isEvalSupported: false, useSystemFonts: false, cMapUrl: join(pdfAssets, 'cmaps') + sep, cMapPacked: true, standardFontDataUrl: join(pdfAssets, 'standard_fonts') + sep });
    const document = await loadingTask.promise;
    try {
      if (document.numPages > 30) throw new Error('PDF 超过 30 页，请仅导入简历部分。');
      for (let number = 1; number <= document.numPages; number++) {
        const page = await document.getPage(number);
        const { items } = await page.getTextContent();
        const rows = [];
        for (const item of items) {
          if (!('str' in item) || !item.str.trim()) continue;
          const y = item.transform[5], x = item.transform[4];
          let row = rows.find((entry) => Math.abs(entry.y - y) < 3);
          if (!row) { row = { y, items: [] }; rows.push(row); }
          row.items.push({ x, width: item.width, text: item.str });
        }
        const pageText = rows.sort((a, b) => b.y - a.y).map((row) => {
          const sorted = row.items.sort((a, b) => a.x - b.x);
          return sorted.map((item, index) => {
            const previous = sorted[index - 1];
            const gap = previous ? item.x - previous.x - previous.width : 0;
            return (previous && gap > 2 ? ' ' : '') + item.text;
          }).join('');
        }).join('\n');
        if (pageText.replace(/\s/g, '').length < 10) warnings.push(`第 ${number} 页未提取到足够文字，可能为扫描页；首版不支持 OCR。`);
        text += pageText + '\n\n';
      }
    } finally { await loadingTask.destroy(); }
  }
  if (text.trim().length < 10) throw new Error('未提取到可解析文字。扫描型 PDF 暂不支持，请上传文字型 PDF 或 DOCX。');
  if (text.length > 150000) throw new Error('文字内容过长，请只保留简历部分。');
  parentPort.postMessage({ text, warnings });
} catch (error) {
  const message = error?.name === 'PasswordException' ? 'PDF 已加密，请解密后重新导入。' : error?.message || '文件解析失败，请重新导出 PDF 或 DOCX。';
  parentPort.postMessage({ error: message });
}
