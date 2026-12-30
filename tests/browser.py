"""Checks the built page in a real browser: python3 tests/browser.py http://127.0.0.1:4179/"""
import json
import sys
from playwright.sync_api import sync_playwright

URL = sys.argv[1]
SITE = "#p=48.13335,11.5046&f=60&ff=40&fs=70&s=700&c=50"


def main():
    with sync_playwright() as p:
        b = p.chromium.launch(channel="chrome", args=["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        errors = []

        def page(hash="", locale="en-GB", **kw):
            g = b.new_context(locale=locale, **kw).new_page()
            g.on("pageerror", lambda e: errors.append(str(e)))
            g.goto(URL + hash)
            g.wait_for_timeout(1500)
            return g

        g = page()
        assert g.locator("#intro").is_visible() and not g.locator("#sheet").is_visible()
        g.fill("#q", "marienpl 3")
        g.wait_for_selector("#hits li")
        assert "Marienplatz" in g.locator("#hits li").first.inner_text()
        g.press("#q", "Enter")
        g.wait_for_timeout(1200)
        assert "1 Altstadt-Lehel" in g.locator("#tb-facts").inner_text()
        assert g.locator(".grade").inner_text() == "A"
        assert g.input_value("#u-flats") == "50"
        g.fill("#q", "<b>zzz")
        assert "No street" in g.locator("#hits").inner_text()
        g.click('button[data-k="flats"][data-d="1"]')
        g.fill("#u-office", "4500")
        assert g.locator("#r-zone").is_visible()
        g.select_option("#zone", "I")
        assert "105 car spaces required" in g.locator(".pair").inner_text().replace("\n", " ")  # 55 flats + 4,500 / 90
        g.fill("#pname", "<img src=x onerror=alert(1)>")
        g.click("#lang")
        assert g.locator("html").get_attribute("lang") == "de" and g.input_value("#u-office") == "4500" and g.input_value("#zone") == "I"
        assert "<img" in g.input_value("#pname") and g.locator("#titleblock img").count() == 0
        assert "Morgens" in g.locator("#r-peak").inner_text() and g.locator("#bench tbody tr").count() == 5
        for button, start in (("#csv", "\ufeffProjekt;"), ("#gis", '{"type":"FeatureCollection"')):
            with g.expect_download() as d:
                g.click(button)
            text = open(d.value.path(), encoding="utf-8").read()
            assert text.startswith(start), text[:80]
            if button == "#gis":
                layers = {f["properties"]["layer"] for f in json.loads(text)["features"]}
                assert layers == {"site", "stop", "daily_need"}, layers
        g.click("#assume summary")
        before = g.locator("#r-trips .lead").inner_text()
        g.fill("#a-homeShare", "70")
        assert g.locator("#r-trips .lead").inner_text() != before
        g.fill("#a-homeShare", "abc")
        assert g.locator("#a-homeShare").get_attribute("aria-invalid") is not None
        g.click("#reset")
        assert g.locator("#r-trips .lead").inner_text() == before
        g.wait_for_timeout(300)
        g2 = page(g.url[g.url.index("#"):], "de-DE")
        assert g2.locator("#r-trips .lead").inner_text() == before, "shared link"

        g = page("#p=48.2494,11.6522&f=10")
        assert "outside Munich" in g.locator("#notice").inner_text() and not g.locator("#sheet").is_visible()
        g = page("#p=48.1334,11.5046")
        assert g.locator("#r-trips .hint").is_visible() and not g.locator("#r-park").is_visible()
        g = page()
        g.click("#example")
        g.wait_for_timeout(1200)
        assert g.locator(".maplibregl-marker.pin").is_visible()
        g.locator("#map").click(position={"x": 120, "y": 400})
        g.wait_for_timeout(300)
        assert "48.1334 N" not in g.locator("#tb-facts").inner_text()

        for w in (320, 390, 768, 1024, 1440, 1920):
            for loc in ("en-GB", "de-DE"):
                g = page(SITE, loc, viewport={"width": w, "height": 800})
                over = g.evaluate("document.documentElement.scrollWidth")
                assert over <= w, f"{w}px {loc}: page is {over}px wide"
        b.close()

        b = p.chromium.launch(channel="chrome", args=["--disable-gpu", "--disable-software-rasterizer", "--disable-3d-apis"])
        g = page()
        assert "cannot show the map" in g.locator("#notice").inner_text()
        g.click("#example")
        assert g.locator("#sheet").is_visible()
        g.screenshot(path="/tmp/nomap.png")
        b.close()
        assert not errors, errors
        print("browser checks passed")


main()
