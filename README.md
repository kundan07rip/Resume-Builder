# 🎓 Poornima University — AI Resume Builder

![Poornima Theme Applied](C:\Users\Kundan\.gemini\antigravity\brain\aedbbe98-d7bb-45b1-9b99-2819c94f41c7\poornima_redesign_verify_1772000811177.png)

A modern, fast, and secure student resume builder specifically designed for **Poornima University** students. Built with Next.js, React, and fully themed to match the official Poornima University design system.

## ✨ Features

- **🏛️ Official PU Theme:** Exact color matching (Navy & Gold), typography, and layout of the official Poornima University portal.
- **🤝 Partner Integrated:** Features the official Rajasthan Royals partner logo.
- **⚡ AI Text Enhancement:** Built-in AI grammar and vocabulary polish for professional summaries and project bullets, powered by Groq API (or seamless offline fallback).
- **📝 Instant `.docx` Export:** Generates perfectly formatted, ATS-friendly Word documents natively in the browser without server round-trips.
- **📱 Fully Responsive:** Works perfectly on desktop, tablet, and mobile browsers.
- **🔒 Privacy First:** 100% client-side rendering. Personal data is never stored on a database; everything remains in your local browser until you download the document.

## 🛠️ Tech Stack

- **Framework:** [Next.js 14](https://nextjs.org/) (App Router)
- **Library:** [React 19](https://react.dev/)
- **Styling:** Vanilla CSS (Custom Design System tokens)
- **Document Generation:** [docx](https://docx.js.org/)
- **Icons:** [Lucide React](https://lucide.dev/)
- **Language:** TypeScript

## 🚀 Getting Started

To run the application locally on your machine:

1. **Clone the repository:**
   ```bash
   git clone https://github.com/kundan07rip/Resume-Builder.git
   cd Resume-Builder
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Start the development server:**
   ```bash
   npm run dev
   ```

4. **Open in browser:**
   Navigate to [http://localhost:3000](http://localhost:3000)

## 🤖 AI Enhancement Setup (Optional)

The application features an AI text polisher. By default, it will gracefully fall back to a basic local enhancement if no API key is provided. To enable the smart AI:

1. Get a free API key from [Groq Console](https://console.groq.com/).
2. Create a `.env.local` file in the root directory.
3. Add your key:
   ```env
   GROQ_API_KEY=gsk_your_api_key_here
   ```

*(Alternatively, users can input their own Google AI Studio key directly in the UI modal if deployed publicly).*

## 📦 Deployment

This project is optimized for a zero-configuration deployment to [Vercel](https://vercel.com).
Simply connect this GitHub repository to Vercel and it will deploy instantly. Don't forget to add your `GROQ_API_KEY` to Vercel's Environment Variables if you are using one.

---
*Built for the students of Poornima University.*
