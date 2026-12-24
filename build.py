# Builds index.html (the Vercel page, installable and offline) and dayfold-planner-react.html (one standalone file).
import subprocess
base = '/home/claude/dayfold-react/'
subprocess.run(['npx', 'babel', 'app.jsx', '-o', 'app.compiled.js'], cwd=base, check=True)
subprocess.run(['node', '--check', 'app.compiled.js'], cwd=base, check=True)
css = open(base + 'styles.css').read()
react = open(base + 'node_modules/react/umd/react.production.min.js').read()
rdom = open(base + 'node_modules/react-dom/umd/react-dom.production.min.js').read()
data = open(base + 'data.js').read()
app = open(base + 'app.compiled.js').read()
pdfjs = open(base + 'node_modules/pdfjs-dist/build/pdf.min.js').read()
pdfworker = open(base + 'node_modules/pdfjs-dist/build/pdf.worker.min.js').read()
assert '</script' not in pdfworker.lower() and '</script' not in pdfjs.lower(), 'library text would close a script tag'

def page(extra_head='', sw=''):
    return f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Dayfold Planner</title>
<meta name="theme-color" content="#b8336a">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,700&family=Nunito:wght@400;600;700&display=swap" rel="stylesheet">
{extra_head}
<style>{css}</style>
</head>
<body class="theme-blossom">
<div id="root"></div>
<script>{react}</script>
<script>{rdom}</script>
<script>{pdfjs}</script>
<script type="text/plain" id="pdfworker">{pdfworker}</script>
<script>
{data}
</script>
<script>
{app}
</script>
{sw}
</body>
</html>
'''

sw = '''<script>
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  navigator.serviceWorker.register("sw.js").catch(function () {});
}
</script>'''
open(base + 'index.html', 'w').write(page('<link rel="manifest" href="manifest.json"><link rel="icon" href="icon.svg" type="image/svg+xml">', sw))
open(base + 'dayfold-planner-react.html', 'w').write(page())
print('built')
