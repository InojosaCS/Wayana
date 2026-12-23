"""Create one portable, network-free HTML build using the committed game assets."""
from pathlib import Path
import re,base64,sys
base=Path(__file__).resolve().parent.parent/'game'
def data(file,kind):
 return 'data:'+kind+';base64,'+base64.b64encode((base/file).read_bytes()).decode()
def include(match):
 payload=(base/match[1]).read_text()
 return '<script>\n'+payload.replace('</script','<\\/script')+'\n</script>'
page=(base/'index.html').read_text()
css=(base/'style.css').read_text().replace('url(nunito.ttf)','url('+data('nunito.ttf','font/ttf')+')').replace('url(people.webp)','url('+data('people.webp','image/webp')+')')
page=page.replace('<link rel="stylesheet" href="style.css">','<style>'+css+'</style>')
page=re.sub(r'src="(textures/[a-z]+[.]webp)"',lambda m:'src="'+data(m[1],'image/webp')+'"',page)
page=re.sub(r'<script src="([^"]+)"></script>',include,page)
for f in ['OFL.txt','vendor/THREE-LICENSE.txt']:
 page=page.replace('</body>','<!--\n'+(base/f).read_text()+'\n-->\n</body>')
assert '<script src=' not in page
Path(sys.argv[1]).write_text(page)
