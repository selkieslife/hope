/**
 * A deliberately tiny frontmatter + section parser.
 *
 * Stories and country pages are Markdown files so that they get version
 * history and so the content agents can draft them, but adding a YAML
 * dependency for six keys and a list is not worth it. This handles exactly
 * the subset the content model uses:
 *
 *   key: value
 *   key:
 *     - list item
 *     - list item
 *
 * No nesting, no anchors, no multi-line scalars. If a story needs more than
 * this, the story is doing too much.
 */

export interface ParsedFile {
  data: Record<string, string | string[]>;
  /** Everything after the closing ---, trimmed. */
  body: string;
}

export function parseFrontmatter(raw: string): ParsedFile {
  const text = raw.replace(/^﻿/, '').replace(/\r\n/g, '\n');
  const match = /^---\n([\s\S]*?)\n---\n?/.exec(text);
  if (!match) return { data: {}, body: text.trim() };

  const data: Record<string, string | string[]> = {};
  let currentListKey: string | null = null;

  for (const line of match[1].split('\n')) {
    if (!line.trim()) continue;

    const listItem = /^\s+-\s+(.*)$/.exec(line);
    if (listItem && currentListKey) {
      (data[currentListKey] as string[]).push(unquote(listItem[1]));
      continue;
    }

    const pair = /^([A-Za-z0-9_-]+):\s*(.*)$/.exec(line);
    if (!pair) continue;

    const [, key, rawValue] = pair;
    if (rawValue === '') {
      // Could open a list, or just be an empty value. Start a list; if no
      // items follow, collapse it to '' below.
      data[key] = [];
      currentListKey = key;
    } else {
      data[key] = unquote(rawValue);
      currentListKey = null;
    }
  }

  // An empty "list" that never got items was really an empty string value.
  for (const [key, value] of Object.entries(data)) {
    if (Array.isArray(value) && value.length === 0) data[key] = '';
  }

  return { data, body: text.slice(match[0].length).trim() };
}

function unquote(value: string): string {
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

export interface Section {
  heading: string;
  body: string;
}

/** Split a Markdown body on `## ` headings. Text before the first is dropped. */
export function splitSections(body: string): Section[] {
  const out: Section[] = [];
  const parts = body.split(/^##\s+/m);
  for (const part of parts.slice(1)) {
    const newline = part.indexOf('\n');
    if (newline === -1) {
      out.push({ heading: part.trim(), body: '' });
    } else {
      out.push({
        heading: part.slice(0, newline).trim(),
        body: part.slice(newline + 1).trim(),
      });
    }
  }
  return out;
}

/** Paragraphs, for rendering without a Markdown renderer. */
export function paragraphs(body: string): string[] {
  return body
    .split(/\n{2,}/)
    .map((p) => p.replace(/\n/g, ' ').trim())
    .filter(Boolean);
}

export function asString(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value.join(', ');
  return value ?? '';
}

export function asList(value: string | string[] | undefined): string[] {
  if (Array.isArray(value)) return value;
  if (!value) return [];
  return value
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}
