import express from 'express';
import { app } from './backend/src/server.js';

// Direct Express import is required for Vercel framework detection.
export default app;
