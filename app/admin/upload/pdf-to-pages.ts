import * as pdfjs from "pdfjs-dist";

pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();

const FULL_WIDTH = 2000;
const THUMB_WIDTH = 200;
const QUALITY = 0.85;

const toWebp = (canvas: HTMLCanvasElement) =>
  new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not encode page image"))), "image/webp", QUALITY),
  );

// Renders each PDF page in the browser to a ~2000px WebP plus a ~200px thumbnail, one page at a time.
export async function* pdfToPages(file: File) {
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  const pdf = await task.promise;
  try {
    for (let pageNo = 1; pageNo <= pdf.numPages; pageNo++) {
      const page = await pdf.getPage(pageNo);
      const base = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({ scale: FULL_WIDTH / base.width });

      const canvas = document.createElement("canvas");
      canvas.width = Math.round(viewport.width);
      canvas.height = Math.round(viewport.height);
      await page.render({ canvas, viewport, background: "#fff" }).promise;

      const thumbCanvas = document.createElement("canvas");
      thumbCanvas.width = THUMB_WIDTH;
      thumbCanvas.height = Math.round((canvas.height * THUMB_WIDTH) / canvas.width);
      thumbCanvas.getContext("2d")!.drawImage(canvas, 0, 0, thumbCanvas.width, thumbCanvas.height);

      yield {
        pageNo,
        total: pdf.numPages,
        width: canvas.width,
        height: canvas.height,
        image: await toWebp(canvas),
        thumb: await toWebp(thumbCanvas),
      };
      page.cleanup();
    }
  } finally {
    await task.destroy();
  }
}
