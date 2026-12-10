import { Platform } from 'react-native';

export interface IcsFilePickResult {
  content: string | null;
  fileName?: string;
  reason?: string;
}

export async function pickAndReadIcsFile(): Promise<IcsFilePickResult> {
  if (Platform.OS !== 'web' || typeof document === 'undefined') {
    return {
      content: null,
      reason: 'Use "+ Add" or Demo Calendar Sync on mobile, or upload an .ics file in Web.',
    };
  }

  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.ics,text/calendar';
    input.style.display = 'none';

    let settled = false;
    const cleanup = () => {
      if (input.parentNode) input.parentNode.removeChild(input);
    };

    input.onchange = async () => {
      settled = true;
      const file = input.files?.[0];
      if (!file) {
        cleanup();
        resolve({ content: null, reason: 'No calendar file selected.' });
        return;
      }
      try {
        const text = await file.text();
        cleanup();
        resolve({ content: text, fileName: file.name });
      } catch {
        cleanup();
        resolve({ content: null, reason: 'Could not read that .ics file.' });
      }
    };

    input.oncancel = () => {
      settled = true;
      cleanup();
      resolve({ content: null });
    };

    document.body.appendChild(input);
    input.click();

    setTimeout(() => {
      if (!settled) cleanup();
    }, 60_000);
  });
}
