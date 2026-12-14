# Run HemoPulse locally in VS Code

The front end is a separate, dependency-free folder. The existing FastAPI backend files are included unchanged. Start one server for the API and one for the browser page.

## 1. Open the project

In VS Code, choose **File → Open Folder…** and select the `HemoPulse` folder (the folder containing `app`, `frontend`, and `requirements.txt`).

## 2. Prepare the backend environment

Open **Terminal → New Terminal** in VS Code and run these commands from the project root:

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
```

The install needs an internet connection the first time. It may take a few minutes because the existing model uses Python packages such as OpenCV and scikit-learn.

After step 2, you can also double-click `START-HemoPulse.bat` to open the two servers in separate command windows and launch the site automatically.
## 3. Start both servers in VS Code

Choose **Terminal → Run Task…** and run these tasks in separate terminals:

1. **HemoPulse: Start backend**
2. **HemoPulse: Start frontend**

The API will be at `http://127.0.0.1:8000`; the site will be at `http://127.0.0.1:5173`.

## 4. Open the website

Open **http://127.0.0.1:5173** in your browser. The footer shows whether the front end can reach the backend. You can also open the backend health check at **http://127.0.0.1:8000/** and its API reference at **http://127.0.0.1:8000/docs**.

To stop either server, focus its VS Code terminal and press **Ctrl+C**.

## Accounts and facility directory

If sign-up displays Account signup is not configured, the front end reached the backend but Supabase settings are missing. Follow [SUPABASE-SETUP.md](SUPABASE-SETUP.md) to set the local .env and restart the backend.



Screening uses the existing model endpoint. Account sign-in and the facility directory need Supabase settings. Copy `.env.example` to `.env`, then enter your Supabase project URL and anon key there. The existing backend reads those values; the front end does not store or expose the Supabase key.

If Supabase is not configured, those two sections show the backend's connection message. The account and directory features depend on the backend's Supabase configuration and table access.

## Language selector

English is the default. The selector includes English plus the 22 languages in the Constitution's Eighth Schedule. Core navigation, screening controls, key headings, and the safety notice are bundled in the front end; server-generated API error messages may still be English. The language selection is saved in this browser. Urdu, Sindhi, and Kashmiri use right-to-left layout.

## Important screening limitation

This project model is not medically validated. Its output is not a diagnosis and must not guide care decisions. The front end keeps that limitation visible. Do not present its categories or confidence score as clinical advice.




