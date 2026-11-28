import csv
import os
import subprocess
import sys
import tempfile
from datetime import datetime
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

project = Path(__file__).resolve().parents[1]
with tempfile.TemporaryDirectory() as temp:
    server = subprocess.Popen(
        [sys.executable, "-u", "-m", "http.server", "0", "--bind", "127.0.0.1", "--directory", str(project)],
        stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True,
    )
    try:
        line = server.stdout.readline()
        port = line.rsplit("port ", 1)[1].split()[0]
        url = "http://127.0.0.1:" + port
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(executable_path=os.getenv("TURNO_CHROMIUM_EXECUTABLE"))
            page = browser.new_page(
                viewport={"width": 1360, "height": 950}, locale="es-ES", timezone_id="Europe/Madrid",
            )
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.clock.install(time=datetime.fromisoformat("2026-11-23T12:00:00+01:00"))
            page.goto(url)
            expect(page.get_by_text("Todavía no hay turnos esta semana.")).to_be_visible()
            page.get_by_role("button", name="Cargar semana de ejemplo").click()
            expect(page.locator("#shift-count")).to_have_text("7")
            expect(page.locator("#hours-count")).to_have_text("44,5")

            page.get_by_role("searchbox", name="Filtrar por persona").fill("HUGO")
            expect(page.locator("#shift-count")).to_have_text("2")
            with page.expect_download() as export:
                page.get_by_role("button", name="Exportar CSV").click()
            file = Path(temp) / "export.csv"
            export.value.save_as(file)
            with file.open(encoding="utf-8-sig", newline="") as stream:
                rows = list(csv.DictReader(stream))
            assert len(rows) == 2 and {row["Persona"] for row in rows} == {"Hugo"}
            assert rows[-1]["Termina al día siguiente"] == "Sí"
            page.get_by_role("searchbox").fill("")
            page.get_by_role("button", name="Editar turno de Hugo a las 22:00").click()
            expect(page.get_by_role("heading", name="Editar turno")).to_be_visible()
            page.locator('[name="end"]').fill("05:00")
            page.get_by_role("button", name="Guardar cambios").click()
            expect(page.get_by_text("22:00–05:00 (+1 día)")).to_be_visible()

            page.locator('[name="person"]').fill("HUGO")
            page.locator('[name="date"]').fill("2026-11-27")
            page.locator('[name="start"]').fill("04:00")
            page.locator('[name="end"]').fill("06:00")
            page.get_by_role("button", name="Guardar turno").click()
            expect(page.get_by_role("alert")).to_contain_text("ya tiene un turno")
            page.locator('[name="start"]').fill("05:00")
            page.get_by_role("button", name="Guardar turno").click()
            expect(page.locator("#shift-count")).to_have_text("8")
            page.reload()
            expect(page.locator("#shift-count")).to_have_text("8")
            page.get_by_role("button", name="Eliminar turno de HUGO a las 05:00", exact=True).click()
            expect(page.locator("#shift-count")).to_have_text("7")
            page.get_by_role("button", name="Semana siguiente").click()
            expect(page.locator("#shift-count")).to_have_text("0")
            page.get_by_role("button", name="Esta semana").click()
            expect(page.locator("#shift-count")).to_have_text("7")
            page.set_viewport_size({"width": 390, "height": 844})
            assert page.evaluate("document.documentElement.scrollWidth === window.innerWidth")
            assert not errors, errors

            page.evaluate("localStorage.setItem('turno-board-v1', 'invalid JSON')")
            page.reload()
            expect(page.get_by_role("status")).to_contain_text("solo lectura")
            expect(page.get_by_role("button", name="Guardar turno")).to_be_disabled()
            page.get_by_role("button", name="Semana siguiente").click()
            expect(page.get_by_role("status")).to_contain_text("solo lectura")
            assert page.evaluate("localStorage.getItem('turno-board-v1')") == "invalid JSON"
            browser.close()
            print("Turno Board browser smoke test passed.")
    finally:
        server.terminate()
        server.wait(timeout=3)
