import type { Project } from "./projects";
import type { ReleaseMeta } from "./release";
import { releaseContents } from "./release-contents";
import { supabase } from "@/integrations/supabase/client";
export function packageFilename(title: string) { return `${title.replace(/[^a-zA-Z0-9_-]+/g, "-").slice(0,80) || "memory-song"}-release.zip`; }
export async function buildReleasePackage(p: Project, r: ReleaseMeta) {
  const { default: JSZip } = await import("jszip");
  const zip = new JSZip();
  const { assets, texts } = releaseContents(p, r);
  for (const asset of assets) {
    const { data, error } = await supabase.storage.from(asset.bucket).download(asset.path);
    if (error || !data) throw new Error(`Couldn't download ${asset.name}. Retry preparing the package.`);
    zip.file(asset.name, await data.arrayBuffer());
  }
  for (const [name, text] of Object.entries(texts)) zip.file(name, text);
  return zip.generateAsync({ type: "blob", compression: "STORE" });
}
export async function deliverReleasePackage(blob: Blob, name: string) {
  const file = new File([blob], name, { type: "application/zip" });
  if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: name }); return true; }
    catch (e) { if ((e as DOMException).name === "AbortError") return false; }
  }
  const url = URL.createObjectURL(blob), a = document.createElement("a");
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  return true;
}