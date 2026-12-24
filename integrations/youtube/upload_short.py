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


def set_thumbnail(youtube, video_id: str, thumb_path: str, wait_sec: int = 60):
    import time
    from googleapiclient.http import MediaFileUpload

    if not os.path.exists(thumb_path):
        raise FileNotFoundError(f"Thumbnail not found: {thumb_path}")

    # Wait until processing succeeds so YouTube does not silently drop Shorts thumbnails
    deadline = time.time() + wait_sec
    while time.time() < deadline:
        res = youtube.videos().list(part="processingDetails", id=video_id).execute()
        items = res.get("items", [])
        if items:
            ps = items[0].get("processingDetails", {}).get("processingStatus")
            if ps == "succeeded":
                break
            if ps == "failed":
                print(f"Warning: video processing failed; skipping thumbnail upload.")
                return None
        time.sleep(3)

    ext = Path(thumb_path).suffix.lower()
    mime = "image/png" if ext == ".png" else "image/jpeg"
    media = MediaFileUpload(thumb_path, mimetype=mime, resumable=False)
    resp = youtube.thumbnails().set(videoId=video_id, media_body=media).execute()
    print(f"Thumbnail uploaded for {video_id}: {thumb_path}")
    return resp


def upload_video(video_path: str, title: str, description: str, tags: list[str], privacy: str, category_id: str = "28", lang: str | None = None, thumbnail_path: str | None = None):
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
    if thumbnail_path:
        try:
            set_thumbnail(youtube, vid_id, thumbnail_path)
        except Exception as e:
            print(f"Warning: could not set custom thumbnail automatically ({e}). Upload it manually in YouTube Studio.")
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
    p.add_argument("--thumbnail", default=None, help="Optional path to 9:16 custom cover (JPEG/PNG)")
    args = p.parse_args()

    tags = [t.strip() for t in args.tags.split(",") if t.strip()]
    upload_video(args.file, args.title, args.description, tags, args.privacy, args.category, args.lang, args.thumbnail)


if __name__ == "__main__":
    main()
