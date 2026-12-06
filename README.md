**# FoundReach India 🚀**



**\*\*Find the right startup founders. Build meaningful connections. Make your outreach smarter.\*\***



**FoundReach India is a full-stack web application that helps developers and job seekers discover relevant Indian startup founders based on their technical skills, interests, and career goals.**



**Instead of manually searching for founders and writing cold emails from scratch, users can create a professional profile, explore personalized founder recommendations, and generate tailored outreach emails from one place.**



**🌐 \*\*Live Application:\*\* https://foundreachindia.vercel.app/**



**💻 \*\*GitHub Repository:\*\* https://github.com/NaimishVerma0001/india-founder-outreach**



**---**



**## ✨ Features**



**### 1. Profile Creation and CV Parsing**

**- Create a profile using personal and professional details.**

**- Upload a PDF resume for information extraction.**

**- Extract relevant skills and professional background.**

**- Add interests and preferred job roles.**

**- Secure profile access using session-based authentication.**



**### 2. Smart Founder Matching**

**- Discover Indian startup founders based on your profile.**

**- Match founders using skills, interests, and professional background.**

**- View relevant company and founder information.**

**- Explore personalized founder recommendations.**



**### 3. Founder Information and Email Verification**

**- View detailed founder profiles.**

**- Explore company information and domains.**

**- Perform DNS MX record verification for company domains.**

**- Distinguish inferred email addresses from verified information.**



**### 4. AI-Assisted Cold Email Generation**

**- Generate personalized cold email drafts.**

**- Use profile information and founder details to create relevant messages.**

**- Edit email subjects and content before sending.**

**- Reduce the effort required to write personalized outreach messages.**



**### 5. Outreach Tracker**

**- Keep track of generated outreach emails.**

**- Update and manage outreach statuses.**

**- Revisit previously generated email drafts.**

**- Maintain an organized record of outreach activities.**



**### 6. Safe Test Email Workflow**

**- Test the email workflow using your own registered email address.**

**- Supports simulated sending when SMTP credentials are not configured.**

**- Real email delivery requires SMTP configuration.**



**---**



**## 🛠️ Tech Stack**



**| Category | Technologies |**

**|---|---|**

**| Frontend | React.js, Vite, JavaScript |**

**| Styling | CSS3 |**

**| API Communication | Axios |**

**| Backend | Node.js, Express.js |**

**| Database | PostgreSQL |**

**| CV Processing | Multer, pdf-parse |**

**| AI Integration | Groq API |**

**| Email Service | Nodemailer |**

**| DNS Verification | Node.js DNS |**

**| Authentication | Session tokens, SHA-256 hashing |**

**| Frontend Deployment | Vercel |**

**| Backend Deployment | Render |**

**| Database Hosting | Neon |**



**---**



**## 🏗️ Project Architecture**



**The application follows a client-server architecture.**



**```text**

&#x20;                **User**

&#x20;                 **|**

&#x20;                 **v**

&#x20;         **React Frontend**

&#x20;            **(Vercel)**

&#x20;                 **|**

&#x20;                 **| REST API**

&#x20;                 **v**

&#x20;         **Express Backend**

&#x20;            **(Render)**

&#x20;                 **|**

&#x20;         **+-------+--------+**

&#x20;         **|       |        |**

&#x20;         **v       v        v**

&#x20;     **Neon DB   Groq API  DNS Lookup**

&#x20;         **|**

&#x20;         **v**

&#x20;    **User Profiles**

&#x20;    **Founder Data**

&#x20;    **Outreach Logs**

**```**



**---**



**## 📂 Project Structure**



**```text**

**india-founder-outreach/**

**│**

**├── client/**

**│   ├── src/**

**│   │   ├── api/**

**│   │   ├── components/**

**│   │   ├── App.jsx**

**│   │   └── index.css**

**│   ├── .env.example**

**│   └── package.json**

**│**

**├── server/**

**│   ├── data/**

**│   │   └── founders.json**

**│   ├── src/**

**│   │   ├── config/**

**│   │   ├── controllers/**

**│   │   ├── routes/**

**│   │   ├── services/**

**│   │   └── utils/**

**│   └── package.json**

**│**

**└── README.md**

**```**



**---**



**## ⚙️ Run Locally**



**### Prerequisites**



**- Node.js and npm**

**- PostgreSQL database (local or hosted)**

**- Groq API key (for AI-powered functionality)**



**### 1. Clone the repository**



**```bash**

**git clone https://github.com/NaimishVerma0001/india-founder-outreach.git**



**cd india-founder-outreach**

**```**



**### 2. Configure the backend**



**```bash**

**cd server**

**npm install**

**```**



**Create a `.env` file inside the `server` directory.**



**Configure the required environment variables:**



**```env**

**PORT=5000**

**DATABASE\_URL=your\_postgresql\_connection\_string**

**CLIENT\_URL=http://localhost:5173**

**GROQ\_API\_KEY=your\_groq\_api\_key**



**SMTP\_HOST=smtp.gmail.com**

**SMTP\_PORT=587**

**SMTP\_USER=your\_email@gmail.com**

**SMTP\_PASS=your\_gmail\_app\_password**

**```**



**SMTP credentials are optional for simulated email testing. Real email delivery requires valid SMTP credentials.**



**Start the backend:**



**```bash**

**npm run dev**

**```**



**The backend should run at:**



**```text**

**http://localhost:5000**

**```**



**### 3. Configure the frontend**



**Open another terminal:**



**```bash**

**cd client**

**npm install**

**```**



**Create a `.env` file inside the `client` directory:**



**```env**

**VITE\_API\_URL=http://localhost:5000/api**

**```**



**Start the frontend:**



**```bash**

**npm run dev**

**```**



**Open the local application at:**



**```text**

**http://localhost:5173**

**```**



**---**



**## 🌍 Deployment**



**The application is deployed using the following services:**



**| Component | Platform |**

**|---|---|**

**| Frontend | Vercel |**

**| Backend | Render |**

**| PostgreSQL Database | Neon |**



**### Frontend Environment Variable**



**Configure this in Vercel:**



**```env**

**VITE\_API\_URL=https://india-founder-outreach.onrender.com/api**

**```**



**### Backend Environment Variable**



**Configure the frontend origin in Render:**



**```env**

**CLIENT\_URL=https://foundreachindia.vercel.app**

**```**



**Also configure your database connection and other required backend environment variables.**



**\*\*Important:\*\* Never commit `.env` files, API keys, database credentials, or SMTP passwords to GitHub.**



**---**



**## 🔐 Security Considerations**



**- Session tokens are stored as SHA-256 hashes in the database.**

**- Protected profile and outreach operations require session authorization.**

**- Test email functionality is restricted to the user's registered email address.**

**- API credentials and environment-specific configuration should remain outside version control.**

**- CORS is configured to allow the deployed frontend to communicate with the backend.**



**---**



**## 🚧 Current Limitations**



**- Actual email delivery requires SMTP credentials.**

**- Without SMTP configuration, email sending operates in simulated mode.**

**- Founder recommendations depend on the available founder dataset and matching logic.**

**- DNS MX verification checks domain mail-exchange records; it does not independently verify ownership of an individual email address.**



**---**



**## 🎯 Future Improvements**



**- Expand the Indian startup founder database.**

**- Improve matching relevance and ranking.**

**- Add more detailed outreach analytics.**

**- Introduce follow-up reminders.**

**- Support additional email providers.**

**- Improve profile recommendations using richer professional context.**



**---**



**## 👨‍💻 Author**



**\*\*Naimish Verma\*\***



**B.Tech – Information Technology**



**Interested in Software Development, Full-Stack Engineering, and building practical products.**



**- GitHub: https://github.com/NaimishVerma0001**



**---**



**## 📄 License**



**This project is currently a personal project. No open-source license has been specified.**

