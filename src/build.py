import re,base64,json
from pathlib import Path
def data(file):return base64.b64encode(Path(file).read_bytes()).decode()
def read(f):return Path(f).read_text()
import os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
worker='\n'.join(read(t) for t in ('package/lib/cube.js','package/lib/solve.js','worker.js'))
logic=read('base.js')+read('solver.js')+'\n'+read('photo.js').replace('@WORKER@',json.dumps(worker))+'\n}'
lib,exp=re.split(r'export\s*\{',read('three.module.js'))[-2:]
exports=','.join(':'.join(t.strip().split(' as ')[::-1]) for t in exp.split('}')[0].split(','))
lib='const THREE=(()=>{'+lib+';return {'+exports+'}})();const {BoxGeometry,Vector3}=THREE;'+read('RoundedBoxGeometry.js').split("from 'three';")[1].split('export {')[0]
tex={p.stem:'data:image/jpeg;base64,'+data(p) for p in sorted(Path('webtex').glob('*.jpg'))}
game=lib+read('model.js')+logic.replace('@TEXTURES@',json.dumps(tex))
info='\n'.join(read(license) for license in ('THREE_LICENSE.txt','Manrope-OFL','Lora-OFL','package/LICENSE'))
html=read('template.html').replace('@LORA@',data('Lora.ttf')).replace('@MANROPE@',data('Manrope.ttf')).replace('@ART@',read('art.js')).replace('@CODE@',game).replace('</body>', '<!--\n'+info.replace('--','–')+'\n-->\n</body>')
Path('../index.html').write_text(html)

