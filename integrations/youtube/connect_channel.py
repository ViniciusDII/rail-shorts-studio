"""Authenticate and verify connection to an existing YouTube channel via OAuth 2.0.

Looks for client_secret.json (or any client_secret*.json) in this folder,
opens the official Google sign-in flow in the browser, saves token.json
(gitignored), and prints the connected channel info.
"""
from pathlib import Path
from google.auth.transport.requests import Request
from google.oauth2.credentials import Credentials
from google_auth_oauthlib.flow import InstalledAppFlow
from googleapiclient.discovery import build

SCOPES = [
    "https://www.googleapis.com/auth/youtube.upload",
    "https://www.googleapis.com/auth/youtube.readonly",
]

HERE = Path(__file__).resolve().parent
TOKEN_FILE = HERE / "token.json"


def find_client_secret() -> Path:
    exact = HERE / "client_secret.json"
    if exact.exists():
        return exact
    matches = sorted(HERE.glob("client_secret*.json"))
    if matches:
        return matches[0]
    raise FileNotFoundError(
        f"Nenhum client_secret.json encontrado em {HERE}. "
        "Baixe o JSON do ID do cliente OAuth (Desktop app) no Google Cloud Console."
    )


def main():
    creds = None
    if TOKEN_FILE.exists():
        creds = Credentials.from_authorized_user_file(str(TOKEN_FILE), SCOPES)
    if not creds or not creds.valid:
        if creds and creds.expired and creds.refresh_token:
            creds.refresh(Request())
        else:
            secret = find_client_secret()
            print(f"Usando credencial OAuth: {secret.name}")
            flow = InstalledAppFlow.from_client_secrets_file(str(secret), SCOPES)
            creds = flow.run_local_server(port=0)
        TOKEN_FILE.write_text(creds.to_json(), encoding="utf-8")
        print(f"Token salvo em: {TOKEN_FILE}")

    youtube = build("youtube", "v3", credentials=creds)
    resp = youtube.channels().list(part="snippet,statistics", mine=True).execute()
    items = resp.get("items", [])
    if not items:
        print("ATENÇÃO: A conta Google autenticada não retornou nenhum canal do YouTube.")
        return

    for ch in items:
        sn = ch.get("snippet", {})
        st = ch.get("statistics", {})
        print("=== CANAL DO YOUTUBE CONECTADO ===")
        print(f"Nome:      {sn.get('title')}")
        print(f"Handle:    {sn.get('customUrl', 'N/A')}")
        print(f"ID:        {ch.get('id')}")
        print(f"Inscritos: {st.get('subscriberCount', 'oculto')}")
        print(f"Vídeos:    {st.get('videoCount', '0')}")


if __name__ == "__main__":
    main()
