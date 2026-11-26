import firmware from '../examples/bancada-esp32/src/main.cpp?raw';
import platformio from '../examples/bancada-esp32/platformio.ini?raw';
import manual from '../examples/bancada-esp32/controle/manual.py?raw';
import requirements from '../examples/bancada-esp32/controle/requirements.txt?raw';
import outputs from '../examples/bancada-esp32/controle/saidas.json?raw';
import readme from '../examples/bancada-esp32/README.md?raw';
import { JS_EXAMPLE } from './station-program.js';

export const PROJECT_NAME='BANCADA-ESP32';
export const REPO_URL='https://github.com/vinlkt/Bancada-com-OpenCV';
export { OUTPUT_NAMES,OUTPUT_GPIO,OUTPUT_TOPIC } from './output-protocol.js';
export const PROJECT_FILES={
  'src/main.cpp':{language:'cpp',content:firmware},
  'platformio.ini':{language:'ini',content:platformio},
  'controle/manual.py':{language:'python',content:manual},
  'controle/requirements.txt':{language:'plaintext',content:requirements},
  'controle/saidas.json':{language:'json',content:outputs},
  'controle/simulacao.js':{language:'javascript',content:JS_EXAMPLE},
  'README.md':{language:'markdown',content:readme},
};
