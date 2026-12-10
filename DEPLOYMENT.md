# MOS ko free mein online karna — step by step

**Plan:** GitHub (code, PRIVATE) → MongoDB Atlas (database) → Render (backend API + website)

> Pehle ye padhein
> * Render free backend **15 min idle** rehne par so jata hai; pehli request par ~1 minute lagta hai.
> * Render free par **Shell / one-off jobs nahi** milte — isliye admin account aap **apne computer se** banate hain (Step 3).
> * Vercel ka free (Hobby) plan sirf **non-commercial personal use** ke liye hai. Business ke liye website bhi Render Static Site par rakhein (free).
> * Free Render disk **ephemeral** hai — server par save ki hui files redeploy par ud jati hain (database Atlas mein safe rehta hai).

## Secrets kahan rehte hain
| Cheez | Kahan rakhein | GitHub par jayegi? |
|---|---|---|
| Atlas password / connection string | Render dashboard → Environment + aapke computer ki `backend/.env` | **Nahi** |
| JWT_SECRET | Render khud generate karta hai (`render.yaml`) | **Nahi** |
| Gmail app password (SMTP) | Render dashboard → Environment | **Nahi** |
| `.env` file | sirf aapke computer par — `.gitignore` ise block karta hai | **Nahi** |

Push se pehle check: `git status` mein `.env` kabhi nahi dikhni chahiye. Pakka karne ke liye: `git check-ignore -v backend/.env`

## Step 1 — GitHub
1. https://github.com par account banayein. 2. **New repository** → naam `mos` → **Private** → *Create* (README/.gitignore add NA karein).
3. https://git-scm.com se Git install karein. Project folder (`mos`) mein terminal kholein:
```
git init
git branch -M main
git add .
git status          <- yahan .env / node_modules NAHI dikhna chahiye
git commit -m "MOS first version"
git remote add origin https://github.com/<aapka-username>/mos.git
git push -u origin main
```
(Login ke liye browser khulega — GitHub password nahi, browser sign-in chalta hai.)

## Step 2 — MongoDB Atlas
1. https://cloud.mongodb.com → sign up → **Create** → **Free** cluster, region Mumbai/nearest, naam `mos-cluster`.
2. **Database Access → Add New Database User** → username `mos_app`, password **sirf letters+numbers, 20+ characters** (special characters URL mein tootte hain) → role: *Read and write to any database*.
3. **Network Access → Add IP Address → Allow access from anywhere (0.0.0.0/0)** (Render free ka fixed IP nahi hota; isliye password lamba rakhein).
4. **Database → Connect → Drivers** → connection string copy karein aur `<password>` ki jagah apna password, aur `.net/` ke baad database naam daalein:
```
mongodb+srv://mos_app:APKAPASSWORD@mos-cluster.xxxxx.mongodb.net/marketing_operating_system?retryWrites=true&w=majority
```

## Step 3 — Apna admin banayein (apne computer se, ek hi baar)
`backend/.env` mein (ye file GitHub par nahi jati):
```
MONGODB_MODE=atlas
MONGODB_ATLAS_URI=<upar wali string>
JWT_SECRET=kuch_bhi_lamba_local_ke_liye_1234567890abcdef
```
Phir:
```
cd backend
npm install
npm run create-admin       <- naam, email, strong password puchega
```
> `npm run seed` live database par **na** chalayein (demo users + public passwords banata hai; Atlas par blocked hai).

## Step 4 — Render par deploy (Blueprint)
1. https://render.com → GitHub se sign up → **New + → Blueprint** → apni `mos` repo select karein (`render.yaml` apne aap padh liya jata hai).
2. Jo values puchi jayein:
   * `MONGODB_ATLAS_URI` → Step 2 wali string
   * `CLIENT_URL` → abhi `https://mos-frontend.onrender.com` (baad mein sahi karenge)
   * `VITE_API_URL` → `https://mos-backend.onrender.com/api`
   * `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`, `COMPANY_NAME` → Gmail App Password (OTP/forgot-password ke liye zaroori)
3. **Apply** → 5–10 min wait. Dono services ke asli URL dashboard mein dikhenge.
4. Agar URL alag nikle (naam pehle se liya hua tha): backend → Environment → `CLIENT_URL` = frontend ka asli URL (bina `/` ke); frontend → Environment → `VITE_API_URL` = `https://<backend-asli-url>/api` → **Manual Deploy → Deploy latest commit** (VITE_ values build ke waqt bakar jati hain, isliye rebuild zaroori).

## Step 5 — Test
* `https://<backend>/api/system/health` → `"success": true`
* Website kholein → login (Step 3 wala admin) → **My Account** se **Two-Step Verification ON** karein.

## Agar kuch na chale
| Dikhta hai | Matlab / fix |
|---|---|
| Backend logs: `CONFIG ERROR: ...` | Server jaan-boojh kar nahi chala — dashboard mein wo variable theek karein |
| Browser: CORS error | `CLIENT_URL` galat hai (frontend ka exact URL) |
| Login par "Network Error" | `VITE_API_URL` galat/khali — theek karke rebuild karein |
| Logs: `MongooseServerSelectionError` | Atlas Network Access `0.0.0.0/0` ya password galat |
| 2-step login: "Could not send the verification code" | SMTP variables galat — Gmail **App Password** use karein |
| Page refresh par 404 | frontend service par rewrite rule (`render.yaml` mein hai) |
| Pehla page 1 minute le raha | free backend so gaya tha — normal |

## Agar galti se secret GitHub par chala gaya
File delete karna kaafi **nahi** (history mein rehti hai). Turant: Atlas ka DB password badlein, Render mein `JWT_SECRET` regenerate karein, Gmail App Password revoke karein.
