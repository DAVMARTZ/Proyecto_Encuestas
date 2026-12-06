import { readFileSync, statSync } from "node:fs";
import path from "node:path";

export interface ChatGuides {
  student: string;
  admin: string;
}

const MAX_GUIDE_BYTES = 64 * 1024;
const GUIDES_DIRECTORY = path.resolve(__dirname, "../../../docs/chatbot");

function loadGuide(fileName: string): string {
  const filePath = path.join(GUIDES_DIRECTORY, fileName);
  const fileStats = statSync(filePath);

  if (!fileStats.isFile()) {
    throw new Error(`La guía ${fileName} no es un archivo válido.`);
  }
  if (fileStats.size > MAX_GUIDE_BYTES) {
    throw new Error(`La guía ${fileName} supera el máximo permitido de 64 KB.`);
  }

  const content = readFileSync(filePath, "utf8").trim();
  if (!content) {
    throw new Error(`La guía ${fileName} está vacía.`);
  }
  return content;
}

export function loadChatGuides(): ChatGuides {
  return {
    student: loadGuide("guia-estudiante.md"),
    admin: loadGuide("guia-admin.md"),
  };
}
