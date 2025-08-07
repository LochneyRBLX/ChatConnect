# Overview

ChillZone is a real-time chat platform built with React, Express, and WebSockets that enables users to communicate through dynamic chat rooms and direct messages. The application provides features like room management, friend systems, file sharing, message reactions, user status management, and administrative controls. Users can create or join chat rooms, send direct messages, share files, react to messages with emojis, and customize their profiles with themes and status updates.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture

**Technology Stack**: React with TypeScript, Vite for build tooling, and Wouter for client-side routing. The UI is built using shadcn/ui components with Radix UI primitives and styled with Tailwind CSS.

**State Management**: Uses TanStack Query (React Query) for server state management and caching, with custom React Context providers for authentication and WebSocket connections.

**Component Structure**: Modular component architecture with reusable UI components, feature-specific components for chat, messaging, and user management, and custom hooks for business logic encapsulation.

**Styling**: Tailwind CSS with custom CSS variables for theming, supporting multiple color schemes and dark/light mode preferences.

## Backend Architecture

**Server Framework**: Express.js with TypeScript for the REST API, providing endpoints for authentication, room management, messaging, and file uploads.

**Real-time Communication**: WebSocket server for live messaging, user presence, and real-time updates across rooms and direct messages.

**Authentication**: Passport.js with local strategy for user authentication, using session-based authentication with secure session management.

**Database Layer**: Drizzle ORM for type-safe database operations with PostgreSQL, providing schema validation and migration support.

**File Management**: Multer for handling file uploads with local storage, supporting various file types for message attachments.

## Data Storage Solutions

**Primary Database**: PostgreSQL database with Neon serverless hosting, storing user data, room information, messages, attachments, and relationships.

**Database Schema**: Comprehensive schema including users, rooms, messages, room members, message reactions, direct messages, friends, and attachments tables with proper relationships and constraints.

**Session Storage**: PostgreSQL-based session storage using connect-pg-simple for persistent user sessions.

**File Storage**: Local file system storage for uploaded attachments with organized directory structure and unique file naming.

## Authentication and Authorization

**User Authentication**: Password-based authentication with scrypt hashing for secure password storage and session-based login persistence.

**Session Management**: Express sessions with PostgreSQL storage, supporting secure cookies and automatic session cleanup.

**Role-Based Access**: Room-level permissions with owner, moderator, and member roles, supporting administrative actions like user management and moderation controls.

**Route Protection**: Client-side route protection using React context and server-side authentication middleware for API endpoints.

# External Dependencies

## Core Runtime Dependencies

- **@neondatabase/serverless**: PostgreSQL serverless database driver for Neon hosting
- **drizzle-orm**: Type-safe ORM for database operations with PostgreSQL support
- **express**: Web framework for the REST API server
- **passport**: Authentication middleware with local strategy support
- **ws**: WebSocket library for real-time communication

## Frontend Dependencies

- **@tanstack/react-query**: Server state management and caching
- **@radix-ui/***: Headless UI component primitives for accessibility
- **tailwindcss**: Utility-first CSS framework for styling
- **wouter**: Lightweight client-side routing
- **react-hook-form**: Form state management with validation
- **zod**: Runtime type validation and schema definition

## Development and Build Tools

- **vite**: Fast build tool and development server
- **typescript**: Type safety across the entire application
- **tsx**: TypeScript execution for development
- **esbuild**: Fast JavaScript bundler for production builds

## Additional Integrations

- **multer**: File upload handling middleware
- **date-fns**: Date manipulation and formatting utilities
- **nanoid**: Unique ID generation for invite codes and identifiers
- **connect-pg-simple**: PostgreSQL session store integration