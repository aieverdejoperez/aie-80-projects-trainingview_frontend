"""
Extractor R001 - vuelca texto plano de cada .docx canónico a un archivo
para análisis posterior. No genera el dossier final, solo el material crudo.
"""
import os
import sys
from pathlib import Path

try:
    from docx import Document
except ImportError:
    print("Falta python-docx. pip install python-docx")
    sys.exit(1)

ROOT = Path(r"C:\Users\Usuario\Documents\Claude\Projects\Trainingview_2_AIE")
OUT = ROOT / "frontend" / "scripts" / "_r001_extract"
OUT.mkdir(parents=True, exist_ok=True)

DOCS = [
    "TrainingView_PRD.docx",
    "TrainingView_UIUX_Master_Spec.docx",
    "Preguntas_Skills_old.docx",
    "0X__TrainingView_MVP_Definition_v1.0.docx",
    "0X__TrainingView_Vision_v1.0.docx",
]


def iter_block_items(doc):
    """Yield paragraphs and tables in document order."""
    from docx.oxml.ns import qn
    body = doc.element.body
    for child in body.iterchildren():
        tag = child.tag
        if tag == qn("w:p"):
            yield ("p", child)
        elif tag == qn("w:tbl"):
            yield ("t", child)


def para_text(p_elem, doc):
    from docx.text.paragraph import Paragraph
    return Paragraph(p_elem, doc).text


def table_md(t_elem, doc):
    from docx.table import Table
    tbl = Table(t_elem, doc)
    rows = []
    for row in tbl.rows:
        cells = []
        for c in row.cells:
            txt = " ".join(p.text.strip() for p in c.paragraphs if p.text.strip())
            cells.append(txt.replace("\n", " ").replace("|", "\\|"))
        rows.append("| " + " | ".join(cells) + " |")
    if not rows:
        return ""
    if len(rows) == 1:
        return rows[0]
    sep = "| " + " | ".join(["---"] * len(tbl.rows[0].cells)) + " |"
    return "\n".join([rows[0], sep, *rows[1:]])


def extract(filename):
    path = ROOT / filename
    print(f"Procesando {filename} ...")
    doc = Document(str(path))
    out_lines = []
    out_lines.append(f"# === {filename} ===\n")
    para_count = 0
    table_count = 0
    for kind, elem in iter_block_items(doc):
        if kind == "p":
            txt = para_text(elem, doc)
            if txt.strip():
                # heading detection
                style = ""
                try:
                    from docx.text.paragraph import Paragraph
                    style = Paragraph(elem, doc).style.name or ""
                except Exception:
                    pass
                prefix = ""
                if style.startswith("Heading 1"):
                    prefix = "## "
                elif style.startswith("Heading 2"):
                    prefix = "### "
                elif style.startswith("Heading 3"):
                    prefix = "#### "
                elif style.startswith("Heading 4"):
                    prefix = "##### "
                elif style.startswith("Heading"):
                    prefix = "###### "
                out_lines.append(prefix + txt)
                para_count += 1
        else:
            md = table_md(elem, doc)
            if md:
                out_lines.append("\n" + md + "\n")
                table_count += 1
    target = OUT / (filename.replace(".docx", ".txt"))
    target.write_text("\n".join(out_lines), encoding="utf-8")
    print(f"  -> {target} (paras={para_count}, tables={table_count}, bytes={target.stat().st_size})")
    return target


def main():
    for d in DOCS:
        extract(d)


if __name__ == "__main__":
    main()
