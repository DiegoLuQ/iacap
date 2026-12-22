export interface GuideImageItem {
  url: string;
  caption?: string | null;
}

export type RawGuideImage = string | GuideImageItem;

export interface ResourceUsageGuide {
  toolName?: string | null;
  toolUrl?: string | null;
  summary?: string | null;
  promptExample?: string | null;
  steps?: string[] | null;
  images?: RawGuideImage[] | null;
}

export interface ResourceFileItem {
  id: string;
  filename: string;
  extension: string;
  fileSize: number;
  downloadUrl: string;
  inlineUrl?: string;
}

const IMAGE_EXTS = new Set(["jpg", "jpeg", "png", "webp"]);

export function buildResourceFiles(res: {
  id: string;
  title: string;
  extension: string;
  fileSize: number;
  originalFilename?: string | null;
  storagePath?: string | null;
  attachments?: Array<{
    id: string;
    originalFilename: string;
    extension: string;
    fileSize: number;
  }>;
}): ResourceFileItem[] {
  const list: ResourceFileItem[] = [];
  if (res.storagePath || (res.originalFilename && res.fileSize > 0)) {
    const ext = res.extension.toLowerCase();
    list.push({
      id: "primary",
      filename: res.originalFilename || `${res.title}.${res.extension}`,
      extension: res.extension,
      fileSize: res.fileSize,
      downloadUrl: `/api/files/${res.id}`,
      ...(IMAGE_EXTS.has(ext)
        ? { inlineUrl: `/api/files/${res.id}?inline=1` }
        : {}),
    });
  }
  if (Array.isArray(res.attachments)) {
    for (const att of res.attachments) {
      const ext = att.extension.toLowerCase();
      list.push({
        id: att.id,
        filename: att.originalFilename,
        extension: att.extension,
        fileSize: att.fileSize,
        downloadUrl: `/api/files/${res.id}?attachmentId=${att.id}`,
        ...(IMAGE_EXTS.has(ext)
          ? { inlineUrl: `/api/files/${res.id}?attachmentId=${att.id}&inline=1` }
          : {}),
      });
    }
  }
  return list;
}

export function normalizeGuideImages(images: unknown): GuideImageItem[] {
  if (!Array.isArray(images)) return [];
  return images
    .map((item): GuideImageItem | null => {
      if (typeof item === "string" && item.trim()) {
        return { url: item.trim(), caption: null };
      }
      if (
        item &&
        typeof item === "object" &&
        "url" in item &&
        typeof (item as GuideImageItem).url === "string" &&
        (item as GuideImageItem).url.trim()
      ) {
        const g = item as GuideImageItem;
        return {
          url: g.url.trim(),
          caption:
            typeof g.caption === "string" ? g.caption.trim() || null : null,
        };
      }
      return null;
    })
    .filter((x): x is GuideImageItem => x !== null);
}

function isSingleGuideNonEmpty(g: unknown): g is ResourceUsageGuide {
  if (!g || typeof g !== "object" || Array.isArray(g)) return false;
  const item = g as ResourceUsageGuide;
  return Boolean(
    item.toolName ||
      item.summary ||
      item.promptExample ||
      (Array.isArray(item.steps) && item.steps.length > 0) ||
      normalizeGuideImages(item.images).length > 0
  );
}

export function normalizeUsageGuides(guide: unknown): ResourceUsageGuide[] {
  if (Array.isArray(guide)) {
    return guide.filter(isSingleGuideNonEmpty);
  }
  if (isSingleGuideNonEmpty(guide)) {
    return [guide];
  }
  return [];
}

export function hasUsageGuideContent(guide: unknown): boolean {
  return normalizeUsageGuides(guide).length > 0;
}
