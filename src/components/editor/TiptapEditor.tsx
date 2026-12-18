"use client";

import Image from "@tiptap/extension-image";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import { Table } from "@tiptap/extension-table";
import { TableCell } from "@tiptap/extension-table-cell";
import { TableHeader } from "@tiptap/extension-table-header";
import { TableRow } from "@tiptap/extension-table-row";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import {
  Bold,
  Code,
  Eye,
  Heading2,
  Heading3,
  ImagePlus,
  Info,
  Italic,
  Link2,
  List,
  ListOrdered,
  Minus,
  Pencil,
  Quote,
  Table as TableIcon,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  ImageAspectSelector,
  type ImageAspectOption,
} from "@/components/ui/ImageAspectSelector";
import { CalloutExtension } from "./CalloutExtension";
import { TiptapRenderer } from "./TiptapRenderer";

interface TiptapEditorProps {
  value: Record<string, unknown>;
  onChange: (json: Record<string, unknown>) => void;
}

export function TiptapEditor({ value, onChange }: TiptapEditorProps) {
  const [mode, setMode] = useState<"edit" | "preview" | "json">("edit");
  const [jsonDraft, setJsonDraft] = useState(() =>
    JSON.stringify(value, null, 2)
  );
  const [jsonError, setJsonError] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [imageAspect, setImageAspect] = useState<ImageAspectOption>("original");
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
      }),
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          class: "text-[#2563EB] underline",
        },
      }),
      Image.configure({
        HTMLAttributes: {
          class: "rounded-xl border border-slate-200 max-h-[420px]",
        },
      }),
      Table.configure({ resizable: false }),
      TableRow,
      TableHeader,
      TableCell,
      CalloutExtension,
      Placeholder.configure({
        placeholder:
          "Redacta aquí el contenido de la lección. Usa encabezados, listas, tablas o bloques informativos...",
      }),
    ],
    content: value,
    editorProps: {
      attributes: {
        class:
          "aicap-prose min-h-[360px] max-w-none p-5 focus:outline-none bg-white rounded-b-xl",
      },
    },
    onUpdate: ({ editor: ed }) => {
      onChange(ed.getJSON() as Record<string, unknown>);
    },
  });

  useEffect(() => {
    if (!editor || !value) return;
    const currentStr = JSON.stringify(editor.getJSON());
    const nextStr = JSON.stringify(value);
    if (currentStr !== nextStr) {
      editor.commands.setContent(value, { emitUpdate: false });
    }
  }, [editor, value]);

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !editor) return;

    setUploadError(null);
    setUploadingImage(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("target", "lessons");
      formData.append("aspectRatio", imageAspect);

      const res = await fetch("/api/admin/uploads/image", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "No se pudo subir la imagen.");
      }

      editor.chain().focus().setImage({ src: data.url, alt: file.name }).run();
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : "Error al subir imagen."
      );
    } finally {
      setUploadingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function handleAddLink() {
    if (!editor) return;
    const prev = editor.getAttributes("link").href || "";
    const url = window.prompt("Ingresa la URL del enlace (https://...):", prev);
    if (url === null) return;
    if (url.trim() === "") {
      editor.chain().focus().unsetLink().run();
      return;
    }
    editor.chain().focus().setLink({ href: url.trim() }).run();
  }

  if (!editor) {
    return (
      <div className="h-[420px] animate-pulse rounded-xl border border-slate-200 bg-slate-50" />
    );
  }

  const btnClass = (active: boolean) =>
    `inline-flex h-8 w-8 items-center justify-center rounded-lg text-sm transition-colors ${
      active
        ? "bg-[#EFF6FF] text-[#2563EB] ring-1 ring-[#BAE6FD]"
        : "text-slate-600 hover:bg-slate-100 hover:text-[#0F172A]"
    }`;

  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-[#F8FAFC] px-3 py-2 rounded-t-xl">
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            title="Encabezado H2"
            onClick={() =>
              editor.chain().focus().toggleHeading({ level: 2 }).run()
            }
            className={btnClass(editor.isActive("heading", { level: 2 }))}
          >
            <Heading2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            title="Encabezado H3"
            onClick={() =>
              editor.chain().focus().toggleHeading({ level: 3 }).run()
            }
            className={btnClass(editor.isActive("heading", { level: 3 }))}
          >
            <Heading3 className="h-4 w-4" />
          </button>
          <span className="mx-1 h-5 w-px bg-slate-200" />
          <button
            type="button"
            title="Negrita"
            onClick={() => editor.chain().focus().toggleBold().run()}
            className={btnClass(editor.isActive("bold"))}
          >
            <Bold className="h-4 w-4" />
          </button>
          <button
            type="button"
            title="Cursiva"
            onClick={() => editor.chain().focus().toggleItalic().run()}
            className={btnClass(editor.isActive("italic"))}
          >
            <Italic className="h-4 w-4" />
          </button>
          <span className="mx-1 h-5 w-px bg-slate-200" />
          <button
            type="button"
            title="Lista desordenada"
            onClick={() => editor.chain().focus().toggleBulletList().run()}
            className={btnClass(editor.isActive("bulletList"))}
          >
            <List className="h-4 w-4" />
          </button>
          <button
            type="button"
            title="Lista ordenada"
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
            className={btnClass(editor.isActive("orderedList"))}
          >
            <ListOrdered className="h-4 w-4" />
          </button>
          <span className="mx-1 h-5 w-px bg-slate-200" />
          <button
            type="button"
            title="Enlace"
            onClick={handleAddLink}
            className={btnClass(editor.isActive("link"))}
          >
            <Link2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            title="Insertar imagen"
            disabled={uploadingImage}
            onClick={() => fileInputRef.current?.click()}
            className={btnClass(false)}
          >
            <ImagePlus className="h-4 w-4" />
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={handleImageUpload}
          />
          <ImageAspectSelector
            value={imageAspect}
            onChange={setImageAspect}
            compact
          />
          <button
            type="button"
            title="Cita"
            onClick={() => editor.chain().focus().toggleBlockquote().run()}
            className={btnClass(editor.isActive("blockquote"))}
          >
            <Quote className="h-4 w-4" />
          </button>
          <button
            type="button"
            title="Bloque de información"
            onClick={() =>
              editor.chain().focus().toggleWrap("aicapCallout").run()
            }
            className={btnClass(editor.isActive("aicapCallout"))}
          >
            <Info className="h-4 w-4" />
          </button>
          <button
            type="button"
            title="Insertar tabla 3x3"
            onClick={() =>
              editor
                .chain()
                .focus()
                .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
                .run()
            }
            className={btnClass(editor.isActive("table"))}
          >
            <TableIcon className="h-4 w-4" />
          </button>
          <button
            type="button"
            title="Separador horizontal"
            onClick={() => editor.chain().focus().setHorizontalRule().run()}
            className={btnClass(false)}
          >
            <Minus className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setJsonError(null);
              setMode("edit");
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
              mode === "edit"
                ? "bg-[#2563EB] text-white"
                : "bg-white text-[#0F172A] ring-1 ring-slate-200 hover:bg-slate-50"
            }`}
          >
            <Pencil className="h-3.5 w-3.5" /> Editar
          </button>
          <button
            type="button"
            onClick={() => {
              setJsonError(null);
              setMode("preview");
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
              mode === "preview"
                ? "bg-[#2563EB] text-white"
                : "bg-white text-[#0F172A] ring-1 ring-slate-200 hover:bg-slate-50"
            }`}
          >
            <Eye className="h-3.5 w-3.5" /> Previsualizar
          </button>
          <button
            type="button"
            onClick={() => {
              setJsonDraft(JSON.stringify(value, null, 2));
              setJsonError(null);
              setMode("json");
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
              mode === "json"
                ? "bg-[#2563EB] text-white"
                : "bg-white text-[#0F172A] ring-1 ring-slate-200 hover:bg-slate-50"
            }`}
          >
            <Code className="h-3.5 w-3.5" /> JSON
          </button>
        </div>
      </div>

      {uploadError && (
        <div className="border-b border-red-200 bg-red-50 px-4 py-2 text-xs text-red-700">
          {uploadError}
        </div>
      )}

      {jsonError && (
        <div className="border-b border-red-200 bg-red-50 px-4 py-2 text-xs text-red-700">
          {jsonError}
        </div>
      )}

      {mode === "preview" ? (
        <div className="min-h-[360px] rounded-b-xl bg-white p-6">
          <TiptapRenderer content={value} />
        </div>
      ) : mode === "json" ? (
        <div className="space-y-3 rounded-b-xl bg-slate-50 p-4">
          <textarea
            rows={14}
            value={jsonDraft}
            onChange={(e) => {
              setJsonDraft(e.target.value);
              try {
                const parsed = JSON.parse(e.target.value);
                setJsonError(null);
                onChange(parsed);
                editor.commands.setContent(parsed, { emitUpdate: false });
              } catch {
                setJsonError("JSON inválido: revisa comas, llaves o comillas.");
              }
            }}
            className="w-full rounded-xl border border-slate-200 bg-white p-3 font-mono text-xs text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
          />
        </div>
      ) : (
        <EditorContent editor={editor} />
      )}
    </div>
  );
}
