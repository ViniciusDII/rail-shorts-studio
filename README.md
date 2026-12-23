# Rail Shorts Studio

Estúdio local **100% gratuito** para produzir Shorts verticais (9:16, 720×1280, 30 fps) no estilo **2.5D stickman em mundo 3D toon-shaded** (inspirado em *Why Perfect Railroads Don't Work* / Ricks Clips), com narração `edge-tts`, alinhamento palavra por palavra com `faster-whisper`, trilha/SFX procedurais e render leve via **Three.js + Playwright** (além de Blender 5.2 disponível na máquina para cenas mais pesadas).

## Estrutura do Repositório

- `assets/walk_layers_40/` — Sprites e camadas de walk cycle copiadas do kit do usuário (`ricks-clips-kit.zip` em `Downloads` estava com 0 bytes / incompleto).
- `project/` — Projeto piloto de **15 segundos**: *Why Train Wheels Are Cone-Shaped*:
  - `script.txt` — Roteiro em inglês (fórmula Hook → Setting → Escalation → Twist).
  - `PLAN.md` — Shot plan com 6 planos dinâmicos (≤ 81 frames cada, sem ângulos repetidos).
  - `align_words.py` — Normaliza o áudio para 15.0 s e alinha palavra por palavra com `faster-whisper`.
  - `web/` — Motor Three.js (`index.html`, `paint.js`, `motion.js`, `toon.js`, `story.js`, `lib/three.module.js`).
  - `render.mjs` — Renderizador headless via Playwright + servidor HTTP embutido (suporta `RESUME=1`).
  - `audio.py` & `mix.py` — Trilha e SFX procedurais (música para no twist + mix `-14 LUFS`).
  - `make_captions.py` — Legendas ASS palavra por palavra centralizadas no terço inferior.
  - `qa_verify.py` — Verificação de codecs, volume, luminância, congelamentos e contact sheet 5×3.
  - `out/` — MP4 final, contact sheet, 3 thumbnails e `upload_details.md`.
- `integrations/youtube/` — Script oficial de upload via **YouTube Data API v3 (OAuth 2.0)** e guia de configuração.

## Skills Instaladas (`C:\Users\vinicius_Cassio\.agents\skills\`)

1. `short-3d-blender` (de `videoSKILL.md`)
2. `threejs-skills` (18 skills: `animation`, `asset-pipeline`, `audio`, `exporters`, `fundamentals`, `geometry`, `interaction`, `labels`, `lighting`, `loaders`, `materials`, `performance`, `physics`, `postprocessing`, `react-three-fiber`, `shaders`, `textures`, `webxr`)
3. `watch` (de `bradautomates/claude-video`)
4. `rea-video` (de `JuneYaooo/rea-video`)
5. `shot-director` e `still-to-film` (de `AustinZ21/cinematic-skills`)
6. `webapp-testing` (de `anthropics/skills`)
7. `agent-reach` (já instalada)

## Auditoria de MCPs (nenhum pago foi configurado)

Seguindo a regra de manter tudo gratuito e sem editar `mcp_config.json` sem credenciais/autorização:

| MCP / Repo | Status | Motivo / Requisito |
|---|---|---|
| `KyaniteLabs/kinocut` (`mcp-video`) | Não configurado | Local/gratuito (exige `ffmpeg` no PATH + `kinocut`). Pode ser adicionado futuramente se desejar. |
| `AceDataCloud/SeedanceMCP` | Não configurado | Exige token pago. |
| `Anil-matcha/Seedance-2-API` | Não configurado | Exige `MUAPI_API_KEY`. |
| Higgsfield / ElevenLabs / Opus Clip | Não configurado | Exigem conta/chave de API. |
| `Ambrose1/Smart-Clip-MCP` | Não configurado | Exige `OPENAI_API_KEY`. |
| `AH64-dll/OpenEdit` | Não configurado | Servidor local opcional (FFmpeg/MLT). |

## Como reproduzir em outra máquina

```powershell
# 1. Clonar o repositório
git clone <URL_DO_REPOSITORIO>
cd rail-shorts-studio

# 2. Ambiente Python
uv venv .venv --python 3.12
uv pip install --python .venv\Scripts\python.exe numpy Pillow edge-tts faster-whisper scipy

# 3. Ambiente Node + Playwright
cd project
npm.cmd install playwright
npx.cmd playwright install chromium

# 4. Renderizar e montar o vídeo
node render.mjs frames "0-449"
..\.venv\Scripts\python.exe audio.py
..\.venv\Scripts\python.exe mix.py
..\.venv\Scripts\python.exe make_captions.py
..\.venv\Scripts\python.exe qa_verify.py
```

## Ferramentas Locais Detectadas
- Blender **5.2** (`C:\Program Files\Blender Foundation\Blender 5.2\blender.exe`)
- FFmpeg / FFprobe **9.1**
- Git, GitHub CLI (`gh`), Node.js, `uv` / `uvx`
