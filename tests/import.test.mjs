import { test, after, before } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { jsPDF } from 'jspdf';
import { parseResumeText, htmlToText } from '../src/lib/importResume.ts';

let child, base;
before(async () => {
  child = spawn(process.execPath, ['--experimental-strip-types', 'server/index.mjs'], { env: { ...process.env, IMPORT_PORT: '0' }, stdio: ['ignore', 'pipe', 'pipe'] });
  base = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Server startup timeout')), 10000);
    child.stdout.on('data', (data) => { const match = data.toString().match(/http:\/\/127\.0\.0\.1:\d+/); if (match) { clearTimeout(timer); resolve(match[0]); } });
    child.once('exit', (code) => { clearTimeout(timer); reject(new Error(`Import server exited: ${code}`)); });
    child.stderr.on('data', (data) => { if (data.toString().includes('failed to listen')) { clearTimeout(timer); reject(new Error(data.toString())); } });
  });
});
after(async () => { if (child && child.exitCode === null) { child.kill(); await once(child, 'exit'); } });

async function upload(buffer, filename) {
  const form = new FormData(); form.append('file', new Blob([buffer]), filename);
  const response = await fetch(`${base}/api/resume/import`, { method: 'POST', body: form });
  return { status: response.status, body: await response.json() };
}

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const value of buffer) { crc ^= value; for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0); }
  return (crc ^ 0xffffffff) >>> 0;
}
function zip(entries) {
  const files = [], directories = []; let offset = 0;
  for (const [filename, content] of Object.entries(entries)) {
    const name = Buffer.from(filename), data = Buffer.from(content), checksum = crc32(data);
    const header = Buffer.alloc(30); header.writeUInt32LE(0x04034b50); header.writeUInt16LE(20, 4); header.writeUInt32LE(checksum, 14); header.writeUInt32LE(data.length, 18); header.writeUInt32LE(data.length, 22); header.writeUInt16LE(name.length, 26);
    const directory = Buffer.alloc(46); directory.writeUInt32LE(0x02014b50); directory.writeUInt16LE(20, 4); directory.writeUInt16LE(20, 6); directory.writeUInt32LE(checksum, 16); directory.writeUInt32LE(data.length, 20); directory.writeUInt32LE(data.length, 24); directory.writeUInt16LE(name.length, 28); directory.writeUInt32LE(offset, 42);
    files.push(header, name, data); directories.push(directory, name); offset += header.length + name.length + data.length;
  }
  const central = Buffer.concat(directories), end = Buffer.alloc(22); end.writeUInt32LE(0x06054b50); end.writeUInt16LE(Object.keys(entries).length, 8); end.writeUInt16LE(Object.keys(entries).length, 10); end.writeUInt32LE(central.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...files, central, end]);
}
export function docxFixture() {
  const lines = ['姓名：李四', '电话：13900139000', '邮箱：lisi@example.com', '工作经历', '2021.01-2024.06 | 示例公司 | 软件工程师', '负责业务开发，提升稳定性。', '项目经历', '2023.01-2024.01 | 示例项目 | 开发', '实现订单管理。', '教育经历', '2017.09-2021.06 | 示例大学 | 计算机科学 | 本科', '专业技能', 'TypeScript / Vue'];
  return zip({
    '[Content_Types].xml': '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
    '_rels/.rels': '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
    'word/document.xml': `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${lines.map((line) => `<w:p><w:r><w:t>${line}</w:t></w:r></w:p>`).join('')}</w:body></w:document>`,
  });
}

test('Chinese resume maps fields, dates and safe content without losing unknown text', () => {
  const parsed = parseResumeText('姓名：李四\n电话：13900139000\n邮箱：lisi@example.com\nGitHub：测试\n工作经历\n2021.01-2024.06 | 示例公司 | 软件工程师\n<script>alert(1)</script>\n2024.07-至今 | 第二公司 | 高级工程师\n负责开发\n教育背景\n2017.09-2021.06 | 示例大学 | 计算机 | 本科');
  assert.equal(parsed.data.profile.name, '李四'); assert.equal(parsed.data.profile.phone, '13900139000');
  assert.equal(parsed.data.works.length, 2); assert.equal(parsed.data.works[1].end, '至今');
  assert.equal(parsed.data.edus[0].school, '示例大学');
  assert.match(parsed.data.works[0].html, /&lt;script&gt;/); assert.doesNotMatch(parsed.data.works[0].html, /<script>/);
  assert.match(parsed.data.sections.find((section) => section.kind === 'custom').html, /GitHub/);
});
test('Missing headings preserve body and repeated skills do not duplicate modules', () => {
  const plain = parseResumeText('姓名：李四\n未识别的经历描述\n保留全部要点');
  assert.match(htmlToText(plain.data.sections.find((section) => section.kind === 'custom').html), /保留全部要点/);
  const repeated = parseResumeText('姓名：李四\n专业技能\nVue\n专业技能\nJava');
  assert.equal(repeated.data.skills.length, 2); assert.equal(repeated.data.sections.filter((section) => section.kind === 'skills').length, 1);
});
test('A date below company header stays in one experience', () => {
  const result = parseResumeText('姓名：李四\n工作经历\n某公司 | 开发\n2021.01-2024.06\n负责业务开发');
  assert.equal(result.data.works.length, 1); assert.equal(result.data.works[0].title, '某公司'); assert.equal(result.data.works[0].start, '2021-01');
});
test('Real DOCX upload returns editable Chinese resume', async () => {
  const result = await upload(docxFixture(), '测试简历.docx');
  assert.equal(result.status, 200, JSON.stringify(result.body));
  assert.equal(result.body.filename, '测试简历.docx'); assert.equal(result.body.data.profile.name, '李四');
  assert.equal(result.body.data.works.length, 1); assert.equal(result.body.data.projects.length, 1); assert.equal(result.body.data.edus.length, 1);
});
test('Real text PDF extracts work and education', async () => {
  const pdf = new jsPDF(); pdf.text(['Name: Jane Doe', 'Email: jane@example.com', 'Work Experience', '2020.01-2024.02 | Acme | Engineer', 'Built reliable services.', 'Education', '2016.09-2020.06 | Example University | Computing'], 20, 20);
  const result = await upload(Buffer.from(pdf.output('arraybuffer')), 'resume.pdf');
  assert.equal(result.status, 200, JSON.stringify(result.body)); assert.equal(result.body.data.profile.name, 'Jane Doe'); assert.equal(result.body.data.works[0].title, 'Acme'); assert.equal(result.body.data.edus.length, 1);
});
test('Mixed PDF preserves text and warns about the empty scan page', async () => {
  const pdf = new jsPDF(); pdf.text('Name: Jane Doe\nSkills\nJavaScript developer', 20, 20); pdf.addPage();
  const result = await upload(Buffer.from(pdf.output('arraybuffer')), 'mixed.pdf');
  assert.equal(result.status, 200); assert.ok(result.body.warnings.some((warning) => warning.includes('第 2 页')));
});
test('Unsupported, corrupt, scan, long and large files give actionable errors', async () => {
  assert.equal((await upload(Buffer.from('test'), 'resume.doc')).status, 415);
  assert.equal((await upload(Buffer.from('not a PDF'), 'resume.pdf')).status, 422);
  assert.equal((await upload(Buffer.from('not a zip'), 'resume.docx')).status, 422);
  const blank = new jsPDF(); assert.equal((await upload(Buffer.from(blank.output('arraybuffer')), 'scan.pdf')).status, 422);
  const encrypted = new jsPDF({ encryption: { userPassword: 'secret', ownerPassword: 'owner' } }); encrypted.text('Name: Jane Doe', 20, 20);
  const password = await upload(Buffer.from(encrypted.output('arraybuffer')), 'encrypted.pdf'); assert.equal(password.status, 422); assert.match(password.body.error, /加密/);
  const long = new jsPDF(); for (let page = 1; page < 31; page++) long.addPage(); assert.equal((await upload(Buffer.from(long.output('arraybuffer')), 'long.pdf')).status, 422);
  const large = await upload(Buffer.alloc(10 * 1024 * 1024 + 1), 'large.pdf'); assert.equal(large.status, 400); assert.match(large.body.error, /10 MB/);
});
