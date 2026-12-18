import { Info } from "lucide-react";
import React from "react";

interface TiptapMark {
  type: string;
  attrs?: Record<string, unknown>;
}

export interface TiptapNode {
  type: string;
  attrs?: Record<string, unknown>;
  content?: TiptapNode[];
  marks?: TiptapMark[];
  text?: string;
}

function renderTextWithMarks(text: string, marks?: TiptapMark[], key?: number) {
  let element: React.ReactNode = text;

  if (!marks || marks.length === 0) {
    return <React.Fragment key={key}>{element}</React.Fragment>;
  }

  for (const mark of marks) {
    if (mark.type === "bold") {
      element = <strong className="font-semibold text-[#0F172A]">{element}</strong>;
    } else if (mark.type === "italic") {
      element = <em className="italic">{element}</em>;
    } else if (mark.type === "code") {
      element = (
        <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-sm text-[#1D4ED8]">
          {element}
        </code>
      );
    } else if (mark.type === "link") {
      const href = typeof mark.attrs?.href === "string" ? mark.attrs.href : "#";
      const safeHref =
        href.startsWith("http://") ||
        href.startsWith("https://") ||
        href.startsWith("/")
          ? href
          : "#";
      element = (
        <a
          href={safeHref}
          target={safeHref.startsWith("http") ? "_blank" : undefined}
          rel={safeHref.startsWith("http") ? "noopener noreferrer" : undefined}
          className="text-[#2563EB] underline underline-offset-2 hover:text-[#1D4ED8]"
        >
          {element}
        </a>
      );
    }
  }

  return <React.Fragment key={key}>{element}</React.Fragment>;
}

function renderNode(node: TiptapNode, index: number): React.ReactNode {
  const children = node.content?.map((child, i) => renderNode(child, i));

  switch (node.type) {
    case "doc":
      return <>{children}</>;
    case "text":
      return renderTextWithMarks(node.text || "", node.marks, index);
    case "hardBreak":
      return <br key={index} />;
    case "paragraph":
      return <p key={index}>{children && children.length > 0 ? children : "\u00A0"}</p>;
    case "heading": {
      const level = Number(node.attrs?.level || 2);
      if (level === 3) {
        return <h3 key={index}>{children}</h3>;
      }
      return <h2 key={index}>{children}</h2>;
    }
    case "bulletList":
      return <ul key={index}>{children}</ul>;
    case "orderedList":
      return <ol key={index}>{children}</ol>;
    case "listItem":
      return <li key={index}>{children}</li>;
    case "blockquote":
      return <blockquote key={index}>{children}</blockquote>;
    case "horizontalRule":
      return <hr key={index} />;
    case "aicapCallout":
      return (
        <div key={index} className="aicap-callout flex gap-3">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#2563EB]" />
          <div className="min-w-0 flex-1 [&>p:last-child]:mb-0">{children}</div>
        </div>
      );
    case "image": {
      const src = typeof node.attrs?.src === "string" ? node.attrs.src : "";
      const alt = typeof node.attrs?.alt === "string" ? node.attrs.alt : "Imagen de lección";
      if (!src) return null;
      return (
        <figure key={index} className="my-5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt={alt}
            className="max-h-[480px] w-auto rounded-xl border border-slate-200 object-contain"
          />
          {alt && alt !== "Imagen de lección" && (
            <figcaption className="mt-1.5 text-xs text-[#64748B]">
              {alt}
            </figcaption>
          )}
        </figure>
      );
    }
    case "table":
      return (
        <div key={index} className="overflow-x-auto">
          <table>
            <tbody>{children}</tbody>
          </table>
        </div>
      );
    case "tableRow":
      return <tr key={index}>{children}</tr>;
    case "tableHeader":
      return <th key={index}>{children}</th>;
    case "tableCell":
      return <td key={index}>{children}</td>;
    default:
      return <div key={index}>{children}</div>;
  }
}

export function TiptapRenderer({ content }: { content: unknown }) {
  if (!content || typeof content !== "object") {
    return (
      <p className="text-[#64748B]">Esta lección aún no tiene contenido redactado.</p>
    );
  }

  const doc = content as TiptapNode;
  return <div className="aicap-prose">{renderNode(doc, 0)}</div>;
}
