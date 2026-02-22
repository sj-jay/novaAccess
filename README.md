# NovaAccess - The AI Accessibility Layer for the Web

A multi-agent AI system powered by **all 4 Amazon Nova services** that makes any website accessible in real-time for people with disabilities.

Built for the [Amazon Nova AI Hackathon](https://amazon-nova.devpost.com/) 2026.

## The Problem

1.3 billion people worldwide live with some form of disability (WHO), yet **97% of the top 1 million websites** have WCAG accessibility failures. Fixing websites one at a time takes years. NovaAccess takes a different approach: instead of fixing websites, it creates an **intelligent AI layer on top of any website** that makes it accessible instantly.

## Multi-Agent Architecture

NovaAccess uses **4 Amazon Nova AI agents** working together through a central Orchestrator:

| Agent | Nova Service | What It Does |
|---|---|---|
| **Voice Navigator** | Nova 2 Sonic | Real-time speech-to-speech web browsing |
| **Page Explorer** | Nova Act | Navigates, clicks, fills forms on behalf of users |
| **Content Interpreter** | Nova 2 Lite | Page analysis, alt-text generation, WCAG audits |
| **Semantic Indexer** | Nova Embeddings | Natural language search across page elements |

```
User Input (Voice / Text)
        |
   Orchestrator
   / |  |  \
  V  P  C  S    ← 4 Nova agents working in parallel
        |
Accessible Web Experience
```

## Features

- **Accessibility Analysis** — Enter any URL, get an AI-powered WCAG compliance score with detailed issues and fix suggestions
- **Voice Navigation** — Browse any website using natural voice commands via Nova 2 Sonic
- **Smart Automation** — Nova Act fills forms, clicks buttons, and navigates pages for users with motor disabilities
- **Semantic Search** — Find any element on any page using natural language ("Where is the login button?")
- **Content Simplification** — AI-simplified content for users with cognitive disabilities
- **Multi-Agent Dashboard** — See all 4 Nova agents coordinating in real-time

## Tech Stack

- **Frontend**: Next.js 16 (App Router) + React 19 + TypeScript + Tailwind CSS 4 + shadcn/ui
- **Backend**: Next.js API Routes + AWS SDK v3
- **AI**: Amazon Bedrock (Nova 2 Lite, Nova 2 Sonic, Nova Embeddings) + Nova Act SDK
- **Region**: us-east-1 (supports all 4 Nova services)

## Getting Started

### Prerequisites

- Node.js 18+
- AWS account with Bedrock model access enabled
- Nova Act API key (free at [nova.amazon.com/act](https://nova.amazon.com/act))

### Setup

```bash
# Install dependencies
npm install

# Configure environment
cp .env.local.example .env.local
# Edit .env.local with your AWS credentials and Nova Act API key

# Run development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to see the app.

### Environment Variables

```env
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=your-access-key
AWS_SECRET_ACCESS_KEY=your-secret-key
NOVA_ACT_API_KEY=your-nova-act-api-key
```

### Enable Bedrock Models

In the AWS Console (us-east-1), enable access to:
- `amazon.nova-2-lite-v1:0`
- `amazon.nova-2-sonic-v1:0`
- `amazon.nova-2-multimodal-embeddings-v1:0`

## Project Structure

```
src/
├── app/
│   ├── api/agents/        # Multi-agent orchestration endpoint
│   ├── api/analyze/       # Page accessibility analysis endpoint
│   ├── (dashboard)/       # Dashboard pages
│   │   ├── analyze/       # WCAG accessibility audit
│   │   ├── voice/         # Voice navigation interface
│   │   ├── automate/      # UI automation
│   │   ├── dashboard/     # Agent activity overview
│   │   └── history/       # Session history
│   └── page.tsx           # Landing page
├── components/
│   ├── agents/            # Agent status/activity components
│   ├── layout/            # App shell (sidebar)
│   └── ui/                # shadcn/ui primitives
├── lib/
│   ├── agents/            # 4 agent implementations + orchestrator
│   └── nova/              # Nova service clients (Bedrock, Sonic, Embeddings)
└── types/                 # TypeScript type definitions
```

## Commands

```bash
npm run dev       # Start dev server (http://localhost:3000)
npm run build     # Production build
npm run start     # Start production server
npm run lint      # Run ESLint
```

## Nova Service Details

| Service | Model ID | API |
|---|---|---|
| Nova 2 Lite | `amazon.nova-2-lite-v1:0` | Bedrock Converse API |
| Nova 2 Sonic | `amazon.nova-2-sonic-v1:0` | Bedrock Bidirectional Streaming |
| Nova Embeddings | `amazon.nova-2-multimodal-embeddings-v1:0` | Bedrock InvokeModel |
| Nova Act | `nova-act-latest` | Standalone Python SDK |

## License

MIT
