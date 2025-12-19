# Stock Portfolio Dashboard

A real-time stock portfolio tracking dashboard built with Next.js, React, and TypeScript.  
The application allows users to monitor their investment portfolio with live price updates, performance metrics, and detailed stock-level insights.

---

## Overview

The Stock Portfolio Dashboard is a frontend application that consumes portfolio data from a backend API and presents it in a clean, responsive interface. It focuses on real-time visibility, efficient data caching, and a smooth user experience even during network interruptions.

---

## Features

- Live portfolio tracking with price updates every 10 seconds
- Performance metrics including total investment, current value, profit or loss, and returns
- Detailed stock information:
  - Current price and day change percentage
  - Day high and low range
  - Trading volume
  - P/E ratio and EPS data
  - Portfolio allocation percentage
- Category-based organization (Technology, Finance, Healthcare, Energy, Consumer)
- Automatic localStorage caching with offline fallback
- Responsive and mobile-friendly UI using Tailwind CSS
- Connection and data freshness indicators
- Smart loading behavior (loader only on first visit, cached data on reloads)

---

## Tech Stack

- Framework: Next.js 16.0.10
- React: 19.2.1 (App Router)
- Language: TypeScript 5
- Styling: Tailwind CSS 4
- Icons: Lucide React 0.561.0
- Package Manager: npm

---

## Getting Started

### Prerequisites

- Node.js 18 or higher
- npm (included with Node.js)

---

## Installation

Clone or navigate to the project directory, then install dependencies:

```bash
npm install
```

---

## Running the Application

### Development Mode
Run the development server with hot-reloading:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

### Production Mode
For production deployment, first build the application and then start the server:

```bash
npm run build
npm run start
```

The application will be available at [http://localhost:3000](http://localhost:3000).
