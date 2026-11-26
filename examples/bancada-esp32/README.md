# Bancada ESP32

Projeto de controle baseado em https://github.com/vinlkt/Bancada-com-OpenCV.

- `src/main.cpp`: firmware Arduino/ESP32 adaptado do repositório.
- `platformio.ini`: configuração original para ESP32 DOIT DevKit V1.
- `controle/manual.py`: exemplo de publicação manual dos estados por MQTT.
- `controle/saidas.json`: formato de mensagem com seis saídas booleanas.
- `controle/simulacao.js`: exemplo executável apenas na bancada virtual.

As saídas usam GPIO 23, 17, 21, 19, 18 e 5, nessa ordem, e o tópico
`projeto/esp32/saidas`. O rótulo do segundo GPIO no log serial foi corrigido
para 17. As credenciais de rede foram substituídas por campos para preencher.
O prefixo de identificação da ESP32 e as mensagens foram adaptados para controle manual.

Para usar fora da simulação, abra esta pasta no VS Code com PlatformIO,
configure a rede e o broker no firmware e use o ambiente do seu equipamento.
O exemplo Python requer `pip install -r controle/requirements.txt` e é iniciado
com `python controle/manual.py --broker ENDERECO_DO_BROKER`.

O navegador permite editar e exportar todos os arquivos. Ele executa
`controle/simulacao.js` e aplica o JSON a saídas virtuais, sem conexão MQTT
com equipamentos reais. A associação de cada saída a um atuador deve ser
definida para a instalação; o projeto não presume essa associação.

Os arquivos de câmera, reconhecimento de gestos e modelos do repositório de
referência foram excluídos desta adaptação. Não há dependências OpenCV ou MediaPipe.
