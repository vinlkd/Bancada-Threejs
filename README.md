# Sala técnica em Three.js

Modelo interativo de uma sala de 10,80 × 7,20 m (77,76 m²) com três cabines de 3,60 × 5,80 m e circulação frontal compartilhada de 1,40 m. Cada cabine tem uma mesa branca longa, dois PCs, quatro monitores, duas cadeiras estofadas e sua própria Festo MPS Estação Distribuição clássica, posicionada junto à parede lateral esquerda ou à divisória. São três bancadas no total.

As dimensões são sugestões para visualização, sem levantamento do ambiente real. A bancada é uma interpretação visual da descrição fornecida pelo usuário, não um CAD do fabricante. O carrinho usa dimensões ilustrativas de 1,00 × 0,80 m. O modelo inclui magazine transparente com peças empilhadas, cilindro e sensor óptico; transferidor com atuador semi-rotativo e ventosa; bloco de válvulas e terminal de I/O SysLink; filtro/regulador com manômetro; placa ranhurada, rodízios e painel de comando. Não há simulação funcional do ciclo pneumático.

Atrás da cadeira do PC mais próximo da parede lateral esquerda de cada cabine há uma mesa branca auxiliar de 1,10 × 0,70 m, girada em 90° com o lado maior junto à parede, com uma caixa de tampa transparente contendo uma representação da ESP32. Há aproximadamente 0,30 m entre a parte traseira da cadeira na posição ilustrada e a borda da mesa auxiliar. São três conexões visuais por caixa: azul para a Festo, âmbar para o PC 1 e verde para o PC 2. Os cabos para os computadores passam sob as mesas e junto à lateral e ao fundo da cabine. As conexões representam a intenção de integração, sem definir circuito, protocolo ou pinagem elétrica. A opção “Mesas, ESP32 e conexões” mostra ou oculta esses conjuntos.

## Iniciar

```powershell
npm.cmd install
npm.cmd run dev
```

Abra o endereço exibido no terminal. A sala inicia diretamente na visão de caminhada, com o teto e as paredes de fechamento.

## Caminhar pela sala

Use WASD ou as setas para andar; clique na sala para capturar o mouse e olhar ao redor. Shift acelera. Em telas de toque, use o direcional e arraste a cena para olhar. O movimento considera os volumes de paredes, divisórias, mesas, cadeiras e equipamentos e mantém a pessoa dentro da sala.

Esc abre um menu centralizado e pausa a caminhada. O menu oferece “Continuar na sala” e “Planta da sala”, com as três cabines e um marcador da posição atual. Esc ou “Continuar na sala” retoma a caminhada sem mudar sua posição. Os botões “Menu / Esc” também permitem abrir o menu pelo mouse ou toque. As antigas vistas de maquete foram retiradas da interface. Abrir o editor pausa os controles de caminhada para permitir a digitação.

## Gerar versão de produção

```powershell
npm.cmd run build
npm.cmd run preview
```

Tecnologias: Three.js, OrbitControls e Vite. Não são necessários modelos 3D externos.

## Programar nos PCs

Clique em um monitor ou gabinete para abrir o editor. A sala ocupa toda a tela, sem cabeçalho. O editor segue a organização visual do VS Code: barra de atividades, menus, explorador de pastas, abas de arquivos, breadcrumbs, Monaco com minimapa, busca no projeto, paleta de comandos, problemas de sintaxe, terminal local e barra de status. Os seis computadores têm projetos independentes com salvamento no navegador. Os arquivos da versão anterior são preservados na pasta `meus-programas`.

O projeto inicial é adaptado de [Bancada-com-OpenCV](https://github.com/vinlkt/Bancada-com-OpenCV), com firmware C++ e configuração PlatformIO. O controle Python foi adaptado para entrada manual, sem câmera, reconhecimento de gestos ou dependências de visão computacional. As saídas são `saida1` a `saida6`, associadas a GPIO 23, 17, 21, 19, 18 e 5, usando o tópico `projeto/esp32/saidas`. As credenciais originais foram substituídas por placeholders. Os arquivos locais estão em `examples/bancada-esp32`.

É possível criar e renomear arquivos, importar arquivos de até 1 MB, exportar um arquivo ou baixar todo o projeto em ZIP. Ctrl+S salva; Ctrl+P abre arquivos; Ctrl+Shift+P abre a paleta; Ctrl+J alterna o terminal; F2 renomeia; F5 executa JavaScript ou aplica um JSON de saídas à simulação. O terminal aceita `ajuda`, `executar [arquivo]`, `parar`, `status`, `saidas`, `abrir caminho` e `limpar`. Os dois PCs da mesma cabine compartilham o estado da bancada virtual.

A seleção inclui as linguagens disponíveis no Monaco, como Python, JavaScript, C/C++, C#, Java e texto livre, além de Structured Text para CLP. Editar e exportar estão disponíveis para todas. A execução integrada é **JavaScript em uma simulação local** com uma API `bancada`: `empurrar`, `pegar`, `girar(0 | 180)`, `soltar`, `repor`, `estado`, `esperar(ms)` e `publicar(saidas)`. Os comandos retornam promessas e devem ser aguardados com `await`. O painel mostra peças restantes, ventosa, ângulo, transferências e as seis saídas virtuais, com mensagens de erro para sequências inválidas. “Parar” encerra a execução, que também tem um limite de 20 segundos.

Esta versão não compila Python/C++/outras linguagens nem envia comandos para uma ESP32 ou bancada física. Isso exige um ambiente de execução externo, firmware e uma interface de comunicação próprios. A simulação fica no painel do editor e nas telas dos PCs; as peças da maquete 3D permanecem estáticas para preservar a disposição dos equipamentos e suportes.

Os fios externos e as mangueiras pneumáticas usam trajetos verificados contra os volumes dos objetos, com margem para a espessura dos cabos. Conectores são pontos de contato intencionais. Os fios acompanham os tampos e as canaletas fixadas às paredes lateral e traseira. Presilhas com bases e suportes ligados a superfícies reais sustentam os fios e as mangueiras; os pontos de fixação são encontrados por interseção com as malhas, não por posição aproximada. Os trajetos reservam espaço para não cruzar outros fios. O resumo `window.roomSummary` inclui as verificações `cableAudit`, `hoseAudit`, `furnitureAudit` e `cableSupportAudit`.

Para verificar os desvios contra painéis e a separação de fios que se cruzariam:

```powershell
node --test tests/cable-routing.test.js
```
