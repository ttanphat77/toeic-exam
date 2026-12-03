"""Tạo ảnh cho đề mẫu demo-01.

Nội dung là nội dung tự viết, không lấy từ sách nào.
Cần cài PyMuPDF: pip install pymupdf
Cách chạy: python scripts/demo/make_images.py
Script in ra kích thước từng ảnh để điền vào src/data/tests/demo-01.json.
"""

import json
import pathlib

import pymupdf

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "public" / "tests" / "demo-01"
OUT.mkdir(parents=True, exist_ok=True)

DOC_DPI = 200
PHOTO_DPI = 150

CSS = """
* { font-family: sans-serif; font-size: 10pt; line-height: 1.35; }
h2 { font-size: 12pt; font-weight: bold; text-align: center; margin: 0 0 6pt 0; }
p { margin: 0 0 6pt 0; }
table { border-collapse: collapse; width: 100%; }
td, th { padding: 3pt 4pt; vertical-align: top; text-align: left; }
th { font-weight: bold; }
.grid td, .grid th { border: 0.6pt solid #000; }
.right { text-align: right; }
.muted { color: #333; }
.box { border: 1pt solid #000; padding: 8pt; }
.head td { padding: 1pt 4pt; }
"""

sizes: dict[str, dict[str, int]] = {}


def save_pixmap(pix: pymupdf.Pixmap, name: str) -> None:
    path = OUT / name
    pix.save(str(path), jpg_quality=85)
    sizes[name] = {"width": pix.width, "height": pix.height}
    print(f"{name}: {pix.width}x{pix.height}")


def render_html(name: str, html: str, width: float = 400) -> None:
    """Vẽ một đoạn HTML lên trang PDF rồi cắt theo chiều cao nội dung."""
    doc = pymupdf.open()
    page = doc.new_page(width=width, height=1400)
    margin = 6
    rect = pymupdf.Rect(margin, margin, width - margin, 1400 - margin)
    spare, _ = page.insert_htmlbox(rect, f'<div class="box">{html}</div>', css=CSS)
    used = rect.height - spare
    clip = pymupdf.Rect(0, 0, width, margin + used + margin)
    save_pixmap(page.get_pixmap(dpi=DOC_DPI, clip=clip, colorspace=pymupdf.csGRAY), name)


def draw_desk_photo(name: str) -> None:
    """Câu 1: một chiếc laptop, cốc và chậu cây trên bàn làm việc."""
    doc = pymupdf.open()
    w, h = 360, 270
    page = doc.new_page(width=w, height=h)
    s = page.new_shape()
    s.draw_rect(page.rect)
    s.finish(fill=(0.86, 0.86, 0.86), color=None)
    s.draw_rect(pymupdf.Rect(0, 0, w, 150))  # tường
    s.finish(fill=(0.93, 0.93, 0.93), color=None)
    s.draw_rect(pymupdf.Rect(230, 25, 330, 105))  # cửa sổ
    s.finish(fill=(0.98, 0.98, 0.98), color=(0.45, 0.45, 0.45), width=3)
    s.draw_line((280, 25), (280, 105))
    s.draw_line((230, 65), (330, 65))
    s.finish(color=(0.45, 0.45, 0.45), width=2)
    s.draw_rect(pymupdf.Rect(30, 150, 330, 165))  # mặt bàn
    s.finish(fill=(0.42, 0.42, 0.42), color=None)
    for x in (45, 305):  # chân bàn
        s.draw_rect(pymupdf.Rect(x, 165, x + 10, 255))
        s.finish(fill=(0.35, 0.35, 0.35), color=None)
    s.draw_rect(pymupdf.Rect(110, 85, 200, 143))  # màn hình laptop
    s.finish(fill=(0.2, 0.2, 0.2), color=(0.1, 0.1, 0.1), width=2)
    s.draw_rect(pymupdf.Rect(116, 91, 194, 137))
    s.finish(fill=(0.62, 0.62, 0.62), color=None)
    s.draw_polyline([(100, 150), (110, 143), (200, 143), (212, 150)])  # bàn phím
    s.finish(fill=(0.3, 0.3, 0.3), color=(0.1, 0.1, 0.1), closePath=True)
    s.draw_rect(pymupdf.Rect(225, 120, 245, 150))  # cốc
    s.finish(fill=(0.97, 0.97, 0.97), color=(0.3, 0.3, 0.3), width=1.5)
    s.draw_circle((249, 133), 6)
    s.finish(color=(0.3, 0.3, 0.3), width=2)
    s.draw_polyline([(270, 125), (296, 125), (291, 150), (275, 150)])  # chậu cây
    s.finish(fill=(0.5, 0.5, 0.5), color=None, closePath=True)
    for cx, cy, r in ((276, 112, 11), (290, 108, 12), (283, 96, 10)):
        s.draw_circle((cx, cy), r)
        s.finish(fill=(0.3, 0.3, 0.3), color=None)
    s.commit()
    save_pixmap(page.get_pixmap(dpi=PHOTO_DPI, colorspace=pymupdf.csGRAY), name)


def draw_park_photo(name: str) -> None:
    """Câu 2: một chiếc xe đạp dựng cạnh ghế băng trong công viên."""
    doc = pymupdf.open()
    w, h = 360, 270
    page = doc.new_page(width=w, height=h)
    s = page.new_shape()
    s.draw_rect(page.rect)
    s.finish(fill=(0.9, 0.9, 0.9), color=None)
    s.draw_rect(pymupdf.Rect(0, 185, w, h))  # mặt đất
    s.finish(fill=(0.68, 0.68, 0.68), color=None)
    s.draw_rect(pymupdf.Rect(300, 70, 314, 190))  # thân cây
    s.finish(fill=(0.35, 0.35, 0.35), color=None)
    for cx, cy, r in ((307, 55, 38), (280, 75, 28), (334, 78, 26)):
        s.draw_circle((cx, cy), r)
        s.finish(fill=(0.48, 0.48, 0.48), color=None)
    for y in (120, 132):  # lưng ghế
        s.draw_rect(pymupdf.Rect(40, y, 190, y + 8))
        s.finish(fill=(0.4, 0.4, 0.4), color=None)
    s.draw_rect(pymupdf.Rect(35, 150, 195, 160))  # mặt ghế
    s.finish(fill=(0.35, 0.35, 0.35), color=None)
    for x in (45, 178):  # chân ghế
        s.draw_rect(pymupdf.Rect(x, 115, x + 6, 195))
        s.finish(fill=(0.25, 0.25, 0.25), color=None)
    back, front = (215, 195), (285, 195)  # xe đạp
    for c in (back, front):
        s.draw_circle(c, 24)
        s.finish(color=(0.12, 0.12, 0.12), width=3)
    seat, pedal, head = (232, 150), (250, 195), (275, 148)
    s.draw_polyline([back, seat, pedal, back])
    s.draw_polyline([seat, head, pedal])
    s.draw_line(head, front)
    s.draw_line((222, 146), (242, 146))
    s.draw_line((270, 140), (284, 140))
    s.finish(color=(0.12, 0.12, 0.12), width=2.5)
    s.commit()
    save_pixmap(page.get_pixmap(dpi=PHOTO_DPI, colorspace=pymupdf.csGRAY), name)


NOTICE = """
<h2>NOTICE TO ALL TENANTS</h2>
<p>The parking garage at Westfield Tower will be closed for repairs ________ <b>(131)</b> May 3 to May 10.
During this time, tenants may park in the public lot on Elm Street at no charge.
________ <b>(132)</b>.</p>
<p>Please display the temporary permit, which ________ <b>(133)</b> to each office by the building manager
on May 1, on your dashboard. We apologize for any ________ <b>(134)</b> this may cause and thank you for your patience.</p>
<p class="right muted">Westfield Tower Management</p>
"""

CHAT = """
<table>
<tr><td><b>Carlos Ruiz</b> [9:02 A.M.]</td><td>Hi Mina, the printer in the copy room is jammed again. Do you know who I should contact?</td></tr>
<tr><td><b>Mina Cho</b> [9:04 A.M.]</td><td>You can submit a request to the IT help desk through the intranet.</td></tr>
<tr><td><b>Carlos Ruiz</b> [9:05 A.M.]</td><td>I tried, but the site is down this morning.</td></tr>
<tr><td><b>Mina Cho</b> [9:07 A.M.]</td><td>In that case, try extension 418. Daniel usually picks up right away.</td></tr>
</table>
"""

EMAIL = """
<table class="head">
<tr><td><b>To:</b></td><td>Kim Ji-ho &lt;jhkim@example.com&gt;</td></tr>
<tr><td><b>From:</b></td><td>Ana Lopez &lt;orders@example.com&gt;</td></tr>
<tr><td><b>Date:</b></td><td>April 12</td></tr>
<tr><td><b>Subject:</b></td><td>Order #5207</td></tr>
</table>
<hr/>
<p>Dear Mr. Kim,</p>
<p>Thank you for your recent order from Bright Paper Supply. Your items were shipped this morning and should
arrive within three business days. Please note that the desk lamps you ordered are currently out of stock.
We will send them separately as soon as they become available, at no additional shipping cost.</p>
<p>A copy of your invoice is attached.</p>
<p>Sincerely,<br/>Ana Lopez<br/>Customer Service, Bright Paper Supply</p>
"""

INVOICE = """
<h2>Bright Paper Supply</h2>
<p><b>Invoice #5207</b><br/>Date: April 12<br/>Bill to: Kim Ji-ho, Harbor Logistics</p>
<table class="grid">
<tr><th>Item</th><th>Quantity</th><th class="right">Amount</th></tr>
<tr><td>Copy paper (box)</td><td>10</td><td class="right">$85.00</td></tr>
<tr><td>Ballpoint pens (pack)</td><td>5</td><td class="right">$22.50</td></tr>
<tr><td>Desk lamp *</td><td>2</td><td class="right">$64.00</td></tr>
<tr><td>Shipping</td><td></td><td class="right">$12.00</td></tr>
<tr><td><b>Total</b></td><td></td><td class="right"><b>$183.50</b></td></tr>
</table>
<p class="muted">* Backordered. Will be shipped separately.</p>
"""

SCHEDULE = """
<h2>Spring Workshop Schedule</h2>
<table class="grid">
<tr><th>Workshop</th><th>Room</th><th>Time</th></tr>
<tr><td>Time Management</td><td>Room 101</td><td>9:00 A.M.</td></tr>
<tr><td>Public Speaking</td><td>Room 102</td><td>10:30 A.M.</td></tr>
<tr><td>Writing E-mails</td><td>Room 201</td><td>1:00 P.M.</td></tr>
<tr><td>Team Building</td><td>Room 202</td><td>3:00 P.M.</td></tr>
</table>
"""

draw_desk_photo("p1-001.jpg")
draw_park_photo("p1-002.jpg")
render_html("p3-062-064.jpg", SCHEDULE, width=300)
render_html("p6-131-134-1.jpg", NOTICE)
render_html("p7-147-148-1.jpg", CHAT)
render_html("p7-176-180-1.jpg", EMAIL)
render_html("p7-176-180-2.jpg", INVOICE, width=340)

print(json.dumps(sizes, indent=2))
