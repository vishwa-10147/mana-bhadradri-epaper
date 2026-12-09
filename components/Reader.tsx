"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { TransformWrapper, TransformComponent } from "react-zoom-pan-pinch";
import ReactCrop, { type PercentCrop } from "react-image-crop";
import type { Issue } from "@/lib/issues";
import ShareButtons from "./ShareButtons";


export default function Reader({ issue, page }: { issue: Issue; page: number }) {
  const { edition, date, pages } = issue;
  const router = useRouter();
  const href = (p: number) => `/${edition}/${date}/${p}`;
  const [clipping, setClipping] = useState(false);
  const [crop, setCrop] = useState<PercentCrop>();
  const [clipUrl, setClipUrl] = useState<string>();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (clipping || (e.target as HTMLElement).closest("input,select,textarea")) return;
      if (e.key === "ArrowLeft" && page > 1) router.push(href(page - 1));
      if (e.key === "ArrowRight" && page < pages.length) router.push(href(page + 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  useEffect(() => {
    setClipping(false);
    setCrop(undefined);
    setClipUrl(undefined);
  }, [page]);

  function makeClip() {
    if (!crop?.width || !crop.height) return;
    const { w, h } = pages[page - 1];
    const box = [crop.x / 100 * w, crop.y / 100 * h, crop.width / 100 * w, crop.height / 100 * h].map(Math.round).join(",");
    setClipUrl(`${location.origin}/clip/${edition}/${date}/${page}/${box}`);
  }

  const src = pages[page - 1].img;
  return (
    <div className="reader">
      <nav className="thumbs" aria-label="పేజీలు">
        {pages.map((pg, i) => (
          <Link key={i} href={href(i + 1)} className={i + 1 === page ? "on" : ""} aria-current={i + 1 === page ? "page" : undefined}>
            <img src={pg.thumb} alt={`పేజీ ${i + 1}`} loading="lazy" />
            <span>{i + 1}</span>
          </Link>
        ))}
      </nav>

      <section className="viewer">
        <TransformWrapper key={src} minScale={1} maxScale={6} doubleClick={{ mode: "toggle", step: 1.5 }} disabled={clipping}>
          {({ zoomIn, zoomOut, resetTransform }) => (
            <>
              <div className="toolbar">
                <Link className={`btn ${page === 1 ? "off" : ""}`} href={href(Math.max(1, page - 1))} aria-label="ముందు పేజీ">‹</Link>
                <span className="pageno">{page} / {pages.length}</span>
                <Link className={`btn ${page === pages.length ? "off" : ""}`} href={href(Math.min(pages.length, page + 1))} aria-label="తర్వాతి పేజీ">›</Link>
                <span className="gap" />
                {!clipping && (
                  <>
                    <button className="btn" onClick={() => zoomOut()} aria-label="చిన్నది చేయి">−</button>
                    <button className="btn" onClick={() => zoomIn()} aria-label="పెద్దది చేయి">+</button>
                    <button className="btn" onClick={() => resetTransform()}>పూర్తి పేజీ</button>
                  </>
                )}
                <button className={`btn ${clipping ? "primary" : ""}`} onClick={() => { resetTransform(0); setClipping(!clipping); setClipUrl(undefined); }}>
                  {clipping ? "రద్దు" : "క్లిప్"}
                </button>
                <a className="btn" href={`/api/pdf/${edition}/${date}`} title="PDF డౌన్‌లోడ్">PDF ⬇</a>
              </div>

              {clipping ? (
                <div className="stage">
                  <p className="hint">వార్త చుట్టూ బాక్స్ గీసి, &quot;క్లిప్ చేయండి&quot; నొక్కండి.</p>
                  <ReactCrop crop={crop} onChange={(_, pc) => setCrop(pc)} minWidth={30} minHeight={30}>
                    <img src={src} alt={`Page ${page}`} />
                  </ReactCrop>
                  <button className="btn primary create" disabled={!crop?.width} onClick={makeClip}>క్లిప్ చేయండి</button>
                </div>
              ) : (
                <TransformComponent wrapperClass="zoom" contentClass="page">
                  <img src={src} alt={`Page ${page}`} />
                </TransformComponent>
              )}
            </>
          )}
        </TransformWrapper>
      </section>

      {clipUrl && (
        <div className="dialog" role="dialog" aria-label="మీ క్లిప్">
          <div className="card">
            <img src={clipUrl.replace("/clip/", "/api/clip/")} alt="క్లిప్ చేసిన వార్త" />
            <input readOnly value={clipUrl} onFocus={(e) => e.target.select()} />
            <ShareButtons url={clipUrl} text="ఈ వార్త చదవండి" />
            <div className="row">
              <a className="btn" href={clipUrl} target="_blank" rel="noopener">క్లిప్ తెరవండి</a>
              <button className="btn" onClick={() => setClipUrl(undefined)}>మూసివేయి</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
