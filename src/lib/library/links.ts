import type { ResourceType } from "@/lib/library/types";

// ============================================================================
// URL classification — detects what kind of link a student pasted so the
// library can render the right card (YouTube video, GitHub repo, Drive file,
// plain website, etc.).
// ============================================================================

export interface DetectedLink {
  resourceType: ResourceType;
  sourceName: string | null;
  title: string | null;
}

function hostnameOf(url: string): string | null {
  try {
    return new URL(url).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return null;
  }
}

export function detectLink(url: string): DetectedLink {
  const trimmed = url.trim();
  const host = hostnameOf(trimmed);

  if (!host) {
    return { resourceType: "link", sourceName: null, title: null };
  }

  if (host === "youtube.com" || host === "youtu.be" || host === "m.youtube.com") {
    return { resourceType: "youtube", sourceName: "YouTube", title: null };
  }

  if (host === "github.com") {
    return {
      resourceType: "github",
      sourceName: "GitHub",
      title: null,
    };
  }

  if (host === "drive.google.com" || host.endsWith(".google.com")) {
    return {
      resourceType: "drive",
      sourceName: "Google Drive",
      title: null,
    };
  }

  if (
    host.endsWith(".youtube.com") ||
    host === "twitch.tv" ||
    host === "vimeo.com"
  ) {
    return { resourceType: "video", sourceName: host, title: null };
  }

  if (host === "soundcloud.com" || host === "spotify.com" || host === "spotify.link") {
    return { resourceType: "audio", sourceName: host, title: null };
  }

  return {
    resourceType: "link",
    sourceName: host,
    title: null,
  };
}

/** Coerce a raw resource type string into a valid ResourceType. */
export function normalizeResourceType(raw: string | null | undefined): ResourceType {
  const known: ResourceType[] = [
    "pdf",
    "ppt",
    "docx",
    "txt",
    "image",
    "video",
    "audio",
    "link",
    "github",
    "drive",
    "youtube",
    "zip",
    "code",
  ];
  if (raw && (known as string[]).includes(raw)) return raw as ResourceType;
  return "link";
}

/** Map a mime type + file extension to a ResourceType. */
export function resourceTypeFromFile(fileName: string, mimeType: string | null): ResourceType {
  const ext = fileName.toLowerCase().split(".").pop() ?? "";
  const mime = (mimeType ?? "").toLowerCase();

  if (mime === "application/pdf" || ext === "pdf") return "pdf";
  if (
    mime.includes("powerpoint") ||
    mime.includes("presentation") ||
    ["ppt", "pptx", "odp"].includes(ext)
  ) {
    return "ppt";
  }
  if (
    mime.includes("word") ||
    mime.includes("document") ||
    ["doc", "docx", "odt", "rtf"].includes(ext)
  ) {
    return "docx";
  }
  if (["txt", "md", "markdown", "text"].includes(ext) || mime.startsWith("text/")) {
    return "txt";
  }
  if (mime.startsWith("image/") || ["jpg", "jpeg", "png", "gif", "webp", "svg", "bmp"].includes(ext)) {
    return "image";
  }
  if (mime.startsWith("video/") || ["mp4", "mov", "avi", "mkv", "webm"].includes(ext)) {
    return "video";
  }
  if (mime.startsWith("audio/") || ["mp3", "wav", "ogg", "m4a", "flac"].includes(ext)) {
    return "audio";
  }
  if (["zip", "rar", "7z", "tar", "gz"].includes(ext)) {
    return "zip";
  }
  if (
    ["js", "ts", "py", "java", "c", "cpp", "go", "rs", "html", "css", "sql", "sh", "ipynb", "cs", "php", "rb"].includes(ext)
  ) {
    return "code";
  }
  return "link";
}
