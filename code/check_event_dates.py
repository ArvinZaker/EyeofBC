#!/usr/bin/env python3
"""Reject dates in the public Eyes of BC event list and detail pages."""

from html.parser import HTMLParser
from pathlib import Path
import re
import sys

SITE = Path(__file__).resolve().parents[1]
MONTH = (r'Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|'
         r'Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?')
DATE = re.compile(
    rf'\b(?:{MONTH})\.?\s+\d{{1,4}}\b'
    rf'|\b\d{{1,2}}\s+(?:{MONTH})\b'
    r'|\b\d{4}-\d{1,2}(?:-\d{1,2})?\b'
    r'|\b\d{1,2}/\d{1,2}/\d{2,4}\b',
    re.IGNORECASE,
)


class PublicEventCopy(HTMLParser):
    def __init__(self, html):
        super().__init__()
        self.ignored = None
        self.fragments = []
        self.has_time = False
        self.feed(html)

    def handle_starttag(self, tag, attrs):
        if tag in ('script', 'style'):
            self.ignored = tag
        if tag == 'time':
            self.has_time = True
        for key, value in attrs:
            if value and key in ('content', 'aria-label', 'alt', 'title'):
                self.fragments.append(value)

    def handle_endtag(self, tag):
        if tag == self.ignored:
            self.ignored = None

    def handle_data(self, data):
        if self.ignored is None:
            self.fragments.append(data)


def main():
    homepage = SITE / 'index.html'
    listing = re.search(r'<ul class="reached-list">.*?</ul>', homepage.read_text(), re.S)
    if not listing:
        sys.exit('Outreach event list is missing.')
    pages = sorted((SITE / 'events').glob('*.html'))
    if not pages:
        sys.exit('No event pages found.')
    sources = [(homepage, listing[0]), *((page, page.read_text()) for page in pages)]
    failures = []
    for file, html in sources:
        public = PublicEventCopy(html)
        dates = sorted(set(DATE.findall(' '.join(public.fragments))))
        if public.has_time or dates:
            failures.append(f'{file.relative_to(SITE)}: {", ".join(dates) or "<time> element"}')
    if failures:
        sys.exit('\n'.join(failures))
    print(f'No event dates in the outreach list or {len(pages)} event pages.')


if __name__ == '__main__':
    main()
