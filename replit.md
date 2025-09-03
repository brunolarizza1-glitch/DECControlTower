# DEC Control Tower

## Overview

DEC Control Tower is a scene-centric SPFX (Special Effects) planning application designed for 4-person film production teams. The app provides a centralized platform to manage schedules, gags, readiness status, and production changes across different production phases (prep, test, shoot). The system supports role-based access for Coordinator (admin), Shop Key, Rigging Key, and On-Set Key personnel, enabling efficient collaboration and real-time tracking of SPFX elements throughout the production process.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **React + TypeScript**: Single-page application using React 18 with TypeScript for type safety
- **Wouter**: Lightweight client-side routing library for navigation between Calendar, Scenes, Gags, My Day, and Diffs views
- **Responsive Design**: Mobile-first approach with different navigation patterns (bottom tabs for mobile, left sidebar for desktop)
- **shadcn/ui + Tailwind CSS**: Component library built on Radix UI primitives with Tailwind for styling
- **TanStack Query**: Data fetching and caching library for API interactions with automatic background refetching

### Backend Architecture
- **Node.js + Express**: RESTful API server with Express middleware for JSON parsing and request logging
- **TypeScript**: End-to-end type safety between client and server
- **Modular Route Structure**: Organized API endpoints for projects, scenes, gags, tasks, and user management
- **In-Memory Storage**: Mock storage interface for development (IStorage) with methods for CRUD operations

### Data Storage
- **Drizzle ORM**: Type-safe SQL query builder configured for PostgreSQL
- **PostgreSQL**: Primary database using @neondatabase/serverless for cloud deployment
- **Schema Design**: Relational model with tables for users, projects, scenes, gags, tasks, threads, media, and import versions
- **Session Management**: PostgreSQL-based session storage using connect-pg-simple

### State Management
- **TanStack Query**: Centralized data fetching with caching, background updates, and optimistic updates
- **React Context**: Minimal local state management for UI components and user preferences
- **Form Handling**: React Hook Form with Zod validation for type-safe form submissions

### Authentication & Authorization
- **Simple Local Authentication**: Email/password authentication using localStorage for user data storage
- **Role-Based Access**: Four distinct roles (coordinator, shop_key, rigging_key, on_set_key) with different permissions
- **Local Storage**: User accounts and sessions stored in browser localStorage for simplicity and reliability
- **User Context**: React context providing current user information throughout the application

### Visual System
- **Status Management**: Traffic light system (red/amber/green/grey) for visual status indication
- **Color Coding**: Distinct color schemes for production phases (prep/test/shoot lanes)
- **Component System**: Reusable StatusChip and TrafficLight components for consistent status display
- **Dark/Light Mode**: CSS custom properties supporting theme switching

### Real-Time Features
- **Change Tracking**: Import version system for tracking schedule and script changes
- **Notification System**: Toast notifications for user feedback and error handling
- **Diff Management**: Change acknowledgment system for coordinating updates across team members

## External Dependencies

### Core Framework Dependencies
- **React Ecosystem**: React 18, React DOM, React Hook Form, React Query for frontend framework
- **TypeScript**: Full-stack type safety with shared schema definitions
- **Node.js Runtime**: Express server with ESM modules and TypeScript compilation

### Database & ORM
- **@neondatabase/serverless**: PostgreSQL serverless driver for cloud database connections
- **Drizzle ORM**: Type-safe database operations with automatic schema generation
- **drizzle-kit**: Database migration and schema management tools

### UI Component Library
- **Radix UI**: Headless component primitives for accessibility and behavior
- **Tailwind CSS**: Utility-first CSS framework for responsive design
- **Lucide React**: Icon library for consistent iconography

### Development Tools
- **Vite**: Fast build tool with HMR for development and optimized production builds
- **tsx**: TypeScript execution for server-side development
- **ESBuild**: Fast JavaScript bundler for production server builds

### Date & Utility Libraries
- **date-fns**: Date manipulation and formatting utilities
- **clsx + tailwind-merge**: Conditional CSS class management
- **nanoid**: URL-safe unique ID generation

### Validation & Schema
- **Zod**: Runtime type validation for API endpoints and form handling
- **drizzle-zod**: Integration between Drizzle ORM and Zod for schema validation

### Session & Storage
- **connect-pg-simple**: PostgreSQL-based session store for Express sessions
- **Express Session**: Server-side session management middleware