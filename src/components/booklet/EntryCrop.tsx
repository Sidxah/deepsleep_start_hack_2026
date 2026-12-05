import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useT } from "@/i18n/ui";
import type { BookletLine } from "@/lib/contracts";

export function EntryCrop({ line, images }: { line: BookletLine; images: string[] }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [size, setSize] = useState({ w: 600, h: 900 });
  const [failed, setFailed] = useState(false);
  const src = images[line.imageIndex];
  const box = line.bbox;
  if (!src || !box || box.w <= 0 || box.h <= 0 || failed) return <span className="text-sm text-muted-foreground">{t("booklet.noCrop")}</span>;
  const crop = <svg viewBox={`${box.x * size.w} ${box.y * size.h} ${box.w * size.w} ${box.h * size.h}`} className="block h-auto w-full" role="img" aria-label={t("booklet.col.crop")}><image href={src} width={size.w} height={size.h} /></svg>;
  return <>
    <img src={src} alt="" className="hidden" onError={() => setFailed(true)} onLoad={(event) => setSize({ w: event.currentTarget.naturalWidth, h: event.currentTarget.naturalHeight })} />
    <Button variant="outline" className="h-auto min-h-11 w-full overflow-hidden p-1" aria-label={t("booklet.enlarge", { id: line.id })} onClick={() => setOpen(true)}>{crop}</Button>
    <Dialog open={open} onOpenChange={setOpen}><DialogContent aria-describedby={undefined} className="max-w-3xl"><DialogTitle>{t("booklet.col.crop")} · <span className="font-mono">{line.id}</span></DialogTitle>{crop}</DialogContent></Dialog>
  </>;
}