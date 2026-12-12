import requests
import json

url = "https://www.chatbase.co/api/chat/jKPR-WNNszOm_GRSBy4V1"

headers = {
    "Content-Type": "application/json",
    "Accept": "text/event-stream",
    "Origin": "https://www.visitcartagena.com.co",
    "Referer": "https://www.visitcartagena.com.co/prices"
}

payload = {
    "user": {
        "anon_user_id": "dbd3c9e1-eaf1-4ecd-b218-31ec929d4935"
    },
    "timezone": "America/Bogota",
    "chatbotId": "jKPR-WNNszOm_GRSBy4V1",
    "conversationId": "ba1c2376-c208-48d1-9422-92c59d4cc2d2",
    "message": "¿Dónde queda el Getsemaní?",
    "clientInitialMessages": [],
    "channel": "chat_widget",
    "embedOrigin": "https://www.visitcartagena.com.co/prices"
}

try:
    print("Enviando petición a Chatbase...")

    response = requests.post(
        url,
        headers=headers,
        json=payload,
        stream=True,
        timeout=60
    )

    print(f"\nHTTP Status: {response.status_code}")
    print(f"Content-Type: {response.headers.get('Content-Type')}")

    response.raise_for_status()

    print("\nRespuesta del chatbot:\n")

    for line in response.iter_lines(decode_unicode=True):
        if not line:
            continue

        if line.startswith("data: "):
            data = line[6:]

            if data == "[DONE]":
                break

            try:
                event = json.loads(data)

                if event.get("type") == "text-delta":
                    print(event.get("delta", ""), end="", flush=True)

            except json.JSONDecodeError:
                pass

    print()

except requests.exceptions.HTTPError as e:
    print(f"Error HTTP: {e}")
    print(response.text)

except requests.exceptions.ConnectionError as e:
    print(f"Error de conexión: {e}")

except requests.exceptions.Timeout:
    print("La petición superó el tiempo de espera.")

except requests.exceptions.RequestException as e:
    print(f"Error: {e}")

