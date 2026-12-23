# Como Conectar seu Canal Existente do YouTube (OAuth 2.0 Oficial)

Este projeto usa a **YouTube Data API v3** oficial — nenhuma senha é salva no código e `client_secret.json` / `token.json` já estão bloqueados no `.gitignore`.

## Passo a Passo (leva ~3 minutos, 100% gratuito)

1. Acesse o [Google Cloud Console](https://console.cloud.google.com/) e crie um projeto (ex.: `rail-shorts-studio`).
2. Vá em **APIs e Serviços → Biblioteca**, procure por **YouTube Data API v3** e clique em **Ativar**.
3. Vá em **APIs e Serviços → Tela de permissão OAuth**:
   - Tipo: **Externo**
   - Preencha nome do app e seu e-mail.
   - Em **Usuários de teste**, adicione o e-mail Google do seu canal do YouTube.
4. Vá em **APIs e Serviços → Credenciais → Criar Credenciais → ID do cliente OAuth**:
   - Tipo de aplicativo: **App para computador (Desktop app)**.
   - Baixe o JSON e salve como:
     `integrations/youtube/client_secret.json`
5. Instale as bibliotecas do Google no ambiente `.venv`:
   ```powershell
   uv pip install --python .venv\Scripts\python.exe google-api-python-client google-auth-oauthlib google-auth-httplib2
   ```
6. Faça o primeiro upload de teste como **privado** (vai abrir o navegador uma única vez para autorizar seu canal):
   ```powershell
   .venv\Scripts\python.exe integrations\youtube\upload_short.py `
     --file "project\out\why_train_wheels_are_cones_15s.mp4" `
     --title "Why Train Wheels Are Crooked on Purpose #shorts #trains #engineering" `
     --description "Two rival railroads race around Devil's Canyon..." `
     --tags "train wheels,engineering,shorts,railroad" `
     --privacy private
   ```
7. A partir daí, o `token.json` fica salvo localmente e os próximos uploads serão automáticos!

> **Dica:** sempre publique primeiro com `--privacy unlisted` ou `private` para conferir no YouTube Studio antes de deixar público.
