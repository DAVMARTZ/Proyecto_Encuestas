const MAX_OPEN_ANSWERS = 30;
const MAX_OPEN_ANSWER_CHARACTERS = 300;
const EMAIL_PATTERN = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;
const PHONE_PATTERN =
  /(?<!\w)(?:\+\d{1,3}[\s().-]?)?(?:\(?\d{2,4}\)?[\s.-]?)\d{3,4}[\s.-]?\d{3,4}(?!\w)/g;

export function sanitizeFreeText(text: string): string {
  return text.replace(EMAIL_PATTERN, "[CORREO]").replace(PHONE_PATTERN, "[TELÉFONO]");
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
