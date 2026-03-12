# CLAUDE.md

## Project
DSA Visualizer Code Editor

This project is an interactive code editor that allows users to write algorithms and visualize data structures and algorithm execution step-by-step.

The goal is to help students understand how algorithms work internally.

## Core Features

- Code editor
- Code execution
- Execution tracing
- Data structure visualization

## Supported Data Structures

- Stack
- Queue
- Array
- Linked List
- Binary Tree
- Graph

## Supported Algorithms

- Bubble Sort
- Insertion Sort
- DFS
- BFS
- Recursion visualization

## Architecture

Editor → Code Runner → Execution Tracer → Visualization Engine

## Tech Stack

Frontend
- React
- Monaco Editor
- D3.js

Backend
- Python execution sandbox
- tracing system

## Development Principles

- modular architecture
- clear separation of frontend and backend
- step-by-step visualization events
- maintain readability for educational use

## Claude Responsibilities

Claude should help with:

- architecture design
- writing clean modular code
- building visualization components
- improving tracing logic
- suggesting algorithm visualizations

## Development Phases

Claude can refer to phases.md.

Rules:

- Only work on phases marked as "in-progress".
- Do not start future phases automatically.
- After finishing a phase, mark it as "complete".
- Suggest next phase but do not implement it until confirmed.