"""Official YouTube Data API v3 uploader for YouTube Shorts (OAuth 2.0).

Requirements (install only when ready to upload):
  uv pip install --python .venv\\Scripts\\python.exe google-api-python-client google-auth-oauthlib google-auth-httplib2

Usage:
  .venv\\Scripts\\python.exe integrations\\youtube\\upload_short.py ^
      --file project\\out\\why_train_wheels_are_cones_15s.mp4 ^
      --title "Why Train Wheels Are Crooked on Purpose #shorts #trains #engineering" ^
      --description "Two rival railroads race around Devil's Canyon..." ^
      --tags "train wheels,engineering,shorts,railroad" ^
      --privacy private
"""
import argparse
import os
from pathlib import Path

SCOPES = [
    "https://www.googleapis.com/auth/youtube.upload",
    "https://www.googleapis.com/auth/youtube.readonly",
]
HERE = Path(__file__).resolve().parent
CLIENT_SECRET = HERE / "client_secret.json"
TOKEN_FILE = HERE / "token.json"


def get_authenticated_service():
    from google.auth.transport.requests import Request
    from google.oauth2.credentials import Credentials
    from google_auth_oauthlib.flow import InstalledAppFlow
    from googleapiclient.discovery import build

    creds = None
    if TOKEN_FILE.exists():
        creds = Credentials.from_authorized_user_file(str(TOKEN_FILE), SCOPES)
    if not creds or not creds.valid:
        if creds and creds.expired and creds.refresh_token:
            creds.refresh(Request())
        else:
            if not CLIENT_SECRET.exists():
                raise FileNotFoundError(
                    f"Missing {CLIENT_SECRET}. Follow README_YOUTUBE.md to download your OAuth client JSON."
                )
            flow = InstalledAppFlow.from_client_secrets_file(str(CLIENT_SECRET), SCOPES)
            creds = flow.run_local_server(port=0)
        TOKEN_FILE.write_text(creds.to_json(), encoding="utf-8")
    return build("youtube", "v3", credentials=creds)


def upload_video(video_path: str, title: str, description: str, tags: list[str], privacy: str, category_id: str = "28", lang: str | None = None):
    from googleapiclient.http import MediaFileUpload

    if not os.path.exists(video_path):
        raise FileNotFoundError(f"Video not found: {video_path}")

    youtube = get_authenticated_service()
    snippet = {
        "title": title[:100],
        "description": description,
        "tags": tags,
        "categoryId": category_id,  # 28 = Science & Technology
    }
    if lang:
        snippet["defaultLanguage"] = lang
        snippet["defaultAudioLanguage"] = lang
    body = {
        "snippet": snippet,
        "status": {
            "privacyStatus": privacy,
            "selfDeclaredMadeForKids": False,
        },
    }
    media = MediaFileUpload(video_path, chunksize=-1, resumable=True, mimetype="video/mp4")
    req = youtube.videos().insert(part="snippet,status", body=body, media_body=media)

    response = None
    while response is None:
        status, response = req.next_chunk()
        if status:
            print(f"Upload progress: {int(status.progress() * 100)}%")

    vid_id = response.get("id")
    print(f"Uploaded! Video URL: https://youtube.com/shorts/{vid_id}")
    return response


def main():
    p = argparse.ArgumentParser(description="Upload a vertical MP4 to YouTube Shorts.")
    p.add_argument("--file", required=True, help="Path to MP4 file")
    p.add_argument("--title", required=True, help="Video title (<= 100 chars)")
    p.add_argument("--description", default="", help="Video description")
    p.add_argument("--tags", default="", help="Comma-separated SEO tags")
    p.add_argument("--privacy", choices=["private", "unlisted", "public"], default="private")
    p.add_argument("--category", default="28", help="YouTube category ID (28 = Science & Tech)")
    p.add_argument("--lang", default=None, help="Optional BCP-47 language code (e.g. en, pt-BR)")
    args = p.parse_args()

    tags = [t.strip() for t in args.tags.split(",") if t.strip()]
    upload_video(args.file, args.title, args.description, tags, args.privacy, args.category, args.lang)


if __name__ == "__main__":
    main()
