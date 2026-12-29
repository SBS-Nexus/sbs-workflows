import type { Page } from '@playwright/test';

/**
 * Misst die Farben im Codefeld so, wie sie auf dem Bildschirm stehen.
 *
 * Die Editor-Bibliothek bringt eigene Farben mit und hält sich ohne Angabe für
 * hell. Im dunklen Schema standen deshalb Zeilennummern auf Weiß und eine
 * schwarze Schreibmarke auf dunklem Grund. axe sieht davon nur einen Teil: Die
 * Zeilennummern sind für Hilfstechnik ausgeblendet, die Schreibmarke ist kein Text.
 */
export async function messeEditorfarben(
  page: Page,
): Promise<{ befunde: { stelle: string; kontrast: number; noetig: number }[]; rand: number }> {
  await page.locator('.cm-content').first().focus();
  return page.evaluate(() => {
    const flaeche = document.createElement('canvas');
    flaeche.width = flaeche.height = 1;
    const stift = flaeche.getContext('2d', { willReadFrequently: true })!;

    const hell = ([r, g, b]: number[]) => {
      const teil = (wert: number) => {
        const anteil = wert / 255;
        return anteil <= 0.04045 ? anteil / 12.92 : ((anteil + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * teil(r!) + 0.7152 * teil(g!) + 0.0722 * teil(b!);
    };
    /** Legt alle Hintergründe von außen nach innen übereinander. */
    const grundVon = (element: Element) => {
      const kette: Element[] = [];
      for (let e: Element | null = element; e; e = e.parentElement) kette.unshift(e);
      stift.fillStyle = '#fff';
      stift.fillRect(0, 0, 1, 1);
      for (const e of kette) {
        stift.fillStyle = getComputedStyle(e).backgroundColor;
        stift.fillRect(0, 0, 1, 1);
      }
      return hell([...stift.getImageData(0, 0, 1, 1).data]);
    };
    const verhaeltnis = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    const kontrast = (element: Element, farbe: string) => {
      const grund = grundVon(element);
      stift.fillStyle = farbe;
      stift.fillRect(0, 0, 1, 1);
      return verhaeltnis(grund, hell([...stift.getImageData(0, 0, 1, 1).data]));
    };

    const editor = document.querySelector('.cm-editor')!;
    const befunde: { stelle: string; kontrast: number; noetig: number }[] = [];
    const miss = (stelle: string, element: Element | null, noetig: number, farbe?: string) => {
      if (!element) return;
      const wert = kontrast(element, farbe ?? getComputedStyle(element).color);
      befunde.push({ stelle, kontrast: Math.round(wert * 100) / 100, noetig });
    };
    for (const wort of editor.querySelectorAll('.cm-line span')) {
      miss(`Wort ${wort.textContent}`, wort, 4.5);
    }
    for (const nummer of editor.querySelectorAll('.cm-lineNumbers .cm-gutterElement')) {
      if (nummer.getBoundingClientRect().height > 0) {
        miss(`Zeilennummer ${nummer.textContent}`, nummer, 4.5);
      }
    }
    const zeile = editor.querySelector('.cm-activeLine');
    miss(
      'Schreibmarke',
      zeile,
      3,
      getComputedStyle(editor.querySelector('.cm-content')!).caretColor,
    );
    // Die Randspalte gehört zum Codefeld: Weiß neben Dunkel wäre hier etwa 15.
    const rand = verhaeltnis(
      grundVon(editor.querySelector('.cm-gutters')!),
      grundVon(editor.querySelector('.cm-content')!),
    );
    return { befunde, rand };
  });
}
