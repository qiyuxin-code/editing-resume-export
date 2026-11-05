import type { ResumeImportResult } from "../../../src/lib/importResume";

const base = (import.meta.env.VITE_IMPORT_API_URL || "").replace(/\/$/, "");
const endpoint = `${base}/api/resume/import`;

export async function chooseAndImport(): Promise<ResumeImportResult> {
  // #ifdef MP-WEIXIN
  if (!base) throw new Error("请先配置 VITE_IMPORT_API_URL，微信端需要可访问的解析服务地址。");
  return new Promise((resolve, reject) => {
    uni.chooseMessageFile({
      count: 1, type: "file", extension: ["pdf", "docx"],
      success: (selection) => {
        const file = selection.tempFiles[0];
        if (file.size > 10 * 1024 * 1024) { reject(new Error("文件超过 10 MB。")); return; }
        uni.uploadFile({
          url: endpoint, filePath: file.path, name: "file", timeout: 45000,
          success: (response) => {
            try {
              const result = JSON.parse(response.data);
              if (response.statusCode !== 200 || !result.data) throw new Error(result.error || "解析失败，请重试。");
              resolve(result);
            } catch (error) { reject(error); }
          }, fail: () => reject(new Error("解析服务连接失败，请检查网络与上传域名配置。")),
        });
      }, fail: () => reject(new Error("已取消选择文件。")),
    });
  });
  // #endif
  // #ifdef H5
  return new Promise((resolve, reject) => {
    const input = document.createElement("input"); input.type = "file"; input.accept = ".pdf,.docx";
    input.addEventListener("cancel", () => reject(new Error("已取消选择文件。")));
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) { reject(new Error("已取消选择文件。")); return; }
      if (file.size > 10 * 1024 * 1024) { reject(new Error("文件超过 10 MB。")); return; }
      const controller = new AbortController(); const timer = setTimeout(() => controller.abort(), 45000);
      try {
        const body = new FormData(); body.append("file", file);
        const response = await fetch(endpoint, { method: "POST", body, signal: controller.signal });
        const payload = await response.json();
        if (!response.ok || !payload.data) throw new Error(payload.error || "解析失败。");
        resolve(payload);
      } catch (error) { reject(error); } finally { clearTimeout(timer); }
    };
    input.click();
  });
  // #endif
}
