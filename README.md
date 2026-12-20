# MedDetect: AI Medicine Identification

## Group members
- Dua Mehmood: 241391
- Muattar Imam: 241451
- Mahnoor: 241453

A web application that identifies a medicine tablet from a photo.
Semester project for Web Engineering & AI (BSAI-5B). The AI part reuses our finished Deep Learning project (OGYEIv2 tablet dataset, Custom CNN and EfficientNet-B0).

## 1. Project overview
Users create an account, upload a photo of one tablet, choose a model and receive the three most likely medicines with confidence scores. Every prediction is saved to MongoDB, so users can review their history, and charts show model quality and live usage. Admins manage users and models.

## 2. Problem statement
Loose tablets outside their packaging are hard to recognise, and mistaking one medicine for another can be dangerous. We use computer vision to narrow the possibilities down, and the app warns clearly when the model is unsure.

**MedDetect gives an AI estimate, not medical advice. Never take a medicine based only on its result.**

## 3. Objectives
- Wrap the existing deep learning models in a secure web application.
- Compare a Custom CNN with a fine-tuned EfficientNet-B0 in the open.
- Keep results honest: historical report results and live app statistics are always labelled and kept separate.
- Practise Next.js (CSR, SSG, ISR), FastAPI, JWT authentication, role-based access and MongoDB.

## 4. Technology stack

Frontend --> Next.js (App Router), React, Tailwind CSS, Recharts
Backend --> FastAPI, Pydantic, PyTorch (TorchScript), PyJWT, bcrypt
Database --> MongoDB Community Server (local)
Authentication -> JWT with the OAuth2 password flow

## 5. Dataset
**OGYEIv2** (Kaggle: https://www.kaggle.com/datasets/richardradli/ogyeiv2).
4,480 original images, 4,206 after preprocessing, 112 classes, 224 x 224 RGB. Split: 2,862 train / 672 validation / 672 test.
The 672 test images are in `backend/data/test/` (they are used to compute the confusion matrix and ROC curve).

## 6. Model comparison (results from our Deep Learning report)
| Model | Accuracy | Precision | Recall | F1 | Parameters | Epochs | GMACs |
| Custom CNN | 80.51% | 81.73% | 80.51% | 79.60% | 2,382,672 | 50 | 2.82 |
| **EfficientNet-B0** (used by default) | **98.66%** | 99.00% | 98.66% | 98.61% | 4,151,020 | 30 | 0.39 |

Other report results: GPU training was 39.2 times faster than CPU, and strong augmentation lowered the Custom CNN to 53.42% (so the final Custom CNN was trained without augmentation).

## 7. Actual results in this application
When the backend starts for the first time, it predicts the 672 test images with the deployed EfficientNet-B0 and stores the result in MongoDB (`model_metrics`, source `live_evaluation`). On our test run this reproduced **accuracy 98.66%** (macro precision 99.00%, recall 98.66%, F1 98.61%). The confusion matrix and ROC curve on the Metrics page come from this evaluation.

## 8. Folder structure
```
MedDetect/
  README.md   .env.   .gitignore
  notebooks/            the three notebooks (preprocessing, Custom CNN, EfficientNet-B0)
  backend/
    main.py  config.py  database.py  auth.py  dependencies.py  schemas.py  models.py  exceptions.py
    create_admin.py     creates the first admin from the terminal
    routers/            auth.py  predictions.py  metrics.py  admin.py
    pipeline/           gather.py  clean.py  features.py  model.py  evaluate.py   (the 5 AI pipeline stages)
    ml/                 efficientnet_b0_torchscript.pt, class_names.json, efficientnet_b0_normalization.json
    data/test/          672 test images (112 class folders)
  frontend/
    app/                pages (landing, login, register, workspace, dashboard, history, models, performance, metrics, admin)
    components/         Navbar, Footer, Button, FormInput, Loader, Alert, StatTile, ChartCard, PredictionCard, ImageDropzone, ProtectedRoute, charts/
    hooks/              useAuth, useFetch
    lib/                api.js, projectInfo.js
```
About the pipeline: **gather** and **clean** were done in `notebooks/01_preprocessing.ipynb`. `pipeline/gather.py` and `pipeline/clean.py` port those steps, so they can be re-run on the raw dataset (`python -m pipeline.clean --check` reports blank, duplicate and outlier images). **Features** (`features.py`) is used for every prediction. **Model** (`model.py`) loads the models once at startup. **Evaluate** (`evaluate.py`) produces the metrics. No training code is duplicated: training stays in the notebooks.

## 9. Setup

**Needed:** Python 3.11 to 3.13, Node.js 20.9 or newer, MongoDB Community Server.

### MongoDB setup
The default address is `mongodb://localhost:27017`. The database `MedDetect` and its collections (`users`, `predictions`, `model_metrics`, `activity_logs`) are created automatically.

### Environment configuration
```
MONGODB_URI= 
DATABASE_NAME=MedDetect
JWT_SECRET_KEY=<a long random text>
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
FRONTEND_URL=http://localhost:3000
BACKEND_URL=http://localhost:8000
```
Make a secret with `python -c "import secrets; print(secrets.token_hex(32))"`. If `MONGODB_URI` is missing or invalid, the API still starts and answers database requests with a clear 503 error. If `JWT_SECRET_KEY` is missing the API refuses to start.

### Backend setup
```
cd backend
py -3.13 -m venv .venv
.venv\Scripts\activate          
pip install -r requirements.txt
```
`requirements.txt` pins `torch<2.16`, because torch 2.16 removed `torch.jit.load`, which loads our TorchScript models.

### Frontend setup
```
cd frontend
npm install
```

## 10. How to run
Terminal 1 (backend, from `backend/` with the virtual environment active):
```
uvicorn main:app --reload
```
Terminal 2 (frontend, from `frontend/`):
```
npm run dev
```
Open http://localhost:3000. The API documentation is at http://localhost:8000/docs.
For a production build we can use `npm run build` and `npm start`.

**First admin:** register normally, then run (from `backend/`): `python create_admin.py <username> <email> "<full name>"`. It asks for a password in the terminal. Admins can also promote other users on the Admin page.

## 11. API overview
| Method | Endpoint | Access | Purpose |
| POST | `/register` | public | create an account |
| POST | `/token` | public | log in (username or email), returns a JWT |
| GET | `/users/me` | user | current user |
| POST | `/predict` | user | upload a JPG/PNG and predict (max 5 MB) |
| GET | `/predictions` | user | own history (search and model filter) |
| GET | `/predictions/stats` | user | own live statistics |
| GET / DELETE | `/predictions/{id}` | owner | one prediction / delete it |
| GET | `/metrics` | user | evaluation, confusion matrix, ROC |
| GET | `/metrics/model-comparison` | public | report results of both models |
| GET | `/admin/users`, `/admin/predictions`, `/admin/logs`, `/admin/stats`, `/admin/pipeline` | admin | monitoring |
| PUT / DELETE | `/admin/users/{id}/role`, `/admin/users/{id}` | admin | user management |
| POST | `/admin/model/reload`, `/admin/pipeline/evaluate` | admin | reload models, re-run evaluation |

## 12. Authentication and roles
- Passwords are hashed with bcrypt. Login returns a JWT (30 minutes by default). The frontend stores it in the browser's `localStorage` and sends it as a Bearer token.
- Roles: `user` and `admin`. Nobody can register as an admin. Wrong or missing tokens get 401, a wrong role gets 403, and users can only see and delete their own predictions.
- CORS allows only `FRONTEND_URL`. Uploads are checked for type, size and real image content.
- Only a small thumbnail (about 3 KB) of each photo is stored with the prediction, not the full image.

## 13. Pages and rendering
| Page | Rendering |
| `/` landing, `/models` documentation | SSG |
| `/performance` public model performance | ISR (revalidates every 60 s) |
| `/login`, `/register`, `/workspace`, `/dashboard`, `/history`, `/metrics`, `/admin` | CSR (private pages are protected) |

## 13. Changing the theme
The colours are defined at the top of `frontend/app/globals.css`. we can Change them there and the whole site follows.

## 16. Known limitations
- The model knows 112 medicines only and it was trained on close-up crops. The workspace has an optional zoom so the tablet fills the frame.
- TorchScript is deprecated in newer PyTorch. The app works with `torch<2.16`.
- Ordinary phone photos with unusual backgrounds will probably score lower than the test set.