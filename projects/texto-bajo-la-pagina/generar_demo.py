"""Genera un PDF sintético, sin usar datos o imágenes externos."""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont
from reportlab.lib.utils import ImageReader
from reportlab.pdfgen.canvas import Canvas

LINEA = "Pedido 042"


def demo(destino, tipos=("texto", "imagen", "blanca")):
    c = Canvas(str(destino), pagesize=(300, 180), invariant=1)
    c.setTitle("PDF sintetico para preflight")
    for tipo in tipos:
        if tipo in ("texto", "espacios"):
            c.setFillColorRGB(0.13, 0.18, 0.25)
            c.setFont("Helvetica-Bold", 27)
            c.drawCentredString(150, 81, LINEA if tipo == "texto" else "   ")
        elif tipo == "imagen":
            im = Image.new("RGB", (602, 360), "white")
            ImageDraw.Draw(im).text((301, 180), LINEA,
                                    font=ImageFont.load_default(size=54),
                                    anchor="mm", fill="#212e40")
            c.drawImage(ImageReader(im), 0, 0, width=300, height=180)
        elif tipo != "blanca":
            raise ValueError(f"Tipo de página inesperado: {tipo}")
        c.showPage()
    c.save()


if __name__ == "__main__":
    demo(Path("demo.pdf"))
