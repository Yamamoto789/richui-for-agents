"""Create the two synthetic companion documents in a new or empty directory."""
from pathlib import Path
import sys
from reportlab.lib.colors import HexColor
from reportlab.pdfgen.canvas import Canvas

out = Path(sys.argv[1])
out.mkdir(parents=True, exist_ok=True)
docs = [
    ('pilot-slides', 'Pilot slides', '#923A22', [
        ('Revenue goal', 'USD 6,000', 'Monthly target for the next trading period.',
         'Planning assumptions', 'The kitchen can handle 400 orders per month at current staffing.'),
        ('Acquisition plan', '1,000 leads', 'Management expects a 20% conversion rate.',
         'Planning assumptions', 'Each converted buyer is assumed to place 2 orders per month.'),
        ('Sales team report', '210 orders', 'The May pilot recorded 210 paid orders.',
         'Sales report', 'Reconcile the reported count with the May ledger before expanding.')]),
    ('settlement', 'Settlement', '#00695D', [
        ('Available funds', 'USD 4,400', 'Cash available before the first customer receipt.',
         'Opening balance', 'Test whether the bakery can pay a full month of costs in advance.'),
        ('May pilot receipts', 'USD 12', 'For each paid order we received USD 12.',
         'Payment record', 'This extract confirms unit price only. It contains no order count.')])
]

for name, title, accent, pages in docs:
    with (out / (name + '.pdf')).open('xb') as stream:
        pdf = Canvas(stream, pagesize=(792, 504), invariant=True)
        pdf.setAuthor('RichUI synthetic evaluation')
        pdf.setTitle('Harbor Bakery | ' + title)

        def line(x, y, value, font='Helvetica', size=15, color='#15353B'):
            assert pdf.stringWidth(value, font, size) <= 755 - x
            pdf.setFont(font, size)
            pdf.setFillColor(HexColor(color))
            pdf.drawString(x, y, value)

        for i, (heading, figure, excerpt, source, note) in enumerate(pages, 1):
            pdf.setFillColor(HexColor('#FAF8EF'))
            pdf.rect(0, 0, 792, 504, stroke=0, fill=1)
            pdf.setFillColor(HexColor(accent))
            pdf.rect(0, 438, 792, 66, stroke=0, fill=1)
            line(44, 462, 'Harbor Bakery', 'Times-Bold', 23, '#FFFFFF')
            line(501, 464, f'{title.upper()}     /     0{i}   OF   0{len(pages)}', 'Helvetica-Bold', 12, '#FFFFFF')
            line(44, 377, heading, 'Times-Bold', 32)
            line(42, 262, figure, 'Times-Bold', 76, accent)
            line(44, 210, excerpt, 'Helvetica', 21)
            pdf.setStrokeColor(HexColor('#BDC9C5'))
            pdf.line(44, 166, 748, 166)
            line(44, 130, source.upper(), 'Helvetica-Bold', 11, accent)
            line(44, 99, note)
            line(44, 28, 'RICHUI    /    SYNTHETIC EVALUATION DOCUMENT', 'Helvetica-Bold', 10, '#456266')
            pdf.showPage()
        pdf.save()
