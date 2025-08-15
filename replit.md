# MemeDate - Dating App Based on Meme Preferences

## Overview

MemeDate is a modern dating application that matches users based on their meme preferences. Users react to memes with likes or dislikes, and when two users like the same meme, they're matched and can chat for a limited time. The application features a React frontend with TypeScript, Express backend, PostgreSQL database with Drizzle ORM, and Telegram bot integration for notifications.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
The client uses React with TypeScript and follows a component-based architecture:

- **Routing**: Wouter for lightweight client-side routing
- **State Management**: React Query (TanStack Query) for server state and React hooks for local state
- **UI Framework**: Shadcn/ui components built on Radix UI primitives
- **Styling**: Tailwind CSS with custom design tokens and CSS variables
- **WebSocket**: Custom hook for real-time features like match notifications and chat

### Backend Architecture
The server implements a REST API with Express and TypeScript:

- **API Design**: RESTful endpoints for users, memes, reactions, matches, and chat
- **WebSocket Integration**: Real-time communication for matches and messaging
- **Storage Layer**: Abstract storage interface (IStorage) with in-memory implementation for development
- **Middleware**: Express middleware for logging, JSON parsing, and error handling
- **Development**: Vite integration for hot module replacement in development

### Database Schema
PostgreSQL database managed through Drizzle ORM with the following entities:

- **Users**: Profile information including name, age, bio, and optional Telegram ID
- **Memes**: Image URLs, captions, and engagement statistics
- **Reactions**: User likes/dislikes for specific memes
- **Matches**: Connections between users who liked the same meme
- **Chat Sessions**: Time-limited chat rooms for matched users
- **Messages**: Individual chat messages within sessions

### Real-time Features
- **WebSocket Server**: Handles live match notifications and chat messaging
- **Chat System**: Time-limited conversations (10 minutes) between matched users
- **Match Detection**: Automatic matching when two users like the same meme

### Authentication & User Management
- **Profile Creation**: Simple registration with name, age, and bio
- **Local Storage**: Client-side user session persistence
- **No Traditional Auth**: Simplified user management for demo purposes

## External Dependencies

### Core Technologies
- **Neon Database**: Serverless PostgreSQL hosting (@neondatabase/serverless)
- **Drizzle ORM**: Type-safe database operations and migrations (drizzle-orm, drizzle-kit)
- **React Query**: Server state management (@tanstack/react-query)
- **Vite**: Build tool and development server with HMR

### UI and Styling
- **Radix UI**: Headless component primitives (@radix-ui/react-*)
- **Tailwind CSS**: Utility-first CSS framework
- **Lucide React**: Icon library
- **Shadcn/ui**: Pre-built component system

### Communication
- **Telegraf**: Telegram bot framework for notifications
- **WebSocket (ws)**: Real-time bidirectional communication
- **Express Session**: Session management (connect-pg-simple for PostgreSQL sessions)

### Development and Build
- **TypeScript**: Type safety across the full stack
- **ESBuild**: Fast JavaScript bundler for production builds
- **Replit Tools**: Development environment integration (@replit/vite-plugin-*)