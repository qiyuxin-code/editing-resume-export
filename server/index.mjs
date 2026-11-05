import express from 'express';
import multer from 'multer';
import { Worker } from 'node:worker_threads';
import { parseResumeText } from '../src/lib/importResume.ts';

const app = express();
app.disable('x-powered-by');
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024, files: 1, fields: 0, parts: 1 } });
let active = 0;

app.get('/api/resume/import/health', (_req, res) => res.json({ ok: true }));
app.post('/api/resume/import', (req, res, next) => {
  if (active >= 2) return res.status(429).json({ error: '解析服务繁忙，请稍后重试。' });
  active++;
  let released = false;
  const release = () => { if (!released) { active--; released = true; } };
  res.once('close', release);
  upload.single('file')(req, res, (error) => error ? next(error) : next());
}, (req, res) => {
  const file = req.file;
  if (!file) return res.status(400).json({ error: '请选择 PDF 或 DOCX 文件。' });
  const filename = Buffer.from(file.originalname, 'latin1').toString('utf8');
  const extension = file.originalname.split('.').pop()?.toLowerCase();
  if (!['pdf', 'docx'].includes(extension)) return res.status(415).json({ error: '首版只支持 PDF、DOCX；DOC 和扫描件请先转换。' });
  const worker = new Worker(new URL('./extract-worker.mjs', import.meta.url), { workerData: { buffer: file.buffer, extension }, resourceLimits: { maxOldGenerationSizeMb: 256 } });
  const timer = setTimeout(() => { if (!res.destroyed && !res.writableEnded) res.status(408).json({ error: '文件解析超时，请精简后重试。' }); worker.terminate(); }, 30000);
  res.once('close', () => { clearTimeout(timer); worker.terminate(); });
  worker.once('message', (result) => {
    if (res.destroyed || res.writableEnded) return;
    if (result.error) return res.status(422).json({ error: result.error });
    const parsed = parseResumeText(result.text, filename);
    parsed.warnings.push(...result.warnings);
    res.json(parsed);
  });
  worker.once('error', () => { if (!res.destroyed && !res.writableEnded) res.status(422).json({ error: '文件解析失败，请重新导出 PDF 或 DOCX。' }); });
  worker.once('exit', () => { if (!res.destroyed && !res.writableEnded) res.status(422).json({ error: '解析进程中断，请精简文件后重试。' }); });
});
app.use((error, _req, res, _next) => {
  res.status(400).json({ error: error.code === 'LIMIT_FILE_SIZE' ? '文件超过 10 MB，请精简后导入。' : '上传格式无效，请重新选择一个 PDF 或 DOCX 文件。' });
});
const port = Number(process.env.IMPORT_PORT || 3081);
const host = process.env.IMPORT_HOST || '127.0.0.1';
const server = app.listen(port, host, () => console.log(`Resume import API: http://${host}:${server.address().port}`));
server.on('error', (error) => { console.error(`Import API failed to listen: ${error.code}`); process.exitCode = 1; });
server.requestTimeout = 45000;
server.headersTimeout = 15000;
