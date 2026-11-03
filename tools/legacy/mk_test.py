import re
s=open('rabbit-hole-palace.html').read()
s=s.replace('<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>','<script src="node_modules/three/build/three.min.js"></script>')
fonts='''<style>
@font-face{font-family:"Atkinson Hyperlegible";font-weight:400;font-style:normal;src:url(node_modules/@fontsource/atkinson-hyperlegible/files/atkinson-hyperlegible-latin-400-normal.woff2) format("woff2")}
@font-face{font-family:"Atkinson Hyperlegible";font-weight:700;font-style:normal;src:url(node_modules/@fontsource/atkinson-hyperlegible/files/atkinson-hyperlegible-latin-700-normal.woff2) format("woff2")}
@font-face{font-family:"Atkinson Hyperlegible";font-weight:400;font-style:italic;src:url(node_modules/@fontsource/atkinson-hyperlegible/files/atkinson-hyperlegible-latin-400-italic.woff2) format("woff2")}
@font-face{font-family:"IM Fell English";font-weight:400;font-style:normal;src:url(node_modules/@fontsource/im-fell-english/files/im-fell-english-latin-400-normal.woff2) format("woff2")}
@font-face{font-family:"IM Fell English";font-weight:400;font-style:italic;src:url(node_modules/@fontsource/im-fell-english/files/im-fell-english-latin-400-italic.woff2) format("woff2")}
</style>'''
s=re.sub(r'<link href="https://fonts.googleapis.com[^>]*>', lambda _: fonts, s)
s=s.replace("renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));","renderer.setPixelRatio(1);")
open('test.html','w').write(s)
print('test.html ready')
