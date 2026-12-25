import { describe, expect, it } from 'vitest';
import { toMarkdown } from './markdown';

const read = (html: string) => toMarkdown(html, 'https://example.org/');

describe('toMarkdown', () => {
  it('keeps headings, paragraphs, lists and links', () => {
    expect(
      read(
        '<h1>A &amp; B</h1><p>One <strong>two</strong>, <a href="/de/">three</a>.</p><ul><li>x</li><li><p>y</p></li></ul>',
      ),
    ).toBe('# A & B\n\nOne **two**, [three](https://example.org/de/).\n- x\n- y\n');
    expect(read('<dl><dt>Day</dt><dd>5<span>official</span></dd></dl>')).toBe(
      '- Day: 5 official\n',
    );
  });

  it('leaves out what is only for the eye or the hand', () => {
    const drawing = '<svg role="img" aria-label="A wheel"><g><text>7</text></g></svg>';
    expect(read(`<p>a</p>${drawing}<button><span>Go</span></button><p>b</p>`)).toBe(
      'a\n\n*A wheel*\n\nb\n',
    );
    expect(read('<p>a <span aria-hidden="true">b<img src="x"/></span>c</p>')).toBe('a c\n');
    expect(read('<ul><li><button>Dawn</button> first light</li></ul>')).toBe(
      '- Dawn first light\n',
    );
  });

  it('writes tables', () => {
    const head = '<thead><tr><th>Place</th><th>Time</th></tr></thead>';
    const row = '<tr><th scope="row"><bdi>Berlin</bdi></th><td>21:24</td></tr>';
    expect(read(`<p>a</p><table>${head}<tbody>${row}${row}</tbody></table><p>b</p>`)).toBe(
      'a\n\n| Place | Time |\n| --- | --- |\n| Berlin | 21:24 |\n| Berlin | 21:24 |\n\nb\n',
    );
  });

  it('describes pictures, and does not link to views of the app', () => {
    expect(read('<img src="/a.webp" alt="A clock"/>')).toBe(
      '![A clock](https://example.org/a.webp)\n',
    );
    expect(read('<ol><li><img src="/a.webp" alt="A"/>text !</li></ol>')).toBe(
      '- ![A](https://example.org/a.webp) text!\n',
    );
    expect(read('<p><a href="/#day">1 May</a></p>')).toBe('1 May\n');
  });
});
