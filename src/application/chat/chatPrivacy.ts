const MAX_OPEN_ANSWERS = 30;
const MAX_OPEN_ANSWER_CHARACTERS = 300;
const EMAIL_PATTERN = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;
const PHONE_PATTERN =
  /(?<!\w)(?:\+\d{1,3}[\s().-]?)?(?:\(?\d{2,4}\)?[\s.-]?)\d{3,4}[\s.-]?\d{3,4}(?!\w)/g;
const LABELED_DOCUMENT_PATTERN =
  /\b(c\.?c\.?|c[eé]dula|documento|identificaci[oó]n)\s*(?:es\s+|n[°º.]?\s*|#\s*|:\s*)?\d{6,11}\b/gi;
const DOCUMENT_ID_PATTERN = /(?<!\w)\d{8,10}(?!\w)/g;
const CONTROL_CHARS_PATTERN = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
const PROMPT_DELIMITER_PATTERN = /<<<[^>]*>>>|<<<|>>>/g;

export function sanitizeFreeText(text: string): string {
  return text
    .replace(CONTROL_CHARS_PATTERN, "")
    .replace(PROMPT_DELIMITER_PATTERN, " ")
    .replace(EMAIL_PATTERN, "[CORREO]")
    .replace(LABELED_DOCUMENT_PATTERN, "$1 [DOCUMENTO]")
    .replace(PHONE_PATTERN, "[TELÉFONO]")
    .replace(DOCUMENT_ID_PATTERN, "[DOCUMENTO]");
}

function limitOpenAnswerLength(text: string): string {
  const characters = Array.from(text);
  if (characters.length <= MAX_OPEN_ANSWER_CHARACTERS) {
    return text;
  }
  return `${characters.slice(0, MAX_OPEN_ANSWER_CHARACTERS - 3).join("")}...`;
}

export function sanitizeOpenAnswers(answers: readonly string[]): string[] {
  const sanitized: string[] = [];

  for (const answer of answers) {
    const text = sanitizeFreeText(answer).trim();
    if (!text) {
      continue;
    }

    sanitized.push(limitOpenAnswerLength(text));
    if (sanitized.length === MAX_OPEN_ANSWERS) {
      break;
    }
  }

  return sanitized;
}
