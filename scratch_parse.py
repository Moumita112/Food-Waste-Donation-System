import html.parser
import sys

class HTMLTagChecker(html.parser.HTMLParser):
    def __init__(self):
        super().__init__()
        self.stack = []

    def handle_starttag(self, tag, attrs):
        # Mute self-closing tags
        if tag in ['img', 'input', 'br', 'hr', 'meta', 'link']:
            return
        self.stack.append((tag, self.getpos()))

    def handle_endtag(self, tag):
        if tag in ['img', 'input', 'br', 'hr', 'meta', 'link']:
            return
        if not self.stack:
            print(f"Error: Unexpected closing tag </{tag}> at line {self.getpos()[0]}, col {self.getpos()[1]}")
            return
        
        expected, pos = self.stack.pop()
        if expected != tag:
            print(f"Error: Mismatched tag </{tag}> at line {self.getpos()[0]}, col {self.getpos()[1]}. Expected </{expected}> (opened at line {pos[0]}, col {pos[1]})")
            # Push expected back to try to recover
            self.stack.append((expected, pos))

    def close(self):
        super().close()
        if self.stack:
            print("\nError: Unclosed tags remaining:")
            for tag, pos in reversed(self.stack):
                print(f"  <{tag}> opened at line {pos[0]}, col {pos[1]}")

try:
    with open(r"d:\Food waste\frontend\web\pages\restaurant-dashboard.html", "r", encoding="utf-8") as f:
        content = f.read()
    checker = HTMLTagChecker()
    checker.feed(content)
    checker.close()
    print("\nParsing complete.")
except Exception as e:
    print(f"Exception: {e}")
