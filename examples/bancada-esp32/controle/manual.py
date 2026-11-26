"""Controle manual das seis saídas MQTT da ESP32."""
import argparse
import json
from paho.mqtt import client as mqtt

TOPICO = "projeto/esp32/saidas"
GPIO = {"saida1": 23, "saida2": 17, "saida3": 21,
        "saida4": 19, "saida5": 18, "saida6": 5}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--broker", required=True)
    parser.add_argument("--port", type=int, default=1883)
    args = parser.parse_args()
    cliente = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2,
                          client_id="bancada-controle-manual")
    estados = {saida: False for saida in GPIO}
    cliente.connect(args.broker, args.port, keepalive=60)
    cliente.loop_start()
    print("Comandos: saida1 on | saida1 off | status | sair")
    try:
        while True:
            partes = input("bancada> ").strip().lower().split()
            if partes == ["sair"]:
                break
            if partes == ["status"]:
                print(json.dumps(estados, indent=2))
                continue
            if (len(partes) != 2 or partes[0] not in estados
                    or partes[1] not in ("on", "off")):
                print("Informe uma saída de saida1 a saida6 e on/off.")
                continue
            estados[partes[0]] = partes[1] == "on"
            mensagem = json.dumps(estados)
            cliente.publish(TOPICO, mensagem, qos=0, retain=False)
            print(mensagem)
    finally:
        cliente.loop_stop()
        cliente.disconnect()


if __name__ == "__main__":
    main()
