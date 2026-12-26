import type { BadgeDef, PowerupCatalogItem, Question, Subject, ThemeDef } from '../types';
import { ALL_CBSE_PYQS } from './pyqs';

export const CLIENT_RANKS = [
  { name: 'Starter', title: 'Board Starter', minXp: 0, icon: '🌱', color: '#34d399' },
  { name: 'Learner', title: 'Quick Learner', minXp: 250, icon: '📘', color: '#38bdf8' },
  { name: 'Chapter Champ', title: 'Chapter Champ', minXp: 650, icon: '⚡', color: '#a78bfa' },
  { name: 'PYQ Pro', title: 'PYQ Explorer', minXp: 1200, icon: '🎯', color: '#fb923c' },
  { name: 'Concept Star', title: 'Concept Star', minXp: 2000, icon: '⭐', color: '#facc15' },
  { name: 'Honour Roll', title: 'Honour Roll', minXp: 3200, icon: '🏅', color: '#f472b6' },
  { name: 'Distinction', title: 'Distinction Hero', minXp: 4500, icon: '🎖️', color: '#60a5fa' },
  { name: 'Scholar', title: 'Board Scholar', minXp: 6000, icon: '🎓', color: '#2dd4bf' },
  { name: '95% Club', title: '95% Club Member', minXp: 8000, icon: '🔥', color: '#c084fc' },
  { name: 'Board Legend', title: 'Board Topper Legend', minXp: 10000, icon: '🏆', color: '#fbbf24' },
];

export const CLIENT_THEMES: ThemeDef[] = [
  {
    id: 'pastel-calm',
    name: 'Pastel Calm',
    tagline: 'Soft cream, sage & lavender',
    cost: 0,
    emoji: '🌿',
    swatches: ['#f8f5ff', '#7c3aed', '#10b981', '#f472b6'],
  },
  {
    id: 'midnight-neon',
    name: 'Midnight Neon',
    tagline: 'Sleek indigo with soft violet glow',
    cost: 0,
    emoji: '🌌',
    swatches: ['#0f0d1a', '#a78bfa', '#22d3ee', '#f472b6'],
  },
  {
    id: 'chai-rain',
    name: 'Cocoa & Rain',
    tagline: 'Warm evening amber & slate blue',
    cost: 220,
    emoji: '☕',
    swatches: ['#2b211e', '#f59e0b', '#7dd3fc', '#fb7185'],
  },
  {
    id: 'retro-arcade',
    name: 'Retro Arcade',
    tagline: 'Playful pixel mint & sunny coral',
    cost: 320,
    emoji: '🕹️',
    swatches: ['#14182b', '#00f5a0', '#ff6b9d', '#ffd166'],
  },
  {
    id: 'sakura-study',
    name: 'Sakura Study',
    tagline: 'Cozy blossom pink & soft plum',
    cost: 420,
    emoji: '🌸',
    swatches: ['#fff5f7', '#e11d48', '#8b5cf6', '#f59e0b'],
  },
  {
    id: 'royal-secretariat',
    name: 'Emerald Crest',
    tagline: 'Deep emerald velvet & golden crest',
    cost: 550,
    emoji: '👑',
    swatches: ['#0d2420', '#fbbf24', '#34d399', '#f8fafc'],
  },
];

export const CLIENT_POWERUP_CATALOG: PowerupCatalogItem[] = [
  { id: 'fifty_fifty', name: '50-50 Zap', description: 'Removes 2 wrong options cleanly', cost: 40, emoji: '✂️' },
  { id: 'hint_peek', name: 'Formula / Hint Peek', description: 'Shows a 1-line clue without spoiling', cost: 30, emoji: '💡' },
  { id: 'time_freeze', name: 'Time Freeze', description: 'Pauses Rapid Fire clock for 10 seconds', cost: 50, emoji: '🧊' },
];

export const CLIENT_BADGES: BadgeDef[] = [
  { id: 'first-sprint', name: 'First Spark', icon: '✨', desc: 'Complete your first CBSE revision game' },
  { id: 'streak-3', name: 'Hat-Trick Hero', icon: '🔥', desc: 'Hit a 3-day study streak or 5x combo' },
  { id: 'revenge-slayer', name: 'Mistake Crusher', icon: '⚔️', desc: 'Defeat a past mistake twice' },
  { id: 'boss-buster', name: 'Boss Buster', icon: '👑', desc: 'Win a Weekly Mini-Boss chest' },
  { id: 'treat-yourself', name: 'Treat Yourself', icon: '🎁', desc: 'Redeem a real-life Reward Jar treat' },
  { id: 'theme-collector', name: 'Cozy Curator', icon: '🎨', desc: 'Unlock 3 or more UI themes' },
];

export const CLIENT_QUESTIONS: Question[] = ALL_CBSE_PYQS;

export const CLIENT_STARTER_WEEKLY_TOPICS: { subject: Subject; topics: string[] }[] = [
  { subject: 'Maths', topics: ['Real Numbers', 'Polynomials', 'Quadratic Equations'] },
  { subject: 'Science', topics: ['Chemical Reactions & Equations', 'Light: Reflection & Refraction', 'Life Processes'] },
  { subject: 'SST', topics: ['Rise of Nationalism in Europe', 'Resources & Development', 'Power Sharing'] },
];

export const CLIENT_STARTER_REWARDS = [
  { title: '15 min YouTube / Shorts break', coin_cost: 120, emoji: '📱' },
  { title: 'Chocolate or ice cream treat', coin_cost: 220, emoji: '🍫' },
  { title: 'Watch 1 episode of favourite show', coin_cost: 350, emoji: '🎬' },
  { title: '45 min gaming / outdoor play', coin_cost: 480, emoji: '🎮' },
  { title: 'Sunday pizza / momos reward', coin_cost: 750, emoji: '🍕' },
];
