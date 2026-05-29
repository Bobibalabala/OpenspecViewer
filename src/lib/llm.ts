export async function translateMarkdown(
  content: string,
  sourceLang: string = 'auto',
  targetLang: string = 'zh',
  profileId?: string
): Promise<string> {
  const body: Record<string, unknown> = { content, sourceLang, targetLang };
  if (profileId) {
    body.profileId = profileId;
  }
  const res = await fetch('/api/translate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || `Translation failed (${res.status})`);
  }

  const data = await res.json();
  return data.translated;
}

export function detectLanguage(content: string): 'en' | 'zh' | 'mixed' {
  let chineseChars = 0;
  let englishChars = 0;

  for (const char of content) {
    if (/[\u4e00-\u9fff]/.test(char)) {
      chineseChars++;
    } else if (/[a-zA-Z]/.test(char)) {
      englishChars++;
    }
  }

  if (chineseChars > englishChars * 2) return 'zh';
  if (englishChars > chineseChars * 2) return 'en';
  return 'mixed';
}
