# -*- coding: utf-8 -*-
"""把 src/ 下的 HTML/CSS/JS 打包为单文件 index.html（内联并去掉注释）"""
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "src")
html = open(os.path.join(SRC, "index.html"), encoding="utf-8").read()
css = open(os.path.join(SRC, "rwr.css"), encoding="utf-8").read()
js = open(os.path.join(SRC, "app.js"), encoding="utf-8").read()


def strip_css(s):
    return re.sub(r"/\*.*?\*/", "", s, flags=re.S)


def strip_js(s):
    out = []
    i = 0
    n = len(s)
    quote = None
    while i < n:
        c = s[i]
        two = s[i:i + 2]
        if quote is None:
            if two == "//":
                j = s.find("\n", i)
                i = n if j < 0 else j
            elif two == "/*":
                j = s.find("*/", i + 2)
                i = n if j < 0 else j + 2
            elif c in "\"'`":
                quote = c
                out.append(c)
                i += 1
            else:
                out.append(c)
                i += 1
        else:
            out.append(c)
            if c == "\\" and i + 1 < n:
                out.append(s[i + 1])
                i += 2
                continue
            if c == quote:
                quote = None
            i += 1
    return "".join(out)


def strip_html(s):
    return re.sub(r"<!--.*?-->", "", s, flags=re.S)


html = strip_html(html)
css = strip_css(css)
js = strip_js(js)
html = html.replace('<link rel="stylesheet" href="rwr.css">',
                    "<style>" + css + "</style>")
html = html.replace('<script src="app.js"></script>',
                    "<script>" + js + "</script>")
out = os.path.join(ROOT, "index.html")
open(out, "w", encoding="utf-8").write(html)
print("built", out, len(html), "chars")
