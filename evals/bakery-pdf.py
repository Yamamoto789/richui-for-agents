"""Create the synthetic offline evaluation memo. Requires ReportLab only for generation."""
from pathlib import Path
import sys
from reportlab.pdfgen.canvas import Canvas
from reportlab.lib.colors import HexColor

dest = Path(sys.argv[1])
dest.parent.mkdir(parents=True, exist_ok=True)
ink, muted, teal, paper = '#122F36', '#456266', '#006F62', '#FAF8EF'
pages = [
    ('Pilot receipts', 'OBSERVED', 'What did customers pay?',
     [('USD 12', 'The pilot price was USD 12 per order.', 'Pilot ledger  /  Price paid'),
      ('180', 'The ledger shows 180 paid orders.', 'Pilot ledger  /  Order count')],
     'Both figures come from one ledger. They describe the pilot month only.'),
    ('Cost assumptions', 'PLANNING', 'What would another month cost?',
     [('USD 7', 'Variable cost is estimated at USD 7 per order.', 'Supplier estimate  /  Per order'),
      ('USD 1,500', 'Monthly fixed cost is budgeted at USD 1,500.', 'Operating budget  /  Per month')],
     'These estimates have yet to be reconciled with paid invoices.'),
    ('Expansion review', 'OUTLOOK', 'Will customers return?',
     [('350', 'The target is 350 orders next month.', 'Board memo  /  Target'),
      ('Unknown', 'Renewals have not been confirmed.', 'Board memo  /  Evidence gap')],
     'Check repeat purchases against next month’s receipts before expanding.'),
]

with dest.open('xb') as stream:
    pdf = Canvas(stream, pagesize=(792, 504), invariant=True)
    pdf.setTitle('Harbor Bakery | Pilot review')
    pdf.setAuthor('RichUI synthetic evaluation')
    def label(x, y, value, size=13, font='Helvetica', color=ink):
        pdf.setFillColor(HexColor(color))
        pdf.setFont(font, size)
        pdf.drawString(x, y, value)

    for n, (title, kind, question, rows, note) in enumerate(pages, 1):
        pdf.setFillColor(HexColor(paper))
        pdf.rect(0, 0, 792, 504, fill=1, stroke=0)
        pdf.setFillColor(HexColor(ink))
        pdf.rect(0, 447, 792, 57, fill=1, stroke=0)
        label(42, 468, 'Harbor Bakery', 21, 'Times-Bold', paper)
        label(568, 469, 'PILOT REVIEW     /     0%d    OF    03' % n, 11, 'Helvetica-Bold', paper)
        label(42, 410, kind, 11, 'Helvetica-Bold', teal)
        label(42, 363, title, 42, 'Times-Bold')
        label(42, 333, question, 17, color=muted)
        for j, (amount, quote, origin) in enumerate(rows):
            y = 309 - j * 96
            pdf.setStrokeColor(HexColor('#BCD1C9'))
            pdf.line(42, y, 750, y)
            label(42, y-58, amount, 31, 'Times-Bold', teal)
            label(245, y-34, origin, 12, 'Helvetica-Bold', muted)
            label(245, y-62, quote, 17)
        pdf.setFillColor(HexColor('#E3EFE6'))
        pdf.roundRect(42, 63, 708, 52, 6, fill=1, stroke=0)
        label(57, 84, note, 14)
        label(42, 28, 'RICHUI    /    SYNTHETIC EVALUATION DOCUMENT', 10, 'Helvetica-Bold', muted)
        pdf.showPage()
    pdf.save()
