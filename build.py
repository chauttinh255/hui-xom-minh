lib=open('src/vendor/qrcode.js').read()
css=open('src/style.css').read(); core=open('src/core.js').read(); app=open('src/slice.js').read().split('if(typeof module')[0]+open('src/web.js').read()+open('src/sb.js').read()+open('src/member.js').read()+open('src/app.js').read()
import base64,os
# Có logo.png thật thì dùng, chưa có thì dùng chữ CTT tạm (logo.svg)
logo=('<img class="ctt" alt="Logo Tinh Chau" src="data:image/png;base64,'+base64.b64encode(open('src/logo.png','rb').read()).decode()+'">') if os.path.exists('src/logo.png') else open('src/logo.svg').read().strip()
html='''<!DOCTYPE html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex"><meta name="referrer" content="no-referrer"><meta name="theme-color" content="#C8322B">
<title>Hụi Xóm Mình</title>
<link href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@500;700;800&family=Be+Vietnam+Pro:wght@400;600;700&family=Lobster&display=swap" rel="stylesheet">
<style>'''+css+'''</style></head><body>
<div class="awning"></div><div class="scallop"></div>
<div class="shell"><header class="head"><h1>Hụi Xóm Mình</h1><div class="motto">Sổ rõ ràng, tình làng nghĩa xóm</div><div class="slicers" id="slicers"></div></header>
<nav class="nav" id="nav"></nav><main id="main"></main><footer class="mark">'''+logo+'''</footer></div>
<div class="overlay" id="overlay" hidden><div class="modal" id="modal"></div></div><div class="party" id="party" role="dialog" hidden></div><div class="toast" id="toast" hidden></div>
<script>'''+lib+'''</script>
<script>'''+core+'\n'+app+'''</script></body></html>'''
open('index.html','w').write(html); print(len(html))
